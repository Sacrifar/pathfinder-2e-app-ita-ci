import type { Character } from '../types';
import { getSuppressedAcBonusTypes, isArmorSuppressedByForm } from './armorSuppressionCore';

/**
 * Vapor Form / Body of Air: "It loses any item bonus to AC and all other effects and bonuses from armor, and it uses its
 * proficiency modifier for unarmored defense." The effect's only rule is the suppression of the item bonus to AC, so that is
 * the signature (`isArmorSuppressedByForm`, defined in armorSuppressionCore.ts): while it is on, the worn armor counts for
 * nothing (no armor bonus, potency, Dexterity cap, proficiency, check/Speed penalties, runes, specialization, rule elements,
 * `armor:trait` / `armor:group` roll options, apex bonus; the `armor:slug` / `armor:category` atoms stay for the feats'
 * "while wearing" bonuses, the Resistance rules that read group/slug/trait are dropped in recalcDefenses) and the AC uses the "Unarmored" rank. Single source for the on-screen AC,
 * the armor modal breakdown and the recalculation.
 */
export { getSuppressedAcBonusTypes, isArmorSuppressedByForm };

/** Rank of the "Unarmored" defense (class progression, feats, effects), "trained" when no entry exists. */
export function getUnarmoredDefenseRank(character: Character): string {
    return character.armorProficiencies?.find(p => p.category === 'unarmored')?.proficiency || 'trained';
}
