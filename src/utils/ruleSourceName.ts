/**
 * The name of the source of a rule (feat, heritage, ancestry, background, item, effect, class feature) in the language of the sheet: the Italian name of the entity when it has one,
 * the English one otherwise. Used where a panel says WHERE a number comes from («[Fire Savvy]» → «[Esperto di Fuoco]»).
 * An effect source's id is the id of the effect instance on the sheet (`character.activeEffects`), so the character is needed to find its definition.
 */
import { getAncestries, getArmor, getBackgrounds, getFeatById, getGear, getHeritages, getShields, getWeapons } from '../data/pf2e-loader';
import { effectNameIt, getEffectById } from '../data/effectLibrary';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import type { Character } from '../types';
import type { RuleSource } from './activeRules';

type Named = { id: string; name: string; nameIt?: string };

export function localizedRuleSourceName(source: Pick<RuleSource, 'kind' | 'id' | 'name'>, language: string, character?: Pick<Character, 'activeEffects'>): string {
    if (language !== 'it') return source.name;
    const byId = (list: Named[]): Named | undefined => list.find(x => x.id === source.id);
    switch (source.kind) {
        case 'feat': return getFeatById(source.id)?.nameIt || source.name;
        case 'heritage': return byId(getHeritages())?.nameIt || source.name;
        case 'ancestry': return byId(getAncestries())?.nameIt || source.name;
        case 'background': return byId(getBackgrounds())?.nameIt || source.name;
        case 'item': return byId([...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as Named[])?.nameIt || source.name;
        case 'effect': {
            const instance = character?.activeEffects?.find(e => e.id === source.id);
            const def = instance ? getEffectById(instance.effectId) : undefined;
            return (def && effectNameIt(def)) || source.name;
        }
        case 'classFeature': return getClassFeatureNameIt(source.name) || source.name;
        default: return source.name;
    }
}
