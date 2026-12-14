// @vitest-environment happy-dom
/**
 * QA n265 riga 17: la carta di un'arma scriveva la specializzazione critica (Straziante: «2d6 … sanguinamento»), la stampa no.
 * Monta la pagina di stampa vera e legge la riga del Dardo.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { classes, getWeapons } from '../../data';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getPrintRoutePath } from '../../utils/printRoute';
import { getStrikeRows } from '../../utils/printStrikes';
import { LanguageProvider } from '../../hooks/useLanguage';

const stored: { character?: Character } = {};
vi.mock('../../utils/characterStorage', () => ({
    getCharacter: (id: string) => (stored.character && stored.character.id === id ? stored.character : undefined),
    flushCharacterStorage: vi.fn(),
}));

import PrintSheet from './PrintSheet';

type Lang = 'en' | 'it';
const dart = () => getWeapons().find(w => w.name === 'Dart')!;
const sheet = (runes: string[], critSpec: boolean): Character => prepareStoredCharacter({
    ...recalculateCharacter({ ...createEmptyCharacter(), id: 'stampa-dardo', classId: classes.find(c => c.name === 'Fighter')!.id, level: 20 } as Character),
    equipment: [{
        id: dart().id, instanceId: 'a', name: dart().name, bulk: dart().bulk, invested: false, worn: false, wielded: { hands: 1 },
        runes: { potencyRune: 2, strikingRune: 'striking', propertyRunes: runes },
        customization: critSpec ? { criticalSpecialization: true } : {},
    }],
} as unknown as Character);

/** Il testo intero della riga del Dardo sulla pagina di stampa */
const printedRow = (language: Lang, character: Character): string => {
    localStorage.setItem('pf2e-language', language);
    stored.character = character;
    const page = document.createElement('div');
    page.innerHTML = renderToStaticMarkup(
        <MemoryRouter initialEntries={[getPrintRoutePath('stampa-dardo')]}>
            <LanguageProvider>
                <Routes><Route path="/sheet/:id/print" element={<PrintSheet />} /></Routes>
            </LanguageProvider>
        </MemoryRouter>,
    );
    const name = language === 'it' ? dart().nameIt! : dart().name;
    const row = Array.from(page.querySelectorAll('.ps-strike-row'))
        .find(n => (n.querySelector('.ps-strike-name')?.textContent ?? '').includes(name));
    expect(row, 'riga del Dardo in stampa').toBeDefined();
    return row!.textContent ?? '';
};

beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => { localStorage.clear(); });
afterEach(() => { localStorage.clear(); });

describe('stampa: la specializzazione critica sulla riga del Colpo, come la carta', () => {
    it.each<[Lang, string[], string, string]>([
        ['it', ['grievous'], 'Specializzazione critica: ', '2d6'],
        ['en', ['grievous'], 'Critical Specialization: ', '2d6'],
        ['it', [], 'Specializzazione critica: ', '1d6'],
        ['en', [], 'Critical Specialization: ', '1d6'],
    ])('%s, rune %j: «%s» con %s', (language, runes, label, dice) => {
        const character = sheet(runes, true);
        const card = getStrikeRows(character, { language }).find(r => r.id === dart().id)!.critSpecEffect!;
        expect(card).toContain(dice);
        expect(printedRow(language, character)).toContain(`${label}${card}`);
    });

    it.each<[Lang]>([['it'], ['en']])('%s, senza la spunta: nessuna specializzazione critica', language => {
        expect(printedRow(language, sheet(['grievous'], false))).not.toMatch(/Specializzazione critica|Critical Specialization/);
    });
});
