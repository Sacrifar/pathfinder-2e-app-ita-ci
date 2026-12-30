/**
 * Leaf module (no imports): the roll options that change a weapon's range increment, shared by weaponRange.ts (the increment) and situationalEffects.ts
 * (the panel row that switches them on). Crossbow Crack Shot's option already has a row (its damage rule depends on it); the Bomb Launcher's has none,
 * because its only rule is an AdjustStrike, so the panel builds the row itself.
 */
export const BOMB_LAUNCHER_TOGGLE = 'bomb-launcher';
/** The Foundry `_id` of the Bomb Launcher item */
export const BOMB_LAUNCHER_ID = 'ApMC9PSOnj7cPAGL';
export const CROSSBOW_CRACK_SHOT_TOGGLE = 'crossbow-crack-shot';
/** Favorable Winds (changeling feat, action): +10 ft to the increment of a ranged weapon of 10 ft or less, for one Strike */
export const FAVORABLE_WINDS_TOGGLE = 'favorable-winds';
export const FAVORABLE_WINDS_SLUG = 'favorable-winds';
export const FAVORABLE_WINDS_ID = 'OK8Fm7EG8wjoYZBX';
/** Featherlight Fletching (item, consumable whetstone): the increment of ONE chosen ranged weapon ×2 for 1 minute. The toggle atom is `featherlight-fletching:<weapon slug>` */
export const FEATHERLIGHT_FLETCHING_ID = 'FkZxKNSw75YWoA32';
export const FEATHERLIGHT_FLETCHING_PREFIX = 'featherlight-fletching:';
/**
 * Aquatic Combat (environment effect, Foundry `_id` of `effect-aquatic-combat.json`): an effect of the library (+Bonus -> Effects), not a row of the situational panel.
 * While it is on: ranged attacks made underwater or against an underwater target have their increment halved, -2 to bludgeoning/slashing attacks,
 * resistance 5 to acid and fire, Off-Guard without a swim Speed
 */
export const AQUATIC_COMBAT_EFFECT_ID = 'TPbr1kErAAJKBi3V';
/** Is the library effect Aquatic Combat switched on? (A `aquatic-combat` toggle saved by the old panel row is ignored.) */
export const isAquaticCombatOn = (character: { activeEffects?: Array<{ effectId: string }> }): boolean =>
    (character.activeEffects ?? []).some(e => e.effectId === AQUATIC_COMBAT_EFFECT_ID);
type WaterState = { activeEffects?: Array<{ effectId: string; choices?: Record<string, string> }> };

/** Older sheets used the card for the character's own immersion. A shot
 * through water alone incurs only the attack penalty, not half range. */
export function aquaticPosition(character: WaterState) {
    let position: 'target-submerged' | 'through-water' | undefined;
    for (const effect of character.activeEffects ?? []) {
        if (effect.effectId !== AQUATIC_COMBAT_EFFECT_ID) continue;
        const pick = effect.choices?.aquaticPosition;
        if (pick === 'through-water') position ??= pick;
        else if (pick === 'target-submerged') position = pick;
        else return 'submerged';
    }
    return position;
}

/** Rage of Elements, Underwater rune: the weapon's fire works even underwater. */
export function suppressesFire(character: WaterState, runes?: { propertyRunes?: readonly string[] }) {
    return aquaticPosition(character) === 'submerged' && !runes?.propertyRunes?.includes('underwater');
}

/** `source` of the buff that carries Aquatic Combat's Off-Guard (-2 circumstance AC): recalcEffects.ts names effect buffs `effect:<name>` */
export const AQUATIC_OFF_GUARD_SOURCE = 'effect:Aquatic Combat';
/** The Foundry roll option the first-range-increment rules wait for (Flying Blade, Final Shot, Point Blank Stance, the finishers' thrown branch: «within the weapon's first range increment») */
export const FIRST_INCREMENT_ATOM = 'target:range-increment:1';
