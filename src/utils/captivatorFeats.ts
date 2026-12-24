/**
 * Captivator Feats Utility Functions
 * Utility functions for Captivator archetype feats
 */

import type { Character, InnateSpell } from '@/types/character';
import { getSpellById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';

/**
 * Check if character has Captivating Intensity feat
 * This feat grants +1 use per day for each occult innate spell from captivator feats
 */
export function hasCaptivatingIntensity(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'captivating-intensity' || feat.featId === 'K9SpdinLWc7YRVHP'
    ) || false;
}

const isCaptivatorSource = (source: string) => source?.startsWith('Feat:') &&
    (source.includes('Captivator Dedication') || source.includes('Basic Captivator Spellcasting'));

/** Rebuild from the base even when a reader receives a row already adjusted by recalculation. */
export function getEffectiveInnateSpellMaxUses(
    character: Character,
    spell: Pick<InnateSpell, 'spellId' | 'maxUses' | 'baseMaxUses' | 'source'>
): number {
    const base = spell.baseMaxUses ?? spell.maxUses;
    return base > 0 && isCaptivatorSource(spell.source) && hasCaptivatingIntensity(character)
        && getSpellById(spell.spellId)?.traditions.includes('occult') ? base + 1 : base;
}

/** Old saves stored the base maximum even after resting at the boosted maximum. */
export function withInnateCapacity(character: Character, row: InnateSpell, saved = false): InnateSpell {
    if (row.maxUses <= 0 || !isCaptivatorSource(row.source) || row.baseMaxUses !== undefined) return row;
    const maxUses = getEffectiveInnateSpellMaxUses(character, row);
    return { ...row, baseMaxUses: row.maxUses, maxUses, uses: saved ? row.uses : maxUses };
}

/**
 * Get all captivator innate spells for a character
 * Returns all occult innate spells granted by captivator archetype feats
 */
export function getCaptivatorInnateSpells(character: Character): Array<{
    spellId: string;
    uses: number;
    maxUses: number;
    source: string;
}> {
    if (!character.spellcasting?.innateSpells) {
        return [];
    }

    return character.spellcasting.innateSpells.filter(innate => {
        // Must be from a feat
        if (innate.sourceType !== 'feat') {
            return false;
        }

        // Must be from a captivator feat
        if (!innate.source.includes('Captivator')) {
            return false;
        }

        // Must be occult spell
        const spellData = getSpellById(innate.spellId);
        return spellData?.traditions.includes('occult') ?? false;
    });
}
