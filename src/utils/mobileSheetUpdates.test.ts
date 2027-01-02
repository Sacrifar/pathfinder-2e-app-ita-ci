import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Buff, Character } from '../types';
import { classes, ancestries } from '../data';
import { updateCustomBuff, restoreSheetSpellSlots } from './mobileSheetUpdates';
import { recalculateCharacter } from './characterRecalculator';
import { calculateSavingThrow } from './pf2e-math';
import { applyLongRestToHitPoints } from './longRest';

const build = (): Character => recalculateCharacter({
    ...createEmptyCharacter(),
    classId: classes.find(cls => cls.name === 'Fighter')!.id,
    ancestryId: ancestries.find(ancestry => ancestry.name === 'Human')!.id,
});
const buff: Buff = { id: 'test-buff', name: 'Custom bonus', type: 'status', selector: 'fortitude', bonus: 2, duration: 5 };

describe('mobile sheet updates through shared recalculation', () => {
    it('supports maximum HP overrides before a class has been chosen', () => {
        const character = createEmptyCharacter();
        const updated = recalculateCharacter({ ...character, hitPoints: { ...character.hitPoints, maxOverride: 23 } });
        expect(updated.hitPoints).toMatchObject({ max: 23, current: 23, maxOverride: 23 });
    });
    it('pauses and restores a custom buff without losing its value or duration', () => {
        const base = build();
        const active = recalculateCharacter({ ...base, buffs: [...base.buffs, buff] });
        const paused = recalculateCharacter(updateCustomBuff(active, buff, 'toggle'));
        expect(calculateSavingThrow(active, 'fortitude')).toBe(calculateSavingThrow(paused, 'fortitude') + 2);
        expect(paused.pausedBuffs).toEqual([buff]);
        const resumed = recalculateCharacter(updateCustomBuff(migrateCharacter(paused), buff, 'toggle'));
        expect(resumed.pausedBuffs).toEqual([]);
        expect(resumed.buffs.filter(entry => entry.id === buff.id)).toEqual([buff]);
        expect(calculateSavingThrow(resumed, 'fortitude')).toBe(calculateSavingThrow(active, 'fortitude'));
        expect(active.pausedBuffs).toBeUndefined();
    });
    it('edits duration and removes paused bonuses immutably', () => {
        const base = { ...build(), pausedBuffs: [buff] };
        const changed = updateCustomBuff(base, buff, 'duration', 3.9);
        expect(changed.pausedBuffs?.[0].duration).toBe(3);
        expect(base.pausedBuffs[0].duration).toBe(5);
        expect(updateCustomBuff(changed, changed.pausedBuffs![0], 'remove').pausedBuffs).toEqual([]);
    });
    it('keeps a buff in place when its duration changes', () => {
        const other: Buff = { ...buff, id: 'other-buff', name: 'Other' };
        const third: Buff = { ...buff, id: 'third-buff', name: 'Third' };
        const base = { ...build(), buffs: [buff, other, third] };
        const changed = updateCustomBuff(base, buff, 'duration', 2);
        expect(changed.buffs.map(entry => entry.id)).toEqual(['test-buff', 'other-buff', 'third-buff']);
        expect(changed.buffs[0].duration).toBe(2);
    });
    it('keeps a manual HP maximum across updates, applies drained, and restores the derived maximum', () => {
        const base = build();
        const manual = recalculateCharacter({ ...base, hitPoints: { ...base.hitPoints, maxOverride: 30 } });
        expect(manual.hitPoints).toMatchObject({ max: 30, current: 30, maxOverride: 30 });
        const damaged = recalculateCharacter({ ...manual, hitPoints: { ...manual.hitPoints, current: 0 }, level: 3 });
        expect(damaged.hitPoints).toMatchObject({ max: 30, current: 0, maxOverride: 30 });
        const drained = recalculateCharacter({ ...damaged, conditions: [{ id: 'drained', value: 2 }] });
        expect(drained.hitPoints.max).toBe(24);
        expect(recalculateCharacter(migrateCharacter(drained)).hitPoints.max).toBe(24);
        const restedHP = applyLongRestToHitPoints(drained.hitPoints, drained.abilityScores.con, drained.level);
        expect(recalculateCharacter({ ...drained, hitPoints: restedHP }).hitPoints.max).toBe(24);
        const reset = recalculateCharacter({ ...manual, hitPoints: { ...manual.hitPoints, maxOverride: undefined } });
        expect(reset.hitPoints.max).toBe(base.hitPoints.max);
    });
    it('restores slots and prepared spells without healing or changing the repertoire', () => {
        const base = build();
        const character: Character = { ...base, spellcasting: {
            tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            knownSpells: ['test-spell'], spellSlots: { 1: { max: 2, used: 2 } },
            preparedSlots: { 1: [{ spellId: 'test-spell', expended: true }] },
            restrictedSlots: [{ source: 'divine-font', rank: 1, max: 1, used: 1, allowed: ['test-spell'] }],
            focusPool: { current: 0, max: 1 },
            archetypeEntry: {
                archetype: 'Wizard', archetypeSlug: 'wizard', tradition: 'arcane', spellcastingType: 'prepared',
                keyAbility: 'int', proficiency: 'trained', cantrips: 2, knownSpells: ['test-spell'],
                spellSlots: { 1: { max: 1, used: 1 } },
            },
        } };
        const restored = restoreSheetSpellSlots(character);
        expect(restored.spellcasting?.spellSlots[1]).toEqual({ max: 2, used: 0 });
        expect(restored.spellcasting?.preparedSlots?.[1]).toEqual([{ spellId: 'test-spell' }]);
        expect(restored.spellcasting?.restrictedSlots?.[0].used).toBe(0);
        expect(restored.spellcasting?.archetypeEntry?.spellSlots[1]).toEqual({ max: 1, used: 0 });
        expect(restored.spellcasting?.knownSpells).toBe(character.spellcasting?.knownSpells);
        expect(restored.spellcasting?.focusPool?.current).toBe(0);
        expect(restored.hitPoints).toBe(character.hitPoints);
        expect(character.spellcasting?.spellSlots[1].used).toBe(2);
    });
});
