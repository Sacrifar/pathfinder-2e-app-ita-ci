import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import {
    getAnimistSummary, getApparitionLoreSkills, getApparitionSpells, initializeAnimistApparitions, setAttunedApparitions,
} from './animistApparitions';
import type { Character } from '../types/character';

const malformed = () => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, level: 3,
    animistApparitions: { animisticPractice: 'seer' },
}) as unknown as Character;

describe('Animist: animistApparitions senza boundApparitions', () => {
    it('initializeAnimistApparitions non va in crash e conserva gli altri campi', () => {
        const c = initializeAnimistApparitions(malformed());
        expect(c.animistApparitions?.boundApparitions).toEqual([]);
        expect(c.animistApparitions?.animisticPractice).toBe('seer');
    });
    it('summary e getter restituiscono default', () => {
        const c = malformed();
        expect(getAnimistSummary(c).boundCount).toBe(0);
        expect(getApparitionLoreSkills(c)).toEqual([]);
        expect(getApparitionSpells(c)).toEqual([]);
    });
    it('setAttunedApparitions ripristina l array', () => {
        const c = setAttunedApparitions(malformed(), []);
        expect(c.animistApparitions?.boundApparitions).toEqual([]);
    });
});
