/**
 * Impulse panel: stance checkboxes and the library effects switched on from an impulse card.
 *
 * - Crowned in Tempest's Fury / Furnace Form: the checkbox reads and writes the SAME toggle the situational panel
 *   shows (`self:effect:<slug>` in `Character.activeToggles`), so it survives a reload and drives the rules
 *   (Speeds, flight) instead of a local `useState` that nothing else sees.
 * - Cyclonic Ascent: the "Effect: Cyclonic Ascent" library effect (fly Speed = land Speed or 30 ft) is switched on/off from the
 *   impulse card with the same `activateEffect`/`deactivateEffect` the effect library uses.
 */

import type { ActiveEffect, Character } from '../types';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { activateEffect, deactivateEffect } from './effectActivation';
import { timedLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectRank } from './effectInstances';
import { isToggleOn, setSituationToggle } from './situationalToggles';

/** Stance checkboxes of the impulse panel that live in the situational toggles (the other stances stay local to the panel) */
export const IMPULSE_STANCE_TOGGLE_ATOMS = {
    tempestFury: 'self:effect:crowned-in-tempests-fury',
    furnaceForm: 'self:effect:furnace-form',
} as const;

export type ImpulseStanceKey = keyof typeof IMPULSE_STANCE_TOGGLE_ATOMS;

export function isImpulseStanceOn(character: Character, key: ImpulseStanceKey): boolean {
    return isToggleOn(character, IMPULSE_STANCE_TOGGLE_ATOMS[key]);
}

/** The recalculated character with the stance switched on/off (same value the situational panel's checkbox gets) */
export function setImpulseStance(character: Character, key: ImpulseStanceKey, on: boolean): Character {
    return recalculateCharacter(setSituationToggle(character, IMPULSE_STANCE_TOGGLE_ATOMS[key], on));
}

/** Impulse feats (by English name) that have a library effect to switch on from their card: feat name -> effect name */
export const IMPULSE_LIBRARY_EFFECTS: Readonly<Record<string, string>> = {
    "Assume Earth's Mantle": "Assume Earth's Mantle",
    'Cyclonic Ascent': 'Cyclonic Ascent',
};

/** Library effect name for an impulse feat, `undefined` when the card has no effect button or the effect is not in the library */
export function getImpulseLibraryEffectName(featName: string): string | undefined {
    const name = IMPULSE_LIBRARY_EFFECTS[featName];
    return name && getEffectByName(name) ? name : undefined;
}

/** The switched-on instance of the library effect, if any */
export function findActiveImpulseEffect(character: Character, effectName: string): ActiveEffect | undefined {
    const def = getEffectByName(effectName);
    return def ? (character.activeEffects ?? []).find(e => e.effectId === def.id) : undefined;
}

/** Switch the impulse's library effect on (when off) or off (when on); returns the recalculated character. `newId` names the new instance. */
export function toggleImpulseLibraryEffect(character: Character, effectName: string, newId: string): Character {
    const def = getEffectByName(effectName);
    if (!def) return character;
    const active = findActiveImpulseEffect(character, effectName);
    if (active) return recalculateCharacter(deactivateEffect(character, active.id));
    return recalculateCharacter(activateEffect(character, timedLibraryEffect(character, createActiveEffect(def, newId, { rank: defaultEffectRank(def) }))));
}
