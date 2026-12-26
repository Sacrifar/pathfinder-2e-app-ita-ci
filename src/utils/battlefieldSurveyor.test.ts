import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getInitiativeCheck } from './initiativeSkill';
import { recalculateCharacter } from './characterRecalculator';
import { getOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

const fighter = classes.find(c => c.name === 'Fighter')!;
const make = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level, ...extra } as Character);
const surveyor = (ch: Character) => getOptionalRollModifiers(ch, 'initiative-perception').filter(m => /surveyor/i.test(m.name));

afterEach(() => clearArmedModifiers());

describe('Battlefield Surveyor', () => {
    it('is an optional +2 circumstance initiative modifier from level 7, never an always-on buff', () => {
        const ch = make(7);
        expect(ch.buffs.some(b => /surveyor/i.test(b.name))).toBe(false);
        const mods = surveyor(ch);
        expect(mods).toHaveLength(1);
        expect(mods[0].bonus).toBe(2);
        expect(mods[0].bonusType).toBe('circumstance');
        expect(surveyor(make(6))).toHaveLength(0);
    });

    it('a stale saved buff with that source is dropped on recalculation', () => {
        const stale = { id: 'classFeature:x:initiative', name: 'Battlefield Surveyor', bonus: 2, type: 'circumstance' as const, selector: 'initiative' as const, source: 'classFeature:Battlefield Surveyor' };
        expect(make(7, { buffs: [stale] }).buffs).toEqual([]);
    });

    it('applies to the roll only when armed', () => {
        const mod = surveyor(make(7))[0];
        const perception = ['initiative', 'initiative-perception', 'perception'];
        expect(applyArmedModifiers(perception, 10, []).modifier).toBe(10);
        setArmedModifier(mod, true);
        expect(applyArmedModifiers(perception, 10, []).modifier).toBe(12);
    });

    it('never applies to an initiative rolled with another skill', () => {
        const mod = surveyor(make(7))[0];
        setArmedModifier(mod, true);
        expect(applyArmedModifiers(['initiative', 'skill-stealth'], 10, []).modifier).toBe(10);
        expect(getInitiativeCheck(make(7), 5, []).selectors).toContain('initiative-perception');
    });
});
