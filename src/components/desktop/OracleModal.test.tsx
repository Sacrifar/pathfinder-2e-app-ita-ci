import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getMysteryById, getMysterySkills, getMysterySpellsForLevel, getMysteryRevelationSpells, isValidMystery } from '../../utils/oracleMystery';
import { getOracleCurseKey } from '../../utils/oracleCurseEffects';

const ui = vi.hoisted(() => ({ language: 'en' as 'en' | 'it' }));

vi.mock('../../services/gmSession', () => ({}));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (en as Record<string, string>)[key] ?? key, language: ui.language }),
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

describe('Abilità del mistero della Conoscenza', () => {
    const skillsShown = (mysteryId: string, lore: string | undefined, language: 'en' | 'it' = 'en') => {
        ui.language = language;
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Oracle') ?? '', level: 1, classSpecializationId: mysteryId, oracleMysteryLore: lore };
        const html = renderToStaticMarkup(
            <OracleModal isOpen onClose={() => {}} character={character as never} onCharacterUpdate={() => {}} />,
        );
        ui.language = 'en';
        return [...html.matchAll(/<span class="skill-badge">(.*?)<\/span>/g)].map(m => m[1].replace(/<!-- -->|, /g, ''));
    };

    it('elenca la Conoscenza scelta, col nome della scheda', () => {
        expect(skillsShown('mystery_lore', 'library')).toEqual(['Occultism', 'Library Lore']);
        expect(skillsShown('mystery_lore', 'Warfare', 'it')).toEqual(['Occultism', 'Conoscenza (Guerra)']);
    });

    it.each([undefined, '   ', 'Lore'])('senza un argomento («%s») non aggiunge nulla', lore => {
        expect(skillsShown('mystery_lore', lore)).toEqual(['Occultism']);
    });

    it('con un altro mistero il nome rimasto salvato non si vede', () => {
        expect(skillsShown('mystery_flames', 'Library')).toEqual(skillsShown('mystery_flames', undefined));
    });
});
