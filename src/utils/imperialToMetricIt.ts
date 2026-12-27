/**
 * Misure anglosassoni → metriche nei testi italiani (decisione utente 2026-12-06: in italiano ogni misura è metrica).
 * Piedi e miglia le tratta `formatDistance.ts` (5 ft = 1,5 m, 1 miglio = 1,5 km); qui le altre unità, con le stesse proporzioni
 * (1 piede = 30 cm, 1 libbra = 0,5 kg):
 *   - 1 pollice = 2,5 cm (12 pollici = 1 piede = 30 cm); da 100 cm in su si scrive in metri; 1 pollice quadrato = 6,25 cm²
 *   - 1 libbra = 0,5 kg
 *   - 1 oncia = 30 g (16 once = 1 libbra); da 1.000 g in su in kg
 *   - 1 gallone = 4 L (8 pinte; 1 gallone d'acqua pesa 8 libbre = 4 kg); 1 pinta = 0,5 L; 1 quarto di gallone = 1 L
 *   - 1 iarda = 3 piedi = 0,9 m
 *   - gradi: °C = (°F − 32) × 5/9, arrotondato all'intero
 * Formato: virgola decimale, punto per le migliaia, al massimo due decimali, niente zeri finali, unità abbreviata (cm, m, kg, g, L).
 * Ancorata a un numero (cifre, frazioni «1/2», «1-1/2», e in italiano «un/mezzo/due…»): «la once», «un pollice verde»,
 * «una pinta al pub» e «Pugno da un Pollice» (nome del talento) non si toccano.
 * Specchio di `convertImperialInItalianText` in `scripts/convert-feet-it-json.mjs` (che lavora sui file JSON): lo tiene allineato
 * `convertFeetItJson.test.ts`.
 */

const WORD_VALUES: Record<string, number> = {
    un: 1, uno: 1, una: 1, mezzo: 0.5, mezza: 0.5, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8,
    nove: 9, dieci: 10, dodici: 12, quindici: 15, venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, cento: 100, mille: 1000,
};
const NUM_WORD = Object.keys(WORD_VALUES).sort((a, b) => b.length - a.length).join('|');
const DIGITS = String.raw`\d+-\d+/\d+|\d+/\d+|\d+(?:[.,]\d+)*`;
/** Numero in cifre (anche per l'inglese) o a parole (solo per le unità italiane). */
const NUM_IT = String.raw`(?:${DIGITS}|(?:${NUM_WORD})(?![A-Za-zàèéìòù]))`;
const NUM_EN = String.raw`(?:${DIGITS})`;
const SEP = String.raw`(?:\s*[-–]\s*|\s+(?:o|e|a|oppure|fino a|or|to|and)\s+)`;
/** Intervallo o elenco di numeri con la stessa unità: «3-5», «10 o 15», «da 5 a 10», «1, 2 o 3». Una virgola da sola non lega due numeri
 *  («livello 5, 10 libbre» sono due cose diverse): l'elenco con le virgole deve chiudersi con «o / e / or / and». */
const numberGroup = (num: string): string =>
    String.raw`${num}(?:(?:,\s+${num})+\s+(?:o|e|oppure|or|and)\s+${num}|(?:${SEP}${num})*)`;
/** Davanti al numero: né lettere/cifre né punti, virgole e barre (non «2d6 once», non «a4f», non «1.5»). */
const BEFORE = String.raw`(?<![A-Za-z0-9_.,/àèéìòù])(?<!Pugno\s(?:da|a)\s)`;
const AFTER = String.raw`(?![A-Za-z0-9_àèéìòù])`;

interface UnitRule {
    /** Parole italiane (con numero a parole ammesso) e inglesi (solo cifre) della stessa unità. */
    it: string;
    en: string;
    /** Parole italiane che nel testo inglese di ripiego sono parole comuni («once» = una volta): lì si usa questa forma ristretta. */
    itInEnglishText?: string;
    factor: number;
    unit: string;
    /** Sopra questa soglia si passa all'unità maggiore (cm → m, g → kg). */
    big?: { at: number; div: number; unit: string };
}

const RULES: UnitRule[] = [
    { it: String.raw`pollic[ei]\s+quadrat[oi]`, en: String.raw`square\s+inch(?:es)?`, factor: 6.25, unit: 'cm²' },
    // «un quarto di pollice» = 6,25 cm / 25 → 6 mm; «tre quarti di pollice» = 18 mm
    { it: String.raw`quart[oi]\s+di\s+pollic[ei]`, en: String.raw`(?!)`, factor: 6, unit: 'mm' },
    { it: String.raw`pollic[ei](?!\s+(?:verde|invece))`, en: String.raw`inch(?:es)?`, factor: 2.5, unit: 'cm', big: { at: 100, div: 100, unit: 'm' } },
    { it: String.raw`libbr[ae]`, en: String.raw`pounds?|lbs?\.?`, factor: 0.5, unit: 'kg' },
    { it: String.raw`onc(?:e|ia)`, itInEnglishText: String.raw`oncia`, en: String.raw`ounces?|oz\.?`, factor: 30, unit: 'g', big: { at: 1000, div: 1000, unit: 'kg' } },
    { it: String.raw`gallon[ei]`, en: String.raw`gallons?`, factor: 4, unit: 'L' },
    { it: String.raw`pint[ae](?!\s+al\s+pub)`, en: String.raw`pints?`, factor: 0.5, unit: 'L' },
    { it: String.raw`quart[oi]\s+di\s+gallone`, en: String.raw`quarts?`, factor: 1, unit: 'L' },
    { it: String.raw`iard[ae]`, en: String.raw`yards?|yd`, factor: 0.9, unit: 'm' },
];

/** Prima verifica rapida: il testo contiene una di queste parole? (la maggior parte dei testi no). */
const QUICK = /pollic|libbr|onc(?:e|ia)\b|gallon|pint[ae]?\b|quart|iard|\binch|\bpound|\blbs?\b|\bounce|\boz\b|\byards?\b|\byd\b|°\s?F/i;

/** «3.000» / «1,000» → 3000, «2,5» → 2.5, «1-1/2» → 1.5, «1/2» → 0.5, «mezzo» → 0.5. */
function parseNumber(token: string): number {
    const word = WORD_VALUES[token.toLowerCase()];
    if (word !== undefined) return word;
    let m = /^(\d+)-(\d+)\/(\d+)$/.exec(token);
    if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
    m = /^(\d+)\/(\d+)$/.exec(token);
    if (m) return Number(m[1]) / Number(m[2]);
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(token)) return Number(token.replace(/[.,]/g, ''));
    return Number(token.replace(',', '.'));
}

/** Formato italiano: virgola decimale, punto per le migliaia, al massimo `decimals` decimali, senza zeri finali. */
export function formatItalianNumber(value: number, decimals = 2): string {
    const scale = 10 ** decimals;
    const units = Math.round(value * scale);
    const intPart = Math.floor(units / scale);
    const frac = String(units % scale).padStart(decimals, '0').replace(/0+$/, '');
    const intText = intPart >= 1000 ? String(intPart).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(intPart);
    return frac ? `${intText},${frac}` : intText;
}

/** Pollici → centimetri (1 pollice = 2,5 cm). */
export const inchesToCentimeters = (inches: number): number => inches * 2.5;
/** Libbre → chilogrammi (1 libbra = 0,5 kg). */
export const poundsToKilograms = (pounds: number): number => pounds * 0.5;
/** Once → grammi (1 oncia = 30 g). */
export const ouncesToGrams = (ounces: number): number => ounces * 30;
/** Galloni → litri (1 gallone = 4 L). */
export const gallonsToLiters = (gallons: number): number => gallons * 4;
/** Pinte → litri (1 pinta = 0,5 L). */
export const pintsToLiters = (pints: number): number => pints * 0.5;
/** Gradi Fahrenheit → Celsius, intero. */
export const fahrenheitToCelsius = (f: number): number => Math.round((f - 32) * 5 / 9);

const compiled = RULES.map((rule) => {
    const re = (num: string, words: string) => new RegExp(
        `${BEFORE}(${numberGroup(num)})(?:\\s+|-)(?:${words})${AFTER}`, 'gi',
    );
    const itRe = re(NUM_IT, rule.it);
    return { rule, itRe, itReInEnglish: rule.itInEnglishText ? re(NUM_IT, rule.itInEnglishText) : itRe, enRe: re(NUM_EN, rule.en) };
});
const NUM_G_IT = new RegExp(NUM_IT, 'gi');
const PROTECTED = /@[A-Za-z]+\[[^\]]*\]|\[\[[^\]]*\]\]/g;

function convertGroup(group: string, rule: UnitRule, numRe: RegExp): string {
    const values = [...group.matchAll(numRe)].map((m) => parseNumber(m[0]) * rule.factor);
    const big = !!rule.big && Math.max(...values) >= rule.big.at;
    let i = 0;
    const out = group.replace(numRe, () => {
        const v = values[i++];
        return formatItalianNumber(big ? v / rule.big!.div : v);
    });
    return `${out} ${big ? rule.big!.unit : rule.unit}`;
}

/**
 * Pollici, libbre, once, galloni, pinte, quarti, iarde e gradi Fahrenheit di un testo italiano (o dell'inglese mostrato al suo
 * posto: «2 pounds», «6 inches») → misure metriche. Non tocca annotazioni Foundry (`@UUID[…]`, `@Template[…]`) né tiri in linea.
 */
export interface ImperialConvertOptions {
    /** Il testo è l'inglese mostrato al posto dell'italiano: «once» è l'avverbio («1 once per day»), non l'oncia. */
    english?: boolean;
}
export function convertImperialInItalianText(text: string, options?: ImperialConvertOptions): string;
export function convertImperialInItalianText(text: string | undefined, options?: ImperialConvertOptions): string | undefined;
export function convertImperialInItalianText(text: string | undefined, options: ImperialConvertOptions = {}): string | undefined {
    if (text === undefined || !QUICK.test(text)) return text;
    const holders: string[] = [];
    let out = text.replace(PROTECTED, (m) => `${holders.push(m) - 1}`);
    // «70° F (21° C)» → «21 °C»; «90° F» / «90° Fahrenheit» → «32 °C»; «-200°F» → «-129 °C» (spazio prima di °C, come il glossario)
    out = out.replace(/[-−]?\d+\s?°\s?F(?:ahrenheit)?\s*\(\s*([-−]?\d+)\s?°\s?C\s*\)/g, '$1 °C');
    out = out.replace(/(?:(?<!\w)([-−]))?(?<!\d)(\d+)\s?°\s?F(?:ahrenheit)?(?![A-Za-z])/g, (_m, sign: string | undefined, f: string) => `${fahrenheitToCelsius(sign ? -Number(f) : Number(f))} °C`);
    for (const { rule, itRe, itReInEnglish, enRe } of compiled) {
        out = out.replace(options.english ? itReInEnglish : itRe, (_m, group: string) => convertGroup(group, rule, NUM_G_IT));
        out = out.replace(enRe, (_m, group: string) => convertGroup(group, rule, new RegExp(NUM_EN, 'gi')));
    }
    return out.replace(/(\d+)/g, (_m, i: string) => holders[Number(i)]);
}
