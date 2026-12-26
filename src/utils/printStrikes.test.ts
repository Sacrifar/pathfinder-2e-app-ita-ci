import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getWeapons, getShields } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getStrikeRows } from './printStrikes';

// Expected values are worked out by hand from the PF2e rules (level + rank + ability + item bonus, MAP -5/-10 or
// agile -4/-8), not copied from the code under test.
const abilities = (str: number, dex: number) => ({ str, dex, con: 10, int: 10, wis: 10, cha: 10 });
const proficiencies = (rank: 'trained' | 'expert') => [
    { category: 'unarmed', proficiency: rank },
    { category: 'simple', proficiency: rank },
    { category: 'martial', proficiency: rank },
] as Character['weaponProficiencies'];

const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;

describe('getStrikeRows (print sheet)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Cleric L5, Str 10/Dex 10, trained: Fist +7/+3/-1 (agile) for 1d4 bludgeoning (1d4 contundente in Italian)', () => {
        // attack = level 5 + trained 2 + modifier 0 = 7; agile MAP -4/-8
        const cleric: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 5,
            abilityScores: abilities(10, 10), weaponProficiencies: proficiencies('trained'),
        };
        const rows = getStrikeRows(cleric, { language: 'en' });
        const fist = rows.find(r => r.name === 'Fist')!;
        expect(fist).toBeDefined();
        expect(fist.kind).toBe('melee');
        expect(fist.attackBonus).toBe(7);
        expect(fist.attackWithMAP).toBe('+7/+3/-1');
        expect(fist.damage).toBe('1d4 bludgeoning');
        expect(fist.traits).toEqual(expect.arrayContaining(['Agile', 'Finesse']));
        expect(rows.map(r => r.name)).toEqual(['Fist']); // no weapon, no shield: only the Fist
        // the Italian sheet names the same Strike "Pugno" with the same numbers
        const itRow = getStrikeRows(cleric, { language: 'it' }).find(r => r.name === 'Pugno')!;
        expect(itRow.attackWithMAP).toBe('+7/+3/-1');
        expect(itRow.damage).toBe('1d4 contundente');
        expect(fist.critSpecEnabled).toBe(false); // a Cleric's Fist has no critical specialization
    });

    it('Monk L5: the Fist gets its critical specialization automatically (critSpecEnabled)', () => {
        const monk: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level: 5,
            abilityScores: abilities(10, 10), weaponProficiencies: proficiencies('expert'),
        };
        const fist = getStrikeRows(monk, { language: 'en' }).find(r => r.name === 'Fist')!;
        expect(fist.critSpecEnabled).toBe(true);
    });

    it('two wielded Daggers get different keys (instanceId when present, else id-index)', () => {
        const dagger = getWeapons().find(w => w.name === 'Dagger')!;
        const base: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, weaponProficiencies: proficiencies('trained') };
        const withIds: Character = {
            ...base,
            equipment: [
                { id: dagger.id, name: dagger.name, bulk: 0.1, wielded: { hands: 1 }, instanceId: 'dag-a' },
                { id: dagger.id, name: dagger.name, bulk: 0.1, wielded: { hands: 1 }, instanceId: 'dag-b' },
            ] as Character['equipment'],
        };
        const idKeys = getStrikeRows(withIds, { language: 'en' }).filter(r => r.id === dagger.id).map(r => r.key);
        expect(idKeys).toEqual(['dag-a', 'dag-b']);
        const noIds: Character = {
            ...base,
            equipment: [
                { id: dagger.id, name: dagger.name, bulk: 0.1, wielded: { hands: 1 } },
                { id: dagger.id, name: dagger.name, bulk: 0.1, wielded: { hands: 1 } },
            ] as Character['equipment'],
        };
        const rows = getStrikeRows(noIds, { language: 'en' });
        const keys = rows.map(r => r.key);
        expect(new Set(keys).size).toBe(keys.length); // Fist + two Daggers, all distinct
        expect(keys.filter(k => k.startsWith(`${dagger.id}-`))).toHaveLength(2);
    });

    it('Fighter L6 with a Wooden Shield, Str 16: the Shield Bash sits between the Fist and the Longsword, +13/+8/+3 for 1d4+3 bludgeoning', () => {
        // Shield Bash: martial, no traits, 1d4 bludgeoning. attack = 6 + expert 4 + Str 3 = 13, MAP -5/-10; damage 1d4 + Str 3
        const sword = longsword();
        const woodenShield = getShields().find(s => s.name === 'Wooden Shield')!;
        const fighter: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
            abilityScores: abilities(16, 10), weaponProficiencies: proficiencies('expert'),
            equippedShield: woodenShield.id,
            equipment: [{ id: sword.id, name: sword.name, bulk: 1, wielded: { hands: 1 } }],
        };
        const rows = getStrikeRows(fighter, { language: 'en' });
        expect(rows.map(r => r.name)).toEqual(['Fist', 'Shield Bash', 'Longsword']);
        const bash = rows[1];
        expect(bash.kind).toBe('melee');
        expect(bash.attackBonus).toBe(13);
        expect(bash.attackWithMAP).toBe('+13/+8/+3');
        expect(bash.damage).toBe('1d4+3 bludgeoning');
    });

    it('Fighter L6 with a Shortbow, Dex 16 / Str 10: ranged Strike, +13/+8/+3 for 1d6 piercing (no Strength bonus to damage)', () => {
        // attack = 6 + expert 4 + Dex 3 = 13, MAP -5/-10; damage 1d6, Str modifier 0 and bows add no Str to damage
        const bow = getWeapons().find(w => w.name === 'Shortbow')!;
        const fighter: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
            abilityScores: abilities(10, 16), weaponProficiencies: proficiencies('expert'),
            equipment: [{ id: bow.id, name: bow.name, bulk: 1, wielded: { hands: 2 } }],
        };
        const row = getStrikeRows(fighter, { language: 'en' }).find(r => r.id === bow.id)!;
        expect(row.kind).toBe('ranged');
        expect(row.attackBonus).toBe(13);
        expect(row.attackWithMAP).toBe('+13/+8/+3');
        expect(row.damage).toBe('1d6 piercing');
    });

    it('Italian sheet: Longsword is "Spada d\'Arme" and the flat Str damage modifier keeps its numbers', () => {
        // Fighter L6, Str 16: attack 6 + 4 + 3 = 13, MAP -5/-10; damage 1d8 + Str 3
        const sword = longsword();
        const fighter: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
            abilityScores: abilities(16, 10), weaponProficiencies: proficiencies('expert'),
            equipment: [{ id: sword.id, name: sword.name, bulk: 1, wielded: { hands: 1 } }],
        };
        // The weapon cache may have been built before the Italian files were loaded (other test files share the worker):
        // give the cached definition its Italian name for this test only, then restore it.
        const previousNameIt = sword.nameIt;
        sword.nameIt = getContentNameIt('equipment', 'Longsword');
        try {
            const row = getStrikeRows(fighter, { language: 'it' }).find(r => r.id === sword.id)!;
            expect(row.name).toBe('Spada d\'Arme');
            expect(row.attackWithMAP).toBe('+13/+8/+3');
            expect(row.damage).toBe('1d8+3 tagliente');
        } finally {
            sword.nameIt = previousNameIt;
        }
    });

    it('Fighter L6 with a Hardlight Barrier shield and a wielded Longsword: no Shield Bash, +13/+8/+3 for 1d8+3 slashing', () => {
        // attack = level 6 + expert 4 + Str 16 (+3) = 13; MAP -5/-10; damage 1d8 + Str 3
        const sword = longsword();
        const fighter: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
            abilityScores: abilities(16, 10), weaponProficiencies: proficiencies('expert'),
            equippedShield: 'hardlight-barrier',
            equipment: [{ id: sword.id, name: sword.name, bulk: 1, wielded: { hands: 1 } }],
        };
        const rows = getStrikeRows(fighter, { language: 'en' });
        expect(rows.map(r => r.name)).toEqual(['Fist', 'Longsword']); // the temporary barrier is not a Shield Bash
        const row = rows[1];
        expect(row.kind).toBe('melee');
        expect(row.attackWithMAP).toBe('+13/+8/+3');
        expect(row.damage).toBe('1d8+3 slashing'); // the panel writes dice and modifier without spaces
    });

    it('Fighter L7 with a +1 striking Longsword: rune attack bonus, extra die and weapon specialization', () => {
        // attack = 7 + expert 4 + Str 3 + potency 1 = 15, MAP -5/-10; damage 2d8 (striking) + Str 3 + weapon specialization (expert) 2
        const sword = longsword();
        const fighter: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 7,
            abilityScores: abilities(16, 10), weaponProficiencies: proficiencies('expert'),
            equipment: [{
                id: sword.id, name: sword.name, bulk: 1, wielded: { hands: 1 },
                runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: [] },
            }] as Character['equipment'],
        };
        const row = getStrikeRows(fighter, { language: 'en' }).find(r => r.id === sword.id)!;
        expect(row.attackBonus).toBe(15);
        expect(row.attackWithMAP).toBe('+15/+10/+5');
        expect(row.damage).toBe('2d8+5 slashing');
        expect(row.name).toMatch(/\+1 Striking Longsword/i);
    });
});
