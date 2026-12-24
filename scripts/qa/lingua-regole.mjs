// Regole del controllo di lingua nel DOM (scripts/qa/lingua.mjs). Pure: nessun browser, nessun I/O oltre alla whitelist.
// Una stringa dell'interfaccia italiana può violare:
//   inglese-funzionale  parole funzionali inglesi (the, of, with, your, you, and, ...)
//   sigla-inglese       sigle/etichette inglesi (HP, AC, DC, STR, gp, Level, Rank, ...)
//   grezzo              pattern non risolti (@UUID, @Damage, {..}, chiavi i18n, customPack:, undefined, [object Object], ...)
// Le eccezioni (nomi propri, marchi) stanno in lingua-whitelist.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** Parole funzionali che in italiano non esistono (niente "a", "in", "e", "per", "non", "come": sono italiane). */
const FUNZIONALI_FORTI = new Set(['the', 'of', 'with', 'your', 'you', 'and', 'for', 'is', 'are', 'can', 'may', 'must', 'when', 'if', 'from', 'within', 'that', 'this', 'which', 'these', 'those', 'into', 'until', 'while', 'after', 'before', 'each', 'than', 'their', 'its', 'has', 'have', 'been', 'will', 'does', 'also', 'only', 'one', 'two']);
/** Parole più deboli: contano solo insieme a un'altra parola funzionale. */
const FUNZIONALI_DEBOLI = new Set(['to', 'or', 'by', 'an', 'it', 'at', 'on', 'be', 'as', 'not', 'any', 'all', 'up', 'out', 'his', 'her', 'was', 'were', 'no']);

/** Sigle e parole d'interfaccia inglesi (maiuscole/minuscole significative, parola intera). */
const SIGLE = [
  'HP', 'AC', 'DC', 'STR', 'DEX', 'CON', 'WIS', 'CHA', 'GP', 'SP', 'CP', 'PP', 'Gp', 'Sp', 'Cp', 'Pp', 'gp', 'sp', 'cp', 'pp', 'Lv', 'LVL', 'XP',
  'Level', 'Rank', 'Bulk', 'Cantrip', 'Cantrips', 'Spell', 'Spells', 'Feat', 'Feats', 'Skill', 'Skills', 'Save', 'Saves',
  'Fort', 'Ref', 'Will', 'Perception', 'Initiative', 'Armor', 'Shield', 'Weapon', 'Weapons', 'Damage', 'Attack', 'Strike',
  'Focus', 'Heritage', 'Ancestry', 'Background', 'Class', 'Trait', 'Traits', 'Range', 'Duration', 'Cost', 'Requirements', 'Trigger',
  'Frequency', 'Effect', 'Effects', 'Critical', 'Success', 'Failure', 'Heightened', 'Prerequisites', 'Access', 'Speed',
];
const RE_SIGLE = new RegExp('(?<![\\p{L}\\d_])(' + SIGLE.join('|') + ')(?![\\p{L}\\d_])', 'u');

/** Pattern grezzi: nome, regex. */
const GREZZI = [
  ['uuid', /@UUID\[|@Compendium\[|@Damage\[|@Check\[|@Template\[|@Localize\[|@Embed\[/],
  ['doppio-quadro', /\[\[[^\]]*\]\]/],
  ['graffe', /\{[^}]*\}|\{|\}/],
  ['chiave-i18n', /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9_-]+){1,}$/],
  ['foundry-key', /\bPF2E\.[A-Za-z0-9_.]+/],
  ['prefisso-interno', /\b(customPack|custom-pack|item|feat|spell|class|ancestry|heritage|background|weapon|armor|shield):[A-Za-z0-9_-]+/],
  ['perform', /\bPerform:/],
  ['valore-non-risolto', /(^|[^\p{L}\d_])(undefined|null|NaN|\[object Object\])([^\p{L}\d_]|$)/u],
  ['tag-html', /<\/?[a-z][a-z0-9]*(\s[^>]*)?>/i],
  ['entita-html', /&(nbsp|amp|lt|gt|quot|#\d+);/],
];

let _wl;
/** Carica lingua-whitelist.json: { stringhe: [{testo, motivo}], parole: [{parola, motivo}], schemi: [{regex, flags, motivo}] } */
export function caricaWhitelist(file = path.join(HERE, 'lingua-whitelist.json')) {
  if (_wl && file === _wl.file) return _wl;
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  _wl = {
    file,
    stringhe: new Set((j.stringhe || []).map((x) => x.testo)),
    parole: new Set((j.parole || []).map((x) => x.parola)),
    schemi: (j.schemi || []).map((x) => new RegExp(x.regex, x.flags || 'u')),
  };
  return _wl;
}

const tokens = (s) => s.match(/[\p{L}][\p{L}'’-]*/gu) || [];

/** Analizza UNA stringa. Ritorna un array di { regola, dettaglio } (vuoto = pulita). */
export function analizza(testo, wl = caricaWhitelist()) {
  const out = [];
  let t = testo.trim();
  if (t.length < 2) return out;
  if (wl.stringhe.has(t)) return out;
  // Gli schemi della whitelist tolgono le occorrenze dal testo prima dell'analisi (con ^…$ escludono l'intera stringa).
  for (const r of wl.schemi) t = t.replace(r, ' ');
  if (t.trim().length < 2) return out;

  for (const [nome, re] of GREZZI) {
    const m = t.match(re);
    if (m) out.push({ regola: 'grezzo', dettaglio: `${nome}: ${m[0].slice(0, 40)}` });
  }

  const parole = tokens(t).filter((w) => !wl.parole.has(w));
  // Le parole TUTTE MAIUSCOLE sono abbreviazioni italiane (FOR = Forza, COS, DES, SAG, CAR, CD, CA): non sono parole funzionali.
  const minuscole = parole.filter((w) => !(w.length >= 2 && w === w.toUpperCase())).map((w) => w.toLowerCase());
  const forti = [...new Set(minuscole.filter((w) => FUNZIONALI_FORTI.has(w)))];
  const deboli = [...new Set(minuscole.filter((w) => FUNZIONALI_DEBOLI.has(w)))];
  // Una sola parola forte in una frase lunga basta ("the" in un nome inglese); le deboli contano solo con una forte.
  if (forti.length >= 1 && (forti.length + deboli.length >= 2 || parole.length <= 6)) {
    out.push({ regola: 'inglese-funzionale', dettaglio: [...forti, ...deboli].join(', ') });
  } else if (deboli.length >= 3) {
    out.push({ regola: 'inglese-funzionale', dettaglio: deboli.join(', ') });
  }

  // Sigle: sul testo intero (prende anche "HP:" o "CA/HP"); la whitelist per parola esclude i termini decisi dal progetto.
  const sigle = new Set();
  for (const m of t.matchAll(new RegExp(RE_SIGLE.source, 'gu'))) if (!wl.parole.has(m[1])) sigle.add(m[1]);
  if (sigle.size) out.push({ regola: 'sigla-inglese', dettaglio: [...sigle].join(', ') });
  return out;
}
