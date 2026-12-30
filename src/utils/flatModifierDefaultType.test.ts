/**
 * Lotto K2 (D3): un FlatModifier senza tipo (o `untyped`) è SENZA TIPO come in Foundry, per ogni fonte (talenti, privilegi, aure, oggetti): il tipo che lo rappresenta
 * («penalty», il genere che si cumula) non gareggia con i bonus/penalità di circostanza, status, oggetto. Player Core, «Penalties»: «you always add all your untyped penalties together».
 * I talenti e gli oggetti il cui testo nomina un tipo che il dato Foundry omette lo ricevono dall'errata (fixKnownFeatRules / fixKnownGearRuleTypes): i loro numeri non cambiano.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeats, getGear } from '../data/pf2e-loader';
import { processFeatFlatModifiers } from './recalcModifiers';
import { aggregateTypedModifiers, calculateConditionPenalties } from './conditionModifiers';
import { recalculateCharacter } from './characterRecalculator';
import { getAC } from './sheetStats';

const withFeat = (name: string, activeToggles: string[] = []): Character => {
    const feat = getFeats().find(f => f.name === name)!;
    expect(feat, name).toBeDefined();
    // Guard's Fury senza la Dedizione che richiede non ha effetto
    const dedication = name === "Guard's Fury" ? [{ featId: 'ulfen-guard-dedication', level: 2, source: 'class', slotType: 'class' }] : [];
    return { ...createEmptyCharacter(), level: 8, activeToggles, feats: [...dedication, { featId: feat.rawId || feat.id, level: 1, source: 'class', slotType: 'class' }] } as unknown as Character;
};
const featBuffs = (c: Character) => processFeatFlatModifiers(c).buffs.filter(b => b.source?.startsWith('feat:'));

describe('D3: senza tipo = penalty (cumulabile)', () => {
    it('Barbarian Dedication e Guard\'s Fury in Furia: -1 alla CA senza tipo (non più circostanza)', () => {
        for (const name of ['Barbarian Dedication', "Guard's Fury"]) {
            const ac = featBuffs(withFeat(name, ['self:effect:rage'])).filter(b => b.selector === 'ac');
            expect(ac.map(b => [b.bonus, b.type]), name).toEqual([[-1, 'penalty']]);
        }
    });
    it('la penalità senza tipo si somma a una penalità di circostanza (regola: le penalità senza tipo si sommano sempre)', () => {
        expect(aggregateTypedModifiers([{ type: 'penalty', value: -1 }, { type: 'circumstance', value: -2 }])).toBe(-3);
    });
    it('sulla CA mostrata: il -1 della Furia si somma a un -2 di circostanza alla CA (-3, non il solo -2)', () => {
        const calm = recalculateCharacter(withFeat('Barbarian Dedication'));
        const raging = recalculateCharacter(withFeat('Barbarian Dedication', ['self:effect:rage']));
        const none = calculateConditionPenalties([]);
        // un -2 di circostanza alla CA (come Colto alla sprovvista), messo a mano come buff
        const exposed = (c: Character): Character => ({ ...c, buffs: [...(c.buffs ?? []), { id: 'cp', name: 'Circumstance penalty', bonus: -2, type: 'circumstance', selector: 'ac', source: 'test' }] } as Character);
        expect(getAC(raging, none)).toBe(getAC(calm, none) - 1);
        expect(getAC(exposed(calm), none)).toBe(getAC(calm, none) - 2);
        expect(getAC(exposed(raging), none)).toBe(getAC(calm, none) - 3);
    });
    it('Desperate Wrath (`untyped` esplicito): -1 alla CA e ai tiri salvezza senza tipo', () => {
        const buffs = featBuffs(withFeat('Desperate Wrath', ['self:effect:desperate-wrath']));
        for (const sel of ['ac', 'fortitude', 'reflex', 'will']) expect(buffs.find(b => b.selector === sel)).toMatchObject({ bonus: -1, type: 'penalty' });
    });
});

describe('D3: il testo nomina un tipo che il dato omette: errata, numeri invariati', () => {
    // Né il tratto baluardo né il talento nominano un tipo (AoN, Traits 549: «add a +3 modifier instead of your Dexterity modifier»): come in Foundry, senza tipo
    it('Mighty Bulwark resta senza tipo: il suo +4 si somma a un bonus di circostanza ai Riflessi', () => {
        const flat = (getFeats().find(f => f.name === 'Mighty Bulwark')!.rules ?? []).filter((r: { key?: string }) => r.key === 'FlatModifier') as Array<{ type?: string }>;
        expect(flat.length).toBeGreaterThan(0);
        for (const r of flat) expect(r.type).toBeUndefined();
        expect(aggregateTypedModifiers([{ type: 'penalty', value: 4 }, { type: 'circumstance', value: 2 }])).toBe(6);
    });
    it('talenti: Body Shield, Chemical Trail, Crown of the Saumen Kar, Monumental Maestro = circostanza', () => {
        for (const name of ['Body Shield', 'Chemical Trail', 'Crown of the Saumen Kar', 'Monumental Maestro']) {
            const flat = (getFeats().find(f => f.name === name)!.rules ?? []).filter((r: { key?: string }) => r.key === 'FlatModifier') as Array<{ type?: string }>;
            expect(flat.length, name).toBeGreaterThan(0);
            for (const r of flat) expect(r.type, name).toBe('circumstance');
        }
    });
    it('oggetti: Everair Mask e Token of Salt and Earth = oggetto, Trusty Helmet = circostanza, Bands of Force = oggetto come prima', () => {
        const typeOf = (name: string) => ((getGear().find(g => g.name === name)!.rules ?? []).filter((r: { key?: string }) => r.key === 'FlatModifier') as Array<{ type?: string }>).map(r => r.type);
        const only = (name: string, type: string) => { const t = typeOf(name); expect(t.length, name).toBeGreaterThan(0); expect(t.every(x => x === type), name).toBe(true); };
        for (const n of ['Everair Mask (Lesser)', 'Everair Mask (Moderate)', 'Everair Mask (Greater)', 'Everair Mask (Major)', 'Token of Salt and Earth', 'Bands of Force', 'Bands of Force (Greater)', 'Bands of Force (Major)']) only(n, 'item');
        only('Trusty Helmet', 'circumstance');
    });
    it('un oggetto il cui testo non nomina il tipo (Sun Sight: «+2 bonus») resta senza tipo nel dato, quindi senza tipo sulla scheda', () => {
        const rules = getGear().find(g => g.name === 'Sun Sight')!.rules as Array<{ key?: string; type?: string }>;
        expect(rules.filter(r => r.key === 'FlatModifier').every(r => r.type === undefined)).toBe(true);
    });
});
