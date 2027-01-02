/**
 * getEffectiveFeats = talenti attivi (Archetipo Gratuito) + livello della voce <= livello del PG.
 * Regressione sui rilevatori dei *SimpleFeats che prima davano effetto a una voce sopra il livello (sf2-livello-has).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectiveFeats, getActiveFeats } from './featSlotUsage';
import { recalculateCharacter } from './characterRecalculator';
import { calculateWeaponDamage } from './pf2e-math';
import { hasShieldWarfare } from './guardianSimpleFeats';
import { hasPerniciousPoison } from './alchemistSimpleFeats';
import { hasPerniciousPoisonAvailable } from './alchemistPoisons';
import { chosenFeats } from './__fixtures__/chosenFeats';

const feat = (featId: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'class', ...extra });
const hero = (level: number, feats: CharacterFeat[], freeArchetype = false): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});

describe('getEffectiveFeats', () => {
    it('sopra il livello escluso, al livello e sotto incluso; feats intatto', () => {
        const feats = [feat('a', 1), feat('b', 4), feat('c', 6)];
        const c = hero(4, feats);
        expect(getEffectiveFeats(c).map(f => f.featId)).toEqual(['a', 'b']);
        expect(getEffectiveFeats({ ...c, level: 6 }).map(f => f.featId)).toEqual(['a', 'b', 'c']);
        expect(c.feats).toHaveLength(3);
    });

    it('inattivo d\'archetipo escluso (Archetipo Gratuito spento), incluso da acceso; stesso livello', () => {
        const feats = [feat('a', 2), feat('wrestler-dedication', 2, { slotType: 'archetype' })];
        expect(getEffectiveFeats(hero(4, feats, false)).map(f => f.featId)).toEqual(['a']);
        expect(getEffectiveFeats(hero(4, feats, true)).map(f => f.featId)).toEqual(['a', 'wrestler-dedication']);
        // un inattivo sopra il livello resta escluso anche da acceso
        expect(getEffectiveFeats(hero(1, feats, true)).map(f => f.featId)).toEqual([]);
    });

    it('livello della voce mancante: ripiego su 1; livello del PG mancante/0: ripiego su 1', () => {
        const noLevel = { featId: 'a', source: 'class', slotType: 'class' } as unknown as CharacterFeat;
        expect(getEffectiveFeats(hero(3, [noLevel]))).toHaveLength(1);
        expect(getEffectiveFeats({ ...hero(0, [feat('a', 1), feat('b', 2)]) }).map(f => f.featId)).toEqual(['a']);
        expect(getEffectiveFeats({ variantRules: createEmptyCharacter().variantRules })).toEqual([]);
    });

    it('e\' un sottoinsieme di getActiveFeats', () => {
        const c = hero(2, [feat('a', 1), feat('b', 9)]);
        expect(getActiveFeats(c)).toHaveLength(2);
        expect(getEffectiveFeats(c)).toHaveLength(1);
    });
});

describe('rilevatori dei SimpleFeats: voce presa sopra il livello = nessun effetto (builder), al livello = effetto', () => {
    const mk = (cls: string, level: number, feats: CharacterFeat[]): Character =>
        recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats } as Character);
    const bash = { name: 'Shield Bash', damage: '1d4', traits: [], category: 'martial', group: 'shield', hands: '1', range: undefined } as never;

    it('A: Guardiano L4 con Shield Warfare preso a L6 → Shield Bash resta 1d4; a L6 sale a 1d6; la voce resta', () => {
        const low = mk('Guardian', 4, [feat('shield-warfare', 6)]);
        expect(hasShieldWarfare(low)).toBe(false);
        expect(calculateWeaponDamage(low, bash)).toBe('1d4 + 1');
        expect(chosenFeats(low.feats)).toHaveLength(1);
        const at = { ...low, level: 6 };
        expect(hasShieldWarfare(at)).toBe(true);
        expect(calculateWeaponDamage(at, bash)).toBe('1d6 + 1');
        // _id (come salvato dal selettore) = slug
        const byId = mk('Guardian', 4, [feat('ixB3oIqCxKwW0VzG', 6)]);
        expect(hasShieldWarfare(byId)).toBe(false);
        expect(hasShieldWarfare({ ...byId, level: 6 })).toBe(true);
    });

    it('B: Alchimista L4 con Pernicious Poison preso a L6 → non disponibile; a L6 sì', () => {
        const low = mk('Alchemist', 4, [feat('pernicious-poison', 6)]);
        expect(hasPerniciousPoison(low)).toBe(false);
        expect(hasPerniciousPoisonAvailable(low)).toBe(false);
        expect(chosenFeats(low.feats)).toHaveLength(1);
        const at = { ...low, level: 6 };
        expect(hasPerniciousPoison(at)).toBe(true);
        expect(hasPerniciousPoisonAvailable(at)).toBe(true);
    });
});
