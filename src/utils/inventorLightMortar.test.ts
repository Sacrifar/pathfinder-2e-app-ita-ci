import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { getClassArchetypeDedications } from './classArchetypeDedication';
import { recalculateCharacter } from './characterRecalculator';
import { getInventorInnovation } from './inventorInnovation';
import { getGrantedFeatIdsForLevel } from '../data/classGrantedFeats';
import { applyClassSpecializationSelection } from './characterSelections';
import { getLightMortarStats, isLightMortarInnovation } from './inventorLightMortar';
import { calculateClassDC } from './classProficiency';

const MORTAR_ID = 'YbYrSnBL5VLGosxO';
const build = (level: number, spec: string, mods: Array<{ name: string; level: number }> = []): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level,
        classSpecializationId: spec, inventorModifications: mods,
    } as Partial<Character> as Character);
const int = (c: Character) => Math.floor((c.abilityScores.int - 10) / 2);

describe('Light Mortar Innovation', () => {
    it('is recognised as an innovation and the others are not', () => {
        expect(getInventorInnovation(build(1, MORTAR_ID))?.id).toBe('light-mortar');
        expect(isLightMortarInnovation(build(1, MORTAR_ID))).toBe(true);
        expect(isLightMortarInnovation(build(1, getClassFeatureByName('Weapon Innovation')!.id))).toBe(false);
    });
    it('class DC becomes expert at 7 and master at 15 (weapon innovation: 9 and 17)', () => {
        const weapon = getClassFeatureByName('Weapon Innovation')!.id;
        expect(build(6, MORTAR_ID).classDCProficiency).toBe('trained');
        expect(build(7, MORTAR_ID).classDCProficiency).toBe('expert');
        expect(build(7, weapon).classDCProficiency).toBe('trained');
        expect(build(15, MORTAR_ID).classDCProficiency).toBe('master');
        expect(build(15, weapon).classDCProficiency).toBe('expert');
    });
    it('stats: HP 10 + (2 + Int) per level, Hardness 5/10/15/20, saves, Launch dice 2d6 +1 at 5, 9, 13, 17', () => {
        const c1 = build(1, MORTAR_ID);
        const i = int(c1);
        const s1 = getLightMortarStats(c1);
        expect([s1.hp, s1.brokenThreshold, s1.hardness, s1.launchDice, s1.saveRank]).toEqual([10 + 2 + i, Math.floor((10 + 2 + i) / 2), 5, 2, 'trained']);
        expect(s1.fortitude).toBe(1 + 2 + i);
        const s9 = getLightMortarStats(build(9, MORTAR_ID));
        expect([s9.hp, s9.hardness, s9.launchDice]).toEqual([10 + (2 + i) * 9, 10, 4]);
        const s10 = getLightMortarStats(build(10, MORTAR_ID));
        expect([s10.hardness, s10.saveRank, s10.reflex]).toEqual([15, 'expert', 10 + 4 + i]);
        const s17 = getLightMortarStats(build(17, MORTAR_ID));
        expect([s17.hardness, s17.saveRank, s17.launchDice]).toEqual([20, 'master', 6]);
        expect(s17.ac).toBe(s17.launchDc);
    });
    it('Frightened 1 lowers the Launch DC by 1 but not the mortar AC (a separate object)', () => {
        const c = build(7, MORTAR_ID);
        const plain = getLightMortarStats(c);
        const scared = getLightMortarStats({ ...c, conditions: [{ id: 'frightened', value: 1 }] } as Character);
        expect(scared.launchDc).toBe(plain.launchDc - 1);
        expect(scared.ac).toBe(plain.ac);
    });
    it('Light Mortar AC = inventor class DC as a base value ("Its AC is equal to your inventor class DC"): no condition of the inventor changes it', () => {
        const c = build(9, MORTAR_ID);
        const plain = getLightMortarStats(c);
        const baseDc = calculateClassDC(c, ['int'])!.value;
        expect(plain.ac).toBe(baseDc);
        for (const conditions of [[{ id: 'sickened', value: 2 }], [{ id: 'frightened', value: 3 }], [{ id: 'stupefied', value: 1 }, { id: 'clumsy', value: 2 }]]) {
            const afflicted = getLightMortarStats({ ...c, conditions } as Character);
            expect(afflicted.ac).toBe(baseDc);
        }
        // the Launch DC, instead, is the inventor's own DC in play and drops with the status penalty
        expect(getLightMortarStats({ ...c, conditions: [{ id: 'sickened', value: 2 }] } as Character).launchDc).toBe(plain.launchDc - 2);
    });
    it('grants Munitions Master Dedication at level 2 (and not with other innovations)', () => {
        // The grant is read from the class feature GrantItem (classArchetypeDedication.ts), no longer a hand-written table entry
        const entry = getClassArchetypeDedications().find(e => e.featureId === MORTAR_ID)!;
        expect([entry.dedicationId, entry.grantedAtLevel]).toEqual(['munitions-master-dedication', 2]);
        const classId = classes.find(c => c.name === 'Inventor')!.id;
        expect(getGrantedFeatIdsForLevel(classId, MORTAR_ID, 20)).not.toContain('munitions-master-dedication');
        expect(getGrantedFeatIdsForLevel(classId, getClassFeatureByName('Weapon Innovation')!.id, 20)).not.toContain('munitions-master-dedication');
        expect(getClassArchetypeDedications().some(e => e.featureId === getClassFeatureByName('Weapon Innovation')!.id)).toBe(false);
    });
    it('selecting the innovation adds the dedication to the sheet, switching removes it', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 3 } as Character);
        const mortar = applyClassSpecializationSelection(base, MORTAR_ID);
        expect(mortar.feats.some(f => f.featId === 'munitions-master-dedication' && f.level === 2 && f.slotType === 'class')).toBe(true);
        const weapon = applyClassSpecializationSelection(mortar, getClassFeatureByName('Weapon Innovation')!.id);
        expect(weapon.feats.some(f => f.featId === 'munitions-master-dedication')).toBe(false);
    });
    it('Spring-Loaded is read from the chosen modifications', () => {
        expect(getLightMortarStats(build(1, MORTAR_ID, [{ name: 'Spring-Loaded', level: 1 }])).springLoaded).toBe(true);
        expect(getLightMortarStats(build(1, MORTAR_ID)).springLoaded).toBe(false);
    });
});
