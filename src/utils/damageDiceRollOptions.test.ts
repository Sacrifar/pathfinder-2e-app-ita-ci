import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, getAppliedDamageDice, listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

const fighter = classes.find(c => c.name === 'Fighter')!;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra } as Character);

afterEach(() => clearArmedModifiers());

describe('RollOption rules', () => {
    it('a toggleable RollOption is a situational toggle the predicates of the same feat resolve', () => {
        const ch = build({ feats: [feat('Envenom Strike', 9)] });
        const off = buildSheetFacts(ch);
        expect(evaluateSheetPredicate(['envenom-strike'], off)).toBe('fail');
        const collected = collectSituationalEffects(ch);
        expect(collected.groups.map(g => g.toggle)).toContain('envenom-strike');
        const on = buildSheetFacts(setSituationToggle(ch, 'envenom-strike', true));
        expect(evaluateSheetPredicate(['envenom-strike'], on)).toBe('pass');
        // without the feat the option is unknown: stays a roll-context atom
        expect(evaluateSheetPredicate(['envenom-strike'], buildSheetFacts(build()))).toBe('conditional');
    });
});

describe('DamageDice rules', () => {
    it('applies the extra dice only while the toggle is on', () => {
        const ch = build({ feats: [feat('Envenom Strike', 9)] });
        expect(getAppliedDamageDice(ch)).toEqual([]);
        const on = setSituationToggle(ch, 'envenom-strike', true);
        expect(getAppliedDamageDice(on)).toEqual([{ name: 'Envenom Strike', dice: '2d6', damageType: 'poison' }]);
        // a pure toggle needs no roll context: not an optional roll modifier
        // (other class features, e.g. Battlefield Surveyor, may list their own optional modifiers)
        expect(listOptionalRollModifiers(on).filter(m => m.source === 'Envenom Strike')).toEqual([]);
    });

    it('evaluates the dice number formula by level', () => {
        const feats = [feat('Hellknight Dedication', 2), feat('Blade of Law', 10)]; // without its Dedication the feat has no effect
        const low = setSituationToggle(build({ level: 10, feats }), 'blade-of-law', true);
        expect(getAppliedDamageDice(low).map(d => d.dice)).toEqual(['1d8']);
        const high = setSituationToggle(build({ level: 18, feats }), 'blade-of-law', true);
        expect(getAppliedDamageDice(high).map(d => d.dice)).toEqual(['2d8']);
    });

    it('roll-context dice become an optional roll modifier appended to the damage formula', () => {
        // Fatal Shot (era Pierce the Eye, il cui sanguinamento e' persistente e non entra mai nella formula)
        const ch = setSituationToggle(build({ level: 18, feats: [feat('Eldritch Archer Dedication', 6), feat('Fatal Shot', 18)] }), 'fatal-shot', true);
        expect(getAppliedDamageDice(ch)).toEqual([]);
        const mods = listOptionalRollModifiers(ch).filter(m => m.source === 'Fatal Shot' && m.dice);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ dice: '10d10', bonus: 0, selectors: ['damage'] });
        setArmedModifier(mods[0], true);
        const res = applyArmedToFormula('damage', '1d8+3');
        expect(res.formula).toBe('1d8+3+10d10');
        expect(res.labelSuffix).toContain('+10d10');
        // consumed
        expect(applyArmedToFormula('damage', '1d8+3').formula).toBe('1d8+3');
    });

    it('persistent bleed behind a toggle is a persistent roll, never dice of the damage formula', () => {
        const ch = setSituationToggle(build({ feats: [feat('Pierce the Eye', 10)] }), 'pierce-the-eye', true);
        expect(getAppliedDamageDice(ch)).toEqual([]);
        expect(listOptionalRollModifiers(ch).filter(m => m.source === 'Pierce the Eye' && m.dice)).toEqual([]);
    });
});
