/**
 * Captivator Feats Utility Functions
 * Utility functions for Captivator archetype feats
 */

import type { Character, InnateSpell } from '@/types/character';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { fitsCantripChoice, isChoiceOpen, parseFeatChoices } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';

/**
 * Check if character has Captivating Intensity feat
 * This feat grants +1 use per day for each occult innate spell from captivator feats, except the two highest-ranked ones
 */
export function hasCaptivatingIntensity(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'captivating-intensity' || feat.featId === 'K9SpdinLWc7YRVHP'
    ) || false;
}

type SourcedRow = Pick<InnateSpell, 'source' | 'sourceKey'>;

/** A row granted by a feat of the Captivator archetype (rows saved before `sourceKey` are known by the feat's name). */
const isCaptivatorRow = (row: SourcedRow): boolean => {
    const id = row.sourceKey ?? (row.source?.startsWith('Feat: ') ? row.source.slice(6).toLowerCase().replace(/\s+/g, '-') : '');
    return getFeatById(id)?.archetypeFolder === 'captivator';
};

/** Ranks the Captivator feats have opened at this level: one per question that asks for a ranked spell, also while it is still empty. */
function openCaptivatorRanks(character: Character): number[] {
    const ranks = getEffectiveFeats(character).flatMap(entry => {
        const feat = getFeatById(entry.featId);
        if (feat?.archetypeFolder !== 'captivator') return [];
        return parseFeatChoices(feat)
            .filter(c => c.type === 'spell' && isChoiceOpen(c, character.level || 1) && fitsCantripChoice(c, []))
            .map(c => c.filter?.level ?? 1);
    });
    return [...new Set(ranks)].sort((a, b) => a - b);
}

/** Rebuild from the base even when a reader receives a row already adjusted by recalculation. */
export function getEffectiveInnateSpellMaxUses(
    character: Character,
    row: Pick<InnateSpell, 'spellId' | 'maxUses' | 'baseMaxUses'> & SourcedRow
): number {
    const base = row.baseMaxUses ?? row.maxUses;
    if (base <= 0 || !isCaptivatorRow(row) || !hasCaptivatingIntensity(character)) return base;
    const spell = getSpellById(row.spellId);
    if (!spell?.traditions.includes('occult')) return base;
    const [secondHighest] = openCaptivatorRanks(character).slice(-2);
    return spell.rank < secondHighest ? base + 1 : base;
}

/** The only rows that had the extra use before `baseMaxUses` existed. */
const BOOSTED_IN_OLD_SAVES = ['Feat: Captivator Dedication', 'Feat: Basic Captivator Spellcasting'];

/** Old saves stored the base maximum even after resting at the boosted maximum. */
export function withInnateCapacity(character: Character, row: InnateSpell, saved = false): InnateSpell {
    if (row.maxUses <= 0 || row.baseMaxUses !== undefined || !isCaptivatorRow(row)) return row;
    // The other old rows never had an extra use: 1/1 is full and 0/1 is spent, as saved
    if (saved && !BOOSTED_IN_OLD_SAVES.includes(row.source)) return row;
    const maxUses = getEffectiveInnateSpellMaxUses(character, row);
    return { ...row, baseMaxUses: row.maxUses, maxUses, uses: saved ? row.uses : maxUses };
}
