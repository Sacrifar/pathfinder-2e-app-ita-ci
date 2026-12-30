/**
 * Ordine e seme del banco (progetto §2.3): lo stesso piano sul PC e in CI. Niente `Math.random`, niente date, niente `localeCompare`
 * (dipende dalle impostazioni della macchina): i nomi si confrontano per codice e i pareggi si sciolgono col seme.
 */

export const confronta = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** FNV-1a a 32 bit: impronta stabile di una stringa */
export function impronta(testo: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 0x01000193);
    return h >>> 0;
}

export function mulberry32(seme: number): () => number {
    let a = seme >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Il posto di un nome nei pareggi: dipende solo dal seme e dal nome, non dall'ordine in cui si chiede */
export const sorte = (seme: number, nome: string): number => mulberry32(impronta(`${seme}|${nome}`))();
