// @vitest-environment happy-dom
/**
 * FL-F1 (qa-ondata3-finale.md): a sessione chiusa dal GM il tiro del giocatore non va più al tavolo (gmSession.shareSessionRoll) e la finestra dei dadi
 * lo dice sotto quel tiro, solo sotto quello: il tiro dopo, se la sessione lo prende, non porta l'avviso.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { SESSION_ROLL_NOT_SENT } from '../../services/sessionRollNotSent';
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

const mount = async (lang: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', lang);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});
const notice = () => container.querySelector('.session-closed-notice')?.textContent ?? null;
const notSent = async (rollId: string) => { await act(async () => { window.dispatchEvent(new CustomEvent(SESSION_ROLL_NOT_SENT, { detail: { rollId } })); }); };

describe.each([
    ['it', 'Il GM ha chiuso la sessione: questo tiro resta su questo dispositivo, non va al tavolo.'],
    ['en', 'The GM closed the session: this roll stays on this device and was not sent to the table.'],
] as const)('finestra dei dadi, sessione chiusa (%s)', (lang, text) => {
    it('il tiro non inviato porta l\'avviso; il tiro dopo no', async () => {
        await mount(lang);
        await act(async () => { api.rollDice('1d20+9', 'Prova di Atletica'); });
        const first = api.rolls.at(-1)!;
        expect(notice()).toBeNull();
        await notSent(first.id!);
        expect(notice()).toBe(text);
        await act(async () => { api.rollDice('1d20+9', 'Prova di Atletica'); });
        expect(notice()).toBeNull();
    });
});
