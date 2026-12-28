// Seconda misura del banco: 40 voci dalle 101 «non estratto» dell'insieme N
// congelato in 4e6d4088f (docs/certificazione/prova-metodo.md §3).
// Stesso algoritmo di prova/campione.mjs della stessa versione, seme 20261227.
// Uso: node docs/certificazione/prova-2/campione.mjs
import { execFileSync } from 'node:child_process'

const metodo = execFileSync(
  'git',
  ['show', '4e6d4088f6948301b1181775dc7945b022da6769:docs/certificazione/prova-metodo.md'],
  { encoding: 'utf8', maxBuffer: 1 << 26 },
)

// Righe di N: | Bug | Sintomo | Correzione | Strato | Serve | Campione |
const N = metodo
  .split('\n')
  .map(riga => riga.split('|').map(cella => cella.trim()))
  .filter(celle => /^B\d{3}$/.test(celle[1] ?? '') && celle[6] === 'non estratto')
  .map(celle => ({ id: celle[1], serve: celle[5] }))

if (N.length !== 101 || new Set(N.map(v => v.id)).size !== 101) {
  throw new Error(`Attese 101 voci distinte «non estratto», trovate ${N.length}.`)
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = mulberry32(20261227)
N.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))

// Fisher-Yates, dall'ultimo elemento al secondo.
for (let i = N.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1))
  ;[N[i], N[j]] = [N[j], N[i]]
}

for (const { id, serve } of N.slice(0, 40)) {
  console.log(`${id} ${serve} ${serve === 'W' ? 'browser' : 'banco'}`)
}
