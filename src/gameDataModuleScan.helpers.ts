/**
 * Funzioni pure dello scan `gameDataModuleScan.test.ts` (fase 8), tenute a parte per poterle provare con un test
 * normale (veloce) invece che solo dentro il test isolato.
 */

/** `import('./x')` con specificatore relativo; il filtro sui tipi `import('./x').Tipo` / `typeof import('./x')` sta in `dynamicImportSpecifiers` */
const DYNAMIC_IMPORT_RE = /import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g;

/** Membri che un VERO import dinamico (una Promise) puo' avere subito dopo `)`: `import('./x').then(...)`; ogni altro `.Nome` e' un tipo */
const PROMISE_MEMBERS = new Set(['then', 'catch', 'finally']);

/**
 * Specificatori relativi degli import dinamici di un sorgente. Non contano le espressioni di tipo:
 * `typeof import('./x')` e `import('./x').Tipo` (es. `type X = import('../types/character').Character`).
 * Un `.then/.catch/.finally` dopo l'import invece e' un import dinamico vero (`lazy(() => import('./x').then(...))`).
 */
export function dynamicImportSpecifiers(text: string): string[] {
    const out: string[] = [];
    for (const m of text.matchAll(DYNAMIC_IMPORT_RE)) {
        const start = m.index ?? 0;
        if (/\btypeof\s+$/.test(text.slice(Math.max(0, start - 20), start))) continue;
        const after = /^\s*\.\s*([A-Za-z_$][\w$]*)/.exec(text.slice(start + m[0].length));
        if (after && !PROMISE_MEMBERS.has(after[1])) continue;
        out.push(m[1]);
    }
    return out;
}

interface GateRange {
    /** il tag di apertura contiene l'attributo `overlay` (fuori dalle graffe) */
    overlay: boolean;
    /** posizione subito dopo il `>` di apertura */
    bodyStart: number;
    /** posizione di `</GameDataGate>` (uguale a bodyStart per un tag autochiuso: nessun figlio) */
    bodyEnd: number;
}

/** Indice del `>` che chiude il tag aperto in `from` (dopo `<Nome`), ignorando i `>` dentro le graffe (`onClose={() => x}`) e le stringhe; null se non trovato */
function openingTagEnd(src: string, from: number): { end: number; selfClosing: boolean; attrs: string } | null {
    let depth = 0;
    let quote: string | null = null;
    let attrs = '';
    for (let i = from; i < src.length; i++) {
        const c = src[i];
        if (quote) {
            if (c === quote) quote = null;
            continue;
        }
        if (c === '"' || c === "'" || c === '`') {
            quote = c;
            continue;
        }
        if (c === '{') depth++;
        else if (c === '}') depth--;
        else if (c === '>' && depth === 0 && src[i - 1] !== '=') return { end: i, selfClosing: src[i - 1] === '/', attrs };
        if (depth === 0) attrs += c;
    }
    return null;
}

/** Tutte le coppie apertura/chiusura di `<GameDataGate ...>` (anche annidate) di un sorgente JSX */
function gateRanges(src: string): GateRange[] {
    const ranges: GateRange[] = [];
    const OPEN = /<GameDataGate(?![\w$])/g;
    for (const m of src.matchAll(OPEN)) {
        const tag = openingTagEnd(src, (m.index ?? 0) + m[0].length);
        if (!tag) continue;
        const overlay = /(?:^|\s)overlay(?=\s|=|\/|$)/.test(tag.attrs);
        const bodyStart = tag.end + 1;
        if (tag.selfClosing) {
            ranges.push({ overlay, bodyStart, bodyEnd: bodyStart });
            continue;
        }
        // chiusura corrispondente: conta aperture e chiusure annidate dello stesso componente
        let depth = 1;
        const TOKEN = /<GameDataGate(?![\w$])|<\/GameDataGate\s*>/g;
        TOKEN.lastIndex = bodyStart;
        let bodyEnd = -1;
        for (let t = TOKEN.exec(src); t; t = TOKEN.exec(src)) {
            if (t[0].startsWith('</')) {
                depth--;
                if (depth === 0) {
                    bodyEnd = t.index;
                    break;
                }
            } else {
                const inner = openingTagEnd(src, t.index + t[0].length);
                if (inner && !inner.selfClosing) depth++;
            }
        }
        if (bodyEnd >= 0) ranges.push({ overlay, bodyStart, bodyEnd });
    }
    return ranges;
}

/**
 * Controllo GATED: ogni `<modalName ...>` renderizzato nel JSX di `src` deve stare dentro (come figlio, anche annidato)
 * un `<GameDataGate overlay ...>`. Ritorna le spiegazioni degli errori (vuoto = ok). Fallisce anche se il modale non e' renderizzato
 * affatto (il controllo non proverebbe nulla) o se `GameDataGate` non c'e'.
 */
export function checkModalInsideGate(src: string, modalName: string): string[] {
    const errors: string[] = [];
    const ranges = gateRanges(src).filter(r => r.overlay);
    const uses = [...src.matchAll(new RegExp(`<${modalName}(?![\\w$])`, 'g'))];
    if (uses.length === 0) return [`<${modalName}> non e' renderizzato: il controllo GATED non prova nulla`];
    if (ranges.length === 0) errors.push('manca un <GameDataGate overlay ...>');
    for (const u of uses) {
        const pos = u.index ?? 0;
        if (!ranges.some(r => pos >= r.bodyStart && pos < r.bodyEnd)) {
            const line = src.slice(0, pos).split('\n').length;
            errors.push(`<${modalName}> alla riga ${line} e' fuori da un <GameDataGate overlay>`);
        }
    }
    return errors;
}
