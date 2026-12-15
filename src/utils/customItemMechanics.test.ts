import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, sanitizeCustomItem } from '../types/character';
import type { Character, EquippedItem } from '../types/character';
import { ancestries, classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getActiveRules } from './activeRules';
import {
    applyCustomItemValues, createCustomEquippedItem, customItemToFormValues, emptyCustomActivation, emptyCustomItemForm,
    emptyCustomModifier, type CustomItemFormValues, resetCustomItemUsesOnRest, spendCustomActivation, resetCustomActivation, activationUsesLeft, countWeeklyCustomUses,
    loreBonusSelector, loreNameFromSelector, customBonusSelectorLabel, hasEmptyLoreBonus,
} from './customItems';
import { isCustomBonusSelector } from '../types/character';
import { calculateSkills } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;

const itemWith = (patch: Partial<CustomItemFormValues>, state: Partial<EquippedItem> = {}): EquippedItem => {
    const values = {
        ...emptyCustomItemForm(), name: 'Ring of Tests',
        modifiers: [
            { ...emptyCustomModifier('bonus'), selector: 'ac', bonusType: 'item' as const, value: 1 },
            { ...emptyCustomModifier('bonus'), selector: 'ac', bonusType: 'status' as const, value: 2 },
            { ...emptyCustomModifier('resistance'), damageType: 'fire', value: 5 },
            { ...emptyCustomModifier('sense'), sense: 'darkvision' },
            { ...emptyCustomModifier('speed'), move: 'fly' as const, value: 30 },
        ],
        ...patch,
    };
    return { ...createCustomEquippedItem(values), ...state };
};

const charWith = (item: EquippedItem): Character => ({
    ...createEmptyCharacter(), classId: fighter.id, ancestryId: human.id, level: 5, equipment: [item],
} as Character);

describe('custom item sanitize and form round trip', () => {
    it('keeps valid activations/modifiers and drops invalid ones', () => {
        const clean = sanitizeCustomItem({
            description: 'x', level: 1, priceGp: 1, category: 'equipment', rarity: 'common', traits: [],
            investable: true,
            activations: [
                { id: 'a', name: '  Zap ', actions: '2', traits: ['Fire', 'fire'], frequency: { max: 500, per: 'day' }, description: 'boom' },
                { id: 'b', name: '', actions: '1' },
                'junk',
            ],
            modifiers: [
                { id: 'm1', kind: 'bonus', selector: 'skill-stealth', bonusType: 'status', value: 2 },
                { id: 'm2', kind: 'bonus', selector: 'hp', bonusType: 'item', value: 2 },
                { id: 'm3', kind: 'bonus', selector: 'ac', value: 0 },
                { id: 'm4', kind: 'resistance', damageType: 'Fire!!', value: 5 },
                { id: 'm5', kind: 'speed', move: 'teleport', value: 5 },
                { id: 'm6', kind: 'sense', sense: 'scent', range: 30 },
            ],
        })!;
        expect(clean.investable).toBe(true);
        expect(clean.activations).toEqual([
            { id: 'a', name: 'Zap', actions: '2', traits: ['fire'], frequency: { max: 99, per: 'day' }, description: 'boom' },
        ]);
        expect(clean.modifiers?.map(m => m.id)).toEqual(['m1', 'm6']);
        expect(clean.modifiers?.[0]).toMatchObject({ selector: 'skill-stealth', bonusType: 'status', value: 2 });
        expect(clean.modifiers?.[1]).toMatchObject({ sense: 'scent', acuity: 'imprecise', range: 30 });
    });

    it('does not add fields to plain custom items', () => {
        const clean = sanitizeCustomItem({ description: '', level: 0, priceGp: 0, category: 'treasure', rarity: 'common', traits: [] })!;
        expect(clean).not.toHaveProperty('activations');
        expect(clean).not.toHaveProperty('modifiers');
        expect(clean).not.toHaveProperty('investable');
    });

    it('round-trips form <-> data and survives migrateCharacter', () => {
        const act = { ...emptyCustomActivation(), name: 'Flash', actions: 'reaction' as const, traits: 'light, visual', trigger: 'You are hit', freqMax: 2, freqPer: 'encounter' as const, description: 'Blinds.' };
        const item = createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Gem', investable: true, activations: [act], modifiers: [emptyCustomModifier('bonus')] });
        const form = customItemToFormValues(item);
        expect(form.investable).toBe(true);
        expect(form.activations[0]).toMatchObject({ name: 'Flash', actions: 'reaction', traits: 'light, visual', freqMax: 2, freqPer: 'encounter' });
        expect(applyCustomItemValues(item, form).custom).toEqual(item.custom);
        const migrated = migrateCharacter({ ...createEmptyCharacter(), equipment: [{ ...item, customState: { uses: { [act.id]: 1, ghost: 3 }, lastReset: 5 } }] });
        expect(migrated.equipment[0].custom).toEqual(item.custom);
        expect(migrated.equipment[0].customState?.uses[act.id]).toBe(1);
    });

    it('drops spent uses of removed activations and un-invests when no longer investable', () => {
        const act = { ...emptyCustomActivation(), name: 'Flash', freqMax: 1 };
        const item = { ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Gem', investable: true, activations: [act] }), invested: true, worn: true };
        const spent = spendCustomActivation(item, act.id);
        const edited = applyCustomItemValues(spent, { ...customItemToFormValues(spent), investable: false, activations: [] });
        expect(edited.customState).toBeUndefined();
        expect(edited.invested).toBe(false);
    });
});

describe('custom item uses', () => {
    const act = { ...emptyCustomActivation(), id: 'a1', name: 'Zap', freqMax: 2, freqPer: 'day' as const };
    const hourly = { ...emptyCustomActivation(), id: 'a2', name: 'Pulse', freqMax: 1, freqPer: 'hour' as const };
    const item = createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Rod', activations: [act, hourly] });

    it('spends uses up to the maximum and restores them', () => {
        let i = spendCustomActivation(item, 'a1');
        i = spendCustomActivation(i, 'a1');
        i = spendCustomActivation(i, 'a1');
        expect(i.customState?.uses.a1).toBe(2);
        expect(activationUsesLeft(i, i.custom!.activations![0])).toBe(0);
        expect(resetCustomActivation(i, 'a1').customState?.uses.a1).toBeUndefined();
    });

    it('rest restores day and hour uses (a night is longer than an hour)', () => {
        let i = spendCustomActivation(item, 'a1');
        i = spendCustomActivation(i, 'a2');
        const [after] = resetCustomItemUsesOnRest([i], 99);
        expect(after.customState?.uses).toEqual({});
        expect(after.customState?.lastReset).toBe(99);
    });

    it('weekly uses stay after a plain rest and come back when a week has passed', () => {
        const weekly = { ...emptyCustomActivation(), id: 'a3', name: 'Surge', freqMax: 1, freqPer: 'week' as const };
        const rod = createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Staff', activations: [act, hourly, weekly] });
        let i = spendCustomActivation(rod, 'a1');
        i = spendCustomActivation(i, 'a2');
        i = spendCustomActivation(i, 'a3');
        expect(resetCustomItemUsesOnRest([i], 1)[0].customState?.uses).toEqual({ a3: 1 });
        expect(countWeeklyCustomUses([i])).toBe(1);
        const [weekRest] = resetCustomItemUsesOnRest([i], 1, true);
        expect(weekRest.customState?.uses).toEqual({});
        expect(activationUsesLeft(weekRest, weekRest.custom!.activations![2])).toBe(1);
        expect(countWeeklyCustomUses([weekRest])).toBe(0);
    });
});

describe('custom Lore skill bonus', () => {
    const lore = (name: string) => ({ name, ability: 'int', proficiency: 'trained' }) as Character['skills'][number];
    const none = calculateConditionPenalties([]);
    const skillMod = (c: Character, id: string) => calculateSkills(c, none, getArmorPenalties(0, null)).find(s => s.id === id)!.modifier;

    it('builds the selector from the Lore name, with or without the word Lore', () => {
        expect(loreBonusSelector('Arcana')).toBe('skill-arcana-lore');
        expect(loreBonusSelector('Arcana Lore')).toBe('skill-arcana-lore');
        expect(loreBonusSelector("Dragon's Lore")).toBe('skill-dragons-lore');
        expect(loreBonusSelector('')).toBe('skill-lore');
        expect(loreNameFromSelector('skill-arcana-lore')).toBe('arcana');
        expect(loreNameFromSelector('skill-stealth')).toBeUndefined();
        expect(isCustomBonusSelector(loreBonusSelector('Arcana'))).toBe(true);
        expect(isCustomBonusSelector(loreBonusSelector('x'.repeat(80)))).toBe(true);
    });

    it('an Italian Lore name gives the same selector as the English one, and the bonus applies to that Lore', () => {
        expect(loreBonusSelector('Navigazione')).toBe(loreBonusSelector('Sailing'));
        expect(loreBonusSelector('Navigazione')).toBe('skill-sailing-lore');
        expect(loreBonusSelector('navigazione')).toBe('skill-sailing-lore');
        expect(loreBonusSelector('Conoscenza (Navigazione)')).toBe('skill-sailing-lore');
        expect(loreBonusSelector('Sailing Lore')).toBe('skill-sailing-lore');
        // free text (not a known name) is kept as typed
        expect(loreBonusSelector('Cucina di Nonna')).toBe('skill-cucina-di-nonna-lore');
        const ring = itemWith({ modifiers: [{ ...emptyCustomModifier('bonus'), selector: loreBonusSelector('Navigazione'), bonusType: 'item' as const, value: 1 }] }, { worn: true, invested: true });
        const withLores = (c: Character): Character => ({ ...c, skills: [...c.skills, lore('Sailing Lore')] });
        const worn = withLores(recalculateCharacter(charWith(ring)));
        const off = withLores(recalculateCharacter(charWith({ ...ring, worn: false, invested: false })));
        expect(skillMod(worn, 'sailing lore')).toBe(skillMod(off, 'sailing lore') + 1);
    });

    it('a Lore bonus without a name blocks saving', () => {
        const bonus = (selector: string) => ({ ...emptyCustomModifier('bonus'), selector });
        expect(hasEmptyLoreBonus([bonus(loreBonusSelector(''))])).toBe(true);
        expect(hasEmptyLoreBonus([bonus(loreBonusSelector('   '))])).toBe(true);
        expect(hasEmptyLoreBonus([bonus(loreBonusSelector('Sailing'))])).toBe(false);
        expect(hasEmptyLoreBonus([bonus('skill-stealth'), bonus('ac')])).toBe(false);
        // a non-bonus modifier never counts
        expect(hasEmptyLoreBonus([{ ...emptyCustomModifier('speed'), selector: 'skill-lore' }])).toBe(false);
    });

    it('shows the localised Lore name instead of the slug in the bonus label', () => {
        const t = (k: string) => (k === 'customPackUi.opt.stealth' ? 'Furtività' : k === 'customItem.selector.ac' ? 'CA' : k);
        expect(customBonusSelectorLabel('skill-warfare-lore', 'en', t)).toBe('Warfare Lore');
        expect(customBonusSelectorLabel('skill-warfare-lore', 'it', t)).toBe('Conoscenza (Guerra)');
        expect(customBonusSelectorLabel('skill-sailing-lore', 'it', t)).toBe('Conoscenza (Navigazione)');
        expect(customBonusSelectorLabel('skill-sailing-lore', 'en', t)).toBe('Sailing Lore');
        // other skills keep the translated name (slug without translation), other selectors their label
        expect(customBonusSelectorLabel('skill-stealth', 'it', t)).toBe('Furtività');
        expect(customBonusSelectorLabel('skill-unknown', 'it', t)).toBe('unknown');
        expect(customBonusSelectorLabel('ac', 'it', t)).toBe('CA');
    });

    it('+1 to Arcana Lore applies to that Lore only, once the item is worn', () => {
        const ring = itemWith({ modifiers: [{ ...emptyCustomModifier('bonus'), selector: loreBonusSelector('Arcana'), bonusType: 'item' as const, value: 1 }] }, { worn: true, invested: true });
        // the recalculation rebuilds the skill list from its sources: the Lore skills are added after it (they don't feed the buffs)
        const withLores = (c: Character): Character => ({ ...c, skills: [...c.skills, lore('Arcana Lore'), lore('Sailing Lore')] });
        const worn = withLores(recalculateCharacter(charWith(ring)));
        const off = withLores(recalculateCharacter(charWith({ ...ring, worn: false, invested: false })));
        expect(skillMod(worn, 'arcana lore')).toBe(skillMod(off, 'arcana lore') + 1);
        expect(skillMod(worn, 'sailing lore')).toBe(skillMod(off, 'sailing lore'));
        expect(skillMod(worn, 'arcana')).toBe(skillMod(off, 'arcana'));
    });
});

describe('custom item modifiers in the recalculation', () => {
    it('applies nothing while not worn', () => {
        const c = recalculateCharacter(charWith(itemWith({})));
        expect(c.buffs.filter(b => b.source?.startsWith('equipment:'))).toEqual([]);
        expect(c.resistances.some(r => r.type === 'fire')).toBe(false);
    });

    it('worn item: buffs (one per modifier), resistance, sense and fly speed', () => {
        const c = recalculateCharacter(charWith(itemWith({}, { worn: true })));
        const ac = c.buffs.filter(b => b.selector === 'ac' && b.source === 'equipment:Ring of Tests');
        expect(ac.map(b => [b.type, b.bonus]).sort()).toEqual([['item', 1], ['status', 2]]);
        expect(c.resistances.find(r => r.type === 'fire')?.value).toBe(5);
        expect(c.senses).toContain('darkvision');
        expect(c.speed.fly).toBe(30);
        expect(getActiveRules(charWith(itemWith({}, { worn: true })), ['Resistance'])).toHaveLength(1);
    });

    it('investable item works only while invested', () => {
        const worn = recalculateCharacter(charWith(itemWith({ investable: true }, { worn: true })));
        expect(worn.buffs.some(b => b.source === 'equipment:Ring of Tests')).toBe(false);
        expect(worn.resistances.some(r => r.type === 'fire')).toBe(false);
        const invested = recalculateCharacter(charWith(itemWith({ investable: true }, { worn: true, invested: true })));
        expect(invested.buffs.some(b => b.source === 'equipment:Ring of Tests')).toBe(true);
        expect(invested.resistances.find(r => r.type === 'fire')?.value).toBe(5);
    });

    it('untyped bonuses stack with each other', () => {
        const item = itemWith({
            modifiers: [
                { ...emptyCustomModifier('bonus'), selector: 'perception', bonusType: 'untyped' as const, value: 1 },
                { ...emptyCustomModifier('bonus'), selector: 'perception', bonusType: 'untyped' as const, value: 1 },
            ],
        }, { worn: true });
        const c = recalculateCharacter(charWith(item));
        expect(c.buffs.filter(b => b.selector === 'perception')).toHaveLength(2);
    });
});
