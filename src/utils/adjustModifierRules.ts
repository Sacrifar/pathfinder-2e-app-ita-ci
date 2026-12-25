/**
 * Lotto E3: `AdjustModifier` dei talenti, patrimoni, background, ascendenze e oggetti (Foundry: alza, abbassa, somma, moltiplica o sopprime il modificatore
 * di un'altra regola, trovato per `slug` e selettore). La scheda lo legge in tre punti, secondo quanto il predicato permette di decidere:
 *
 *   1. Predicato deciso dalla scheda (nessun predicato, un interruttore acceso, un fatto della scheda, una conferma manuale): `applyAdjustModifierBuffs`
 *      cambia il numero del buff con lo stesso `slug` (i FlatModifier sempre attivi di talenti e oggetti); `applyAdjustmentsToTicks` cambia quello del
 *      tick opzionale sul tiro con lo stesso `slug` (Lifeblood's Call: da +2 a +4 con Condannato 2; Pactmaster's Grace: da +2 a +3 con Società leggendaria).
 *   2. Predicato che aspetta il tiro (`item:trait:curse`, `target:trait:fey`, `action:...`): `addAdjustAlternativeTicks` offre un tick opzionale ALTERNATIVO
 *      con il valore pieno (Resilient Mind: +1 circostanza, +2 contro i non morti), dello stesso tipo e nello stesso `exclusiveGroup` del tick di base:
 *      armarne uno spegne l'altro. Mai sempre attivo.
 *   3. Penalita' delle condizioni di stato (`penalty:slug:drained`, Svetocher, Sanguine Tenacity, No Stranger to Death): `computeConditionPenaltyRelief`
 *      scrive sulla scheda di quanto si abbassa il valore della condizione solo per le penalita' (i PF persi di Drained restano a parte).
 *
 * Le regole che puntano a un modificatore che la scheda non genera da se' (penalita' di armatura, `no-compass`, `kickback`, Parry dell'armatura...) o che
 * ritoccano un modificatore di un effetto della libreria (gia' letto da featAdjustModifiers.listEffectAdjustments) non passano di qui: ruleCoverage.ts le classifica.
 *
 * Il cumulo resta quello centrale (conditionModifiers.combineSelectedBuffs: il piu' alto per tipo, penalita' comprese): qui cambiano solo i numeri.
 */
import type { Character } from '../types';
import type { OptionalRollModifier } from './situationalEffects';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules, getAppliedClassFeatureRules, type ActiveRule } from './activeRules';
import { adjustmentNumber, listFeatAdjustments, ruleSelectors } from './featAdjustModifiers';
import { mapFlatModifierSelector } from './recalcModifiers';
import { classifyAtom } from './situationalToggles';
import { hpThresholdAtom } from './rollAtomTree';
import { evaluateRuleNumber } from './ruleValues';
import { featRulePickState } from './featDailyPicks';
import { foundrySlug } from './foundrySlug';
import { DRAGONBLOOD_REF, resolveDragonbloodAtom } from './dragonbloodRef';
import { localizeSourceByKind } from './sourceNameLabel';

/** The Italian name of the source of a tick, read from the table of its kind (a background or a heritage is not found by name alone) */
function italianTickSource(source: { kind: string; name: string }): { sourceIt?: string; nameIt?: string } {
    const italian = localizeSourceByKind(source.kind, source.name, 'it');
    return italian !== source.name ? { sourceIt: italian, nameIt: italian } : {};
}

export type AdjustMode = 'add' | 'subtract' | 'multiply' | 'upgrade' | 'downgrade' | 'override';

const MODES: ReadonlySet<string> = new Set(['add', 'subtract', 'multiply', 'upgrade', 'downgrade', 'override']);

/** Foundry: l'ordine di applicazione segue la priorita' del modo (multiply 10, add 20, upgrade 40, override 50), non l'ordine dei talenti. */
const MODE_PRIORITY: Record<AdjustMode, number> = { multiply: 10, add: 20, subtract: 20, downgrade: 30, upgrade: 40, override: 50 };

/** Il modo di una regola AdjustModifier, o `undefined` se non e' uno dei sei */
export function adjustModeOf(mode: unknown): AdjustMode | undefined {
    return typeof mode === 'string' && MODES.has(mode) ? (mode as AdjustMode) : undefined;
}

/** Priorita' di applicazione di un modo (un modo sconosciuto va per ultimo, come `override`) */
export function adjustModePriority(mode: unknown): number {
    return MODE_PRIORITY[adjustModeOf(mode) ?? 'override'];
}

/** Il nuovo numero (AELike.getNewValue + `Math.trunc` di AdjustModifier). */
export function applyAdjustMode(mode: AdjustMode, current: number, change: number): number {
    switch (mode) {
        case 'add': return Math.trunc(current + change);
        case 'subtract': return Math.trunc(current - change);
        case 'multiply': return Math.trunc(current * change);
        case 'upgrade': return Math.trunc(Math.max(current, change));
        case 'downgrade': return Math.trunc(Math.min(current, change));
        default: return Math.trunc(change);
    }
}

/**
 * Fonti lette qui. I privilegi di classe hanno il loro percorso (recalcModifiers, classFeatureStrikes). Le AdjustModifier proprie di un effetto della libreria non
 * arrivano mai fin qui (le istanze degli effetti tengono solo le chiavi di `EFFECT_RULE_KEYS`); i modificatori di un effetto acceso, invece, sono bersagli
 * validi per le AdjustModifier dei talenti (tick con la differenza) e quelli sempre attivi li ritocca processEffectBonuses (adjustEffectValue).
 */
const SOURCE_KINDS: ReadonlySet<string> = new Set(['feat', 'heritage', 'ancestry', 'background', 'item']);

/** Selettori Foundry di una AdjustModifier contro quelli di una FlatModifier: uguali, oppure il piu' largo contiene l'altro (`saving-throw` > `fortitude`, `skill-check` > `survival`, `all` > tutti) */
export function selectorsOverlap(adjust: string[], target: string[]): boolean {
    if (adjust.length === 0) return true;
    const family = (s: string): string[] => {
        const mapped = mapFlatModifierSelector(s) ?? s;
        if (mapped === 'all-saves') return ['saving-throw', 'all-saves', 'fortitude', 'reflex', 'will'];
        if (mapped === 'skill-*') return ['skill-check', 'skill-*'];
        if (mapped.startsWith('skill-')) return [mapped, s];
        return [s, mapped];
    };
    const wideSkill = (s: string) => mapFlatModifierSelector(s)?.startsWith('skill-') ?? false;
    return adjust.some(a => a === 'all' || target.some(t => a === t || family(a).includes(t) || family(t).includes(a)
        || (a === 'skill-check' && wideSkill(t)) || ((a === 'saving-throw' || a === 'all-saves') && ['fortitude', 'reflex', 'will'].includes(t))));
}

export interface SheetAdjustment {
    ar: ActiveRule;
    mode: AdjustMode;
    suppress: boolean;
    /** Numero della regola (assente con `suppress`) */
    value?: number;
    slug?: string;
    /** `bonus:tag:<tag>` del predicato (Marchiato dalla Maledizione): la regola punta alle FlatModifier con quel tag nei `tags`, non a uno `slug` */
    tag?: string;
    selectors: string[];
    /** Il predicato visto dalla scheda adesso: `pass` = deciso, `conditional` = aspetta il tiro o il bersaglio */
    outcome: 'pass' | 'conditional';
    maxApplications: number;
    priority: number;
}

const BONUS_TAG_ATOM = 'bonus:tag:';

/** `bonus:tag:<tag>` non e' una condizione del tiro: dice QUALE modificatore cambia. Lo si toglie dal predicato (solo se e' un atomo di primo livello). */
function splitBonusTag(predicate: unknown): { tag?: string; predicate: unknown } {
    if (!Array.isArray(predicate)) return { predicate };
    const atom = predicate.find((a): a is string => typeof a === 'string' && a.startsWith(BONUS_TAG_ATOM));
    return atom ? { tag: atom.slice(BONUS_TAG_ATOM.length), predicate: predicate.filter(a => a !== atom) } : { predicate };
}

/**
 * Le AdjustModifier per tag dietro un interruttore della scheda (Marchiato dalla Maledizione «I am cursed»): per ognuna l'interruttore che aspetta,
 * il numero e gli id dei tick che cambia. Il pannello situazionale ne fa la riga; il numero lo cambia applyAdjustmentsToTicks quando e' accesa.
 */
export function listTaggedToggleAdjustments(character: Character): Array<{ toggle: string; mode: AdjustMode; value: number; targetIds: string[] }> {
    const adjustRules = getActiveRules(character, ['AdjustModifier'])
        .filter(ar => SOURCE_KINDS.has(ar.source.kind) && !ar.fromAura && MODES.has(String(ar.rule.mode)) && splitBonusTag(ar.rule.predicate).tag);
    if (adjustRules.length === 0) return [];
    const collect = buildSheetFacts(character, { collect: true });
    const rules = [...getActiveRules(character), ...getAppliedClassFeatureRules(character)];
    return adjustRules.flatMap(ar => {
        const { tag, predicate } = splitBonusTag(ar.rule.predicate);
        const value = adjustmentNumber(ar.rule.value, character, ar.selections);
        if (value === undefined) return [];
        collect.needed = new Set();
        if (evaluateSheetPredicate(predicate, collect) === 'fail') return [];
        const targetIds = targetsOf({ ar, tag, selectors: ruleSelectors(ar.rule) }, rules).map(tickId);
        return [...collect.needed].map(toggle => ({ toggle, mode: ar.rule.mode as AdjustMode, value, targetIds }));
    });
}

/** Le AdjustModifier che la scheda legge (talenti, patrimoni, background, ascendenze, oggetti), con l'esito del predicato; quelle che falliscono non ci sono. */
export function listAdjustments(character: Character): SheetAdjustment[] {
    const out: SheetAdjustment[] = [];
    const plain = buildSheetFacts(character);
    for (const ar of getActiveRules(character, ['AdjustModifier'])) {
        const { rule, source, selections } = ar;
        if (!SOURCE_KINDS.has(source.kind) || ar.fromAura) continue;
        const suppress = rule.suppress === true;
        const mode = suppress ? 'override' : String(rule.mode);
        if (!MODES.has(mode)) continue;
        let value: number | undefined;
        if (!suppress) {
            value = adjustmentNumber(rule.value, character, selections);
            if (value === undefined) continue;
        }
        // Un interruttore spento o una condizione che non c'e' (fail): la regola non vale adesso e non c'e' nulla da leggere
        const { tag, predicate } = splitBonusTag(rule.predicate);
        const outcome = evaluateSheetPredicate(predicate, plain);
        if (outcome === 'fail') continue;
        out.push({
            ar, mode: mode as AdjustMode, suppress, value, tag,
            slug: typeof rule.slug === 'string' && rule.slug ? rule.slug : undefined,
            selectors: ruleSelectors(rule), outcome,
            maxApplications: typeof rule.maxApplications === 'number' ? rule.maxApplications : Infinity,
            priority: typeof rule.priority === 'number' ? rule.priority : MODE_PRIORITY[mode as AdjustMode],
        });
    }
    return out.sort((a, b) => a.priority - b.priority);
}

/**
 * L'AdjustModifier di un talento dietro un SUO interruttore (Twitchy, United Assault) e' gia' letta da featAdjustModifiers e dalla sezione situazionale
 * (il gruppo dell'interruttore mostra il numero alzato): sui tick non si applica due volte. Sui buff basta l'idempotenza (upgrade/override).
 */
function ownedByFeatToggle(character: Character): Set<string> {
    // Una condizione (`self:condition:doomed:2`) la decide la scheda da sola: non e' un interruttore del talento
    return new Set(listFeatAdjustments(character).filter(a => a.needed.some(n => !n.startsWith('self:condition:'))).map(a => `${a.featId}|${a.slug}|${a.mode}|${a.value}`));
}

function isHandledElsewhere(character: Character, adj: SheetAdjustment, featToggles: Set<string>): boolean {
    const { source, rule } = adj.ar;
    if (source.kind !== 'feat') return false;
    if (adj.value !== undefined && featToggles.has(`${source.id}|${adj.slug}|${adj.mode}|${adj.value}`)) return true;
    // Do You Know Who I Am?, Web Walker...: la scelta del talento (pick) la legge la voce della sezione situazionale
    return featRulePickState(character, source.id, rule.predicate) !== 'none';
}

/** Il selettore Foundry di una AdjustModifier copre il selettore di un nostro buff (`saving-throw` copre Tempra/Riflessi/Volonta', `skill-check` ogni abilita'). */
export function coversBuffSelector(adjustSelector: string, buffSelector: string): boolean {
    if (adjustSelector === 'all') return true;
    const mapped = mapFlatModifierSelector(adjustSelector) ?? adjustSelector;
    if (mapped === buffSelector) return true;
    if (mapped === 'all-saves') return ['fortitude', 'reflex', 'will', 'all-saves'].includes(buffSelector);
    if (mapped === 'skill-*') return buffSelector.startsWith('skill-');
    return false;
}

/**
 * Punto 1 per i buff sempre attivi: l'AdjustModifier con predicato deciso cambia il numero dei buff con lo stesso `slug` (e un selettore in comune).
 * `suppress` toglie il buff. Il cumulo dei tipi resta quello centrale: qui cambia solo il numero.
 */
export function applyAdjustModifierBuffs(character: Character): Character {
    const buffsWithSlug = (character.buffs ?? []).filter(b => b.slug);
    if (buffsWithSlug.length === 0) return character;
    const adjustments = listAdjustments(character).filter(a => a.outcome === 'pass' && a.slug && !(a.ar.source.kind === 'feat' && featRulePickState(character, a.ar.source.id, a.ar.rule.predicate) !== 'none'));
    if (adjustments.length === 0) return character;
    const buffs = (character.buffs ?? []).map(b => ({ ...b }));
    const removed = new Set<string>();
    for (const adj of adjustments) {
        let applications = 0;
        for (const b of buffs) {
            // Le velocita' hanno il loro percorso (recalcMovementSenses): il buff 'speed' non si tocca qui
            if (removed.has(b.id) || b.slug !== adj.slug || b.selector === 'speed' || (adj.selectors.length > 0 && !adj.selectors.some(s => coversBuffSelector(s, b.selector)))) continue;
            if (applications >= adj.maxApplications) break;
            if (adj.suppress) removed.add(b.id);
            else b.bonus = applyAdjustMode(adj.mode, b.bonus, adj.value!);
            applications++;
        }
    }
    return { ...character, buffs: buffs.filter(b => !removed.has(b.id)) };
}

// ---------------------------------------------------------------------------
// Tick opzionali sul tiro
// ---------------------------------------------------------------------------

/** Atomi di un predicato che aspettano il tiro o il bersaglio (non gli interruttori ne' i fatti della scheda): il testo «solo se» del tick. */
function rollAtomsOf(predicate: unknown, out: string[] = []): string[] {
    if (typeof predicate === 'string') {
        if (classifyAtom(predicate) === 'roll' && !/^(?:heritage|ancestry|background|feat|skill|class):/.test(predicate)) out.push(predicate);
    } else if (Array.isArray(predicate)) predicate.forEach(p => rollAtomsOf(p, out));
    else if (predicate && typeof predicate === 'object') {
        for (const [key, value] of Object.entries(predicate)) {
            const hp = hpThresholdAtom(key, value);
            if (hp) rollAtomsOf(hp, out);
            else if (key === 'not' && typeof value === 'string') out.push(...rollAtomsOf(value).map(a => `not:${a}`));
            else rollAtomsOf(value, out);
        }
    }
    return out;
}

interface TargetRule { ar: ActiveRule; index: number }

/** Le FlatModifier (di qualunque fonte della scheda) che l'AdjustModifier cambia: stesso `slug` e almeno un selettore in comune; l'indice e' quello degli id dei tick. */
function targetsOf(adj: Pick<SheetAdjustment, 'ar' | 'slug' | 'tag' | 'selectors'>, rules: ActiveRule[]): TargetRule[] {
    if (!adj.slug && !adj.tag) return [];
    const out: TargetRule[] = [];
    rules.forEach((ar, index) => {
        // Una FlatModifier senza `slug` ha quello dell'oggetto, come in Foundry e come sul lato dei buff; per tag, solo quelle della stessa fonte con quel tag
        const named = adj.tag
            ? ar.source.id === adj.ar.source.id && Array.isArray(ar.rule.tags) && ar.rule.tags.includes(adj.tag)
            : ((typeof ar.rule.slug === 'string' && ar.rule.slug) || foundrySlug(ar.source.name)) === adj.slug;
        if (ar.rule.key !== 'FlatModifier' || !named || ar === adj.ar) return;
        if (selectorsOverlap(adj.selectors, ruleSelectors(ar.rule))) out.push({ ar, index });
    });
    return out;
}

const tickId = (t: TargetRule): string => `${t.ar.source.kind}:${t.ar.source.id}:FlatModifier:${t.index}`;

/**
 * Punto 1 per i tick: l'AdjustModifier con predicato deciso cambia il numero del tick opzionale con lo stesso `slug` (in luogo, cosi' il tick resta uno solo).
 * Chiamata da listOptionalRollModifiers sulla lista gia' costruita.
 */
export function applyAdjustmentsToTicks(character: Character, ticks: OptionalRollModifier[]): void {
    const adjustments = listAdjustments(character).filter(a => a.outcome === 'pass' && (a.slug || a.tag) && !a.suppress);
    if (adjustments.length === 0) return;
    const rules = [...getActiveRules(character), ...getAppliedClassFeatureRules(character)];
    const featToggles = ownedByFeatToggle(character);
    for (const adj of adjustments) {
        if (isHandledElsewhere(character, adj, featToggles)) continue;
        for (const t of targetsOf(adj, rules)) {
            const m = ticks.find(x => x.id === tickId(t));
            if (m) m.bonus = applyAdjustMode(adj.mode, m.bonus, adj.value!);
        }
    }
}

/**
 * Punto 2: l'AdjustModifier il cui predicato aspetta il tiro o il bersaglio non puo' cambiare un numero adesso: diventa un tick opzionale ALTERNATIVO con il
 * valore completo (Cursebreak Bulwark: +1 contro gli incantesimi, +2 contro le maledizioni = un tick a +2), dello stesso tipo del tick di base e nello stesso
 * `exclusiveGroup` (armarne uno spegne l'altro): il cumulo «il piu' alto per tipo» resta quello centrale. Se il modificatore di base e' un buff sempre attivo
 * (nessun tick) il tick pieno compete con lui per tipo. Solo con il modificatore di base che la scheda offre davvero (il suo predicato non fallisce adesso)
 * e con un numero calcolabile (le formule che leggono l'arma, `@weapon`, restano ai tick dei Colpi). Aggiunge a `out` e marca i tick di base.
 */
export function addAdjustAlternativeTicks(character: Character, out: OptionalRollModifier[]): void {
    const adjustments = listAdjustments(character).filter(a => a.outcome === 'conditional' && a.slug && !a.suppress);
    if (adjustments.length === 0) return;
    const rules = [...getActiveRules(character), ...getAppliedClassFeatureRules(character)];
    const featToggles = ownedByFeatToggle(character);
    const plain = buildSheetFacts(character);
    for (const adj of adjustments) {
        if (isHandledElsewhere(character, adj, featToggles)) continue;
        const adjAtoms = rollAtomsOf(adj.ar.rule.predicate);
        if (adjAtoms.length === 0) continue;
        for (const t of targetsOf(adj, rules)) {
            if (evaluateSheetPredicate(t.ar.rule.predicate, plain) === 'fail') continue;
            const base = evaluateRuleNumber(t.ar.rule.value, character, t.ar.selections);
            if (base === undefined) continue;
            const full = applyAdjustMode(adj.mode, base, adj.value!);
            if (full === base) continue;
            const selectors = [...new Set(ruleSelectors(t.ar.rule).map(s => mapFlatModifierSelector(s)).filter((s): s is string => !!s))];
            if (selectors.length === 0) continue;
            const conditions = [...new Set([...rollAtomsOf(t.ar.rule.predicate), ...adjAtoms].map(a => resolveDragonbloodAtom(a, character)))];
            // Traditional Resistances prima della scelta dell'esemplare: come il tick di base, non c'è ancora niente da offrire
            if (conditions.some(a => a.includes(DRAGONBLOOD_REF))) continue;
            const type = typeof t.ar.rule.type === 'string' ? t.ar.rule.type : 'untyped';
            const group = `adjust:${tickId(t)}`;
            const baseTick = out.find(x => x.id === tickId(t));
            if (baseTick) baseTick.exclusiveGroup = group;
            out.push({
                id: `${adj.ar.source.kind}:${adj.ar.source.id}:AdjustModifier:${adj.slug}:${t.index}`,
                name: adj.ar.source.name, bonus: full, bonusType: type, selectors, conditions, source: adj.ar.source.name,
                ...italianTickSource(adj.ar.source),
                ...(baseTick ? { exclusiveGroup: group } : {}),
            });
        }
    }
}

// ---------------------------------------------------------------------------
// Penalita' delle condizioni di stato
// ---------------------------------------------------------------------------

const PENALTY_CONDITIONS = ['clumsy', 'enfeebled', 'frightened', 'sickened', 'stupefied', 'drained'] as const;
const PENALTY_ATOM = /^penalty:slug:(clumsy|enfeebled|frightened|sickened|stupefied|drained)$/;

/** I tipi di condizione che il predicato nomina con `penalty:slug:<condizione>` (da solo o dentro un `or`); `null` se il predicato dice anche altro. */
function penaltyConditionsOf(predicate: unknown): string[] | null {
    if (predicate === undefined) return [];
    const found: string[] = [];
    const walk = (p: unknown): boolean => {
        if (typeof p === 'string') {
            const m = PENALTY_ATOM.exec(p);
            if (!m) return false;
            found.push(m[1]);
            return true;
        }
        if (Array.isArray(p)) return p.every(walk);
        if (p && typeof p === 'object') {
            const keys = Object.keys(p);
            return keys.length === 1 && keys[0] === 'or' && walk((p as { or: unknown }).or);
        }
        return false;
    };
    return walk(predicate) ? found : null;
}

/**
 * Punto 3: di quanto si abbassa il valore di ogni condizione di stato per calcolarne la penalita' (Sanguine Tenacity: Drained ed Enfeebled come se il valore
 * fosse 1 piu' basso; Svetocher: Drained sulla Tempra; No Stranger to Death: Drained e Sickened). Solo `add` con un numero positivo e predicato fatto dei soli
 * atomi `penalty:slug:*`; senza atomi vale lo `slug` della regola se e' quello di una condizione (Svetocher: `drained`).
 */
export function computeConditionPenaltyRelief(character: Character): Record<string, { all?: number; fortitude?: number }> {
    const relief: Record<string, { all?: number; fortitude?: number }> = {};
    for (const adj of listAdjustments(character)) {
        if (adj.mode !== 'add' || adj.suppress || !adj.value || adj.value <= 0) continue;
        const named = penaltyConditionsOf(adj.ar.rule.predicate);
        if (named === null) continue;
        const slugCondition = (PENALTY_CONDITIONS as readonly string[]).includes(adj.slug ?? '') ? [adj.slug!] : [];
        // Una regola senza slug ne' atomi non nomina nessuna condizione: non e' una riduzione di penalita'
        // Selettore: solo `fortitude` (Svetocher: «the penalty to your Fortitude saves») riduce solo il TS su Tempra; ogni altro selettore vale per tutto
        const scope = adj.selectors.length > 0 && adj.selectors.every(s => s === 'fortitude') ? 'fortitude' : 'all';
        for (const condition of new Set([...named, ...slugCondition])) {
            const entry = (relief[condition] ??= {});
            entry[scope] = (entry[scope] ?? 0) + adj.value;
        }
    }
    return relief;
}

/** Ricalcolo: scrive (o toglie) `conditionPenaltyRelief`, letto da getEffectiveConditions. Senza riduzioni la scheda resta identica. */
export function applyConditionPenaltyRelief(character: Character): Character {
    const relief = computeConditionPenaltyRelief(character);
    if (Object.keys(relief).length === 0) {
        if (character.conditionPenaltyRelief === undefined) return character;
        const { conditionPenaltyRelief: _removed, ...rest } = character;
        void _removed;
        return rest as Character;
    }
    return { ...character, conditionPenaltyRelief: relief };
}
