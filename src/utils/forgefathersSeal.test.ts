/**
 * Sigillo del Padre delle Forge, mentre si indossa l'armatura incisa (GM Core): «you gain fire resistance 40. You ignore the
 * armor's check penalty and Speed penalty (if any); if the armor is light or medium, increase its item bonus to AC by 1».
 */
import { describe, expect, it } from 'vitest';
import { getAncestries, getArmor } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { calculateACWithABP } from './pf2e-math';

const wearing = (name: string, seal: boolean, level = 20): Character => {
    const armor = getArmor().find(a => a.name === name)!;
    const entry = { id: armor.id, instanceId: 'i-armor', name, bulk: armor.bulk, runes: { potencyRune: 2, propertyRunes: seal ? ['forgefathersSeal'] : [] } } as unknown as EquippedItem;
    const empty = createEmptyCharacter();
    return recalculateCharacter({
        // senza stirpe la Velocità non si ricalcola
        ...empty, level, ancestryId: getAncestries().find(a => a.name === 'Human')!.id, equipment: [entry], equippedArmor: armor.id, equippedArmorInstanceId: 'i-armor',
        armorClass: { ...empty.armorClass, acBonus: armor.acBonus, dexCap: armor.dexCap },
    } as Character);
};

const penalties = (c: Character) => {
    const p = getEffectiveArmorPenalties(c, getArmor().find(a => a.id === c.equippedArmor));
    return [p.checkPenalty, p.speedPenalty, p.baseCheckPenalty];
};

describe('Sigillo del Padre delle Forge', () => {
    // Forza 10: senza il sigillo entrambe le armature costano penalità alle prove e alla Velocità
    it.each([['Breastplate', 1], ['Full Plate', 0]] as const)('%s: niente penalità, CA +%i, Velocità piena', (name, ac) => {
        const plain = wearing(name, false);
        const sealed = wearing(name, true);
        expect(penalties(plain)[0]).toBeLessThan(0);
        expect(penalties(sealed).map(Math.abs)).toEqual([0, 0, 0]); // il modulo scrive «-0» per ogni armatura senza penalità
        expect(calculateACWithABP(sealed) - calculateACWithABP(plain)).toBe(ac);
        expect(sealed.speed.land).toBe(25);
        expect(plain.speed.land).toBeLessThan(25);
    });

    it('un secondo ricalcolo non somma di nuovo e togliendo il sigillo tutto torna', () => {
        const sealed = wearing('Breastplate', true);
        expect(calculateACWithABP(recalculateCharacter(sealed))).toBe(calculateACWithABP(sealed));
        const removed = recalculateCharacter({ ...sealed, equipment: [{ ...sealed.equipment[0], runes: { potencyRune: 2, propertyRunes: [] } } as unknown as EquippedItem] });
        expect(calculateACWithABP(removed)).toBe(calculateACWithABP(wearing('Breastplate', false)));
    });
});
