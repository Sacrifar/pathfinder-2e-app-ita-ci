import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getCraftingEntryValue, getHerbalItemBatchSize, getPreparedSnareSlots, getPreparedSnareEntries, getPreparedGadgetSlots } from './craftingSlots';
import { getAdvancedAlchemyMaxSlots } from './alchemistQuickAlchemy';
import { getEnhancedDailyTalismanSlots } from './thaumaturgeSimpleFeats';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    if (!f) throw new Error(`feat not found: ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (className: string, level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, feats,
    } as Character);

describe('crafting entry slots (ActiveEffectLike on system.crafting.entries)', () => {
    it('Advanced Alchemy: 4+Int, then Efficient (6+Int), then Advanced Efficient (8/10+Int)', () => {
        const i = Math.floor((build('Alchemist', 3, []).abilityScores.int - 10) / 2);
        expect(getAdvancedAlchemyMaxSlots(build('Alchemist', 3, []))).toBe(4 + i);
        expect(getAdvancedAlchemyMaxSlots(build('Alchemist', 4, [feat('Efficient Alchemy (Alchemist)', 4)]))).toBe(6 + i);
        const both = [feat('Efficient Alchemy (Alchemist)', 4), feat('Advanced Efficient Alchemy', 10)];
        expect(getAdvancedAlchemyMaxSlots(build('Alchemist', 10, both))).toBe(8 + i);
        expect(getAdvancedAlchemyMaxSlots(build('Alchemist', 16, both))).toBe(10 + i);
    });
    it('Elaborate Talisman Esoterica: 4 talismans, 6 with the second take', () => {
        const base = [feat('Talisman Esoterica', 1)];
        expect(getEnhancedDailyTalismanSlots(build('Thaumaturge', 4, base))).toBe(2);
        const one = [...base, feat('Elaborate Talisman Esoterica', 8)];
        expect(getEnhancedDailyTalismanSlots(build('Thaumaturge', 8, one))).toBe(4);
        expect(getEnhancedDailyTalismanSlots(build('Thaumaturge', 14, [...one, feat('Elaborate Talisman Esoterica', 14)]))).toBe(6);
    });
    it('Ubiquitous Gadgets adds 2 to the gadget entry; Ubiquitous Snares doubles; Double Double sets batch 2', () => {
        expect(getCraftingEntryValue(build('Inventor', 8, [feat('Ubiquitous Gadgets', 8)]), 'gadgetSpecialist', 'maxSlots', 3)).toBe(5);
        expect(getCraftingEntryValue(build('Ranger', 16, [feat('Ubiquitous Snares', 16)]), 'snareSpecialist', 'maxSlots', 4)).toBe(8);
        expect(getCraftingEntryValue(build('Witch', 10, [feat('Double, Double', 10)]), 'cauldron', 'batchSize', 1)).toBe(2);
        expect(getCraftingEntryValue(build('Witch', 10, []), 'cauldron', 'batchSize', 1)).toBe(1);
    });
});

describe('Gadget Specialist daily gadgets', () => {
    it('0 without the feat; 2 trained, 3 master; +2 per Ubiquitous Gadgets take', () => {
        expect(getPreparedGadgetSlots(build('Inventor', 8, [feat('Ubiquitous Gadgets', 8)]))).toBe(0);
        const gs = feat('Gadget Specialist', 4);
        expect(getPreparedGadgetSlots(build('Inventor', 4, [gs]))).toBe(2);
        const master = build('Inventor', 8, [gs, feat('Ubiquitous Gadgets', 8)]);
        master.skills = master.skills.map(x => x.name.toLowerCase() === 'crafting' ? { ...x, proficiency: 'master' } : x);
        expect(getPreparedGadgetSlots(master)).toBe(5);
        const twice = { ...master, level: 14, feats: [...master.feats, feat('Ubiquitous Gadgets', 14)] };
        expect(getPreparedGadgetSlots(twice)).toBe(7);
    });
});

describe('Herbalist daily preparations', () => {
    const herbalist = (): Character => ({ ...createEmptyCharacter(), level: 2, feats: [feat('Herbalist Dedication', 2)] });

    it.each(['herbalist-dedication', '5CRt5Dy9eLv5LpRF'])('allows four individual items with feat ID %s, independent of Intelligence', featId => {
        const ch = herbalist();
        ch.feats[0].featId = featId;
        ch.abilityScores.int = 20;
        expect(getHerbalItemBatchSize(ch)).toBe(4);
    });

    it('defaults to the wilderness and subtracts two only when explicitly outside it', () => {
        const ch = herbalist();
        expect(getHerbalItemBatchSize(ch)).toBe(4);
        ch.crafting = { dailyItems: [], projects: [], herbalistPreparationsInWilderness: false };
        expect(getHerbalItemBatchSize(ch)).toBe(2);
        ch.crafting.herbalistPreparationsInWilderness = true;
        expect(getHerbalItemBatchSize(ch)).toBe(4);
    });

    it('ignores the dedication above the current level without deleting choices', () => {
        const ch = herbalist();
        ch.level = 1;
        expect(getHerbalItemBatchSize(ch)).toBe(0);
        expect(ch.feats).toHaveLength(1);
        ch.level = 2;
        expect(getHerbalItemBatchSize(ch)).toBe(4);
        expect(getHerbalItemBatchSize(createEmptyCharacter())).toBe(0);
    });

    it('applies Advanced Herbalism maxSlots upgrades once, including repeated takes', () => {
        const ch = herbalist();
        ch.level = 6;
        ch.feats.push(feat('Advanced Herbalism', 6), feat('Advanced Herbalism', 10));
        expect(getHerbalItemBatchSize(ch)).toBe(6);
        ch.level = 10;
        expect(getHerbalItemBatchSize(ch)).toBe(8);
        ch.crafting = { dailyItems: [], projects: [], herbalistPreparationsInWilderness: false };
        expect(getHerbalItemBatchSize(ch)).toBe(6);
    });
});

describe('prepared snares (multiply rules)', () => {
    const withCrafting = (ch: Character, proficiency: string): Character =>
        ({ ...ch, skills: [...(ch.skills || []).filter(s => s.name.toLowerCase() !== 'crafting'), { name: 'Crafting', proficiency }] } as Character);
    it('Snare Specialist: 4, 6 at master, 8 at legendary; Ubiquitous Snares doubles it', () => {
        const base = build('Ranger', 16, []);
        expect(getPreparedSnareSlots(withCrafting(base, 'trained'), 'snareSpecialist')).toBe(4);
        expect(getPreparedSnareSlots(withCrafting(base, 'master'), 'snareSpecialist')).toBe(6);
        const ubiq = build('Ranger', 16, [feat('Ubiquitous Snares', 16)]);
        expect(getPreparedSnareSlots(withCrafting(ubiq, 'trained'), 'snareSpecialist')).toBe(8);
        expect(getPreparedSnareSlots(withCrafting(ubiq, 'master'), 'snareSpecialist')).toBe(12);
        expect(getPreparedSnareSlots(withCrafting(ubiq, 'legendary'), 'snareSpecialist')).toBe(16);
    });
    it('Plentiful Snares doubles the Snarecrafter entry only', () => {
        const ch = withCrafting(build('Fighter', 12, [feat('Snarecrafter Dedication', 2), feat('Plentiful Snares', 12)]), 'trained');
        expect(getPreparedSnareSlots(ch, 'snarecrafter')).toBe(8);
        expect(getPreparedSnareSlots(ch, 'snareSpecialist')).toBe(4);
    });
});

describe('prepared snare entries (visibility)', () => {
    it('hidden without Snare Specialist / Snarecrafter Dedication', () => {
        expect(getPreparedSnareEntries(build('Ranger', 4, []))).toEqual([]);
    });
    it('Snare Specialist shows its entry with the computed slots', () => {
        const ch = build('Ranger', 16, [feat('Snare Specialist', 4), feat('Ubiquitous Snares', 16)]);
        expect(getPreparedSnareEntries(ch)).toEqual([{ entry: 'snareSpecialist', slots: getPreparedSnareSlots(ch, 'snareSpecialist') }]);
        expect(getPreparedSnareEntries(ch)[0].slots).toBeGreaterThanOrEqual(8);
    });
    it('Snarecrafter Dedication shows the snarecrafter entry only', () => {
        const ch = build('Fighter', 2, [feat('Snarecrafter Dedication', 2)]);
        const e = getPreparedSnareEntries(ch);
        expect(e.map(x => x.entry)).toEqual(['snarecrafter']);
        expect(e[0].slots).toBeGreaterThanOrEqual(4);
    });
});
