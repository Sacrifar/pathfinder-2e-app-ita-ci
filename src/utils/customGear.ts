/**
 * Store of homebrew weapons / armor / shields (localStorage `pf2e-custom-gear`), part of the Custom Pack library:
 * exported / imported together with it (see `exportCustomGearSubset` / `mergeCustomGear`).
 * No imports from the data loader: the loader imports this module.
 */

import {
    CUSTOM_ARMOR_CATEGORIES, CUSTOM_WEAPON_CATEGORIES, CUSTOM_WEAPON_DICE,
    type CustomArmor, type CustomGearDef, type CustomGearKind, type CustomGearLibrary, type CustomShield, type CustomWeapon,
} from '../types/customGear';
import { CUSTOM_ID_PREFIX, type CustomEffect } from '../types/customPack';
import { customTrait } from './customTerms';
import { sanitizeCustomEffect } from './customPack';
import { customArchive } from './customArchive';

export const CUSTOM_GEAR_STORAGE_KEY = 'pf2e-custom-gear';
export const MAX_ARMOR_STRENGTH_MODIFIER = 7;
export const CUSTOM_GEAR_KINDS: CustomGearKind[] = ['weapons', 'armors', 'shields'];

export function emptyCustomGear(): CustomGearLibrary {
    return { weapons: [], armors: [], shields: [] };
}

export const customGearArchive = customArchive(CUSTOM_GEAR_STORAGE_KEY, emptyCustomGear, sanitizeCustomGear, replaceCustomGear);

let library: CustomGearLibrary | null = null;
let revision = 0;

/** Increments on every change: the loader's merged weapon/armor/shield lists compare it */
export function getCustomGearRevision(): number {
    getCustomGear();
    return revision;
}

export function getCustomGear(): CustomGearLibrary {
    return library ??= customGearArchive.read();
}

export function setCustomGear(next: CustomGearLibrary): void {
    customGearArchive.save(next, getCustomGear);
}

function replaceCustomGear(next: CustomGearLibrary): void {
    library = next;
    revision++;
}

/** Forget the in-memory library so the next read reloads localStorage (tests, other-tab sync). */
export function resetCustomGearCache(): void {
    customGearArchive.reset();
    library = null;
    revision++;
}

export function getCustomWeapons(): CustomWeapon[] { return getCustomGear().weapons; }
export function getCustomArmors(): CustomArmor[] { return getCustomGear().armors; }
export function getCustomShields(): CustomShield[] { return getCustomGear().shields; }

export function upsertCustomGear(kind: CustomGearKind, def: CustomGearDef): void {
    const current = getCustomGear();
    const list = (current[kind] as CustomGearDef[]).filter(d => d.id !== def.id);
    setCustomGear({ ...current, [kind]: [...list, def] });
}

export function removeCustomGear(kind: CustomGearKind, id: string): void {
    const current = getCustomGear();
    setCustomGear({ ...current, [kind]: (current[kind] as CustomGearDef[]).filter(d => d.id !== id) });
}

/** `Spada del Sole` -> `custom:spada-del-sole` (unique among custom gear) */
export function makeCustomGearId(name: string): string {
    const slug = name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
    const all = new Set(CUSTOM_GEAR_KINDS.flatMap(k => (getCustomGear()[k] as CustomGearDef[]).map(d => d.id)));
    let id = `${CUSTOM_ID_PREFIX}${slug}`;
    for (let i = 2; all.has(id); i++) id = `${CUSTOM_ID_PREFIX}${slug}-${i}`;
    return id;
}

export function isCustomGearId(id: string | undefined | null): boolean {
    return !!id && CUSTOM_GEAR_KINDS.some(k => (getCustomGear()[k] as CustomGearDef[]).some(d => d.id === id));
}

/** Pack references use custom: (standalone custom items use custom-). */
export function missingCustomGear(id: string | undefined, kind?: CustomGearKind): boolean {
    return !!id?.startsWith(CUSTOM_ID_PREFIX) && (kind ? !getCustomGear()[kind].some(d => d.id === id) : !isCustomGearId(id));
}

/** The pack definition behind an owned item id (weapon, armor or shield), if any */
export function getCustomGearById(id: string | undefined | null): { kind: CustomGearKind; def: CustomGearDef } | undefined {
    if (!id) return undefined;
    for (const kind of CUSTOM_GEAR_KINDS) {
        const def = (getCustomGear()[kind] as CustomGearDef[]).find(d => d.id === id);
        if (def) return { kind, def };
    }
    return undefined;
}

// ---------------------------------------------------------------------------
// Sanitizing
// ---------------------------------------------------------------------------

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map(customTrait).filter(Boolean) : []);

function sanitizeBase(raw: Record<string, unknown>) {
    const id = str(raw.id);
    const name = str(raw.name).trim();
    if (!name || !id.startsWith(CUSTOM_ID_PREFIX)) return null;
    return {
        id, name,
        ...(typeof raw.nameIt === 'string' && raw.nameIt ? { nameIt: raw.nameIt } : {}),
        description: str(raw.description),
        ...(typeof raw.descriptionIt === 'string' && raw.descriptionIt ? { descriptionIt: raw.descriptionIt } : {}),
        traits: strList(raw.traits),
        effects: (Array.isArray(raw.effects) ? raw.effects : []).map(sanitizeCustomEffect).filter((e): e is CustomEffect => !!e),
        level: Math.min(30, Math.max(0, Math.trunc(num(raw.level, 0)))),
        priceGp: Math.max(0, num(raw.priceGp, 0)),
        bulk: Math.max(0, num(raw.bulk, 0)),
        ...(typeof raw.rarity === 'string' && raw.rarity ? { rarity: raw.rarity } : {}),
        ...(typeof raw.activation === 'string' && raw.activation.trim() ? { activation: raw.activation } : {}),
    };
}

export function sanitizeCustomWeapon(raw: unknown): CustomWeapon | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    const die = (CUSTOM_WEAPON_DICE as readonly number[]).includes(num(r.die)) ? (num(r.die) as CustomWeapon['die']) : 6;
    const range = typeof r.range === 'number' && Number.isFinite(r.range) && r.range > 0 ? Math.trunc(r.range) : null;
    return {
        ...base,
        category: (CUSTOM_WEAPON_CATEGORIES as readonly string[]).includes(String(r.category)) ? (r.category as CustomWeapon['category']) : 'simple',
        group: str(r.group).trim().toLowerCase(),
        diceNumber: Math.min(10, Math.max(0, Math.trunc(num(r.diceNumber, 1)))),
        die,
        damageType: str(r.damageType, 'bludgeoning').trim().toLowerCase() || 'bludgeoning',
        hands: [0, 1, 2].includes(num(r.hands, 1)) ? (num(r.hands, 1) as 0 | 1 | 2) : 1,
        range,
        reload: str(r.reload).trim(),
    };
}

export function sanitizeCustomArmor(raw: unknown): CustomArmor | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    return {
        ...base,
        category: (CUSTOM_ARMOR_CATEGORIES as readonly string[]).includes(String(r.category)) ? (r.category as CustomArmor['category']) : 'light',
        acBonus: Math.trunc(num(r.acBonus, 0)),
        dexCap: Math.trunc(num(r.dexCap, 99)),
        checkPenalty: -Math.abs(Math.trunc(num(r.checkPenalty, 0))),
        speedPenalty: -Math.abs(Math.trunc(num(r.speedPenalty, 0))),
        strength: typeof r.strength === 'number' && Number.isFinite(r.strength)
            ? Math.min(MAX_ARMOR_STRENGTH_MODIFIER, Math.max(0, Math.trunc(r.strength))) : null,
    };
}

export function sanitizeCustomShield(raw: unknown): CustomShield | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    return {
        ...base,
        acBonus: Math.trunc(num(r.acBonus, 2)),
        hardness: Math.max(0, Math.trunc(num(r.hardness, 0))),
        hp: Math.max(0, Math.trunc(num(r.hp, 0))),
        speedPenalty: -Math.abs(Math.trunc(num(r.speedPenalty, 0))),
    };
}

/** Validates an unknown value as a (partial) gear library; invalid entries are dropped and counted. */
export function sanitizeCustomGear(raw: unknown): { library: CustomGearLibrary; rejected: number } {
    const out = emptyCustomGear();
    let rejected = 0;
    if (!raw || typeof raw !== 'object') return { library: out, rejected };
    const r = raw as Record<string, unknown>;
    const run = <T>(list: unknown, fn: (x: unknown) => T | null): T[] => {
        const result: T[] = [];
        for (const item of Array.isArray(list) ? list : []) {
            const s = fn(item);
            if (s) result.push(s); else rejected++;
        }
        return result;
    };
    out.weapons = run(r.weapons, sanitizeCustomWeapon);
    out.armors = run(r.armors, sanitizeCustomArmor);
    out.shields = run(r.shields, sanitizeCustomShield);
    return { library: out, rejected };
}

// ---------------------------------------------------------------------------
// Export / import (hooked into the Custom Pack export)
// ---------------------------------------------------------------------------

/** Plain fields to merge into the Custom Pack export JSON */
export function exportCustomGearSubset(source: CustomGearLibrary = getCustomGear()): CustomGearLibrary {
    return { weapons: source.weapons, armors: source.armors, shields: source.shields };
}

/** Merge gear definitions found in an imported pack file; same-id entries are replaced unless `overwrite: false`. */
export function mergeCustomGear(raw: unknown, opts: { overwrite?: boolean } = {}): { added: number; updated: number; rejected: number } {
    const overwrite = opts.overwrite !== false;
    const { library: incoming, rejected } = sanitizeCustomGear(raw);
    const current = getCustomGear();
    let added = 0;
    let updated = 0;
    const merge = <T extends { id: string }>(cur: T[], inc: T[]): T[] => {
        const map = new Map(cur.map(d => [d.id, d]));
        for (const d of inc) {
            if (map.has(d.id)) { if (!overwrite) continue; updated++; } else added++;
            map.set(d.id, d);
        }
        return [...map.values()];
    };
    if (incoming.weapons.length + incoming.armors.length + incoming.shields.length > 0) {
        setCustomGear({
            weapons: merge(current.weapons, incoming.weapons),
            armors: merge(current.armors, incoming.armors),
            shields: merge(current.shields, incoming.shields),
        });
    }
    return { added, updated, rejected };
}
