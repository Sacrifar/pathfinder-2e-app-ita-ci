/**
 * Situational toggles: roll options the player switches on when a situation applies
 * (rage, a stance, a form, a condition, a raised shield, "while flying"…).
 *
 * Foundry predicates are written against roll options such as `self:effect:rage`. The sheet keeps
 * the options in two places:
 *   - derived from state it already has (rage, stances, conditions, worn armor, shield) so the
 *     existing buttons and the panel always agree, and
 *   - `character.activeToggles`: options the player ticked in the situational-effects panel that
 *     have no other home (forms, "while flying", panache…).
 * `getEffectiveToggles` is the union; `activeRules.ts` evaluates predicates against it.
 * Target/roll context atoms (`action:…`, `target:…`, bare traits) are never toggles: they become
 * optional per-roll modifiers (see situationalEffects.ts).
 */

import type { Character } from '../types';
import { getConditions } from '../data/pf2e-loader';
import { heldCrossbows } from './crossbowCrackShot';
import { CROSSBOW_CRACK_SHOT_TOGGLE } from './rangeToggles';
import { getAlteredWornArmor } from './armorAlterations';
import { TOGGLE_OFF_PREFIX, getItemDefaultOnToggles, hasItemDefaultOn } from './itemToggleStats';
import { getEffectById } from '../data/effectLibrary';
import { getAuraDefaultOnToggles, isAuraDefaultOnAtom } from './auraDefaultOn';
import { isArmorSuppressedByForm } from './armorSuppressionCore';
import { getConditionSlug, removeConditionWithGrants } from './conditionModifiers';
import { hasActiveRageState, startRaging, stopRaging } from './barbarianRage';
import { gainPanache, losePanache } from './swashbucklerPanache';
import { isPsycheUnleashed, unleashPsyche, endUnleashPsyche } from './psychicUnleashPsyche';
import { activateArcaneCascade, deactivateArcaneCascade } from './magusHybridStudy';
import { clearOtherStances, endStance, isStanceToggle } from './stanceState';
import { activeFusion, FUSE_ID, FUSE_TOGGLE } from './fuseStance';
import { HANDS_FREE_ATOM, getHandsFreeCounts } from './handsFree';
// `hasFighterStance` = «a feat with this slug/_id is effective» (despite the name it is not limited to Fighter stances)
import { hasFighterStance } from './fighterStanceSystem';
import { isShieldRaised } from './shieldStats';

/**
 * Class states that already have their own buttons (class modals): the matching roll option
 * follows the state, and switching it in the situational panel drives the state.
 */
const CLASS_STATE_TOGGLES: Record<string, { isOn: (c: Character) => boolean; set: (c: Character, on: boolean) => Character }> = {
    'self:effect:panache': {
        // Swashbuckler class or archetype (hasPanache only accepts the class); legacy real-time expiry honoured
        isOn: c => {
            const p = c.swashbucklerPanache;
            return !!p?.hasPanache && !(p.expiresAt && new Date(p.expiresAt) < new Date());
        },
        set: (c, on) => ({ ...c, ...(on ? gainPanache(c, 'manual') : losePanache(c)) }),
    },
    'self:effect:unleash-psyche': {
        isOn: isPsycheUnleashed,
        set: (c, on) => (on ? unleashPsyche(c) : endUnleashPsyche(c)),
    },
    'self:effect:arcane-cascade': {
        isOn: c => !!c.magusHybridStudy?.cascadeActive || !!c.activeMagusStance,
        set: (c, on) => on ? activateArcaneCascade(c) : deactivateArcaneCascade(c),
    },
    'self:effect:hunt-prey': {
        isOn: c => (c.rangerHuntPrey?.prey || []).some(p => p.isHunted),
        set: (c, on) => {
            const state = c.rangerHuntPrey || { prey: [], maxPrey: 1, activeAbilities: [] };
            const prey = on
                ? [...state.prey, { targetId: 'prey', targetName: 'Prey', startedAt: new Date().toISOString(), isHunted: true }]
                : state.prey.map(p => ({ ...p, isHunted: false }));
            return { ...c, rangerHuntPrey: { ...state, prey } };
        },
    },
};

/** Foundry slug convention (same as activeRules.foundrySlug; duplicated to keep this module free of cycles). */
function slugOf(name: string): string {
    return name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * - 'toggle': a state of the character the player confirms (rage, forms, stances, "self:flying"…).
 * - 'gear': follows worn armor / shield on the sheet, never asked.
 * - 'condition': follows `character.conditions`; the panel can add/remove the condition.
 * - 'roll': depends on the target, the action or the roll; becomes an optional roll modifier.
 */
export type AtomKind = 'toggle' | 'gear' | 'condition' | 'roll';

// self:negative-healing follows the sheet (void healing, generalStats.negativeHealing): never asked
// hands-free:N / hands-free:but-really:N (Desert Rat runs on all fours) follow the weapons and the shield held (handsFree.ts): never asked;
// what the sheet cannot see (an object in hand) is the `held-object` toggle, which takes one free hand away
const GEAR_ATOM = /^(?:armor:|self:armored$|self:shield:|self:effect:raise-a-shield$|self:negative-healing$|hands-free:(?:but-really:)?\d$)/;
// target:effect:taunt: the target is the Guardian's taunted enemy: no target model, the player confirms it at the table
const TOGGLE_ATOM = /^(?:self:effect:|self:stance:|stance:|change-shape:|polymorph$|self:[a-z-]+$|held-object$|target:effect:taunt:|implement-held$|target:negative-healing$)/;

/** The toggle of the fixed "object in hand (not a weapon)" row: one free hand less (handsFree.ts) */
export const HELD_OBJECT_TOGGLE = 'held-object';

export function classifyAtom(atom: string): AtomKind {
    // Persistent damage of a KIND (`self:condition:persistent-damage:fire`: Scalding Spit, Torch Goblin): the conditions carry no damage type, so it is a toggle
    // the player confirms (activeRules.atomOutcome reads it), not a condition on the bar
    if (/^self:condition:persistent-damage:[a-z-]+$/.test(atom)) return 'toggle';
    if (/^self:condition:[a-z-]+$/.test(atom)) return 'condition';
    if (GEAR_ATOM.test(atom)) return 'gear';
    if (TOGGLE_ATOM.test(atom)) return 'toggle';
    return 'roll';
}

/**
 * `self:effect:<slug>` of every effect switched on from the effect library (Avert Gaze -> `self:effect:avert-gaze`, which Masked Casting
 * reads): an effect that is on is the situation itself, so the panel does not ask for it a second time (see situationalEffects.ts).
 */
export function getLibraryEffectToggles(character: Character): Set<string> {
    const out = new Set<string>();
    for (const effect of character.activeEffects ?? []) {
        const def = getEffectById(effect.effectId);
        if (def) out.add(`self:effect:${slugOf(def.name)}`);
    }
    return out;
}

/** Roll options that follow state the sheet already has. */
export function getDerivedToggles(character: Character): Set<string> {
    const out = getLibraryEffectToggles(character);
    if (hasActiveRageState(character)) out.add('self:effect:rage');
    for (const [atom, state] of Object.entries(CLASS_STATE_TOGGLES)) {
        if (state.isOn(character)) out.add(atom);
    }

    // A saved stance whose feat is not effective now (level lowered, Free Archetype off) is ignored, never cleared: it comes back with the feat (QA 01-07)
    const fusion = activeFusion(character);
    const stances = [
        character.activeMonkStance?.stanceId === FUSE_ID ? undefined : character.activeMonkStance?.stanceId,
        character.activeFighterStance,
        character.guardianTaunt?.activeStance,
    ];
    for (const s of stances) {
        if (!s || !hasFighterStance(character, String(s))) continue;
        const slug = slugOf(String(s));
        out.add(`self:effect:${slug}`);
        out.add(`self:stance:${slug}`);
        out.add(`stance:${slug}`);
    }
    if (fusion) {
        out.add(FUSE_TOGGLE);
        for (const { id } of fusion.parts) {
            out.add(`self:effect:${id}`);
            out.add(`self:stance:${id}`);
            out.add(`stance:${id}`);
        }
    }

    // A broken shield is not raised (it gives no bonus), even if the state still says so; the Thaumaturge's shield implement still is
    if (isShieldRaised(character)) {
        out.add('self:shield:raised');
        out.add('self:effect:raise-a-shield');
    }
    if (character.equippedShield) out.add('self:shield:equipped');
    // Free hands from the weapons and the shield held, minus one for an object in hand (the player's toggle): `hands-free:N` leaves the
    // Free-Hand weapons out, `hands-free:but-really:N` counts them (handsFree.ts)
    const counts = getHandsFreeCounts(character);
    const object = (character.activeToggles || []).includes(HELD_OBJECT_TOGGLE) ? 1 : 0;
    out.add(`hands-free:${Math.max(0, counts.free - object)}`);
    out.add(`hands-free:but-really:${Math.max(0, counts.really - object)}`);
    // Void healing (dhampir, undead...): Otherworldly Protection resists vitality instead of void
    if (character.generalStats?.negativeHealing) out.add('self:negative-healing');

    // With the alterations of the worn items (Armored Skirt: category, traits: lotto H2), as Foundry reads the altered armor
    const armor = getAlteredWornArmor(character);
    if (armor) {
        out.add('armor:equipped');
        if (armor.baseItem) out.add(`armor:base:${armor.baseItem}`);
        out.add(`armor:category:${armor.category}`);
        out.add(`armor:slug:${slugOf(armor.name)}`); // "while wearing" bonuses of feats (Hellknight Preferment +1 Intimidation) stay with the form
        // Vapor Form / Body of Air: the armor's trait and group no longer count (Mighty Bulwark, armor specialization of the feats);
        // the worn state, the slug and the category stay (armored, category rules). The resistances that read `armor:slug` are
        // dropped by recalcDefenses (armor specialization), not here.
        if (!isArmorSuppressedByForm(character)) {
            if (armor.group) out.add(`armor:group:${slugOf(armor.group)}`);
            for (const t of armor.traits || []) out.add(`armor:trait:${slugOf(t)}`);
        }
        if (armor.category !== 'unarmored') out.add('self:armored');
    } else {
        out.add('armor:category:unarmored');
    }
    return out;
}

// Each activity includes a separate Strike. Older sheets can hold several:
// only the last selection applies, and turning it off ends the activity.
const GUARDIAN_STRIKE = /^(proud-nail|clobber|demolish-defenses)$/;

export function getEffectiveToggles(character: Character): Set<string> {
    const out = getDerivedToggles(character);
    // `hands-free:K` toggles saved before the free hands came from the equipment are ignored: the number is the sheet's (an object in hand is `held-object`)
    // A stored «on» of a continuous aura is ignored too (older saves): only the sheet says whether the aura is there
    let guardianStrike: string | undefined;
    for (const t of character.activeToggles || []) {
        if (GUARDIAN_STRIKE.test(t)) guardianStrike = t;
        else if (t !== FUSE_TOGGLE && !HANDS_FREE_ATOM.test(t) && !t.startsWith(TOGGLE_OFF_PREFIX) && !isAuraDefaultOnAtom(t)) out.add(t);
    }
    if (guardianStrike) out.add(guardianStrike);
    // An item's toggle the data turn on by default (Walking Cauldron «walking»: RollOption `value: true`) is on until the player turns it off (`off:<atom>`, lotto H2)
    for (const t of getItemDefaultOnToggles(character)) out.add(t);
    // The continuous auras of the sheet (Champion's Aura, Commander's Banner, Eternal Blessing) are on until suspended (auraDefaultOn.ts)
    for (const t of getAuraDefaultOnToggles(character, TOGGLE_OFF_PREFIX)) out.add(t);
    return out;
}

/** `self:effect:overdrive-success` / `-critical-success` / `-failure`: the Overdrive outcome toggles. */
export function isOverdriveOutcomeAtom(atom: string): boolean {
    return /^self:effect:overdrive-/.test(atom);
}

/** Is the option on (manual or derived)? */
export function isToggleOn(character: Character, atom: string): boolean {
    return getEffectiveToggles(character).has(atom);
}

/** Toggles that have their own state on the sheet: switching them on/off in the panel drives that state. */
export function isLinkedToggle(atom: string): boolean {
    return atom === 'self:effect:rage' || atom in CLASS_STATE_TOGGLES || classifyAtom(atom) === 'condition';
}

/**
 * Switch a situation on or off. Rage and conditions go through their own state (so the Rage button and
 * the conditions bar stay in sync); everything else is stored in `activeToggles`.
 * The caller recalculates the character afterwards.
 */
export function setSituationToggle(character: Character, atom: string, on: boolean, rageOptions?: { replaceTempHp: boolean }): Character {
    if (on && atom === CROSSBOW_CRACK_SHOT_TOGGLE && !heldCrossbows(character).length) return character;
    // Rage, class states and conditions keep their own state; the stored-toggle branch below handles everything else.
    // Both then go through the same final block (requirements / dependents), or an option that needs the rage or a condition
    // would stay on after it ended.
    let result = setLinkedToggle(character, atom, on, rageOptions);
    if (!result) {
        if (on && isStanceToggle(atom)) character = clearOtherStances(character, atom);
        // Turning off a Strike ends the stance. A secondary effect can be unchecked on its own.
        if (!on && /^(self:)?stance:/.test(atom)) character = endStance(character, atom);
        // Change Shape (Werecreature): one shape at a time, animal and hybrid exclude each other
        const original = character.activeToggles || [];
        // Intensify Vulnerability: «from one of the implements you're holding», so one at a time too
        const oneOf = on ? [/^change-shape:/, /^self:effect:intensify-/, /^living-fortification(?:-parry)?$/].find(group => group.test(atom)) : undefined;
        const current = GUARDIAN_STRIKE.test(atom) ? original.filter(t => !GUARDIAN_STRIKE.test(t))
            : oneOf ? original.filter(t => t === atom || !oneOf.test(t)) : original;
        // A continuous aura is on by default: its «on» is never stored
        const aura = isAuraDefaultOnAtom(atom);
        let next = !on || aura ? current.filter(t => t !== atom) : (current.includes(atom) ? current : [...current, atom]);
        // Default-on toggle (item or aura): turning it off is saved as an explicit `off:<atom>`, turning it on again removes it
        if (aura || hasItemDefaultOn(character, atom)) {
            const off = TOGGLE_OFF_PREFIX + atom;
            next = on ? next.filter(t => t !== off) : (next.includes(off) ? next : [...next, off]);
        }
        // Dire Growth: "If you aren't already in your animal shape, you Change Shape into it" (the option only exists in animal shape)
        if (on && atom === 'dire-growth' && !next.includes('change-shape:animal')) {
            next = [...next.filter(t => !/^change-shape:/.test(t)), 'change-shape:animal'];
        }
        const changed = !(next.length === original.length && next.every((t, i) => t === original[i]));
        result = changed ? { ...character, activeToggles: next } : character;
        if (changed && atom === CROSSBOW_CRACK_SHOT_TOGGLE) {
            result.crackShotInstanceId = on ? heldCrossbows(character)[0]?.key : undefined;
        }
    }
    // A toggleable option whose own predicate names other toggles (Glutton for Flesh: `ghoul-fully-satiated` requires `ghoul-satiated`):
    // switching it on switches those on too, or the rules that read the option would never pass
    if (on) {
        for (const required of requiredToggleResolver(result, atom)) result = setSituationToggle(result, required, true);
    } else {
        // The reverse: switching a required option off switches off the options that need it (fully satiated needs satiated: with
        // "satiated" off the character is not fully satiated either), or the toggle would stay on with its rules not applying
        for (const dependent of dependentToggleResolver(result, atom)) result = setSituationToggle(result, dependent, false);
    }
    return result;
}

/** Rage, class states (Panache, Unleash Psyche…) and conditions: the state lives on the character, not in `activeToggles`. null = not such an atom. */
function setLinkedToggle(character: Character, atom: string, on: boolean, rageOptions?: { replaceTempHp: boolean }): Character | null {
    if (atom === 'self:effect:rage') {
        const raging = hasActiveRageState(character);
        if (on && !raging) return startRaging(character, rageOptions);
        if (!on && raging) return stopRaging(character);
        return character;
    }
    const classState = CLASS_STATE_TOGGLES[atom];
    if (classState) {
        if (classState.isOn(character) === on) {
            // A manual toggle stored before the state was linked: drop it so it can't stick
            return character.activeToggles?.includes(atom)
                ? { ...character, activeToggles: character.activeToggles.filter(t => t !== atom) }
                : character;
        }
        const next = classState.set(character, on);
        return { ...next, activeToggles: (next.activeToggles || []).filter(t => t !== atom) };
    }
    const cond = atom.match(/^self:condition:([a-z-]+)$/);
    if (cond) {
        const conditions = character.conditions || [];
        const has = conditions.some(c => getConditionSlug(c.id) === cond[1]);
        if (on && !has) {
            const def = getConditions().find(c => c.name.toLowerCase().replace(/\s+/g, '-') === cond[1]);
            if (!def) return character;
            return { ...character, conditions: [...conditions, { id: def.id, ...(def.isValued ? { value: 1 } : {}) }] };
        }
        if (!on && has) {
            // Through removeConditionWithGrants: what it granted goes with it, except the detached grants (Unconscious → Prone stays)
            const ids = [...new Set(conditions.filter(c => getConditionSlug(c.id) === cond[1]).map(c => c.id))];
            return { ...character, conditions: ids.reduce((list, id) => removeConditionWithGrants(list, id), conditions) };
        }
        return character;
    }
    return null;
}

/**
 * Resolver of the toggles an option requires. It reads the character's toggleable RollOption rules, so it lives in `activeRules.ts`
 * (which already imports this module): that module registers it when it loads, which keeps this one free of an import cycle.
 */
export type RequiredToggleResolver = (character: Character, atom: string) => string[];
let requiredToggleResolver: RequiredToggleResolver = () => [];
export function registerRequiredToggleResolver(resolver: RequiredToggleResolver): void {
    requiredToggleResolver = resolver;
}
/** Resolver of the toggles that are ON and require `atom` through their own predicate (registered by `activeRules.ts`, like the one above) */
let dependentToggleResolver: RequiredToggleResolver = () => [];
export function registerDependentToggleResolver(resolver: RequiredToggleResolver): void {
    dependentToggleResolver = resolver;
}

function predicateAtomsBySign(predicate: unknown, negated: boolean, out: { wanted: Set<string>; denied: Set<string> }): typeof out {
    if (typeof predicate === 'string') (negated ? out.denied : out.wanted).add(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => predicateAtomsBySign(p, negated, out));
    else if (predicate && typeof predicate === 'object') {
        for (const [op, value] of Object.entries(predicate)) predicateAtomsBySign(value, op === 'not' || op === 'nor' || op === 'nand' ? !negated : negated, out);
    }
    return out;
}

/**
 * The atoms a predicate names only under a negation (`not`, `nor`, `nand`): there to be OFF for it to hold («you're not off-guard against it»: Cut From the
 * Air, Deflect Projectile). A toggle the rule needs without naming it (Precision: its option waits for Hunt Prey through `disabledIf`) is not one of them.
 */
export function deniedPredicateAtoms(predicate: unknown): Set<string> {
    const { wanted, denied } = predicateAtomsBySign(predicate, false, { wanted: new Set(), denied: new Set() });
    return new Set([...denied].filter(atom => !wanted.has(atom)));
}

/** The atoms of a predicate that must all hold (strings, `and`, nested lists): `or`, `not`, `nor` and comparisons name no single requirement */
export function positivePredicateAtoms(predicate: unknown, out: string[] = []): string[] {
    if (typeof predicate === 'string') out.push(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => positivePredicateAtoms(p, out));
    else if (predicate && typeof predicate === 'object' && Array.isArray((predicate as { and?: unknown }).and)) positivePredicateAtoms((predicate as { and: unknown[] }).and, out);
    return out;
}
