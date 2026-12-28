/**
 * Chiave dei testi delle creature: foglia senza dipendenze, usata dal programma (ricerca al momento della resa), dagli script di
 * estrazione e dal plugin di Vite che comprime i file spediti (`vite-plugins/creature-texts-compact.ts`).
 *
 * - `normalizeSummonText`: il testo inglese come chiave (spazi, apostrofi, virgolette, «persistent, fire»).
 * - `creatureTextKey`: l'impronta (cyrb53, 53 bit, base 36) del testo normalizzato. Nei file spediti compare solo l'impronta e la
 *   traduzione: l'inglese non viaggia (i sorgenti `.it.json` con `en` restano per chi traduce). Una collisione tra due testi diversi è
 *   un errore del generatore (`assertNoKeyCollisions`) e della guardia in `creatureTextKey.test.ts`.
 */

/**
 * Gli slug dei tipi di danno che stanno davanti a «persistent»: copia di `DAMAGE_TYPES` (src/data/damageTypes.ts) senza «precision» (non è un tipo
 * di danno: l'audit `tipiDanno` lo segnalerebbe in un elenco, e «precision, persistent» non compare in nessun testo). Tenuta uguale da `creatureTextKey.test.ts`.
 */
export const DAMAGE_TYPE_SLUGS_FOR_KEYS: readonly string[] = [
    'bludgeoning', 'piercing', 'slashing', 'bleed', 'fire', 'cold', 'electricity', 'acid', 'sonic', 'force',
    'vitality', 'void', 'spirit', 'mental', 'poison', 'untyped',
];

/** «poison, persistent» (ordine inverso nei dati) -> «persistent poison»; il primo caso copre «persistent, fire» */
const TYPE_THEN_PERSISTENT = new RegExp(`\\b(${DAMAGE_TYPE_SLUGS_FOR_KEYS.join('|')}),\\s*persistent\\b`, 'gi');

/**
 * Spazi singoli, apostrofi e virgolette tipografici resi dritti: la chiave e' la stessa per script e loader. «persistent, fire» e «fire, persistent»
 * valgono «persistent fire»: i lotti, e le creature salvate quando il parser metteva la virgola, trovano la stessa voce del testo reso oggi.
 */
export function normalizeSummonText(text: string): string {
    return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\bpersistent,(?=\s)/gi, 'persistent').replace(TYPE_THEN_PERSISTENT, 'persistent $1').replace(/\s+/g, ' ').trim();
}

/** cyrb53 (dominio pubblico): hash sincrono di 53 bit, uguale in Node e nel browser. */
function cyrb53(text: string): number {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
        const ch = text.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** L'impronta di un testo inglese già normalizzato. */
export function creatureTextKeyOfNormalized(normalized: string): string {
    return cyrb53(normalized).toString(36);
}

/** L'impronta di un testo inglese qualsiasi (lo normalizza). */
export function creatureTextKey(text: string): string {
    return creatureTextKeyOfNormalized(normalizeSummonText(text));
}

/** Lancia se due testi diversi (già normalizzati) hanno la stessa impronta: il generatore e la guardia non devono mai spedire una collisione. */
export function assertNoKeyCollisions(texts: Iterable<string>): void {
    const seen = new Map<string, string>();
    for (const text of texts) {
        const normalized = normalizeSummonText(text);
        const key = creatureTextKeyOfNormalized(normalized);
        const other = seen.get(key);
        if (other !== undefined && other !== normalized) throw new Error(`Collisione di impronte (${key}): «${other.slice(0, 60)}» e «${normalized.slice(0, 60)}»`);
        seen.set(key, normalized);
    }
}
