/**
 * Effects and conditions on the minions of a character (`Character.minionStates`). A minion acts in its master's turn (Player Core p. 301),
 * so its durations follow the same steps as the character's (turnEffects.ts): `mapMinionStates` runs a step on a character-shaped view of
 * each minion and writes back its effects and conditions. Nothing here reads or changes the character's own numbers.
 */
import type { ActiveEffect, Character, MinionCondition, MinionState } from '../types/character';
import { dropOrphanedParts } from './effectActivation';

export function getMinionState(character: Pick<Character, 'minionStates'>, minionId: string): MinionState {
    return character.minionStates?.[minionId] ?? {};
}

const isEmpty = (state: MinionState): boolean => !state.effects?.length && !state.conditions?.length && !state.ticks?.length;

/** The character with `state` for this minion; an empty state removes the entry, and the last entry removes the field */
function withMinionState(character: Character, minionId: string, state: MinionState): Character {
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

/**
 * `step` applied to every minion that has something on it. The view it receives is the character with only that minion's effects and
 * conditions (no buffs, no offers to the allies, no temporary HP to expire): only its `activeEffects` and `conditions` are kept.
 * Same object when the step changes nothing.
 */
export function mapMinionStates(character: Character, step: (view: Character, minionId: string) => Character): Character {
    let next = character;
    for (const [minionId, state] of Object.entries(character.minionStates ?? {})) {
        const view: Character = {
            ...character,
            minionStates: undefined,
            activeEffects: state.effects ?? [],
            conditions: state.conditions ?? [],
            buffs: [],
            manualAllyOffers: undefined,
            tempHpFromEffect: undefined,
        };
        const stepped = step(view, minionId);
        if (stepped === view || (stepped.activeEffects === view.activeEffects && stepped.conditions === view.conditions)) continue;
        // The boxes ticked on a card that left go with it: an offer taken back and taken again must not come back ticked
        const kept = new Set((stepped.activeEffects ?? []).map(e => e.id));
        const gone = (state.effects ?? []).filter(e => !kept.has(e.id));
        const ticks = state.ticks?.filter(tick => !gone.some(e => tick.startsWith(`${e.id}|`)));
        next = withMinionState(next, minionId, { ...state, effects: stepped.activeEffects, conditions: stepped.conditions, ticks });
    }
    return next;
}

/** The minion is gone (dismissed, deleted): what was on it goes with it. Same object when it had nothing. */
export function removeMinionState(character: Character, minionId: string): Character {
    return character.minionStates?.[minionId] ? withMinionState(character, minionId, {}) : character;
}

/** Switch a library effect on for the minion; a card of the same effect from the same hand is renewed, not doubled */
export function addMinionEffect(character: Character, minionId: string, effect: ActiveEffect): Character {
    const state = getMinionState(character, minionId);
    // An ally's card never replaces the one put by hand: each leaves on its own
    const others = (state.effects ?? []).filter(e => e.id !== effect.id && !(e.effectId === effect.effectId && !e.fromAlly && !effect.fromAlly
        && JSON.stringify(e.choices ?? {}) === JSON.stringify(effect.choices ?? {})));
    return withMinionState(character, minionId, { ...state, effects: [...others, effect] });
}

export function removeMinionEffect(character: Character, minionId: string, instanceId: string): Character {
    const state = getMinionState(character, minionId);
    const effects = state.effects ?? [];
    const kept = dropOrphanedParts(effects, effects.filter(e => e.id !== instanceId));
    // The boxes ticked on the card go with it
    const ticks = (state.ticks ?? []).filter(tick => !tick.startsWith(`${instanceId}|`));
    return withMinionState(character, minionId, { ...state, effects: kept, ticks });
}

/** Add a condition; one already there takes the new value when it is higher (conditions of the same kind do not add up) */
export function addMinionCondition(character: Character, minionId: string, condition: MinionCondition): Character {
    const state = getMinionState(character, minionId);
    const conditions = state.conditions ?? [];
    const own = conditions.find(c => c.id === condition.id);
    if (own && (own.value ?? 0) >= (condition.value ?? 0)) return character;
    return withMinionState(character, minionId, { ...state, conditions: [...conditions.filter(c => c.id !== condition.id), condition] });
}

/** New value of a valued condition; 0 or less removes it */
export function setMinionConditionValue(character: Character, minionId: string, conditionId: string, value: number): Character {
    const state = getMinionState(character, minionId);
    const conditions = (state.conditions ?? [])
        .map(c => (c.id === conditionId ? { ...c, value } : c))
        .filter(c => c.id !== conditionId || value > 0);
    return withMinionState(character, minionId, { ...state, conditions });
}

export function removeMinionCondition(character: Character, minionId: string, conditionId: string): Character {
    const state = getMinionState(character, minionId);
    return withMinionState(character, minionId, { ...state, conditions: (state.conditions ?? []).filter(c => c.id !== conditionId) });
}

export function toggleMinionTick(character: Character, minionId: string, key: string): Character {
    const state = getMinionState(character, minionId);
    const ticks = state.ticks ?? [];
    return withMinionState(character, minionId, { ...state, ticks: ticks.includes(key) ? ticks.filter(t => t !== key) : [...ticks, key] });
}
