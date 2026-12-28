// @vitest-environment happy-dom
/**
 * Test DOM generico sul focus dei modali (SF2-strumenti; schema comune di B533, B578, B585): un modale che all'apertura non porta
 * il focus dentro, o non lo restituisce alla chiusura, o lascia scappare Tab/Esc.
 *
 * Per ogni modale rappresentativo (montato con il minimo di props, aperto da un pulsante con la tastiera) si verificano:
 *   open     - all'apertura il focus e' dentro il dialogo
 *   tab      - Tab dall'ultimo elemento focalizzabile non esce dal dialogo (con il trap o tornando al primo)
 *   esc      - Esc chiude il modale (tutti hanno onClose)
 *   restore  - dopo Esc il focus torna al pulsante che aveva aperto il modale
 *   restoreX - dopo la chiusura con la «x» attivata da tastiera il focus torna al pulsante che aveva aperto il modale
 *
 * Eccezioni: `KNOWN_BROKEN` elenca i controlli che oggi falliscono e NON vengono corretti qui («DA CORREGGERE»). Per ognuno il test
 * afferma che il controllo e' ancora rosso: quando qualcuno lo corregge il test diventa rosso e dice di togliere la voce dall'elenco.
 *
 * Il flusso Tab: happy-dom non sposta il focus con Tab. Si invia il keydown; se un gestore del modale lo ha gestito
 * (defaultPrevented) si controlla dove e' finito il focus, altrimenti si simula il comportamento del browser: il focus passa al
 * controllo successivo nel documento (nel harness c'e' un pulsante «dopo» che sta fuori dal modale, come il resto della pagina).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../hooks/useLanguage';
import { useEscapeToClose } from '../hooks/useEscapeToClose';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { DetailModal } from './desktop/DetailModal';
import { LanguagePickerModal } from './desktop/LanguagePickerModal';
import { SkillIncreaseModal } from './desktop/SkillIncreaseModal';
import { RestModal } from './desktop/RestModal';
import { NecromancerModal } from './desktop/NecromancerModal';
import { HPManageModal } from './desktop/HPManageModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Check = 'open' | 'tab' | 'esc' | 'restore' | 'restoreX';
const CHECKS: Check[] = ['open', 'tab', 'esc', 'restore', 'restoreX'];

const noop = (): void => undefined;
const character = (patch: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), ...patch } as Character);

interface ModalCase {
    name: string;
    /** Selettore dell'overlay (contenitore del dialogo) */
    overlay: string;
    /** Selettore del pulsante di chiusura «x» dentro l'overlay */
    closeButton: string;
    render: (onClose: () => void) => ReactElement;
}

const FOCUSABLE = 'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

const CASES: ModalCase[] = [
    {
        name: 'DetailModal (dettaglio generico)',
        overlay: '.modal-overlay', closeButton: '.modal-close',
        render: onClose => <DetailModal isOpen onClose={onClose} title="Dettaglio"><p>Testo</p><button type="button">Azione</button></DetailModal>,
    },
    {
        name: 'LanguagePickerModal (selection-modal con Esc proprio)',
        overlay: '.modal-overlay', closeButton: '.modal-close',
        render: onClose => <LanguagePickerModal title="Lingue" fixed={['Common']} takenElsewhere={[]} current="" onApply={noop} onClose={onClose} />,
    },
    {
        name: 'SkillIncreaseModal (selection-modal, Esc globale)',
        overlay: '.modal-overlay', closeButton: '.modal-close',
        render: onClose => <SkillIncreaseModal character={character({ level: 3 })} level={3} onClose={onClose} onApply={noop} />,
    },
    {
        name: 'RestModal (riposo)',
        overlay: '.modal-overlay', closeButton: '.modal-close',
        render: onClose => <RestModal character={character()} onClose={onClose} onCharacterUpdate={noop} />,
    },
    {
        name: 'NecromancerModal (modale di classe con overlay proprio)',
        overlay: '.modal-overlay', closeButton: '.modal-close',
        render: onClose => <NecromancerModal isOpen onClose={onClose} onCharacterUpdate={noop}
            character={character({ classId: getClassIdByName('Necromancer')!, level: 5 })} />,
    },
    {
        name: 'HPManageModal (PF, overlay .hp-modal-overlay)',
        overlay: '.hp-modal-overlay', closeButton: '.hp-modal-close',
        render: onClose => <HPManageModal hp={{ current: 5, max: 10 }} temporaryHP={0} onHPChange={noop} onClose={onClose} />,
    },
];

/**
 * DA CORREGGERE: controlli che oggi falliscono (chiave `<nome del caso>|<controllo>`) e perche'. Non vanno corretti in questo compito.
 * Il test controlla che falliscano ancora: se uno passa, va tolto da qui.
 */
// B609 e B610 corretti (useEscapeToClose: ritorno del focus con qualunque chiusura, focus trap, overlay `.hp-modal-overlay`): nessun caso aperto.
const KNOWN_BROKEN: Record<string, string> = {};

// --- harness -------------------------------------------------------------------------------------------------

let container: HTMLDivElement;
let root: Root;

const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
/**
 * Attende (a passi di 10 ms, dentro act) che la condizione sia vera, al massimo `timeout` ms; poi gli `expect` del test decidono.
 * Apertura e ripristino del focus passano da setTimeout dell'hook: con un'attesa fissa sotto carico (shuffle, PC occupato) a volte
 * non bastano. Si usa solo dove la condizione attesa e' POSITIVA: dove il test afferma che il focus NON si sposta resta l'attesa fissa.
 */
async function settle(condition: () => boolean, timeout = 3000): Promise<void> {
    const start = Date.now();
    while (!condition() && Date.now() - start < timeout) await wait(10);
}
function press(target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(ev);
    return ev;
}

/** Pagina finta: pulsante di apertura, modale (quando aperto), pulsante «dopo» (il resto della pagina, fuori dal modale). */
function Host({ c }: { c: ModalCase }) {
    useEscapeToClose();
    const [open, setOpen] = useState(false);
    return (
        <LanguageProvider>
            <button type="button" id="opener" onClick={() => setOpen(true)}>Apri</button>
            {open && c.render(() => setOpen(false))}
            <button type="button" id="dopo">Dopo</button>
        </LanguageProvider>
    );
}

// useBackToClose (usato da DetailModal e da molti modali) scrive nella cronologia della finestra (pushState) e, smontato il modale,
// rilascia la voce con un setTimeout(0) -> history.back() con popstate asincrono. Con modali che si aprono e chiudono uno dopo
// l'altro in un solo file, il rilascio di un test scatta dentro il test dopo e, tornando a una voce senza stato, happy-dom ricarica
// il documento: 0 `.modal-overlay`. La cronologia (tasto Indietro) non e' oggetto di questo file, che verifica focus, Tab ed Esc:
// pushState/back restano senza effetto per tutto il file, quindi nessuna asserzione sul focus o sui modali aperti e' indebolita (il
// modale si chiude sempre dal suo onClose, come qui). Il resto del modulo lo azzera il setup globale (src/testSetup.ts).
let historySpies: Array<{ mockRestore: () => void }> = [];
beforeAll(() => {
    historySpies = [
        vi.spyOn(window.history, 'pushState').mockImplementation(() => undefined),
        vi.spyOn(window.history, 'back').mockImplementation(() => undefined),
    ];
});
afterAll(() => {
    historySpies.forEach(s => s.mockRestore());
    historySpies = [];
});

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

async function openModal(c: ModalCase): Promise<{ opener: HTMLElement; overlay: HTMLElement }> {
    await act(async () => { root.render(<Host c={c} />); });
    const opener = document.getElementById('opener') as HTMLElement;
    act(() => { opener.focus(); });
    act(() => { opener.click(); });
    await wait(30);
    // Il focus entra nel dialogo con un setTimeout(0) dopo il commit: si aspetta che sia dentro (se non arriva, lo dice il controllo `open`)
    await settle(() => { const o = document.querySelector(c.overlay); return !!o && o.contains(document.activeElement); }, 1000);
    const overlay = document.querySelector<HTMLElement>(c.overlay);
    if (!overlay) throw new Error(`overlay ${c.overlay} non trovato dopo l'apertura`);
    return { opener, overlay };
}

/** Controlli focalizzabili del documento nell'ordine del DOM (come la sequenza di Tab, senza tabindex positivi). */
const documentFocusables = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];

async function runCheck(c: ModalCase, check: Check): Promise<boolean> {
    const { opener, overlay } = await openModal(c);
    switch (check) {
        case 'open':
            return overlay.contains(document.activeElement);
        case 'tab': {
            const inside = [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
            if (inside.length === 0) return false;
            const last = inside[inside.length - 1];
            act(() => { last.focus(); });
            let ev!: KeyboardEvent;
            act(() => { ev = press(last, 'Tab'); });
            if (ev.defaultPrevented) return overlay.contains(document.activeElement);
            // Nessun gestore: il browser passa al controllo successivo del documento
            const all = documentFocusables();
            const next = all[all.indexOf(last) + 1];
            return next ? overlay.contains(next) : false;
        }
        case 'esc': {
            act(() => { press(document.activeElement ?? document.body, 'Escape'); });
            await wait(120);
            return document.querySelector(c.overlay) === null;
        }
        case 'restore': {
            act(() => { press(document.activeElement ?? document.body, 'Escape'); });
            await wait(120);
            await settle(() => document.querySelector(c.overlay) === null && document.activeElement === opener, 1000);
            return document.querySelector(c.overlay) === null && document.activeElement === opener;
        }
        case 'restoreX': {
            const close = overlay.querySelector<HTMLElement>(c.closeButton);
            if (!close) return false;
            act(() => { close.focus(); });
            act(() => { close.click(); });
            await wait(120);
            await settle(() => document.querySelector(c.overlay) === null && document.activeElement === opener, 1000);
            return document.querySelector(c.overlay) === null && document.activeElement === opener;
        }
    }
}

/** Due modali impilati: A (aperto dal pulsante) contiene un pulsante che apre B. */
function NestedHost() {
    useEscapeToClose();
    const [a, setA] = useState(false);
    const [b, setB] = useState(false);
    return (
        <LanguageProvider>
            <button type="button" id="opener" onClick={() => setA(true)}>Apri</button>
            {a && (
                <DetailModal isOpen onClose={() => setA(false)} title="A">
                    <button type="button" id="a-open-b" onClick={() => setB(true)}>Apri B</button>
                    <button type="button" id="a-last">Ultimo di A</button>
                </DetailModal>
            )}
            {b && (
                <DetailModal isOpen onClose={() => setB(false)} title="B">
                    <button type="button" id="b-first">Primo di B</button>
                    <button type="button" id="b-last">Ultimo di B</button>
                </DetailModal>
            )}
            <button type="button" id="dopo">Dopo</button>
        </LanguageProvider>
    );
}

describe('focus dei modali: Maiusc+Tab e modali annidati (B609)', () => {
    it('Maiusc+Tab dal primo controllo porta all\'ultimo', async () => {
        const { overlay } = await openModal(CASES[2]);
        const inside = [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
        act(() => { inside[0].focus(); });
        let ev!: KeyboardEvent;
        act(() => { ev = press(inside[0], 'Tab', { shiftKey: true }); });
        expect(ev.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(inside[inside.length - 1]);
    });

    it('Tab dall\'ultimo torna al primo e Tab a meta\' dialogo non viene toccato', async () => {
        const { overlay } = await openModal(CASES[2]);
        const inside = [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
        expect(inside.length).toBeGreaterThan(2);
        act(() => { inside[1].focus(); });
        let mid!: KeyboardEvent;
        act(() => { mid = press(inside[1], 'Tab'); });
        expect(mid.defaultPrevented).toBe(false);
        act(() => { inside[inside.length - 1].focus(); });
        let ev!: KeyboardEvent;
        act(() => { ev = press(inside[inside.length - 1], 'Tab'); });
        expect(ev.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(inside[0]);
    });

    it('con due modali il trap vale solo per quello in cima e, chiuso il secondo, il focus torna nel primo', async () => {
        await act(async () => { root.render(<NestedHost />); });
        const opener = document.getElementById('opener') as HTMLElement;
        act(() => { opener.focus(); });
        act(() => { opener.click(); });
        await wait(30);
        const aOpenB = document.getElementById('a-open-b') as HTMLElement;
        act(() => { aOpenB.focus(); });
        act(() => { aOpenB.click(); });
        await wait(30);
        const overlays = document.querySelectorAll<HTMLElement>('.modal-overlay');
        expect(overlays.length).toBe(2);
        // Trap sul secondo
        const bLast = document.getElementById('b-last') as HTMLElement;
        const bFirst = document.getElementById('b-first') as HTMLElement;
        act(() => { bLast.focus(); });
        let evB!: KeyboardEvent;
        act(() => { evB = press(bLast, 'Tab'); });
        expect(evB.defaultPrevented).toBe(true);
        expect(overlays[1].contains(document.activeElement)).toBe(true);
        expect(document.activeElement).not.toBe(bLast);
        // Il primo controllo del secondo modale e' la «x» di chiusura (viene prima di «Primo di B» nel DOM)
        expect(document.activeElement).toBe(overlays[1].querySelector('.modal-close'));
        expect(document.activeElement).not.toBe(bFirst);
        // Un tasto premuto nel primo (sotto), con il focus davvero su «Ultimo di A», non viene catturato dal trap
        const aLast = document.getElementById('a-last') as HTMLElement;
        act(() => { aLast.focus(); });
        expect(document.activeElement).toBe(aLast);
        let evA!: KeyboardEvent;
        act(() => { evA = press(aLast, 'Tab'); });
        expect(evA.defaultPrevented).toBe(false);
        // Chiusura del secondo con la «x»: il focus torna dentro il primo, al pulsante che aveva aperto il secondo
        const closeB = overlays[1].querySelector<HTMLElement>('.modal-close')!;
        act(() => { closeB.focus(); });
        act(() => { closeB.click(); });
        await wait(120);
        await settle(() => document.querySelectorAll('.modal-overlay').length === 1 && document.activeElement === aOpenB, 1000);
        expect(document.querySelectorAll('.modal-overlay').length).toBe(1);
        expect(document.activeElement).toBe(aOpenB);
        expect(document.activeElement).not.toBe(opener);
        // Ora il trap vale per il primo
        const aOverlay = document.querySelector<HTMLElement>('.modal-overlay')!;
        const aInside = [...aOverlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
        const lastA = aInside[aInside.length - 1];
        act(() => { lastA.focus(); });
        let evA2!: KeyboardEvent;
        act(() => { evA2 = press(lastA, 'Tab'); });
        expect(evA2.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(aInside[0]);
    });
});

/** Overlay minimale (nessun footer): i controlli dei figli sono gli unici nel dialogo. */
function RawOverlayHost({ children }: { children: React.ReactNode }) {
    useEscapeToClose();
    return <div className="modal-overlay"><div>{children}</div></div>;
}

describe('focus dei modali: focus su <body>, controlli nascosti, chiusura con focus a vuoto (B609, correttivo 2)', () => {
    const hasOwn = Object.prototype.hasOwnProperty;
    const removeCheckVisibility = (): (() => void) => {
        // checkVisibility puo' stare su Element o su HTMLElement a seconda dell'ambiente: si tolgono entrambi e si ripristinano
        const holders: Array<[object, PropertyDescriptor]> = [];
        for (const proto of [Element.prototype, HTMLElement.prototype] as object[]) {
            if (hasOwn.call(proto, 'checkVisibility')) {
                holders.push([proto, Object.getOwnPropertyDescriptor(proto, 'checkVisibility')!]);
                delete (proto as { checkVisibility?: unknown }).checkVisibility;
            }
        }
        return () => { for (const [proto, d] of holders) Object.defineProperty(proto, 'checkVisibility', d); };
    };
    const focusables = (overlay: HTMLElement) => [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];

    it('con il focus su <body> e un modale aperto, Tab entra nel primo controllo e Maiusc+Tab nell\'ultimo', async () => {
        const { opener, overlay } = await openModal(CASES[2]);
        const inside = focusables(overlay);
        // Il focus finisce su <body> venendo da FUORI dal modale (l'ultimo elemento che lo perde e' il pulsante di apertura)
        const blurFromOutside = () => { act(() => { opener.focus(); }); act(() => { opener.blur(); }); };
        blurFromOutside();
        expect(document.activeElement).toBe(document.body);
        let tab!: KeyboardEvent;
        act(() => { tab = press(document.body, 'Tab'); });
        expect(tab.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(inside[0]);
        blurFromOutside();
        let back!: KeyboardEvent;
        act(() => { back = press(document.body, 'Tab', { shiftKey: true }); });
        expect(back.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(inside[inside.length - 1]);
    });

    it('clic dentro il modale (il focus passa da un controllo interno a <body>): Tab non viene intercettato', async () => {
        const { overlay } = await openModal(CASES[2]);
        const inside = focusables(overlay);
        act(() => { inside[1].focus(); });
        act(() => { inside[1].blur(); }); // clic su testo non focalizzabile del dialogo: focusout senza relatedTarget
        expect(document.activeElement).toBe(document.body);
        let tab!: KeyboardEvent;
        act(() => { tab = press(document.body, 'Tab'); });
        expect(tab.defaultPrevented).toBe(false);
        let back!: KeyboardEvent;
        act(() => { back = press(document.body, 'Tab', { shiftKey: true }); });
        expect(back.defaultPrevented).toBe(false);
    });

    it('senza checkVisibility un ultimo pulsante dentro <details> chiuso viene escluso (il summary diretto resta)', async () => {
        const restore = removeCheckVisibility();
        try {
            await act(async () => {
                root.render(<RawOverlayHost>
                    <button type="button" id="v1">Uno</button>
                    <details><summary id="sommario">Altro</summary><button type="button" id="in-chiuso">Dentro</button>
                        <details open><summary id="annidato">Annidato</summary><button type="button" id="in-annidato">Annidato dentro</button></details>
                    </details>
                </RawOverlayHost>);
            });
            await wait(30);
            const overlay = document.querySelector<HTMLElement>('.modal-overlay')!;
            const first = focusables(overlay)[0];
            const summary = document.getElementById('sommario') as HTMLElement;
            // L'ultimo raggiungibile e' il summary (i figli del details chiuso, anche annidati aperti, no)
            act(() => { summary.focus(); });
            let ev!: KeyboardEvent;
            act(() => { ev = press(summary, 'Tab'); });
            expect(ev.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(first);
            // Con il details aperto il suo pulsante torna raggiungibile
            act(() => { (document.getElementById('sommario')!.parentElement as HTMLDetailsElement).open = true; });
            const inChiuso = document.getElementById('in-annidato') as HTMLElement;
            act(() => { inChiuso.focus(); });
            let ev2!: KeyboardEvent;
            act(() => { ev2 = press(inChiuso, 'Tab'); });
            expect(ev2.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(first);
        } finally { restore(); }
    });

    it('il giro ultimo→primo porta il focus senza preventScroll (il controllo finisce in vista)', async () => {
        const { overlay } = await openModal(CASES[2]);
        const inside = focusables(overlay);
        const first = inside[0];
        const last = inside[inside.length - 1];
        act(() => { last.focus(); });
        const spy = vi.spyOn(first, 'focus');
        let ev!: KeyboardEvent;
        act(() => { ev = press(last, 'Tab'); });
        expect(ev.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(first);
        expect(spy).toHaveBeenCalled();
        expect(spy.mock.calls.every(args => !(args[0] as FocusOptions | undefined)?.preventScroll)).toBe(true);
        spy.mockRestore();
    });

    it('senza modale aperto Tab su <body> non viene toccato', async () => {
        await act(async () => { root.render(<Host c={CASES[2]} />); });
        let ev!: KeyboardEvent;
        act(() => { ev = press(document.body, 'Tab'); });
        expect(ev.defaultPrevented).toBe(false);
    });

    it('senza checkVisibility un ultimo controllo display:none non conta: Tab dall\'ultimo visibile torna al primo', async () => {
        const restore = removeCheckVisibility();
        try {
            expect((document.createElement('button') as { checkVisibility?: unknown }).checkVisibility).toBeUndefined();
            await act(async () => {
                root.render(<RawOverlayHost>
                    <button type="button" id="v1">Uno</button>
                    <button type="button" id="v2">Due</button>
                    <div style={{ display: 'none' }}><button type="button" id="nascosto">Nascosto</button></div>
                    <button type="button" id="invisibile" style={{ visibility: 'hidden' }}>Invisibile</button>
                </RawOverlayHost>);
            });
            await wait(30);
            const overlay = document.querySelector<HTMLElement>('.modal-overlay')!;
            const first = focusables(overlay)[0];
            const v2 = document.getElementById('v2') as HTMLElement;
            act(() => { v2.focus(); });
            let ev!: KeyboardEvent;
            act(() => { ev = press(v2, 'Tab'); });
            expect(ev.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(first);
        } finally { restore(); }
    });

    it('un ultimo pulsante [hidden] o dentro [inert] viene escluso dal trap', async () => {
        await act(async () => {
            root.render(<RawOverlayHost>
                <button type="button" id="v1">Uno</button>
                <button type="button" id="v2">Due</button>
                <button type="button" id="h" hidden>Nascosto</button>
                <div {...{ inert: '' }}><button type="button" id="i">Inerte</button></div>
            </RawOverlayHost>);
        });
        await wait(30);
        const overlay = document.querySelector<HTMLElement>('.modal-overlay')!;
        const first = focusables(overlay)[0];
        const v2 = document.getElementById('v2') as HTMLElement;
        act(() => { v2.focus(); });
        let ev!: KeyboardEvent;
        act(() => { ev = press(v2, 'Tab'); });
        expect(ev.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(first);
    });

    it('modali impilati: il secondo si apre con il focus su <body> (ramo lastInOverlay) e alla chiusura il focus torna nel primo', async () => {
        await act(async () => { root.render(<NestedHost />); });
        const opener = document.getElementById('opener') as HTMLElement;
        act(() => { opener.focus(); });
        act(() => { opener.click(); });
        await wait(30);
        // Ultimo elemento con il focus dentro A: «Ultimo di A»; poi il focus va su <body> e B si apre da un clic
        const aLast = document.getElementById('a-last') as HTMLElement;
        act(() => { aLast.focus(); });
        act(() => { aLast.blur(); });
        expect(document.activeElement).toBe(document.body);
        act(() => { (document.getElementById('a-open-b') as HTMLElement).click(); });
        await wait(30);
        const overlays = document.querySelectorAll<HTMLElement>('.modal-overlay');
        expect(overlays.length).toBe(2);
        // Chiusura con il focus ancora su <body>: torna a «Ultimo di A», non al pulsante fuori da entrambi
        act(() => { (document.activeElement as HTMLElement).blur(); });
        act(() => { overlays[1].querySelector<HTMLElement>('.modal-close')!.click(); });
        await wait(120);
        await settle(() => document.querySelectorAll('.modal-overlay').length === 1 && document.activeElement === aLast, 1000);
        expect(document.querySelectorAll('.modal-overlay').length).toBe(1);
        expect(document.activeElement).toBe(aLast);
        expect(document.activeElement).not.toBe(opener);
    });
});

/** Pagina con un campo di ricerca e una «card» non focalizzabile (un div) che apre il modale, come su un telefono. */
function SearchHost({ withSummary = false, autoFocusInput = false }: { withSummary?: boolean; autoFocusInput?: boolean }) {
    useEscapeToClose();
    const [open, setOpen] = useState(false);
    return (
        <LanguageProvider>
            <input id="ricerca" type="search" />
            <div id="card" onClick={() => setOpen(true)}>Card</div>
            {open && (
                <DetailModal isOpen onClose={() => setOpen(false)} title="Dettaglio">
                    <button type="button" id="primo">Primo</button>
                    {autoFocusInput && <input id="proprio" type="text" autoFocus />}
                    {withSummary && <details><summary id="sommario">Altro</summary><p>Testo</p></details>}
                </DetailModal>
            )}
        </LanguageProvider>
    );
}

describe('focus dei modali: ripiego sull\'ultimo focus e dispositivi touch (B609, revisione)', () => {
    const originalMatchMedia = window.matchMedia;
    afterEach(() => { window.matchMedia = originalMatchMedia; });
    const setTouch = (touch: boolean) => {
        window.matchMedia = ((query: string) => ({ matches: touch && query.includes('coarse'), media: query, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    };
    const closeWithX = async () => {
        const close = document.querySelector<HTMLElement>('.modal-overlay .modal-close')!;
        act(() => { close.click(); });
        await wait(120);
        expect(document.querySelector('.modal-overlay')).toBeNull();
    };

    it('con il focus su <body> all\'apertura la chiusura con la «x» non porta il focus su un campo visitato prima', async () => {
        setTouch(false);
        await act(async () => { root.render(<SearchHost />); });
        const search = document.getElementById('ricerca') as HTMLElement;
        act(() => { search.focus(); });
        act(() => { search.blur(); }); // il focusin sulla ricerca e' avvenuto, ora il focus e' su <body>
        expect(document.activeElement).toBe(document.body);
        act(() => { (document.getElementById('card') as HTMLElement).click(); });
        await wait(30);
        await closeWithX();
        expect(document.activeElement).not.toBe(search);
    });

    it('modale con autoFocus proprio aperto con il focus su <body>: la chiusura non porta il focus su un campo visitato prima', async () => {
        setTouch(false);
        await act(async () => { root.render(<SearchHost autoFocusInput />); });
        const search = document.getElementById('ricerca') as HTMLElement;
        act(() => { search.focus(); });
        act(() => { search.blur(); });
        expect(document.activeElement).toBe(document.body);
        act(() => { (document.getElementById('card') as HTMLElement).click(); });
        await wait(30);
        expect(document.activeElement).toBe(document.getElementById('proprio'));
        await closeWithX();
        expect(document.activeElement).not.toBe(search);
    });

    it('modale con autoFocus proprio aperto con il focus sul campo: la chiusura riporta il focus sul campo', async () => {
        setTouch(false);
        await act(async () => { root.render(<SearchHost autoFocusInput />); });
        const search = document.getElementById('ricerca') as HTMLElement;
        act(() => { search.focus(); });
        act(() => { (document.getElementById('card') as HTMLElement).click(); });
        await wait(30);
        expect(document.activeElement).toBe(document.getElementById('proprio'));
        await closeWithX();
        expect(document.activeElement).toBe(search);
    });

    it('desktop: con il focus ancora sul campo all\'apertura il ritorno resta sul campo (caso normale)', async () => {
        setTouch(false);
        await act(async () => { root.render(<SearchHost />); });
        const search = document.getElementById('ricerca') as HTMLElement;
        act(() => { search.focus(); });
        act(() => { (document.getElementById('card') as HTMLElement).click(); });
        await wait(30);
        await closeWithX();
        expect(document.activeElement).toBe(search);
    });

    it('touch: la chiusura non porta mai il focus su un campo di testo (niente tastiera virtuale)', async () => {
        setTouch(true);
        await act(async () => { root.render(<SearchHost />); });
        const search = document.getElementById('ricerca') as HTMLElement;
        act(() => { search.focus(); });
        act(() => { (document.getElementById('card') as HTMLElement).click(); });
        await wait(30);
        await closeWithX();
        expect(document.activeElement).not.toBe(search);
        expect(document.activeElement).toBe(document.body);
    });

    it('un <summary> come ultimo controllo: Tab torna al primo, Maiusc+Tab dal primo va al summary', async () => {
        setTouch(false);
        await act(async () => { root.render(<SearchHost withSummary />); });
        act(() => { (document.getElementById('card') as HTMLElement).click(); });
        await wait(30);
        const summary = document.getElementById('sommario') as HTMLElement;
        const overlay = document.querySelector<HTMLElement>('.modal-overlay')!;
        const first = overlay.querySelector<HTMLElement>(FOCUSABLE)!;
        act(() => { summary.focus(); });
        let ev!: KeyboardEvent;
        act(() => { ev = press(summary, 'Tab'); });
        expect(ev.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(first);
        let back!: KeyboardEvent;
        act(() => { back = press(first, 'Tab', { shiftKey: true }); });
        expect(back.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(summary);
    });
});

describe('focus dei modali: apertura, Tab, Esc, ritorno al pulsante di apertura', () => {
    for (const c of CASES) {
        describe(c.name, () => {
            for (const check of CHECKS) {
                const key = `${c.name}|${check}`;
                const reason = KNOWN_BROKEN[key];
                it(reason ? `${check}: DA CORREGGERE (${reason})` : check, async () => {
                    const ok = await runCheck(c, check);
                    if (reason) expect(ok, `ora passa: togliere «${key}» da KNOWN_BROKEN`).toBe(false);
                    else expect(ok).toBe(true);
                });
            }
        });
    }
});
