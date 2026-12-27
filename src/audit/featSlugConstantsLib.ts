/**
 * Scanner per i VALORI letterali delle costanti di talenti che non esistono nel loader, e per gli `_id` dei privilegi di classe
 * usati come se fossero id di talento. Gemello di featSlugUnknownLib.ts (stessa funzione di risoluzione `isKnown`, stessa chiave
 * `file::ambito::letterale`): quello vede i confronti con `featId` e gli argomenti degli helper, questo vede le costanti che
 * contengono gli id ma che nessun confronto cita per nome (`GHOST_FEAT_IDS = { DEDICATION: 'ghost-dedication', … }`).
 *
 * Una costante di primo livello (`const NOME = …`, colonna 0) e' una «costante di talenti» quando
 *  - il NOME finisce per FEAT / FEATS / FEAT_ID(S) / FEAT_SLUG(S) (`GHOST_FEAT_IDS`, `MAGUS_FEATS`, `FEAT_IDS`);                    reason `name`
 *  - e' usata come elenco o indice di `featId`: `NOME.includes(… featId …)`, `NOME[chiave].includes(… featId …)` (anche con un cast),
 *    `NOME.has/get(… featId …)`, `NOME[… featId …]`, `featId in NOME`, `f.featId === NOME.slug`, `NOME.some/every/find/filter/map/forEach(…)`
 *    o `for (… of NOME)` con un helper di talenti o `featId` nel corpo, o passata a un helper di talenti (hasFeat, hasEffectiveFeat,
 *    characterHasEffectiveFeatId, featIdMatches…, qualunque funzione con «Feat» nel nome tranne «Feature», un helper locale che li inoltra,
 *    una funzione breve del file che legge `featId`: `hasAny(c, NOME)`);                                                              reason `usage`
 *  - e' una tabella con righe `{ slug: '…', rawId: '…' }` (la coppia slug + rawId/rawIds e' la firma delle tabelle di talenti);   reason `shape`
 * Letterali controllati (solo forme da id: slug minuscolo o `_id` di 16 caratteri, vedi ID_SHAPE):
 *  - array / `new Set([…])`: gli elementi letterali, anche annidati in coppie `['slug', 'id']`;                                    `const-list`
 *  - oggetto: i valori letterali, in array e in oggetti annidati (nome FEAT: qualunque proprieta'; altrimenti solo slug/rawId/id/featId…);
 *                                                                                                                                   `const-object-value`
 *  - le CHIAVI (archetipi, tipi, categorie) solo se la costante e' indicizzata per featId (`NOME[feat.featId]`);                    `const-map-key`
 * NON riconosciuto: costanti non al livello piu' esterno, valori calcolati (`[CHIAVE_ID]: …`), `Object.fromEntries`, costanti importate da un
 * altro file (si scansiona il file in cui sono scritte).
 */
import { stripComments, topLevelScopes, lineOf, unescape } from './featSlugOnlyLib';
import { splitArgs, localFeatHelperNames, type FeatIdKnown, type FeatIdSuggester, type UnknownSlugKind } from './featSlugUnknownLib';

export type ConstantVia = 'const-list' | 'const-object-value' | 'const-map-key';
export type ConstantReason = 'name' | 'usage' | 'shape';

export interface ConstantSlugFinding {
    /** chiave stabile per l'elenco KNOWN: `file::NOME::letterale` */
    key: string;
    file: string;
    /** nome della costante */
    scope: string;
    literal: string;
    via: ConstantVia[];
    reason: ConstantReason[];
    kind: UnknownSlugKind;
    suggestion?: string;
    /** riga della dichiarazione della costante (1-based) */
    line: number;
    /** quante volte il letterale compare nella costante (i segnaposto `'unknown'` si ripetono: la chiave e' una sola, il conteggio e' esatto) */
    count: number;
}

/**
 * Forma di un id di talento nelle costanti: slug minuscolo (con trattini e apostrofi) oppure `_id` Foundry (16 caratteri alfanumerici).
 * Una parola con la maiuscola («Vindication», «FastHealing», «Alchemy») e' un nome o una chiave di regola, non un id: niente falsi positivi
 * sulle tabelle di traduzione. (Le forme camelCase storiche, come `domainFocus`, le vede solo lo scanner dei confronti.)
 */
const ID_SHAPE = /^(?:[a-z0-9][a-z0-9'_-]*|[A-Za-z0-9]{16})$/;
/** Nome di una costante di talenti: finisce per FEAT / FEATS / FEAT_ID(S) / FEAT_SLUG(S) (`GHOST_FEAT_IDS`, `MAGUS_FEATS`, `FEAT_IDS`). */
const FEAT_CONSTANT_NAME = /(?:^|_)FEATS?(?:_(?:IDS?|SLUGS?))?(?:_EXTRA)?$/i;
/** Proprieta' che, in un oggetto annidato di una costante NON chiamata FEAT…, contengono un id di talento. */
const ID_PROPS = /^(?:featSlugs?|featIds?|slugs?|rawIds?|foundryIds?|_id)$/i;
/** Gli helper di talenti (come in featSlugUnknownLib): un uso come argomento rende la costante un elenco di id. */
const HELPER_NAMES = 'has\\w*Feat\\w*|hasActive|characterHas\\w*Feat\\w*|featIdMatches|getFeatById|\\w*[Ff]eat(?!ure)\\w*';
const ITERATORS = '(?:some|every|find|findIndex|filter|map|forEach|flatMap)';
/** Tabella di talenti: righe con `slug: '…'` seguito (nello stesso oggetto) da `rawId(s): …`. */
const FEAT_TABLE_SHAPE = /\bslug\s*:\s*['"][^'"\n]+['"][^{}]{0,160}\brawIds?\s*:|\bfeatSlugs?\s*:\s*['"]/;

/** Parentesi bilanciata (`[`/`{`/`(`) che inizia in `open`: ritorna l'indice della chiusura (rispetta le stringhe), o -1. */
export function closingIndex(text: string, open: number): number {
    let depth = 0;
    let quote: string | null = null;
    for (let i = open; i < text.length; i++) {
        const c = text[i];
        if (quote) {
            if (c === '\\') { i++; continue; }
            if (c === quote) quote = null;
            continue;
        }
        if (c === '\'' || c === '"' || c === '`') { quote = c; continue; }
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return i; }
    }
    return -1;
}

const LITERAL = /^\s*(['"])((?:(?!\1)[^\\\n]|\\.)*)\1\s*(?:as\s+const\s*)?$/;
const literalOf = (s: string): string | undefined => { const m = LITERAL.exec(s); return m ? unescape(m[2]) : undefined; };

/** `chiave: valore` (chiave tra apici o identificatore); spread e chiavi calcolate (`[X]: …`) non sono riconosciuti. */
function propOf(entry: string): { key: string; quoted: boolean; value: string } | undefined {
    const q = /^\s*(['"])((?:(?!\1)[^\\\n]|\\.)+)\1\s*:\s*([^]*)$/.exec(entry);
    if (q) return { key: unescape(q[2]), quoted: true, value: q[3] };
    const id = /^\s*([A-Za-z_$][\w$]*)\s*:\s*([^]*)$/.exec(entry);
    if (id) return { key: id[1], quoted: false, value: id[2] };
    // chiave calcolata `[ANIMIST_FEAT_IDS.X]: 'valore'`: la chiave non e' un letterale, il valore si
    const computed = /^\s*\[[^\]]+\]\s*:\s*([^]*)$/.exec(entry);
    return computed ? { key: '[computed]', quoted: false, value: computed[1] } : undefined;
}

/**
 * I letterali-id di un valore: un letterale, quelli degli array annidati (una coppia `['slug', 'id']` conta solo se TUTTI i suoi elementi
 * sono forme da id: `['Advanced Concoction', 'alchemist']` e' nome + tratto) e quelli degli oggetti annidati nelle proprieta' di id.
 * `anyProp`: costante FEAT_IDS / FEAT_SLUGS (i valori SONO id): un record piatto di soli letterali (`{ companion: 'a', mature: 'b' }`) vale tutto.
 */
function idLiterals(value: string, anyProp: boolean, depth = 0): string[] {
    const v = value.trim().replace(/\s+as\s+const\s*$/, '');
    const lit = literalOf(v);
    if (lit !== undefined) return [lit];
    if (depth > 4) return [];
    if (v.startsWith('[') && v.endsWith(']')) {
        const elements = splitArgs(v.slice(1, -1));
        const lits = elements.map(literalOf);
        if (lits.length > 1 && lits.every(l => l !== undefined) && !lits.every(l => ID_SHAPE.test(l!))) return [];
        return elements.flatMap(e => idLiterals(e, anyProp, depth + 1));
    }
    if (v.startsWith('{') && v.endsWith('}')) {
        const props = splitArgs(v.slice(1, -1)).map(propOf);
        const flat = anyProp && props.length > 0 && props.every(p => p !== undefined && literalOf(p.value) !== undefined);
        return props.flatMap(p => {
            if (!p) return [];
            if (flat || ID_PROPS.test(p.key)) return idLiterals(p.value, anyProp, depth + 1);
            // `id` / `ids` sono spesso id di risorse o di righe: contano solo se sono un `_id` Foundry (16 caratteri)
            if (/^ids?$/i.test(p.key)) return idLiterals(p.value, anyProp, depth + 1).filter(l => /^[A-Za-z0-9]{16}$/.test(l));
            // oggetto annidato (`feat: { slug: 'x', rawId: 'y' }`): si scende, con lo stesso filtro sulle proprieta'
            if (p.value.trim().startsWith('{')) return idLiterals(p.value, anyProp, depth + 1);
            return [];
        });
    }
    return [];
}

interface Declaration { name: string; line: number; shape: 'array' | 'object' | 'map'; inner: string }

/** Costanti di primo livello (colonna 0) con un inizializzatore array / Set / Map / oggetto. */
function topLevelConstants(text: string): Declaration[] {
    const out: Declaration[] = [];
    const decl = /^(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::\s*[^=\n]+?)?\s*=\s*/gm;
    for (const m of text.matchAll(decl)) {
        let start = (m.index ?? 0) + m[0].length;
        // Object.freeze( … ), new Set( … ), new Map( … ): si guarda il contenuto
        let wrapper: 'set' | 'map' | 'freeze' | undefined;
        const w = /^(?:new\s+(Set|Map)(?:<[^>(]*>)?\(|Object\.freeze\()/.exec(text.slice(start));
        if (w) { wrapper = w[1] === 'Set' ? 'set' : w[1] === 'Map' ? 'map' : 'freeze'; start += w[0].length; while (/\s/.test(text[start] ?? '')) start++; }
        const open = text[start];
        if (open !== '[' && open !== '{') continue;
        const close = closingIndex(text, start);
        if (close < 0) continue;
        const shape: Declaration['shape'] = wrapper === 'map' ? 'map' : open === '[' ? 'array' : 'object';
        out.push({ name: m[1], line: lineOf(text, m.index ?? 0), shape, inner: text.slice(start + 1, close) });
    }
    return out;
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Come e' usata la costante nel resto del file: elenco di id, indice per featId, o per niente. `helpers`: nomi di helper locali che inoltrano. */
function usageOf(text: string, name: string, helpers: string[]): { list: boolean; index: boolean } {
    const n = escapeRe(name);
    const helper = `(?:${[HELPER_NAMES, ...helpers].join('|')})`;
    const list =
        // `NOME.includes(…featId)`, `NOME[k].includes(…)`, `(NOME[k] as readonly string[]).includes(…)`
        new RegExp(`\\b${n}(?:\\s*\\[[^\\]]*\\])?(?:\\s+as\\s+[\\w\\s<>\\[\\]]+)?\\)?\\.(?:includes|has)\\([^)]*featId`).test(text)
        // `{ ids: NOME }` / `{ featIds: NOME }`: la costante riempie una proprieta' di id di una riga di tabella
        || new RegExp(`\\b(?:ids|featIds?|slugs|rawIds)\\s*:\\s*${n}\\b`).test(text)
        // `f.featId === NOME.slug` / `NOME.id === f.featId`
        || new RegExp(`featId\\s*[!=]==?\\s*${n}\\b`).test(text)
        || new RegExp(`\\b${n}\\b[\\w.\\[\\]]*\\s*[!=]==?\\s*[\\w$.?]*featId\\b`).test(text)
        || new RegExp(`\\b${helper}\\s*\\([^)]*\\b${n}\\b`).test(text)
        || new RegExp(`\\b${n}(?:\\s*\\[[^\\]]*\\])?\\.${ITERATORS}\\([^]{0,300}?(?:featId|\\b${helper}\\s*\\()`).test(text)
        || new RegExp(`\\bof\\s+${n}\\b[^]{0,300}?(?:featId|\\b${helper}\\s*\\()`).test(text);
    const index =
        new RegExp(`\\b${n}\\s*\\??\\.?\\[[^\\]]*featId`).test(text)
        || new RegExp(`featId\\s+in\\s+${n}\\b`).test(text)
        || new RegExp(`\\b${n}\\.(?:get|has)\\([^)]*featId`).test(text);
    return { list, index };
}

export function scanConstantFeatValues(file: string, source: string, isKnown: FeatIdKnown, suggest: FeatIdSuggester = () => undefined): ConstantSlugFinding[] {
    const text = stripComments(source);
    const lines = text.split('\n');
    const scopes = topLevelScopes(lines);
    // helper locali che inoltrano a un helper di base, e funzioni brevi del file che leggono `featId` (`hasAny(c, ids) => … ids.includes(f.featId)`)
    const helpers = [...localFeatHelperNames(text, scopes, lines).keys()];
    for (const s of scopes) {
        if (s.end - s.start + 1 > 12 || helpers.includes(s.name) || !/^[A-Za-z_$][\w$]*$/.test(s.name)) continue;
        const body = lines.slice(s.start, s.end + 1).join('\n');
        if (/^\s*(?:export\s+)?(?:async\s+)?(?:function\b|const\s+\w+\s*(?::[^=]+)?=\s*(?:async\s*)?\()/.test(body) && /\bfeatId\b/.test(body)) helpers.push(s.name);
    }
    const found = new Map<string, ConstantSlugFinding>();

    const report = (name: string, literal: string, line: number, via: ConstantVia, reason: ConstantReason): void => {
        if (!ID_SHAPE.test(literal) || isKnown(literal)) return;
        const key = `${file}::${name}::${literal}`;
        const existing = found.get(key);
        if (existing) {
            existing.count++;
            if (!existing.via.includes(via)) existing.via.push(via);
            if (!existing.reason.includes(reason)) existing.reason.push(reason);
            return;
        }
        const s = suggest(literal);
        found.set(key, { key, file, scope: name, literal, via: [via], reason: [reason], kind: s?.kind ?? 'none', suggestion: s?.slug, line: line + 1, count: 1 });
    };

    for (const d of topLevelConstants(text)) {
        const byName = FEAT_CONSTANT_NAME.test(d.name);
        const use = usageOf(text.replace(new RegExp(`^(?:export\\s+)?(?:const|let)\\s+${escapeRe(d.name)}\\b`, 'm'), ''), d.name, helpers);
        const byShape = FEAT_TABLE_SHAPE.test(d.inner);
        // il nome/l'uso/la forma dicono che i VALORI sono id di talento; le CHIAVI (archetipi, tipi, categorie) lo sono solo se indicizzate per featId
        const asValues = byName || use.list || byShape;
        if (!asValues && !use.index) continue;
        const reason: ConstantReason = byName ? 'name' : use.list || use.index ? 'usage' : 'shape';
        // FEAT_IDS / FEAT_SLUGS: i valori sono id; *_FEATS: le chiavi sono i talenti e i valori possono essere qualunque cosa
        const anyProp = byName && /(?:IDS?|SLUGS?)$/i.test(d.name);
        const entries = splitArgs(d.inner);

        if (d.shape === 'array') {
            if (!asValues) continue;
            for (const e of entries) for (const lit of idLiterals(e, false)) report(d.name, lit, d.line, 'const-list', reason);
        } else if (d.shape === 'map') {
            // new Map([['slug', v], …]): le coppie `['slug', v]`; la chiave e' un id solo se la mappa e' indicizzata per featId
            if (!use.index) continue;
            for (const p of entries) {
                const first = splitArgs(p.trim().replace(/^\[/, ''))[0];
                const lit = first === undefined ? undefined : literalOf(first);
                if (lit !== undefined) report(d.name, lit, d.line, 'const-map-key', reason);
            }
        } else {
            for (const e of entries) {
                const p = propOf(e);
                if (!p) continue;
                if (use.index && (p.quoted || /^[a-z]/.test(p.key))) report(d.name, p.key, d.line, 'const-map-key', reason);
                if (asValues) for (const lit of idLiterals(p.value, anyProp)) report(d.name, lit, d.line, 'const-object-value', reason);
            }
        }
    }
    return [...found.values()].sort((a, b) => a.key.localeCompare(b.key));
}

// ============================================================
// _id (e slug) dei privilegi di classe usati come id di talento
// ============================================================

export interface ClassFeatureRef { id: string; slug: string; name: string; classes: string[] }

export interface ClassFeatureUse {
    key: string;
    file: string;
    scope: string;
    literal: string;
    /** `id`: e' l'`_id` Foundry del privilegio (inequivocabile); `slug`: e' lo slug di un privilegio che non e' anche uno slug di talento */
    match: 'id' | 'slug';
    feature: string;
    classes: string[];
    via: string[];
    lines: number[];
}

/**
 * Letterali usati come id di talento (confronti con featId, argomenti degli helper, elenchi, proprieta' `featId:`, costanti di talenti) che sono
 * in realta' un privilegio di classe. `isFeat` dice se un letterale e' anche un talento (slug o `_id` nel loader): in quel caso non e' un caso
 * (Surprise Attack esiste sia come privilegio del Ladro sia come talento dell'Assassino: lo slug e' ambiguo e non si giudica).
 */
export function classFeatureUses(
    file: string,
    literals: ReadonlyArray<{ scope: string; literal: string; via: string[]; lines: number[] }>,
    byId: ReadonlyMap<string, ClassFeatureRef>,
    bySlug: ReadonlyMap<string, ClassFeatureRef>,
    isFeat: FeatIdKnown,
): ClassFeatureUse[] {
    const out = new Map<string, ClassFeatureUse>();
    for (const l of literals) {
        if (isFeat(l.literal)) continue;
        const byIdHit = byId.get(l.literal);
        const hit = byIdHit ?? bySlug.get(l.literal);
        if (!hit) continue;
        const key = `${file}::${l.scope}::${l.literal}`;
        const prev = out.get(key);
        if (prev) {
            for (const v of l.via) if (!prev.via.includes(v)) prev.via.push(v);
            for (const n of l.lines) if (!prev.lines.includes(n)) prev.lines.push(n);
            continue;
        }
        out.set(key, { key, file, scope: l.scope, literal: l.literal, match: byIdHit ? 'id' : 'slug', feature: hit.name, classes: hit.classes, via: [...l.via], lines: [...l.lines] });
    }
    return [...out.values()].sort((a, b) => a.key.localeCompare(b.key));
}
