/**
 * QA giro I-2: la matita «Modifica» della carta del Pet apre l'editor solo per i famigli (le abilità giornaliere). Il compagno animale e l'eidolon
 * non hanno un editor a parte (le loro scelte stanno già dentro la loro vista), quindi la matita non c'è: niente pulsanti che non fanno nulla.
 */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { createAnimalCompanion, createFamiliar } from '../../data/pets';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { PetsPanel } from './PetsPanel';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';

const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });
beforeAll(async () => { await loadContentTranslations(); }, 60_000);

const sheet = (pets: Character['pets']): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), level: 5, pets } as unknown as Character);
const html = (c: Character) => render(<PetsPanel character={c} onCharacterUpdate={() => undefined} />);
const editButtons = (markup: string, label: string) => (markup.match(new RegExp(`<button[^>]*aria-label="${label}"`, 'g')) ?? []).length;

describe('matita «Modifica» della carta del Pet', () => {
    it('il compagno animale non ha la matita (nessun editor): resta il cestino, EN e IT', () => {
        for (const lang of ['en', 'it'] as const) {
            context.language = lang;
            const strings = lang === 'en' ? en : itStrings;
            const markup = html(sheet([createAnimalCompanion('Lupo', 'wolf', 5)]));
            expect(editButtons(markup, strings['pets.edit']), lang).toBe(0);
            expect(editButtons(markup, strings['pets.delete']), lang).toBe(1);
        }
    });

    it('il famiglio ha la matita (apre il suo editor), EN e IT', () => {
        for (const lang of ['en', 'it'] as const) {
            context.language = lang;
            const strings = lang === 'en' ? en : itStrings;
            const markup = html(sheet([createFamiliar('Gufo', [])]));
            expect(editButtons(markup, strings['pets.edit']), lang).toBe(1);
        }
    });
});
