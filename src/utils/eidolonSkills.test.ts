import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { createEidolon, getEidolonById } from '../data/pets';
import { recalculateCharacter } from './characterRecalculator';
import { calculateEidolonStats, isEidolonPet } from './petStats';
import { eidolonListedSkillsTrained } from './eidolonSkills';

const ELEMENTAL_EIDOLON = 'sZEQCWsq8MxAmEHp'; // Foundry _id of the «Elemental Eidolon» class feature
const ANGEL_EIDOLON = 'hippAZGFRtFd26dd'; // Foundry _id of the «Angel Eidolon» class feature

/** Summoner L5 who added the Elemental Eidolon from Companions, with the eidolon choice of the class empty or filled */
function elementalCard(classSpecializationId?: string) {
    const summoner = recalculateCharacter({
        ...createEmptyCharacter(),
        classId: getClassIdByName('Summoner') ?? '',
        level: 5,
        ...(classSpecializationId ? { classSpecializationId } : {}),
    } as Character);
    const pet = createEidolon('Elementale', 'elemental', 5);
    if (!isEidolonPet(pet)) throw new Error('expected eidolon');
    const stats = calculateEidolonStats(pet, summoner)!;
    const listed = getEidolonById('elemental')!.skills;
    const rank = (id: string) => stats.skills!.find(s => s.id === id)!.rank;
    return { listed, stats, rank };
}

describe('eidolon card: «Trained skills» only when the ranks say so (QA n248)', () => {
    it('with the eidolon choice still empty the card does not claim Nature and Survival, which stay untrained', () => {
        const { listed, stats, rank } = elementalCard();
        expect(listed).toEqual(['Nature', 'Survival']);
        expect(rank('nature')).toBe('untrained');
        expect(rank('survival')).toBe('untrained');
        expect(eidolonListedSkillsTrained(listed, stats.skills)).toBe(false);
    });

    it('once the Elemental Eidolon is chosen the summoner is trained, the eidolon shares it and the card claims them', () => {
        const { listed, stats, rank } = elementalCard(ELEMENTAL_EIDOLON);
        expect(rank('nature')).toBe('trained');
        expect(rank('survival')).toBe('trained');
        expect(eidolonListedSkillsTrained(listed, stats.skills)).toBe(true);
    });

    it('a different eidolon type chosen in the class does not train the elemental skills', () => {
        const { listed, stats } = elementalCard(ANGEL_EIDOLON);
        expect(eidolonListedSkillsTrained(listed, stats.skills)).toBe(false);
    });

    it('matches by id or English name and needs every listed skill', () => {
        const skill = (id: string, name: string, rank: 'untrained' | 'trained') => ({ id, name, nameIt: name, rank, modifier: 0 });
        const skills = [skill('nature', 'Nature', 'trained'), skill('survival', 'Survival', 'untrained')];
        expect(eidolonListedSkillsTrained(['nature'], skills)).toBe(true);
        expect(eidolonListedSkillsTrained(['Nature', 'Survival'], skills)).toBe(false);
        expect(eidolonListedSkillsTrained([], skills)).toBe(false);
        expect(eidolonListedSkillsTrained(['Nature'], undefined)).toBe(false);
    });
});
