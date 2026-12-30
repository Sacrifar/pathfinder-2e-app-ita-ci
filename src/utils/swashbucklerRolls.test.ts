import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem, type WeaponRunes } from '../types';
import { getWeapons, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { setSituationToggle } from './situationalToggles';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { getStrikeTraits } from './championSanctification';
import { applyArmedModifiers, armedStrikeDamage, clearArmedModifiers, previewMissDamageModifier, setArmedModifier } from './optionalRollStore';
import { recalculateCharacter } from './characterRecalculator';
import { getExemplaryFinisherEffect } from './swashbucklerPanache';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { setActiveLanguage } from './defaultLanguage';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const swash = (level: number, feats: string[] = [], panache = false) => {
    const c = recalculateCharacter(setSituationToggle({
        ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler'), level,
        classSpecializationId: 'B7RMnrHwQHlezlJT',
        feats: feats.map(featId => ({ featId, level: getFeatById(featId)!.level, source: 'class' })),
    } as Character, 'self:effect:panache', panache));
    return { ...c, abilityScores: { ...c.abilityScores, str: 16 } };
};
const strike = (c: Character, name: string, runes?: WeaponRunes) => {
    const w = weapon(name);
    return buildWeaponStrikeView(c, w, { id: w.id, instanceId: 'w', runes } as EquippedItem, false, () => '').view;
};
const damage = (formula: string, factor: 1 | 2 | 3 = 1) =>
    armedStrikeDamage('damage', formula, [], 'w', factor, () => true, true, 'piercing');
afterEach(() => { clearArmedModifiers(); setActiveLanguage(null); });

describe('Spadaccino al tiro', () => {
    it('S2: Micidiale una volta sul Pugnale e due sulla Spada da Lato', () => {
        const c = swash(16, ['e8ChYAaQ9Aa8aZES']);
        const dagger = weapon('Dagger');
        expect.soft(getStrikeTraits(dagger.traits, c, dagger)).toContain('deadly-d8');
        for (const [strikingRune, dice] of [[undefined, 1], ['striking', 1], ['greaterStriking', 2], ['majorStriking', 3]] as const) {
            for (const name of ['Rapier', 'Dagger']) {
                const v = strike(c, name, { strikingRune, potencyRune: 2 });
                const tick = v.optionalModifiers!.find(m => m.id.includes('deadly-grace'));
                expect.soft(v.criticalDice).toBe('+' + dice + 'd8');
                for (const factor of [1, 2, 3] as const) {
                    if (tick) setArmedModifier(tick, true, 'w');
                    expect.soft(damage(v.damage, factor).criticalExtra).toBe(factor > 1 && name === 'Rapier' ? '+' + dice + 'd8' : '');
                }
            }
        }
        expect(strike(c, 'Longsword').criticalDice).toBeUndefined();
        expect(strike(c, 'Dart').criticalDice).toBeUndefined();
        expect(strike(swash(15, ['deadly-grace']), 'Dagger').criticalDice).toBeUndefined();
    });

    it('S4: Lama Volante sostituisce il fisso anche invertendo le spunte', () => {
        const v = strike(swash(10, ['flying-blade'], true), 'Dart');
        const mods = v.optionalModifiers!.filter(m => m.id.includes('classFeature:precise-strike:'));
        expect(mods).toHaveLength(2);
        const flat = mods.find(m => !m.dice)!;
        const dice = mods.find(m => m.dice)!;
        for (const m of [flat, dice]) setArmedModifier(m, true, 'w');
        expect.soft(damage(v.damage).formula.replace(/\s/g, '')).toBe('1d4+5+4d6');
        for (const m of [dice, flat]) setArmedModifier(m, true, 'w');
        expect(damage(v.damage).formula.replace(/\s/g, '')).toBe('1d4+5+4');
    });

    it('S3: senza Panache rimane il solo danno ordinario', () => {
        for (const level of [1, 8]) {
            const v = strike(swash(level, ['bleeding-finisher']), 'Rapier');
            expect.soft(v.optionalModifiers!.filter(m => m.conditions.includes('finisher')).map(m => m.id)).toEqual([]);
            expect(v.damage.replace(/\s/g, '')).toBe(level === 1 ? '1d6+5' : '1d6+8');
        }
    });

    it('S3/S4: anche Finalizzatore Letale richiede Panache e sostituisce la precisione', () => {
        const c = swash(18, ['lethal-finisher', 'flying-blade'], true);
        const [pick] = listFeatDailyPicks(c);
        const pg = recalculateCharacter(setFeatDailyPick(c, pick.featId, pick.flag, 'failure'));
        const off = setSituationToggle(pg, 'self:effect:panache', false);
        expect.soft(strike(off, 'Rapier').optionalModifiers!.some(m => m.source === 'Lethal Finisher')).toBe(false);
        for (const name of ['Dart', 'Rapier']) {
            const v = strike(pg, name);
            const mods = v.optionalModifiers!;
            const lethal = mods.find(m => m.source === 'Lethal Finisher')!;
            for (const m of mods.filter(m => m.source === 'Precise Strike')) setArmedModifier(m, true, 'w');
            setArmedModifier(lethal, true, 'w');
            expect.soft(damage(v.damage).formula).toBe(v.damage + (name === 'Dart' ? '+12d6' : '+12d6-6'));
        }
    });

    it('S5: Ginnasta e PAM di Combinazione solo con Panache e arma ammessa', () => {
        for (const panache of [true, false]) {
            const c = swash(9, ['combination-finisher'], panache);
            for (const name of ['Longsword', 'Dart', 'Rapier', 'Dagger']) {
                const mods = strike(c, name).optionalModifiers!;
                const ok = panache && ['Rapier', 'Dagger'].includes(name);
                expect.soft(mods.filter(m => m.id.includes('gymnast-exemplary')).map(m => m.bonus)).toEqual(ok ? [2] : []);
                expect.soft(mods.filter(m => m.mapPenalty).map(m => m.mapPenalty)).toEqual(ok ? [name === 'Dagger' ? 3 : 4] : []);
            }
        }
    });

    it('S8: una sola penalità e il selettore attack la applica', () => {
        for (const panache of [true, false]) {
            const c = swash(8, ['PP1gfRCc1YwnQGxp'], panache);
            for (const name of ['Rapier', 'Dagger', 'Longsword']) {
                const ticks = strike(c, name).optionalModifiers!.filter(m => m.conditions.includes('dual-finisher-second'));
                const ok = panache && name === 'Rapier';
                expect.soft(ticks.length).toBe(ok ? 1 : 0);
                if (ok) {
                    setArmedModifier(ticks[0], true, 'w');
                    expect.soft(applyArmedModifiers('attack', 0, [], 'w').modifier).toBe(-2);
                }
            }
        }
    });

    it('S9: Risposta Opportuna al 19°, fallimento semplice anche senza Panache', () => {
        for (const precise of [false, true]) {
            const c = swash(19, precise ? ['qeLpqH2cMSmIrILV', 'flying-blade'] : ['flying-blade']);
            const failure = (pg: Character, name: string) => strike(pg, name).optionalModifiers!.find(m => m.onFailureOnly);
            expect(failure({ ...c, level: 18 }, 'Rapier')).toBeUndefined();
            expect(failure(c, 'Dart')).toBeUndefined();
            expect(failure(c, 'Longsword')).toBeUndefined();
            const tick = failure(c, 'Rapier')!;
            expect(tick).toBeDefined();
            expect(tick.conditions).toEqual(['opportune-riposte', 'attack-failure']);
            setArmedModifier(tick, true, 'w');
            expect(previewMissDamageModifier('damage', 'w', 0)).toBeFalsy();
            expect(previewMissDamageModifier('damage', 'w', 1)).toMatchObject({ dice: '6d6', [precise ? 'fullOnMiss' : 'halfOnMiss']: true });
        }
    });

    it('S10: Briccone con unità e scadenza', () => {
        const c = { ...swash(9), classSpecializationId: 'XKhg55V7WmpLrvqL' };
        expect(getExemplaryFinisherEffect(c, 'it')).toContain('-3 m alla sua Velocità fino all’inizio del tuo prossimo turno');
        expect(getExemplaryFinisherEffect(c, 'en')).toContain('10-foot');
    });

    it('L1: nomi italiani nei suffissi del tiro', () => {
        const c = swash(16, ['deadly-grace', 'bleeding-finisher', 'dual-finisher'], true);
        const mods = strike(c, 'Rapier').optionalModifiers!;
        setActiveLanguage('it');
        for (const [id, label] of [['gymnast-exemplary-finisher', 'Ginnasta'], ['deadly-grace', 'Grazia Letale'],
            ['bleeding-finisher:bleed', 'sanguinamento'], ['dual-finisher-second', 'secondo Colpo']]) {
            const m = mods.find(t => t.id.endsWith('swashbuckler:' + id))!;
            setArmedModifier(m, true, 'w');
            const suffix = applyArmedModifiers(m.selectors[0], 0, [], 'w').labelSuffix;
            expect.soft(suffix).toContain(label);
            expect.soft(suffix).not.toMatch(/Gymnast|doubled deadly dice|bleed|second Strike/);
        }
    });
});
