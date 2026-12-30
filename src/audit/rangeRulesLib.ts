/**
 * Scanner puro dell'audit «regole di gittata» (rangeRules.audit.test.ts): per ogni regola dei dati pf2e che tocca la gittata di un'arma
 * dice DI CHE FAMIGLIA e', e controlla che ogni famiglia-sorgente sia classificata («gestita da <file>», «eccezione: <motivo>» o
 * «in coda (sf2-gittata-seguiti): <voci>») nell'elenco KNOWN (rangeRules.known.ts).
 *
 * Cosa conta come «tocca la gittata» (verificato con grep su src/data/pf2e, regola per regola):
 *  - `AdjustStrike` / `ItemAlteration` / altro con `property: 'range-increment'` (cambia la lunghezza dell'incremento);
 *  - `RollOption` con `ignore-range-penalty:N` (ignora la penalita' fino all'incremento N) e ogni altro uso del token;
 *  - `range-penalty` come selettore/atomo (AdjustModifier: Triangulate, Far Throw, Distant Archer);
 *  - atomi di predicato `target:range-increment[:N]` (spunte che dipendono dall'incremento del bersaglio) e `item:range-increment`;
 *  - `Strike` con `range` (colpo concesso): `Strike:range-increment` (c'e' `increment`) o `Strike:range-max` (c'e' solo `max`);
 *  - gittata annidata nel valore di un'altra regola: `ActiveEffectLike` con `value.range` (Weapon Infusion) e `BattleForm` con `value.strikes.*.range`;
 *  - l'etichetta `RangeIncrease` (aumento di gittata di un incantesimo, Adept Benefit del Bastone) e qualunque altra forma
 *    `range-increment` non prevista sopra (famiglia `other:`), cosi' una forma nuova non passa inosservata.
 * Fuori: «ranged» in genere (item:ranged, ranged-attack-roll: non e' la gittata), `reach`, `volley`, la gittata degli incantesimi.
 *
 * Una regola puo' appartenere a piu' famiglie. Si conta per chiave `famiglia|cartella:nome` (una riga per sorgente).
 */

import ts from 'typescript';

export interface RangeRuleSource {
    /** Cartella dei dati (`feats`, `equipment`, `feat-effects`...) */
    dir: string;
    name: string;
    rules: unknown[];
    /** Percorso del JSON relativo a src/data/pf2e (`feat-effects/effect-weapon-infusion.json`) e `_id` Foundry: il controllo «non nella libreria» li confronta con la libreria */
    file?: string;
    id?: string;
}

export interface RangeFinding {
    /** Come in RangeRuleSource (la prima regola della sorgente che cade in questa famiglia) */
    file?: string;
    id?: string;
    /** Famiglia di regola, es. `AdjustStrike:range-increment`, `RollOption:ignore-range-penalty`, `predicate:target:range-increment` */
    family: string;
    dir: string;
    name: string;
    /** `famiglia|cartella:nome`: la chiave che l'elenco KNOWN deve coprire */
    key: string;
    /** Quante regole della sorgente cadono in questa famiglia */
    rules: number;
    /** Un'anteprima per chi legge il grezzo (valore della regola, opzione, predicato) */
    sample: string;
}

/** Cartelle di `src/data/pf2e` che non sono dati del personaggio (bestiari, avventure, tabelle, macro, tiri): non si scansionano. */
export const NON_CHARACTER_DIR = /bestiary|^hazards$|^vehicles$|^npc-gallery$|^iconics$|^journals$|^macros$|^action-macros$|^rollable-tables$|^criticaldeck$|^paizo-pregens$|^standalone-adventures$|^fall-of-plaguestone$|^pathfinder-(monster|npc)-core|^pathfinder-dark-archive$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const isNumeric = (v: unknown): boolean => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)));
/** Una gittata con un numero: `range: 30`, `range: '30'` o `{ increment | max }` numerici (anche come stringa: i dati Foundry non sono sempre puliti) */
const hasNumericRange = (range: unknown): boolean => isNumeric(range) || (isObject(range) && (isNumeric(range.increment) || isNumeric(range.max)));

/**
 * Una regola BattleForm ha i Colpi della forma in `overrides.strikes` e in `brackets[].override.strikes` (per livello dell'incantesimo): vale la gittata di
 * un qualunque `strikes.<nome>.range` con un incremento o un massimo, a qualunque profondita'.
 */
function battleFormHasStrikeRange(node: unknown): boolean {
    if (Array.isArray(node)) return node.some(battleFormHasStrikeRange);
    if (!isObject(node)) return false;
    for (const [k, v] of Object.entries(node)) {
        if (k === 'strikes' && isObject(v) && Object.values(v).some(s => isObject(s) && hasNumericRange(s.range))) return true;
        if (battleFormHasStrikeRange(v)) return true;
    }
    return false;
}

/** Le famiglie di una regola (vuoto se non tocca la gittata) */
export function rangeFamiliesOf(rule: unknown): string[] {
    if (!isObject(rule)) return [];
    const out = new Set<string>();
    const key = typeof rule.key === 'string' ? rule.key : '?';
    const text = JSON.stringify(rule);
    if (rule.property === 'range-increment') out.add(`${key}:range-increment`);
    // Un Colpo concesso con la sua gittata: `range.increment` (incremento, il massimo sono 6 incrementi) oppure solo `range.max` (massimo senza incrementi):
    // sono due cose diverse e il codice deve trattarle diversamente, quindi due famiglie
    if (key === 'Strike') {
        const range = isObject(rule.range) ? rule.range : undefined;
        if (typeof rule.range === 'number' || typeof range?.increment === 'number') out.add('Strike:range-increment');
        else if (typeof range?.max === 'number' || isObject(rule.maxRange)) out.add('Strike:range-max');
    }
    // Gittata annidata nel valore di un'altra regola: un ActiveEffectLike il cui `value.range` e' {increment} (Weapon Infusion del Cinetista) e una forma da battaglia
    // (`BattleForm`) i cui Colpi hanno `range` ({increment, max})
    if (key === 'ActiveEffectLike' && isObject(rule.value) && isObject(rule.value.range)) out.add('ActiveEffectLike:range');
    if (key === 'BattleForm' && battleFormHasStrikeRange(rule)) out.add('BattleForm:strike-range');
    if (key === 'RollOption' && typeof rule.option === 'string' && rule.option.startsWith('ignore-range-penalty')) out.add('RollOption:ignore-range-penalty');
    else if (/ignore-range-penalty/.test(text)) out.add('predicate:ignore-range-penalty');
    if (/target:range-increment/.test(text)) out.add('predicate:target:range-increment');
    if (/item:range-increment/.test(text)) out.add('predicate:item:range-increment');
    if (/range-penalty/.test(text.replace(/ignore-range-penalty/g, ''))) out.add('selector:range-penalty');
    if (/RangeIncrease/.test(text)) out.add('label:RangeIncrease');
    // Forma non prevista: contiene «range-increment» (o la variante camel, underscore o con punto: rangeIncrement, range_increment, range.increment) ma nessuna delle famiglie sopra
    if (out.size === 0 && /range[_.-]?increment/i.test(text)) out.add('other:range-increment');
    return [...out];
}

const sampleOf = (rule: unknown): string => {
    if (!isObject(rule)) return '';
    const bits = [rule.key, rule.property, rule.option, rule.selector, rule.value, rule.range, rule.predicate].filter(v => v !== undefined).map(v => (typeof v === 'string' ? v : JSON.stringify(v)));
    return bits.join(' ').slice(0, 220);
};

/** Tutte le sorgenti → una riga per (famiglia, sorgente), ordinate per chiave */
export function collectRangeFindings(sources: readonly RangeRuleSource[]): RangeFinding[] {
    const byKey = new Map<string, RangeFinding>();
    for (const s of sources) {
        for (const rule of s.rules) {
            for (const family of rangeFamiliesOf(rule)) {
                const key = `${family}|${s.dir}:${s.name}`;
                const have = byKey.get(key);
                if (have) have.rules += 1;
                else byKey.set(key, { family, dir: s.dir, name: s.name, key, rules: 1, sample: sampleOf(rule), ...(s.file ? { file: s.file } : {}), ...(s.id ? { id: s.id } : {}) });
            }
        }
    }
    return [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/** Una riga dell'elenco KNOWN: a quali (famiglia, sorgente) si applica e come e' gestita */
export interface RangeRuleEntry {
    /** Famiglia esatta, o `*` per ogni famiglia della sorgente */
    family: string;
    /** `cartella:nome` esatto, o un'espressione regolare sulla stessa stringa (varianti: «Effect: Share Hunter's Edge (...)») */
    source: string | RegExp;
    /** «gestita da <file>» | «eccezione: <motivo>» | «in coda (sf2-gittata-seguiti): <voci>» */
    status: string;
    /** Per «gestita da»: i token (slug, `_id`, nome) che devono comparire nel file, cosi' l'affermazione e' verificabile */
    evidence?: string[];
    /** Per «gestita da» quando il file che crea la spunta non nomina la sorgente (la regola arriva dai dati): altri file (anche un test) e i token che devono comparirvi */
    proofs?: Array<{ file: string; tokens: string[] }>;
    /**
     * Per un'eccezione «non nella libreria degli effetti»: l'audit controlla che la libreria (`effect-library.json`, per `path` e per `_id` Foundry) non contenga la
     * sorgente stessa; con una lista, anche questi file (l'effetto che una sorgente non-effetto cita: Core Cannon → `feat-effects/effect-core-cannon.json`).
     */
    notInLibrary?: boolean | string[];
}

/**
 * Il testo di un file senza i commenti (a blocco e di riga): i token di prova devono stare nel CODICE, non in un commento che ne parla.
 * Lo scanner di TypeScript riconosce stringhe e template: `'https://x/y'`, `'a//b'` e il glob `'../**\/*.json'` restano, solo i commenti veri se ne vanno.
 * Limite: una regex letterale con `//` o `/*` dentro (non una divisione) potrebbe essere letta come un commento; nei file dei token non ce ne sono.
 */
export function stripComments(text: string): string {
    const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
    let out = '';
    // Template con `${...}`: lo scanner da' solo la testa; la parte dopo la `}` va riletta come continuazione del template (altrimenti il resto del file
    // sembra dentro un template e i suoi commenti si salvano). `depth` conta le graffe aperte dentro ogni `${`.
    const depth: number[] = [];
    for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
        if (kind === ts.SyntaxKind.SingleLineCommentTrivia || kind === ts.SyntaxKind.MultiLineCommentTrivia) continue;
        if (kind === ts.SyntaxKind.TemplateHead) depth.push(0);
        else if (kind === ts.SyntaxKind.OpenBraceToken && depth.length > 0) depth[depth.length - 1]++;
        else if (kind === ts.SyntaxKind.CloseBraceToken && depth.length > 0) {
            if (depth[depth.length - 1] === 0) {
                kind = scanner.reScanTemplateToken(false);
                if (kind === ts.SyntaxKind.TemplateTail) depth.pop();
            } else depth[depth.length - 1]--;
        }
        out += scanner.getTokenText();
    }
    return out;
}

/** La libreria degli effetti: percorsi dei JSON e `_id` Foundry (effect-library.json) */
export interface EffectLibraryIndex { paths: ReadonlySet<string>; ids: ReadonlySet<string> }

/** Un JSON (percorso relativo a src/data/pf2e e/o `_id`) e' nella libreria degli effetti: per percorso O per `_id` */
export const inEffectLibrary = (library: EffectLibraryIndex, file?: string, id?: string): boolean =>
    (!!file && library.paths.has(file)) || (!!id && library.ids.has(id));

export const STATUS_HANDLED =/^gestita da (src\/[A-Za-z0-9_./-]+\.tsx?)\b/;
export const STATUS_EXCEPTION = /^eccezione: \S.{9,}/;
export const STATUS_QUEUED = /^in coda \(sf2-gittata-seguiti\): \S.{9,}/;

export type StatusKind = 'handled' | 'exception' | 'queued' | 'invalid';

export function statusKind(status: string): StatusKind {
    if (STATUS_HANDLED.test(status)) return 'handled';
    if (STATUS_EXCEPTION.test(status)) return 'exception';
    if (STATUS_QUEUED.test(status)) return 'queued';
    return 'invalid';
}

/** File nominato da «gestita da <file>» */
export const handledFile = (status: string): string | undefined => STATUS_HANDLED.exec(status)?.[1];

export const entryMatches = (entry: RangeRuleEntry, f: RangeFinding): boolean =>
    (entry.family === '*' || entry.family === f.family)
    && (typeof entry.source === 'string' ? entry.source === `${f.dir}:${f.name}` : entry.source.test(`${f.dir}:${f.name}`));

export interface RangeClassification {
    /** Chiavi di regole che nessuna riga di KNOWN copre: l'audit e' rosso */
    unclassified: RangeFinding[];
    /** Righe di KNOWN che non coprono piu' nessuna regola (corretta o sparita dai dati): l'audit e' rosso */
    stale: RangeRuleEntry[];
    /** Righe con uno stato scritto male (nessuno dei tre modi) */
    invalid: RangeRuleEntry[];
    /** Righe che coprono qualche regola ma non vincono MAI (un'altra riga, prima, le copre tutte: doppia o oscurata): da togliere o da riordinare */
    shadowed: RangeRuleEntry[];
    /** Per ogni stato, quante coppie (famiglia, sorgente) copre */
    byStatus: Record<Exclude<StatusKind, 'invalid'>, number>;
}

export function classifyRangeFindings(findings: readonly RangeFinding[], entries: readonly RangeRuleEntry[]): RangeClassification {
    const unclassified: RangeFinding[] = [];
    const byStatus = { handled: 0, exception: 0, queued: 0 };
    const winners = new Set<RangeRuleEntry>();
    for (const f of findings) {
        // La prima riga che copre la regola decide lo stato
        const hit = entries.find(e => entryMatches(e, f));
        if (!hit) { unclassified.push(f); continue; }
        winners.add(hit);
        const kind = statusKind(hit.status);
        if (kind !== 'invalid') byStatus[kind] += 1;
    }
    const stale = entries.filter(e => !findings.some(f => entryMatches(e, f)));
    return {
        unclassified,
        // Una riga che non copre nessuna regola (con la sua famiglia e la sua sorgente) e' vecchia: il dato e' cambiato o la riga e' sbagliata
        stale,
        invalid: entries.filter(e => statusKind(e.status) === 'invalid'),
        shadowed: entries.filter(e => !stale.includes(e) && !winners.has(e)),
        byStatus,
    };
}
