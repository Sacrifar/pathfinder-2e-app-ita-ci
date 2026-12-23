/**
 * The name of the source of a rule (feat, heritage, ancestry, background, item, effect, class feature) in the language of the sheet: the Italian name of the entity when it has one,
 * the English one otherwise. Used where a panel says WHERE a number comes from («[Fire Savvy]» → «[Esperto di Fuoco]»).
 * An effect source's id is the id of the effect instance on the sheet (`character.activeEffects`), so the character is needed to find its definition.
 */
import { getAncestries, getArmor, getBackgrounds, getFeatById, getGear, getHeritages, getShields, getWeapons } from '../data/pf2e-loader';
import { effectNameIt, getEffectById } from '../data/effectLibrary';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { armorRuneNameIt, localizeSourceByKind } from './sourceNameLabel';
import type { Character } from '../types';
import type { RuleSource } from './activeRules';

type Named = { id: string; name: string; nameIt?: string };

export function localizedRuleSourceName(source: Pick<RuleSource, 'kind' | 'id' | 'name'>, language: string, character?: Pick<Character, 'activeEffects'>): string {
    if (language !== 'it') return source.name;
    const byId = (list: Named[]): Named | undefined => list.find(x => x.id === source.id);
    switch (source.kind) {
        case 'feat': return getFeatById(source.id)?.nameIt || source.name;
        case 'heritage': return byId(getHeritages())?.nameIt || source.name;
        // The ids below that name no entity are the ones activeRules.ts builds itself: an ancestry feature, an armor property rune, Aquatic Combat
        case 'ancestry': return source.id.startsWith('ancestry-feature:')
            ? localizeSourceByKind('ancestry', source.name, language)
            : byId(getAncestries())?.nameIt || source.name;
        case 'background': return byId(getBackgrounds())?.nameIt || source.name;
        case 'item': return source.id.includes('#rune:')
            ? armorRuneNameIt(source.name) || source.name
            : byId([...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as Named[])?.nameIt || source.name;
        case 'effect': {
            if (source.id === 'aquatic-combat') return localizeSourceByKind('effect', source.name, language);
            const instance = character?.activeEffects?.find(e => e.id === source.id);
            const def = instance ? getEffectById(instance.effectId) : undefined;
            return (def && effectNameIt(def)) || source.name;
        }
        case 'classFeature': return getClassFeatureNameIt(source.name) || source.name;
        default: return source.name;
    }
}
