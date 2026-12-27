import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getWeapons, getFeats } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { applyWeaponInnovation, getInnovationWeaponOptions } from './inventorWeapon';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';

const weaponInnovation = getClassFeatureByName('Weapon Innovation')!.id;
const inventor = (level: number, mods: Array<{ name: string; level: number }>, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level,
        classSpecializationId: weaponInnovation, inventorModifications: mods, ...extra,
    } as Character);
const base = (name: string) => getWeapons().find(w => w.name === name)!;

describe('Inventor weapon innovation', () => {
    it('offers level 0 common weapons, advanced ones only with Advanced Design', () => {
        const plain = getInnovationWeaponOptions(inventor(1, []));
        expect(plain.length).toBeGreaterThan(10);
        expect(plain.every(w => w.category !== 'advanced' && w.level === 0)).toBe(true);
        expect(getInnovationWeaponOptions(inventor(1, [{ name: 'Advanced Design', level: 1 }])).some(w => w.category === 'advanced')).toBe(true);
    });

    it('adds the traits of the initial modification and marks the weapon unique', () => {
        const w = applyWeaponInnovation(inventor(1, [{ name: 'Razor Prongs', level: 1 }]), base('Longsword'));
        expect(w.traits).toEqual(expect.arrayContaining(['tearing', 'trip', 'versatile-s']));
        expect(w.rarity).toBe('unique');
        expect(w.innovation).toBe(true);
    });

    it('Complex Simplicity raises the die and adds the two chosen traits; Dynamic Weighting follows the die', () => {
        const c = inventor(1, [{ name: 'Complex Simplicity', level: 1 }], { inventorWeaponChoices: { complexSimplicity: ['razing', 'versatile-p'] } });
        const w = applyWeaponInnovation(c, base('Club'));
        expect(base('Club').damage).toBe('1d6');
        expect(w.damage).toBe('1d8');
        expect(w.traits).toEqual(expect.arrayContaining(['razing', 'versatile-p']));
        const dw = applyWeaponInnovation(inventor(1, [{ name: 'Dynamic Weighting', level: 1 }]), base('Club'));
        expect(dw.traits).toContain('two-hand-d8');
    });

    it('ignores modifications above the character level and applies breakthrough ones', () => {
        const mods = [{ name: 'Razor Prongs', level: 1 }, { name: 'Aerodynamic Construction', level: 7 }];
        expect(applyWeaponInnovation(inventor(5, mods), base('Longsword')).traits).not.toContain('sweep');
        expect(applyWeaponInnovation(inventor(7, mods), base('Longsword')).traits).toContain('sweep');
    });

    it('Deadly Strike replaces an existing deadly die', () => {
        const c = inventor(15, [{ name: 'Deadly Strike', level: 15 }], { inventorWeaponChoices: { deadlyStrike: 'deadly-d10' } });
        const w = applyWeaponInnovation(c, { ...base('Longsword'), traits: ['deadly-d6'] });
        expect(w.traits).toContain('deadly-d10');
        expect(w.traits).not.toContain('deadly-d6');
    });

    it('Offensive Boost adds 1d6 of the chosen type only to the innovation weapon', () => {
        const c = inventor(9, [], { inventorWeaponChoices: { offensiveBoost: 'fire' } });
        const innov = applyWeaponInnovation(c, base('Longsword'));
        expect(getClassFeatureStrikeDamage(c, innov).dice).toEqual([{ name: 'Offensive Boost', dice: '1d6', damageType: 'fire' }]);
        expect(getClassFeatureStrikeDamage(c, base('Longsword')).dice).toEqual([]);
        expect(getClassFeatureStrikeDamage(inventor(8, [], { inventorWeaponChoices: { offensiveBoost: 'fire' } }), innov).dice).toEqual([]);
    });

    it('conditional traits follow the manual toggles', () => {
        const off = inventor(1, [{ name: 'Segmented Frame', level: 1 }, { name: 'Modular Head', level: 1 }]);
        const w = applyWeaponInnovation(off, base('Longsword'));
        expect(w.traits).toContain('modular');
        expect(w.traits).not.toContain('concealable');
        expect(w.traits).not.toContain('nonlethal');
        const on = inventor(1, [{ name: 'Segmented Frame', level: 1 }, { name: 'Modular Head', level: 1 }],
            { inventorWeaponChoices: { toggles: { 'innovation-collapsed': true, 'nonlethal-modular-head': true } } });
        const w2 = applyWeaponInnovation(on, base('Longsword'));
        expect(w2.traits).toEqual(expect.arrayContaining(['concealable', 'nonlethal']));
    });

    it('Manifold Alloy gives cold iron and silver; Omnirange Stabilizers extends range or drops volley', () => {
        const c = inventor(15, [{ name: 'Manifold Alloy', level: 7 }, { name: 'Omnirange Stabilizers', level: 15 }]);
        const bow = applyWeaponInnovation(c, base('Shortbow'));
        expect(bow.innovationMaterials).toEqual(['cold-iron', 'silver']);
        expect(bow.range).toBe((base('Shortbow').range || 0) + Math.max(50, base('Shortbow').range || 0));
        const vol = applyWeaponInnovation(c, base('Longbow'));
        expect(vol.traits.some(t => t.startsWith('volley'))).toBe(false);
        expect(applyWeaponInnovation(c, base('Longsword')).range ?? 0).toBe(base('Longsword').range ?? 0);
    });

    it('Megaton Strike, Persistent Boost and Boost Modulation', () => {
        const feats = (...ids: string[]) => ids.map(featId => ({ featId, level: 4, source: 'class' })) as unknown as Character['feats'];
        const c = inventor(10, [], { feats: feats('megaton-strike', 'persistent-boost', 'boost-modulation'),
            inventorWeaponChoices: { offensiveBoost: 'fire', boostModulation: ['cold', 'acid'], activeBoost: 'cold' } });
        const innov = { name: 'x', traits: [], range: null, innovation: true, damage: '1d8' } as never;
        const r = getClassFeatureStrikeDamage(c, innov);
        expect(r.dice[0].damageType).toBe('cold');
        const ids = r.optional.map(o => o.id);
        expect(ids).toEqual(expect.arrayContaining(['inventor:megaton-strike', 'inventor:megaton-strike-unstable', 'inventor:persistent-boost']));
        expect(r.optional.find(o => o.id === 'inventor:megaton-strike')!.dice).toBe('2d8');
        // Potenziamento Persistente: 1d8 (description del talento) di tipo persistente, mai 1d6; in italiano «freddo persistente» (il tipo attivo è cold)
        const persistent = r.optional.find(o => o.id === 'inventor:persistent-boost')!;
        expect(getFeats().find(f => f.id === 'persistent-boost')!.description).toContain('1d8 persistent damage');
        // Lotto F1: il persistente non e' piu' un dado del tiro del danno ma un tiro a parte (pulsante «Danno persistente» del Colpo): nessun `dice`, il numero e' in `persistentDice`
        expect(persistent.dice).toBeUndefined();
        expect(persistent.persistent).toBe(true);
        expect(persistent.persistentDice).toBe('1d8');
        expect(persistent.damageType).toBe('cold');
        // La fonte è solo il nome del talento: il pulsante del persistente stampa già importo e tipo
        expect(persistent.source).toBe('Persistent Boost');
        expect(persistent.sourceIt).toBe('Potenziamento Persistente');
    });

    it('Manifold Modifications adds a second initial modification, only while the feat is taken', () => {
        const mods = [{ name: 'Razor Prongs', level: 1 }, { name: 'Pacification Tools', level: 8 }];
        const without = applyWeaponInnovation(inventor(8, mods), base('Longsword'));
        expect(without.traits).not.toContain('nonlethal');
        const feats = [{ featId: 'manifold-modifications', level: 8, source: 'class' }] as unknown as Character['feats'];
        const withFeat = inventor(8, mods, { feats, inventorWeaponChoices: { toggles: { 'nonlethal-pacification-tools': true } } });
        expect(applyWeaponInnovation(withFeat, base('Longsword')).traits).toEqual(expect.arrayContaining(['tearing', 'nonlethal']));
    });
});
