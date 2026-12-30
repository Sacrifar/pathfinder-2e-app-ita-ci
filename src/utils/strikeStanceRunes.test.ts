/**
 * Lotto K2 (D6): ogni Colpo di una postura esce da getEquippedStrikeItems con le rune già risolte (`runesResolved`), come nel ramo normale:
 * Bendaggi per i Colpi senz'armi, e `getStrikeLine(...).weaponRunes` uguale a `item.runes` (nessuna seconda risoluzione, numeri invariati).
 */
import { describe, expect, it } from 'vitest';
import ertigreFixture from './__fixtures__/char-fighter-L20.json';
import { migrateCharacter, type Character, type EquippedItem } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { HANDWRAPS_ID } from './fistStrike';

type Item = { id: string; runes?: unknown; runesResolved?: boolean } & Record<string, unknown>;
const base = migrateCharacter(structuredClone(ertigreFixture) as Parameters<typeof migrateCharacter>[0]);
const wraps = (runes: Record<string, unknown>) => ({ id: HANDWRAPS_ID, instanceId: 'hw1', name: 'Handwraps of Mighty Blows', quantity: 1, worn: true, invested: true, bulk: 0, runes }) as unknown as EquippedItem;

describe('D6: Colpi della postura con le rune risolte una volta', () => {
    const stance = (equipment: EquippedItem[]): Character => ({ ...setStrikeStance(base, 'stance:claw-stance', true), equipment: [...base.equipment.filter(e => e.id !== HANDWRAPS_ID), ...equipment] });
    const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons()) as unknown as Item[];
    const line = (c: Character, i: Item) => getStrikeLine(c, i as never, { language: 'en', t: k => k });

    it('con i Bendaggi: runesResolved, rune dei Bendaggi, la carta le legge senza risolverle di nuovo', () => {
        const c = stance([wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] })]);
        const list = strikes(c);
        expect(list.length).toBeGreaterThan(0);
        for (const i of list) {
            expect(i.runesResolved, i.id).toBe(true);
            expect(line(c, i).weaponRunes).toEqual(i.runes);
        }
        expect(list[0].runes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
    });

    it('senza Bendaggi: runesResolved e nessuna runa', () => {
        const c = stance([]);
        for (const i of strikes(c)) {
            expect(i.runesResolved, i.id).toBe(true);
            expect(line(c, i).weaponRunes).toEqual(i.runes);
        }
    });
});
