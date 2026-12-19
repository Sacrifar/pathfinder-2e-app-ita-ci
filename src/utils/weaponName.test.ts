import { describe, expect, it } from 'vitest';
import { getEnhancedWeaponName, getEquippedWeaponDisplayName } from './weaponName';

describe('weapon material names', () => {
    it('uses the imported grade and canonical material name', () => {
        expect(getEquippedWeaponDisplayName({
            id: 'test', name: 'Dagger', bulk: 0.1,
            customization: { material: 'dawnsilver', materialGrade: 'high' },
        }, 'Dagger')).toBe('Dawnsilver (High Grade) Dagger');
    });

    it('supports low grade and keeps standard grade and legacy names compatible', () => {
        expect(getEnhancedWeaponName('Dagger', undefined, { material: 'silver', materialGrade: 'low' })).toBe('Silver (Low Grade) Dagger');
        expect(getEnhancedWeaponName('Dagger', undefined, { material: 'mithral' })).toBe('Mithral Dagger');
        expect(getEnhancedWeaponName('Dagger', undefined, { material: 'siccatiteHot', materialGrade: 'high' })).toBe('Siccatite (Hot) (High Grade) Dagger');
    });

    it('allows explicit grade options to override customization and retains localization/custom names', () => {
        expect(getEnhancedWeaponName('Pugnale', undefined, { material: 'dawnsilver', materialGrade: 'low' }, {
            language: 'it', materialGrade: 'high',
        })).toBe("Pugnale (Argento dell'Alba di grado alto)");
        expect(getEquippedWeaponDisplayName({
            id: 'test', name: 'Dagger', bulk: 0.1,
            customization: { material: 'silver', materialGrade: 'high', customName: 'Starlight' },
        }, 'Dagger')).toBe('Starlight');
    });
});
