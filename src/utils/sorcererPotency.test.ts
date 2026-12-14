import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSorcerousPotencyModifier, getElementalFuryModifier } from './sorcererPotency';
import { applyArmedToFormula, setArmedModifier, clearArmedModifiers, finishCastModifiers, getArmedModifiers } from './optionalRollStore';

const sorc = { classId: getClassIdByName('Sorcerer'), level: 5 } as Character;
const wiz = { classId: getClassIdByName('Wizard'), level: 5 } as Character;

describe('Sorcerous Potency', () => {
    it('offre un bonus di stato pari al rango solo allo Stregone', () => {
        const m = getSorcerousPotencyModifier(sorc, 3);
        expect(m?.bonus).toBe(3);
        expect(m?.bonusType).toBe('status');
        expect(getSorcerousPotencyModifier(wiz, 3)).toBeNull();
        expect(getSorcerousPotencyModifier(sorc, 0)).toBeNull();
    });
    it('si somma alla formula di danno solo se spuntato, poi viene consumato', () => {
        clearArmedModifiers();
        const m = getSorcerousPotencyModifier(sorc, 2)!;
        expect(applyArmedToFormula('spell-damage', '2d6 fire').formula).toBe('2d6 fire');
        setArmedModifier(m, true);
        expect(applyArmedToFormula('spell-damage', '2d6').formula).toBe('2d6+2');
        expect(applyArmedToFormula('spell-damage', '2d6').formula).toBe('2d6');
    });
    it('spuntata per un incantesimo di rango 3 e mai usata: non passa al lancio di un rango 5 (il bonus è il rango del lancio)', () => {
        clearArmedModifiers();
        setArmedModifier(getSorcerousPotencyModifier(sorc, 3)!, true);
        // finestra chiusa senza tirare, poi se ne apre un'altra: fine del lancio
        finishCastModifiers();
        expect(getArmedModifiers()).toHaveLength(0);
        expect(applyArmedToFormula('spell-damage', '5d6').formula).toBe('5d6');
        // la spunta del nuovo lancio porta il rango nuovo
        setArmedModifier(getSorcerousPotencyModifier(sorc, 5)!, true);
        expect(applyArmedToFormula('spell-damage', '5d6').formula).toBe('5d6+5');
    });
});

describe('Elemental Fury', () => {
    const el = (ex?: string) => ({ classId: getClassIdByName('Sorcerer'), level: 5, classSpecializationId: 'bloodline_elemental', sorcererExemplar: ex } as unknown as Character);
    it('1 danno per rango del tipo dell elemento, solo con influenza scelta', () => {
        expect(getElementalFuryModifier(el('fire'), 3)).toMatchObject({ bonus: 3, name: 'Elemental Fury (fire)' });
        expect(getElementalFuryModifier(el('air'), 2)?.name).toContain('slashing');
        expect(getElementalFuryModifier(el(), 2)).toBeNull();
        expect(getElementalFuryModifier(sorc, 2)).toBeNull();
    });
});
