/**
 * Scanner per i rilevatori di talenti che riconoscono un talento SOLO per slug (o solo per Foundry `_id`).
 * Un `featId` salvato può essere l'una o l'altra forma (AGENTS.md «Feat / item identifiers»): un confronto con un solo
 * identificativo fa perdere l'effetto quando il personaggio ha l'altra forma. Funzione pura: il test (featSlugOnly.audit.test.ts)
 * le passa il sorgente e un resolver sui dati reali; i test fissi le passano sorgenti finti.
 *
 * Riconosciuto (per ogni letterale che corrisponde a un talento reale):
 *  - confronti `x.featId === 'slug'` / `!==` / `==` (anche `'slug' === x.featId`);
 *  - array / Set inline di letterali con `.includes(…featId…)` / `.has(…featId…)`;
 *  - array / Set definiti come `const NOME = [...] | new Set([...])` e usati con `NOME.includes(…featId…)` / `NOME.has(…featId…)`.
 * Un caso è a posto se nello stesso punto compare l'altro identificativo (come letterale nella stessa funzione / nello stesso
 * array) oppure, entro ±2 righe, un helper che risolve entrambe le forme: `getFeatById(`, `featIdMatches(`, `characterHasFeatId(`.
 * NON riconosciuto: `switch (x.featId) { case 'slug': … }`, confronti con variabili (non letterali), `grantedBy`.
 */

export interface ResolvedFeatLiteral {
    /** forma in cui è scritto il letterale */
    kind: 'slug' | 'rawId';
    /** l'altra forma dello stesso talento */
    counterpart: string;
}

/** Il letterale è lo slug (o il `_id`) di un talento reale che ha entrambe le forme? */
export type FeatLiteralResolver = (literal: string) => ResolvedFeatLiteral | undefined;

export interface FeatIdFinding {
    /** chiave stabile per l'elenco KNOWN: `file::ambito::letterale` */
    key: string;
    file: string;
    scope: string;
    literal: string;
    kind: 'slug-only' | 'rawid-only';
    counterpart: string;
    /** righe (1-based) in cui compare il confronto */
    lines: number[];
}

const HELPER = /\b(getFeatById|featIdMatches|characterHasFeatId)\s*\(/;

/** Sostituisce commenti con spazi (stesse righe/colonne) per non contare letterali dentro i commenti. */
export function stripComments(source: string): string {
    // Il testo tenuto si copia a pezzi (`slice`), non carattere per carattere: una stringa costruita con `out += c` e' un albero di milioni di nodi
    // che il garbage collector e le regex pagano caro quando 960 file restano in memoria (misurato nel report sf2-audit-componenti).
    const parts: string[] = [];
    let keepFrom = 0;
    let i = 0;
    let quote: string | null = null;
    const length = source.length;
    while (i < length) {
        const c = source[i];
        const n = source[i + 1];
        if (quote) {
            if (c === '\\') { i += 2; continue; }
            if (c === quote) quote = null;
            // una stringa con apici singoli o doppi non attraversa una riga: l'apostrofo di un testo JSX («l'utente», «don't») non apre una stringa infinita
            else if (c === '\n' && quote !== '`') quote = null;
            i++;
            continue;
        }
        if (c === '\'' || c === '"' || c === '`') { quote = c; i++; continue; }
        if (c === '/' && n === '/') {
            parts.push(source.slice(keepFrom, i));
            let j = i;
            while (j < length && source[j] !== '\n') j++;
            parts.push(' '.repeat(j - i));
            keepFrom = j;
            i = j;
            continue;
        }
        if (c === '/' && n === '*') {
            parts.push(source.slice(keepFrom, i));
            let j = i;
            let blank = '';
            while (j < length && !(source[j] === '*' && source[j + 1] === '/')) { blank += source[j] === '\n' ? '\n' : ' '; j++; }
            parts.push(`${blank}  `);
            j += 2;
            keepFrom = j;
            i = j;
            continue;
        }
        i++;
    }
    parts.push(source.slice(keepFrom));
    return parts.join('');
}

export interface Scope { name: string; start: number; end: number }

/** Dichiarazioni al livello più esterno (colonna 0): ogni ambito va da una all'altra. */
export function topLevelScopes(lines: string[]): Scope[] {
    const scopes: Scope[] = [];
    const decl = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|class|enum)\s+([A-Za-z_$][\w$]*)/;
    lines.forEach((line, i) => {
        const m = decl.exec(line);
        if (m) scopes.push({ name: m[1], start: i, end: lines.length - 1 });
    });
    for (let k = 0; k < scopes.length - 1; k++) scopes[k].end = scopes[k + 1].start - 1;
    if (!scopes.length) scopes.push({ name: '<file>', start: 0, end: lines.length - 1 });
    return scopes;
}

export const scopeAt = (scopes: Scope[], line: number): Scope =>
    scopes.find(s => line >= s.start && line <= s.end) ?? { name: '<file>', start: 0, end: line };

export const lineOf = (text: string, index: number): number => text.slice(0, index).split('\n').length - 1;

export const unescape = (s: string): string => s.replace(/\\(['"\\])/g, '$1');

export const stringLiterals = (text: string): string[] => [...text.matchAll(/(['"])((?:(?!\1)[^\\\n]|\\.)*)\1/g)].map(m => unescape(m[2]));

/** `const NOME_MAIUSCOLO = 'letterale'` (anche esportate): serve a riconoscere `featId === VERSATILE_FONT_ID` come l'altra forma. */
export function collectStringConstants(source: string, into: Map<string, string> = new Map(), alreadyStripped = false): Map<string, string> {
    for (const m of (alreadyStripped ? source : stripComments(source)).matchAll(/\bconst\s+([A-Z][A-Z0-9_]*)\s*(?::\s*string)?\s*=\s*(['"])([^'"\n]+)\2/g)) into.set(m[1], m[3]);
    return into;
}

/** `alreadyStripped`: `source` e' gia' passato da `stripComments` (l'audit lo fa una volta sola per file e lo riusa per le costanti e per la scansione). */
export function scanFeatIdSource(file: string, source: string, resolve: FeatLiteralResolver, constants: ReadonlyMap<string, string> = new Map(), alreadyStripped = false): FeatIdFinding[] {
    const text = alreadyStripped ? source : stripComments(source);
    const lines = text.split('\n');
    const scopes = topLevelScopes(lines);
    const found = new Map<string, FeatIdFinding>();

    const helperNear = (line: number): boolean => lines.slice(Math.max(0, line - 2), line + 3).some(l => HELPER.test(l));
    const report = (literal: string, line: number, scope: Scope, counterpartInSameGroup: boolean, helperOk: boolean): void => {
        const info = resolve(literal);
        if (!info || counterpartInSameGroup || helperOk) return;
        const scopeText = unescape(lines.slice(scope.start, scope.end + 1).join('\n'));
        // l'altro identificativo scritto altrove nella stessa funzione conta come «trattato»
        if (new RegExp(`(['"])${info.counterpart.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\1`).test(scopeText)) return;
        // ... oppure tramite una costante (VERSATILE_FONT_ID) il cui valore è l'altra forma
        for (const id of scopeText.match(/\b[A-Z][A-Z0-9_]*\b/g) ?? []) if (constants.get(id) === info.counterpart) return;
        const key = `${file}::${scope.name}::${literal}`;
        const existing = found.get(key);
        if (existing) { if (!existing.lines.includes(line + 1)) existing.lines.push(line + 1); return; }
        found.set(key, {
            key, file, scope: scope.name, literal, kind: info.kind === 'slug' ? 'slug-only' : 'rawid-only',
            counterpart: info.counterpart, lines: [line + 1],
        });
    };

    // 1) confronti diretti featId === 'x'  /  'x' === featId
    // (solo accesso a membro `.featId`: una variabile locale `featId` puo' essere gia' normalizzata, non e' il valore salvato)
    for (const re of [/\.featId\s*[!=]==?\s*(['"])((?:(?!\1)[^\\\n]|\\.)+)\1/g, /(['"])((?:(?!\1)[^\\\n]|\\.)+)\1\s*[!=]==?\s*[\w$.?]*\.featId\b/g]) {
        for (const m of text.matchAll(re)) {
            const line = lineOf(text, m.index ?? 0);
            report(unescape(m[2]), line, scopeAt(scopes, line), false, helperNear(line));
        }
    }

    // 2) array / Set inline con .includes(...featId...) / .has(...featId...)
    const inline = /(?:\[|new\s+Set(?:<[^>]*>)?\(\s*\[)((?:\s*(?:'[^'\n]*'|"[^"\n]*")\s*,?)+)\s*\]\s*\)?\s*\.(?:includes|has)\(([^)]*)\)/g;
    for (const m of text.matchAll(inline)) {
        if (!/featId/.test(m[2]) || HELPER.test(m[2])) continue;
        const line = lineOf(text, m.index ?? 0);
        const literals = stringLiterals(m[1]);
        for (const lit of literals) {
            const info = resolve(lit);
            report(lit, line, scopeAt(scopes, line), !!info && literals.includes(info.counterpart), helperNear(line));
        }
    }

    // 3) const NOME = [...] | new Set([...]) usata con NOME.includes(...featId...) / NOME.has(...featId...)
    const decls = /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*(?:new\s+Set(?:<[^>]*>)?\(\s*)?\[([^\]]*)\]/g;
    for (const m of text.matchAll(decls)) {
        const name = m[1];
        const use = new RegExp(`\\b${name}\\.(?:includes|has)\\(([^)]*)\\)`, 'g');
        const uses = [...text.matchAll(use)].filter(u => /featId/.test(u[1]) && !HELPER.test(u[1]));
        if (!uses.length) continue;
        const literals = stringLiterals(m[2]);
        const declLine = lineOf(text, m.index ?? 0);
        for (const lit of literals) {
            const info = resolve(lit);
            report(lit, declLine, { name, start: declLine, end: declLine }, !!info && literals.includes(info.counterpart), false);
        }
    }

    return [...found.values()].sort((a, b) => a.key.localeCompare(b.key));
}
