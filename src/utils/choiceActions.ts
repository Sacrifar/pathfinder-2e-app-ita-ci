/**
 * The choices of `CharacterChoiceModal` as pure functions: the slots of each kind, the values each one offers and what
 * confirming stores. The window adds titles and labels; the certification bench uses the raw values.
 */
import { backgrounds } from '../data';
import { DEFAULT_MONK_PATH_TO_PERFECTION } from '../data/classProgressions';
import { languageSlug } from '../data/languages';
import { getWeapons } from '../data/pf2e-loader';
import {
    ABP_SKILL_SLOTS, PSYCHIC_SUBCONSCIOUS_MINDS, SaveName, abpSkillSlotOptions, availableLanguages,
    getPsychicSubconsciousMind, listWeaponGroups, monkPathOptions, savedAbpSkillId, setAbpSkillChoice, setMonkPathChoice,
} from './characterChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getAbpSkills } from './sheetSkillDefinitions';
import { getFighterWeaponGroups } from './fighterWarriorOfLegend';
import { getOriginChoices, visibleOriginChoices, type OriginChoice } from './originGrants';
import { chooseLanguages } from './chosenLanguages';
import { getLanguageChoices, getPlannedLanguageChoices } from './recalcMovementSenses';
import type { Character } from '../types/character';

export type CharacterChoiceKind =
    | 'fighterWeaponGroup'
    | 'fighterWeaponLegend'
    | 'fighterWarriorOfLegend'
    | 'monkPath'
    | 'psychicSubconscious'
    | 'languages'
    | 'backgroundSkill'
    | 'heritageChoices'
    | 'backgroundChoices'
    | 'abpSkill';

/** `key` is stable per slot (heritage/background ChoiceSets: the flag); `value` is what the sheet has now */
export interface ChoiceSlot { key: string; value: string; options: string[] }

const isOriginKind = (kind: CharacterChoiceKind): kind is 'heritageChoices' | 'backgroundChoices' =>
    kind === 'heritageChoices' || kind === 'backgroundChoices';

export function originChoicesOf(kind: 'heritageChoices' | 'backgroundChoices', character: Character): { choices: OriginChoice[]; stored: Record<string, string> } {
    // Everything returned is a copy: `stored` never changes the sheet (the picks are saved only through applyCharacterChoice) and
    // the choices (options, predicate: JSON rules of the loader) never change the shared game data
    const copy = (choices: OriginChoice[]): OriginChoice[] => choices.map(c => ({
        ...c, options: c.options.map(o => ({ ...o })), predicate: c.predicate === undefined ? undefined : structuredClone(c.predicate),
    }));
    return kind === 'heritageChoices'
        ? { choices: copy(getOriginChoices('heritage', character.heritageId)), stored: { ...character.heritageChoices } }
        : { choices: copy(getOriginChoices('background', character.backgroundId)), stored: { ...character.backgroundChoices } };
}

const monkLevel = (level: number | undefined) => (level === 11 || level === 15 ? level : 7) as 7 | 11 | 15;
const WARRIOR_OF_LEGEND = ['none', 'bludgeoning', 'piercing', 'slashing'];

export function isFixedFighterWeaponChoice(character: Character, kind: CharacterChoiceKind): boolean {
    return (kind === 'fighterWeaponGroup' || kind === 'fighterWeaponLegend') && getFighterWeaponGroups(character).fixed;
}

/** The slots of the window with the currently applicable picks. */
export function getChoiceSlots(character: Character, kind: CharacterChoiceKind, level?: number): ChoiceSlot[] {
    // Every list is a copy: whoever changes one does not change the data or the next call
    const one = (value: string | undefined, options: string[]): ChoiceSlot[] => [{ key: 's0', value: value || '', options: [...options] }];

    switch (kind) {
        case 'fighterWeaponGroup':
        case 'fighterWeaponLegend': {
            const groups = getFighterWeaponGroups(character);
            return groups.fixed ? [] : one(groups[kind][0], listWeaponGroups(getWeapons()));
        }
        case 'fighterWarriorOfLegend':
            return one(character.fighterWarriorOfLegend || 'none', WARRIOR_OF_LEGEND);
        case 'monkPath': {
            const lv = monkLevel(level);
            const current = character.monkPathToPerfection?.length ? character.monkPathToPerfection : DEFAULT_MONK_PATH_TO_PERFECTION;
            return one(current[lv === 7 ? 0 : lv === 11 ? 1 : 2], monkPathOptions(current, lv));
        }
        case 'psychicSubconscious':
            return one(getPsychicSubconsciousMind(character)?.id, PSYCHIC_SUBCONSCIOUS_MINDS.map(m => m.id));
        case 'languages': {
            const { languageSlots, fixedLanguages } = getPlannedLanguageChoices(character, level);
            return languageSlots.map((value, i) => ({ key: `lang${i}`, value, options: [...availableLanguages(fixedLanguages, value)] }));
        }
        case 'backgroundSkill': {
            const bg = backgrounds.find((b: { id: string }) => b.id === character.backgroundId) as { skillChoices?: string[] } | undefined;
            return one(character.backgroundSkillChoice, bg?.skillChoices || []);
        }
        case 'heritageChoices':
        case 'backgroundChoices': {
            const { choices, stored } = originChoicesOf(kind, character);
            return choices.map(c => ({ key: c.flag, value: stored[c.flag] || '', options: c.options.map(o => o.value) }));
        }
        case 'abpSkill': return getAbpSkillSlots(character, level);
    }
}

/**
 * The values slot `index` offers with the picks made so far (`values`, one per slot): languages picked in other slots are
 * left out, ABP slots depend on the earlier ones. `options` is the list of the slot (from `getChoiceSlots`).
 */
export function narrowChoiceOptions(
    character: Character, kind: CharacterChoiceKind, level: number | undefined,
    values: string[], index: number, options: string[],
): string[] {
    if (kind === 'languages') {
        const others = new Set(values.filter((v, j) => v && j !== index).map(languageSlug));
        return options.filter(o => !others.has(languageSlug(o)));
    }
    if (kind === 'abpSkill') {
        const lv = level ?? 3;
        const local = { ...(character.abpSkillChoices || {}), [lv]: values };
        return abpSkillSlotOptions(lv, index, local, getAbpSkills(character).map(s => s.id));
    }
    return [...options];
}

/** A stale pick leaves a hole at its own index. Never write these holes back to the character. */
export function getAbpSkillSlots(character: Character, level = 3, values = character.abpSkillChoices?.[level] ?? []): ChoiceSlot[] {
    return (ABP_SKILL_SLOTS[level] ?? []).map((_, i) => {
        const options = narrowChoiceOptions(character, 'abpSkill', level, values, i, []);
        const skill = savedAbpSkillId(values[i]);
        return { key: `abp${i}`, value: options.includes(skill) ? skill : '', options };
    });
}

/** Heritage / background ChoiceSets shown with these picks (Magical Experiment); undefined for the other kinds */
export function getVisibleChoiceFlags(character: Character, kind: CharacterChoiceKind, keys: string[], values: string[]): Set<string> | undefined {
    if (!isOriginKind(kind)) return undefined;
    const picks: Record<string, string> = {};
    keys.forEach((key, i) => { if (values[i]) picks[key] = values[i]; });
    return new Set(visibleOriginChoices(originChoicesOf(kind, character).choices, picks).map(c => c.flag));
}

export function canConfirmChoice(kind: CharacterChoiceKind, values: string[], slotIndex?: number): boolean {
    if (slotIndex !== undefined) return !!values[slotIndex];
    return kind === 'languages' || isOriginKind(kind) ? true : values.every(v => !!v);
}

/** The character with the window confirmed with `values` (one per slot), recalculated */
export function applyCharacterChoice(character: Character, kind: CharacterChoiceKind, level: number | undefined, values: string[]): Character {
    if (isFixedFighterWeaponChoice(character, kind)) return character;
    let patch: Partial<Character> = {};
    switch (kind) {
        case 'fighterWeaponGroup': patch = { fighterWeaponGroup: values[0] || undefined }; break;
        case 'fighterWarriorOfLegend': patch = { fighterWarriorOfLegend: values[0] === 'bludgeoning' || values[0] === 'piercing' || values[0] === 'slashing' ? values[0] : undefined }; break;
        case 'fighterWeaponLegend': patch = { fighterWeaponLegendGroup: values[0] || undefined }; break;
        case 'monkPath':
            patch = { monkPathToPerfection: setMonkPathChoice(character.monkPathToPerfection, monkLevel(level), values[0] as SaveName, DEFAULT_MONK_PATH_TO_PERFECTION) };
            break;
        case 'psychicSubconscious':
            patch = { psychicSubconsciousMind: values[0] || undefined };
            break;
        case 'languages': {
            const { fixedLanguages, totalSlots } = getPlannedLanguageChoices(character, level);
            const today = getLanguageChoices(character).fixedLanguages;
            patch = { chosenLanguages: chooseLanguages(character.chosenLanguages, fixedLanguages, totalSlots, values, today) };
            break;
        }
        case 'backgroundSkill': patch = { backgroundSkillChoice: values[0] || undefined }; break;
        case 'heritageChoices':
        case 'backgroundChoices': {
            const keys = originChoicesOf(kind, character).choices.map(c => c.flag);
            const visible = getVisibleChoiceFlags(character, kind, keys, values);
            // The plan keeps other picks in the same field (weapon of Student of Archery, persona trait, second Lore): not this window's to clear
            const map = Object.fromEntries(Object.entries(character[kind] ?? {}).filter(([key, value]) => value && !keys.includes(key)));
            keys.forEach((key, i) => { if (values[i] && visible?.has(key)) map[key] = values[i]; });
            const stored = Object.keys(map).length > 0 ? map : undefined;
            patch = kind === 'heritageChoices' ? { heritageChoices: stored } : { backgroundChoices: stored };
            break;
        }
        case 'abpSkill': {
            let choices = character.abpSkillChoices;
            const lv = level ?? 3;
            getAbpSkillSlots(character, lv, values).forEach(({ value }, i) => {
                if (value && value !== savedAbpSkillId(choices?.[lv]?.[i])) choices = setAbpSkillChoice(choices, lv, i, value);
            });
            if (choices === character.abpSkillChoices) return character;
            patch = { abpSkillChoices: choices };
            break;
        }
    }
    return recalculateCharacter({ ...character, ...patch });
}
