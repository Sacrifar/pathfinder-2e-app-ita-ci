/**
 * The ticks switched on for a companion's Strikes (utils/petStrikeOptions.ts), per companion and not per attack row: Badger Rage covers jaws and
 * claws, and the same class companion is drawn in the companions panel and in its class window. Session-only, like the character's optional roll
 * ticks (optionalRollStore.ts): they are «for that fight», never saved with the character.
 */
import { useSyncExternalStore } from 'react';

const EMPTY: ReadonlySet<string> = new Set();

/** The key of a companion's ticks: the sheet's id and the pet's (the class companion's pet id, `class-companion-<source>`, is the same on every sheet) */
export const petStrikeKey = (characterId: string | undefined, petId: string): string => `${characterId ?? ''}|${petId}`;
let ticks = new Map<string, ReadonlySet<string>>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

export const petTicksOn = (key: string): ReadonlySet<string> => ticks.get(key) ?? EMPTY;

/** Switch a tick on or off; `alternatives`: the ticks it switches off when it goes on (same `exclusiveGroup`) */
export function setPetTick(key: string, id: string, on: boolean, alternatives: readonly string[] = []): void {
    const next = new Set(petTicksOn(key));
    if (on) {
        alternatives.forEach(other => next.delete(other));
        next.add(id);
    } else next.delete(id);
    ticks = new Map(ticks).set(key, next);
    emit();
}

/** A roll used these ticks of one Strike: they go off */
export function spendPetTicks(key: string, ids: readonly string[]): void {
    const current = petTicksOn(key);
    if (!ids.some(id => current.has(id))) return;
    const next = new Set(current);
    ids.forEach(id => next.delete(id));
    ticks = new Map(ticks).set(key, next);
    emit();
}

/**
 * A Strike of the companion ends at its damage roll or at the next attack roll (the attack missed, no damage was rolled), like the character's
 * (optionalRollStore `beginStrike`): the damage ticks of one Strike (`spentBy: 'damage'`) that were on at the previous attack roll belong to
 * that Strike and go off now, so their dice never land on the next one. A tick switched on after that attack roll is for the next Strike and stays.
 */
const strikeTicks = new Map<string, ReadonlySet<string>>();

/** An attack roll of the companion: spends the damage ticks of the Strike before it, and remembers those on now (`damageTicksOn`) for this one */
export function beginPetStrike(key: string, damageTicksOn: readonly string[]): void {
    const previous = strikeTicks.get(key);
    if (previous) spendPetTicks(key, [...previous]);
    strikeTicks.set(key, new Set(damageTicksOn.filter(id => !previous?.has(id))));
}

/** The damage roll of the companion ends its Strike */
export function endPetStrike(key: string): void {
    strikeTicks.delete(key);
}

export function clearPetStrikeTicks(): void {
    strikeTicks.clear();
    if (ticks.size === 0) return;
    ticks = new Map();
    emit();
}

/** The ticks on for this companion, redrawn when they change (no key: none) */
export function usePetTicks(key: string | undefined): ReadonlySet<string> {
    return useSyncExternalStore(subscribe, () => (key ? petTicksOn(key) : EMPTY), () => EMPTY);
}
