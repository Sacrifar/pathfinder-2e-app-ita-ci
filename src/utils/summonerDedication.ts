/**
 * Summoner Dedication (Impossible Magic p. 91): the eidolon picked on the feat, its tradition, its listed skills and what
 * the archetype eidolon has compared to the class one. A character of the Summoner class reads none of this.
 */
import type { Character, CharacterFeat } from '../types/character';
import { eidolonTemplates, type EidolonTemplate, type EidolonTradition } from '../data/eidolonTemplates';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectiveFeats } from './featSlotUsage';

export const EIDOLON_TYPE_FLAG = 'eidolonType';
export const EIDOLON_TRADITION_FLAG = 'eidolonTradition';

const TRADITIONS: readonly string[] = ['arcane', 'divine', 'occult', 'primal'];
const TRADITION_SKILL: Record<EidolonTradition, string> = { arcane: 'Arcana', divine: 'Religion', occult: 'Occultism', primal: 'Nature' };

/** Stored ids of the feats read here: slug and Foundry _id */
const DEDICATION_IDS = ['summoner-dedication', 'SwzPqEsLzZpNufvm'];
const INITIAL_ABILITY_IDS = ['initial-eidolon-ability', 'FWQSyjjYg8h0KpHq'];
const EXPERT_COMBAT_IDS = ['expert-combat-eidolon', 'pKttKO84dxzRLBIC'];

type Owner = Pick<Character, 'feats' | 'level'> & Partial<Character>;

function ownFeat(character: Owner, ids: readonly string[]): CharacterFeat | undefined {
    return getEffectiveFeats(character as Character).find(f => ids.includes(f.featId) && (f.level ?? 1) <= (character.level || 1));
}

export interface DedicationEidolon {
    /** The type picked on the Dedication, if any */
    template?: EidolonTemplate;
    /** The type's tradition; the dragon's is the one picked (undefined until then) */
    tradition?: EidolonTradition;
}

/** The Summoner class, first or second (Dual Class); read from the ids to keep this module out of the class-view cycles */
function hasSummonerClass(character: Owner): boolean {
    const summoner = getClassIdByName('Summoner');
    return character.classId === summoner || (!!character.variantRules?.dualClass && character.secondaryClassId === summoner);
}

/** The eidolon of a Summoner Dedication; undefined without the Dedication (at the level) or with the Summoner class */
export function getDedicationEidolon(character: Owner): DedicationEidolon | undefined {
    const entry = ownFeat(character, DEDICATION_IDS);
    if (!entry || hasSummonerClass(character)) return undefined;
    // The type ids and the tradition values are unlike any other pick of the feat (the skill picks are skill names)
    const picked = [...Object.values(entry.choiceMap ?? {}), ...(entry.choices ?? [])].map(String);
    const template = eidolonTemplates.find(t => picked.includes(t.id));
    const tradition = (template?.tradition || picked.find(v => TRADITIONS.includes(v))) as EidolonTradition | undefined;
    return { template, tradition: template ? tradition : undefined };
}

/** "Your eidolon's listed skills" (the dragon adds the skill of its tradition) */
export function getDedicationEidolonSkills(character: Owner): string[] {
    const eidolon = getDedicationEidolon(character);
    if (!eidolon?.template) return [];
    const skills = [...eidolon.template.skills];
    if (eidolon.template.id === 'dragon' && eidolon.tradition) skills.push(TRADITION_SKILL[eidolon.tradition]);
    return skills;
}

/** Initial Eidolon Ability: "Your eidolon gains the initial ability for an eidolon of their type" */
export function hasInitialEidolonAbility(character: Owner): boolean {
    return !!ownFeat(character, INITIAL_ABILITY_IDS);
}

/** Expert Combat Eidolon: expert unarmed attacks (and unarmored defense, if you are), weapon specialization if you have it */
export function hasExpertCombatEidolon(character: Owner): boolean {
    return !!ownFeat(character, EXPERT_COMBAT_IDS);
}
