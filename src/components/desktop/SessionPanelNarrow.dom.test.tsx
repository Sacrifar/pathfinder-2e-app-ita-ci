// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InitiativeEntry } from '../../services/gmSessionLogic';

/* QA #307: sotto 620 px di elenco le frecce di ordine stanno solo nella riga aperta, e la freccetta di apertura lo deve dire.
 * «PF non impostati» ha una forma breve per le righe strette; la frase intera resta nel nome accessibile. */
vi.mock('../../utils/initiativeSkill', () => ({ getInitiativeSkillName: (id: string) => id }));
vi.mock('../../utils/rollLabel', () => ({ localizedRollLabel: (roll: { label: string }) => roll.label }));
vi.mock('../../hooks/useLanguage', () => {
    const t = (key: string) => key;
    const value = { language: 'it', t };
    return { useLanguage: () => value };
});
vi.mock('../../styles/gm-session.css', () => ({}));

import { SessionPanel, TRACKER_ARROWS_MIN_WIDTH } from './SessionPanel';

let resize: ((width: number) => void)[] = [];
class FakeResizeObserver {
    private report: (width: number) => void;
    constructor(callback: ResizeObserverCallback) {
        this.report = width => callback([{ contentRect: { width } } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    observe() { resize.push(this.report); }
    unobserve() {}
    disconnect() { resize = resize.filter(r => r !== this.report); }
}

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    resize = [];
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
});

const noHp: InitiativeEntry = { id: 'q', name: 'Capitano', total: 20, isMonster: true, dex: 2, order: 0 };
const mount = () => act(() => root.render(
    <SessionPanel entries={[noHp]} currentTurn="" round={1} gm onTurn={() => undefined} rolls={[]} secretRollIds={[]} onMonsterRoll={() => undefined}
        manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} onStats={() => undefined} onRemoveMonster={() => undefined} />,
));
const width = (px: number) => act(() => resize.forEach(report => report(px)));
const toggle = () => host.querySelector<HTMLButtonElement>('.gm-row-toggle')!;

describe('tracker stretto (QA #307)', () => {
    it('sotto la soglia la freccetta chiusa dice che dentro si riordina; da 620 px in su no', () => {
        mount();
        width(TRACKER_ARROWS_MIN_WIDTH - 1);
        expect(toggle().title).toBe('gm.rowMore (gm.rowReorderHint)');
        expect(toggle().getAttribute('aria-label')).toBe('gm.rowMore (gm.rowReorderHint): Capitano');
        width(TRACKER_ARROWS_MIN_WIDTH);
        expect(toggle().title).toBe('gm.rowMore');
        expect(toggle().getAttribute('aria-label')).toBe('gm.rowMore: Capitano');
    });

    it('a riga aperta le frecce si vedono: nessun suggerimento', () => {
        mount();
        width(500);
        act(() => toggle().click());
        expect(toggle().title).toBe('gm.rowLess');
    });

    it('un elenco nascosto (larghezza 0) non conta come stretto', () => {
        mount();
        width(0);
        expect(toggle().title).toBe('gm.rowMore');
    });

    it('«PF non impostati»: forma breve per le righe strette, frase intera nel title e nel nome accessibile', () => {
        mount();
        const bar = host.querySelector<HTMLButtonElement>('.gm-hp-bar')!;
        expect(bar.querySelector('.gm-stats-none-full')?.textContent).toBe('gm.statsHpNone');
        const short = bar.querySelector('.gm-stats-none-short');
        expect(short?.textContent).toBe('—');
        expect(short?.getAttribute('aria-hidden')).toBe('true');
        expect(bar.title).toContain('gm.statsHpNone');
        expect(bar.getAttribute('aria-label')).toContain('gm.statsHpNone');
    });

    it('la soglia del codice e quella del CSS coincidono, e le frecce si nascondono solo li\'', () => {
        const css = readFileSync(resolve(__dirname, '../../styles/gm-session.css'), 'utf8');
        const block = css.slice(css.indexOf(`@container gm-tracker (max-width: ${TRACKER_ARROWS_MIN_WIDTH - 1}.98px)`));
        expect(block.startsWith('@container')).toBe(true);
        expect(block.slice(0, block.indexOf('\n    }'))).toContain('.gm-move-btns { display: none; }');
        expect(css.match(/\.gm-move-btns \{ display: none; \}/g)).toHaveLength(1);
    });
});
