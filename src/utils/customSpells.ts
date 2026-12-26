/**
 * Custom spells: pure helpers (sanitizing, description generator). No imports from customPack / the loader:
 * customPack.ts imports this module.
 */

import {
    CUSTOM_ID_PREFIX_SPELL, CUSTOM_SPELL_ACTIONS, CUSTOM_SPELL_LISTS,
    type CustomSpell, type CustomSpellAction, type CustomSpellDamage, type CustomSpellList,
} from '../types/customSpells';
import { customTrait } from './customTerms';

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map(x => x.trim()) : []);

const DICE_FORMULA = /^\d+d\d+(\s*[+-]\s*\d+)?$|^\d+$/i;
export const isValidSpellFormula = (f: string): boolean => DICE_FORMULA.test(f.trim());

export function sanitizeCustomSpellDamage(raw: unknown): CustomSpellDamage | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const r = raw as Record<string, unknown>;
    const formula = str(r.formula).replace(/\s+/g, '');
    const type = str(r.type).toLowerCase();
    if (!formula || !type || !isValidSpellFormula(formula)) return undefined;
    const per = str(r.heightenPerRank).replace(/\s+/g, '');
    const interval = typeof r.heightenInterval === 'number' && r.heightenInterval >= 1 ? Math.min(10, Math.trunc(r.heightenInterval)) : 1;
    return {
        formula, type,
        ...(per && isValidSpellFormula(per) ? { heightenPerRank: per, heightenInterval: interval } : {}),
    };
}

export function sanitizeCustomSpell(raw: unknown): CustomSpell | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const id = str(r.id);
    const name = str(r.name);
    if (!name || !id.startsWith(CUSTOM_ID_PREFIX_SPELL)) return null;
    const lists = strList(r.lists).map(l => l.toLowerCase()).filter((l): l is CustomSpellList => (CUSTOM_SPELL_LISTS as readonly string[]).includes(l));
    const level = typeof r.level === 'number' && Number.isFinite(r.level) ? Math.min(10, Math.max(0, Math.trunc(r.level))) : 1;
    const damage = sanitizeCustomSpellDamage(r.damage);
    return {
        id, name,
        ...(str(r.nameIt) ? { nameIt: str(r.nameIt) } : {}),
        action: (CUSTOM_SPELL_ACTIONS as readonly string[]).includes(String(r.action)) ? (r.action as CustomSpellAction) : '2',
        level,
        lists: [...new Set(lists)],
        traits: strList(r.traits).map(customTrait),
        range: str(r.range), target: str(r.target), area: str(r.area), duration: str(r.duration), save: str(r.save).toLowerCase(),
        description: typeof r.description === 'string' ? r.description : '',
        ...(typeof r.descriptionIt === 'string' && r.descriptionIt.trim() ? { descriptionIt: r.descriptionIt } : {}),
        ...(str(r.source) ? { source: str(r.source) } : {}),
        ...(damage ? { damage } : {}),
    };
}

/** LoadedSpell.castTime for an action choice ('' = no action: shown as text) */
export function customSpellCastTime(action: CustomSpellAction): string {
    return action === 'none' ? '' : action;
}

/** `{ formula: '2d6', type: 'fire' }` -> the LoadedSpell.damage string (`2d6 fire`) */
export const customSpellDamageString = (d: CustomSpellDamage | undefined): string | null => (d ? `${d.formula} ${d.type}` : null);
