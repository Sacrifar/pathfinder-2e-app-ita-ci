import type { Buff, Character } from '../types';
import { resetSpellSlotUsage } from './spellcastingInitializer';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatById } from '../data/pf2e-loader';
import { parseFeatChoices } from './featChoices';
import { isInactiveSecondClassGrant } from './featSlotUsage';
import { appliedCustomBuffIdOfBuff, removeAppliedCustomBuff, setAppliedBuffDuration } from './customBuffLibrary';

export type CustomBuffChange = 'toggle' | 'remove' | 'duration';

/** Paused custom buffs stay in the saved character, outside the active modifier list. */
export function updateCustomBuff(character: Character, buff: Buff, action: CustomBuffChange, duration?: number): Character {
    const active = character.buffs.some(entry => entry.id === buff.id);
    const activeBuffs = character.buffs.filter(entry => entry.id !== buff.id);
    const pausedBuffs = (character.pausedBuffs || []).filter(entry => entry.id !== buff.id);
    const updated = duration === undefined || !Number.isFinite(duration)
        ? buff : { ...buff, duration: Math.max(0, Math.trunc(duration)) };
    const applied = appliedCustomBuffIdOfBuff(character, buff);
    if (applied && action === 'remove') return removeAppliedCustomBuff(character, applied);
    if (applied && action === 'duration' && updated.duration !== undefined) {
        character = setAppliedBuffDuration(character, applied, updated.duration);
        if (!updated.duration) return character;
    }
    if (action !== 'remove') {
        const target = action === 'toggle'
            ? (active ? pausedBuffs : activeBuffs)
            : (active ? activeBuffs : pausedBuffs);
        // A duration edit keeps the buff where it was; only a toggle moves it to the other list.
        const previous = action === 'toggle' ? -1 : (active ? character.buffs : character.pausedBuffs || []).findIndex(entry => entry.id === buff.id);
        if (previous >= 0 && previous <= target.length) target.splice(previous, 0, updated);
        else target.push(updated);
    }
    return { ...character, buffs: activeBuffs, pausedBuffs };
}

/** Restore usage without changing preparation, repertoire, focus points or other daily resources. */
export function restoreSheetSpellSlots(character: Character): Character {
    // Same helper as the desktop rest (`restoreAllSlotUses` via `resetSpellSlotUsage`): the two UIs cannot diverge
    return resetSpellSlotUsage(character);
}
/**
 * Stores the skill picked for a feat's skill ChoiceSet (Assurance) in the existing feat entry, in the same
 * format the feat dialog writes (choices array + choiceMap keyed `{slug}_{flag}_{index}`), then recalculates.
 */
export function setFeatSkillChoice(character: Character, featId: string, level: number, flag: string, skill: string): Character {
    const feat = getFeatById(featId);
    const index = feat ? parseFeatChoices(feat).findIndex(choice => choice.flag === flag) : -1;
    if (!feat || index < 0) return character;
    const target = character.feats.findIndex(entry => entry.featId === featId && entry.level === level && !isInactiveSecondClassGrant(character, entry));
    if (target < 0) return character;
    const entry = character.feats[target];
    const choiceMap = Object.fromEntries(Object.entries(entry.choiceMap || {}).filter(([key]) => key !== flag && !key.endsWith(`_${flag}_${index}`)));
    choiceMap[`${feat.id}_${flag}_${index}`] = skill;
    const choices = [...(entry.choices || [])];
    choices[index] = skill;
    const feats = character.feats.map((feature, position) => position === target ? { ...entry, choices, choiceMap } : feature);
    return recalculateCharacter({ ...character, feats });
}
