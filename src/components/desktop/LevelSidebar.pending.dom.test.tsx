// @vitest-environment happy-dom
/**
 * S02 (DOM reale): il clic sul badge «N scelte da fare» porta lo scroll e il focus alla prima riga da scegliere;
 * dopo il clic su «+»/«−» (e solo allora) la barra scorre alla sezione del livello nuovo.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { BuildChoice } from './LevelSidebar';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    LevelSidebar: React.FC<{ sections: Array<{ level: number; choices: BuildChoice[] }>; currentLevel: number; onLevelChange?: (level: number) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;
const scrolled: Array<{ level: string | null; id: string | null }> = [];

beforeAll(async () => {
    const sidebar = await import('./LevelSidebar');
    const lang = await import('../../hooks/useLanguage');
    m = { LevelSidebar: sidebar.LevelSidebar as unknown as Mod['LevelSidebar'], LanguageProvider: lang.LanguageProvider };
}, 90_000);

beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
    scrolled.length = 0;
    // happy-dom non implementa lo scroll: si registra su quale elemento viene chiesto
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
        scrolled.push({ level: this.getAttribute('data-level-section'), id: this.getAttribute('data-choice-id') });
    });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
});

const choice = (id: string, patch: Partial<BuildChoice> = {}): BuildChoice => ({
    id, type: 'classFeat', label: 'Class Feat', value: '', required: true, onClick: vi.fn(), ...patch,
});
const sections = [
    { level: 1, choices: [choice('a', { value: 'Fatto' }), choice('b')] },
    { level: 2, choices: [choice('c')] },
    { level: 3, choices: [choice('d')] },
    { level: 4, choices: [choice('e')] },
];
const mount = (currentLevel: number) => act(() => {
    root.render(<m.LanguageProvider><m.LevelSidebar sections={sections} currentLevel={currentLevel} /></m.LanguageProvider>);
});

describe('focusFirstPendingChoice (condiviso col foglio mobile)', () => {
    it('scorre al primo elemento con data-pending e gli dà il focus, anche quando il controllo è dentro la riga', async () => {
        const { focusFirstPendingChoice } = await import('./levelSections');
        container.innerHTML = '<button id="x">altro</button><button id="p1" data-pending="true">uno</button><div data-pending="true" id="p2"><select id="s"></select></div>';
        expect(focusFirstPendingChoice(container)).toBe(true);
        expect(document.activeElement?.id).toBe('p1');
        expect(scrolled).toHaveLength(1);
        container.querySelector('#p1')?.removeAttribute('data-pending');
        expect(focusFirstPendingChoice(container)).toBe(true);
        expect(document.activeElement?.id).toBe('s');
    });

    it('senza righe da fare non fa nulla e lo dice', async () => {
        const { focusFirstPendingChoice } = await import('./levelSections');
        container.innerHTML = '<button id="x">altro</button>';
        expect(focusFirstPendingChoice(container)).toBe(false);
        expect(focusFirstPendingChoice(null)).toBe(false);
    });
});

describe('LevelSidebar: guida alle scelte', () => {
    it.each([['it', 'Dedizione del Vendicatore'], ['en', 'Avenger Dedication']] as const)('mostra il doppione pendente in %s', async (language, value) => {
        localStorage.setItem('pf2e-language', language);
        const { makePrintTranslator } = await import('../../utils/printSheet');
        const staleNote = makePrintTranslator(language)('featChoice.nonRepeatable');
        const row = choice('duplicate', { value, staleNote, invalidDuplicate: true, valueFlags: ['warning'] });
        act(() => root.render(<m.LanguageProvider><m.LevelSidebar currentLevel={4} sections={[{ level: 4, choices: [row] }]} /></m.LanguageProvider>));
        const pending = container.querySelector('[data-pending="true"]')!;
        expect(pending.textContent).toContain(staleNote);
        expect(pending.querySelector('.choice-value')?.textContent).toContain(value);
    });
    it('il badge in italiano dice «N scelte da fare»; il clic scorre alla prima riga da scegliere e le dà il focus', () => {
        mount(3);
        const badge = container.querySelector<HTMLButtonElement>('.level-pending-badge')!;
        expect(badge.textContent).toContain('3 scelte da fare');
        act(() => badge.click());
        expect(scrolled.at(-1)?.id).toBe('b');
        expect(document.activeElement?.getAttribute('data-choice-id')).toBe('b');
    });

    it('dopo aver scelto la prima, il clic porta alla successiva (livello 2)', () => {
        mount(3);
        act(() => root.render(<m.LanguageProvider><m.LevelSidebar currentLevel={3} sections={[
            { level: 1, choices: [choice('a', { value: 'Fatto' }), choice('b', { value: 'Fatto' })] }, ...sections.slice(1),
        ]} /></m.LanguageProvider>));
        expect(container.querySelector('.level-pending-badge')?.textContent).toContain('2 scelte da fare');
        act(() => container.querySelector<HTMLButtonElement>('.level-pending-badge')!.click());
        expect(scrolled.at(-1)?.id).toBe('c');
    });

    // Host reale: lo stato del livello sta fuori dalla barra e torna come prop
    const mountControlled = (initial: number) => {
        const onLevelChange = vi.fn();
        const Host: React.FC<{ level: number }> = ({ level }) => (
            <m.LanguageProvider><m.LevelSidebar sections={sections} currentLevel={level} onLevelChange={onLevelChange} /></m.LanguageProvider>
        );
        act(() => root.render(<Host level={initial} />));
        // Come l'host: applica il livello chiesto e ridisegna con la prop nuova
        const applyLast = () => act(() => root.render(<Host level={onLevelChange.mock.calls.at(-1)![0] as number} />));
        return { Host, onLevelChange, applyLast };
    };
    const levelButtons = () => Array.from(container.querySelectorAll<HTMLButtonElement>('.level-btn'));

    it('clic su «+»: la barra scorre una sola volta alla sezione del livello nuovo; al primo render no', () => {
        const { applyLast } = mountControlled(2);
        expect(scrolled).toHaveLength(0);
        act(() => levelButtons()[1].click());
        expect(scrolled).toHaveLength(0); // il livello non è ancora tornato come prop
        applyLast();
        expect(scrolled).toHaveLength(1);
        expect(scrolled[0].level).toBe('3');
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'nearest' }));
    });

    it('clic su «−»: la barra scorre alla sezione del livello più basso', () => {
        const { applyLast } = mountControlled(3);
        act(() => levelButtons()[0].click());
        applyLast();
        expect(scrolled).toHaveLength(1);
        expect(scrolled[0].level).toBe('2');
    });

    it('livello che cambia dalle props senza clic (cambio personaggio, campo livello altrove): nessuno scroll', () => {
        const { Host } = mountControlled(2);
        act(() => root.render(<Host level={5} />));
        act(() => root.render(<Host level={1} />));
        expect(scrolled).toHaveLength(0);
    });

    it('un clic che l\'host ignora non lascia una richiesta in sospeso: un cambio dalle props verso quel livello non scorre', () => {
        const { Host } = mountControlled(2);
        act(() => levelButtons()[1].click()); // chiede 3, l'host non lo applica
        act(() => root.render(<Host level={4} />)); // livello diverso da quello chiesto
        act(() => root.render(<Host level={3} />)); // poi arriva proprio 3, ma da altrove
        expect(scrolled).toHaveLength(0);
    });
});
