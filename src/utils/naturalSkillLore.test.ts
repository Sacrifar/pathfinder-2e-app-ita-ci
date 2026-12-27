import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, ancestries } from '../data';
import { en } from '../i18n/en';
import { getFeatPlanChoices } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';

const labels = { t: (key: string) => en[key] || key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const base = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id,
    feats: [{ featId: 'natural-skill', level: 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat],
});
const proficiency = (ch: Character, name: string) => ch.skills.find(s => s.name === name)?.proficiency;

describe('Natural Skill: a Lore is one of the two skills', () => {
    it('shows the Lore name field only while a pick is "Lore"', () => {
        const ch = base();
        expect(getFeatPlanChoices(ch, labels)).toHaveLength(2);
        const lore = getFeatPlanChoices(ch, labels)[0].select(ch, 'Lore');
        const slots = getFeatPlanChoices(lore, labels);
        expect(slots).toHaveLength(3);
        expect(slots[2].text).toBe(true);
        expect(slots[2].prompt).toContain("Lore of your choice");
        // switching the pick back to a regular skill hides the field again
        const back = slots[0].select(lore, 'Society');
        expect(getFeatPlanChoices(back, labels)).toHaveLength(2);
    });

    it('trains the named Lore (Intelligence) and the other regular skill', () => {
        const ch = base();
        const pickedLore = getFeatPlanChoices(ch, labels)[0].select(ch, 'Lore');
        const named = getFeatPlanChoices(pickedLore, labels).find(s => s.text)!.select(pickedLore, 'Warfare Lore');
        const both = getFeatPlanChoices(named, labels).find(s => !s.text && s.prompt.endsWith('2'))!.select(named, 'Society');
        const out = recalculateCharacter(both);
        expect(proficiency(out, 'Warfare Lore')).toBe('trained');
        expect(out.skills.find(s => s.name === 'Warfare Lore')?.ability).toBe('int');
        expect(proficiency(out, 'Society')).toBe('trained');
        expect(out.skills.some(s => s.name === 'Lore')).toBe(false);
    });

    it('an unnamed Lore pick grants nothing, and removing the name drops the Lore again', () => {
        const ch = base();
        const pickedLore = getFeatPlanChoices(ch, labels)[0].select(ch, 'Lore');
        expect(recalculateCharacter(pickedLore).skills.some(s => s.proficiency !== 'untrained' && /lore/i.test(s.name))).toBe(false);
        const named = getFeatPlanChoices(pickedLore, labels).find(s => s.text)!.select(pickedLore, 'Sailing Lore');
        expect(proficiency(recalculateCharacter(named), 'Sailing Lore')).toBe('trained');
        const cleared = getFeatPlanChoices(named, labels)[0].select(named, 'Arcana');
        const out = recalculateCharacter(cleared);
        expect(out.skills.some(s => s.name === 'Sailing Lore' && s.proficiency !== 'untrained')).toBe(false);
        expect(proficiency(out, 'Arcana')).toBe('trained');
    });

    it('both picks can be Lore, with two different names', () => {
        const ch = base();
        const first = getFeatPlanChoices(ch, labels)[0].select(ch, 'Lore');
        const second = getFeatPlanChoices(first, labels).find(s => !s.text && s.prompt.endsWith('2'))!;
        expect(second.options.map(o => o.value)).toContain('Lore');
        const bothLore = second.select(first, 'Lore');
        const texts = getFeatPlanChoices(bothLore, labels).filter(s => s.text);
        expect(texts).toHaveLength(2);
        const named1 = texts[0].select(bothLore, 'Warfare Lore');
        const named2 = getFeatPlanChoices(named1, labels).filter(s => s.text)[1].select(named1, 'Sailing Lore');
        const out = recalculateCharacter(named2);
        expect(proficiency(out, 'Warfare Lore')).toBe('trained');
        expect(proficiency(out, 'Sailing Lore')).toBe('trained');
        // the first pick still cannot repeat a regular skill chosen by the other
        const society = getFeatPlanChoices(first, labels).find(s => !s.text && s.prompt.endsWith('2'))!.select(first, 'Society');
        expect(getFeatPlanChoices(society, labels)[0].options.map(o => o.value)).not.toContain('Society');
    });
});

describe('Natural Skill: existing Lores as suggestions', () => {
    it('the Lore name slot offers the existing Lores and still accepts a new name', () => {
        const ch = base();
        const lore = getFeatPlanChoices(ch, labels)[0].select(ch, 'Lore');
        const slot = getFeatPlanChoices(lore, labels).find(s => s.text)!;
        const values = slot.options.map(o => o.value);
        expect(values).toContain('Warfare Lore');
        expect(values).toContain('Sailing Lore');
        // an existing Lore stores the same value as the same name typed by hand
        const picked = recalculateCharacter(slot.select(lore, 'Warfare Lore'));
        const typed = recalculateCharacter(slot.select(lore, '  warfare  '));
        expect(picked.skills.find(s => s.name === 'Warfare Lore')?.proficiency).toBe('trained');
        expect(typed.skills.find(s => s.name === 'Warfare Lore')?.proficiency).toBe('trained');
        // a brand-new name is not in the list and works too
        const fresh = recalculateCharacter(slot.select(lore, 'Cheese Lore'));
        expect(values).not.toContain('Cheese Lore');
        expect(fresh.skills.find(s => s.name === 'Cheese Lore')?.proficiency).toBe('trained');
    });
});
