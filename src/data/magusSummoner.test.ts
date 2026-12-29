import { describe, expect, it } from 'vitest';
import {
    getClassProgression,
    getPerceptionAtLevel,
    getSavingThrowAtLevel,
    getSpellcastingProficiencyAtLevel,
    getWeaponProficiencyAtLevel,
    getArmorProficiencyAtLevel,
} from './classProgressions';
import { SPELLCASTER_CLASSES } from './spellSlotProgression';
import { CLASS_SPECIALIZATIONS_BY_NAME } from './classSpecializations';

const MAGUS = 'HQBA9Yx2s8ycvz3C';
const SUMMONER = 'YtOm245r8GFSFYeD';

const slotsFor = (name: string) => SPELLCASTER_CLASSES.find(c => c.className === name)!.slots;

describe('Magus / Summoner (Impossible Magic)', () => {
    it('Summoner: two slots per rank up to 9th (Summoner Spells per Day), no 10th rank', () => {
        const slots = slotsFor('Summoner');
        expect(slots).toHaveLength(20);
        expect(slots[0]).toEqual([1]);
        expect(slots[1]).toEqual([2]);
        expect(slots[2]).toEqual([2, 1]);
        expect(slots[4]).toEqual([2, 2, 1]);
        expect(slots[16]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 1]);
        expect(slots[17]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2]);
        expect(slots[18]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2]);
        expect(slots[19]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2]);
    });

    it('Magus slots follow the remastered table: all ranks kept, 1 then 2 per rank, 9th max', () => {
        const slots = slotsFor('Magus');
        expect(slots).toHaveLength(20);
        expect(slots[4]).toEqual([2, 2, 1]);
        expect(slots[16]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 1]);
        expect(slots[19]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2]);
    });

    it('spellcasting proficiency: expert 9 (Expert Spellcaster), master 17', () => {
        for (const id of [MAGUS, SUMMONER]) {
            expect([1, 8, 9, 16, 17, 20].map(l => getSpellcastingProficiencyAtLevel(id, l))).toEqual([1, 1, 2, 2, 3, 3]);
        }
    });

    it('Magus: Twofold Will 9, Reflex Expertise 5, Spell-Tempered Body 15, Perception Expertise 9', () => {
        expect([1, 8, 9].map(l => getSavingThrowAtLevel(MAGUS, 'will', l))).toEqual([2, 2, 3]);
        expect([4, 5].map(l => getSavingThrowAtLevel(MAGUS, 'reflex', l))).toEqual([1, 2]);
        expect([14, 15].map(l => getSavingThrowAtLevel(MAGUS, 'fortitude', l))).toEqual([2, 3]);
        expect([8, 9].map(l => getPerceptionAtLevel(MAGUS, l))).toEqual([1, 2]);
        expect([4, 5, 12, 13].map(l => getWeaponProficiencyAtLevel(MAGUS, 'martial', l))).toEqual([1, 2, 2, 3]);
        expect([10, 11, 16, 17].map(l => getArmorProficiencyAtLevel(MAGUS, 'medium', l))).toEqual([1, 2, 2, 3]);
    });

    it('Summoner: Shared Vigilance 3, Shared Reflexes 9, Twin Juggernauts 11, Shared Resolve 15', () => {
        expect([2, 3].map(l => getPerceptionAtLevel(SUMMONER, l))).toEqual([1, 2]);
        expect([8, 9].map(l => getSavingThrowAtLevel(SUMMONER, 'reflex', l))).toEqual([1, 2]);
        expect([10, 11].map(l => getSavingThrowAtLevel(SUMMONER, 'fortitude', l))).toEqual([2, 3]);
        expect([14, 15].map(l => getSavingThrowAtLevel(SUMMONER, 'will', l))).toEqual([2, 3]);
        expect([10, 11].map(l => getWeaponProficiencyAtLevel(SUMMONER, 'simple', l))).toEqual([1, 2]);
        expect([12, 13].map(l => getArmorProficiencyAtLevel(SUMMONER, 'unarmored', l))).toEqual([1, 2]);
        expect(getClassProgression(SUMMONER).hitPointsPerLevel).toBe(10);
    });

    it('new hybrid studies and eidolons are selectable', () => {
        const ids = (cls: string) => (CLASS_SPECIALIZATIONS_BY_NAME[cls] ?? []).flatMap(c => c.options.map(o => o.name));
        expect(ids('Magus')).toEqual(expect.arrayContaining(['Twofold Tine', 'Volatile Spark']));
        expect(ids('Summoner')).toEqual(expect.arrayContaining(['Aberrant Eidolon', 'Ooze Eidolon', 'Swarm Eidolon']));
    });
});
