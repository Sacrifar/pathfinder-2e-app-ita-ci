/**
 * Chierico e Campione di classe con Shelyn (Player Core: «Divine Skill select Crafting or Performance»): una delle due, non entrambe.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getDeities } from '../data/deities';
import { ancestries, backgrounds, heritages } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getSkillTrainingOffer } from './skillActions';
import { getSkillTrainingSlots } from './skillTrainingSlots';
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

it('B828: il Chierico artigiano di Shelyn spende il posto sostitutivo e il ricalcolo addestra Medicina', () => {
    const c = sheet('Cleric', 'Shelyn', {
        deitySkillChoice: 'crafting', backgroundId: backgrounds.find(b => b.name === 'Artisan')!.id,
        manualSkillTraining: ['Arcana', 'Stealth'],
    });
    const extra = getFeaturePlanChoices(c, labels).find(r => r.id === 'class-training-2');
    expect(extra).toBeDefined();
    const updated = recalculateCharacter(choose(extra!, c, 'Medicine'));
    expect(updated.skills.find(s => s.name === 'Medicine')?.proficiency).toBe('trained');
    expect(trained(updated)).toEqual(['Crafting']);
});

it('B828: il Campione di Iomedae Goloma Terrificante spende il terzo posto del piano per Medicina', () => {
    const c = sheet('Champion', 'Iomedae', {
        ancestryId: ancestries.find(a => a.name === 'Goloma')!.id,
        heritageId: heritages.find(h => h.name === 'Frightful Goloma')!.id,
        backgroundId: backgrounds.find(b => b.name === 'Artisan')!.id,
        manualSkillTraining: ['Arcana', 'Stealth'],
    });
    expect(getSkillTrainingSlots(c)).toEqual({ classSkillSlots: 2, intMod: 0, overlapSlots: 1, totalSlots: 3 });
    const extra = getFeaturePlanChoices(c, labels).find(r => r.id === 'class-training-2');
    expect(extra?.options.some(o => o.value === 'Medicine')).toBe(true);
    const updated = recalculateCharacter(choose(extra!, c, 'Medicine'));
    expect(updated.skills.find(s => s.name === 'Medicine')?.proficiency).toBe('trained');
    expect(updated.skills.find(s => s.name === 'Intimidation')?.proficiency).toBe('trained');
});

// Player Core p. 225: every repeated training grants a replacement, even when the heritage doesn't repeat the rule.
describe('B828: Intimidazione dell’Orco da Battaglia', () => {
    const orc = (background: string) => ({
        ancestryId: ancestries.find(a => a.name === 'Orc')!.id,
        heritageId: heritages.find(h => h.name === 'Battle-Ready Orc')!.id,
        backgroundId: backgrounds.find(b => b.name === background)!.id,
    });

    it('il Guerriero con Ulfen Raider spende il quarto posto anche senza una concessione di classe di Intimidazione', () => {
        const fighter = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, classSkillChoice: 'Athletics' };
        expect(getSkillTrainingSlots({ ...fighter, ...orc('Artisan') }).overlapSlots).toBe(0);
        const c = recalculateCharacter({ ...fighter, ...orc('Ulfen Raider'), manualSkillTraining: ['Arcana', 'Stealth', 'Nature'] });
        expect(getSkillTrainingOffer(c)).toMatchObject({ overlapSlots: 1, totalSlots: 4 });
        const extra = getFeaturePlanChoices(c, labels).find(r => r.id === 'class-training-3');
        expect(extra).toBeDefined();
        const updated = recalculateCharacter(choose(extra!, c, 'Medicine'));
        expect(updated.skills.find(s => s.name === 'Medicine')?.proficiency).toBe('trained');
        expect(updated.skills.find(s => s.name === 'Intimidation')?.proficiency).toBe('trained');
    });

    it('il Campione di Iomedae ha un posto in più con Artisan e due con Ulfen Raider', () => {
        const c = sheet('Champion', 'Iomedae', orc('Artisan'));
        expect(getSkillTrainingOffer(c)).toMatchObject({ overlapSlots: 1, totalSlots: 3 });
        expect(getFeaturePlanChoices(c, labels).filter(r => r.id.startsWith('class-training-'))).toHaveLength(3);
        const triple = sheet('Champion', 'Iomedae', orc('Ulfen Raider'));
        expect(getSkillTrainingOffer(triple)).toMatchObject({ overlapSlots: 2, totalSlots: 4 });
    });
});

it('un Guerriero con Shelyn non ha la casella', () => {
    expect(box(sheet('Fighter', 'Shelyn'))).toBeUndefined();
});
