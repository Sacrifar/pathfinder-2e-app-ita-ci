/**
 * Where the Lores of a character come from: the context `resolveLoreSkills` reads from background and class (shared with the
 * recalculation), and the Lores a character has without some of its feat entries.
 */

import { backgrounds, classes } from '../data';
import { backgroundDataId } from './backgroundBoostRule';
import type { Character, CharacterFeat } from '../types';
import { backgroundHasFreeLoreChoice, normalizeLoreName, resolveLoreSkills, savedSkillName, type LoreContext } from './ancestryBackgroundEffects';
import { getCustomBackgroundById, getCustomClassById, isCustomId } from './customPack';
import { isCustomLore } from './customTerms';
import { getBackgroundPickedLore, getBackgroundPersonaLore, getBackgroundRuleLores } from './backgroundPickedSkills';
import { getApparitionLoreProficiencies } from './animistApparitionCasting';
import { activeSecondClassView } from './classFeatureOf';

/** The fixed Lore the active second class trains (Commander: Warfare Lore, Thaumaturge: Esoteric Lore), if any. */
export function getSecondClassLore(character: Character): string | undefined {
    const view = activeSecondClassView(character);
    return view ? classes.find(c => c.id === view.classId)?.classLore : undefined;
}

/** One key for a Lore however it is written («Devil», «Devil Lore», «Lore: Devil») */
export const loreKey = (name: string): string => normalizeLoreName(name).toLowerCase();

/** Normalized (lower-case) names of the Lore skills the character already has trained */
export function ownedLoreKeys(skills: Character['skills']): Set<string> {
    const owned = new Set<string>();
    for (const skill of skills) {
        if (skill.proficiency === 'untrained' || !/\blore\s*$|^lore:/i.test(skill.name) || /^lore$/i.test(skill.name.trim())) continue;
        owned.add(loreKey(skill.name));
    }
    return owned;
}

/** The row a saved increase raises: the skill of that name, and for a Lore also under another spelling («Lore: Devil», «Devil Lore») */
export function increasedRow<T extends { name: string }>(rows: T[], saved: string): T | undefined {
    const key = savedSkillName(saved).toLowerCase();
    return rows.find(s => s.name.toLowerCase() === key)
        ?? (/^\s*(?:lore|sapienza|conoscenza)\s*[:(]|\slore$/.test(key) ? rows.find(s => /\blore$/i.test(s.name) && loreKey(s.name) === loreKey(key)) : undefined);
}

export function getLoreContext(character: Character): LoreContext {
    const id = backgroundDataId(character.backgroundId);
    const background = backgrounds.find(b => b.id === id) as
        { name: string; loreOptions?: string[]; description?: string } | undefined;
    return {
        // Brevic Noble, Child Of Notoriety: the choice decides the Lore (none while it is not made)
        backgroundPickedLore: getBackgroundPickedLore(character),
        backgroundRuleLores: getBackgroundRuleLores(character),
        backgroundExtraLore: getBackgroundPersonaLore(character),
        // Returned names the feat's subject, not a second training.
        backgroundLoreOptions: background?.name === 'Returned' && !isCustomId(id) ? [] : background?.loreOptions,
        backgroundFreeLore: backgroundHasFreeLoreChoice(background?.description, background?.loreOptions),
        classLore: classes.find(c => c.id === character.classId)?.classLore,
        customLores: [
            ...(isCustomId(id) ? getCustomBackgroundById(id)?.skills ?? [] : []),
            ...(isCustomId(character.classId) ? getCustomClassById(character.classId)?.trainedSkills ?? [] : []),
        ].filter(isCustomLore),
    };
}

/**
 * Keys (`loreKey`) of the Lores the character has from the start without the entries `own`: background, class, the other
 * Additional Lore feats, apparitions. What arrives level by level (grants, rules, heritage, junction, Intelligence, increases)
 * is collected by applyFeatSkillGrants.
 * They are not missing here: who reads a rank passes the sheet without the feat and its copies, and finds them in the skill list.
 */
export function loresFromElsewhere(character: Character, own: ReadonlySet<CharacterFeat>): Set<string> {
    // feats-grezzo: la stessa scheda senza le voci indicate, non decide un possesso (resolveLoreSkills filtra da sé)
    const without = { ...character, feats: character.feats.filter(f => !own.has(f)) };
    const names = [
        ...resolveLoreSkills(without, getLoreContext(without)).map(s => s.name),
        ...getApparitionLoreProficiencies(character).map(s => s.name),
        getSecondClassLore(character),
    ];
    return new Set(names.flatMap(name => (name ? [loreKey(name)] : [])));
}
