// @vitest-environment happy-dom
/**
 * QA n264 (riga 47 e fuori lista E): ciò che cura soltanto dice «Guarigione» nella finestra dei dadi, nel registro e nel
 * suggerimento, con incantesimi e impulsi veri, in italiano e in inglese. Guarigione intensificata non ripete la parola.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getSpells } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import fixture from '../../utils/__fixtures__/char-kineticist-L5.json';
import { buildSpellRollData } from '../desktop/spells/buildSpellRollData';
import { ImpulsePanel } from '../desktop/ImpulsePanel';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { renderRollLabel } from '../../utils/rollLabel';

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

const mount = async (language: Lang, children: React.ReactNode = null) => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe />{children}<GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
const windowButtons = () => Array.from(container.querySelector('.weapon-actions-section')!.querySelectorAll<HTMLButtonElement>('button.damage-btn'))
    .map(b => ({ el: b, text: b.textContent!.trim(), title: b.getAttribute('title') ?? '' }));
const lastLabel = () => api.rolls[api.rolls.length - 1].label;

const spellRollData = (name: string, language: Lang, heightenedLevel?: number) => {
    const spell = getSpells().find(s => s.name === name)!;
    const base = createEmptyCharacter();
    return buildSpellRollData({
        character: { ...base, level: 15 }, spell, heightenedLevel, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(),
        mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 20, spellDC: 30 }, language, t: key => key,
        getName: s => (language === 'it' ? s.nameIt || s.name : s.name), spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    }).spellData;
};
const openSpell = async (name: string, language: Lang, heightenedLevel?: number) => {
    const data = spellRollData(name, language, heightenedLevel);
    await mount(language);
    await act(async () => { api.openDiceBoxWithSpell(data); });
};

describe('Guarigione intensificata: la parola non si ripete nel registro', () => {
    it.each([
        ['it', 'Guarigione', 'Guarigione (Rango 8)'],
        ['en', 'Healing', 'Healing: Heal (Rank 8)'],
    ] as const)('%s', async (language, word, label) => {
        await openSpell('Heal', language, 8);
        await click(windowButtons().find(b => b.text === word)!.el);
        expect(lastLabel()).toBe(label);
    });

    it('«Guarigione Animale» è un altro nome e tiene il prefisso', async () => {
        await openSpell('Heal Animal', 'it', 3);
        await click(windowButtons()[0].el);
        expect(lastLabel()).toBe('Guarigione: Guarigione Animale (Rango 3)');
    });
});

// QA n268: l'intestazione del risultato (e la riga che il GM legge nella sua lingua, dalle `labelParts`) segue il tiro fatto
describe('Guarigione (Heal): il risultato dice che tiro è stato, anche per chi lo legge nell’altra lingua', () => {
    const gmReads = (language: Lang) => {
        const dict = (language === 'it' ? itDict : enDict) as Record<string, string>;
        return renderRollLabel(api.rolls[api.rolls.length - 1].labelParts!, key => dict[key] ?? key, language);
    };

    it.each([
        ['it', 'Guarigione', 'Guarigione', 'Healing: Heal', 'Danno', 'Tiro del danno: Guarigione', 'Damage Roll: Heal'],
        ['en', 'Healing', 'Healing: Heal', 'Guarigione', 'Damage', 'Damage Roll: Heal', 'Tiro del danno: Guarigione'],
    ] as const)('%s', async (language, healWord, healed, healedOther, damageWord, damaged, damagedOther) => {
        const other: Lang = language === 'it' ? 'en' : 'it';
        await openSpell('Heal', language);
        const header = () => container.querySelector('.dice-roll-label')!.textContent;

        await click(windowButtons().find(b => b.text === healWord)!.el);
        expect(header()).toBe(healed);
        expect(gmReads(other)).toBe(healedOther);

        await click(windowButtons().find(b => b.text === damageWord)!.el);
        expect(header()).toBe(damaged);
        expect(gmReads(other)).toBe(damagedOther);
    });
});

describe('incantesimo di sola cura (Lenire): finestra, suggerimento e registro', () => {
    it.each([
        ['it', 'Guarigione', 'Guarigione: ', 'Guarigione: Lenire'],
        ['en', 'Healing', 'Healing: ', 'Healing: Soothe'],
    ] as const)('%s', async (language, word, prefix, label) => {
        await openSpell('Soothe', language);
        const buttons = windowButtons();
        expect(buttons.map(b => b.text)).toEqual([word]);
        expect(buttons[0].title.startsWith(`${prefix}1d10+4`), buttons[0].title).toBe(true);
        await click(buttons[0].el);
        expect(lastLabel()).toBe(label);
        // il tiro è lo stesso di prima: cambia solo la parola
        expect(api.rolls[api.rolls.length - 1].formula).toBe('1d10+4 untyped');
    });

    it('un incantesimo di danno resta «Danno»', async () => {
        await openSpell('Fireball', 'it');
        expect(windowButtons().map(b => b.text)).toEqual(['Danno']);
        await click(windowButtons()[0].el);
        expect(lastLabel()).toBe('Tiro del danno: Palla di Fuoco');
    });
});

describe('impulso di sola cura (Balsamo dell’Oceano): carta, dettaglio e registro', () => {
    const kineticist = (): Character => {
        const base = migrateCharacter(fixture as unknown as Character);
        return recalculateCharacter({
            ...base,
            feats: [...base.feats, { featId: "ocean's-balm", level: 1, source: 'class' } as unknown as Character['feats'][number]],
        } as Character);
    };
    const card = (name: string) => Array.from(container.querySelectorAll('.impulse-card'))
        .find(c => c.querySelector('.impulse-name')?.textContent?.trim() === name)!;

    it.each([
        ['it', "Balsamo dell'Oceano", 'Guarigione', 'Guarigione: '],
        ['en', "Ocean's Balm", 'Healing', 'Healing: '],
    ] as const)('%s', async (language, name, word, prefix) => {
        await mount(language, <ImpulsePanel character={kineticist()} onCharacterUpdate={() => undefined} />);
        expect(Array.from(container.querySelectorAll('.impulse-card .impulse-name')).map(n => n.textContent?.trim())).toContain(name);
        const button = card(name).querySelector('button.blast-dice-btn')!;
        expect(button.getAttribute('title')).toBe(word);

        await click(card(name));
        expect(container.querySelector('.impulse-roll-label')!.textContent).toBe(word);

        await click(button);
        const buttons = windowButtons();
        expect(buttons.map(b => b.text)).toEqual([word]);
        await click(buttons[0].el);
        expect(lastLabel()).toBe(`${prefix}${name}`);
    });
});
