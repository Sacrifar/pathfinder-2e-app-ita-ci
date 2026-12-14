import { useCallback } from 'react';
import { useLanguage } from './useLanguage';
import { getActions, getConditions, getFeats, getHeritages, getSpells, getWeapons } from '../data/pf2e-loader';
import { skills as skillsData } from '../data';
import { actionNameTranslations, conditionNameTranslations, getContentNameIt, heritageTranslations } from '../data/translations';
import { getEffectLibrary } from '../data/effectLibrary';
import { classFeatureNamesIt } from '../data/classFeatureNamesIt';
import { localizeSourceName } from '../utils/sourceNameLabel';
import { actionQualifierIt, choiceLabelIt, featChoiceLabel } from '../utils/choiceLabel';
import { localizeTrait, traitNameIt } from '../utils/traitLabel';
import { getImplementName } from '../utils/thaumaturgeImplement';
import { formatRollAtoms, prettifySlug } from '../utils/rollAtomLabel';
import type { RollAtomEntity } from '../utils/rollAtomLabel';
import type { RollAtomsJoin } from '../utils/rollAtomTree';

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let featSlugIndex: Map<string, { name: string }> | undefined;
/** Feats by the slug Foundry writes for their roll option ("Duelist's Edge" -> "duelists-edge") */
function featBySlug(): Map<string, { name: string }> {
    if (!featSlugIndex) {
        featSlugIndex = new Map();
        for (const f of getFeats()) {
            const key = f.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            if (!featSlugIndex.has(key)) featSlugIndex.set(key, { name: f.name });
        }
    }
    return featSlugIndex;
}

let spellSlugIndex: Map<string, { name: string }> | undefined;
/** Spells by the slug of their name ("Courageous Anthem" -> "courageous-anthem") */
function spellBySlug(): Map<string, { name: string }> {
    if (!spellSlugIndex) {
        spellSlugIndex = new Map();
        for (const s of getSpells()) {
            const key = s.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            if (!spellSlugIndex.has(key)) spellSlugIndex.set(key, { name: s.name });
        }
    }
    return spellSlugIndex;
}

export { localizeSourceName };

const apostropheFree = (name: string) => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let namedSlugIndex: Map<string, string> | undefined;
let namedSlugIndexSize = -1;
/**
 * English names by roll-option slug, for the entities that are not feats: heritages ("cliffscale-lizardfolk"), library effects
 * ("commanders-banner" -> "Commander's Banner"), actions. Rebuilt when the effect library grows (custom packs).
 */
function namedBySlug(): Map<string, string> {
    const effects = getEffectLibrary();
    if (!namedSlugIndex || namedSlugIndexSize !== effects.length) {
        namedSlugIndex = new Map();
        const add = (name: string) => { const key = apostropheFree(name); if (!namedSlugIndex!.has(key)) namedSlugIndex!.set(key, name); };
        for (const e of effects) add(e.name);
        for (const h of getHeritages()) add(h.name);
        for (const a of getActions()) add(a.name);
        for (const n of Object.keys(classFeatureNamesIt)) add(n);
        namedSlugIndexSize = effects.length;
    }
    return namedSlugIndex;
}

/** Name of any game entity a slug may stand for: the indexed English name, localized; in Italian also the prettified slug when it is a known name (class features). */
function resolveNamedEntity(slug: string, language: string): string | undefined {
    const indexed = namedBySlug().get(slug);
    if (language !== 'it') return indexed;
    const candidates = [indexed, prettifySlug(slug)].filter((n): n is string => !!n);
    for (const name of candidates) {
        const localized = heritageTranslations[name]?.nameIt || localizeSourceName(name, language);
        if (localized !== name) return localized;
    }
    return indexed;
}

/** Localized name of the game entity an atom names (feat, action, weapon, skill, condition, trait), or undefined when unknown. */
export function resolveAtomEntityName(kind: RollAtomEntity, slug: string, language: string, t: (key: string) => string): string | undefined {
    if (kind === 'named') return resolveNamedEntity(slug, language);
    if (kind === 'implement') return getImplementName(slug, language === 'it' ? 'it' : 'en') || undefined;
    if (kind === 'trait') return localizeTrait(slug, language, t, true);
    // Only traits with an Italian name (bare roll options such as "necromancy"); English falls back to the prettified slug
    if (kind === 'knownTrait') return language === 'it' && traitNameIt(slug) ? localizeTrait(slug, language, t, true) : undefined;
    // Pick of an item/feat choice (a season, a chimera head, a sense): the Italian table, or the "situational.pickOption.<slug>" label
    if (kind === 'choice') {
        if (language !== 'it') return undefined;
        const pickKey = `situational.pickOption.${slug}`;
        const pick = t(pickKey);
        return choiceLabelIt(slug) || (pick !== pickKey ? pick : undefined);
    }
    // Qualifier of an action atom ("administer-first-aid:stabilize"): the Italian table keyed by action + qualifier
    if (kind === 'actionQualifier') return language === 'it' ? actionQualifierIt(slug) : undefined;
    // Pick of a feat's enhancement ("arcane-locomotion:increase"): the table keyed by feat + choice, in either language
    if (kind === 'featChoice') return featChoiceLabel(slug, language);
    if (kind === 'feat') {
        const feat = featBySlug().get(slug);
        if (feat) return localizeSourceName(feat.name, language);
        // A bare roll option can also name a spell ("courageous-anthem": the bard composition cantrip)
        const spell = spellBySlug().get(slug);
        return spell ? (language === 'it' ? getContentNameIt('spell', spell.name) : undefined) || spell.name : undefined;
    }
    if (kind === 'weapon') {
        const weapon = getWeapons().find(w => slugOf(w.name) === slug);
        return weapon ? (language === 'it' ? getContentNameIt('equipment', weapon.name) : undefined) || weapon.name : undefined;
    }
    if (kind === 'skill') {
        const def = skillsData.find(s => slugOf(s.name) === slug);
        return def ? (language === 'it' && def.nameIt ? def.nameIt : def.name) : undefined;
    }
    if (kind === 'condition') {
        const def = getConditions().find(c => slugOf(c.name) === slug);
        return (language === 'it' && conditionNameTranslations[slug]) || def?.name || prettifySlug(slug);
    }
    const action = getActions().find(a => slugOf(a.name) === slug);
    if (!action) {
        // Roll-option pseudo-actions (e.g. Combat Assessment's "critical-assessment") have no action document: use the curated name
        const pretty = prettifySlug(slug);
        return language === 'it' ? actionNameTranslations[pretty] : undefined;
    }
    // Curated names first, then the bulk Italian action names (Identify Magic is only in the latter)
    return (language === 'it' && (actionNameTranslations[action.name] || getContentNameIt('action', action.name))) || action.name;
}

/** Formatter turning Foundry predicate atoms into localized, readable text. `shownName`: the row's label, when it is not the source's name. */
export function useRollAtomFormatter(): (atoms: string[], sourceName?: string, join?: RollAtomsJoin, shownName?: string, selectors?: string[]) => string {
    const { t, language } = useLanguage();
    return useCallback((atoms: string[], sourceName?: string, join?: RollAtomsJoin, shownName?: string, selectors?: string[]) => formatRollAtoms(atoms, {
        t,
        language,
        selectors,
        entityName: (kind, slug) => resolveAtomEntityName(kind, slug, language, t),
        shownName: shownName ?? (sourceName ? localizeSourceName(sourceName, language) : undefined),
    }, sourceName, join), [t, language]);
}
