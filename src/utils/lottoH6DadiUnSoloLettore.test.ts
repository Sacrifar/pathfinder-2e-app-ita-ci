/**
 * Lotto H6: i dadi d'arma extra di Magnetic Shot hanno UN solo lettore (`ammoExtraDice`, applyLoadedAmmo). Se il filtro delle regole di danno proprio
 * (`isWeaponOwnDamageRule`) venisse allargato a una DamageDice senza dado (come ha fatto un altro lotto), `ammoDamageRules` non deve prenderle: sarebbero dadi contati due volte
 * (3d6 dal Colpo piu' una spunta +2d6).
 */
import { describe, expect, it, vi } from 'vitest';
import type { LoadedGear } from '../data/pf2e-loader';

vi.mock('./weaponOwnRules', async importOriginal => {
    const real = await importOriginal<typeof import('./weaponOwnRules')>();
    // Il filtro allargato: accetta ogni DamageDice sul danno della munizione, anche senza dado
    return { ...real, isWeaponOwnDamageRule: (rule: Record<string, unknown>) => rule.key === 'DamageDice' || real.isWeaponOwnDamageRule(rule) };
});

describe('Magnetic Shot: i dadi extra non diventano anche una spunta del danno', () => {
    const noDie = { key: 'DamageDice', selector: '{item|id}-ranged-damage', diceNumber: 2 };
    const withDie = { key: 'DamageDice', selector: '{item|id}-ranged-damage', diceNumber: 1, dieSize: 'd6', damageType: 'fire' };
    it('anche con il filtro allargato, la regola senza dado resta fuori da ammoDamageRules; quella con il dado resta dentro', async () => {
        const { ammoDamageRules } = await import('./loadedAmmo');
        const gear = { rules: [noDie, withDie] } as unknown as LoadedGear;
        expect(ammoDamageRules(gear)).toEqual([withDie]);
    });
});
