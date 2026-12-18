/**
 * Mantello del Pipistrello (fix-oggetti-altri): «una volta al giorno … ali oppure Forma di Parassita». Accendere le ali spende l'uso
 * della riga del mantello; senza usi non si accendono più. Il Superiore non ha limiti.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear } from '../data/pf2e-loader';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { recalculateCharacter } from './characterRecalculator';
import { activateEffectFromItem, isItemEffectSpent } from './itemEffectUse';
import { getItemGrantedSpellEntries, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from './itemGrantedSpellList';

const wearing = (name: string, invested = true): Character => {
    const found = getGear().find(i => i.name === name)!;
    const item = { id: found.id, instanceId: 'i-cloak', name, bulk: 0, quantity: 1, invested } as EquippedItem;
    return recalculateCharacter({ ...createEmptyCharacter(), level: 17, equipment: [item] } as Character);
};
const wings = () => getEffectByName('Cloak of the Bat')!;
const activate = (c: Character, id = 'w1') => activateEffectFromItem(c, createActiveEffect(wings(), id));
const left = (c: Character) => getItemGrantedSpellEntries(c)[0].castsLeft;
const active = (c: Character) => (c.activeEffects ?? []).length;

describe('ali del Mantello del Pipistrello', () => {
    it("accenderle spende l'uso del giorno, che è lo stesso di Forma di Parassita", () => {
        const on = activate(wearing('Cloak of the Bat'));
        expect([active(on), left(on)]).toEqual([1, 0]);
        expect(isItemEffectSpent(on, wings().id)).toBe(true);
        // senza usi non si accendono una seconda volta
        expect(active(activate(on, 'w2'))).toBe(1);
        expect(left(resetItemGrantedSpellsOnRest(on))).toBe(1);
    });

    it('dopo Forma di Parassita le ali sono già spese', () => {
        const c = wearing('Cloak of the Bat');
        const row = getItemGrantedSpellEntries(c)[0];
        const cast = spendItemGrantedSpell(c, row.castItemKey!, row.spellId);
        expect(isItemEffectSpent(cast, wings().id)).toBe(true);
        expect(active(activate(cast))).toBe(0);
    });

    it('il Mantello Superiore le accende quante volte si vuole', () => {
        const on = activate(activate(wearing('Cloak of the Bat (Greater)')), 'w2');
        expect([active(on), left(on), isItemEffectSpent(on, wings().id)]).toEqual([2, 999, false]);
    });

    it('gli effetti di libreria passano di qui senza perdere la durata in round delle composizioni', () => {
        const on = activateEffectFromItem(createEmptyCharacter(), createActiveEffect(getEffectByName('Courageous Anthem')!, 'c1'));
        expect(on.activeEffects?.map(e => e.roundsRemaining)).toEqual([1]);
    });

    it("senza il mantello investito l'effetto si accende a mano, senza spendere niente", () => {
        const on = activate(wearing('Cloak of the Bat', false));
        expect([active(on), on.equipment[0].grantedSpellCasts]).toEqual([1, undefined]);
        expect(active(activate(createEmptyCharacter()))).toBe(1);
    });
});
