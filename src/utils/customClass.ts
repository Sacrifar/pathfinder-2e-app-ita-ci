/**
 * Custom classes: sanitizing (storage / import) and small helpers.
 * The conversion to the loader shape / progression lives in data/customClassLoaded.ts.
 */

import type { AbilityName, Proficiency } from '../types/character';
import type { CustomEffect } from '../types/customPack';
import { CUSTOM_ID_PREFIX } from '../types/customPack';
import { customTrait } from './customTerms';
import type { CustomClass, CustomClassDCStep, CustomClassFeature, CustomClassSpecialGrant, CustomClassSpellcasting } from '../types/customClass';
/** Effect sanitizer is injected by customPack.ts (keeps this module free of a circular import) */
type EffectSanitizer = (raw: unknown) => CustomEffect | null;

const ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const PROFICIENCIES: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

export const DEFAULT_CLASS_FEAT_LEVELS = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
export const DEFAULT_SKILL_FEAT_LEVELS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
export const DEFAULT_SKILL_INCREASE_LEVELS = [3, 5, 7, 9, 11, 13, 15, 17, 19];
export const DEFAULT_GENERAL_FEAT_LEVELS = [3, 7, 11, 15, 19];
export const DEFAULT_ANCESTRY_FEAT_LEVELS = [1, 5, 9, 13, 17];

const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map(x => x.trim()) : []);
const intIn = (v: unknown, min: number, max: number, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.trunc(v))) : fallback;
const rank = (v: unknown, fallback: Proficiency): Proficiency => (PROFICIENCIES.includes(v as Proficiency) ? (v as Proficiency) : fallback);
const levels = (v: unknown, fallback: number[]): number[] =>
    Array.isArray(v) ? [...new Set(v.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).map(n => Math.min(20, Math.max(1, Math.trunc(n)))))].sort((a, b) => a - b) : [...fallback];

export function emptyCustomClass(id: string, name = ''): CustomClass {
    return {
        id, name, description: '', traits: [], hp: 8, skillPoints: 3, keyAbilities: ['str'], additionalFeatTraits: [],
        perception: 'trained', fortitude: 'trained', reflex: 'trained', will: 'trained',
        attacks: { simple: 'trained', martial: 'untrained', advanced: 'untrained', unarmed: 'trained' },
        defenses: { unarmored: 'trained', light: 'untrained', medium: 'untrained', heavy: 'untrained' },
        trainedSkills: [],
        classFeatLevels: [...DEFAULT_CLASS_FEAT_LEVELS], skillFeatLevels: [...DEFAULT_SKILL_FEAT_LEVELS],
        skillIncreaseLevels: [...DEFAULT_SKILL_INCREASE_LEVELS], generalFeatLevels: [...DEFAULT_GENERAL_FEAT_LEVELS],
        ancestryFeatLevels: [...DEFAULT_ANCESTRY_FEAT_LEVELS],
        hasClassDC: true, features: [], specials: [], effects: [],
    };
}

/** Class DC steps: level 1-20, rank above untrained, one per level (the last wins), sorted by level. */
function sanitizeClassDCSteps(raw: unknown): CustomClassDCStep[] {
    if (!Array.isArray(raw)) return [];
    const byLevel = new Map<number, CustomClassDCStep>();
    for (const item of raw) {
        if (!item || typeof item !== 'object') continue;
        const r = item as Record<string, unknown>;
        const step = { level: intIn(r.level, 1, 20, 1), rank: rank(r.rank, 'trained') };
        if (step.rank === 'untrained') continue;
        byLevel.set(step.level, step);
    }
    return [...byLevel.values()].sort((a, b) => a.level - b.level);
}

function sanitizeFeature(raw: unknown, sanitizeCustomEffect: EffectSanitizer): CustomClassFeature | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const name = typeof r.name === 'string' ? r.name.trim() : '';
    if (!name) return null;
    return {
        name,
        ...(typeof r.nameIt === 'string' && r.nameIt ? { nameIt: r.nameIt } : {}),
        description: typeof r.description === 'string' ? r.description : '',
        ...(typeof r.descriptionIt === 'string' && r.descriptionIt ? { descriptionIt: r.descriptionIt } : {}),
        level: intIn(r.level, 1, 20, 1),
        effects: (Array.isArray(r.effects) ? r.effects : []).map(sanitizeCustomEffect).filter((e): e is CustomEffect => !!e),
    };
}

function sanitizeGrant(raw: unknown): CustomClassSpecialGrant | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    return typeof r.specialId === 'string' && r.specialId.startsWith(CUSTOM_ID_PREFIX) ? { specialId: r.specialId, level: intIn(r.level, 1, 20, 1) } : null;
}

function sanitizeSpellcasting(raw: unknown): CustomClassSpellcasting | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const r = raw as Record<string, unknown>;
    const slots = Array.isArray(r.slots)
        ? r.slots.slice(0, 20).map(row => (Array.isArray(row) ? row.slice(0, 10).map(n => intIn(n, 0, 9, 0)) : []))
        : [];
    while (slots.length < 20) slots.push([]);
    return {
        tradition: ['arcane', 'divine', 'occult', 'primal'].includes(String(r.tradition)) ? (r.tradition as 'arcane') : 'arcane',
        type: r.type === 'spontaneous' ? 'spontaneous' : 'prepared',
        slots,
    };
}

export function sanitizeCustomClass(raw: unknown, sanitizeCustomEffect: EffectSanitizer): CustomClass | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === 'string' ? r.id : '';
    const name = typeof r.name === 'string' ? r.name.trim() : '';
    if (!name || !id.startsWith(CUSTOM_ID_PREFIX)) return null;
    const keys = (Array.isArray(r.keyAbilities) ? r.keyAbilities : []).filter((a): a is AbilityName => ABILITIES.includes(a as AbilityName)).slice(0, 2);
    const att = (r.attacks && typeof r.attacks === 'object' ? r.attacks : {}) as Record<string, unknown>;
    const def = (r.defenses && typeof r.defenses === 'object' ? r.defenses : {}) as Record<string, unknown>;
    const spellcasting = sanitizeSpellcasting(r.spellcasting);
    return {
        id, name,
        ...(typeof r.nameIt === 'string' && r.nameIt ? { nameIt: r.nameIt } : {}),
        description: typeof r.description === 'string' ? r.description : '',
        ...(typeof r.descriptionIt === 'string' && r.descriptionIt ? { descriptionIt: r.descriptionIt } : {}),
        traits: strList(r.traits),
        hp: intIn(r.hp, 1, 30, 8),
        skillPoints: intIn(r.skillPoints, 0, 20, 3),
        keyAbilities: keys.length ? keys : ['str'],
        additionalFeatTraits: strList(r.additionalFeatTraits).map(customTrait),
        perception: rank(r.perception, 'trained'), fortitude: rank(r.fortitude, 'trained'), reflex: rank(r.reflex, 'trained'), will: rank(r.will, 'trained'),
        attacks: { simple: rank(att.simple, 'trained'), martial: rank(att.martial, 'untrained'), advanced: rank(att.advanced, 'untrained'), unarmed: rank(att.unarmed, 'trained') },
        defenses: { unarmored: rank(def.unarmored, 'trained'), light: rank(def.light, 'untrained'), medium: rank(def.medium, 'untrained'), heavy: rank(def.heavy, 'untrained') },
        trainedSkills: strList(r.trainedSkills),
        classFeatLevels: levels(r.classFeatLevels, DEFAULT_CLASS_FEAT_LEVELS),
        skillFeatLevels: levels(r.skillFeatLevels, DEFAULT_SKILL_FEAT_LEVELS),
        skillIncreaseLevels: levels(r.skillIncreaseLevels, DEFAULT_SKILL_INCREASE_LEVELS),
        generalFeatLevels: levels(r.generalFeatLevels, DEFAULT_GENERAL_FEAT_LEVELS),
        ancestryFeatLevels: levels(r.ancestryFeatLevels, DEFAULT_ANCESTRY_FEAT_LEVELS),
        hasClassDC: r.hasClassDC !== false,
        ...(sanitizeClassDCSteps(r.classDCSteps).length ? { classDCSteps: sanitizeClassDCSteps(r.classDCSteps) } : {}),
        ...(spellcasting ? { spellcasting } : {}),
        features: (Array.isArray(r.features) ? r.features : []).map(f => sanitizeFeature(f, sanitizeCustomEffect)).filter((f): f is CustomClassFeature => !!f),
        specials: (Array.isArray(r.specials) ? r.specials : []).map(sanitizeGrant).filter((g): g is CustomClassSpecialGrant => !!g),
        ...(typeof r.source === 'string' && r.source.trim() ? { source: r.source.trim() } : {}),
        effects: (Array.isArray(r.effects) ? r.effects : []).map(sanitizeCustomEffect).filter((e): e is CustomEffect => !!e),
    };
}
