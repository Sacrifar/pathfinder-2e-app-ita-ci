// @vitest-environment happy-dom
/**
 * Accessibilita' da tastiera (SF2-tastiera, P1-c + F3): tre controlli che rispondevano solo al clic.
 *  - nome della classe nell'intestazione (TopBar, `span.character-class`): role=button, tabIndex 0, Invio/Spazio aprono come il clic;
 *  - righe talento (FeatsPanel, `.feat-item`, anche con `detailFirst` del foglio mobile): idem, nome accessibile = testo della riga;
 *  - barra PF dell'intestazione desktop (SurvivalHeader, `.hp-bar-container`): idem, con aria-label; senza `onHPChange` resta inerte.
 * Per ciascuno: il focus lo raggiunge (tabIndex 0 = e' nella sequenza di Tab: happy-dom non sposta il focus con Tab), Invio apre,
 * Spazio apre, Esc chiude e il focus torna al controllo (useEscapeToClose, montato dalla pagina finta come in App.tsx).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getClassIdByName } from '../../data/classMetadata';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { useEscapeToClose } from '../../hooks/useEscapeToClose';
import { createEmptyCharacter, type Character } from '../../types/character';
import { DetailModal } from './DetailModal';
import { FeatsPanel } from './FeatsPanel';
import { SurvivalHeader } from './SurvivalHeader';
import { TopBar } from './TopBar';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    localStorage.clear();
});

const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
const press = async (el: HTMLElement, key: string) => {
    let ev!: KeyboardEvent;
    await act(async () => { ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); el.dispatchEvent(ev); });
    return ev;
};
const noop = (): void => undefined;

function Shell({ children }: { children: React.ReactNode }) {
    useEscapeToClose();
    return <LanguageProvider><DiceRollerProvider>{children}</DiceRollerProvider></LanguageProvider>;
}

/** Foglia il flusso comune: il controllo e' nella sequenza di Tab, Invio apre, Esc chiude e restituisce il focus; poi Spazio apre. */
async function expectKeyboardFlow(getControl: () => HTMLElement, isOpen: () => boolean) {
    const control = getControl();
    expect(control.tabIndex).toBe(0);
    act(() => { control.focus(); });
    expect(document.activeElement).toBe(control);
    expect(isOpen()).toBe(false);

    const enter = await press(control, 'Enter');
    expect(enter.defaultPrevented).toBe(true);
    await wait(30);
    expect(isOpen()).toBe(true);

    await press((document.activeElement as HTMLElement) ?? document.body, 'Escape');
    await wait(150);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(getControl());

    const space = await press(getControl(), ' ');
    expect(space.defaultPrevented).toBe(true);
    await wait(30);
    expect(isOpen()).toBe(true);
    await press((document.activeElement as HTMLElement) ?? document.body, 'Escape');
    await wait(150);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(getControl());
}

describe('nome della classe nell\'intestazione (TopBar)', () => {
    function Host({ withHandler = true }: { withHandler?: boolean }) {
        const [open, setOpen] = useState(false);
        return (
            <Shell>
                <TopBar characterName="Test" className="Fighter" level={3} speed={25} onMenuClick={noop} onRestClick={noop} onClassClick={withHandler ? () => setOpen(true) : undefined} />
                <DetailModal isOpen={open} onClose={() => setOpen(false)} title="Classe"><p>Meccaniche</p></DetailModal>
            </Shell>
        );
    }

    it('role=button, focalizzabile con Tab; Invio e Spazio aprono il modale di classe, Esc chiude e il focus torna al nome', async () => {
        await act(async () => { root.render(<Host />); });
        const control = () => container.querySelector<HTMLElement>('.character-class')!;
        expect(control().getAttribute('role')).toBe('button');
        await expectKeyboardFlow(control, () => document.querySelector('.modal-overlay') !== null);
    });

    it('senza onClassClick il nome resta testo semplice (niente role, niente tabindex)', async () => {
        await act(async () => { root.render(<Host withHandler={false} />); });
        const el = container.querySelector<HTMLElement>('.character-class')!;
        expect(el.getAttribute('role')).toBeNull();
        expect(el.hasAttribute('tabindex')).toBe(false);
    });
});

describe('righe talento (FeatsPanel)', () => {
    const fighter = (): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
        feats: [{ featId: 'double-slice', level: 2, source: 'class' as const }],
    });

    it('con onFeatClick (desktop): la riga ha role=button e nome accessibile; Invio e Spazio chiamano onFeatClick come il clic', async () => {
        const onFeatClick = vi.fn();
        await act(async () => { root.render(<Shell><FeatsPanel character={fighter()} onFeatClick={onFeatClick} hideBrowse /></Shell>); });
        const row = container.querySelector<HTMLElement>('.feat-item')!;
        expect(row.getAttribute('role')).toBe('button');
        expect(row.tabIndex).toBe(0);
        expect(row.textContent).toMatch(/Double Slice/i);
        act(() => { row.focus(); });
        expect(document.activeElement).toBe(row);
        expect((await press(row, 'Enter')).defaultPrevented).toBe(true);
        expect(onFeatClick).toHaveBeenCalledTimes(1);
        expect((await press(row, ' ')).defaultPrevented).toBe(true);
        expect(onFeatClick).toHaveBeenCalledTimes(2);
        row.click();
        expect(onFeatClick).toHaveBeenCalledTimes(3);
        expect(onFeatClick.mock.calls[0][0]).toBe(onFeatClick.mock.calls[2][0]);
        await press(row, 'a');
        expect(onFeatClick).toHaveBeenCalledTimes(3);
    });

    it('con detailFirst (foglio mobile): Invio/Spazio aprono il dettaglio, Esc chiude e il focus torna alla riga', async () => {
        await act(async () => { root.render(<Shell><FeatsPanel character={fighter()} onFeatClick={noop} hideBrowse detailFirst /></Shell>); });
        const row = () => container.querySelector<HTMLElement>('.feat-item')!;
        await expectKeyboardFlow(row, () => document.querySelector('.modal-overlay') !== null);
    });

    it('un tasto premuto su un controllo dentro la riga (es. un pulsante) non attiva la riga', async () => {
        const onFeatClick = vi.fn();
        await act(async () => { root.render(<Shell><FeatsPanel character={fighter()} onFeatClick={onFeatClick} hideBrowse /></Shell>); });
        const row = container.querySelector<HTMLElement>('.feat-item')!;
        const inner = row.querySelector<HTMLElement>('.feat-name')!;
        await press(inner, 'Enter');
        expect(onFeatClick).not.toHaveBeenCalled();
    });
});

describe('barra PF dell\'intestazione desktop (SurvivalHeader)', () => {
    const header = (onHPChange?: () => void) => (
        <Shell>
            <SurvivalHeader ac={18} hp={{ current: 30, max: 40 }} fortitude={5} reflex={4} will={6} onRest={noop} onAddCondition={noop} onAddBuff={noop} onHPChange={onHPChange} />
        </Shell>
    );

    it('role=button con nome accessibile; Invio e Spazio aprono la finestra PF, Esc chiude e il focus torna alla barra', async () => {
        await act(async () => { root.render(header(noop)); });
        const bar = () => container.querySelector<HTMLElement>('.hp-bar-container')!;
        expect(bar().getAttribute('role')).toBe('button');
        expect(bar().getAttribute('aria-label')).toBe('Manage Hit Points: 30/40');
        expect(bar().getAttribute('aria-haspopup')).toBe('dialog');
        await expectKeyboardFlow(bar, () => document.querySelector('.hp-modal-overlay') !== null);
    });

    it('in italiano il nome accessibile e\' localizzato', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await act(async () => { root.render(header(noop)); });
        expect(container.querySelector('.hp-bar-container')!.getAttribute('aria-label')).toBe('Gestisci punti ferita: 30/40');
    });

    it('senza onHPChange la barra e\' solo un indicatore (niente role, niente tabindex, Invio non apre nulla)', async () => {
        await act(async () => { root.render(header(undefined)); });
        const bar = container.querySelector<HTMLElement>('.hp-bar-container')!;
        expect(bar.getAttribute('role')).toBeNull();
        expect(bar.hasAttribute('tabindex')).toBe(false);
        await press(bar, 'Enter');
        expect(document.querySelector('.hp-modal-overlay')).toBeNull();
    });
});
