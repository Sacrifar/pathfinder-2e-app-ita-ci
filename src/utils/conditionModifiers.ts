/**
 * Condition Modifiers & Buffs Utility
 * Calculates penalties from active conditions and bonuses from buffs
 * Implements PF2e stacking rules: per type (status, circumstance, item) only the highest
 * bonus and the worst penalty apply; untyped penalties stack.
 */

import { getConditions, type LoadedCondition } from '../data/pf2e-loader';
import { AbilityName, BonusType, BonusSelector } from '../types';
import type { Character } from '../types/character';
import { getOracleCurseConditions } from './oracleCurseEffects';
import { getRageInstinct, isRaging } from './barbarianRage';
import { hasLargeWeaponClumsy, isLargeWeaponClumsy } from './weaponCustomOptions';
import { customTraitId } from './customTerms';

/**
 * Each field holds the WORST (most negative) penalty of that category.
 * Status penalties from different conditions never stack, so the getters below
 * combine categories with Math.min instead of adding them.
 */
export interface ConditionPenalties {
    fixedAC?: number; // Petrified replaces AC entirely.
    all: number;           // Frightened, Sickened - applies to all checks and DCs
    dexBased: number;      // Clumsy - AC, Reflex, DEX skills, ranged attacks
    strBased: number;      // Enfeebled - STR skills, melee attacks, damage
    conBased: number;      // Drained - Constitution-based (Fortitude)
    intBased: number;      // Stupefied
    wisBased: number;      // Stupefied
    chaBased: number;      // Stupefied
    attack: number;        // Circumstance attack penalties read from the condition data (e.g. prone -2)
    ac: number;            // Circumstance AC penalties (e.g. off-guard -2)
    savingThrow: number;   // Circumstance save penalties
    perception: number;    // Circumstance perception penalties
    speed: number;         // Speed only
    statusAC: number;      // Status penalty to AC only (Fatigued, Unconscious)
    statusSave: number;    // Status penalty to saving throws only (Fatigued)
    statusAttack: number;  // Status penalty to attack rolls only (from the condition data rules)
    statusPerception: number; // Status penalty to Perception only (Blinded -4)
    untypedAttack: number;     // Untyped (or item) penalties from the condition data: they stack (sum)
    untypedAC: number;
    untypedSave: number;
    untypedPerception: number;
    statusSkill: number;       // Status penalty to skill checks only (Fascinated -2)
    skill: number;             // Circumstance penalties to skill checks
    untypedSkill: number;
    statusReflex: number;      // Status penalty to Reflex saves only (Unconscious -4)
    reflex: number;            // Circumstance penalties to Reflex saves
    untypedReflex: number;
    fortitudeRelief: number;   // AdjustModifier on the Fortitude save only (Svetocher): how much of the Drained penalty the Fortitude save does not take (>= 0)
}

const EMPTY_PENALTIES: ConditionPenalties = {
    all: 0,
    dexBased: 0,
    strBased: 0,
    conBased: 0,
    intBased: 0,
    wisBased: 0,
    chaBased: 0,
    attack: 0,
    ac: 0,
    savingThrow: 0,
    perception: 0,
    speed: 0,
    statusAC: 0,
    statusSave: 0,
    statusAttack: 0,
    statusPerception: 0,
    untypedAttack: 0,
    untypedAC: 0,
    untypedSave: 0,
    untypedPerception: 0,
    statusSkill: 0,
    skill: 0,
    untypedSkill: 0,
    statusReflex: 0,
    reflex: 0,
    untypedReflex: 0,
    fortitudeRelief: 0,
};

type PenaltyKey = Exclude<keyof ConditionPenalties, 'fixedAC' | 'all' | 'dexBased' | 'strBased' | 'conBased' | 'intBased' | 'wisBased' | 'chaBased' | 'speed'>;

/**
 * Files a penalty read from the condition data under the field of its rule type: status (worst only), circumstance
 * (worst only), anything else (untyped, item) stacks by sum. A rule without type is parsed as 'status' by the loader.
 */
function addTypedRulePenalty(
    penalties: ConditionPenalties,
    type: 'status' | 'circumstance' | 'item' | 'untyped',
    keys: { status: PenaltyKey; circumstance: PenaltyKey; untyped: PenaltyKey },
    value: number
): void {
    if (type === 'status') penalties[keys.status] = Math.min(penalties[keys.status], value);
    else if (type === 'circumstance') penalties[keys.circumstance] = Math.min(penalties[keys.circumstance], value);
    else penalties[keys.untyped] += value;
}

export interface ModifierBreakdown {
    total: number;
    status: number;
    circumstance: number;
    item: number;
    penalty: number;      // From buffs with negative values
    condition: number;    // From actual conditions
}

export interface ActiveModifiers {
    ac: ModifierBreakdown;
    fortitude: ModifierBreakdown;
    reflex: ModifierBreakdown;
    will: ModifierBreakdown;
    perception: ModifierBreakdown;
    attack: ModifierBreakdown;
    damage: ModifierBreakdown;
    speed: ModifierBreakdown;
    skills: { [skillName: string]: ModifierBreakdown };
    abilities: { [ability in AbilityName]: ModifierBreakdown };
}

/** Conditions whose status penalties are modelled explicitly (the loader's rule parsing is unreliable for them). */
const STATUS_CONDITIONS = new Set(['frightened', 'sickened', 'clumsy', 'enfeebled', 'drained', 'stupefied', 'fatigued', 'encumbered']);

const CONDITION_ID_TO_SLUG: Record<string, string> = {
    TBSHQspnbcqxsmjL: 'frightened',
    fesd1n5eVhpCSS18: 'sickened',
    i3OJZU2nk64Df3xm: 'clumsy',
    MIRkyAjyBeXivMa7: 'enfeebled',
    '4D2KBtexWXa6oUMR': 'drained',
    e1XGnhKNSQIm5IXg: 'stupefied',
};

/** Slug of any condition id (Foundry _id or slug); falls back to the id itself. */
export function getConditionSlug(id: string): string {
    if (CONDITION_ID_TO_SLUG[id]) return CONDITION_ID_TO_SLUG[id];
    try {
        const found = getConditions().find(c => c.id === id);
        if (found) return found.name.toLowerCase().replace(/\s+/g, '-');
    } catch {
        // loader unavailable
    }
    return id;
}

/**
 * Data of a condition from either id format: the Foundry `_id` (added by hand on the sheet) or the slug (derived and granted
 * conditions, Oracle's curse). Every reader of the condition data goes through here: an `_id`-only lookup drops the rules of the others.
 */
export function findConditionData(id: string): LoadedCondition | undefined {
    const all = getConditions();
    return all.find(c => c.id === id) ?? all.find(c => c.name.toLowerCase().replace(/\s+/g, '-') === id);
}

function resolveConditionSlug(id: string): string | null {
    if (STATUS_CONDITIONS.has(id)) return id;
    const slug = getConditionSlug(id);
    return STATUS_CONDITIONS.has(slug) ? slug : null;
}

/**
 * Conditions after a full night's rest: Drained and Doomed decrease by 1, Fatigued ends.
 * A night's turns exhaust Frightened and the actions lost to valued Stunned (Player Core pp. 444–446).
 * An explicit duration is in rounds. Conditions still granted by a source are derived separately.
 */
export function applyLongRestToConditions<T extends { id: string; value?: number; duration?: number }>(conditions: T[], drainedReduction = 1): T[] {
    const result: T[] = [];
    const rounds = 8 * 60 * 10;
    for (const condition of conditions || []) {
        if (condition.duration !== undefined && condition.duration <= rounds) continue;
        const c = condition.duration === undefined ? condition : { ...condition, duration: condition.duration - rounds };
        const slug = getConditionSlug(c.id);
        if (slug === 'fatigued') continue;
        // Persistent damage normally runs its course in a minute (Player Core p. 445).
        if (c.duration === undefined && (slug === 'persistent-damage' || slug === 'frightened' || (slug === 'stunned' && c.value !== undefined))) continue;
        if (slug === 'drained' || slug === 'doomed') {
            const v = (c.value ?? 1) - (slug === 'drained' ? drainedReduction : 1); // Fast Recovery: drained -2
            if (v <= 0) continue;
            result.push({ ...c, value: v });
            continue;
        }
        result.push(c);
    }
    return result;
}

/** Wounded ends when the character is back to full HP, by any means, and then rests 10 minutes: true for a night that ends at full HP. */
export function endWoundedAtFullHP<T extends { id: string }>(conditions: T[], hp: { current: number; max: number }): T[] {
    return hp.max > 0 && hp.current >= hp.max ? conditions.filter(c => getConditionSlug(c.id) !== 'wounded') : conditions;
}

/**
 * Typed modifier aggregation (PF2e stacking rules).
 * Per type (status, circumstance, item) only the highest bonus and the worst penalty apply.
 * Untyped modifiers (any other type, e.g. 'untyped' or legacy 'penalty') stack.
 */
export function aggregateTypedModifiers(modifiers: { type: string; value: number }[]): number {
    const best: Record<string, number> = {};
    const worst: Record<string, number> = {};
    let untyped = 0;

    for (const m of modifiers) {
        if (!m.value) continue;
        const typed = m.type === 'status' || m.type === 'circumstance' || m.type === 'item';
        if (!typed) {
            untyped += m.value;
            continue;
        }
        if (m.value > 0) best[m.type] = Math.max(best[m.type] ?? 0, m.value);
        else worst[m.type] = Math.min(worst[m.type] ?? 0, m.value);
    }

    const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
    return sum(best) + sum(worst) + untyped;
}

/**
 * The character's conditions plus the Encumbered one caused by carried Bulk (derived flag),
 * unless the player already added Encumbered by hand (never applied twice).
 */
/** `source` / `sourceIt`: what grants a derived condition ("Clumsy 1, from: Giant Catch Pole"), shown on the sheet */
type DerivedCondition = { id: string; value: number; source?: string; sourceIt?: string };
type DerivedConditionResolver = (character: Character) => DerivedCondition[];
const derivedConditionResolvers: DerivedConditionResolver[] = [];
/** A module that derives conditions from the sheet registers itself here (it imports activeRules, which imports this file: no direct import) */
export function registerDerivedConditions(resolver: DerivedConditionResolver): void {
    if (!derivedConditionResolvers.includes(resolver)) derivedConditionResolvers.push(resolver);
}

/**
 * The conditions of `list` plus the ones items, feats and effects grant (grantedConditions.ts, lotto F3): derived, never below the player's own.
 * Without the Oracle / Giant Instinct / carried-Bulk ones: the rules readers that only need «what the sheet is under» (max HP with Drained, Speed with Encumbered,
 * the `self:condition:*` facts) read this one, so a condition granted by an item counts like a stored one.
 */
export function withDerivedConditions<T extends { id: string; value?: number; source?: string; sourceIt?: string }>(character: Character, list: T[]): T[] {
    let out = list;
    for (const resolve of derivedConditionResolvers) {
        for (const derived of resolve(character)) {
            const own = out.find(c => getConditionSlug(c.id) === derived.id);
            if (own && (own.value ?? 1) >= derived.value) continue;
            out = [...out.filter(c => c !== own), derived as unknown as T];
        }
    }
    return out;
}

export function getEffectiveConditions(character: { conditions?: { id: string; value?: number }[]; encumberedByBulk?: boolean; oracleCurse?: unknown }): { id: string; value?: number; penaltyRelief?: PenaltyRelief; source?: string; sourceIt?: string }[] {
    let list: { id: string; value?: number; source?: string; sourceIt?: string }[] = character.conditions || [];
    // Giant Instinct (Titan Mauler): wielding the larger weapon (instinct toggle, while raging) gives Clumsy 1 that can't be removed
    if ((character as Character).activeRage?.instinctEmpowered && isRaging(character as Character) && getRageInstinct(character as Character) === 'giant'
        && !list.some(c => getConditionSlug(c.id) === 'clumsy' && (c.value ?? 1) >= 1)) {
        list = [...list.filter(c => getConditionSlug(c.id) !== 'clumsy'), { id: 'clumsy', value: 1 }];
    }
    // Large weapon (Items and Sizes): a Small/Medium wielder is clumsy 1 while wielding it (toggle on the weapon card)
    if (hasLargeWeaponClumsy(character as Character) && isLargeWeaponClumsy()
        && !list.some(c => getConditionSlug(c.id) === 'clumsy' && (c.value ?? 1) >= 1)) {
        list = [...list.filter(c => getConditionSlug(c.id) !== 'clumsy'), { id: 'clumsy', value: 1 }];
    }
    // Conditions of the Oracle's curse (Clumsy, Enfeebled, Stupefied at cursebound): derived, never below the player's own
    if (character.oracleCurse) {
        for (const derived of getOracleCurseConditions(character as Character)) {
            const own = list.find(c => getConditionSlug(c.id) === derived.id);
            if (derived.id === 'persistent-damage') { if (!own) list = [...list, derived]; continue; } // tracking marker: never replaces the player's own
            if (own && (own.value ?? 1) >= derived.value) continue;
            list = [...list.filter(c => c !== own), derived];
        }
    }
    list = withDerivedConditions(character as Character, list);
    list = withOtherPreciseSense(list, character as Character);
    const withEncumbered = !character.encumberedByBulk || list.some(c => getConditionSlug(c.id) === 'encumbered') ? list : [...list, { id: 'encumbered' }];
    return withPenaltyRelief(withEncumbered, (character as Character).conditionPenaltyRelief);
}

const NON_VISUAL_SENSES = new Set(['echolocation', 'tremorsense', 'scent', 'lifesense', 'wavesense', 'thoughtsense', 'spiritsense', 'motion-sense', 'hearing']);

/** Senses that work by sound: lost while Deafened */
const HEARING_SENSES = new Set(['echolocation', 'hearing']);

/**
 * Blinded: «if vision is your only precise sense, you take a -4 status penalty to Perception checks». With another precise sense
 * (the echolocation of the Pallesthetic Mutagen, unless Deafened) the entry is marked and the calculator leaves the penalty out.
 */
function withOtherPreciseSense<C extends { id: string }>(list: C[], character: Character): Array<C & { otherPreciseSense?: boolean }> {
    const deafened = list.some(c => getConditionSlug(c.id) === 'deafened');
    if (!character.senseDetails?.some(s => s.acuity === 'precise' && !s.conditional && NON_VISUAL_SENSES.has(s.type) && !(deafened && HEARING_SENSES.has(s.type)))) return list;
    return list.map(c => (getConditionSlug(c.id) === 'blinded' ? { ...c, otherPreciseSense: true } : c));
}

/**
 * AdjustModifier `penalty:slug:<condition>` (Sanguine Tenacity, Svetocher, No Stranger to Death): the penalty of the condition is worked out as if its value were
 * lower (`penaltyRelief`, read by calculateConditionPenalties); the value itself stays (the lost HP of Drained come from the value and from the feat's own rule).
 */
function withPenaltyRelief(list: { id: string; value?: number; source?: string; sourceIt?: string }[], relief: Record<string, PenaltyRelief> | undefined): { id: string; value?: number; penaltyRelief?: PenaltyRelief; source?: string; sourceIt?: string }[] {
    if (!relief) return list;
    return list.map(c => {
        const n = relief[getConditionSlug(c.id)];
        return n ? { ...c, penaltyRelief: n } : c;
    });
}

/** How much lower a condition's value counts for its penalty: on everything (`all`, Sanguine Tenacity) or only on the Fortitude save (`fortitude`, Svetocher) */
export interface PenaltyRelief { all?: number; fortitude?: number }

/**
 * The active conditions plus the ones they grant (Foundry GrantItem: Unconscious → Blinded, Off-Guard, Prone;
 * Prone → Off-Guard; Grabbed/Restrained → Off-Guard, Immobilized; Dying → Unconscious...), transitively and without
 * duplicates. A granted condition is never stored on the character: it disappears with the condition that grants it.
 * Encumbered's Clumsy is skipped (the status conditions are modelled explicitly in `calculateConditionPenalties`).
 */
function withGrantedConditions(active: { id: string; value?: number; penaltyRelief?: PenaltyRelief; otherPreciseSense?: boolean }[]): { id: string; value?: number; penaltyRelief?: PenaltyRelief; otherPreciseSense?: boolean }[] {
    return [...active, ...getGrantedConditions(active).map(g => ({ id: g.id }))];
}

/**
 * The conditions that `active` grants and does not already contain (transitively, without duplicates), each with the slug
 * of the condition that granted it ("Prone from unconscious"). Shown by the sheet as derived, read-only entries.
 */
export function getGrantedConditions(active: { id: string; value?: number }[]): { id: string; slug: string; grantedBy: string }[] {
    const result: { id: string; slug: string; grantedBy: string }[] = [];
    const queue = active.map(c => c.id);
    const seen = new Set(active.map(c => getConditionSlug(c.id)));
    const all = getConditions();
    for (let i = 0; i < queue.length; i++) {
        const slug = getConditionSlug(queue[i]);
        if (STATUS_CONDITIONS.has(slug)) continue;
        const data = findConditionData(queue[i]);
        for (const grantedSlug of data?.grants ?? []) {
            if (seen.has(grantedSlug) || STATUS_CONDITIONS.has(grantedSlug)) continue;
            const granted = all.find(c => getConditionSlug(c.id) === grantedSlug);
            if (!granted) continue;
            seen.add(grantedSlug);
            result.push({ id: granted.id, slug: grantedSlug, grantedBy: slug });
            queue.push(granted.id);
        }
    }
    return result;
}

/**
 * Removes a condition from the stored list. Granted conditions normally vanish with their granter, but Foundry marks the
 * Prone granted by Unconscious as "detach" (`grantsDetached`): it stays, so removing Unconscious (or the Dying that grants it)
 * leaves the character Prone as an explicit condition (still granted by something else, or already listed: nothing is added).
 */
export function removeConditionWithGrants<T extends { id: string; value?: number }>(conditions: T[], conditionId: string): T[] {
    const remaining = conditions.filter(c => c.id !== conditionId);
    if (remaining.length === conditions.length) return conditions;
    const all = getConditions();
    const stillPresent = new Set([...remaining, ...getGrantedConditions(remaining)].map(c => getConditionSlug(c.id)));
    const kept: { id: string }[] = [];
    const queue = [conditionId];
    const visited = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
        const data = findConditionData(queue[i]);
        for (const grantedSlug of data?.grants ?? []) {
            const granted = all.find(c => getConditionSlug(c.id) === grantedSlug);
            if (!granted || visited.has(grantedSlug)) continue;
            visited.add(grantedSlug);
            if (data?.grantsDetached?.includes(grantedSlug)) {
                if (!stillPresent.has(grantedSlug)) { kept.push({ id: granted.id }); stillPresent.add(grantedSlug); }
            } else {
                queue.push(granted.id);
            }
        }
    }
    return [...remaining, ...(kept as unknown as T[])];
}

/**
 * Loses the Dying condition (Player Core, Dying/Wounded): Wounded 1, or Wounded +1 if already wounded. At 0 Hit Points the
 * character stays Unconscious (Prone comes with it as a granted condition); with more than 0 HP it wakes up, and only the
 * detached Prone is kept (`removeConditionWithGrants`). Immutable; an absent id leaves the list untouched.
 */
export function loseDyingCondition<T extends { id: string; value?: number }>(conditions: T[], dyingId: string, currentHP: number, dyingMax = DEFAULT_DYING_MAX): T[] {
    if (!conditions.some(c => c.id === dyingId)) return conditions;
    const all = getConditions();
    const slugOf = (c: { id: string }) => getConditionSlug(c.id);
    let result: T[];
    if (currentHP <= 0) {
        // Unconscious stays (Dying granted it): Prone, Off-Guard and Blinded keep coming from it
        result = conditions.filter(c => c.id !== dyingId);
        const unconscious = all.find(c => getConditionSlug(c.id) === 'unconscious');
        if (unconscious && !result.some(c => slugOf(c) === 'unconscious')) result = [...result, { id: unconscious.id } as T];
    } else {
        result = removeConditionWithGrants(conditions, dyingId);
    }
    // Wounded is not tied to Doomed (temporary): its cap stays the base value you die at - 1
    const woundedMax = Math.max(1, dyingMax - 1);
    const existing = result.find(c => slugOf(c) === 'wounded');
    if (existing) {
        // Wounded stored twice (slug and Foundry _id): one entry survives, raised once, from the highest value
        const highest = Math.max(...result.filter(c => slugOf(c) === 'wounded').map(c => c.value ?? 1));
        return result
            .filter(c => c === existing || slugOf(c) !== 'wounded')
            .map(c => c === existing ? { ...c, value: Math.min(woundedMax, highest + 1) } : c);
    }
    const wounded = all.find(c => getConditionSlug(c.id) === 'wounded');
    return wounded ? [...result, { id: wounded.id, value: 1 } as T] : result;
}

const DEFAULT_DYING_MAX = 4;

/**
 * The BASE value you die at (4, Diehard 5), from the recalculated general stats; 4 when the sheet has none yet. The Doomed
 * reduction is NOT included: the condition helpers below (`gainedConditionValue`, `loseDyingCondition`, `restoreHitPoints`,
 * `updateConditionValue`) apply it themselves from the condition list, so pass them this base value, never the reduced one.
 */
export function getDyingMax(character: { generalStats?: { dyingMax?: number } }): number {
    return character.generalStats?.dyingMax ?? DEFAULT_DYING_MAX;
}

/**
 * The value at which you die with the Doomed condition (doomed.json: "The dying value at which you die is reduced by your
 * doomed value"): `baseMax` minus the Doomed value, never below 1 (the text would kill at 0; the sheet keeps a minimum of 1).
 */
export function effectiveDyingMax(conditions: { id: string; value?: number }[], baseMax = DEFAULT_DYING_MAX): number {
    const doomed = conditions.filter(c => getConditionSlug(c.id) === 'doomed').reduce((max, c) => Math.max(max, c.value ?? 1), 0);
    return Math.max(1, baseMax - doomed);
}

/**
 * Death signal (derived, nothing is stored or deleted). Player Core p. 412: "The maximum dying value at which you die is reduced
 * by your doomed value… If your maximum dying value is ever reduced to 0, you instantly die" (so Doomed at or above the base value
 * kills even without Dying), and p. 411 Dying: you die at the maximum dying value. True when Doomed >= `baseMax`, or when the Dying
 * value reaches `baseMax` minus Doomed. The sheet shows it as "Dead"; the character stays editable and can still be healed by hand.
 */
export function isDeadFromDying(conditions: { id: string; value?: number }[], baseMax = DEFAULT_DYING_MAX): boolean {
    const valueOf = (slug: string) => conditions.filter(c => getConditionSlug(c.id) === slug).reduce((max, c) => Math.max(max, c.value ?? 1), 0);
    const threshold = baseMax - valueOf('doomed');
    if (threshold <= 0) return true;
    return valueOf('dying') >= threshold;
}

/**
 * Value of a condition being added (Player Core, Wounded): gaining Dying while Wounded raises Dying by the Wounded value
 * (never above the value you die at: `dyingMax` minus Doomed); Wounded can't go above the BASE `dyingMax` - 1 (3, or 4 with
 * Diehard; Doomed is temporary and does not lower it). Other conditions keep the chosen value. `dyingMax` is the base
 * (Doomed is read from `conditions`).
 */
export function gainedConditionValue(conditions: { id: string; value?: number }[], conditionId: string, value: number | undefined, dyingMax = DEFAULT_DYING_MAX): number | undefined {
    if (value === undefined) return value;
    const slug = getConditionSlug(conditionId);
    const max = effectiveDyingMax(conditions, dyingMax);
    if (slug === 'wounded') return Math.min(value, Math.max(1, dyingMax - 1));
    if (slug !== 'dying') return value;
    const wounded = conditions.find(c => getConditionSlug(c.id) === 'wounded');
    return Math.min(max, value + (wounded ? wounded.value ?? 1 : 0));
}

/**
 * Sets the value of a condition already present (the "+" / "-" of the card). Unlike `gainedConditionValue` it never adds the
 * Wounded value to Dying: Wounded is added only when you GAIN Dying, not when it increases (dying.json: "Your dying condition
 * increases by 1 if you take damage while dying"). Dying stops at the value you die at (minus Doomed), Wounded at the base
 * value - 1 (Doomed does not lower it). Immutable.
 */
export function updateConditionValue<T extends { id: string; value?: number }>(conditions: T[], conditionId: string, value: number, dyingMax = DEFAULT_DYING_MAX): T[] {
    const slug = getConditionSlug(conditionId);
    const capped = slug === 'dying' ? Math.min(value, effectiveDyingMax(conditions, dyingMax)) : slug === 'wounded' ? Math.min(value, Math.max(1, dyingMax - 1)) : value;
    return conditions.map(c => c.id === conditionId ? { ...c, value: capped } : c);
}

/**
 * Conditions after the Hit Points go from `previousHP` to `currentHP`. Only the step from 0 HP (or less) to 1 HP or more
 * matters (Player Core, unconscious: "If you are restored to 1 Hit Point or more, you lose the dying and unconscious
 * conditions"; "If you are unconscious and at 0 Hit Points, but not dying... If you are healed, you lose the unconscious
 * condition"): the character loses Dying (Wounded +1, as for any loss of Dying) and EVERY stored Unconscious, since any
 * Unconscious that exists at 0 HP is gone with the healing. An Unconscious at more than 0 HP (sleep) never passes through
 * here. The Prone detached from Unconscious stays. Same list when nothing applies.
 *
 * Unconscious with more than 0 HP (Player Core p. 412: "If you're unconscious and have more than 1 Hit Point (typically because
 * you're asleep…), you wake up… You take damage, provided the damage doesn't reduce you to 0 Hit Points… You receive healing other
 * than the natural healing you get from resting"): any change of HP that stays at 1 or more wakes the character (every stored
 * Unconscious is lost, the detached Prone stays). `options.naturalHealing` marks the HP regained by resting, which does NOT wake
 * (the long rest of RestModal); `options.event` ('damage' | 'healing', from the HP manager) wakes even when the HP are unchanged;
 * going from 0 HP to 1 or more is handled as before in both cases. Dying never lasts above 0 HP.
 */
export function restoreHitPoints<T extends { id: string; value?: number }>(conditions: T[], previousHP: number, currentHP: number, dyingMax = DEFAULT_DYING_MAX, options: { naturalHealing?: boolean; event?: 'damage' | 'healing' } = {}): T[] {
    if (currentHP < 1) return conditions;
    if (previousHP >= 1) {
        // `options.event`: the caller applied damage or healing, so it counts even when the HP did not change (damage absorbed by
        // temporary HP, healing at full HP or cancelled by a healing penalty): "You take damage" / "You receive healing" (p. 412)
        if (options.event === 'damage' || currentHP < previousHP) return conditions;
        if (!options.event && (previousHP === currentHP || (options.naturalHealing && currentHP > previousHP))) return conditions;
        if (!conditions.some(c => getConditionSlug(c.id) === 'unconscious')) return conditions;
        let awake = conditions;
        for (let unconscious = awake.find(c => getConditionSlug(c.id) === 'unconscious'); unconscious; unconscious = awake.find(c => getConditionSlug(c.id) === 'unconscious')) {
            awake = removeConditionWithGrants(awake, unconscious.id);
        }
        return awake;
    }
    const dying = conditions.find(c => getConditionSlug(c.id) === 'dying');
    // Dying may be stored more than once (slug and Foundry _id): all go, Wounded +1 only once
    let result = dying
        ? loseDyingCondition(conditions.filter(c => c === dying || getConditionSlug(c.id) !== 'dying'), dying.id, currentHP, dyingMax)
        : conditions;
    for (let unconscious = result.find(c => getConditionSlug(c.id) === 'unconscious'); unconscious; unconscious = result.find(c => getConditionSlug(c.id) === 'unconscious')) {
        result = removeConditionWithGrants(result, unconscious.id);
    }
    return result;
}

/**
 * Calculate all penalties from active conditions
 */
export function calculateConditionPenalties(
    activeConditions: { id: string; value?: number; penaltyRelief?: PenaltyRelief; otherPreciseSense?: boolean }[]
): ConditionPenalties {
    if (!activeConditions || activeConditions.length === 0) {
        return { ...EMPTY_PENALTIES };
    }

    const penalties = { ...EMPTY_PENALTIES };

    for (const active of withGrantedConditions(activeConditions)) {
        if (getConditionSlug(active.id) === 'petrified') {
            penalties.fixedAC = 9;
            continue;
        }
        const slug = resolveConditionSlug(active.id);

        if (slug) {
            // AdjustModifier on the penalty of a status condition (Sanguine Tenacity...): the value counts as lower, down to no penalty at all
            // `fortitude` scope (Svetocher): only the Fortitude save counts the condition as lower (`fortitudeRelief`, read by getSavePenaltyParts); the Constitution-based class DC / attack keep the full penalty
            const full = Math.max(1, active.value ?? 1);
            const v = full - (active.penaltyRelief?.all ?? 0);
            if (slug === 'drained' && active.penaltyRelief?.fortitude) {
                penalties.fortitudeRelief = Math.max(penalties.fortitudeRelief, Math.max(0, Math.min(active.penaltyRelief.fortitude, v)));
            }
            if (v <= 0) continue;
            switch (slug) {
                case 'frightened':
                case 'sickened':
                    penalties.all = Math.min(penalties.all, -v);
                    break;
                case 'clumsy':
                    penalties.dexBased = Math.min(penalties.dexBased, -v);
                    break;
                case 'enfeebled':
                    penalties.strBased = Math.min(penalties.strBased, -v);
                    break;
                case 'drained':
                    penalties.conBased = Math.min(penalties.conBased, -v);
                    break;
                case 'stupefied':
                    penalties.intBased = Math.min(penalties.intBased, -v);
                    penalties.wisBased = Math.min(penalties.wisBased, -v);
                    penalties.chaBased = Math.min(penalties.chaBased, -v);
                    break;
                case 'encumbered':
                    // Encumbered: clumsy 1 and -10 ft to all Speeds (the Speed part is applied in recalculateSpeed)
                    penalties.dexBased = Math.min(penalties.dexBased, -1);
                    break;
                case 'fatigued':
                    penalties.statusAC = Math.min(penalties.statusAC, -1);
                    penalties.statusSave = Math.min(penalties.statusSave, -1);
                    break;
            }
            continue;
        }

        const conditionData = findConditionData(active.id);
        if (!conditionData) continue;

        const conditionValue = active.value ?? conditionData.value ?? 1;

        for (const rule of conditionData.rules) {
            // Rules with a predicate (Deafened: initiative/auditory checks) are situational, never always-on
            if (rule.conditional) continue;
            if (rule.selector === 'perception' && active.otherPreciseSense) continue; // Blinded with another precise sense
            // If rule.value is -1, it's a formula using the condition value
            const penaltyValue = rule.value === -1 ? -conditionValue : rule.value;

            switch (rule.selector) {
                case 'attack':
                    addTypedRulePenalty(penalties, rule.type, { status: 'statusAttack', circumstance: 'attack', untyped: 'untypedAttack' }, penaltyValue);
                    break;
                case 'ac':
                    addTypedRulePenalty(penalties, rule.type, { status: 'statusAC', circumstance: 'ac', untyped: 'untypedAC' }, penaltyValue);
                    break;
                case 'saving-throw':
                    addTypedRulePenalty(penalties, rule.type, { status: 'statusSave', circumstance: 'savingThrow', untyped: 'untypedSave' }, penaltyValue);
                    break;
                case 'perception':
                    addTypedRulePenalty(penalties, rule.type, { status: 'statusPerception', circumstance: 'perception', untyped: 'untypedPerception' }, penaltyValue);
                    break;
                case 'skill':
                    addTypedRulePenalty(penalties, rule.type, { status: 'statusSkill', circumstance: 'skill', untyped: 'untypedSkill' }, penaltyValue);
                    break;
                case 'reflex':
                    addTypedRulePenalty(penalties, rule.type, { status: 'statusReflex', circumstance: 'reflex', untyped: 'untypedReflex' }, penaltyValue);
                    break;
                case 'speed':
                    penalties.speed = Math.min(penalties.speed, penaltyValue);
                    break;
                case 'all':
                    penalties.all = Math.min(penalties.all, penaltyValue);
                    break;
                case 'dex-based':
                    penalties.dexBased = Math.min(penalties.dexBased, penaltyValue);
                    break;
                case 'str-based':
                    penalties.strBased = Math.min(penalties.strBased, penaltyValue);
                    break;
                case 'con-based':
                    penalties.conBased = Math.min(penalties.conBased, penaltyValue);
                    break;
                case 'int-based':
                    penalties.intBased = Math.min(penalties.intBased, penaltyValue);
                    break;
                case 'wis-based':
                    penalties.wisBased = Math.min(penalties.wisBased, penaltyValue);
                    break;
                case 'cha-based':
                    penalties.chaBased = Math.min(penalties.chaBased, penaltyValue);
                    break;
            }
        }
    }

    return penalties;
}

/**
 * Filter buffs by selector
 */
/** Trait of a weapon without its parameter: `deadly-d8` -> `deadly`, `thrown-20` -> `thrown` */
const stripTraitParam = (trait: string) => customTraitId(trait)?.replace(/-(?:d\d+|\d+)$/, '') ?? trait.trim();

/** A buff restricted to weapon traits applies to a Strike only when the weapon has at least one of them. */
export function weaponTraitsMatch(wanted: string[] | undefined, weaponTraits: string[] | undefined): boolean {
    if (!wanted?.length) return true;
    const have = (weaponTraits ?? []).map(stripTraitParam).filter(Boolean);
    return wanted.some(w => have.includes(stripTraitParam(w)));
}

function filterBuffsBySelector(
    buffs: Array<{ type: BonusType; selector: BonusSelector; bonus: number; condition?: string; weaponTraits?: string[] }>,
    targetSelector: BonusSelector,
    /** Traits of the weapon of the Strike being computed: buffs with a weapon filter count only then (and only when it matches) */
    weaponTraits?: string[]
): Array<{ type: BonusType; bonus: number }> {
    return buffs
        .filter(buff => {
            // Conditional buffs are optional per-roll modifiers (situationalEffects.ts), never always-on
            if (buff.condition) return false;
            if (buff.weaponTraits?.length && (!weaponTraits || !weaponTraitsMatch(buff.weaponTraits, weaponTraits))) return false;
            if (buff.selector === targetSelector) return true;

            if (buff.selector === 'all-saves' &&
                (targetSelector === 'fortitude' || targetSelector === 'reflex' || targetSelector === 'will')) {
                return true;
            }

            if (buff.selector === 'skill-*' && targetSelector.startsWith('skill-')) {
                return true;
            }

            if (buff.selector === 'ability-*' && targetSelector.startsWith('ability-')) {
                return true;
            }

            return false;
        })
        .map(buff => ({ type: buff.type, bonus: buff.bonus }));
}

// ===== Getters =====

/** Worst status penalty applicable to rolls/DCs keyed to an ability (status penalties never stack). */
export function getAbilityStatusPenalty(ability: AbilityName, penalties: ConditionPenalties): number {
    const specific = ability === 'dex' ? penalties.dexBased
        : ability === 'str' ? penalties.strBased
        : ability === 'con' ? penalties.conBased
        : ability === 'int' ? penalties.intBased
        : ability === 'wis' ? penalties.wisBased
        : penalties.chaBased;
    return Math.min(penalties.all, specific);
}

/**
 * Penalty of the active conditions on one statistic, split by type: `status` (Frightened, Sickened, Clumsy,
 * Enfeebled, Stupefied, Drained, Fatigued, Blinded's Perception: never stacks with another status penalty),
 * `other` (circumstance rules of the condition data, e.g. Prone/off-guard) and `untyped` (untyped/item rules of the
 * condition data: they stack). The data rules are routed by their `rule.type`. All are <= 0.
 * The `*Parts` getters feed `combineItemBonus` / `getBuffBonus` / `combineSelectedBuffs`, which stack them with the
 * buffs of the same statistic by type (worst penalty per type); the plain getters return the sum of the parts.
 */
export interface ConditionPenaltyParts {
    status: number;
    /** Circumstance penalty */
    other: number;
    untyped?: number;
}

export const NO_CONDITION_PENALTY: ConditionPenaltyParts = { status: 0, other: 0 };

export function getSkillPenaltyParts(skillAbility: AbilityName, penalties: ConditionPenalties): ConditionPenaltyParts {
    return {
        status: Math.min(getAbilityStatusPenalty(skillAbility, penalties), penalties.statusSkill),
        other: penalties.skill,
        untyped: penalties.untypedSkill,
    };
}

/**
 * Condition penalty already inside a skill's displayed modifier, as typed "existing bonuses" for the armed optional
 * modifiers of the roll (`applyArmedModifiers`): a tick of the same type (Deafened's -2 status on an auditory check) then
 * stacks with it by type (worst applies) instead of adding up. Pass it with the character's buffs.
 */
export function getSkillConditionExisting(
    character: Parameters<typeof getEffectiveConditions>[0],
    skillAbility: AbilityName | undefined
): Array<{ type: BonusType; bonus: number; selector: BonusSelector }> {
    if (!skillAbility) return [];
    const parts = getSkillPenaltyParts(skillAbility, calculateConditionPenalties(getEffectiveConditions(character)));
    const out: Array<{ type: BonusType; bonus: number; selector: BonusSelector }> = [];
    if (parts.status < 0) out.push({ type: 'status', bonus: parts.status, selector: 'skill-*' });
    if (parts.other < 0) out.push({ type: 'circumstance', bonus: parts.other, selector: 'skill-*' });
    return out;
}

export function getDCPenaltyParts(keyAbility: AbilityName, penalties: ConditionPenalties): ConditionPenaltyParts {
    return { status: getAbilityStatusPenalty(keyAbility, penalties), other: 0 };
}

export function getACPenaltyParts(penalties: ConditionPenalties): ConditionPenaltyParts {
    return { status: Math.min(penalties.all, penalties.dexBased, penalties.statusAC), other: penalties.ac, untyped: penalties.untypedAC };
}

export function getPerceptionPenaltyParts(penalties: ConditionPenalties): ConditionPenaltyParts {
    return { status: Math.min(penalties.all, penalties.wisBased, penalties.statusPerception), other: penalties.perception, untyped: penalties.untypedPerception };
}

export function getSavePenaltyParts(saveAbility: 'con' | 'dex' | 'wis', penalties: ConditionPenalties): ConditionPenaltyParts {
    const isReflex = saveAbility === 'dex';
    // Svetocher: the Fortitude save takes the Drained penalty as if the value were lower (the other Constitution-based statistics keep it)
    const fortitudeRelief = saveAbility === 'con' ? penalties.fortitudeRelief : 0;
    const abilityPenalty = fortitudeRelief ? Math.min(penalties.all, Math.min(0, penalties.conBased + fortitudeRelief)) : getAbilityStatusPenalty(saveAbility, penalties);
    return {
        status: Math.min(abilityPenalty, penalties.statusSave, isReflex ? penalties.statusReflex : 0),
        other: Math.min(penalties.savingThrow, isReflex ? penalties.reflex : 0),
        untyped: penalties.untypedSave + (isReflex ? penalties.untypedReflex : 0),
    };
}

export function getAttackPenaltyParts(penalties: ConditionPenalties, keyAbility?: AbilityName): ConditionPenaltyParts {
    const status = Math.min(keyAbility ? getAbilityStatusPenalty(keyAbility, penalties) : penalties.all, penalties.statusAttack);
    return { status, other: penalties.attack, untyped: penalties.untypedAttack };
}

export function getDamagePenaltyParts(penalties: ConditionPenalties, usesStrength: boolean = true): ConditionPenaltyParts {
    return { status: usesStrength ? penalties.strBased : 0, other: 0 };
}

const sumParts = (p: ConditionPenaltyParts): number => p.status + p.other + (p.untyped ?? 0);

/**
 * Get penalty for a specific skill based on its key ability
 */
export function getSkillPenalty(skillAbility: AbilityName, penalties: ConditionPenalties): number {
    return sumParts(getSkillPenaltyParts(skillAbility, penalties));
}

/**
 * Penalty to a DC (spell DC, class DC) keyed to an ability
 */
export function getDCPenalty(keyAbility: AbilityName, penalties: ConditionPenalties): number {
    return sumParts(getDCPenaltyParts(keyAbility, penalties));
}

/**
 * Get total AC penalty: worst status penalty (frightened/sickened/clumsy/fatigued)
 * plus non-status AC rules (e.g. off-guard circumstance).
 */
export function getACPenalty(penalties: ConditionPenalties): number {
    return sumParts(getACPenaltyParts(penalties));
}

/**
 * Get perception penalty (Wis-based)
 */
export function getPerceptionPenalty(penalties: ConditionPenalties): number {
    return sumParts(getPerceptionPenaltyParts(penalties));
}

/**
 * Get save penalty (for a specific save type)
 */
export function getSavePenalty(
    saveAbility: 'con' | 'dex' | 'wis',
    penalties: ConditionPenalties
): number {
    return sumParts(getSavePenaltyParts(saveAbility, penalties));
}

/**
 * Get attack roll penalty. Pass the ability the attack uses (str for melee, dex for ranged/finesse).
 */
export function getAttackPenalty(penalties: ConditionPenalties, keyAbility?: AbilityName): number {
    return sumParts(getAttackPenaltyParts(penalties, keyAbility));
}

/**
 * Damage penalty (Enfeebled applies to Strength-based damage)
 */
export function getDamagePenalty(penalties: ConditionPenalties, usesStrength: boolean = true): number {
    return sumParts(getDamagePenaltyParts(penalties, usesStrength));
}

/**
 * Maximum HP lost to the drained condition: level x drained value
 */
export function getDrainedMaxHpReduction(
    activeConditions: { id: string; value?: number }[] | undefined,
    level: number
): number {
    let value = 0;
    for (const c of activeConditions || []) {
        if (resolveConditionSlug(c.id) === 'drained') value = Math.max(value, c.value ?? 1);
    }
    return Math.max(1, level) * value;
}

/**
 * Net bonus from the character's buffs for one selector. Bonuses of the same type don't stack (highest wins);
 * penalties follow typed stacking. `condition` (the `get*PenaltyParts` of the same statistic) puts the penalty of
 * the character's conditions in the same pool: a condition's status penalty and a status buff penalty never add up
 * (the worst applies), and the same for circumstance; untyped penalties stack.
 */
/**
 * The buffs that count on the damage of a weapon/unarmed Strike: the `damage` ones plus the Strike-only `strike-damage` ones (United
 * Assault) folded into `damage`. Spell and impulse damage keep reading `damage` alone, so they never get the Strike-only buffs.
 */
export function withStrikeDamageBuffs<T extends { selector: BonusSelector }>(buffs: T[] | undefined, melee = false, kind?: 'strength' | 'dexterity' | 'propulsive' | 'none'): T[] {
    // `melee-damage` (Enlarge: +2 status to melee damage): only on a melee Strike, never on a ranged one (lotto H4 L14; before it had no reader, MAPPA D4)
    const specific = kind === 'dexterity' ? 'dex-damage' : kind === 'strength' || kind === 'propulsive' ? 'str-damage' : undefined;
    return (buffs || []).map(b => (b.selector === 'strike-damage' || b.selector === specific || (melee && (b.selector as string) === 'melee-damage') ? { ...b, selector: 'damage' as BonusSelector } : b));
}

export function getBuffBonus(
    buffs: Array<{ type: BonusType; selector: BonusSelector; bonus: number; condition?: string; weaponTraits?: string[] }> | undefined,
    selector: BonusSelector,
    weaponTraits?: string[],
    condition: ConditionPenaltyParts = NO_CONDITION_PENALTY
): number {
    return combineSelectedBuffs(filterBuffsBySelector(buffs || [], selector, weaponTraits), 0, condition);
}

/** Untyped bonuses (stored as the 'penalty' kind) are never capped by type: they all add up. */
function untypedBonus(matching: Array<{ type: BonusType; bonus: number }>): number {
    return matching.filter(b => b.type === 'penalty' && b.bonus > 0).reduce((a, b) => a + b.bonus, 0);
}

/**
 * Central stacking of an already selected list of buffs with the condition penalty of the same statistic:
 * highest bonus per type (status, circumstance, item; `rune` is an item bonus competing with the item buffs),
 * worst penalty per type with `condition.status` joining the status pool and `condition.other` the circumstance
 * pool, untyped bonuses and penalties add up.
 */
export function combineSelectedBuffs(
    matching: Array<{ type: BonusType; bonus: number }>,
    rune: number,
    condition: ConditionPenaltyParts = NO_CONDITION_PENALTY
): number {
    const best = (type: BonusType) =>
        Math.max(0, ...matching.filter(b => b.type === type && b.bonus > 0).map(b => b.bonus));
    const penalty = aggregateTypedModifiers([
        ...matching.filter(b => b.bonus < 0).map(b => ({ type: b.type, value: b.bonus })),
        { type: 'status', value: condition.status },
        { type: 'circumstance', value: condition.other },
        { type: 'untyped', value: condition.untyped ?? 0 },
    ]);
    return best('status') + best('circumstance') + Math.max(Math.max(0, rune), best('item')) + untypedBonus(matching) + penalty;
}

/**
 * Like getBuffBonus, but `rune` (the item bonus of a potency/resilient rune or an ABP potency) competes with
 * the item buffs: only the highest item bonus counts (resilient +1 with a +2 item save bonus gives +2, not +3).
 * `selector` may list several selectors that share one bonus pool (['attack', 'ranged-attack']).
 */
export function combineItemBonus(
    rune: number,
    buffs: Array<{ type: BonusType; selector: BonusSelector; bonus: number; condition?: string; weaponTraits?: string[] }> | undefined,
    selector: BonusSelector | BonusSelector[],
    weaponTraits?: string[],
    condition: ConditionPenaltyParts = NO_CONDITION_PENALTY
): number {
    const matching = (Array.isArray(selector) ? selector : [selector]).flatMap(s => filterBuffsBySelector(buffs || [], s, weaponTraits));
    return combineSelectedBuffs(matching, rune, condition);
}

/**
 * Calculate active modifiers combining conditions and buffs
 */
export function calculateActiveModifiers(
    activeConditions: { id: string; value?: number }[],
    buffs: Array<{ type: BonusType; selector: BonusSelector; bonus: number; condition?: string; weaponTraits?: string[] }>,
    skills: Array<{ name: string; ability: AbilityName }>,
    /** Traits of the weapon, for the weapon attack/damage totals (buffs with a weapon filter) */
    weaponTraits?: string[]
): ActiveModifiers {
    const penalties = calculateConditionPenalties(activeConditions);

    const calcModifier = (selector: BonusSelector, condition: ConditionPenaltyParts): ModifierBreakdown => {
        const matchingBuffs = filterBuffsBySelector(buffs, selector, weaponTraits);

        const statusBonus = Math.max(0, ...matchingBuffs.filter(b => b.type === 'status' && b.bonus > 0).map(b => b.bonus));
        const circumstanceBonus = Math.max(0, ...matchingBuffs.filter(b => b.type === 'circumstance' && b.bonus > 0).map(b => b.bonus));
        const itemBonus = Math.max(0, ...matchingBuffs.filter(b => b.type === 'item' && b.bonus > 0).map(b => b.bonus));

        // Penalties from buffs alone: worst per type, untyped stack
        const buffPenalty = aggregateTypedModifiers(
            matchingBuffs.filter(b => b.bonus < 0).map(b => ({ type: b.type, value: b.bonus }))
        );

        return {
            // The condition's status penalty and a status buff penalty never add up (the worst applies): combine in one pool
            total: combineSelectedBuffs(matchingBuffs, 0, condition),
            status: statusBonus,
            circumstance: circumstanceBonus,
            item: itemBonus,
            penalty: buffPenalty,
            condition: sumParts(condition),
        };
    };

    return {
        ac: calcModifier('ac', getACPenaltyParts(penalties)),
        fortitude: calcModifier('fortitude', getSavePenaltyParts('con', penalties)),
        reflex: calcModifier('reflex', getSavePenaltyParts('dex', penalties)),
        will: calcModifier('will', getSavePenaltyParts('wis', penalties)),
        perception: calcModifier('perception', getPerceptionPenaltyParts(penalties)),
        attack: calcModifier('attack', getAttackPenaltyParts(penalties)),
        damage: calcModifier('damage', getDamagePenaltyParts(penalties)),
        speed: calcModifier('speed', { status: 0, other: penalties.speed }),
        skills: Object.fromEntries(
            skills.map(skill => [
                skill.name,
                calcModifier(`skill-${skill.name}` as BonusSelector, getSkillPenaltyParts(skill.ability, penalties)),
            ])
        ) as { [skillName: string]: ModifierBreakdown },
        abilities: {
            str: calcModifier('ability-str', { status: getAbilityStatusPenalty('str', penalties), other: 0 }),
            dex: calcModifier('ability-dex', { status: getAbilityStatusPenalty('dex', penalties), other: 0 }),
            con: calcModifier('ability-con', { status: getAbilityStatusPenalty('con', penalties), other: 0 }),
            int: calcModifier('ability-int', { status: getAbilityStatusPenalty('int', penalties), other: 0 }),
            wis: calcModifier('ability-wis', { status: getAbilityStatusPenalty('wis', penalties), other: 0 }),
            cha: calcModifier('ability-cha', { status: getAbilityStatusPenalty('cha', penalties), other: 0 }),
        },
    };
}

/**
 * Check if any penalty is active
 */
export function hasAnyPenalty(penalties: ConditionPenalties): boolean {
    return Object.values(penalties).some(v => v < 0);
}
