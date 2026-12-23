/**
 * Active Feat Bonuses Utility
 * Collects and displays active bonuses from feats for the UI
 */

import { Character } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { localizeSourceName } from './sourceNameLabel';

export function saveModifierLabel(source: string, language: string, t: (key: string) => string): string {
    const name = localizeSourceName(source, language);
    return source === 'Well-Versed' ? `${t('saves.wellVersed')} (${name})` : name;
}

/**
 * Get active feat modifiers for display in header components
 * Returns modifiers in the format: { value: number; source: string; type: 'buff' | 'penalty' }[]
 *
 * @param character - The character to check
 * @param target - 'fortitude', 'reflex', 'will', or a specific skill
 * @returns Array of modifiers
 */
export function getFeatModifiers(character: Character, _target: 'fortitude' | 'reflex' | 'will'): { value: number; source: string; type: 'buff' }[] {
    const modifiers: { value: number; source: string; type: 'buff' }[] = [];

    // Check for Well-Versed
    // +1 circumstance bonus to saves against effects with auditory, illusion, linguistic, sonic, or visual traits
    // This applies to all saves but is conditional - we'll show it as a visible indicator
    // getEffectiveFeats: sotto il livello del talento (invariante del builder) la voce resta ma non dà nulla
    if (getEffectiveFeats(character).some(f => f.featId === 'well-versed' || f.featId === 'iX5HEqRImhKzfPR2')) {
        modifiers.push({
            value: 1,
            source: 'Well-Versed', // feat name: the badges show it in the UI language (localizeSourceName)
            type: 'buff',
        });
    }

    return modifiers;
}

