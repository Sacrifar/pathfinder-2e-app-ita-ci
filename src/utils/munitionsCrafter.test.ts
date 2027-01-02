import { expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { getCraftingFormulaItems, getAlchemicalCraftingFormulaOptions } from './alchemicalCraftingFormulas';
import { getAdvancedAlchemyMaxSlots, getAdvancedAlchemyUsedSlots, isEligibleAdvancedAlchemyItem } from './alchemistQuickAlchemy';
import { getFormulaBookPage, confirmFormulaBookChoice } from './craftingFormulaBook';
import { getFeatPlanChoices } from './featPlanChoices';
import { makePrintTranslator } from './printSheet';
import { recalculateCharacter } from './characterRecalculator';

const build = (level: number, learned = 1) => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Gunslinger')!,
    feats: [{ featId: level === 1 ? 'munitions-crafter' : 'lFVqejlf52cdYrZy', source: 'class', level: learned }],
});
const slots = (c: Character) => getFeatPlanChoices(c, { language: 'en', t: makePrintTranslator('en'), getName: i => i.name })
    .filter(slot => slot.id.includes('munitionsFormula'));
const item = (id: string) => getCraftingFormulaItems().find(i => i.id === id)!;
const fire = 'yd3kEK21YknZLlcT', ammo = 'CGmJzsdRb5aJ4eFn', powder = 'AOOQJfSkTPiSzfB9';

it('T10 four additional formulas remain in the plan across a level change', () => {
    let c = build(7, 2);
    expect(slots(c)).toHaveLength(4);
    for (const [i, id] of [fire, ammo].entries()) {
        const slot = slots(c)[i];
        expect(slot.options?.some(o => o.value === id)).toBe(true);
        c = slot.select(c, id);
    }
    expect(slots(c)[2].options?.some(o => o.value === fire)).toBe(false);
    expect(getAlchemicalCraftingFormulaOptions(c).some(o => o.id === fire)).toBe(false);
    const low = recalculateCharacter({ ...c, level: 1 });
    expect(slots(low)[0].value).toBe(fire);
    expect(isEligibleAdvancedAlchemyItem(low, item(fire))).toBe(false);
    const high = recalculateCharacter({ ...JSON.parse(JSON.stringify(low)), level: 7 });
    for (const id of [fire, ammo, powder]) {
        expect(isEligibleAdvancedAlchemyItem(high, item(id))).toBe(true);
        expect(confirmFormulaBookChoice(high, id)).toBe(high);
        expect(getFormulaBookPage(high, item(id).name).items.some(i => i.id === id)).toBe(false);
    }
});

import { addDailyItem } from './alchemistQuickAlchemy';

it('R10 the last daily choice prepares a full batch for an Alchemist', () => {
    const c = recalculateCharacter({ ...build(7), classId: getClassIdByName('Alchemist')!,
        crafting: { projects: [], dailyItems: [{ id: fire, quantity: 7 }] } });
    expect(getAdvancedAlchemyMaxSlots(c) - getAdvancedAlchemyUsedSlots(c)).toBe(1);
    const prepared = recalculateCharacter(JSON.parse(JSON.stringify(addDailyItem(c, powder))));
    expect(getAdvancedAlchemyUsedSlots(prepared)).toBe(8);
    expect(prepared.crafting?.dailyItems?.find(i => i.id === powder)?.quantity).toBe(4);
    expect(addDailyItem(c, fire).crafting?.dailyItems?.[0].quantity).toBe(8);
    expect(addDailyItem(c, powder, 1).crafting?.dailyItems?.[1].quantity).toBe(1);
});

it('T10 advanced alchemy counts batches of powder or ammo, single bombs and no elixirs', () => {
    const c = build(1);
    expect.soft(getAdvancedAlchemyMaxSlots(c)).toBe(5);
    expect.soft(getAdvancedAlchemyMaxSlots(build(7))).toBe(8);
    expect.soft(isEligibleAdvancedAlchemyItem(c, item(powder))).toBe(true);
    const elixir = getCraftingFormulaItems().find(i => i.name === 'Elixir of Life (Minor)')!;
    const known = { ...c, formulas: [fire, ammo, elixir.id, 'lHyguikeoZlFlYdx'] };
    expect.soft(isEligibleAdvancedAlchemyItem(known, elixir)).toBe(false);
    expect(isEligibleAdvancedAlchemyItem(known, item('lHyguikeoZlFlYdx'))).toBe(true);
    expect(getAdvancedAlchemyUsedSlots({ ...known, crafting: { projects: [], dailyItems: [
        { id: powder, quantity: 8 }, { id: ammo, quantity: 4 }, { id: fire, quantity: 2 },
    ] } })).toBe(5);
});
