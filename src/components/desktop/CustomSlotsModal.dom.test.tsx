// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types/character';
import { resetCustomPackCache } from '../../utils/customPack';
import { CustomSlotsModal } from './CustomSlotsModal';

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    resetCustomPackCache();
});
afterEach(() => {
    document.body.replaceChildren();
    localStorage.clear();
    resetCustomPackCache();
    vi.unstubAllGlobals();
});

it.each([
    ['it', 'Slot talento', 'Non selezionato', 'Definizione mancante', 'Robustezza'],
    ['en', 'Feat slots', 'Not Selected', 'Missing definition', 'Toughness'],
])('B2012 %s: solo il posto vuoto risulta senza scelta nella finestra di rimozione', async (lingua, tab, vuoto, mancante, noto) => {
    await loadContentTranslations();
    localStorage.setItem('pf2e-language', lingua);
    const c = createEmptyCharacter();
    c.level = 2;
    c.extraFeatSlots = [1, 2, 3].map(slotId => ({ type: 'general', level: 2, slotId }));
    c.feats = ['custom:talento-rimosso', 'toughness'].map((featId, i) => ({
        featId, source: 'general', slotType: 'general', level: 2, customSlot: true, customSlotId: i + 2,
    }));
    const root = createRoot(document.body.appendChild(document.createElement('div')));
    try {
        await act(async () => root.render(<LanguageProvider>
            <CustomSlotsModal character={c} onClose={vi.fn()} onChange={vi.fn()} />
        </LanguageProvider>));
        const pulsante = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(b => b.textContent === tab)!;
        act(() => pulsante.click());
        const righe = [...document.querySelectorAll('.selection-modal li > span')].map(r => r.textContent?.split(' — ').pop());
        expect(righe).toEqual([vuoto, mancante + ' · custom:talento-rimosso', noto]);
    } finally {
        act(() => root.unmount());
    }
});
