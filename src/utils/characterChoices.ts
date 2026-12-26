/**
 * Pure logic behind the "choice" UIs of the sheet (Fighter weapon group, Monk Path to Perfection, Psychic subconscious
 * mind, free languages, background / heritage skill, Automatic Bonus Progression skill potency).
 * Each choice is stored in an existing/optional Character field and consumed by characterRecalculator.
 * Nothing here deletes data: choices made for levels above the current one are simply ignored by the calculators.
 */

import type { Character } from '../types/character';
import { LANGUAGE_NAMES_BY_ENGLISH_IT, languageNamesByRarity, languageSlug } from '../data/languages';
import { getClassNameById } from '../data/classMetadata';
import { skills } from '../data/skills';
import { savedSkillName } from './loreNames';

export type SaveName = 'fortitude' | 'reflex' | 'will';
export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

// ---------------------------------------------------------------------------
// Weapon groups (Fighter Weapon Mastery L5 / Weapon Legend L13)
// ---------------------------------------------------------------------------

export const WEAPON_GROUP_NAMES_IT: Record<string, string> = {
    axe: 'Asce', bomb: 'Bombe', bow: 'Archi', brawling: 'Rissa', club: 'Randelli', crossbow: 'Balestre', dart: 'Dardi',
    firearm: 'Armi da Fuoco', flail: 'Mazzafrusti', hammer: 'Martelli', knife: 'Coltelli', pick: 'Picconi',
    polearm: 'Armi in Asta', shield: 'Scudi', sling: 'Fionde', spear: 'Lance', sword: 'Spade',
};

/** Distinct weapon groups of a weapon list (skips weapons without a real group), sorted. */
export function listWeaponGroups(weapons: Array<{ group?: string | null }>): string[] {
    const set = new Set<string>();
    for (const w of weapons) {
        const g = (w.group || '').trim().toLowerCase();
        if (g && g !== 'other') set.add(g);
    }
    return Array.from(set).sort();
}

export function weaponGroupLabel(group: string, language: 'en' | 'it'): string {
    const cap = group.charAt(0).toUpperCase() + group.slice(1);
    return language === 'it' ? (WEAPON_GROUP_NAMES_IT[group] ?? cap) : cap;
}

/** Legend group defaults to the mastery group when unset (see classProficiency). */
export function effectiveLegendGroup(character: Pick<Character, 'fighterWeaponGroup' | 'fighterWeaponLegendGroup'>): string | undefined {
    return character.fighterWeaponLegendGroup || character.fighterWeaponGroup;
}

// ---------------------------------------------------------------------------
// Monk Path to Perfection (L7, L11, L15)
// ---------------------------------------------------------------------------

export const MONK_PATH_LEVELS = [7, 11, 15] as const;
export const SAVE_NAMES: SaveName[] = ['fortitude', 'reflex', 'will'];

/**
 * Sets the Path to Perfection choice for a level (7, 11 or 15), keeping the array consistent:
 * - 7 and 11 are any save (the second one should differ: master in two different saves)
 * - 15 must be one of the first two; if the first/second change and the third is no longer valid it is re-pointed
 *   to the first choice (nothing is deleted).
 * `current` may be shorter than 3; missing entries are filled from `defaults`.
 */
export function setMonkPathChoice(
    current: SaveName[] | undefined,
    level: 7 | 11 | 15,
    save: SaveName,
    defaults: SaveName[] = ['will', 'fortitude', 'will']
): SaveName[] {
    const next: SaveName[] = [0, 1, 2].map(i => (current && current[i]) || defaults[i]);
    const idx = level === 7 ? 0 : level === 11 ? 1 : 2;
    next[idx] = save;
    if (idx === 0 && next[1] === next[0]) next[1] = SAVE_NAMES.find(s => s !== next[0])!;
    if (idx === 1 && next[0] === next[1]) next[0] = SAVE_NAMES.find(s => s !== next[1])!;
    if (idx < 2 && next[2] !== next[0] && next[2] !== next[1]) next[2] = next[0];
    return next;
}

/** Saves allowed for a Path to Perfection level. */
export function monkPathOptions(choices: SaveName[] | undefined, level: 7 | 11 | 15, defaults: SaveName[] = ['will', 'fortitude', 'will']): SaveName[] {
    if (level === 15) {
        const c = [0, 1].map(i => (choices && choices[i]) || defaults[i]);
        return Array.from(new Set(c));
    }
    if (level === 11) {
        const first = (choices && choices[0]) || defaults[0];
        // Second path: a different save from the first (a save can only be raised to master once)
        return SAVE_NAMES.filter(s => s !== first);
    }
    return [...SAVE_NAMES];
}

// ---------------------------------------------------------------------------
// Psychic subconscious mind (Dark Archive Remastered)
// ---------------------------------------------------------------------------

export interface PsychicSubconsciousMind {
    id: string; // slug
    foundryId: string; // class feature _id
    name: string;
    nameIt: string;
    keyAbility: AbilityKey;
}

export const PSYCHIC_SUBCONSCIOUS_MINDS: PsychicSubconsciousMind[] = [
    { id: 'emotional-acceptance', foundryId: 'PNihL10QAB1sYSRn', name: 'Emotional Acceptance', nameIt: 'Accettazione Emotiva', keyAbility: 'cha' },
    { id: 'gathered-lore', foundryId: '0UKDEtZ7ffTEsqCK', name: 'Gathered Lore', nameIt: 'Sapere Accumulato', keyAbility: 'int' },
    { id: 'precise-discipline', foundryId: 'Qrhw4SILfT8YNQgB', name: 'Precise Discipline', nameIt: 'Disciplina Precisa', keyAbility: 'int' },
    { id: 'wandering-reverie', foundryId: 'EMErBnhrgUHEKAsZ', name: 'Wandering Reverie', nameIt: 'Fantasticheria Vagante', keyAbility: 'cha' },
];

export function getPsychicSubconsciousMind(character: Pick<Character, 'psychicSubconsciousMind'>): PsychicSubconsciousMind | undefined {
    const id = character.psychicSubconsciousMind;
    if (!id) return undefined;
    return PSYCHIC_SUBCONSCIOUS_MINDS.find(m => m.id === id || m.foundryId === id);
}

/** Key attribute dictated by the chosen subconscious mind (undefined until one is chosen). */
export function getPsychicKeyAbility(character: Pick<Character, 'psychicSubconsciousMind'>): AbilityKey | undefined {
    return getPsychicSubconsciousMind(character)?.keyAbility;
}

/**
 * The mind's key attribute only when `classId` is the Psychic. The mind is a top-level field: with Dual Class it belongs to the
 * Psychic, whichever of the two classes it is, and must not reach the other class (its spellcasting block, its class DC).
 * The second class's projection (secondaryClassView) carries the second class as `classId`, so the same check serves both.
 */
export function getPsychicClassKeyAbility(character: Pick<Character, 'classId' | 'psychicSubconsciousMind'>): AbilityKey | undefined {
    return character.classId && getClassNameById(character.classId) === 'Psychic' ? getPsychicKeyAbility(character) : undefined;
}

/** Psychic: spellcasting key attribute (spell attack/DC) follows the chosen subconscious mind. No mind, or another class => unchanged. */
export function applyPsychicMindKeyAbility<T extends Pick<Character, 'classId' | 'psychicSubconsciousMind' | 'spellcasting'>>(character: T): T {
    const mindKey = getPsychicClassKeyAbility(character);
    if (mindKey && character.spellcasting && character.spellcasting.keyAbility !== mindKey) {
        return { ...character, spellcasting: { ...character.spellcasting, keyAbility: mindKey } };
    }
    return character;
}

// ---------------------------------------------------------------------------
// Languages
// ---------------------------------------------------------------------------

export const COMMON_LANGUAGES = languageNamesByRarity('common');
/** Player Core uncommon languages first, then the regional ones (Iruxi, Hallit, Vanara, ...). */
export const UNCOMMON_LANGUAGES = languageNamesByRarity('uncommon');
/** Rare and secret languages are listed too: the GM decides whether a character may take them. */
export const RARE_LANGUAGES = languageNamesByRarity('rare');
export const SECRET_LANGUAGES = languageNamesByRarity('secret');

/** Italian names keyed by the stored English language name (see src/data/languages.ts). */
export const LANGUAGE_NAMES_IT: Record<string, string> = LANGUAGE_NAMES_BY_ENGLISH_IT;

/** Languages not already known (case-insensitive) that can still be chosen for a free slot; keeps `keep` if it is the slot's own value. */
export function availableLanguages(known: string[], keep?: string): string[] {
    const knownSlugs = new Set(known.map(languageSlug));
    const keepSlug = keep ? languageSlug(keep) : undefined;
    return [...COMMON_LANGUAGES, ...UNCOMMON_LANGUAGES, ...RARE_LANGUAGES, ...SECRET_LANGUAGES].filter(
        l => !knownSlugs.has(languageSlug(l)) || languageSlug(l) === keepSlug
    );
}

/** Replace the language chosen in slot `index` (empty string removes it); the list never contains duplicates or blanks. */
export function setChosenLanguage(chosen: string[] | undefined, index: number, language: string): string[] {
    const next = [...(chosen || [])];
    while (next.length <= index) next.push('');
    next[index] = language;
    const seen = new Set<string>();
    return next.filter(l => {
        if (!l) return false;
        const k = languageSlug(l);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
    });
}

// ---------------------------------------------------------------------------
// Automatic Bonus Progression: skill potency (GM Core)
// ---------------------------------------------------------------------------

/**
 * Levels at which the player makes a skill potency choice, and what each choice does:
 *  3: new skill +1 | 6: new skill +1 | 9: one of the two raised to +2
 * 13: the remaining +1 skill rises to +2 automatically, new skill +1
 * 15: the lone +1 skill rises to +2 automatically, new skill +1
 * 17: one +2 skill rises to +3, new skill +1
 * 20: one +2 -> +3, one +1 -> +2, new skill +1
 */
export type AbpSlotKind = 'new' | 'to2' | 'to3' | 'to2from1';
export const ABP_SKILL_SLOTS: Record<number, AbpSlotKind[]> = {
    3: ['new'],
    6: ['new'],
    9: ['to2'],
    13: ['new'],
    15: ['new'],
    17: ['to3', 'new'],
    20: ['to3', 'to2from1', 'new'],
};
export const ABP_SKILL_LEVELS = Object.keys(ABP_SKILL_SLOTS).map(Number).sort((a, b) => a - b);

// The generic Lore category is not a selectable skill.
const ABP_SKILL_IDS = skills.filter(s => s.id !== 'lore').map(s => s.id);
const isSpecificLore = (id: string) => id !== 'lore' && /\blore$/.test(id);

/** Skill id of a saved pick; a Lore saved with the name its row had before («lore: warfare lore») is the row of today */
export function savedAbpSkillId(saved: string | undefined): string {
    const id = (saved || '').toLowerCase();
    return isSpecificLore(id) ? savedSkillName(id).toLowerCase() : id;
}

/** Standalone progressions only have the saved names. On a sheet these must also match an actual Lore row. */
export function savedAbpLoreIds(choices: Record<number, string[]> | undefined): Set<string> {
    const ids = new Set<string>();
    for (const level of ABP_SKILL_LEVELS) {
        ABP_SKILL_SLOTS[level].forEach((_, i) => {
            const id = savedAbpSkillId(choices?.[level]?.[i]);
            if (id && isSpecificLore(id)) ids.add(id);
        });
    }
    return ids;
}

const progressionSkillIds = (choices: Record<number, string[]> | undefined) => [...ABP_SKILL_IDS, ...savedAbpLoreIds(choices)];

// Each slot increases a skill by one step, starting from exactly this bonus.
const ABP_REQUIRED_BONUS: Record<AbpSlotKind, number> = { new: 0, to2: 1, to3: 2, to2from1: 1 };

function canApplyAbpPick(kind: AbpSlotKind, skill: string, bonus: Record<string, number>, allSkillIds: string[]): boolean {
    return (ABP_SKILL_IDS.includes(skill) || isSpecificLore(skill))
        && allSkillIds.includes(skill) && (bonus[skill] ?? 0) === ABP_REQUIRED_BONUS[kind];
}

/** Skill potency bonuses (skill id -> +1..+3) that apply at `level` for the stored choices. Invalid picks are ignored. */
export function computeAbpSkillPotency(
    level: number, choices: Record<number, string[]> | undefined, allSkillIds = progressionSkillIds(choices)
): Record<string, number> {
    const bonus: Record<string, number> = {};
    const promoteLone1 = () => {
        const ones = Object.keys(bonus).filter(k => bonus[k] === 1);
        if (ones.length === 1) bonus[ones[0]] = 2;
    };
    for (const lvl of ABP_SKILL_LEVELS) {
        if (lvl > level) break;
        const picks = (choices?.[lvl] || []).map(savedAbpSkillId);
        if (lvl === 13 || lvl === 15) promoteLone1();
        ABP_SKILL_SLOTS[lvl].forEach((kind, i) => {
            const skill = picks[i];
            if (skill && canApplyAbpPick(kind, skill, bonus, allSkillIds)) bonus[skill] = ABP_REQUIRED_BONUS[kind] + 1;
        });
    }
    return bonus;
}

/**
 * Skills that can be picked for slot `slotIndex` at ABP level `level`, given the choices made at earlier levels
 * and earlier slots of the same level.
 */
export function abpSkillSlotOptions(
    level: number,
    slotIndex: number,
    choices: Record<number, string[]> | undefined,
    allSkillIds = progressionSkillIds(choices)
): string[] {
    const kind = ABP_SKILL_SLOTS[level]?.[slotIndex];
    if (!kind) return [];
    // state right before this slot: previous levels fully applied, same level's earlier slots applied
    const partial: Record<number, string[]> = { ...(choices || {}), [level]: (choices?.[level] || []).slice(0, slotIndex) };
    const prev = computeAbpSkillPotency(level, partial, allSkillIds);
    const candidates = kind === 'new' ? allSkillIds : Object.keys(prev);
    return candidates.filter(s => canApplyAbpPick(kind, s, prev, allSkillIds));
}

/** Replace a single ABP pick, keeping all other levels' picks (builder-mode invariant: nothing is cleared). */
export function setAbpSkillChoice(
    choices: Record<number, string[]> | undefined,
    level: number,
    slotIndex: number,
    skill: string
): Record<number, string[]> {
    const next: Record<number, string[]> = { ...(choices || {}) };
    const picks = [...(next[level] || [])];
    while (picks.length <= slotIndex) picks.push('');
    picks[slotIndex] = skill;
    next[level] = picks;
    return next;
}

// ---------------------------------------------------------------------------
// Background skill choice
// ---------------------------------------------------------------------------

/** The skill a background trains from a ChoiceSet, or undefined if the choice is missing/invalid. */
export function resolveBackgroundSkillChoice(choices: string[] | undefined, chosen: string | undefined): string | undefined {
    if (!choices || choices.length === 0 || !chosen) return undefined;
    const c = chosen.toLowerCase();
    return choices.some(o => o.toLowerCase() === c) ? c : undefined;
}
