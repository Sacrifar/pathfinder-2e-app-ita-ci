// @vitest-environment happy-dom
/** N35 (Player Core pp. 407-409): dove si sceglie il tipo di un danno non ci sono categorie, tratti o la precisione; dove si sceglie il tipo
 *  di una resistenza non manca nessun tipo. Un valore salvato con una voce non più offerta resta scelto nella sua tendina. */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { it as itDict } from '../../i18n/it';
import { classes } from '../../data';
import { createEmptyCharacter, type Character } from '../../types';
import { monsterNumberFields, monsterTextFields, type GMMonster } from '../../data/gmMonsters';
import type { CustomEffect } from '../../types/customPack';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getEffectKindDef } from './CustomEffectEditor';
import { GMMonsterEditor } from './GMMonsterEditor';
import { DefensePanel } from './DefensePanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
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

const render = (node: ReactElement) => act(async () => { root.render(node); });
const italian = () => vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => itDict[key] ?? key, language: 'it' })) as never);
const values = (select: HTMLSelectElement) => [...select.options].map(o => o.value);
const choose = (select: HTMLSelectElement, value: string) => act(async () => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
});

describe('editor degli effetti personalizzati', () => {
    const typeSelect = () => [...container.querySelectorAll('select')].find(s => values(s).includes('bludgeoning'))!;
    const show = async (effect: CustomEffect, onChange: (e: CustomEffect) => void = () => undefined) => {
        italian();
        const { Fields } = getEffectKindDef(effect.kind)!;
        await render(<Fields effect={effect} onChange={onChange} t={key => itDict[key] ?? key} />);
    };
    const extra = (damageType: string) => ({ kind: 'extra-damage', diceNumber: 1, die: 6, damageType }) as CustomEffect;

    it('il danno extra non offre «tutti» e «fisico», e offre la precisione (PC p. 409)', async () => {
        await show(extra('fire'));
        const offered = values(typeSelect());
        for (const type of ['all', 'physical']) expect(offered).not.toContain(type);
        expect(offered).toEqual(expect.arrayContaining(['bludgeoning', 'bleed', 'sonic', 'force', 'vitality', 'void', 'spirit', 'untyped', 'precision']));
    });

    it.each(['resistance', 'weakness'] as const)('%s tiene «tutti», «fisico» e «precisione»', async kind => {
        await show({ kind, damageType: 'fire', value: 5 } as CustomEffect);
        expect(values(typeSelect())).toEqual(expect.arrayContaining(['all', 'physical', 'precision', 'bleed']));
    });

    it.each(['all', 'physical'])('un danno extra salvato «%s» resta scelto, e si può cambiare', async saved => {
        const changed: CustomEffect[] = [];
        await show(extra(saved), e => changed.push(e));
        expect(typeSelect().value).toBe(saved);
        expect(values(typeSelect()).filter(v => v === saved)).toHaveLength(1);
        await choose(typeSelect(), 'cold');
        expect(changed.at(-1)).toMatchObject({ damageType: 'cold' });
    });
});

describe('editor delle creature del GM', () => {
    const monster = (damage: string) => ({
        id: 'm', size: 'medium', rarity: 'common', actions: [], attacks: [{ name: 'Fauci', bonus: 10, traits: '', damage }],
        ...Object.fromEntries(monsterTextFields.map(key => [key, ''])),
        ...Object.fromEntries(monsterNumberFields.map(key => [key, 0])),
    }) as unknown as GMMonster;
    const typeSelects = () => [...container.querySelectorAll('select')].filter(s => values(s).includes('perforante'));

    it('un attacco offre il danno di precisione, anche come danno secondario (PC p. 409)', async () => {
        italian();
        const changed: GMMonster[] = [];
        await render(<GMMonsterEditor monster={monster('1d8+3 perforante più 1d6 fuoco')} onChange={m => changed.push(m)} />);
        expect(typeSelects()).toHaveLength(2);
        for (const select of typeSelects()) expect(values(select).filter(v => v === 'precisione')).toHaveLength(1);
        await choose(typeSelects()[1], 'precisione');
        expect(changed.at(-1)!.attacks[0].damage).toBe('1d8+3 perforante più 1d6 precisione');
    });

    it('un attacco salvato con la precisione la mostra scelta, e cambiando il resto non la perde', async () => {
        italian();
        const changed: GMMonster[] = [];
        await render(<GMMonsterEditor monster={monster('1d8+3 perforante più 1d6 precisione')} onChange={m => changed.push(m)} />);
        const [primary, secondary] = typeSelects();
        expect(secondary.value).toBe('precisione');
        expect(secondary.selectedOptions[0].textContent).toBe('Precisione');
        await choose(primary, 'tagliente');
        expect(changed.at(-1)!.attacks[0].damage).toBe('1d8+3 tagliente più 1d6 precisione');
    });
});

describe('Difese: «Aggiungi resistenza/immunità»', () => {
    const base = () => recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1 } as Character);
    const button = (text: string) => [...container.querySelectorAll('button')].find(b => b.textContent?.trim() === text)!;
    const open = async (onUpdate: (c: Character) => void) => {
        await render(<LanguageProvider><DiceRollerProvider><DefensePanel character={base()} ac={18} onCharacterUpdate={onUpdate} /></DiceRollerProvider></LanguageProvider>);
        const add = [...container.querySelectorAll('button.header-btn')].find(b => b.parentElement?.querySelector('h4')?.textContent === itDict['defense.resistances']) as HTMLButtonElement;
        await act(async () => { add.click(); });
        return container.querySelector('select#resistance-type') as HTMLSelectElement;
    };

    it.each([
        ['Sonic', 'sonic', 'Sonoro'], ['Force', 'force', 'Forza'], ['Spirit', 'spirit', 'Spirituale'],
        ['Vitality', 'vitality', 'Vitalità'], ['Void', 'void', 'Vuoto'], ['Bleed', 'bleed', 'Sanguinamento'],
    ])('%s si sceglie, ha il nome italiano e si salva come «%s»', async (value, stored, label) => {
        const saved: Character[] = [];
        const select = await open(c => saved.push(c));
        expect([...select.options].find(o => o.value === value)?.textContent).toBe(label);
        await choose(select, value);
        await act(async () => { button(itDict['defense.addImmunity']).click(); });
        expect(saved.at(-1)!.immunities?.map(i => i.type)).toContain(stored);
    });
});
