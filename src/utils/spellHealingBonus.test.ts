import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { getSpellHealingBonusModifiers } from './spellHealingBonus';

const cleric = classes.find(c => c.name === 'Cleric')!;
const ch = (extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), classId: cleric.id, level: 5, ...extra } as Character);

describe('bonus alla guarigione (B5)', () => {
    const staff = [...getGear(), ...getWeapons()].find(g => g.name === 'Staff of Healing');

    it('Staff of Healing: +1 a Heal come spunta spell-healing, non a un altro incantesimo', () => {
        expect(staff).toBeDefined();
        const c = ch({ equipment: [{ id: staff!.id, name: staff!.name, bulk: 0, worn: true, invested: true, wielded: { hands: 1 } }] as Character['equipment'] });
        const heal = getSpellHealingBonusModifiers(c, { name: 'Heal' });
        expect(heal).toHaveLength(1);
        expect(heal[0]).toMatchObject({ bonus: 1, bonusType: 'item', selectors: ['spell-healing'] });
        expect(getSpellHealingBonusModifiers(c, { name: 'Harm' })).toEqual([]);
        // incantesimo di sola cura: il tiro è quello dei danni
        expect(getSpellHealingBonusModifiers(c, { name: 'Heal', healingOnly: true })[0].selectors).toEqual(['spell-damage']);
    });

    it('senza oggetti nessuna spunta', () => {
        expect(getSpellHealingBonusModifiers(ch(), { name: 'Heal' })).toEqual([]);
    });
});
