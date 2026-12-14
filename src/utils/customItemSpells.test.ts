import { describe, expect, it } from 'vitest';
import {
    createEmptyCharacter, migrateCharacter, sanitizeCustomItem, CUSTOM_ITEM_LIMITS,
    type Character, type CustomItemGrantedSpell, type EquippedItem,
} from '../types/character';
import { classes, getSpells } from '../data';
import {
    applyCustomItemValues, createCustomEquippedItem, customItemToFormValues, emptyCustomItemForm,
    customSpellGrantKey, resetCustomItemSpellsOnRest, resetCustomItemSpell, restoreCustomItemSpell, spendCustomItemSpell,
} from './customItems';
import { recalculateCharacter } from './characterRecalculator';
import { processInnateSpells, processSpellGrantingItems } from './recalcSpells';
import { getItemGrantedSpellEntries } from './itemGrantedSpellList';
import { getInnateSpellStats } from './innateSpellStats';

const heal = getSpells().find(sp => sp.name === 'Heal')!;
const light = getSpells().find(sp => sp.name === 'Light')!;
const fighter = classes.find(c => c.name === 'Fighter')!;
const grant = (patch: Partial<CustomItemGrantedSpell> = {}): CustomItemGrantedSpell => ({
    spellId: heal.id, rank: 3, frequency: 'twice-per-day', tradition: 'divine', ...patch,
});
const makeItem = (grants = [grant()], state: Partial<EquippedItem> = {}): EquippedItem => ({
    ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Healing ring', investable: true, grantedSpells: grants }),
    worn: true, invested: true, ...state,
});
const makeCharacter = (equipment = [makeItem()]): Character => ({
    ...createEmptyCharacter(), classId: fighter.id, level: 5, equipment,
} as Character);
const itemSpells = (c: Character) => c.spellcasting?.innateSpells?.filter(sp => sp.itemGrantKey) ?? [];
const cast = (c: Character, index = 0) => spendCustomItemSpell(c, itemSpells(c)[index].itemGrantKey!);

describe('custom granted spell validation and form', () => {
    it('rejects unknown spells, malformed frequencies, traditions, ranks and investment flags', () => {
        const clean = sanitizeCustomItem({ grantedSpells: [
            grant(), null, 'junk', grant({ spellId: 'unknown' }), grant({ rank: 0 }),
            grant({ rank: 11 }), grant({ rank: NaN }), grant({ rank: 1.5 }),
            { ...grant(), frequency: 'daily' }, { ...grant(), tradition: 'invalid' },
        ] })!;
        expect(clean.grantedSpells).toEqual([grant()]);
        for (const bad of [{ rank: '3' }, { needsInvestment: 'true' }, { frequency: undefined }, { rank: Infinity }]) {
            expect(sanitizeCustomItem({ grantedSpells: [{ ...grant(), ...bad }] })?.grantedSpells).toBeUndefined();
        }
        expect(sanitizeCustomItem({ grantedSpells: {} })?.grantedSpells).toBeUndefined();
    });

    it('enforces the count limit and discards exact duplicate definitions', () => {
        const all = Array.from({ length: 15 }, (_, i) => grant({ spellId: getSpells()[i].id, rank: undefined }));
        expect(sanitizeCustomItem({ grantedSpells: all })?.grantedSpells).toHaveLength(CUSTOM_ITEM_LIMITS.grantedSpells);
        expect(sanitizeCustomItem({ grantedSpells: [grant(), grant(), grant({ rank: 4 })] })?.grantedSpells).toEqual([grant(), grant({ rank: 4 })]);
    });

    it('round-trips multiple grants through the form, JSON and migration without shared references', () => {
        const grants = [grant(), grant({ spellId: light.id, rank: 0, frequency: 'constant', needsInvestment: false, tradition: undefined })];
        const item = makeItem(grants);
        const form = customItemToFormValues(item);
        expect(form.grantedSpells).toEqual(grants);
        expect(form.grantedSpells[0]).not.toBe(item.custom!.grantedSpells![0]);
        expect(applyCustomItemValues(item, form).custom).toEqual(item.custom);
        const restored = migrateCharacter(JSON.parse(JSON.stringify(makeCharacter([item]))));
        expect(restored.equipment[0].custom?.grantedSpells).toEqual(grants);
    });
});

describe('custom granted spells in recalcSpells and recalculateCharacter', () => {
    it('creates innate rows and trained spellcasting with the grant tradition for a non-caster', () => {
        const c = recalculateCharacter(makeCharacter());
        expect(itemSpells(c)).toEqual([expect.objectContaining({
            spellId: heal.id, uses: 2, maxUses: 2, sourceType: 'item', source: 'Healing ring', tradition: 'divine', heightenedRank: 3,
        })]);
        expect(c.spellcasting).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'trained', spellSlots: {} });
        expect(c.spellcasting?.knownSpells).not.toContain(heal.id);
        expect(getInnateSpellStats(c, 'divine').spellDC).toBe(17);
        expect(getItemGrantedSpellEntries(c)).toMatchObject([{ spellId: heal.id, rank: 3, itemName: 'Healing ring' }]);
        expect(itemSpells(processSpellGrantingItems(makeCharacter()))).toHaveLength(1);
        expect(itemSpells(processInnateSpells(c))).toHaveLength(1);
    });

    it('requires wearing/holding and investment by default, removing rows when disinvested or removed', () => {
        const c = recalculateCharacter(makeCharacter());
        const off = recalculateCharacter({ ...c, equipment: c.equipment.map(i => ({ ...i, invested: false })) });
        expect(itemSpells(off)).toEqual([]);
        expect(getItemGrantedSpellEntries(off)).toEqual([]);
        expect(itemSpells(recalculateCharacter({ ...c, equipment: [] }))).toEqual([]);
        const stowed = makeItem([grant()], { worn: false, invested: false });
        stowed.custom!.investable = false;
        expect(itemSpells(recalculateCharacter(makeCharacter([stowed])))).toEqual([]);
        expect(itemSpells(recalculateCharacter(makeCharacter([{ ...stowed, wielded: { hands: 1 } }])))).toHaveLength(1);
    });

    it('respects needsInvestment=false and derives an omitted tradition from the spell', () => {
        const item = makeItem([grant({ needsInvestment: false, tradition: undefined })], { invested: false });
        const c = recalculateCharacter(makeCharacter([item]));
        expect(itemSpells(c)[0].tradition).toBe(heal.traditions[0]);
        expect(getItemGrantedSpellEntries(c)).toHaveLength(1);
        const nonInvestable = makeItem([grant()], { invested: false });
        nonInvestable.custom!.investable = false;
        expect(itemSpells(recalculateCharacter(makeCharacter([nonInvestable])))).toHaveLength(1);
    });

    it('keeps higher rank grants and definitions when the character level drops and rises', () => {
        const c = recalculateCharacter(makeCharacter());
        const low = recalculateCharacter({ ...c, level: 1 });
        expect(itemSpells(low)[0].heightenedRank).toBe(3);
        expect(low.equipment[0].custom).toEqual(c.equipment[0].custom);
        expect(itemSpells(recalculateCharacter({ ...low, level: 15 }))).toHaveLength(1);
    });

    it('keeps learned spells and existing casting while removing a custom grant', () => {
        const c = makeCharacter();
        c.classId = classes.find(cl => cl.name === 'Wizard')!.id;
        c.spellcasting = {
            tradition: 'arcane', keyAbility: 'int', proficiency: 'trained', spellcastingType: 'prepared',
            knownSpells: [heal.id], spellSlots: { 1: { max: 2, used: 1 } }, focusPool: { current: 0, max: 0 },
        };
        const after = processSpellGrantingItems(c);
        expect(after.spellcasting?.tradition).toBe('arcane');
        expect(after.spellcasting?.spellSlots).toEqual(c.spellcasting.spellSlots);
        const removed = processSpellGrantingItems({ ...after, equipment: [] });
        expect(itemSpells(removed)).toEqual([]);
        expect(removed.spellcasting?.knownSpells).toContain(heal.id);
    });
});

describe('custom item spell counters', () => {
    it('spends to zero, preserves the row and does not mutate its input', () => {
        const c = recalculateCharacter(makeCharacter());
        const before = JSON.stringify(c);
        const once = cast(c);
        expect(itemSpells(once)[0].uses).toBe(1);
        const zero = cast(once);
        expect(itemSpells(cast(zero))[0].uses).toBe(0);
        expect(itemSpells(recalculateCharacter(zero))[0].uses).toBe(0);
        expect(getItemGrantedSpellEntries(zero)).toHaveLength(1);
        expect(JSON.stringify(c)).toBe(before);
        expect(itemSpells(recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(zero)))))[0].uses).toBe(0);
    });

    it('keeps counters independent for identical copies, ranks and non-item sources', () => {
        const first = makeItem([grant(), grant({ rank: 4 })]);
        const second = { ...first, instanceId: 'other-copy' };
        const c = recalculateCharacter(makeCharacter([first, second]));
        expect(itemSpells(c)).toHaveLength(4);
        expect(new Set(itemSpells(c).map(sp => sp.itemGrantKey)).size).toBe(4);
        const withFeat = { ...c, spellcasting: { ...c.spellcasting!, innateSpells: [
            { spellId: heal.id, uses: 7, maxUses: 7, source: 'Feat: test', sourceType: 'feat' as const }, ...itemSpells(c),
        ] } };
        const after = cast(withFeat);
        expect(itemSpells(after).map(sp => sp.uses)).toEqual([1, 2, 2, 2]);
        expect(after.spellcasting!.innateSpells![0].uses).toBe(7);
    });

    it('does not recharge by disinvesting, reordering, renaming or editing another field', () => {
        const c = cast(recalculateCharacter(makeCharacter([makeItem([grant(), grant({ rank: 4 })])])));
        const off = recalculateCharacter({ ...c, equipment: c.equipment.map(i => ({ ...i, invested: false })) });
        const on = recalculateCharacter({ ...off, equipment: off.equipment.map(i => ({ ...i, invested: true })) });
        expect(itemSpells(on)[0].uses).toBe(1);
        const item = on.equipment[0];
        const edited = applyCustomItemValues(item, { ...customItemToFormValues(item), name: 'Renamed ring', description: 'New description' });
        expect(itemSpells(recalculateCharacter({ ...on, equipment: [edited] }))[0].uses).toBe(1);
        const reordered = applyCustomItemValues(item, { ...customItemToFormValues(item), grantedSpells: [...item.custom!.grantedSpells!].reverse() });
        expect(itemSpells(recalculateCharacter({ ...on, equipment: [reordered] })).map(sp => sp.uses)).toEqual([2, 1]);
        const removed = applyCustomItemValues(item, { ...customItemToFormValues(item), grantedSpells: [] });
        expect(removed.customState).toBeUndefined();
    });

    it('rest restores daily, hourly and inactive item spells, as for official items; weekly counters wait for the week', () => {
        const grants = [grant(), grant({ frequency: 'once-per-week' }), grant({ frequency: 'once-per-hour' })];
        let c = recalculateCharacter(makeCharacter([makeItem(grants)]));
        c = cast(c, 0); c = cast(c, 1); c = cast(c, 2);
        const rested = resetCustomItemSpellsOnRest(c, 123);
        expect(itemSpells(rested).map(sp => sp.uses)).toEqual([2, 0, 1]);
        expect(itemSpells(recalculateCharacter(rested)).map(sp => sp.uses)).toEqual([2, 0, 1]);
        const reset = resetCustomItemSpell(rested, rested.equipment[0], grants[1]);
        expect(itemSpells(reset).map(sp => sp.uses)).toEqual([2, 1, 1]);
        const inactive = recalculateCharacter({ ...c, equipment: c.equipment.map(i => ({ ...i, invested: false })) });
        const inactiveRested = resetCustomItemSpellsOnRest(inactive);
        const back = recalculateCharacter({ ...inactiveRested, equipment: inactiveRested.equipment.map(i => ({ ...i, invested: true })) });
        expect(itemSpells(back).map(sp => sp.uses)).toEqual([2, 0, 1]);
    });

    it('«available again» gives back the use of that grant only', () => {
        const grants = [grant({ frequency: 'once-per-hour' }), grant({ frequency: 'once-per-hour', rank: 4 })];
        let c = recalculateCharacter(makeCharacter([makeItem(grants)]));
        c = cast(c, 0); c = cast(c, 1);
        expect(itemSpells(restoreCustomItemSpell(c, itemSpells(c)[0].itemGrantKey!)).map(sp => sp.uses)).toEqual([1, 0]);
        expect(restoreCustomItemSpell(c, 'no-such-grant')).toBe(c);
    });

    it('at-will/constant spells are unlimited, but a daily cantrip consumes its limited uses', () => {
        const grants = [grant({ frequency: 'at-will' }), grant({ frequency: 'constant' }),
            grant({ spellId: light.id, rank: undefined, frequency: 'once-per-day' })];
        const c = recalculateCharacter(makeCharacter([makeItem(grants)]));
        expect(cast(c, 0)).toBe(c);
        expect(cast(c, 1)).toBe(c);
        expect(itemSpells(cast(c, 2)).map(sp => sp.uses)).toEqual([999, 999, 0]);
        expect(c.equipment[0].customState).toBeUndefined();
    });

    it('migrates counters rigorously and keeps only grants still present after an edit', () => {
        const item = makeItem();
        const key = customSpellGrantKey(grant());
        const restored = migrateCharacter({ ...makeCharacter([item]), equipment: [{ ...item, customState: {
            uses: {}, spellUses: { [key]: 1, bad: NaN, string: '3', negative: -1 },
        } }] });
        expect(restored.equipment[0].customState?.spellUses).toEqual({ [key]: 1 });
        expect(itemSpells(recalculateCharacter(restored))[0].uses).toBe(1);
    });
});
