// @vitest-environment happy-dom
/**
 * DOM reale per B533 (Planner): Invio su una card apre il selettore e il focus deve entrare nel modale (non restare
 * sulla card dietro); con Esc il focus torna alla card. Il harness riproduce la riga del planner (LevelSidebar:
 * `role="button"`, `tabIndex=0`, Invio/Spazio attivano) e un modale `.modal-overlay` senza `autoFocus`.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { focusIntoOverlay, tabbablesIn, trapTabInTopModal, useEscapeToClose } from './useEscapeToClose';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
/**
 * Attende (a passi di 10 ms, dentro act) che la condizione sia vera, al massimo `timeout` ms; poi l'`expect` del test decide.
 * Il focus arriva da un setTimeout(0) dell'hook: con un'attesa fissa sotto carico (shuffle, piu' sessioni sul PC) a volte non basta.
 */
async function settle(condition: () => boolean, timeout = 3000): Promise<void> {
    const start = Date.now();
    while (!condition() && Date.now() - start < timeout) await wait(10);
}
const focusIs = (id: string) => () => document.activeElement === document.getElementById(id);
it('protegge tutti gli sfondi delle finestre dal clic di fine selezione e lascia passare il clic diretto', () => {
    const classes = new Set<string>();
    for (const dir of ['components', 'pages']) {
        const base = resolve(__dirname, '..', dir);
        for (const file of readdirSync(base, { recursive: true, encoding: 'utf8' })) {
            if (!file.endsWith('.tsx') || file.includes('.test.')) continue;
            const source = readFileSync(resolve(base, file), 'utf8');
            for (const [, name] of source.matchAll(/className="([\w-]+-overlay)\b[^"]*"[^>]*\bonClick=/g)) classes.add(name);
        }
    }
    expect(classes.has('modal-overlay')).toBe(true);
    function Dialog() {
        useEscapeToClose();
        return <>{[...classes, ''].map(name =>
            <div key={name} className={name} data-modal-overlay={!name || undefined} onClick={() => { closed++; }}><textarea /></div>)}</>;
    }
    let closed = 0;
    act(() => root.render(<Dialog />));
    for (const overlay of container.children) {
        closed = 0;
        const clickFrom = (start: Element) => {
            start.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
            overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
        };
        clickFrom(overlay.firstElementChild!);
        expect(closed, overlay.className).toBe(0);
        clickFrom(overlay);
        expect(closed).toBe(1);
    }
});
function press(target: EventTarget, key: string): void {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function Planner({ autoFocusSearch = false, withSearch = true }: { autoFocusSearch?: boolean; withSearch?: boolean }) {
    useEscapeToClose();
    const [open, setOpen] = useState(false);
    return (
        <>
            <div
                id="card" className="choice-card" role="button" tabIndex={0} aria-haspopup="dialog"
                onClick={() => setOpen(true)}
                onKeyDown={e => { if (e.target === e.currentTarget && e.key === 'Enter') { e.preventDefault(); setOpen(true); } }}
            >Talento di classe</div>
            {open && (
                <div className="modal-overlay">
                    <div className="selection-modal">
                        <div className="modal-header"><button type="button" className="modal-close" onClick={() => setOpen(false)}>x</button></div>
                        <div className="modal-content">
                            {withSearch && <input type="search" id="ricerca" autoFocus={autoFocusSearch} />}
                            <button type="button" id="prima-opzione">Opzione</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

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

/** Card -> selettore (FeatBrowser) -> dettaglio (DetailModal) impilato sopra: ogni overlay ha la propria «x». */
function Stacked({ custom = false }: { custom?: boolean }) {
    useEscapeToClose();
    const [browser, setBrowser] = useState(false);
    const [detail, setDetail] = useState(false);
    return (
        <>
            <div id="card" role="button" tabIndex={0} onClick={() => setBrowser(true)}
                onKeyDown={e => { if (e.target === e.currentTarget && e.key === 'Enter') setBrowser(true); }}>Card</div>
            {browser && (
                <div className={custom ? undefined : 'modal-overlay'} data-modal-overlay={custom || undefined} id="sotto">
                    <div className="selection-modal">
                        <div className="modal-header"><button type="button" className={custom ? undefined : 'modal-close'} data-modal-close={custom || undefined} onClick={() => setBrowser(false)}>x</button></div>
                        <div className="modal-content">
                            <button type="button" id="voce" onClick={() => setDetail(true)}>Voce</button>
                        </div>
                    </div>
                </div>
            )}
            {detail && (
                <div className="modal-overlay" id="sopra">
                    <div className="selection-modal">
                        <div className="modal-header"><button type="button" className="modal-close" onClick={() => setDetail(false)}>x</button></div>
                        <div className="modal-content"><button type="button" id="dettaglio">Dettaglio</button></div>
                    </div>
                </div>
            )}
        </>
    );
}

describe('modali impilati: il focus torna all\'elemento di apertura del modale sotto', () => {
    it.each([false, true])('Esc chiude solo la cima e riporta il focus prima alla voce e poi alla card, velo personalizzato %s', async custom => {
        await act(async () => { root.render(<Stacked custom={custom} />); });
        const card = document.getElementById('card') as HTMLElement;
        act(() => { card.focus(); press(card, 'Enter'); });
        await settle(focusIs('voce'));
        const voce = document.getElementById('voce') as HTMLElement;
        expect(document.activeElement).toBe(voce);

        act(() => { voce.click(); });
        await settle(() => !!document.getElementById('sopra')?.contains(document.activeElement));
        expect(document.getElementById('sopra')).not.toBeNull();
        expect(document.getElementById('sopra')!.contains(document.activeElement)).toBe(true);

        act(() => { press(document.activeElement ?? document.body, 'Escape'); });
        expect(document.getElementById('sopra')).toBeNull();
        expect(document.getElementById('sotto')).not.toBeNull();
        await settle(() => document.activeElement === voce);
        expect(document.activeElement).toBe(voce);

        act(() => { press(document.activeElement ?? document.body, 'Escape'); });
        expect(document.getElementById('sotto')).toBeNull();
        await settle(() => document.activeElement === card);
        expect(document.activeElement).toBe(card);
    });
});

/**
 * Come `Stacked`, ma il modale in cima gestisce Esc da se' (`data-escape-managed`, come DetailModal) e, a scelta,
 * la voce che ha aperto il dettaglio sparisce dal modale sotto (resta un altro controllo + la «x»).
 */
function StackedManaged({ dropVoce = false }: { dropVoce?: boolean }) {
    useEscapeToClose();
    const [browser, setBrowser] = useState(false);
    const [detail, setDetail] = useState(false);
    return (
        <>
            <div id="card" role="button" tabIndex={0} onClick={() => setBrowser(true)}
                onKeyDown={e => { if (e.target === e.currentTarget && e.key === 'Enter') setBrowser(true); }}>Card</div>
            {browser && (
                <div className="modal-overlay" id="sotto">
                    <div className="selection-modal">
                        <div className="modal-header"><button type="button" className="modal-close" onClick={() => setBrowser(false)}>x</button></div>
                        <div className="modal-content">
                            {!(dropVoce && detail) && <button type="button" id="voce" onClick={() => setDetail(true)}>Voce</button>}
                            <button type="button" id="altro">Altro</button>
                        </div>
                    </div>
                </div>
            )}
            {detail && (
                <div className="modal-overlay" id="sopra" data-escape-managed
                    onKeyDown={e => { if (e.key === 'Escape') setDetail(false); }}>
                    <div className="selection-modal">
                        <div className="modal-content"><button type="button" id="dettaglio">Dettaglio</button></div>
                    </div>
                </div>
            )}
        </>
    );
}

describe('modali impilati con overlay in cima data-escape-managed (DetailModal)', () => {
    async function openBoth(): Promise<{ card: HTMLElement; voce: HTMLElement | null }> {
        const card = document.getElementById('card') as HTMLElement;
        act(() => { card.focus(); press(card, 'Enter'); });
        await settle(focusIs('voce'));
        const voce = document.getElementById('voce');
        expect(document.activeElement).toBe(voce);
        act(() => { voce!.click(); });
        await settle(() => !!document.getElementById('sopra')?.contains(document.activeElement));
        expect(document.getElementById('sopra')!.contains(document.activeElement)).toBe(true);
        return { card, voce };
    }

    it('Esc chiude l\'overlay in cima da solo (ramo restoreFocusIfOverlayClosed) -> focus sulla voce del modale sotto, non sulla card', async () => {
        await act(async () => { root.render(<StackedManaged />); });
        const { voce } = await openBoth();
        act(() => { press(document.activeElement ?? document.body, 'Escape'); });
        expect(document.getElementById('sopra')).toBeNull();
        expect(document.getElementById('sotto')).not.toBeNull();
        await settle(() => document.activeElement === voce);
        expect(document.activeElement).toBe(voce);
    });

    it('la voce salvata non c\'e\' piu\' ma il modale sotto e\' aperto -> focus sul primo controllo di quell\'overlay (non sulla card, non sulla «x»)', async () => {
        await act(async () => { root.render(<StackedManaged dropVoce />); });
        const { card } = await openBoth();
        expect(document.getElementById('voce')).toBeNull();
        act(() => { press(document.activeElement ?? document.body, 'Escape'); });
        expect(document.getElementById('sopra')).toBeNull();
        await settle(focusIs('altro'));
        expect(document.activeElement).not.toBe(card);
        expect(document.activeElement).toBe(document.getElementById('altro'));
    });
});

describe('B533: focus nel selettore aperto da una card del planner', () => {
    it('card con focus -> Invio -> il focus e\' dentro il modale (campo di ricerca); Esc -> torna alla card', async () => {
        await act(async () => { root.render(<Planner />); });
        const card = document.getElementById('card') as HTMLElement;
        act(() => { card.focus(); });
        expect(document.activeElement).toBe(card);

        act(() => { press(card, 'Enter'); });
        await settle(focusIs('ricerca'));
        const overlay = document.querySelector<HTMLElement>('.modal-overlay');
        expect(overlay).not.toBeNull();
        expect(overlay!.contains(document.activeElement)).toBe(true);
        expect(document.activeElement).toBe(document.getElementById('ricerca'));

        act(() => { press(document.activeElement ?? document.body, 'Escape'); });
        expect(document.querySelector('.modal-overlay')).toBeNull();
        await settle(() => document.activeElement === card);
        expect(document.activeElement).toBe(card);
    });

    it('senza campo di ricerca il focus va al primo controllo che non e\' la «x»', async () => {
        await act(async () => { root.render(<Planner withSearch={false} />); });
        const card = document.getElementById('card') as HTMLElement;
        act(() => { card.focus(); press(card, 'Enter'); });
        await settle(focusIs('prima-opzione'));
        expect(document.activeElement).toBe(document.getElementById('prima-opzione'));
    });

    it('un modale che ha gia\' il proprio autoFocus non viene toccato', async () => {
        await act(async () => { root.render(<Planner autoFocusSearch />); });
        const card = document.getElementById('card') as HTMLElement;
        act(() => { card.focus(); press(card, 'Enter'); });
        await settle(focusIs('ricerca'));
        expect(document.activeElement).toBe(document.getElementById('ricerca'));
    });

    it('focusIntoOverlay: nessun controllo dentro -> false; velo transitorio -> false; touch (focusFields=false) -> bottone, non il campo', () => {
        const empty = document.createElement('div');
        empty.className = 'modal-overlay';
        document.body.appendChild(empty);
        expect(focusIntoOverlay(empty)).toBe(false);

        const veil = document.createElement('div');
        veil.className = 'modal-overlay';
        veil.setAttribute('data-focus-transient', '');
        veil.innerHTML = '<input type="search" />';
        document.body.appendChild(veil);
        expect(focusIntoOverlay(veil)).toBe(false);

        const touch = document.createElement('div');
        touch.className = 'modal-overlay';
        touch.innerHTML = '<input type="search" id="s" /><button id="b">ok</button>';
        document.body.appendChild(touch);
        expect(focusIntoOverlay(touch, document, false)).toBe(true);
        expect(document.activeElement).toBe(touch.querySelector('#b'));
    });
});

/** Modale a mano nel DOM (senza React): `html` e' il contenuto del dialogo. */
function mountOverlay(html: string): HTMLElement {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="selection-modal">${html}</div>`;
    document.body.appendChild(ov);
    return ov;
}
const byId = (id: string) => document.getElementById(id) as HTMLElement;
/** Tab / Maiusc+Tab sul controllo `from`; true se il trap l'ha intercettato (altrimenti il browser lo gestirebbe da solo). */
function tab(from: HTMLElement, shift = false): { handled: boolean } {
    let prevented = false;
    const handled = trapTabInTopModal({
        key: 'Tab', shiftKey: shift, ctrlKey: false, altKey: false, metaKey: false, defaultPrevented: false,
        target: from, preventDefault: () => { prevented = true; },
    });
    return { handled: handled && prevented };
}

describe('P1-a: focus iniziale e trap ignorano i controlli non visibili (375 px: filtri display:none)', () => {
    const FILTERS = '<label style="display:none"><input type="checkbox" id="chk" /></label>';

    it('focusIntoOverlay (touch): salta la checkbox display:none e prende il primo controllo visibile', () => {
        const ov = mountOverlay(`<button type="button" class="modal-close" id="x">x</button>${FILTERS}<input type="search" id="s" /><button id="b1">Uno</button>`);
        expect(focusIntoOverlay(ov, document, false)).toBe(true);
        expect(document.activeElement).toBe(byId('b1'));
        expect(document.activeElement).not.toBe(byId('chk'));
    });

    it('focusIntoOverlay (desktop): primo controllo visibile = campo di ricerca, mai la checkbox nascosta', () => {
        const ov = mountOverlay(`${FILTERS}<input type="search" id="s" /><button id="b1">Uno</button>`);
        expect(focusIntoOverlay(ov)).toBe(true);
        expect(document.activeElement).toBe(byId('s'));
    });

    it('antenato nascosto o visibility:hidden: scartati; nessun controllo valido -> focus sul contenitore del modale (tabindex -1)', () => {
        const ov = mountOverlay(`<div style="display:none"><button id="n1">n</button></div><button id="n2" style="visibility:hidden">n</button>${FILTERS}`);
        expect(focusIntoOverlay(ov, document, false)).toBe(true);
        const box = ov.querySelector('.selection-modal') as HTMLElement;
        expect(document.activeElement).toBe(box);
        expect(box.getAttribute('tabindex')).toBe('-1');
    });

    it('trap: Tab dall\'ultimo visibile -> primo visibile, Maiusc+Tab dal primo -> ultimo, mai sul controllo nascosto', () => {
        mountOverlay(`${FILTERS}<button id="a">A</button><button id="b">B</button><button id="n" style="display:none">N</button>`);
        byId('b').focus();
        expect(tab(byId('b')).handled).toBe(true);
        expect(document.activeElement).toBe(byId('a'));
        expect(tab(byId('a'), true).handled).toBe(true);
        expect(document.activeElement).toBe(byId('b'));
    });

    it('modale senza controlli con Tab: Tab e Maiusc+Tab restano nel modale (contenitore), non vanno alla pagina dietro', () => {
        const behind = document.createElement('button');
        behind.id = 'dietro';
        document.body.appendChild(behind);
        const ov = mountOverlay(`${FILTERS}<p>solo testo</p>`);
        expect(focusIntoOverlay(ov, document, false)).toBe(true);
        const box = ov.querySelector('.selection-modal') as HTMLElement;
        expect(tab(box).handled).toBe(true);
        expect(document.activeElement).toBe(box);
        expect(tab(box, true).handled).toBe(true);
        expect(document.activeElement).toBe(box);
        expect(ov.contains(document.activeElement)).toBe(true);
    });
});

describe('P1-b: liste scorrevoli nel giro del trap', () => {
    it('tabbablesIn include la lista scorrevole con tabindex 0, nell\'ordine del documento', () => {
        const ov = mountOverlay('<input type="search" id="s" /><div id="lista" tabindex="0"><span>riga</span></div><button id="ok">Ok</button>');
        expect(tabbablesIn(ov).map(el => el.id)).toEqual(['s', 'lista', 'ok']);
    });

    it('giro completo con la lista tabindex 0: Tab dall\'ultimo -> primo, Maiusc+Tab dal primo -> ultimo, dalla lista lascia il nativo', () => {
        mountOverlay('<input type="search" id="s" /><div id="lista" tabindex="0"><span>riga</span></div><button id="ok">Ok</button>');
        expect(tab(byId('ok')).handled).toBe(true);
        expect(document.activeElement).toBe(byId('s'));
        expect(tab(byId('s'), true).handled).toBe(true);
        expect(document.activeElement).toBe(byId('ok'));
        // dalla lista (nell'elenco) Tab/Maiusc+Tab sono quelli nativi: niente intercettazione
        expect(tab(byId('lista')).handled).toBe(false);
        expect(tab(byId('lista'), true).handled).toBe(false);
    });

    it('scroller reso focalizzabile dal browser (senza tabindex, fuori elenco): Maiusc+Tab va al controllo precedente, non all\'ultimo', () => {
        // sequenza reale del selettore talenti: ricerca, filtro, lista (scroller), Svuota, Annulla
        mountOverlay('<input type="search" id="s" /><button id="filtro">Filtro</button><div id="lista" class="browser-list"><span>riga</span></div><button id="svuota">Svuota</button><button id="annulla">Annulla</button>');
        const lista = byId('lista');
        expect(tab(lista, true).handled).toBe(true);
        expect(document.activeElement).toBe(byId('filtro'));
        // Tab in avanti dalla lista: segue un controllo, quindi passo al nativo
        expect(tab(lista).handled).toBe(false);
        // scroller come ultimo elemento: Tab ricomincia dal primo; come primo: Maiusc+Tab va all'ultimo
        const ov2 = mountOverlay('<div id="lista2" class="browser-list"><span>riga</span></div><button id="solo">Solo</button>');
        expect(tab(byId('lista2'), true).handled).toBe(true);
        expect(document.activeElement).toBe(byId('solo'));
        ov2.remove();
    });

    it('scroller in fondo senza controlli dopo: Tab torna al primo controllo', () => {
        mountOverlay('<button id="p">Primo</button><div id="coda" class="browser-list"><span>riga</span></div>');
        expect(tab(byId('coda')).handled).toBe(true);
        expect(document.activeElement).toBe(byId('p'));
    });
});
