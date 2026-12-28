import { useEffect } from 'react';
import { isTouchDevice } from './useTouchDevice';

/** Overlay dei modali: `.modal-overlay` e l'overlay dell'HP modal (`.hp-modal-overlay`, con aspetto proprio: B610). */
const OVERLAY_SELECTOR = '.modal-overlay, .hp-modal-overlay, .spell-browser-overlay, .dice-box-overlay, [data-modal-overlay]';
const CLOSE_SELECTOR = '.modal-close, .hp-modal-close, .dice-box-close, [data-modal-close]';

// When a selection ends outside the dialog the browser clicks the common ancestor
// of the two targets (the backdrop). Intercept only that click, before React.
function guardBackdropClicks() {
    const backdrop = OVERLAY_SELECTOR + ', .main-menu-overlay';
    let startedInside = false;
    const down = (event: PointerEvent) => {
        startedInside = event.target instanceof Element && !event.target.matches(backdrop);
    };
    const reset = () => { startedInside = false; };
    const click = (event: MouseEvent) => {
        if (!event.detail) return; // keyboard or programmatic activation
        if (startedInside && event.target instanceof Element && event.target.matches(backdrop)) event.stopPropagation();
        reset();
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointercancel', reset, true);
    document.addEventListener('click', click, true);
    return () => {
        document.removeEventListener('pointerdown', down, true);
        document.removeEventListener('pointercancel', reset, true);
        document.removeEventListener('click', click, true);
    };
}

// GlobalDiceDisplay precedes the routes in the DOM but covers their dialogs.
function overlayStack(root: ParentNode) {
    const stack = [...root.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR)];
    const dice = stack.findIndex(el => el.classList?.contains('dice-box-overlay'));
    if (dice >= 0) stack.push(...stack.splice(dice, 1));
    return stack;
}

/**
 * Esc closes the topmost `.modal-overlay` by clicking its `.modal-close` button (same behaviour as the ×:
 * overlays without a × are mandatory and stay open). One global listener, no per-modal wiring.
 * Skipped when the key was already handled (defaultPrevented), when the overlay manages Esc itself
 * (`data-escape-managed`), or when the focus is in a widget where Esc has its own meaning.
 */
export function closeTopmostModalOnEscape(
    e: Pick<KeyboardEvent, 'key' | 'defaultPrevented' | 'target'>,
    root: ParentNode = document,
    openerOf?: (overlay: Element) => Element | undefined,
): boolean {
    if (e.key !== 'Escape' || e.defaultPrevented) return false;
    const target = e.target && typeof (e.target as Element).closest === 'function' ? e.target as Element : null;
    if (target?.closest('[contenteditable="true"], [role="combobox"][aria-expanded="true"], select[aria-expanded="true"]')) return false;
    const overlays = overlayStack(root);
    const top = overlays[overlays.length - 1];
    if (!top || top.hasAttribute('data-escape-managed')) return false;
    // A key pressed inside a different overlay than the topmost (e.g. a detail modal) is left to that one.
    // Except from the control that opened the topmost one: the focus has not moved into the new window yet.
    const targetOverlay = target?.closest(OVERLAY_SELECTOR);
    if (targetOverlay && targetOverlay !== top && target !== openerOf?.(top)) return false;
    const close = top.querySelector<HTMLElement>(CLOSE_SELECTOR);
    if (!close) return false;
    close.click();
    return true;
}

/** Campi in cui si scrive (il focus apre la tastiera virtuale su un dispositivo touch). */
export function isTextEntry(el: Element): boolean {
    return el.matches('textarea, [contenteditable]:not([contenteditable="false"]), input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"]):not([type="image"])');
}

/**
 * Moves the focus back to `opener` when the closed modal left it on <body> (keyboard users keep their place).
 * Sui dispositivi touch non si riporta mai il focus su un campo di testo: aprirebbe la tastiera virtuale dopo che l'utente
 * ha chiuso il dettaglio (su iOS il tocco non mette il focus, quindi il campo salvato puo' essere vecchio di minuti);
 * i pulsanti restano ripristinati (nessuna tastiera, e chi usa una tastiera fisica sul tablet conserva il posto).
 */
export function restoreFocusAfterClose(opener: HTMLElement | null, doc: Document = document, touch: boolean = isTouchDevice()): boolean {
    if (!opener || !opener.isConnected || (opener as HTMLButtonElement).disabled) return false;
    if (touch && isTextEntry(opener)) return false;
    const active = doc.activeElement;
    if (active && active !== doc.body && active.isConnected) return false;
    opener.focus({ preventScroll: true });
    return true;
}

/**
 * Restores the focus to `opener` only when an overlay really closed since `overlaysBefore` (so a modal that
 * stayed open never pulls the focus behind itself). Covers `data-escape-managed` overlays (DetailModal) too.
 */
export function restoreFocusIfOverlayClosed(opener: HTMLElement | null, overlaysBefore: number, doc: Document = document): boolean {
    if (doc.querySelectorAll(OVERLAY_SELECTOR).length >= overlaysBefore) return false;
    return restoreFocusAfterClose(opener, doc);
}

/**
 * Aggiorna l'«elemento di apertura» (ultimo con il focus fuori dall'overlay in cima) quando il focus si sposta su `target`.
 * Gli elementi dentro `[data-focus-transient]` (es. il velo del GameDataGate, che si smonta da solo) non contano:
 * se contassero, dopo la chiusura del modale il focus non tornerebbe al pulsante che lo ha aperto ma su <body>.
 */
export function nextOpenerOnFocusIn(prev: HTMLElement | null, target: EventTarget | null, doc: Document = document): HTMLElement | null {
    if (!(target instanceof HTMLElement) || target === doc.body) return prev;
    if (target.closest('[data-focus-transient]')) return prev;
    const overlays = overlayStack(doc);
    const top = overlays[overlays.length - 1];
    return !top || !top.contains(target) ? target : prev;
}

/**
 * Elemento a cui restituire il focus quando si chiude l'overlay in cima. Con modali impilati (DetailModal sopra un
 * FeatBrowser aperto da una card) l'elemento di apertura e' l'ultimo con il focus DENTRO l'overlay sotto, non la card
 * dietro entrambi: `lastInOverlay` tiene l'ultimo elemento con il focus per ogni overlay; `outsideOpener` e' quello
 * fuori da qualunque overlay (vale per l'overlay piu' in basso). Se l'elemento salvato nel modale sotto non esiste piu' ma il
 * modale sotto e' ancora aperto, il ripiego e' il primo controllo focalizzabile di quell'overlay (non la card fuori da entrambi).
 */
export function openerForTopOverlay(
    lastInOverlay: WeakMap<Element, HTMLElement>,
    outsideOpener: HTMLElement | null,
    doc: Document = document,
): HTMLElement | null {
    const overlays = overlayStack(doc);
    const below = overlays.length >= 2 ? overlays[overlays.length - 2] : null;
    if (!below) return outsideOpener;
    const inner = lastInOverlay.get(below);
    if (inner && inner.isConnected && below.contains(inner)) return inner;
    const all = [...below.querySelectorAll<HTMLElement>(OVERLAY_FOCUSABLE)];
    return all.find(el => !el.matches(CLOSE_SELECTOR)) ?? all[0] ?? outsideOpener;
}

const OVERLAY_FOCUSABLE ='input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * B533: when a modal opens and the focus stayed on the control behind it (keyboard: Enter on a card), moves it inside:
 * first search/text field, else the first control that is not the close ×, else the ×. Does nothing when the focus is
 * already inside (modals with their own `autoFocus`), for `data-focus-transient` veils, and on touch devices
 * (a focused field would pop the on-screen keyboard; they pass `focusFields: false`).
 */
export function focusIntoOverlay(overlay: HTMLElement | null, doc: Document = document, focusFields = true): boolean {
    if (!overlay || !overlay.isConnected || overlay.closest('[data-focus-transient]') || overlay.hasAttribute('data-focus-transient')) return false;
    const active = doc.activeElement;
    if (active && active !== doc.body && overlay.contains(active)) return false;
    // Repeated Enter must neither roll a die nor dismiss the panel.
    const dicePanel = overlay.querySelector<HTMLElement>(':scope > .dice-box-panel');
    if (dicePanel) {
        dicePanel.tabIndex = -1;
        dicePanel.focus({ preventScroll: true });
        return doc.activeElement === dicePanel;
    }
    // Solo controlli davvero visibili: a 375 px certi filtri sono `display:none` e `focus()` su di loro non ha effetto
    // (il focus resterebbe sul pulsante dietro il modale).
    const all = [...overlay.querySelectorAll<HTMLElement>(OVERLAY_FOCUSABLE)].filter(el => isTabbableVisible(el, overlay));
    const field = focusFields ? all.find(el => el.matches('input[type="search"], input[type="text"], input:not([type]), textarea')) : undefined;
    const isText = (el: HTMLElement) => el.matches('input[type="search"], input[type="text"], input:not([type]), textarea');
    const target = field ?? all.find(el => !el.matches(CLOSE_SELECTOR) && (focusFields || !isText(el))) ?? all.find(el => !isText(el) || focusFields);
    if (target) {
        target.focus({ preventScroll: true });
        if (doc.activeElement === target) return true;
    }
    // Nessun controllo valido (o il focus non ha attecchito): il focus va al contenitore del modale (tabindex -1),
    // cosi' Tab non parte dalla pagina dietro.
    const box = modalContainerOf(overlay);
    if (!box) return false;
    if (!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1');
    box.focus({ preventScroll: true });
    if (doc.activeElement === box) return true;
    return doc.activeElement === box;
}

/** Contenitore del modale dentro l'overlay (il dialogo): il primo figlio elemento; null se l'overlay e' vuoto. */
function modalContainerOf(overlay: HTMLElement): HTMLElement | null {
    return overlay.querySelector<HTMLElement>(':scope > [role="dialog"], :scope > .selection-modal, :scope > .modal-content') ?? overlay.firstElementChild as HTMLElement | null;
}

/** Come OVERLAY_FOCUSABLE, piu' i controlli che Tab raggiunge ma che non sono bersaglio dell'apertura (summary, contenteditable). */
const OVERLAY_TABBABLE = `${OVERLAY_FOCUSABLE}, summary, [contenteditable]:not([contenteditable="false"])`;

/**
 * Ripiego quando `checkVisibility` non esiste: `display: none` sull'elemento o su un antenato (fino all'overlay) o
 * `visibility: hidden/collapse` sull'elemento, o un antenato `<details>` non aperto (i suoi figli non si vedono, tranne il
 * `<summary>` diretto). Gli stili si leggono con getComputedStyle (funziona anche dove il layout non c'e', a differenza di
 * getClientRects/offsetParent).
 */
function isHiddenByStyle(el: HTMLElement, stop: HTMLElement): boolean {
    const view = el.ownerDocument.defaultView;
    if (!view) return false;
    const own = view.getComputedStyle(el);
    if (own.visibility === 'hidden' || own.visibility === 'collapse') return true;
    let child: HTMLElement | null = null;
    for (let node: HTMLElement | null = el; node; node = node === stop ? null : node.parentElement) {
        if (view.getComputedStyle(node).display === 'none') return true;
        if (child && node.tagName === 'DETAILS' && !node.hasAttribute('open') && !(child.tagName === 'SUMMARY' && child.parentElement === node)) return true;
        child = node;
    }
    return false;
}

/** Controllo non nascosto (`hidden`, `inert`, `display:none`, `visibility:hidden`, antenato nascosto): puo' ricevere il focus. */
function isTabbableVisible(el: HTMLElement, overlay: HTMLElement): boolean {
    if (el.closest('[hidden], [inert]')) return false;
    const visible = (el as HTMLElement & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
    return typeof visible === 'function' ? visible.call(el, { visibilityProperty: true }) : !isHiddenByStyle(el, overlay);
}

/**
 * Controlli raggiungibili con Tab dentro `overlay` (esclusi quelli nascosti). Le liste scorrevoli con `tabindex="0"`
 * sono gia' comprese (OVERLAY_FOCUSABLE); gli scroller che il browser rende focalizzabili da soli (Chrome, senza
 * `tabindex`) non si elencano: li gestisce il trap con la posizione nel documento (vedi `trapTabInTopModal`).
 */
export function tabbablesIn(overlay: HTMLElement): HTMLElement[] {
    return [...overlay.querySelectorAll<HTMLElement>(OVERLAY_TABBABLE)].filter(el => isTabbableVisible(el, overlay));
}

/**
 * B609: focus trap del modale in cima. Tab dall'ultimo controllo torna al primo, Maiusc+Tab dal primo va all'ultimo.
 * Vale solo per un tasto premuto DENTRO l'overlay in cima (con modali impilati il trap e' quello del secondo; un tasto
 * premuto in un altro overlay o fuori da ogni overlay, es. un menu a comparsa, non viene toccato). Salta i veli
 * `data-focus-transient`, i tasti gia' gestiti e le combinazioni con Ctrl/Alt/Meta.
 * `blurredFrom`: ultimo elemento che ha perso il focus finito su <body> (null se il focus non e' passato a <body> da un
 * elemento): se stava DENTRO l'overlay in cima, il focus a vuoto viene da un clic dentro il modale (testo non focalizzabile)
 * e il Tab nativo parte dal punto del clic, quindi non si intercetta.
 */
export function trapTabInTopModal(
    e: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey' | 'defaultPrevented' | 'target' | 'preventDefault'>,
    root: ParentNode = document,
    blurredFrom: Element | null = null,
): boolean {
    if (e.key !== 'Tab' || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return false;
    const target = e.target && typeof (e.target as Element).closest === 'function' ? e.target as HTMLElement : null;
    if (!target) return false;
    const overlays = overlayStack(root);
    const top = overlays[overlays.length - 1];
    if (!top || top.closest('[data-focus-transient]') || top.hasAttribute('data-focus-transient')) return false;
    // Focus su <body> con un modale aperto (es. dopo un clic su una zona non focalizzabile): Tab nativo andrebbe alla
    // pagina dietro, quindi entra nel modale (Tab: primo controllo, Maiusc+Tab: ultimo). Un tasto in un altro punto
    // fuori dall'overlay (menu a comparsa) non si tocca.
    const onBody = target === target.ownerDocument.body;
    if (!top.contains(target) && !onBody) return false;
    if (onBody && blurredFrom && top.contains(blurredFrom)) return false;
    const all = tabbablesIn(top);
    if (all.length === 0) {
        // Nessun controllo con Tab: il focus sta sul contenitore del modale (o su <body>) e Tab nativo uscirebbe dal modale.
        const box = modalContainerOf(top);
        if (!box || (!top.contains(target) && !onBody)) return false;
        e.preventDefault();
        if (!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1');
        if (box !== target) box.focus({ preventScroll: true });
        return true;
    }
    const first = all[0];
    const last = all[all.length - 1];
    const index = onBody ? -1 : all.indexOf(target);
    let next: HTMLElement | null = null;
    if (index === -1 && !onBody) {
        // Elemento nell'overlay ma fuori dall'elenco (scroller focalizzabile dal browser, contenitore del modale):
        // Maiusc+Tab va al controllo che lo precede nel documento (nessuno: l'ultimo), Tab lascia il passo al nativo
        // finche' ne segue uno (nessuno: il primo).
        const before = (el: HTMLElement) => !el.contains(target) && !!(target.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
        const after = (el: HTMLElement) => !!(target.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
        if (e.shiftKey) next = [...all].reverse().find(before) ?? last;
        else if (!all.some(after)) next = first;
    } else if (e.shiftKey && (index === 0 || index === -1)) next = last;
    else if (!e.shiftKey && (index === all.length - 1 || onBody)) next = first;
    if (!next) return false;
    e.preventDefault();
    // Il controllo raggiunto deve finire in vista (giro ultimo→primo o primo→ultimo in una lista scorsa): niente preventScroll.
    next.focus();
    return true;
}

export function useEscapeToClose(): void {
    useEffect(() => {
        // Last focused element outside the topmost overlay: the control that opened it
        let opener: HTMLElement | null = null;
        // Ultimo elemento con il focus dentro ciascun overlay (per i modali impilati)
        const lastInOverlay = new WeakMap<Element, HTMLElement>();
        // B609: elemento di apertura di ogni overlay, fissato quando compare (serve a qualunque chiusura: x, Annulla, velo, Esc)
        const openerOf = new WeakMap<Element, HTMLElement>();
        // Ultimo focusin: bersaglio e elemento che perdeva il focus (null = <body> o fuori dalla finestra)
        let lastFocusIn: { target: EventTarget | null; related: EventTarget | null } | null = null;
        // Ultimo elemento che ha perso il focus verso <body> (focusout senza relatedTarget); azzerato da ogni focusin
        let blurredToBody: Element | null = null;
        // Timer di ripristino del focus: cancellati allo smontaggio (e la callback non tocca `document` se l'ambiente non c'e' piu':
        // dopo la chiusura della finestra/del test scatterebbe «ReferenceError: document is not defined»)
        const timers = new Set<number>();
        const later = (fn: () => void, ms: number) => {
            const id = window.setTimeout(() => {
                timers.delete(id);
                if (typeof document === 'undefined') return;
                fn();
            }, ms);
            timers.add(id);
        };
        const rememberOpener = (ov: HTMLElement) => {
            if (ov.closest('[data-focus-transient]') || ov.hasAttribute('data-focus-transient')) return;
            const active = document.activeElement;
            let candidate: HTMLElement | null = null;
            if (active instanceof HTMLElement && active !== document.body && !ov.contains(active)) candidate = active;
            else {
                const all = overlayStack(document);
                const i = all.indexOf(ov);
                const below = i > 0 ? all[i - 1] : null;
                const inner = below ? lastInOverlay.get(below) : undefined;
                if (inner && inner.isConnected && below!.contains(inner)) candidate = inner;
                // Focus su <body> all'apertura (iOS: il tocco non lo sposta; clic su una card non focalizzabile): l'ultimo
                // focusin fuori dall'overlay puo' essere vecchio di minuti (es. la ricerca), meglio nessun ripristino.
                // Con il focus gia' dentro l'overlay (autoFocus) quell'ultimo focusin e' invece l'elemento di apertura.
                // Se pero' il focus e' entrato nell'overlay partendo da <body> (focusin senza relatedTarget: autoFocus proprio
                // con focus a vuoto), `opener` e' vecchio: nessun ripristino.
                else if (active instanceof HTMLElement && active !== document.body) {
                    const fromBody = lastFocusIn?.target === active && lastFocusIn.related === null;
                    if (!fromBody) candidate = opener;
                }
            }
            if (candidate) openerOf.set(ov, candidate);
        };
        // Un overlay e' sparito: se il focus e' finito su <body> torna al suo elemento di apertura (solo se non resta
        // un altro modale in cima che non lo contiene).
        const restoreAfterRemoval = (ov: Element) => {
            const saved = openerOf.get(ov);
            if (!saved) return;
            later(() => {
                const overlays = overlayStack(document);
                const top = overlays[overlays.length - 1];
                if (top && !top.contains(saved)) return;
                restoreFocusAfterClose(saved);
            }, 0);
        };
        // B533: a new `.modal-overlay` takes the focus (after the render commit, so `autoFocus` modals win)
        const seen = new WeakSet<Element>();
        const overlaysIn = (node: Node): HTMLElement[] => {
            if (!(node instanceof HTMLElement)) return [];
            return node.matches(OVERLAY_SELECTOR) ? [node] : [...node.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR)];
        };
        const onMutation = (records: MutationRecord[]) => {
            for (const rec of records) {
                rec.addedNodes.forEach(node => {
                    for (const ov of overlaysIn(node)) {
                        if (seen.has(ov)) continue;
                        seen.add(ov);
                        rememberOpener(ov);
                        if (ov.classList.contains('dice-box-overlay')) focusIntoOverlay(ov);
                        else later(() => { focusIntoOverlay(ov, document, !isTouchDevice()); }, 0);
                    }
                });
                rec.removedNodes.forEach(node => {
                    for (const ov of overlaysIn(node)) {
                        if (!ov.isConnected) restoreAfterRemoval(ov);
                    }
                });
            }
        };
        const observer = typeof MutationObserver !== 'undefined' ? new MutationObserver(onMutation) : null;
        observer?.observe(document.body, { childList: true, subtree: true });
        const onFocusIn = (e: FocusEvent) => {
            opener = nextOpenerOnFocusIn(opener, e.target);
            blurredToBody = null;
            lastFocusIn ={ target: e.target, related: e.relatedTarget ?? null };
            const t = e.target;
            if (t instanceof HTMLElement && t !== document.body && !t.closest('[data-focus-transient]')) {
                const ov = t.closest(OVERLAY_SELECTOR);
                if (ov) lastInOverlay.set(ov, t);
            }
        };
        const onFocusOut = (e: FocusEvent) => {
            blurredToBody = e.relatedTarget ? null : (e.target instanceof Element ? e.target : null);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (trapTabInTopModal(e, document, blurredToBody)) return;
            const saved = openerForTopOverlay(lastInOverlay, opener);
            const overlaysBefore = document.querySelectorAll(OVERLAY_SELECTOR).length;
            if (closeTopmostModalOnEscape(e, document, ov => openerOf.get(ov))) {
                // The key is used up: a window underneath with its own listener (detail modal, feat browser) must not close too,
                // wherever the focus was (on <body> after a click on a row that takes none)
                e.preventDefault();
                later(() => { restoreFocusAfterClose(saved); }, 60);
            } else if (e.key === 'Escape' && overlaysBefore > 0) later(() => { restoreFocusIfOverlayClosed(saved, overlaysBefore); }, 60);
        };
        const stopGuard = guardBackdropClicks();
        document.addEventListener('focusin', onFocusIn);
        document.addEventListener('focusout', onFocusOut);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            stopGuard();
            observer?.disconnect();
            timers.forEach(id => window.clearTimeout(id));
            timers.clear();
            document.removeEventListener('focusin', onFocusIn);
            document.removeEventListener('focusout', onFocusOut);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, []);
}
