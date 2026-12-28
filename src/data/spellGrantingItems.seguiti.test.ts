import { expect, it } from 'vitest';
import { createEmptyCharacter, type EquippedItem } from '../types';
import { getSpellById } from './pf2e-loader';
import { getSpellGrantingItem } from './spellGrantingItems';
import { getItemGrantedSpellEntries as rows, spendItemGrantedSpell, resetItemGrantedSpellsOnRest } from '../utils/itemGrantedSpellList';

const sheet = (item: EquippedItem) => ({ ...createEmptyCharacter(), equipment: [item] });
const orb = (selectedChoice: string) => sheet({ id: 'L8OButuVM3PFxgrZ', name: 'Orb of Dragonkind', bulk: 1, spellGrant: { selectedChoice } });

it('L3.3 Luck Blade (Wishing): solo impugnata, Desiderio non si ricarica al riposo', () => {
    const blade = { id: 'C3vAFRWoeGbMQTAH', name: 'Luck Blade (Wishing)', bulk: 1 };
    expect(rows(sheet(blade))).toEqual([]);
    const c = sheet({ ...blade, wielded: { hands: 1 } });
    expect(rows(c)).toMatchObject([{ rank: 10, castsLeft: 1, frequency: 'once' }]);
    const [row] = rows(c);
    expect(getSpellById(row.spellId)?.name).toBe('Wish');
    const spent = spendItemGrantedSpell(c, row.castItemKey!, row.spellId);
    expect(rows(resetItemGrantedSpellsOnRest(spent))[0].castsLeft).toBe(0);
});

it('L3.4 Orb of Dragonkind: una magia di grado 10 a volontà, CD 40, oppure una volta ciascuna per oro', () => {
    expect(rows(orb(''))).toEqual([]);
    const names = { black: 'Darkness', blue: 'Mirage', brass: 'Speak with Animals', bronze: 'Control Water',
        copper: 'Laughing Fit', green: 'Entangling Flora', red: 'Wall of Fire', white: 'Wall of Ice' };
    for (const [dragon, name] of Object.entries(names)) {
        const entries = rows(orb(dragon));
        expect(entries).toMatchObject([{ rank: 10, frequency: 'unlimited', castsLeft: 999 }]);
        expect(getSpellById(entries[0].spellId)?.name).toBe(name);
    }
    expect(getSpellGrantingItem('L8OButuVM3PFxgrZ')?.printedStats?.dc).toBe(40);
    const gold = orb('gold');
    expect(rows(gold).map(r => getSpellById(r.spellId)?.name)).toEqual(Object.values(names));
    const [first] = rows(gold);
    const spent = spendItemGrantedSpell(gold, first.castItemKey!, first.spellId);
    expect(rows(spent).map(r => r.castsLeft)).toEqual([0, 1, 1, 1, 1, 1, 1, 1]);
    expect(rows(resetItemGrantedSpellsOnRest(spent)).every(r => r.castsLeft === 1)).toBe(true);
});

it('L3.5 Pact of the Herald and Host: Paura dopo investitura, un solo uso tra le tradizioni', () => {
    const pact = { id: 'fzScFR5aAl0YhtDd', name: 'Pact of the Herald and Host', bulk: 0, spellGrant: { selectedChoice: 'occult' } };
    expect(rows(sheet(pact))).toEqual([]);
    const c = sheet({ ...pact, invested: true });
    expect(rows(c)).toMatchObject([{ rank: 1, frequency: 'daily', castsLeft: 1, noteIt: expect.stringContaining('occult') }]);
    const [first] = rows(c);
    expect(getSpellById(first.spellId)?.name).toBe('Fear');
    const spent = spendItemGrantedSpell(c, first.castItemKey!, first.spellId);
    for (const selectedChoice of ['arcane', 'divine', 'occult', 'primal']) {
        const changed = sheet({ ...spent.equipment[0], spellGrant: { selectedChoice } });
        expect(rows(changed)[0].castsLeft).toBe(0);
        expect(rows(resetItemGrantedSpellsOnRest(changed))[0].castsLeft).toBe(1);
    }
});
