// Shared by class companions and minionStates without pulling effectActivation into animalCompanion.
import type { Character, MinionState } from '../types/character';
import { endWoundedAtFullHP, restoreHitPoints } from './conditionModifiers';

const isEmpty = (state: MinionState): boolean => !state.effects?.length && !state.conditions?.length && !state.ticks?.length;

/** The character with `state` for this minion; an empty state removes the entry, and the last entry removes the field */
export function withMinionState(character: Character, minionId: string, state: MinionState): Character {
    const states = { ...(character.minionStates ?? {}) };
    if (isEmpty(state)) delete states[minionId];
    else {
        states[minionId] = {
            ...(state.effects?.length ? { effects: state.effects } : {}),
            ...(state.conditions?.length ? { conditions: state.conditions } : {}),
            ...(state.ticks?.length ? { ticks: state.ticks } : {}),
        };
    }
    if (Object.keys(states).length > 0) return { ...character, minionStates: states };
    const { minionStates: _removed, ...others } = character;
    return others;
}

/** Healing changes the minion's own conditions. Only a rest ending at full HP also clears Wounded. */
export function healedMinionConditions(character: Character, id: string, before: number, hp: { current: number; max: number }, resting: boolean): Partial<Character> {
    const state = character.minionStates?.[id];
    if (!state?.conditions?.length) return {};
    const restored = restoreHitPoints(state.conditions, before, hp.current, undefined, { naturalHealing: resting });
    const conditions = resting ? endWoundedAtFullHP(restored, hp) : restored;
    if (conditions === state.conditions) return {};
    return { minionStates: withMinionState(character, id, { ...state, conditions }).minionStates };
}
