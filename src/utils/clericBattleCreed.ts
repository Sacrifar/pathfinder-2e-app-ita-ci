/**
 * Cleric Battle Creed (Battle Harbinger, Lost Omens: Divine Mysteries): a doctrine replacement.
 * - Spellcasting Adjustment: at most two slots of the highest rank and two of the rank below ("Battle Harbinger Spells per Day").
 * - Divine Font Adjustment: the battle font (4 / 5 at level 5 / 6 at level 15 extra slots of the highest rank) holds battle auras.
 * - Creeds: proficiencies (classProgressions override `doctrine_battle_creed`), Deadly Simplicity at 1, Reactive Strike at 9.
 */
import type { Character } from '../types/character';
import { getClassFeatureByName } from '../data/classFeatures';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { characterHasEffectiveFeatId } from './featIdMatch';

export const BATTLE_CREED_ID = 'doctrine_battle_creed';
const BATTLE_FONT_SPELLS = ['bane', 'bless'] as const;
const ENHANCED_AURAS = [...BATTLE_FONT_SPELLS, 'benediction', 'malediction'] as const;

/** Divine Mysteries p. 274: the extra font spells are battle auras even in ordinary slots. */
export function battleAuras(character: Character) {
    return characterHasEffectiveFeatId(character, 'aura-enhancement') ? ENHANCED_AURAS : BATTLE_FONT_SPELLS;
}

/** Divine Mysteries pp. 273–274. Keep the Doctrine choice itself, replace its progression. */
export function battleCreedFeatures() {
    return ['Initial', 'Lesser', 'Moderate', 'Greater', 'Major', 'True', 'Final'].flatMap(stage => {
        const name = stage + ' Creed';
        const level = getClassFeatureByName(name)?.level;
        return level ? [{ name, nameIt: getClassFeatureNameIt(name), level }] : [];
    });
}

export function isBattleCreed(character: Pick<Character, 'classSpecializationId'>): boolean {
    const spec = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
    return spec === BATTLE_CREED_ID;
}

/** Battle Harbinger Spells per Day: slot counts by rank (cantrips are the standard 5). */
export function getBattleCreedSlots(level: number): Record<number, number> {
    const lvl = Math.max(1, Math.min(20, level));
    if (lvl === 1) return { 1: 1 };
    if (lvl === 2) return { 1: 2 };
    if (lvl === 3) return { 1: 2, 2: 1 };
    if (lvl === 4) return { 1: 2, 2: 2 };
    // From level 5: two slots of the highest rank and two of the rank below; the highest rank grows every other level
    const top = Math.min(9, Math.floor((lvl + 1) / 2));
    return { [top - 1]: 2, [top]: 2 };
}
