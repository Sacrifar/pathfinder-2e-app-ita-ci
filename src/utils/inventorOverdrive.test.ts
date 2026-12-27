import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getArmor } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import type { EquippedItem } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getGrantedFeatIdsForLevel } from '../data/classGrantedFeats';
import { listOptionalRollModifiers, collectSituationalEffects } from './situationalEffects';
import { getExplodeDamage, getExplodeArea, getOverdriveDamageText } from './inventorInnovation';

const inventor = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level, ...extra } as Character);
const craftingRank = (c: Character) => c.skills.find(s => s.name === 'Crafting')?.proficiency;

describe('Inventor Overdrive ranks', () => {
    it('raises Crafting with Expert / Master / Legendary Overdrive', () => {
        expect(craftingRank(inventor(2))).not.toBe('expert');
        expect(craftingRank(inventor(3))).toBe('expert');
        expect(craftingRank(inventor(7))).toBe('master');
        expect(craftingRank(inventor(15))).toBe('legendary');
    });
});

describe('Inventor Explode / Overdrive values', () => {
    it('Explode deals max(2, level)d6 in a 5-foot emanation, larger with breakthrough/revolutionary', () => {
        expect(getExplodeDamage(inventor(1))).toBe('2d6');
        expect(getExplodeDamage(inventor(9))).toBe('9d6');
        expect(getExplodeArea(inventor(1))).toBe('5-foot emanation');
        expect(getExplodeArea(inventor(7))).toMatch(/10-foot/);
        expect(getExplodeArea(inventor(15))).toMatch(/15-foot/);
    });
    it('Overdrive extra damage is half Int / Int plus the tier bonus', () => {
        expect(getOverdriveDamageText(inventor(1))).toEqual({ success: 'half Int', critical: 'Int' });
        expect(getOverdriveDamageText(inventor(3)).success).toBe('half Int +1');
        expect(getOverdriveDamageText(inventor(7)).success).toBe('half Int +2');
        expect(getOverdriveDamageText(inventor(15)).critical).toBe('Int +3');
    });
});

describe('Inventor breakthrough armor resistances', () => {
    const armorInnovation = getClassFeatureByName('Armor Innovation')!.id;
    const powerSuit = getArmor().find(a => a.name === 'Power Suit')!;
    const worn: EquippedItem = { id: powerSuit.id, name: powerSuit.name, bulk: 2, worn: true };
    const suit = (mods: Array<{ name: string; level: number }>, level: number) =>
        inventor(level, { classSpecializationId: armorInnovation, inventorModifications: mods, equippedArmor: powerSuit.id, equipment: [worn] } as Partial<Character>);
    const res = (c: Character, type: string) => c.resistances.find(r => r.type === type)?.value;

    it('Dense Plating: slashing resistance of half level, full level with Incredible Resistance', () => {
        expect(res(suit([{ name: 'Dense Plating', level: 7 }], 9), 'slashing')).toBe(4);
        expect(res(suit([{ name: 'Dense Plating', level: 7 }, { name: 'Incredible Resistance', level: 15 }], 15), 'slashing')).toBe(15);
    });
    it('Energy Barrier: 2 + half level to every energy type', () => {
        const c = suit([{ name: 'Harmonic Oscillator', level: 1 }, { name: 'Energy Barrier', level: 15 }], 15);
        expect(res(c, 'fire')).toBe(9);
        expect(res(c, 'void')).toBe(9);
    });
    it('Perfect Fortification: precision resistance 2 + half level', () => {
        expect(res(suit([{ name: 'Perfect Fortification', level: 15 }], 15), 'precision')).toBe(9);
    });
    it('Physical Protections: physical resistance of half level', () => {
        const c = suit([{ name: 'Dense Plating', level: 7 }, { name: 'Physical Protections', level: 15 }], 15);
        expect(c.resistances.some(r => r.type === 'physical' && r.value === 7)).toBe(true);
    });
    it('not active without the armor worn', () => {
        const c = inventor(9, { classSpecializationId: armorInnovation, inventorModifications: [{ name: 'Dense Plating', level: 7 }] } as Partial<Character>);
        expect(res(c, 'slashing')).toBeUndefined();
    });
});

describe('Inventor situational armor modifications', () => {
    const armorInnovation = getClassFeatureByName('Armor Innovation')!.id;
    const powerSuit = getArmor().find(a => a.name === 'Power Suit')!;
    const worn: EquippedItem = { id: powerSuit.id, name: powerSuit.name, bulk: 2, worn: true };
    const suit = (mods: Array<{ name: string; level: number }>, equip = true) =>
        inventor(15, { classSpecializationId: armorInnovation, inventorModifications: mods, ...(equip ? { equippedArmor: powerSuit.id, equipment: [worn] } : {}) } as Partial<Character>);

    it('Antimagic Plating offers a +1 circumstance bonus against spells only with the armor worn', () => {
        const names = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Antimagic Plating' || m.name === 'Antimagic Plating');
        expect(names(suit([{ name: 'Antimagic Plating', level: 7 }])).length).toBeGreaterThan(0);
        expect(names(suit([{ name: 'Antimagic Plating', level: 7 }], false))).toHaveLength(0);
    });
    it('every innovation grants Shield Block at level 1 and the Inventor skill feat at level 20', () => {
        const classId = classes.find(c => c.name === 'Inventor')!.id;
        for (const name of ['Weapon Innovation', 'Armor Innovation', 'Construct Innovation']) {
            const id = getClassFeatureByName(name)!.id;
            expect(getGrantedFeatIdsForLevel(classId, id, 1)).toEqual(['shield-block']);
            expect(getGrantedFeatIdsForLevel(classId, id, 20)).toEqual(['shield-block', 'inventor']);
        }
    });
});

describe('Inventor Overdrive: voci situazionali', () => {
    const armor = (toggles: string[]) => inventor(10, { classSpecializationId: getClassFeatureByName('Armor Innovation')!.id, activeToggles: toggles } as Partial<Character>);
    it('ogni esito di Overdrive elenca il bonus al danno una sola volta', () => {
        const groups = collectSituationalEffects(armor([])).groups.filter(g => g.toggle.startsWith('self:effect:overdrive-'));
        expect(groups.map(g => g.toggle).sort()).toEqual(['self:effect:overdrive-critical-success', 'self:effect:overdrive-success']);
        for (const g of groups) expect(g.effects.filter(e => e.source.name === 'Overdrive')).toHaveLength(1);
    });
    it("Overdrive resta offerto col malfunzionamento (non è un'azione instabile)", () => {
        const c = armor(['unstable-malfunction']);
        const groups = collectSituationalEffects(c).groups.filter(g => g.toggle.startsWith('self:effect:overdrive-'));
        expect(groups.map(g => g.toggle).sort()).toEqual(['self:effect:overdrive-critical-success', 'self:effect:overdrive-success']);
        for (const g of groups) expect(g.effects.filter(e => e.source.name === 'Overdrive')).toHaveLength(1);
    });
});

describe('Inventor: testi italiani', () => {
    it('area di Esplosione e nomi delle modifiche sono in italiano', async () => {
        const { getClassFeatureNameIt } = await import('../data/classFeatureNamesIt');
        // Italian text uses metres (5 ft = 1,5 m), like the rest of the Italian UI
        expect(getExplodeArea(inventor(7), 'it')).toBe('emanazione di 1,5/3 m (a scelta)');
        expect(getExplodeArea(inventor(15), 'it')).toBe('emanazione di 1,5/3/4,5 m (a scelta)');
        expect(getExplodeArea(inventor(1), 'it')).not.toMatch(/ft/);
        expect(getExplodeArea(inventor(7))).toMatch(/10-foot/);
        for (const n of ['Rune Capacity', 'Dense Plating', 'Razor Prongs']) expect(getClassFeatureNameIt(n)).toBeTruthy();
    });
});
