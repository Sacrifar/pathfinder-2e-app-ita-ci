/**
 * A melee weapon that can be thrown (dagger, Light Hammer) has two Strikes in one dice window: the melee one and the thrown one, a ranged Strike
 * (Dexterity, ranged-attack and ranged-damage selectors, its own optional modifiers). The roll data carries both (`thrown` beside the melee fields);
 * the window resolves to one of them from the range choice (increment 0 = melee, 1-6 = thrown), and the ticks that wait for the first range increment follow
 * the choice too. The resolver is idempotent: a resolved data keeps the pristine numbers (the whole tick list included) in `meleeView`, so a roll that
 * stored it can still be resolved at any other increment (the name is from the first use: it holds the melee Strike for a thrown one, the unfiltered one otherwise).
 */
import type { StrikeView, WeaponRollData } from '../types/dice';
import type { OptionalRollModifier } from './situationalEffects';
import { defaultRangeIncrement } from './weaponRange';
import { FIRST_INCREMENT_ATOM } from './rangeToggles';

export function pickStrikeView(w: WeaponRollData): StrikeView {
    return {
        attackBonus: w.attackBonus, damage: w.damage, diceGroupTypes: w.diceGroupTypes, extraTypedDice: w.extraTypedDice, extraTypedDamage: w.extraTypedDamage, labelTypedDamage: w.labelTypedDamage,
        damageBeforeMinimum: w.damageBeforeMinimum, onHitOnly: w.onHitOnly,
        isRanged: w.isRanged, optionalModifiers: w.optionalModifiers, existingBonuses: w.existingBonuses, critOnNatural: w.critOnNatural,
        criticalDice: w.criticalDice, fatalDie: w.fatalDie, fatalDamage: w.fatalDamage, degreeStatics: w.degreeStatics, outcomeNotes: w.outcomeNotes,
    };
}

/** The increment the window is on: the player's choice, or the default of the weapon (1 for a ranged weapon, 0 = melee for a melee weapon that can be thrown) */
export function incrementOf(w: WeaponRollData, chosen: number | undefined): number {
    return chosen ?? defaultRangeIncrement(w.range);
}

export { FIRST_INCREMENT_ATOM };

/**
 * The ticks the range choice leaves: a tick that waits for `target:range-increment:1` is open at increment 1 (the condition is the choice itself, so it
 * leaves the "only if" text; the other conditions stay) and has no place at 2-6. Nothing changes for increment 0 (melee) or a list with no such tick:
 * the same array comes back.
 */
export function ticksForIncrement(mods: OptionalRollModifier[] | undefined, increment: number): OptionalRollModifier[] | undefined {
    if (!mods || increment < 1 || !mods.some(m => m.conditions?.includes(FIRST_INCREMENT_ATOM))) return mods;
    return mods.flatMap(m => {
        if (!m.conditions?.includes(FIRST_INCREMENT_ATOM)) return [m];
        return increment === 1 ? [{ ...m, conditions: m.conditions.filter(c => c !== FIRST_INCREMENT_ATOM) }] : [];
    });
}

/**
 * The roll data of the Strike the chosen increment makes: the thrown one for 1-6 when the weapon has one, the melee one otherwise; its ticks follow the
 * increment (`ticksForIncrement`, only for a weapon with range data). The pristine numbers stay in `meleeView` whenever something was changed, so the
 * result is what a roll stores and it can still be resolved at any other increment (3 -> 1 gives the ticks back); a data nothing changes is returned as it is.
 */
export function resolveWeaponStrike(w: WeaponRollData, increment: number, attacked = false): WeaponRollData {
    if (attacked && w.subsequentAttack) {
        const { attackBonus, existingBonuses, range } = w.subsequentAttack;
        w = { ...w, ...w.meleeView, attackBonus, existingBonuses, range, meleeView: undefined };
    }
    const restored = w.meleeView ? { ...w, ...w.meleeView } : w;
    const { meleeView: _kept, ...pristine } = restored;
    void _kept;
    const source = pristine.thrown && increment > 0 ? { ...pristine, ...pristine.thrown, fatalDamage: pristine.thrown.fatalDamage } : pristine;
    // a weapon with range data: the ticks that wait for the first increment follow the increment (a melee Strike carries no such atom: the weapon filter
    // drops the atom of the alternative the weapon does not take, weaponPredicateFilter.ts `filterConditionsForWeapon`)
    const ticks = pristine.range ? ticksForIncrement(source.optionalModifiers, increment) : source.optionalModifiers;
    if (source === pristine && ticks === source.optionalModifiers) return w.meleeView ? pristine : w;
    return { ...source, optionalModifiers: ticks, meleeView: pickStrikeView(pristine) };
}

/**
 * The optional modifiers the window shows when it opens: the list of the Strike it starts on (melee for a melee weapon that can be thrown, the weapon's own
 * for the others). The armed ticks of the scope are kept against THIS list: a tick armed in the thrown Strike of a previous window must not stay armed,
 * unseen, when the window reopens on melee.
 */
export function startingStrikeTicks(w: WeaponRollData): OptionalRollModifier[] {
    return resolveWeaponStrike(w, defaultRangeIncrement(w.range)).optionalModifiers ?? [];
}
