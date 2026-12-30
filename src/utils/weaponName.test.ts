import { describe, expect, it } from 'vitest';
import { getEnhancedWeaponName, getEquippedWeaponDisplayName } from './weaponName';
import { findFormerName } from '../data/formerItalianNames';

describe('weapon material names', () => {
    it('mostra anche la qualità standard e trova gli otto nomi italiani precedenti', () => {
        expect.soft(getEnhancedWeaponName('Pugnale', undefined, { material: 'silver', materialGrade: 'standard' }, { language: 'it' }))
            .toBe('Pugnale (Argento di qualità standard)');
        for (const [name, old] of [
            ['Alloy Orb (Exquisite High-Grade)', 'Sfera in Lega (Squisita Alta Qualità)'],
            ['Alloy Orb (Exquisite Standard-Grade)', 'Sfera in Lega (Squisita Qualità Standard)'],
            ['Alloy Orb (High-Grade)', 'Sfera in Lega (Alta Qualità)'],
            ['Alloy Orb (Low-Grade)', 'Sfera in Lega (Bassa Qualità)'],
            ['Alloy Orb (Standard-Grade)', 'Sfera in Lega (Qualità Standard)'],
            ['Elven Chain (High-Grade)', 'Cotta di Maglia Elfica (Alta Qualità)'],
            ['Elven Chain (Standard-Grade)', 'Cotta di Maglia Elfica (Qualità Standard)'],
            ['Waffle Iron (High-grade Mithral)', 'Ferro da Cialde (Mitral di Alta Qualità)'],
        ]) expect.soft(findFormerName('equipment', { name }, old)).toBe(old);
    });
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
        })).toBe("Pugnale (Argentalba di qualità alta)");
        expect(getEquippedWeaponDisplayName({
            id: 'test', name: 'Dagger', bulk: 0.1,
            customization: { material: 'silver', materialGrade: 'high', customName: 'Starlight' },
        }, 'Dagger')).toBe('Starlight');
    });
});
