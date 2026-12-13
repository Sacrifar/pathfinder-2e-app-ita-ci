import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getMysteryById, getMysterySkills, getMysterySpellsForLevel, getMysteryRevelationSpells, isValidMystery } from '../../utils/oracleMystery';
import { getOracleCurseKey } from '../../utils/oracleCurseEffects';

vi.mock('../../services/gmSession', () => ({}));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (en as Record<string, string>)[key] ?? key, language: 'en' }),
    useLocalizedName: () => (e: { name: string }) => e.name,
    useLocalizedFeatName: () => (n: string) => n,
}));

// Import statico dopo i mock (che vitest solleva in cima): con isolate:false src/testSetup.ts rivaluta componenti, hook e servizi prima
// di ogni file con vi.mock, quindi i mock arrivano anche se OracleModal/DetailModal sono gia' in cache (niente vi.resetModules, che
// ricaricava l'intero dataset: B558).
import { renderToStaticMarkup } from 'react-dom/server';
import { OracleModal } from './OracleModal';

describe('Oracle senza Mystery scelto', () => {
    it('le funzioni dei misteri tollerano un id vuoto', () => {
        expect(getMysteryById(undefined)).toBeNull();
        expect(getMysteryById('')).toBeNull();
        expect(getMysteryById(null)).toBeNull();
        expect(getMysteryById('mystery_flames')?.id).toBe('mystery_flames');
        expect(getMysteryById('flames')?.id).toBe('mystery_flames');
        expect(getMysterySkills(undefined)).toEqual([]);
        expect(getMysteryRevelationSpells(undefined)).toEqual([]);
        expect(getMysterySpellsForLevel(undefined, 10)).toEqual([]);
        expect(isValidMystery(undefined)).toBe(false);
    });

    it('OracleModal non crasha e mostra lo stato vuoto', () => {
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Oracle') ?? '', level: 10 };
        expect(character.classSpecializationId).toBeUndefined();
        expect(getOracleCurseKey(character)).toBeUndefined();
        const html = renderToStaticMarkup(
            <OracleModal isOpen onClose={() => {}} character={character as never} onCharacterUpdate={() => {}} />,
        );
        expect(html).toContain('No Mystery selected');
    });
});
