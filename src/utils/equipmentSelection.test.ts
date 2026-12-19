import { describe, expect, it } from 'vitest';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { SHIELD_PROPERTY_RUNES } from '../data/shieldRunes';
import { ALL_MATERIALS } from '../data/weaponMaterials';
import { selectableEquipmentEntries } from './equipmentSelection';

describe('unsupported equipment selection catalog', () => {
    it('hides 15 unsupported weapon runes, 15 shield properties and 7 materials on new items', () => {
        for (const [entries, count] of [
            [Object.values(PROPERTY_RUNES), 15], [Object.values(SHIELD_PROPERTY_RUNES), 15], [Object.values(ALL_MATERIALS), 7],
        ] as const) {
            const selected = selectableEquipmentEntries([...entries]);
            expect(entries.length - selected.length).toBe(count);
            expect(selected.every(e => !e.unsupported)).toBe(true);
        }
    });

    it('keeps every previously selected entry resolvable and visible, then hides it when removed', () => {
        for (const table of [PROPERTY_RUNES, SHIELD_PROPERTY_RUNES, ALL_MATERIALS]) {
            for (const entry of Object.values(table).filter(e => e.unsupported)) {
                expect(selectableEquipmentEntries(Object.values(table), [entry.id])).toContain(entry);
                expect(table[entry.id]).toBe(entry);
                expect(selectableEquipmentEntries(Object.values(table))).not.toContain(entry);
            }
        }
    });

    it('preserves Remaster alias lookups and offers canonical entries once', () => {
        const selectable = selectableEquipmentEntries(Object.values(PROPERTY_RUNES));
        for (const [old, canonical] of [['disrupting', 'vitalizing'], ['dancing', 'animated'], ['speed', 'quickstrike'], ['spellStoring', 'spellReservoir']]) {
            expect(PROPERTY_RUNES[old]).toBe(PROPERTY_RUNES[canonical]);
            expect(selectable.filter(e => e === PROPERTY_RUNES[old])).toHaveLength(1);
        }
    });
});
