import { beforeAll, describe, expect, it } from 'vitest';
import { getGear, getSpellGrantingItem, getSpells } from '../data';
import { getContentNameIt } from '../data/translations';
import { loadContentTranslations } from '../data/i18n';
import { getItemGrantedSpellEntries } from './itemGrantedSpellList';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import type { EquippedItem } from '../types/character';

const heal = getSpells().find(sp => sp.name === 'Heal')!;
const custom = (): EquippedItem => ({
    ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Custom ring', grantedSpells: [
        { spellId: heal.id, rank: 4, frequency: 'once-per-day' },
    ] }), worn: true,
});

describe('itemGrantedSpellList', () => {
    it('lists custom grants with their actual item id and separate copy identities', () => {
        const first = custom();
        const second = { ...first, instanceId: 'second-copy' };
        const rows = getItemGrantedSpellEntries({ equipment: [first, second] });
        expect(rows).toHaveLength(2);
        expect(rows[0]).toMatchObject({ spellId: heal.id, rank: 4, itemId: first.id, itemName: first.name });
        expect(rows[0].itemGrantKey).not.toBe(rows[1].itemGrantKey);
        expect(getItemGrantedSpellEntries({ equipment: [{ ...first, worn: false }] })).toEqual([]);
    });

    it('continues to list invested official fixed spells alongside custom spells', () => {
        const ring = getGear().find(i => i.name === 'Ring of Minor Arcana')!;
        const def = getSpellGrantingItem(ring.id)!;
        const official = { id: ring.id, name: ring.name, bulk: 0, invested: true };
        const rows = getItemGrantedSpellEntries({ equipment: [official, custom()] });
        const officialRows = rows.filter(row => !row.itemGrantKey);
        expect(officialRows.map(row => row.spellId)).toEqual([def.choices[0].spellId, ...def.choices[0].extraSpellIds!]);
        expect(rows.filter(row => row.itemGrantKey)).toHaveLength(1);
        expect(getItemGrantedSpellEntries({ equipment: [{ ...official, invested: false }] })).toEqual([]);
    });

    it('ignores malformed grants even when called before character migration', () => {
        const item = custom();
        item.custom!.grantedSpells = [{ spellId: 'unknown', frequency: 'once-per-day' }];
        expect(getItemGrantedSpellEntries({ equipment: [item] })).toEqual([]);
    });
});

describe('B433 Italian item name of the granted-spell rows', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('official item rows carry the localized item name (Italian), English name unchanged', () => {
        const ring = getGear().find(i => i.name === 'Ring of Minor Arcana')!;
        const rows = getItemGrantedSpellEntries({ equipment: [{ id: ring.id, name: ring.name, bulk: 0, invested: true }] });
        const nameIt = getContentNameIt('equipment', 'Ring of Minor Arcana');
        expect(nameIt).toBeTruthy();
        expect(nameIt).not.toBe('Ring of Minor Arcana');
        expect(rows.length).toBeGreaterThan(0);
        for (const row of rows) {
            expect(row.itemName).toBe('Ring of Minor Arcana');
            expect(row.itemNameIt).toBe(nameIt);
        }
    });

    it('custom items with a user-given name get no invented Italian name', () => {
        const rows = getItemGrantedSpellEntries({ equipment: [custom()] });
        expect(rows[0].itemName).toBe('Custom ring');
        expect(rows[0].itemNameIt).toBeUndefined();
    });
});

describe('official item granted spell casts', () => {
    it('spends a daily cast, then resets it on long rest', async () => {
        const { spendItemGrantedSpell, resetItemGrantedSpellsOnRest } = await import('./itemGrantedSpellList');
        const att = getGear().find(i => i.name === 'Gate Attenuator')!;
        const item = { id: att.id, name: att.name, bulk: 0, invested: true, spellGrant: { selectedChoice: 'air' } } as unknown as EquippedItem;
        const ch = { equipment: [item] } as unknown as import('../types/character').Character;
        const [row] = getItemGrantedSpellEntries(ch);
        expect(row).toMatchObject({ frequency: 'daily', castsLeft: 1, maxCasts: 1 });
        const spent = spendItemGrantedSpell(ch, row.castItemKey!, row.spellId);
        expect(getItemGrantedSpellEntries(spent)[0].castsLeft).toBe(0);
        expect(spendItemGrantedSpell(spent, row.castItemKey!, row.spellId)).toBe(spent);
        expect(getItemGrantedSpellEntries(resetItemGrantedSpellsOnRest(spent))[0].castsLeft).toBe(1);
    });
});
