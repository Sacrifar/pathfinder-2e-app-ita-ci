import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getCourageousAnthemRollModifiers } from './bardComposition';
import { applyArmedModifiers, applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { getSpellAttackExistingBonuses, getSpellPotencyModifiers, resolveSpellDamage } from './spellRollModifiers';
import type { OptionalRollModifier } from './situationalEffects';

/**
 * Cumulo dei bonus tipizzati sui tiri degli incantesimi (Player Core 1, «Bonuses»: dello stesso tipo conta solo il più alto, la
 * penalità peggiore; tipi diversi si sommano). Un solo punto di riduzione per tiro:
 * - attacco con incantesimo: al tiro, con i bonus già presenti (`getSpellAttackExistingBonuses`);
 * - danni e cura: a monte, nelle spunte (Potenza stregonesca, Inno di Coraggio: `alwaysOnStatus`), perché il bonus di stato
 *   sempre attivo include anche la Psiche scatenata, che non è un buff. Il tiro dei danni NON riceve `existing` (sarebbe una doppia riduzione).
 */
const buff = (selector: string, bonus: number, type = 'status', extra: Record<string, unknown> = {}) => ({ id: `${selector}-${bonus}-${type}`, name: 'x', selector, bonus, type, ...extra }) as unknown as Buff;
const char = (overrides: Partial<Character> = {}, classId?: string): Character => ({ ...createEmptyCharacter(), level: 5, ...(classId ? { classId } : {}), ...overrides }) as Character;
const tick = (id: string, bonus: number, bonusType: string, selector: string): OptionalRollModifier => ({ id, name: id, bonus, bonusType, selectors: [selector], conditions: [], source: id });

describe('attacco con incantesimo: bonus già presenti nel tiro', () => {
    afterEach(() => clearArmedModifiers());

    it('i buff attack e spell-attack (non condizionali, senza filtro d\'arma) contano; le penalità di condizione anche', () => {
        const c = char({
            buffs: [buff('attack', 1), buff('spell-attack', 2, 'circumstance'), buff('spell-attack', 3, 'status', { condition: 'solo di notte' }), buff('attack', 4, 'status', { weaponTraits: ['agile'] }), buff('spell-dc', 5)],
            conditions: [{ id: 'frightened', value: 1 }],
        });
        const existing = getSpellAttackExistingBonuses(c, 'int');
        expect(existing).toContainEqual({ type: 'status', bonus: 1, selector: 'spell-attack' });
        expect(existing).toContainEqual({ type: 'circumstance', bonus: 2, selector: 'spell-attack' });
        expect(existing).toContainEqual({ type: 'status', bonus: -1, selector: 'spell-attack' });
        expect(existing).toHaveLength(3);
    });

    it('una spunta di status +1 con uno status +1 già nel tiro non si somma; +2 aggiunge la differenza; un altro tipo si somma', () => {
        const existing = getSpellAttackExistingBonuses(char({ buffs: [buff('spell-attack', 1)] }), 'int');
        setArmedModifier(tick('vindication', 1, 'status', 'spell-attack'), true);
        expect(applyArmedModifiers('spell-attack', 10, existing, undefined, undefined, false).modifier).toBe(10);
        clearArmedModifiers();
        setArmedModifier(tick('vindication', 2, 'status', 'spell-attack'), true);
        expect(applyArmedModifiers('spell-attack', 10, existing, undefined, undefined, false).modifier).toBe(11);
        clearArmedModifiers();
        setArmedModifier(tick('flank', 1, 'circumstance', 'spell-attack'), true);
        expect(applyArmedModifiers('spell-attack', 10, existing, undefined, undefined, false).modifier).toBe(11);
    });

    it('Spaventato 1 (-1 status) già nel tiro: una spunta di penalità di status -1 non aggiunge nulla, -2 aggiunge -1', () => {
        const existing = getSpellAttackExistingBonuses(char({ conditions: [{ id: 'frightened', value: 1 }] }), 'int');
        setArmedModifier(tick('shaken', -1, 'status', 'spell-attack'), true);
        expect(applyArmedModifiers('spell-attack', 10, existing, undefined, undefined, false).modifier).toBe(10);
        clearArmedModifiers();
        setArmedModifier(tick('shaken', -2, 'status', 'spell-attack'), true);
        expect(applyArmedModifiers('spell-attack', 10, existing, undefined, undefined, false).modifier).toBe(9);
    });

    it('Maldestro non tocca l\'attacco con una caratteristica chiave di Intelligenza (come il calcolo del bonus)', () => {
        expect(getSpellAttackExistingBonuses(char({ conditions: [{ id: 'clumsy', value: 2 }] }), 'int')).toEqual([]);
        expect(getSpellAttackExistingBonuses(char({ conditions: [{ id: 'clumsy', value: 2 }] }), 'dex')).toContainEqual({ type: 'status', bonus: -2, selector: 'spell-attack' });
    });
});

describe('Inno di Coraggio: nessuna doppia riduzione', () => {
    afterEach(() => clearArmedModifiers());
    const bard = (buffs: Buff[] = []) => char({ buffs }, getClassIdByName('Bard')!);

    it('con uno status +1 all\'attacco già attivo l\'Inno non è offerto (la riduzione è a monte); senza è offerto intero (+1)', () => {
        expect(getCourageousAnthemRollModifiers(bard([buff('spell-attack', 1)]), 'spell').some(m => m.selectors[0] === 'spell-attack')).toBe(false);
        const offered = getCourageousAnthemRollModifiers(bard(), 'spell').find(m => m.selectors[0] === 'spell-attack')!;
        expect(offered.bonus).toBe(1);
        setArmedModifier(offered, true);
        expect(applyArmedModifiers('spell-attack', 10, getSpellAttackExistingBonuses(bard(), 'int'), undefined, undefined, false).modifier).toBe(11);
    });

    it('un\'altra spunta di status +1 armata insieme all\'Inno: totale +1 (il più alto), non +2', () => {
        const c = bard();
        setArmedModifier(getCourageousAnthemRollModifiers(c, 'spell').find(m => m.selectors[0] === 'spell-attack')!, true);
        setArmedModifier(tick('vindication', 1, 'status', 'spell-attack'), true);
        expect(applyArmedModifiers('spell-attack', 10, getSpellAttackExistingBonuses(c, 'int'), undefined, undefined, false).modifier).toBe(11);
    });

    it('l\'Inno sul tiro dei danni: ridotto a monte dal bonus di stato ai danni, il tiro dei danni non lo riduce ancora (resta [])', () => {
        // Status +1 ai danni nei buff: l'Inno ai danni non è offerto; con la Psiche scatenata (extraStatus 1) idem
        expect(getCourageousAnthemRollModifiers(bard([buff('damage', 1)]), 'spell').some(m => m.selectors[0] === 'spell-damage')).toBe(false);
        expect(getCourageousAnthemRollModifiers(bard(), 'spell', 1).some(m => m.selectors[0] === 'spell-damage')).toBe(false);
        const offered = getCourageousAnthemRollModifiers(bard(), 'spell').find(m => m.selectors[0] === 'spell-damage')!;
        setArmedModifier(offered, true);
        expect(applyArmedToFormula('spell-damage', '2d6', []).formula).toBe('2d6+1');
    });
});

describe('Potenza stregonesca: nessuna doppia riduzione', () => {
    afterEach(() => clearArmedModifiers());
    const sorcerer = (buffs: Buff[] = []) => char({ buffs }, getClassIdByName('Sorcerer')!);

    it('rango 3 con uno status +1 ai danni già nella formula: la spunta vale +2 (totale 3), non +1 né +3', () => {
        const c = sorcerer([buff('damage', 1)]);
        const resolved = resolveSpellDamage(c, { name: 'Fireball' }, '6d6 fire', 3);
        expect(resolved.damage).toBe('6d6+1 fire');
        expect(resolved.alwaysOnStatus).toBe(1);
        const [potency] = getSpellPotencyModifiers(c, 3, resolved);
        expect(potency.bonus).toBe(2);
        setArmedModifier(potency, true);
        // il tiro dei danni non passa i buff come `existing`: la riduzione è già nella spunta
        expect(applyArmedToFormula('spell-damage', '6d6+1', []).formula).toBe('6d6+1+2');
    });

    it('senza bonus di stato la spunta è intera (rango 3 = +3)', () => {
        const c = sorcerer();
        const resolved = resolveSpellDamage(c, { name: 'Fireball' }, '6d6 fire', 3);
        const [potency] = getSpellPotencyModifiers(c, 3, resolved);
        setArmedModifier(potency, true);
        expect(applyArmedToFormula('spell-damage', '6d6', []).formula).toBe('6d6+3');
    });
});
