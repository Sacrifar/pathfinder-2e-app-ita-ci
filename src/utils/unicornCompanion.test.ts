import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { createAnimalCompanion, getAnimalCompanionById, getAnimalCompanionTemplates } from '../data/pets';
import { isCompanionTemplateAvailable } from './companionStage';
import { getSelectableCompanionTypes } from './animalCompanion';
import { calculateCompanionStats, isAnimalCompanionPet } from './petStats';

const withFeats = (level: number, feats: [string, number][]): Character => ({
    ...createEmptyCharacter(), level,
    feats: feats.map(([featId, featLevel]) => ({ featId, level: featLevel, source: 'class' as const })),
});

const unicorn = () => getAnimalCompanionById('unicorn')!;

describe('Unicorn Rider companion (Feybound)', () => {
    it('the template exists with the stat block of the book (young unicorn)', () => {
        const t = unicorn();
        expect(t.requiresFeat).toEqual({ slug: 'unicorn-rider-dedication', id: 'QCs1P1yEDITX0fld' });
        expect(t.attributes).toEqual({ str: 3, dex: 1, con: 1, int: -2, wis: 2, cha: 1 });
        expect([t.startingHP, t.speed.land, t.skill]).toEqual([6, 45, 'diplomacy']);
        expect(t.attacks.map(a => [a.name, a.die, a.damageType])).toEqual([['Horn', 'd8', 'piercing'], ['Hoof', 'd6', 'bludgeoning']]);
        expect(t.attacks[1].traits).toContain('agile');
        expect(t.specialAbilities.map(a => a.kind)).toEqual(expect.arrayContaining(['sense', 'special', 'support', 'advanced-maneuver']));
        expect(t.nameIt).toBe('Unicorno');
    });

    it('is offered only with the dedication (slug or _id), never to the Ranger/Druid pickers', () => {
        expect(isCompanionTemplateAvailable(withFeats(2, []), unicorn())).toBe(false);
        expect(isCompanionTemplateAvailable(withFeats(2, [['unicorn-rider-dedication', 2]]), unicorn())).toBe(true);
        expect(isCompanionTemplateAvailable(withFeats(2, [['QCs1P1yEDITX0fld', 2]]), unicorn())).toBe(true);
        expect(isCompanionTemplateAvailable(withFeats(1, [['unicorn-rider-dedication', 2]]), unicorn())).toBe(false);
        expect(isCompanionTemplateAvailable(withFeats(2, []), getAnimalCompanionById('wolf')!)).toBe(true);
        expect(getSelectableCompanionTypes().some(t => t.id === 'unicorn')).toBe(false);
        expect(getAnimalCompanionTemplates().some(t => t.id === 'unicorn')).toBe(true);
    });

    it('Diplomacy is its trained skill; Impressive Unicorn makes it mature (expert skill, bigger stats)', () => {
        const pet = createAnimalCompanion('Stella', 'unicorn', 4);
        if (!isAnimalCompanionPet(pet)) throw new Error('not a companion');
        const young = calculateCompanionStats(pet, withFeats(4, [['unicorn-rider-dedication', 2]]))!;
        expect(young.stage).toBe('young');
        expect(young.size).toBe('large');
        expect(young.skills?.find(s => s.id === 'diplomacy')?.rank).toBe('trained');
        expect(young.attacks.map(a => a.name)).toEqual(['Horn', 'Hoof']);
        for (const featId of ['impressive-unicorn', 'D5h52I3euW4Hrnzc']) {
            const mature = calculateCompanionStats(pet, withFeats(4, [['unicorn-rider-dedication', 2], [featId, 4]]))!;
            expect(mature.stage).toBe('mature');
            expect(mature.skills?.find(s => s.id === 'diplomacy')?.rank).toBe('expert');
            expect(mature.armorClass).toBeGreaterThan(young.armorClass);
        }
        // above the character's level the feat is ignored (builder invariant)
        expect(calculateCompanionStats(pet, withFeats(3, [['unicorn-rider-dedication', 2], ['impressive-unicorn', 4]]))!.stage).toBe('young');
    });
});
