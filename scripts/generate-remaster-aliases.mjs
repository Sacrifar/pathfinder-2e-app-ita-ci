// Genera src/data/remasterAliases.generated.ts dal journal Foundry remaster-changes.json.
// Uso: node scripts/generate-remaster-aliases.mjs
import fs from 'node:fs';
import path from 'node:path';
// Nomi esistenti nei dati: un alias il cui vecchio nome e' ancora un oggetto reale viene scartato (falso positivo).
const names = { equipment: new Set(), feats: new Set(), spells: new Set() };
const walk = (dir, set) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, set);
    else if (e.name.endsWith('.json') && !e.name.startsWith('_')) {
      try { const n = JSON.parse(fs.readFileSync(f, 'utf8')).name; if (n) set.add(n.toLowerCase()); } catch { /* skip */ }
    }
  }
};
for (const k of Object.keys(names)) { walk('src/data/pf2e/' + k, names[k]); walk('src/data/custom-items/' + k, names[k]); }
const skipped = [];

const j = JSON.parse(fs.readFileSync('src/data/pf2e/journals/remaster-changes.json', 'utf8'));
const strip = (s) => s.replace(/@UUID\[[^\]]*Item\.([^\]]*)\](\{([^}]*)\})?/g, (_, n) => n).replace(/<[^>]+>/g, '').trim();
const newOf = (s) => { const m = s.match(/@UUID\[[^\]]*Item\.([^\]]*)\]/); return m ? m[1] : null; };
const out = { equipment: [], feats: [], spells: [] };
// Righe del journal con la destinazione sbagliata: [vecchio nome] -> nome Remaster corretto.
// Planar Binding: il journal dice Planar Servitor, ma il testo di Planar Binding e' quello di Binding Circle
// (Planar Servitor sostituisce Planar Ally).
const corrections = { equipment: {}, feats: {}, spells: { 'Planar Binding': 'Binding Circle' } };
const pages = { Equipment: 'equipment', Feats: 'feats', Spells: 'spells' };
for (const [pn, key] of Object.entries(pages)) {
  const p = j.pages.find((x) => x.name === pn);
  for (const m of p.text.content.matchAll(/<tr>(.*?)<\/tr>/g)) {
    const c = [...m[1].matchAll(/<td>(.*?)<\/td>/g)].map((x) => x[1]);
    if (c.length < 2) continue;
    const oldN = strip(c[0]);
    const n = corrections[key][oldN] ?? newOf(c[c.length - 1]);
    if (!n || !oldN || oldN.toLowerCase() === n.toLowerCase()) continue;
    if (names[key].has(oldN.toLowerCase())) { skipped.push(key + ': ' + oldN); continue; }
    if (!names[key].has(n.toLowerCase())) { skipped.push(key + ' (nuovo assente): ' + oldN + ' -> ' + n); continue; }
    out[key].push([oldN, n]);
  }
}
const fmt = (arr) => '[\n' + arr.map((e) => '  [' + JSON.stringify(e[0]) + ', ' + JSON.stringify(e[1]) + '],').join('\n') + '\n ]';
const body = `// GENERATO da scripts/generate-remaster-aliases.mjs: non modificare a mano.\n` +
  `// Rinomini Pre-Remaster -> Remaster: [nome vecchio, nome nuovo].\n` +
  `export const REMASTER_ALIASES: Record<'equipment' | 'feats' | 'spells', ReadonlyArray<readonly [string, string]>> = {\n` +
  Object.entries(out).map(([k, v]) => ` ${k}: ${fmt(v)},`).join('\n') + `\n};\n`;
fs.writeFileSync('src/data/remasterAliases.generated.ts', body);
console.log('scartati', skipped.length, skipped.join(' | '));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
