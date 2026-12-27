/**
 * Lores of the skill increase window: an increase can also train a Lore the character does not have («become trained in one skill in
 * which they're untrained», Player Core, Skill Increases). The name is picked from the known Lores or written, in either language.
 */
import { skills as allSkills } from '../data';
import { FORMER_SKILL_NAMES_IT } from '../data/skills';
import { getLoreNameIt } from '../data/translations';
import { normalizeLoreName, savedSkillName } from './ancestryBackgroundEffects';
import { isFixedRankLoreName, type SkillBeforeIncrease } from './fixedRankLores';
import { getKnownLoreNames } from './knownLore';
import { loreKey } from './loreSources';
import { getIncreasableSkills, loreSkill } from './skillActions';

/** The skill row an increase raises, or the Lore it trains */
export interface LoreIncrease { name: string; isNew: boolean }
/** Why a written name cannot be picked */
export interface RefusedLore { refused: 'notALore' | 'fixedRank' | 'maxRank' }

const knownLore = (name: string) => getKnownLoreNames().find(known => known.toLowerCase() === name.toLowerCase());

/**
 * The app's name of the Lore a player wrote; '' for an empty name, the word «Lore» alone or the name of another skill, also with
 * «Lore» or «Sapienza» around it, however many times («Lore: Athletics», «Atletica Sapienza»). The Italian names of older versions count too
 */
export function readLoreName(text: string, language: string): string {
    // An Italian name that is an English word too («Fate», Fey Lore) means the row the player sees in the list
    const seen = language === 'it' ? knownLore(normalizeLoreName(`Sapienza: ${text}`)) : undefined;
    const name = seen ?? normalizeLoreName(text);
    const subject = name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(word => word && !['lore', 'sapienza', 'sapienze', 'conoscenza', 'conoscenze'].includes(word)).join(' ');
    const otherSkills = [...allSkills.flatMap(s => [s.name, s.nameIt ?? '']), ...Object.keys(FORMER_SKILL_NAMES_IT), 'Perception', 'Percezione'].map(skill => skill.toLowerCase());
    if (!subject || otherSkills.includes(subject)) return '';
    return knownLore(name) ?? name;
}

/**
 * One identity for a Lore however it is written. In Italian two known names with one Italian name (Cave / Cavern, Weather /
 * Meteorology) are the same Lore, the sheet would show it twice; in English the player sees two names, so they are two
 */
function loreIdentity(name: string, language: string): string {
    if (language !== 'it') return loreKey(name);
    const known = knownLore(normalizeLoreName(loreKey(name)));
    return ((known && getLoreNameIt(known)) ?? loreKey(name)).toLowerCase();
}

/** The same Lore for who reads the window in `language`, however the two names are written */
export const isSameLore = (a: string, b: string, language: string): boolean => loreIdentity(a, language) === loreIdentity(b, language);

const isLoreRow = (skill: { name: string }) => /\blore$/i.test(skill.name);
const canRise = (lore: SkillBeforeIncrease, level: number) => getIncreasableSkills([lore], level).some(s => s.name === lore.name);

/** The character's own row for a Lore: the one of that name first, then the one the player reads as the same */
function findOwnedLore(name: string, ranksBefore: SkillBeforeIncrease[], language: string): SkillBeforeIncrease | undefined {
    const lores = ranksBefore.filter(isLoreRow);
    return lores.find(s => loreKey(s.name) === loreKey(name)) ?? lores.find(s => isSameLore(s.name, name, language));
}

/**
 * What a Lore already picked in the open window means with the ranks of now: its source can come or go in the meantime (another
 * device). The app's name is not read again as a written text. Undefined for another skill or a Lore that cannot rise.
 */
export function getPickedLoreIncrease(name: string, ranksBefore: SkillBeforeIncrease[], level: number, language: string): LoreIncrease | undefined {
    if (!isLoreRow({ name })) return undefined;
    const owned = findOwnedLore(name, ranksBefore, language);
    if (owned) return canRise(owned, level) ? { name: owned.name, isNew: false } : undefined;
    return isFixedRankLoreName(name) ? undefined : { name, isNew: true };
}

/** The Lore a written name means for the increase of `level`, from the ranks just before it */
export function getLoreIncrease(text: string, ranksBefore: SkillBeforeIncrease[], level: number, language: string): LoreIncrease | RefusedLore {
    const name = readLoreName(text, language);
    if (!name) return { refused: 'notALore' };
    const owned = findOwnedLore(name, ranksBefore, language);
    // A background can train Folktales Lore without its feat: then it rises as any other (fixedRankLores)
    if (owned ? owned.fixedRank : isFixedRankLoreName(name)) return { refused: 'fixedRank' };
    if (!owned) return { name, isNew: true };
    return canRise(owned, level) ? { name: owned.name, isNew: false } : { refused: 'maxRank' };
}

/**
 * The Lore the saved increase of a slot raises or trains, as the recalculation reads it (the spelling may differ from the row's);
 * undefined when it is another skill, or has no effect
 */
export function getSavedLoreIncrease(saved: string | null, ranksBefore: SkillBeforeIncrease[], level: number): LoreIncrease | undefined {
    const lore = saved ? savedSkillName(saved) : '';
    if (!/^lore:|\slore$/i.test(lore)) return undefined;
    const owned = ranksBefore.find(s => isLoreRow(s) && loreKey(s.name) === loreKey(lore));
    if (owned) return canRise(owned, level) ? { name: owned.name, isNew: false } : undefined;
    // The recalculation creates a Lore only from a name that ends in «Lore»
    if (!/\slore$/i.test(lore) || isFixedRankLoreName(lore)) return undefined;
    const name = readLoreName(lore, 'en');
    return name ? { name, isNew: true } : undefined;
}

/**
 * The known Lores the character does not have before the increase, without the ones only their feat gives and the ones already `shown`.
 * In Italian one row for each label: Cave and Cavern are both «Caverne»
 */
export function getNewLoreNames(ranksBefore: SkillBeforeIncrease[], language: string, shown: string[] = []): string[] {
    const owned = new Set([...ranksBefore.filter(isLoreRow).map(s => s.name), ...shown].map(name => loreIdentity(name, language)));
    // «Any One Lore» («una a scelta») is the placeholder of a background, not a subject
    const names = getKnownLoreNames().filter(name => name !== 'Any One Lore' && !isFixedRankLoreName(name) && !owned.has(loreIdentity(name, language)));
    if (language !== 'it') return names;
    const byLabel = new Map<string, string>();
    for (const name of names) {
        const label = loreIdentity(name, language);
        // Of two, the one the written label means
        if (!byLabel.has(label) || readLoreName(label, language) === name) byLabel.set(label, name);
    }
    return [...byLabel.values()];
}

/** Rows of the window for Lores the character does not have */
export const newLoreRows = (names: string[]): ReturnType<typeof getIncreasableSkills> => names.map(name => loreSkill(name, 'int'));
