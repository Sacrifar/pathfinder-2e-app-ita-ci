import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { classes, getWeapons, getFeats } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getDailyScrollCrafting, getDailyScrollSlots, getScrollEsotericaRank } from './thaumaturgeSimpleFeats';
import { listOptionalRollModifiers } from './situationalEffects';

function copy(name: string, instanceId: string, hands: 1 | 2 = 1): EquippedItem {
    const w = getWeapons().find(x => x.name === name)!;
    return { id: w.id, instanceId, name, bulk: w.bulk, wielded: { hands }, runes: {} };
}
const build = (level: number, extra: Partial<Character>, cls = 'Thaumaturge') =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === cls)!.id, level,
        activeToggles: ['implement-held'], thaumaturgeImplements: { implements: ['weapon'], weaponInstanceId: 'A' }, ...extra } as Character);
function line(c: Character, key: string) {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => 'instanceId' in i && i.instanceId === key)!;
    return getStrikeLine(c, item, { language: 'it', t: k => k });
}

describe('B2090 e B2095 • carta del Colpo', () => {
    it('B2110 • salvataggio senza scelta, una sola arma valida tra spada e spadone', () => {
        for (const level of [7, 3, 7]) {
            const c = build(level, { equipment: [copy('Longsword', 'A'), { ...copy('Greatsword', 'B'), wielded: undefined }],
                thaumaturgeImplements: { implements: ['weapon'] } });
            const strike = line(c, 'A');
            expect.soft(strike.critSpecEnabled).toBe(level === 7);
            const ticks = getWeaponOptionalModifiers(c, strike.weapon, undefined, undefined, 'A');
            expect.soft(ticks.some(t => t.id.includes('implements-interruption'))).toBe(level === 7);
        }
    });
    it('B2113 • il critico del Comandante non si estende ai pugni', () => {
        for (const cls of ['Commander', 'Thaumaturge', 'Wizard']) for (const level of [13, 4, 5, 13]) for (const name of ['Longsword', 'Dagger']) {
            const c = build(level, { equipment: [copy(name, 'A')] }, cls);
            const fist = getEquippedStrikeItems(c, getWeapons()).find(i => i.isFist)!;
            const strike = getStrikeLine(c, fist, { language: 'en', t: k => k });
            expect.soft([strike.critSpecEnabled, !!strike.critSpecEffect], cls + level).toEqual([false, false]);
            expect.soft(line(c, 'A').critSpecEnabled).toBe(cls !== 'Wizard' && level >= 5);
        }
    });
    for (const cls of ['Thaumaturge', 'Commander', 'Wizard']) {
        it(cls + ' • copia impugnata e livello 13 → 4 → 5 → 13', () => {
            const results = [];
            for (const level of [13, 4, 5, 13]) {
                for (const key of ['A', 'B']) {
                    const equipment = [copy('Longsword', key)];
                    const c = build(level, { equipment }, cls);
                    const strike = line(c, key);
                    const off = line(recalculateCharacter({ ...c, activeToggles: [] }), key);
                    results.push([strike.critSpecEnabled, !!strike.critSpecEffect, strike.damageText !== off.damageText]);
                }
            }
            const yes = cls !== 'Wizard';
            const second = cls === 'Commander';
            const damage = cls === 'Thaumaturge';
            const high = [[yes, yes, damage], [second, second, damage]];
            expect(results).toEqual([...high, [false, false, damage], [false, false, damage], ...high, ...high]);
        });
    }
    it('Interruzione solo per la copia scelta, anche fra due armi uguali', () => {
        const c = build(9, { equipment: [copy('Longsword', 'A'), copy('Longsword', 'B')] });
        const ticks = (key: string) => getWeaponOptionalModifiers(c, line(c, key).weapon, undefined, undefined, key)
            .filter(m => m.id.includes('implements-interruption')).length;
        expect([ticks('A'), ticks('B')]).toEqual([1, 0]);
    });
    it('nessun potenziamento con due armi, presa a due mani o spadone', () => {
        for (const level of [1, 5]) {
            for (const equipment of [[copy('Longsword', 'A'), copy('Dagger', 'B')], [copy('Bastard Sword', 'A', 2)], [copy('Greatsword', 'A', 2)]]) {
                const c = build(level, { equipment });
                const off = recalculateCharacter({ ...c, activeToggles: [] });
                for (const w of equipment) expect.soft(line(c, w.instanceId!).damageText).toBe(line(off, w.instanceId!).damageText);
            }
        }
    });
});

it('B2091 • pergamene giornaliere e grado massimo per talento attivo', () => {
    const chain = ['Scroll Esoterica', 'Elaborate Scroll Esoterica', 'Grand Scroll Esoterica'];
    for (const raw of [true, false]) for (const n of [0, 1, 2, 3]) {
        const feats = chain.slice(0, n).map(name => {
            const f = getFeats().find(x => x.name === name)!;
            return { featId: raw ? f.rawId! : f.id, level: f.level, source: 'class' as const };
        });
        const actual = [20, 5, 6, 8, 12, 14, 16, 18, 20].map(level => {
            const c = build(level, { feats });
            return [getDailyScrollSlots(c), getScrollEsotericaRank(c), getDailyScrollCrafting(c)];
        });
        expect.soft(actual).toEqual([7, 0, 1, 2, 3, 4, 5, 6, 7].map(rank => {
            const max = Math.min(rank, [0, 2, 5, 7][n]);
            return [max, max, Array.from({ length: max }, (_, i) => ({ rank: i + 1, count: 1 }))];
        }));
    }
});

it('B2101 • Lanterna solo sulla prova visiva, anche intensificata', () => {
    for (const intense of [false, true]) {
        const c = build(9, { thaumaturgeImplements: { implements: ['lantern'] },
            activeToggles: ['implement-held', 'self:effect:lantern-aura', ...(intense ? ['self:effect:intensify-lantern'] : [])] });
        expect(c.buffs.filter(b => b.selector === 'perception' && b.bonus > 0)).toEqual([]);
        const visual = listOptionalRollModifiers(c).filter(m => m.selectors.includes('perception') && m.conditions.includes('item:trait:visual'));
        expect(visual.map(m => m.bonus)).toEqual([intense ? 2 : 1]);
    }
});

it('B2094 • Regalia in mano, paura sostituita da mentale solo da adepto', () => {
    for (const level of [1, 5, 7, 11, 5, 11]) {
        const c = build(level, { thaumaturgeImplements: { implements: ['regalia', 'tome'], adeptImplements: ['tome'] },
            activeToggles: ['implement-held', 'self:effect:regalia-aura'] });
        const saves = (pg: Character) => listOptionalRollModifiers(pg).filter(m => /Regalia/.test(m.source ?? '') && m.bonus === 1)
            .flatMap(m => m.conditions.filter(a => a === 'item:trait:fear' || a === 'item:trait:mental'));
        expect(saves(c)).toEqual([level < 11 ? 'item:trait:fear' : 'item:trait:mental']);
        expect(saves(recalculateCharacter({ ...c, activeToggles: ['self:effect:regalia-aura'] }))).toEqual([]);
    }
});
