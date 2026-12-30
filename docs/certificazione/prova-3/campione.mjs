// Terza misura. Da 101 voci di N togliamo le 40 della seconda prova e poi i 9 W residui.
// Stesso algoritmo di prova/campione.mjs della stessa versione, seme 20261229.
// Uso: node docs/certificazione/prova-3/campione.mjs
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const metodo = execFileSync(
  'git',
  ['show', '4e6d4088f6948301b1181775dc7945b022da6769:docs/certificazione/prova-metodo.md'],
  { encoding: 'utf8', maxBuffer: 1 << 26 },
)

// Righe di N: | Bug | Sintomo | Correzione | Strato | Serve | Campione |
const iniziali = metodo
  .split('\n')
  .map(riga => riga.split('|').map(cella => cella.trim()))
  .filter(celle => /^B\d{3}$/.test(celle[1] ?? '') && celle[6] === 'non estratto')
  .map(celle => ({ id: celle[1], serve: celle[5] }))

if (iniziali.length !== 101 || new Set(iniziali.map(v => v.id)).size !== 101) {
  throw new Error(`Attese 101 voci distinte «non estratto», trovate ${iniziali.length}.`)
}

const seconda = readFileSync(new URL('../prova-2/campione.txt', import.meta.url), 'utf8')
  .trim().split(/\r?\n/).map(riga => riga.split(' ')[0])
const residue = iniziali.filter(v => !seconda.includes(v.id))
const N = residue.filter(v => v.serve !== 'W')
if (seconda.length !== 40 || residue.length !== 61 || N.length !== 52) {
  throw new Error(`Prova 2: ${seconda.length}, residue: ${residue.length}, senza W: ${N.length}.`)
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = mulberry32(20261229)
N.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))

// Fisher-Yates, dall'ultimo elemento al secondo.
for (let i = N.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1))
  ;[N[i], N[j]] = [N[j], N[i]]
}

for (const { id, serve } of N.slice(0, 20)) {
  console.log(`${id} ${serve} banco`)
}
