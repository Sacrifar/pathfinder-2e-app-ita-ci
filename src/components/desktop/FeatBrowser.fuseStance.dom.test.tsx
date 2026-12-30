// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { classe, talento } from '../../pages/personaggioTestUtils';
import { createEmptyCharacter } from '../../types';
import { FeatBrowser } from './FeatBrowser';

for (const language of ['it', 'en']) it(`Fuse Stance: la finestra riaperta modifica le caselle del posto senza perdere il nome (${language})`, async () => {
    const previous = localStorage.getItem('pf2e-language');
    localStorage.setItem('pf2e-language', language);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const character = { ...createEmptyCharacter(), level: 20, classId: classe('Monk'),
        feats: [talento('Crane Stance', 1), talento('Tiger Stance', 2), talento('Mountain Stance', 4),
            { ...talento('Fuse Stance', 16), choiceMap: { stance1: 'crane-stance', stance2: 'tiger-stance', fusedName: 'Alba' } },
            talento('Dragon Stance', 18), talento('Wild Winds Initiate', 8), talento('Masquerade of Seasons Stance', 6),
            talento('Stalwart Defender Dedication', 10)] };
    const select = vi.fn();
    try {
        await act(async () => root.render(<LanguageProvider><FeatBrowser character={character} characterLevel={20}
            filterCategory="class" classId={character.classId} preSelectedFeatId="fuse-stance" openSlotFeatIndex={3}
            onSelect={select} onClose={() => undefined} /></LanguageProvider>));
        const second = container.querySelector<HTMLSelectElement>('select[name="stance2"]');
        expect(second?.value).toBe('tiger-stance');
        expect(Array.from(second!.options).map(o => o.value)).not.toContain('dragon-stance');
        expect(Array.from(second!.options).map(o => o.value)).not.toContain('crane-stance');
        expect(container.textContent).toMatch(language === 'it' ? /limite ai Colpi.*fusione/ : /Strike restriction.*fusion/);
        const change = (value: string) => act(() => {
            second!.value = value;
            second!.dispatchEvent(new Event('change', { bubbles: true }));
        });
        change('wild-winds-stance');
        expect(container.textContent).toContain(language === 'it' ? 'senza carta' : 'no effect card');
        change('masquerade-of-seasons-stance');
        const trait = container.querySelector<HTMLSelectElement>('select[name="masqueradeOfSeasons"]');
        expect(Array.from(trait!.options).map(o => o.value).filter(Boolean).sort()).toEqual(['cold', 'fire', 'void', 'water']);
        expect(trait!.textContent).toContain(language === 'it' ? 'Fuoco' : 'Fire');
        act(() => {
            trait!.value = 'water';
            trait!.dispatchEvent(new Event('change', { bubbles: true }));
        });
        change('tenacious-stance');
        expect(container.textContent).toMatch(/Il GM decide|The GM decides/);
        change('mountain-stance');
        expect(container.textContent).toMatch(/Il GM decide|The GM decides/);
        act(() => container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!.click());
        expect(select.mock.calls[0]?.[2]).toEqual({ stance1: 'crane-stance', stance2: 'mountain-stance', fusedName: 'Alba' });
    } finally {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
        if (previous === null) localStorage.removeItem('pf2e-language');
        else localStorage.setItem('pf2e-language', previous);
    }
});
