import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getEffectByName, effectNameIt } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { listOptionalRollModifiers } from './situationalEffects';
import { getBuffBonus } from './conditionModifiers';
import { getBlastDamageModifier, getImpulseAttackModifier } from './impulseRollModifiers';
import { applyCharacterSpellDamageBonus, calculateSpellAttackModifier } from './spellRollModifiers';

const kineticist = classes.find(c => c.name === 'Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!;

/** Cinetista di livello 10 con Cos +4 e gli effetti indicati attivi. */
function build(effectNames: string[]): Character {
    const effects = effectNames.map((name, i) => {
        const def = getEffectByName(name);
        if (!def) throw new Error(`effect ${name} missing`);
        return createActiveEffect(def, `inst-${i}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
    });
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist.id, level: 10, ancestryId: human.id,
        abilityScores: { str: 10, dex: 10, con: 18, int: 10, wis: 10, cha: 10 },
        activeEffects: effects,
    } as Character);
}

const blast = (c: Character, isTwoActions: boolean) => getBlastDamageModifier(c, {
    isTwoActions, conMod: 4, consumePower: 0, strDamage: 0, forcefulDamage: 0, usesStrength: false,
});

describe('Inno di Coraggio (effetto della libreria per gli alleati)', () => {
    it('è nella libreria con il nome italiano "Inno di Coraggio"', () => {
        const def = getEffectByName('Courageous Anthem');
        expect(def).toBeDefined();
        expect(effectNameIt(def!)).toBe('Inno di Coraggio');
    });

    it('attacco e danni +1 di stato sempre attivi, nessun TS sempre attivo', () => {
        const c = build(['Courageous Anthem']);
        expect(getBuffBonus(c.buffs, 'attack')).toBe(1);
        expect(getBuffBonus(c.buffs, 'damage')).toBe(1);
        expect(getBuffBonus(c.buffs, 'all-saves')).toBe(0);
    });

    it('TS +1 di stato solo come opzionale "contro paura"', () => {
        const c = build(['Courageous Anthem']);
        const saves = listOptionalRollModifiers(c).filter(m => m.source === 'Courageous Anthem' && m.selectors.includes('all-saves'));
        expect(saves).toHaveLength(1);
        expect(saves[0]).toMatchObject({ bonus: 1, bonusType: 'status', conditions: ['fear'] });
    });

    it('attacco d\'impulso +1', () => {
        expect(getImpulseAttackModifier(build([]))).toBe(0);
        expect(getImpulseAttackModifier(build(['Courageous Anthem']))).toBe(1);
    });

    it('Esplosione a 1 azione: danno +1', () => {
        expect(blast(build([]), false)).toBe(0);
        expect(blast(build(['Courageous Anthem']), false)).toBe(1);
    });

    it('Esplosione a 2 azioni con Cos +4: +4 (lo stato più alto, non +5)', () => {
        expect(blast(build([]), true)).toBe(4);
        expect(blast(build(['Courageous Anthem']), true)).toBe(4);
    });

    it('attacco con incantesimo +1 e danno dell\'incantesimo +1', () => {
        const without = build([]);
        const on = build(['Courageous Anthem']);
        expect(calculateSpellAttackModifier(on, 'con', 10) - calculateSpellAttackModifier(without, 'con', 10)).toBe(1);
        expect(applyCharacterSpellDamageBonus(on, {}, '2d6 fire')).toBe('2d6+1 fire');
        expect(applyCharacterSpellDamageBonus(without, {}, '2d6 fire')).toBe('2d6 fire');
    });

    it('un PG salvato con il vecchio preset "Ispirare coraggio" non si rompe', () => {
        const legacy = [
            { id: 'old-1', name: 'Ispirare coraggio (+1)', bonus: 1, type: 'status', selector: 'attack', duration: 1 },
            { id: 'old-2', name: 'Ispirare Coraggio (+1 danni)', bonus: 1, type: 'status', selector: 'damage', duration: 1 },
        ] as Character['buffs'];
        const stored = migrateCharacter({ ...build([]), buffs: legacy } as Character);
        const c = recalculateCharacter(stored);
        expect(c.buffs?.map(b => b.name)).toEqual(['Ispirare coraggio (+1)', 'Ispirare Coraggio (+1 danni)']);
        expect(getBuffBonus(c.buffs, 'attack')).toBe(1);
        expect(getBuffBonus(c.buffs, 'damage')).toBe(1);
    });

    it('Bardo con anche la voce della libreria attiva: una sola spunta TS contro paura', () => {
        const bard = classes.find(c => c.name === 'Bard')!;
        const def = getEffectByName('Courageous Anthem')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: bard.id, level: 5, ancestryId: human.id,
            activeEffects: [createActiveEffect(def, 'inst-b', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })],
        } as Character);
        const saves = listOptionalRollModifiers(c).filter(m => m.source === 'Courageous Anthem' && m.selectors.includes('all-saves'));
        expect(saves).toHaveLength(1);
        // senza l'effetto resta la spunta del Bardo (una sola)
        const alone = recalculateCharacter({ ...createEmptyCharacter(), classId: bard.id, level: 5, ancestryId: human.id } as Character);
        expect(listOptionalRollModifiers(alone).filter(m => m.source === 'Courageous Anthem' && m.selectors.includes('all-saves'))).toHaveLength(1);
    });

    it('non si somma con Eroismo (stesso tipo, stato): attacco +1, non +2', () => {
        const c = build(['Courageous Anthem', 'Heroism']);
        expect(getBuffBonus(c.buffs, 'attack')).toBe(1);
        expect(calculateSpellAttackModifier(c, 'con', 10) - calculateSpellAttackModifier(build([]), 'con', 10)).toBe(1);
    });
});
