import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { buildCustomBuff, BUFF_RESISTANCE_TYPES, CUSTOM_BUFF_SELECTORS, formatBuffDetail, type CustomBuffForm } from './customBuff';
import { effectsFromBuffForm } from './customBuffLibrary';
import { getBuffBonus } from './conditionModifiers';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';

const fighter = classes.find(c => c.name === 'Fighter')!;
const form = (extra: Partial<CustomBuffForm> = {}): CustomBuffForm => ({
    name: 'Protezione', bonus: 5, type: 'status', selector: 'resistance', duration: '', source: '', condition: '', resistanceType: 'acid', ...extra,
});
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 1, ...extra } as Character);

describe('custom buff: resistance', () => {
    it('buildCustomBuff stores the damage type and ignores bonus type / condition', () => {
        const buff = buildCustomBuff(form({ type: 'penalty', condition: 'solo contro X' }), 'b1')!;
        expect(buff).toMatchObject({ id: 'b1', selector: 'resistance', resistanceType: 'acid', bonus: 5, type: 'status' });
        expect(buff.condition).toBeUndefined();
    });

    it('rejects a resistance buff with no positive value or an unknown damage type', () => {
        expect(buildCustomBuff(form({ bonus: 0 }), 'b1')).toBeNull();
        expect(buildCustomBuff(form({ bonus: -2 }), 'b1')).toBeNull();
        expect(buildCustomBuff(form({ resistanceType: 'banana' }), 'b1')).toBeNull();
        expect(buildCustomBuff(form({ name: '  ' }), 'b1')).toBeNull();
    });

    it('does not add resistanceType to ordinary buffs', () => {
        const buff = buildCustomBuff(form({ selector: 'attack', type: 'circumstance', condition: ' vs paura ' }), 'b2')!;
        expect(buff).toMatchObject({ selector: 'attack', type: 'circumstance', condition: 'vs paura' });
        expect('resistanceType' in buff).toBe(false);
    });

    it('offers the damage types of the resistance modal', () => {
        for (const t of ['fire', 'cold', 'electricity', 'acid', 'poison', 'mental', 'physical', 'slashing', 'piercing', 'bludgeoning', 'all']) {
            expect(BUFF_RESISTANCE_TYPES).toContain(t);
        }
    });

    it('un buff può dare resistenza al sanguinamento, con il suo nome (Player Core p. 409)', () => {
        const buff = buildCustomBuff(form({ resistanceType: 'bleed' }), 'b-bleed')!;
        expect(formatBuffDetail(buff, k => italian[k] ?? k)).toContain('Sanguinamento');
        expect(build({ buffs: [buff] }).resistances?.map(r => `${r.type} ${r.value}`)).toContain('bleed 5');
    });

    it('la resistenza salvata come all comprende il danno mentale, anche dopo il ricalcolo', () => {
        const buff = buildCustomBuff(form({ resistanceType: 'all' }), 'old')!;
        const row = build({ buffs: [JSON.parse(JSON.stringify(buff))] }).resistances.find(r => r.id.includes('old'))!;
        expect(row.type).toBe('all-damage');
        expect(row.exceptions ?? []).not.toContain('mental');
        expect(row.value).toBe(5);
        expect(formatBuffDetail(buff, k => italian[k] ?? k)).toContain('Tutti i danni');
        expect(formatBuffDetail(buff, k => en[k] ?? k)).toContain('All damage');
    });

    it('formatBuffDetail labels resistance buffs with the localized damage type and keeps the source', () => {
        const t = (k: string) => italian[k] ?? k;
        const res = (resistanceType: string) => ({ selector: 'resistance' as const, resistanceType });
        expect(formatBuffDetail(res('acid'), t, 'Pergamena')).toBe('Resistenza: Acido · Pergamena');
        expect(formatBuffDetail(res('acid'), t)).toBe('Resistenza: Acido');
        expect(formatBuffDetail(res('all'), t)).toBe('Resistenza: Tutti i danni');
        expect(formatBuffDetail(res('unknown-type'), t)).toBe('Resistenza: unknown-type');
        expect(formatBuffDetail({ selector: 'attack' }, t, 'Pergamena')).toBe('Pergamena');
        expect(formatBuffDetail({ selector: 'attack' }, t)).toBeUndefined();
    });

    it('shows the resistance only while the buff is on the sheet, without touching manual resistances', () => {
        const manual = { id: 'm1', type: 'fire', value: 3 };
        const buff = buildCustomBuff(form(), 'b3')!;

        const on = build({ resistances: [manual], buffs: [buff] });
        expect(on.resistances.find(r => r.type === 'acid')).toMatchObject({ value: 5, origin: 'derived' });
        expect(on.resistances.find(r => r.type === 'fire')).toMatchObject({ id: 'm1', value: 3 });

        const off = build({ resistances: on.resistances, buffs: [] });
        expect(off.resistances.some(r => r.type === 'acid')).toBe(false);
        expect(off.resistances.find(r => r.type === 'fire')).toMatchObject({ id: 'm1', value: 3 });
    });

    it('keeps the highest value when the same type comes from two sources', () => {
        const weak = buildCustomBuff(form({ bonus: 2 }), 'b4')!;
        const strong = buildCustomBuff(form({ bonus: 7, name: 'Altro' }), 'b5')!;
        const ch = build({ buffs: [weak, strong] });
        expect(ch.resistances.filter(r => r.type === 'acid').map(r => r.value)).toEqual([7]);
    });
});

describe('custom buff: selettori Colpi e CD degli incantesimi', () => {
    it('il modulo offre "Colpi" (strike-attack) e "CD degli incantesimi" (spell-dc), con etichette tradotte', () => {
        const values = CUSTOM_BUFF_SELECTORS.map(s => s.value);
        expect(values).toContain('strike-attack');
        expect(values).toContain('spell-dc');
        expect(new Set(values).size).toBe(values.length);
        for (const s of CUSTOM_BUFF_SELECTORS) {
            expect(en[s.labelKey as keyof typeof en], `${s.labelKey} (en)`).toBeTruthy();
            expect(italian[s.labelKey as keyof typeof italian], `${s.labelKey} (it)`).toBeTruthy();
        }
        expect(italian['situational.selector.spell-dc']).toBe('CD degli incantesimi');
    });

    it('scegliendo "Colpi" il buff salvato ha selector strike-attack; scegliendo la CD, spell-dc', () => {
        expect(buildCustomBuff(form({ selector: 'strike-attack', type: 'circumstance', bonus: 1, name: 'Mira' }), 'b6')).toMatchObject({ selector: 'strike-attack', bonus: 1 });
        expect(buildCustomBuff(form({ selector: 'spell-dc', bonus: 2, name: 'Focus' }), 'b7')).toMatchObject({ selector: 'spell-dc', bonus: 2 });
    });

    it('un buff Colpi conta per i Colpi con arma ma non per attacco con incantesimo o impulso', () => {
        const buff = buildCustomBuff(form({ selector: 'strike-attack', type: 'status', bonus: 1, name: 'Mira' }), 'b8')!;
        expect(getBuffBonus([buff], 'strike-attack')).toBe(1);
        expect(getBuffBonus([buff], 'spell-attack')).toBe(0);
        expect(getBuffBonus([buff], 'impulse-attack')).toBe(0);
    });

    it('"Salva come modello": CD degli incantesimi ha un effetto di libreria, Colpi no (nessun bersaglio equivalente)', () => {
        const f = { bonus: 1, type: 'status' as const, condition: '', resistanceType: 'fire' };
        expect(effectsFromBuffForm({ ...f, selector: 'spell-dc' })).toEqual([{ kind: 'bonus', bonusType: 'status', value: 1, target: 'spell-dc' }]);
        expect(effectsFromBuffForm({ ...f, selector: 'strike-attack' })).toEqual([]);
    });
});
