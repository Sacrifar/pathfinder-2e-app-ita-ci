/**
 * Lotto K2 (D3), revisione #229:
 * - Armor of the Holy Warrior: «your item bonus from the greater resilient rune increases from +2 to +3»: il FlatModifier +1 ai tiri salvezza dell'armatura (senza tipo nel dato)
 *   si somma alla runa (oggetto +2): totale +3, non il solo +2 che darebbe un secondo bonus di oggetto.
 * - Ascetic Tanuki, Deny the Traitor's Rebirth, Waxing Moon Sarangay: il testo dice «circumstance bonus», il dato non ha il tipo: lo scrive l'errata.
 *   Gourd Leshy («increases by 4» la CD per Rubare) non nomina un tipo: resta senza tipo.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getArmor, getHeritages } from '../data/pf2e-loader';
import { equipArmorFromInventory } from './defenseEquip';
import { recalculateCharacter } from './characterRecalculator';
import { calculateSavingThrow } from './pf2e-math';
import { getClassIdByName } from '../data/classMetadata';

const worn = (armorName: string): Character => {
    const armor = getArmor().find(a => a.name === armorName)!;
    expect(armor, armorName).toBeDefined();
    const entry = { id: armor.id, instanceId: 'a1', name: armor.name, bulk: 2, worn: true, invested: true, runes: { potencyRune: 2, resilientRune: 2 } } as unknown as Character['equipment'][number];
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, equipment: [entry] } as Character);
    return recalculateCharacter(equipArmorFromInventory(base, armor, 'a1'));
};

describe('Armor of the Holy Warrior: runa resiliente superiore da +2 a +3', () => {
    it('il tiro salvezza mostrato è +1 rispetto alla stessa armatura senza il privilegio', () => {
        // Half Plate con le stesse rune e stessa categoria: la sola differenza è il FlatModifier +1 dell'oggetto
        const plain = worn('Half Plate');
        const holy = worn('Armor of the Holy Warrior');
        for (const s of ['fortitude', 'reflex', 'will'] as const) expect(calculateSavingThrow(holy, s) - calculateSavingThrow(plain, s), s).toBe(1);
    });
});

describe('errata del tipo per le ereditarietà il cui testo dice «circostanza»', () => {
    const flat = (name: string) => (getHeritages().find(h => h.name === name)!.rules ?? []).filter((r: { key?: string }) => r.key === 'FlatModifier') as Array<{ type?: string }>;
    it('Ascetic Tanuki, Deny the Traitor\'s Rebirth, Waxing Moon Sarangay = circostanza', () => {
        for (const n of ['Ascetic Tanuki', "Deny the Traitor's Rebirth", 'Waxing Moon Sarangay']) {
            expect(flat(n).length, n).toBeGreaterThan(0);
            for (const r of flat(n)) expect(r.type, n).toBe('circumstance');
        }
    });
    it('Gourd Leshy resta senza tipo (il testo non ne nomina uno)', () => {
        expect(flat('Gourd Leshy').every(r => r.type === undefined)).toBe(true);
    });
});
