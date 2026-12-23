import { describe, expect, it } from 'vitest';
import { getFeatById, getGear, getWeapons } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { applyFeatSelection, clearFeatSlotType } from './featSelection';
import { removeExtraFeatSlot } from './customSlotRemoval';
import { parseGrantedItems } from './featChoices';
import { recalculateCharacter } from './characterRecalculator';
import { hasCraftingTab } from './sheetTabs';
import {
    confirmAlchemicalCraftingFormula,
    getAlchemicalCraftingFeatIndex,
    getAlchemicalCraftingFormulaChoices,
    getAlchemicalCraftingFormulaOptions,
    getAlchemicalCraftingFormulaRules,
    getCraftingFormulaItems,
} from './alchemicalCraftingFormulas';

const character = (featId = 'alchemical-crafting'): Character => ({
    ...createEmptyCharacter(),
    feats: [{ featId, level: 1, source: 'skill', choiceMap: { unrelated: 'keep' } }],
});
const options = getAlchemicalCraftingFormulaOptions();

describe('Alchemical Crafting formula choices', () => {
    it.each(['clear', 'custom'])('R9 restores all four answers after %s slot removal', mode => {
        const ids = options.slice(0, 4).map(item => item.id);
        let c = character();
        c.feats[0] = { ...c.feats[0], slotType: 'skill', customSlot: mode === 'custom' };
        if (mode === 'custom') c.extraFeatSlots = [{ type: 'skill', level: 1 }];
        ids.forEach((id, i) => { c = confirmAlchemicalCraftingFormula(c, i, id); });
        const removed = mode === 'custom' ? removeExtraFeatSlot(c, 0) : clearFeatSlotType(c, 'skill')!;
        expect(getAlchemicalCraftingFeatIndex(removed)).toBe(-1);
        const restored = applyFeatSelection(recalculateCharacter(removed), {
            feat: getFeatById('alchemical-crafting')!, level: 1, source: 'skill', slotType: 'skill', grantedItems: [],
        }, 0)!;
        expect(getAlchemicalCraftingFormulaChoices(restored)).toEqual(ids);
        expect(restored.formulas).toEqual(ids);
    });

    it.each(['alchemical-crafting', 'is3Oz9wt11lNq62K'])('recognizes %s without granting anything automatically', featId => {
        const ch = character(featId);
        const snapshot = JSON.stringify(ch);
        expect(getAlchemicalCraftingFeatIndex(ch)).toBe(0);
        expect(hasCraftingTab(ch)).toBe(true);
        expect(getAlchemicalCraftingFormulaChoices(ch)).toEqual(['', '', '', '']);
        expect(options.length).toBeGreaterThan(4);
        expect(JSON.stringify(ch)).toBe(snapshot);
        expect(ch.formulas || []).toEqual([]);
    });

    it('offers exactly common 1st-level alchemical items, including bombs stored as weapons', () => {
        const eligible = [...getGear(), ...getWeapons()].filter(item =>
            item.level === 1 && item.rarity === 'common' && item.traits.includes('alchemical'));
        expect(options.map(item => item.id).sort()).toEqual(eligible.map(item => item.id).sort());
        expect(new Set(options.map(item => item.id)).size).toBe(options.length);
        const bomb = options.find(item => item.name === 'Acid Flask (Lesser)');
        expect(bomb).toBeDefined();
        expect(getCraftingFormulaItems().find(item => item.id === bomb!.id)).toEqual(bomb);
    });

    it('confirms four independent slots, keeps existing formulas and does not mutate the input', () => {
        const initial = { ...character(), formulas: ['existing-formula'] };
        const snapshot = JSON.stringify(initial);
        const ids = options.slice(0, 4).map(item => item.id);
        let ch: Character = initial;
        // Slots can be answered in any order, with no compacting or shifting of saved values.
        for (const slot of [2, 0, 3, 1]) {
            ch = confirmAlchemicalCraftingFormula(ch, slot, ids[slot]);
            expect(getAlchemicalCraftingFormulaChoices(ch)[slot]).toBe(ids[slot]);
        }
        expect(ch.formulas).toHaveLength(5);
        expect(ch.formulas).toEqual(expect.arrayContaining(['existing-formula', ...ids]));
        expect(getAlchemicalCraftingFormulaChoices(ch)).toEqual(ids);
        expect(ch.feats[0].choiceMap?.unrelated).toBe('keep');
        expect(JSON.stringify(initial)).toBe(snapshot);
        expect(confirmAlchemicalCraftingFormula(ch, 0, ids[0])).toBe(ch);
    });

    it('rejects duplicates in other slots and formulas already in the book', () => {
        const ch = confirmAlchemicalCraftingFormula(character(), 0, options[0].id);
        expect(confirmAlchemicalCraftingFormula(ch, 1, options[0].id)).toBe(ch);
        const known = { ...ch, formulas: [...ch.formulas!, options[1].id] };
        expect(confirmAlchemicalCraftingFormula(known, 1, options[1].id)).toBe(known);
        // A manually removed formula still occupies its original slot.
        const removed = { ...ch, formulas: [] };
        expect(confirmAlchemicalCraftingFormula(removed, 1, options[0].id)).toBe(removed);
        expect(confirmAlchemicalCraftingFormula(removed, 0, options[0].id).formulas).toEqual([options[0].id]);
    });

    it.each([-1, 4, 5, 0.5, NaN])('rejects invalid slot %s', slot => {
        const ch = character();
        expect(confirmAlchemicalCraftingFormula(ch, slot, options[0].id)).toBe(ch);
    });

    it('rejects missing feats, missing items, other levels, non-common items and non-alchemical items', () => {
        const missingFeat = createEmptyCharacter();
        expect(getAlchemicalCraftingFeatIndex(missingFeat)).toBe(-1);
        expect(hasCraftingTab(missingFeat)).toBe(false);
        expect(confirmAlchemicalCraftingFormula(missingFeat, 0, options[0].id)).toBe(missingFeat);
        const ch = character();
        const items = getCraftingFormulaItems();
        const invalid = [
            'missing-item',
            items.find(item => item.traits.includes('alchemical') && item.level > 1)!.id,
            items.find(item => item.traits.includes('alchemical') && item.level === 0)!.id,
            items.find(item => item.traits.includes('alchemical') && item.level === 1 && item.rarity !== 'common')!.id,
            items.find(item => !item.traits.includes('alchemical') && item.level === 1)!.id,
        ];
        for (const id of invalid) expect(confirmAlchemicalCraftingFormula(ch, 0, id)).toBe(ch);
    });

    it('replaces only the explicitly confirmed slot and its previous formula', () => {
        let ch: Character = { ...character(), formulas: ['unrelated-formula'] };
        ch = confirmAlchemicalCraftingFormula(ch, 0, options[0].id);
        ch = confirmAlchemicalCraftingFormula(ch, 1, options[1].id);
        const changed = confirmAlchemicalCraftingFormula(ch, 0, options[2].id);
        expect(getAlchemicalCraftingFormulaChoices(changed)).toEqual([options[2].id, options[1].id, '', '']);
        expect(changed.formulas).toEqual(['unrelated-formula', options[1].id, options[2].id]);
        expect(ch.formulas).toContain(options[0].id);
    });

    it('works with Alchemical Crafting granted by Herbalist Dedication and preserves choices on level changes', () => {
        const feat = getFeatById('herbalist-dedication')!;
        // Dedizione a mano in slot 'archetype' = serve Archetipo Gratuito acceso (altrimenti il talento e' inattivo)
        const fa = createEmptyCharacter();
        let ch = applyFeatSelection({ ...fa, level: 2, variantRules: { ...fa.variantRules, freeArchetype: true } }, {
            feat, level: 2, source: 'class', slotType: 'archetype', grantedItems: parseGrantedItems(feat),
        }, 0)!;
        const index = getAlchemicalCraftingFeatIndex(ch);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(ch.feats[index]).toMatchObject({ source: 'bonus', grantedBy: 'herbalist-dedication' });
        expect(ch.formulas || []).toEqual([]);
        expect(ch.skills.find(skill => skill.name.toLowerCase() === 'crafting')?.proficiency || 'untrained').toBe('untrained');
        expect(hasCraftingTab(ch)).toBe(true);
        const ids = getAlchemicalCraftingFormulaOptions(ch).slice(0, 4).map(item => item.id);
        for (const [slot, id] of ids.entries()) ch = confirmAlchemicalCraftingFormula(ch, slot, id);
        for (const level of [1, 20, 2]) {
            ch = recalculateCharacter({ ...ch, level });
            expect(getAlchemicalCraftingFormulaChoices(ch)).toEqual(ids);
            expect(ch.formulas).toEqual(ids);
            expect(ch.feats[getAlchemicalCraftingFeatIndex(ch)].choiceMap?.alchemicalCraftingFormula4).toBe(ids[3]);
        }
        expect(getAlchemicalCraftingFormulaChoices(JSON.parse(JSON.stringify(ch)))).toEqual(ids);
    });
});

function grantedCharacter(source: string): Character {
    return {
        ...createEmptyCharacter(), level: 2,
        feats: [
            { featId: source, level: 2, source: 'class' },
            { featId: 'alchemical-crafting', level: 2, source: 'bonus', grantedBy: source },
        ],
    };
}

describe('formula permissions from granting feats', () => {
    it.each([
        ['herbalist-dedication', 'herbalist'],
        ['skilled-herbalist', 'skilledHerbalist'],
        ['wandering-chef-dedication', 'wanderingChef'],
        ['poisoner-dedication', 'poisoner'],
    ])('resolves %s and its grant using both slugs and Foundry IDs', (slug, rule) => {
        const feat = getFeatById(slug)!;
        expect(feat.rawId).toBeTruthy();
        for (const id of [slug, feat.rawId!]) {
            const ch = grantedCharacter(id);
            ch.feats[1].featId = 'is3Oz9wt11lNq62K';
            expect(getAlchemicalCraftingFormulaRules(ch)).toEqual([rule]);
            expect(getAlchemicalCraftingFormulaOptions(ch).map(item => item.id))
                .toEqual(getAlchemicalCraftingFormulaOptions(grantedCharacter(slug)).map(item => item.id));
        }
    });

    it('offers all and only alchemical healing consumables for Herbalist, including other levels and rarities', () => {
        const ch = grantedCharacter('herbalist-dedication');
        const actual = getAlchemicalCraftingFormulaOptions(ch);
        const eligible = getCraftingFormulaItems().filter(item =>
            ['alchemical', 'healing', 'consumable'].every(trait => item.traits.includes(trait)));
        expect(actual).toEqual(eligible);
        expect(actual.some(item => item.level > ch.level)).toBe(true);
        expect(actual.some(item => item.rarity !== 'common')).toBe(true);
        const uncommon = actual.find(item => item.rarity !== 'common')!;
        expect(confirmAlchemicalCraftingFormula(ch, 0, uncommon.id).formulas).toContain(uncommon.id);
        const bomb = options.find(item => item.name === 'Acid Flask (Lesser)')!;
        expect(confirmAlchemicalCraftingFormula(ch, 0, bomb.id)).toBe(ch);
    });

    it('restricts Skilled Herbalist to three named formulas and a free common 1st-level fourth choice', () => {
        const initial = grantedCharacter('skilled-herbalist');
        let ch = initial;
        const snapshot = JSON.stringify(initial);
        const names = ['Antidote (Lesser)', 'Antiplague (Lesser)', 'Elixir of Life (Minor)'];
        const bomb = options.find(item => item.name === 'Acid Flask (Lesser)')!;
        for (const [slot, name] of names.entries()) {
            const allowed = getAlchemicalCraftingFormulaOptions(ch, slot);
            expect(allowed.map(item => item.name)).toEqual([name]);
            expect(confirmAlchemicalCraftingFormula(ch, slot, bomb.id)).toBe(ch);
            const changed = confirmAlchemicalCraftingFormula(ch, slot, allowed[0].id);
            expect(changed).not.toBe(ch);
            ch = changed;
        }
        expect(getAlchemicalCraftingFormulaOptions(ch, 3)).toEqual(options);
        ch = confirmAlchemicalCraftingFormula(ch, 3, bomb.id);
        expect(ch.formulas).toHaveLength(4);
        expect(JSON.stringify(initial)).toBe(snapshot);
    });

    it('uses Foundry food tags for Wandering Chef, preserving the common rarity and allowing level 2', () => {
        const ch = grantedCharacter('wandering-chef-dedication');
        const expected = getGear().filter(item => item.traits.includes('alchemical')
            && item.otherTags?.includes('alchemical-food') && [1, 2].includes(item.level) && item.rarity === 'common');
        const actual = getAlchemicalCraftingFormulaOptions(ch);
        expect(actual).toEqual(expected);
        const waffles = actual.find(item => item.name === 'Cooperative Waffles')!;
        expect(waffles).toBeDefined();
        expect(waffles.level).toBe(2);
        expect(confirmAlchemicalCraftingFormula(ch, 0, waffles.id).formulas).toContain(waffles.id);
        const invalid = getGear().filter(item => item.otherTags?.includes('alchemical-food')
            && (item.level > 2 || item.rarity !== 'common'));
        expect(invalid.length).toBeGreaterThan(0);
        for (const item of invalid) expect(confirmAlchemicalCraftingFormula(ch, 0, item.id)).toBe(ch);
    });

    it('offers only alchemical poison consumables for Poisoner, including bombs and higher-level poisons', () => {
        const ch = grantedCharacter('poisoner-dedication');
        const actual = getAlchemicalCraftingFormulaOptions(ch);
        expect(actual).toEqual(getCraftingFormulaItems().filter(item =>
            ['alchemical', 'poison', 'consumable'].every(trait => item.traits.includes(trait))));
        expect(actual.some(item => getWeapons().some(weapon => weapon.id === item.id))).toBe(true);
        expect(actual.some(item => item.level > 1 && item.rarity !== 'common')).toBe(true);
        const healing = options.find(item => item.name === 'Elixir of Life (Minor)')!;
        expect(confirmAlchemicalCraftingFormula(ch, 0, healing.id)).toBe(ch);
    });

    it('unites owned grants without adding unrestricted options or duplicate items', () => {
        const ch = grantedCharacter('herbalist-dedication');
        ch.feats.push({ featId: 'poisoner-dedication', level: 2, source: 'class' });
        const actual = getAlchemicalCraftingFormulaOptions(ch);
        const expectedIds = new Set([
            ...getAlchemicalCraftingFormulaOptions(grantedCharacter('herbalist-dedication')),
            ...getAlchemicalCraftingFormulaOptions(grantedCharacter('poisoner-dedication')),
        ].map(item => item.id));
        expect(new Set(actual.map(item => item.id))).toEqual(expectedIds);
        expect(actual).toHaveLength(expectedIds.size);
        const bomb = options.find(item => item.name === 'Acid Flask (Lesser)')!;
        expect(actual.some(item => item.id === bomb.id)).toBe(false);
    });

    it('includes standard options for an independent Alchemical Crafting selection alongside a restricted grant', () => {
        const ch = grantedCharacter('herbalist-dedication');
        ch.feats[1] = character().feats[0];
        const actual = getAlchemicalCraftingFormulaOptions(ch);
        expect(getAlchemicalCraftingFormulaRules(ch)).toEqual(['herbalist', 'standard']);
        expect(actual).toEqual(expect.arrayContaining(options));
        expect(actual.some(item => item.level > 1 && item.traits.includes('healing'))).toBe(true);
    });

    it('infers restricted legacy bonus grants without grantedBy and keeps unfamiliar grants standard', () => {
        const ch = grantedCharacter('herbalist-dedication');
        delete ch.feats[1].grantedBy;
        expect(getAlchemicalCraftingFormulaRules(ch)).toEqual(['herbalist']);
        expect(getAlchemicalCraftingFormulaOptions(grantedCharacter('unknown-source'))).toEqual(options);
        expect(getAlchemicalCraftingFormulaOptions(grantedCharacter('alchemical-scholar'))).toEqual(options);
    });

    it.each(['medical-researcher', 'monster-crafting', 'rune-singer', 'snarecrafter-dedication', 'LlA78rVpi6F85CWG', 'communal-crafting'])(
        '%s does not change the four Alchemical Crafting formulas', slug => {
            const ch = character();
            ch.feats.push({ featId: getFeatById(slug)!.rawId!, source: 'class', level: 2 });
            expect(getAlchemicalCraftingFormulaRules(ch)).toEqual(['standard']);
            expect(getAlchemicalCraftingFormulaOptions(ch)).toEqual(options);
        },
    );

    it('preserves saved formulas when grants change and validates new choices against the new source', () => {
        const original = grantedCharacter('herbalist-dedication');
        const healing = getAlchemicalCraftingFormulaOptions(original).find(item => item.level > 1)!;
        const saved = confirmAlchemicalCraftingFormula(original, 0, healing.id);
        const changed: Character = {
            ...saved,
            feats: saved.feats.map((feat, index) => index === 0
                ? { ...feat, featId: 'wandering-chef-dedication' }
                : { ...feat, grantedBy: 'wandering-chef-dedication' }),
        };
        const snapshot = JSON.stringify(changed);
        expect(getAlchemicalCraftingFormulaChoices(changed)[0]).toBe(healing.id);
        getAlchemicalCraftingFormulaOptions(changed);
        expect(JSON.stringify(changed)).toBe(snapshot);
        expect(changed.formulas).toContain(healing.id);
        expect(confirmAlchemicalCraftingFormula(changed, 1, healing.id)).toBe(changed);
    });
});
