/**
 * Runesmith - Runic Crafter formulas (pure functions).
 * Fundamental rune formulas are automatic (level <= character level, mythic excluded); property rune formulas
 * come from a limited number of slots. The Runesmith does not use the formula book (character.formulas).
 */
import type { Character } from '../types/character';
import { FUNDAMENTAL_RUNES, PROPERTY_RUNES } from '../data/weaponRunes';
import { ARMOR_FUNDAMENTAL_RUNES, ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { SHIELD_FUNDAMENTAL_RUNES } from '../data/shieldRunes';
import { getRunesmithData } from './runesmithRunes';

export type FormulaKind = 'weapon' | 'armor';

export interface FundamentalFormula { name: string; nameIt?: string; level: number; group: 'weapon' | 'armor' | 'shield' }
export interface PropertyFormulaOption { key: string; kind: FormulaKind; id: string; name: string; nameIt?: string; level: number }

interface FundamentalEntry { level: number; name: string; nameIt?: string; rarity?: string }

/** Automatic fundamental rune formulas of level <= character level (mythic runes excluded). */
export function getFundamentalFormulas(level: number): FundamentalFormula[] {
    const out: FundamentalFormula[] = [];
    const add = (entries: FundamentalEntry[], group: FundamentalFormula['group']) => {
        for (const e of entries) {
            if (e.rarity === 'rare' || e.level > level) continue;
            out.push({ name: e.name, nameIt: e.nameIt, level: e.level, group });
        }
    };
    add(FUNDAMENTAL_RUNES.potency, 'weapon');
    add(FUNDAMENTAL_RUNES.striking, 'weapon');
    add(ARMOR_FUNDAMENTAL_RUNES.potency, 'armor');
    add(ARMOR_FUNDAMENTAL_RUNES.resilient, 'armor');
    add(SHIELD_FUNDAMENTAL_RUNES.reinforcing as FundamentalEntry[], 'shield');
    return out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/** Property rune formula slots: floor(level / 2) - 1 from level 4. */
export function getPropertyFormulaSlots(level: number): number {
    return level >= 4 ? Math.max(0, Math.floor(level / 2) - 1) : 0;
}

/** Property runes selectable for a slot (level <= character level, unsupported runes excluded). */
export function getPropertyFormulaOptions(level: number): PropertyFormulaOption[] {
    const out: PropertyFormulaOption[] = [];
    for (const r of Object.values(PROPERTY_RUNES)) {
        if (r.unsupported || r.level > level) continue;
        out.push({ key: `weapon:${r.id}`, kind: 'weapon', id: r.id, name: r.name, nameIt: r.nameIt, level: r.level });
    }
    for (const r of Object.values(ARMOR_PROPERTY_RUNES)) {
        if (r.unsupported || r.level > level) continue;
        out.push({ key: `armor:${r.id}`, kind: 'armor', id: r.id, name: r.name, nameIt: r.nameIt, level: r.level });
    }
    return out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/** Stored picks (all of them, including ones above the current level or beyond the slots). */
export function getFormulaPicks(character: Character): string[] {
    return getRunesmithData(character).formulaPicks ?? [];
}

/** Picks that are currently active: within the slot count, valid at the current level. */
export function getActiveFormulaPicks(character: Character): string[] {
    const level = character.level || 1;
    const valid = new Set(getPropertyFormulaOptions(level).map(o => o.key));
    return getFormulaPicks(character).slice(0, getPropertyFormulaSlots(level)).filter(k => valid.has(k));
}

/** Sets the pick of a slot ('' clears it). A rune can't occupy two slots. Picks above the level are preserved. */
export function setFormulaPick(character: Character, slot: number, key: string): Character {
    const data = getRunesmithData(character);
    const picks = [...(data.formulaPicks ?? [])];
    while (picks.length <= slot) picks.push('');
    if (key && picks.some((k, i) => i !== slot && k === key)) return character;
    picks[slot] = key;
    while (picks.length && picks[picks.length - 1] === '') picks.pop();
    return { ...character, runesmithData: { ...data, formulaPicks: picks } };
}
