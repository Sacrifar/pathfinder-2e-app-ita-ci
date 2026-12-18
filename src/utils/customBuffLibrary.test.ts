import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import type { CustomEffect } from '../types/customPack';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { emptyCustomPack, exportCustomPackJson, getCustomPack, importCustomPackJson, resetCustomPackCache, setCustomPack } from './customPack';
import {
    applyCustomBuffDef, appliedCustomBuffIdOfBuff, buildCustomBuffDef, copyCustomBuffDef, customBuffName, effectsFromBuffForm,
    getCustomBuffDefs, removeAppliedCustomBuff, removeCustomBuffDef, upsertCustomBuffDef,
} from './customBuffLibrary';

const fighter = classes.find(c => c.name === 'Fighter')!;
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 3, ...extra } as Character);

const EFFECTS: CustomEffect[] = [
    { kind: 'bonus', target: 'ac', bonusType: 'status', value: 2 },
    { kind: 'bonus', target: 'save', save: 'will', bonusType: 'status', value: 1 },
    { kind: 'bonus', target: 'skill', skill: 'athletics', bonusType: 'circumstance', value: 3 },
    { kind: 'bonus', target: 'speed', bonusType: 'status', value: 10 },
    { kind: 'temp-hp', value: 7 },
    { kind: 'resistance', damageType: 'fire', value: 5 },
];

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom buff library store', () => {
    it('saves, edits, copies, deletes and survives a pack reload', () => {
        const def = buildCustomBuffDef({ name: 'Benedizione', nameIt: 'Benedizione IT', description: 'd', descriptionIt: 'di', effects: EFFECTS })!;
        expect(def.id).toBe('custom:benedizione');
        upsertCustomBuffDef(def);
        upsertCustomBuffDef({ ...def, description: 'nuovo' });
        expect(getCustomBuffDefs()).toHaveLength(1);

        const copy = copyCustomBuffDef(def, 'copia');
        expect(copy.id).not.toBe(def.id);
        upsertCustomBuffDef(copy);
        expect(getCustomBuffDefs()).toHaveLength(2);

        resetCustomPackCache(); // reload from localStorage
        const reloaded = getCustomBuffDefs().find(b => b.id === def.id)!;
        expect(reloaded.effects).toEqual(EFFECTS);
        expect(reloaded.description).toBe('nuovo');
        expect(customBuffName(reloaded, 'it')).toBe('Benedizione IT');
        expect(customBuffName(reloaded, 'en')).toBe('Benedizione');

        removeCustomBuffDef(def.id);
        expect(getCustomBuffDefs().map(b => b.id)).toEqual([copy.id]);
    });

    it('is exported and imported with the pack; older packs without buffs load', () => {
        upsertCustomBuffDef(buildCustomBuffDef({ name: 'Inno', effects: [EFFECTS[0]] })!);
        const json = exportCustomPackJson();
        setCustomPack(emptyCustomPack());
        expect(getCustomBuffDefs()).toHaveLength(0);
        expect(importCustomPackJson(json)).toMatchObject({ ok: true, added: 1 });
        expect(getCustomBuffDefs()[0].name).toBe('Inno');

        localStorage.setItem('pf2e-custom-pack', JSON.stringify({ version: 1, feats: [], heritages: [], specials: [], backgrounds: [] }));
        resetCustomPackCache();
        expect(getCustomPack().buffs).toEqual([]);
    });

    it('needs a name', () => {
        expect(buildCustomBuffDef({ name: '  ', effects: [] })).toBeNull();
    });
});

describe('effectsFromBuffForm', () => {
    const form = { bonus: 1, type: 'status' as const, selector: 'attack' as const, condition: '', resistanceType: 'fire' };
    it('maps the quick form to effects', () => {
        expect(effectsFromBuffForm(form)).toEqual([{ kind: 'bonus', bonusType: 'status', value: 1, target: 'attack' }]);
        expect(effectsFromBuffForm({ ...form, selector: 'fortitude' })[0]).toMatchObject({ target: 'save', save: 'fortitude' });
        expect(effectsFromBuffForm({ ...form, selector: 'all-saves', type: 'penalty', condition: 'x' })[0])
            .toMatchObject({ target: 'save', save: 'all', bonusType: 'untyped', condition: 'x' });
        expect(effectsFromBuffForm({ ...form, selector: 'resistance', bonus: 5 })).toEqual([{ kind: 'resistance', damageType: 'fire', value: 5 }]);
    });
});

describe('applied library buff changes the sheet', () => {
    it('multi-effect buff changes AC, save, skill, speed, temp HP and resistance; removing restores them', () => {
        const base = build();
        const def = buildCustomBuffDef({ name: 'Benedizione', effects: EFFECTS })!;
        const on = recalculateCharacter(applyCustomBuffDef(base, def));

        expect(on.customBuffs).toHaveLength(1);
        expect(getBuffBonus(on.buffs, 'ac') - getBuffBonus(base.buffs, 'ac')).toBe(2);
        expect(getBuffBonus(on.buffs, 'will')).toBe(1);
        expect(getBuffBonus(on.buffs, 'skill-athletics')).toBe(3);
        expect(getBuffBonus(on.buffs, 'speed')).toBe(10);
        expect(on.hitPoints.temporary).toBeGreaterThanOrEqual(7);
        expect(on.resistances?.some(r => r.type === 'Fire' && r.value === 5)).toBe(true);
                const buffRow = on.buffs!.find(b => b.selector === 'ac')!;
        expect(appliedCustomBuffIdOfBuff(on, buffRow)).toBe(on.customBuffs![0].id);

        // stored library survives; the sheet keeps its own snapshot even if the definition changes later
        upsertCustomBuffDef(def);
        const off = recalculateCharacter(removeAppliedCustomBuff(on, on.customBuffs![0].id));
        expect(getBuffBonus(off.buffs, 'ac')).toBe(getBuffBonus(base.buffs, 'ac'));
        expect(getBuffBonus(off.buffs, 'will')).toBe(0);
        expect(getBuffBonus(off.buffs, 'skill-athletics')).toBe(0);
        expect(on.hitPoints.temporary).toBeGreaterThan(off.hitPoints.temporary);
        expect(off.resistances?.some(r => r.type === 'Fire')).toBeFalsy();
        expect(off.buffs?.some(b => b.selector === 'speed' && b.bonus === 10)).toBeFalsy();
    });
});
