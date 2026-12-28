import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes, backgrounds } from '../data';
import {
    resolveAncestryHP,
    resolveSenses,
    dedupeLanguages,
    computeLanguages,
    resolveLoreSkills,
    backgroundHasFreeLoreChoice,
    additionalLoreProficiency,
    normalizeLoreName,
    heritageNeedsSkillChoice,
    isAncestryFeatInvalid,
} from './ancestryBackgroundEffects';
import { recalculateCharacter, getSkillProficienciesBeforeIncrease } from './characterRecalculator';
import { checkPrerequisites } from './prereqValidator';
import { getHeritages } from '../data/pf2e-loader';
import { calculateSkills } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';

const ancestryId = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritageId = (name: string) => getHeritages().find(h => h.name === name)!.id;
const classId = (name: string) => classes.find(c => c.name === name)!.id;

function baseCharacter(over: Partial<Character> = {}): Character {
    return {
        ...createEmptyCharacter(),
        classId: classId('Fighter'),
        level: 1,
        ...over,
    } as Character;
}

describe('heritage HP', () => {
    it('overrides ancestry HP with Foundry ancestryhp rules', () => {
        expect(resolveAncestryHP(6, [{ key: 'ActiveEffectLike', mode: 'override', path: 'system.attributes.ancestryhp', value: 10 }])).toBe(10);
        expect(resolveAncestryHP(8, [{ key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.attributes.ancestryhp', value: 6 }])).toBe(8);
    });

    it('Unbreakable Goblin gives 10 ancestry HP in the recalculator', () => {
        const plain = recalculateCharacter(baseCharacter({ ancestryId: ancestryId('Goblin') }));
        const unbreakable = recalculateCharacter(baseCharacter({ ancestryId: ancestryId('Goblin'), heritageId: heritageId('Unbreakable Goblin') }));
        expect(unbreakable.hitPoints.max - plain.hitPoints.max).toBe(4); // 10 - 6
    });
});

describe('senses', () => {
    it('uses ancestry vision and heritage upgrades', () => {
        expect(resolveSenses('normal', [])).toEqual([]);
        expect(resolveSenses('low-light-vision', [])).toEqual(['low-light-vision']);
        expect(resolveSenses('low-light-vision', [{ key: 'Sense', selector: 'darkvision' }])).toEqual(['darkvision']);
        expect(resolveSenses('normal', [{ key: 'Sense', selector: 'darkvision', predicate: ['self:low-light-vision:from-ancestry'] }])).toEqual([]);
    });

    it('Cavern Elf has darkvision, plain Elf low-light vision', () => {
        const elf = recalculateCharacter(baseCharacter({ ancestryId: ancestryId('Elf') }));
        const cavern = recalculateCharacter(baseCharacter({ ancestryId: ancestryId('Elf'), heritageId: heritageId('Cavern Elf') }));
        expect(elf.senses).toEqual(['low-light-vision']);
        expect(cavern.senses).toEqual(['darkvision']);
    });
});

describe('languages', () => {
    it('dedupes case-insensitively and capitalises', () => {
        expect(dedupeLanguages(['common', 'Common', 'COMMON', 'goblin'])).toEqual(['Common', 'Goblin']);
    });

    it('does not invent placeholder languages for Int bonus slots', () => {
        const r = computeLanguages({ ancestryLanguages: ['common', 'goblin'], heritageGranted: [], featGranted: [], intMod: 2 });
        expect(r.languages).toEqual(['Common', 'Goblin']);
        expect(r.unassignedSlots).toBe(2);
        const chosen = computeLanguages({ ancestryLanguages: ['common'], heritageGranted: [], featGranted: [], intMod: 2, chosenLanguages: ['common', 'Dwarven'] });
        expect(chosen.languages).toEqual(['Common', 'Dwarven']);
        expect(chosen.unassignedSlots).toBe(1);
    });

    it('recalculator lists Common once', () => {
        const c = recalculateCharacter(baseCharacter({
            ancestryId: ancestryId('Human'),
            abilityScores: { str: 10, dex: 10, con: 10, int: 14, wis: 10, cha: 10 },
        }));
        expect(c.languages!.filter(l => l.toLowerCase() === 'common')).toHaveLength(1);
        expect(c.unassignedLanguageSlots).toBeGreaterThanOrEqual(1);
    });
});

describe('lore skills', () => {
    it('loads Herbalist as a fixed Lore, not a free Lore choice', () => {
        const herbalist = backgrounds.find(b => b.name === 'Herbalist')!;
        expect(herbalist.loreOptions).toEqual(['Herbalism Lore']);
        expect(backgroundHasFreeLoreChoice(herbalist.description, herbalist.loreOptions)).toBe(false);
        expect(backgroundHasFreeLoreChoice(herbalist.description, [])).toBe(false);
        expect(normalizeLoreName('Herbalism Lore')).toBe('Herbalism Lore');
        expect(resolveLoreSkills(baseCharacter({ backgroundLoreChoice: 'Sailing Lore' }), {
            backgroundLoreOptions: herbalist.loreOptions,
        })).toEqual([{ name: 'Herbalism Lore', ability: 'int', proficiency: 'trained' }]);
    });

    it.each([1, 7, 20])('Herbalist at level %i trains only its named Lore and Nature', level => {
        const herbalist = backgrounds.find(b => b.name === 'Herbalist')!;
        const character = recalculateCharacter(baseCharacter({
            backgroundId: herbalist.id, level, backgroundLoreChoice: 'Sailing Lore',
            skills: [{ name: 'Lore', ability: 'int', proficiency: 'trained' }],
        }));
        expect(character.skills.filter(s => /\blore$/i.test(s.name))).toEqual([
            { name: 'Herbalism Lore', ability: 'int', proficiency: 'trained' },
        ]);
        expect(character.skills.find(s => s.name === 'Nature')?.proficiency).toBe('trained');
        const displayed = calculateSkills(character, calculateConditionPenalties([]), getArmorPenalties(0, null));
        expect(displayed.some(s => s.id === 'lore')).toBe(false);
        expect(displayed.find(s => s.name === 'Herbalism Lore')?.modifier).toBe(level + 2);
    });

    it('preserves explicit Herbalism Lore increases when lowering and restoring the level', () => {
        const herbalist = backgrounds.find(b => b.name === 'Herbalist')!;
        const high = recalculateCharacter(baseCharacter({
            backgroundId: herbalist.id, level: 7, skillIncreases: { 3: 'Herbalism Lore', 7: 'Herbalism Lore' },
        }));
        expect(high.skills.find(s => s.name === 'Herbalism Lore')?.proficiency).toBe('master');
        const low = recalculateCharacter({ ...high, level: 1 });
        expect(low.skills.find(s => s.name === 'Herbalism Lore')?.proficiency).toBe('trained');
        expect(recalculateCharacter({ ...low, level: 7 }).skills.find(s => s.name === 'Herbalism Lore')?.proficiency).toBe('master');
    });

    it('Additional Lore scales: trained, expert 3, master 7, legendary 15', () => {
        expect(additionalLoreProficiency(1)).toBe('trained');
        expect(additionalLoreProficiency(3)).toBe('expert');
        expect(additionalLoreProficiency(7)).toBe('master');
        expect(additionalLoreProficiency(15)).toBe('legendary');
    });

    it('creates lore skills from the background and the Additional Lore feat', () => {
        const ch = baseCharacter({
            level: 7,
            feats: [{ featId: 'additional-lore', level: 1, source: 'skill', choices: ['sailing'] }],
        });
        const lores = resolveLoreSkills(ch, { backgroundLoreOptions: ['Warfare Lore'] });
        expect(lores.map(l => [l.name, l.proficiency])).toEqual([['Warfare Lore', 'trained'], ['Sailing Lore', 'master']]);
    });

    it('background with several lores uses the chosen one', () => {
        const ch = baseCharacter({ backgroundLoreChoice: 'Goka Lore' });
        const lores = resolveLoreSkills(ch, { backgroundLoreOptions: ['Axis Lore', 'Gladiatorial Lore', 'Goka Lore'] });
        expect(lores.map(l => l.name)).toEqual(['Goka Lore']);
    });
});

describe('free-text background lore', () => {
    it('adds the typed lore as trained when the background has no lore options', () => {
        const ch = baseCharacter({ backgroundLoreChoice: 'Saloon Lore' });
        expect(resolveLoreSkills(ch, { backgroundLoreOptions: [], backgroundFreeLore: true }).map(l => [l.name, l.proficiency])).toEqual([['Saloon Lore', 'trained']]);
        expect(resolveLoreSkills(ch, { backgroundLoreOptions: [] })).toEqual([]);
    });

    it('detects the free-lore backgrounds in the data', () => {
        const free = (backgrounds as Array<{ name: string; description: string; loreOptions: string[] }>)
            .filter(b => backgroundHasFreeLoreChoice(b.description, b.loreOptions)).map(b => b.name);
        for (const n of ['Saloon Entertainer', 'Favored', 'Gossip', 'Anti-Magical', 'Post Guard of All Trades']) expect(free).toContain(n);
        expect(free).not.toContain('Guard');
        expect(free).not.toContain('Squire');
        expect(free).not.toContain('Herbalist');
    });

    it('recalculation applies the typed lore of Saloon Entertainer', () => {
        const bg = (backgrounds as Array<{ id: string; name: string }>).find(b => b.name === 'Saloon Entertainer')!;
        const ch = recalculateCharacter({ ...baseCharacter(), backgroundId: bg.id, backgroundLoreChoice: 'Saloon Lore' } as Character);
        expect(ch.skills.find(s => s.name === 'Saloon Lore')?.proficiency).toBe('trained');
    });
});

describe('Skilled Human and prerequisites', () => {
    it('Skilled Human needs a skill choice, trained then expert at 5', () => {
        const rules = getHeritages().find(h => h.name === 'Skilled Human')!.rules;
        expect(heritageNeedsSkillChoice(rules)).toBe(true);
        const base = { ancestryId: ancestryId('Human'), heritageId: heritageId('Skilled Human'), heritageSkillChoice: 'stealth' };
        const l1 = recalculateCharacter(baseCharacter({ ...base, level: 1 }));
        const l5 = recalculateCharacter(baseCharacter({ ...base, level: 5 }));
        expect(l1.skills.find(s => s.name === 'Stealth')!.proficiency).toBe('trained');
        expect(l5.skills.find(s => s.name === 'Stealth')!.proficiency).toBe('expert');
    });

    it('heritage prerequisites are met with the heritage selected', () => {
        const feat = { prerequisites: ['unbreakable goblin heritage'], level: 1 };
        const goblin = baseCharacter({ ancestryId: ancestryId('Goblin'), heritageId: heritageId('Unbreakable Goblin') });
        const other = baseCharacter({ ancestryId: ancestryId('Goblin'), heritageId: heritageId('Charhide Goblin') });
        expect(checkPrerequisites(feat, goblin).met).toBe(true);
        expect(checkPrerequisites(feat, other).met).toBe(false);
    });

    it('flags ancestry feats of another ancestry as invalid', () => {
        const names = ancestries.map(a => a.name.toLowerCase());
        expect(isAncestryFeatInvalid('ancestry', ['goblin'], 'Elf', [], names)).toBe(true);
        expect(isAncestryFeatInvalid('ancestry', ['goblin'], 'Goblin', [], names)).toBe(false);
        expect(isAncestryFeatInvalid('class', ['goblin'], 'Elf', [], names)).toBe(false);
    });
});

describe('skill increase rank at level', () => {
    it('computes ranks from before that slot, not from the final state', () => {
        const ch = baseCharacter({
            level: 9,
            skills: [],
            skillIncreases: { 3: 'athletics', 7: 'athletics' },
            manualSkillTraining: ['Athletics'],
        });
        const rankBefore = (level: number) =>
            getSkillProficienciesBeforeIncrease(ch, level).find(s => s.name === 'Athletics')!.proficiency;
        const finalRank = recalculateCharacter(ch).skills.find(s => s.name === 'Athletics')!.proficiency;
        expect(finalRank).toBe('master');
        expect(rankBefore(3)).toBe('trained');
        expect(rankBefore(7)).toBe('expert');
    });
});

describe('weapon familiarity', () => {
    it('Elven Weapon Familiarity treats martial elf weapons as simple; Unconventional Weaponry the chosen weapon', async () => {
        const { getWeaponProficiencyIndexForWeapon } = await import('./weaponFamiliarity');
        const ch = baseCharacter({
            weaponProficiencies: [{ category: 'simple', proficiency: 'trained' }],
            feats: [
                { featId: '4NKyZVkmWjDyyIYZ', level: 1, source: 'ancestry' },
                { featId: 'unconventional-weaponry', level: 1, source: 'ancestry', choices: ['Katana'] },
            ],
        });
        expect(getWeaponProficiencyIndexForWeapon(ch, { name: 'Longbow', category: 'martial', traits: [] })).toBe(1);
        expect(getWeaponProficiencyIndexForWeapon(ch, { name: 'Katana', category: 'martial', traits: [] })).toBe(1);
        expect(getWeaponProficiencyIndexForWeapon(ch, { name: 'Greatsword', category: 'martial', traits: [] })).toBe(0);
    });
});
