import { describe, expect, it } from 'vitest';
import { classes, getFeatById } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites } from './prereqValidator';
import { characterAtLevel } from './characterAtLevel';
import { recalculateCharacter } from './characterRecalculator';
import { findOpenSlotFeatIndex } from './featSelection';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX } from './classFeatureGrantedFeats';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const rogueAt = (level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), level, classId: classId('Rogue') });

const expertBow = 'expert in at least one weapon from the bow or crossbow weapon group';

describe('characterAtLevel', () => {
    it('returns the same object at the current level and memoizes other levels', () => {
        const rogue = rogueAt(5);
        expect(characterAtLevel(rogue, 5)).toBe(rogue);
        expect(characterAtLevel(rogue, 7)).toBe(characterAtLevel(rogue, 7));
        expect(characterAtLevel(rogue, 7).level).toBe(7);
    });

    it('does not change or drop the stored choices (builder-mode invariant)', () => {
        const base = rogueAt(10);
        const rogue: Character = { ...base, feats: [{ featId: 'dubious-knowledge', level: 9, source: 'skill' }] };
        const low = characterAtLevel(rogue, 3);
        expect(rogue.feats).toHaveLength(1);
        expect(rogue.level).toBe(10);
        expect(low.level).toBe(3);
    });
});

describe('prerequisites evaluated at the slot level', () => {
    const dedication = getFeatById('eldritch-archer-dedication')!;

    it('Eldritch Archer Dedication (level 6, expert in bows): level 5 sheet, level 6 slot', () => {
        const rogue5 = rogueAt(5);
        // Sheet level 5: "Requires level 6" even though the Rogue is already expert (weapon expertise at 5)
        expect(checkPrerequisites(dedication, rogue5).met).toBe(false);
        expect(checkPrerequisites(dedication, characterAtLevel(rogue5, 6)).met).toBe(true);
    });

    it('same result with the sheet at level 6 and at level 20', () => {
        for (const level of [6, 20]) {
            const rogue = rogueAt(level);
            expect(checkPrerequisites(dedication, characterAtLevel(rogue, 6)).met).toBe(true);
        }
    });

    it('a low slot with the sheet at level 20 does not see ranks gained later', () => {
        const lowFeat = { prerequisites: [expertBow], level: 2 };
        const rogue20 = rogueAt(20);
        expect(checkPrerequisites(lowFeat, rogue20).met).toBe(true); // the bug: level 20 ranks unlock a level 2 slot
        expect(checkPrerequisites(lowFeat, characterAtLevel(rogue20, 2)).met).toBe(false);
        expect(checkPrerequisites(lowFeat, characterAtLevel(rogue20, 5)).met).toBe(true);
    });
});

describe('feats taken in later slots', () => {
    const classId = (name: string) => classes.find(c => c.name === name)!.id;
    const fighter = (feats: Character['feats'], level = 10): Character => ({ ...createEmptyCharacter(), level, classId: classId('Fighter'), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, feats }); // slot 'archetype': conta per i prerequisiti solo con Archetipo Gratuito acceso (sf2-attivi-effetti)
    const basicArcana = getFeatById('basic-arcana')!;
    const advancedArcana = getFeatById('advanced-arcana')!;

    it('a Dedication taken at level 8 does not satisfy the prerequisite of a level 4 slot', () => {
        const c = fighter([{ featId: 'wizard-dedication', level: 8, source: 'class', slotType: 'archetype' }]);
        expect(basicArcana.prerequisites.join(' ')).toMatch(/Wizard Dedication/);
        expect(checkPrerequisites(basicArcana, c).met).toBe(true); // sheet view: owned
        expect(checkPrerequisites(basicArcana, characterAtLevel(c, 4)).met).toBe(false);
        expect(checkPrerequisites(basicArcana, characterAtLevel(c, 8)).met).toBe(true);
        expect(checkPrerequisites(basicArcana, characterAtLevel(c, 10)).met).toBe(true);
    });

    it('also when the slot level equals the sheet level', () => {
        const c = fighter([{ featId: 'wizard-dedication', level: 8, source: 'class', slotType: 'archetype' }], 4);
        expect(checkPrerequisites(basicArcana, characterAtLevel(c, 4)).met).toBe(false);
    });

    it('feats at or below the slot level (and chains) stay valid, the stored feats are untouched', () => {
        const feats: Character['feats'] = [
            { featId: 'wizard-dedication', level: 2, source: 'class', slotType: 'archetype' },
            { featId: 'basic-arcana', level: 4, source: 'class', slotType: 'archetype' },
        ];
        const c = fighter(feats);
        expect(checkPrerequisites(advancedArcana, characterAtLevel(c, 6)).met).toBe(true);
        expect(checkPrerequisites({ ...advancedArcana, level: 4 }, characterAtLevel(c, 4)).met).toBe(true); // a feat of the same level counts
        expect(checkPrerequisites(advancedArcana, { ...characterAtLevel(c, 3), level: 6 }).met).toBe(false);
        expect(c.feats).toBe(feats);
        expect(c.feats).toHaveLength(2);
    });

    it('feats without a usable level are never filtered', () => {
        const c = fighter([{ featId: 'wizard-dedication', level: undefined as unknown as number, source: 'class', slotType: 'archetype' }]);
        expect(checkPrerequisites(basicArcana, characterAtLevel(c, 4)).met).toBe(true);
    });

    it('granted feats keep the level of their parent: level 1 grants are always valid', () => {
        const c = fighter([{ featId: 'wizard-dedication', level: 1, source: 'class', grantedBy: 'x' }]);
        expect(checkPrerequisites(basicArcana, characterAtLevel(c, 4)).met).toBe(true);
    });
});

describe('the feat in the open slot (B271 LOW-1)', () => {
    const fighter = (feats: Character['feats'], level = 10): Character => ({ ...createEmptyCharacter(), level, classId: classId('Fighter'), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, feats }); // slot 'archetype': conta per i prerequisiti solo con Archetipo Gratuito acceso (sf2-attivi-effetti)
    const basicArcana = getFeatById('basic-arcana')!;
    const dedication: Character['feats'][number] = { featId: 'wizard-dedication', level: 8, source: 'class', slotType: 'archetype' };

    it('the Dedication in the slot being replaced does not unlock its own follow-ups there', () => {
        const c = fighter([dedication]);
        expect(checkPrerequisites(basicArcana, characterAtLevel(c, 8)).met).toBe(true); // slot without exclusion: bug
        const view = characterAtLevel(c, 8, findOpenSlotFeatIndex(c, 'archetype', 8, 0));
        expect(checkPrerequisites(basicArcana, view).met).toBe(false);
        expect(c.feats).toHaveLength(1); // stored feats untouched
    });

    it('with the Dedication in another slot the follow-up stays selectable', () => {
        const c = fighter([
            { featId: 'wizard-dedication', level: 4, source: 'class', slotType: 'archetype' },
            { featId: 'basic-arcana', level: 8, source: 'class', slotType: 'archetype' },
        ]);
        // opening the level 8 slot (occupied by Basic Arcana): the level 4 Dedication still counts
        const view = characterAtLevel(c, 8, findOpenSlotFeatIndex(c, 'archetype', 8, 0));
        expect(checkPrerequisites({ ...basicArcana, level: 8 }, view).met).toBe(true);
        // opening the Dedication's own slot: it no longer counts
        const own = characterAtLevel(c, 8, findOpenSlotFeatIndex(c, 'archetype', 4, 0));
        expect(checkPrerequisites({ ...basicArcana, level: 8 }, own).met).toBe(false);
    });

    it('the feats the occupant granted leave the view with it; other slots are memoized apart', () => {
        const c = fighter([dedication, { featId: 'basic-arcana', level: 8, source: 'bonus', grantedBy: 'wizard-dedication' }]);
        // il Parare con lo Scudo che il Guerriero riceve dalla classe non dipende dallo slot aperto: resta nella vista
        const chosen = (view: Character) => view.feats.filter(f => !f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX));
        const withExclusion = characterAtLevel(c, 8, 0);
        expect(chosen(withExclusion)).toEqual([]);
        expect(withExclusion.feats.map(f => f.featId)).toEqual(['shield-block']);
        expect(characterAtLevel(c, 8, 0)).toBe(withExclusion);
        expect(chosen(characterAtLevel(c, 8, undefined))).toHaveLength(2);
    });

    it('findOpenSlotFeatIndex: Nth feat of that type and level, undefined for an empty slot', () => {
        const c = fighter([
            { featId: 'a', level: 8, source: 'class', slotType: 'archetype' },
            { featId: 'b', level: 8, source: 'class', slotType: 'class' },
            { featId: 'c', level: 8, source: 'class', slotType: 'archetype' },
            { featId: 'd', level: 8, source: 'class', slotType: 'archetype', grantedBy: 'specialization:x' },
        ]);
        expect(findOpenSlotFeatIndex(c, 'archetype', 8, 0)).toBe(0);
        expect(findOpenSlotFeatIndex(c, 'archetype', 8, 1)).toBe(2);
        expect(findOpenSlotFeatIndex(c, 'archetype', 8, 2)).toBeUndefined();
        expect(findOpenSlotFeatIndex(c, 'archetype', 4, 0)).toBeUndefined();
        expect(findOpenSlotFeatIndex(c, undefined, 8, 0)).toBeUndefined();
    });
});
