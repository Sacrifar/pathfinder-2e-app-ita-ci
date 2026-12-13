import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { clericFavoredWeaponRank } from './weaponFamiliarity';

const mk = (level: number, spec: string, deityId = 'deity-pharasma'): Character =>
    ({ classId: getClassIdByName('Cleric'), level, classSpecializationId: spec, deityId, feats: [] } as unknown as Character);
const dagger = { name: 'Dagger', category: 'simple', traits: [] };
const sword = { name: 'Longsword', category: 'martial', traits: [] };

describe('arma preferita del Chierico', () => {
    it('Cloistered: addestrato, esperto a 11', () => {
        expect(clericFavoredWeaponRank(mk(1, 'doctrine_cloistered_cleric'), dagger)).toBe(1);
        expect(clericFavoredWeaponRank(mk(11, 'doctrine_cloistered_cleric'), dagger)).toBe(2);
    });
    it('Warpriest: esperto a 7, maestro a 19', () => {
        expect(clericFavoredWeaponRank(mk(7, 'doctrine_warpriest'), dagger)).toBe(2);
        expect(clericFavoredWeaponRank(mk(19, 'doctrine_warpriest'), dagger)).toBe(3);
    });
    it('0 per armi diverse dalla preferita o senza divinita', () => {
        expect(clericFavoredWeaponRank(mk(19, 'doctrine_warpriest'), sword)).toBe(0);
        expect(clericFavoredWeaponRank(mk(19, 'doctrine_warpriest', ''), dagger)).toBe(0);
    });
});
