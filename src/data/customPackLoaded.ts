/**
 * Custom Pack definitions converted to the loader's shapes (LoadedFeat, LoadedHeritage, LoadedBackground,
 * ClassSpecialization), so pickers and every `getFeatById()`-style lookup see them with no special cases.
 * Pickers sort feats by trait/category exactly like game feats:
 *   class trait (e.g. "Fighter")                -> class feat
 *   ancestry trait (e.g. "Dwarf")                -> ancestry feat
 *   "Archetype" (+ "Dedication" for a Dedication) -> archetype feat
 *   "Skill" / "General"                          -> skill / general feat
 * `category` on the definition overrides the derivation.
 */

import type { LoadedBackground, LoadedFeat, LoadedHeritage } from './pf2e-loader';
import { getAncestries, getClasses, getFeatById, getFeats } from './pf2e-loader';
import {
    CUSTOM_SPECIAL_SUBCLASS_TYPES,
    type CustomBackground, type CustomFeat, type CustomHeritage, type CustomSpecial,
} from '../types/customPack';
import { describeCustomRequirement, getCustomAncestries, getCustomBackgrounds, getCustomClasses, getCustomFeats, getCustomHeritages, getCustomSpecials, isCustomId } from '../utils/customPack';
import { ancestryTranslations, classTranslations, getContentNameIt } from './translations';
import { featNameKey, foundrySlug } from '../utils/foundrySlug';
import { REMASTER_ALIASES } from './remasterAliases.generated';
import { customSkillIds, customTrait, originTrait, originTraits } from '../utils/customTerms';

export const CUSTOM_SOURCE_NAME = 'Custom Pack';

const lower = (list: string[]) => list.map(t => t.trim().toLowerCase()).filter(Boolean);

export function deriveCustomFeatCategory(def: Pick<CustomFeat, 'traits' | 'category'>): LoadedFeat['category'] {
    if (def.category) return def.category;
    const traits = lower(def.traits);
    if (traits.includes('archetype')) return 'archetype';
    const keys = traits.map(originTrait);
    const matches = (origin: { name: string; nameIt?: string }) => originTraits(origin).some(k => keys.includes(k));
    if (getCustomClasses().some(matches)) return 'class';
    if (getCustomAncestries().some(matches)) return 'ancestry';
    if (getClasses().some(c => !isCustomId(c.id) && matches({ name: c.name, ...classTranslations[c.name] }))) return 'class';
    if (getAncestries().some(a => !isCustomId(a.id) && matches({ name: a.name, ...ancestryTranslations[a.name] }))) return 'ancestry';
    if (traits.includes('skill')) return 'skill';
    return 'general';
}

const paragraph = (text: string) => (text.trim() && !/<[a-z][\s\S]*>/i.test(text) ? `<p>${text.trim().replace(/\n+/g, '</p><p>')}</p>` : text);

export function customFeatToLoaded(def: CustomFeat): LoadedFeat {
    return {
        id: def.id,
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        category: deriveCustomFeatCategory(def),
        level: def.level,
        actionType: def.actionType,
        actionCost: def.actionType === 'action' ? (def.actionCost ?? 1) : null,
        traits: def.traits.map(customTrait).filter(Boolean),
        rarity: 'common',
        prerequisites: def.requirements.map(describeCustomRequirement),
        description: paragraph(def.description),
        ...(def.descriptionIt ? { descriptionIt: paragraph(def.descriptionIt) } : {}),
        maxTakable: def.timesTakable === 0 ? null : def.timesTakable,
        remaster: true,
        source: CUSTOM_SOURCE_NAME,
        rules: [],
    };
}

/** A special not tied to a subclass choice: an owned "bonus" entry (granted, not picked from a feat list) */
export function customSpecialToLoadedFeat(def: CustomSpecial): LoadedFeat {
    return {
        id: def.id,
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        category: 'bonus',
        level: def.level,
        actionType: def.actionType ?? 'passive',
        actionCost: def.actionType === 'action' ? (def.actionCost ?? 1) : null,
        traits: def.traits.map(customTrait).filter(Boolean),
        rarity: 'common',
        prerequisites: [],
        description: paragraph(def.description),
        ...(def.descriptionIt ? { descriptionIt: paragraph(def.descriptionIt) } : {}),
        maxTakable: 1,
        remaster: true,
        source: CUSTOM_SOURCE_NAME,
        rules: [],
    };
}

/** Custom feats and unassigned specials as LoadedFeat (subclass-type specials live in the specialization lists instead) */
export function getCustomLoadedFeats(): LoadedFeat[] {
    return [
        ...getCustomFeats().map(customFeatToLoaded),
        ...getCustomSpecials().filter(s => s.specialType === 'Unassigned').map(customSpecialToLoadedFeat),
    ];
}

export function customHeritageToLoaded(def: CustomHeritage): LoadedHeritage {
    return {
        id: def.id,
        name: def.name,
        ancestrySlug: def.ancestry ? foundrySlug(def.ancestry) : null,
        traits: def.traits.map(customTrait).filter(Boolean),
        rarity: 'common',
        description: paragraph(def.description),
        source: CUSTOM_SOURCE_NAME,
        remaster: true,
        rules: [],
    };
}

export function getCustomLoadedHeritages(): LoadedHeritage[] {
    return getCustomHeritages().map(customHeritageToLoaded);
}

// The generated feat table omits the former name of the Fighter reaction.
// feats-grezzo: tabella degli alias pre-Remaster, non i talenti di una scheda.
const formerFeatNames = new Map<string, string>(REMASTER_ALIASES.feats.map(([old, name]) => [featNameKey(old), name]));
formerFeatNames.set(featNameKey('Attack of Opportunity'), 'Reactive Strike');

/** Background feat given by `custom:` id, slug, Foundry id or name -> the id the grant code understands (slug / `custom:`) */
export function resolveBackgroundFeatId(raw: string | undefined): string {
    const value = (raw ?? '').trim();
    if (!value) return '';
    if (value.startsWith('custom:')) return value;
    const byId = getFeatById(value);
    if (byId) return byId.id;
    const lowerName = value.replaceAll('’', "'").toLowerCase();
    const feats = getFeats();
    const current = feats.find(f => f.name.replaceAll('’', "'").toLowerCase() === lowerName)
        ?? feats.find(f => (f.nameIt ?? (!isCustomId(f.id) ? getContentNameIt('feat', f.name) : undefined))?.replaceAll('’', "'").toLowerCase() === lowerName);
    if (current) return current.id;
    const key = featNameKey(value);
    const renamed = formerFeatNames.get(key);
    return feats.find(f => featNameKey(f.name) === key)?.id
        ?? (renamed && feats.find(f => f.name === renamed)?.id) ?? value;
}

/** Text shown with a custom background: description, backstory and the note about the feat's extra choice */
function backgroundText(description: string, story: string | undefined, featExtra: string | undefined): string {
    const parts = [description.trim(), story?.trim() ?? '', featExtra?.trim() ? `${featExtra.trim()}` : ''].filter(Boolean);
    return paragraph(parts.join('\n'));
}

export function customBackgroundToLoaded(def: CustomBackground): LoadedBackground {
    const featId = resolveBackgroundFeatId(def.featId);
    // Same encoding as the game backgrounds: the options of the choice (1-2 abilities), then 'free' for the free boost
    const options = (def.boosts ?? []).slice(0, 2);
    return {
        id: def.id,
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        boosts: options.length === 0 ? ['free', 'free'] : [...options, 'free'],
        trainedSkills: customSkillIds(def.skills),
        trainedLore: def.lore ?? '',
        loreOptions: def.lore ? [def.lore] : [],
        skillChoices: [],
        skillFeatGrants: {},
        featId,
        featIds: featId ? [featId] : [],
        traits: def.traits.map(customTrait).filter(Boolean),
        rarity: 'common',
        description: backgroundText(def.description, def.story, def.featExtra),
        ...(def.descriptionIt || def.story ? { descriptionIt: backgroundText(def.descriptionIt ?? def.description, def.story, def.featExtra) } : {}),
        source: def.source || CUSTOM_SOURCE_NAME,
        remaster: true,
        rules: [],
    };
}

export function getCustomLoadedBackgrounds(): LoadedBackground[] {
    return getCustomBackgrounds().map(customBackgroundToLoaded);
}

/** Custom specials that are an option of the given class's subclass type, as ClassSpecialization-shaped objects. */
export function getCustomSpecializationOptions(className: string, typeName: string, onlyType: boolean) {
    return getCustomSpecials()
        .filter(s => {
            const mapping = CUSTOM_SPECIAL_SUBCLASS_TYPES[s.specialType];
            if (!mapping || mapping.className.toLowerCase() !== className.toLowerCase()) return false;
            return !mapping.typeKeyword ? onlyType : typeName.toLowerCase().includes(mapping.typeKeyword);
        })
        .map(s => ({
            id: s.id,
            name: s.name,
            ...(s.nameIt ? { nameIt: s.nameIt } : {}),
            className,
            description: s.description,
            ...(s.descriptionIt ? { descriptionIt: s.descriptionIt } : {}),
            source: CUSTOM_SOURCE_NAME,
        }));
}
