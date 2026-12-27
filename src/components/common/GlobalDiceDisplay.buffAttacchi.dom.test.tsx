// @vitest-environment happy-dom
/**
 * N22 (audit K10-01): la spunta di un buff condizionale «ai tiri per colpire» (selettore `attack`) vale per TUTTI i tiri per colpire (Player Core p. 402:
 * «Spell attack rolls» sono tiri per colpire; gli impulsi anche), come lo stesso buff senza condizione. Percorso vero: costruttori dei dati della finestra,
 * finestra dei dadi, store delle spunte. Il 3D non parte in happy-dom.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types';
import type { Buff } from '../../types/character';
import type { ImpulseRollData, SpellRollData } from '../../types/dice';
import { getSpells } from '../../data';
import { clearArmedModifiers, filterOptionalModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { listOptionalRollModifiers } from '../../utils/situationalEffects';
import { buildBlastRollData } from '../desktop/impulses/buildImpulseRollData';
import { buildSpellRollData } from '../desktop/spells/buildSpellRollData';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const buff = (over: Partial<Buff> = {}): Buff => ({ id: 'n22', name: 'Aid del GM', bonus: 2, type: 'circumstance', selector: 'attack', condition: 'against the marked target', ...over });
const character = (...buffs: Buff[]): Character => ({ ...createEmptyCharacter(), level: 5, buffs } as Character);

const spellWindow = (c: Character): SpellRollData => {
    const spell = getSpells().find(s => s.name === 'Telekinetic Projectile')!;
    return buildSpellRollData({
        character: c, spell, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set<string>(),
        mainStats: { keyAbility: 'int', keyMod: 4, spellAttack: 11, spellDC: 21 }, language: 'en', t: k => k, getName: s => s.name,
        spellRequiresAttackRoll: () => true, bloodragerCastDrained: () => undefined,
    }).spellData;
};
const blastWindow = (c: Character, attackBonus = 12): ImpulseRollData => buildBlastRollData({
    character: c, t: k => k, element: 'fire', isTwoActions: false, isMelee: false, fx: { isAgile: false } as Parameters<typeof buildBlastRollData>[0]['fx'],
    damageType: 'fire', attackBonus, damage: '2d6', consumePowerBonus: 0,
});

const buttons = () => Array.from(container.querySelectorAll<HTMLButtonElement>('.weapon-actions-section .attack-btn'));
const boxes = () => Array.from(container.querySelectorAll<HTMLInputElement>('.weapon-actions-section input[type="checkbox"]'));
const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const last = () => api.rolls[api.rolls.length - 1];

beforeAll(() => { getSpells(); });
beforeEach(() => {
    localStorage.setItem('pf2e-language', 'en');
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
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
const mount = async () => { await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); }); };

describe('buff condizionale «ai tiri per colpire» su incantesimi e impulsi (K10-01)', () => {
    it('incantesimo con tiro per colpire: la finestra offre la spunta e il tiro la somma', async () => {
        await mount();
        await act(async () => { api.openDiceBoxWithSpell(spellWindow(character(buff()))); });
        expect(boxes()).toHaveLength(1);
        await click(boxes()[0]);
        await click(buttons()[0]);
        expect(last().formula).toBe('1d20+13');
        expect(last().label).toContain('Aid del GM');
    });
    it('Esplosione Elementale: la finestra offre la spunta e il tiro la somma', async () => {
        await mount();
        await act(async () => { api.openDiceBoxWithImpulse(blastWindow(character(buff()))); });
        expect(boxes()).toHaveLength(1);
        await click(boxes()[0]);
        await click(buttons()[0]);
        expect(last().formula).toBe('1d20+14');
    });
    it('armata dal pannello situazionale (senza passare dalla finestra) il tiro la applica', async () => {
        const c = character(buff());
        await mount();
        await act(async () => { api.openDiceBoxWithImpulse(blastWindow(c)); });
        await act(async () => { setArmedModifier(listOptionalRollModifiers(c).find(m => m.id === 'buff:n22')!, true); });
        await click(buttons()[0]);
        expect(last().formula).toBe('1d20+14');
    });
    it('impulso: stato +1 già sempre attivo nel bonus e spunta di stato +1 → non si sommano', async () => {
        const c = character(buff({ id: 'on', condition: undefined, type: 'status', bonus: 1 }), buff({ type: 'status', bonus: 1 }));
        await mount();
        await act(async () => { api.openDiceBoxWithImpulse(blastWindow(c, 13)); });
        await click(boxes()[0]);
        await click(buttons()[0]);
        expect(last().formula).toBe('1d20+13');
    });
    it('incantesimo: stato +1 già nel bonus e spunta di stato +1 → non si sommano', async () => {
        const c = character(buff({ id: 'on', condition: undefined, type: 'status', bonus: 1 }), buff({ type: 'status', bonus: 1 }));
        await mount();
        await act(async () => { api.openDiceBoxWithSpell(spellWindow(c)); });
        await click(boxes()[0]);
        await click(buttons()[0]);
        expect(last().formula).toBe('1d20+11');
    });
    it('un buff solo per i Colpi, o solo per i tratti d\'arma, non arriva a incantesimi e impulsi; sui Colpi la spunta resta', () => {
        for (const over of [{ selector: 'strike-attack' as const }, { weaponTraits: ['agile'] }]) {
            const c = character(buff(over));
            expect(spellWindow(c).optionalModifiers).toEqual([]);
            expect(blastWindow(c).optionalModifiers).toEqual([]);
        }
        const ticks = listOptionalRollModifiers(character(buff()));
        for (const selector of ['attack', 'ranged-attack', 'spell-attack', 'impulse-attack']) {
            expect(filterOptionalModifiers(ticks, [selector]).map(m => m.id)).toEqual(['buff:n22']);
        }
        // il danno non è un tiro per colpire
        for (const selector of ['damage', 'spell-damage', 'impulse-damage']) expect(filterOptionalModifiers(ticks, [selector])).toEqual([]);
    });
});
