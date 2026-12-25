/**
 * FL-14 (seguito): una bomba non ha rune di nessun tipo. Player Core («Alchemical Bombs») e GM Core: «As consumables, bombs can't have runes etched
 * onto them, have talismans attached to them, or benefit from runes granted in other ways (such as from spells or from items that replicate runes
 * from other items)». Potenza, colpo potente e rune di proprietà salvate sulla voce restano (invariante del builder) ma non hanno effetto: né sul
 * bonus per colpire, né sui dadi, né sul danno elementale, né nel nome. La progressione automatica non è una runa e non cambia.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { withoutBombRunes } from './pf2e-math';
import { isMagicalByRunes } from './baseRunes';
import { getEquippedWeaponDisplayName } from './weaponName';
import { getRecomposedItemName } from './inventoryData';

const weapon = (name: string): LoadedWeapon => getWeapons().find(w => w.name === name)!;
const fighter = (level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level } as Character);
const RUNES = { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] };

const line = (c: Character, w: LoadedWeapon, runes?: object) => {
    const entry = { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, ...(runes ? { runes } : {}) } as EquippedItem;
    const withItem = { ...c, equipment: [...c.equipment, entry] };
    const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    return { sheet: getStrikeLine(withItem, item, { language: 'en', t: k => k }), withItem, entry, item };
};

describe('FL-14 seguito: una bomba ignora potenza, colpo potente e rune di proprietà salvate', () => {
    for (const name of ["Alchemist's Fire (Lesser)", "Alchemist's Fire (Moderate)"]) {
        it(`${name}: bonus per colpire, danno, nome e rune risolte uguali a quelli senza rune (riga della scheda)`, () => {
            const w = weapon(name);
            const plain = line(fighter(12), w).sheet;
            const runed = line(fighter(12), w, RUNES).sheet;
            expect(runed.baseAttackBonus).toBe(plain.baseAttackBonus);
            expect(runed.damageText).toBe(plain.damageText);
            expect(runed.displayName).toBe(plain.displayName);
            expect(runed.weaponRunes?.potencyRune ?? 0).toBe(0);
            expect(runed.weaponRunes?.strikingRune).toBeUndefined();
            expect(runed.weaponRunes?.propertyRunes ?? []).toEqual([]);
        });
        it(`${name}: anche la vista del tiro (attacco e danno) ignora le rune`, () => {
            const w = weapon(name);
            const build = (runes?: object) => {
                const { withItem, entry } = line(fighter(12), w, runes);
                return buildWeaponStrikeView(withItem, w, { ...entry, instanceId: 'i1' } as EquippedItem, false, () => '').view;
            };
            expect(build(RUNES).attackBonus).toBe(build().attackBonus);
            expect(build(RUNES).damage).toBe(build().damage);
        });
    }

    it('controllo: la stessa spada lunga con le stesse rune le usa (bonus +2, danno più alto, nome con le rune)', () => {
        const w = weapon('Longsword');
        const plain = line(fighter(12), w).sheet;
        const runed = line(fighter(12), w, RUNES).sheet;
        expect(runed.baseAttackBonus - plain.baseAttackBonus).toBe(2);
        expect(runed.damageText).not.toBe(plain.damageText);
        expect(runed.displayName).not.toBe(plain.displayName);
    });

    // Revisione #423: il nome nella carta, nell'inventario e nella stampa deve dire quello che dicono i numeri
    it('il nome di una bomba non porta le rune salvate (carta, inventario/stampa e stoccaggio), quello della spada lunga sì', () => {
        for (const name of ["Alchemist's Fire (Lesser)", "Alchemist's Fire (Moderate)"]) {
            const w = weapon(name);
            const entry = { id: w.id, name: w.name, bulk: 0, runes: RUNES } as EquippedItem;
            const display = getEquippedWeaponDisplayName(entry, w.name, { language: 'en' });
            expect(display, name).toBe(w.name);
            expect(getEquippedWeaponDisplayName(entry, w.nameIt ?? w.name, { language: 'it' })).toBe(w.nameIt ?? w.name);
            expect(getRecomposedItemName(entry, 'en')).toBe(w.name);
            expect(line(fighter(12), w, RUNES).sheet.displayName).toBe(w.name);
        }
        const sword = weapon('Longsword');
        const swordEntry = { id: sword.id, name: sword.name, bulk: 0, runes: RUNES } as EquippedItem;
        expect(getEquippedWeaponDisplayName(swordEntry, sword.name, { language: 'en' })).toMatch(/^\+2 .*Flaming Longsword$/);
    });
    it('una bomba con rune salvate non è magica per i predicati delle regole (isMagicalByRunes); la spada con le stesse rune sì', () => {
        expect(isMagicalByRunes({ group: 'bomb' }, RUNES as never)).toBe(false);
        expect(isMagicalByRunes({ group: 'sword' }, RUNES as never)).toBe(true);
        expect(isMagicalByRunes({ group: 'sword' }, undefined)).toBe(false);
        expect(isMagicalByRunes({ group: 'sword' }, { potencyRune: 0 })).toBe(false);
    });

    it('withoutBombRunes: toglie le rune a una bomba, lascia stare ogni altra arma e il valore assente', () => {
        expect(withoutBombRunes({ group: 'bomb' }, RUNES as never)).toEqual({});
        expect(withoutBombRunes({ group: 'sword' }, RUNES as never)).toBe(RUNES);
        expect(withoutBombRunes({ group: 'bomb' }, undefined)).toBeUndefined();
        expect(withoutBombRunes({ group: null }, RUNES as never)).toBe(RUNES);
    });
});
