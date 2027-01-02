import type { SetStateAction } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getFeatById } from '../../data';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import * as formulaUtils from '../../utils/alchemicalCraftingFormulas';
import { hasCraftingTab } from '../../utils/sheetTabs';
import { CraftingPanel } from './CraftingPanel';

interface ButtonProps {
    children?: unknown;
    id?: string;
    className?: string;
    'data-formula-id'?: string;
    'aria-pressed'?: boolean;
    disabled?: boolean;
    onClick?: () => void;
}

interface FilterProps {
    type?: string;
    id?: string;
    checked?: boolean;
    onChange: (event: { target: { value: string; checked?: boolean } }) => void;
}

// The repo uses node/SSR tests without a DOM dependency. Keep state across SSR renders
// and capture the real JSX click handlers to exercise the modal's interaction flow.
const ui = vi.hoisted(() => ({
    active: false, cursor: 0, states: [] as unknown[], buttons: [] as ButtonProps[],
    filters: [] as FilterProps[],
}));
vi.mock('react', async importOriginal => {
    const original = await importOriginal<typeof import('react')>();
    return {
        ...original,
        useState: <T,>(initial: T | (() => T)) => {
            if (!ui.active) return original.useState(initial);
            const index = ui.cursor++;
            if (index >= ui.states.length) ui.states[index] = typeof initial === 'function' ? (initial as () => T)() : initial;
            return [ui.states[index] as T, (next: SetStateAction<T>) => {
                ui.states[index] = typeof next === 'function' ? (next as (previous: T) => T)(ui.states[index] as T) : next;
            }];
        },
    };
});
vi.mock('react/jsx-runtime', async importOriginal => {
    const original = await importOriginal<typeof import('react/jsx-runtime')>();
    const capture = (factory: typeof original.jsx): typeof original.jsx => (...args) => {
        if (ui.active && args[0] === 'button') ui.buttons.push(args[1] as ButtonProps);
        if (ui.active && (args[0] === 'input' || args[0] === 'select')) ui.filters.push(args[1] as FilterProps);
        return factory(...args);
    };
    return { ...original, jsx: capture(original.jsx), jsxs: capture(original.jsxs) };
});
vi.mock('react/jsx-dev-runtime', async importOriginal => {
    const original = await importOriginal<typeof import('react/jsx-dev-runtime')>();
    const jsxDEV: typeof original.jsxDEV = (...args) => {
        if (ui.active && args[0] === 'button') ui.buttons.push(args[1] as ButtonProps);
        if (ui.active && (args[0] === 'input' || args[0] === 'select')) ui.filters.push(args[1] as FilterProps);
        return original.jsxDEV(...args);
    };
    return { ...original, jsxDEV };
});

beforeEach(() => { ui.states = []; ui.buttons = []; ui.filters = []; ui.cursor = 0; });
afterEach(() => { ui.active = false; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function render(character: Character, language = 'en') {
    vi.stubGlobal('localStorage', { getItem: () => language });
    let current = character;
    let markup = '';
    const update = vi.fn((next: Character) => { current = next; });
    const snapshot = JSON.stringify(character);
    const rerender = () => {
        ui.cursor = 0;
        ui.buttons = [];
        ui.filters = [];
        ui.active = true;
        try {
            markup = renderToStaticMarkup(
                <LanguageProvider><CraftingPanel character={current} onCharacterUpdate={update} /></LanguageProvider>,
            );
        } finally {
            ui.active = false;
        }
        expect(JSON.stringify(character)).toBe(snapshot);
    };
    const button = (match: string | ((props: ButtonProps) => boolean)) => {
        const found = ui.buttons.find(typeof match === 'string' ? props => props.id === match : match);
        expect(found).toBeDefined();
        return found!;
    };
    const click = (props: ButtonProps) => {
        expect(props.disabled).not.toBe(true);
        props.onClick!();
        rerender();
    };
    rerender();
    expect(update).not.toHaveBeenCalled();
    return {
        get markup() { return markup; }, update, button, click,
        get current() { return current; },
        open: (slot: number) => click(button(`alchemical-crafting-formula-${slot}`)),
        select: (id: string) => click(button(props => props['data-formula-id'] === id)),
        confirm: () => click(button(props => props.className?.includes('modal-btn-primary') ?? false)),
        cancel: () => click(button(props => props.className?.includes('modal-btn-secondary') ?? false)),
        options: () => ui.buttons.filter(props => props['data-formula-id']),
        confirmation: () => button(props => props.className?.includes('modal-btn-primary') ?? false),
        filter: (id: string, value: string) => {
            const control = ui.filters.find(props => id === 'book-search' ? props.type === 'search' : props.id === id);
            expect(control).toBeDefined();
            control!.onChange({ target: { value } });
            rerender();
        },
        toggle: (id: string, checked: boolean) => {
            const control = ui.filters.find(props => props.id === id);
            expect(control).toBeDefined();
            control!.onChange({ target: { value: '', checked } });
            rerender();
        },
    };
}

const { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaOptions } = formulaUtils;
it.each([[false, 14], [true, 4]] as const)('Progetti mostra la competenza di Artigianato (senza livello: %s)', (withoutLevel, bonus) => {
    const c = createEmptyCharacter();
    const panel = render({
        ...c, level: 10, variantRules: { ...c.variantRules, proficiencyWithoutLevel: withoutLevel },
        skills: [{ name: 'Crafting', proficiency: 'expert', ability: 'int' }],
    }, 'it');
    panel.click(panel.button('crafting-projects-tab'));
    expect(panel.markup.includes(`Bonus competenza: +${bonus} |`)).toBe(true);
});

const character = (): Character => ({
    ...createEmptyCharacter(), feats: [{ featId: 'is3Oz9wt11lNq62K', level: 1, source: 'skill' }],
});
const bomb = () => getAlchemicalCraftingFormulaOptions().find(item => item.name === 'Acid Flask (Lesser)')!;

describe('Libro delle formule', () => {
    const technician = (featId: string): Character => ({
        ...createEmptyCharacter(), level: 3, feats: [{ featId, level: 3, source: 'skill' }],
        skills: [{ name: 'Medicine', ability: 'wis', proficiency: 'expert' }],
    });
    const openBook = (panel: ReturnType<typeof render>) => panel.click(panel.button(p => p.className === 'crafting-add-btn'));

    it.each(['graft-technician', '9OaF7Lkrtvusg5AA'])('Medicina esperto senza Artigianato: linguetta e quattro innesti (%s)', featId => {
        const c = technician(featId);
        expect(hasCraftingTab({ ...c, level: 2 })).toBe(false);
        expect(hasCraftingTab(c)).toBe(true);
        const panel = render(c, 'it');
        const grafts = formulaUtils.getCraftingFormulaItems().slice(50).filter(i =>
            i.rarity === 'common' && i.level <= 3 && i.traits.includes('graft')).slice(0, 4);
        expect(grafts).toHaveLength(4);
        for (const graft of grafts) {
            openBook(panel);
            panel.filter('book-search', graft.name);
            panel.select(graft.id);
        }
        expect(panel.current.formulas).toEqual(grafts.map(g => g.id));
    });

    it('Avanti mostra la seconda pagina e inserisce un ID oltre i primi 50', () => {
        const panel = render(technician('graft-technician'), 'it');
        openBook(panel);
        const ids = () => panel.options().map(p => p['data-formula-id']);
        const catalog = formulaUtils.getCraftingFormulaItems();
        expect(ids()).toEqual(catalog.slice(0, 50).map(i => i.id));
        panel.click(panel.button(p => p.children === italian['crafting.nextPage']));
        expect(ids()).toEqual(catalog.slice(50, 100).map(i => i.id));
        panel.select(catalog[50].id);
        expect(panel.current.formulas).toEqual([catalog[50].id]);
    });

    it.each(['Buone', 'Superiori'])('distingue le Manette %s per rarità e prezzo', grade => {
        const panel = render(technician('graft-technician'), 'it');
        openBook(panel);
        panel.filter('book-search', `Manette ${grade}`);
        expect(panel.options()).toHaveLength(2);
        for (const row of panel.options()) {
            const id = row['data-formula-id'];
            const item = formulaUtils.getCraftingFormulaItems().find(i => i.id === id)!;
            const html = panel.markup.split(`data-formula-id="${id}"`)[1].split('</button>')[0];
            expect(html).toContain(italian['runeUi.rarity.' + item.rarity]);
            expect(html).toContain(`${item.priceGp.toFixed(2).replace('.', ',')} mo`);
        }
    });

    it.each(['it', 'en'])('nessun risultato nel libro, senza riferimenti a uno slot (%s)', language => {
        const panel = render(technician('graft-technician'), language);
        openBook(panel);
        panel.filter('book-search', 'zzz-no-match');
        expect(panel.markup).toContain(language === 'it' ? 'Nessuna formula trovata.' : 'No formulas found.');
    });
});

describe('CraftingPanel Alchemical Crafting modal', () => {
    it('filters permitted formulas by level with options derived from the available list', () => {
        const ch = character();
        ch.feats[0] = { ...ch.feats[0], source: 'bonus', grantedBy: 'herbalist-dedication' };
        ch.feats.push({ featId: 'herbalist-dedication', level: 2, source: 'class' });
        const allowed = getAlchemicalCraftingFormulaOptions(ch, 0);
        const levels = [...new Set(allowed.map(item => item.level))].sort((a, b) => a - b);
        expect(levels.length).toBeGreaterThan(1);
        const view = render(ch);
        view.open(0);
        const levelSelect = () => view.markup.match(/<select id="alchemical-crafting-level-filter"[^>]*>(.*?)<\/select>/)?.[1];
        expect(levelSelect()?.match(/<option/g)).toHaveLength(levels.length + 1);
        for (const level of levels) expect(levelSelect()).toContain(`value="${level}"`);
        const maxLevel = levels[levels.length - 1];
        view.filter('alchemical-crafting-level-filter', String(maxLevel));
        expect(view.options().map(props => props['data-formula-id']).sort()).toEqual(
            allowed.filter(item => item.level === maxLevel).map(item => item.id).sort());
        expect(levelSelect()?.match(/<option/g)).toHaveLength(levels.length + 1);
        view.filter('alchemical-crafting-search', 'no matching formula');
        expect(view.options()).toHaveLength(0);
        expect(view.markup).toContain(en['crafting.noAvailableFormulas']);
        view.filter('alchemical-crafting-search', '');
        view.filter('alchemical-crafting-level-filter', '');
        expect(view.options()).toHaveLength(allowed.length);
        expect(view.update).not.toHaveBeenCalled();
    });

    it.each(['en', 'it'] as const)('searches localized names ignoring case and accents in %s and resets on reopen', language => {
        const item = { ...bomb(), name: 'Unique café bomb', nameIt: 'Ampolla caffè unica' };
        const options = getAlchemicalCraftingFormulaOptions();
        vi.spyOn(formulaUtils, 'getAlchemicalCraftingFormulaOptions').mockReturnValue(
            options.map(option => option.id === item.id ? item : option));
        const view = render(character(), language);
        const strings = language === 'en' ? en : italian;
        view.open(0);
        expect(view.markup).toContain(strings['crafting.formulaLevelFilter']);
        expect(view.markup).toContain(strings['crafting.formulaAllLevels']);
        expect(view.markup).toContain(strings['crafting.formulaSearch']);
        expect(view.markup).toContain(strings['crafting.formulaSearchPlaceholder']);
        view.filter('alchemical-crafting-search', language === 'en' ? '  CAFE  ' : '  CAFFE  ');
        expect(view.options().map(props => props['data-formula-id'])).toEqual([item.id]);
        view.filter('alchemical-crafting-level-filter', '1');
        expect(view.options().map(props => props['data-formula-id'])).toEqual([item.id]);
        view.filter('alchemical-crafting-search', language === 'en' ? 'Ampolla' : 'Unique');
        expect(view.options()).toHaveLength(0);
        view.cancel();
        view.open(0);
        expect(view.options()).toHaveLength(options.length);
        expect(view.update).not.toHaveBeenCalled();
    });

    it.each(['en', 'it'] as const)('renders four slot buttons and localized modal instructions in %s', language => {
        const view = render(character(), language);
        const strings = language === 'en' ? en : italian;
        expect(view.markup).toContain(strings['crafting.alchemicalCraftingFormulas']);
        expect(view.markup).toContain(strings['crafting.alchemicalCraftingFormulasHint']);
        expect(view.markup.match(/aria-haspopup="dialog"/g)).toHaveLength(4);
        expect(view.markup).not.toContain('<select');
        expect(view.markup).not.toContain('role="dialog"');
        view.open(0);
        expect(view.markup).toContain('class="modal-overlay"');
        expect(view.markup).toContain('class="selection-modal crafting-formula-modal" role="dialog"');
        for (const cls of ['modal-header', 'modal-content', 'modal-footer']) expect(view.markup).toContain(`class="${cls}"`);
        expect(view.markup).toContain(strings['crafting.selectFormulaHint']);
        expect(view.confirmation().disabled).toBe(true);
        const item = bomb();
        // nel testo generato l'apostrofo («Ampolla d'Acido») è un'entità HTML
        const name = (language === 'it' && item.nameIt ? item.nameIt : item.name).replace(/'/g, '&#x27;');
        expect(view.markup).toContain(`${name} (${strings['crafting.formulaLevelShort']} ${item.level})`);
    });

    it.each([0, 1, 2, 3])('selects and confirms a formula only in slot %s', slot => {
        const ch = character();
        const view = render(ch);
        view.open(slot);
        view.select(bomb().id);
        expect(view.update).not.toHaveBeenCalled();
        expect(view.button(props => props['data-formula-id'] === bomb().id)['aria-pressed']).toBe(true);
        expect(view.confirmation().disabled).toBe(false);
        view.confirm();
        expect(view.update).toHaveBeenCalledTimes(1);
        expect(view.update).toHaveBeenCalledWith(confirmAlchemicalCraftingFormula(ch, slot, bomb().id));
        expect(view.markup).not.toContain('role="dialog"');
        expect(view.markup).toContain('Acid Flask (Lesser)');
        view.open(slot);
        expect(view.button(props => props['data-formula-id'] === bomb().id)['aria-pressed']).toBe(true);
        expect(view.confirmation().disabled).toBe(true);
    });

    it.each(['en', 'it'] as const)('shows localized names and readable full descriptions in %s', language => {
        const item = {
            ...bomb(), nameIt: 'Ampolla di acido (Inferiore)',
            description: '<p>English <strong>full description</strong> &amp; details.</p><p>Second paragraph @UUID[Compendium.pf2e.test]{Readable link}.</p>',
            descriptionIt: '<p>Descrizione <strong>completa italiana</strong> &amp; dettagli.</p><p>Secondo paragrafo @UUID[Compendium.pf2e.test]{Collegamento leggibile}.</p>',
        };
        const options = getAlchemicalCraftingFormulaOptions();
        vi.spyOn(formulaUtils, 'getAlchemicalCraftingFormulaOptions').mockReturnValue(options.map(option => option.id === item.id ? item : option));
        const view = render(character(), language);
        view.open(0);
        const expected = language === 'en'
            ? 'English full description &amp; details.\n\nSecond paragraph Readable link.'
            : 'Descrizione completa italiana &amp; dettagli.\n\nSecondo paragrafo Collegamento leggibile.';
        expect(view.markup).toContain(expected);
        expect(view.markup).toContain(language === 'en' ? item.name : item.nameIt);
        expect(view.markup).not.toContain('@UUID[');
        expect(view.markup).not.toContain('&lt;p&gt;');
        expect(view.markup).not.toContain('<strong>full description</strong>');
        expect(view.markup).not.toContain(language === 'en' ? 'completa italiana' : 'full description');
    });

    it('cancels an unconfirmed choice and reopens the saved selection before confirming a replacement', () => {
        const ch = confirmAlchemicalCraftingFormula(character(), 2, bomb().id);
        const other = getAlchemicalCraftingFormulaOptions().find(item => item.id !== bomb().id)!;
        const view = render(ch);
        view.open(2);
        view.select(other.id);
        view.cancel();
        expect(view.update).not.toHaveBeenCalled();
        expect(view.markup).not.toContain('role="dialog"');
        view.open(2);
        expect(view.button(props => props['data-formula-id'] === bomb().id)['aria-pressed']).toBe(true);
        view.select(other.id);
        view.confirm();
        expect(view.update).toHaveBeenCalledTimes(1);
        expect(view.update).toHaveBeenCalledWith(confirmAlchemicalCraftingFormula(ch, 2, other.id));
    });

    it('does not show the feat slots without Alchemical Crafting', () => {
        const view = render(createEmptyCharacter());
        expect(view.markup).not.toContain('alchemical-crafting-formula-');
        expect(view.markup).not.toContain('<select');
    });

    it('sf2: Alchemical Crafting picked by hand in an archetype slot, Crafting trained: no formula slots with Free Archetype off, present with it on', () => {
        const withAlchemicalCrafting = (freeArchetype: boolean): Character => ({
            ...createEmptyCharacter(),
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
            skills: [{ name: 'crafting', ability: 'int', proficiency: 'trained' }],
            feats: [{ featId: 'alchemical-crafting', level: 2, source: 'class', slotType: 'archetype' }],
        });
        // the tab stays open (Crafting is trained) but the inactive feat shows no formula slots and writes nothing
        expect(formulaUtils.getAlchemicalCraftingFeatIndex(withAlchemicalCrafting(false))).toBe(-1);
        expect(hasCraftingTab(withAlchemicalCrafting(false))).toBe(true);
        expect(render(withAlchemicalCrafting(false)).markup).not.toContain('alchemical-crafting-formula-');
        expect(formulaUtils.getAlchemicalCraftingFeatIndex(withAlchemicalCrafting(true))).toBe(0);
        expect(render(withAlchemicalCrafting(true)).markup).toContain('alchemical-crafting-formula-');
    });

    it('excludes formulas known in the book and other slots, but keeps the current saved formula', () => {
        const options = getAlchemicalCraftingFormulaOptions();
        const other = options.find(item => item.id !== bomb().id)!;
        const ch = confirmAlchemicalCraftingFormula({ ...character(), formulas: [other.id] }, 2, bomb().id);
        const view = render(ch);
        view.open(2);
        expect(view.options().map(props => props['data-formula-id'])).toContain(bomb().id);
        expect(view.options().map(props => props['data-formula-id'])).not.toContain(other.id);
        expect(view.confirmation().disabled).toBe(true);
        view.cancel();
        view.open(0);
        expect(view.options().map(props => props['data-formula-id'])).not.toContain(bomb().id);
        expect(view.options().map(props => props['data-formula-id'])).not.toContain(other.id);
    });

    it.each(['en', 'it'] as const)('uses Herbalist permissions and localized instructions in %s', language => {
        const ch = character();
        const source = getFeatById('herbalist-dedication')!.rawId!;
        ch.feats[0] = { ...ch.feats[0], source: 'bonus', grantedBy: source };
        ch.feats.push({ featId: source, level: 2, source: 'class' });
        const view = render(ch, language);
        const strings = language === 'en' ? en : italian;
        expect(view.markup).toContain(strings['crafting.formulaRule.herbalist']);
        expect(view.markup).not.toContain(strings['crafting.formulaRule.standard']);
        for (let slot = 0; slot < 4; slot++) {
            view.open(slot);
            expect(view.options().map(props => props['data-formula-id']).sort()).toEqual(getAlchemicalCraftingFormulaOptions(ch, slot).map(item => item.id).sort());
            expect(view.markup).not.toContain('Acid Flask (Lesser)');
            view.cancel();
        }
    });

    it('shows the three mandatory Skilled Herbalist formulas only in their assigned slots', () => {
        const ch = character();
        ch.feats[0] = { ...ch.feats[0], source: 'bonus', grantedBy: 'skilled-herbalist' };
        ch.feats.push({ featId: 'skilled-herbalist', level: 1, source: 'ancestry' });
        const view = render(ch);
        for (let slot = 0; slot < 4; slot++) {
            view.open(slot);
            const expected = getAlchemicalCraftingFormulaOptions(ch, slot);
            expect(view.options().map(props => props['data-formula-id']).sort()).toEqual(expected.map(item => item.id).sort());
            if (slot < 3) expect(view.options()).toHaveLength(1);
            else expect(view.markup).toContain('Acid Flask (Lesser)');
            view.cancel();
        }
        expect(view.markup).toContain(en['crafting.formulaRule.skilledHerbalist']);
    });

    it.each(['en', 'it'] as const)('keeps an ineligible saved selection visible but unconfirmable after changing feats in %s', language => {
        const item = bomb();
        const ch = confirmAlchemicalCraftingFormula(character(), 0, item.id);
        ch.feats[0] = { ...ch.feats[0], source: 'bonus', grantedBy: 'herbalist-dedication' };
        ch.feats.push({ featId: 'herbalist-dedication', level: 2, source: 'class' });
        const view = render(ch, language);
        const strings = language === 'en' ? en : italian;
        // nel testo generato l'apostrofo («Ampolla d'Acido») è un'entità HTML
        const name = (language === 'it' && item.nameIt ? item.nameIt : item.name).replace(/'/g, '&#x27;');
        expect(view.markup).toContain(`${name} (${strings['crafting.formulaLevelShort']} ${item.level}) (${strings['crafting.formulaPreviouslySelected']})`);
        view.open(0);
        expect(view.markup).toContain('class="crafting-formula-previous"');
        expect(view.options().map(props => props['data-formula-id'])).not.toContain(item.id);
        expect(view.confirmation().disabled).toBe(true);
        view.cancel();
        expect(view.update).not.toHaveBeenCalled();
        expect(ch.formulas).toContain(item.id);
    });
});

describe('CraftingPanel Herbalist daily items', () => {
    const healing = () => formulaUtils.getCraftingFormulaItems().find(item => item.name === 'Elixir of Life (Minor)')!;
    const herbalist = (): Character => ({
        ...createEmptyCharacter(), level: 2,
        feats: [{ featId: 'herbalist-dedication', level: 2, source: 'class' }],
        formulas: [healing().id],
    });

    it('T10 offers the physical formula book once, only on request', () => {
        const view = render({ ...createEmptyCharacter(), level: 1,
            feats: [{ featId: 'munitions-crafter', level: 1, source: 'class' }] });
        expect(view.current.equipment).toHaveLength(0);
        view.click(view.button('munitions-add-book'));
        expect(view.current.equipment.map(i => i.name)).toEqual(['Formula Book (Blank)']);
        expect(ui.buttons.some(b => b.id === 'munitions-add-book')).toBe(false);
    });

    it.each(['en', 'it'])('T10 prepares powder in batches from the granted book in %s', language => {
        const view = render({ ...createEmptyCharacter(), level: 1,
            feats: [{ featId: 'munitions-crafter', level: 1, source: 'class' }] }, language);
        view.click(view.button('crafting-daily-tab'));
        const id = 'AOOQJfSkTPiSzfB9';
        expect(view.markup).toContain('0 / 5');
        for (let i = 0; i < 5; i++) view.click(view.button(`munition-create-${id}`));
        expect(view.current.crafting?.dailyItems).toEqual([{ id, quantity: 20 }]);
        expect(view.button(`daily-item-add-${id}`).disabled).toBe(true);
        view.click(view.button(`daily-item-remove-${id}`));
        expect(view.current.crafting?.dailyItems).toEqual([{ id, quantity: 16 }]);
        expect(view.markup).toContain('4 / 5');
    });

    it.each(['en', 'it'])('prepares four free items from remembered formulas with no Crafting proficiency in %s', language => {
        const ch = herbalist();
        const strings = language === 'en' ? en : italian;
        const view = render(ch, language);
        view.click(view.button('crafting-daily-tab'));
        expect(view.markup).toContain(strings['crafting.herbalItemsHint']);
        expect(view.markup).toContain(strings['crafting.herbalCost']);
        expect(view.markup).toContain('0 / 4');
        expect(ui.filters.find(props => props.id === 'herbalist-wilderness')?.checked).toBe(true);
        for (let i = 0; i < 4; i++) view.click(view.button(`herbal-item-create-${healing().id}`));
        expect(view.current.crafting?.dailyItems).toEqual([{ id: healing().id, quantity: 4 }]);
        expect(view.markup).toContain('4 / 4');
        expect(view.button(`herbal-item-create-${healing().id}`).disabled).toBe(true);
        expect(view.button(`daily-item-add-${healing().id}`).disabled).toBe(true);
        // Guards also reject a direct call, beyond the disabled button.
        view.button(`daily-item-add-${healing().id}`).onClick!();
        expect(view.update).toHaveBeenCalledTimes(4);
        expect(view.current.currency).toEqual(ch.currency);
        expect(view.current.formulas).toEqual(ch.formulas);
        expect(view.current.feats).toEqual(ch.feats);
    });

    it('persists wilderness changes, caps at two outside, and retains prepared items above a changed limit', () => {
        const ch = herbalist();
        const project = { id: 'project', name: 'existing', targetValue: 100, progress: 0, daysSpent: 0, isFinished: false };
        ch.crafting = { dailyItems: [], projects: [project] };
        const view = render(ch);
        view.click(view.button('crafting-daily-tab'));
        view.toggle('herbalist-wilderness', false);
        expect(view.markup).toContain('0 / 2');
        view.click(view.button(`herbal-item-create-${healing().id}`));
        view.click(view.button(`daily-item-add-${healing().id}`));
        expect(view.button(`herbal-item-create-${healing().id}`).disabled).toBe(true);
        expect(view.current.crafting?.herbalistPreparationsInWilderness).toBe(false);
        expect(view.current.crafting?.projects).toEqual([project]);
        view.toggle('herbalist-wilderness', true);
        view.click(view.button(`daily-item-add-${healing().id}`));
        view.toggle('herbalist-wilderness', false);
        expect(view.markup).toContain('3 / 2');
        expect(view.markup).toContain(en['crafting.herbalOverLimit']);
        expect(view.current.crafting?.dailyItems[0].quantity).toBe(3);
        view.click(view.button(`daily-item-remove-${healing().id}`));
        expect(view.markup).not.toContain(en['crafting.herbalOverLimit']);
        view.click(view.button('herbalist-new-preparations'));
        expect(view.current.crafting).toEqual({ dailyItems: [], projects: [project], herbalistPreparationsInWilderness: false });
    });

    it('only offers known alchemical healing consumables at or below character level', () => {
        const item = healing();
        const variants = [
            { ...item, id: 'unknown-formula' },
            { ...item, id: 'too-high', level: 3 },
            ...['alchemical', 'consumable', 'healing'].map(trait => ({
                ...item, id: `without-${trait}`, traits: item.traits.filter(value => value !== trait),
            })),
        ];
        vi.spyOn(formulaUtils, 'getCraftingFormulaItems').mockReturnValue([item, ...variants]);
        const ch = herbalist();
        ch.formulas!.push(...variants.filter(value => value.id !== 'unknown-formula').map(value => value.id));
        const view = render(ch);
        view.click(view.button('crafting-daily-tab'));
        expect(ui.buttons.filter(props => props.id?.startsWith('herbal-item-create-')).map(props => props.id))
            .toEqual([`herbal-item-create-${item.id}`]);
    });

    it('shows guidance with no known formulas and hides herbal preparations without an active dedication', () => {
        const ch = herbalist();
        ch.formulas = [];
        const view = render(ch);
        view.click(view.button('crafting-daily-tab'));
        expect(view.markup).toContain(en['crafting.noHerbalFormulas']);
        expect(ui.buttons.filter(props => props.id?.startsWith('herbal-item-create-'))).toHaveLength(0);
        ui.states = [];
        const lowered = render({ ...ch, level: 1 });
        lowered.click(lowered.button('crafting-daily-tab'));
        expect(lowered.markup).not.toContain('herbalist-wilderness');
        expect(lowered.markup).toContain(en['crafting.emptyDailyItems']);
    });

    it('links downtime projects to free daily preparations and preserves their reduction', () => {
        const view = render(herbalist());
        view.click(view.button('crafting-projects-tab'));
        expect(view.markup).toContain(en['crafting.herbalProjectsHint']);
        expect(view.markup).toContain('0 gp/day');
        view.click(view.button('crafting-herbal-daily-link'));
        expect(view.markup).toContain(en['crafting.herbalCost']);
        expect(view.update).not.toHaveBeenCalled();
    });
});
