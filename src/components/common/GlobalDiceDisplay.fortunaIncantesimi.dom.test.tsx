// @vitest-environment happy-dom
/**
 * «Tira due volte» sugli attacchi con incantesimo e con impulso, nel percorso reale (finestra dei dadi, hook, store delle spunte, spegnimento dell'effetto):
 * Sure Strike armato su un attacco con incantesimo: 2d20, tiene il migliore, poi l'effetto si spegne; Ill Omen «Critical Failure» (automatico) su un impulso:
 * ogni attacco tira due volte e prende il peggiore, l'effetto resta; fortuna + sfortuna si annullano; un incantesimo con tiro salvezza (senza tiro per colpire)
 * non cambia. Il 3D non parte in happy-dom: Math.random alterna 1 e 20 (primo dado 1, secondo 20).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { useSpentEffects } from '../../hooks/useSpentEffects';
import { createEmptyCharacter, type Character } from '../../types';
import type { ImpulseRollData, SpellRollData } from '../../types/dice';
import { getClassIdByName } from '../../data/classMetadata';
import { getEffectByName } from '../../data/effectLibrary';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';
import { filterOptionalModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { listOptionalRollModifiers, staticDegreeRulesFor, type OptionalRollModifier } from '../../utils/situationalEffects';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
let current: Character;
const updates = vi.fn<(c: Character) => void>();
const Probe = () => { api = useDiceRoller(); return null; };
const Spent = () => { useSpentEffects(current, updates); return null; };

const withEffect = (name: string, pick?: Record<string, string>): Character => {
    const def = getEffectByName(name)!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10,
        activeEffects: [createActiveEffect(def, `inst-${name}`, { rank: defaultEffectRank(def), choices: { ...defaultEffectChoices(def), ...(pick ?? {}) } })],
    } as Character);
};
const tickOf = (c: Character, selector: string): OptionalRollModifier => filterOptionalModifiers(listOptionalRollModifiers(c), [selector]).find(m => m.rollTwice)!;

const spell = (c: Character, over: Partial<SpellRollData> = {}): SpellRollData => ({
    spellId: 's1', spellName: 'Ray of Frost', rank: 1, damage: '2d6 cold', spellAttack: 7, spellDC: 17, castTime: '2', requiresAttackRoll: true,
    optionalModifiers: filterOptionalModifiers(listOptionalRollModifiers(c), ['spell-attack']),
    degreeStatics: staticDegreeRulesFor(c, 'spell-attack'),
    // I pannelli passano lo scope della finestra (Inno di Coraggio): le spunte di fortuna non hanno scope e il tiro le consuma lo stesso
    scopeKey: 'spell:ray-of-frost',
    ...over,
});
const impulse = (c: Character, over: Partial<ImpulseRollData> = {}): ImpulseRollData => ({
    impulseType: 'attack', impulseName: 'Elemental Blast', element: 'fire', attackBonus: 9, damage: '2d6', isAgile: false, isMelee: false, isTwoActions: false,
    optionalModifiers: filterOptionalModifiers(listOptionalRollModifiers(c), ['impulse-attack']),
    degreeStatics: staticDegreeRulesFor(c, 'impulse-attack'),
    scopeKey: 'impulse:blast:fire:1',
    ...over,
});
const buttonByTitle = (start: string) => Array.from(container.querySelectorAll('button')).find(b => (b.getAttribute('title') ?? '').startsWith(start)) as HTMLButtonElement;
const last = () => api.rolls[api.rolls.length - 1];
const press = async (title: string) => { await act(async () => { buttonByTitle(title).click(); }); };

let calls = 0;
beforeEach(async () => {
    localStorage.setItem('pf2e-language', 'en');
    calls = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => (calls++ % 2 === 0 ? 0 : 0.95)); // 1, 20, 1, 20...
    updates.mockClear();
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});
const mount = async (c: Character) => {
    current = c;
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><Spent /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};

describe('Sure Strike armato su un attacco con incantesimo', () => {
    it('due d20, tiene il migliore (20), il totale è col dado tenuto; poi l\'effetto si spegne e l\'attacco dopo è normale', async () => {
        const c = withEffect('Sure Strike');
        await mount(c);
        await act(async () => { api.openDiceBoxWithSpell(spell(c)); });
        const tick = tickOf(c, 'spell-attack');
        await act(async () => { setArmedModifier(tick, true); });
        await press('Spell Attack (1d20');
        expect(last().formula).toBe('2d20+7');
        expect(last().rollTwice).toBe('higher');
        expect(last().rolls[0]).toMatchObject({ results: [20], discarded: [1] });
        expect(last().total).toBe(27);
        expect(last().label).toMatch(/roll twice, take the higher result/);
        // la spunta è consumata e l'effetto (di un solo uso) si spegne
        expect(getArmedModifiers().some(m => m.id === tick.id)).toBe(false);
        expect(updates).toHaveBeenCalledTimes(1);
        expect(updates.mock.calls[0][0].activeEffects ?? []).toEqual([]);
        // il tiro dopo: un solo d20
        await press('Spell Attack (1d20');
        expect(last().formula).toBe('1d20+7');
        expect(last().rollTwice).toBeUndefined();
    });
    it('il tiro del danno dell\'incantesimo non consuma la spunta né spegne l\'effetto (e il danno non cambia)', async () => {
        const c = withEffect('Sure Strike');
        await mount(c);
        await act(async () => { api.openDiceBoxWithSpell(spell(c)); });
        const tick = tickOf(c, 'spell-attack');
        await act(async () => { setArmedModifier(tick, true); });
        await press('Damage Roll: ');
        expect(last().formula).not.toMatch(/2d20/);
        expect(last().rollTwice).toBeUndefined();
        expect(getArmedModifiers().some(m => m.id === tick.id)).toBe(true);
        expect(updates).not.toHaveBeenCalled();
    });
    it('senza la spunta armata il tiro è normale e l\'effetto resta', async () => {
        const c = withEffect('Sure Strike');
        await mount(c);
        await act(async () => { api.openDiceBoxWithSpell(spell(c)); });
        await press('Spell Attack (1d20');
        expect(last().formula).toBe('1d20+7');
        expect(last().rollTwice).toBeUndefined();
        expect(updates).not.toHaveBeenCalled();
    });
});

describe('Sure Strike armato su un attacco con impulso', () => {
    it('due d20, tiene il migliore, poi l\'effetto si spegne', async () => {
        const c = withEffect('Sure Strike');
        await mount(c);
        await act(async () => { api.openDiceBoxWithImpulse(impulse(c)); });
        await act(async () => { setArmedModifier(tickOf(c, 'impulse-attack'), true); });
        await press('Attack (1d20');
        expect(last().formula).toBe('2d20+9');
        expect(last().rollTwice).toBe('higher');
        expect(last().rolls[0]).toMatchObject({ results: [20], discarded: [1] });
        expect(last().total).toBe(29);
        expect(updates).toHaveBeenCalledTimes(1);
        expect(updates.mock.calls[0][0].activeEffects ?? []).toEqual([]);
    });
});

describe('Ill Omen «Critical Failure» (automatico) su un impulso', () => {
    it('ogni attacco con impulso tira due volte e prende il peggiore, con l\'effetto nel titolo; l\'effetto resta acceso', async () => {
        const c = withEffect('Ill Omen', { illOmen: 'critical-failure' });
        await mount(c);
        await act(async () => { api.openDiceBoxWithImpulse(impulse(c)); });
        await press('Attack (1d20');
        expect(last().formula).toBe('2d20+9');
        expect(last().rollTwice).toBe('lower');
        expect(last().rolls[0]).toMatchObject({ results: [1], discarded: [20] });
        expect(last().total).toBe(10);
        expect(last().label).toMatch(/Ill Omen: roll twice, take the lower result/);
        // il secondo attacco (MAP -5) è ancora raddoppiato
        await press('Attack 2 (MAP');
        expect(last().formula).toBe('2d20+4');
        expect(last().rollTwice).toBe('lower');
        expect(updates).not.toHaveBeenCalled();
    });
    it('vale anche per un attacco con incantesimo', async () => {
        const c = withEffect('Ill Omen', { illOmen: 'critical-failure' });
        await mount(c);
        await act(async () => { api.openDiceBoxWithSpell(spell(c)); });
        await press('Spell Attack (1d20');
        expect(last().formula).toBe('2d20+7');
        expect(last().rollTwice).toBe('lower');
        expect(last().rolls[0]).toMatchObject({ results: [1], discarded: [20] });
        // l'effetto che raddoppia da solo è nominato nel titolo (opzione `rollTwiceFrom`, nessun `degreeRoll` sull'incantesimo)
        expect(last().label).toMatch(/Ill Omen: roll twice, take the lower result/);
        expect(last().degreeRoll).toBeUndefined();
    });
});

describe('fortuna e sfortuna insieme sull\'attacco con incantesimo', () => {
    it('una sfortuna automatica (Ill Omen «Critical Failure») e una fortuna armata (Sure Strike) si annullano: tiro normale, l\'etichetta lo dice', async () => {
        const base = withEffect('Ill Omen', { illOmen: 'critical-failure' });
        const sure = withEffect('Sure Strike');
        const c = { ...base, activeEffects: [...(base.activeEffects ?? []), ...(sure.activeEffects ?? [])] } as Character;
        const both = recalculateCharacter(c);
        await mount(both);
        await act(async () => { api.openDiceBoxWithSpell(spell(both)); });
        await act(async () => { setArmedModifier(tickOf(both, 'spell-attack'), true); });
        await press('Spell Attack (1d20');
        expect(last().formula).toBe('1d20+7');
        expect(last().rollTwice).toBeUndefined();
        expect(last().rolls[0].results).toEqual([1]);
        expect(last().label).toMatch(/fortune and misfortune cancel out/);
    });
});

describe('un incantesimo con tiro salvezza (senza tiro per colpire): nessun cambio', () => {
    it('nessun pulsante di attacco, la spunta non è offerta, il danno è quello di prima e l\'effetto resta', async () => {
        const c = withEffect('Sure Strike');
        await mount(c);
        await act(async () => { api.openDiceBoxWithSpell(spell(c, { spellName: 'Fireball', damage: '6d6 fire', spellAttack: 0, requiresAttackRoll: false })); });
        expect(buttonByTitle('Spell Attack')).toBeUndefined();
        expect(container.textContent).not.toMatch(/roll twice/i);
        await press('Damage Roll: ');
        expect(last().formula).toMatch(/^6d6/);
        expect(last().rollTwice).toBeUndefined();
        expect(updates).not.toHaveBeenCalled();
    });
    it('la sfortuna automatica non tocca il danno dell\'incantesimo con tiro per colpire', async () => {
        const c = withEffect('Ill Omen', { illOmen: 'critical-failure' });
        await mount(c);
        await act(async () => { api.openDiceBoxWithSpell(spell(c)); });
        await press('Damage Roll: ');
        expect(last().formula).not.toMatch(/2d20/);
        expect(last().rollTwice).toBeUndefined();
    });
});
