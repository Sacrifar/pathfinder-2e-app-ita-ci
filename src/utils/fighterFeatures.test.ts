import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';

const build = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ...extra } as Character);

import { getInitiativeCheck } from './initiativeSkill';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

describe('Battlefield Surveyor', () => {
    const surveyor = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Battlefield Surveyor');
    afterEach(() => clearArmedModifiers());

    it('is an optional +2 circumstance initiative modifier from level 7, never an automatic buff', () => {
        expect(build(7).buffs?.some(b => b.source === 'classFeature:Battlefield Surveyor')).toBe(false);
        expect(surveyor(build(6))).toEqual([]);
        const [m] = surveyor(build(7));
        expect(m.bonus).toBe(2);
        expect(m.bonusType).toBe('circumstance');
        expect(m.selectors).toEqual(['initiative-perception']);
    });

    it('adds +2 to Perception initiative only while ticked, never for other skills', () => {
        const c = build(7);
        const skills = [{ id: 'stealth', name: 'Stealth', modifier: 5 }] as never;
        const perc = getInitiativeCheck(c, 10, skills, 'perception');
        const stealth = getInitiativeCheck(c, 10, skills, 'stealth');
        expect(perc.modifier).toBe(10);
        setArmedModifier(surveyor(c)[0], true);
        expect(applyArmedModifiers(stealth.selectors, stealth.modifier, stealth.existingBonuses).modifier).toBe(5);
        expect(applyArmedModifiers(perc.selectors, perc.modifier, perc.existingBonuses).modifier).toBe(12);
    });
});

import { listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getFeats } from '../data';
describe('Fighter attack feats as optional modifiers', () => {
    const withFeat = (slug: string, level = 8) => {
        const f = getFeats().find(x => x.id === slug)!;
        return build(level, { feats: [{ featId: f.rawId || f.id, level: f.level, source: 'class', choices: [] }] } as Partial<Character>);
    };
    it('Double Shot lists a -2 ranged attack modifier', () => {
        const c = setSituationToggle(withFeat('double-shot'), 'double-shot', true);
        const m = listOptionalRollModifiers(recalculateCharacter(c)).find(x => x.source === 'Double Shot');
        expect(m?.bonus).toBe(-2);
        expect(m?.selectors).toContain('ranged-attack');
    });
    it('Double Slice lists a -2 melee attack modifier', () => {
        const c = setSituationToggle(withFeat('double-slice', 4), 'double-slice-second', true);
        const m = listOptionalRollModifiers(recalculateCharacter(c)).find(x => x.source === 'Double Slice');
        expect(m?.bonus).toBe(-2);
        expect(m?.selectors).toContain('melee-attack');
    });
});
