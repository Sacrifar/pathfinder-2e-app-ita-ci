// @vitest-environment happy-dom
/** Riposo lungo e durate: ciò che ha un contatore o dura fino alle preparazioni giornaliere finisce, anche se messo in pausa dal telefono. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Buff, type Character } from '../../types/character';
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

const longRest = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
    const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
    await act(async () => { btn.click(); });
    return onUpdate.mock.calls[0][0];
};

const buff = (id: string, extra: Partial<Buff> = {}): Buff => ({ id, name: id, bonus: 1, type: 'status', selector: 'ac', ...extra });

describe('RestModal: bonus messi in pausa dal telefono (pausedBuffs)', () => {
    it('quelli a tempo o fino alle preparazioni giornaliere scadono come gli accesi; i permanenti restano', async () => {
        const after = await longRest({
            ...createEmptyCharacter(), id: 'pg-pausa',
            pausedBuffs: [buff('a-round', { duration: 10 }), buff('giornaliero', { expiry: 'daily' }), buff('permanente')],
        });
        expect(after.pausedBuffs?.map(b => b.id)).toEqual(['permanente']);
    });

    it('senza bonus in pausa il campo non compare', async () => {
        const after = await longRest({ ...createEmptyCharacter(), id: 'pg-senza-pausa' });
        expect(after.pausedBuffs ?? []).toEqual([]);
    });
});

describe('RestModal: effetti a tempo e offerte', () => {
    it('gli effetti col contatore accesi a mano e le offerte a round finiscono; quelli senza contatore e quelli ricevuti restano', async () => {
        const bless = 'Gqy7K6FnbLtwGpud';
        const after = await longRest({
            ...createEmptyCharacter(), id: 'pg-effetti',
            activeEffects: [
                { id: 'minuti', effectId: bless, roundsRemaining: 10 },
                { id: 'fine-turno', effectId: bless, roundsRemaining: 1, expiry: 'turn-end' },
                { id: 'scritto', effectId: bless },
                { id: 'ricevuto', effectId: bless, roundsRemaining: 3, fromAlly: { uid: 'u', name: 'M', key: 'spell:bless' } },
            ],
            manualAllyOffers: [{ key: 'spell:bless', rounds: 10 }],
        });
        expect(after.activeEffects?.map(e => e.id)).toEqual(['scritto', 'ricevuto']);
        expect(after.manualAllyOffers ?? []).toEqual([]);
    });
});
