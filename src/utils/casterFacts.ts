/**
 * Fatti per i predicati `self:caster:tradition:<tradizione>` e `deity:primary:<slug>` (lotto F3, Robe of the Archmagi, Shadowpiercer...).
 * Modulo foglia: lo legge `buildSheetFacts` (activeRules.ts).
 *
 * Tradizioni di lancio del personaggio (Foundry: le voci di incantesimi dell'attore): la voce principale se la classe lancia incantesimi o se è una dedica
 * di lanciatore (`archetypeCasting`), le voci delle dediche (`archetypeEntry`, `archetypeEntries`: quelle sopra il livello restano in `dormantArchetypeEntries`
 * e non contano), l'apparizione dell'Animista e le tradizioni degli incantesimi innati con una tradizione propria (patrimoni, talenti, oggetti).
 */
import type { Character } from '../types/character';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { getDeityById } from '../data/deities';
import { foundrySlug } from './foundrySlug';
import { getSecondaryCasterClassId } from './secondaryClassView';

export function getCasterTraditions(character: Character): Set<string> {
    const out = new Set<string>();
    const sc = character.spellcasting;
    if (!sc) return out;
    if (sc.tradition && ((character.classId && isSpellcasterClass(character.classId)) || sc.archetypeCasting)) out.add(sc.tradition);
    for (const entry of [sc.archetypeEntry, ...(sc.archetypeEntries ?? []), sc.apparitionEntry]) if (entry?.tradition) out.add(entry.tradition);
    for (const spell of sc.innateSpells ?? []) if (spell.tradition) out.add(spell.tradition);
    // Dual Class: the second class's own entry (and its Animist apparitions)
    const second = getSecondaryCasterClassId(character) ? character.secondarySpellcasting : undefined;
    if (second?.tradition) out.add(second.tradition);
    if (second?.apparitionEntry?.tradition) out.add(second.apparitionEntry.tradition);
    return out;
}

/** Slug of the character's deity (`deity:primary:zon-kuthon`), undefined without one */
export function getPrimaryDeitySlug(character: Character): string | undefined {
    if (!character.deityId) return undefined;
    try {
        const deity = getDeityById(character.deityId);
        return deity ? foundrySlug(deity.name) : undefined;
    } catch {
        return undefined; // game data not loaded yet: no deity fact (never a thrown error out of the facts)
    }
}
