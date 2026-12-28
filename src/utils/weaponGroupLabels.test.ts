import { describe, it, expect } from 'vitest';
import { getWeapons } from '../data/pf2e-loader';
import { listWeaponGroups, weaponGroupLabel, WEAPON_GROUP_NAMES_IT } from './characterChoices';

describe('weapon group labels', () => {
    it('every weapon group in the data has an Italian label (Bomb -> Bombe)', () => {
        expect(weaponGroupLabel('bomb', 'it')).toBe('Bombe');
        const missing = listWeaponGroups(getWeapons()).filter(g => !WEAPON_GROUP_NAMES_IT[g]);
        expect(missing).toEqual([]);
    });
});
