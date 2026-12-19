/**
 * The choices of `CharacterChoiceModal` as pure functions: the slots of each kind, the values each one offers and what
 * confirming stores. The window adds titles and labels; the certification bench uses the raw values.
 */
import { backgrounds, skills as allSkills } from '../data';
import { DEFAULT_MONK_PATH_TO_PERFECTION } from '../data/classProgressions';
import { getWeapons } from '../data/pf2e-loader';
import {
    ABP_SKILL_SLOTS, PSYCHIC_SUBCONSCIOUS_MINDS, SaveName, abpSkillSlotOptions, availableLanguages, effectiveLegendGroup,
    getPsychicSubconsciousMind, listWeaponGroups, monkPathOptions, setAbpSkillChoice, setMonkPathChoice,
} from './characterChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getOriginChoices, visibleOriginChoices, type OriginChoice } from './originGrants';
import { withPsychicMindBoost } from './psychicKeyBoost';
import { getLanguageChoices } from './recalcMovementSenses';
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

/** The slots of the window. ABP slots offer nothing here: their values depend on the picks (`narrowChoiceOptions`) */
export function getChoiceSlots(character: Character, kind: CharacterChoiceKind, level?: number): ChoiceSlot[] {
    // Every list is a copy: whoever changes one does not change the data or the next call
    const one = (value: string | undefined, options: string[]): ChoiceSlot[] => [{ key: 's0', value: value || '', options: [...options] }];
    const weaponGroups = () => listWeaponGroups(getWeapons());

    switch (kind) {
        case 'fighterWeaponGroup':
            return one(character.fighterWeaponGroup, weaponGroups());
        case 'fighterWarriorOfLegend':
            return one(character.fighterWarriorOfLegend || 'none', WARRIOR_OF_LEGEND);
        case 'fighterWeaponLegend':
            return one(effectiveLegendGroup(character), weaponGroups());
        case 'monkPath': {
            const lv = monkLevel(level);
            const current = character.monkPathToPerfection?.length ? character.monkPathToPerfection : DEFAULT_MONK_PATH_TO_PERFECTION;
            return one(current[lv === 7 ? 0 : lv === 11 ? 1 : 2], monkPathOptions(current, lv));
        }
        case 'psychicSubconscious':
            return one(getPsychicSubconsciousMind(character)?.id, PSYCHIC_SUBCONSCIOUS_MINDS.map(m => m.id));
        case 'languages': {
            const { chosenLanguages: chosen, fixedLanguages: fixed, totalSlots } = getLanguageChoices(character);
            return Array.from({ length: totalSlots }, (_, i) => ({
                key: `lang${i}`, value: chosen[i] || '', options: [...availableLanguages(fixed, chosen[i])],
            }));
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
        case 'abpSkill': {
            const lv = level ?? 3;
            return (ABP_SKILL_SLOTS[lv] || []).map((_, i) => ({ key: `abp${i}`, value: character.abpSkillChoices?.[lv]?.[i] || '', options: [] }));
        }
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
        const others = values.filter((_, j) => j !== index).filter(Boolean);
        return options.filter(o => !others.some(x => x.toLowerCase() === o.toLowerCase()));
    }
    if (kind === 'abpSkill') {
        const lv = level ?? 3;
        const local = { ...(character.abpSkillChoices || {}), [lv]: values };
        const ids = abpSkillSlotOptions(lv, index, local, allSkills.filter(s => s.id !== 'lore').map(s => s.id));
        return values[index] && !ids.includes(values[index]) ? [...ids, values[index]] : [...ids];
    }
    return [...options];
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
    let patch: Partial<Character> = {};
    switch (kind) {
        case 'fighterWeaponGroup': patch = { fighterWeaponGroup: values[0] || undefined }; break;
        case 'fighterWarriorOfLegend': patch = { fighterWarriorOfLegend: values[0] === 'bludgeoning' || values[0] === 'piercing' || values[0] === 'slashing' ? values[0] : undefined }; break;
        case 'fighterWeaponLegend': patch = { fighterWeaponLegendGroup: values[0] || undefined }; break;
        case 'monkPath':
            patch = { monkPathToPerfection: setMonkPathChoice(character.monkPathToPerfection, monkLevel(level), values[0] as SaveName, DEFAULT_MONK_PATH_TO_PERFECTION) };
            break;
        case 'psychicSubconscious':
            // The mind dictates the key attribute: the class boost follows it (still editable in the Ability Boosts modal)
            patch = { psychicSubconsciousMind: values[0] || undefined, abilityBoosts: withPsychicMindBoost(character, values[0] || undefined) };
            break;
        case 'languages': {
            const { fixedLanguages } = getLanguageChoices(character);
            const chosen = (character.chosenLanguages || []).filter(l => l && !fixedLanguages.some(k => k.toLowerCase() === l.toLowerCase()));
            // Preserve choices beyond the currently active slots when the level/Intelligence drops.
            patch = { chosenLanguages: values.filter(Boolean).concat(chosen.slice(values.length)) };
            break;
        }
        case 'backgroundSkill': patch = { backgroundSkillChoice: values[0] || undefined }; break;
        case 'heritageChoices':
        case 'backgroundChoices': {
            const keys = originChoicesOf(kind, character).choices.map(c => c.flag);
            const visible = getVisibleChoiceFlags(character, kind, keys, values);
            const map: Record<string, string> = {};
            keys.forEach((key, i) => { if (values[i] && visible?.has(key)) map[key] = values[i]; });
            const stored = Object.keys(map).length > 0 ? map : undefined;
            patch = kind === 'heritageChoices' ? { heritageChoices: stored } : { backgroundChoices: stored };
            break;
        }
        case 'abpSkill': {
            let choices = character.abpSkillChoices;
            values.forEach((v, i) => { choices = setAbpSkillChoice(choices, level ?? 3, i, v); });
            patch = { abpSkillChoices: choices };
            break;
        }
    }
    return recalculateCharacter({ ...character, ...patch });
}
