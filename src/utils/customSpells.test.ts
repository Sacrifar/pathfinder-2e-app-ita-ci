import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSpellById, getSpells, getSpellsByTradition } from '../data/pf2e-loader';
import { getAutoHeightenedSpellData, getHeightenedSpellData } from './spellHeightening';
import {
    emptyCustomPack, exportCustomPackJson, getCustomSpells, importCustomPackJson, makeCustomId, removeCustomSpell, resetCustomPackCache, upsertCustomSpell,
} from './customPack';
import { sanitizeCustomSpell } from './customSpells';
import { generateCustomSpellDescription } from './customSpellDescription';
import type { CustomSpell } from '../types/customSpells';

const mk = (over: Partial<CustomSpell> & { name: string }): CustomSpell => ({
    id: makeCustomId(over.name), action: '2', level: 2, lists: ['arcane', 'focus'], traits: ['fire'], range: '30 feet', target: '', area: '20-foot burst',
    duration: '', save: 'basic reflex', description: 'Boom.', damage: { formula: '2d6', type: 'fire', heightenPerRank: '1d6', heightenInterval: 1 }, ...over,
});

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom spells', () => {
    it('appear in getSpells, by id and by tradition, and disappear when removed', () => {
        const base = getSpells().length;
        const s = mk({ name: 'Ember Burst' });
        upsertCustomSpell(s);
        expect(getSpells().length).toBe(base + 1);
        const loaded = getSpellById(s.id)!;
        expect(loaded.rank).toBe(2);
        expect(loaded.castTime).toBe('2');
        expect(loaded.traits).toContain('focus');
        expect(loaded.save).toBe('basic reflex');
        expect(getSpellsByTradition('arcane').some(x => x.id === s.id)).toBe(true);
        expect(getSpellsByTradition('divine').some(x => x.id === s.id)).toBe(false);
        removeCustomSpell(s.id);
        expect(getSpellById(s.id)).toBeUndefined();
        expect(getSpells().length).toBe(base);
    });

    it('heighten: +1d6 per rank above the base rank', () => {
        const s = mk({ name: 'Ember Burst' });
        upsertCustomSpell(s);
        const loaded = getSpellById(s.id)!;
        expect(getHeightenedSpellData(loaded, 2).damage).toBe('2d6 fire');
        expect(getHeightenedSpellData(loaded, 4).damage).toBe('4d6 fire');
    });

    it('cantrip heightening follows the character level', () => {
        const s = mk({ name: 'Spark', level: 0, lists: ['primal'], damage: { formula: '1d4', type: 'electricity', heightenPerRank: '1d4', heightenInterval: 1 } });
        upsertCustomSpell(s);
        const loaded = getSpellById(s.id)!;
        expect(loaded.rank).toBe(0);
        expect(loaded.traits).toContain('cantrip');
        expect(getAutoHeightenedSpellData(loaded, 5).damage).toBe('3d4 electricity');
    });

    it('sanitizer rejects bad ids/names and bad dice, clamps level', () => {
        expect(sanitizeCustomSpell({ id: 'x', name: 'A' })).toBeNull();
        expect(sanitizeCustomSpell({ id: 'custom:a', name: '' })).toBeNull();
        const s = sanitizeCustomSpell({ id: 'custom:a', name: 'A', level: 99, damage: { formula: 'lots', type: 'fire' }, lists: ['arcane', 'bogus'] })!;
        expect(s.level).toBe(10);
        expect(s.damage).toBeUndefined();
        expect(s.lists).toEqual(['arcane']);
    });

    it('export/import with the pack round-trips spells', () => {
        upsertCustomSpell(mk({ name: 'Ember Burst', nameIt: 'Esplosione di Braci' }));
        const json = exportCustomPackJson();
        // storage first: the reset notifies the pack listeners (data/index.ts), which re-read localStorage at once
        localStorage.removeItem('pf2e-custom-pack');
        resetCustomPackCache();
        expect(getCustomSpells()).toHaveLength(0);
        const r = importCustomPackJson(json);
        expect(r.added).toBeGreaterThanOrEqual(1);
        expect(getCustomSpells()[0].nameIt).toBe('Esplosione di Braci');
        expect(emptyCustomPack().spells).toEqual([]);
    });

    it('generates the description in both languages', () => {
        const { id: _id, description: _d, ...fields } = mk({ name: 'Ember Burst' });
        const en = generateCustomSpellDescription(fields, 'en');
        const it = generateCustomSpellDescription(fields, 'it');
        expect(en).toContain('Saving Throw');
        expect(en).toContain('2d6 fire');
        expect(en).toContain('increases by 1d6');
        expect(it).toContain('Tiro salvezza');
        expect(it).toContain('fuoco');
    });

    // La frase italiana del danno e' quella di damageIt: aggettivo per i tipi aggettivali, mai «da mentale»
    it.each([
        ['mental', '2d6', 'Infligge 2d6 danni mentali'], ['spirit', '1', 'Infligge 1 danno spirituale'], ['fire', '2d6', 'Infligge 2d6 danni da fuoco'],
        ['vitality', '2d6', 'Infligge 2d6 danni da vitalità'], ['untyped', '2d6', 'Infligge 2d6 danni senza tipo'], ['sonic', '2d6', 'Infligge 2d6 danni sonori'],
        // Un tipo scritto con la maiuscola (pacchetto importato) e' lo stesso tipo
        ['Mental', '2d6', 'Infligge 2d6 danni mentali'],
    ])('la descrizione italiana del danno %s', (type, formula, sentence) => {
        const fields = mk({ name: 'Spark', damage: { formula, type, heightenPerRank: '', heightenInterval: 1 } as CustomSpell['damage'], save: '' });
        expect(generateCustomSpellDescription(fields, 'it')).toContain(`${sentence}.`);
    });

    it('writes action counts as words ("2 azioni", not a bare "Lancio: 2")', () => {
        const { id: _id, description: _d, ...fields } = mk({ name: 'Ember Burst', action: '2' });
        expect(generateCustomSpellDescription(fields, 'it')).toContain('Lancio: 2 azioni');
        expect(generateCustomSpellDescription(fields, 'en')).toContain('Cast: 2 actions');
        expect(generateCustomSpellDescription({ ...fields, action: '1' }, 'it')).toContain('Lancio: 1 azione;');
    });
});
