// @vitest-environment happy-dom
/**
 * Tiri di guarigione (seguito di #626): incantesimi e finestra dei dadi veri.
 * - Faro Vitale: quattro guarigioni alternative, una per volta (mai sommate), con il rango del lancio;
 * - le cure scritte solo nel testo risolvono il rango e non prendono bonus ai danni;
 * - Imposizione delle Mani e Tocco del Vuoto hanno la guarigione (6 PF per rango) accanto al danno.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getSpells } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
import { buildSpellRollData } from '../desktop/spells/buildSpellRollData';
import { SpellsPanel } from '../desktop/SpellsPanel';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
type Lang = 'en' | 'it';
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

beforeAll(async () => { await loadContentTranslations(); }, 300_000);
beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
});

const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
const windowButtons = () => Array.from(container.querySelector('.weapon-actions-section')!.querySelectorAll<HTMLButtonElement>('button.damage-btn'))
    .map(b => ({ el: b, text: b.textContent!.trim(), title: b.getAttribute('title') ?? '' }));
const lastRoll = () => api.rolls[api.rolls.length - 1];

const spellOf = (name: string) => getSpells().find(s => s.name === name)!;
const character = (level: number, extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level, ...extra });

const rollData = (c: Character, name: string, language: Lang = 'it', heightenedLevel?: number) => {
    const spell = spellOf(name);
    return buildSpellRollData({
        character: c, spell, heightenedLevel, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(),
        mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 20, spellDC: 30 }, language, t: key => key,
        getName: s => (language === 'it' ? s.nameIt || s.name : s.name), spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    }).spellData;
};

const mount = async (language: Lang, children: React.ReactNode = null) => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe />{children}<GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
const open = async (c: Character, name: string, language: Lang = 'it', heightenedLevel?: number, extra: Partial<ReturnType<typeof rollData>> = {}) => {
    const data = { ...rollData(c, name, language, heightenedLevel), ...extra };
    await mount(language);
    await act(async () => { api.openDiceBoxWithSpell(data); });
};

describe('Faro Vitale: una guarigione alla volta, col rango del lancio', () => {
    it.each([
        [undefined, 4],
        [5, 5],
    ])('lanciato al rango %s: quattro pulsanti, %sd10/d8/d6/d4, mai sommati', async (heightenedLevel, n) => {
        await open(character(9), 'Vital Beacon', 'it', heightenedLevel);
        const buttons = windowButtons();
        expect(buttons.map(b => b.text)).toEqual([`Guarigione 1 (${n}d10)`, `Guarigione 2 (${n}d8)`, `Guarigione 3 (${n}d6)`, `Guarigione 4 (${n}d4)`]);
        for (const [i, die] of [10, 8, 6, 4].entries()) {
            await click(windowButtons()[i].el);
            expect(lastRoll().formula).toBe(`${n}d${die} vitality`);
            expect(lastRoll().label).toContain('Guarigione: Faro Vitale');
            expect(lastRoll().label).toContain(`(${i + 1}/4)`);
        }
        expect(container.textContent).not.toContain('@item');
    });

    it('in inglese: «Healing 1 (4d10)» e registro «Healing: Vital Beacon (1/4)»', async () => {
        await open(character(9), 'Vital Beacon', 'en');
        expect(windowButtons()[0].text).toBe('Healing 1 (4d10)');
        await click(windowButtons()[0].el);
        expect(lastRoll().label).toBe('Healing: Vital Beacon (1/4)');
    });
});

describe('Faro Vitale innato (rango 5 dell’ascendenza): la riga vera del pannello passa il rango alla finestra', () => {
    it('clic sulla riga innata: 5d10, 5d8, 5d6, 5d4', async () => {
        const base = createEmptyCharacter();
        const innate = character(9, {
            spellcasting: {
                ...base.spellcasting!,
                innateSpells: [{ spellId: spellOf('Vital Beacon').id, uses: 1, maxUses: 1, heightenedRank: 5, source: 'Test', sourceType: 'feat', tradition: 'occult' }],
            },
        });
        await mount('it', <SpellsPanel character={innate} onCharacterUpdate={() => undefined} />);
        await click(container.querySelector('.spell-row .spell-row-name')!.closest('.spell-row')!);
        expect(windowButtons().map(b => b.text)).toEqual(['Guarigione 1 (5d10)', 'Guarigione 2 (5d8)', 'Guarigione 3 (5d6)', 'Guarigione 4 (5d4)']);
    });
});

describe('cura fissa con una spunta sulla guarigione', () => {
    it('Imposizione delle Mani, spunta +2 accesa: si tira 44 (e il danno resta 7d6)', async () => {
        await open(character(14), 'Lay on Hands', 'it', undefined, {
            optionalModifiers: [{ id: 'test:heal', name: 'Prova', bonus: 2, bonusType: 'untyped', selectors: ['spell-healing'], conditions: [], source: 'Prova' }],
        });
        await click(container.querySelector('.weapon-actions-section input[type="checkbox"]')!);
        const [damage, healing] = windowButtons();
        expect(damage.title).not.toContain('+2');
        await click(healing.el);
        expect(lastRoll().total).toBe(44);
    });
});

describe('cure scritte solo nel testo: un pulsante «Guarigione» col rango risolto', () => {
    it.each([
        ['Divinity Leech', 17, '6d6', 'Sanguisuga Divina'],
        ["Scrounger's Glee", 5, '2d4', 'Gioia del Rovistatore'],
        ["Scrounger's Glee", 15, '4d4', 'Gioia del Rovistatore'],
        ['Unblinking Flame Aura', 10, '15', 'Aura della Fiamma Vigile'],
        ['Unblinking Flame Aura', 15, '24', 'Aura della Fiamma Vigile'],
    ])('%s al livello %i: %s', async (name, level, formula, nameIt) => {
        await open(character(level), name);
        expect(windowButtons().map(b => b.text)).toEqual(['Guarigione']);
        await click(windowButtons()[0].el);
        expect(lastRoll().formula).toBe(formula);
        expect(lastRoll().label).toBe(`Guarigione: ${nameIt}`);
    });
});

/** Stregone elementale (Furia Elementale) con un buff ai danni: le due fonti che entrerebbero in un tiro di danno. */
const sorcerer = (level: number) => character(level, {
    classId: getClassIdByName('Sorcerer')!,
    classSpecializationId: 'bloodline_elemental',
    sorcererExemplar: 'fire',
    buffs: [{ id: 'b', name: 'Buff', bonus: 3, type: 'status', selector: 'damage' }] as unknown as Character['buffs'],
});

describe('le cure non prendono bonus ai danni', () => {
    it('controllo: Palla di Fuoco riceve il buff e la spunta di Furia Elementale', () => {
        const data = rollData(sorcerer(15), 'Fireball');
        expect(data.damage).toMatch(/\+3/);
        expect((data.optionalModifiers ?? []).map(m => m.id)).toContain('class:elemental-fury');
    });

    it.each(['Vital Beacon', 'Divinity Leech', "Scrounger's Glee", 'Unblinking Flame Aura', 'Soothe'])('%s', name => {
        const data = rollData(sorcerer(15), name);
        expect(data.healingOnly).toBe(true);
        expect(data.damage).not.toMatch(/\+3\b/);
        const added = (data.optionalModifiers ?? []).filter(m => m.selectors.includes('spell-damage') && !m.id.includes('sorcerous-potency'));
        expect(added.map(m => m.id)).toEqual([]);
    });
});

describe('Imposizione delle Mani e Tocco del Vuoto: guarigione accanto al danno', () => {
    it.each([
        ['Lay on Hands', 1, '6 vitality', '1d6', 'Imposizione delle Mani'],
        ['Lay on Hands', 14, '42 vitality', '7d6', 'Imposizione delle Mani'],
        ['Touch of the Void', 14, '42 void', '7d6', 'Tocco del Vuoto'],
    ])('%s al livello %i: cura %s, danno %s', async (name, level, healing, damage, nameIt) => {
        await open(character(level), name);
        const buttons = windowButtons();
        expect(buttons.map(b => b.text)).toEqual(['Danno', 'Guarigione']);
        expect(buttons[0].title).toContain(damage);
        await click(buttons[1].el);
        expect(lastRoll().formula).toBe(healing);
        expect(lastRoll().total).toBe(Number.parseInt(healing, 10));
        expect(lastRoll().label).toBe(`Guarigione: ${nameIt}`);
        await click(windowButtons()[0].el);
        expect(lastRoll().formula).toContain(damage);
        expect(lastRoll().label).toBe(`Tiro del danno: ${nameIt}`);
    });
});
