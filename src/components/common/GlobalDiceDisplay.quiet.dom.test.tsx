// @vitest-environment happy-dom
/**
 * Revisione di #297 (B4): un tiro silenzioso (iniziativa dal pannello GM) non apre la finestra dei dadi e, con la finestra già aperta,
 * non prende il posto del tiro che il GM stava guardando.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const base = { formula: '1d20+8', total: 16, rolls: [{ count: 1, sides: 20, results: [8], total: 8 }], modifier: 8, isCritSuccess: false, isCritFailure: false, landed: true };
const mount = async () => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};

afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('tiro silenzioso (iniziativa dal pannello GM)', () => {
    it('da solo non apre la finestra dei dadi', async () => {
        await mount();
        await act(async () => { api.addRoll({ ...base, id: 'q', timestamp: 1, label: 'Goblin: Iniziativa', manual: true, quiet: true }); });
        expect(container.textContent).not.toContain('Goblin: Iniziativa');
    });
    it('con la finestra aperta resta il tiro che si stava guardando (niente voce in cima né in cronologia)', async () => {
        await mount();
        await act(async () => { api.addRoll({ ...base, id: 'a', timestamp: 1, label: 'Tempra' }); });
        expect(container.textContent).toContain('Tempra');
        await act(async () => { api.addRoll({ ...base, id: 'q', timestamp: 2, label: 'Goblin: Iniziativa', total: 3, manual: true, quiet: true }); });
        expect(container.textContent).toContain('Tempra');
        expect(container.textContent).not.toContain('Goblin: Iniziativa');
    });
});
