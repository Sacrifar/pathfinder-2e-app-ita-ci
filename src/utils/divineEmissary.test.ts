import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFamiliarAbilities } from '../data/pets';
import { recalculateCharacter } from './characterRecalculator';
import { getFamiliarReservations } from './familiarAbilitySlots';
import { computeFamiliarEffects } from './familiarEffects';
import { canToggleAbility, filterAvailableFamiliarAbilities } from './leshyFamiliar';
import { getFamiliarAbilityLimit } from './runesmithFamiliar';

const abilities = ['fam-erudite', 'fam-luminous', 'fam-medic', 'fam-radiant'];
function build(featId: string) {
    return recalculateCharacter({ ...createEmptyCharacter(), level: 10, classId: getClassIdByName('Sorcerer')!,
        feats: [{ featId: 'familiar', source: 'class', level: 2 }, { featId, source: 'class', level: 10 }] } as Character);
}

describe('B2063 · Divine Emissary', () => {
    for (const id of ['divine-emissary', 'PiBXXCeDNQGfQVoJ']) {
        it(id + ' riserva un solo posto, non spendibile come posto libero', () => {
            const c = build(id);
            const limit = getFamiliarAbilityLimit(c);
            expect(limit).toBe(3);
            expect(getFamiliarReservations(c)).toEqual([{ anyOf: abilities, count: 1 }]);
            const full = ['fam-scent', 'fam-speech'];
            expect(canToggleAbility(c, full, 'fam-flier', limit)).toBe(false);
            for (const ability of abilities) {
                expect(canToggleAbility(c, full, ability, limit), ability).toBe(true);
                for (const other of abilities.filter(a => a !== ability)) expect(canToggleAbility(c, [ability], other, limit)).toBe(false);
            }
        });
    }

    it('sospende Radioso al 9° e lo restituisce al 10°, conservando la scelta rimovibile', () => {
        const c = build('divine-emissary');
        const low = recalculateCharacter({ ...c, level: 9 });
        const saved = { selectedAbilities: ['fam-radiant'] };
        expect(getFamiliarAbilityLimit(low)).toBe(2);
        expect(filterAvailableFamiliarAbilities(low, getFamiliarAbilities()).filter(a => abilities.includes(a.id))).toHaveLength(0);
        expect(filterAvailableFamiliarAbilities(low, getFamiliarAbilities(), saved.selectedAbilities).map(a => a.id)).toContain('fam-radiant');
        expect(canToggleAbility(low, [], 'fam-radiant', 2)).toBe(false);
        expect(canToggleAbility(low, saved.selectedAbilities, 'fam-radiant', 2)).toBe(true);
        expect(computeFamiliarEffects(saved, low).resistances).toEqual([]);
        expect(computeFamiliarEffects(saved, recalculateCharacter({ ...low, level: 10 })).resistances).toContainEqual({ type: 'void', value: 5 });
    });

    it('Medico richiede slot di almeno 3° grado', () => {
        const c = { ...build('divine-emissary'), spellcasting: undefined };
        expect(canToggleAbility(c, [], 'fam-medic', 3)).toBe(false);
        expect(filterAvailableFamiliarAbilities(c, getFamiliarAbilities()).map(a => a.id)).not.toContain('fam-medic');
        expect(getFamiliarReservations(c)[0].anyOf).not.toContain('fam-medic');
    });
});
