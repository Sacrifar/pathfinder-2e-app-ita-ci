import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { applyDeadlySimplicityDamage, hasDeadlySimplicity } from './clericWeapon';

const mk = (feats: string[], deityId = 'deity-pharasma'): Character =>
    ({ classId: getClassIdByName('Cleric'), level: 5, classSpecializationId: 'doctrine_warpriest', deityId, feats: feats.map(featId => ({ featId, level: 1 })) } as unknown as Character);

describe('Deadly Simplicity', () => {
    it('rileva il talento per slug e _id', () => {
        expect(hasDeadlySimplicity(mk(['deadly-simplicity']))).toBe(true);
        expect(hasDeadlySimplicity(mk(['DfLkIIg2reyYW3a8']))).toBe(true);
        expect(hasDeadlySimplicity(mk([]))).toBe(false);
    });
    it('sale di un passo sul pugnale di Pharasma e porta il pugno a d6', () => {
        const dagger = { name: 'Dagger', category: 'simple', traits: [], damage: '1d4' };
        expect(applyDeadlySimplicityDamage(mk(['deadly-simplicity']), dagger)).toBe('1d6');
        const club = { name: 'Dagger', category: 'simple', traits: [], damage: '1d6' };
        expect(applyDeadlySimplicityDamage(mk(['deadly-simplicity']), club)).toBe('1d8');
    });
    it('non cambia armi non preferite o senza talento', () => {
        const dagger = { name: 'Dagger', category: 'simple', traits: [], damage: '1d4' };
        expect(applyDeadlySimplicityDamage(mk([]), dagger)).toBe('1d4');
        const sword = { name: 'Longsword', category: 'martial', traits: [], damage: '1d8' };
        expect(applyDeadlySimplicityDamage(mk(['deadly-simplicity']), sword)).toBe('1d8');
    });
});
