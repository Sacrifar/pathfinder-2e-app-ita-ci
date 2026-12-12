/**
 * Scanner per i controlli di classe fatti su TESTO invece che con `getClassIdByName('Fighter')` / `isXxx`.
 * `Character.classId` è l'id Foundry della classe («uJ5aCzlw34GGdWjp»), mai il nome o lo slug: un confronto con una parola non scatta mai,
 * e un id scritto a mano (`character.classId === 'x8iwnpdLbfcoZkHA'`) funziona solo finché i dati non cambiano (AGENTS.md: «never hard-code
 * class Foundry IDs»). Caso reale: `hasConfidentEvasion` dello Spadaccino (`classId.toLowerCase().includes('swashbuckler')`) non era mai vera.
 * Funzione pura: il test (classIdText.audit.test.ts) le passa il sorgente e due resolver sui dati reali; i test fissi (classIdTextLib.audit.test.ts)
 * le passano sorgenti finti.
 *
 * Riconosciuto, su un'espressione che finisce in `classId` (`character.classId`, `c?.classId`, una variabile `classId`), anche con
 * `.toLowerCase()` / `?.toLowerCase()` dopo:
 *  - confronti `===` / `!==` / `==` / `!=` con un letterale (anche con il letterale a sinistra);                               via `compare`
 *  - `.includes('x')` / `.startsWith('x')` / `.endsWith('x')` / `.indexOf('x')` sul classId;                                  via `string-method`
 *  - `['a', 'b'].includes(…classId)` con un array di letterali;                                                               via `list-includes`
 *  - proprietà `classIds: ['id', …]` (registri di dati con id di classe a mano);                                              via `classIds-property`
 *  - `switch (…classId) { case 'x': … }`;                                                                                     via `switch-case`
 *  - confronto del classId con una COSTANTE `const X_CLASS_ID = '…'` (valore letterale della costante);                       via `constant`
 *  - QUALUNQUE letterale uguale a un id di classe reale in codice non di test (costanti, mappe, `case`, array, chiavi di oggetto); via `id-literal`
 *  - `className` (variabile o espressione che finisce in `className`, anche con `.toLowerCase()`) confrontata con un letterale che NON è il
 *    nome esatto di una classe del loader (typo), oppure passata per `toLowerCase()` e confrontata con un letterale che ha maiuscole
 *    («Bard»): il confronto non scatta mai;                                                                                       via `className-compare`
 * Tipo del caso (`kind`):
 *  - `text`: il letterale NON è un id di classe del loader (parola, nome, slug) confrontato con un classId: il controllo non scatta mai
 *    (salvo un ramo di ripiego sull'id);
 *  - `hardcoded-id`: il letterale è un id Foundry di una classe reale scritto a mano: funziona, ma va letto con `getClassIdByName`;
 *  - `unknown-name`: `className` confrontato con un letterale che non è il nome esatto di nessuna classe del loader.
 * NON riconosciuto: confronti con variabili locali non costanti, template string. I nomi risolti dai dati con `getClassNameById` /
 * `selectedClass.name` e confrontati con il NOME ESATTO (`className === 'Bard'`) sono il modello del repo e non sono casi.
 */
import { stripComments, topLevelScopes, scopeAt, lineOf, unescape, collectStringConstants, type Scope } from './featSlugOnlyLib';

export type ClassIdVia = 'compare' | 'string-method' | 'list-includes' | 'classIds-property' | 'switch-case' | 'constant' | 'id-literal' | 'className-compare';
export type ClassIdKind = 'text' | 'hardcoded-id' | 'unknown-name';

export interface ClassIdFinding {
    /** chiave stabile per l'elenco KNOWN: `file::ambito::letterale` */
    key: string;
    file: string;
    scope: string;
    literal: string;
    kind: ClassIdKind;
    via: ClassIdVia;
    /** righe (1-based) in cui compare */
    lines: number[];
}

/** Il letterale è l'id Foundry di una classe del loader? */
export type IsClassId = (literal: string) => boolean;
/** Il letterale è il nome ESATTO (maiuscole comprese) di una classe del loader? */
export type IsClassName = (literal: string) => boolean;

const QUOTED = `(['"])((?:(?!\\1)[^\\\\\\n]|\\\\.)*)\\1`;
const ID_CHAIN = String.raw`(?:[A-Za-z_$][\w$]*\??\.)*classId`;
const NAME_CHAIN = String.raw`(?:[A-Za-z_$][\w$]*\??\.)*className`;
const LOWER = String.raw`(?:\??\.toLowerCase\(\))?`;
const OP = String.raw`(?:===|!==|==|!=)`;
const CONST_NAME = String.raw`[A-Z][A-Z0-9_]*`;

const RE_COMPARE_RIGHT = new RegExp(`\\b${ID_CHAIN}${LOWER}\\s*${OP}\\s*${QUOTED}`, 'g');
const RE_COMPARE_LEFT = new RegExp(`${QUOTED}\\s*${OP}\\s*${ID_CHAIN}\\b`, 'g');
const RE_METHOD = new RegExp(`\\b${ID_CHAIN}${LOWER}\\??\\.(?:includes|startsWith|endsWith|indexOf)\\(\\s*${QUOTED}`, 'g');
const RE_LIST_INCLUDES = new RegExp(String.raw`\[([^\]\n]*)\]\s*\.includes\(\s*` + ID_CHAIN + String.raw`\b`, 'g');
const RE_CLASSIDS_PROP = /\bclassIds\s*[:=]\s*\[([^\]\n]*)\]/g;
const RE_CONST_RIGHT = new RegExp(`\\b${ID_CHAIN}${LOWER}\\s*${OP}\\s*(${CONST_NAME})\\b`, 'g');
const RE_CONST_LEFT = new RegExp(`\\b(${CONST_NAME})\\s*${OP}\\s*${ID_CHAIN}\\b`, 'g');
const RE_SWITCH = new RegExp(String.raw`\bswitch\s*\(\s*` + ID_CHAIN + LOWER + String.raw`\s*\)\s*\{`, 'g');
const RE_NAME_RIGHT = new RegExp(`\\b${NAME_CHAIN}${LOWER}\\s*${OP}\\s*${QUOTED}`, 'g');
const RE_NAME_LEFT = new RegExp(`${QUOTED}\\s*${OP}\\s*${NAME_CHAIN}${LOWER}\\b`, 'g');

const literalsOf = (list: string): string[] => [...list.matchAll(new RegExp(QUOTED, 'g'))].map(m => unescape(m[2]));

/** Corpo di un blocco `{ … }` che inizia in `open` (indice della graffa di apertura). */
function blockBody(text: string, open: number): string {
    let depth = 0;
    for (let i = open; i < text.length; i++) {
        if (text[i] === '{') depth++;
        else if (text[i] === '}' && --depth === 0) return text.slice(open + 1, i);
    }
    return text.slice(open + 1);
}

/** Tutti i casi di un sorgente. `isClassId` decide `hardcoded-id` o `text`; `isClassName` serve ai confronti su `className`. */
export function scanClassIdText(file: string, source: string, isClassId: IsClassId, isClassName: IsClassName = () => true): ClassIdFinding[] {
    const clean = stripComments(source);
    const lines = clean.split('\n');
    const scopes: Scope[] = topLevelScopes(lines);
    const constants = collectStringConstants(source);
    const byKey = new Map<string, ClassIdFinding>();
    const add = (index: number, literal: string, via: ClassIdVia, forceKind?: ClassIdKind) => {
        if (!literal) return;
        const line = lineOf(clean, index);
        const scope = scopeAt(scopes, line).name;
        const key = `${file}::${scope}::${literal}`;
        const kind: ClassIdKind = forceKind ?? (isClassId(literal) ? 'hardcoded-id' : 'text');
        const found = byKey.get(key);
        if (found) { if (!found.lines.includes(line + 1)) found.lines.push(line + 1); return; }
        byKey.set(key, { key, file, scope, literal, kind, via, lines: [line + 1] });
    };
    for (const m of clean.matchAll(RE_COMPARE_RIGHT)) add(m.index ?? 0, unescape(m[2]), 'compare');
    for (const m of clean.matchAll(RE_COMPARE_LEFT)) add(m.index ?? 0, unescape(m[2]), 'compare');
    for (const m of clean.matchAll(RE_METHOD)) add(m.index ?? 0, unescape(m[2]), 'string-method');
    for (const m of clean.matchAll(RE_LIST_INCLUDES)) for (const lit of literalsOf(m[1])) add(m.index ?? 0, lit, 'list-includes');
    for (const m of clean.matchAll(RE_CLASSIDS_PROP)) for (const lit of literalsOf(m[1])) add(m.index ?? 0, lit, 'classIds-property');
    for (const m of clean.matchAll(RE_CONST_RIGHT)) { const v = constants.get(m[1]); if (v !== undefined) add(m.index ?? 0, v, 'constant'); }
    for (const m of clean.matchAll(RE_CONST_LEFT)) { const v = constants.get(m[1]); if (v !== undefined) add(m.index ?? 0, v, 'constant'); }
    for (const m of clean.matchAll(RE_SWITCH)) {
        const open = (m.index ?? 0) + m[0].length - 1;
        const body = blockBody(clean, open);
        for (const c of body.matchAll(new RegExp(`\\bcase\\s+${QUOTED}\\s*:`, 'g'))) add(open + (c.index ?? 0), unescape(c[2]), 'switch-case');
    }
    for (const m of clean.matchAll(new RegExp(QUOTED, 'g'))) {
        const lit = unescape(m[2]);
        if (isClassId(lit)) add(m.index ?? 0, lit, 'id-literal', 'hardcoded-id');
    }
    for (const re of [RE_NAME_RIGHT, RE_NAME_LEFT]) {
        for (const m of clean.matchAll(re)) {
            const lit = unescape(m[2]);
            // un nome passato per toLowerCase() confrontato con un letterale con maiuscole («Bard») non è mai uguale
            const lowerVsCapital = /toLowerCase/.test(m[0]) && lit !== lit.toLowerCase();
            if (lit && (!isClassName(lit) || lowerVsCapital)) add(m.index ?? 0, lit, 'className-compare', 'unknown-name');
        }
    }
    return [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key));
}
