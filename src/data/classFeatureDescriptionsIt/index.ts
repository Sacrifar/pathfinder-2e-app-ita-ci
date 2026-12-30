/**
 * Italian descriptions (unofficial, our own translation) of class features shown as read-only cards in the level planner.
 * Key: English class-feature name (Foundry). Terms follow translations.ts (grado, slot incantesimo, talento).
 * Features not translated yet keep the English Foundry description.
 *
 * One file per class (plus _comuni.ts for features shared by several classes / name aliases and _concesse.ts for
 * features granted by feats): translators only edit their own files. This aggregator is complete: do not edit it.
 */
import { ALCHEMIST_FEATURE_DESCRIPTIONS_IT } from './alchemist';
import { ANIMIST_FEATURE_DESCRIPTIONS_IT } from './animist';
import { BARBARIAN_FEATURE_DESCRIPTIONS_IT } from './barbarian';
import { BARD_FEATURE_DESCRIPTIONS_IT } from './bard';
import { CHAMPION_FEATURE_DESCRIPTIONS_IT } from './champion';
import { CLERIC_FEATURE_DESCRIPTIONS_IT } from './cleric';
import { COMMANDER_FEATURE_DESCRIPTIONS_IT } from './commander';
import { DRUID_FEATURE_DESCRIPTIONS_IT } from './druid';
import { EXEMPLAR_FEATURE_DESCRIPTIONS_IT } from './exemplar';
import { FIGHTER_FEATURE_DESCRIPTIONS_IT } from './fighter';
import { GUARDIAN_FEATURE_DESCRIPTIONS_IT } from './guardian';
import { GUNSLINGER_FEATURE_DESCRIPTIONS_IT } from './gunslinger';
import { INVENTOR_FEATURE_DESCRIPTIONS_IT } from './inventor';
import { INVESTIGATOR_FEATURE_DESCRIPTIONS_IT } from './investigator';
import { KINETICIST_FEATURE_DESCRIPTIONS_IT } from './kineticist';
import { MAGUS_FEATURE_DESCRIPTIONS_IT } from './magus';
import { MONK_FEATURE_DESCRIPTIONS_IT } from './monk';
import { NECROMANCER_FEATURE_DESCRIPTIONS_IT } from './necromancer';
import { ORACLE_FEATURE_DESCRIPTIONS_IT } from './oracle';
import { PSYCHIC_FEATURE_DESCRIPTIONS_IT } from './psychic';
import { RANGER_FEATURE_DESCRIPTIONS_IT } from './ranger';
import { ROGUE_FEATURE_DESCRIPTIONS_IT } from './rogue';
import { RUNESMITH_FEATURE_DESCRIPTIONS_IT } from './runesmith';
import { SORCERER_FEATURE_DESCRIPTIONS_IT } from './sorcerer';
import { SUMMONER_FEATURE_DESCRIPTIONS_IT } from './summoner';
import { SWASHBUCKLER_FEATURE_DESCRIPTIONS_IT } from './swashbuckler';
import { THAUMATURGE_FEATURE_DESCRIPTIONS_IT } from './thaumaturge';
import { WITCH_FEATURE_DESCRIPTIONS_IT } from './witch';
import { WIZARD_FEATURE_DESCRIPTIONS_IT } from './wizard';
import { COMUNI_FEATURE_DESCRIPTIONS_IT } from './_comuni';
import { CONCESSE_FEATURE_DESCRIPTIONS_IT } from './_concesse';

import { convertFeetInItalianText } from '../../utils/formatDistance';

export const CLASS_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    ...ALCHEMIST_FEATURE_DESCRIPTIONS_IT,
    ...ANIMIST_FEATURE_DESCRIPTIONS_IT,
    ...BARBARIAN_FEATURE_DESCRIPTIONS_IT,
    ...BARD_FEATURE_DESCRIPTIONS_IT,
    ...CHAMPION_FEATURE_DESCRIPTIONS_IT,
    ...CLERIC_FEATURE_DESCRIPTIONS_IT,
    ...COMMANDER_FEATURE_DESCRIPTIONS_IT,
    ...DRUID_FEATURE_DESCRIPTIONS_IT,
    ...EXEMPLAR_FEATURE_DESCRIPTIONS_IT,
    ...FIGHTER_FEATURE_DESCRIPTIONS_IT,
    ...GUARDIAN_FEATURE_DESCRIPTIONS_IT,
    ...GUNSLINGER_FEATURE_DESCRIPTIONS_IT,
    ...INVENTOR_FEATURE_DESCRIPTIONS_IT,
    ...INVESTIGATOR_FEATURE_DESCRIPTIONS_IT,
    ...KINETICIST_FEATURE_DESCRIPTIONS_IT,
    ...MAGUS_FEATURE_DESCRIPTIONS_IT,
    ...MONK_FEATURE_DESCRIPTIONS_IT,
    ...NECROMANCER_FEATURE_DESCRIPTIONS_IT,
    ...ORACLE_FEATURE_DESCRIPTIONS_IT,
    ...PSYCHIC_FEATURE_DESCRIPTIONS_IT,
    ...RANGER_FEATURE_DESCRIPTIONS_IT,
    ...ROGUE_FEATURE_DESCRIPTIONS_IT,
    ...RUNESMITH_FEATURE_DESCRIPTIONS_IT,
    ...SORCERER_FEATURE_DESCRIPTIONS_IT,
    ...SUMMONER_FEATURE_DESCRIPTIONS_IT,
    ...SWASHBUCKLER_FEATURE_DESCRIPTIONS_IT,
    ...THAUMATURGE_FEATURE_DESCRIPTIONS_IT,
    ...WITCH_FEATURE_DESCRIPTIONS_IT,
    ...WIZARD_FEATURE_DESCRIPTIONS_IT,
    ...COMUNI_FEATURE_DESCRIPTIONS_IT,
    ...CONCESSE_FEATURE_DESCRIPTIONS_IT,
};

export function getClassFeatureDescriptionIt(name: string): string | undefined {
    return convertFeetInItalianText(CLASS_FEATURE_DESCRIPTIONS_IT[name]);
}
