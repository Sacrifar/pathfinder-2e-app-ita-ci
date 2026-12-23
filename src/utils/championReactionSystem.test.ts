import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { ancestries } from '../data';
import { getBlessingSlots, getSelectedBlessings } from './championBlessingSystem';
import { getChampionCause, getChampionReaction, getReactionBonusDamage, getReactionResistance } from './championReactionSystem';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';

const champ = (spec: string, level = 1) => ({ classId: getClassIdByName('Champion'), level, classSpecializationId: spec, feats: [], abilityScores: {} } as unknown as Character);

describe('Champion causes (Remaster)', () => {
    const causes = getSpecializationsForClass(getClassIdByName('Champion')!)[0].options;
    it('offers the seven Player Core 2 causes', () => {
        expect(causes.map(c => c.name).sort()).toEqual(['Desecration', 'Grandeur', 'Iniquity', 'Justice', 'Liberation', 'Obedience', 'Redemption']);
    });
    it.each([['Justice', 'Retributive Strike'], ['Liberation', 'Liberating Step'], ['Redemption', 'Glimpse of Redemption'], ['Desecration', 'Selfish Shield'], ['Obedience', 'Iron Command'], ['Grandeur', 'Flash of Grandeur'], ['Iniquity', 'Destructive Vengeance']])('%s grants %s', (cause, reaction) => {
        const id = causes.find(c => c.name === cause)!.id;
        expect(getChampionReaction(champ(id))?.name).toBe(reaction);
    });
    it('Iniquity extra spirit damage is 2 / 4 / 6 and Grandeur has none', () => {
        const ini = causes.find(c => c.name === 'Iniquity')!.id;
        expect([1, 9, 16].map(l => getReactionBonusDamage(champ(ini, l)))).toEqual([2, 4, 6]);
        expect(getReactionBonusDamage(champ(causes.find(c => c.name === 'Grandeur')!.id, 9))).toBe(0);
    });
    it('still reads older saves (cause_justice) and has no alignment', () => {
        expect(getChampionCause(champ('cause_justice'))).toBe('justice');
        expect(JSON.stringify(getChampionReaction(champ('cause_justice')))).not.toMatch(/alignment/i);
    });
    it('extra spirit damage scales 1 / 2 / 3 for Desecration and Obedience only', () => {
        const des = causes.find(c => c.name === 'Desecration')!.id;
        expect([1, 9, 16].map(l => getReactionBonusDamage(champ(des, l)))).toEqual([1, 2, 3]);
        expect(getReactionBonusDamage(champ(causes.find(c => c.name === 'Justice')!.id, 9))).toBe(0);
    });
    it('reaction resistance: 2 + level, Selfish Shield 2 + half level (Relentless: Cha + half level at Cha +3)', () => {
        expect(getReactionResistance(champ(causes.find(c => c.name === 'Justice')!.id, 5))).toBe(7);
        const des = causes.find(c => c.name === 'Desecration')!.id;
        expect(getReactionResistance(champ(des, 8))).toBe(6);
        const hi = { ...champ(des, 10), abilityScores: { cha: 18 } } as unknown as Character;
        expect(getReactionResistance(hi)).toBe(9);
        expect(getReactionResistance(champ(causes.find(c => c.name === 'Obedience')!.id, 5))).toBe(0);
    });
});

describe('Champion blessings (Blessing of the Devoted)', () => {
    const make = (level: number, blessings: string[], feats: unknown[] = []) => {
        const c = createEmptyCharacter();
        c.classId = getClassIdByName('Champion')!;
        c.level = level;
        c.ancestryId = ancestries.find(a => a.speed === 25)!.id;
        c.feats = feats as Character['feats'];
        c.championData = { blessingSelections: blessings };
        return c;
    };
    it('slots: one at 3rd level, two with Second Blessing at 8th', () => {
        expect(getBlessingSlots(make(2, []))).toBe(0);
        expect(getBlessingSlots(make(3, []))).toBe(1);
        expect(getBlessingSlots(make(8, [], [{ featId: 'second-blessing' }]))).toBe(2);
    });
    it('selections are limited to the slots reached', () => {
        expect(getSelectedBlessings(make(3, ['blessed-armament', 'blessed-shield']))).toEqual(['blessed-armament']);
        expect(getSelectedBlessings(make(2, ['blessed-armament']))).toEqual([]);
    });
    it('Blessed Swiftness gives +5 status land Speed', () => {
        const base = recalculateCharacter(make(3, [])).speed.land;
        expect(recalculateCharacter(make(3, ['blessed-swiftness'])).speed.land).toBe(base + 5);
        expect(recalculateCharacter(make(3, ['blessed-armament'])).speed.land).toBe(base);
    });
});
