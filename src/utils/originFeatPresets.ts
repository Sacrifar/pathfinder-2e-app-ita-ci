/**
 * The fixed pick of a feat a heritage or a background grants («you gain the Assurance (Thievery) skill feat»): the `preselectChoices`
 * of the GrantItem. Feats granted by other feats already read it (featSelection.ts); the ones of an origin come from three places
 * (the GrantItem rules, the skill picker of the background, the background's own fixed feats), so one reader works on the sheet's
 * entries. The recalculation writes the pick on the entry and the plan does not ask for it.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getBackgrounds, getFeatById, getHeritageById } from '../data/pf2e-loader';
import { resolveSelectionRef } from './ruleValues';
import { storedChoiceSelections } from './activeRules';
import { parseFeatChoices } from './featChoiceParsing';
import { BACKGROUND_SKILL_GRANT_PREFIX } from './backgroundSkillFeat';
import { isBackgroundOwnEntry } from './backgroundItemFeats';
import { BACKGROUND_GRANT_PREFIX, HERITAGE_GRANT_PREFIX, resolveGrantedFeat } from './originGrants';

export interface OriginFeatPreset {
    /** Choice flags of the granted feat that the origin fixes: the plan never asks for them, even before the value is known */
    flags: string[];
    /** Their values; a value that depends on a pick not made yet («the chosen skill») is absent */
    values: Record<string, string>;
}

const NONE: OriginFeatPreset = { flags: [], values: {} };

/** The rules of the origin that gave `entry` and the picks they read; undefined for a feat the player took */
function grantingOrigin(character: Character, entry: CharacterFeat): { name: string; rules: unknown; picks: Record<string, string> | undefined; skill: string | undefined } | undefined {
    const tag = entry.grantedBy ?? '';
    if (tag.startsWith(HERITAGE_GRANT_PREFIX)) {
        const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
        return heritage && { name: heritage.name, rules: heritage.rules, picks: character.heritageChoices, skill: character.heritageSkillChoice };
    }
    const background = character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId) : undefined;
    if (!background) return undefined;
    const fromBackground = tag.startsWith(BACKGROUND_GRANT_PREFIX) || tag.startsWith(BACKGROUND_SKILL_GRANT_PREFIX)
        // the background's own fixed feats are bonus entries without a tag
        || isBackgroundOwnEntry(background.id, entry);
    return fromBackground ? { name: background.name, rules: background.rules, picks: character.backgroundChoices, skill: character.backgroundSkillChoice } : undefined;
}

export function getOriginFeatPreset(character: Character, entry: CharacterFeat): OriginFeatPreset {
    const origin = grantingOrigin(character, entry);
    if (origin?.name === 'Returned' && !entry.customBackgroundGrant && !entry.grantedBy && getFeatById(entry.featId)?.id === 'additional-lore') {
        return { flags: ['lore'], values: { lore: 'Boneyard Lore' } };
    }
    const rules = Array.isArray(origin?.rules) ? origin.rules as Array<Record<string, unknown>> : [];
    const presetRules = rules.filter(r => r.key === 'GrantItem' && !!r.preselectChoices);
    if (!origin || presetRules.length === 0) return NONE;
    const feat = getFeatById(entry.featId);
    if (!feat) return NONE;
    const selections: Record<string, unknown> = { ...storedChoiceSelections(rules, origin.picks, origin.name).selections, ...(origin.skill ? { skill: origin.skill } : {}) };
    // only the choices the granted feat really has: the Conservator's preset also travels to Quick Repair, which asks nothing
    const asked = new Set(parseFeatChoices(feat).map(c => c.flag));
    const out: OriginFeatPreset = { flags: [], values: {} };
    for (const rule of presetRules) {
        const uuid = resolveSelectionRef(rule.uuid, selections);
        if (typeof uuid !== 'string' || resolveGrantedFeat(uuid)?.id !== feat.id) continue;
        for (const [flag, raw] of Object.entries(rule.preselectChoices as Record<string, string>)) {
            if (!asked.has(flag)) continue;
            out.flags.push(flag);
            const value = resolveSelectionRef(raw, selections);
            if (typeof value === 'string' && value && !value.includes('{')) out.values[flag] = value;
        }
    }
    return out;
}

/**
 * Writes the fixed picks on the granted entries (a sheet saved with another skill goes back to the rule's one).
 * Pure: returns the same object when nothing changes.
 */
export function ensureOriginFeatPresets(character: Character): Character {
    let changed = false;
    // feats-grezzo: scrive la scelta fissa sulle voci concesse, a qualsiasi livello (riscrive la lista)
    const feats = (character.feats || []).map(entry => {
        const { values } = getOriginFeatPreset(character, entry);
        if (Object.keys(values).length === 0) return entry;
        const choiceMap: Record<string, string> = { ...entry.choiceMap, ...values };
        if (values.lore) {
            for (const key of Object.keys(choiceMap)) if (/_lore(_\d+)?$/.test(key)) choiceMap[key] = values.lore;
        }
        const choices = parseFeatChoices(getFeatById(entry.featId)!).map((c, i) => choiceMap[c.flag] ?? entry.choices?.[i] ?? '');
        if (JSON.stringify([entry.choices, entry.choiceMap]) === JSON.stringify([choices, choiceMap])) return entry;
        changed = true;
        return { ...entry, choices, choiceMap };
    });
    return changed ? { ...character, feats } : character;
}
