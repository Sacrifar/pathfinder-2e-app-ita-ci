import React, { Children, isValidElement, type ReactElement, type ReactNode, type SetStateAction } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { getContentNameIt, getSpells } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createCustomEquippedItem, customItemToFormValues, emptyCustomItemForm, type CustomItemFormValues } from '../../utils/customItems';
import { CustomItemModal } from './CustomItemModal';

const ui = { active: false, cursor: 0, states: [] as unknown[], language: 'en' as 'en' | 'it' };
// Niente vi.mock('react') + vi.resetModules(): con isolate:false il mock resterebbe nel registro del worker e il reset ricarica un'altra
// copia di tutto il dataset (M4). Il useState di CustomItemModal e' sostituito nel solo Probe, dove il dispatcher di React (che i hook
// veri consultano a ogni chiamata) e' avvolto con un useState a stato esterno; tutto il resto delega al dispatcher originale.
// La lingua passa dal LanguageProvider reale, che la legge da localStorage (stubbato).
type Dispatcher = Record<string, unknown> & { useState: <T>(initial: T | (() => T)) => unknown };
const dispatcherRef = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: Dispatcher } } })
    .__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
function withExternalState<T>(run: () => T): T {
    const original = dispatcherRef.current;
    dispatcherRef.current = {
        ...original,
        useState: <S,>(initial: S | (() => S)) => {
            const index = ui.cursor++;
            if (index >= ui.states.length) ui.states[index] = typeof initial === 'function' ? (initial as () => S)() : initial;
            return [ui.states[index] as S, (next: SetStateAction<S>) => {
                ui.states[index] = typeof next === 'function' ? (next as (previous: S) => S)(ui.states[index] as S) : next;
            }];
        },
    };
    try { return run(); } finally { dispatcherRef.current = original; }
}
// Warm-up: traduzioni dei contenuti e primo accesso al dataset incantesimi costano ~4s la prima volta in un worker.
// Fuori dal test (hook con timeout dedicato) non sforano i 5s dei test sotto il carico della suite completa.
beforeAll(async () => {
    await loadContentTranslations();
    getSpells();
}, 120_000);

beforeEach(() => {
    ui.states = []; ui.cursor = 0; ui.language = 'en';
    vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined });
});
afterEach(() => { ui.language = 'en'; ui.states = []; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

type Control = ReactElement<{
    id?: string; className?: string; children?: ReactNode; disabled?: boolean; value?: unknown;
    onClick?: () => void; onChange?: (event: { target: { value: string; checked: boolean } }) => void;
}>;
function controls(node: ReactNode): Control[] {
    return Children.toArray(node).flatMap(child => {
        if (!isValidElement<{ children?: ReactNode }>(child)) return [];
        return [child as Control, ...controls(child.props.children)];
    });
}
function form(initialValues?: CustomItemFormValues) {
    const onSave = vi.fn();
    let nodes: Control[] = [];
    let markup = '';
    const render = () => {
        ui.cursor = 0;
        function Probe() {
            return withExternalState(() => {
                const node = CustomItemModal({ initialValues, onSave, onClose: () => {} });
                nodes = controls(node);
                return node;
            });
        }
        markup = renderToStaticMarkup(<LanguageProvider><Probe /></LanguageProvider>);
    };
    const find = (predicate: (node: Control) => boolean) => {
        const node = nodes.find(predicate);
        expect(node).toBeDefined();
        return node!;
    };
    render();
    return {
        onSave, markup: () => markup,
        change: (id: string, value: string, checked = false) => {
            find(node => node.props.id === id).props.onChange!({ target: { value, checked } }); render();
        },
        click: (text: string) => {
            const node = find(node => node.type === 'button' && renderToStaticMarkup(<>{node.props.children}</>) === text);
            expect(node.props.disabled).not.toBe(true);
            node.props.onClick!(); render();
        },
    };
}

describe('custom item granted spells form', () => {
    it('searches English/Italian names, edits the grant, saves and round-trips the actual form values', () => {
        const heal = getSpells().find(sp => sp.name === 'Heal')!;
        const screen = form();
        screen.change('custom-item-name', 'Custom spell ring');
        screen.change('custom-spell-search', getContentNameIt('spell', heal.name)!);
        expect(screen.markup()).toContain('Heal (1)');
        screen.click('Heal (1)');
        screen.change('custom-spell-rank-0', '4');
        screen.change('custom-spell-frequency-0', 'twice-per-day');
        screen.change('custom-spell-tradition-0', 'divine');
        screen.change('custom-spell-investment-0', '', false);
        screen.change('custom-spell-search', 'Light');
        screen.click('Light (0)');
        screen.click(en['customItem.add']);
        const values = screen.onSave.mock.calls[0][0] as CustomItemFormValues;
        expect(values.grantedSpells).toEqual([
            { spellId: heal.id, rank: 4, frequency: 'twice-per-day', tradition: 'divine', needsInvestment: false },
            { spellId: getSpells().find(sp => sp.name === 'Light')!.id, frequency: 'once-per-day' },
        ]);
        expect(customItemToFormValues(createCustomEquippedItem(values)).grantedSpells).toEqual(values.grantedSpells);
    });

    it('renders Italian labels and removes a saved grant without changing the initial values', () => {
        ui.language = 'it';
        const initial = { ...emptyCustomItemForm(), name: 'Anello', grantedSpells: [
            { spellId: getSpells()[0].id, frequency: 'constant' as const },
        ] };
        const before = JSON.stringify(initial);
        const screen = form(initial);
        expect(screen.markup()).toContain('Incantesimi concessi');
        expect(screen.markup()).toContain('Costante');
        screen.click(italian['customItem.remove']);
        screen.click(italian['actions.save']);
        expect(screen.onSave.mock.calls[0][0].grantedSpells).toEqual([]);
        expect(JSON.stringify(initial)).toBe(before);
    });
});
