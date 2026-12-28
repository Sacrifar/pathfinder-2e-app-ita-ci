// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { classe, talento } from '../../pages/personaggioTestUtils';
import { createEmptyCharacter } from '../../types';
import { FeatBrowser } from './FeatBrowser';

it('Fuse Stance: la finestra riaperta modifica le caselle del posto senza perdere il nome', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const character = { ...createEmptyCharacter(), level: 20, classId: classe('Monk'),
        feats: [talento('Crane Stance', 1), talento('Tiger Stance', 2), talento('Mountain Stance', 4),
            { ...talento('Fuse Stance', 16), choiceMap: { stance1: 'crane-stance', stance2: 'tiger-stance', fusedName: 'Alba' } },
            talento('Dragon Stance', 18)] };
    const select = vi.fn();
    try {
        await act(async () => root.render(<LanguageProvider><FeatBrowser character={character} characterLevel={20}
            filterCategory="class" classId={character.classId} preSelectedFeatId="fuse-stance" openSlotFeatIndex={3}
            onSelect={select} onClose={() => undefined} /></LanguageProvider>));
        const second = container.querySelector<HTMLSelectElement>('select[name="stance2"]');
        expect(second?.value).toBe('tiger-stance');
        expect(Array.from(second!.options).map(o => o.value)).not.toContain('dragon-stance');
        expect(Array.from(second!.options).map(o => o.value)).not.toContain('crane-stance');
        act(() => {
            second!.value = 'mountain-stance';
            second!.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(container.textContent).toMatch(/Il GM decide|The GM decides/);
        act(() => container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!.click());
        expect(select.mock.calls[0]?.[2]).toEqual({ stance1: 'crane-stance', stance2: 'mountain-stance', fusedName: 'Alba' });
    } finally {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    }
});
