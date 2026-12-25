import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import type { Character } from '../types/character';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { checkPrerequisites } from './prereqValidator';
import { featHasPlanChildren } from './featPlanChoicePreview';
import {
    parseFeatChoices,
    getChoiceOptions,
    parseGrantedItems,
    evaluateEffectValue,
    splitTopLevelArgs,
    applySubfeaturesProficiencies,
} from './featChoices';

const feat = (slug: string) => getFeats().find(f => f.id === slug)!;
const classId = (name: string) => classes.find(c => c.name === name)!.id;
const base = (over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: classId('Fighter'),
    level: 4,
    ...over,
});

describe('feat detail plan hint', () => {
    const labels = { language: 'en' as const, t: (key: string) => key, getName: (entity: { name: string }) => entity.name };
    it('does not show a hint for Natural Medicine or fixed grants', () => {
        expect(featHasPlanChildren('natural-medicine', base(), labels)).toBe(false);
        expect(featHasPlanChildren('toughness', base(), labels)).toBe(false);
        expect(featHasPlanChildren('battle-medicine', base(), labels)).toBe(false);
    });
    it('previews both ordinary and bespoke feat children without changing the character', () => {
        const character = base();
        expect(featHasPlanChildren('assurance', character, labels)).toBe(true);
        expect(featHasPlanChildren('dragon-disciple-dedication', character, labels)).toBe(true);
        expect(character.feats).toEqual([]);
    });
    it('recognizes owned feats stored by rawId and works without a character', () => {
        const assurance = feat('assurance');
        const character = base({ feats: [{ featId: assurance.rawId!, level: 1, source: 'skill' }] });
        expect(featHasPlanChildren(assurance.id, character, labels)).toBe(true);
        expect(featHasPlanChildren(assurance.rawId!, undefined, labels)).toBe(true);
    });
});

describe('prerequisites with rawId-stored feats', () => {
    it('Basic Cleric Spellcasting is met when Cleric Dedication is stored by rawId', () => {
        const ded = feat('cleric-dedication');
        const target = feat('basic-cleric-spellcasting');
        const bySlug = base({ feats: [{ featId: ded.id, level: 2, source: 'class' }] as Character['feats'] });
        const byRaw = base({ feats: [{ featId: ded.rawId!, level: 2, source: 'class' }] as Character['feats'] });
        const none = base({ feats: [] });
        expect(checkPrerequisites(target, bySlug).met).toBe(true);
        expect(checkPrerequisites(target, byRaw).met).toBe(true);
        expect(checkPrerequisites(target, none).met).toBe(false);
    });
});

describe('dedication alternatives in prerequisites', () => {
    it('accepts any listed dedication, such as Rogue Dedication for Skill Mastery', () => {
        const target = { level: 1, prerequisites: ['Rogue Dedication or Investigator Dedication'] };
        const withRogue = base({ feats: [{ featId: feat('rogue-dedication').id, level: 2, source: 'class' }] as Character['feats'] });
        expect(checkPrerequisites(target, withRogue).met).toBe(true);
        expect(checkPrerequisites(target, base({ feats: [] })).met).toBe(false);
    });
});

describe('class-granted prerequisites', () => {
    it('counts Base Kinesis granted by Impulses from level one without storing a feat', () => {
        const character = base({ classId: classId('Kineticist'), level: 1 });
        expect(checkPrerequisites(feat('extended-kinesis'), character).met).toBe(true);
        expect(character.feats).toEqual([]);
        expect(checkPrerequisites(feat('extended-kinesis'), { ...character, level: 0 }).met).toBe(false);
        expect(checkPrerequisites(feat('extended-kinesis'), base()).met).toBe(false);
    });
    it('does not grant class actions early and restores them when levelling back up', () => {
        const target = { level: 1, prerequisites: ['Extract Element'] };
        const character = base({ classId: classId('Kineticist'), level: 3 });
        expect(checkPrerequisites(target, character).met).toBe(true);
        expect(checkPrerequisites(target, { ...character, level: 2 }).met).toBe(false);
        expect(checkPrerequisites(target, character).met).toBe(true);
    });
    it('counts only the chosen specialization grants and preserves other requirements', () => {
        const target = { level: 1, prerequisites: ['Bardic Lore'] };
        const character = base({ classId: classId('Bard'), level: 1, classSpecializationId: 'muse_enigma' });
        expect(checkPrerequisites(target, character).met).toBe(true);
        expect(checkPrerequisites(target, { ...character, classSpecializationId: 'muse_polymath' }).met).toBe(false);
        expect(checkPrerequisites({ level: 1, prerequisites: ['Base Kinesis', 'expert in Nature'] }, base({ classId: classId('Kineticist') })).met).toBe(false);
    });
});

describe('feat choices', () => {
    it('Sorcerer Dedication offers bloodlines and grants no bogus feat', () => {
        const f = feat('sorcerer-dedication');
        const [c] = parseFeatChoices(f);
        expect(getChoiceOptions(c).length).toBeGreaterThan(8);
        expect(parseGrantedItems(f)).toHaveLength(0);
    });
    it('Wizard Dedication offers a school', () => {
        const choices = parseFeatChoices(feat('wizard-dedication'));
        expect(choices.some(c => c.flag === 'school' && getChoiceOptions(c).length >= 10)).toBe(true);
    });
    it('Basic Dogma only lists cleric feats of level 1-2, plus a conditional domain choice', () => {
        const choices = parseFeatChoices(feat('basic-dogma'));
        const feats = getChoiceOptions(choices[0], base());
        expect(feats.length).toBeGreaterThan(0);
        const all = getFeats();
        expect(feats.every(id => all.find(f => f.id === id)!.level <= 2)).toBe(true);
        expect(feats).toContain('domain-initiate');
        const dom = choices.find(c => c.flag === 'domainInitiate')!;
        expect(dom.showWhen).toEqual({ flag: choices[0].flag, value: 'domain-initiate' });
        expect(getChoiceOptions(dom, base()).length).toBeGreaterThan(5);
    });
    it('Domain Initiate has deity domain options', () => {
        const [c] = parseFeatChoices(feat('domain-initiate'));
        expect(c.optionsSource).toBe('deityDomains');
    });
});

describe('effect formulas', () => {
    it('splits nested arguments', () => {
        expect(splitTopLevelArgs('a, f(b, c), d')).toHaveLength(3);
    });
    it('evaluates the Sentinel heavy formula below level 13 as trained', () => {
        const ch = base({ level: 12, armorProficiencies: [
            { category: 'light', proficiency: 'trained' },
            { category: 'medium', proficiency: 'untrained' },
            { category: 'unarmored', proficiency: 'trained' },
        ] as Character['armorProficiencies'] });
        const f = 'max(@actor.system.proficiencies.defenses.light.rank,@actor.system.proficiencies.defenses.medium.rank,ternary(gte(@actor.level,13),min(@actor.system.proficiencies.defenses.unarmored.rank,2),1))';
        expect(evaluateEffectValue(f, ch, {})).toBe(1);
    });
});

describe('Sentinel Dedication', () => {
    it('light-and-medium trains light and medium only (rogue L12)', () => {
        const ded = feat('sentinel-dedication');
        const choices = parseFeatChoices(ded);
        const ch = base({
            classId: classId('Rogue'),
            level: 12,
            armorProficiencies: [
                { category: 'light', proficiency: 'trained' },
                { category: 'medium', proficiency: 'untrained' },
                { category: 'heavy', proficiency: 'untrained' },
                { category: 'unarmored', proficiency: 'trained' },
            ] as Character['armorProficiencies'],
            feats: [{ featId: ded.rawId!, level: 2, source: 'class', choices: ['light-and-medium'], choiceMap: { [`${ded.id}_${choices[0].flag}_0`]: 'light-and-medium' } }] as Character['feats'],
        });
        const out = applySubfeaturesProficiencies(ch);
        const prof = (c: string) => out.armorProficiencies!.find(p => p.category === c)?.proficiency;
        expect(prof('light')).toBe('trained');
        expect(prof('medium')).toBe('trained');
        expect(prof('heavy')).toBe('untrained');
    });
});
