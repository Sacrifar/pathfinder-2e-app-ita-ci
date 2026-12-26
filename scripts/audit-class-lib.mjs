/**
 * Logica pura dell'audit per classe (lotto F2): schemi ricorrenti e completezza delle scelte.
 * Provata da src/utils/auditClass.test.ts.
 */

const CLASS_WORDS = [
  'alchemist', 'animist', 'barbarian', 'bard', 'champion', 'cleric', 'commander', 'druid', 'exemplar', 'fighter',
  'gunslinger', 'inventor', 'investigator', 'kineticist', 'magus', 'monk', 'oracle', 'psychic', 'ranger', 'rogue',
  'sorcerer', 'summoner', 'swashbuckler', 'thaumaturge', 'witch', 'wizard',
  'alchimista', 'animista', 'barbaro', 'bardo', 'campione', 'chierico', 'comandante', 'druido', 'esemplare', 'guerriero',
  'pistolero', 'inventore', 'investigatore', 'cinetista', 'cineta', 'magus', 'monaco', 'oracolo', 'psichico', 'ranger',
  'guardian', 'necromancer', 'runesmith', 'guardiano', 'combattente', 'necromante', 'runesmith', 'ladro', 'stregone', 'evocatore', 'spadaccino', 'taumaturgo', 'strega', 'mago',
  'cineticista',
  // nomi ufficiali (utente 2026-12-22 e 2026-12-23)
  'canaglia', 'fattucchiere', 'tiratore', 'convocatore',
];
const CLASS_RE = new RegExp(`\\b(${CLASS_WORDS.join('|')})\\b`, 'g');

/** Frase normalizzata: minuscole, parentesi tolte, classi -> <classe>, numeri -> #. */
export function normalizeNote(s) {
  return String(s).toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(CLASS_RE, '<classe>')
    .replace(/\d+/g, '#')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9<>#]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

const SKIP_FRAGMENT = /^(regole:|rif:|nessun rif|senza regole)/;
/** Etichette di prefisso che precedono la frase vera ("nessun riferimento: scelta del talento ... non offerta"). */
const LABEL_PREFIX = /^(?:nessun riferimento|nessun rif\.?|solo contatore flag|solo detector[^:]*)\s*:\s*/;
/**
 * Frasi "nucleo" di schemi noti: se compaiono dentro un frammento piu' lungo, il frammento vale solo la frase
 * (la coda "solo il contatore flag" o i dettagli per classe non distinguono lo schema).
 */
const CORE_PATTERNS = [/scelta\s+(?:del|di un|di)\s+talento[^,;]*?non offerta/i];

/** Parte della nota che identifica lo schema (senza etichetta di prefisso, ridotta alla frase nucleo se nota). */
export function schemaFragment(frag) {
  const f = String(frag).trim().replace(LABEL_PREFIX, '');
  for (const re of CORE_PATTERNS) {
    const m = f.match(re);
    if (m) return m[0].replace(/\b(?:di un|di)\s+talento/i, 'del talento');
  }
  return f;
}

/** Frammenti di nota rilevanti (una riga di report ha note separate da `;`). */
export function noteFragments(note) {
  return String(note).split(';').map((f) => schemaFragment(f)).filter((f) => f && !SKIP_FRAGMENT.test(f));
}

/** Stati "aperti": P e D come da brief, piu' C (UI/contatore senza effetto: li' vive "scelta del talento non offerta"). */
const OPEN = new Set(['P', 'D', 'C']);
const UP ={ L: 'M', M: 'H', H: 'H' };
const RANK = { '-': 0, L: 1, M: 2, H: 3 };
const raise = (p) => UP[p] ?? 'M';

/**
 * rows: [{ file, name, status, priority, note }]; considera solo P e D.
 * closed: schemi chiusi (array di stringhe già normalizzate o frasi grezze) -> esclusi.
 * Ritorna gli schemi con almeno `minFiles` file distinti, ordinati per occorrenze.
 */
export function groupRecurringPatterns(rows, { minFiles = 3, closed = [] } = {}) {
  const closedSet = new Set(closed.map(normalizeNote));
  const groups = new Map();
  for (const r of rows) {
    if (!OPEN.has(r.status)) continue;
    const seen = new Set();
    for (const frag of noteFragments(r.note)) {
      const key = normalizeNote(frag);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      let g = groups.get(key);
      if (!g) groups.set(key, (g = { schema: key, sample: frag, count: 0, files: new Set(), max: '-' }));
      g.count++;
      g.files.add(r.file);
      if ((RANK[r.priority] ?? 0) > RANK[g.max]) g.max = r.priority;
    }
  }
  return [...groups.values()]
    .filter((g) => g.files.size >= minFiles && !closedSet.has(g.schema))
    .map((g) => ({ schema: g.schema, sample: g.sample, count: g.count, priority: raise(g.max), files: [...g.files].sort() }))
    .sort((a, b) => b.count - a.count || a.schema.localeCompare(b.schema));
}

/** Titolo di sezione del report -> tipo di voce (CF class feature, FEAT talento, ACT azione). */
const SECTION_TYPE = [[/^## class feature/i, 'CF'], [/^## talenti/i, 'FEAT'], [/^## azioni/i, 'ACT']];

/** Note che segnalano una scelta/predicato non gestito: su un talento P/D sono un buco di scelta, non un dettaglio. */
const PROMOTE_NOTE = /scelta|non offerta|predicat\w*\s+non\s+lett\w*/i;

/**
 * Regola di promozione (K5): un talento in stato P/D con nota "scelta", "non offerta" o "predicato non letto"
 * ha priorita' almeno M (le priorita' L e '-' salgono a M; M e H restano). Non scende mai.
 * row: { type, status, priority, note }.
 */
export function promotePriority(row) {
  const p = row.priority;
  if (row.type !== 'FEAT' || (row.status !== 'P' && row.status !== 'D')) return p;
  if (p === 'M' || p === 'H') return p;
  return PROMOTE_NOTE.test(String(row.note ?? '')) ? 'M' : p;
}

/** Tutte le righe di tabella di un report (con tipo di voce e priorita' promossa). */
export function parseRows(file, md) {
  const out = [];
  let type = null;
  for (const line of md.split('\n')) {
    if (line.startsWith('## ')) { type = SECTION_TYPE.find(([re]) => re.test(line))?.[1] ?? null; continue; }
    if (!line.startsWith('| ')) continue;
    const c = line.split('|').slice(1, -1).map((x) => x.trim());
    if (c.length !== 7 || !/^[ABCDP]$/.test(c[3])) continue;
    const row = { file, name: c[0], status: c[3], priority: c[6], note: c[5], type, level: c[1] };
    out.push({ ...row, original: row.priority, priority: promotePriority(row) });
  }
  return out;
}

/** Estrae le righe aperte (P/D/C) da un report markdown; la priorita' e' quella dopo la promozione. */
export function parseOpenRows(file, md) {
  return parseRows(file, md).filter((r) => OPEN.has(r.status));
}

/** Righe la cui priorita' e' stata alzata dalla regola di promozione. */
export function promotedRows(rows) {
  return rows.filter((r) => r.priority !== r.original);
}

export function renderPromotedSection(promoted) {
  const L = ['', '## Voci promosse dalla regola K5', '',
    'Talenti in stato P/D con nota "scelta", "non offerta" o "predicato non letto": priorita\' alzata da L a M (regola `promotePriority` in `scripts/audit-class-lib.mjs`). Il report per classe conserva la priorita\' scritta a mano; qui la promossa.', ''];
  if (!promoted.length) L.push('Nessuna voce promossa.');
  else {
    L.push('| Voce | Report | Stato | Pri (scritta → promossa) |', '|---|---|---|---|');
    for (const r of promoted) L.push(`| ${r.name.replace(/\|/g, '/')} | ${r.file.replace(/\.md$/, '')} | ${r.status} | ${r.original} → ${r.priority} |`);
  }
  L.push('');
  return L.join('\n');
}

// ---------- M/H aperti da piu' di un ciclo ----------

const RANK_UP_TO_M = (p) => ((RANK[p] ?? 0) >= RANK.M ? p : 'M');
const normName = (s) => String(s).toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();

/** Righe del registro dei bug (`docs/BUG-REGISTRO.md`): { id, date, symptom, fix, audit, cls }. */
export function parseBugRegistry(md) {
  const out = [];
  for (const line of md.split('\n')) {
    if (!/^\| B\d+ \|/.test(line)) continue;
    const c = line.split('|').slice(1, -1).map((x) => x.trim());
    if (c.length < 9) continue;
    out.push({ id: c[0], date: c[1], source: c[2], area: c[3], symptom: c[4], cause: c[5], fix: c[6], audit: c[7], cls: c[8] });
  }
  return out;
}

/** Date (AAAA-MM-GG) delle fasi chiuse in `docs/handoff/INDICE.md`: un "ciclo" e' una fase. */
export function parsePhaseDates(indexMd) {
  return indexMd.split('\n')
    .map((l) => l.split('|').slice(1, -1).map((x) => x.trim()))
    .filter((c) => c.length >= 6 && /^\d{4}-\d{2}-\d{2}$/.test(c[1]))
    .map((c) => c[1]);
}

/** Numero di fasi chiuse DOPO la data della scoperta (stesso giorno non conta: l'ordine non e' noto). */
export function cyclesOpen(date, phaseDates) {
  return phaseDates.filter((d) => d > date).length;
}

/**
 * Bug del registro ancora `aperto` che un audit aveva visto (Audit `visto`) o di classe `testo-non-regole`,
 * aperti da piu' di `minCycles` fasi. Ogni voce e' abbinata alle righe di audit non A il cui nome compare nel
 * sintomo; la priorita' effettiva e' almeno M ("promozione per conferma": un difetto confermato e ancora aperto
 * non e' un dettaglio L). rows: righe di tutti i report ({ file, name, status, priority, original }).
 */
export function longOpenItems({ bugs, rows, phaseDates, minCycles = 1 }) {
  const items = [];
  for (const b of bugs) {
    if (b.fix !== 'aperto' || (b.audit !== 'visto' && b.cls !== 'testo-non-regole')) continue;
    const cycles = cyclesOpen(b.date, phaseDates);
    if (cycles <= minCycles) continue;
    const sym = normName(b.symptom);
    const hits = rows.filter((r) => r.status !== 'A' && normName(r.name).length >= 6 && sym.includes(normName(r.name)));
    // "Mental Forge" dentro "Malleable Mental Forge" (stesso report): vale il nome piu' lungo
    const matched = hits.filter((r) => !hits.some((o) => o !== r && o.file === r.file && normName(o.name).length > normName(r.name).length && normName(o.name).includes(normName(r.name))));
    items.push({
      bug: b.id, date: b.date, cycles, audit: b.audit, cls: b.cls, symptom: b.symptom,
      rows: matched.map((r) => ({ file: r.file, name: r.name, status: r.status, priority: r.priority, effective: RANK_UP_TO_M(r.priority) })),
    });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.bug.localeCompare(b.bug));
}

export const LONG_OPEN_START = '<!-- aperti-lunghi:start -->';
export const LONG_OPEN_END = '<!-- aperti-lunghi:end -->';

export function renderLongOpenSection(items, { minCycles = 1 } = {}) {
  const L = [LONG_OPEN_START, '## M/H aperti da più di un ciclo (generato)', '',
    `Generato da \`node scripts/audit-class.mjs --index\`: non modificare a mano. Bug di \`docs/BUG-REGISTRO.md\` con Fix \`aperto\` che un audit aveva visto (Audit \`visto\`) o di classe \`testo-non-regole\`, scoperti prima di almeno ${minCycles + 1} fasi chiuse in \`docs/handoff/INDICE.md\` (un ciclo = una fase; una fase dello stesso giorno della scoperta non conta). Pri eff. = priorità della riga di audit alzata ad almeno M, perché il difetto è confermato e ancora aperto.`, ''];
  if (!items.length) L.push('Nessun bug aperto da più di un ciclo.');
  else {
    L.push('| Bug | Aperto dal | Cicli | Voce di audit (report, stato, pri → eff.) | Sintomo |', '|---|---|---|---|---|');
    for (const it of items) {
      const rowsTxt = it.rows.length
        ? it.rows.map((r) => `${r.name.replace(/\|/g, '/')} (${r.file.replace(/\.md$/, '')}, ${r.status}, ${r.priority} → ${r.effective})`).join('; ')
        : 'nessuna riga di audit abbinata';
      L.push(`| ${it.bug} | ${it.date} | ${it.cycles} | ${rowsTxt} | ${it.symptom.replace(/\|/g, '/').slice(0, 110)} |`);
    }
  }
  L.push(LONG_OPEN_END);
  return L.join('\n');
}

/** Sostituisce il blocco tra i marcatori; se manca lo inserisce prima del primo titolo `## ` (o in coda). */
export function replaceMarkedBlock(md, block) {
  const s = md.indexOf(LONG_OPEN_START);
  const e = md.indexOf(LONG_OPEN_END);
  if (s !== -1 && e > s) return md.slice(0, s) + block + md.slice(e + LONG_OPEN_END.length);
  const h = md.search(/^## /m);
  if (h === -1) return `${md.replace(/\s*$/, '\n')}\n${block}\n`;
  return `${md.slice(0, h)}${block}\n\n${md.slice(h)}`;
}

export function renderPatternsSection(patterns, closed = []) {
  const L = ['', '## Schemi ricorrenti', '',
    'Stessa nota su righe aperte (P/D) in almeno 3 report: un solo difetto, non N voci a priorita\' media. Priorita\' = massima delle occorrenze alzata di un grado. Si chiude uno schema in `docs/audit/overrides/_schemi-chiusi.json`.', ''];
  if (!patterns.length) L.push('Nessuno schema ricorrente.');
  else {
    L.push('| Schema | Occ. | Pri | File |', '|---|---|---|---|');
    for (const p of patterns) L.push(`| ${p.sample.replace(/\|/g, '/')} | ${p.count} | ${p.priority} | ${p.files.map((f) => f.replace(/\.md$/, '')).join(', ')} |`);
  }
  if (closed.length) L.push('', `Schemi chiusi: ${closed.length}.`);
  L.push('');
  return L.join('\n');
}

/**
 * Completezza: una voce con RollOption a >= 2 suboptions (o ChoiceSet) senza gestione dichiarata non e' "A".
 * rules: regole Foundry grezze; handled: Set di slug dichiarati gestiti (overrides/_scelte-gestite.json).
 */
export function unhandledChoice(rules, slug, handled = new Set()) {
  if (handled.has(slug)) return false;
  const text = JSON.stringify(rules ?? []);
  if (text.includes('rulesSelections.')) return false;
  return (rules ?? []).some((r) => (r.key === 'RollOption' && Array.isArray(r.suboptions) && r.suboptions.length >= 2) || r.key === 'ChoiceSet');
}
