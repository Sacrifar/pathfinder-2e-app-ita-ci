import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { classes } from '../../data';
import { getArmor } from '../../data/pf2e-loader';
import { equipArmorFromInventory } from '../../utils/defenseEquip';
import { equipAndInvestArmor } from './InvestToggleLogic';

// B26: «Equipaggia armatura» da Difesa lasciava l'armatura investibile (tratto invested) non investita, e le regole che chiedono
// l'investitura (Colpo «Corna» delle Piastre Empie) non partivano.

const champion = classes.find(c => c.name === 'Champion')!;
const base = (equipment: EquippedItem[]): Character =>
    ({ ...createEmptyCharacter(), classId: champion.id, level: 10, equipment } as Character);
const entryOf = (name: string, instanceId = 'a1'): { entry: EquippedItem; data: ReturnType<typeof getArmor>[number] } => {
    const data = getArmor().find(a => a.name === name)!;
    return { data, entry: { id: data.id, instanceId, name: data.name, bulk: 1 } as EquippedItem };
};
// la funzione che chiamano i gestori «Equipaggia armatura» di DefensePanel (equipaggia, acquista) e GearPanel (equipaggia, scambia)
const equip = (c: Character, data: { id: string; acBonus: number; dexCap: number }, key: string) => equipAndInvestArmor(c, data, key);

describe('B26: equipaggiare un\'armatura investibile la investe', () => {
    it('Piastre Sacrileghe (tratto invested): dopo l\'equipaggiamento è investita', () => {
        const { entry, data } = entryOf('Unholy Plate');
        expect(data.traits.map(t => t.toLowerCase())).toContain('invested');
        const plain = equipArmorFromInventory(base([entry]), data, 'a1');
        expect(plain.equipment[0].invested).toBeFalsy(); // senza il fix restava così
        const { character, limit } = equip(base([entry]), data, 'a1');
        expect(limit).toBeUndefined();
        expect(character.equippedArmor).toBe(data.id);
        expect(character.equipment[0].invested).toBe(true);
    });

    it('un\'armatura comune (nessun tratto invested) resta com\'è', () => {
        const { entry, data } = entryOf('Breastplate');
        const { character } = equip(base([entry]), data, 'a1');
        expect(character.equipment[0].invested).toBeFalsy();
    });

    it('al limite di investitura l\'armatura è indossata ma non investita, e il limite è segnalato', () => {
        const { entry, data } = entryOf('Unholy Plate');
        const full: EquippedItem[] = Array.from({ length: 10 }, (_, i) =>
            ({ id: 'ring', instanceId: `r${i}`, name: 'Ring', bulk: 0, invested: true } as EquippedItem));
        const { character, limit } = equip(base([entry, ...full]), data, 'a1');
        expect(limit).toBe(10);
        expect(character.equippedArmor).toBe(data.id);
        expect(character.equipment.find(e => e.instanceId === 'a1')!.invested).toBeFalsy();
    });

    it('già investita: nessun cambiamento', () => {
        const { entry, data } = entryOf('Unholy Plate');
        const { character } = equip(base([{ ...entry, invested: true }]), data, 'a1');
        expect(character.equipment[0].invested).toBe(true);
    });
});
