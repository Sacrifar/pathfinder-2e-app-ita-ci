// Misura di sola lettura del peso dell'avvio dopo `npm run build`.
// Uso: node scripts/measure-dist.mjs [--top N]
// Legge dist/index.html, segue gli import statici dei chunk JS partendo
// dal modulo di ingresso e dai modulepreload, e stampa raw/gzip.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const topArg = process.argv.indexOf('--top')
const top = topArg > -1 ? Number(process.argv[topArg + 1]) : 15

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html non trovato: esegui prima npm run build')
  process.exit(1)
}

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const fmt = (n) => (n / 1024 / 1024 >= 1 ? (n / 1024 / 1024).toFixed(2) + ' MB' : (n / 1024).toFixed(0) + ' KB')
const cache = new Map()
const info = (rel) => {
  if (cache.has(rel)) return cache.get(rel)
  const p = join(dist, rel.replace(/^\//, ''))
  if (!existsSync(p)) { cache.set(rel, null); return null }
  const buf = readFileSync(p)
  const v = { rel, raw: buf.length, gz: gzipSync(buf).length, src: buf.toString('utf8') }
  cache.set(rel, v)
  return v
}

const entries = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)]
  .map((m) => m[1])
  .filter((h) => !h.includes('[hash]'))

// Import statici (non dinamici) di un chunk: `from"./x.js"` e `import"./x.js"`.
const staticDeps = (v) => {
  const dir = dirname(v.rel)
  const out = new Set()
  for (const m of v.src.matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+\.js)["']/g)) {
    out.add(join(dir, m[1]).replace(/\\/g, '/').replace(/^[a-z]:/i, ''))
  }
  return out
}

const seen = new Set()
const walk = (rel) => {
  const norm = rel.startsWith('/') ? rel : '/' + rel
  if (seen.has(norm)) return
  const v = info(norm)
  if (!v) return
  seen.add(norm)
  for (const d of staticDeps(v)) walk(d)
}
entries.forEach(walk)

const sum = (set) => {
  const rs = [...set].map((r) => info(r)).sort((a, b) => b.raw - a.raw)
  return { rows: rs, raw: rs.reduce((a, r) => a + r.raw, 0), gz: rs.reduce((a, r) => a + r.gz, 0) }
}
const entryOnly = sum(seen)
console.log('== Ingresso (index.html + import statici + modulepreload) ==')
for (const r of entryOnly.rows.slice(0, top)) console.log(r.rel.padEnd(52), fmt(r.raw).padStart(10), fmt(r.gz).padStart(10))
console.log('TOTALE ingresso'.padEnd(52), fmt(entryOnly.raw).padStart(10), fmt(entryOnly.gz).padStart(10), `(${entryOnly.rows.length} chunk)`)

// Il vero avvio della home: main.tsx fa import('./bootstrap') subito, quindi anche il chunk bootstrap e i suoi import statici si scaricano
const boot = new Set(seen)
for (const e of [...seen]) {
  for (const m of info(e).src.matchAll(/assets\/js\/(bootstrap-[A-Za-z0-9_-]+\.js)/g)) walk('/assets/js/' + m[1])
}
for (const s of seen) boot.add(s)
const home = sum(boot)
console.log('\n== Home (ingresso + bootstrap + i suoi import statici, senza i chunk di rotta) ==')
for (const r of home.rows.slice(0, top)) console.log(r.rel.padEnd(52), fmt(r.raw).padStart(10), fmt(r.gz).padStart(10))
console.log('TOTALE home'.padEnd(52), fmt(home.raw).padStart(10), fmt(home.gz).padStart(10), `(${home.rows.length} chunk)`)
const rows = home.rows

const all = []
const walkDir = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f)
    if (statSync(p).isDirectory()) walkDir(p)
    else if (f.endsWith('.js')) all.push(p)
  }
}
walkDir(join(dist, 'assets'))
const allSizes = all.map((p) => ({ f: p.slice(dist.length + 1).replace(/\\/g, '/'), raw: statSync(p).size })).sort((a, b) => b.raw - a.raw)
console.log('\n== Chunk JS più grandi (tutti) ==')
for (const r of allSizes.slice(0, top)) console.log(r.f.padEnd(52), fmt(r.raw).padStart(10), seen.has('/' + r.f) ? ' [avvio]' : '')
