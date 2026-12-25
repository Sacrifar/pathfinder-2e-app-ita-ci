import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { emptyCustomPack, exportCustomPackJson, importCustomPackJson, resetCustomPackCache, sanitizeCustomEffect, setCustomPack } from './customPack';
import { emptyCustomClass, sanitizeCustomClass } from './customClass';
import { customClassDCByLevel } from '../data/customClassLoaded';

const CLASS_ID = 'custom:dc-warden';

const warden = () => ({
    ...emptyCustomClass(CLASS_ID, 'DC Warden'), hp: 8, keyAbilities: ['str' as const],
    classDCSteps: [{ level: 11, rank: 'expert' as const }, { level: 19, rank: 'master' as const }],
});

function build(level: number): Character {
    const c = createEmptyCharacter();
    c.level = level;
    c.classId = CLASS_ID;
    c.abilityBoosts = { ancestry: [], background: [], class: 'str', free: [], levelUp: {} };
    return c;
}

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
    setCustomPack({ ...emptyCustomPack(), classes: [warden()] });
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom class: class DC progression', () => {
    it('sanitizer keeps valid steps sorted, one per level, drops untrained', () => {
        const c = sanitizeCustomClass({ id: CLASS_ID, name: 'X', classDCSteps: [
            { level: 19, rank: 'master' }, { level: 11, rank: 'expert' }, { level: 11, rank: 'legendary' }, { level: 5, rank: 'untrained' }, { level: 40, rank: 'bogus' }, 'junk',
        ] }, sanitizeCustomEffect)!;
        expect(c.classDCSteps).toEqual([{ level: 11, rank: 'legendary' }, { level: 19, rank: 'master' }, { level: 20, rank: 'trained' }]);
        expect(sanitizeCustomClass({ id: CLASS_ID, name: 'X' }, sanitizeCustomEffect)!.classDCSteps).toBeUndefined();
    });

    it('per-level table: trained by default, steps raise it, none without a class DC', () => {
        const levels = customClassDCByLevel(warden());
        expect([1, 10, 11, 18, 19, 20].map(l => levels[l - 1])).toEqual([1, 1, 2, 2, 3, 3]);
        expect(customClassDCByLevel({ ...warden(), hasClassDC: false }).every(v => v === 0)).toBe(true);
        expect(customClassDCByLevel({ ...warden(), classDCSteps: undefined }).every(v => v === 1)).toBe(true);
    });

    it('recalculation follows the steps and lowering the level lowers the rank again', () => {
        const rank = (c: Character) => c.classDCProficiency;
        const l1 = recalculateCharacter(build(1));
        expect(rank(l1)).toBe('trained');
        const l11 = recalculateCharacter({ ...l1, level: 11 });
        expect(rank(l11)).toBe('expert');
        const l19 = recalculateCharacter({ ...l11, level: 19 });
        expect(rank(l19)).toBe('master');
        expect(rank(recalculateCharacter({ ...l19, level: 5 }))).toBe('trained');
        expect(rank(recalculateCharacter({ ...l19, level: 12 }))).toBe('expert');
    });

    it('round trips through export / import', () => {
        const json = exportCustomPackJson();
        setCustomPack(emptyCustomPack());
        expect(importCustomPackJson(json).ok).toBe(true);
        expect(rankAfterImport()).toBe('expert');
    });
});

function rankAfterImport() {
    return recalculateCharacter(build(11)).classDCProficiency;
}
