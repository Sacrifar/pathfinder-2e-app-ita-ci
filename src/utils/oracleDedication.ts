// Keep curse resolution independent of skill grants and the active-rule engine.
import type { Character, CharacterFeat } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getOracleMysteryFeatures } from './archetypeChoiceOptions';

/** The mystery saved on an Oracle Dedication entry (the value is the class feature's _id or slug). */
export function getDedicationMystery(entry: Pick<CharacterFeat, 'choices' | 'choiceMap'> | undefined): string | undefined {
    // The plan's prefixed key is not missed: migrateFeatPlanChoices (featChoiceMigration.ts) copies it into `choices[0]`
    const value = entry?.choiceMap?.mystery || entry?.choices?.[0];
    return value ? getOracleMysteryFeatures().find(o => o.id === value || o.slug === value)?.slug : undefined;
}

export function oracleDedicationEntry(character: Character): CharacterFeat | undefined {
    return getEffectiveFeats(character).find(f => (f.featId === 'oracle-dedication' || f.featId === 'OUNj8nXTHwGcEdlh') && (f.level ?? 1) <= (character.level || 1));
}
