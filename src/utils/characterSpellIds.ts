import type { Character } from '../types/character';
import { getSpellById } from '../data/pf2e-loader';
import { bardDedicationEntry, bardPreparation, bardView, repertoireBeforePreparation } from './esotericPolymath';
import { getFacelessTricksterSpells } from './facelessTrickster';
import { getApparitionLoreSkills } from './animistApparitions';

/** Every spell id the character has in any spellcasting entry (known, prepared, innate, focus, spellbook, item-granted). */
export function allCharacterSpellIds(character: Character, includePreparation = true): Set<string> {
    const ids = storedSpellIds(character);
    repertoireBeforePreparation(bardView(character)).forEach(id => ids.add(id));
    const bard = bardDedicationEntry(character);
    if (bard) getFacelessTricksterSpells(character, bard).forEach(s => ids.add(s.id));
    const prep = includePreparation && bardPreparation(character);
    if (prep) ids.add(prep.id);
    return ids;
}

/** A separate source can give access to a form above the Bard dedication's ranks. */
export function storedSpellIds(character: Character, skipBardDedication = false): Set<string> {
    const ids = new Set<string>();
    const sc = character.spellcasting;
    if (sc) {
        // The derived repertoire includes future ranks. A spent slot still grants access.
        const apparition = sc.apparitionEntry;
        if (apparition) {
            const lore = getApparitionLoreSkills(character);
            for (const id of apparition.knownSpells) {
                const spell = getSpellById(id);
                if (!spell || (spell.rank > 0 && !apparition.spellSlots[spell.rank]?.max)) continue;
                if (spell.name === 'Monstrosity Form' && !lore.some(l => l === 'Ocean Lore' || l === 'Forest Lore')) continue;
                ids.add(id);
            }
        }
        for (const entry of [sc, sc.archetypeEntry, ...(sc.archetypeEntries ?? [])]) {
            if (skipBardDedication && entry && ('archetypeSlug' in entry ? entry.archetypeSlug === 'bard' : entry.archetypeCasting === 'Bard Archetype')) continue;
            entry?.knownSpells?.forEach(id => ids.add(id));
        }
        sc.preparedSpells?.forEach(p => ids.add(p.spellId));
        Object.values(sc.preparedSlots ?? {}).forEach(slots => slots.forEach(slot => {
            if (slot.spellId) ids.add(slot.spellId);
            if (slot.altSpellId) ids.add(slot.altSpellId);
        }));
        sc.innateSpells?.forEach(s => ids.add(s.spellId));
        for (const list of [sc.focusSpells, sc.archetypeFocusSpells, sc.devotionFocusSpells, sc.customFocusSpells, sc.grantedSpells, sc.itemGrantedSpells]) {
            list?.forEach(id => ids.add(id));
        }
        sc.heightenedSpells?.forEach(s => { if (!s._esotericPolymath) ids.add(s.spellId); });
    }
    character.wizardSpellbook?.spells.forEach(s => ids.add(s.spellId));
    return ids;
}

/** The character has this spell (English name) from something else than the innate spells. */
export function hasSpellOutsideInnates(character: Character, spellName: string): boolean {
    const sc = character.spellcasting;
    const others = sc ? { ...character, spellcasting: { ...sc, innateSpells: [] } } : character;
    return [...allCharacterSpellIds(others)].some(id => getSpellById(id)?.name === spellName);
}
