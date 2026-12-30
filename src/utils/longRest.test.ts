import { describe, it, expect } from 'vitest';
import { calculateLongRestHealing, applyLongRestHP, applyLongRestToHitPoints, expireTemporaryBuffs } from './longRest';
import { applyLongRestToConditions } from './conditionModifiers';
import { createEmptyCharacter } from '../types';
import { endEncounterStatesOnRest } from './longRest';
import { situationalDuration } from './situationalDuration';
import { applyEncounterEndEffects } from './turnEffects';

describe('long rest', () => {
    it('riposo lungo: azzera gli usi giornalieri ma conserva le scelte e il terreno', () => {
        const keep = ['demon-hunter', 'self:effect:favored-terrain-plains'];
        const c = { ...createEmptyCharacter(), activeToggles: [...keep, 'used-elemental-form', 'off:splithead-bow-healing'] };
        expect(applyEncounterEndEffects(c).activeToggles).toEqual(c.activeToggles);
        expect(endEncounterStatesOnRest(c).activeToggles).toEqual(keep);
    });
    it('la preda dura oltre lo scontro e si spegne ai preparativi del riposo lungo', () => {
        const prey = 'self:effect:hunt-prey';
        const c = { ...createEmptyCharacter(), activeToggles: [prey, 'demon-hunter'] };
        expect(applyEncounterEndEffects(c).activeToggles).toContain(prey);
        expect(endEncounterStatesOnRest(c).activeToggles).toEqual(['demon-hunter']);
    });
    it('distingue il singolo tiro dalla frequenza e dalla preparazione giornaliera', () => {
        const once = ['monster-warden-ac', 'monster-warden-save', 'esoteric-warden', 'esoteric-warden-critical-success',
            'tome-adept', 'inhale-exhale', 'champions-resistance'].map(s => 'self:effect:' + s)
            .concat('raise-haft', 'perfected-form', 'alchemist:expanded-splash');
        for (const atom of once) expect(situationalDuration(atom), atom).toBe('turn');
        expect(situationalDuration('self:effect:hunt-prey')).toBe('daily');
        expect(situationalDuration('winged-warrior-dedication-fly-bonus')).toBe('permanent');
    });

    it('fine incontro termina le posizioni, il riposo anche le ore brevi, restano le configurazioni', () => {
        const keep = ['dynamo-config:power-driver', 'alchemist:mutagen-tier:greater', 'chimera-flail:head:goat',
            'blood-magic:angelic', 'second-blood-magic:propelling-sorcery', 'self:effect:ursine-avenger-form',
            'self:effect:worm-form', 'multisensory-mask', 'unstable-malfunction', 'off:commanders-banner', 'unknown-custom'];
        const brief = ['lit-torch', 'lit-fire-poi', 'ghoul-satiated', 'ghoul-fully-satiated'];
        const encounter = ['self:stance:wolf-stance', 'self:effect:tenacious-stance', 'self:effect:crowned-in-tempests-fury',
            'stance:fanes-fourberie', 'telekinetic-slip', 'innate-state:curse-maelstrom', 'self:effect:mimic-protections'];
        const c = { ...createEmptyCharacter(), activeToggles: [...keep, ...brief, ...encounter] };
        expect(applyEncounterEndEffects(c).activeToggles).toEqual([...keep, ...brief]);
        expect(endEncounterStatesOnRest(c).activeToggles).toEqual(keep);
    });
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
        const keep = ['held-object', 'lighting:darkness', 'demon-hunter', 'off:commanders-banner', 'target-bears-rune'];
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
