// Allinea ai manuali italiani i nomi di abilità e condizioni (decisione utente 2026-12-22, lotto 1 dei nomi ufficiali):
// Intimidire -> Intimidazione, Intrattenere -> Esibizione, Conoscenza (Lore) -> Sapienza, Ricordare Conoscenza -> Ricordare
// Conoscenze, Infiacchito -> Indebolito, Stupefatto -> Sbigottito, Prosciugato -> Risucchiato, Sovraccarico (Encumbered) ->
// Ingombrato, Velocizzato -> Accelerato, Danni Persistenti (la condizione) -> Danno Persistente.
//
// Decide dal testo INGLESE della stessa voce, non dalla parola italiana: senza la parola inglese il caso è un dubbio, si stampa
// e si corregge a mano. Gli atteggiamenti (Disponibile -> Collaborativo, Scortese -> Maldisposto) prendono il genere
// dal nome più vicino nella frase.
//
// Uso:  node scripts/rename-skills-conditions-it.mjs [--dry] [--doubts] [--contexts]            i JSON di src/data/i18n
//         --index=<file fuori dal repo>: tiene l'indice inglese già letto, così i giri dopo il primo durano pochi secondi
//       node scripts/rename-skills-conditions-it.mjs --code [--dry] [--contexts] file.ts ...    sorgenti nominati, riletti a mano
// Fuori dalle parole cambiate i file restano uguali byte per byte. Le funzioni pure hanno i test in
// src/utils/renameSkillsConditionsIt.test.ts.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Nomi il cui italiano non contiene la parola vecchia esatta ma nomina l'abilità */
export const NAME_OVERRIDES = { 'Versatile Performance': 'Esibizione Versatile' };

/** Nei sorgenti non c'è l'inglese accanto: qui «Conoscenza» traduce Knowledge e resta, letto caso per caso */
const CODE_PHRASES = [
  ['Intrattenimento Versatile', 'Esibizione Versatile'],
  ...['La Conoscenza è Potere', 'La Conoscenza È Potere', 'Lezione della Conoscenza Comunitaria', 'Pilastri della Conoscenza', 'Conoscenza e informazioni',
    'Maledizione della Conoscenza Torrenziale', "Conoscenza dell'Enigma"].map((name) => [name, name]),
];

const LORE_EN = /\bLores?\b/i;
const RECALL_EN = /\brecall(?:s|ed|ing)?[\s-]+(?:\w+\s+)?knowledge\b/i;

/** Le condizioni sono aggettivi: stessa desinenza, radice nuova */
const CONDITIONS = [
  { stem: 'nfiacchit', first: 'Ii', next: 'ndebolit', en: /\benfeebled\b/i },
  { stem: 'tupefatt', first: 'Ss', next: 'bigottit', en: /\bstupefied\b/i },
  { stem: 'rosciugat', first: 'Pp', next: 'isucchiat', nextFirst: 'Rr', en: /\bdrained\b/i },
  { stem: 'elocizzat', first: 'Vv', next: 'ccelerat', nextFirst: 'Aa', en: /\bquickened\b/i },
];

const WORD = String.raw`(?<!\p{L})`;
const END = String.raw`(?!\p{L})`;

/** Parametri delle annotazioni Foundry, tiri in linea e tag HTML: mai testo mostrato (l'etichetta fra graffe invece sì) */
const PROTECTED = /@[A-Za-z]+\[[^\]]*\]|\[\[[^\]]*\]\]|<[^>]*>/g;

const overlaps = (ranges, a, b) => ranges.some(([x, y]) => a < y && b > x);

/**
 * Le modifiche di un testo italiano. `en` = testo inglese della stessa voce; null = non c'è (tutto dubbio), 'trust' = file di
 * codice riletto a mano: vale la forma con la maiuscola, tolte le parole che hanno altri significati.
 * `phrases`: nome italiano intero -> nome nuovo (uguale = nome da proteggere, «Conoscenza Automatica»).
 */
export function findRenames(it, en, phrases = new Map()) {
  const edits = [];
  const doubts = [];
  const taken = [];
  for (const m of it.matchAll(PROTECTED)) taken.push([m.index, m.index + m[0].length]);
  const trust = en === 'trust';
  const has = (re) => trust || (en !== null && re.test(en));
  const put = (index, old, next) => {
    taken.push([index, index + old.length]);
    if (old !== next) edits.push({ index, old, next });
  };
  const doubt = (index, word, reason) => { taken.push([index, index + word.length]); doubts.push({ index, word, reason }); };
  const each = (source, fn) => {
    for (const m of it.matchAll(new RegExp(WORD + source + END, 'gu'))) {
      if (!overlaps(taken, m.index, m.index + m[0].length)) fn(m);
    }
  };

  // 1. Nomi interi di talenti, privilegi, oggetti (i più lunghi prima)
  for (const [old, next] of phrases) {
    for (let i = it.indexOf(old); i >= 0; i = it.indexOf(old, i + 1)) {
      const before = it[i - 1] ?? ' ';
      const after = it[i + old.length] ?? ' ';
      if (/\p{L}/u.test(before) || /\p{L}/u.test(after) || overlaps(taken, i, i + old.length)) continue;
      put(i, old, next);
    }
  }

  // 2. Recall Knowledge, anche coniugato («Ricordi Conoscenza»)
  each(String.raw`([Rr]icord\p{L}*)(\s+|\s+(?:la|una|le|delle)\s+)([Cc])onoscenz([ae])`, (m) => {
    const upper = m[3] === 'C';
    if (has(RECALL_EN) && (upper || !trust)) put(m.index, m[0], `${m[1]} Conoscenze`);
    else if (upper) doubt(m.index, m[0], 'Ricordare Conoscenza senza Recall Knowledge');
  });

  // 3. Lore
  each(String.raw`(Conoscenz|CONOSCENZ)([ae]|[AE])`, (m) => {
    const next = (m[1] === 'CONOSCENZ' ? 'SAPIENZ' : 'Sapienz') + m[2];
    const subject = /^\s*\(/.test(it.slice(m.index + m[0].length));
    const otherKnowledge = !trust && en !== null && /\bknowledge\b/i.test(en.replace(new RegExp(RECALL_EN, 'gi'), ''));
    // A inizio frase la maiuscola non dice nulla: con «knowledge» nello stesso testo decide chi rilegge
    const starts = /(?:^|[.!?:>»]\s*)$/.test(it.slice(0, m.index).trimEnd());
    if (has(LORE_EN) && (subject || trust || !otherKnowledge || !starts)) put(m.index, m[0], next);
    else doubt(m.index, m[0], en === null ? 'senza inglese' : has(LORE_EN) ? 'Lore e knowledge nello stesso testo' : 'Conoscenza senza Lore');
  });
  if (!trust && en !== null && LORE_EN.test(en)) {
    each('conoscenz[ae]', (m) => doubt(m.index, m[0], 'minuscola con Lore'));
  }

  // 4. Intimidation, Performance
  for (const [old, next, re] of [['Intimidire', 'Intimidazione', /\bIntimidation\b/i], ['Intrattenere', 'Esibizione', /\bPerformance\b/i]]) {
    each(old, (m) => (has(re) ? put(m.index, m[0], next) : doubt(m.index, m[0], `${old} senza inglese`)));
    if (!trust && en !== null && re.test(en)) each(old.toLowerCase(), (m) => doubt(m.index, m[0], 'minuscola con l’abilità in inglese'));
  }

  each('([Ii])nfiacchiment([oi])', (m) => (has(/\benfeebl/i) ? put(m.index, m[0], `${m[1]}ndeboliment${m[2]}`) : doubt(m.index, m[0], 'senza inglese')));

  // 5. Condizioni: con la maiuscola, oppure in minuscolo ma con il grado o come etichetta di un collegamento
  for (const c of CONDITIONS) {
    each(`([${c.first}])${c.stem}([oaie])`, (m) => {
      const upper = m[1] === c.first[0];
      const rest = it.slice(m.index + m[0].length);
      const graded = /^\s+\d/.test(rest) || (it[m.index - 1] === '{' && /^[^{}]*\}/.test(rest));
      const next = (c.nextFirst ?? c.first)[upper ? 0 : 1] + c.next + m[2];
      // Etichetta di un collegamento alla condizione: l'inglese è il collegamento stesso
      const link = /@UUID\[([^\]]*)\]\{$/.exec(it.slice(0, m.index))?.[1] ?? '';
      if ((has(c.en) || c.en.test(link)) && (upper || graded)) put(m.index, m[0], next);
      else if (upper || (has(c.en) && !trust)) doubt(m.index, m[0], upper ? 'condizione senza inglese' : 'minuscola senza grado');
    });
  }

  // 6. Encumbered: la stessa parola italiana è Overdrive, overcharge, overload
  each('([Ss])ovraccari(?:c([oa])|ch([ie]))', (m) => {
    if (trust) { if (m[1] === 'S') doubt(m.index, m[0], 'Sovraccarico nel codice'); return; }
    if (en === null || !/\bencumbered\b/i.test(en)) { if (en === null) doubt(m.index, m[0], 'senza inglese'); return; }
    if (/over(?:driv|charg|load)/i.test(en)) doubt(m.index, m[0], 'encumbered e overdrive/overcharge insieme');
    else put(m.index, m[0], (m[1] === 'S' ? 'I' : 'i') + 'ngombrat' + (m[2] ?? m[3]));
  });

  // 7. Atteggiamenti: l'aggettivo nuovo ha il genere, che si legge dal nome più vicino (casi riletti tutti)
  const attitude = (index, old, stem) => {
    const feminine = isFeminine(it.slice(0, index));
    const ending = /i$/.test(old) ? (feminine ? 'e' : 'i') : (feminine ? 'a' : 'o');
    const upper = /^\p{Lu}/u.test(old);
    put(index, old, (upper ? stem[0].toUpperCase() : stem[0]) + stem.slice(1) + ending);
  };
  each('[Dd]isponibil[ei]', (m) => {
    if (en === null || trust || !/\bhelpful\b/i.test(en)) return;
    if (/\bavailable\b/i.test(en) && /^d/.test(m[0])) doubt(m.index, m[0], 'helpful e available');
    else attitude(m.index, m[0], 'collaborativ');
  });
  each('[Ss]cortes[ei]', (m) => {
    if (en !== null && !trust && /\bunfriendly\b/i.test(en)) attitude(m.index, m[0], 'maldispost');
    else if (en === null || trust) doubt(m.index, m[0], 'unfriendly');
  });

  // 8. Persistent damage come condizione: solo con le maiuscole
  each('Danni Persistenti', (m) => (has(/\bpersistent\b/i) ? put(m.index, m[0], 'Danno Persistente') : doubt(m.index, m[0], 'senza inglese')));

  edits.sort((a, b) => a.index - b.index);
  return { edits: edits.map((e) => fixBefore(it, e)), doubts };
}

/** Il soggetto di un atteggiamento: vince il nome più vicino fra quelli della stessa frase */
function isFeminine(before) {
  const sentence = before.replace(PROTECTED, ' ').split(/[.;](?:\s|$)/).at(-1);
  // «l'atteggiamento della creatura … diventa», «da Indifferente a …»: concorda con l'atteggiamento
  if (/atteggiamento/.test(sentence) || /(?:^|[\s(])da\s+(?:Ostile|Scortese|Indifferente|Amichevole)\s+a[d]?\s+$/.test(sentence)) return false;
  if (/La maggior parte dei saumen kar è $/.test(sentence)) return true;
  const nouns = [...sentence.matchAll(/(?<!\p{L})(?:(creatur[ae]|persone|persona|nemiche)|(bersagli[o]?|atteggiamento|animal[ei]|PNG|non morto|golem|passo|grado|domovoi|dvorovoi|ovinnik|mimic|discepoli|ammiratori|soggetto|saumen kar|spiriti|locandiere|oste))(?!\p{L})/gu)];
  return Boolean(nouns.at(-1)?.[1]);
}

const BEFORE_VOWEL = { il: 'l', lo: 'l', la: 'l', una: 'un', uno: 'un ', del: 'dell', dello: 'dell', della: 'dell', al: 'all', allo: 'all', alla: 'all', dal: 'dall', dalla: 'dall', nel: 'nell', nella: 'nell', sul: 'sull', sulla: 'sull', i: 'gli ', dei: 'degli ', ai: 'agli ', dai: 'dagli ' };

/** Articolo, preposizione o «e» davanti a una parola che ora comincia per vocale o per e */
function fixBefore(it, edit) {
  const before = /(?<!\p{L})(\p{L}+)\s$/u.exec(it.slice(Math.max(0, edit.index - 12), edit.index));
  if (!before) return edit;
  const word = before[1];
  const widen = (next) => ({ index: edit.index - word.length - 1, old: `${word} ${edit.old}`, next });
  if (/^E/.test(edit.next) && /^[Ee]$/.test(word)) return widen(`${word}d ${edit.next}`);
  if (/^A/.test(edit.next) && /^[Aa]$/.test(word)) return widen(`${word}d ${edit.next}`);
  const vowelNow = /^[AEIOUaeiou]/.test(edit.next) && !/^[AEIOUaeiou]/.test(edit.old);
  const form = vowelNow ? BEFORE_VOWEL[word.toLowerCase()] : undefined;
  if (!form) return edit;
  const cased = /^\p{Lu}/u.test(word) ? form[0].toUpperCase() + form.slice(1) : form;
  return widen(cased.endsWith(' ') ? cased + edit.next : `${cased}'${edit.next}`);
}

export function applyEdits(text, edits) {
  let out = '';
  let last = 0;
  for (const e of edits) {
    out += text.slice(last, e.index) + e.next;
    last = e.index + e.old.length;
  }
  return out + text.slice(last);
}

export const renameItalianText = (it, en, phrases) => applyEdits(it, findRenames(it, en, phrases).edits);

/** Nomi interi che contengono una parola del lotto: nuovo nome, o lo stesso se l'inglese non nomina l'abilità o la condizione */
export function buildPhrases(names) {
  const out = new Map();
  const touched = /Conoscenz|Intimidire|Intrattener|Intrattenimento Versatile|nfiacchit|tupefatt|rosciugat|elocizzat|ovraccari|Danni Persistenti/;
  for (const [en, it] of names) {
    if (!touched.test(it) || !/\s/.test(it) || /[({]/.test(it)) continue;
    const next = renameName(en, it);
    // Due inglesi con lo stesso italiano e rese diverse: il testo decide da solo
    if (out.has(it) && out.get(it) !== next) out.set(it, null);
    else if (!out.has(it)) out.set(it, next);
  }
  return new Map([...out].filter(([, next]) => next !== null).sort((a, b) => b[0].length - a[0].length));
}

/** I nomi da riconoscere nei sorgenti: anche con l'apostrofo scritto `\'` */
export const codePhrases = (phrases) => new Map([...phrases, ...CODE_PHRASES]
  .flatMap(([old, next]) => [[old, next], [old.replace(/'/g, "\\'"), next.replace(/'/g, "\\'")]])
  .sort((a, b) => b[0].length - a[0].length));

/** Un nome (talento, oggetto, capacità): vale la stessa regola del testo, con le eccezioni scritte a mano */
export const renameName = (en, it) => NAME_OVERRIDES[en] ?? renameItalianText(it, en);

/** I valori stringa di un JSON grezzo con percorso e posizione (le chiavi si vedono solo nel percorso) */
export function jsonStrings(raw) {
  const out = [];
  let i = 0;
  const ws = () => { while (/\s/.test(raw[i])) i++; };
  const string = () => {
    const start = i++;
    while (raw[i] !== '"') i += raw[i] === '\\' ? 2 : 1;
    i++;
    return { start, end: i, value: JSON.parse(raw.slice(start, i)) };
  };
  const value = (path) => {
    ws();
    if (raw[i] === '"') out.push({ path, ...string() });
    else if (raw[i] === '{' || raw[i] === '[') {
      const close = raw[i] === '{' ? '}' : ']';
      i++;
      for (let n = 0; ; n++) {
        ws();
        if (raw[i] === close) { i++; return; }
        if (raw[i] === ',') { i++; ws(); }
        if (close === '}') { const key = string().value; ws(); i++; value([...path, key]); } else value([...path, n]);
      }
    } else while (i < raw.length && !/[,\]}\s]/.test(raw[i])) i++;
  };
  if (raw.charCodeAt(0) === 0xfeff) i = 1;
  value([]);
  return out;
}

/** Posizione nel testo grezzo di ogni carattere decodificato di una stringa JSON */
function rawOffsets(token) {
  const at = [];
  let i = 1;
  while (i < token.length - 1) {
    at.push(i);
    i += token[i] === '\\' ? (token[i + 1] === 'u' ? 6 : 2) : 1;
  }
  at.push(i);
  return at;
}

/** `english(path)`: inglese del valore, undefined = valore da non toccare (note, testi inglesi, id) */
export function renameJsonText(raw, english, phrases) {
  let out = '';
  let last = 0;
  const report = { edits: [], doubts: [] };
  for (const s of jsonStrings(raw)) {
    const en = english(s.path);
    if (en === undefined) continue;
    const isName = en !== null && typeof en === 'object';
    const { edits, doubts } = isName && NAME_OVERRIDES[en.name] && NAME_OVERRIDES[en.name] !== s.value
      ? { edits: [{ index: 0, old: s.value, next: NAME_OVERRIDES[en.name] }], doubts: [] }
      : findRenames(s.value, isName ? en.name : en, isName ? undefined : phrases);
    const at = rawOffsets(raw.slice(s.start, s.end));
    for (const e of edits) {
      out += raw.slice(last, s.start + at[e.index]) + e.next;
      last = s.start + at[e.index + e.old.length];
      report.edits.push({ ...e, path: s.path, value: s.value, name: isName ? en.name : undefined });
    }
    for (const d of doubts) report.doubts.push({ ...d, path: s.path, value: s.value, en: isName ? en.name : en });
  }
  return { text: out + raw.slice(last), ...report };
}

// ---------------------------------------------------------------------------------------------------------------------------
// File del repo
// ---------------------------------------------------------------------------------------------------------------------------

export function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (name.endsWith('.json')) out.push(path);
  }
  return out;
}

/** Testo inglese dei dati Foundry: descrizione per `_id` (più voci con lo stesso id: unite) */
export function englishIndex(root, cache) {
  if (cache && existsSync(cache)) return new Map(JSON.parse(readFileSync(cache, 'utf8')));
  const byId = new Map();
  for (const dir of ['src/data/pf2e', 'src/data/custom-items']) {
    for (const f of walk(join(root, dir))) {
      let data;
      try { data = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
      if (!data?._id) continue;
      const system = data.system ?? {};
      const parts = [data.name, system.description?.value ?? '', JSON.stringify(system.rules ?? ''), JSON.stringify(system.trainedSkills ?? '')];
      byId.set(data._id, `${byId.get(data._id) ?? ''}\n${parts.join('\n')}`);
    }
  }
  if (cache) writeFileSync(cache, JSON.stringify([...byId]), 'utf8');
  return byId;
}

/** Come si trova l'inglese di ogni valore, per file */
export function englishFor(file, json, byId, deities, cards) {
  const name = (en) => ({ name: en });
  if (/deities\//.test(file)) return (p) => (p.length === 2 ? deities.get(p[0]) ?? null : undefined);
  // [titolo, testo]: i titoli sono nomi liberi, si guardano a mano
  if (/criticaldeck/.test(file)) return (p) => (p[0].startsWith('_') || p.at(-1) === 0 ? undefined : cards.get(`${p[0]}-${p[1]}`) ?? null);
  if (/nomi-duplicati-whitelist|creatures-original|creature-text-lots/.test(file)) return () => undefined;
  if (Array.isArray(json) || !json) return () => undefined;
  return (p) => {
    if (p[0].startsWith('_')) return undefined;
    if (['names', 'strikes', 'abilities', 'traits', 'families'].includes(p[0]) && p.length === 2) return name(p[1]);
    if (p[0] === 'descriptions' && p.length === 2) return byId.get(p[1]) ?? null;
    // Testi delle creature: { en, it } fianco a fianco
    if (p.at(-1) === 'it') return p.slice(0, -1).reduce((o, k) => o[k], json).en ?? null;
    return undefined;
  };
}

const around = (text, index, length, width = 60) =>
  `${text.slice(Math.max(0, index - width), index)}⟦${text.slice(index, index + length)}⟧${text.slice(index + length, index + length + width)}`.replace(/\s+/g, ' ');

/** Tutti i nomi inglese -> italiano dei file JSON e delle tabelle scritte a mano (`'English': { nameIt: '…' }`, `'English': '…'`) */
function allNames(root, files) {
  const names = [];
  for (const f of files) {
    const json = JSON.parse(readFileSync(f, 'utf8'));
    for (const k of ['names', 'abilities']) if (json[k] && !Array.isArray(json[k])) for (const [en, it] of Object.entries(json[k])) if (typeof it === 'string') names.push([en, it]);
  }
  const quoted = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`;
  const entry = new RegExp(String.raw`^\s*${quoted}:\s*(?:\{\s*nameIt:\s*)?${quoted}`, 'gm');
  for (const f of ['src/data/translations.ts', 'src/data/classFeatureNamesIt.ts']) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(entry)) {
      names.push([m[1] ?? m[2], m[3] ?? m[4]].map((s) => s.replace(/\\(.)/g, '$1')));
    }
  }
  return names;
}

function main(argv) {
  const root = resolve('.');
  const flag = (f) => argv.includes(f);
  const args = argv.filter((a) => !a.startsWith('--'));
  const i18n = walk(join(root, 'src/data/i18n'));
  const phrases = buildPhrases(allNames(root, i18n));
  const totals = {};
  const print = (file, report) => {
    if (!report.edits.length && !report.doubts.length) return;
    console.log(`${file}: ${report.edits.length} cambi, ${report.doubts.length} dubbi`);
    for (const e of report.edits) {
      const key = `${e.old} -> ${e.next}`;
      totals[key] = (totals[key] ?? 0) + 1;
      if (e.name && !flag('--quiet-names')) console.log(`  NOME ${e.name}: ${e.value} [${key}]`);
      if (flag('--contexts')) console.log(`  = ${around(e.value, e.index, e.old.length)} => ${e.next}`);
    }
    if (flag('--doubts')) for (const d of report.doubts) console.log(`  ? ${d.reason} | ${d.path?.join('/') ?? ''} | ${around(d.value, d.index, d.word.length)}`);
  };
  let changed = 0;
  let doubts = 0;
  if (flag('--code')) {
    const known = codePhrases(phrases);
    for (const file of args) {
      const raw = readFileSync(file, 'utf8');
      const r = findRenames(raw, 'trust', known);
      const report = { edits: r.edits.map((e) => ({ ...e, value: raw })), doubts: r.doubts.map((d) => ({ ...d, value: raw })) };
      print(file, report);
      changed += r.edits.length;
      doubts += r.doubts.length;
      if (!flag('--dry') && r.edits.length) writeFileSync(file, applyEdits(raw, r.edits), 'utf8');
    }
  } else {
    const byId = englishIndex(root, argv.find((a) => a.startsWith('--index='))?.slice(8));
    const deities = new Map();
    for (const f of walk(join(root, 'src/data/pf2e/deities'))) {
      const slug = f.split(/[\\/]/).at(-1).replace(/\.json$/, '');
      deities.set(`deity-${slug}`, readFileSync(f, 'utf8'));
    }
    const cards = new Map();
    for (const f of walk(join(root, 'src/data/pf2e/criticaldeck'))) {
      const m = /critical-(hit|fumble)-deck-(\d+)\.json$/.exec(f);
      if (m) cards.set(`${m[1]}-${m[2]}`, readFileSync(f, 'utf8'));
    }
    for (const f of i18n) {
      const file = relative(root, f).replace(/\\/g, '/');
      const raw = readFileSync(f, 'utf8');
      const r = renameJsonText(raw, englishFor(file, JSON.parse(raw), byId, deities, cards), phrases);
      print(file, r);
      changed += r.edits.length;
      doubts += r.doubts.length;
      if (!flag('--dry') && r.text !== raw) { JSON.parse(r.text); writeFileSync(f, r.text, 'utf8'); }
    }
  }
  console.log(Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}  ${k}`).join('\n'));
  console.log(`Totale: ${changed} cambi, ${doubts} dubbi${flag('--dry') ? ' (dry-run, nessun file scritto)' : ''}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
