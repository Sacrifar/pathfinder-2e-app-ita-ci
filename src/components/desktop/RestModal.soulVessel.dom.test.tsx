// @vitest-environment happy-dom
/** Soul Vessel Mount: il bonus della cavalcatura dura 1 minuto, quindi il riposo lungo lo chiude. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn<(c: Character) => void>();

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    onUpdate.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('RestModal: il riposo lungo chiude l\'anima consumata', () => {
    it('la cavalcatura salvata torna senza bonus', async () => {
        const c = {
            ...createEmptyCharacter(), id: 'pg-riposo-anima', level: 18,
            pets: [{ id: 'p1', name: 'Morte', type: 'animal-companion', data: { companionType: 'horse', level: 18, stage: 'young', soulConsumed: true, hitPoints: { current: 46, max: 152 } } }],
        } as unknown as Character;
        await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
        const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
        await act(async () => { btn.click(); });
        expect(onUpdate.mock.calls[0][0].pets![0].data).toMatchObject({ soulConsumed: false });
    });
});
