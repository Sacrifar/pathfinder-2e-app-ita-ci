/**
 * Le due scelte che esistono solo nella finestra del Ladro (RogueModal): l'abilità della Mente e l'archetipo del Truffatore Mistico.
 * Funzioni pure: la finestra offre queste opzioni e applica queste trasformazioni (il banco di certificazione fa lo stesso).
 */
import { recalculateCharacter } from './characterRecalculator';
import { getFeatById } from '../data';
import { characterAtLevel } from './characterAtLevel';
import { checkPrerequisites } from './prereqValidator';
import { ELDRITCH_TRICKSTER_ARCHETYPES } from './rogueEldritchTrickster';
import { getCharacterRacket } from './rogueRacket';
import type { Character } from '../types/character';

export type MastermindSkill = NonNullable<Character['mastermindSkill']>;

/**
 * Le abilità offerte per la Mente (oltre a «nessuna»); `null` = la scelta non c'è (altro racket o nessuno), che è diverso da un
 * elenco vuoto: la finestra mostra la sezione anche con l'elenco vuoto
 */
export function getMastermindSkillOptions(character: Character): MastermindSkill[] | null {
    const racket = getCharacterRacket(character);
    return racket?.id === 'racket_mastermind' && racket.additionalSkills ? [...racket.additionalSkills] as MastermindSkill[] : null;
}

/** Gli archetipi offerti al Truffatore Mistico (oltre a «nessuno»); elenco vuoto con un altro racket o senza racket */
export function getEldritchArchetypeOptions(character: Character): typeof ELDRITCH_TRICKSTER_ARCHETYPES {
    if (getCharacterRacket(character)?.id !== 'racket_eldritch_trickster') return [];
    const first = characterAtLevel(character, 1);
    return ELDRITCH_TRICKSTER_ARCHETYPES.filter(({ id }) => {
        // Mostra anche la scelta salvata: se perde i requisiti deve restare possibile toglierla con «nessuno».
        if (id === character.eldritchTricksterArchetype) return true;
        const feat = getFeatById(`${id}-dedication`);
        if (!feat) return false;
        // Il validatore legge un solo attributo alla volta. Espandi anche il valore
        // condiviso in “Strength or Dexterity +2” senza perdere l'altro requisito.
        const meets = (prerequisites: string[]) => checkPrerequisites({ ...feat, level: 1, prerequisites }, first).met;
        return meets([]) && feat.prerequisites.every(req => {
            const either = /^(\w+)( \+\d+)? or (\w+)( \+\d+)$/.exec(req);
            return either ? meets([either[1] + (either[2] ?? either[4])]) || meets([either[3] + either[4]]) : meets([req]);
        });
    }).map(option => ({ ...option }));
}

/** Il personaggio con l'abilità della Mente scelta ('' = nessuna), ricalcolato */
export function chooseMastermindSkill(character: Character, value: string): Character {
    return recalculateCharacter({ ...character, mastermindSkill: (value || undefined) as Character['mastermindSkill'] });
}

/** Il personaggio con l'archetipo del Truffatore Mistico scelto ('' = nessuno), ricalcolato */
export function chooseEldritchArchetype(character: Character, value: string): Character {
    if (value && (value === character.eldritchTricksterArchetype || !getEldritchArchetypeOptions(character).some(a => a.id === value))) return character;
    return recalculateCharacter({ ...character, eldritchTricksterArchetype: value || undefined });
}
