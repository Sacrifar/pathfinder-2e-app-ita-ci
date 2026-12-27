import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getGear } from '../data/pf2e-loader';
import {
    buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, foundrySlug, getActiveRules,
    normalizeSize, resolveSelectionRef, type SheetFacts,
} from './activeRules';

const fighter = classes.find(c => c.name === 'Fighter')!;
const feat = (name: string, level = 1, choices?: string[]): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', choices };
};
const base = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level: 5, ...extra } as Character);

const facts = (extra: Partial<SheetFacts> = {}): SheetFacts => ({
    ancestryTraits: new Set(), ancestryLowLight: false, featSlugs: new Set(), skillRanks: {}, level: 5, conditions: new Set(), choiceOptions: {}, toggles: new Set(), rollOptions: new Set(), toggleableOptions: new Set(), offOptions: new Set(), needed: new Set(), ...extra,
});

describe('activeRules', () => {
    it('foundrySlug follows the Foundry convention', () => {
        expect(foundrySlug("Scout's Speed")).toBe('scouts-speed');
        expect(foundrySlug('Eyes of Night (Midnight Illusionist)')).toBe('eyes-of-night-midnight-illusionist');
    });

    it('collects rules with their source; feats above the level and inactive items are skipped', () => {
        const elf = ancestries.find(a => a.name === 'Merfolk')!;
        const boots = getGear().find(g => g.name === 'Boots of Bounding')!;
        const ch = base({
            ancestryId: elf.id,
            feats: [feat('Fleet', 1), feat("Scout's Speed", 6)],
            equipment: [{ id: boots.id, name: boots.name, bulk: 0, worn: true, invested: true }],
        });
        const sources = [...new Set(getActiveRules(ch, ['BaseSpeed', 'FlatModifier']).map(r => `${r.source.kind}:${r.source.name}`))];
        expect(sources).toEqual(['ancestry:Merfolk', 'feat:Fleet', 'item:Boots of Bounding']);
        const notInvested = { ...ch, equipment: [{ ...ch.equipment![0], invested: false }] };
        expect(getActiveRules(notInvested, ['FlatModifier']).map(r => r.source.kind)).toEqual(['feat']);
    });

    it('evaluateSheetPredicate is three-valued', () => {
        const f = facts({ heritageSlug: 'cliffscale-lizardfolk', featSlugs: new Set(['quick-climb']), skillRanks: { athletics: 2 } });
        expect(evaluateSheetPredicate(undefined, f)).toBe('pass');
        expect(evaluateSheetPredicate(['heritage:cliffscale-lizardfolk'], f)).toBe('pass');
        expect(evaluateSheetPredicate(['heritage:wetlander-lizardfolk'], f)).toBe('fail');
        expect(evaluateSheetPredicate([{ not: 'feat:quick-climb' }], f)).toBe('fail');
        expect(evaluateSheetPredicate(['skill:athletics:rank:4'], f)).toBe('fail');
        expect(evaluateSheetPredicate(['skill:athletics:rank:2'], f)).toBe('pass');
        // Situational toggles resolve against the toggles that are on; roll context stays conditional
        expect(evaluateSheetPredicate(['self:effect:rage'], f)).toBe('fail');
        expect(evaluateSheetPredicate(['self:effect:rage'], facts({ toggles: new Set(['self:effect:rage']) }))).toBe('pass');
        expect(evaluateSheetPredicate([{ not: 'self:effect:rage' }], f)).toBe('pass');
        expect(evaluateSheetPredicate(['action:climb'], f)).toBe('conditional');
        expect(evaluateSheetPredicate(['self:effect:rage'], facts({ collect: true }))).toBe('conditional');
        expect(evaluateSheetPredicate([{ or: ['self:effect:rage', 'feat:quick-climb'] }], f)).toBe('pass');
        expect(evaluateSheetPredicate(['take-wing', { not: 'feat:quick-climb' }], f)).toBe('fail');
        expect(evaluateSheetPredicate([{ gte: ['self:level', 5] }], f)).toBe('pass');
        expect(evaluateSheetPredicate([{ gte: ['self:condition:cursebound', 1] }], f)).toBe('conditional');
    });

    it('ChoiceSet roll options of active feats resolve predicates (Animal Senses)', () => {
        const animalSenses = getFeats().find(x => x.name === 'Animal Senses')!;
        const ch = base({ feats: [feat('Animal Senses', 1, ['scent'])] });
        const f = buildSheetFacts(ch);
        const rules = getActiveRules(ch, ['Sense']).filter(r => r.source.name === animalSenses.name);
        const outcomes = rules.map(r => `${String(r.rule.selector)}:${evaluateSheetPredicate(r.rule.predicate, f)}`);
        expect(outcomes).toEqual(['darkvision:fail', 'low-light-vision:fail', 'scent:pass']);
    });

    it('resolveSelectionRef and evaluateRuleNumber', () => {
        expect(resolveSelectionRef('{item|flags.system.rulesSelections.size}', { size: 'small' })).toBe('small');
        expect(resolveSelectionRef('{item|flags.system.rulesSelections.choice.size}', { choice: { size: 'large', hitPoints: 10 } })).toBe('large');
        expect(resolveSelectionRef('{item|flags.system.rulesSelections.missing}', {})).toBeUndefined();
        const ch = base({ level: 12 });
        expect(evaluateRuleNumber('ternary(gte(@actor.level,12), 15, ternary(gte(@actor.level,8), 10, 5))', ch)).toBe(15);
        expect(evaluateRuleNumber('floor(@actor.system.movement.speeds.land.value/2)', ch, {}, { speeds: { land: 25 } })).toBe(12);
        expect(evaluateRuleNumber('{item|flags.system.rulesSelections.x}', ch)).toBeUndefined();
        expect(normalizeSize('sm')).toBe('small');
        expect(normalizeSize('grg')).toBe('gargantuan');
    });
});
