import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getWizardArcaneSchools, getCharacterArcaneSchool, getInitialSchoolSpell, getAdvancedSchoolSpell, getAllCurriculumSpells, getCurriculumSpellsForRank, getCharacterElement, ELEMENTAL_SCHOOL_ID, WIZARD_ELEMENTS } from './wizardArcaneSchool';
import { processClassSpellExtras } from './classSpellExtras';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getSpells } from '../data/pf2e-loader';

const BATTLE_MAGIC = 'E4GZDMn4DYk6qSEV';

function wizard(extra: Partial<Character> = {}): Character {
    return {
        classId: getClassIdByName('Wizard') ?? '',
        level: 1,
        feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        },
        ...extra,
    } as unknown as Character;
}

describe('wizard arcane school from Foundry data', () => {
    it('parses Battle Magic curriculum and school spells', () => {
        const school = getWizardArcaneSchools()[BATTLE_MAGIC];
        expect(school.name).toBe('School of Battle Magic');
        const names = (ids: string[]) => ids.map(id => getSpells().find(s => s.id === id)?.name);
        expect(names(school.curriculumSpells.cantrips)).toEqual(['Shield', 'Telekinetic Projectile']);
        expect(names(school.curriculumSpells.rank1)).toEqual(['Breathe Fire', 'Force Barrage', 'Mystic Armor']);
        expect(names([school.schoolSpells.initial])).toEqual(['Force Bolt']);
    });
    it('is found through classSpecializationId (builder source)', () => {
        const c = wizard({ classSpecializationId: BATTLE_MAGIC });
        expect(getCharacterArcaneSchool(c)?.id).toBe(BATTLE_MAGIC);
        expect(getInitialSchoolSpell(c)).toBeTruthy();
    });
    it('adds a curriculum slot per rank and the school focus spell', () => {
        const out = processClassSpellExtras(wizard({ classSpecializationId: BATTLE_MAGIC }));
        expect(out.spellcasting!.spellSlots[1].max).toBe(3);
        expect(out.spellcasting!.focusSpells!.length).toBeGreaterThan(0);
    });
    it('no school -> base slots', () => {
        const out = processClassSpellExtras(wizard());
        expect(out.spellcasting!.spellSlots[1].max).toBe(2);
    });
});

describe('focus pool', () => {
    it('wizard: 1 with a school, 0 without', () => {
        expect(calculateMaxFocusPoints(wizard({ classSpecializationId: BATTLE_MAGIC }))).toBe(1);
        expect(calculateMaxFocusPoints(wizard())).toBe(0);
    });
    it('non-focus martial classes get none', () => {
        for (const name of ['Gunslinger', 'Swashbuckler', 'Thaumaturge']) {
            expect(calculateMaxFocusPoints(wizard({ classId: getClassIdByName(name) ?? '' }))).toBe(0);
        }
    });
});

describe('Elemental School (Rage of Elements)', () => {
    const names = (ids: string[]) => ids.map(id => getSpells().find(s => s.id === id)?.name);
    const elemental = (element?: string, level = 1) => wizard({ classSpecializationId: ELEMENTAL_SCHOOL_ID, wizardElement: element, level });

    it('without an element there is no curriculum and no school spell', () => {
        expect(getAllCurriculumSpells(elemental())).toEqual([]);
    });

    it('fire: curriculum has only fire spells and initial school spell is Wildfire', () => {
        const c = elemental('fire');
        const all = getAllCurriculumSpells(c);
        expect(all.length).toBeGreaterThan(0);
        for (const id of all) expect(getSpells().find(s => s.id === id)?.traits).toContain('fire');
        expect(names([getInitialSchoolSpell(c)!])).toEqual(['Wildfire']);
        expect(getCurriculumSpellsForRank(c, 1).every(id => getSpells().find(s => s.id === id)?.rank === 1)).toBe(true);
    });

    it('advanced school spell needs the feat and level 8', () => {
        const feat = { featId: 'advanced-school-spell', level: 8, source: 'class' };
        const c = { ...elemental('water', 8), feats: [feat] } as unknown as Character;
        expect(names([getAdvancedSchoolSpell(c)!])).toEqual(['Pulverizing Cascade']);
        expect(getAdvancedSchoolSpell(elemental('water', 8))).toBeNull();
    });

    it('every element resolves its initial school spell to a real spell', () => {
        for (const el of WIZARD_ELEMENTS) {
            const id = getInitialSchoolSpell(elemental(el));
            expect(getSpells().some(s => s.id === id), el).toBe(true);
        }
    });

    it('element is ignored for other schools', () => {
        expect(getCharacterElement(wizard({ classSpecializationId: BATTLE_MAGIC, wizardElement: 'fire' }))).toBeNull();
    });
});
