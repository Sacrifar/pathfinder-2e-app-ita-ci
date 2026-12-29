/**
 * Custom Pack store: app-level library of homebrew feats/heritages/specials/backgrounds (localStorage `pf2e-custom-pack`),
 * the single resolution point used by the pickers (via the data loader) and by recalculation, plus JSON export/import.
 * No imports from the data loader: the loader imports this module.
 */

import {
    CUSTOM_ID_PREFIX, CUSTOM_PACK_VERSION,
    type CustomBackground, type CustomBuffDef, type CustomEffect, type CustomFeat, type CustomHeritage, type CustomPack, type CustomPackSubset,
    type CustomRequirement, type CustomSpecial,
} from '../types/customPack';
import type { AbilityName, Character, Proficiency } from '../types';
import { CUSTOM_GEAR_STORAGE_KEY, customGearArchive, exportCustomGearSubset, getCustomGear, mergeCustomGear } from './customGear';
import type { CustomGearLibrary } from '../types/customGear';
import { CUSTOM_PETS_STORAGE_KEY, customPetsArchive, exportCustomPetsSubset, getCustomPets, mergeCustomPets } from './customPets';
import { sanitizeCustomSpell } from './customSpells';
import type { CustomSpell } from '../types/customSpells';
import type { CustomAncestry } from '../types/customAncestry';
import type { CustomClass } from '../types/customClass';
import { sanitizeCustomAncestry } from './customAncestry';
import { sanitizeCustomClass } from './customClass';
import { sanitizeCustomMaterial } from './customMaterials';
import { customArchive } from './customArchive';
import { customLanguageName, customSenseId, customSkillId, customTrait, customTraitId, originTrait, originTraits } from './customTerms';
import { decodeFirestoreDocument } from '../services/firestoreArrays';
import { getActiveFeats } from './featSlotUsage';
import { featNameKey, foundrySlug } from './foundrySlug';
import { COMPANION_FIELDS, COMPANION_SOURCES } from './companionIds';

export const CUSTOM_PACK_STORAGE_KEY = 'pf2e-custom-pack';
export const MAX_CUSTOM_FEAT_REPETITIONS = 20;

const ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const PROFICIENCIES: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const EFFECT_KINDS = new Set([
    'bonus', 'temp-hp', 'set-proficiency', 'resistance', 'weakness', 'size', 'ability-modifier', 'max-dex-cap',
    'focus-point', 'focus-spell', 'innate-spell', 'sense', 'language', 'trained-skill', 'immunity', 'speed', 'extra-damage',
]);
const BONUS_TARGETS = new Set(['skill', 'ability', 'save', 'perception', 'ac', 'initiative', 'speed', 'max-hp', 'attack', 'damage', 'spell-attack', 'spell-dc']);
const BONUS_TYPES = new Set(['status', 'circumstance', 'item', 'untyped']);
const SIZES = new Set(['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan']);

export function emptyCustomPack(): CustomPack {
    return { version: CUSTOM_PACK_VERSION, feats: [], heritages: [], specials: [], backgrounds: [], buffs: [], spells: [] };
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export const customPackArchive = customArchive(CUSTOM_PACK_STORAGE_KEY, emptyCustomPack, data => {
    const { pack, rejected } = sanitizeCustomPack(data);
    return { library: pack, rejected };
}, replaceCustomPack);

let pack: CustomPack | null = null;
let revision = 0;

/** Increments on every change: caches built from the pack (the feat list in the loader) compare it */
export function getCustomPackRevision(): number {
    getCustomPack();
    return revision;
}

export function getCustomPack(): CustomPack {
    return pack ??= customPackArchive.read();
}

const packListeners = new Set<() => void>();
/** Called after every change of the library (the live data arrays of data/index.ts refresh themselves from it). Returns the unsubscribe function. */
export function onCustomPackChange(listener: () => void): () => void {
    packListeners.add(listener);
    return () => { packListeners.delete(listener); };
}
function notifyPackChange(): void {
    for (const l of packListeners) l();
}

/** Replace the whole library (persisted). */
export function setCustomPack(next: CustomPack): void {
    customPackArchive.save(next, getCustomPack);
}

function replaceCustomPack(next: CustomPack): void {
    pack = next;
    revision++;
    notifyPackChange();
}

// Read the actual three keys together, even if the character event arrived first.
export function refreshCustomLibraries(): boolean {
    const gear = customGearArchive.refresh();
    const pets = customPetsArchive.refresh();
    const definitions = customPackArchive.refresh();
    return gear || pets || definitions;
}

export function isCustomLibraryKey(key: string | null): boolean {
    return key === null || key === CUSTOM_PACK_STORAGE_KEY || key === CUSTOM_GEAR_STORAGE_KEY || key === CUSTOM_PETS_STORAGE_KEY;
}

/** A partial or private view of the rules must never replace a complete saved calculation. */
export function canSavePreparedCharacter(character: Character): boolean {
    const referenced = new Set<string>();
    collectCustomIdStrings(character, referenced);
    if (!referenced.size) return true;
    const known = knownCustomIds();
    return customGearArchive.ready() && customPetsArchive.ready() && customPackArchive.ready()
        && [...referenced].every(id => known.has(id));
}

/** Forget the in-memory pack so the next read reloads localStorage (tests, other-tab sync). */
export function resetCustomPackCache(): void {
    customPackArchive.reset();
    pack = null;
    revision++;
    notifyPackChange();
}

export type CustomKind = 'feats' | 'heritages' | 'specials' | 'backgrounds';
type CustomDef = CustomFeat | CustomHeritage | CustomSpecial | CustomBackground;

export function upsertCustomAncestry(def: CustomAncestry): void {
    const current = getCustomPack();
    setCustomPack({ ...current, ancestries: [...(current.ancestries ?? []).filter(d => d.id !== def.id), def] });
}
export function removeCustomAncestry(id: string): void {
    const current = getCustomPack();
    setCustomPack({ ...current, ancestries: (current.ancestries ?? []).filter(d => d.id !== id) });
}
export function upsertCustomClass(def: CustomClass): void {
    const current = getCustomPack();
    setCustomPack({ ...current, classes: [...(current.classes ?? []).filter(d => d.id !== def.id), def] });
}
export function removeCustomClass(id: string): void {
    const current = getCustomPack();
    setCustomPack({ ...current, classes: (current.classes ?? []).filter(d => d.id !== id) });
}

export function upsertCustomDefinition(kind: CustomKind, def: CustomDef): void {
    const current = getCustomPack();
    const list = ((current[kind] ?? []) as CustomDef[]).filter(d => d.id !== def.id);
    setCustomPack({ ...current, [kind]: [...list, def] });
}

export function removeCustomDefinition(kind: CustomKind, id: string): void {
    const current = getCustomPack();
    setCustomPack({ ...current, [kind]: ((current[kind] ?? []) as CustomDef[]).filter(d => d.id !== id) });
}

// ---------------------------------------------------------------------------
// Resolution
// ---------------------------------------------------------------------------

export function isCustomId(id: string | undefined | null): id is string {
    return typeof id === 'string' && id.startsWith(CUSTOM_ID_PREFIX);
}

/** `Mio Talento!` -> `custom:mio-talento` (unique against the existing definitions) */
export function makeCustomId(name: string): string {
    const slug = name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
    const all = new Set([...getCustomPack().feats, ...getCustomPack().heritages, ...getCustomPack().specials, ...getCustomPack().backgrounds, ...(getCustomPack().buffs ?? []), ...(getCustomPack().spells ?? []), ...(getCustomPack().ancestries ?? []), ...(getCustomPack().classes ?? []), ...(getCustomPack().materials ?? [])].map(d => d.id));
    let id = `${CUSTOM_ID_PREFIX}${slug}`;
    for (let i = 2; all.has(id); i++) id = `${CUSTOM_ID_PREFIX}${slug}-${i}`;
    return id;
}

export function getCustomFeats(): CustomFeat[] { return getCustomPack().feats; }
export function getCustomHeritages(): CustomHeritage[] { return getCustomPack().heritages; }
export function getCustomSpecials(): CustomSpecial[] { return getCustomPack().specials; }
export function getCustomBackgrounds(): CustomBackground[] { return getCustomPack().backgrounds; }

export function getCustomSpells(): CustomSpell[] { return getCustomPack().spells ?? []; }
export function upsertCustomSpell(def: CustomSpell): void {
    const current = getCustomPack();
    setCustomPack({ ...current, spells: [...(current.spells ?? []).filter(d => d.id !== def.id), def] });
}
export function removeCustomSpell(id: string): void {
    const current = getCustomPack();
    setCustomPack({ ...current, spells: (current.spells ?? []).filter(d => d.id !== id) });
}

export function getCustomFeatById(id: string | undefined | null): CustomFeat | undefined {
    return id ? getCustomPack().feats.find(f => f.id === id) : undefined;
}
export function getCustomHeritageById(id: string | undefined | null): CustomHeritage | undefined {
    return id ? getCustomPack().heritages.find(h => h.id === id) : undefined;
}
export function getCustomSpecialById(id: string | undefined | null): CustomSpecial | undefined {
    return id ? getCustomPack().specials.find(s => s.id === id) : undefined;
}
export function getCustomAncestries(): CustomAncestry[] { return getCustomPack().ancestries ?? []; }
export function getCustomClasses(): CustomClass[] { return getCustomPack().classes ?? []; }
export function getCustomAncestryById(id: string | undefined | null): CustomAncestry | undefined {
    return id ? getCustomAncestries().find(a => a.id === id) : undefined;
}
/** Classes and ancestries can declare their own traits for their feats. */
export function unknownPackTraits(names: string[], declared: string[] = []) {
    const unknown = names.filter(name => !customTraitId(name));
    if (!unknown.length) return [];
    const origins = [...getCustomClasses(), ...getCustomAncestries()];
    const known = new Set([...declared.map(originTrait), ...origins.flatMap(o => [...originTraits(o), ...o.traits.map(originTrait)])]);
    return unknown.filter(name => !known.has(originTrait(name)));
}

export function getCustomClassById(id: string | undefined | null): CustomClass | undefined {
    return id ? getCustomClasses().find(c => c.id === id) : undefined;
}
/** Both the class picker and dedication tracking compare lowercase trait names. */
export function additionalClassTraits(def?: CustomClass): string[] {
    if (!def?.additionalFeatTraits.length) return [];
    const unknown = new Set(unknownPackTraits(def.additionalFeatTraits));
    return def.additionalFeatTraits.filter(name => !unknown.has(name)).map(name => customTrait(name).toLowerCase());
}
export function getCustomBackgroundById(id: string | undefined | null): CustomBackground | undefined {
    return id ? getCustomPack().backgrounds.find(b => b.id === id) : undefined;
}

// ---------------------------------------------------------------------------
// Requirements
// ---------------------------------------------------------------------------

export function describeCustomRequirement(r: CustomRequirement): string {
    switch (r.type) {
        case 'feat': return r.featName;
        case 'proficiency': return `${r.rank.charAt(0).toUpperCase()}${r.rank.slice(1)} in ${r.skill}`;
        case 'ability': return `${r.ability.charAt(0).toUpperCase()}${r.ability.slice(1)} ${r.score}`;
        case 'special': return r.text;
    }
}

const rankIndex = (p: Proficiency | undefined) => PROFICIENCIES.indexOf(p ?? 'untrained');

/** Requirements the character does not meet (`special` ones cannot be checked: never reported). */
export function getUnmetCustomRequirements(
    character: Character, requirements: CustomRequirement[],
    /** Name of an owned feat by its id (the loader's getFeatById); without it feats match by slug / `custom:<slug>` */
    featNameOf?: (featId: string) => string | undefined,
): CustomRequirement[] {
    return requirements.filter(r => {
        if (r.type === 'ability') return (character.abilityScores?.[r.ability] ?? 10) < r.score;
        if (r.type === 'proficiency') {
            const skill = r.skill.toLowerCase();
            if (skill === 'perception') return rankIndex(character.perception) < rankIndex(r.rank);
            if (skill === 'fortitude' || skill === 'reflex' || skill === 'will') return rankIndex(character.saves?.[skill]) < rankIndex(r.rank);
            return rankIndex(character.skills?.find(s => s.name.toLowerCase() === skill)?.proficiency) < rankIndex(r.rank);
        }
        if (r.type === 'feat') {
            const name = r.featName.trim().toLowerCase();
            const slug = foundrySlug(name);
            return !getActiveFeats(character).some(f => {
                const id = f.featId.toLowerCase();
                const owned = featNameOf?.(f.featId);
                return id === name || id === slug || id === `${CUSTOM_ID_PREFIX}${slug}` || (!!owned && featNameKey(owned) === featNameKey(name));
            });
        }
        return false;
    });
}

// ---------------------------------------------------------------------------
// Sanitizing (import / storage)
// ---------------------------------------------------------------------------

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0) : []);
const value = (v: unknown): number | string => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' ? v : 0);

export function sanitizeCustomEffect(raw: unknown): CustomEffect | null {
    if (!raw || typeof raw !== 'object') return null;
    const e = raw as Record<string, unknown>;
    const kind = e.kind;
    if (typeof kind !== 'string' || !EFFECT_KINDS.has(kind)) return null;
    // Never turn a conditional effect into a permanent grant when importing older definitions.
    const base = {
        ...(typeof e.minLevel === 'number' && e.minLevel > 1 ? { minLevel: Math.trunc(e.minLevel) } : {}),
        ...(typeof e.condition === 'string' && e.condition.trim() ? { condition: e.condition.trim() } : {}),
    };
    switch (kind) {
        case 'bonus': {
            if (!BONUS_TARGETS.has(String(e.target))) return null;
            const type = BONUS_TYPES.has(String(e.bonusType)) ? (e.bonusType as 'status') : 'untyped';
            return {
                kind, target: e.target as 'ac', bonusType: type, value: value(e.value), ...base,
                ...(typeof e.skill === 'string' ? { skill: customSkillId(e.skill) ?? e.skill.toLowerCase() } : {}),
                ...(e.ability === 'all' || ABILITIES.includes(e.ability as AbilityName) ? { ability: e.ability as AbilityName } : {}),
                ...(['fortitude', 'reflex', 'will', 'all'].includes(String(e.save)) ? { save: e.save as 'all' } : {}),
                ...(strList(e.weaponTraits).length ? { weaponTraits: strList(e.weaponTraits).map(customTrait) } : {}),
            };
        }
        case 'temp-hp': return { kind, value: value(e.value), ...base };
        case 'set-proficiency': {
            if (!['skill', 'save', 'perception', 'weapon', 'armor', 'spell-attack', 'spell-dc'].includes(String(e.category)) || !PROFICIENCIES.includes(e.rank as Proficiency)) return null;
            const name = typeof e.name === 'string' ? e.name.toLowerCase() : undefined;
            return { kind, category: e.category as 'skill', rank: e.rank as Proficiency, ...(name ? { name: e.category === 'skill' ? customSkillId(name) ?? name : name } : {}), ...base };
        }
        case 'resistance':
        case 'weakness': {
            if (typeof e.damageType !== 'string' || !e.damageType) return null;
            return { kind, damageType: e.damageType.toLowerCase(), value: value(e.value), ...base };
        }
        case 'immunity': return typeof e.immunityType === 'string' && e.immunityType ? { kind, immunityType: e.immunityType, ...base } : null;
        case 'speed': {
            if (!['swim', 'fly', 'climb', 'burrow'].includes(String(e.move))) return null;
            const v = e.value === 'land' ? 'land' : num(e.value, 0);
            if (v !== 'land' && v <= 0) return null;
            return { kind, move: e.move as 'swim', value: v, ...base };
        }
        case 'extra-damage': {
            if (typeof e.damageType !== 'string' || !e.damageType || ![4, 6, 8, 10, 12].includes(num(e.die))) return null;
            const n = Math.trunc(num(e.diceNumber, 1));
            if (n < 1) return null;
            return {
                kind, diceNumber: n, die: num(e.die) as 6, damageType: e.damageType.toLowerCase(), ...base,
                ...(strList(e.weaponTraits).length ? { weaponTraits: strList(e.weaponTraits).map(customTrait) } : {}),
            };
        }
        case 'size': return SIZES.has(String(e.size)) ? { kind, size: e.size as 'large', ...base } : null;
        case 'ability-modifier': return ABILITIES.includes(e.ability as AbilityName) ? { kind, ability: e.ability as AbilityName, value: num(e.value), ...base } : null;
        case 'max-dex-cap': return { kind, value: num(e.value), ...base };
        case 'focus-point': return { kind, value: num(e.value, 1), ...base };
        case 'focus-spell': return typeof e.spellId === 'string' && e.spellId ? { kind, spellId: e.spellId, ...base } : null;
        case 'innate-spell': {
            if (typeof e.spellId !== 'string' || !e.spellId) return null;
            const tradition = ['arcane', 'divine', 'occult', 'primal'].includes(String(e.tradition)) ? (e.tradition as 'arcane') : 'arcane';
            return {
                kind, spellId: e.spellId, tradition, uses: Math.max(1, num(e.uses, 1)), ...base,
                ...(typeof e.heightenedRank === 'number' ? { heightenedRank: e.heightenedRank } : {}),
                ...(ABILITIES.includes(e.keyAbility as AbilityName) ? { keyAbility: e.keyAbility as AbilityName } : {}),
            };
        }
        case 'sense': {
            if (typeof e.sense !== 'string' || !e.sense) return null;
            return {
                kind, sense: customSenseId(e.sense) ?? e.sense, ...base,
                ...(['precise', 'imprecise', 'vague'].includes(String(e.acuity)) ? { acuity: e.acuity as 'precise' } : {}),
                ...(typeof e.range === 'number' ? { range: e.range } : {}),
            };
        }
        case 'language': return typeof e.language === 'string' && e.language ? { kind, language: customLanguageName(e.language), ...base } : null;
        case 'trained-skill': return typeof e.skill === 'string' && e.skill ? { kind, skill: customSkillId(e.skill) ?? e.skill.toLowerCase(), ...base } : null;
    }
    return null;
}

function sanitizeRequirement(raw: unknown): CustomRequirement | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    if (r.type === 'feat' && typeof r.featName === 'string' && r.featName) return { type: 'feat', featName: r.featName };
    if (r.type === 'proficiency' && typeof r.skill === 'string' && PROFICIENCIES.includes(r.rank as Proficiency)) return { type: 'proficiency', skill: customSkillId(r.skill) ?? r.skill, rank: r.rank as Proficiency };
    if (r.type === 'ability' && ABILITIES.includes(r.ability as AbilityName)) return { type: 'ability', ability: r.ability as AbilityName, score: num(r.score, 10) };
    if (r.type === 'special' && typeof r.text === 'string' && r.text) return { type: 'special', text: r.text };
    return null;
}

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
    };
}

export function sanitizeCustomFeat(raw: unknown): CustomFeat | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    const actionType = ['passive', 'action', 'reaction', 'free'].includes(String(r.actionType)) ? (r.actionType as CustomFeat['actionType']) : 'passive';
    return {
        ...base, actionType,
        ...(actionType === 'action' ? { actionCost: Math.min(3, Math.max(1, num(r.actionCost, 1))) } : {}),
        level: Math.min(20, Math.max(1, Math.trunc(num(r.level, 1)))),
        timesTakable: Math.min(MAX_CUSTOM_FEAT_REPETITIONS, Math.max(0, Math.trunc(num(r.timesTakable, 1)))),
        requirements: (Array.isArray(r.requirements) ? r.requirements : []).map(sanitizeRequirement).filter((x): x is CustomRequirement => !!x),
        ...(['ancestry', 'class', 'skill', 'general', 'archetype', 'bonus'].includes(String(r.category)) ? { category: r.category as CustomFeat['category'] } : {}),
    };
}

export function sanitizeCustomHeritage(raw: unknown): CustomHeritage | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    return base ? { ...base, ...(typeof r.ancestry === 'string' && r.ancestry ? { ancestry: r.ancestry } : {}) } : null;
}

export function sanitizeCustomSpecial(raw: unknown): CustomSpecial | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    const actionType = ['passive', 'action', 'reaction', 'free'].includes(String(r.actionType)) ? (r.actionType as 'action') : undefined;
    return {
        ...base, specialType: str(r.specialType, 'Unassigned') || 'Unassigned',
        level: Math.min(20, Math.max(1, Math.trunc(num(r.level, 1)))),
        ...(actionType ? { actionType } : {}),
        ...(actionType === 'action' ? { actionCost: Math.min(3, Math.max(1, num(r.actionCost, 1))) } : {}),
    };
}

export function sanitizeCustomBackground(raw: unknown): CustomBackground | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    return {
        ...base, skills: strList(r.skills),
        ...(typeof r.lore === 'string' && r.lore ? { lore: r.lore } : {}),
        ...(Array.isArray(r.boosts) ? { boosts: r.boosts.filter((b): b is AbilityName => ABILITIES.includes(b as AbilityName)).slice(0, 2) } : {}),
        ...(typeof r.featId === 'string' && r.featId ? { featId: r.featId } : {}),
        ...(typeof r.featExtra === 'string' && r.featExtra.trim() ? { featExtra: r.featExtra.trim() } : {}),
        ...(typeof r.story === 'string' && r.story.trim() ? { story: r.story } : {}),
        ...(typeof r.source === 'string' && r.source.trim() ? { source: r.source.trim() } : {}),
    };
}

export function sanitizeCustomBuffDef(raw: unknown): CustomBuffDef | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    const duration = typeof r.duration === 'number' && r.duration >= 1 ? Math.trunc(r.duration) : undefined;
    return { ...base, ...(duration ? { duration } : {}) };
}

/** Validates an unknown value as a (partial) pack; invalid entries are dropped and counted. */
export function sanitizeCustomPack(raw: unknown): { pack: CustomPack; rejected: number } {
    const out = emptyCustomPack();
    let rejected = 0;
    if (!raw || typeof raw !== 'object') return { pack: out, rejected };
    const r = raw as Record<string, unknown>;
    const run = <T>(list: unknown, fn: (x: unknown) => T | null): T[] => {
        const result: T[] = [];
        for (const item of Array.isArray(list) ? list : []) {
            const s = fn(item);
            if (s) result.push(s); else rejected++;
        }
        return result;
    };
    out.feats = run(r.feats, sanitizeCustomFeat);
    out.heritages = run(r.heritages, sanitizeCustomHeritage);
    out.specials = run(r.specials, sanitizeCustomSpecial);
    out.backgrounds = run(r.backgrounds, sanitizeCustomBackground);
    out.buffs = run(r.buffs, sanitizeCustomBuffDef);
    out.spells = run(r.spells, sanitizeCustomSpell);
    out.ancestries = run(r.ancestries, x => sanitizeCustomAncestry(x, sanitizeCustomEffect));
    out.classes = run(r.classes, x => sanitizeCustomClass(x, sanitizeCustomEffect));
    out.materials = run(r.materials, sanitizeCustomMaterial);
    return { pack: out, rejected };
}

// ---------------------------------------------------------------------------
// Export / import
// ---------------------------------------------------------------------------

export const CUSTOM_PACK_FILE_TYPE = 'pf2e-custom-pack';

export function exportCustomPackJson(subset: CustomPackSubset = getCustomPack()): string {
    return JSON.stringify({ type: CUSTOM_PACK_FILE_TYPE, ...emptyCustomPack(), ...exportCustomGearSubset(), ...exportCustomPetsSubset(), ...subset });
}

export interface CustomPackImportResult { ok: boolean; added: number; updated: number; rejected: number; error?: string }

/** Merge a subset into the library by id (incoming definitions replace same-id ones unless `overwrite: false`). */
export function mergeCustomPackSubset(subset: unknown, opts: { overwrite?: boolean } = {}): CustomPackImportResult {
    const overwrite = opts.overwrite !== false;
    const { pack: incoming, rejected } = sanitizeCustomPack(subset);
    const current = getCustomPack();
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
    const next: CustomPack = {
        version: CUSTOM_PACK_VERSION,
        feats: merge(current.feats, incoming.feats),
        heritages: merge(current.heritages, incoming.heritages),
        specials: merge(current.specials, incoming.specials),
        backgrounds: merge(current.backgrounds, incoming.backgrounds),
        buffs: merge(current.buffs ?? [], incoming.buffs),
        spells: merge(current.spells ?? [], incoming.spells),
        ancestries: merge(current.ancestries ?? [], incoming.ancestries ?? []),
        classes: merge(current.classes ?? [], incoming.classes ?? []),
        materials: merge(current.materials ?? [], incoming.materials ?? []),
    };
    if (added + updated > 0) setCustomPack(next);
    return { ok: true, added, updated, rejected };
}

/** Parse + validate + merge an exported pack file. */
export function importCustomPackJson(json: string): CustomPackImportResult {
    let data: unknown;
    try { data = JSON.parse(json); } catch { return { ok: false, added: 0, updated: 0, rejected: 0, error: 'invalid-json' }; }
    if (!data || typeof data !== 'object' || (data as { type?: unknown }).type !== CUSTOM_PACK_FILE_TYPE) {
        return { ok: false, added: 0, updated: 0, rejected: 0, error: 'not-a-custom-pack' };
    }
    const result = mergeCustomPackSubset(data);
    const gear = mergeCustomGear(data);
    const pets = mergeCustomPets(data);
    return {
        ...result,
        added: result.added + gear.added + pets.added, updated: result.updated + gear.updated + pets.updated,
        rejected: result.rejected + gear.rejected + pets.rejected,
    };
}

/** Every `custom:` id found anywhere in a value (strings and object keys): spells, materials, gear... referenced by a character or a definition */
function collectCustomIdStrings(value: unknown, out: Set<string>, depth = 0): void {
    if (depth > 14 || value === null || value === undefined) return;
    if (typeof value === 'string') {
        if (value.startsWith(CUSTOM_ID_PREFIX) && !/\s/.test(value)) out.add(value);
        return;
    }
    if (Array.isArray(value)) { for (const v of value) collectCustomIdStrings(v, out, depth + 1); return; }
    if (typeof value === 'object') {
        for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
            if (k === 'customPack') continue; // the bundle itself is not a reference
            if (k.startsWith(CUSTOM_ID_PREFIX) && !/\s/.test(k)) out.add(k);
            collectCustomIdStrings(v, out, depth + 1);
        }
    }
}

/** Every custom definition the character references (feats, heritage, background, specializations, spells, materials, gear) */
export function collectCustomDefinitionsUsed(character: Pick<Character, 'feats' | 'heritageId' | 'backgroundId' | 'classSpecializationId' | 'fighterFlexibility'> & Partial<Pick<Character, 'pets' | 'rangerCompanion' | 'druidCompanion' | 'commanderCompanion' | 'championCompanion'>> &{ ancestryId?: string; classId?: string }): CustomPackSubset & Partial<ReturnType<typeof exportCustomPetsSubset>> & Partial<CustomGearLibrary> {
    const ids = new Set<string>();
    for (const f of character.feats ?? []) if (isCustomId(f.featId)) ids.add(f.featId);
    for (const f of character.fighterFlexibility?.temporaryFeats ?? []) if (isCustomId(f.featId)) ids.add(f.featId);
    if (isCustomId(character.heritageId)) ids.add(character.heritageId);
    if (isCustomId(character.backgroundId)) ids.add(character.backgroundId);
    for (const s of [character.classSpecializationId].flat()) if (isCustomId(s)) ids.add(s);
    const pk = getCustomPack();
    // Custom ancestry / class (and the specials / background feat they grant)
    const ancestry = isCustomId(character.ancestryId) ? (pk.ancestries ?? []).find(a => a.id === character.ancestryId) : undefined;
    const cls = isCustomId(character.classId) ? (pk.classes ?? []).find(c => c.id === character.classId) : undefined;
    if (ancestry) { ids.add(ancestry.id); for (const s of ancestry.specialIds) ids.add(s); }
    if (cls) { ids.add(cls.id); for (const g of cls.specials) ids.add(g.specialId); }
    const bgFeat = pk.backgrounds.find(b => b.id === character.backgroundId)?.featId;
    if (isCustomId(bgFeat)) ids.add(bgFeat);
    // Custom pets the character has (animal companion / eidolon template id, specific familiar id)
    const petIds = new Set<string>();
    for (const pet of character.pets ?? []) {
        const data = pet.data as { type?: string; companionType?: string; customFamiliarId?: string };
        if (isCustomId(data.type)) petIds.add(data.type); // eidolon template
        if (isCustomId(data.companionType)) petIds.add(data.companionType); // animal / other companion template
        if (isCustomId(data.customFamiliarId)) petIds.add(data.customFamiliarId);
    }
    for (const source of COMPANION_SOURCES) {
        const typeId = character[COMPANION_FIELDS[source]]?.companionTypeId;
        if (isCustomId(typeId)) petIds.add(typeId);
    }
    const petLib = exportCustomPetsSubset();
    const pets = petIds.size === 0 ? {} : Object.fromEntries(
        Object.entries(petLib).map(([k, list]) => [k, (list as { id: string }[]).filter(d => petIds.has(d.id))]).filter(([, list]) => (list as unknown[]).length > 0)
    );

    // Spells, materials and gear (weapons / armor / shields): referenced from the equipment, the assigned materials and the
    // spell lists (known / prepared / repertoire / innate / focus...), wherever they sit on the character, plus what the
    // definitions bundled so far reference in turn (a custom feat granting a custom spell, a material activating one...)
    const referenced = new Set<string>();
    collectCustomIdStrings(character, referenced);
    const gear = getCustomGear();
    const gearDefs = [...gear.weapons, ...gear.armors, ...gear.shields];
    const spells = new Set<string>();
    const materials = new Set<string>();
    const gearIds = new Set<string>();
    const includeReferenced = (): boolean => {
        let grew = false;
        for (const d of pk.spells ?? []) if (referenced.has(d.id) && !spells.has(d.id)) { spells.add(d.id); grew = true; }
        for (const d of pk.materials ?? []) if (referenced.has(d.id) && !materials.has(d.id)) { materials.add(d.id); grew = true; }
        for (const d of gearDefs) if (referenced.has(d.id) && !gearIds.has(d.id)) { gearIds.add(d.id); grew = true; }
        return grew;
    };
    const scanIncluded = () => {
        for (const d of [...(pk.spells ?? []), ...(pk.materials ?? []), ...gearDefs]) {
            if (spells.has(d.id) || materials.has(d.id) || gearIds.has(d.id)) collectCustomIdStrings(d, referenced);
        }
        for (const d of [...pk.feats, ...pk.specials, ...pk.heritages, ...pk.backgrounds, ...(pk.ancestries ?? []), ...(pk.classes ?? [])]) {
            if (ids.has(d.id)) collectCustomIdStrings(d, referenced);
        }
    };
    scanIncluded();
    for (let i = 0; i < 6 && includeReferenced(); i++) scanIncluded();
    const mats = (pk.materials ?? []).filter(d => materials.has(d.id));
    const spl = (pk.spells ?? []).filter(d => spells.has(d.id));
    const weapons = gear.weapons.filter(d => gearIds.has(d.id));
    const armors = gear.armors.filter(d => gearIds.has(d.id));
    const shields = gear.shields.filter(d => gearIds.has(d.id));
    // A custom feat can require (by name) another custom feat only as text: nothing transitive to chase
    return {
        ...pets,
        feats: pk.feats.filter(d => ids.has(d.id)),
        heritages: pk.heritages.filter(d => ids.has(d.id)),
        specials: pk.specials.filter(d => ids.has(d.id)),
        backgrounds: pk.backgrounds.filter(d => ids.has(d.id)),
        ...(ancestry ? { ancestries: [ancestry] } : {}),
        ...(cls ? { classes: [cls] } : {}),
        ...(mats.length ? { materials: mats } : {}),
        ...(spl.length ? { spells: spl } : {}),
        ...(weapons.length ? { weapons } : {}),
        ...(armors.length ? { armors } : {}),
        ...(shields.length ? { shields } : {}),
    };
}

/** The character plus the Custom Pack definitions it uses (`customPack`), so a file / cloud copy / link works on another device. */
export function withUsedCustomDefinitions<T extends Pick<Character, 'feats' | 'heritageId' | 'backgroundId' | 'classSpecializationId'> & Partial<Pick<Character, 'pets' | 'rangerCompanion' | 'druidCompanion' | 'commanderCompanion' | 'championCompanion'>> &{ ancestryId?: string; classId?: string }>(character: T): T & { customPack?: ReturnType<typeof collectCustomDefinitionsUsed> } {
    const used = collectCustomDefinitionsUsed(character);
    const has = Object.values(used).some(list => list && list.length > 0);
    return has ? { ...character, customPack: used } : character;
}

/** Older clients also persisted the cloud envelope in browser archives, files and links. */
export function readBundledCharacter(raw: object): Character {
    const decoded = decodeFirestoreDocument(raw as Record<string, unknown>, 'customPack');
    if (!Object.prototype.hasOwnProperty.call(decoded, 'customPack')) return decoded as unknown as Character;
    return absorbBundledCustomDefinitions(decoded) as unknown as Character;
}

/** Moves the definitions bundled in a serialized character into the library (existing ids are kept) and drops the field. */
export function absorbBundledCustomDefinitions<T extends { customPack?: unknown }>(parsed: T): Omit<T, 'customPack'> {
    const { customPack, ...rest } = parsed;
    if (customPack) {
        mergeCustomPackSubset(customPack, { overwrite: false });
        mergeCustomPets(customPack, { overwrite: false });
        mergeCustomGear(customPack, { overwrite: false });
    }
    return rest;
}

/** Ids of every custom definition the library holds (feats, heritages, ..., spells, materials, gear, buffs, pets) */
function knownCustomIds(): Set<string> {
    const pk = getCustomPack();
    const known = new Set<string>();
    for (const list of [pk.feats, pk.heritages, pk.specials, pk.backgrounds, pk.buffs, pk.spells, pk.ancestries, pk.classes, pk.materials]) {
        for (const d of list ?? []) known.add(d.id);
    }
    const gear = getCustomGear();
    for (const d of [...gear.weapons, ...gear.armors, ...gear.shields]) known.add(d.id);
    for (const list of Object.values(getCustomPets())) {
        if (Array.isArray(list)) for (const d of list as { id?: string }[]) if (d?.id) known.add(d.id);
    }
    return known;
}

/**
 * `custom:` ids the character references that the library does not hold (after the bundled definitions were absorbed):
 * the content of a file made on another device without them, or a definition deleted since. The import warns about them
 * instead of letting the content vanish silently.
 */
export function findMissingCustomReferences(character: unknown): string[] {
    const referenced = new Set<string>();
    collectCustomIdStrings(character, referenced);
    const known = knownCustomIds();
    return [...referenced].filter(id => !known.has(id)).sort();
}
