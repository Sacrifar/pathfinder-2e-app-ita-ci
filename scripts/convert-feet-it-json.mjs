// Converte le distanze in piedi (ft, piedi, feet, foot) in metri nei valori dei
// file src/data/i18n/*.it.json. Decisione utente 2026-11-15: in italiano le
// distanze sono in METRI, 5 ft = 1,5 m (metri = piedi x 0,3, un decimale,
// virgola decimale, niente ",0").
//
// Uso:  node scripts/convert-feet-it-json.mjs [--dry] [cartella]
// (cartella predefinita: src/data/i18n). Lo script riscrive i file SOLO se il
// testo cambia, byte per byte uguale altrove (fine riga, indentazione, ordine).
//
// La funzione `convertFeetInItalianText` e' pura ed esportata (test in
// src/utils/convertFeetItJson.test.ts).

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Spazio: spazio normale, NBSP, NBSP stretto, oppure la loro forma escapata in JSON.
const SP = String.raw`(?:\s|\\u00a0|\\u202f)`;
const NUM = String.raw`\d+(?:[.,]\d+)*`;
// Separatori tra numeri di uno stesso elenco/intervallo: "-", "–", ", ", " o ", " a ", " e ".
const SEP = String.raw`(?:${SP}*[-–]${SP}*|,${SP}+|${SP}+(?:o|e|a|oppure|fino a|or|to|and)${SP}+)`;
const UNIT = String.raw`(?:ft|piedi|feet|foot)`;
// Superfici e volumi ("10 ft quadrati", "5 ft cubi", "1 piede cubo") non sono distanze:
// si moltiplica per 0,09 (m²) o 0,027 (m³) e la parola "quadrati/cubi" cade.
const AREA_UNIT = String.raw`(?:ft|piedi|feet|foot)(?:${SP}+quadrat[oi]|${SP}+cub(?:o|i|ic[oi]))|piede${SP}+cubo`;
// Il numero non deve far parte di una parola/ID/decimale piu' lungo ("2d6", "a4f", "1.5").
const GROUP_RE = new RegExp(
  String.raw`(?:(?<![A-Za-z0-9_.,/])|(?<=\\u[0-9a-fA-F]{4})|(?<=\\[nrt]))(${NUM}(?:${SEP}${NUM})*)(?:${SP}*[-–]${SP}*|${SP}+|)(${AREA_UNIT}|${UNIT})(?![A-Za-z0-9_])`,
  'g',
);
const NUM_RE = new RegExp(NUM, 'g');
// Parti da non toccare: annotazioni Foundry @UUID[...], @Template[...], @Damage[...], @Check[...]
// e i tiri in linea [[...]] (i loro parametri sono funzionali, non testo mostrato).
const PROTECTED_RE = /@[A-Za-z]+\[[^\]]*\]|\[\[[^\]]*\]\]/g;

/** Piedi -> metri (x 0,3), un decimale, virgola decimale, punto per le migliaia. */
export function feetToMetersText(feet) {
  const tenths = Math.round(feet * 3);
  const intPart = Math.floor(tenths / 10);
  const dec = tenths % 10;
  const intText = intPart >= 1000 ? String(intPart).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(intPart);
  return dec === 0 ? intText : `${intText},${dec}`;
}

/** Piedi quadrati/cubi -> m²/m³ (x 0,09 / x 0,027), fino a 2/3 decimali senza zeri finali. */
function scaledText(value, factor, decimals) {
  const scale = 10 ** decimals;
  const units = Math.round(value * factor * scale);
  const intPart = Math.floor(units / scale);
  const frac = String(units % scale).padStart(decimals, '0').replace(/0+$/, '');
  const intText = intPart >= 1000 ? String(intPart).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(intPart);
  return frac ? `${intText},${frac}` : intText;
}

/** "30" -> 30, "1.000" / "1,000" -> 1000, "2,5" -> 2.5. */
function parseNumber(text) {
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(text)) return Number(text.replace(/[.,]/g, ''));
  return Number(text.replace(',', '.'));
}

function convertGroups(text) {
  return text.replace(GROUP_RE, (_all, group, unit) => {
    if (/quadrat/.test(unit)) {
      return `${group.replace(NUM_RE, (n) => scaledText(parseNumber(n), 0.09, 2))} m²`;
    }
    if (/cub/.test(unit)) {
      return `${group.replace(NUM_RE, (n) => scaledText(parseNumber(n), 0.027, 3))} m³`;
    }
    return `${group.replace(NUM_RE, (n) => feetToMetersText(parseNumber(n)))} m`;
  });
}

// "9 metri (30 ft)" / "9 m (30 piedi)" -> "9 metri" / "9 m" (il valore in piedi e' ridondante).
const METRIC_THEN_FEET_RE = new RegExp(
  String.raw`(\d+(?:,\d+)?${SP}+(?:m|metri))${SP}*\(${SP}*${NUM}${SP}*[-–]?${SP}*${UNIT}${SP}*\)`,
  'g',
);
// "30 ft (9 m)" dopo la conversione diventa "9 m (9 m)": si tiene una sola volta.
const DUPLICATE_METERS_RE = new RegExp(
  String.raw`(\d+(?:,\d+)?)${SP}+(m|metri)${SP}*\(${SP}*\1${SP}+(?:m|metri)${SP}*\)`,
  'g',
);

/**
 * Converte le distanze in piedi di un testo italiano in metri, lasciando intatti
 * HTML, annotazioni Foundry (@UUID/@Template/@Damage/@Check), tiri in linea,
 * miglia, la parola "piedi" del corpo e "ft" senza numero.
 */
export function convertFeetInItalianText(text) {
  if (typeof text !== 'string' || !/ft|piedi|feet|foot/.test(text)) return text;
  let out = '';
  let last = 0;
  PROTECTED_RE.lastIndex = 0;
  const pieces = [];
  for (const m of text.matchAll(PROTECTED_RE)) {
    pieces.push({ text: text.slice(last, m.index), protectedPart: false });
    pieces.push({ text: m[0], protectedPart: true });
    last = m.index + m[0].length;
  }
  pieces.push({ text: text.slice(last), protectedPart: false });
  // Le parti protette fanno da separatore: i testi liberi si convertono uno per uno,
  // ma le regole sui duplicati guardano anche attraverso i confini, quindi si lavora
  // sul testo intero sostituendo le parti protette con segnaposto.
  const holders = [];
  let joined = '';
  for (const p of pieces) {
    if (p.protectedPart) {
      holders.push(p.text);
      joined += `\u0000${holders.length - 1}\u0000`;
    } else joined += p.text;
  }
  joined = joined.replace(METRIC_THEN_FEET_RE, '$1');
  joined = convertGroups(joined);
  joined = joined.replace(DUPLICATE_METERS_RE, '$1 $2');
  out = joined.replace(/\u0000(\d+)\u0000/g, (_a, i) => holders[Number(i)]);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Altre misure anglosassoni (lotto «unità metriche», decisione utente 2026-12-06): pollici, libbre, once, galloni,
// pinte, iarde, gradi Fahrenheit. Coerenti con 1 ft = 30 cm e 1 lb = 0,5 kg: 12 pollici = 1 piede = 30 cm,
// 16 once = 1 libbra, 8 pinte = 1 gallone (= 8 libbre d'acqua = 4 kg = 4 L), 3 piedi = 1 iarda.
// ---------------------------------------------------------------------------------------------

const WORD_VALUES = {
  un: 1, uno: 1, una: 1, mezzo: 0.5, mezza: 0.5, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8,
  nove: 9, dieci: 10, dodici: 12, quindici: 15, venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, cento: 100, mille: 1000,
};
const NUM_WORD = Object.keys(WORD_VALUES).sort((a, b) => b.length - a.length).join('|');
// «1-1/2», «1/2», «3.000», «2,5», «1 1/2» non servono qui; numeri a parole: «un», «mezzo», «due»…
const IMP_NUM = String.raw`(?:\d+-\d+/\d+|\d+/\d+|\d+(?:[.,]\d+)*|(?:${NUM_WORD})(?![A-Za-zàèéìòù]))`;
const IMP_SEP = String.raw`(?:${SP}*[-–]${SP}*|${SP}+(?:o|e|a|oppure|fino a)${SP}+)`;
// Intervallo o elenco con la stessa unità: «3-5», «10 o 15», «1, 2 o 3»; una virgola da sola non lega due numeri («livello 5, 10 libbre»).
const impGroup = String.raw`${IMP_NUM}(?:(?:,${SP}+${IMP_NUM})+${SP}+(?:o|e|oppure)${SP}+${IMP_NUM}|(?:${IMP_SEP}${IMP_NUM})*)`;
// Eccezioni: «Pugno da un Pollice» (nome del talento).
const IMP_NOT_AFTER = String.raw`(?<!Pugno${SP}(?:da|a)${SP})`;
const IMP_UNITS = [
  // [forma italiana, fattore, unità, soglia per passare all'unità maggiore, unità maggiore, fattore], eccezioni dopo la parola
  // superficie: «1 pollice quadrato» = 6,25 cm²
  { re: String.raw`pollic[ei]${SP}+quadrat[oi]`, factor: 6.25, unit: 'cm²' },
  // «un quarto di pollice» = 6 mm, «tre quarti di pollice» = 18 mm; «un quarto di gallone» = 1 L
  { re: String.raw`quart[oi]${SP}+di${SP}+pollic[ei]`, factor: 6, unit: 'mm' },
  { re: String.raw`quart[oi]${SP}+di${SP}+gallone`, factor: 1, unit: 'L' },
  { re: String.raw`pollic[ei](?!${SP}+(?:verde|invece))`, factor: 2.5, unit: 'cm', big: { at: 100, div: 100, unit: 'm' } },
  { re: String.raw`libbr[ae]`, factor: 0.5, unit: 'kg' },
  { re: String.raw`onc(?:e|ia)`, factor: 30, unit: 'g', big: { at: 1000, div: 1000, unit: 'kg' } },
  { re: String.raw`gallon[ei]`, factor: 4, unit: 'L' },
  { re: String.raw`pint[ae](?!${SP}+al${SP}+pub)`, factor: 0.5, unit: 'L' },
  { re: String.raw`iard[ae]`, factor: 0.9, unit: 'm' },
];

/** «3.000» / «3,000» → 3000, «2,5» → 2.5, «1-1/2» → 1.5, «1/2» → 0.5, «mezzo» → 0.5. */
function parseImperialNumber(token) {
  const word = WORD_VALUES[token.toLowerCase()];
  if (word !== undefined) return word;
  let m = /^(\d+)-(\d+)\/(\d+)$/.exec(token);
  if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
  m = /^(\d+)\/(\d+)$/.exec(token);
  if (m) return Number(m[1]) / Number(m[2]);
  return parseNumber(token);
}

/** Formato italiano: virgola decimale, punto per le migliaia, al massimo `decimals` decimali, senza zeri finali. */
export function formatItalianNumber(value, decimals = 2) {
  const scale = 10 ** decimals;
  const units = Math.round(value * scale);
  const intPart = Math.floor(units / scale);
  const frac = String(units % scale).padStart(decimals, '0').replace(/0+$/, '');
  const intText = intPart >= 1000 ? String(intPart).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(intPart);
  return frac ? `${intText},${frac}` : intText;
}

function convertImperialGroups(text) {
  let out = text;
  for (const u of IMP_UNITS) {
    const re = new RegExp(
      String.raw`(?:(?<![A-Za-z0-9_.,/àèéìòù])|(?<=\\u[0-9a-fA-F]{4})|(?<=\\[nrt]))${IMP_NOT_AFTER}(${impGroup})${SP}+${u.re}(?![A-Za-z0-9_àèéìòù])`,
      'gi',
    );
    out = out.replace(re, (_all, group) => {
      const values = [...group.matchAll(new RegExp(IMP_NUM, 'gi'))].map((m) => parseImperialNumber(m[0]) * u.factor);
      const big = u.big && Math.max(...values) >= u.big.at;
      const unit = big ? u.big.unit : u.unit;
      let i = 0;
      return `${group.replace(new RegExp(IMP_NUM, 'gi'), () => formatItalianNumber(big ? values[i++] / u.big.div : values[i++]))} ${unit}`;
    });
  }
  return out;
}

/**
 * Converte pollici, libbre, once, galloni, pinte, iarde e gradi Fahrenheit di un testo italiano in misure metriche
 * (1 pollice = 2,5 cm, 1 libbra = 0,5 kg, 1 oncia = 30 g, 1 gallone = 4 L, 1 pinta = 0,5 L, 1 iarda = 0,9 m,
 * °C = (°F − 32) × 5/9). Stessa protezione di `convertFeetInItalianText` per annotazioni Foundry e tiri in linea.
 */
export function convertImperialInItalianText(text) {
  if (typeof text !== 'string' || !/pollic|libbr|onc(?:e|ia)|gallon|pint[ae]|iard|°\s?F/i.test(text)) return text;
  const holders = [];
  let last = 0;
  let joined = '';
  for (const m of text.matchAll(PROTECTED_RE)) {
    joined += text.slice(last, m.index);
    holders.push(m[0]);
    joined += `\u0000${holders.length - 1}\u0000`;
    last = m.index + m[0].length;
  }
  joined += text.slice(last);
  // «70° F (21° C)» → «21 °C»; «90° F» / «90° Fahrenheit» → «32 °C»; «-200°F» → «-129 °C» (spazio prima di °C, come il glossario)
  joined = joined.replace(/[-−]?\d+\s?°\s?F(?:ahrenheit)?\s*\(\s*([-−]?\d+)\s?°\s?C\s*\)/g, '$1 °C');
  joined = joined.replace(/(?:(?<!\w)([-−]))?(?<!\d)(\d+)\s?°\s?F(?:ahrenheit)?(?![A-Za-z])/g, (_a, sign, f) => `${Math.round(((sign ? -Number(f) : Number(f)) - 32) * 5 / 9)} °C`);
  joined = convertImperialGroups(joined);
  return joined.replace(/\u0000(\d+)\u0000/g, (_a, i) => holders[Number(i)]);
}

/**
 * Applica la conversione ai soli VALORI stringa di un testo JSON grezzo (le chiavi
 * restano intatte, anche se contengono "10-foot"). Il resto del file e' identico byte
 * per byte. Ritorna il nuovo testo e il numero di stringhe cambiate.
 */
export function convertJsonText(raw) {
  let changed = 0;
  const out = raw.replace(/"(?:[^"\\]|\\.)*"/g, (token, offset) => {
    const after = raw.slice(offset + token.length, offset + token.length + 16);
    if (/^\s*:/.test(after)) return token; // chiave
    const inner = token.slice(1, -1);
    const next = convertFeetInItalianText(convertImperialInItalianText(inner));
    if (next === inner) return token;
    changed++;
    return `"${next}"`;
  });
  return { text: out, changed };
}

function main(argv) {
  const dry = argv.includes('--dry');
  const dirArg = argv.find((a) => !a.startsWith('--')) ?? 'src/data/i18n';
  const dir = resolve(dirArg);
  const files = readdirSync(dir).filter((f) => f.endsWith('.it.json'));
  let total = 0;
  for (const f of files) {
    const path = join(dir, f);
    const raw = readFileSync(path, 'utf8');
    const { text, changed } = convertJsonText(raw);
    total += changed;
    console.log(`${f}: ${changed} stringhe cambiate`);
    if (!dry && text !== raw) writeFileSync(path, text, 'utf8');
  }
  console.log(`Totale: ${total} stringhe${dry ? ' (dry-run, nessun file scritto)' : ''}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
