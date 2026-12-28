/**
 * Strike traits given by a feat's own toggle (Foundry: toggleable RollOption + `ItemAlteration` mode `add`, property `traits`).
 * The toggle is the action the player takes, so it is a toggle in the situational panel; ON, the Strikes it names carry the traits
 * (getStrikeTraits, the single place the card, the damage and the roll modifiers read the effective traits from):
 *  - Follow-Up Assault (Barbarian 8, trait rage): "Make a Strike with the same weapon, adding the backswing and forceful weapon traits to that Strike."
 *    Melee Strikes; only while raging (its `rage` trait; the RollOption needs `self:effect:rage` like Guard's Fury: errataSystem.ts).
 *  - Toppling Dance (Halfling 13): "While sharing a creature's space using Dance Underfoot, your melee weapons and unarmed attacks gain the trip trait."
 *  - Wolf Drag (Monk 6, in Wolf Stance): "Make a wolf jaw Strike. Your wolf jaw gains the fatal d12 trait for this Strike." The wolf jaw only.
 *  - Jousting Mount (Apocalypse Rider 14): "While riding your apocalypse mount, any two-handed weapon you wield gains the jousting trait with a die
 *    size one lower than the weapon's normal damage die." The trait depends on the weapon (`traitsFor`: weaponJousting.ts).
 *
 * Leaf module for the cycle guard: situationalEffects.ts imports it, so it imports no calculation module.
 */
import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveToggles } from './situationalToggles';
import { hasActiveRageState } from './barbarianRage';
import { joustingMountTraits } from './weaponJousting';

/** What the toggles know of a Strike's weapon: its id and range, and (for the traits that depend on the weapon) its own usage and damage. */
export interface StrikeToggleWeapon {
    range?: number | null;
    id?: string;
    /** The Strike's name and, for a Strike a rule gives, the rule's own slug (`ruleSlug`): its slug is the rule's, else the name's (`weaponSlugOf`) */
    name?: string;
    ruleSlug?: string;
    /** Hands the weapon needs (usage: 2 = two-handed weapon), not the grip in use */
    hands?: number;
    /** The weapon's damage ("1d12") */
    damage?: string;
}

export interface StrikeTraitToggle {
    /** The feat's slug, which is also its RollOption `option` (the panel toggle) */
    slug: string;
    /** The feat's English name (source of the panel row) */
    name: string;
    /** Traits added to the Strikes while the toggle is on */
    traits: string[];
    /** Traits that depend on the weapon (given the traits it already has), added with `traits` while the toggle is on */
    traitsFor?: (weapon: StrikeToggleWeapon, current: readonly string[]) => string[];
    /** Only the Strike with this id (Wolf Drag: the wolf jaw of Wolf Stance); otherwise every melee Strike */
    weaponId?: string;
    /** Only the Strikes whose slug is one of these (Feverish Enzymes: `claw` and `jaws`, as Foundry's `claw-damage` / `jaws-damage` selectors); otherwise as the other fields say */
    weaponSlugs?: readonly string[];
    /** Every Strike, ranged ones too, not just the melee ones (Jousting Mount: "any two-handed weapon", a crossbow included) */
    anyStrike?: boolean;
    /** The effect holds only while raging (trait rage) */
    requiresRage?: boolean;
    /** The effect holds only while this toggle (a stance) is on */
    requiresToggle?: string;
    /** A single action: the Strike it applies to spends the toggle (strikeTraitTogglesSpentBy) */
    singleUse?: boolean;
    /** The toggle is an item's activation, not a feat: no feat is needed (the item's own rule gives the roll option) */
    itemToggle?: boolean;
    /** Switches turned ON when the Strike spends this toggle (Chimera Flail's Pouncing Whirl: the «used» switch) */
    setsOnSpend?: readonly string[];
    /** The text asks only for damage («the next time it damages», not «on a hit» nor «this Strike deals»): the extra dice go also with the damage of a missed Strike, whole */
    onAnyDamage?: boolean;
}

export const STRIKE_TRAIT_TOGGLES: readonly StrikeTraitToggle[] = [
    { slug: 'follow-up-assault', name: 'Follow-Up Assault', traits: ['backswing', 'forceful'], requiresRage: true, singleUse: true },
    { slug: 'toppling-dance', name: 'Toppling Dance', traits: ['trip'] },
    // Death from Above (Verduran Shadow 8): «adding the deadly d8 weapon property to the attack» (success and critical success): the melee Strike that follows the action; the outcome is the pick
    // of the toggle (the critical success also gives the extra bludgeoning dice: its DamageDice, errataSystem.ts)
    { slug: 'death-from-above', name: 'Death from Above', traits: ['deadly-d8'], singleUse: true },
    { slug: 'wolf-drag', name: 'Wolf Drag', traits: ['fatal-d12'], weaponId: 'stance-wolf-jaw', requiresToggle: 'stance:wolf-stance', singleUse: true },
    // The toggle is the state "riding your apocalypse mount" (not an action): it stays on across Strikes
    { slug: 'jousting-mount', name: 'Jousting Mount', traits: [], anyStrike: true, traitsFor: (weapon, current) => joustingMountTraits(weapon, current) },
    // "Strike with your claw or jaws. This attack deals void damage instead of its normal type": no trait; the damage type comes from the feat's DamageDice
    // override on the claw / jaws selectors (grantedStrikeAlterations.ts) while this toggle is on; a two-action activity (Foundry `actions: 2`), spent by the Strike
    { slug: 'feverish-enzymes', name: 'Feverish Enzymes', traits: [], weaponSlugs: ['claw', 'jaws'], singleUse: true },
    // «Make a Strike» (Draining Strike, frequency once per turn; United Assault): the extra damage is of THAT Strike (lotto H7). No trait: the damage comes from the feat's own rules while the toggle is on
    { slug: 'draining-strike', name: 'Draining Strike', traits: [], anyStrike: true, singleUse: true },
    { slug: 'united-assault', name: 'United Assault', traits: [], anyStrike: true, singleUse: true },
    // Jistkan War Crossbow, Bolt of War (an item's activation, 1 action: «Make a Strike with the Jistkan war crossbow ... for this Strike»): spent by the Strike of that crossbow. Its traits,
    // range and splash damage are read from the item's own rules (weaponOwnRules.ts, weaponRange.ts), not here
    { slug: 'bolt-of-war', name: 'Bolt of War', traits: [], weaponSlugs: ['jistkan-war-crossbow'], singleUse: true, itemToggle: true },
    // Iris of the Sky, Sear the Sky (an item's activation, 1 action, once per minute: «Make a Strike with the iris of the sky. All damage from this Strike is fire damage and the target takes
    // an additional 1d6 fire damage and 1d6 persistent fire damage»): spent by the Strike of that jezail. The fire, the +1d6 and the persistent come from the item's own rules (weaponOwnRules.ts)
    { slug: 'solar-flame', name: 'Sear the Sky', traits: [], weaponSlugs: ['iris-of-the-sky'], singleUse: true, itemToggle: true },
    // Activations of a weapon that are «Make a Strike ...» / «Your Strike deals an additional ...» (one Strike): spent by the Strike of that weapon (fix QA giro I, review of #210).
    // Their pieces of damage are read from the item's own rules (weaponOwnRules.ts) while the toggle is on. Duchy Defender's «focused on a criminal» is a state of the target, not an action:
    // it is spent by the Strike too (the sheet cannot tell a hit from a miss here); a player who keeps the same target turns it on again
    { slug: 'piston-gauntlet', name: 'Piston Gauntlets', traits: [], weaponSlugs: ['piston-gauntlets'], singleUse: true, itemToggle: true },
    { slug: 'reactive-snap', name: 'Reactive Snap', traits: [], weaponSlugs: ['hydra-head-club'], singleUse: true, itemToggle: true },
    { slug: 'drink-life', name: 'Drink Life', traits: [], weaponSlugs: ['blood-drinker-blade', 'blood-drinker-blade-greater'], singleUse: true, itemToggle: true },
    { slug: 'chop-down', name: 'Chop Down', traits: [], weaponSlugs: ['carver-cutter', 'carver-cutter-greater', 'carver-cutter-major', 'carver-cutter-true'], singleUse: true, itemToggle: true },
    { slug: 'alkenstar-criminal', name: 'Focused on an Alkenstar Criminal', traits: [], weaponSlugs: ['duchy-defender'], singleUse: true, itemToggle: true, onAnyDamage: true },
    { slug: 'retribution-axe', name: 'Retribution Axe', traits: [], weaponSlugs: ['retribution-axe'], singleUse: true, itemToggle: true },
    // Skysunder, Divine Retribution (a relic gift: 2 actions, «Make a Strike against that foe»): the die and the deadly d4 trait come from the item's own rules while the switch is on
    { slug: 'divine-retribution', name: 'Skysunder', traits: [], weaponSlugs: ['skysunder'], singleUse: true, itemToggle: true },
    // Chimera Flail, Pouncing Whirl (lion head): one Strike («after using this, the lion head loses...»): the Strike spends it and the «used» switch comes on. Charging Horns lasts three Strikes: no entry
    { slug: 'chimera-flail:pouncing-whirl', name: 'Pouncing Whirl', traits: [], weaponSlugs: ['chimera-flail'], singleUse: true, itemToggle: true, setsOnSpend: ['chimera-flail:pouncing-whirl-used'] },
];

/** The slug of a Strike: the rule's own (`ruleSlug`: Razortooth `razortooth-jaws`) else the slug of its name ("Claw" -> `claw`). */
export function weaponSlugOf(weapon: StrikeToggleWeapon): string | undefined {
    if (weapon.ruleSlug) return weapon.ruleSlug;
    return weapon.name ? weapon.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : undefined;
}

/** Does the toggle's definition apply to this Strike's weapon? (its own Strike id / slugs, else every melee Strike, or every Strike.) */
function appliesToWeapon(def: StrikeTraitToggle, weapon: StrikeToggleWeapon): boolean {
    if (def.weaponId) return weapon.id === def.weaponId;
    if (def.weaponSlugs) { const slug = weaponSlugOf(weapon); return !!slug && def.weaponSlugs.includes(slug); }
    return def.anyStrike || (weapon.range ?? 0) <= 0;
}

/** The character has the feat at the current level and the entry is active (not an archetype slot with Free Archetype off). */
export function hasStrikeTraitFeat(character: Character, slug: string): boolean {
    return getEffectiveFeats(character).some(f => f.level <= (character.level || 1) && (f.featId === slug || getFeatById(f.featId)?.id === slug));
}

/** The toggle is on and its conditions hold: the feat, the toggle, and the rage / stance it needs. */
export function isStrikeTraitToggleOn(character: Character, slug: string): boolean {
    const def = STRIKE_TRAIT_TOGGLES.find(d => d.slug === slug);
    if (!def || (!def.itemToggle && !hasStrikeTraitFeat(character, slug))) return false;
    const toggles = getEffectiveToggles(character);
    if (!toggles.has(slug)) return false;
    if (def.requiresRage && !hasActiveRageState(character)) return false;
    if (def.requiresToggle && !toggles.has(def.requiresToggle)) return false;
    return true;
}

/** The traits the toggles that are on add to this Strike (melee only unless the toggle names its Strike). */
export function getStrikeTraitToggleTraits(character: Character, weapon?: StrikeToggleWeapon, current: readonly string[] = []): string[] {
    if (!weapon) return [];
    return STRIKE_TRAIT_TOGGLES
        .filter(d => appliesToWeapon(d, weapon) && isStrikeTraitToggleOn(character, d.slug))
        .flatMap(d => [...d.traits, ...(d.traitsFor?.(weapon, current) ?? [])]);
}

/**
 * The single-action toggles ("Make a Strike ...", "for this Strike": Follow-Up Assault, Wolf Drag) are spent by the Strike they apply to: the
 * Strike that opens the dice window already has their traits and ticks in that window's weapon data, so the toggle is switched off there and
 * the player turns it on again for another one (the Rage / the stance they need stay). Returns the toggles THIS Strike spends (on, conditions
 * holding, and the Strike is one the toggle applies to).
 */
export function strikeTraitTogglesSpentBy(character: Character, weapon?: StrikeToggleWeapon): string[] {
    if (!weapon) return [];
    return STRIKE_TRAIT_TOGGLES
        .filter(d => d.singleUse && appliesToWeapon(d, weapon) && isStrikeTraitToggleOn(character, d.slug))
        .map(d => d.slug);
}

/**
 * Traits a feat gives to EVERY weapon and unarmed Strike with no toggle and no condition (Foundry: `AdjustStrike` mode `add`, property `traits`,
 * `definition` `item:melee` or `item:ranged`, no predicate). Only the feats whose rules are exactly that:
 *  - Celestial Strikes (Nephilim 13): "All your weapon and unarmed Strikes gain the holy and magical traits."
 *  - Fiendish Strikes (Nephilim 13): "...gain the unholy and magical traits."
 *  - Quietus Strikes (Duskwalker 9): "All your weapon and unarmed Strikes are magical" (its extra void / vitality damage is another rule).
 */
export const PASSIVE_STRIKE_TRAITS: readonly { slug: string; name: string; traits: readonly string[] }[] = [
    { slug: 'celestial-strikes', name: 'Celestial Strikes', traits: ['magical', 'holy'] },
    { slug: 'fiendish-strikes', name: 'Fiendish Strikes', traits: ['magical', 'unholy'] },
    { slug: 'quietus-strikes', name: 'Quietus Strikes', traits: ['magical'] },
];

/** The traits the always-on feats add to a Strike (none without the weapon: the traits belong to a Strike). */
export function getPassiveStrikeTraits(character: Character, weapon?: StrikeToggleWeapon): string[] {
    if (!weapon) return [];
    return PASSIVE_STRIKE_TRAITS.filter(d => hasStrikeTraitFeat(character, d.slug)).flatMap(d => [...d.traits]);
}

export function applyStrikeTraitToggles(traits: string[], character: Character, weapon?: StrikeToggleWeapon): string[] {
    const extra = [...new Set([...getStrikeTraitToggleTraits(character, weapon, traits), ...getPassiveStrikeTraits(character, weapon)])].filter(t => !traits.includes(t));
    return extra.length ? [...traits, ...extra] : traits;
}
