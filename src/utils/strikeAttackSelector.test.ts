import { afterEach, describe, it, expect } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { applyArmedModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';
import { getCourageousAnthemModifiers } from './bardComposition';
import { classes, getWeapons } from '../data';
import { createEmptyCharacter, type Buff, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { calculateWeaponAttack } from './pf2e-math';
import { getSpellAttackBuffBonus } from './spellRollModifiers';
import { getImpulseAttackModifier } from './impulseRollModifiers';
import { mapEquipmentSelector, mapFlatModifierSelector } from './recalcModifiers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const buff = (selector: Buff['selector']): Buff => ({ id: `b-${selector}`, name: 'Strike bonus', selector, type: 'status', bonus: 1 });
const base = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 5 } as Character);
const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
const dagger = () => getWeapons().find(w => w.name === 'Dagger')!;

describe('selettore strike-attack (FlatModifier strike-attack-roll)', () => {
    it('strike-attack-roll si mappa su un selettore proprio, non su attack', () => {
        expect(mapEquipmentSelector('strike-attack-roll')).toBe('strike-attack');
        expect(mapFlatModifierSelector('strike-attack-roll')).toBe('strike-attack');
        // gli altri selettori restano com'erano
        expect(mapEquipmentSelector('attack-roll')).toBe('attack');
        expect(mapEquipmentSelector('melee-strike-attack-roll')).toBe('melee-attack');
    });

    it('un buff strike-attack +1 aumenta di 1 il Colpo con un\'arma da mischia e con una a distanza', () => {
        const c = base();
        const withBuff = { ...c, buffs: [buff('strike-attack')] };
        expect(calculateWeaponAttack(withBuff, longsword())[0]).toBe(calculateWeaponAttack(c, longsword())[0] + 1);
        const ranged = getWeapons().find(w => w.name === 'Shortbow')!;
        expect(calculateWeaponAttack(withBuff, ranged)[0]).toBe(calculateWeaponAttack(c, ranged)[0] + 1);
        expect(calculateWeaponAttack(withBuff, dagger())[0]).toBe(calculateWeaponAttack(c, dagger())[0] + 1);
    });

    it('un buff strike-attack non tocca incantesimi né impulsi (Esplosione), mentre un buff attack sì', () => {
        const c = base();
        const strike = [buff('strike-attack')];
        expect(getSpellAttackBuffBonus(strike)).toBe(0);
        expect(getImpulseAttackModifier({ ...c, buffs: strike })).toBe(getImpulseAttackModifier(c));
        expect(getSpellAttackBuffBonus([buff('attack')])).toBe(1);
        expect(getImpulseAttackModifier({ ...c, buffs: [buff('attack')] })).toBe(getImpulseAttackModifier(c) + 1);
    });

    describe('spunta strike-attack (modificatore opzionale, pannello situazionale generale)', () => {
        afterEach(() => clearArmedModifiers());
        const tick: OptionalRollModifier = { id: 'tick:strike', name: 'Finisher', bonus: 1, bonusType: 'status', selectors: ['strike-attack'], conditions: ['x'], source: 'Finisher' };

        it('entra nel tiro del Colpo (corpo a corpo e a distanza)', () => {
            setArmedModifier(tick, true);
            expect(applyArmedModifiers('attack', 10).modifier).toBe(11);
            setArmedModifier(tick, true);
            expect(applyArmedModifiers('ranged-attack', 10).modifier).toBe(11);
        });
        it('non entra nel tiro di un incantesimo né di un impulso e resta armata', () => {
            setArmedModifier(tick, true);
            expect(applyArmedModifiers('spell-attack', 10).modifier).toBe(10);
            expect(applyArmedModifiers('impulse-attack', 10).modifier).toBe(10);
            expect(getArmedModifiers()).toHaveLength(1);
        });
    });

    it('Inno di Coraggio + buff di stato strike-attack +1: il Colpo arriva a +1 in totale, non +2', () => {
        const bard = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 5 } as Character);
        const withBuff = { ...bard, buffs: [buff('strike-attack')] };
        // l'Inno non offre più la spunta di attacco (il +1 di stato è già nel tiro), resta quella dei danni
        expect(getCourageousAnthemModifiers(withBuff).map(m => m.selectors[0])).toEqual(['damage']);
        expect(calculateWeaponAttack(withBuff, longsword())[0]).toBe(calculateWeaponAttack(bard, longsword())[0] + 1);
        // senza il buff l'Inno resta offerto sull'attacco
        expect(getCourageousAnthemModifiers(bard).map(m => m.selectors[0]).sort()).toEqual(['attack', 'damage']);
    });
});
