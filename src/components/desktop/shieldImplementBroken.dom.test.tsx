// @vitest-environment happy-dom
/**
 * Difetti 4g1, punto 6: lo scudo implemento del Taumaturgo. Class feature Shield (Dark Archive): «If your shield implement would be reduced to
 * 0 Hit Points, it's instead reduced to 1 Hit Point, its circumstance bonus to AC when you Raise a Shield is reduced by 1 (this can't reduce
 * the bonus below 0), and you can't Shield Block with your shield implement until it loses the broken condition.» La scheda lo trattava come
 * uno scudo qualsiasi: 0 PF, pulsante spento e nessun bonus. Per decisione del coordinatore la regola vale finche' lo scudo e' rotto.
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { classes } from '../../data';
import { getShields } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { equipShieldFromInventory, shieldStateWithSavedHp } from '../../utils/defenseEquip';
import { getAC } from '../../utils/sheetStats';
import { calculateConditionPenalties } from '../../utils/conditionModifiers';
import { getArmorClassBreakdown } from '../../utils/armorClassBreakdown';
import { getShieldBlockNotes } from '../../utils/emblazonShield';
import { lowestShieldHp } from '../../utils/shieldStats';
import { resetShieldSalvation } from '../../utils/guardianTaunt';
import { buildPrintPage1 } from '../../utils/printSheet';
import { listOptionalRollModifiers } from '../../utils/situationalEffects';
import { getAllyOffers } from '../../utils/allyOffers';
import { DefensePanel } from './DefensePanel';
import { ShieldOptionsModal } from './ShieldOptionsModal';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeEach(() => { localStorage.setItem('pf2e-language', 'en'); });
afterEach(() => { document.body.innerHTML = ''; localStorage.clear(); });

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const feat = (featId: string, level: number, slotType = 'class') => ({ featId, level, source: 'class', slotType }) as CharacterFeat;
function bearer(cls: string, level: number, extra: Partial<Character> = {}, shieldName = 'Steel Shield'): Character {
    const item = getShields().find(s => s.name === shieldName)!;
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: classId(cls), level,
        equipment: [{ id: item.id, instanceId: 's', name: item.name, bulk: item.bulk, invested: false, worn: false } as EquippedItem], ...extra,
    } as Character);
    return recalculateCharacter(equipShieldFromInventory(base, item, 's'));
}
const IMPLEMENTS = (...ids: string[]) => ({ thaumaturgeImplements: { implements: ids, esotericaPool: 0 } }) as Partial<Character>;
const thaumaturge = (level = 5, shieldName?: string, extra: Partial<Character> = {}) => bearer('Thaumaturge', level, { ...IMPLEMENTS('shield', 'amulet'), ...extra }, shieldName);
const holding = (c: Character, currentHp: number, raised = true) => recalculateCharacter({ ...c, shieldState: { currentHp, raised } });
const acOf = (c: Character) => getAC(c, calculateConditionPenalties([]));
/** Quanto lo scudo alzato aggiunge alla CA: scheda, stampa e finestra della CA */
const gains = (c: Character, currentHp: number) => {
    const up = holding(c, currentHp), down = holding(c, currentHp, false);
    return {
        sheet: acOf(up) - acOf(down),
        print: buildPrintPage1(up, 'en').ac.total - buildPrintPage1(down, 'en').ac.total,
    };
};
const both = (n: number) => ({ sheet: n, print: n });

/** Il pannello Difesa (lo stesso sul telefono), con la scheda ricalcolata a ogni gesto come fa la pagina */
function panel(start: Character) {
    let current = start;
    const el = document.body.appendChild(document.createElement('div'));
    const root = createRoot(el);
    const draw = () => root.render(createElement(LanguageProvider, null, createElement(DiceRollerProvider, null, createElement(DefensePanel, {
        character: current, ac: acOf(current), onCharacterUpdate: (next: Character) => { current = recalculateCharacter(next); draw(); },
    }))));
    act(draw);
    const button = (selector: string) => el.querySelector<HTMLButtonElement>(selector)!;
    return {
        sheet: () => current,
        hit: (times = 1) => { for (let i = 0; i < times; i++) act(() => el.querySelectorAll<HTMLButtonElement>('.hp-btn.damage')[1].click()); },
        hitDisabled: () => [...el.querySelectorAll<HTMLButtonElement>('.hp-btn.damage')].map(b => b.disabled),
        raise: () => act(() => button('.raise-shield-btn').click()),
        raiseButton: () => button('.raise-shield-btn'),
        salvation: () => [...el.querySelectorAll('button')].find(b => b.textContent?.includes('Shield Salvation')),
        repair: () => act(() => button('.hp-btn.repair.full').click()),
        badges: () => [...el.querySelectorAll('.shield-slot-content .status-badge')].map(b => b.textContent),
        text: () => el.querySelector('.shield-slot-content')!.parentElement!.parentElement!.textContent ?? '',
        done: () => act(() => root.unmount()),
    };
}

it.each([
    ['it', 'premi qui invece di sottrarre PF', '1 PF'],
    ['en', 'press here instead of subtracting HP', '1 HP'],
])('Shield Salvation explains the alternative to subtracting shield HP (%s)', (language, instruction, result) => {
    localStorage.setItem('pf2e-language', language);
    const view = panel(bearer('Guardian', 10, { feats: [feat('shield-salvation', 10)] }));
    try {
        view.raise();
        const button = [...document.querySelectorAll('button')].find(b => /Shield Salvation|Salvezza dello Scudo/.test(b.textContent ?? ''));
        expect(button?.textContent?.toLowerCase()).toContain(instruction.toLowerCase());
        expect(button?.textContent).toContain(result);
    } finally { view.done(); }
});

it.each(['Guardian', 'Fighter'])('Shield Salvation in Difesa per %s, una volta per copia anche via Bastion', cls => {
    const feats = cls === 'Guardian' ? [feat('shield-salvation', 10)]
        : [feat('bastion-dedication', 2), feat('4bB3N36DmqllGJNx', 12)];
    const c = bearer(cls, cls === 'Guardian' ? 10 : 12, { feats });
    const shield = getShields().find(s => s.id === c.equippedShield)!;
    const view = panel({ ...c, equipment: [...c.equipment, { ...c.equipment[0], instanceId: 'other' }] });
    try {
        expect(view.salvation()?.disabled ?? true).toBe(true);
        view.raise();
        expect(view.salvation()?.disabled).toBe(false);
        act(() => view.salvation()!.click());
        expect(view.sheet().shieldState).toMatchObject({ currentHp: 1, raised: false });
        expect(view.sheet().guardianTaunt?.shieldSalvationUsed).toBe(true);
        view.repair();
        view.raise();
        expect(view.salvation()?.disabled ?? true).toBe(true);
        const second = panel(holding(equipShieldFromInventory(view.sheet(), shield, 'other'), 20));
        try {
            act(() => second.salvation()!.click());
            expect(second.sheet().shieldState?.currentHp).toBe(1);
            const first = holding(equipShieldFromInventory(second.sheet(), shield, 's'), 20);
            const again = panel(prepareStoredCharacter(JSON.parse(JSON.stringify(first))));
            try {
                expect(again.salvation()?.disabled ?? true).toBe(true);
                again.hit(4);
                expect(again.sheet().shieldState?.currentHp).toBe(0);
            } finally { again.done(); }
            const rested = panel(resetShieldSalvation(first));
            try { expect(rested.salvation()?.disabled).toBe(false); } finally { rested.done(); }
        } finally { second.done(); }
    } finally { view.done(); }
});

describe('scudo implemento rotto: 1 PF, si alza con un punto in meno', () => {
    it('colpito fino in fondo resta a 1 PF; il pulsante per alzarlo è acceso e dice il bonus ridotto', () => {
        const view = panel(thaumaturge());
        const intact = acOf(view.sheet());
        view.hit(5);
        expect(view.sheet().shieldState).toEqual({ currentHp: 1, raised: false });
        expect(view.text()).toContain('1/20');
        expect(view.badges()).toEqual(['Broken']);
        expect(view.hitDisabled()).toEqual([true, true]);
        expect(view.raiseButton().disabled).toBe(false);
        expect(view.raiseButton().title).toContain('+1');
        view.raise();
        expect(view.sheet().shieldState).toEqual({ currentHp: 1, raised: true });
        expect(acOf(view.sheet())).toBe(intact + 1);
        expect(view.raiseButton().textContent).toContain('+1');
        view.raise();
        expect(acOf(view.sheet())).toBe(intact);
        view.done();
    });

    it('alzato, il colpo che lo rompe non lo abbassa', () => {
        const view = panel(holding(thaumaturge(), 12));
        view.hit();
        expect(view.sheet().shieldState).toEqual({ currentHp: 7, raised: true });
        view.done();
    });

    it('per tutto il tempo in cui è rotto, e lo stesso numero ovunque', () => {
        const c = thaumaturge();
        expect([20, 11, 10, 5, 1].map(hp => gains(c, hp))).toEqual([both(2), both(2), both(1), both(1), both(1)]);
        const chain = { id: '', acBonus: 0 } as never;
        expect(getArmorClassBreakdown(holding(c, 1), chain, {}).shieldBonus).toBe(1);
        expect(getArmorClassBreakdown(holding(c, 20), chain, {}).shieldBonus).toBe(2);
    });

    it('riaprendo la scheda resta alzato, rotto e con il suo bonus; scritti 0 PF nelle opzioni restano 1', () => {
        const c = holding(thaumaturge(), 1);
        const opened = prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);
        expect(opened.shieldState).toEqual({ currentHp: 1, raised: true });
        expect(acOf(opened)).toBe(acOf(c));
        expect(shieldStateWithSavedHp(c.shieldState, { currentHP: 0 } as never, lowestShieldHp(c))).toEqual({ currentHp: 1, raised: true });
    });

    it('salvato a 0 PF dalla versione vecchia: pannello, CA e finestra delle opzioni dicono 1 PF e +1; uno scudo qualsiasi resta a 0', () => {
        const options = (c: Character) => {
            const el = document.body.appendChild(document.createElement('div'));
            const root = createRoot(el);
            act(() => root.render(createElement(LanguageProvider, null, createElement(ShieldOptionsModal, {
                character: c, shield: getShields().find(s => s.id === c.equippedShield)!, equippedShield: c.equipment[0], onClose: () => {}, onSave: () => {},
            }))));
            const shown = document.querySelector('.shield-stats-grid .stat-value')!.textContent;
            act(() => root.unmount());
            return shown;
        };
        const old = holding(thaumaturge(), 0);
        const view = panel(old);
        expect(view.text()).toContain('1/20');
        view.done();
        expect(options(old)).toBe('1 / 20');
        expect(gains(thaumaturge(), 0)).toEqual(both(1));
        expect(options(holding(bearer('Fighter', 5), 0))).toBe('0 / 20');
    });

    it('il bonus non scende sotto 0 (Brocchiere +1), e Brocchiere Elegante lo porta a 2 prima della riduzione', () => {
        expect(gains(thaumaturge(5, 'Buckler'), 1)).toEqual(both(0));
        const elegant = bearer('Swashbuckler', 6, { ...IMPLEMENTS('shield'), secondaryClassId: classId('Thaumaturge'), feats: [feat('elegant-buckler', 1)],
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } } as Partial<Character>, 'Buckler');
        expect([gains(elegant, 6), gains(elegant, 1)]).toEqual([both(2), both(1)]);
    });

    it('anche dall\'archetipo con Implement Initiate (slug e _id); la sola Dedizione non dà il beneficio', () => {
        const archetype = (...feats: string[]) => bearer('Fighter', 8, {
            feats: [feat('thaumaturge-dedication', 2, 'archetype'), ...feats.map(id => feat(id, 6, 'archetype'))],
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
            thaumaturgeArchetype: { selectedImplement: 'shield' } as Character['thaumaturgeArchetype'],
        });
        expect(gains(archetype('implement-initiate'), 1)).toEqual(both(1));
        expect(gains(archetype('mrM07U3MyElcLEx4'), 1)).toEqual(both(1));
        expect(gains(archetype(), 1)).toEqual(both(0));
        expect(gains({ ...archetype('implement-initiate'), level: 5 }, 1)).toEqual(both(0));
    });
});

describe('scudo implemento rotto: la Parata resta vietata, il beneficio da adepto segue il bonus', () => {
    it('le note della Parata spariscono come per ogni scudo rotto', () => {
        const c = thaumaturge(5, 'Spellguard Shield');
        const max = c.shieldState!.currentHp;
        expect(getShieldBlockNotes(holding(c, max)).length).toBeGreaterThan(0);
        expect(getShieldBlockNotes(holding(c, 1))).toEqual([]);
    });

    it('adepto (7°): +2 contro la magia da integro, +1 da rotto, niente col Brocchiere rotto', () => {
        const adept = (name?: string) => thaumaturge(7, name, { activeToggles: ['implement-held'], thaumaturgeImplements: { implements: ['shield', 'amulet'], adeptImplements: ['shield'], esotericaPool: 0 } } as Partial<Character>);
        const saves = (c: Character) => listOptionalRollModifiers(c).filter(m => m.bonusType === 'status' && m.bonus > 0
            && m.selectors.some(s => /save|saving-throw|fortitude/.test(s))).map(m => m.bonus);
        expect([20, 10, 1].map(hp => saves(holding(adept(), hp)))).toEqual([[2], [1], [1]]);
        expect(saves(holding(adept(), 1, false))).toEqual([]);
        expect(saves(holding(adept('Buckler'), 1))).toEqual([]);
    });

    it('paragone (17°): agli alleati va lo stesso bonus ridotto, e niente quando è 0', () => {
        const paragon = (name?: string) => thaumaturge(17, name, { thaumaturgeImplements: { implements: ['shield', 'amulet', 'mirror'], adeptImplements: ['shield', 'amulet'], paragonImplement: 'shield', esotericaPool: 0 } } as Partial<Character>);
        const rank = (c: Character) => getAllyOffers(c).find(o => o.key === 'aura:thaumaturge:shield-paragon')?.rank;
        expect([20, 10, 1].map(hp => rank(holding(paragon(), hp)))).toEqual([2, 1, 1]);
        expect(rank(holding(paragon(), 1, false))).toBeUndefined();
        expect(getAllyOffers(holding(paragon('Buckler'), 1)).map(o => o.key)).not.toContain('aura:thaumaturge:shield-paragon');
    });
});

describe('scudo rotto: per gli altri non cambia', () => {
    it.each<[string, () => Character]>([
        ['Taumaturgo con altri implementi', () => bearer('Thaumaturge', 5, IMPLEMENTS('amulet', 'tome'))],
        ['scudo come secondo implemento, sotto il 5°', () => bearer('Thaumaturge', 4, IMPLEMENTS('amulet', 'shield'))],
        ['Guerriero', () => bearer('Fighter', 5)],
        ['Guerriero con gli implementi di una classe lasciata', () => bearer('Fighter', 5, IMPLEMENTS('shield'))],
        ['Taumaturgo con uno Scudo Torre (Ingombro 4)', () => thaumaturge(5, 'Tower Shield')],
    ])('%s: 0 PF, pulsante spento, nessun bonus', (_label, build) => {
        const c = build();
        expect(gains(c, 20)).toEqual(both(2));
        expect(gains(c, 1)).toEqual(both(0));
        const view = panel(c);
        view.raise();
        view.hit(5);
        expect(view.sheet().shieldState).toEqual({ currentHp: 0, raised: false });
        expect(view.raiseButton().disabled).toBe(true);
        expect(view.badges()).toEqual(['Destroyed']);
        view.done();
    });
});
