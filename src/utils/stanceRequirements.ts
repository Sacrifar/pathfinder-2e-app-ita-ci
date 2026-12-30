import type { Character } from '../types';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { getAlteredWornArmor } from './armorAlterations';
import { wieldedWeapons } from './wieldedWeapons';

export function canEnterLibraryStance(c: Character, slug?: string): boolean {
    switch (slug) {
        case 'sky-and-heaven-stance':
        case 'stunt-performer-stance':
        case 'six-pillars-stance': {
            const armor = getAlteredWornArmor(c);
            return !armor || armor.category === 'unarmored';
        }
        // Wielding the shield is required. Being able to raise it only affects the shield benefits.
        case 'paragons-guard':
        case 'cenotaph-stance': return !!c.equippedShield;
        case 'buckler-dance': return getShields().some(s => s.id === c.equippedShield && s.baseItem === 'buckler');
        case 'whirlwind-stance': return wieldedWeapons(c, getWeapons()).some(({ def }) =>
            def && /staff/i.test(def.baseItem || def.name) && def.traits.includes('parry'));
        default: return true;
    }
}
