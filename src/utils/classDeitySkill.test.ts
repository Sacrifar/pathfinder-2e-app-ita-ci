/**
 * Chierico e Campione di classe con Shelyn (Player Core: «Divine Skill select Crafting or Performance»): una delle due, non entrambe.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { choose } from './__fixtures__/choose';

const deity = (name: string) => getDeities().find(d => d.name === name)!.id;
const sheet = (cls: string, god: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName(cls)!, deityId: deity(god), level: 1, ...extra,
} as Character);
const trained = (c: Character) => c.skills.filter(s => ['Crafting', 'Performance'].includes(s.name) && s.proficiency !== 'untrained').map(s => s.name);
const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
const box = (c: Character) => getFeaturePlanChoices(c, labels).find(r => r.prompt === 'builder.deitySkillChoice');

describe.each(['Cleric', 'Champion'])('%s di classe: l\'abilità divina di Shelyn', cls => {
    it('senza scelta non ne addestra nessuna e il piano la chiede', () => {
        const c = sheet(cls, 'Shelyn');
        expect(trained(c)).toEqual([]);
        expect(box(c)!.options.map(o => o.value)).toEqual(['crafting', 'performance']);
        expect(box(c)!.value).toBeFalsy();
    });

    it('addestra solo quella scelta, e si può cambiare', () => {
        const picked = recalculateCharacter(choose(box(sheet(cls, 'Shelyn'))!, sheet(cls, 'Shelyn'), 'performance'));
        expect(trained(picked)).toEqual(['Performance']);
        expect(box(picked)!.value).toBe('performance');
        expect(trained(recalculateCharacter(choose(box(picked)!, picked, 'crafting')))).toEqual(['Crafting']);
    });

    it('con una divinità da una sola abilità non c\'è la casella e la vecchia scelta non conta', () => {
        const c = sheet(cls, 'Iomedae', { deitySkillChoice: 'performance' });
        expect(box(c)).toBeUndefined();
        expect(trained(c)).toEqual([]);
        expect(c.skills.find(s => s.name === 'Intimidation')!.proficiency).toBe('trained');
    });
});

// Dual Class: the row sits under the class that has the divine skill
it.each([
    ['Cleric', 'Fighter', 'class'],
    ['Fighter', 'Cleric', 'secondaryClass'],
    ['Fighter', 'Champion', 'secondaryClass'],
    ['Cleric', 'Champion', 'class'],
])('Doppia Classe %s + %s: la casella sta sotto «%s»', (first, second, parent) => {
    const c = sheet(first, 'Shelyn', { variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: getClassIdByName(second)! });
    expect(box(c)!.parentId).toBe(parent);
});

it('un Guerriero con Shelyn non ha la casella', () => {
    expect(box(sheet('Fighter', 'Shelyn'))).toBeUndefined();
});
