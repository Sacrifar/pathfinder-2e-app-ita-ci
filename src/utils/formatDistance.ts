/**
 * Distanze nell'interfaccia: in inglese restano in piedi (ft), in italiano si
 * mostrano in metri (decisione utente 2026-11-15: 5 ft = 1,5 m, virgola decimale).
 */

import { convertImperialInItalianText, type ImperialConvertOptions } from './imperialToMetricIt';

type Lang = 'en' | 'it' | string;

/** Piedi → metri (5 ft = 1,5 m). Arrotonda a un decimale per evitare errori di virgola mobile. */
export function feetToMeters(feet: number): number {
    return Math.round(feet * 0.3 * 10) / 10;
}

/** Metri → piedi, arrotondato al multiplo di 5 ft più vicino (9 m = 30 ft, 1,5 m = 5 ft). */
export function metersToFeet(meters: number): number {
    return Math.round(meters / 0.3 / 5) * 5 || 0;
}

/** Testo digitato in un campo in metri ("9", "1,5", "1.5") → numero; undefined se vuoto o non numerico. */
export function parseMetersInput(raw: string): number | undefined {
    const s = raw.trim().replace(',', '.');
    if (s === '' || !/^[-+]?\d*\.?\d*$/.test(s)) return undefined;
    const n = Number(s);
    return Number.isFinite(n) ? n : undefined;
}

/**
 * Valore di un campo di inserimento distanza → piedi da salvare.
 * it: il testo è in metri (virgola o punto) e viene convertito; en: è già in piedi.
 */
export function inputToFeet(raw: string, language: Lang): number | undefined {
    if (language !== 'it') {
        const n = raw.trim() === '' ? undefined : Number(raw);
        return n !== undefined && Number.isFinite(n) ? n : undefined;
    }
    const m = parseMetersInput(raw);
    return m === undefined ? undefined : metersToFeet(m);
}

/**
 * Al blur di un campo distanza in italiano: un testo non numerico e non ammesso («-», «abc») torna al valore valido
 * salvato; un valore fuori dai limiti viene riportato a minimo/massimo. `isWord` riconosce le parole ammesse («land»).
 * `feet` è il valore salvato (in piedi); restituisce testo da mostrare e piedi da salvare.
 */
export function normalizeDistanceOnBlur(
    draft: string, feet: number | undefined, opts: { min?: number; max?: number; isWord?: (s: string) => boolean } = {},
): { draft: string; feet: number | undefined } {
    const { min = -Infinity, max = Infinity, isWord } = opts;
    const clamp = (n: number) => Math.min(max, Math.max(min, n));
    if (isWord?.(draft)) return { draft, feet };
    const typed = inputToFeet(draft, 'it');
    const current = typed ?? feet;
    if (typed === undefined && draft.trim() === '' && (current === undefined || clamp(current) === current)) return { draft, feet };
    if (current === undefined) return { draft: '', feet };
    const valid = clamp(current);
    return { draft: formatMetersNumber(valid), feet: valid };
}

/** Numero di metri in formato italiano ("1,5", "9"). */
export function formatMetersNumber(feet: number): string {
    return String(feetToMeters(feet)).replace('.', ',');
}

/** Distanza completa: it → "1,5 m"; en → "5 ft". */
export function formatDistance(feet: number, language: Lang): string {
    return language === 'it' ? `${formatMetersNumber(feet)} m` : `${feet} ft`;
}

/** Solo l'unità: it → "m"; en → "ft". Da usare con un numero già convertito. */
export function distanceUnit(language: Lang): string {
    return language === 'it' ? 'm' : 'ft';
}

/** Numero di una distanza nella lingua dell'interfaccia (it: metri con virgola; en: piedi). */
export function distanceNumber(feet: number, language: Lang): string {
    return language === 'it' ? formatMetersNumber(feet) : String(feet);
}

/** Miglia → chilometri (1 mile = 1,5 km), formato italiano: «1,5», «7,5», «1.500». */
function kilometersFromMiles(miles: number): string {
    const [whole, decimals] = String(Math.round(miles * 1.5 * 10) / 10).split('.');
    return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${decimals ? `,${decimals}` : ''}`;
}

/**
 * Rete di sicurezza per testi italiani scritti con distanze in piedi:
 * "9 m (30 ft)" / "9 m / 30 ft" → "9 m"; "30 ft", "30 piedi", "20-foot" → metri; miglia → km; e (decisione 2026-12-06)
 * pollici → cm, libbre → kg, once → g, galloni/pinte → L, iarde → m, °F → °C (vedi `imperialToMetricIt.ts`).
 * Non tocca i testi inglesi: chiamarla solo per `language === 'it'`.
 */
export function convertFeetInItalianText(text: string, options?: ImperialConvertOptions): string;
export function convertFeetInItalianText(text: string | undefined, options?: ImperialConvertOptions): string | undefined;
export function convertFeetInItalianText(input: string | undefined, options: ImperialConvertOptions = {}): string | undefined {
    if (input === undefined) return undefined;
    // Pollici, libbre, once, galloni, pinte, iarde, °F: stessa regola, in `imperialToMetricIt.ts` (decisione utente 2026-12-06)
    const text = convertImperialInItalianText(input, options);
    // Miglia (1 mile = 1,5 km, come la portata degli incantesimi): «1 mile» → «1,5 km», «5 miles» → «7,5 km», «1,000 miles» → «1.500 km»
    const withMiles = /\d[-\s]*(?:miles?|miglia|miglio)\b/i.test(text)
        ? text.replace(/(\d+(?:,\d{3})*(?:\.\d+)?)[-\s]*(?:miles?|miglia|miglio)\b/gi, (_m, n: string) => `${kilometersFromMiles(Number(n.replace(/,/g, '')))} km`)
        : text;
    if (!/\d[-\s]*(?:ft|feet|foot|piedi)\b/i.test(withMiles)) return withMiles;
    return withMiles
        .replace(/(\d+(?:,\d+)?\s*(?:metri|m)\b)\s*(?:\/\s*\d+\s*(?:ft|piedi)\b|\(\s*\d+\s*(?:ft|piedi)\b\.?\s*\))/g, '$1')
        // "10 o 15 ft", "da 5 a 10 ft", "5-10 ft": ogni numero dell'elenco va convertito
        // "10, 15 o 20 ft": virgole ammesse tra i numeri dell'elenco (ma non "1,5": serve lo spazio dopo la virgola)
        .replace(/(\d+(?:(?:,\s+|\s*(?:\bo\b|\be\b|\ba\b|-|–|\bor\b|\bto\b)\s*)\d+)*)[-\s]*(?:ft|feet|foot|piedi)\b/gi,
            (_m, nums: string) => `${nums.replace(/\d+/g, n => formatMetersNumber(Number(n)))} m`);
}

/**
 * Per l'inglese mostrato al posto dell'italiano (descrizione senza traduzione): `convertFeetInItalianText` sul testo, ma lasciando
 * intatte le parti tecniche delle annotazioni Foundry (`@UUID[…Ladder (10-foot)]`, `@Template[…|distance:30]`) e i tiri in linea
 * `[[/r …]]`, che sono chiavi di ricerca e non testo mostrato; l'etichetta `{…}` che segue l'annotazione si converte.
 */
export function convertMeasuresInFallbackText(text: string): string {
    if (!/\d/.test(text)) return text;
    const holders: string[] = [];
    const masked = text.replace(/@[A-Za-z]+\[[^\]]*\]|\[\[[^\]]*\]\]/g, (m) => `${holders.push(m) - 1}`);
    // l'inglese scrive le migliaia con la virgola («1,000 feet»): senza spazio dopo la virgola il convertitore italiano leggerebbe «1,0»
    const converted = convertFeetInItalianText(masked.replace(/\b\d{1,3}(?:,\d{3})+(?=[-\s]*(?:feet|foot|ft)\b)/gi, (n) => n.replace(/,/g, '')), { english: true });
    return converted === masked ? text : converted.replace(/(\d+)/g, (_m, i: string) => holders[Number(i)]);
}

/** Applica `convertFeetInItalianText` a ogni valore stringa di una tabella di testi italiani. */
export function convertFeetInItalianRecord<T extends Record<string, string>>(table: T): T {
    return Object.fromEntries(Object.entries(table).map(([k, v]) => [k, convertFeetInItalianText(v)])) as T;
}
