import { describe, it, expect } from 'vitest';
import { getArmorMaterialOptions, getWeaponShieldMaterialOptions, isMaterialRestrictedForArmor } from './armorMaterialOptions';
import { getArmor } from '../data/pf2e-loader';
import { getAllMaterials } from '../data/weaponMaterials';
import { canonicalMaterialId } from './armorPenalties';

const ids = (group: string | null | undefined, saved?: string) => getArmorMaterialOptions(group, saved).map(m => m.id);

describe('B375 armor material select: duskwood only for wooden armor', () => {
    const chainMail = () => getArmor().find(a => a.name === 'Chain Mail')!;
    const rattan = () => getArmor().find(a => a.name === 'Rattan Armor')!;

    it('chain mail: duskwood and legacy darkwood are not offered, dawnsilver is', () => {
        const options = ids(chainMail().group);
        expect(options).not.toContain('duskwood');
        expect(options).not.toContain('darkwood');
        expect(options).toContain('dawnsilver');
    });
    it('rattan armor (group wood): duskwood is offered', () => {
        expect(rattan().group).toBe('wood');
        expect(ids(rattan().group)).toContain('duskwood');
    });
    it('B418: wooden armor offers duskwood but not the legacy darkwood duplicate; a saved darkwood stays listed and resolves to duskwood', () => {
        expect(ids(rattan().group)).toContain('duskwood');
        expect(ids(rattan().group)).not.toContain('darkwood');
        expect(ids(rattan().group, 'darkwood')).toContain('darkwood');
        expect(ids(chainMail().group, 'darkwood')).toContain('darkwood');
        expect(canonicalMaterialId('darkwood')).toBe('duskwood');
        expect(getAllMaterials().some(m => m.id === 'darkwood')).toBe(true);
    });
    it('CR7: mithral legacy duplicate is hidden like darkwood: dawnsilver offered, a saved mithral stays listed', () => {
        expect(ids(chainMail().group)).toContain('dawnsilver');
        expect(ids(chainMail().group)).not.toContain('mithral');
        expect(ids(chainMail().group, 'mithral')).toContain('mithral');
        expect(canonicalMaterialId('mithral')).toBe('dawnsilver');
        expect(getAllMaterials().some(m => m.id === 'mithral')).toBe(true);
    });
    it('CR7: weapon / shield selects hide darkwood and mithral but keep a saved one', () => {
        const plain = getWeaponShieldMaterialOptions().map(m => m.id);
        expect(plain).toContain('dawnsilver');
        expect(plain).toContain('duskwood');
        expect(plain).not.toContain('mithral');
        expect(plain).not.toContain('darkwood');
        expect(getWeaponShieldMaterialOptions('mithral').map(m => m.id)).toContain('mithral');
        expect(getWeaponShieldMaterialOptions('darkwood').map(m => m.id)).toContain('darkwood');
    });
    it('a character that already has duskwood on non-wooden armor keeps it visible, marked as restricted', () => {
        expect(ids(chainMail().group, 'duskwood')).toContain('duskwood');
        expect(isMaterialRestrictedForArmor('duskwood', chainMail().group)).toBe(true);
        expect(isMaterialRestrictedForArmor('duskwood', rattan().group)).toBe(false);
        expect(isMaterialRestrictedForArmor('dawnsilver', chainMail().group)).toBe(false);
        expect(isMaterialRestrictedForArmor(undefined, chainMail().group)).toBe(false);
    });
});
