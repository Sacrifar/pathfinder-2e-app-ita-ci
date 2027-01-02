/**
 * Arma concessa inattiva (fonte sotto livello) ma ancora `wielded`: i lettori che guardano `character.equipment`
 * devono ignorarla (Clumsy dell'arma Large, presa a due mani, modalita' dell'arma, selettore dell'Inventore).
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { hasLargeWeaponClumsy } from './weaponCustomOptions';
import { getEffectiveConditions } from './conditionModifiers';
import { isWieldingTwoHandedMelee } from './magusHybridStudy';

describe('arma concessa inattiva ancora impugnata', () => {
    it('Clan Pistol Large impugnata, livello sotto il talento: niente Clumsy; livello giusto: Clumsy', () => {
        const feat = getFeats().find(f => f.name === 'Clan Pistol')!;
        const dwarf = ancestries.find(a => a.name === 'Dwarf')!.id;
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5, ancestryId: dwarf,
            feats: [{ featId: feat.id, level: 5, source: 'ancestry', slotType: 'ancestry' }],
        } as Character);
        const pistol = base.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(pistol).toBeTruthy();
        const large = { ...base, equipment: base.equipment.map(e => (e === pistol ? { ...e, wielded: { hands: 1 as const }, customization: { isLarge: true } } : e)) } as Character;

        const live = recalculateCharacter(large);
        expect(live.equipment.find(e => e.name === 'Clan Pistol')?.grantedInactive).toBeFalsy();
        expect(hasLargeWeaponClumsy(live)).toBe(true);
        expect(getEffectiveConditions(live).some(c => c.id === 'clumsy')).toBe(true);

        const low = recalculateCharacter({ ...large, level: 3 });
        const lowPistol = low.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(lowPistol.grantedInactive).toBe(true);
        expect(lowPistol.wielded).toBeTruthy();
        expect(hasLargeWeaponClumsy(low)).toBe(false);
        expect(getEffectiveConditions(low).some(c => c.id === 'clumsy')).toBe(false);
    });

    it('presa a due mani di una mischia inattiva non conta', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword' && !w.range)!;
        const base = createEmptyCharacter() as Character;
        const sword = { id: longsword.id, name: longsword.name, bulk: 1, wielded: { hands: 2 as const } };
        expect(isWieldingTwoHandedMelee({ ...base, equipment: [sword] })).toBe(true);
        expect(isWieldingTwoHandedMelee({ ...base, equipment: [{ ...sword, grantedInactive: true }] })).toBe(false);
    });
});
