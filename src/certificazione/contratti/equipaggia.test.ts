import { describe, expect, it } from 'vitest';
import { getArmor } from '../../data';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { getEquippedArmorEntry } from '../../utils/equippedDefense';
import { equipaggia } from './equipaggia';

// «equipaggia» deve scegliere la stessa copia dei pulsanti di Difesa (`BuyAddsCopy.test.tsx` prova quelli)
describe('equipaggia: armatura già nello zaino', () => {
    const corsaletto = getArmor().find(a => a.name === 'Breastplate')!;
    const copia = (instanceId: string, altro: Partial<EquippedItem> = {}) =>
        ({ id: corsaletto.id, name: corsaletto.name, instanceId, bulk: 2, ...altro }) as EquippedItem;
    const pg = (equipment: EquippedItem[], altro: Partial<Character> = {}) =>
        prepareCharacterUpdate({ ...createEmptyCharacter(), equipment, ...altro });
    const indossata = (c: Character) => getEquippedArmorEntry(c)?.instanceId;
    const copie = (c: Character) => c.equipment.filter(e => e.id === corsaletto.id);

    it('tiene la copia indossata anche se nello zaino ce n’è una con rune', () => {
        const prima = pg([copia('rune', { runes: { potencyRune: 1 } }), copia('liscia')],
            { equippedArmor: corsaletto.id, equippedArmorInstanceId: 'liscia' });
        const dopo = equipaggia(prima, 'armatura', 'Breastplate');
        expect(indossata(dopo)).toBe('liscia');
        expect(copie(dopo)).toHaveLength(2);
    });

    it('fra le copie riposte preferisce quella con rune', () => {
        const dopo = equipaggia(pg([copia('liscia'), copia('rune', { runes: { potencyRune: 1 } })]), 'armatura', 'Breastplate');
        expect(indossata(dopo)).toBe('rune');
        expect(copie(dopo)).toHaveLength(2);
    });

    it('con la sola copia concessa e inattiva ne aggiunge una nuova, senza pagare', () => {
        const prima = pg([copia('concessa', { grantedBy: 'feat:x', grantedInactive: true })]);
        const dopo = equipaggia(prima, 'armatura', 'Breastplate');
        expect(copie(dopo)).toHaveLength(2);
        expect(dopo.equippedArmor).toBe(corsaletto.id);
        expect(indossata(dopo)).not.toBe('concessa');
        expect(dopo.currency).toEqual(prima.currency);
    });
});
