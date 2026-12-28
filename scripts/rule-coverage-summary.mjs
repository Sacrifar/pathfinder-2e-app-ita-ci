// Riepilogo di sola lettura di audit-out/rule-coverage.json (prodotto da `npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts`).
// Uso: node scripts/rule-coverage-summary.mjs [Tipo ...]   (default: CriticalSpecialization AdjustStrike AdjustModifier)
// Per ogni tipo: totale, quante occorrenze sono lette da un lettore generico, da codice dedicato, non lette, non coperte,
// e le forme non coperte con categoria e primi nomi (diffusione). Nessuna scrittura.
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const file = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'audit-out', 'rule-coverage.json')
if (!existsSync(file)) {
  console.error('audit-out/rule-coverage.json non trovato: lancia npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts')
  process.exit(1)
}
const j = JSON.parse(readFileSync(file, 'utf8'))
const types = process.argv.slice(2)
if (types.length === 0) types.push('CriticalSpecialization', 'AdjustStrike', 'AdjustModifier')

for (const t of types) {
  const s = j.summary.find((x) => x.type === t)
  if (!s) { console.log(`\n## ${t}: tipo assente`); continue }
  console.log(`\n## ${t}: totale ${s.total}, lette ${s.inReadSources}, codice dedicato ${s.inDedicatedSources}, non lette ${s.inNotReadSources}, NON coperte ${s.uncovered}`)
  const byForm = {}
  for (const r of j.uncovered.filter((x) => x.key === t)) (byForm[r.form] ||= []).push(r)
  for (const [form, rows] of Object.entries(byForm).sort((a, b) => b[1].length - a[1].length)) {
    const cats = {}
    for (const r of rows) cats[r.category] = (cats[r.category] || 0) + 1
    const names = [...new Set(rows.map((r) => r.item))].slice(0, 6).join('; ')
    console.log(`${form.padEnd(40)} ${String(rows.length).padStart(3)} ${JSON.stringify(cats)} | ${names}`)
  }
}
