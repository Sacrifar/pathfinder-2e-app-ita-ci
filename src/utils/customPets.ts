/**
 * Store of homebrew pets (localStorage `pf2e-custom-pets`), part of the Custom Pack library: exported / imported
 * together with it (see `exportCustomPetsSubset` / `mergeCustomPets`), and converted to the official pet
 * templates so data/pets.ts computes their statistics with the same functions.
 * Only type imports from the data layer: data/pets.ts imports this module.
 */

import type { PetAbility, Proficiency, Speed } from '../types/character';
import {
    CUSTOM_PET_PREFIX, CUSTOM_PETS_VERSION,
    type CustomAnimalCompanion, type CustomCompanionSkill, type CustomEidolon, type CustomEidolonType, type CustomFamiliar,
    type CustomOtherCompanion, type CustomOtherRanks, type CustomPetAbilityText, type CustomPetAttack, type CustomPetAttributes,
    type CustomPetDef, type CustomPetKind, type CustomPetLibrary, type CustomPetSize, type CustomPetTradition,
} from '../types/customPets';
import type { AnimalCompanionTemplate, PetAttackTemplate } from '../data/pets';
import type { EidolonTemplate } from '../data/eidolonTemplates';
import { safeSetItem } from './safeStorage';
import { DAMAGE_TYPES, WEAPON_BASE_DAMAGE_SLUGS } from '../data/damageTypes';
import { FORMER_TRAIT_IT, TRAIT_IT, traitNameIt } from './traitLabel';

export const CUSTOM_PETS_STORAGE_KEY = 'pf2e-custom-pets';
export const CUSTOM_PET_KINDS: CustomPetKind[] = ['animalCompanions', 'familiars', 'eidolons', 'others'];

export const CUSTOM_PET_ATTRIBUTES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export const CUSTOM_PET_SIZES: CustomPetSize[] = ['tiny', 'small', 'medium', 'large', 'huge'];
export const CUSTOM_PET_DICE = ['d4', 'd6', 'd8', 'd10', 'd12'] as const;
export const CUSTOM_COMPANION_SKILLS: CustomCompanionSkill[] = ['acrobatics', 'athletics', 'intimidation', 'stealth', 'survival', 'performance', 'religion', 'warfare-lore'];
const PROFICIENCIES: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const TRADITIONS: CustomPetTradition[] = ['arcane', 'divine', 'occult', 'primal', ''];
const SPEED_KEYS = ['land', 'swim', 'climb', 'fly', 'burrow'] as const;

export function emptyCustomPets(): CustomPetLibrary {
    return { version: CUSTOM_PETS_VERSION, animalCompanions: [], familiars: [], eidolons: [], others: [] };
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let library: CustomPetLibrary | null = null;
let revision = 0;

/** Increments on every change: caches built from the library compare it */
export function getCustomPetsRevision(): number {
    getCustomPets();
    return revision;
}

export function getCustomPets(): CustomPetLibrary {
    if (library) return library;
    let loaded = emptyCustomPets();
    try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CUSTOM_PETS_STORAGE_KEY) : null;
        if (raw) loaded = sanitizeCustomPets(JSON.parse(raw)).library;
    } catch {
        loaded = emptyCustomPets();
    }
    library = loaded;
    return library;
}

export function setCustomPets(next: CustomPetLibrary): void {
    library = sanitizeCustomPets(next).library;
    revision++;
    // storage full / blocked: the in-memory library still works for this session, and the persistent notice warns the user
    // the explicit retry writes the library as it is THEN, not this snapshot
    safeSetItem(CUSTOM_PETS_STORAGE_KEY, JSON.stringify(library), () => JSON.stringify(getCustomPets()));
}

/** Forget the in-memory library so the next read reloads localStorage (tests, other-tab sync). */
export function resetCustomPetsCache(): void {
    library = null;
    revision++;
}

export function upsertCustomPet(kind: CustomPetKind, def: CustomPetDef): void {
    const current = getCustomPets();
    const list = (current[kind] as CustomPetDef[]).filter(d => d.id !== def.id);
    setCustomPets({ ...current, [kind]: [...list, def] });
}

export function removeCustomPet(kind: CustomPetKind, id: string): void {
    const current = getCustomPets();
    setCustomPets({ ...current, [kind]: (current[kind] as CustomPetDef[]).filter(d => d.id !== id) });
}

/** `Il Mio Lupo` -> `custom:il-mio-lupo` (unique among every custom pet) */
export function makeCustomPetId(name: string): string {
    const slug = name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'pet';
    const lib = getCustomPets();
    const all = new Set([...lib.animalCompanions, ...lib.familiars, ...lib.eidolons, ...lib.others].map(d => d.id));
    let id = `${CUSTOM_PET_PREFIX}${slug}`;
    for (let i = 2; all.has(id); i++) id = `${CUSTOM_PET_PREFIX}${slug}-${i}`;
    return id;
}

export const getCustomFamiliarById = (id: string | undefined | null): CustomFamiliar | undefined =>
    id ? getCustomPets().familiars.find(f => f.id === id) : undefined;

// ---------------------------------------------------------------------------
// Sanitizing
// ---------------------------------------------------------------------------

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const int = (v: unknown, fallback: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.trunc(num(v, fallback))));
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map(x => x.trim()) : []);
const rank = (v: unknown, fallback: Proficiency): Proficiency => (PROFICIENCIES.includes(v as Proficiency) ? (v as Proficiency) : fallback);

function sanitizeBase(raw: Record<string, unknown>) {
    const id = str(raw.id);
    const name = str(raw.name).trim();
    if (!name || !id.startsWith(CUSTOM_PET_PREFIX)) return null;
    return {
        id, name,
        ...(str(raw.nameIt).trim() ? { nameIt: str(raw.nameIt).trim() } : {}),
        description: str(raw.description),
        ...(str(raw.descriptionIt).trim() ? { descriptionIt: str(raw.descriptionIt) } : {}),
        traits: strList(raw.traits),
        ...(str(raw.source).trim() ? { source: str(raw.source).trim() } : {}),
    };
}

function sanitizeAttributes(raw: unknown): CustomPetAttributes {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const pick = (k: string) => int(r[k], 0, -5, 12);
    return { str: pick('str'), dex: pick('dex'), con: pick('con'), int: pick('int'), wis: pick('wis'), cha: pick('cha') };
}

function sanitizeSpeed(raw: unknown): Speed {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const speed: Speed = { land: int(r.land, 25, 0, 200) };
    for (const key of SPEED_KEYS) {
        if (key === 'land') continue;
        const v = int(r[key], 0, 0, 200);
        if (v > 0) speed[key] = v;
    }
    return speed;
}

/** Damage types a custom pet attack can deal (keys of the `damage.<type>` UI strings) */
export const CUSTOM_PET_DAMAGE_TYPES: readonly string[] = WEAPON_BASE_DAMAGE_SLUGS;

const withoutAccents = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

// Italian words of the table (damageTypes.ts: «freddo», «spirituale»…) without accents, plus the old synonyms still typed by hand
const DAMAGE_TYPE_ALIASES: Record<string, string> = {
    ...Object.fromEntries(DAMAGE_TYPES.map(d => [withoutAccents(d.it), d.slug])),
    vitale: 'vitality', gelo: 'cold', spirito: 'spirit',
};

/** Normalizes a typed damage type (Italian or English, any case/accents) to the English key; unknown text stays lowercase */
export function normalizeCustomPetDamageType(value: string): string {
    const v = value.trim().toLowerCase();
    if (!v) return 'bludgeoning';
    const plain = v.normalize('NFD').replace(/[̀-ͯ]/g, '');
    return DAMAGE_TYPE_ALIASES[plain] ?? v;
}

function sanitizeAttack(raw: unknown): CustomPetAttack | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const name = str(r.name).trim();
    if (!name) return null;
    return {
        name,
        ...(str(r.nameIt).trim() ? { nameIt: str(r.nameIt).trim() } : {}),
        die: (CUSTOM_PET_DICE as readonly string[]).includes(String(r.die)) ? (r.die as CustomPetAttack['die']) : 'd6',
        damageType: normalizeCustomPetDamageType(str(r.damageType, 'bludgeoning')),
        traits: strList(r.traits).map(t => t.toLowerCase()),
    };
}

const sanitizeAttacks = (raw: unknown): CustomPetAttack[] =>
    (Array.isArray(raw) ? raw : []).map(sanitizeAttack).filter((a): a is CustomPetAttack => !!a).slice(0, 2);

export function sanitizeAbilityText(raw: unknown): CustomPetAbilityText | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const r = raw as Record<string, unknown>;
    const name = str(r.name).trim();
    if (!name) return undefined;
    const actionType = ['passive', 'action', 'reaction', 'free'].includes(String(r.actionType)) ? (r.actionType as CustomPetAbilityText['actionType']) : 'passive';
    return {
        name,
        ...(str(r.nameIt).trim() ? { nameIt: str(r.nameIt).trim() } : {}),
        description: str(r.description),
        ...(str(r.descriptionIt).trim() ? { descriptionIt: str(r.descriptionIt) } : {}),
        actionType,
        ...(actionType === 'action' ? { actionCost: int(r.actionCost, 1, 1, 3) } : {}),
    };
}

const sanitizeAbilityList = (raw: unknown): CustomPetAbilityText[] =>
    (Array.isArray(raw) ? raw : []).map(sanitizeAbilityText).filter((a): a is CustomPetAbilityText => !!a);

const size = (v: unknown, fallback: CustomPetSize): CustomPetSize => (CUSTOM_PET_SIZES.includes(v as CustomPetSize) ? (v as CustomPetSize) : fallback);

export function sanitizeCustomAnimalCompanion(raw: unknown): CustomAnimalCompanion | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    const special = sanitizeAbilityText(r.special);
    const support = sanitizeAbilityText(r.support);
    const advanced = sanitizeAbilityText(r.advanced);
    return {
        ...base,
        hp: int(r.hp, 6, 0, 200),
        size: size(r.size, 'small'),
        canBeLarger: r.canBeLarger === true,
        attributes: sanitizeAttributes(r.attributes),
        attacks: sanitizeAttacks(r.attacks),
        skill: CUSTOM_COMPANION_SKILLS.includes(r.skill as CustomCompanionSkill) ? (r.skill as CustomCompanionSkill) : 'survival',
        senses: str(r.senses),
        ...(special ? { special } : {}),
        ...(support ? { support } : {}),
        ...(advanced ? { advanced } : {}),
        speed: sanitizeSpeed(r.speed),
    };
}

export function sanitizeCustomFamiliar(raw: unknown): CustomFamiliar | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    return { ...base, requiredAbilities: strList(r.requiredAbilities), specials: sanitizeAbilityList(r.specials), awarded: sanitizeAbilityList(r.awarded) };
}

function sanitizeEidolonType(raw: unknown): CustomEidolonType | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const name = str(r.name).trim();
    if (!name) return null;
    return {
        name,
        ...(str(r.nameIt).trim() ? { nameIt: str(r.nameIt).trim() } : {}),
        attributes: sanitizeAttributes(r.attributes),
        acBonus: int(r.acBonus, 2, 0, 10),
        dexCap: int(r.dexCap, 3, 0, 10),
    };
}

export function sanitizeCustomEidolon(raw: unknown): CustomEidolon | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    const types = (Array.isArray(r.types) ? r.types : []).map(sanitizeEidolonType).filter((t): t is CustomEidolonType => !!t).slice(0, 2);
    if (types.length === 0) return null;
    const initial = sanitizeAbilityText(r.initial);
    const symbiosis = sanitizeAbilityText(r.symbiosis);
    const transcendence = sanitizeAbilityText(r.transcendence);
    return {
        ...base,
        tradition: TRADITIONS.includes(r.tradition as CustomPetTradition) ? (r.tradition as CustomPetTradition) : '',
        speed: sanitizeSpeed(r.speed),
        canBeSmall: r.canBeSmall === true,
        skills: strList(r.skills).slice(0, 2),
        senses: str(r.senses),
        ...(initial ? { initial } : {}),
        ...(symbiosis ? { symbiosis } : {}),
        ...(transcendence ? { transcendence } : {}),
        types,
        attacks: sanitizeAttacks(r.attacks),
    };
}

function sanitizeRanks(raw: unknown): CustomOtherRanks {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    return {
        fortitude: rank(r.fortitude, 'trained'), reflex: rank(r.reflex, 'trained'), will: rank(r.will, 'trained'),
        perception: rank(r.perception, 'trained'), unarmored: rank(r.unarmored, 'trained'), unarmed: rank(r.unarmed, 'trained'),
    };
}

export function sanitizeCustomOtherCompanion(raw: unknown): CustomOtherCompanion | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const base = sanitizeBase(r);
    if (!base) return null;
    const special = sanitizeAbilityText(r.special);
    return {
        ...base,
        minLevel: int(r.minLevel, 1, 1, 20),
        hp: int(r.hp, 6, 0, 200),
        size: size(r.size, 'medium'),
        attributes: sanitizeAttributes(r.attributes),
        ranks: sanitizeRanks(r.ranks),
        attacks: sanitizeAttacks(r.attacks),
        senses: str(r.senses),
        ...(special ? { special } : {}),
        speed: sanitizeSpeed(r.speed),
    };
}

/** Validates an unknown value as a (partial) pet library; invalid entries are dropped and counted. */
export function sanitizeCustomPets(raw: unknown): { library: CustomPetLibrary; rejected: number } {
    const out = emptyCustomPets();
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
    out.animalCompanions = run(r.animalCompanions, sanitizeCustomAnimalCompanion);
    out.familiars = run(r.familiars, sanitizeCustomFamiliar);
    out.eidolons = run(r.eidolons, sanitizeCustomEidolon);
    out.others = run(r.others, sanitizeCustomOtherCompanion);
    return { library: out, rejected };
}

// ---------------------------------------------------------------------------
// Export / import (hooked into the Custom Pack export)
// ---------------------------------------------------------------------------

/** Plain fields to merge into the Custom Pack export JSON */
export function exportCustomPetsSubset(source: CustomPetLibrary = getCustomPets()): Omit<CustomPetLibrary, 'version'> {
    return { animalCompanions: source.animalCompanions, familiars: source.familiars, eidolons: source.eidolons, others: source.others };
}

/** Merge pet definitions found in an imported pack file; same-id entries are replaced unless `overwrite: false`. */
export function mergeCustomPets(raw: unknown, opts: { overwrite?: boolean } = {}): { added: number; updated: number; rejected: number } {
    const overwrite = opts.overwrite !== false;
    const { library: incoming, rejected } = sanitizeCustomPets(raw);
    const current = getCustomPets();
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
    if (incoming.animalCompanions.length + incoming.familiars.length + incoming.eidolons.length + incoming.others.length > 0) {
        setCustomPets({
            version: CUSTOM_PETS_VERSION,
            animalCompanions: merge(current.animalCompanions, incoming.animalCompanions),
            familiars: merge(current.familiars, incoming.familiars),
            eidolons: merge(current.eidolons, incoming.eidolons),
            others: merge(current.others, incoming.others),
        });
    }
    return { added, updated, rejected };
}

// ---------------------------------------------------------------------------
// Conversion to the official pet shapes
// ---------------------------------------------------------------------------

const SIZE_ORDER: CustomPetSize[] = ['tiny', 'small', 'medium', 'large', 'huge'];
const slugOf = (id: string) => id.replace(CUSTOM_PET_PREFIX, '');
const csv = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);

/**
 * Traits typed by hand → the trait slugs the cards translate (typed in English or Italian, any case);
 * a word that is not a known trait stays as typed.
 */
function cardTraitsOf(typed: string[]): string[] {
    return [...new Set(typed.map(text => {
        const lower = text.toLowerCase();
        if (traitNameIt(lower)) return lower;
        return Object.keys(TRAIT_IT).find(slug => TRAIT_IT[slug].toLowerCase() === lower) ?? FORMER_TRAIT_IT[lower] ?? text;
    }))];
}

/** Traits the familiar card shows: those of the Custom Pack familiar it was created from */
export const getCustomFamiliarTraits = (customFamiliarId: string | undefined): string[] =>
    cardTraitsOf(getCustomFamiliarById(customFamiliarId)?.traits ?? []);

/** Ability text -> the PetAbility shape of the pet panels (`kind` tells the sheet what it is) */
export function customAbilityToPetAbility(a: CustomPetAbilityText, id: string, kind?: PetAbility['kind'], minLevel?: number): PetAbility {
    return {
        id,
        ...(kind ? { kind } : {}),
        name: a.name,
        nameIt: a.nameIt || a.name,
        description: a.description,
        descriptionIt: a.descriptionIt || a.description,
        type: a.actionType,
        ...(a.actionType === 'action' ? { actionCost: a.actionCost ?? 1 } : {}),
        ...(minLevel ? { minLevel } : {}),
    };
}

function senseAbilities(slug: string, senses: string): PetAbility[] {
    return csv(senses).map((sense, i) => ({
        id: `custom-${slug}-sense-${i}`, kind: 'sense' as const, name: sense, nameIt: sense,
        description: '', descriptionIt: '', type: 'passive' as const,
    }));
}

const attackTemplates = (attacks: CustomPetAttack[]): PetAttackTemplate[] =>
    attacks.map(a => ({ name: a.name, nameIt: a.nameIt || a.name, die: a.die, damageType: a.damageType, traits: a.traits }));

function companionAbilities(slug: string, def: { senses: string; special?: CustomPetAbilityText }, support?: CustomPetAbilityText, advanced?: CustomPetAbilityText): PetAbility[] {
    return [
        ...senseAbilities(slug, def.senses),
        ...(def.special ? [customAbilityToPetAbility(def.special, `custom-${slug}-special`, 'special')] : []),
        ...(support ? [customAbilityToPetAbility(support, `custom-${slug}-support`, 'support')] : []),
        ...(advanced ? [customAbilityToPetAbility(advanced, `custom-${slug}-advanced`, 'advanced-maneuver')] : []),
    ];
}

export function customAnimalCompanionToTemplate(def: CustomAnimalCompanion): AnimalCompanionTemplate {
    const slug = slugOf(def.id);
    const larger = SIZE_ORDER[Math.min(SIZE_ORDER.indexOf(def.size) + 1, SIZE_ORDER.length - 1)];
    return {
        id: def.id,
        name: def.name,
        nameIt: def.nameIt || def.name,
        size: def.size,
        ...(def.canBeLarger && larger !== def.size ? { sizeOptions: [def.size, larger] } : {}),
        speed: def.speed,
        startingHP: def.hp,
        attributes: def.attributes,
        skill: def.skill,
        attacks: attackTemplates(def.attacks),
        specialAbilities: companionAbilities(slug, def, def.support, def.advanced),
        cardTraits: cardTraitsOf(def.traits),
        custom: true,
    };
}

/** "Other companion": no young/mature progression, ranks and minimum level come from the definition */
export function customOtherToTemplate(def: CustomOtherCompanion): AnimalCompanionTemplate {
    const slug = slugOf(def.id);
    return {
        id: def.id,
        name: def.name,
        nameIt: def.nameIt || def.name,
        size: def.size,
        speed: def.speed,
        startingHP: def.hp,
        attributes: def.attributes,
        skill: 'survival',
        attacks: attackTemplates(def.attacks),
        specialAbilities: companionAbilities(slug, def),
        cardTraits: cardTraitsOf(def.traits),
        custom: true,
        minLevel: def.minLevel,
        fixedRanks: {
            fortitude: def.ranks.fortitude, reflex: def.ranks.reflex, will: def.ranks.will,
            perception: def.ranks.perception, unarmored: def.ranks.unarmored, unarmed: def.ranks.unarmed,
        },
    };
}

export function customEidolonToTemplate(def: CustomEidolon): EidolonTemplate {
    const slug = slugOf(def.id);
    const [first, second] = def.types;
    const fixed = (a: CustomPetAttributes) => ({ con: a.con, int: a.int, wis: a.wis, cha: a.cha });
    const abilities: PetAbility[] = [
        ...(def.initial ? [customAbilityToPetAbility(def.initial, `custom-${slug}-initial`, 'initial', 1)] : []),
        ...(def.symbiosis ? [customAbilityToPetAbility(def.symbiosis, `custom-${slug}-symbiosis`, 'symbiosis', 7)] : []),
        ...(def.transcendence ? [customAbilityToPetAbility(def.transcendence, `custom-${slug}-transcendence`, 'transcendence', 17)] : []),
    ];
    return {
        id: def.id,
        name: def.name,
        nameIt: def.nameIt || def.name,
        size: def.canBeSmall ? 'small' : 'medium',
        speed: def.speed,
        attributes: first.attributes,
        acBonus: first.acBonus,
        dexCap: first.dexCap,
        fixedAttributes: fixed(first.attributes),
        dexArray: (second ?? first).attributes,
        dexDefense: { acBonus: (second ?? first).acBonus, dexCap: (second ?? first).dexCap },
        tradition: def.tradition,
        skills: def.skills,
        senses: csv(def.senses),
        attacks: attackTemplates(def.attacks),
        abilities,
        cardTraits: cardTraitsOf(def.traits),
        custom: true,
    };
}

export const getCustomAnimalCompanionTemplates = (): AnimalCompanionTemplate[] => [
    ...getCustomPets().animalCompanions.map(customAnimalCompanionToTemplate),
    ...getCustomPets().others.map(customOtherToTemplate),
];
export const getCustomEidolonTemplates = (): EidolonTemplate[] => getCustomPets().eidolons.map(customEidolonToTemplate);

/** Familiar preset: the abilities to store on the new familiar (specials + awarded) and the ones it starts with selected */
export function getCustomFamiliarKit(def: CustomFamiliar): { abilities: PetAbility[]; selected: string[] } {
    const slug = slugOf(def.id);
    const specials = def.specials.map((a, i) => customAbilityToPetAbility(a, `fam-custom-${slug}-special-${i}`));
    const awarded = def.awarded.map((a, i) => customAbilityToPetAbility(a, `fam-custom-${slug}-awarded-${i}`));
    return { abilities: [...specials, ...awarded], selected: [...def.requiredAbilities, ...specials.map(a => a.id), ...awarded.map(a => a.id)] };
}

/** Ids of custom familiar abilities: they sit outside the daily limit (a specific familiar gets them with its description) */
export const isCustomFamiliarAbility = (id: string): boolean => id.startsWith('fam-custom-');
