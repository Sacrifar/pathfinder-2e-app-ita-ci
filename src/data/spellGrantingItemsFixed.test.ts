import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getGear, getSpells, getSpellById } from './pf2e-loader';
import { getDisplayedSpellDamage } from '../utils/spellDisplayDamage';
import { getItemGrantedSpellEntries } from '../utils/itemGrantedSpellList';
import { FIXED_SPELL_GRANTING_ITEMS } from './spellGrantingItemsFixed';
import { SPELL_GRANTING_ITEMS, getAllSpellGrantingItemIds } from './spellGrantingItems';
import { recalculateCharacter } from '../utils/characterRecalculator';

const gear = new Map(getGear().map(g => [g.id, g.name]));
const spells = new Map(getSpells().map(s => [s.id, s.name]));
const byName = (n: string) => Object.values(FIXED_SPELL_GRANTING_ITEMS).find(i => i.name === n)!;
const withItems = (items: Array<{ id: string; invested: boolean }>): Character => ({
    ...createEmptyCharacter(), level: 5,
    equipment: items.map(i => ({ id: i.id, name: 'x', quantity: 1, invested: i.invested })),
}) as unknown as Character;
const known = (c: Character) => (c.spellcasting?.knownSpells || []).map(id => spells.get(id));

describe('fixed-spell granting items (7.7)', () => {
    it('every id is a real item with a matching name and real spells', () => {
        for (const item of Object.values(FIXED_SPELL_GRANTING_ITEMS)) {
            expect(SPELL_GRANTING_ITEMS[item.id]).toBe(item);
            expect(gear.get(item.id), `${item.name} (${item.id})`).toBe(item.name);
            for (const c of item.choices) {
                for (const id of [c.spellId!, ...(c.extraSpellIds || [])]) expect(spells.has(id), `${item.name}: ${id}`).toBe(true);
            }
        }
    });

    it('legacy cleanup map does not include fixed items', () => {
        const map = getAllSpellGrantingItemIds();
        for (const item of Object.values(FIXED_SPELL_GRANTING_ITEMS)) expect(Object.values(map)).not.toContain(item.id);
    });

    it('Ring of Minor Arcana: three cantrips while invested, gone when not', () => {
        const ring = byName('Ring of Minor Arcana');
        const on = recalculateCharacter(withItems([{ id: ring.id, invested: true }]));
        expect(known(on)).toEqual(expect.arrayContaining(['Detect Magic', 'Telekinetic Hand', 'Prestidigitation']));
        const off = recalculateCharacter({ ...on, equipment: on.equipment.map(e => ({ ...e, invested: false })) });
        expect(known(off)).not.toContain('Detect Magic');
        expect(known(off)).not.toContain('Prestidigitation');
        const removed = recalculateCharacter({ ...on, equipment: [] });
        expect(known(removed)).not.toContain('Telekinetic Hand');
    });

    it("Hunter's Brooch / Passage Charm / Aeon Stone (Agate Ellipsoid)", () => {
        const c = recalculateCharacter(withItems([
            { id: byName("Hunter's Brooch").id, invested: true },
            { id: byName('Passage Charm').id, invested: true },
            { id: byName('Aeon Stone (Agate Ellipsoid)').id, invested: false },
        ]));
        expect(known(c)).toEqual(expect.arrayContaining(['Vitality Lash', 'Darkness']));
        expect(known(c)).not.toContain('Augury');
    });

    it('a spell shared by two invested items stays until both are gone; a hand-learned spell is kept', () => {
        const gloves = byName("Charlatan's Gloves");
        const gloves2 = byName("Charlatan's Gloves (Greater)");
        const both = recalculateCharacter(withItems([{ id: gloves.id, invested: true }, { id: gloves2.id, invested: true }]));
        expect(known(both)).toContain('Telekinetic Hand');
        const one = recalculateCharacter({ ...both, equipment: both.equipment.map(e => e.id === gloves.id ? { ...e, invested: false } : e) });
        expect(known(one)).toContain('Telekinetic Hand');

        const hat = byName("Mage's Hat");
        const handId = [...spells.entries()].find(([, n]) => n === 'Prestidigitation')![0];
        const manual = withItems([{ id: hat.id, invested: false }]);
        manual.spellcasting = { ...createEmptyCharacter().spellcasting, knownSpells: [handId] } as Character['spellcasting'];
        expect(known(recalculateCharacter(manual))).toContain('Prestidigitation');
    });

    it('activation items list their spells only while invested and say they are activations', () => {
        const cape = byName("Charlatan's Cape");
        expect(cape.choices[0].description).toMatch(/^Activate, once per day/);
        const cap = byName("Troubadour's Cap");
        const on = recalculateCharacter(withItems([{ id: cap.id, invested: true }, { id: byName('Primeval Mistletoe').id, invested: true }]));
        expect(known(on)).toEqual(expect.arrayContaining(['Hypnotize', 'Prismatic Spray', 'Runic Weapon', 'Runic Body', 'One with Plants']));
        const off = recalculateCharacter({ ...on, equipment: on.equipment.map(e => ({ ...e, invested: false })) });
        expect(known(off)).not.toContain('Hypnotize');
        expect(known(off)).not.toContain('One with Plants');
    });
    it('cantrips granted by items have rank 0, so they heighten with the level (N3-1), unless the item states their rank', () => {
        // «the 1st-rank Shield cantrip»: its resonant power (damage prevented from 5 to 10) only means something if it stays 1st
        const stated: Record<string, number> = { 'Aeon Stone (Dusty Rose Prism)': 1 };
        for (const item of Object.values(FIXED_SPELL_GRANTING_ITEMS)) {
            for (const c of item.choices) {
                // per spell: an item can lend a cantrip and also cast a ranked spell (Messenger's Ring)
                for (const id of [c.spellId!, ...(c.extraSpellIds || [])]) {
                    const rank = c.spellRanks?.[id] ?? c.spellRank;
                    if (getSpellById(id)!.rank === 0) expect(rank, item.name).toBe(stated[item.name] ?? 0);
                    else expect(rank, item.name).toBeGreaterThanOrEqual(1);
                }
            }
        }
    });

    it("Hunter's Brooch: Vitality Lash is 2d6 at level 1 and grows with the level (no fixed 3d6)", () => {
        const brooch = byName("Hunter's Brooch");
        const entry = (level: number) => getItemGrantedSpellEntries({ equipment: [{ id: brooch.id, name: 'x', quantity: 1, invested: true }] } as unknown as Character).map(e => ({ ...e, level }))[0];
        const lash = getSpellById(entry(1).spellId)!;
        expect(entry(1).rank).toBe(0);
        const dice = (level: number) => parseInt(String(getDisplayedSpellDamage(lash, level, entry(level).rank || undefined)), 10);
        expect(dice(1)).toBe(2);
        expect(dice(3)).toBe(3);
        expect(dice(11)).toBeGreaterThan(dice(3));
    });
});
