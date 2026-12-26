import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { EXEMPLAR_EPITHETS, getActiveEpithets, getEpithetTrainedSkills, getEpithetsForTier } from './exemplarEpithets';

function exemplar(level: number, epithets?: NonNullable<ReturnType<typeof createEmptyCharacter>['exemplarEpithets']>) {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = level;
    c.exemplarEpithets = epithets;
    return c;
}

describe('exemplar epithets', () => {
    it('has 6 root, 8 dominion and 4 sovereignty epithets', () => {
        expect(getEpithetsForTier('root')).toHaveLength(6);
        expect(getEpithetsForTier('dominion')).toHaveLength(8);
        expect(getEpithetsForTier('sovereignty')).toHaveLength(4);
        expect(EXEMPLAR_EPITHETS.filter(e => e.tier === 'root').every(e => e.skill)).toBe(true);
    });
    it('only counts epithets at or above their level; the choice is kept below it', () => {
        const c = exemplar(2, { root: 'the-brave', dominion: 'whose-cry-is-thunder' });
        expect(getActiveEpithets(c)).toHaveLength(0);
        expect(getEpithetTrainedSkills(c)).toEqual([]);
        expect(getEpithetTrainedSkills({ ...c, level: 3 })).toEqual(['athletics']);
        expect(getActiveEpithets({ ...c, level: 7 }).map(e => e.id)).toEqual(['the-brave', 'whose-cry-is-thunder']);
    });
    it('ignores an epithet of the wrong tier', () => {
        expect(getActiveEpithets(exemplar(7, { root: 'whose-cry-is-thunder' }))).toHaveLength(0);
    });
    it('trains the root epithet skill after recalculation, and drops it below level 3', () => {
        const proud = recalculateCharacter(exemplar(3, { root: 'the-proud' }));
        expect(proud.skills.find(s => s.name.toLowerCase() === 'intimidation')?.proficiency).toBe('trained');
        const low = recalculateCharacter(exemplar(2, { root: 'the-proud' }));
        expect(low.skills.find(s => s.name.toLowerCase() === 'intimidation')?.proficiency).not.toBe('trained');
    });
});

describe('exemplar epithets: Italian descriptions', () => {
    it('use the Italian action names and metres (decisione utente 2026-11-15), never feet or English action names', () => {
        for (const epithet of EXEMPLAR_EPITHETS) {
            expect(epithet.descriptionIt, epithet.id).not.toMatch(/\d\s?(ft|piedi)\b/);
            expect(epithet.descriptionIt, epithet.id).not.toContain('Spark Transcendence');
            expect(epithet.descriptionIt, epithet.id).not.toMatch(/(?<!la )Scintilla della Trascendenza/);
            expect(epithet.descriptionIt, epithet.id).not.toContain('Stride');
        }
        expect(EXEMPLAR_EPITHETS.find(e => e.id === 'the-brave')?.descriptionIt).toContain('Avanzare');
    });
});
