/** Le righe del Parare con lo Scudo (riquadro dello scudo, `getShieldBlockNotes`) compaiono anche nella stampa. */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getShields } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getPrintRoutePath } from '../../utils/printRoute';
import { LanguageProvider } from '../../hooks/useLanguage';

const stored: { character?: Character } = {};
vi.mock('../../utils/characterStorage', () => ({
    getCharacter: (id: string) => (stored.character && stored.character.id === id ? stored.character : undefined),
    flushCharacterStorage: vi.fn(),
}));

import PrintSheet from './PrintSheet';

function render(character: Character, language: 'en' | 'it'): string {
    stored.character = character;
    vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'pf2e-language' ? language : null), setItem: () => {}, removeItem: () => {} });
    const markup = renderToStaticMarkup(
        <MemoryRouter initialEntries={[getPrintRoutePath(character.id)]}>
            <LanguageProvider>
                <Routes><Route path="/sheet/:id/print" element={<PrintSheet />} /></Routes>
            </LanguageProvider>
        </MemoryRouter>,
    );
    vi.unstubAllGlobals();
    return markup;
}

const holding = (shieldName: string, currentHp: number): Character => {
    const shield = getShields().find(s => s.name === shieldName)!;
    return recalculateCharacter({
        ...createEmptyCharacter(), id: 'pg-blocco', name: 'Blocco', level: 8,
        equipment: [{ id: shield.id, name: shield.name, bulk: 1, instanceId: 's1' }] as Character['equipment'],
        equippedShield: shield.id, equippedShieldInstanceId: 's1', shieldState: { currentHp, raised: false },
    });
};

describe('stampa: righe del Parare con lo Scudo', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Scudo di Protezione dagli Incantesimi: la riga del Blocco contro gli incantesimi, nelle due lingue', () => {
        expect(render(holding('Spellguard Shield', 24), 'it')).toContain('Parare con lo Scudo anche contro gli incantesimi che ti bersagliano');
        expect(render(holding('Spellguard Shield', 24), 'en')).toContain('Shield Block also against spells that target you');
    });

    it('scudo rotto o senza regole sul Blocco: nessuna riga', () => {
        expect(render(holding('Spellguard Shield', 1), 'it')).not.toContain('Parare con lo Scudo anche');
        expect(render(holding('Steel Shield', 20), 'it')).not.toContain('Parare con lo Scudo anche');
    });
});
