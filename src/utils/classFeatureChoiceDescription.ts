import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import type { Character } from '../types';

/**
 * Class feature that is only the container of a class specialization choice (Instinct, Muse, Methodology...) -> id of the
 * specialization type listing its options in CLASS_SPECIALIZATIONS_BY_NAME. The Foundry text of such a feature is generic
 * ("Choose a methodology. The methodologies are as follows...") and says nothing about the option actually chosen.
 * Kineticist gates are not listed: their plan rows come from kineticistPlanChoices.
 */
export const CLASS_FEATURE_SPECIALIZATION_TYPE: Record<string, Record<string, string>> = {
    Alchemist: { 'Research Field': 'alchemist_research_fields' },
    Animist: { 'Animistic Practice': 'animist_animistic_practices' },
    Barbarian: { Instinct: 'barbarian_instincts' },
    Bard: { Muses: 'bard_muses' },
    Champion: { Cause: 'champion_causes' },
    Cleric: { Doctrine: 'cleric_doctrines' },
    Druid: { 'Druidic Order': 'druid_orders' },
    Gunslinger: { "Gunslinger's Way": 'gunslinger_ways' },
    Inventor: { Innovation: 'inventor_innovations' },
    Investigator: { Methodology: 'investigator_methodologies' },
    Magus: { 'Hybrid Study': 'magus_hybrid_studies' },
    Necromancer: { 'Fatal Method': 'necromancer_fatal_methods', 'Grim Fascination': 'necromancer_grim_fascinations' },
    Oracle: { Mystery: 'oracle_mysteries' },
    Psychic: { 'Conscious Mind': 'psychic_conscious_minds' },
    Ranger: { "Hunter's Edge": 'ranger_edges' },
    Rogue: { "Rogue's Racket": 'rogue_rackets' },
    Sorcerer: { Bloodline: 'sorcerer_bloodlines' },
    Summoner: { Eidolon: 'summoner_eidolons' },
    Swashbuckler: { "Swashbuckler's Style": 'swashbuckler_styles' },
    Thaumaturge: { 'First Implement and Esoterica': 'thaumaturge_implements' },
    Witch: { Patron: 'witch_patrons' },
    Wizard: { 'Arcane School': 'wizard_arcane_schools', 'Arcane Thesis': 'wizard_arcane_theses' },
};

/**
 * Description of the option the character chose for a container class feature, in the sheet language (Italian falls back
 * to the English text). Undefined when the feature is not a specialization container, nothing is chosen yet or the option
 * has no text of its own: the caller then keeps the feature's own description.
 */
export function getChosenSpecializationDescription(
    character: Pick<Character, 'classSpecializationId'>,
    className: string | undefined,
    featureName: string,
    language: string,
): string | undefined {
    const typeId = className ? CLASS_FEATURE_SPECIALIZATION_TYPE[className]?.[featureName] : undefined;
    if (!className || !typeId) return undefined;
    const type = CLASS_SPECIALIZATIONS_BY_NAME[className]?.find(t => t.id === typeId);
    if (!type) return undefined;
    const chosen = [character.classSpecializationId ?? []].flat();
    const option = type.options.find(o => chosen.includes(o.id));
    if (!option) return undefined;
    return (language === 'it' ? option.descriptionIt || option.description : option.description) || undefined;
}
