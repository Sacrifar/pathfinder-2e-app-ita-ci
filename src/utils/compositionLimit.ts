/**
 * «You can cast only one composition spell each turn, and you can have only one active at a time. If you cast a new composition
 * spell, any ongoing effects from your previous composition end immediately» (Player Core, composition spells). The sheet ends
 * the previous one only for the character's own castings: a composition it does not know was received from another bard.
 * Harmonize and Symphony of the Muse let two stay: the sheet does not know which one was harmonized, so it ends none.
 */
import type { Character } from '../types/character';
import { getEffectById, type EffectDef } from '../data/effectLibrary';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { dropOrphanedParts } from './effectActivation';
import { ownedSpellNames } from './effectSuggestions';
import { getEffectiveFeats } from './featSlotUsage';

const KEEPS_PREVIOUS: readonly string[] = ['harmonize', 'symphony-of-the-muse'];
/** Instance id prefix of the caster's own card of an offered composition (`ownCardId`, allyOffers.ts) */
const OFFERED_CARD_PREFIX = 'offer:composition:';

/** The composition spells that give this effect (Inspire Heroics: the anthem it enhances); empty for any other effect */
function compositionSpells(def: EffectDef): string[] {
    return def.sources.filter(source => source.kind === 'spell'
        && getSpells().some(spell => spell.name === source.name && spell.traits.includes('composition'))).map(source => source.name);
}

/** A composition other than the one that gives `next`: Inspire Heroics and its anthem are one casting */
export function isOtherComposition(def: EffectDef, next: EffectDef): boolean {
    const spells = compositionSpells(def);
    const nextSpells = compositionSpells(next);
    return spells.length > 0 && nextSpells.length > 0 && !spells.some(name => nextSpells.includes(name));
}

const knows = (character: Character, def: EffectDef): boolean => {
    const owned = ownedSpellNames(character);
    return compositionSpells(def).some(name => owned.has(name.toLowerCase()));
};

export function keepsPreviousCompositions(character: Character): boolean {
    return getEffectiveFeats(character).some(f => KEEPS_PREVIOUS.includes(getFeatById(f.featId)?.id ?? f.featId));
}

/** True when lighting `next` is a new casting of the character's own that ends the composition before it */
export function endsPreviousComposition(character: Character, next: EffectDef): boolean {
    return compositionSpells(next).length > 0 && knows(character, next) && !keepsPreviousCompositions(character);
}

/** The character without the cards of its own compositions that casting `next` ends (the received ones follow the ally) */
export function endPreviousCompositionCards(character: Character, next: EffectDef): Character {
    const effects = character.activeEffects ?? [];
    const kept = effects.filter(effect => {
        if (effect.fromAlly) return true;
        const def = getEffectById(effect.effectId);
        return !def || !isOtherComposition(def, next) || !(effect.id.startsWith(OFFERED_CARD_PREFIX) || knows(character, def));
    });
    return kept.length === effects.length ? character : { ...character, activeEffects: dropOrphanedParts(effects, kept) };
}
