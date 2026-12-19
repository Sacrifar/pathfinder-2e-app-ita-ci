import { afterEach, describe, it, expect, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { classes } from '../../data';
import { getArmor, getWeapons } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createElement, mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';
import { InvestToggle } from './InvestToggle';
import { getHeroicApexDefault, isInvestableWeaponOrArmor, setApexChoice, toggleItemInvestment } from './InvestToggleLogic';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'en' }) }));

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level: 17, ...extra } as Character);

const soulcutter = getWeapons().find(w => w.name === 'Soulcutter (Heroic)')!;
const slithermaw = getArmor().find(a => a.name === "Slithermaw's Bane (Heroic)")!;
const soulEntry = (extra: Partial<EquippedItem> = {}): EquippedItem =>
    ({ id: soulcutter.id, instanceId: 'soul-1', name: soulcutter.name, bulk: 0, wielded: { hands: 2 }, ...extra } as EquippedItem);

describe('InvestToggle: weapons and armor (L-K16-4b)', () => {
    it('only weapons/armor with the invested trait are investable', () => {
        expect(isInvestableWeaponOrArmor(soulcutter)).toBe(true);
        expect(isInvestableWeaponOrArmor(slithermaw)).toBe(true);
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        expect(isInvestableWeaponOrArmor(longsword)).toBe(false);
        const leather = getArmor().find(a => a.name === 'Leather Armor')!;
        expect(isInvestableWeaponOrArmor(leather)).toBe(false);
    });

    it('toggle flips invested on the right entry only, and the recalculation raises the apex attribute', () => {
        const other = soulEntry({ instanceId: 'soul-2' });
        const ch = base({ equipment: [soulEntry(), other] });
        const off = toggleItemInvestment(ch, 'soul-1');
        expect(off.status).toBe('toggled');
        if (off.status !== 'toggled') return;
        expect(off.character.equipment[0].invested).toBe(true);
        expect(off.character.equipment[1].invested).toBeFalsy();
        // Soulcutter apex: Str to max(score + 2, 18)
        const before = toggleItemInvestment(off.character, 'soul-1');
        expect(before.status).toBe('toggled');
        if (before.status !== 'toggled') return;
        expect(before.character.equipment[0].invested).toBe(false);
        expect(off.character.abilityScores.str).toBe(Math.max(before.character.abilityScores.str + 4, 20));
    });

    it('armor: investing Slithermaw\'s Bane raises Con', () => {
        const entry = { id: slithermaw.id, instanceId: 'arm-1', name: slithermaw.name, bulk: 0, worn: true } as EquippedItem;
        const ch = base({ equipment: [entry], equippedArmor: slithermaw.id });
        const on = toggleItemInvestment(ch, 'arm-1');
        expect(on.status).toBe('toggled');
        if (on.status !== 'toggled') return;
        const off = toggleItemInvestment(on.character, 'arm-1');
        if (off.status !== 'toggled') throw new Error('expected toggle');
        expect(on.character.abilityScores.con).toBe(Math.max(off.character.abilityScores.con + 4, 20));
    });

    it('refuses investing past the investiture limit (same counter as the gear list)', () => {
        const full: EquippedItem[] = Array.from({ length: 10 }, (_, i) =>
            ({ id: `filler-${i}`, instanceId: `f-${i}`, name: `filler ${i}`, bulk: 0, invested: true } as EquippedItem));
        const ch = base({ equipment: [...full, soulEntry()] });
        const r = toggleItemInvestment(ch, 'soul-1');
        expect(r.status).toBe('limit');
        if (r.status === 'limit') expect(r.limit).toBeGreaterThanOrEqual(10);
        // un-investing is always allowed
        expect(toggleItemInvestment(ch, 'f-0').status).toBe('toggled');
    });

    it('unknown key: nothing happens', () => {
        expect(toggleItemInvestment(base({ equipment: [soulEntry()] }), 'nope').status).toBe('missing');
    });
});

// L-K16-4d: the apex attribute of a «Heroic» artifact is chosen on the entry (`apexChoice`), default = the item's own.
describe('setApexChoice (L-K16-4d)', () => {
    const fiend = getWeapons().find(w => w.name === 'Fiendbreaker (Heroic)')!;
    const fiendEntry = (extra: Partial<EquippedItem> = {}): EquippedItem =>
        ({ id: fiend.id, instanceId: 'fiend-1', name: fiend.name, bulk: 0, wielded: { hands: fiend.hands as 1 | 2 }, invested: true, ...extra } as EquippedItem);
    const longsword = getWeapons().find(w => w.name === 'Longsword')!;

    it('choosing Cha on Fiendbreaker saves apexChoice and Cha rises after the recalculation (Wis does not)', () => {
        const ch = base({ equipment: [fiendEntry()] });
        const before = recalculateCharacter(ch);
        const after = setApexChoice(ch, 'fiend-1', 'cha');
        expect(after.equipment[0].apexChoice).toBe('cha');
        // the apex item sets the chosen attribute to max(score + 4, 20); the item's own attribute (Wis) is no longer raised
        const unraisedCha = recalculateCharacter({ ...ch, equipment: [fiendEntry({ invested: false })] }).abilityScores.cha;
        expect(after.abilityScores.cha).toBe(Math.max(unraisedCha + 4, 20));
        expect(after.abilityScores.cha).toBeGreaterThan(unraisedCha);
        expect(after.abilityScores.wis).toBeLessThan(before.abilityScores.wis);
    });

    it('choosing the item\'s own attribute (Wis) again clears apexChoice and restores the default raise', () => {
        const chosen = setApexChoice(base({ equipment: [fiendEntry()] }), 'fiend-1', 'cha');
        expect(chosen.equipment[0].apexChoice).toBe('cha');
        const back = setApexChoice(chosen, 'fiend-1', 'wis');
        expect('apexChoice' in back.equipment[0]).toBe(false);
        expect(back.abilityScores.wis).toBe(recalculateCharacter(base({ equipment: [fiendEntry()] })).abilityScores.wis);
    });

    it('an item that is not Heroic (Longsword) or an unknown key: the character is returned unchanged', () => {
        const ch = base({ equipment: [{ id: longsword.id, instanceId: 'ls-1', name: longsword.name, bulk: 0, wielded: { hands: 1 } } as EquippedItem] });
        expect(setApexChoice(ch, 'ls-1', 'cha')).toBe(ch);
        expect(setApexChoice(ch, 'nope', 'cha')).toBe(ch);
        expect(getHeroicApexDefault(longsword)).toBeUndefined();
        expect(getHeroicApexDefault(fiend)).toBe('wis');
    });
});

describe('InvestToggle: apex attribute select (L-K16-4d)', () => {
    const fiend = getWeapons().find(w => w.name === 'Fiendbreaker (Heroic)')!;
    const longsword = getWeapons().find(w => w.name === 'Longsword')!;
    const entry = (w: { id: string; name: string }): EquippedItem =>
        ({ id: w.id, instanceId: `${w.id}-1`, name: w.name, bulk: 0, wielded: { hands: 1 }, invested: true } as EquippedItem);
    let root: FakeRoot | undefined;
    afterEach(() => { root?.unmount(); root = undefined; });

    const mount = (item: EquippedItem, onCharacterUpdate = vi.fn()) => {
        const character = base({ equipment: [item] });
        root = mountFake();
        root.render(createElement(InvestToggle, { item, character, onCharacterUpdate }));
        return { character, onCharacterUpdate };
    };

    it('a Heroic item shows the six attributes, defaulting to its own (Wis), next to the Invested button', () => {
        mount(entry(fiend));
        const selects = root!.find('select');
        expect(selects).toHaveLength(1);
        expect(root!.find('option').map(o => o.attributes.value)).toEqual(['str', 'dex', 'con', 'int', 'wis', 'cha']);
        expect(root!.props(selects[0]).value).toBe('wis');
        expect(root!.find('button')).toHaveLength(1);
    });

    it('a non-Heroic item has no select', () => {
        mount(entry(longsword));
        expect(root!.find('select')).toHaveLength(0);
        expect(root!.find('button')).toHaveLength(1);
    });

    it('a saved choice is shown as selected', () => {
        mount({ ...entry(fiend), apexChoice: 'cha' } as EquippedItem);
        expect(root!.props(root!.find('select')[0]).value).toBe('cha');
    });

    it('changing the select calls the handler with the recalculated character carrying apexChoice', () => {
        const { onCharacterUpdate } = mount(entry(fiend));
        const onChange = root!.props(root!.find('select')[0]).onChange as (ev: unknown) => void;
        onChange({ target: { value: 'cha' } });
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        const updated = onCharacterUpdate.mock.calls[0][0] as Character;
        expect(updated.equipment[0].apexChoice).toBe('cha');
    });
});
