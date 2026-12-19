import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { getImpulseDieSteps, stepDieFaces } from './impulseDieStep';

const fire = getClassFeatureByName('Fire Gate')!.id;
const kineticist = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Kineticist')!.id, level: 5, classSpecializationId: fire,
} as Character);
const confirm = (c: Character): Character => {
    const eff = collectSituationalEffects(c).unresolved.find(e => e.kind === 'damage-alteration' && e.alterationProperty === 'dice-faces');
    expect(eff?.manualKey).toBeTruthy();
    return recalculateCharacter({ ...c, activeToggles: [...(c.activeToggles || []), eff!.manualKey!] });
};

describe('passo-dado dell\'impulso (Giunzione del Fuoco)', () => {
    it('scala d4 d6 d8 d10 d12 e si ferma al d12', () => {
        expect([4, 6, 8, 10, 12].map(f => stepDieFaces(f))).toEqual([6, 8, 10, 12, 12]);
    });
    it('a toggle spento nulla cambia', () => {
        expect(getImpulseDieSteps(kineticist(), { actionCost: 2, damageType: 'fire' })).toBe(0);
    });
    it('a toggle attivo vale solo per 2+ azioni e danno di fuoco', () => {
        const c = confirm(kineticist());
        expect(getImpulseDieSteps(c, { actionCost: 2, damageType: 'fire' })).toBe(1);
        expect(getImpulseDieSteps(c, { actionCost: 3, damageType: 'fire' })).toBe(1);
        expect(getImpulseDieSteps(c, { actionCost: 1, damageType: 'fire' })).toBe(0);
        expect(getImpulseDieSteps(c, { actionCost: 2, damageType: 'cold' })).toBe(0);
    });
});
