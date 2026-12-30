import { foundrySlug } from './foundrySlug';

// Weapon Proficiency saved weapon:<slug> with apostrophes treated as separators.
export function weaponChoiceSlug(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Match from the Strike to the requested type only. Never resolve a
 * requested specific weapon to its base or to another specific weapon. */
export function weaponTypeIds(weapon: { name?: string; baseItem?: string }): string[] {
    const name = weapon.name ?? '';
    const ids = [weaponChoiceSlug(name)];
    if (/['’]/.test(name)) ids.push(foundrySlug(name));
    const base = weapon.baseItem?.toLowerCase();
    if (base && !ids.includes(base)) ids.push(base);
    return ids;
}

export function matchesFavoredWeapon(weapon: { name?: string; baseItem?: string; category?: string }, ids: readonly string[]): boolean {
    return (weapon.category?.toLowerCase() === 'unarmed' && ids.includes('fist'))
        || weaponTypeIds(weapon).some(id => !!id && ids.includes(id));
}
