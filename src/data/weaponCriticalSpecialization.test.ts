import { describe, it, expect } from 'vitest';
import { getWeaponCritSpec, WEAPON_CRIT_SPEC } from './weaponCriticalSpecialization';

describe('weapon critical specialization', () => {
    it('has EN and IT text for every group', () => {
        for (const entry of Object.values(WEAPON_CRIT_SPEC)) {
            expect(entry.en.length).toBeGreaterThan(10);
            expect(entry.it.length).toBeGreaterThan(10);
        }
    });
    it('picks the language and ignores unknown groups', () => {
        expect(getWeaponCritSpec('Sword', 'en')).toContain('off-guard');
        expect(getWeaponCritSpec('sword', 'it')).toContain('Impreparato');
        expect(getWeaponCritSpec('firearm', 'en')).toContain('stunned 1');
        expect(getWeaponCritSpec('lasso', 'en')).toBeUndefined();
        expect(getWeaponCritSpec(null, 'en')).toBeUndefined();
    });
});
