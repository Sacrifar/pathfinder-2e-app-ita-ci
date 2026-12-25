/**
 * Scanner per i letterali di talento che NON esistono nel loader («slug ignoti»): un rilevatore scritto con uno slug sbagliato
 * non scatta mai (esempio reale: 'hierophants-power', ma lo slug del loader e' «hierophant's-power», con l'apostrofo).
 * Funzione pura: il test (featSlugUnknown.audit.test.ts) passa il sorgente e un resolver sui dati reali; i test fissi passano
 * sorgenti finti. Complementare a featSlugOnlyLib.ts (che cerca i rilevatori con UNA sola forma dell'id di un talento ESISTENTE).
 *
 * Un letterale e' «usato come id di talento» quando compare:
 *  - in un confronto `x.featId === 'lit'` / `!==` / `==` (anche `'lit' === x.featId`);                         via `featId-compare`
 *  - negli argomenti di un helper di rilevamento: hasFeat(…), hasEffectiveFeat(…), hasActive(…), characterHasFeatId(…),
 *    characterHasEffectiveFeatId(…), featIdMatches(…), getFeatById(…) (e le varianti `has…Feat…`);             via `helper-arg`
 *  - in un array / Set di letterali usato con `.includes(…featId…)` / `.has(…featId…)`, o passato per nome a uno di quegli
 *    helper (`hasActive(c, HIEROPHANT_IDS)`);                                                                    via `id-list`
 *  - come proprieta' di un oggetto `featId: 'lit'` (registri di talenti: devotionSpellSources, …).             via `featId-property`
 *  - come prop JSX dei componenti `featSlugs={['a']}` / `featSlug="a"` / `featId(s)=…` (PlanChoiceSummary);   via `jsx-prop`
 *    scritte come attributi JSX (senza spazi attorno a `=`): NON `const featId = 'x'` ne' i valori di default `featSlugs = []`.
 *    Anche una costante locale passata per nome (`featSlugs={SLUGS}`, `const SLUGS = ['…']` al livello piu' esterno).
 *    Le prop `featSlug(s)` vogliono lo SLUG (PlanChoiceSummary non trova mai il talento con un `_id`): con `slugOf` un `_id` esistente e' un caso
 *    `kind: 'raw-id'` (suggerito lo slug). Le prop `featId(s)` accettano entrambi.
 *    Limite: una costante importata da un altro file e passata per nome non si segue.
 *    NON le prop `ids={[…]}` (prefissi di slot del piano), le chiavi i18n `t('…')`, `className`, `id`/`data-testid` del DOM, i nomi di icone.
 * Il letterale e' a posto se `isKnown(lit)` (slug o Foundry `_id` esistente nel loader). Altrimenti e' un caso; `suggest`
 * propone lo slug vero quando differisce solo per apostrofi/punteggiatura/maiuscole.
 * NON riconosciuto: `switch (x.featId) { case 'slug': … }`, letterali in variabili locali, template string, `grantedBy`.
 */
import { stripComments, topLevelScopes, scopeAt, lineOf, unescape, stringLiterals, type Scope } from './featSlugOnlyLib';

export type UnknownSlugVia = 'featId-compare' | 'helper-arg' | 'id-list' | 'featId-property' | 'jsx-prop';
/** `raw-id`: il letterale ESISTE ma e' un `_id` Foundry dove il contesto vuole lo SLUG (prop JSX `featSlug(s)`: PlanChoiceSummary confronta solo lo slug). */
export type UnknownSlugKind = 'apostrophe' | 'normalized' | 'none' | 'raw-id';

export interface FeatIdSuggestion { slug: string; kind: Exclude<UnknownSlugKind, 'none' | 'raw-id'> }

export interface UnknownSlugFinding {
    /** chiave stabile per l'elenco KNOWN: `file::ambito::letterale` */
    key: string;
    file: string;
    scope: string;
    literal: string;
    via: UnknownSlugVia[];
    /** `apostrophe`: lo slug vero differisce solo per gli apostrofi; `normalized`: solo per punteggiatura/maiuscole; `none`: nessun talento simile */
    kind: UnknownSlugKind;
    suggestion?: string;
    /** righe (1-based) in cui compare */
    lines: number[];
}

/** Il letterale e' lo slug o il `_id` di un talento che esiste nel loader? */
export type FeatIdKnown = (literal: string) => boolean;
export type FeatIdSuggester = (literal: string) => FeatIdSuggestion | undefined;

// `has…Feat…` helpers whose name has «Feat» not followed by «ure»: hasClassFeatureOf(character, 'Rogue') takes a class name, not a feat id
const HELPER_NAMES = 'has\\w*Feat(?!ure)\\w*|hasActive|characterHas\\w*Feat\\w*|featIdMatches|getFeatById';
/** Gli helper «di base» a cui un helper locale puo' inoltrare lo slug. */
const CORE_HELPER = /\b(characterHas\w*FeatId|characterHas\w*Feat|featIdMatches|getFeatById)\b/;
/** Un helper locale che inoltra e' breve: alias (`const has = characterHasEffectiveFeatId`) o funzione/freccia di poche righe. */
const FORWARDER_MAX_LINES = 8;

/**
 * Nomi degli helper LOCALI al file che inoltrano lo slug a un helper di base (alias `const has = characterHasEffectiveFeatId;`,
 * `const has = (c, slug) => characterHasFeatId(c, slug)`, `function hasX(c, slug) { return featIdMatches(…); }`): i loro
 * letterali sono id di talento come quelli passati direttamente all'helper di base. I nomi gia' coperti da HELPER_NAMES non servono.
 */
export function localFeatHelperNames(text: string, scopes: Scope[], lines: string[]): Map<string, number[] | 'all'> {
    const known = new RegExp(`^(?:${HELPER_NAMES})$`);
    const helpers = new Map<string, number[] | 'all'>();
    // alias: tutti gli argomenti
    for (const m of text.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*([A-Za-z_$][\w$]*)\s*;/g)) {
        if ((CORE_HELPER.test(m[2]) || known.test(m[2])) && !known.test(m[1])) helpers.set(m[1], 'all');
    }
    // funzione/freccia che inoltra: contano solo gli argomenti nelle posizioni dei PARAMETRI inoltrati all'helper di base
    // (`grantSourceKey(kind, id)` -> getFeatById(id): il letterale `'feat'` in prima posizione e' un'etichetta, non un id)
    for (const s of scopes) {
        if (s.end - s.start + 1 > FORWARDER_MAX_LINES || known.test(s.name) || helpers.has(s.name)) continue;
        const body = lines.slice(s.start, s.end + 1).join('\n');
        if (!/^\s*(?:export\s+)?(?:async\s+)?(?:function\b|const\b)/.test(body)) continue;
        const open = body.indexOf('(');
        if (open < 0) continue;
        const params = splitArgs(callArgs(body, open)).map(p => /^\s*(?:\.\.\.)?([A-Za-z_$][\w$]*)/.exec(p)?.[1] ?? '');
        const rest = body.slice(open + 1 + callArgs(body, open).length + 1);
        const forwarded = new Set<number>();
        for (const c of rest.matchAll(new RegExp(`${CORE_HELPER.source}\\s*\\(`, 'g'))) {
            const args = callArgs(rest, (c.index ?? 0) + c[0].length - 1);
            if (/['"`]/.test(args)) continue; // un letterale nella chiamata: e' un rilevatore, non un inoltro
            const used = new Set(args.match(/\b[A-Za-z_$][\w$]*\b/g) ?? []);
            params.forEach((p, i) => { if (p && used.has(p)) forwarded.add(i); });
        }
        if (forwarded.size) helpers.set(s.name, [...forwarded].sort((a, b) => a - b));
    }
    return helpers;
}

/** Spezza gli argomenti di una chiamata alle virgole di primo livello (rispetta parentesi, graffe, quadre e stringhe). */
export function splitArgs(body: string): string[] {
    const out: string[] = [];
    let depth = 0;
    let quote: string | null = null;
    let start = 0;
    for (let i = 0; i < body.length; i++) {
        const c = body[i];
        if (quote) {
            if (c === '\\') { i++; continue; }
            if (c === quote) quote = null;
            continue;
        }
        if (c === '\'' || c === '"' || c === '`') { quote = c; continue; }
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') depth--;
        else if (c === ',' && depth === 0) { out.push(body.slice(start, i)); start = i + 1; }
    }
    if (body.slice(start).trim()) out.push(body.slice(start));
    return out;
}

/** Solo identificativi plausibili (slug o `_id`): niente spazi, niente caratteri di URL o di formule. */
const ID_SHAPE = /^[A-Za-z0-9][A-Za-z0-9'_-]*$/;

/** Corpo degli argomenti di una chiamata: da `(` alla `)` bilanciata (rispetta le stringhe), al massimo `limit` caratteri. */
function callArgs(text: string, open: number, limit = 1500): string {
    let depth = 0;
    let quote: string | null = null;
    for (let i = open; i < text.length && i < open + limit; i++) {
        const c = text[i];
        if (quote) {
            if (c === '\\') { i++; continue; }
            if (c === quote) quote = null;
            continue;
        }
        if (c === '\'' || c === '"' || c === '`') { quote = c; continue; }
        if (c === '(') depth++;
        else if (c === ')') { depth--; if (depth === 0) return text.slice(open + 1, i); }
    }
    return text.slice(open + 1, Math.min(text.length, open + limit));
}

/** Slug del talento che un letterale (slug o `_id`) denota; `undefined` se non e' un talento. Serve a vedere un `_id` passato dove il contesto vuole lo slug. */
export type FeatSlugOf = (literal: string) => string | undefined;

export function scanUnknownFeatSlugs(file: string, source: string, isKnown: FeatIdKnown, suggest: FeatIdSuggester = () => undefined, slugOf?: FeatSlugOf): UnknownSlugFinding[] {
    const text = stripComments(source);
    const lines = text.split('\n');
    const scopes = topLevelScopes(lines);
    const found = new Map<string, UnknownSlugFinding>();

    const report = (literal: string, line: number, scope: Scope, via: UnknownSlugVia): void => {
        if (!ID_SHAPE.test(literal) || isKnown(literal)) return;
        const key = `${file}::${scope.name}::${literal}`;
        const existing = found.get(key);
        if (existing) {
            if (!existing.lines.includes(line + 1)) existing.lines.push(line + 1);
            if (!existing.via.includes(via)) existing.via.push(via);
            return;
        }
        const s = suggest(literal);
        found.set(key, { key, file, scope: scope.name, literal, via: [via], kind: s?.kind ?? 'none', suggestion: s?.slug, lines: [line + 1] });
    };

    // const NOME = [...] | new Set([...]): letterali da controllare solo se la lista e' usata come elenco di id di talento
    const lists = new Map<string, { literals: string[]; line: number }>();
    for (const m of text.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*(?:new\s+Set(?:<[^>]*>)?\(\s*)?\[([^\]]*)\]/g)) {
        lists.set(m[1], { literals: stringLiterals(m[2]), line: lineOf(text, m.index ?? 0) });
    }
    const usedLists = new Map<string, number>(); // nome lista -> riga d'uso
    const markListUsed = (name: string, line: number): void => { if (lists.has(name) && !usedLists.has(name)) usedLists.set(name, line); };

    // 1) confronti diretti featId === 'x'  /  'x' === featId  (solo accesso a membro `.featId`)
    for (const re of [/\.featId\s*[!=]==?\s*(['"])((?:(?!\1)[^\\\n]|\\.)+)\1/g, /(['"])((?:(?!\1)[^\\\n]|\\.)+)\1\s*[!=]==?\s*[\w$.?]*\.featId\b/g]) {
        for (const m of text.matchAll(re)) {
            // `typeof x.featId === 'string'`: controllo di tipo, non un id
            if (/typeof\s+[\w$.?[\]]*$/.test(text.slice(Math.max(0, (m.index ?? 0) - 40), m.index ?? 0))) continue;
            const line = lineOf(text, m.index ?? 0);
            report(unescape(m[2]), line, scopeAt(scopes, line), 'featId-compare');
        }
    }

    // 2) argomenti degli helper di rilevamento (letterali diretti, array inline, liste passate per nome)
    const local = localFeatHelperNames(text, scopes, lines);
    const helperNames = [HELPER_NAMES, ...local.keys()].join('|');
    for (const m of text.matchAll(new RegExp(`\\b(${helperNames})\\s*\\(`, 'g'))) {
        const open = (m.index ?? 0) + m[0].length - 1;
        // dichiarazione dell'helper (`function hasFeat(character: Pick<Character, 'feats'>, …)`), non una chiamata
        if (/\bfunction\s+$/.test(text.slice(Math.max(0, (m.index ?? 0) - 12), m.index ?? 0))) continue;
        const body = callArgs(text, open);
        if (/^\s*[A-Za-z_$][\w$]*\??\s*:/.test(body)) continue;
        const line = lineOf(text, m.index ?? 0);
        const scope = scopeAt(scopes, line);
        // MAIUSCOLO_CON_TRATTINI_BASSI = etichetta/chiave di una costante (es. hasFeatById(c, IDS.X, 'APPARITION_CLOUD')), non un id di talento
        // helper locale che inoltra solo alcuni parametri: solo i letterali in quelle posizioni (gli altri sono etichette)
        const positions = local.get(m[1]);
        const selected = Array.isArray(positions) ? splitArgs(body).filter((_, i) => positions.includes(i)).join(',') : body;
        // `which === 'crossblooded' ? 'a' : 'b'`: un letterale confrontato con una variabile e' una condizione, non un id passato all'helper
        // (i confronti con `.featId` sono gia' trattati dal punto 1)
        const checked = selected.replace(/[!=]==?\s*(['"])(?:(?!\1)[^\\\n]|\\.)*\1/g, ' ');
        for (const lit of stringLiterals(checked)) if (!/^[A-Z][A-Z0-9_]*$/.test(lit)) report(lit, line, scope, 'helper-arg');
        for (const id of checked.match(/\b[A-Za-z_$][\w$]*\b/g) ?? []) markListUsed(id, line);
    }

    // 3) array / Set inline con .includes(...featId...) / .has(...featId...)
    const inline = /(?:\[|new\s+Set(?:<[^>]*>)?\(\s*\[)((?:\s*(?:'[^'\n]*'|"[^"\n]*")\s*,?)+)\s*\]\s*\)?\s*\.(?:includes|has)\(([^)]*)\)/g;
    for (const m of text.matchAll(inline)) {
        if (!/featId/.test(m[2])) continue;
        const line = lineOf(text, m.index ?? 0);
        for (const lit of stringLiterals(m[1])) report(lit, line, scopeAt(scopes, line), 'id-list');
    }

    // 4) liste per nome usate con .includes / .has su featId
    for (const name of lists.keys()) {
        const use = new RegExp(`\\b${name}\\.(?:includes|has)\\(([^)]*)\\)`, 'g');
        for (const u of text.matchAll(use)) if (/featId/.test(u[1])) markListUsed(name, lineOf(text, u.index ?? 0));
    }
    for (const [name] of usedLists) {
        const list = lists.get(name)!;
        for (const lit of list.literals) report(lit, list.line, { name, start: list.line, end: list.line }, 'id-list');
    }

    // 5) proprieta' `featId: 'x'` (registri) e `slugs: ['x', …]` (tabelle di talenti con piu' slug: CONFLUX_FEATS)
    for (const m of text.matchAll(/\bfeatId\s*:\s*(['"])((?:(?!\1)[^\\\n]|\\.)+)\1/g)) {
        const line = lineOf(text, m.index ?? 0);
        report(unescape(m[2]), line, scopeAt(scopes, line), 'featId-property');
    }
    for (const m of text.matchAll(/\bslugs\s*:\s*\[([^\]]*)\]/g)) {
        const line = lineOf(text, m.index ?? 0);
        for (const lit of stringLiterals(m[1])) report(lit, line, scopeAt(scopes, line), 'featId-property');
    }

    // 6) prop JSX dei componenti: `featSlugs={['a', 'b']}` / `featSlug="a"` / `featSlug={'a'}` / `featId(s)=…` (PlanChoiceSummary). NON `ids={[…]}`: sono prefissi di slot del piano
    // (senza spazi attorno a `=`, come si scrive un attributo JSX: `const featId = 'x'` e i valori di default `featSlugs = []` non sono prop)
    // Le prop `featSlug(s)` vogliono lo SLUG (PlanChoiceSummary confronta `featSlugs.includes(getFeatById(…).id)`): con `slugOf` un `_id` esistente e' un caso `raw-id`
    // (non trova mai il talento). Le prop `featId(s)` accettano entrambi.
    const reportJsx = (literal: string, line: number, wantsSlug: boolean): void => {
        const scope = scopeAt(scopes, line);
        if (wantsSlug && slugOf && ID_SHAPE.test(literal) && isKnown(literal)) {
            const slug = slugOf(literal);
            if (slug && slug !== literal) {
                const key = `${file}::${scope.name}::${literal}`;
                const existing = found.get(key);
                if (existing) { if (!existing.lines.includes(line + 1)) existing.lines.push(line + 1); }
                else found.set(key, { key, file, scope: scope.name, literal, via: ['jsx-prop'], kind: 'raw-id', suggestion: slug, lines: [line + 1] });
            }
            return;
        }
        report(literal, line, scope, 'jsx-prop');
    };
    // costanti locali a livello piu' esterno passate per nome: `featSlugs={SLUGS}` (le liste `const NOME = [...]` gia' raccolte in `lists`)
    for (const m of text.matchAll(/\bfeat(Slug|Id)s=\{\s*([A-Za-z_$][\w$]*)\s*\}/g)) {
        const list = lists.get(m[2]);
        if (!list) continue;
        for (const lit of list.literals) reportJsx(lit, list.line, m[1] === 'Slug');
    }
    for (const m of text.matchAll(/\bfeat(Slug|Id)s=\{\s*\[([^\]]*)\]\s*\}/g)) {
        const line = lineOf(text, m.index ?? 0);
        for (const lit of stringLiterals(m[2])) reportJsx(lit, line, m[1] === 'Slug');
    }
    for (const m of text.matchAll(/\bfeat(Slug|Id)s?=(?:\{\s*)?(['"])((?:(?!\2)[^\\\n{}])+)\2/g)) {
        const line = lineOf(text, m.index ?? 0);
        reportJsx(unescape(m[3]), line, m[1] === 'Slug');
    }

    for (const f of found.values()) f.lines.sort((a, b) => a - b);
    return [...found.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/** Forma «normalizzata» di un id per il confronto con gli slug veri: minuscolo, solo lettere e cifre. */
export const normalizeFeatId = (id: string): string => id.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Costruisce il suggeritore da un elenco di slug reali: stessa forma senza apostrofi = `apostrophe`, senza punteggiatura/maiuscole = `normalized`. */
export function buildSuggester(slugs: Iterable<string>): FeatIdSuggester {
    const byNoApostrophe = new Map<string, string>();
    const byNormalized = new Map<string, string>();
    for (const s of slugs) {
        const noApos = s.replace(/['’]/g, '');
        if (noApos !== s && !byNoApostrophe.has(noApos)) byNoApostrophe.set(noApos, s);
        const n = normalizeFeatId(s);
        if (!byNormalized.has(n)) byNormalized.set(n, s);
    }
    return literal => {
        const withApos = byNoApostrophe.get(literal);
        if (withApos) return { slug: withApos, kind: 'apostrophe' };
        const norm = byNormalized.get(normalizeFeatId(literal));
        return norm ? { slug: norm, kind: 'normalized' } : undefined;
    };
}
