import { describe, it, expect } from 'vitest';
import { getEffectiveToggles, isLinkedToggle, setSituationToggle } from './situationalToggles';
import { gainPanache } from './swashbucklerPanache';
import { unleashPsyche } from './psychicUnleashPsyche';
import { tickTurnEffects } from './turnEffects';
import { getConditions } from '../data/pf2e-loader';
import type { Character } from '../types/character';

const mk = (extra: Partial<Character> = {}): Character =>
    ({ id: 'c1', level: 5, feats: [], conditions: [], buffs: [], activeToggles: [], ...extra }) as unknown as Character;

describe('class states drive their roll options', () => {
    it('panache from the class modal turns on self:effect:panache and lasts the encounter', () => {
        const c = { ...mk(), ...gainPanache(mk(), 'tumble-through') } as Character;
        expect(getEffectiveToggles(c).has('self:effect:panache')).toBe(true);
        expect(tickTurnEffects(c).swashbucklerPanache?.hasPanache).toBe(true);
    });

    it('"until the end of your next turn" panache ends after one owner turn', () => {
        const c = { ...mk(), ...gainPanache(mk(), 'flashy-dodge', 'end-of-turn') } as Character;
        const after = tickTurnEffects(c);
        expect(after.swashbucklerPanache?.hasPanache).toBe(false);
        expect(getEffectiveToggles(after).has('self:effect:panache')).toBe(false);
    });

    it('Unleash Psyche state turns on self:effect:unleash-psyche', () => {
        expect(getEffectiveToggles(unleashPsyche(mk())).has('self:effect:unleash-psyche')).toBe(true);
    });

    it('the situational panel drives the linked state both ways', () => {
        expect(isLinkedToggle('self:effect:panache')).toBe(true);
        const on = setSituationToggle(mk(), 'self:effect:panache', true);
        expect(on.swashbucklerPanache?.hasPanache).toBe(true);
        expect(on.activeToggles).toEqual([]);
        const off = setSituationToggle(on, 'self:effect:panache', false);
        expect(off.swashbucklerPanache?.hasPanache).toBe(false);

        const hunting = setSituationToggle(mk(), 'self:effect:hunt-prey', true);
        expect(getEffectiveToggles(hunting).has('self:effect:hunt-prey')).toBe(true);
        expect(getEffectiveToggles(setSituationToggle(hunting, 'self:effect:hunt-prey', false)).has('self:effect:hunt-prey')).toBe(false);
    });

    it('a legacy manual toggle without state can still be switched off', () => {
        const c = mk({ activeToggles: ['self:effect:panache'] });
        const off = setSituationToggle(c, 'self:effect:panache', false);
        expect(getEffectiveToggles(off).has('self:effect:panache')).toBe(false);
    });
});

describe('Change Shape forms (Werecreature)', () => {
    const base = { activeToggles: ['self:effect:other'] } as unknown as Character;
    it('animal and hybrid form exclude each other; other toggles are kept', () => {
        const animal = setSituationToggle(base, 'change-shape:animal', true);
        expect(animal.activeToggles).toEqual(['self:effect:other', 'change-shape:animal']);
        const hybrid = setSituationToggle(animal, 'change-shape:hybrid', true);
        expect(hybrid.activeToggles).toEqual(['self:effect:other', 'change-shape:hybrid']);
        expect(setSituationToggle(hybrid, 'change-shape:hybrid', false).activeToggles).toEqual(['self:effect:other']);
    });
    it('switching an already active toggle on again returns the same character', () => {
        const on = setSituationToggle(base, 'change-shape:animal', true);
        expect(setSituationToggle(on, 'change-shape:animal', true)).toBe(on);
    });
});

describe('spunta self:condition:<slug>: spegnerla toglie anche le concesse (come il pulsante di rimozione)', () => {
    const idOf = (name: string) => getConditions().find(c => c.name === name)!.id;
    it('Privo di sensi acceso e spento: Prono concesso resta come condizione esplicita, il resto sparisce', () => {
        const on = setSituationToggle(mk(), 'self:condition:unconscious', true);
        expect(on.conditions?.map(c => c.id)).toEqual([idOf('Unconscious')]);
        const off = setSituationToggle(on, 'self:condition:unconscious', false);
        expect(off.conditions?.map(c => c.id)).toEqual([idOf('Prone')]);
    });
    it('una condizione senza concesse (Spaventato) si toglie e basta, le altre restano', () => {
        const c = mk({ conditions: [{ id: idOf('Frightened'), value: 2 }, { id: idOf('Clumsy'), value: 1 }] });
        const off = setSituationToggle(c, 'self:condition:frightened', false);
        expect(off.conditions?.map(x => x.id)).toEqual([idOf('Clumsy')]);
    });
});

describe('codice morto tolto', () => {
    it('rogueSneakAttack non esporta più getDamageAbilityForThief (la Des del Ladro sta in usesThiefDexDamage di pf2e-math)', async () => {
        const mod = await import('./rogueSneakAttack');
        expect('getDamageAbilityForThief' in mod).toBe(false);
    });
});
