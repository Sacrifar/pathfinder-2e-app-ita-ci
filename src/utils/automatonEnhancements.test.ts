import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { parseFeatChoices } from './featChoiceParsing';
import { getChoiceOptions, getChoiceDisplayValue } from './featChoiceOptions';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const byName = (name: string) => getFeats().find(f => f.name === name)!;
const taken = (name: string, level: number, choices: string[]): CharacterFeat => {
    const f = byName(name);
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' as CharacterFeat['slotType'], choices };
};
const build = (level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(),
        classId: classes.find(c => c.name === 'Fighter')!.id,
        ancestryId: ancestries.find(a => a.name === 'Automaton')!.id,
        level,
        feats,
    } as Character);
const resistance = (ch: Character, type: string) => (ch.resistances || []).filter(r => r.type === type && !r.conditional).reduce((m, r) => Math.max(m, r.value), 0);

const MAGICAL = taken('Magical Resistance', 5, ['cold']);
// Lesser Augmentation ChoiceSets: 0 = the feat, 1 = Automaton Lore sub-choice, 2 = Magical Resistance sub-choice
const lesser = (feat: string, sub = '') => taken('Lesser Augmentation', 9, [feat, '', sub]);

describe('Automaton Enhancements (B601): Lesser / Greater Augmentation choice', () => {
    it('without a pick only the base resistance applies and enhancement atoms fail (never conditional)', () => {
        const ch = build(9, [MAGICAL, taken('Lesser Augmentation', 9, [])]);
        expect(resistance(ch, 'cold')).toBe(5);
        expect(resistance(ch, 'sonic')).toBe(0);
        expect(resistance(ch, 'electricity')).toBe(0);
        expect(evaluateSheetPredicate('enhancement:magical-resistance', buildSheetFacts(ch))).toBe('fail');
    });

    it('Magical Resistance + "all": resistance 5 to the three energy types', () => {
        const ch = build(9, [MAGICAL, lesser('magical-resistance', 'all')]);
        for (const type of ['cold', 'sonic', 'electricity']) expect(resistance(ch, type)).toBe(5);
    });

    it('Magical Resistance + "increase": the chosen type is 1 + half level', () => {
        const ch = build(9, [MAGICAL, lesser('magical-resistance', 'increase')]);
        expect(resistance(ch, 'cold')).toBe(5); // 1 + floor(9 / 2) = 5
        expect(resistance(build(13, [MAGICAL, lesser('magical-resistance', 'increase')]), 'cold')).toBe(7);
        expect(resistance(ch, 'sonic')).toBe(0);
    });

    it('level below the feat: no effect; back up: effect and pick intact', () => {
        const feats = [MAGICAL, lesser('magical-resistance', 'all')];
        const down = build(7, feats);
        expect(resistance(down, 'sonic')).toBe(0);
        expect(down.feats.find(f => f.level === 9)?.choices).toEqual(['magical-resistance', '', 'all']);
        const up = build(9, down.feats);
        expect(resistance(up, 'sonic')).toBe(5);
    });

    it('options: owned feats with an Enhancement, minus the ones already picked; Greater adds its own list', () => {
        const base = build(17, [MAGICAL, taken('Automaton Lore', 1, []), lesser('magical-resistance', 'all')]);
        const [main] = parseFeatChoices(byName('Lesser Augmentation'));
        expect(main.optionsSource).toBe('automatonEnhancements');
        expect(getChoiceOptions(main, base)).toContain('automaton-lore');
        expect(getChoiceOptions(main, base)).not.toContain('magical-resistance');
        expect(getChoiceDisplayValue('automaton-lore', main)).toBe('Automaton Lore');
        const greater = parseFeatChoices(byName('Greater Augmentation'));
        expect(greater[0].enhancementList).toBe('greater');
        expect(getChoiceOptions(greater[0], base)).toContain('lesser-augmentation');
    });

    it('Lesser + Greater on two different enhancements: both stay active', () => {
        const ch = build(17, [
            taken('Automaton Lore', 1, []), MAGICAL,
            lesser('magical-resistance', 'all'),
            taken('Greater Augmentation', 17, ['automaton-lore', '', 'arc-expert', '', '']), // Greater ChoiceSets: greater list, lesser list, lore skill, Magical Resistance, locomotion
        ]);
        const facts = buildSheetFacts(ch);
        expect(evaluateSheetPredicate('enhancement:magical-resistance', facts)).toBe('pass');
        expect(evaluateSheetPredicate('enhancement:automaton-lore', facts)).toBe('pass');
        expect(resistance(ch, 'electricity')).toBe(5);
    });

    it.each([[undefined], ['']])('Magical Resistance picked but sub-choice not made (%j): no resistance, neither applied nor conditional', sub => {
        const choices = sub === undefined ? ['magical-resistance'] : ['magical-resistance', '', ''];
        const ch = build(9, [MAGICAL, taken('Lesser Augmentation', 9, choices)]);
        const facts = buildSheetFacts(ch);
        expect(evaluateSheetPredicate('enhancement:magical-resistance:all', facts)).toBe('fail');
        expect(evaluateSheetPredicate('enhancement:magical-resistance:increase', facts)).toBe('fail');
        expect(evaluateSheetPredicate({ not: 'enhancement:magical-resistance:all' }, facts)).toBe('pass');
        expect((ch.resistances || []).filter(r => r.conditional)).toEqual([]);
        expect(resistance(ch, 'cold')).toBe(5); // the base pick only
        expect(resistance(ch, 'sonic')).toBe(0);
        expect(resistance(ch, 'electricity')).toBe(0);
    });

    it('an empty pick of a later feat never erases a real pick of the same roll option (Lesser "all" + Greater empty sub-choice)', () => {
        const ch = build(17, [taken('Automaton Lore', 1, []), MAGICAL, lesser('magical-resistance', 'all'),
            taken('Greater Augmentation', 17, ['automaton-lore', '', 'arc-expert', '', ''])]);
        expect(buildSheetFacts(ch).choiceOptions['enhancement:magical-resistance']).toBe('all');
    });

    it('options are labelled with the localized feat name', () => {
        const labels: PlanChoiceLabels = { language: 'it', t: key => key, getName: entity => `IT:${entity.name}` };
        const ch = build(9, [MAGICAL, taken('Lesser Augmentation', 9, [])]);
        const slot = getFeatPlanChoices(ch, labels).find(s => s.parentId === `feat-${ch.feats.findIndex(f => f.level === 9)}`)!;
        expect(slot.options.find(o => o.value === 'magical-resistance')?.label).toBe('IT:Magical Resistance');
    });

    it('sub-choices stay hidden until their enhancement is picked', () => {
        const labels: PlanChoiceLabels = { language: 'en', t: key => key, getName: entity => entity.name };
        const slots = (ch: Character) => getFeatPlanChoices(ch, labels).filter(s => s.parentId === `feat-${ch.feats.findIndex(f => f.level === 9)}`);
        const none = build(9, [MAGICAL, taken('Lesser Augmentation', 9, [])]);
        expect(slots(none)).toHaveLength(1);
        expect(slots(none)[0].options.map(o => o.value)).toContain('magical-resistance');
        const picked = build(9, [MAGICAL, taken('Lesser Augmentation', 9, ['magical-resistance'])]);
        expect(slots(picked)).toHaveLength(2);
    });
});
