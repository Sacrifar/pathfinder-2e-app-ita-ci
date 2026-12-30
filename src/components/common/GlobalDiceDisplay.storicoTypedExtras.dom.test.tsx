// @vitest-environment happy-dom
/**
 * Revisione di #170: la cronologia dei tiri recenti della finestra dei dadi mostra il totale E il danno piatto di un altro tipo (Oath of the Slayer:
 * +3 spirituale su 7d6 vitalità), non solo `roll.total`: altrimenti il «+3 spirituale» sparisce appena arriva un tiro nuovo.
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

afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('cronologia dei tiri: danno piatto di un altro tipo', () => {
    it('il tiro precedente con typedExtras mostra totale e «+ 3» con l\'icona «spirituale»; uno senza non ha nulla in più', async () => {
        localStorage.setItem('pf2e-language', 'it');
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
        const base = { formula: '7d6 vitality', label: 'Tiro del danno: Imposizione delle Mani', total: 26, rolls: [{ count: 7, sides: 6, results: [5, 3, 4, 4, 1, 4, 5], total: 26 }], modifier: 0, isCritSuccess: false, isCritFailure: false, landed: true };
        await act(async () => { api.addRoll({ ...base, id: 'a', timestamp: 1, typedExtras: [{ damageType: 'spirit', value: 3 }] }); });
        await act(async () => { api.addRoll({ ...base, id: 'b', timestamp: 2, label: 'Altro tiro', total: 9, typedExtras: undefined }); });
        const items = Array.from(container.querySelectorAll('.history-item'));
        const withExtra = items.find(i => (i.textContent ?? '').includes('Imposizione delle Mani'))!;
        expect(withExtra, 'voce del tiro precedente').toBeTruthy();
        expect(withExtra.querySelector('.history-result')?.textContent?.replace(/\s+/g, ' ')).toContain('26');
        expect(withExtra.querySelector('.history-result')?.textContent?.replace(/\s+/g, ' ')).toContain('+ 3');
        expect(withExtra.querySelector('.history-result .damage-type-icon')?.getAttribute('title')).toBe('spirituale');
        // un tiro senza danno di altro tipo: nessun valore a parte
        expect(container.querySelectorAll('.history-result .roll-typed-extra')).toHaveLength(1);
    });
});
