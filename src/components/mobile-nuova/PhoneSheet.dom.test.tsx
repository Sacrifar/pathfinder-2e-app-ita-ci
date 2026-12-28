// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { useEscapeToClose } from '../../hooks/useEscapeToClose';
import { localizedRollLabel } from '../../utils/rollLabel';
import { it as italian } from '../../i18n/it';
import { getOptionalRollModifiers } from '../../utils/situationalEffects';
import { getClassIdByName } from '../../data/classMetadata';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getArmor, getShields } from '../../data/pf2e-loader';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect } from '../../utils/effectInstances';
import { equipArmorFromInventory } from '../../utils/defenseEquip';
import { _resetActionNoticeForTests, getActionNotice } from '../../utils/actionNotice';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { ancestries } from '../../data';
import { getAncestrySizeOptions } from '../../utils/recalcMovementSenses';
import { clearArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { MOBILE_SHEET_TAB_STORAGE_KEY } from '../../utils/mobileSheetTab';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { DesktopCharacterLayout } from '../desktop/DesktopCharacterLayout';
import { ImpulsePanel } from '../desktop/ImpulsePanel';
import { settleSheetPanels, signedOutSheet, unmountSheet } from '../desktop/sheetPanelTestUtils';

let root: Root;
let host: HTMLDivElement;
let dice: ReturnType<typeof useDiceRoller>;
let location: ReturnType<typeof useLocation>;
const key = 'pf2e-mobile-ui';

function ReadDice() {
    location = useLocation();
    useEscapeToClose();
    dice = useDiceRoller();
    return null;
}

function Sheet({ initial, mobile }: { initial: Character; mobile: boolean }) {
    const [character, setCharacter] = useState(initial);
    return <DesktopCharacterLayout mobile={mobile} character={character}
        onCharacterUpdate={next => setCharacter(recalculateCharacter(next))} onOpenSelection={vi.fn()} />;
}

beforeEach(signedOutSheet);
beforeEach(() => {
    clearArmedModifiers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    _resetCharacterStorageForTests();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(async () => {
    await unmountSheet(root);
    _resetActionNoticeForTests();
    clearArmedModifiers();
    host.remove();
    localStorage.clear();
    _resetCharacterStorageForTests();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function stregone(): Character {
    return migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/Q22-stregone-bastone-del-fuoco-L5.json', 'utf8')));
}

function taren(): Character {
    return migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/utente-taren-voss-kineticist-L5.json', 'utf8')));
}

function dualGate(): Character {
    return { ...taren(), kineticistGateMode: 'dual', classSpecializationId: ['Air Gate', 'Earth Gate'].map(name => getClassFeatureByName(name)!.id) };
}

async function mount(search = '', mobile = true, initial = stregone()) {
    const character = recalculateCharacter(initial);
    await act(async () => {
        root.render(<MemoryRouter initialEntries={['/sheet/' + character.id + search]}>
            <LanguageProvider><DiceRollerProvider>
                <ReadDice />
                <Sheet initial={character} mobile={mobile} />
            </DiceRollerProvider></LanguageProvider>
        </MemoryRouter>);
    });
    await settleSheetPanels();
    // The lazy mobile sheet can request another lazy panel when the first act completes.
    if (host.querySelector('.sheet-loading')) await settleSheetPanels();
}

const find = (selector: string) => host.querySelector<HTMLElement>(selector);
async function click(selector: string) {
    const element = find(selector);
    expect(element, selector).toBeTruthy();
    await act(async () => { element!.click(); });
    await settleSheetPanels();
}

async function tap(label: string) {
    const button = [...host.querySelectorAll('button')].find(b => b.textContent?.trim() === label || b.getAttribute('aria-label') === label);
    expect(button, label).toBeDefined();
    await act(async () => { button!.click(); });
    await settleSheetPanels();
}

describe('memoria delle Esplosioni', () => {
    const key = 'pf2e-blast-preferences';
    const element = () => host.querySelector<HTMLSelectElement>('.phone-blast-element select')!;
    const card = (i = 0) => host.querySelectorAll<HTMLElement>('.blast-card-header')[i].parentElement!;
    const option = (i = 0, index = 0) => card(i).querySelectorAll('select')[index];
    const melee = (i = 0) => card(i).querySelector('input')!;
    async function choose(select: HTMLSelectElement, value: string) {
        await act(async () => {
            select.value = value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
    }
    async function panel(character: Character, secondTab = false) {
        await act(async () => {
            root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider><ReadDice />
                <ImpulsePanel character={character} blastsFirst onCharacterUpdate={vi.fn()} />
                {secondTab && <ImpulsePanel character={character} blastsFirst onCharacterUpdate={vi.fn()} />}
            </DiceRollerProvider></LanguageProvider></MemoryRouter>);
        });
    }

    it('mantiene elemento, versioni e tiro passando da Armi, ricaricando e cambiando interfaccia', async () => {
        const pg = dualGate();
        await mount('', true, pg);
        await choose(option(), 'slashing');
        await choose(element(), 'earth');
        await choose(option(), 'slashing');
        await act(async () => melee().click());
        await choose(option(0, 1), 'agile');
        await choose(option(1, 1), 'thrown');
        await tap('Armi');
        await tap('Impulsi');
        expect(element().value).toBe('earth');
        expect(melee().checked).toBe(true);
        expect(melee(1).checked).toBe(false);
        expect(option(1).value).toBe('bludgeoning');
        expect(option(1, 1).value).toBe('thrown');
        await act(async () => card().querySelector('button')!.click());
        expect(dice.pendingImpulseData).toMatchObject({
            element: 'earth', damageType: 'slashing', isMelee: true, isAgile: true, isTwoActions: false, damage: '2d8+2',
        });
        for (const view of ['desktop', 'classica', 'nuova']) {
            await act(async () => root.render(null));
            await mount(view === 'classica' ? '?tel=attuale' : '?tel=nuova', view !== 'desktop', pg);
            if (view === 'desktop') await click('[data-testid="tab-impulse"]');
            if (view === 'classica') await tap('Attacco');
            if (view === 'nuova') expect(element().value).toBe('earth');
            const earth = view === 'nuova' ? 0 : 2;
            expect(option(earth).value).toBe('slashing');
            expect(option(earth, 1).value).toBe('agile');
            expect(option(earth + 1, 1).value).toBe('thrown');
        }
        await choose(element(), 'air');
        expect(option().value).toBe('slashing');
        expect(melee().checked).toBe(false);
        expect(option(0, 1).value).toBe('');
    });

    it('separa i PG senza smontare il pannello e recupera elemento e infusione al ritorno del talento', async () => {
        const pg = dualGate();
        pg.feats = pg.feats.map(f => f.featId === 'weapon-infusion' ? { ...f, level: 4 } : f);
        await panel(pg);
        await choose(element(), 'earth');
        await choose(option(), 'slashing');
        await act(async () => melee().click());
        await choose(option(0, 1), 'forceful');
        await choose(option(0, 2), '2');
        await act(async () => card().querySelector('button')!.click());
        expect(dice.pendingImpulseData?.damage).toBe('2d8+6');
        await panel({ ...pg, id: 'altro' });
        expect(element().value).toBe('air');
        await choose(element(), 'earth');
        expect(melee().checked).toBe(false);
        const saved = localStorage.getItem(key);
        await panel({ ...pg, level: 3 });
        expect(option().value).toBe('bludgeoning');
        expect(option(0, 1)).toBeUndefined();
        await act(async () => card().querySelector('button')!.click());
        expect(dice.pendingImpulseData).toMatchObject({ damageType: 'bludgeoning', damage: '1d8+2', isMelee: true });
        await panel(taren());
        expect(element()).toBeNull();
        expect(option().value).toBe('electricity');
        expect(localStorage.getItem(key)).toBe(saved);
        await panel(pg);
        expect(element().value).toBe('earth');
        // Il passo di Vigorosa riguarda il singolo attacco, non la scelta dell'infusione.
        expect([option().value, option(0, 1).value, option(0, 2).value]).toEqual(['slashing', 'forceful', '0']);
        await act(async () => card().querySelector('button')!.click());
        expect(dice.pendingImpulseData).toMatchObject({ damageType: 'slashing', damage: '2d8+2', isMelee: true });
    });

    it('al rimontaggio conserva Backswing ma spegne la spunta situazionale anche sul tiro', async () => {
        const pg = taren();
        await panel(pg);
        await act(async () => melee().click());
        await choose(option(0, 1), 'backswing');
        const tick = () => card().querySelectorAll('input')[1];
        await act(async () => tick().click());
        await act(async () => card().querySelector('button')!.click());
        const boosted = dice.pendingImpulseData!.attackBonus;
        await act(async () => root.render(null));
        await panel(pg);
        expect(option(0, 1).value).toBe('backswing');
        expect(tick().checked).toBe(false);
        await act(async () => card().querySelector('button')!.click());
        expect(dice.pendingImpulseData?.attackBonus).toBe(boosted - 1);
        expect(localStorage.getItem(key)).not.toMatch(/situational|forcefulStep/);
    });

    it('ignora passo e spunta già presenti nelle vecchie preferenze', async () => {
        const pg = taren();
        localStorage.setItem(key, JSON.stringify([[pg.id, { cards: {
            'air-one': { melee: true, meleeTrait: 'forceful', forcefulStep: 2 },
            'air-two': { rangedOption: 'volley-30', situational: true },
        } }]]));
        await panel(pg);
        expect(option(0, 2).value).toBe('0');
        expect(option(1, 1).value).toBe('volley-30');
        expect(card(1).querySelectorAll('input')[1].checked).toBe(false);
    });

    it('due schede conservano le modifiche a versioni, elementi e campi diversi', async () => {
        const pg = dualGate();
        await panel(pg, true);
        // Le prime due carte appartengono alla prima scheda, le altre alla seconda.
        await choose(option(), 'slashing');
        await choose(option(3, 1), 'thrown');
        await choose(element(), 'earth');
        await choose(option(), 'piercing');
        await act(async () => melee(2).click());
        await act(async () => root.render(null));
        await panel(pg);
        expect(element().value).toBe('earth');
        expect(option().value).toBe('piercing');
        await choose(element(), 'air');
        expect(option().value).toBe('slashing');
        expect(melee().checked).toBe(true);
        expect(option(1, 1).value).toBe('thrown');
    });

    it('ignora dati corrotti e scelte estranee e conserva gli ultimi 30 PG modificati', async () => {
        const pg = taren();
        localStorage.setItem(key, '{');
        await panel(pg);
        expect(option().value).toBe('electricity');
        const bad = { melee: 'true', damageType: 'acid', rangedOption: 'constructor', meleeTrait: 'foo', forcefulStep: 99 };
        localStorage.setItem(key, JSON.stringify([null, ['altro', { element: 'lava', cards: { 'air-one': bad } }]]));
        await panel({ ...dualGate(), id: 'altro' });
        expect(element().value).toBe('air');
        expect(option().value).toBe('electricity');
        expect(melee().checked).toBe(false);
        expect(option(0, 1).value).toBe('');
        const entries = Array.from({ length: 30 }, (_, i) => ['pg' + i, { element: 'air', cards: {} }]);
        localStorage.setItem(key, JSON.stringify(entries));
        await panel({ ...pg, id: 'pg0' });
        await act(async () => melee().click());
        await panel({ ...pg, id: 'pg30' });
        await act(async () => melee().click());
        const ids = JSON.parse(localStorage.getItem(key)!).map(([id]: [string]) => id);
        expect(ids).toHaveLength(30);
        expect(ids.slice(-2)).toEqual(['pg0', 'pg30']);
        expect(ids).not.toContain('pg1');
    });
});

describe('interfaccia telefono', () => {
    it('Colpi di Taren apre Impulsi con le due Esplosioni prima della competenza e passa attacco e danni ai dadi', async () => {
        await mount('', true, taren());
        const tabs = [...host.querySelectorAll('.mobile-tab-offense [role="tablist"] [role="tab"]')];
        expect(tabs.map(tab => tab.textContent)).toEqual(['Impulsi', 'Armi']);
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
        expect(find('.weapons-panel')).toBeNull();
        const cards = [...host.querySelectorAll('.impulse-panel > :first-child .blast-card')];
        expect(cards).toHaveLength(2);
        expect(find('.impulse-panel > :nth-child(2).impulse-proficiencies-header')).toBeTruthy();
        expect(find('.impulse-section .impulse-card')).toBeTruthy();
        expect(find('.phone-blast-element')).toBeNull();
        for (const [i, card] of cards.entries()) {
            expect(card.querySelector('.impulse-name')?.textContent).toBe('Esplosione Elementale');
            expect(card.querySelector('.action-icon')?.getAttribute('aria-label')).toBe(i ? '2 Azioni' : '1 Azione');
            const button = card.querySelector<HTMLButtonElement>('.blast-dice-btn')!;
            const damage = i ? '2d6+4' : '2d6';
            expect(button.title).toBe(`Attacco: +12 | Danno: ${damage}`);
            await act(async () => button.click());
            expect(dice.pendingImpulseData).toMatchObject({
                element: 'air', isTwoActions: i === 1, attackBonus: 12, damage, isMelee: false,
            });
            await act(async () => card.querySelector<HTMLInputElement>('input[type=checkbox]')!.click());
            await act(async () => button.click());
            expect(dice.pendingImpulseData).toMatchObject({ isMelee: true, damage: i ? '2d6+6' : '2d6+2' });
        }
    });

    it('un solo selettore cambia elemento per entrambe le carte senza moltiplicarle', async () => {
        localStorage.setItem('pf2e-language', 'en');
        await mount('', true, dualGate());
        expect([...host.querySelectorAll('.mobile-tab-offense [role="tab"]')].map(tab => tab.textContent)).toEqual(['Impulses', 'Weapons']);
        const select = host.querySelector<HTMLSelectElement>('.phone-blast-element select')!;
        expect([...select.options].map(o => o.textContent)).toEqual(['Air', 'Earth']);
        await act(async () => {
            select.value = 'earth';
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const rolls = [...host.querySelectorAll<HTMLButtonElement>('.impulse-panel > :first-child .blast-card .blast-dice-btn')];
        expect(rolls.map(b => b.title)).toEqual(['Attack: +12 | Damage: 2d8', 'Attack: +12 | Damage: 2d8+4']);
        await act(async () => rolls[1].click());
        expect(dice.pendingImpulseData).toMatchObject({ element: 'earth', damage: '2d8+4' });
    });

    it('ricorda Armi solo per il PG scelto e scarta una sottoscheda non valida', async () => {
        const pg = taren();
        const selected = () => find('.mobile-tab-offense [role="tab"][aria-selected="true"]')?.textContent;
        await mount('', true, pg);
        await tap('Armi');
        expect(find('.weapons-panel')).toBeTruthy();
        expect(find('.impulse-panel')).toBeNull();
        await tap('Azioni');
        await tap('Colpi');
        expect(selected()).toBe('Armi');
        await act(async () => { root.render(null); });
        await mount('', true, { ...pg, id: 'altro' });
        expect(selected()).toBe('Impulsi');
        await act(async () => { root.render(null); });
        await mount('', true, pg);
        expect(selected()).toBe('Armi');
        await act(async () => { root.render(null); });
        localStorage.setItem('pf2e-phone-sheet-pages-strikes', JSON.stringify([[pg.id, 'actions']]));
        await mount('', true, pg);
        expect(selected()).toBe('Impulsi');
    });

    it('senza impulsi mantiene le armi senza schede interne', async () => {
        await mount();
        expect(find('.mobile-tab-offense .weapons-panel')).toBeTruthy();
        expect(find('.mobile-tab-offense [role="tablist"]')).toBeNull();
    });

    it.each(['classica', 'desktop'])('su %s conserva competenza in alto e due carte per elemento', async view => {
        const classic = view === 'classica';
        await mount(classic ? '?tel=attuale' : '', classic, dualGate());
        if (classic) await tap('Attacco');
        else await click('[data-testid="tab-impulse"]');
        expect(find('.phone-strike-tabs')).toBeNull();
        expect(find('.impulse-panel > .impulse-proficiencies-header:first-child')).toBeTruthy();
        expect(host.querySelectorAll('.blast-card-header')).toHaveLength(4);
        if (classic) expect(find('.mobile-tab-offense .weapons-panel')).toBeTruthy();
    });

    it('senza preferenza mostra la nuova e il menu italiano permette di scegliere la classica', async () => {
        await mount();
        expect(find('.phone-sheet')).toBeTruthy();
        expect(find('.mobile-sheet-tabs')).toBeNull();
        await tap('Menu');
        expect(find('.phone-ui-choice legend')?.textContent).toBe('Interfaccia telefono');
        expect(find('.phone-ui-choice [aria-pressed="true"]')?.textContent).toBe('Nuova');
        await tap('Classica');
        expect(localStorage.getItem(key)).toBe('attuale');
        expect(find('.mobile-sheet-tabs')).toBeTruthy();
        expect(find('.phone-sheet')).toBeNull();
        await tap('Menu');
        await tap('Nuova');
        expect(localStorage.getItem(key)).toBe('nuova');
        expect(find('.phone-sheet')).toBeTruthy();
        expect(find('.mobile-sheet-tabs')).toBeNull();
    });

    it('con una preferenza non valida apre la nuova', async () => {
        localStorage.setItem(key, 'rotta');
        await mount();
        expect(find('.phone-sheet')).toBeTruthy();
        expect(find('.mobile-sheet-tabs')).toBeNull();
    });

    it('rispetta attuale salvato e mostra New e Classic nel menu inglese', async () => {
        localStorage.setItem('pf2e-language', 'en');
        localStorage.setItem(key, 'attuale');
        await mount();
        expect(find('.mobile-sheet-tabs')).toBeTruthy();
        await tap('Menu');
        expect(find('.phone-ui-choice legend')?.textContent).toBe('Phone interface');
        expect(find('.phone-ui-choice [aria-pressed="true"]')?.textContent).toBe('Classic');
        await tap('New');
        expect(find('.phone-sheet')).toBeTruthy();
    });

    it('tel=nuova salva la scelta e non blocca il ritorno dal menu', async () => {
        localStorage.setItem(key, 'attuale');
        await mount('?altro=1&tel=nuova#note');
        const preserved = { pathname: '/sheet/' + stregone().id, search: '?altro=1', hash: '#note' };
        expect(location).toMatchObject(preserved);
        expect(localStorage.getItem(key)).toBe('nuova');
        expect(find('.phone-sheet')).toBeTruthy();
        await tap('Menu');
        await tap('Classica');
        expect(localStorage.getItem(key)).toBe('attuale');
        expect(find('.mobile-sheet-tabs')).toBeTruthy();
        expect(location).toMatchObject(preserved);
    });

    it('tel=attuale prevale sulla preferenza nuova', async () => {
        localStorage.setItem(key, 'nuova');
        await mount('?tel=attuale');
        expect(localStorage.getItem(key)).toBe('attuale');
        expect(find('.mobile-sheet-tabs')).toBeTruthy();
    });

    it('sul computer il nome resta testo e il clic sulla riga apre le azioni', async () => {
        await mount('', false);
        expect(find('.skill-item button.skill-name')).toBeNull();
        await click('.skill-item span.skill-name');
        expect(find('.skill-actions-modal')).toBeTruthy();
    });

    it('il desktop ignora parametro e opzione', async () => {
        localStorage.setItem(key, 'nuova');
        await mount('?tel=attuale', false);
        expect(find('.desktop-layout')).toBeTruthy();
        expect(find('.mobile-sheet-host')).toBeNull();
        expect(localStorage.getItem(key)).toBe('nuova');
        await act(async () => { find('.topbar-menu-btn')!.click(); });
        expect(find('.main-menu-sidebar')).toBeTruthy();
        expect(find('.phone-ui-choice')).toBeNull();
    });

    it('mostra i valori ricalcolati e passa Colpo e tiri ai dadi', async () => {
        localStorage.setItem(key, 'nuova');
        await mount();
        expect(find('.phone-hp')?.textContent).toContain('48/48');
        expect(find('.phone-ac')?.textContent).toContain('20');
        expect([...host.querySelectorAll('.phone-checks button')].map(b => b.textContent))
            .toEqual(['Tempra+11', 'Riflessi+10', 'Volontà+11', 'Percezione+9']);
        await tap('Tempra+11');
        expect(dice.rolls[0].formula).toBe('1d20+11');
        expect(dice.rolls[0].saveRoll).toBeDefined();
        await tap('Percezione+9');
        expect(dice.rolls.some(r => r.formula === '1d20+9' && r.degreeRoll)).toBe(true);
        await tap('Tira attacco: Pugno +10');
        expect(dice.pendingWeaponData).toMatchObject({ weaponName: 'Pugno', attackBonus: 10, damage: '1d4' });
        await tap('Magia');
        expect(find('.slot-count')?.textContent).toBe('4/4');
        expect(find('.phone-hp')).toBeTruthy();
    });

    it('compatta la testata in discesa, la ripristina in salita e su cambio pagina', async () => {
        await mount();
        const content = find('.mobile-sheet-content')!;
        // happy-dom does not compute scroll geometry.
        Object.defineProperties(content, { clientHeight: { value: 589, configurable: true }, scrollHeight: { value: 928 } });
        const scroll = (top: number) => act(async () => {
            content.scrollTop = top;
            content.dispatchEvent(new Event('scroll'));
        });
        const compact = () => find('.phone-header')!.classList.contains('is-compact');
        expect(compact()).toBe(false);
        await scroll(339);
        Object.defineProperty(content, 'clientHeight', { value: 689 });
        await scroll(239);
        expect(compact()).toBe(true);
        await scroll(237);
        expect(compact()).toBe(true);
        await scroll(210);
        expect(compact()).toBe(false);
        await scroll(228);
        expect(compact()).toBe(true);
        await scroll(0);
        expect(compact()).toBe(false);
        await scroll(50);
        expect(compact()).toBe(true);
        await tap('Azioni');
        expect(compact()).toBe(false);
        expect(find('.phone-checks button')).toBeTruthy();
    });

    async function scrollSheet(top: number) {
        const content = find('.mobile-sheet-content')!;
        await act(async () => {
            content.scrollTop = top;
            content.dispatchEvent(new Event('scroll'));
        });
    }

    it('mantiene visibili i dadi liberi aperti durante lo scorrimento', async () => {
        await mount();
        await click('.free-dice-roller__toggle');
        await scrollSheet(90);
        expect(find('.free-dice-roller__panel')).toBeTruthy();
        expect(find('.phone-header.is-compact')).toBeNull();
        await click('.free-dice-roller__toggle');
        await scrollSheet(150);
        expect(find('.phone-header.is-compact')).toBeTruthy();
        await scrollSheet(0);
        expect(find('.free-dice-roller__panel')).toBeNull();
    });

    it('riapre la testata al fuoco sui tiri e sul menu e li lascia visibili finché hanno il fuoco', async () => {
        await mount();
        for (const selector of ['.phone-checks button', '.phone-identity > button']) {
            await act(async () => find('.mobile-sheet-content')!.focus());
            await scrollSheet(0);
            await scrollSheet(90);
            expect(find('.phone-header.is-compact')).toBeTruthy();
            await act(async () => find(selector)!.focus());
            expect(find('.phone-header.is-compact')).toBeNull();
            await scrollSheet(150);
            expect(document.activeElement).toBe(find(selector));
            expect(find('.phone-header.is-compact')).toBeNull();
        }
    });

    it('dalla riga compatta apre i PF e porta dalla CA a Stato', async () => {
        await mount();
        await scrollSheet(170);
        await click('.phone-vitals button.phone-hp');
        expect(find('.hp-modal-content[role="dialog"]')).toBeTruthy();
        await click('.hp-modal-close');
        expect(find('.phone-vitals button.phone-ac strong')?.textContent).toBe('20');
        expect(find('.phone-ac')?.getAttribute('aria-label')).toBe('CA 20 · Stato');
        await click('.phone-ac');
        expect(find('.mobile-tab-defense .defense-panel')).toBeTruthy();
        expect(find('.phone-header.is-compact')).toBeNull();
    });

    it('apre le finestre condivise e porta i comandi di turno nelle Azioni', async () => {
        await mount('?tel=nuova');
        await act(async () => { find('.phone-hp')!.click(); });
        expect(find('.hp-modal-content[role="dialog"]')).toBeTruthy();
        await tap('−5');
        expect(find('.phone-hp')?.textContent).toContain('43/48');
        await act(async () => { find('.hp-modal-close')!.click(); });
        await tap('Azioni');
        expect(find('.actions-panel')).toBeTruthy();
        expect(host.querySelectorAll('.turn-controls')).toHaveLength(1);
        await act(async () => { find('.action-card')!.click(); });
        expect(find('.detail-modal')).toBeTruthy();
        await act(async () => { find('.detail-modal .modal-close')!.click(); });
        await tap('Stato');
        await tap('Aggiungi condizione');
        expect(find('.condition-browser-modal[role="dialog"]')).toBeTruthy();
        const condition = [...host.querySelectorAll<HTMLElement>('.condition-browser-modal [role="option"]')]
            .find(option => option.textContent === 'Spaventato');
        await act(async () => { condition!.click(); });
        await act(async () => { find('.condition-browser-modal .add-btn')!.click(); });
        expect(find('.active-effects-list')?.textContent).toContain('Spaventato');
        expect(find('.phone-ac')?.textContent).toContain('19');
        await tap('Aggiungi bonus personalizzato');
        expect(find('.buff-browser-modal')).toBeTruthy();
        await act(async () => { find('.buff-browser-modal .modal-close')!.click(); });
        await tap('Altro');
        await tap('Riposo');
        expect(find('.rest-modal-container')).toBeTruthy();
    });

    it('mantiene accessibili le sezioni secondarie e il ritorno ai Colpi', async () => {
        await mount('?tel=nuova');
        for (const [label, selector] of [
            ['Abilità', '.skill-dice-btn'], ['Equipaggiamento', '.gear-panel'],
            ['Talenti', '.feats-panel'], ['Profilo · Note', '.biography-panel'],
        ]) {
            await tap('Altro');
            await tap(label);
            expect(find(selector), label).toBeTruthy();
        }
        await tap('Colpi');
        expect(find('.main-attack')).toBeTruthy();
    });

    it('mostra Garanzia con sola competenza anche con Carisma +4 e Spaventato 2', async () => {
        const pg = stregone();
        pg.feats.push({ featId: 'assurance', level: 2, source: 'skill', choices: ['diplomacy'] });
        pg.skillIncreases = { 3: 'diplomacy' };
        pg.conditions = [{ id: 'frightened', value: 2 }];
        await mount('', true, pg);
        await tap('Altro');
        await tap('Abilità');
        const row = [...host.querySelectorAll('.skill-item')].find(el => el.textContent?.includes('Diplomazia'))!;
        expect(row.querySelector('.skill-modifier')?.textContent).toBe('+9');
        expect(row.querySelector('.mobile-assurance')?.textContent).toBe('Garanzia 17');
        expect(host.querySelectorAll('.mobile-assurance')).toHaveLength(1);
    });

    it('Atletica ha un pulsante nativo separato dal dado e si chiude con Esc', async () => {
        await mount();
        await tap('Altro');
        await tap('Abilità');
        const trigger = [...host.querySelectorAll<HTMLButtonElement>('.skill-item button.skill-name')].find(b => b.textContent?.includes('Atletica'))!;
        expect(trigger.tabIndex).toBe(0);
        expect(trigger.querySelector('.skill-dice-btn')).toBeNull();
        trigger.focus();
        expect(document.activeElement).toBe(trigger);
        // happy-dom does not synthesize the native click on Enter.
        await act(async () => trigger.click());
        await settleSheetPanels();
        expect(find('.skill-actions-modal')).toBeTruthy();
        await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
        expect(find('.skill-actions-modal')).toBeNull();
        expect(dice.rolls).toHaveLength(0);
    });

    it('in inglese localizza istruzioni e annullamento dell’iniziativa manuale', async () => {
        localStorage.setItem('pf2e-language', 'en');
        await mount();
        await tap('More');
        await tap('Skills');
        await click('.initiative-manual-icon-btn');
        expect(find('.selection-modal p')?.textContent).toContain('physical die');
        await tap('Cancel');
        expect(find('.selection-modal')).toBeNull();
    });

    it('Talenti apre il dettaglio della scheda fuori dal pannello con Modifica', async () => {
        await mount();
        await tap('Altro');
        await tap('Talenti');
        await click('.feats-panel .feat-item');
        expect(find('.phone-sheet > .modal-overlay .detail-modal')?.textContent).toContain('Modifica');
        await click('.detail-modal .modal-close');
        expect(find('.detail-modal')).toBeNull();
    });

    it('offre Forma e Compagni al druido che ne dispone', async () => {
        await mount('?tel=nuova', true, migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/O3S1-druido-forma-L12.json', 'utf8'))));
        await tap('Altro');
        await tap('Forma');
        expect(find('.battle-form-title')?.textContent).toBe('Forma da battaglia');
        await tap('Altro');
        await tap('Compagni');
        expect(find('.pets-panel h3')?.textContent).toBe('Famigli & Compagni');
    });

    it('Classica conserva il DOM iniziale e i due blocchi distinti di Difesa', async () => {
        // Il riferimento del confronto è la scheda classica al primo montaggio.
        localStorage.setItem(key, 'attuale');
        await mount();
        const original = find('.mobile-character-sheet')!.innerHTML;
        await tap('Menu');
        await tap('Nuova');
        await tap('Menu');
        await tap('Classica');
        // React genera nuovi id per tab e pannello a ogni montaggio.
        const normalize = (html: string) => html.replace(/:r[0-9a-v]+:/g, ':id:');
        expect(normalize(find('.mobile-character-sheet')!.innerHTML)).toBe(normalize(original));
        const checkTab = () => {
            const tab = find('[role="tab"][aria-selected="true"]')!;
            const panel = find('[role="tabpanel"]')!;
            expect(tab.id).toBeTruthy();
            expect(panel.id).toBeTruthy();
            expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
            expect(tab.getAttribute('aria-controls')).toBe(panel.id);
        };
        checkTab();
        await tap('Creazione');
        checkTab();
        expect(find('.mobile-build-choice input')).toHaveProperty('value', stregone().name);
        expect(find('.mobile-pending-choices')?.textContent).toContain('13 scelte da fare');
        await tap('Equipaggiamento');
        checkTab();
        expect(find('.mobile-inventory-order summary')).toBeTruthy();
        await tap('Incantesimi');
        checkTab();
        expect(host.textContent).toContain('Ripristina tutti gli slot incantesimo');
        await tap('Difesa');
        checkTab();
        expect(find('.optional-ticks.compact')?.textContent).toContain('Magia del Sangue');
        expect(find('.situational-roll')?.textContent).toContain('Tutti i tiri salvezza');
        expect(host.textContent?.match(/Modificatori opzionali per un tiro/g)).toHaveLength(2);
        await tap('Attacco');
        expect(find('.remove-weapon-btn')).toBeTruthy();
        await tap('Azioni');
        expect(find('.actions-search')).toBeTruthy();
        expect(find('.actions-panel button[aria-expanded]')).toBeNull();
    });

    it.each([true, false])('Outwit compete con lo scudo di acciaio alzato (%s)', async raised => {
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        const pg = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!,
            name: 'Ranger', classSpecializationId: 'edge_outwit', activeToggles: ['self:effect:hunt-prey'],
            equippedShield: shield.id, shieldState: { raised, currentHp: 20 } } as Character);
        await mount('', true, pg);
        const ac = () => Number(find('.phone-ac strong')!.textContent);
        const before = ac();
        const mod = getOptionalRollModifiers(pg, 'ac').find(m => m.source === 'Outwit')!;
        expect(mod.bonus).toBe(1);
        act(() => setArmedModifier(mod, true));
        expect(ac()).toBe(before + (raised ? 0 : 1));
    });

    it.each(['runa', 'senza', 'forma', 'abp'])('Tempra contro veleno con Mutageno Sanguigno e %s', async mode => {
        const armor = getArmor().find(a => a.name === 'Breastplate')!;
        const pg = stregone();
        if (mode === 'abp') {
            pg.level = 14;
            pg.variantRules = { ...pg.variantRules, automaticBonusProgression: true };
        }
        pg.equipment.push({ id: armor.id, name: armor.name, bulk: 2, instanceId: 'bp',
            runes: { potencyRune: 2, resilientRune: mode === 'senza' ? 0 : 2 } } as Character['equipment'][number]);
        pg.activeEffects = [createActiveEffect(getEffectByName('Sanguine Mutagen (Lesser)')!, 'sangue')];
        if (mode === 'forma') pg.activeEffects.push(createActiveEffect(getEffectByName('Body of Air')!, 'aria', { rank: 14 }));
        const worn = recalculateCharacter(equipArmorFromInventory(pg, armor, 'bp'));
        await mount('', true, worn);
        const mod = getOptionalRollModifiers(worn, 'fortitude').find(m => m.source === 'Sanguine Mutagen (Lesser)')!;
        expect(mod.bonus).toBe(2);
        const base = Number(find('.phone-checks strong')!.textContent);
        act(() => setArmedModifier(mod, true));
        await click('.phone-checks button');
        expect(dice.rolls[0].formula).toBe('1d20+' + (base + (mode === 'senza' || mode === 'forma' ? 1 : 0)));
    });

    it('Stato presenta un solo gruppo per Magia del Sangue con CA e salvezze alternative', async () => {
        await mount('?tel=nuova');
        await tap('Stato');
        expect(host.textContent?.match(/Modificatori opzionali per un tiro/g)).toHaveLength(1);
        const rows = [...host.querySelectorAll('.situational-roll label')];
        const tick = async (target: string) => {
            const matches = rows.filter(row => row.textContent?.includes(target));
            expect(matches, target).toHaveLength(1);
            await act(async () => { matches[0].querySelector('input')!.click(); });
        };
        expect(host.querySelectorAll('.situational-roll legend')).toHaveLength(1);
        expect(find('.situational-roll legend')?.textContent).toContain('Magia del Sangue');
        await tick('CA');
        expect(find('.phone-ac')?.textContent).toContain('21');
        await tap('Tempra+11');
        expect(dice.rolls[0].formula).toBe('1d20+11');
        await tick('Tutti i tiri salvezza');
        expect.soft(find('.phone-ac strong')?.textContent).toBe('20');
        await tap('Riflessi+10');
        const roll = dice.rolls.find(r => r.label.includes('Riflessi'))!;
        expect(roll.formula).toBe('1d20+11');
        const label = 'Tiro salvezza: Riflessi (+1 Magia del Sangue — Difesa Imperiosa (TS))';
        expect.soft(roll.label).toBe(label);
        expect.soft(localizedRollLabel(roll, k => italian[k as keyof typeof italian], 'it')).toBe(label);
        await tick('Tutti i tiri salvezza');
        await tick('CA');
        expect(find('.phone-ac')?.textContent).toContain('21');
        await tap('Riflessi+10');
        expect(dice.rolls.some(r => r.formula === '1d20+10' && r.label === 'Tiro salvezza: Riflessi')).toBe(true);
    });

    it.each(['it', 'en'])('Well-Versed esplicita il tipo e tutti i tratti (%s)', async language => {
        localStorage.setItem('pf2e-language', language);
        const pg = stregone();
        pg.feats.push({ featId: language === 'it' ? 'well-versed' : 'iX5HEqRImhKzfPR2', level: 1, source: 'class' });
        await mount('', true, pg);
        await click('.phone-dock button:nth-last-child(2)');
        const note = language === 'it' ? 'di circostanza contro effetti con i tratti uditivo, illusione, linguistico, sonoro o visivo'
            : 'circumstance bonus against effects with the auditory, illusion, linguistic, sonic, or visual traits';
        expect([...host.querySelectorAll('.mobile-save-features p')].filter(el => el.textContent?.includes(note))).toHaveLength(3);
    });

    it('Stato mette condizioni, aggiunta e bonus prima delle situazioni e della difesa', async () => {
        await mount('?tel=nuova', true, { ...stregone(), conditions: [{ id: 'frightened', value: 1 }] });
        await tap('Stato');
        const order = [...host.querySelectorAll('.mobile-tab-defense :is(.phone-tools, .active-effects-list, .situational-panel, .defense-panel)')];
        expect(order.map(el => el.classList[0])).toEqual(['active-effects-list', 'phone-tools', 'situational-panel', 'defense-panel']);
        expect(find('.mobile-tab-defense')?.lastElementChild?.classList.contains('defense-panel')).toBe(true);
    });

    it('Azioni apre e richiude ricerca, costi e categorie indicando i filtri rimasti attivi', async () => {
        await mount('?tel=nuova');
        await tap('Azioni');
        const toggle = '.actions-panel button[aria-expanded]';
        expect(find(toggle)?.getAttribute('aria-expanded')).toBe('false');
        expect(find('.actions-search')).toBeNull();
        expect(find('.action-card')).toBeTruthy();
        await click(toggle);
        expect(find('.actions-search input')).toBeTruthy();
        expect(host.querySelectorAll('.actions-filters')).toHaveLength(2);
        const names = () => [...host.querySelectorAll('.action-card .action-name')].map(el => el.textContent);
        const original = names();
        expect(original).toContain('Demoralizzare');
        const basic = () => {
            expect(names()).toContain('Avanzare');
            expect(names()).not.toContain('Demoralizzare');
        };
        await tap('Base');
        basic();
        await click(toggle);
        basic();
        expect(find(toggle)?.textContent).toContain('Filtri (1)');
        expect(find('.actions-filters')).toBeNull();
        await click(toggle);
        expect(host.querySelectorAll('.actions-filters .active')[1]?.textContent).toBe('Base');
        const search = async (value: string) => {
            const input = host.querySelector<HTMLInputElement>('.actions-search input')!;
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
        };
        await click('.actions-filters button:nth-of-type(2)');
        expect(names()).not.toContain('Aiutare');
        await search('Avanzare');
        const filtered = names();
        basic();
        expect(filtered).not.toContain('Colpire');
        await click(toggle);
        expect(find(toggle)?.textContent).toContain('Filtri (3)');
        expect(names()).toEqual(filtered);
        await click(toggle);
        await search('');
        await click('.actions-filters button');
        await click('.actions-filters + .actions-filters button');
        expect(names()).toEqual(original);
        expect(find(toggle)?.textContent).toBe('Filtri');
    });

    it('Colpi offre i comandi sul Bastone solo in Modifica e mantiene presa e attacco', async () => {
        await mount('?tel=nuova');
        const edits = '.weapon-title-section :is(.weapon-options-btn, .remove-weapon-btn, .stow-weapon-btn)';
        expect(find(edits)).toBeNull();
        expect(find('.two-hand-toggle')).toBeTruthy();
        await tap('Modifica');
        expect(host.querySelectorAll(edits)).toHaveLength(5);
        const arrows = '.weapon-title-section button[aria-label^="Sposta "]';
        expect(host.querySelectorAll(arrows + ':disabled')).toHaveLength(2);
        expect(find('.main-attack')).toBeTruthy();
        await click('.weapons-panel button[aria-pressed="true"]');
        expect(find(edits)).toBeNull();
        await click('.two-hand-toggle');
        expect(find('.two-hand-toggle')?.classList.contains('active')).toBe(true);
    });

    it('Colpi distingue le frecce utilizzabili ai due estremi', async () => {
        const pg = stregone();
        pg.equipment.push({ ...pg.equipment[0], instanceId: 'secondo', customization: { customName: 'Riserva' } });
        await mount('', true, pg);
        await tap('Modifica');
        const arrows = host.querySelectorAll<HTMLButtonElement>('.weapon-title-section button[aria-label^="Sposta "]');
        expect([...arrows].map(b => b.disabled)).toEqual([true, false, false, true]);
        const css = readFileSync('src/components/mobile-nuova/phone-sheet.css', 'utf8');
        expect(css).toMatch(/\.weapon-title-section > button:enabled\s*\{\s*opacity: 1/);
        expect(css).not.toMatch(/\.weapon-title-section > button\s*\{\s*opacity: 1/);
    });

    it('Altro apre il piano di creazione, compresi livelli futuri, e torna ai Colpi', async () => {
        await mount('?tel=nuova');
        await tap('Altro');
        await tap('Creazione e livelli');
        expect(find('.mobile-build-choice input')).toHaveProperty('value', stregone().name);
        expect(find('.future-level .mobile-build-choice')).toBeTruthy();
        await tap('Aumenta: Livello');
        expect(find('.mobile-number-controls input')).toHaveProperty('value', '6');
        await tap('Colpi');
        expect(find('.main-attack')).toBeTruthy();
    });

    it('modifica e ripristina i PF massimi di base', async () => {
        await mount('?tel=nuova');
        await click('.phone-hp');
        await tap('Aumenta: PF massimi prima delle condizioni');
        expect(find('.phone-hp')?.textContent).toContain('49/49');
        await tap('Usa i PF massimi calcolati');
        expect(find('.phone-hp')?.textContent).toContain('48/48');
    });

    it('mette in pausa e riprende un bonus senza duplicarne la carta', async () => {
        await mount('?tel=nuova', true, { ...stregone(), buffs: [{ id: 'prova', name: 'Scudo prova', selector: 'ac', type: 'status', bonus: 2 }] });
        await tap('Stato');
        expect(host.textContent?.match(/Scudo prova/g)).toHaveLength(1);
        expect(find('.phone-ac')?.textContent).toContain('22');
        await click('.mobile-buff input');
        expect(find('.phone-ac')?.textContent).toContain('20');
        await click('.mobile-buff input');
        expect(find('.phone-ac')?.textContent).toContain('22');
    });

    it('raggruppa valuta, investiti e riordino senza nascondere ingombro e oggetti', async () => {
        const pg = migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/BP3-ladro-ingannare-oggetti-L5.json', 'utf8')));
        await mount('', true, pg);
        await tap('Altro');
        await tap('Equipaggiamento');
        const tools = find('.phone-gear-tools')!;
        const trigger = '.phone-gear-tools > button[aria-expanded]';
        expect(find(trigger)?.getAttribute('aria-expanded')).toBe('false');
        expect(find(trigger)?.textContent).toContain('Valuta · Riordina');
        expect(find(trigger)?.textContent).toContain('15 mo');
        expect(find(trigger)?.textContent).toContain('Investiti 0 / 10');
        await tap('Chiudi tutto');
        expect(find('.gear-item')).toBeNull();
        await tap('Apri tutto');
        expect(host.querySelectorAll('.gear-item')).toHaveLength(2);
        await click(trigger);
        expect(find(trigger)?.getAttribute('aria-expanded')).toBe('true');
        for (const selector of ['.currency-section', '.mobile-inventory-order']) {
            expect(tools!.querySelector(selector)).toBeTruthy();
            expect(host.querySelectorAll(selector)).toHaveLength(1);
        }
        for (const selector of ['.bulk-tracker', '.gear-item']) {
            expect(find(selector)).toBeTruthy();
            expect(tools!.contains(find(selector))).toBe(false);
        }
        await click('.edit-currency-btn');
        await tap('Aggiungi 1 MO');
        await click(trigger);
        expect(find(trigger)?.getAttribute('aria-expanded')).toBe('false');
        expect(find(trigger)?.textContent).toContain('16 mo');
    });

    it.each(['classica', 'desktop'])('su %s valuta e investiti restano visibili nel pannello', async view => {
        const classic = view === 'classica';
        await mount(classic ? '?tel=attuale' : '', classic);
        if (classic) await tap('Equipaggiamento');
        else await click('[data-testid="tab-gear"]');
        expect(find('.phone-gear-tools')).toBeNull();
        expect(find('.gear-panel > .currency-section')).toBeTruthy();
        expect(find('.gear-panel > .invested-tracker')).toBeTruthy();
        expect(!!find('.mobile-inventory-order summary')).toBe(classic);
    });

    it('riordina anche oggetti non impugnati', async () => {
        const pg = stregone();
        pg.equipment.push({ ...pg.equipment[0], instanceId: 'secondo', wielded: undefined, customization: { customName: 'Riserva' } });
        await mount('?tel=nuova', true, pg);
        await tap('Altro');
        await tap('Equipaggiamento');
        await click('.phone-gear-tools > button[aria-expanded]');
        await click('.mobile-inventory-order summary');
        const first = '.mobile-inventory-order .mobile-stat-row:first-of-type span';
        expect(find(first)?.textContent).toBe('Bastone del Fuoco (Superiore)');
        await click('.mobile-inventory-order button:not(:disabled)');
        expect(find(first)?.textContent).toBe('Riserva');
    });

    it('Profilo espone taglia modificabile e sensi', async () => {
        const ancestry = ancestries.find(a => getAncestrySizeOptions(a.id).length > 1)!;
        await mount('?tel=nuova', true, { ...stregone(), ancestryId: ancestry.id });
        await tap('Altro');
        await tap('Profilo · Note');
        expect(find('.mobile-profile-stats')?.textContent).toContain('Sensi');
        const size = host.querySelector<HTMLSelectElement>('select[aria-label="Taglia"]')!;
        const other = [...size.options].find(option => !option.selected)!.value;
        await act(async () => { size.value = other; size.dispatchEvent(new Event('change', { bubbles: true })); });
        await tap('Altro');
        await tap('Profilo · Note');
        expect(find('select[aria-label="Taglia"]')).toHaveProperty('value', other);
    });

    it('ripristina i soli slot in Magia senza recuperare PF', async () => {
        const pg = stregone();
        pg.spellcasting!.spellSlots[1].used = 1;
        await mount('?tel=nuova', true, pg);
        await click('.phone-hp');
        await tap('−5');
        await click('.hp-modal-close');
        await tap('Magia');
        expect(find('.slot-count')?.textContent).toBe('3/4');
        await tap('Ripristina tutti gli slot incantesimo');
        expect(find('.slot-count')?.textContent).toBe('4/4');
        expect(find('.phone-hp')?.textContent).toContain('43/48');
    });

    it('l’avviso di Altro apre le stesse scelte in sospeso della Creazione', async () => {
        await mount('?tel=nuova');
        expect.soft(getActionNotice()).toBeNull();
        await tap('Altro');
        expect(find('.mobile-pending-choices')?.title).toBe('Apri Creazione e livelli per vedere le scelte da fare');
        await tap('13 scelte da fare');
        expect(find('.mobile-pending-choices')?.title).toBe('Vai alla prima scelta ancora da fare');
        expect(find('.mobile-tab-build .mobile-pending-choices')?.textContent).toContain('13 scelte da fare');
    });

    it('apre un nuovo PG su Creazione e ricorda la sezione per PG separatamente dalla classica', async () => {
        const pg = createEmptyCharacter();
        const old = JSON.stringify([[stregone().id, 'defense']]);
        localStorage.setItem(MOBILE_SHEET_TAB_STORAGE_KEY, old);
        await mount('?tel=nuova', true, pg);
        expect(find('.mobile-tab-build .mobile-abilities')).toBeTruthy();
        await tap('Azioni');
        await act(async () => { root.render(null); });
        await mount();
        expect(find('.mobile-tab-offense')).toBeTruthy();
        await tap('Altro');
        await tap('Equipaggiamento');
        await act(async () => { root.render(null); });
        await mount('', true, pg);
        expect(find('.mobile-tab-actions')).toBeTruthy();
        await act(async () => { root.render(null); });
        await mount();
        expect(find('.mobile-tab-gear')).toBeTruthy();
        expect(localStorage.getItem(MOBILE_SHEET_TAB_STORAGE_KEY)).toBe(old);
    });

    it.each(['classica', 'desktop'])('anche su %s scudo e runa competono con le spunte', async view => {
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        const armor = getArmor().find(a => a.name === 'Breastplate')!;
        const pg = recalculateCharacter(equipArmorFromInventory({
            ...createEmptyCharacter(), name: 'Ranger', classId: getClassIdByName('Ranger')!,
            classSpecializationId: 'edge_outwit', activeToggles: ['self:effect:hunt-prey'],
            equippedShield: shield.id, shieldState: { raised: true, currentHp: 20 },
            equipment: [{ id: armor.id, name: armor.name, bulk: 2, instanceId: 'bp', runes: { potencyRune: 2, resilientRune: 2 } }],
            activeEffects: [createActiveEffect(getEffectByName('Sanguine Mutagen (Lesser)')!, 'sangue')],
        } as Character, armor, 'bp'));
        const classic = view === 'classica';
        await mount(classic ? '?tel=attuale' : '', classic, pg);
        if (classic) await tap('Difesa');
        const ac = () => find(classic ? '.mobile-ac strong' : '.survival-ac .ac-value')!.textContent;
        const before = ac();
        const save = classic ? '.mobile-tab-defense .mobile-stat-row button' : '.survival-saves .save-item';
        const base = find(save)!.querySelector(classic ? 'strong' : '.save-value')!.textContent;
        act(() => {
            setArmedModifier(getOptionalRollModifiers(pg, 'ac').find(m => m.source === 'Outwit')!, true);
            setArmedModifier(getOptionalRollModifiers(pg, 'fortitude').find(m => m.source === 'Sanguine Mutagen (Lesser)')!, true);
        });
        expect(ac()).toBe(before);
        await click(save);
        expect(dice.rolls[0].formula).toBe('1d20' + base);
    });
});
