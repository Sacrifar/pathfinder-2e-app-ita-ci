// @vitest-environment happy-dom
/**
 * DOM reale (react-dom/client + happy-dom) per GameDataGate, useEscapeToClose e ErrorBoundary: B571 (focus ed Esc sul velo),
 * B575 (ErrorBoundary con «Ricarica»), B576 (il focus torna al pulsante dopo Esc). Il pragma sopra vale per questo solo file:
 * gli altri restano in ambiente node (vitest.config.ts, isolate:false).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { clearGameData, getGameData, setGameData, type GameData } from '../../data/gameDataStore';
import { useEscapeToClose } from '../../hooks/useEscapeToClose';
import { ErrorBoundary } from './ErrorBoundary';
import { GameDataGate } from './GameDataGate';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k }) }));

const loadMock = vi.hoisted(() => ({ fn: vi.fn<() => Promise<void>>() }));
vi.mock('../../data/gameDataLoader', () => ({ loadGameData: () => loadMock.fn() }));

// act() di React 18 vuole questo flag nel global dell'ambiente di test
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let saved: GameData;
let container: HTMLDivElement;
let root: Root;

async function mount(el: ReactElement): Promise<void> {
    await act(async () => { root.render(el); });
}
const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
function pressEscape(target: EventTarget): void {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}

beforeEach(() => {
    saved = getGameData('test');
    clearGameData(); // dati non pronti: il gate mostra il velo
    loadMock.fn.mockReset();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    setGameData(saved);
});

describe('GameDataGate (DOM reale)', () => {
    it('B571: il velo overlay ha il focus dopo il montaggio ed e\' un dialogo modale occupato', async () => {
        loadMock.fn.mockReturnValue(new Promise<void>(() => {}));
        await mount(<GameDataGate overlay onClose={vi.fn()}>FIGLI</GameDataGate>);
        const veil = document.querySelector<HTMLElement>('[role="dialog"]');
        expect(veil).not.toBeNull();
        expect(document.activeElement).toBe(veil);
        expect(veil!.getAttribute('aria-modal')).toBe('true');
        expect(veil!.getAttribute('aria-busy')).toBe('true');
        expect(veil!.hasAttribute('data-focus-transient')).toBe(true);
        expect(container.textContent).not.toContain('FIGLI');
    });

    it('B571: Esc sul velo chiama onClose (una volta, e solo Esc)', async () => {
        loadMock.fn.mockReturnValue(new Promise<void>(() => {}));
        const close = vi.fn();
        await mount(<GameDataGate overlay onClose={close}>FIGLI</GameDataGate>);
        const veil = document.querySelector<HTMLElement>('[role="dialog"]')!;
        act(() => { veil.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true })); });
        expect(close).not.toHaveBeenCalled();
        act(() => { pressEscape(veil); });
        expect(close).toHaveBeenCalledTimes(1);
    });

    it('B571: senza onClose Esc non fa nulla e non c\'e\' il pulsante «Chiudi»', async () => {
        loadMock.fn.mockReturnValue(new Promise<void>(() => {}));
        await mount(<GameDataGate overlay>FIGLI</GameDataGate>);
        const veil = document.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(() => act(() => { pressEscape(veil); })).not.toThrow();
        expect(veil.querySelector('button')).toBeNull();
    });

    it('B578: Esc sul velo in caricamento: il focus torna al pulsante che lo ha aperto, non su <body>', async () => {
        loadMock.fn.mockReturnValue(new Promise<void>(() => {}));
        function Harness() {
            const [open, setOpen] = useState(false);
            return (
                <>
                    <button type="button" id="apri" onClick={() => setOpen(true)}>Apri</button>
                    {open && <GameDataGate overlay onClose={() => setOpen(false)}>FIGLI</GameDataGate>}
                </>
            );
        }
        await mount(<Harness />);
        const opener = document.getElementById('apri') as HTMLButtonElement;
        act(() => { opener.focus(); });
        act(() => { opener.click(); });
        await wait(0);
        const veil = document.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(document.activeElement).toBe(veil);
        act(() => { pressEscape(veil); });
        await wait(0);
        expect(document.querySelector('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(opener);
    });

    it('B578: anche il pulsante «Chiudi» del velo restituisce il focus al pulsante di apertura', async () => {
        loadMock.fn.mockReturnValue(new Promise<void>(() => {}));
        function Harness() {
            const [open, setOpen] = useState(false);
            return (
                <>
                    <button type="button" id="apri" onClick={() => setOpen(true)}>Apri</button>
                    {open && <GameDataGate overlay onClose={() => setOpen(false)}>FIGLI</GameDataGate>}
                </>
            );
        }
        await mount(<Harness />);
        const opener = document.getElementById('apri') as HTMLButtonElement;
        act(() => { opener.focus(); });
        act(() => { opener.click(); });
        await wait(0);
        const closeBtn = document.querySelector<HTMLElement>('[role="dialog"] button')!;
        act(() => { closeBtn.click(); });
        await wait(0);
        expect(document.querySelector('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(opener);
    });

    it('B576: pulsante -> velo -> dati pronti -> modale -> Esc -> il focus torna al pulsante', async () => {
        let resolve!: () => void;
        loadMock.fn.mockReturnValue(new Promise<void>(r => { resolve = r; }));
        function Harness() {
            useEscapeToClose();
            const [open, setOpen] = useState(false);
            return (
                <>
                    <button type="button" id="apri" onClick={() => setOpen(true)}>Apri</button>
                    {open && (
                        <GameDataGate overlay onClose={() => setOpen(false)}>
                            <div className="modal-overlay">
                                <button type="button" className="modal-close" onClick={() => setOpen(false)}>x</button>
                            </div>
                        </GameDataGate>
                    )}
                </>
            );
        }
        await mount(<Harness />);
        const opener = document.getElementById('apri') as HTMLButtonElement;
        act(() => { opener.focus(); }); // focusin: e' l'elemento di apertura
        expect(document.activeElement).toBe(opener);
        act(() => { opener.click(); });
        await wait(0);

        // velo in attesa, con il focus
        const veil = document.querySelector<HTMLElement>('[role="dialog"]');
        expect(veil).not.toBeNull();
        expect(document.activeElement).toBe(veil);

        // dati pronti: il velo si smonta e compare il modale
        setGameData(saved);
        await act(async () => { resolve(); });
        await wait(0);
        expect(document.querySelector('[role="dialog"]')).toBeNull();
        expect(document.querySelector('.modal-overlay')).not.toBeNull();

        // Esc chiude il modale; dopo il ritardo di useEscapeToClose il focus e' sul pulsante, non su <body>
        act(() => { pressEscape(document.body); });
        expect(document.querySelector('.modal-overlay')).toBeNull();
        await wait(120);
        expect(document.activeElement).toBe(opener);
    });
});

describe('ErrorBoundary (DOM reale)', () => {
    it('B575: un figlio che lancia mostra il fallback con «Ricarica» e il pulsante chiama onReload', async () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        const reload = vi.fn();
        function Thrower(): ReactElement { throw new Error('GameDataNotReadyError (simulato)'); }
        await mount(<ErrorBoundary onReload={reload}><Thrower /></ErrorBoundary>);
        const alert = container.querySelector('[role="alert"]');
        expect(alert).not.toBeNull();
        expect(alert!.textContent).toContain(en['errorBoundary.title']);
        const button = [...container.querySelectorAll('button')].find(b => b.textContent === en['errorBoundary.reload']);
        expect(button).toBeDefined();
        act(() => { button!.click(); });
        expect(reload).toHaveBeenCalledTimes(1);
        expect(err).toHaveBeenCalled(); // l'errore resta in console
        err.mockRestore();
    });

    it('senza errori rende i figli', async () => {
        await mount(<ErrorBoundary><p>ok</p></ErrorBoundary>);
        expect(container.textContent).toBe('ok');
        expect(container.querySelector('[role="alert"]')).toBeNull();
    });
});
