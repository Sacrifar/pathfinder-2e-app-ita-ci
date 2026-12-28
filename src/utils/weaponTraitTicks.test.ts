/**
 * Backstabber (Player Core, tratto delle armi): «When you hit an off-guard creature, this weapon deals 1 precision damage in addition to its normal
 * damage. The precision damage increases to 2 if the weapon is a +3 weapon.» Spunta opzionale sul danno, precisione, condizione «impreparato».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getWeaponTraitTicks } from './weaponTraitTicks';

const c = createEmptyCharacter() as unknown as Character;
const tick = (traits: string[], potency?: number) => getWeaponTraitTicks(c, traits, 1, potency).find(t => t.id === 'trait-backstabber');

describe('Backstabber: spunta sul danno', () => {
    it('+1 di precisione contro un bersaglio impreparato; +2 con un\'arma +3', () => {
        expect(tick(['backstabber'])).toMatchObject({ bonus: 1, bonusType: 'precision', selectors: ['damage'], conditions: ['off-guard'] });
        expect(tick(['backstabber'], 2)!.bonus).toBe(1);
        expect(tick(['backstabber'], 3)!.bonus).toBe(2);
    });

    it('senza il tratto nessuna spunta', () => {
        expect(tick(['agile'])).toBeUndefined();
    });

    it('arma reale con il tratto (Arbalest): la spunta compare tra i modificatori del Colpo con la runa di potenza', () => {
        const arbalest = getWeapons().find(w => w.name === 'Arbalest')!;
        const mods = (potencyRune?: number) => getWeaponOptionalModifiers(c, arbalest, potencyRune ? { potencyRune } : undefined, undefined, 'k').find(m => m.name === 'Backstabber');
        expect(mods()!.bonus).toBe(1);
        expect(mods(3)!.bonus).toBe(2);
    });
});
