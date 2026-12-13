/**
 * Captivator Feats Utility Functions
 * Utility functions for Captivator archetype feats
 */

import { Character } from '@/types/character';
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

/**
 * Get the effective maximum uses for an innate spell, considering Captivating Intensity
 * If the character has Captivating Intensity and the spell is an occult innate spell
 * from a captivator feat, increase maxUses by 1
 */
export function getEffectiveInnateSpellMaxUses(
    character: Character,
    spell: { spellId: string; maxUses: number; source: string }
): number {
    const baseMaxUses = spell.maxUses;

    // Captivating Intensity only applies to:
    // 1. Occult innate spells from captivator feats
    // 2. Spells with limited uses (maxUses > 0), not cantrips (maxUses = -1 means unlimited)

    // Check if character has Captivating Intensity
    if (!hasCaptivatingIntensity(character)) {
        return baseMaxUses;
    }

    // Check if this is a captivator spell (source starts with "Feat:" and contains "Captivator")
    const isCaptivatorSpell = spell.source.startsWith('Feat:') &&
        (spell.source.includes('Captivator Dedication') ||
         spell.source.includes('Basic Captivator Spellcasting'));

    if (!isCaptivatorSpell) {
        return baseMaxUses;
    }

    // Check if the spell is occult tradition
    const spellData = getSpellById(spell.spellId);
    if (!spellData || !spellData.traditions.includes('occult')) {
        return baseMaxUses;
    }

    // Captivating Intensity grants +1 use per day
    // Only applies to spells with limited uses (not cantrips)
    if (baseMaxUses > 0) {
        return baseMaxUses + 1;
    }

    return baseMaxUses;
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
