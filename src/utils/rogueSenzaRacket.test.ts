import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getCharacterRacket, hasSneakAttack, isRogue, getSneakAttackDamageString } from './rogueRacket';
import {
    getActiveDebilitations,
    getAvailableDebilitations,
    getDebilitatingStrikeModifiers,
    getMasterStrikeDC,
    hasDebilitatingStrike,
} from './rogueDebilitations';

/**
 * QA di ricontrollo N-4: Colpo Debilitante, Attacco Furtivo e Colpo Maestro sono privilegi del Ladro che non dipendono dal racket.
 * Un Ladro che non ha ancora scelto il racket li vede comunque (nessun racket di default: `getCharacterRacket` resta null).
 */
const rogueSenzaRacket = (level: number, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Rogue')!, ...extra,
});

const guerrieroLadro = (level: number, racket?: string): Character => {
    const c = createEmptyCharacter();
    return {
        ...c, level, classId: getClassIdByName('Fighter')!,
        secondaryClassId: getClassIdByName('Rogue')!,
        ...(racket ? { secondaryClassSpecializationId: racket } : {}),
        variantRules: { ...c.variantRules, dualClass: true },
    };
};

describe('Ladro senza racket scelto (prima classe)', () => {
    it('è un Ladro, senza racket (nessun racket di default)', () => {
        const c = rogueSenzaRacket(9);
        expect(isRogue(c)).toBe(true);
        expect(getCharacterRacket(c)).toBeNull();
    });

    it('Colpo Debilitante dal 9°: debilitazioni di base disponibili e scelte valide', () => {
        expect(hasDebilitatingStrike(rogueSenzaRacket(8))).toBe(false);
        const c = rogueSenzaRacket(9, { rogueDebilitations: ['enfeebled'] });
        expect(hasDebilitatingStrike(c)).toBe(true);
        expect(getAvailableDebilitations(c).map(d => d.id)).toEqual(['enfeebled', 'speed-penalty']);
        expect(getActiveDebilitations(c).map(d => d.id)).toEqual(['enfeebled']);
        expect(getDebilitatingStrikeModifiers(c).map(m => m.id)).toEqual(['rogue:debilitating-strike:enfeebled']);
    });

    it('Colpo Maestro dal 19° senza racket', () => {
        expect(getMasterStrikeDC(rogueSenzaRacket(18))).toBeUndefined();
        expect(getMasterStrikeDC(rogueSenzaRacket(19))).toBeGreaterThan(0);
    });

    it('Attacco Furtivo c\'è comunque', () => {
        const c = rogueSenzaRacket(5);
        expect(hasSneakAttack(c)).toBe(true);
        expect(getSneakAttackDamageString(c)).toBe('2d6');
    });
});

describe('Ladro senza racket scelto (seconda classe, Classe Doppia)', () => {
    it('Guerriero + Ladro 9° senza racket: Colpo Debilitante disponibile, nessun racket', () => {
        const c = { ...guerrieroLadro(9), rogueDebilitations: ['enfeebled'] } as Character;
        expect(isRogue(c)).toBe(true);
        expect(getCharacterRacket(c)).toBeNull();
        expect(hasDebilitatingStrike(c)).toBe(true);
        expect(getDebilitatingStrikeModifiers(c).map(m => m.id)).toEqual(['rogue:debilitating-strike:enfeebled']);
        expect(getMasterStrikeDC(guerrieroLadro(19))).toBeGreaterThan(0);
    });

    it('con la Classe Doppia spenta il Ladro non c\'è', () => {
        const c = guerrieroLadro(9);
        const spenta = { ...c, variantRules: { ...c.variantRules, dualClass: false } } as Character;
        expect(isRogue(spenta)).toBe(false);
        expect(hasDebilitatingStrike(spenta)).toBe(false);
    });

    it('con il racket scelto resta come prima', () => {
        const c = guerrieroLadro(9, 'racket_thief');
        expect(isRogue(c)).toBe(true);
        expect(getCharacterRacket(c)?.id).toBe('racket_thief');
        expect(hasDebilitatingStrike(c)).toBe(true);
    });
});
