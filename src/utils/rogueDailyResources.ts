/**
 * Rogue daily resources kept as simple counters (the sheet has no poison inventory and no ally model):
 *  - Poison Weapon (level 4): one simple injury poison per level prepared each day, 1d4 poison damage (2d4 Improved, 4d4 Deadly), no save.
 *    "Apply" spends one and puts it on the weapon (an optional poison damage tick on weapon damage rolls);
 *    the player clears it once it is spent. Poisons expire at the next daily preparations.
 *  - Inspired Stratagem (level 8): up to five allies you reviewed stratagems with, and how many already used the
 *    reaction (each ally becomes immune until the next preparations). Pure reminder.
 * All of it resets on a long rest (resetRogueOnRest).
 */
import type { Character } from '../types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { characterHasEffectiveFeatId } from './featIdMatch';

export const MAX_STRATAGEM_ALLIES = 5;

// Effective feats: active (Free Archetype) and taken at a level <= the character's (a future-level entry stays in `feats` but gives nothing)
const hasEffective = characterHasEffectiveFeatId;

export const hasPoisonWeapon = (c: Character): boolean => hasEffective(c, 'poison-weapon', 'ALbosSUygdq4T1Yk');
export const hasInspiredStratagem = (c: Character): boolean => hasEffective(c, 'inspired-stratagem', '9pTQrhbeF348bYky');

const clamp = (n: number, max: number): number => Math.max(0, Math.min(max, Math.floor(n)));

/** Poisoned Sticks and Stones (Guerrilla 6): the same simple poisons, only on sling bullets and blowgun darts until Poison Weapon (no extra poisons). */
export const hasPoisonedSticks = (c: Character): boolean => hasEffective(c, 'poisoned-sticks-and-stones', 'U3YVN5oOd4mf18ry');
export const hasPoisonSupply = (c: Character): boolean => hasPoisonWeapon(c) || hasPoisonedSticks(c);

/**
 * Poisons prepared per day: your level. For a Rogue (first class or Dual Class second) the «rogue level» of Poison Weapon is the character level; the multiclass
 * archetype's half level counts only for prerequisites.
 */
export const getPoisonWeaponMax = (c: Character): number => (hasPoisonSupply(c) ? Math.max(1, c.level || 1) : 0);
export const getPoisonWeaponRemaining = (c: Character): number => Math.max(0, getPoisonWeaponMax(c) - (c.roguePoisonWeaponUsed ?? 0));

/** Spend one prepared poison and put it on the weapon. No-op without poisons left or when one is already applied. */
export function applyPoisonWeapon(c: Character): Character {
    if (!hasPoisonSupply(c) || c.roguePoisonWeaponApplied || getPoisonWeaponRemaining(c) <= 0) return c;
    return { ...c, roguePoisonWeaponUsed: (c.roguePoisonWeaponUsed ?? 0) + 1, roguePoisonWeaponApplied: true };
}

/** The poison on the weapon is gone (discharged on a hit or wiped off). Does not give the poison back. */
export function clearPoisonWeapon(c: Character): Character {
    return c.roguePoisonWeaponApplied ? { ...c, roguePoisonWeaponApplied: false } : c;
}

/** The dice of a simple poison: 1d4, 2d4 with Improved Poison Weapon (level 8), 4d4 with Deadly Poison Weapon (level 12). */
export function getPoisonWeaponDice(c: Character): string {
    if (hasEffective(c, 'deadly-poison-weapon', 'AYXherMu9gFTyXjp')) return '4d4';
    return hasEffective(c, 'improved-poison-weapon', '9Eufa07qvXG41QmG') ? '2d4' : '1d4';
}

/** Optional damage tick: the poison dice on a weapon Strike while a prepared poison is on the weapon. */
export function getPoisonWeaponModifiers(c: Character, weapon?: { group?: string | null; baseItem?: string | null; id?: string }): OptionalRollModifier[] {
    if (!hasPoisonSupply(c) || !c.roguePoisonWeaponApplied) return [];
    const sticksOnly = !hasPoisonWeapon(c);
    if (sticksOnly && weapon?.group !== 'sling' && (weapon?.baseItem ?? weapon?.id) !== 'blowgun') return [];
    const dice = getPoisonWeaponDice(c);
    const source = sticksOnly ? 'Poisoned Sticks and Stones' : 'Poison Weapon';
    const nameIt = `${sticksOnly ? 'Bastoni e Pietre Avvelenati' : 'Arma Avvelenata'} (${dice} veleno)`;
    return [{
        id: 'rogue:poison-weapon:damage', name: `${source} (${dice} poison)`, nameIt, sourceIt: nameIt, bonus: 0, dice,
        bonusType: 'untyped', selectors: ['damage'], conditions: ['injury-poison'], source, damageType: 'poison',
    }];
}

export const getStratagemAllies = (c: Character): number => clamp(c.rogueStratagemAllies ?? 0, MAX_STRATAGEM_ALLIES);
export const getStratagemUsed = (c: Character): number => clamp(c.rogueStratagemUsed ?? 0, getStratagemAllies(c));

export function setStratagemAllies(c: Character, n: number): Character {
    const allies = clamp(n, MAX_STRATAGEM_ALLIES);
    return { ...c, rogueStratagemAllies: allies, rogueStratagemUsed: Math.min(c.rogueStratagemUsed ?? 0, allies) };
}

export function setStratagemUsed(c: Character, n: number): Character {
    return { ...c, rogueStratagemUsed: clamp(n, getStratagemAllies(c)) };
}

/** Long rest: poisons expire and the stratagems are reviewed again. Same object when nothing is set. */
export function resetRogueOnRest(c: Character): Character {
    if (c.roguePoisonWeaponUsed === undefined && !c.roguePoisonWeaponApplied && c.rogueStratagemAllies === undefined && c.rogueStratagemUsed === undefined) return c;
    return { ...c, roguePoisonWeaponUsed: undefined, roguePoisonWeaponApplied: undefined, rogueStratagemAllies: undefined, rogueStratagemUsed: undefined };
}
