// @vitest-environment happy-dom
/**
 * QA ondata 3, DIF-1: un tiro con `displayLabel` (nome della creatura e del Colpo nella lingua di chi tira) lo mostra nel titolo della finestra dei dadi e nella
 * cronologia; `label` (il nome salvato, quello che va alla sessione) resta com'è. Senza `displayLabel` si vede `label`.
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

describe('etichetta del tiro nella finestra dei dadi', () => {
    it('con `displayLabel` il titolo e la cronologia dicono quella, non il nome salvato', async () => {
        await mount();
        await act(async () => { api.addRoll({ ...base, id: 'a', timestamp: 1, label: 'Electric Eel: Jaws - Tira colpire (1° attacco)', displayLabel: 'Anguilla Elettrica: Fauci - Tira colpire (1° attacco)' }); });
        expect(container.querySelector('.dice-roll-label')?.textContent).toBe('Anguilla Elettrica: Fauci - Tira colpire (1° attacco)');
        await act(async () => { api.addRoll({ ...base, id: 'b', timestamp: 2, label: 'Iniziativa' }); });
        const history = Array.from(container.querySelectorAll('.history-label')).map(el => el.textContent);
        expect(history).toContain('Anguilla Elettrica: Fauci - Tira colpire (1° attacco)');
        expect(history.join('|')).not.toContain('Electric Eel');
    });

    it('senza `displayLabel` si vede `label`', async () => {
        await mount();
        await act(async () => { api.addRoll({ ...base, id: 'c', timestamp: 1, label: 'Goblin: Iniziativa' }); });
        expect(container.querySelector('.dice-roll-label')?.textContent).toBe('Goblin: Iniziativa');
    });
});
