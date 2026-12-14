import { describe, it, expect } from 'vitest';
import type { Character, Proficiency } from '../types/character';
import { getSkillOverlapSlots, getSkillTrainingPicks, getSkillTrainingSlots } from './skillTrainingSlots';
import { createEmptyCharacter } from '../types';
import { getSkillIncreaseLevels } from './levelingSchedule';
import { getClassIdByName } from '../data/classMetadata';
import { backgrounds } from '../data';

const sk = (name: string, proficiency: Proficiency = 'trained') => ({ name, ability: 'str' as const, proficiency });

describe('getSkillTrainingPicks', () => {
    it('uses the stored pick list', () => {
        expect(getSkillTrainingPicks({ manualSkillTraining: ['Arcana'], skills: [sk('Arcana'), sk('Occultism')] } as Character)).toEqual(['Arcana']);
    });
    it('does not charge class-granted Nature or other free grants in a stored pick list', () => {
        const ch = {
            ...createEmptyCharacter(), classId: getClassIdByName('Kineticist'),
            manualSkillTraining: ['nature', 'Athletics', 'athletics', 'Medicine', 'Stealth'],
            skills: [sk('Nature'), sk('Athletics'), sk('Medicine'), sk('Stealth')],
        } as Character;
        expect(getSkillTrainingPicks(ch)).toEqual(['Athletics', 'Medicine', 'Stealth']);
        expect(ch.manualSkillTraining).toHaveLength(5);
        expect(getSkillTrainingPicks({ ...ch, manualSkillTraining: ['Nature', 'Society', 'Crafting', 'Survival'],
            backgroundSkillChoice: 'Society', heritageSkillChoice: 'Crafting', skillIncreases: { 0: 'Survival' },
        })).toEqual([]);
    });
    it('respects an explicitly empty pick list instead of counting calculated grants', () => {
        expect(getSkillTrainingPicks({ ...createEmptyCharacter(), manualSkillTraining: [], skills: [sk('Nature'), sk('Arcana')] })).toEqual([]);
    });
    it('keeps level-1 slot totals separate from later Intelligence boosts and includes starting scores', () => {
        const empty = createEmptyCharacter();
        const ch: Character = { ...empty, classId: getClassIdByName('Kineticist')!, level: 5,
            abilityBoosts: { ...empty.abilityBoosts, free: ['int'], levelUp: { 5: ['int'] } },
        };
        expect(getSkillTrainingSlots(ch)).toEqual({ classSkillSlots: 3, intMod: 1, overlapSlots: 0, totalSlots: 4 });
        expect(getSkillTrainingSlots({ ...ch, abilityBoosts: empty.abilityBoosts, abilityBaseScores: { int: 8 } })).toEqual({ classSkillSlots: 3, intMod: -1, overlapSlots: 0, totalSlots: 2 });
    });
    it('legacy fallback ignores class, choices, background and heritage skills', () => {
        const picks = getSkillTrainingPicks({
            skills: [sk('Athletics'), sk('Acrobatics'), sk('Crafting'), sk('Stealth'), sk('Diplomacy'), sk('Arcana'), sk('Nature', 'untrained')],
            classId: getClassIdByName('Fighter'),
            classSkillChoice: 'Athletics',
            backgroundSkillChoice: 'Acrobatics',
            heritageSkillChoice: 'Diplomacy',
        } as Character, { classSkills: ['Crafting'], backgroundSkills: ['Stealth'] });
        expect(picks).toEqual(['Arcana']);
    });
});

describe('getSkillIncreaseLevels', () => {
    it('rogue gets a skill increase at every level from 2', () => {
        const levels = getSkillIncreaseLevels(getClassIdByName('Rogue'));
        expect(levels).toEqual(Array.from({ length: 19 }, (_, i) => i + 2));
    });
    it('fighter uses odd levels from 3', () => {
        expect(getSkillIncreaseLevels(getClassIdByName('Fighter'))).toEqual([3, 5, 7, 9, 11, 13, 15, 17, 19]);
    });
});

describe('skill overlap slots', () => {
    const bgId = (name: string) => backgrounds.find(b => b.name === name)!.id;
    const swash = (style: string, background: string): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, backgroundId: bgId(background),
        classSpecializationId: style,
    });

    it('Ulfen Raider + Braggart (both Intimidation) gives +1 slot and no slot when styles differ', () => {
        const base = getSkillTrainingSlots({ ...swash('style_wit', 'Ulfen Raider') });
        const overlap = getSkillTrainingSlots(swash('style_braggart', 'Ulfen Raider'));
        expect(base.overlapSlots).toBe(0);
        expect(overlap.overlapSlots).toBe(1);
        expect(overlap.totalSlots).toBe(base.totalSlots + 1);
    });
    it('counts one extra slot per redundant source (a skill from three sources gives two)', () => {
        const ch = swash('style_braggart', 'Ulfen Raider');
        expect(getSkillOverlapSlots(ch)).toBe(1);
        // class + background + heritage choice all pointing at Intimidation: 3 grants, 1 distinct -> 2 extra
        expect(getSkillOverlapSlots({ ...ch, heritageSkillChoice: 'Intimidation' })).toBe(2);
    });
    it('does not duplicate free skills in manualSkillTraining picks', () => {
        const ch = { ...swash('style_braggart', 'Ulfen Raider'), manualSkillTraining: ['Intimidation', 'Arcana'] };
        expect(getSkillTrainingPicks(ch)).toEqual(['Arcana']);
    });
});

describe('classSkillChoice counts only when it is one of the class options (B395)', () => {
    const withClass = (name: string, classSkillChoice: string): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName(name)!, classSkillChoice,
    });
    it('Thaumaturge with a stale classSkillChoice "Arcana" gets no free overlap slot and the field is kept', () => {
        const ch = withClass('Thaumaturge', 'Arcana');
        expect(getSkillOverlapSlots(ch)).toBe(0);
        expect(getSkillTrainingSlots(ch).overlapSlots).toBe(0);
        expect(ch.classSkillChoice).toBe('Arcana');
    });
    it('Fighter with a valid choice (Acrobatics) is unchanged: it overlaps with a heritage pick of the same skill', () => {
        expect(getSkillOverlapSlots(withClass('Fighter', 'Acrobatics'))).toBe(0);
        expect(getSkillOverlapSlots({ ...withClass('Fighter', 'Acrobatics'), heritageSkillChoice: 'Acrobatics' })).toBe(1);
    });
    it('Fighter with an option of another class (Nature) is ignored', () => {
        expect(getSkillOverlapSlots({ ...withClass('Fighter', 'Nature'), heritageSkillChoice: 'Nature' })).toBe(0);
    });
    it('Animist with Nature counts as a grant (overlaps with a heritage pick of Nature)', () => {
        expect(getSkillOverlapSlots(withClass('Animist', 'Nature'))).toBe(0);
        expect(getSkillOverlapSlots({ ...withClass('Animist', 'Nature'), heritageSkillChoice: 'Nature' })).toBe(1);
    });
    it('a stale choice is not treated as free in the picks: it stays a charged pick', () => {
        const ch = { ...withClass('Fighter', 'Nature'), manualSkillTraining: ['Nature'], skills: [sk('Nature')] };
        expect(getSkillTrainingPicks(ch)).toEqual(['Nature']);
    });
});

describe('overlap slot is counted once (plan pick vs modal slot)', () => {
    const herbalist = (): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!,
        backgroundId: backgrounds.find(b => b.name === 'Herbalist')!.id,
    });
    it('Kineticist + Herbalist without skillIncreases[0]: the extra slot stays in the modal', () => {
        const slots = getSkillTrainingSlots(herbalist());
        expect(slots.overlapSlots).toBe(1);
        expect(slots.totalSlots).toBe(slots.classSkillSlots + slots.intMod + 1);
    });
    it('with a valid skillIncreases[0] the overlap is already covered', () => {
        const slots = getSkillTrainingSlots({ ...herbalist(), skillIncreases: { 0: 'Medicine' } });
        expect(slots.overlapSlots).toBe(0);
        expect(slots.totalSlots).toBe(slots.classSkillSlots + slots.intMod);
    });
    it('an invalid skillIncreases[0] (already trained) does not cover the overlap', () => {
        expect(getSkillOverlapSlots({ ...herbalist(), skillIncreases: { 0: 'Nature' } })).toBe(1);
    });
    it('a second redundant source still gives a slot after the plan pick', () => {
        expect(getSkillOverlapSlots({ ...herbalist(), skillIncreases: { 0: 'Medicine' }, heritageSkillChoice: 'Nature' })).toBe(1);
    });
    it('does not cover an unrelated heritage overlap with a stale skillIncreases[0]', () => {
        const ch = { ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, heritageSkillChoice: 'Nature', skillIncreases: { 0: 'Medicine' } };
        expect(getSkillOverlapSlots(ch)).toBe(1);
    });
});
