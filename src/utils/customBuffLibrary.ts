/**
 * Personal library of reusable custom buffs (Pathbuilder "Add Custom Buff"). Definitions live in the Custom Pack
 * (`buffs`, exported with it); applying one copies a snapshot of its effects onto the character
 * (`Character.customBuffs`), which the custom-effects engine (customEffects.ts) turns into real sheet values on every
 * recalculation. Removing the snapshot removes the effects.
 */

import type { BonusSelector, BonusType, Buff, Character } from '../types';
import type { CustomBonusEffect, CustomBuffDef, CustomEffect } from '../types/customPack';
import { CUSTOM_ID_PREFIX } from '../types/customPack';
import { getCustomPack, makeCustomId, setCustomPack } from './customPack';
import type { CustomBuffForm } from './customBuff';
import { generateId } from './uuid';

export function getCustomBuffDefs(): CustomBuffDef[] {
    return getCustomPack().buffs ?? [];
}

export function getCustomBuffDefById(id: string | undefined | null): CustomBuffDef | undefined {
    return id ? getCustomBuffDefs().find(b => b.id === id) : undefined;
}

export function upsertCustomBuffDef(def: CustomBuffDef): void {
    const current = getCustomPack();
    setCustomPack({ ...current, buffs: [...(current.buffs ?? []).filter(b => b.id !== def.id), def] });
}

export function removeCustomBuffDef(id: string): void {
    const current = getCustomPack();
    setCustomPack({ ...current, buffs: (current.buffs ?? []).filter(b => b.id !== id) });
}

/** Copy with a new id and "(copy)" name suffix (not saved) */
export function copyCustomBuffDef(def: CustomBuffDef, copySuffix: string): CustomBuffDef {
    return {
        ...def,
        id: makeCustomId(`${def.name} ${copySuffix}`),
        name: `${def.name} (${copySuffix})`,
        ...(def.nameIt ? { nameIt: `${def.nameIt} (${copySuffix})` } : {}),
        effects: def.effects.map(e => ({ ...e })),
    };
}

/** Name to show for the language (the Italian name when present) */
export function customBuffName(def: { name: string; nameIt?: string }, language: 'en' | 'it'): string {
    return language === 'it' && def.nameIt ? def.nameIt : def.name;
}
export function customBuffDescription(def: { description: string; descriptionIt?: string }, language: 'en' | 'it'): string {
    return language === 'it' && def.descriptionIt ? def.descriptionIt : def.description;
}

/**
 * Snapshot copy of a library buff on a character (`customBuffs`); the instance id is new, so the same buff can be
 * applied twice. Does not recalculate: the caller runs recalculateCharacter.
 */
export function applyCustomBuffDef(character: Character, def: CustomBuffDef): Character {
    const entry = {
        id: generateId(),
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        ...(def.description ? { description: def.description } : {}),
        ...(def.descriptionIt ? { descriptionIt: def.descriptionIt } : {}),
        ...(def.duration ? { duration: def.duration } : {}),
        effects: def.effects.map(e => ({ ...e })),
    };
    return { ...character, customBuffs: [...(character.customBuffs ?? []), entry] };
}

/** Removes an applied custom buff (its effects go away at the next recalculation) */
export function removeAppliedCustomBuff(character: Character, instanceId: string): Character {
    return {
        ...character,
        customBuffs: (character.customBuffs ?? []).filter(b => b.id !== instanceId),
        ...(character.pausedBuffs && { pausedBuffs: character.pausedBuffs.filter(b => appliedCustomBuffIdOfBuff(character, b) !== instanceId) }),
    };
}

export function setAppliedBuffDuration(character: Character, instanceId: string, duration: number): Character {
    if (duration <= 0) return removeAppliedCustomBuff(character, instanceId);
    return { ...character, customBuffs: character.customBuffs?.map(b => b.id === instanceId ? { ...b, duration } : b) };
}

/** Instance id of the applied buff that owns an effect-derived sheet Buff (`customPack:buff:<instance>:<i>`), if any */
export function appliedCustomBuffIdOfBuff(character: Character, buff: Pick<Buff, 'id'>): string | undefined {
    const m = /^customPack:buff:(.+):\d+$/.exec(buff.id);
    return m && (character.customBuffs ?? []).some(b => b.id === m[1]) ? m[1] : undefined;
}

/** New definition (`custom:<slug>` id) from the user's text; null without a name */
export function buildCustomBuffDef(
    input: { name: string; nameIt?: string; description?: string; descriptionIt?: string; effects: CustomEffect[]; duration?: number },
    existingId?: string,
): CustomBuffDef | null {
    const name = input.name.trim();
    if (!name) return null;
    return {
        id: existingId && existingId.startsWith(CUSTOM_ID_PREFIX) ? existingId : makeCustomId(name),
        name,
        ...(input.nameIt?.trim() ? { nameIt: input.nameIt.trim() } : {}),
        description: (input.description ?? '').trim(),
        ...(input.descriptionIt?.trim() ? { descriptionIt: input.descriptionIt.trim() } : {}),
        traits: [],
        effects: input.effects,
        ...(input.duration && input.duration >= 1 ? { duration: Math.trunc(input.duration) } : {}),
    };
}

const SAVES = ['fortitude', 'reflex', 'will'] as const;

/**
 * Effects equivalent to the quick custom-buff form (one bonus / resistance), so a hastily filled form can be saved as a
 * reusable model. The form's 'penalty' type is the stacking (untyped) kind.
 */
export function effectsFromBuffForm(form: Pick<CustomBuffForm, 'bonus' | 'type' | 'selector' | 'condition' | 'resistanceType'>): CustomEffect[] {
    const sel = form.selector as BonusSelector;
    if (sel === 'resistance') return [{ kind: 'resistance', damageType: form.resistanceType, value: form.bonus }];
    const bonusType: CustomBonusEffect['bonusType'] = form.type === 'penalty' || form.type === 'untyped' ? 'untyped' : form.type;
    // A «Penalty» always lowers the roll, whatever sign was typed (as in buildCustomBuff); «Untyped» keeps the sign
    const value = form.type === 'penalty' ? -Math.abs(form.bonus) : form.bonus;
    const base = { kind: 'bonus' as const, bonusType, value, ...(form.condition.trim() ? { condition: form.condition.trim() } : {}) };
    if ((SAVES as readonly string[]).includes(sel)) return [{ ...base, target: 'save', save: sel as 'fortitude' }];
    if (sel === 'all-saves') return [{ ...base, target: 'save', save: 'all' }];
    if (sel === 'skill-*') return [{ ...base, target: 'skill', skill: 'all' }];
    if (sel.startsWith('skill-')) return [{ ...base, target: 'skill', skill: sel.slice(6) }];
    if (sel === 'perception' || sel === 'ac' || sel === 'attack' || sel === 'damage' || sel === 'speed' || sel === 'initiative' || sel === 'spell-dc') return [{ ...base, target: sel }];
    return [];
}
