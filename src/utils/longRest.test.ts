import { describe, it, expect } from 'vitest';
import { calculateLongRestHealing, applyLongRestHP, applyLongRestToHitPoints, expireTemporaryBuffs } from './longRest';
import { applyLongRestToConditions } from './conditionModifiers';
import { createEmptyCharacter } from '../types';
import { endEncounterStatesOnRest } from './longRest';

describe('long rest', () => {
    it('spegne anche varianti, reazioni e posizioni salvate, conserva il mondo e le scelte', () => {
        const brevi = [
            'spell-parry', 'raise-symbol', 'channeled-protection', 'channeled-protection-7th', 'song-of-glorious-invocation',
            'spell-protection-array', 'divine-weapon', 'divine-weapon-opposed', 'smite', 'smite-master', 'smite-opposed',
            'smite-opposed-master', 'defensive-stratagem', 'sanctify-armament', 'shield-of-faith', 'cardinal-guardians',
            'deitys-protection', 'exalted-reaction-desecrator', 'liberating-dive', 'return-unto-runes', 'pennant-of-victory',
            'dueling-parry', 'relinquish-control', 'relinquish-control-save', 'overdrive-success', 'overdrive-critical-success', 'overdrive-failure',
        ].map(s => 'self:effect:' + s).concat('overdrive-fire-damage', 'void-siphon', 'briny-beverage', 'hardening-necrosis',
            'blessed-counterstrike', 'final-shot', 'flashy-dodge', 'charmed-life', 'unexpected-shift', 'stance:wolf-stance',
            'deflecting-wave', 'consume-power', 'withstand-the-storm', 'dodging-roll');
        const keep = ['held-object', 'lighting:darkness', 'self:effect:hunt-prey', 'demon-hunter', 'off:commanders-banner', 'target-bears-rune'];
        const wings = 'wings-of-bone-and-sinew';
        const c = { ...createEmptyCharacter(), activeToggles: [...brevi, ...keep, wings] };
        expect(endEncounterStatesOnRest({ ...c, level: 15 }).activeToggles).toEqual(keep);
        expect(endEncounterStatesOnRest({ ...c, level: 16 }).activeToggles).toEqual([...keep, wings]);
    });
    it('heals Con mod x level, min 1 x level', () => {
        expect(calculateLongRestHealing(16, 5)).toBe(15);
        expect(calculateLongRestHealing(8, 5)).toBe(5);
        expect(calculateLongRestHealing(10, 3)).toBe(3);
    });
    it('caps at max HP', () => {
        expect(applyLongRestHP(40, 45, 16, 5)).toBe(45);
        expect(applyLongRestHP(10, 45, 16, 5)).toBe(25);
    });
    it('keeps temporary HP on a long rest', () => {
        expect(applyLongRestToHitPoints({ current: 10, max: 45, temporary: 7 }, 16, 5)).toEqual({ current: 25, max: 45, temporary: 7 });
        expect(applyLongRestToHitPoints({ current: 10, max: 45 }, 16, 5).temporary).toBe(0);
    });
    it('expires buffs with a duration only', () => {
        const r = expireTemporaryBuffs([{ duration: 10 }, { duration: undefined }]);
        expect(r).toHaveLength(1);
    });
    it('reduces drained/doomed', () => {
        const r = applyLongRestToConditions([{ id: 'drained', value: 2 }, { id: 'doomed', value: 1 }]);
        expect(r).toEqual([{ id: 'drained', value: 1 }]);
    });
});
