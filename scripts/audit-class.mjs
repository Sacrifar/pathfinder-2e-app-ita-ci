/**
 * Audit di completezza per classe o archetipo (euristico, sola lettura sui sorgenti).
 *
 * Uso:
 *   node scripts/audit-class.mjs barbarian magus        # uno o piu' classi -> docs/audit/<classe>.md
 *   node scripts/audit-class.mjs --archetype acrobat    # archetipo (feats/archetype/<dir>)
 *   node scripts/audit-class.mjs --index                # rigenera solo docs/audit/INDEX.md
 *   node scripts/audit-class.mjs --stdout barbarian     # stampa invece di scrivere
 *
 * Etichette: A (probabile: solo chiavi di regola lette dal motore, o riferimento nel codice di calcolo),
 * B (solo testo), C (toggle/azione: riferimento solo in UI/pannelli), D (assente: regole non lette, nessun riferimento).
 * Il risultato e' un'euristica: "A" non prova che il calcolo sia corretto. Conferma dinamica: `npm run audit:effects`
 * (src/audit, docs/EFFECTS-AUDIT.md). Dettagli e limiti: docs/audit/INDEX.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  groupRecurringPatterns, longOpenItems, parseBugRegistry, parsePhaseDates, parseRows, promotePriority,
  promotedRows, renderLongOpenSection, renderPatternsSection, renderPromotedSection, replaceMarkedBlock, unhandledChoice,
} from './audit-class-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PF2E = path.join(ROOT, 'src/data/pf2e');
const OUT_DIR = path.join(ROOT, 'docs/audit');

/** Chiavi di regola Foundry che il motore legge (activeRules / recalc*), vedi docs/audit/INDEX.md. */
export const SUPPORTED_KEYS = new Set([
  'FlatModifier', 'DamageDice', 'Resistance', 'Weakness', 'Immunity', 'FastHealing', 'Sense', 'BaseSpeed',
  'CreatureSize', 'MultipleAttackPenalty', 'ChoiceSet', 'RollOption', 'ActiveEffectLike',
]);
/** Chiavi senza effetto numerico (solo testo/annotazione). */
const NEUTRAL_KEYS = new Set(['Note', 'Aura', 'Effect']);

const slugOf = (n) => n.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

function walk(dir, filter, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, filter, acc);
    else if (filter(p, e.name)) acc.push(p);
  }
  return acc;
}

// ---------- indice del codice ----------
function buildCodeIndex() {
  const srcDir = path.join(ROOT, 'src');
  const files = walk(srcDir, (p, n) => /\.(ts|tsx)$/.test(n)
    && !/\.test\./.test(n)
    && !/[\\/](pf2e|i18n|module|scripts|util|audit)[\\/]/.test(p.replace(srcDir, ''))
    && !/translations|classFeatureNamesIt|compiled-pf2e|\.d\.ts$/.test(n));
  const texts = files.map((f) => ({ file: f, base: path.basename(f).replace(/\.tsx?$/, ''), text: fs.readFileSync(f, 'utf8') }));
  // file morti: nessun altro file importa il suo nome
  const importPaths = [];
  for (const t of texts) for (const m of t.text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) importPaths.push([t.file, m[1]]);
  const imported = new Set();
  for (const [from, p] of importPaths) {
    const b = p.split('/').pop().replace(/\.(tsx?|js)$/, '');
    imported.add(b + '|' + from);
  }
  const importedBy = new Map();
  for (const [from, p] of importPaths) {
    const b = p.split('/').pop().replace(/\.(tsx?|js)$/, '');
    if (!importedBy.has(b)) importedBy.set(b, new Set());
    importedBy.get(b).add(from);
  }
  for (const t of texts) {
    const users = [...(importedBy.get(t.base) ?? [])].filter((f) => f !== t.file);
    t.dead = t.base !== 'index' && t.base !== 'main' && t.base !== 'App' && users.length === 0;
    t.kind = /SimpleFeats$/.test(t.base) ? 'detector' :
      /[\\/]components[\\/]|[\\/]pages[\\/]|[\\/]hooks[\\/]/.test(t.file) || /situational|Panel|Modal/.test(t.base) ? 'ui' : 'logic';
  }
  return texts;
}

function findRefs(code, name, slug, id) {
  const needles = [`'${slug}'`, `"${slug}"`, `\`${slug}\``, `'${name}'`, `"${name}"`];
  if (id) needles.push(id);
  const live = [], dead = [];
  for (const t of code) {
    if (needles.some((n) => t.text.includes(n))) (t.dead ? dead : live).push(t);
  }
  return { live, dead };
}

function appliedClassFeatures() {
  const src = fs.readFileSync(path.join(ROOT, 'src/utils/classFeatureChoices.ts'), 'utf8');
  const m = src.match(/APPLIED_CLASS_FEATURES\s*=\s*new Set\(\[([\s\S]*?)\]\)/);
  return new Set(m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : []);
}

// ---------- voci ----------
const actionOf = (s) => {
  const t = s.actionType?.value;
  if (!t || t === 'passive') return 'P';
  const n = s.actions?.value;
  return t === 'reaction' ? 'R' : t === 'free' ? 'L' : n ? `${n}a` : t;
};

function collectEntries(kind, name) {
  const entries = [];
  const add = (j, type) => {
    const s = j.system;
    entries.push({
      type, name: j.name, id: j._id, slug: slugOf(j.name), level: s.level?.value ?? 0,
      action: actionOf(s), rules: s.rules ?? [], keys: [...new Set((s.rules ?? []).map((r) => r.key))],
      traits: s.traits?.value ?? [],
    });
  };
  if (kind === 'class') {
    const cls = readJson(path.join(PF2E, 'classes', `${name}.json`));
    const levelByName = new Map(Object.values(cls.system.items).map((i) => [i.name, i.level]));
    const cfDir = path.join(PF2E, 'class-features');
    const seen = new Set();
    for (const f of walk(cfDir, (p, n) => n.endsWith('.json') && !n.startsWith('_'))) {
      const j = readJson(f);
      if (!levelByName.has(j.name) && !(j.system.traits?.value ?? []).includes(name)) continue;
      if (seen.has(j._id)) continue;
      seen.add(j._id);
      add(j, 'CF');
      if (levelByName.has(j.name)) entries[entries.length - 1].level = levelByName.get(j.name);
    }
    for (const n of levelByName.keys()) if (!entries.some((e) => e.name === n && e.type === 'CF')) {
      entries.push({ type: 'CF', name: n, id: null, slug: slugOf(n), level: levelByName.get(n), action: '?', keys: [], traits: [], missing: true });
    }
    for (const f of walk(path.join(PF2E, 'feats/class', name), (p, n) => n.endsWith('.json') && !n.startsWith('_'))) add(readJson(f), 'FEAT');
    for (const f of walk(path.join(PF2E, 'actions/class', name), (p, n) => n.endsWith('.json') && !n.startsWith('_'))) add(readJson(f), 'ACT');
  } else {
    for (const f of walk(path.join(PF2E, 'feats/archetype', name), (p, n) => n.endsWith('.json') && !n.startsWith('_'))) add(readJson(f), 'FEAT');
  }
  return entries;
}

const PROGRESSION_RE = /(Expertise|Mastery|Specialization|Legend|Juggernaut|Indomitable|Resolve|Evasion|Reflexes|Vigilance|Alertness|Tenacity|Perception)/;

/** Slug con scelte gestite dichiarate: docs/audit/overrides/_scelte-gestite.json ({"slugs": {"<slug>": "motivo"}}). */
function loadHandledChoices() {
  const p = path.join(OUT_DIR, 'overrides', '_scelte-gestite.json');
  return new Set(fs.existsSync(p) ? Object.keys(readJson(p).slugs ?? {}) : []);
}
let handledCache = null;

export function classify(e, refs, applied, handled = (handledCache ??= loadHandledChoices())) {
  const effective = e.keys.filter((k) => !NEUTRAL_KEYS.has(k));
  const unsupported = effective.filter((k) => !SUPPORTED_KEYS.has(k));
  // le regole delle class feature sono lette solo per gli slug in APPLIED_CLASS_FEATURES
  const rulesRead = e.type === 'CF' ? applied.has(e.slug) : true;
  const hasLogic = refs.live.some((t) => t.kind === 'logic');
  const hasUi = refs.live.some((t) => t.kind === 'ui');
  const onlyDetector = refs.live.length > 0 && refs.live.every((t) => t.kind === 'detector');
  const notes = [];
  if (onlyDetector) notes.push('solo detector di presenza (*SimpleFeats), nessun effetto');
  if (unsupported.length) notes.push(`chiavi non lette: ${unsupported.join(', ')}`);
  if (e.type === 'CF' && effective.length && !rulesRead) notes.push('regole di class feature non applicate (slug fuori da APPLIED_CLASS_FEATURES)');
  if (refs.dead.length && !refs.live.length) notes.push(`solo file morti: ${refs.dead.map((t) => t.base).join(', ')}`);
  let status;
  if (e.type === 'CF' && PROGRESSION_RE.test(e.name) && !hasLogic) {
    // competenze/rank: derivati da classProgressions per livello, non citati per nome
    status = 'A';
    notes.push('progressione di classe (euristica, verificare in classProgressions)');
    return { status, notes, priority: '-', effective };
  }
  if (effective.length === 0) {
    status = hasLogic ? 'A' : hasUi ? 'C' : 'B';
  } else if (rulesRead && unsupported.length === 0) {
    status = 'A';
  } else if (hasLogic) {
    status = 'A';
    notes.push('parziale?');
  } else if (hasUi) {
    status = 'C';
  } else {
    status = 'D';
  }
  if (status === 'A' && unhandledChoice(e.rules, e.slug, handled)) {
    notes.push('opzioni (RollOption con suboptions / ChoiceSet) senza gestione dichiarata');
    return { status: 'P', notes, priority: 'M', effective };
  }
  const priority = status === 'A' && !notes.length ? '-'
    : status === 'D' ? (e.type === 'CF' ? 'H' : 'M')
    : status === 'B' ? (e.type === 'CF' && e.level <= 1 ? 'M' : 'L')
    : notes.length ? 'M' : '-';
  return { status, notes, priority, effective };
}

function loadOverrides(name) {
  // un file per classe/archetipo (docs/audit/overrides/<nome>.json): sessioni parallele non confliggono
  const p = path.join(OUT_DIR, 'overrides', `${name}.json`);
  return fs.existsSync(p) ? readJson(p) : {};
}

/** Regola di promozione K5 (vedi promotePriority): P/D di un talento con nota "scelta/non offerta/predicato non letto" -> almeno M. */
function promoted(row) {
  return { ...row, priority: promotePriority({ type: row.type, status: row.status, priority: row.priority, note: row.notes.join('; ') }) };
}

function auditOne(kind, ovName, code, applied, name = ovName) {
  const overrides = loadOverrides(ovName);
  const used = new Set();
  const rows = collectEntries(kind, name).map((e) => {
    const refs = findRefs(code, e.name, e.slug, e.id);
    const base = { ...e, refs, ...classify(e, refs, applied), source: 'E' };
    const o = overrides[e.name];
    if (!o) return promoted(base);
    used.add(e.name);
    return promoted({ ...base, status: o.status, priority: o.priority ?? '-', notes: [o.note ?? 'verificato a mano'], source: 'V' });
  });
  for (const n of Object.keys(overrides)) if (!used.has(n)) console.warn(`override senza voce corrispondente (${ovName}): ${n}`);
  rows.sort((a, b) => a.level - b.level || a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
  return rows;
}

// ---------- report ----------
const esc = (s) => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
const TYPE_LABEL = { CF: 'Class feature', FEAT: 'Talento', ACT: 'Azione' };

function counts(rows) {
  const c = { A: 0, B: 0, C: 0, D: 0, P: 0, V: 0 };
  for (const r of rows) { c[r.status] = (c[r.status] ?? 0) + 1; if (r.source === 'V') c.V++; }
  return c;
}

function renderReport(kind, name, rows) {
  const c = counts(rows);
  const total = rows.length;
  const summary = { name, kind, total, ...c };
  const lines = [];
  lines.push(`<!-- audit-summary: ${JSON.stringify(summary)} -->`);
  lines.push(`# Audit ${kind === 'class' ? 'classe' : 'archetipo'}: ${name}`);
  lines.push('');
  lines.push(`Generato da \`scripts/audit-class.mjs\` (euristico: non sostituisce la lettura del testo). Voci: ${total} · A ${c.A} · B ${c.B} · C ${c.C} · D ${c.D} · P ${c.P}. **Verificate a mano: ${c.V}/${total}**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.`);
  lines.push('Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).');
  lines.push('');
  const sections = [['CF', 'Class feature'], ['FEAT', 'Talenti'], ['ACT', 'Azioni di classe']];
  for (const [t, title] of sections) {
    const part = rows.filter((r) => r.type === t);
    if (!part.length) continue;
    lines.push(`## ${title} (${part.length})`, '', '| Voce | Liv | Az | Stato | Fonte | Note | Pri |', '|---|---|---|---|---|---|---|');
    for (const r of part) {
      const refNames = [...r.refs.live.map((x) => x.base), ...r.refs.dead.map((x) => x.base + '†')];
      const shown = refNames.slice(0, 5).join(', ') + (refNames.length > 5 ? ` +${refNames.length - 5}` : '');
      const note = [r.keys.length ? `regole: ${r.keys.join('+')}` : 'senza regole', ...r.notes, shown ? `rif: ${shown}` : 'nessun rif.'].join('; ');
      lines.push(`| ${esc(r.name)}${r.missing ? ' (file mancante)' : ''} | ${r.level} | ${r.action} | ${r.status} | ${r.source} | ${esc(note)} | ${r.priority} |`);
    }
    lines.push('');
  }
  const gaps = rows.filter((r) => r.priority === 'H' || (r.priority === 'M' && (r.status === 'D' || r.status === 'P')))
    .sort((a, b) => (a.priority === b.priority ? a.level - b.level : a.priority === 'H' ? -1 : 1)).slice(0, 15);
  lines.push('## Top lacune', '');
  if (!gaps.length) lines.push('Nessuna lacuna ad alta priorità rilevata dall\'euristica.');
  gaps.forEach((r, i) => lines.push(`${i + 1}. **${esc(r.name)}** (${TYPE_LABEL[r.type]}, liv ${r.level}, ${r.status}, ${r.priority}): ${esc(r.notes.join('; ') || (r.keys.length ? 'regole: ' + r.keys.join('+') : 'solo testo'))}`));
  lines.push('');
  const dead = new Set(rows.flatMap((r) => r.refs.dead.map((t) => t.base)));
  if (dead.size) lines.push('## File morti citati', '', [...dead].map((d) => `\`${d}\``).join(', '), '');
  return { text: lines.join('\n'), summary };
}

function renderIndex() {
  const mds = fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.md') && f !== 'INDEX.md').sort() : [];
  const sums = mds.map((f) => {
    const m = fs.readFileSync(path.join(OUT_DIR, f), 'utf8').match(/<!-- audit-summary: (\{.*\}) -->/);
    return m ? { file: f, ...JSON.parse(m[1]) } : null;
  }).filter(Boolean);
  const L = ['# Audit completezza classi: indice', '',
    'Generato da `node scripts/audit-class.mjs --index`. I report per voce stanno in questa cartella; ogni riga e\' un\'euristica su regole Foundry + riferimenti nel codice.', '',
    '**I conteggi includono stime automatiche: affidabili solo le voci "Verificate" (lette a mano, `docs/audit/overrides/`). Nessuna % di copertura finché le voci non sono verificate.** A calcolata, B solo testo, C solo UI/toggle, D assente, P parziale.', '',
    '| Classe/archetipo | Voci | Verificate | A | B | C | D | P | Report |', '|---|---|---|---|---|---|---|---|---|'];
  for (const s of sums) L.push(`| ${s.name} | ${s.total} | ${s.V ?? 0} | ${s.A} | ${s.B} | ${s.C} | ${s.D} | ${s.P ?? 0} | [${s.file}](${s.file}) |`);
  L.push('', '## Metodo e limiti', '',
    '- Voci: class feature (`classes/<c>.json` + `class-features`), talenti `feats/class/<c>` (o `feats/archetype/<a>`), azioni `actions/class/<c>`.',
    '- Chiavi lette dal motore: ' + [...SUPPORTED_KEYS].join(', ') + '. Le regole delle class feature contano solo se lo slug e\' in `APPLIED_CLASS_FEATURES` (`classFeatureChoices.ts`).',
    '- Riferimenti: slug, nome o `_id` tra apici in `src` (esclusi test, i18n, translations, `src/audit`). File non importati da nessuno sono marcati † e ignorati.',
    '- Un riferimento in codice di calcolo e\' "A" ma non prova la correttezza; un riferimento solo in componenti/pannelli e\' "C".',
    '- Voci senza regole e senza riferimenti sono "B": servono lettura del testo (numeri, frequenze, tratti, condizioni).',
    '- Conferma dinamica: `npm run audit:effects` (`src/audit`, `docs/EFFECTS-AUDIT.md`) dà snapshot di `recalculateCharacter` per classe/livello; l\'audit statico non lo sostituisce.',
    '- Le stime "E" sbagliano in entrambe le direzioni: A per riferimenti che non calcolano nulla, D per voci gestite per altre vie. Non vedono lacune di contenuto (istinti mancanti). Per questo serve la verifica a mano registrata in `docs/audit/overrides/<nome>.json`.', '');
  const closedPath = path.join(OUT_DIR, 'overrides', '_schemi-chiusi.json');
  const closed = fs.existsSync(closedPath) ? Object.keys(readJson(closedPath).schemi ?? {}) : [];
  // solo i report con intestazione `audit-summary`: gli altri .md della cartella (analisi, riepiloghi) non sono report per voce
  const reportFiles = sums.map((s) => s.file);
  const allRows = reportFiles.flatMap((f) => parseRows(f, fs.readFileSync(path.join(OUT_DIR, f), 'utf8')));
  const openRows = allRows.filter((r) => ['P', 'D', 'C'].includes(r.status));
  L.push(renderPatternsSection(groupRecurringPatterns(openRows, { minFiles: 3, closed }), closed));
  L.push(renderPromotedSection(promotedRows(allRows)));
  return { text: L.join('\n'), allRows };
}

/** Aggiorna il blocco generato "M/H aperti da piu' di un ciclo" in RIEPILOGO-APERTI.md (il resto del file non si tocca). */
function updateRiepilogo(allRows) {
  const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
  const items = longOpenItems({
    bugs: parseBugRegistry(read(path.join(ROOT, 'docs/BUG-REGISTRO.md'))),
    rows: allRows,
    phaseDates: parsePhaseDates(read(path.join(ROOT, 'docs/handoff/INDICE.md'))),
  });
  const file = path.join(OUT_DIR, 'RIEPILOGO-APERTI.md');
  if (!fs.existsSync(file)) return;
  fs.writeFileSync(file, replaceMarkedBlock(read(file), renderLongOpenSection(items)));
}

// ---------- main ----------
function main() {
  const args = process.argv.slice(2);
  const stdout = args.includes('--stdout');
  const targets = [];
  let archetype = false;
  let indexOnly = false;
  for (const a of args) {
    if (a === '--archetype') archetype = true;
    else if (a === '--index') indexOnly = true;
    else if (!a.startsWith('--')) targets.push([archetype ? 'archetype' : 'class', a.toLowerCase()]);
  }
  if (!indexOnly && !targets.length) { console.error('Uso: node scripts/audit-class.mjs <classe...> | --archetype <dir...> | --index [--stdout]'); process.exit(1); }
  if (!indexOnly) {
    const code = buildCodeIndex();
    const applied = appliedClassFeatures();
    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const [kind, name] of targets) {
      const outName = kind === 'archetype' ? `archetype-${name}` : name;
      const rows = auditOne(kind, outName, code, applied, name);
      const { text, summary } = renderReport(kind, outName, rows);
      if (stdout) console.log(text);
      else { fs.writeFileSync(path.join(OUT_DIR, `${outName}.md`), text + '\n'); console.log(`${outName}: ${summary.total} voci A${summary.A} B${summary.B} C${summary.C} D${summary.D}`); }
    }
  }
  if (!stdout) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const { text, allRows } = renderIndex();
    fs.writeFileSync(path.join(OUT_DIR, 'INDEX.md'), text);
    updateRiepilogo(allRows);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
