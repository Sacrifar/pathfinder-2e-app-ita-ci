import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { unleashPsyche } from './psychicUnleashPsyche';
import {
    applyPsycheAction, endPsycheAction, isPsycheActionActive, getCharacterPsycheAction, getRestoreTheMindHealing,
} from './psychicActions';
import { getSaveDegreeAdjustments } from './saveDegreeUpgrades';

const psychic = classes.find(c => c.name === 'Psychic')!;

function make(level: number, subconscious: string): Character {
    let c = { ...createEmptyCharacter(), classId: psychic.id, level, psychicConsciousMind: 'the-distant-grasp',
        psychicSubconsciousMind: subconscious } as unknown as Character;
    c = recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c)));
    return recalculateCharacter(c);
}

describe('psyche actions', () => {
    it('each subconscious mind grants its own action', () => {
        expect(getCharacterPsycheAction(make(1, 'precise-discipline'))?.id).toBe('calculate-threats');
        expect(getCharacterPsycheAction(make(1, 'wandering-reverie'))?.id).toBe('fade-into-daydreams');
        expect(getCharacterPsycheAction(make(1, 'gathered-lore'))?.id).toBe('recall-the-teachings');
        expect(getCharacterPsycheAction(make(1, 'emotional-acceptance'))?.id).toBe('restore-the-mind');
    });

    it('needs the Psyche unleashed and the right mind', () => {
        const c = make(3, 'precise-discipline');
        expect(applyPsycheAction(c, 'calculate-threats').error).toBe('not-unleashed');
        expect(applyPsycheAction(unleashPsyche(c), 'fade-into-daydreams').error).toBe('wrong-mind');
    });

    it('Calculate Threats adds +2 circumstance to AC and Reflex, and can be ended', () => {
        const c = unleashPsyche(make(3, 'precise-discipline'));
        const r = applyPsycheAction(c, 'calculate-threats');
        expect(r.error).toBeUndefined();
        expect(isPsycheActionActive(r.character, 'calculate-threats')).toBe(true);
        expect(r.character.buffs.map(b => b.initialDuration)).toEqual([1, 1]);
        expect(r.character.buffs!.filter(b => b.bonus === 2 && b.type === 'circumstance').map(b => b.selector).sort()).toEqual(['ac', 'reflex']);
        // using it twice does not stack
        expect(applyPsycheAction(r.character, 'calculate-threats').character.buffs).toHaveLength(2);
        expect(isPsycheActionActive(endPsycheAction(r.character, 'calculate-threats'), 'calculate-threats')).toBe(false);
    });

    it('Fade Into Daydreams applies and removes Concealed', () => {
        const c = unleashPsyche(make(3, 'wandering-reverie'));
        const r = applyPsycheAction(c, 'fade-into-daydreams');
        expect(isPsycheActionActive(r.character, 'fade-into-daydreams')).toBe(true);
        expect(isPsycheActionActive(endPsycheAction(r.character, 'fade-into-daydreams'), 'fade-into-daydreams')).toBe(false);
    });

    it('Restore the Mind heals 2 + double the level', () => {
        expect(getRestoreTheMindHealing(make(7, 'emotional-acceptance'))).toBe(16);
    });
});

describe('Walls / Fortress of Will', () => {
    it('Will success becomes critical from level 11 (master), crit fail improves from 17 (legendary)', () => {
        expect(getSaveDegreeAdjustments(make(9, 'gathered-lore')).will.successToCriticalSuccess).toBe(false);
        const l11 = getSaveDegreeAdjustments(make(11, 'gathered-lore')).will;
        expect(l11.successToCriticalSuccess).toBe(true);
        expect(l11.sources).toContain('Walls of Will');
        expect(l11.criticalFailureToFailure).toBe(false);
        const l17 = getSaveDegreeAdjustments(make(17, 'gathered-lore')).will;
        expect(l17.criticalFailureToFailure).toBe(true);
        expect(l17.halfDamageOnFailure).toBe(true);
        expect(l17.sources).toContain('Fortress of Will');
    });
});
