/**
 * Skills a class specialization trains automatically (Swashbuckler style, Rogue racket, Investigator methodology).
 * Pure; the recalculator applies them as "trained" when the skill is still untrained.
 */

import { getWitchPatronOf } from './witchSpells';
import type { Character } from '../types/character';
import { getSwashbucklerStyle } from './swashbucklerPanache';
import { getCharacterRacket } from './rogueRacket';
import { getAvengerDivineSkills } from './rogueAvenger';
import { getInvestigatorMethodology } from './investigatorMethodology';
import { getClassIdByName } from '../data/classMetadata';
import { isVindicator } from './rangerHuntersEdge';
import { getDruidOrder } from './druidOrderSystem';
import { getGunslingerWay } from './gunslingerWay';
import { getEidolonTrainedSkills } from './summonerSpells';
import { getMysteryById, getMysterySkills, loreWithSubject } from './oracleMystery';
import { normalizeLoreName } from './ancestryBackgroundEffects';

export function getSpecializationTrainedSkills(character: Pick<Character, 'classId' | 'classSpecializationId' | 'investigatorMethodology'> & Partial<Character>): string[] {
    if (!character.classId) return [];
    const c = character as Character;
    if (character.classId === getClassIdByName('Swashbuckler')) {
        const style = getSwashbucklerStyle(c);
        return style ? [style.skill] : [];
    }
    if (character.classId === getClassIdByName('Rogue')) {
        const racket = getCharacterRacket(c);
        const skills = racket?.grantedSkills ?? [];
        // Mastermind: Society plus one of Arcana, Nature, Occultism, Religion (chosen in the Rogue modal)
        if (racket?.id === 'racket_mastermind' && c.mastermindSkill) return [...skills, c.mastermindSkill];
        // Avenger: the deity's divine skill (already-trained case: the extra skill is picked freely)
        if (racket?.id === 'racket_avenger') return [...skills, ...getAvengerDivineSkills(c).slice(0, 1)];
        return skills;
    }
    if (character.classId === getClassIdByName('Investigator')) {
        const methodology = getInvestigatorMethodology(c);
        if (methodology?.id === 'esoterica') return c.esoterica?.skill ? [c.esoterica.skill] : [];
        if (methodology?.id === 'empiricism') return c.empiricismSkill ? [c.empiricismSkill] : [];
        const skill = methodology?.trainedSkill;
        return skill && skill !== 'choice' ? [skill] : [];
    }
    if (character.classId === getClassIdByName('Ranger')) {
        // Vindicator: trained in Religion instead of Nature (the class data trains Survival and, unless Vindicator, Nature:
        // `getClassTrainedSkills` drops Nature for the Vindicator, so Religion here is not a second training)
        return isVindicator(c) ? ['Religion'] : [];
    }
    if (character.classId === getClassIdByName('Druid')) {
        const order = getDruidOrder(c);
        return order ? [order.orderSkill] : [];
    }
    if (character.classId === getClassIdByName('Witch')) {
        const patron = getWitchPatronOf(c);
        return patron ? [patron.skill] : [];
    }
    if (character.classId === getClassIdByName('Gunslinger')) {
        // Pistolero chooses Deception or Intimidation (character.pistoleroSkill): nothing is trained until chosen
        const way = getGunslingerWay(c);
        if (way?.id === 'pistolero') return c.pistoleroSkill ? [c.pistoleroSkill] : [];
        return way ? [way.skill] : [];
    }
    if (character.classId === getClassIdByName('Oracle')) {
        const mysteryId = character.classSpecializationId as string | undefined;
        const mystery = mysteryId ? getMysteryById(mysteryId) : null;
        if (!mystery) return [];
        // Lore mystery: also the Lore the player named (a «… Lore» name, so that «Stealth» typed there is not the skill)
        const lore = mystery.loreOfChoice ? loreWithSubject(normalizeLoreName(c.oracleMysteryLore ?? '')) : undefined;
        return lore ? [...getMysterySkills(mystery.id), lore] : getMysterySkills(mystery.id);
    }
    if (character.classId === getClassIdByName('Summoner')) return getEidolonTrainedSkills(c);
    return [];
}
