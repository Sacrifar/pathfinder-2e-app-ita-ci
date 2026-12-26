// @vitest-environment happy-dom
/**
 * Scudo in mano senza PF attuali scritti nella scheda (`shieldState` con il solo `raised`, o con `currentHp: null` da un salvataggio guasto), revisione 4g1,
 * rilievo 2: Difesa, «Opzioni scudo» e CA lo trattano come intero, e salvare dalla finestra non lo rompe. Lo stesso valore guasto nasceva svuotando
 * «PF attuali» nella finestra e salvando: ora i PF restano quelli di prima.
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { getClassIdByName } from '../../data/classMetadata';
import { getShields } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { equipShieldFromInventory, shieldStateWithSavedHp } from '../../utils/defenseEquip';
import { calculateConditionPenalties } from '../../utils/conditionModifiers';
import { getAC } from '../../utils/sheetStats';
import { cannotRaiseHeldShield, isHeldShieldBroken } from '../../utils/shieldStats';
import { DefensePanel } from './DefensePanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeEach(() => { localStorage.setItem('pf2e-language', 'en'); });
afterEach(() => { document.body.innerHTML = ''; localStorage.clear(); });

const acOf = (c: Character) => getAC(c, calculateConditionPenalties([]));
const reopened = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);

function bearer(shieldState: unknown, { cls = 'Fighter', shield = 'Steel Shield', runes = undefined as unknown, extra = {} as Partial<Character> } = {}): Character {
    const item = getShields().find(s => s.name === shield)!;
    const base = recalculateCharacter({
        ...createEmptyCharacter(), id: 'no-hp', classId: getClassIdByName(cls)!, level: 5,
        equipment: [{ id: item.id, instanceId: 's', name: item.name, bulk: item.bulk, invested: false, worn: false, ...(runes ? { runes } : {}) } as EquippedItem], ...extra,
    } as Character);
    return recalculateCharacter({ ...equipShieldFromInventory(base, item, 's'), shieldState } as Character);
}

/** Il pannello Difesa con la sua finestra «Opzioni scudo»; la scheda si ricalcola a ogni gesto, come fa la pagina */
function panel(start: Character) {
    let current = start;
    const el = document.body.appendChild(document.createElement('div'));
    const root = createRoot(el);
    const draw = () => root.render(createElement(LanguageProvider, null, createElement(DiceRollerProvider, null, createElement(DefensePanel, {
        character: current, ac: acOf(current), onCharacterUpdate: (next: Character) => { current = recalculateCharacter(next); draw(); },
    }))));
    act(draw);
    const byText = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('.weapon-options-modal button')].find(b => b.textContent?.includes(text))!;
    return {
        sheet: () => current,
        shown: () => /\d+\/\d+|NaN\/\d+/.exec(el.querySelector('.shield-hp-header')!.textContent ?? '')?.[0],
        hit: () => act(() => el.querySelectorAll<HTMLButtonElement>('.hp-btn.damage')[1].click()),
        options: () => act(() => el.querySelector('.shield-hp-section')!.closest('.equipment-slot')!.querySelector<HTMLButtonElement>('button.options-btn')!.click()),
        window: () => document.querySelector('.shield-stats-grid .stat-value')!.textContent,
        typeHp: (value: string) => act(() => {
            const input = [...document.querySelectorAll<HTMLInputElement>('.weapon-options-modal input[type="number"]')].at(-1)!;
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }),
        save: () => act(() => byText('Save without paying').click()),
        done: () => act(() => root.unmount()),
    };
}

const THAUMATURGE = { cls: 'Thaumaturge', extra: { thaumaturgeImplements: { implements: ['shield', 'amulet'], esotericaPool: 0 } } as Partial<Character> };

describe('scudo in mano senza PF attuali nella scheda: è intero', () => {
    it.each<[string, Parameters<typeof bearer>[1], number]>([
        ['Steel Shield', {}, 20],
        ['Buckler', { shield: 'Buckler' }, 6],
        ['Steel Shield con runa di rinforzo', { runes: { reinforcingRune: 1 } }, 64],
        ['scudo implemento', THAUMATURGE, 20],
    ])('%s: Difesa e «Opzioni scudo» dicono il massimo, anche dopo aver salvato due volte', (_name, options, max) => {
        for (const state of [{ raised: false }, { currentHp: null, raised: false }]) {
            let c = bearer(state, options);
            for (let turn = 0; turn < 2; turn++) {
                const view = panel(c);
                expect(view.shown()).toBe(`${max}/${max}`);
                view.options();
                expect(view.window()).toBe(`${max} / ${max}`);
                view.save();
                expect(view.shown()).toBe(`${max}/${max}`);
                expect(view.sheet().shieldState).toEqual({ currentHp: max, raised: false });
                view.done();
                c = reopened(view.sheet());
                expect(c.shieldState).toEqual({ currentHp: max, raised: false });
            }
        }
    });

    it('salvata con currentHp null: si apre con lo scudo intero, si alza e dà il suo bonus; un colpo toglie dal massimo', () => {
        const saved = bearer({ currentHp: null, raised: false });
        const c = reopened(saved);
        expect(c.shieldState).toEqual({ raised: false });
        for (const sheet of [saved, c]) {
            expect([isHeldShieldBroken(sheet), cannotRaiseHeldShield(sheet)]).toEqual([false, false]);
            expect(acOf({ ...sheet, shieldState: { ...sheet.shieldState!, raised: true } }) - acOf(sheet)).toBe(2);
            const view = panel(sheet);
            view.hit();
            expect(view.shown()).toBe('15/20');
            expect(view.sheet().shieldState).toEqual({ currentHp: 15, raised: false });
            view.done();
        }
    });

    it('un numero salvato resta quello, 0 compreso', () => {
        expect(reopened(bearer({ currentHp: 0, raised: false })).shieldState).toEqual({ currentHp: 0, raised: false });
        expect(isHeldShieldBroken(bearer({ currentHp: 0, raised: false }))).toBe(true);
        expect(reopened(bearer({ currentHp: 13, raised: true })).shieldState).toEqual({ currentHp: 13, raised: true });
    });
});

describe('«PF attuali» svuotato nella finestra', () => {
    it('la finestra mostra ancora i PF di prima e salvare non li cambia; scritto un numero vale quello', () => {
        const view = panel(bearer({ currentHp: 13, raised: false }));
        view.options();
        view.typeHp('');
        expect(view.window()).toBe('13 / 20');
        view.save();
        expect(view.sheet().shieldState).toEqual({ currentHp: 13, raised: false });
        expect(view.sheet().equipment[0].customization).toMatchObject({ currentHP: 13 });
        view.options();
        view.typeHp('');
        view.typeHp('7');
        expect(view.window()).toBe('7 / 20');
        view.save();
        expect(view.sheet().shieldState).toEqual({ currentHp: 7, raised: false });
        view.done();
    });

    it('un valore che non è un numero non entra nello stato dello scudo', () => {
        for (const currentHP of [NaN, null, undefined]) {
            expect(shieldStateWithSavedHp({ currentHp: 13, raised: true }, { currentHP } as never)).toEqual({ currentHp: 13, raised: true });
        }
    });
});
