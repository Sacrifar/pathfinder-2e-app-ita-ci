/**
 * Custom ancestries: sanitizing (storage / import) and small helpers.
 * The conversion to the loader shape lives in data/customAncestryLoaded.ts.
 */

import type { AbilityName } from '../types/character';
import type { CustomEffect } from '../types/customPack';
import { CUSTOM_ID_PREFIX } from '../types/customPack';
import type { CustomAncestry, CustomAncestrySize } from '../types/customAncestry';
/** Effect sanitizer is injected by customPack.ts (keeps this module free of a circular import) */
type EffectSanitizer = (raw: unknown) => CustomEffect | null;

const ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const SIZES: CustomAncestrySize[] = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];

const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map(x => x.trim()) : []);
const abilityList = (v: unknown, max: number): AbilityName[] =>
    (Array.isArray(v) ? v.filter((x): x is AbilityName => ABILITIES.includes(x as AbilityName)) : []).slice(0, max);
const intIn = (v: unknown, min: number, max: number, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.trunc(v))) : fallback;

export function emptyCustomAncestry(id: string, name = ''): CustomAncestry {
    return {
        id, name, description: '', traits: [], hp: 8, speed: 25, size: 'medium',
        boosts: [], flaws: [], freeBoosts: 1, languages: [], specialIds: [], effects: [],
    };
}

export function sanitizeCustomAncestry(raw: unknown, sanitizeCustomEffect: EffectSanitizer): CustomAncestry | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === 'string' ? r.id : '';
    const name = typeof r.name === 'string' ? r.name.trim() : '';
    if (!name || !id.startsWith(CUSTOM_ID_PREFIX)) return null;
    const effects = (Array.isArray(r.effects) ? r.effects : []).map(sanitizeCustomEffect).filter((e): e is CustomEffect => !!e);
    return {
        id, name,
        ...(typeof r.nameIt === 'string' && r.nameIt ? { nameIt: r.nameIt } : {}),
        description: typeof r.description === 'string' ? r.description : '',
        ...(typeof r.descriptionIt === 'string' && r.descriptionIt ? { descriptionIt: r.descriptionIt } : {}),
        traits: strList(r.traits),
        hp: intIn(r.hp, 0, 99, 8),
        speed: intIn(r.speed, 0, 200, 25),
        size: SIZES.includes(r.size as CustomAncestrySize) ? (r.size as CustomAncestrySize) : 'medium',
        boosts: abilityList(r.boosts, 2),
        flaws: abilityList(r.flaws, 1),
        freeBoosts: intIn(r.freeBoosts, 0, 2, 1),
        languages: strList(r.languages),
        specialIds: strList(r.specialIds).filter(s => s.startsWith(CUSTOM_ID_PREFIX)),
        ...(typeof r.source === 'string' && r.source.trim() ? { source: r.source.trim() } : {}),
        effects,
    };
}
