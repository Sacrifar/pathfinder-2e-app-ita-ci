import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { GUNSLINGER_WAYS } from '../../utils/gunslingerWay';
import { GunslingerModal } from './GunslingerModal';

afterEach(() => vi.unstubAllGlobals());

function overview(language: string, id: string, pistoleroSkill?: Character['pistoleroSkill']) {
    vi.stubGlobal('localStorage', { getItem: () => language });
    const character = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Gunslinger')!,
        classSpecializationId: 'way_' + id, level: 1, pistoleroSkill });
    const markup = renderToStaticMarkup(<LanguageProvider><GunslingerModal isOpen character={character}
        onCharacterUpdate={vi.fn()} onClose={vi.fn()} /></LanguageProvider>);
    return { markup, character };
}

it.each(['it', 'en'])('T15 shows the actual learned skill in %s', language => {
    const { markup, character } = overview(language, 'pistolero', 'deception');
    expect(character.skills.find(s => s.name.toLowerCase() === 'deception')?.proficiency).toBe('trained');
    expect(markup).toContain(`class="way-skill-name">${language === 'it' ? 'Inganno' : 'Deception'}<`);
    expect(overview(language, 'pistolero', 'intimidation').markup).toContain(language === 'it' ? 'Intimidazione' : 'Intimidation');
    expect(overview(language, 'pistolero').markup).toContain(language === 'it' ? 'Scegli Inganno' : 'Choose Deception');
});

it('L1/T15 introduces both weapon families and localizes all six ways', () => {
    const it = overview('it', 'drifter').markup;
    expect.soft(it).not.toMatch(/fuoco proiettili|la nuvole/);
    expect.soft(it).toContain('balestra');
    for (const way of Object.values(GUNSLINGER_WAYS)) {
        const { markup } = overview('en', way.id);
        expect(markup).toContain(way.name);
        expect(markup).not.toContain(way.descriptionIt);
        if (way.id !== 'pistolero') expect(markup).toContain(way.skill[0].toUpperCase() + way.skill.slice(1));
    }
});
