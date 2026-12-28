// @vitest-environment happy-dom
/**
 * Nono QA E1: la riga del Colpo in stampa scriveva «1d6 contundente» per una Mazza col tipo personalizzato «tagliente».
 * Monta la pagina di stampa vera e legge la riga della Mazza (quella del Pugno è sempre contundente).
 * Pragma valido solo per questo file (vitest.config.ts: node).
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
import { LanguageProvider } from '../../hooks/useLanguage';

const stored: { character?: Character } = {};
vi.mock('../../utils/characterStorage', () => ({
    getCharacter: (id: string) => (stored.character && stored.character.id === id ? stored.character : undefined),
    flushCharacterStorage: vi.fn(),
}));

import PrintSheet from './PrintSheet';

const mace = () => getWeapons().find(w => w.name === 'Mace')!;
const sheet = (customDamageType: string | undefined): Character => prepareStoredCharacter({
    ...recalculateCharacter({ ...createEmptyCharacter(), id: 'stampa-mazza', classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character),
    equipment: [{
        id: mace().id, instanceId: 'a', name: mace().name, bulk: mace().bulk, invested: false, worn: false, wielded: { hands: 1 },
        customization: { customDamageType },
    }],
} as unknown as Character);

/** Il danno scritto nella riga della Mazza sulla pagina di stampa in italiano */
const printedDamage = (customDamageType: string | undefined): string => {
    stored.character = sheet(customDamageType);
    const page = document.createElement('div');
    page.innerHTML = renderToStaticMarkup(
        <MemoryRouter initialEntries={[getPrintRoutePath('stampa-mazza')]}>
            <LanguageProvider>
                <Routes><Route path="/sheet/:id/print" element={<PrintSheet />} /></Routes>
            </LanguageProvider>
        </MemoryRouter>,
    );
    const row = Array.from(page.querySelectorAll('.ps-strike-row'))
        .find(n => (n.querySelector('.ps-strike-name')?.textContent ?? '').includes(mace().nameIt!));
    expect(row, 'riga della Mazza in stampa').toBeDefined();
    return row!.querySelector('.ps-strike-damage')!.textContent ?? '';
};

beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
});
afterEach(() => { localStorage.clear(); });

describe('stampa: la riga del Colpo scrive il tipo di danno personalizzato', () => {
    it.each(['slashing', 'tagliente'])('Mazza con «%s» salvato: «tagliente», mai «contundente»', stored => {
        expect(printedDamage(stored)).toMatch(/tagliente/);
        expect(printedDamage(stored)).not.toMatch(/contundente/);
    });

    it('senza tipo personalizzato resta «contundente»', () => {
        expect(printedDamage(undefined)).toMatch(/contundente/);
    });
});
