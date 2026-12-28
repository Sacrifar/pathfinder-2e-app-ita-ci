import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EidolonData } from '../types';
import {
    computeEidolonCombat,
    createEidolon,
    eidolonTemplates,
    getEidolonAttributes,
    getEidolonById,
} from '../data/pets';
import { EIDOLON_TYPES } from './summonerEidolon';
import { calculateEidolonStats, isEidolonPet } from './petStats';
import { getEidolonFeatEffects, reinforceEidolonResistance } from './eidolonFeats';

const master = (level: number, featSlugs: string[] = []): Character => ({
    ...createEmptyCharacter(),
    level,
    feats: featSlugs.map(featId => ({ featId, level: 1, source: 'class' as const })),
});

const eidolon = (type: string, level: number, patch: Partial<EidolonData> = {}) => {
    const pet = createEidolon('Test', type, level);
    if (!isEidolonPet(pet)) throw new Error('expected eidolon');
    return { ...pet, data: { ...pet.data, ...patch } };
};

describe('Remaster eidolon types (Impossible Magic)', () => {
    it('has a template for each of the 15 types, in line with the class-feature list', () => {
        expect(eidolonTemplates.map(t => t.id).sort()).toEqual(Object.keys(EIDOLON_TYPES).sort());
        for (const t of eidolonTemplates) {
            expect(t.nameIt, t.id).toBeTruthy();
            expect(t.skills.length, t.id).toBeGreaterThan(0);
            expect(t.abilities.map(a => a.minLevel), t.id).toEqual([1, 7, 17]);
            for (const a of t.abilities) expect(a.descriptionIt, a.id).toBeTruthy();
            // tradition agrees with the class-feature table (the dragon chooses its own)
            expect(t.tradition, t.id).toBe(EIDOLON_TYPES[t.id as keyof typeof EIDOLON_TYPES].tradition);
        }
    });

    it('key attribute: Strength +4/+2 (AC +2, Dex cap 3) or Dexterity +4/+2 (AC +1, cap 4)', () => {
        const aberrant = getEidolonById('aberrant')!;
        expect(getEidolonAttributes(aberrant, 1)).toEqual({ str: 4, dex: 2, con: 2, int: 1, wis: 1, cha: -1 });
        expect(getEidolonAttributes(aberrant, 1, {}, { keyAttribute: 'dex' })).toEqual({ str: 2, dex: 4, con: 2, int: 1, wis: 1, cha: -1 });
        // AC 10 + min(2, 3) + 2 + trained (2 + 1) = 17; with Dex key 10 + min(4, 4) + 1 + 3 = 18
        expect(computeEidolonCombat(aberrant, 1).armorClass).toBe(17);
        expect(computeEidolonCombat(aberrant, 1, {}, { keyAttribute: 'dex' }).armorClass).toBe(18);
        const dex = computeEidolonCombat(aberrant, 1, {}, { keyAttribute: 'dex' });
        expect(dex.saves.reflex.modifier).toBe(4 + 3);
        expect(dex.attacks[0].attackBonus).toBe(2 + 3); // the primary attack is Strength-based
    });

    it('elemental and swarm have their own Dexterity array', () => {
        expect(getEidolonAttributes(getEidolonById('elemental')!, 1, {}, { keyAttribute: 'dex' }))
            .toEqual({ str: 1, dex: 4, con: 3, int: 0, wis: 1, cha: 0 });
        expect(getEidolonAttributes(getEidolonById('swarm')!, 1, {}, { keyAttribute: 'dex' }))
            .toEqual({ str: 2, dex: 4, con: 3, int: 0, wis: 1, cha: -1 });
    });

    it('Eidolon Transcendence raises one attribute by 1 from level 17', () => {
        const beast = getEidolonById('beast')!;
        const options = { transcendenceBoost: 'cha' as const };
        expect(getEidolonAttributes(beast, 16, {}, options).cha).toBe(0);
        expect(getEidolonAttributes(beast, 17, {}, options).cha).toBe(1);
    });

    it('old stored phantom eidolons resolve to the anger phantom', () => {
        expect(getEidolonById('phantom')?.id).toBe('anger-phantom');
    });

    it('attack forms: primary trait and damage types are the player choice', () => {
        const combat = computeEidolonCombat(getEidolonById('beast')!, 1, {}, {
            primaryDamageType: 'piercing', primaryTrait: 'trip', secondaryDamageType: 'slashing',
        });
        expect(combat.attacks[0]).toMatchObject({ damageType: 'piercing', traits: ['trip'] });
        expect(combat.attacks[1]).toMatchObject({ damageType: 'slashing', traits: ['agile', 'finesse'] });
    });
});

describe('evolution feats and link cantrips on the eidolon', () => {
    const build = (type: string, level: number, featSlugs: string[], patch: Partial<EidolonData> = {}) => {
        const m = master(level, featSlugs);
        const pet = eidolon(type, level, patch);
        return calculateEidolonStats(pet, m)!;
    };

    it('Alacritous Action, Evolution Surge, Amphibious Form and Airborne Form change the Speeds', () => {
        const stats = build('beast', 12, ['alacritous-action', 'amphibious-form', 'airborne-form'], { surgeSpeed: true });
        expect(stats.speed).toMatchObject({ land: 55, swim: 25, fly: 55 });
    });

    it('Hulking / Towering Size set size and reach', () => {
        expect(build('beast', 8, ['hulking-size'])).toMatchObject({ size: 'large', reach: 10 });
        expect(build('beast', 12, ['hulking-size', 'towering-size'])).toMatchObject({ size: 'huge', reach: 15 });
    });

    it('Energy Heart / Dual / Energy Resistance: damage type, versatile trait and resistances', () => {
        const patch = { evolution: { energyTypes: ['fire', 'cold'] } };
        const half = build('beast', 6, ['energy-heart', 'dual-energy-heart'], patch);
        expect(half.attacks[0].damageType).toBe('fire');
        expect(half.attacks[0].traits).toContain('versatile-cold');
        expect(half.resistances).toEqual(['fire 3', 'cold 3']);
        expect(build('beast', 8, ['energy-heart', 'dual-energy-heart', 'energy-resistance'], patch).resistances)
            .toEqual(['fire 8', 'cold 8']);
    });

    it('Resilient Shell resistance 5 (6 from level 17); Ever-Vigilant Senses +2 Perception', () => {
        expect(build('beast', 14, ['resilient-shell']).resistances).toEqual(['physical 5']);
        expect(build('beast', 17, ['resilient-shell']).resistances).toEqual(['physical 6']);
        const plain = build('beast', 16, []).perception.modifier;
        expect(build('beast', 16, ['ever-vigilant-senses']).perception.modifier).toBe(plain + 2);
    });

    it('Spell-Repelling Form: +1 to saves only while the toggle is on', () => {
        const off = build('beast', 14, ['spell-repelling-form']).saves.will.modifier;
        const on = build('beast', 14, ['spell-repelling-form'], { saveVsMagic: true }).saves.will.modifier;
        expect(on).toBe(off + 1);
    });

    it('Ranged Combatant adds a 1d4 ranged attack with the chosen damage type', () => {
        const stats = build('beast', 4, ['ranged-combatant'], { evolution: { rangedDamageType: 'fire' } });
        expect(stats.attacks).toHaveLength(3);
        expect(stats.attacks[2]).toMatchObject({ damageType: 'fire', traits: expect.arrayContaining(['propulsive']) });
        expect(stats.attacks[2].damage).toMatch(/^1d4/);
    });

    // Elemental Core (Foundry): «Your eidolon and all their unarmed attacks gain the trait of the chosen element»; Ranged Combatant's
    // attack is a ranged unarmed attack, so it gains it too (and with fire, the +1 fire of the core: petStrikeOptions reads the trait)
    it('elemental eidolon: the element trait goes on every unarmed attack, the Ranged Combatant one included', () => {
        const fire = build('elemental', 4, ['ranged-combatant'], { evolution: { element: 'fire', rangedDamageType: 'bludgeoning' } });
        expect(fire.attacks).toHaveLength(3);
        expect(fire.attacks.map(a => a.traits?.filter(trait => trait === 'fire'))).toEqual([['fire'], ['fire'], ['fire']]);
        expect(fire.attacks[2].traits).toEqual(expect.arrayContaining(['propulsive', 'range-increment-30']));
        const air = build('elemental', 4, ['ranged-combatant'], { evolution: { element: 'air' } });
        expect(air.attacks.every(a => a.traits?.includes('air'))).toBe(true);
        expect(build('beast', 4, ['ranged-combatant']).attacks[2].traits).not.toContain('fire');
    });

    it('boost eidolon: +2 status to damage; reinforce eidolon: +1 AC and saves, resistance half the rank', () => {
        const plain = build('beast', 9, []);
        const boost = build('beast', 9, [], { spellEffect: 'boost' });
        expect(boost.attacks[0].damage).not.toBe(plain.attacks[0].damage);
        const reinforced = build('beast', 9, [], { spellEffect: 'reinforce' });
        expect(reinforced.armorClass).toBe(plain.armorClass + 1);
        expect(reinforced.saves.fortitude.modifier).toBe(plain.saves.fortitude.modifier + 1);
        expect(reinforced.resistances).toEqual(['all 2']);
        expect(reinforceEidolonResistance(1)).toBe(1);
        expect(reinforceEidolonResistance(9)).toBe(2);
    });

    it('feats above the current level are ignored (builder invariant)', () => {
        const m = master(5, []);
        m.feats = [{ featId: 'alacritous-action', level: 2, source: 'class' }, { featId: 'hulking-size', level: 8, source: 'class' }];
        const effects = getEidolonFeatEffects(m, eidolon('beast', 5).data, 'beast');
        expect(effects.speedBonus).toBe(10);
        expect(effects.sizeOverride).toBeUndefined();
    });

    it('ooze physiology and fire elemental resist; water elemental has land 15 and swim 25', () => {
        expect(build('ooze', 9, []).resistances).toEqual(['acid 4', 'critical hits 4', 'precision 4']);
        const fire = build('elemental', 9, [], { evolution: { element: 'fire' } });
        expect(fire.resistances).toEqual(['fire 4']);
        expect(fire.attacks[0].traits).toContain('fire');
        const water = build('elemental', 1, [], { evolution: { element: 'water' } });
        expect(water.speed).toMatchObject({ land: 15, swim: 25 });
    });
});
