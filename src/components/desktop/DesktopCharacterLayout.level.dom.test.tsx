// @vitest-environment happy-dom
/**
 * SF2-UX L9 (correttivo): l'avviso «Livello N…» parte dal punto unico del cambio livello del layout, quindi da tutti i comandi:
 * +/− della barra in alto, +/− della barra del piano e campo livello della scheda mobile (l'ActionNotice è quello del layout).
 * Ogni cambio mostra un solo avviso; un livello uguale all'attuale non ne produce.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { settleSheetPanels, unmountSheet } from './sheetPanelTestUtils';
import { getClassIdByName } from '../../data/classMetadata';
import { getCommanderTactics } from '../../utils/commanderTactics';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { _resetActionNoticeForTests, getActionNotice, subscribeActionNotice } from '../../utils/actionNotice';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { DesktopCharacterLayout } from './DesktopCharacterLayout';

// Spy on the plan builder (real implementation): how many times, and for which character, the layout builds the plan
const buildSpy = vi.hoisted(() => vi.fn());
vi.mock('./levelSections', async importOriginal => {
    const actual = await importOriginal<typeof import('./levelSections')>();
    return { ...actual, buildLevelSections: (...args: Parameters<typeof actual.buildLevelSections>) => { buildSpy(...args); return actual.buildLevelSections(...args); } };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    buildSpy.mockClear();
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    _resetCharacterStorageForTests();
    _resetActionNoticeForTests();
    window.matchMedia = window.matchMedia ?? ((() => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined })) as unknown as typeof window.matchMedia);
    Element.prototype.scrollIntoView = vi.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await unmountSheet(root);
    container.remove();
    localStorage.clear();
    _resetCharacterStorageForTests();
    _resetActionNoticeForTests();
});

const hero = (level: number): Character => ({ ...createEmptyCharacter(), id: 'pg-livello', name: 'Prova', level, classId: getClassIdByName('Fighter')! });
const noticeText = (): string => container.querySelector('[role="status"].action-notice')?.textContent ?? '';

/** Like the sheet page: every update is recalculated and becomes the layout's new character (the notice follows the plan of THAT character). */
function Harness({ initial, mobile, onUpdate }: { initial: Character; mobile: boolean; onUpdate: (next: Character) => void }) {
    const [character, setCharacter] = useState(initial);
    return <DesktopCharacterLayout character={character} onCharacterUpdate={next => { onUpdate(next); setCharacter(recalculateCharacter(next)); }} onOpenSelection={vi.fn()} mobile={mobile} />;
}

async function mount(character: Character, mobile: boolean) {
    // Queste prove partono dal piano già aperto, come nella scheda classica.
    if (mobile) localStorage.setItem('pf2e-mobile-ui', 'attuale');
    const onCharacterUpdate = vi.fn();
    await act(async () => {
        root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider>
            <Harness initial={character} mobile={mobile} onUpdate={onCharacterUpdate} />
        </DiceRollerProvider></LanguageProvider></MemoryRouter>);
    });
    if (mobile) await settleSheetPanels();
    return onCharacterUpdate;
}

/** The notice appears when the plan of the new character is ready (the badge's own source): wait for it, in slices. */
async function noticeStarting(prefix: string) {
    for (let attempt = 0; attempt < 150 && !noticeText().startsWith(prefix); attempt++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    expect(noticeText()).toMatch(new RegExp(`^${prefix}`));
}
const badgeText = (): string => container.querySelector('.level-pending-badge')?.textContent?.trim() ?? '';
/** «Livello 4: 3 scelte da fare» → «3 scelte da fare» */
const noticeCount = (): string => noticeText().replace(/^Livello \d+:?\s*/, '').trim();

describe('cambio livello: un avviso da ogni comando', () => {
    it('barra in alto (desktop): «+» e «−» aggiornano il personaggio e mostrano «Livello N…»', async () => {
        const onCharacterUpdate = await mount(hero(5), false);
        const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('.topbar-right .level-btn'));
        expect(buttons.length, 'top bar has the +/− buttons').toBe(2);
        await act(async () => { buttons[1].click(); });
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate.mock.calls[0][0].level).toBe(6);
        await noticeStarting('Livello 6');
        await act(async () => { buttons[0].click(); });
        expect(onCharacterUpdate.mock.calls[1][0].level).toBe(5); // the character followed the first click: 6 − 1
        await noticeStarting('Livello 5');
        expect(container.querySelectorAll('[role="status"].action-notice')).toHaveLength(1);
    });

    it('barra del piano (desktop): «+» mostra l\'avviso e un solo comando produce un solo avviso', async () => {
        const onCharacterUpdate = await mount(hero(3), false);
        const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('.level-selector-header-new .level-btn'));
        expect(buttons.length, 'plan sidebar has the +/− buttons').toBe(2);
        await act(async () => { buttons[1].click(); });
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate.mock.calls[0][0].level).toBe(4);
        await noticeStarting('Livello 4');
        expect(container.querySelectorAll('[role="status"].action-notice')).toHaveLength(1);
    });

    it('piano nascosto (desktop): l\'avviso conta comunque le scelte da fare del nuovo livello', async () => {
        localStorage.setItem('pf2e-plan-visible', 'false');
        const onCharacterUpdate = await mount(hero(1), false);
        const plus = container.querySelector<HTMLButtonElement>('.topbar-right .level-btn:last-of-type');
        expect(plus, 'top bar has the + button').not.toBeNull();
        expect(container.querySelector('.level-selector-header-new'), 'plan is hidden').toBeNull();
        await act(async () => { plus!.click(); });
        expect(onCharacterUpdate.mock.calls[0][0].level).toBe(2);
        // Fighter 1 → 2: the class feat slot is empty, so the notice carries the pending-choices count
        await noticeStarting('Livello 2: ');
        expect(noticeText()).toMatch(/^Livello 2: .*scelt/);
    });
});

describe('avviso di livello = badge «K scelte da fare» (basse L-b p.3)', () => {
    it('piano visibile: dopo «+» il numero dell\'avviso è quello del badge, e l\'avviso non ricostruisce il piano da sé', async () => {
        await mount(hero(1), false);
        const plus = container.querySelector<HTMLButtonElement>('.level-selector-header-new .level-btn:last-of-type')!;
        buildSpy.mockClear();
        await act(async () => { plus.click(); });
        await noticeStarting('Livello 2: ');
        expect(badgeText(), 'badge on screen').not.toBe('');
        expect(noticeCount()).toBe(badgeText());
        // the notice reuses the plan memo of the sheet: it triggers no build of its own
        const afterNotice = buildSpy.mock.calls.length;
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
        expect(buildSpy.mock.calls.length, 'no build after the notice').toBe(afterNotice);
    });

    it('due «+» di fila (piano ancora in ritardo): l\'ultimo avviso è quello del livello finale e coincide col badge', async () => {
        await mount(hero(1), false);
        const plus = container.querySelector<HTMLButtonElement>('.level-selector-header-new .level-btn:last-of-type')!;
        await act(async () => { plus.click(); });
        await act(async () => { plus.click(); });
        await noticeStarting('Livello 3');
        expect(noticeCount()).toBe(badgeText());
    });

    it('piano nascosto: un solo calcolo per clic, sul personaggio del nuovo livello, e il numero è quello che il badge mostrerà', async () => {
        localStorage.setItem('pf2e-plan-visible', 'false');
        await mount(hero(1), false);
        const plus = container.querySelector<HTMLButtonElement>('.topbar-right .level-btn:last-of-type')!;
        expect(buildSpy).not.toHaveBeenCalled();
        await act(async () => { plus.click(); });
        await noticeStarting('Livello 2: ');
        expect(buildSpy).toHaveBeenCalledTimes(1);
        expect((buildSpy.mock.calls[0][0] as { character: Character }).character.level).toBe(2);
        const announced = noticeCount();
        const toggle = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find(button => button.textContent?.includes('Mostra piano'))!;
        expect(toggle, 'show-plan button').toBeTruthy();
        await act(async () => { toggle.click(); });
        for (let attempt = 0; attempt < 150 && badgeText() === ''; attempt++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
        expect(badgeText()).toBe(announced);
    });
});

describe('clic ravvicinati sul livello: un solo avviso, del livello finale (SF2-1 P4-b)', () => {
    afterEach(() => { vi.useRealTimers(); });

    /** Announced messages, one per notice shown; the timers are fake: time moves only through `wait`. */
    async function setup(planVisible: boolean) {
        localStorage.setItem('pf2e-plan-visible', planVisible ? 'true' : 'false');
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const onCharacterUpdate = await mount(hero(1), false);
        const messages: string[] = [];
        const unsubscribe = subscribeActionNotice(() => { const n = getActionNotice(); if (n) messages.push(n.message); });
        const plus = container.querySelector<HTMLButtonElement>('.topbar-right .level-btn:last-of-type')!;
        const minus = container.querySelector<HTMLButtonElement>('.topbar-right .level-btn:first-of-type')!;
        const click = async (button: HTMLButtonElement) => { await act(async () => { button.click(); }); };
        const wait = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
        return { onCharacterUpdate, messages, plus, minus, click, wait, unsubscribe };
    }

    for (const planVisible of [true, false]) {
        const mode = planVisible ? 'piano visibile' : 'piano nascosto';

        it(`${mode}: un solo «+» → un solo avviso del livello 2`, async () => {
            const { messages, plus, click, wait, unsubscribe } = await setup(planVisible);
            try {
                await click(plus);
                await wait(2000);
                expect(messages).toHaveLength(1);
                expect(messages[0]).toMatch(/^Livello 2/);
            } finally { unsubscribe(); }
        });

        for (const gap of [50, 100]) {
            it(`${mode}: due «+» a ${gap} ms → un solo avviso, del livello 3 (nessun avviso del livello 2)`, async () => {
                const { onCharacterUpdate, messages, plus, click, wait, unsubscribe } = await setup(planVisible);
                try {
                    await click(plus);
                    await wait(gap);
                    await click(plus);
                    expect(onCharacterUpdate.mock.calls.map(call => call[0].level)).toEqual([2, 3]);
                    await wait(2000);
                    expect(messages).toHaveLength(1);
                    expect(messages[0]).toMatch(/^Livello 3/);
                    if (planVisible) expect(noticeCount()).toBe(badgeText());
                } finally { unsubscribe(); }
            });
        }

        it(`${mode}: due «+» a 400 ms (pausa vera) → due avvisi, uno per livello`, async () => {
            const { messages, plus, click, wait, unsubscribe } = await setup(planVisible);
            try {
                await click(plus);
                await wait(400);
                await click(plus);
                await wait(2000);
                expect(messages).toHaveLength(2);
                expect(messages[0]).toMatch(/^Livello 2/);
                expect(messages[1]).toMatch(/^Livello 3/);
            } finally { unsubscribe(); }
        });

        it(`${mode}: «+» poi «−» a 100 ms, di nuovo al livello di partenza → nessun avviso`, async () => {
            const { onCharacterUpdate, messages, plus, minus, click, wait, unsubscribe } = await setup(planVisible);
            try {
                await click(plus);
                await wait(100);
                await click(minus);
                expect(onCharacterUpdate.mock.calls.map(call => call[0].level)).toEqual([2, 1]);
                await wait(2000);
                expect(messages).toEqual([]);
                // the next burst still announces (the base was reset)
                await click(plus);
                await wait(2000);
                expect(messages).toHaveLength(1);
                expect(messages[0]).toMatch(/^Livello 2/);
            } finally { unsubscribe(); }
        });
    }

    it('tre «+» a 100 ms e un «−» che resta a livello 3: un solo avviso, livello 3', async () => {
        const { messages, plus, minus, click, wait, unsubscribe } = await setup(false);
        try {
            await click(plus); await wait(100);
            await click(plus); await wait(100);
            await click(plus); await wait(100);
            await click(minus);
            await wait(2000);
            expect(messages).toHaveLength(1);
            expect(messages[0]).toMatch(/^Livello 3/);
        } finally { unsubscribe(); }
    });
});

describe('avviso di livello: cambio dall\'esterno durante l\'attesa e smontaggio (correttivo sf2-avviso-doppio)', () => {
    afterEach(() => { vi.useRealTimers(); });

    /** Like `Harness`, but the test can also set the level from outside (another tab, cloud sync: `setCharacter` without a click). */
    async function setupExternal(level: number) {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        let setExternalLevel: (next: number) => void = () => undefined;
        function ExternalHarness() {
            const [character, setCharacter] = useState(hero(level));
            setExternalLevel = next => setCharacter(current => recalculateCharacter({ ...current, level: next }));
            return <DesktopCharacterLayout character={character} onCharacterUpdate={next => setCharacter(recalculateCharacter(next))} onOpenSelection={vi.fn()} mobile={false} />;
        }
        await act(async () => {
            root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider><ExternalHarness /></DiceRollerProvider></LanguageProvider></MemoryRouter>);
        });
        const messages: string[] = [];
        const unsubscribe = subscribeActionNotice(() => { const n = getActionNotice(); if (n) messages.push(n.message); });
        const plus = container.querySelector<HTMLButtonElement>('.topbar-right .level-btn:last-of-type')!;
        const minus = container.querySelector<HTMLButtonElement>('.topbar-right .level-btn:first-of-type')!;
        const click = async (button: HTMLButtonElement) => { await act(async () => { button.click(); }); };
        const wait = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
        const external = async (next: number) => { await act(async () => { setExternalLevel(next); }); };
        return { messages, plus, minus, click, wait, external, unsubscribe };
    }

    it('livello 5, «+» (6), entro 350 ms il livello diventa 7 da fuori: nessun avviso del 6; poi «−» e «+» che tornano a 7 non annunciano nulla', async () => {
        const { messages, plus, minus, click, wait, external, unsubscribe } = await setupExternal(5);
        try {
            await click(plus);
            await wait(100);
            await external(7);
            await wait(2000);
            expect(messages, 'the notice of a level the sheet no longer holds is dropped').toEqual([]);
            await click(minus);
            await wait(100);
            await click(plus);
            await wait(2000);
            expect(messages, 'back to the level the burst started from: nothing changed').toEqual([]);
        } finally { unsubscribe(); }
    });

    it('dopo il cambio dall\'esterno la raffica successiva parte dal livello corrente: da 7, due «−» → livello 5 annunciato', async () => {
        const { messages, plus, minus, click, wait, external, unsubscribe } = await setupExternal(5);
        try {
            await click(plus);
            await wait(100);
            await external(7);
            await wait(2000);
            await click(minus);
            await wait(100);
            await click(minus);
            await wait(2000);
            expect(messages).toHaveLength(1);
            expect(messages[0]).toMatch(/^Livello 5/);
        } finally { unsubscribe(); }
    });

    it('cambio dall\'esterno prima che scada l\'attesa e un nuovo clic: la raffica riparte dal livello corrente (da 7, «−» e «+» tornano a 7: nessun avviso)', async () => {
        const { messages, plus, minus, click, wait, external, unsubscribe } = await setupExternal(5);
        try {
            await click(plus);
            await wait(100);
            await external(7);
            await click(minus);                 // 7 → 6, still within the wait of the first click
            await click(plus);                  // 6 → 7: the burst that started at 7 ends at 7
            await wait(2000);
            expect(messages).toEqual([]);
        } finally { unsubscribe(); }
    });

    it('smontaggio durante l\'attesa: il timer viene cancellato, nessun avviso né timer rimasto', async () => {
        const { messages, plus, click, wait, unsubscribe } = await setupExternal(5);
        try {
            await click(plus);
            expect(vi.getTimerCount(), 'the wait is armed').toBeGreaterThan(0);
            await act(async () => { root.unmount(); });
            expect(vi.getTimerCount(), 'unmounting cancels the pending wait').toBe(0);
            root = createRoot(container);          // for the shared afterEach
            await wait(2000);
            expect(messages).toEqual([]);
        } finally { unsubscribe(); }
    });
});

describe('aggiornamento esterno con il Guerriero Leggendario', () => {
    it.each([
        ['fighterWeaponGroup', 5, 'sword'],
        ['fighterWeaponLegend', 13, 'axe'],
    ] as const)('chiude la scelta %s e non la riapre alla rimozione dell’archetipo', async (kind, level, saved) => {
        const plain = recalculateCharacter({ ...hero(13), fighterWeaponGroup: 'sword', fighterWeaponLegendGroup: 'axe' });
        const onUpdate = vi.fn();
        const show = (character: Character) => act(async () => {
            root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider>
                <DesktopCharacterLayout character={character} onCharacterUpdate={onUpdate} onOpenSelection={vi.fn()} />
            </DiceRollerProvider></LanguageProvider></MemoryRouter>);
        });
        const select = () => container.querySelector<HTMLSelectElement>('.selection-modal select.choice-select');
        const open = async () => {
            const row = container.querySelector<HTMLElement>(`[data-choice-id="choice-${kind}-${level}-0"]`)!;
            await act(async () => { row.click(); });
            await settleSheetPanels();
            expect(select()?.value).toBe(saved);
        };
        await show(plain);
        await open();
        await show(recalculateCharacter({ ...plain, fighterWarriorOfLegend: 'piercing' }));
        expect(select()).toBeNull();
        await show(plain);
        expect(select()).toBeNull();
        await open();
        expect(onUpdate).not.toHaveBeenCalled();
    });
});

describe('riga tattiche del Comandante (basse L-b)', () => {
    const commander = (): Character => ({ ...createEmptyCharacter(), id: 'pg-comandante', name: 'Prova', level: 1, classId: getClassIdByName('Commander')!, tactics: { known: [], prepared: [] } });

    it('scheda mobile in italiano: «0 / 5» come sul desktop, senza la parola inglese «tactics»', async () => {
        await mount(commander(), true);
        const text = container.textContent ?? '';
        expect(text).not.toMatch(/tactics/i);
        const values = Array.from(container.querySelectorAll('.mobile-build-choice strong')).map(node => node.textContent?.trim());
        expect(values.filter(value => /^0\s?\/\s?5$/.test(value ?? ''))).toHaveLength(1);
    });

    it('barra del piano desktop: stesso «0/5» con il folio vuoto e «5/5» con il folio pieno (stessa fonte), mai «tactics»', async () => {
        await mount(commander(), false);
        expect(container.textContent ?? '').not.toMatch(/tactics/i);
        expect(container.textContent ?? '').toMatch(/Tattiche base\s*0\/5/);
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        const full = { ...commander(), tactics: { known: getCommanderTactics().slice(0, 5).map(tactic => tactic.id), prepared: [] } };
        await mount(full, false);
        expect(container.textContent ?? '').not.toMatch(/tactics/i);
        expect(container.textContent ?? '').toMatch(/Tattiche base\s*5\/5/);
    });
});

describe('scheda mobile: il campo livello applica a blur / Invio, non a ogni tasto', () => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    const levelInput = () => container.querySelector<HTMLInputElement>('.mobile-number-field input[aria-label="Livello"]')!;
    const type = async (value: string) => { await act(async () => { setValue.call(levelInput(), value); levelInput().dispatchEvent(new Event('input', { bubbles: true })); }); };
    const blur = async () => { await act(async () => { levelInput().dispatchEvent(new FocusEvent('focusout', { bubbles: true })); }); };
    const enter = async () => { await act(async () => { levelInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); };

    it('i pulsanti − / + applicano subito e mostrano l\'avviso', async () => {
        const onCharacterUpdate = await mount(hero(5), true);
        const plus = container.querySelector<HTMLButtonElement>('.mobile-number-field button[aria-label$="Livello"]:last-of-type');
        expect(plus, 'mobile level field has a + button').not.toBeNull();
        await act(async () => { plus!.click(); });
        expect(onCharacterUpdate.mock.calls[0][0].level).toBe(6);
        await noticeStarting('Livello 6');
    });

    it('digitare non chiama onCharacterUpdate; il blur applica e annuncia', async () => {
        const onCharacterUpdate = await mount(hero(5), true);
        await type('9');
        expect(onCharacterUpdate).not.toHaveBeenCalled();
        expect(getActionNotice()).toBeNull();
        expect(levelInput().value).toBe('9');   // the draft is what the field shows
        await blur();
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
        await noticeStarting('Livello 9');
    });

    it('da livello 5, «1» poi «12»: nessuna chiamata né avviso a metà digitazione; al blur una sola chiamata (12) e un solo avviso', async () => {
        const onCharacterUpdate = await mount(hero(5), true);
        const messages: string[] = [];
        const unsubscribe = subscribeActionNotice(() => { const n = getActionNotice(); if (n) messages.push(n.message); });
        try {
            await type('1');
            await type('12');
            expect(onCharacterUpdate).not.toHaveBeenCalled();
            expect(messages).toEqual([]);
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(12);
            await noticeStarting('Livello 12');
            await act(async () => { await new Promise(resolve => setTimeout(resolve, 100)); }); // a second notice would come late
            expect(messages).toHaveLength(1);
            expect(messages[0]).toMatch(/^Livello 12/);
        } finally {
            unsubscribe();
        }
    });

    it('digitare il livello attuale e fare blur: nessuna chiamata, nessun avviso', async () => {
        const onCharacterUpdate = await mount(hero(5), true);
        await type('5');
        await blur();
        expect(onCharacterUpdate).not.toHaveBeenCalled();
        expect(getActionNotice()).toBeNull();
    });

    describe('± parte dalla bozza in un solo aggiornamento (basse L-c)', () => {
        const stepButton = (which: 'first' | 'last') => container.querySelector<HTMLButtonElement>(`.mobile-number-field button[aria-label$="Livello"]:${which}-of-type`)!;
        const press = async (button: HTMLButtonElement) => { await act(async () => { button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }); };

        for (const [which, delta, label] of [['last', 1, '+'], ['first', -1, '−']] as const) {
            it(`bozza «9» e tocco su ${label} (clic diretto): una sola chiamata con ${9 + delta}, un solo avviso`, async () => {
                const onCharacterUpdate = await mount(hero(5), true);
                const messages: string[] = [];
                const unsubscribe = subscribeActionNotice(() => { const n = getActionNotice(); if (n) messages.push(n.message); });
                try {
                    await type('9');
                    await act(async () => { stepButton(which).click(); });
                    expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
                    expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9 + delta);
                    await noticeStarting(`Livello ${9 + delta}`);
                    await act(async () => { await new Promise(resolve => setTimeout(resolve, 100)); });
                    expect(messages).toHaveLength(1);
                } finally {
                    unsubscribe();
                }
            });

            it(`bozza «9», pressione su ${label} che fa blur al campo, poi il clic: una sola chiamata con ${9 + delta}`, async () => {
                const onCharacterUpdate = await mount(hero(5), true);
                await type('9');
                await press(stepButton(which));
                await blur();                                  // the focus leaves the field because of the press
                expect(onCharacterUpdate).not.toHaveBeenCalled();
                await act(async () => { stepButton(which).click(); });
                expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
                expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9 + delta);
            });
        }

        const leave = async (button: HTMLButtonElement) => { await act(async () => { button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true })); }); };
        const enter = async (button: HTMLButtonElement) => { await act(async () => { button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); }); };
        const releaseOn = async (target: EventTarget) => { await act(async () => { target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); }); };

        it('ordine reale mousedown → blur → mouseleave → mouseup sul documento (premo +, trascino fuori, rilascio fuori): la bozza si applica una volta, al rilascio', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            const messages: string[] = [];
            const unsubscribe = subscribeActionNotice(() => { const n = getActionNotice(); if (n) messages.push(n.message); });
            try {
                await type('9');
                await press(stepButton('last'));
                await blur();                                  // the press blurs the field; the draft is skipped here
                await leave(stepButton('last'));
                expect(onCharacterUpdate).not.toHaveBeenCalled(); // not yet: the pointer may come back and release on the button
                await releaseOn(document.body);
                expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
                expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
                await noticeStarting('Livello 9');
                await act(async () => { await new Promise(resolve => setTimeout(resolve, 100)); });
                expect(messages).toHaveLength(1);
                await releaseOn(document.body);                // a second release must not apply it again
                await blur();
                expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            } finally {
                unsubscribe();
            }
        });

        it('mousedown → blur → mouseleave → mouseenter → mouseup → click (esco e rientro sul pulsante): un solo aggiornamento a 10, un solo avviso', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            const messages: string[] = [];
            const unsubscribe = subscribeActionNotice(() => { const n = getActionNotice(); if (n) messages.push(n.message); });
            try {
                await type('9');
                const plus = stepButton('last');
                await press(plus);
                await blur();
                await leave(plus);
                await enter(plus);
                await releaseOn(plus);                         // bubbles to the document: must not apply the draft by itself
                expect(onCharacterUpdate).not.toHaveBeenCalled();
                await act(async () => { plus.click(); });
                expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
                expect(onCharacterUpdate.mock.calls[0][0].level).toBe(10);
                await noticeStarting('Livello 10');            // the notice follows the last change after a short quiet time
                await act(async () => { await new Promise(resolve => setTimeout(resolve, 100)); });
                expect(messages).toHaveLength(1);
                expect(messages[0]).toMatch(/^Livello 10/);
            } finally {
                unsubscribe();
            }
        });

        it('stesso con −: trascino fuori e rilascio fuori → 9; il campo ancora col fuoco lascia la bozza al suo blur', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            await press(stepButton('first'));
            await blur();
            await leave(stepButton('first'));
            await releaseOn(document.body);
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
            await type('12');
            levelInput().focus();
            await press(stepButton('last'));
            await leave(stepButton('last'));                   // the field has focus: its own blur applies the draft
            await releaseOn(document.body);
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(2);
            expect(onCharacterUpdate.mock.calls[1][0].level).toBe(12);
        });

        it('premo + e trascino su −, rilascio su −: nessun clic, la bozza si applica al rilascio (9) e stepping torna falso', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            const plus = stepButton('last');
            const minus = stepButton('first');
            await press(plus);
            await blur();
            await leave(plus);
            await enter(minus);                                // a DIFFERENT button: must not disarm the release
            await releaseOn(minus);                            // released on − (no click: the common ancestor gets it)
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
            await releaseOn(document.body);                    // nothing is armed any more
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            await type('12');                                  // stepping is false again: a plain blur applies the draft
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(2);
            expect(onCharacterUpdate.mock.calls[1][0].level).toBe(12);
        });

        it('premo + (esco, rientro sul + e rilascio): il rientro sul pulsante premuto disarma ancora, un solo aggiornamento con il clic', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            const plus = stepButton('last');
            await press(plus);
            await blur();
            await leave(plus);
            await enter(stepButton('first'));
            await leave(stepButton('first'));
            await enter(plus);                                 // back on the pressed button
            await releaseOn(plus);
            expect(onCharacterUpdate).not.toHaveBeenCalled();
            await act(async () => { plus.click(); });
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(10);
        });

        it('tasto destro (button 2) su ± non alza stepping: il blur del campo applica la bozza, nessun cambio da ±', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            for (const which of ['last', 'first'] as const) {
                await act(async () => { stepButton(which).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 2 })); });
            }
            expect(onCharacterUpdate).not.toHaveBeenCalled();
            await blur();                                      // not skipped: no ± press is in progress
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
            await leave(stepButton('last'));                   // no release is armed by a right press
            await releaseOn(document.body);
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        });

        it('Ctrl+clic su + (Windows/Linux: clic normale): mousedown con Ctrl → blur → click dà un solo aggiornamento a 10 e un solo avviso', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            const messages: string[] = [];
            const unsubscribe = subscribeActionNotice(() => { const n = getActionNotice(); if (n) messages.push(n.message); });
            try {
                await type('9');
                await act(async () => { stepButton('last').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, ctrlKey: true })); });
                await blur();                                  // the press blurs the field; the draft is skipped here
                expect(onCharacterUpdate).not.toHaveBeenCalled();
                await act(async () => { stepButton('last').click(); });
                expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
                expect(onCharacterUpdate.mock.calls[0][0].level).toBe(10);
                await noticeStarting('Livello 10');
                await act(async () => { await new Promise(resolve => setTimeout(resolve, 100)); });
                expect(messages).toHaveLength(1);
            } finally {
                unsubscribe();
            }
        });

        it('mousedown con Ctrl poi contextmenu (macOS: menu, nessun clic): stepping si azzera e Invio applica la bozza', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            await act(async () => { stepButton('last').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, ctrlKey: true })); });
            await act(async () => { stepButton('last').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); });
            await act(async () => { levelInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
        });

        it('premo +, trascino fuori (rilascio armato), la finestra perde il fuoco: la bozza si applica una volta e il rilascio successivo non la ripete', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            await press(stepButton('last'));
            await blur();                                      // the field has already lost focus
            await leave(stepButton('last'));                   // release-outside armed
            expect(onCharacterUpdate).not.toHaveBeenCalled();
            await act(async () => { window.dispatchEvent(new Event('blur')); });
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
            await releaseOn(document.body);                    // disarmed: no second application
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        });

        it('premo + e la finestra perde il fuoco (Alt+Tab) senza uscire dal pulsante: stepping si azzera, blur del campo e Invio applicano la bozza', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            await press(stepButton('last'));
            await act(async () => { window.dispatchEvent(new Event('blur')); });
            await type('12');
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(12);
            await type('7');
            await act(async () => { levelInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
            expect(onCharacterUpdate).toHaveBeenCalledTimes(2);
            expect(onCharacterUpdate.mock.calls[1][0].level).toBe(7);
        });

        it('premo + e si apre il menu contestuale: stepping si azzera e il rilascio fuori non è armato', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            await press(stepButton('last'));
            await act(async () => { stepButton('last').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); });
            await leave(stepButton('last'));
            await releaseOn(document.body);
            expect(onCharacterUpdate).not.toHaveBeenCalled();
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
        });

        it('touch annullato (touchstart → touchcancel, nessun evento mouse): la bozza resta al blur del campo, un solo aggiornamento', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('9');
            const point = [{ clientX: 5, clientY: 5 }];
            const touch = (type: string) => Object.assign(new Event(type, { bubbles: true }), { touches: type === 'touchstart' ? point : [], changedTouches: point });
            await act(async () => {
                stepButton('last').dispatchEvent(touch('touchstart'));
                stepButton('last').dispatchEvent(touch('touchcancel'));
            });
            expect(onCharacterUpdate).not.toHaveBeenCalled();
            await blur();
            expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(9);
        });

        it('estremi: livello 20 con bozza «15» → + dà 16; livello 1 con bozza «9» → − dà 8', async () => {
            const high = await mount(hero(20), true);
            await type('15');
            expect(stepButton('last').disabled).toBe(false);
            await act(async () => { stepButton('last').click(); });
            expect(high).toHaveBeenCalledTimes(1);
            expect(high.mock.calls[0][0].level).toBe(16);
            await act(async () => { root.unmount(); });
            root = createRoot(container);
            const low = await mount(hero(1), true);
            await type('9');
            expect(stepButton('first').disabled).toBe(false);
            await act(async () => { stepButton('first').click(); });
            expect(low).toHaveBeenCalledTimes(1);
            expect(low.mock.calls[0][0].level).toBe(8);
        });

        it('senza bozza i limiti restano: livello 20 → + disabilitato, livello 1 → − disabilitato; bozza «20» disabilita +, «1» disabilita −', async () => {
            await mount(hero(20), true);
            expect(stepButton('last').disabled).toBe(true);
            await type('20');
            expect(stepButton('last').disabled).toBe(true);
            await type('7');
            expect(stepButton('last').disabled).toBe(false);
            await act(async () => { root.unmount(); });
            root = createRoot(container);
            await mount(hero(1), true);
            expect(stepButton('first').disabled).toBe(true);
            await type('1');
            expect(stepButton('first').disabled).toBe(true);
        });

        it('bozza vuota o fuori scala: il + parte dal livello attuale o dal valore limitato (1-20)', async () => {
            const onCharacterUpdate = await mount(hero(5), true);
            await type('');
            await act(async () => { stepButton('last').click(); });
            expect(onCharacterUpdate.mock.calls[0][0].level).toBe(6);
            await type('50');
            await act(async () => { stepButton('first').click(); });
            expect(onCharacterUpdate.mock.calls[1][0].level).toBe(19);
        });
    });

    it('Invio applica la bozza; campo svuotato o non numerico: nessuna applicazione', async () => {
        const onCharacterUpdate = await mount(hero(5), true);
        await type('7');
        await enter();
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate.mock.calls[0][0].level).toBe(7);
        await noticeStarting('Livello 7');
        await type('');
        await blur();
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
    });
});
