import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseFeatChoices } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import type { PlanChoiceLabels } from './planChoiceTypes';
import type { Character } from '../types';

const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});

const awt = getFeats().find(f => f.name === 'Advanced Weapon Training')!;

const build = (choices?: string[]): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
    feats: [{ featId: awt.id, level: 6, source: 'class' as const, ...(choices ? { choices } : {}) }],
} as Character);

describe('Advanced Weapon Training: weapon group choice (ChoiceSet config weaponGroups)', () => {
    it('parses the ChoiceSet into one string choice with a weapon-group option list', () => {
        const choices = parseFeatChoices(awt);
        expect(choices).toHaveLength(1);
        expect(choices[0].flag).toBe('group');
        const values = choices[0].options!.map(o => o.value);
        expect(values).toEqual(expect.arrayContaining(['sword', 'axe', 'bow', 'firearm']));
        expect(values).not.toContain('other');
    });

    it('offers the groups in the plan slot, with Italian names in IT and English in EN', () => {
        const it = getFeatPlanChoices(build(), labels('it'));
        expect(it).toHaveLength(1);
        const sword = it[0].options.find(o => o.value === 'sword')!;
        expect(sword.label).toBe('Spade');
        expect(it[0].options.find(o => o.value === 'polearm')!.label).toBe('Armi in Asta');
        const enSlots = getFeatPlanChoices(build(), labels('en'));
        expect(enSlots[0].options.find(o => o.value === 'sword')!.label).toBe('Sword');
    });

    it('a saved group is shown as its label and drives the advanced-weapon proficiency', () => {
        const slots = getFeatPlanChoices(build(['sword']), labels('it'));
        expect(slots[0].value).toBe('sword');
        const out = recalculateCharacter(build(['sword']));
        const adv = getWeapons().find(w => w.category === 'advanced' && w.group === 'sword')!;
        const martial = getWeapons().find(w => w.category === 'martial' && w.group === 'sword')!;
        expect(getWeaponProficiencyIndexForWeapon(out, adv)).toBe(getWeaponProficiencyIndexForWeapon(out, martial));
        const other = getWeapons().find(w => w.category === 'advanced' && w.group === 'axe')!;
        expect(getWeaponProficiencyIndexForWeapon(out, other)).toBeLessThan(getWeaponProficiencyIndexForWeapon(out, martial));
    });
});
