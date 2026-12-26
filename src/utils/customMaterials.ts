import { missingCustomGear } from './customGear';
/**
 * Custom materials: store (a list inside the Custom Pack), sanitizer, price / durability / name helpers and the
 * adapter that lets the official material lookups (data/weaponMaterials.ts) see them. Values only inside functions:
 * this module and customPack.ts import each other.
 */

import type { Character, CustomItemActivation, EquippedItem, MaterialGrade } from '../types/character';
import { CUSTOM_ID_PREFIX, type CustomEffect } from '../types/customPack';
import { sanitizeCustomActivations } from '../types/character';
import {
    CUSTOM_MATERIAL_GRADES, CUSTOM_MATERIAL_KINDS, type CustomMaterial, type CustomMaterialGrade, type CustomMaterialKind, type CustomMaterialKindBlock,
} from '../types/customMaterials';
import { defaultOfficialGrade, officialMaterialGrades, resolveOfficialGrade } from '../data/materialPrices';
import { getCustomPack, isCustomId, makeCustomId, sanitizeCustomEffect, setCustomPack } from './customPack';

export type CustomMaterialItemKind = CustomMaterialKind;

const BULK_LIGHT = 0.1;
const RARITIES = new Set(['common', 'uncommon', 'rare', 'unique']);

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0) : []);
const nonNeg = (v: unknown): number => Math.max(0, num(v, 0));

function sanitizeBlock(raw: unknown): CustomMaterialKindBlock | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const r = raw as Record<string, unknown>;
    const effects = (Array.isArray(r.effects) ? r.effects : []).map(sanitizeCustomEffect).filter((e): e is CustomEffect => !!e);
    const activations = sanitizeCustomActivations(r.activations);
    const text = str(r.text).trim();
    const textIt = str(r.textIt).trim();
    if (!effects.length && !activations.length && !text && !textIt) return undefined;
    return { ...(text ? { text } : {}), ...(textIt ? { textIt } : {}), effects, activations };
}

function sanitizeGrade(raw: unknown): CustomMaterialGrade | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const perBulk = nonNeg(r.pricePerBulkGp);
    const hardness = Math.trunc(nonNeg(r.hardness));
    const hp = Math.trunc(nonNeg(r.hp));
    const bt = typeof r.bt === 'number' && Number.isFinite(r.bt) && r.bt >= 0 ? Math.trunc(r.bt) : undefined;
    const out: CustomMaterialGrade = {
        minLevel: Math.min(30, Math.max(0, Math.trunc(num(r.minLevel, 0)))),
        priceGp: nonNeg(r.priceGp),
        ...(perBulk > 0 ? { pricePerBulkGp: perBulk } : {}),
        ...(hardness > 0 ? { hardness } : {}),
        ...(hp > 0 ? { hp } : {}),
        ...(bt !== undefined && hp > 0 ? { bt } : {}),
        ...(str(r.craftingRequirement).trim() ? { craftingRequirement: str(r.craftingRequirement).trim() } : {}),
        ...(str(r.craftingRequirementIt).trim() ? { craftingRequirementIt: str(r.craftingRequirementIt).trim() } : {}),
    };
    for (const k of CUSTOM_MATERIAL_KINDS) {
        const b = sanitizeBlock(r[k]);
        if (b) out[k] = b;
    }
    return out;
}

export function sanitizeCustomMaterial(raw: unknown): CustomMaterial | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const id = str(r.id);
    const name = str(r.name).trim();
    if (!name || !id.startsWith(CUSTOM_ID_PREFIX)) return null;
    const gradesRaw = (r.grades && typeof r.grades === 'object' ? r.grades : {}) as Record<string, unknown>;
    const grades: CustomMaterial['grades'] = {};
    for (const g of CUSTOM_MATERIAL_GRADES) {
        const s = sanitizeGrade(gradesRaw[g]);
        if (s) grades[g] = s;
    }
    if (!Object.keys(grades).length) return null;
    const bulkReduction = Math.min(10, Math.max(0, Math.trunc(num(r.bulkReduction, 0))));
    return {
        id, name,
        ...(str(r.nameIt) ? { nameIt: str(r.nameIt) } : {}),
        description: str(r.description),
        ...(str(r.descriptionIt) ? { descriptionIt: str(r.descriptionIt) } : {}),
        traits: strList(r.traits),
        level: Math.min(30, Math.max(0, Math.trunc(num(r.level, 0)))),
        rarity: RARITIES.has(str(r.rarity)) ? (r.rarity as CustomMaterial['rarity']) : 'common',
        grades,
        ...(strList(r.bypasses).length ? { bypasses: strList(r.bypasses) } : {}),
        ...(bulkReduction > 0 ? { bulkReduction } : {}),
    };
}

// ---------------------------------------------------------------------------
// Store (inside the Custom Pack)
// ---------------------------------------------------------------------------

export function getCustomMaterials(): CustomMaterial[] { return getCustomPack().materials ?? []; }

export function upsertCustomMaterial(def: CustomMaterial): void {
    const current = getCustomPack();
    setCustomPack({ ...current, materials: [...(current.materials ?? []).filter(d => d.id !== def.id), def] });
}

export function removeCustomMaterial(id: string): void {
    const current = getCustomPack();
    setCustomPack({ ...current, materials: (current.materials ?? []).filter(d => d.id !== id) });
}

export function makeCustomMaterialId(name: string): string { return makeCustomId(name); }

export function getCustomMaterialById(id: string | undefined | null): CustomMaterial | undefined {
    return isCustomId(id) ? getCustomMaterials().find(m => m.id === id) : undefined;
}

/** The unmodified shield's maximum cannot be used to adjust saved HP in this case. */
export function missingShieldMaterial(options?: EquippedItem['customization']): boolean {
    const material = (options as { material?: string } | undefined)?.material;
    return isCustomId(material) && !getCustomMaterialById(material);
}

// ---------------------------------------------------------------------------
// Grades, price, durability, names
// ---------------------------------------------------------------------------

/** The grade to use: the requested one if the material has it, else standard, else the lowest available */
export function resolveCustomMaterialGrade(def: CustomMaterial, grade?: MaterialGrade): MaterialGrade {
    if (grade && def.grades[grade]) return grade;
    if (def.grades.standard) return 'standard';
    return CUSTOM_MATERIAL_GRADES.find(g => def.grades[g]) ?? 'standard';
}

export function getCustomMaterialGradeData(def: CustomMaterial, grade?: MaterialGrade): CustomMaterialGrade {
    return def.grades[resolveCustomMaterialGrade(def, grade)] as CustomMaterialGrade;
}

/** Price in gp of the material for an item of `bulk` (0 / undefined = light): flat price + per-Bulk price * Bulk */
export function getCustomMaterialPrice(def: CustomMaterial, grade?: MaterialGrade, bulk = 0): number {
    const g = getCustomMaterialGradeData(def, grade);
    const units = bulk > 0 && bulk < 1 ? BULK_LIGHT : Math.max(0, bulk);
    return Math.round((g.priceGp + (g.pricePerBulkGp ?? 0) * units) * 100) / 100;
}

/** Hardness / HP / BT of the material at a grade (undefined when the id is not a custom material or the grade has no HP) */
export function getCustomMaterialDurability(
    id: string | undefined, grade: MaterialGrade | undefined, _kind?: 'armor' | 'shield',
): { hardness: number; hp: number; bt: number } | undefined {
    const def = getCustomMaterialById(id);
    if (!def) return undefined;
    const d = getCustomMaterialGradeData(def, grade);
    return d.hp ? { hardness: d.hardness ?? 0, hp: d.hp, bt: d.bt ?? Math.floor(d.hp / 2) } : undefined;
}

/** The block of a grade for one kind of item */
export function getCustomMaterialBlock(def: CustomMaterial, grade: MaterialGrade | undefined, kind: CustomMaterialKind): CustomMaterialKindBlock | undefined {
    return getCustomMaterialGradeData(def, grade)[kind];
}

export function customMaterialName(def: CustomMaterial, language: string): string {
    return language === 'it' ? (def.nameIt || def.name) : def.name;
}

/** Bulk of an item after the material's reduction (never below light = 0.1; 1 -> light like PF2e) */
export function applyCustomMaterialBulk(id: string | undefined, bulk: number): number {
    const def = getCustomMaterialById(id);
    if (!def?.bulkReduction || bulk <= BULK_LIGHT) return bulk;
    return bulk <= def.bulkReduction ? BULK_LIGHT : bulk - def.bulkReduction;
}

/** Item level an item gets from the chosen grade (used by the selector hint) */
export function customMaterialMinLevel(def: CustomMaterial, grade?: MaterialGrade): number {
    return getCustomMaterialGradeData(def, grade).minLevel;
}

// ---------------------------------------------------------------------------
// Effects while in use: armor / shield worn, weapon wielded
// ---------------------------------------------------------------------------

function materialOf(item: EquippedItem | undefined): string | undefined {
    const m = (item?.customization as { material?: string } | undefined)?.material;
    return isCustomId(m) ? m : undefined;
}

export interface CustomMaterialInUse { def: CustomMaterial; grade: MaterialGrade; kind: CustomMaterialKind; block: CustomMaterialKindBlock; item: EquippedItem }

/** Every custom material in use (worn armor / shield, wielded weapons) with the block of the item kind at the item's grade */
export function getCustomMaterialsInUse(character: Pick<Character, 'equipment' | 'equippedArmor' | 'equippedShield'>): CustomMaterialInUse[] {
    const out: CustomMaterialInUse[] = [];
    for (const item of character.equipment ?? []) {
        if (missingCustomGear(item.id)) continue;
        const id = materialOf(item);
        const def = id ? getCustomMaterialById(id) : undefined;
        if (!def) continue;
        const kind: CustomMaterialKind | undefined = character.equippedArmor && item.id === character.equippedArmor ? 'armor'
            : character.equippedShield && item.id === character.equippedShield ? 'shield'
            : item.wielded ? 'weapon' : undefined;
        if (!kind) continue;
        const grade = resolveCustomMaterialGrade(def, (item.customization as { materialGrade?: MaterialGrade } | undefined)?.materialGrade);
        const block = def.grades[grade]?.[kind];
        if (block) out.push({ def, grade, kind, block, item });
    }
    return out;
}

// ---------------------------------------------------------------------------
// Activations of the material on an inventory entry: shown on the sheet, with a use counter kept in
// `item.customState.uses` (same state as homebrew items), restored by the long rest (utils/customItems.ts)
// ---------------------------------------------------------------------------

/** Key of a material activation inside `customState.uses` (an item has one material, one grade, one kind) */
export const customMaterialUseKey = (activationId: string): string => `mat:${activationId}`;

/** The material of an inventory entry with the block of its grade for one kind of item, whether or not the item is in use */
export function getCustomMaterialEntryBlock(item: EquippedItem | undefined, kind: CustomMaterialKind): CustomMaterialInUse | undefined {
    const id = materialOf(item);
    const def = id ? getCustomMaterialById(id) : undefined;
    if (!item || !def) return undefined;
    const grade = resolveCustomMaterialGrade(def, (item.customization as { materialGrade?: MaterialGrade } | undefined)?.materialGrade);
    const block = def.grades[grade]?.[kind];
    return block ? { def, grade, kind, block, item } : undefined;
}

/** The homebrew material of an inventory entry and its grade, even when that grade has no block for the item's kind (name + grade are still worth showing) */
export function getCustomMaterialOfEntry(item: EquippedItem | undefined): { def: CustomMaterial; grade: MaterialGrade } | undefined {
    const id = materialOf(item);
    const def = id ? getCustomMaterialById(id) : undefined;
    if (!item || !def) return undefined;
    return { def, grade: resolveCustomMaterialGrade(def, (item.customization as { materialGrade?: MaterialGrade } | undefined)?.materialGrade) };
}

/** Activations of the material at the item's grade, over every kind block (the item kind is not needed to find one by id) */
function entryActivations(item: EquippedItem | undefined): CustomItemActivation[] {
    const id = materialOf(item);
    const def = id ? getCustomMaterialById(id) : undefined;
    if (!item || !def) return [];
    const grade = resolveCustomMaterialGrade(def, (item.customization as { materialGrade?: MaterialGrade } | undefined)?.materialGrade);
    return CUSTOM_MATERIAL_KINDS.flatMap(k => def.grades[grade]?.[k]?.activations ?? []);
}

export function materialActivationUsesSpent(item: Pick<EquippedItem, 'customState'>, activationId: string): number {
    return item.customState?.uses?.[customMaterialUseKey(activationId)] ?? 0;
}

/** Uses left of a frequency-limited material activation; undefined when it has no frequency */
export function materialActivationUsesLeft(item: Pick<EquippedItem, 'customState'>, activation: CustomItemActivation): number | undefined {
    if (!activation.frequency) return undefined;
    return Math.max(0, activation.frequency.max - materialActivationUsesSpent(item, activation.id));
}

/** Spends one use of a material activation (no-op when it has none left or no frequency) */
export function spendCustomMaterialActivation(item: EquippedItem, activationId: string): EquippedItem {
    const activation = entryActivations(item).find(a => a.id === activationId);
    if (!activation?.frequency || (materialActivationUsesLeft(item, activation) ?? 0) <= 0) return item;
    const uses = { ...(item.customState?.uses ?? {}), [customMaterialUseKey(activationId)]: materialActivationUsesSpent(item, activationId) + 1 };
    return { ...item, customState: { ...item.customState, uses } };
}

/** Gives back the uses of one material activation (the hour or week has passed at the table, or undo) */
export function resetCustomMaterialActivation(item: EquippedItem, activationId: string, now = Date.now()): EquippedItem {
    const key = customMaterialUseKey(activationId);
    if (!item.customState?.uses?.[key]) return item;
    const { [key]: _spent, ...uses } = item.customState.uses;
    return { ...item, customState: { ...item.customState, uses, lastReset: now } };
}

/** Long rest: per-day, per-encounter and hourly activations come back, weekly ones only when `weekPassed`; uses of activations that no longer exist are dropped */
export function resetCustomMaterialUsesOnRest(item: EquippedItem, now = Date.now(), weekPassed = false): EquippedItem {
    const spent = item.customState?.uses;
    if (!item.customState || !spent || !Object.keys(spent).some(k => k.startsWith('mat:'))) return item;
    const activations = entryActivations(item);
    const kept: Record<string, number> = {};
    for (const [key, count] of Object.entries(spent)) {
        if (!key.startsWith('mat:')) { kept[key] = count; continue; }
        const per = activations.find(a => customMaterialUseKey(a.id) === key)?.frequency?.per;
        if (per === 'week' && !weekPassed) kept[key] = count;
    }
    return { ...item, customState: { ...item.customState, uses: kept, lastReset: now } };
}

// ---------------------------------------------------------------------------
// Adapter for the official material lookups (data/weaponMaterials.ts)
// ---------------------------------------------------------------------------

export interface CustomMaterialLookup {
    id: string;
    name: string;
    nameIt?: string;
    level: number;
    price: number;
    rarity: 'common' | 'uncommon' | 'rare';
    traits: string[];
    description: string;
    descriptionIt?: string;
    effects?: { bulkReduction?: number; special?: string };
}

export function customMaterialToLookup(def: CustomMaterial): CustomMaterialLookup {
    const standard = getCustomMaterialGradeData(def);
    return {
        id: def.id, name: def.name, ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        level: def.level, price: standard.priceGp,
        rarity: def.rarity === 'unique' ? 'rare' : def.rarity,
        traits: def.traits, description: def.description, ...(def.descriptionIt ? { descriptionIt: def.descriptionIt } : {}),
        ...(def.bulkReduction ? { effects: { bulkReduction: def.bulkReduction } } : {}),
    };
}

/**
 * Grade stored on an item for the current material choice: homebrew materials and official ones with a price table keep
 * the picked grade (resolved to one the material has); the others keep the saved grade only while unchanged.
 */
export function effectiveMaterialGrade(
    material: string | undefined, picked: MaterialGrade | undefined, savedMaterial: string | undefined, savedGrade: MaterialGrade | undefined,
    kind: CustomMaterialKind = 'weapon', itemName?: string, characterLevel?: number,
): MaterialGrade | undefined {
    const isNewChoice = material !== savedMaterial;
    const wanted = picked ?? (isNewChoice ? undefined : savedGrade);
    const def = getCustomMaterialById(material);
    if (def) return resolveCustomMaterialGrade(def, wanted);
    // A grade picked for another material that this one lacks counts as no pick
    const valid = wanted && officialMaterialGrades(material, kind, itemName).includes(wanted) ? wanted : undefined;
    const fallback = isNewChoice && characterLevel !== undefined ? defaultOfficialGrade(material, characterLevel, kind, itemName) : undefined;
    return resolveOfficialGrade(material, valid ?? fallback, kind, itemName) ?? (isNewChoice ? undefined : savedGrade);
}

/** Shield base Hardness / Max HP when made of a homebrew material with shield data (else unchanged) */
export function applyShieldMaterialStats<T extends { hardness: number; maxHp: number }>(
    base: T, material: string | undefined, grade: MaterialGrade | undefined,
): T {
    const d = getCustomMaterialDurability(material, grade, 'shield');
    return d ? { ...base, hardness: d.hardness, maxHp: d.hp } : base;
}

/** Same, reading the material from a saved inventory entry */
export function applyShieldItemMaterialStats<T extends { hardness: number; maxHp: number }>(base: T, item: EquippedItem | null | undefined): T {
    const c = item?.customization as { material?: string; materialGrade?: MaterialGrade } | undefined;
    return applyShieldMaterialStats(base, c?.material, c?.materialGrade);
}

/**
 * Current HP of a shield after its maximum changed (a material assigned or swapped, a rune): a shield that was at full HP
 * stays full at the new maximum (it must not turn "damaged" only because the maximum went up); a damaged one keeps the
 * damage taken (never above the new maximum).
 */
export function reconcileShieldCurrentHp(current: number | undefined, oldMax: number, newMax: number, preserve: 'current' | 'damage' = 'current'): number {
    if (current === undefined || current >= oldMax) return newMax;
    // A level-dependent blessing moves the current HP by the same amount as the maximum.
    const hp = preserve === 'damage' ? current + newMax - oldMax : current;
    return Math.min(Math.max(0, hp), newMax);
}

/** Spent uses of homebrew-material activations that a long rest gives back (all but the weekly ones, which wait for the week) */
export function countRestorableCustomMaterialUses(equipment: EquippedItem[] | undefined, now = Date.now()): number {
    const spentOf = (item: EquippedItem) => Object.entries(item.customState?.uses ?? {})
        .filter(([key]) => key.startsWith('mat:')).reduce((sum, [, n]) => sum + n, 0);
    return (equipment ?? []).reduce((total, item) => total + Math.max(0, spentOf(item) - spentOf(resetCustomMaterialUsesOnRest(item, now))), 0);
}
