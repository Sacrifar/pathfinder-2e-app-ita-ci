/**
 * Runesmith feat detectors.
 * featId may be the slug (name-based) or the Foundry _id (rawId): both are checked.
 */
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';

const FEAT_IDS = {
    expandedGlossary: ['expanded-glossary', 'whpgUz2YV7hWeIRY'],
    livingLexicon: ['living-lexicon', 'C3Tt3ciAZiAFTyOe'],
    forgeNewWord: ['forge-new-word', 'Y5yPsY9qhLiHE87e'],
    runicTattoo: ['runic-tattoo', 'r3fOPLERrcog5X6J'],
    distantInvocation: ['distant-invocation', 'EgzWyjwD0Xl7ryVC'],
    unboundedInvocations: ['unbounded-invocations', 'ddPz0ovzwmwvRkWl'],
    runeSinger: ['rune-singer', 'tuIvSHCAGGehBOtM'],
    prodigalRuneSinger: ['prodigal-rune-singer', 'R81Mg8dFAUPUY6HK'],
    generationalRuneSinger: ['generational-rune-singer', 'hRj9eogD5kRlEmJW'],
} as const;

function hasAny(character: Character, ids: readonly string[]): boolean {
    return getEffectiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 0) <= (character.level ?? 20));
}

export const hasExpandedGlossary = (c: Character) => hasAny(c, FEAT_IDS.expandedGlossary);
export const hasLivingLexicon = (c: Character) => hasAny(c, FEAT_IDS.livingLexicon);
export const hasForgeNewWord = (c: Character) => hasAny(c, FEAT_IDS.forgeNewWord);
export const hasRunicTattoo = (c: Character) => hasAny(c, FEAT_IDS.runicTattoo);
export const hasDistantInvocation = (c: Character) => hasAny(c, FEAT_IDS.distantInvocation);
export const hasUnboundedInvocations = (c: Character) => hasAny(c, FEAT_IDS.unboundedInvocations);
export const hasRuneSinger = (c: Character) => hasAny(c, FEAT_IDS.runeSinger);
export const hasProdigalRuneSinger = (c: Character) => hasAny(c, FEAT_IDS.prodigalRuneSinger);
export const hasGenerationalRuneSinger = (c: Character) => hasAny(c, FEAT_IDS.generationalRuneSinger);

/** Extra runes added to the repertoire by feats: Expanded Glossary +2, Living Lexicon +1, Forge New Word +1. */
export function getFeatRepertoireBonus(character: Character): number {
    return (hasExpandedGlossary(character) ? 2 : 0)
        + (hasLivingLexicon(character) ? 1 : 0)
        + (hasForgeNewWord(character) ? 1 : 0);
}

/** Added to the range of invocation abilities (Distant Invocation: +30 feet). */
export function getInvocationRangeBonus(character: Character): number {
    return hasDistantInvocation(character) ? 30 : 0;
}

/** How often the Trace Rune action can be done with song (null = not available). */
export function getTraceWithSongFrequency(character: Character): 'at-will' | 'once-per-round' | 'once-per-10-minutes' | null {
    if (hasGenerationalRuneSinger(character)) return 'at-will';
    if (hasProdigalRuneSinger(character)) return 'once-per-round';
    if (hasRuneSinger(character)) return 'once-per-10-minutes';
    return null;
}
