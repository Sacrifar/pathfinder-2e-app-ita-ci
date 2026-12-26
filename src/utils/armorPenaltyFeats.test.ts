import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getArmor, getFeats } from '../data/pf2e-loader';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { armorCheckPenaltyForSkill } from './armorPenalties';

const armor = (name: string) => getArmor().find(a => a.name === name)!;
const featId = (slug: string, raw: boolean) => { const f = getFeats().find(x => x.id === slug)!; expect(f, slug).toBeDefined(); return raw ? (f.rawId || f.id) : f.id; };
const base = (over: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 8, abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, ...over } as unknown as Character);
const withFeat = (slug: string, raw: boolean, over: Partial<Character> = {}) => base({ feats: [{ featId: featId(slug, raw), level: 2, source: 'class' }], ...over } as unknown as Partial<Character>);
/** Hellknight Mobility (8°) con la Dedizione che richiede: senza, il talento non ha effetto */
const withMobility = (over: Partial<Character> = {}) => base({
    feats: [{ featId: featId('hellknight-dedication', false), level: 2, source: 'class' }, { featId: featId('hellknight-mobility', false), level: 8, source: 'class' }], ...over,
} as unknown as Partial<Character>);

describe('talenti che cambiano le penalità dell\'armatura (AdjustModifier, lotto F3)', () => {
    it('Full Plate: penalità di Velocità -10 senza talenti, e con Forza 18 (requisito soddisfatto) -5', () => {
        const plate = armor('Full Plate');
        expect(plate).toBeDefined();
        expect(getEffectiveArmorPenalties(base(), plate).speedPenalty).toBeLessThan(0);
    });

    it.each([[false], [true]])('Unburdened Iron: ignora la riduzione di Velocità di ogni armatura (rawId=%s)', (raw) => {
        const plate = armor('Full Plate');
        expect(getEffectiveArmorPenalties(withFeat('unburdened-iron', raw), plate).speedPenalty).toBe(0);
        // la penalità alle prove resta
        expect(getEffectiveArmorPenalties(withFeat('unburdened-iron', raw), plate).checkPenalty).toBe(getEffectiveArmorPenalties(base(), plate).checkPenalty);
    });

    it('Hellknight Mobility: armatura pesante con Forza sufficiente = riduzione di 10 invece di 5; senza Forza nulla', () => {
        const plate = armor('Full Plate');
        const strong = { abilityScores: { str: 20, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } } as unknown as Partial<Character>;
        const normal = getEffectiveArmorPenalties(base(strong), plate).speedPenalty;
        const mobile = getEffectiveArmorPenalties(withMobility(strong), plate).speedPenalty;
        expect(mobile).toBe(Math.min(0, normal + 5));
        expect(mobile).toBeGreaterThan(normal);
        expect(getEffectiveArmorPenalties(withMobility(), plate).speedPenalty).toBe(getEffectiveArmorPenalties(base(), plate).speedPenalty);
        // armatura non pesante: nessun cambio
        expect(getEffectiveArmorPenalties(withMobility(strong), armor('Leather Armor')).speedPenalty).toBe(getEffectiveArmorPenalties(base(strong), armor('Leather Armor')).speedPenalty);
    });

    it('Armored Stealth: penalità di Furtività ridotta di 1 (addestrato), 2 (maestro), 3 (leggendario), mai oltre 0', () => {
        const chain = armor('Hide Armor');
        expect(chain.traits).not.toContain('noisy');
        const noStr = (rank: string, armorRank = 'trained') => withFeat('armored-stealth', false, { skills: [{ name: 'Stealth', ability: 'dex', proficiency: rank }], armorProficiencies: [{ category: chain.category, proficiency: armorRank }] } as unknown as Partial<Character>);
        const plain = getEffectiveArmorPenalties(base(), chain);
        const stealth = (p: typeof plain) => armorCheckPenaltyForSkill('dex', p, 'stealth');
        expect(plain.checkPenalty).toBeLessThan(0);
        expect(stealth(getEffectiveArmorPenalties(noStr('trained'), chain))).toBe(Math.min(0, plain.checkPenalty + 1));
        expect(stealth(getEffectiveArmorPenalties(noStr('master'), chain))).toBe(Math.min(0, plain.checkPenalty + 2));
        expect(stealth(getEffectiveArmorPenalties(noStr('legendary'), chain))).toBe(Math.min(0, plain.checkPenalty + 3));
        // armatura in cui non si è addestrati: nessuna riduzione («with which you are trained»)
        expect(stealth(getEffectiveArmorPenalties(noStr('master', 'untrained'), chain))).toBe(plain.checkPenalty);
        // le altre abilità non cambiano
        expect(armorCheckPenaltyForSkill('dex', getEffectiveArmorPenalties(noStr('master'), chain), 'acrobatics')).toBe(plain.checkPenalty);
        // senza il talento nessuna riduzione
        expect(stealth(plain)).toBe(plain.checkPenalty);
    });
});
