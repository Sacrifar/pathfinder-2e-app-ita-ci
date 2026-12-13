import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import type { LoadedFeat } from '../data/pf2e-loader';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { checkPrerequisites } from './prereqValidator';
import { localizePrerequisite } from './spellText';
import { isRepeatableFeat, isFeatTaken, isFeatAvailableForCharacter, OWN_CLASS_DEDICATION_PREREQ } from './featAvailability';

const feat = (over: Partial<LoadedFeat>): LoadedFeat => ({
    id: 'x', name: 'X', category: 'class', level: 2, actionType: 'passive', actionCost: null,
    traits: [], rarity: 'common', prerequisites: [], description: '', ...over,
} as LoadedFeat);

const char = (over: Partial<Character> = {}): Character => ({
    level: 6, feats: [], archetypeDedications: {}, variantRules: {}, ...over,
} as unknown as Character);

const wizardDedication = feat({ id: 'wizard-dedication', name: 'Wizard Dedication', traits: ['archetype', 'dedication', 'multiclass'] });
const wizardFeat = feat({ id: 'basic-wizard-spellcasting', name: 'Basic Wizard Spellcasting', traits: ['archetype'], prerequisites: ['Wizard Dedication'] });
const rogueDedication = feat({ id: 'rogue-dedication', name: 'Rogue Dedication', traits: ['archetype', 'dedication', 'multiclass'] });

describe('isRepeatableFeat', () => {
    it('uses maxTakable', () => {
        expect(isRepeatableFeat(feat({ maxTakable: 2 }))).toBe(true);
        expect(isRepeatableFeat(feat({ maxTakable: null }))).toBe(true);
        expect(isRepeatableFeat(feat({ maxTakable: 1 }))).toBe(false);
        expect(isRepeatableFeat(feat({}))).toBe(false);
    });
    it('falls back to description text', () => {
        expect(isRepeatableFeat(feat({ description: 'You can select this feat more than once.' }))).toBe(true);
    });
});

describe('isFeatTaken', () => {
    it('matches slug and rawId', () => {
        const c = char({ feats: [{ featId: 'RAW123', level: 1, source: 'class' }] as Character['feats'] });
        expect(isFeatTaken(c, { id: 'double-slice', rawId: 'RAW123' })).toBe(true);
        expect(isFeatTaken(c, { id: 'other', rawId: 'ZZZ' })).toBe(false);
        expect(isFeatTaken(char({ feats: [{ featId: 'double-slice', level: 1, source: 'class' }] as Character['feats'] }), { id: 'double-slice' })).toBe(true);
    });
});

describe('isFeatAvailableForCharacter', () => {
    it('hides already-taken non-repeatable feats but not repeatable ones', () => {
        const c = char({ feats: [{ featId: 'a', level: 1, source: 'class' }] as Character['feats'] });
        expect(isFeatAvailableForCharacter(c, feat({ id: 'a' }), 6)).toEqual({ available: false, reason: 'taken' });
        expect(isFeatAvailableForCharacter(c, feat({ id: 'a', maxTakable: 3 }), 6).available).toBe(true);
    });
    it('allows a dedication with no constraint', () => {
        expect(isFeatAvailableForCharacter(char(), wizardDedication, 2).available).toBe(true);
    });
    it('requires the dedication for other archetype feats', () => {
        expect(isFeatAvailableForCharacter(char(), wizardFeat, 4)).toEqual({ available: false, reason: 'missing-dedication' });
        const c = char({ archetypeDedications: { wizard: { dedicationLevel: 2, featsCount: 1 } } });
        expect(isFeatAvailableForCharacter(c, wizardFeat, 4).available).toBe(true);
    });
    it('warns, without blocking, on a new dedication before two feats of the previous archetype are taken', () => {
        // Rule of two feats = visible warning, not a block (user decision 2026-11-08)
        const one = char({ archetypeDedications: { wizard: { dedicationLevel: 2, featsCount: 1 } } });
        expect(isFeatAvailableForCharacter(one, rogueDedication, 4)).toEqual({ available: true, warning: 'dedication-constraint' });
        const three = char({ archetypeDedications: { wizard: { dedicationLevel: 2, featsCount: 3 } } });
        expect(isFeatAvailableForCharacter(three, rogueDedication, 6)).toEqual({ available: true });
    });
    it('leaves non-archetype feats alone', () => {
        const c = char({ archetypeDedications: { wizard: { dedicationLevel: 2, featsCount: 1 } } });
        expect(isFeatAvailableForCharacter(c, feat({ id: 'power-attack', traits: ['fighter'] }), 4).available).toBe(true);
    });
});

describe('multiclass Dedication of the own class (B386, Player Core 2 "Multiclass Dedications")', () => {
    const real = (name: string) => {
        const f = getFeats().find(x => x.name === name);
        if (!f) throw new Error(`feat not found: ${name}`);
        return f;
    };
    const abilityScores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } as Character['abilityScores'];
    const asClass = (className: string) => char({ classId: getClassIdByName(className), level: 5, abilityScores });

    it('a Fighter cannot take Fighter Dedication but can take Wizard Dedication', () => {
        const fighter = asClass('Fighter');
        expect(isFeatAvailableForCharacter(fighter, real('Fighter Dedication'), 2)).toEqual({ available: false, reason: 'own-class' });
        expect(isFeatAvailableForCharacter(fighter, real('Wizard Dedication'), 2)).toEqual({ available: true });
    });
    it('a Wizard cannot take Wizard Dedication but can take Fighter Dedication', () => {
        const wizard = asClass('Wizard');
        expect(isFeatAvailableForCharacter(wizard, real('Wizard Dedication'), 2)).toEqual({ available: false, reason: 'own-class' });
        expect(isFeatAvailableForCharacter(wizard, real('Fighter Dedication'), 2)).toEqual({ available: true });
    });
    it('the prerequisite check blocks it with a localizable reason, and leaves the other Dedications as they were', () => {
        const fighter = asClass('Fighter');
        const own = checkPrerequisites(real('Fighter Dedication'), fighter);
        expect(own.met).toBe(false);
        expect(own.unmet).toContain(OWN_CLASS_DEDICATION_PREREQ);
        expect(localizePrerequisite(OWN_CLASS_DEDICATION_PREREQ, 'it')).toBe('non appartieni già a questa classe');
        expect(checkPrerequisites(real('Wizard Dedication'), fighter).unmet ?? []).not.toContain(OWN_CLASS_DEDICATION_PREREQ);
        expect(checkPrerequisites(real('Wizard Dedication'), asClass('Wizard')).met).toBe(false);
    });
    it('a feat already taken is not touched (builder invariant): it still reports "taken"', () => {
        const fighter = char({ classId: getClassIdByName('Fighter'), feats: [{ featId: 'fighter-dedication', level: 2, source: 'class' }] as Character['feats'] });
        expect(isFeatAvailableForCharacter(fighter, real('Fighter Dedication'), 2)).toEqual({ available: false, reason: 'taken' });
    });
});
