import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import React, { Children, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import * as diceRollerModule from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { KineticistModal } from '../desktop/KineticistModal';
import { MobileCharacterSheet } from './MobileCharacterSheet';
import { createEmptyCharacter } from '../../types';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { getSwipeTarget } from '../../utils/sheetSwipe';
import { getClassIdByName } from '../../data/classMetadata';
import { _resetActionNoticeForTests, getActionNotice } from '../../utils/actionNotice';
import { getSpecializationsForClass } from '../../data/classSpecializations';

const context = vi.hoisted(() => ({ language: 'en' as 'en' | 'it', tab: 'build' as 'build' | 'skills' | 'feats' | 'defense' | 'about', hpOpen: false, peek: '', rollDice: vi.fn() }));
// Niente vi.mock('react') + vi.resetModules(): con isolate:false il mock resterebbe nel registro del worker, i moduli gia' in cache non lo
// vedrebbero e il reset ricarica un'altra copia di tutto il dataset (M5, memoria). Il useState iniziale si sostituisce avvolgendo il
// dispatcher di React (i hook veri lo consultano a ogni chiamata, anche quello di react-dom/server che lo reinstalla a ogni render):
// `current` diventa una proprieta' con getter, che restituisce il dispatcher vero con useState che traduce i valori iniziali.
type Dispatcher = Record<string, unknown> & { useState: (initial: unknown) => unknown };
const dispatcherRef = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: Dispatcher | null } } })
    .__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
let realDispatcher: Dispatcher | null = null;
const translateInitial = (initial: unknown) => initial === 'build' ? context.tab : initial === 'closed' && context.hpOpen ? 'open' : initial === 'rest' && context.peek ? context.peek : initial;
// La lingua passa dal LanguageProvider reale, che la legge da localStorage (stubbato) quando si monta.
beforeAll(() => {
    realDispatcher = dispatcherRef.current;
    // React rimette in `current` il dispatcher che ha letto prima (che e' il nostro involucro): lo si scarta per ritrovare quello vero.
    const wrappers = new WeakMap<Dispatcher, Dispatcher>();
    const wrapperToReal = new WeakMap<Dispatcher, Dispatcher>();
    Object.defineProperty(dispatcherRef, 'current', {
        configurable: true, enumerable: true,
        get: () => {
            const real = realDispatcher;
            if (!real) return real;
            let wrapper = wrappers.get(real);
            if (!wrapper) {
                // UX-L8: il tab iniziale e' un inizializzatore pigro (legge il tab ricordato): si traduce il valore che restituisce
                wrapper = { ...real, useState: (initial: unknown) => real.useState(typeof initial === 'function' ? () => translateInitial((initial as () => unknown)()) : translateInitial(initial)) };
                wrappers.set(real, wrapper);
                wrapperToReal.set(wrapper, real);
            }
            return wrapper;
        },
        set: (next: Dispatcher | null) => { realDispatcher = next ? wrapperToReal.get(next) ?? next : next; },
    });
    vi.spyOn(diceRollerModule, 'useDiceRoller').mockImplementation((() => ({ rollDice: context.rollDice })) as never);
});
afterAll(() => {
    Object.defineProperty(dispatcherRef, 'current', { configurable: true, enumerable: true, writable: true, value: realDispatcher });
    vi.restoreAllMocks();
});
beforeEach(() => {
    // Il componente montato direttamente è la scheda classica.
    vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'pf2e-mobile-ui' ? 'attuale' : context.language, setItem: () => undefined });
});
afterEach(() => { context.rollDice.mockClear(); context.language = 'en'; context.tab = 'build'; context.hpOpen = false; context.peek = ''; vi.unstubAllGlobals(); });

type SheetProps = ComponentProps<typeof MobileCharacterSheet>;
type Button = ReactElement<ComponentProps<'button'>>;

function getButtons(node: ReactNode): Button[] {
    return Children.toArray(node).flatMap(child => {
        if (!isValidElement<{ children?: ReactNode }>(child)) return [];
        return child.type === 'button' ? [child as Button] : getButtons(child.props.children);
    });
}

const render = (overrides: Partial<SheetProps> = {}, inspect?: (sheet: ReactNode) => void) => {
    const element = <MobileCharacterSheet
        character={{ ...createEmptyCharacter(), name: 'Mobile hero' }}
        onCharacterUpdate={vi.fn()} onOpenSelection={vi.fn()} onMenuClick={vi.fn()} onClassClick={vi.fn()}
        onRest={vi.fn()} onAddCondition={vi.fn()} onAddBuff={vi.fn()}
        onSkillClick={vi.fn()}
        sections={[{ level: 1, choices: [
            { id: 'ancestry', type: 'ancestry', label: 'label.ancestry', value: 'Human', required: true, onClick: vi.fn() },
            { id: 'class', type: 'class', label: 'builder.class', value: 'Kineticist', required: true, onClick: vi.fn() },
            { id: 'kinetic-gate-mode', parentId: 'class', type: 'generalFeat', label: 'Gate mode', value: 'Dual Gate', required: true, onClick: vi.fn() },
            { id: 'kinetic-gate-element-0', parentId: 'kinetic-gate-mode', type: 'generalFeat', label: 'Element 1', value: 'Air Gate', required: true, onClick: vi.fn() },
            { id: 'feature', type: 'classFeature', label: 'Granted feature', required: false, readOnly: true, onClick: vi.fn() },
        ] }]}
        skills={[]} ac={10} perception={0} panels={{}}
        {...overrides}
    />;
    // Inspect the actual handlers while React's server renderer supplies the hooks.
    function SheetProbe() {
        const sheet = MobileCharacterSheet(element.props);
        inspect?.(sheet);
        return sheet;
    }
    return renderToStaticMarkup(<MemoryRouter><LanguageProvider><SheetProbe /></LanguageProvider></MemoryRouter>);
};

describe('mobile defense HP', () => {
    it('shows a single HP button that opens the shared Manage Hit Points modal', () => {
        context.tab = 'defense';
        const character = { ...createEmptyCharacter(), hitPoints: { current: 12, max: 20, temporary: 3 } };
        let buttons: Button[] = [];
        const closed = render({ character }, sheet => { buttons = getButtons(sheet); });
        const hp = buttons.find(button => button.props['aria-haspopup'] === 'dialog' && button.props.className === 'mobile-hp-bar');
        expect(hp).toBeDefined();
        expect(closed).toContain('12/20');
        expect(closed).toContain('(+3)');
        expect(closed).not.toContain('hp-modal-overlay');
        expect(closed).not.toContain(en['mobileSheet.currentHP']);
        context.hpOpen = true;
        const open = render({ character });
        expect(open).toContain('hp-modal-overlay');
        expect(open).toContain(en['hp.manageTitle']);
        expect(open).toContain(en['mobileSheet.baseMaxHP']);
    });
});

describe('mobile roll labels', () => {
    const click = (buttons: Button[], match: (button: Button) => boolean) => {
        const button = buttons.find(match);
        expect(button).toBeDefined();
        button!.props.onClick?.({} as Parameters<NonNullable<ComponentProps<'button'>['onClick']>>[0]);
    };
    it('publishes a save roll as label parts, so the session log shows it in the language of whoever reads it', () => {
        context.tab = 'defense';
        let buttons: Button[] = [];
        render({}, sheet => { buttons = getButtons(sheet); });
        click(buttons, button => JSON.stringify(button.props.children).includes(en['saves.fortitude']));
        // same title as the desktop sheet (QA ondata 3 giro 2, FL-4): «Save Roll: Fortitude»
        expect(context.rollDice).toHaveBeenCalledWith(expect.stringMatching(/^1d20[+-]\d+$/), `${en['dice.saveRoll']}: ${en['saves.fortitude']}`, { labelParts: [{ k: 'dice.saveRoll' }, { s: ': ' }, { k: 'saves.fortitude' }, { s: '' }], saveRoll: { rules: [], save: 'fortitude' } });
    });
    it('keeps the text label in the language of the roller', () => {
        context.tab = 'defense';
        context.language = 'it';
        let buttons: Button[] = [];
        render({}, sheet => { buttons = getButtons(sheet); });
        click(buttons, button => JSON.stringify(button.props.children).includes(italian['saves.fortitude']));
        expect(context.rollDice.mock.calls[0][1]).toBe(`Tiro salvezza: ${italian['saves.fortitude']}`);
        expect(context.rollDice.mock.calls[0][2]).toEqual({ labelParts: [{ k: 'dice.saveRoll' }, { s: ': ' }, { k: 'saves.fortitude' }, { s: '' }], saveRoll: { rules: [], save: 'fortitude' } });
    });
    it('publishes a skill roll with its English and Italian names', () => {
        context.tab = 'skills';
        let buttons: Button[] = [];
        const skills = [{ name: 'Stealth', nameIt: 'Furtività', modifier: 7, proficiency: 'trained', ability: 'dex' }] as unknown as SheetProps['skills'];
        render({ skills }, sheet => { buttons = getButtons(sheet); });
        click(buttons, button => button.props.className === 'mobile-skill-roll');
        // a skill roll carries its degree rules too (no tick armed here: none), so the dice window offers the DC field
        // same title as the desktop skill roll (CombatColumn): «Stealth Check» / «Prova di Furtività»
        expect(context.rollDice).toHaveBeenCalledWith('1d20+7', 'Stealth Check', { labelParts: [{ en: '', it: 'Prova di ' }, { en: 'Stealth', it: 'Furtività' }, { en: ' Check', it: '' }, { s: '' }], degreeRoll: { rules: [], dcLabel: 'dc' } });
    });
    // QA n264: the Lore row of the Cognitive Mutagen keeps `Mutagen Lore` as its internal name, the screen writes the glossary form
    it.each([['it', 'Sapienza (Mutageno)', 'Prova di Sapienza (Mutageno)'], ['en', 'Lore (Mutagen)', 'Lore (Mutagen) Check']] as const)('writes the Lore of the Cognitive Mutagen as the glossary does (%s)', (language, name, label) => {
        context.tab = 'skills';
        context.language = language;
        let buttons: Button[] = [];
        const skills = [{ id: 'mutagen lore', name: 'Mutagen Lore', nameIt: 'Sapienza (Mutageno)', modifier: 7, proficiency: 'trained', ability: 'int' }] as unknown as SheetProps['skills'];
        const html = render({ skills }, sheet => { buttons = getButtons(sheet); });
        expect(html).toContain(`${name} <strong>`);
        expect(html).not.toContain('Mutagen Lore');
        click(buttons, button => button.props.className === 'mobile-skill-roll');
        expect(context.rollDice.mock.calls[0][1]).toBe(label);
    });
    it('a Perception roll carries its degree rules, a saving throw keeps its own', () => {
        context.tab = 'offense' as typeof context.tab;
        let buttons: Button[] = [];
        render({}, sheet => { buttons = getButtons(sheet); });
        click(buttons, button => JSON.stringify(button.props.children).includes(en['stats.perception']));
        expect(context.rollDice.mock.calls[0][2]).toMatchObject({ degreeRoll: { rules: [], dcLabel: 'dc' } });
        expect(context.rollDice.mock.calls[0][2]).not.toHaveProperty('saveRoll');
    });
});

describe('mobile active buffs', () => {
    const buffCharacter = () => ({
        ...createEmptyCharacter(),
        buffs: [
            { id: 'r1', name: 'Protezione', bonus: 5, type: 'status' as const, selector: 'resistance' as const, resistanceType: 'acid', source: 'Scroll' },
            { id: 'a1', name: 'Bless', bonus: 1, type: 'status' as const, selector: 'attack' as const, source: 'Spell' },
        ],
    });
    it('says which damage type a resistance buff resists, in both languages, and leaves other buffs alone', () => {
        context.tab = 'defense';
        const markup = render({ character: buffCharacter() });
        expect(markup).toContain('Protezione +5');
        expect(markup).toContain(`${en['buff.resistanceLabel']}: ${en['damage.acid']} · Scroll`);
        expect(markup.match(/mobile-buff-detail/g)).toHaveLength(1);
        context.language = 'it';
        expect(render({ character: buffCharacter() })).toContain(`${italian['buff.resistanceLabel']}: ${italian['damage.acid']} · Scroll`);
    });
});

describe('mobile sheet navigation and builder', () => {
    it('opens the first empty earned feat slot in each category using its plan callback', () => {
        context.tab = 'feats';
        const onOpenSelection = vi.fn();
        const categories = ['ancestry', 'class', 'general', 'skill'];
        const filled = categories.map(category => ({ id: `${category}-filled`, type: `${category}Feat`, label: `feats.${category}`, value: 'Selected feat', required: true, onClick: vi.fn() }));
        const empty = categories.map(category => ({ id: `${category}-empty`, type: `${category}Feat`, label: `feats.${category}`, value: '', required: true, onClick: vi.fn() }));
        const later = categories.map(category => ({ id: `${category}-later`, type: `${category}Feat`, label: `feats.${category}`, required: true, onClick: vi.fn() }));
        let buttons: Button[] = [];
        render({
            character: { ...createEmptyCharacter(), level: 5 },
            onOpenSelection,
            sections: [{ level: 1, choices: filled }, { level: 2, choices: empty }, { level: 4, choices: later }],
        }, sheet => { buttons = getButtons(sheet); });
        categories.forEach((category, index) => {
            const label = `${en['actions.add']} · ${en[`feats.${category}`]}`;
            const button = buttons.find(entry => renderToStaticMarkup(entry).includes(label));
            expect(button).toBeDefined();
            expect(button?.props.onClick).toBe(empty[index].onClick);
            button?.props.onClick?.({} as Parameters<NonNullable<ComponentProps<'button'>['onClick']>>[0]);
            expect(empty[index].onClick).toHaveBeenCalledOnce();
            expect(filled[index].onClick).not.toHaveBeenCalled();
            expect(later[index].onClick).not.toHaveBeenCalled();
        });
        expect(onOpenSelection).not.toHaveBeenCalled();
    });
    it('hides Add buttons for filled, future or missing feat slots and nested plan choices', () => {
        context.tab = 'feats';
        const choice = (id: string, type: string, extra = {}) => ({ id, type, label: `feats.${type.replace('Feat', '')}`, required: true, onClick: vi.fn(), ...extra });
        const markup = render({
            character: { ...createEmptyCharacter(), level: 5 },
            sections: [
                { level: 1, choices: [choice('ancestry-filled', 'ancestryFeat', { value: 'Selected feat' }), choice('nested-option', 'generalFeat', { parentId: 'ancestry-filled' }), choice('granted', 'generalFeat', { readOnly: true })] },
                { level: 4, choices: [choice('class-filled', 'classFeat', { value: 'Selected class feat' })] },
                { level: 6, choices: [choice('class-future', 'classFeat'), choice('general-future', 'generalFeat')] },
            ],
        });
        for (const category of ['ancestry', 'class', 'general', 'skill']) {
            expect(markup).not.toContain(`${en['actions.add']} · ${en[`feats.${category}`]}`);
        }
    });
    it('rows of a level above the character stay clickable in the planner (dimmed, not locked)', () => {
        const futureClick = vi.fn();
        const nestedClick = vi.fn();
        let buttons: Button[] = [];
        const markup = render({
            character: { ...createEmptyCharacter(), level: 3 },
            sections: [{ level: 8, choices: [
                { id: 'class-8', type: 'classFeat', label: 'feats.class', value: 'Future feat', required: true, onClick: futureClick },
                { id: 'class-8-choice', parentId: 'class-8', type: 'generalFeat', label: 'Sub choice', value: '', required: true, onClick: nestedClick },
            ] }],
        }, sheet => { buttons = getButtons(sheet); });
        expect(markup).toContain('mobile-level-section future-level');
        const rows = buttons.filter(entry => entry.props.className?.includes('mobile-build-choice'));
        expect(rows.map(entry => entry.props.onClick)).toEqual([futureClick, nestedClick]);
        expect(rows.every(entry => !entry.props.disabled)).toBe(true);
        const css = readFileSync(join(process.cwd(), 'src/styles/mobile-character-sheet.css'), 'utf8');
        expect(css).not.toMatch(/future-level[^}]*pointer-events/);
    });
    it('renders the action glyph inline after the name of read-only class features, styled like the feat rows', () => {
        const markup = render({ sections: [{ level: 1, choices: [
            { id: 'cf', type: 'classFeature', label: 'Channel Elements', required: false, readOnly: true, featAction: { actionType: 'action', actionCost: 1 }, onClick: vi.fn() },
            { id: 'feat', type: 'classFeat', label: 'Class Feat', value: 'Weapon Infusion', required: true, featAction: { actionType: 'action', actionCost: 1 }, onClick: vi.fn() },
        ] }] });
        // Privilegio di classe: glifo dentro <small>, subito dopo il nome (non in un elemento a parte)
        expect(markup).toMatch(/<small>Channel Elements<svg [^>]*class="pf2e-icon action-icon after-name"/);
        expect(markup).toMatch(/<strong>Weapon Infusion<svg [^>]*class="pf2e-icon action-icon after-name"/);
        // Il CSS mobile applica lo stesso stile inline (niente block/padding da icona 32px) sia a strong sia a small
        const css = readFileSync(join(process.cwd(), 'src/styles/mobile-character-sheet.css'), 'utf8');
        expect(css).toMatch(/\.mobile-build-choice :is\(strong, small\) svg\.action-icon \{[^}]*display: inline-block; padding: 0;/);
    });
    it('draws the warning and lock markers of plan rows as icons while the value stays plain text', () => {
        const markup = render({ sections: [{ level: 1, choices: [
            { id: 'locked', type: 'classFeat', label: 'Class Feat', value: 'Locked Dedication', valueFlags: ['locked'], required: true, onClick: vi.fn() },
            { id: 'warn', type: 'ancestryFeat', label: 'Ancestry Feat', value: 'Stray Feat', valueFlags: ['warning'], required: true, onClick: vi.fn() },
            { id: 'req', type: 'generalFeat', label: 'General Feat', required: true, choiceRequired: true, onClick: vi.fn() },
        ] }] });
        expect(markup).toMatch(/data-icon="lock"[^>]*>.*?<\/svg> ?Locked Dedication/);
        expect(markup).toMatch(/data-icon="warning"[^>]*>.*?<\/svg> ?Stray Feat/);
        expect(markup).toMatch(/data-icon="warning"[^>]*>.*?<\/svg> ?Choice required/i);
        expect(markup).not.toMatch(/[⚠🔒]/u);
        expect(markup).toContain('data-icon="class-feat"');
        expect(markup).not.toContain('<img src="/src/data/Azioni');
    });
    it('S02: the build tab shows a «N choices to make» button (levels up to the character level) and marks the rows still to choose', () => {
        context.tab = 'build';
        const pending = (id: string, patch: object = {}) => ({ id, type: 'classFeat', label: 'Class Feat', value: '', required: true, onClick: vi.fn(), ...patch });
        const sections = [
            { level: 1, choices: [pending('a'), pending('b', { value: 'Done' })] },
            { level: 3, choices: [pending('c')] },
            { level: 9, choices: [pending('d')] },
        ];
        const character = { ...createEmptyCharacter(), level: 3 };
        const markup = render({ character, sections });
        expect(markup).toContain('mobile-pending-choices');
        expect(markup).toContain('2 choices to make');
        expect(markup.match(/data-pending="true"/g)).toHaveLength(2);
        // Nothing left to choose, no button
        const done = render({ character, sections: [{ level: 1, choices: [pending('a', { value: 'Done' })] }] });
        expect(done).not.toContain('mobile-pending-choices');
        expect(done).not.toContain('choices to make');
        context.tab = 'build';
    });
    it('S02: the italian button reads «1 scelta da fare»', () => {
        context.tab = 'build';
        context.language = 'it';
        const markup = render({ character: { ...createEmptyCharacter(), level: 2 }, sections: [{ level: 2, choices: [{ id: 'x', type: 'classFeat', label: 'Class Feat', value: '', required: true, onClick: vi.fn() }] }] });
        expect(markup).toContain('1 scelta da fare');
    });
    it('shows acquired threshold elements in the read-only Kineticist detail without changing Single Gate into Dual Gate', () => {
        const classId = getClassIdByName('Kineticist')!;
        const gates = getSpecializationsForClass(classId)[0].options;
        const character = { ...createEmptyCharacter(), classId, level: 5, classSpecializationId: gates[0].id,
            kineticistJunctions: {
                5: { choice: 'fork_the_path' as const, newElementGateId: gates[5].id, newElementImpulseId: 'timber-sentinel' },
                9: { choice: 'fork_the_path' as const, newElementGateId: gates[1].id },
            } };
        const markup = renderToStaticMarkup(<LanguageProvider><KineticistModal isOpen onClose={vi.fn()} character={character} onCharacterUpdate={vi.fn()} /></LanguageProvider>);
        expect(markup).toContain('Single Gate');
        expect(markup).not.toContain('Dual Gate');
        expect(markup).toContain('Wood');
        expect(markup).toContain('Fork the Path');
        expect(markup).not.toContain('Earth');
        expect(markup).not.toContain('<select');
        expect(markup).toContain(en['builder.choicesInPlan']);
    });
    it('hides the Spells and Pets tabs for a character without spells or companions', () => {
        const markup = render();
        expect(markup.match(/role="tab"/g)).toHaveLength(9);
        expect(markup).not.toContain('>Spells</button>');
        expect(markup).not.toContain('>Pets</button>');
        const labels = ['Build', 'Defense', 'Offense', 'Gear', 'Skills', 'Feats', 'Actions', 'About'];
        const positions = labels.map(label => markup.indexOf(`>${label}</button>`));
        expect(positions.every(position => position >= 0)).toBe(true);
        expect(positions).toEqual([...positions].sort((a, b) => a - b));
        expect(markup.match(/aria-selected="true"/g)).toHaveLength(1);
        expect(markup).toContain('role="tabpanel"');
    });
    it('shows Pets for a companion source and falls back to Build when the active tab disappears', () => {
        const character = { ...createEmptyCharacter(), pets: [{ id: 'p1' }] } as unknown as SheetProps['character'];
        expect(render({ character })).toContain('>Pets</button>');
        context.tab = 'spells' as typeof context.tab;
        const markup = render();
        expect(markup).toContain('mobile-tab-build');
    });
    describe('Form tab (battle forms)', () => {
        const ANIMAL_FORM_SPELL = 'wp09USMB3GIW1qbp';
        const ANIMAL_BEAR = 'gQnDKDeBTtjwOWAk';
        const wizard = (active: boolean) => {
            const base = { ...createEmptyCharacter(), level: 3, spellcasting: { knownSpells: [ANIMAL_FORM_SPELL] } } as unknown as SheetProps['character'];
            return active ? import('../../utils/battleFormState').then(state => state.activateBattleForm(base, { formId: ANIMAL_BEAR, rank: 2 })) : Promise.resolve(base);
        };
        it('shows Form before Feats for a character with a battle form source (active or not)', async () => {
            const idle = render({ character: await wizard(false) });
            const active = render({ character: await wizard(true) });
            for (const markup of [idle, active]) {
                expect(markup).toContain('>Form</button>');
                expect(markup.match(/role="tab"/g)).toHaveLength(11); // the 9 base tabs + Spells (the wizard casts) + Form
                expect(markup.indexOf('>Form</button>')).toBeLessThan(markup.indexOf('>Feats</button>'));
                expect(markup.indexOf('>Form</button>')).toBeGreaterThan(markup.indexOf('>Spells</button>'));
            }
            context.language = 'it';
            expect(render({ character: await wizard(false) })).toContain(`>${italian['mobileSheet.tab.form']}</button>`);
        });
        it('has no Form tab for a character without a source, and falls back to Build when the tab disappears', async () => {
            const markup = render();
            expect(markup).not.toContain('>Form</button>');
            context.tab = 'form' as typeof context.tab;
            const fallback = render({ panels: { form: <p>FORM-PANEL</p> } });
            expect(fallback).toContain('mobile-tab-build');
            expect(fallback).not.toContain('FORM-PANEL');
        });
        it('renders the Form panel passed by the sheet controller when the tab is selected', async () => {
            context.tab = 'form' as typeof context.tab;
            const markup = render({ character: await wizard(true), panels: { form: <p>FORM-PANEL</p> } });
            expect(markup).toContain('mobile-tab-form');
            expect(markup).toContain('FORM-PANEL');
        });
    });
    it('shows extra speeds, XP and on About', () => {
        const base = createEmptyCharacter();
        const character = { ...base, xp: 340, speed: { ...base.speed, land: 25, swim: 20 } };
        context.tab = 'about' as typeof context.tab;
        const about = render({ character });
        expect(about).toContain('340');
        expect(about).toContain('20 ft');
    });
    it('renders editable identity and level controls without marking granted features as missing choices', () => {
        const markup = render();
        expect(markup).toContain('value="Mobile hero"');
        expect(markup).toContain('aria-label="Level"');
        expect(markup).toContain('<small>Ancestry</small><strong>Human</strong>');
        expect(markup).toContain('<small>Granted feature</small></span>');
        expect(markup).not.toContain('<small>Granted feature</small><strong>Not Selected');
    });
    it('keeps the parent and specialization children together in the level-one plan', () => {
        const markup = render();
        const parent = markup.indexOf('<strong>Kineticist</strong>');
        const mode = markup.indexOf('<small>Gate mode</small>');
        const element = markup.indexOf('<small>Element 1</small>');
        const level = markup.indexOf('<h2>Level 1</h2>');
        expect(level).toBeGreaterThan(-1);
        expect(parent).toBeGreaterThan(level);
        expect(mode).toBeGreaterThan(parent);
        expect(element).toBeGreaterThan(mode);
        expect(markup).not.toContain('Single Gate / Dual Gate');
    });
    it('localizes every new mobile UI string in both dictionaries', () => {
        const keys = Object.keys(en).filter(key => key.startsWith('mobileSheet.'));
        expect(keys.sort()).toEqual(Object.keys(italian).filter(key => key.startsWith('mobileSheet.')).sort());
        for (const key of keys) {
            expect(en[key]).toBeTruthy();
            expect(italian[key]).toBeTruthy();
            expect(italian[key]).not.toContain('?');
        }
        context.language = 'it';
        expect(render()).toContain('Creazione');
        expect(render()).toContain(italian['mobileSheet.tab.skills']);
    });
    it('shows abbreviated skill bonuses without the middle-dot separator', () => {
        context.tab = 'skills';
        const skill = { id: 'arcana', name: 'Arcana', modifier: 15, proficiency: 'trained', ability: 'int', breakdown: { ability: 0, proficiency: 15, armor: 0, item: 0, other: 0 } } as unknown as SheetProps['skills'][number];
        const markup = render({ skills: [skill] });
        expect(markup).toContain('<small>Int</small><strong>+0</strong>');
        expect(markup).toContain('<small>Prof</small><strong>+15</strong>');
        expect(markup).toContain('<small>Item</small><strong>+0</strong>');
        expect(markup).not.toContain('Armor');
        expect(markup).not.toContain('·');
    });
    it('renders only the active panel at rest (no neighbour, one tabpanel id)', () => {
        const markup = render();
        expect(markup).toContain('mobile-sheet-viewport');
        expect(markup.match(/mobile-sheet-content/g)).toHaveLength(1);
        expect(markup.match(/role="tabpanel"/g)).toHaveLength(1);
        expect(markup).not.toContain('mobile-sheet-peek');
    });
    it('shows the neighbouring panel beside the active one while dragging, without a duplicate tabpanel', () => {
        context.tab = 'defense';
        context.peek = 'skills';
        const markup = render();
        expect(markup.match(/mobile-sheet-content/g)).toHaveLength(2);
        expect(markup.match(/role="tabpanel"/g)).toHaveLength(1);
        expect(markup.match(/id="[^"]*-panel"/g)).toHaveLength(1);
        const peek = markup.slice(markup.indexOf('mobile-sheet-peek') - 40);
        expect(peek).toContain('aria-hidden="true"');
        expect(peek).toContain('inert=""');
        expect(peek).toContain('translateX(100%)');
        expect(peek).toContain('mobile-tab-skills');
    });
    it('puts a previous neighbour on the left and ignores a neighbour that is the active tab or missing', () => {
        context.tab = 'defense';
        context.peek = 'build';
        expect(render()).toContain('translateX(-100%)');
        context.peek = 'defense';
        expect(render()).not.toContain('mobile-sheet-peek');
        context.peek = 'spells';
        expect(render()).not.toContain('mobile-sheet-peek');
    });
    it('swipes to the neighbouring tab and clamps at both ends', () => {
        const order = ['build', 'defense', 'about'];
        expect(getSwipeTarget(order, 'build', -100, 5)).toBe('defense');
        expect(getSwipeTarget(order, 'build', 100, 5)).toBeUndefined();
        expect(getSwipeTarget(order, 'about', -100, 5)).toBeUndefined();
        expect(getSwipeTarget(order, 'about', 100, 5)).toBe('defense');
        expect(getSwipeTarget(order, 'defense', -100, 80)).toBeUndefined();
        expect(getSwipeTarget(order, 'defense', -40, 0)).toBeUndefined();
    });
});

describe('mobile: Restore All Spell Slots (SF2-UX L9)', () => {
    beforeEach(() => { _resetActionNoticeForTests(); });
    afterEach(() => { _resetActionNoticeForTests(); });
    const caster = () => {
        const base = createEmptyCharacter();
        return { ...base, classId: getClassIdByName('Bard')!, spellcasting: { ...base.spellcasting!, spellcastingType: 'spontaneous' as const, spellSlots: { 1: { max: 2, used: 2 } } } };
    };
    it.each([['en', en], ['it', italian]] as const)('il tocco ripristina gli slot e mostra l\'avviso «slot ripristinati» (%s), senza conferma preventiva', (language, dictionary) => {
        context.language = language;
        context.tab = 'spells' as typeof context.tab;
        const onCharacterUpdate = vi.fn();
        let buttons: Button[] = [];
        render({ character: caster(), onCharacterUpdate }, sheet => { buttons = getButtons(sheet); });
        const restore = buttons.find(button => JSON.stringify(button.props.children).includes(dictionary['mobileSheet.restoreSlots']));
        expect(restore).toBeDefined();
        expect(getActionNotice()).toBeNull();
        restore!.props.onClick?.({} as never);
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate.mock.calls[0][0].spellcasting.spellSlots[1].used).toBe(0);
        expect(getActionNotice()?.message).toBe(dictionary['spells.slotsRestored']);
        expect(getActionNotice()?.message).toBe(language === 'it' ? 'Slot ripristinati' : 'Slots restored');
    });
});

// QA giro F, riga 15 (mobile): la riga «Risucchiato 2 (da …)» di una condizione derivata compariva DUE volte nella tab Difesa, perché il foglio ne aggiungeva una sua
// e `ActiveConditions` (nel pannello Difesa passato dal controller) già la elenca. Una sola: quella di ActiveConditions, il foglio non ne scrive più.
describe('mobile defense: condizioni derivate con la fonte', () => {
    it('il foglio non ripete la riga «da fonte» che ActiveConditions già mostra', async () => {
        await import('../../utils/grantedConditions');
        const { getGear } = await import('../../data/pf2e-loader');
        const pole = getGear().find(g => g.name === 'Giant Catch Pole')!;
        context.tab = 'defense';
        const character = { ...createEmptyCharacter(), level: 8, equipment: [{ id: pole.id, name: pole.name, bulk: 0, worn: true }] } as unknown as SheetProps['character'];
        const markup = render({ character });
        expect(markup).not.toContain('Giant Catch Pole');
        expect(markup).not.toMatch(/from Giant Catch Pole/);
    });
});
