/**
 * Archetipo Rianimatore, parti che toccano preparazione e rituali (funzioni pure; i talenti sono in `reanimatorFeats`).
 *
 * - Dedizione: «If you're a prepared spellcaster with animate dead in your spells known, spellbook, or the like, you can spend
 *   10 minutes contemplating undeath to replace one of the spells you've prepared in your spell slots with an animate dead spell of the
 *   same rank.» Vale per la preparazione slot per slot del blocco principale (le voci di archetipo preparate non tracciano gli slot:
 *   lanciano gia' qualunque incantesimo conosciuto).
 * - Macabre Virtuoso: «You learn the create undead rituals ...»: il rituale entra fra quelli conosciuti finche' c'e' il talento.
 */
import type { Character } from '../types/character';
import { getSpells } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classSpecializations';
import { NECROMANCER_FEAT_IDS } from '../data/necromancerData';
import { hasNecromancerFeat } from './necromancerThralls';
import {
    getPreparationSource, getVisiblePreparedSlots, isPreparedCaster, isSpellInPreparationBook, substitutePreparedSpell,
} from './preparedSlots';
import { hasReanimatorFeat, MACABRE_VIRTUOSO_FEAT, REANIMATOR_DEDICATION_FEAT, REANIMATOR_SUMMON_SPELL } from './reanimatorFeats';

/** Evoca Non Morto, se questo incantatore preparato puo' metterlo in uno slot con la contemplazione; altrimenti `undefined`. */
export function getReanimatorSwapSpellId(character: Character): string | undefined {
    if (!isPreparedCaster(character) || !hasReanimatorFeat(character, REANIMATOR_DEDICATION_FEAT)) return undefined;
    const spell = getSpells().find(s => !s.isRitual && s.name === REANIMATOR_SUMMON_SPELL);
    if (!spell) return undefined;
    const known = getPreparationSource(character) === 'book'
        ? isSpellInPreparationBook(character, spell)
        : spell.traditions.includes(character.spellcasting!.tradition);
    return known ? spell.id : undefined;
}

export interface ReanimatorSwapSlot {
    index: number;
    /** L'incantesimo preparato che verrebbe sostituito. */
    spellId: string;
}

/** Slot di un rango il cui incantesimo si puo' sostituire: preparato, non speso, senza secondo incantesimo e non gia' Evoca Non Morto. */
export function getReanimatorSwapSlots(character: Character, rank: number): ReanimatorSwapSlot[] {
    const undead = getReanimatorSwapSpellId(character);
    if (!undead || rank < 1) return [];
    return getVisiblePreparedSlots(character, rank).flatMap((slot, index) =>
        slot.spellId && slot.spellId !== undead && !slot.expended && !slot.miraculous && !slot.altSpellId ? [{ index, spellId: slot.spellId }] : []);
}

/** Sostituisce l'incantesimo dello slot con Evoca Non Morto allo stesso rango, fino alla prossima preparazione (riposo). */
export function swapForSummonUndead(character: Character, rank: number, index: number): Character {
    const undead = getReanimatorSwapSpellId(character);
    if (!undead || !getReanimatorSwapSlots(character, rank).some(s => s.index === index)) return character;
    return substitutePreparedSpell(character, rank, index, undead);
}

/**
 * Rituale di Macabre Virtuoso: aggiunto finche' il talento e' attivo, tolto solo se l'ha aggiunto questo passo.
 * Se nel frattempo lo da' anche Undead Creator del Negromante, passa a lui invece di sparire.
 */
export function applyReanimatorRitual(character: Character): Character {
    const casting = character.spellcasting;
    if (!casting) return character;
    const has = hasReanimatorFeat(character, MACABRE_VIRTUOSO_FEAT);
    if (!has && !casting.reanimatorRitual) return character;
    const ritualId = getSpells().find(s => s.isRitual && s.name === 'Create Undead')?.id;
    if (!ritualId) return character;
    const rituals = casting.rituals ?? [];
    if (has) {
        if (rituals.includes(ritualId)) return character;
        return { ...character, spellcasting: { ...casting, rituals: [...rituals, ritualId], reanimatorRitual: true } };
    }
    const { reanimatorRitual: _gone, ...rest } = casting;
    const necromancerKeeps = getClassNameById(character.classId) === 'Necromancer' && hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.UNDEAD_CREATOR);
    if (necromancerKeeps) {
        return { ...character, necromancerData: { ...character.necromancerData, undeadCreatorRitual: true }, spellcasting: rest };
    }
    return { ...character, spellcasting: { ...rest, rituals: rituals.filter(id => id !== ritualId) } };
}
