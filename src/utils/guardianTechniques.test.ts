import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getArmor } from '../data/pf2e-loader';
import { getPunishingShoveDamage, getPerfectProtectionDC, isEverReadyReactionAvailable, setEverReadyUsed, resetEverReady } from './guardianTechniques';

const guardian = classes.find(c => c.name === 'Guardian')!;
const base = (extra: Partial<Character>): Character =>
    ({ ...createEmptyCharacter(), classId: guardian.id, level: 18, ...extra } as Character);
const feat = (featId: string) => ({ featId, level: 1, source: 'class' as const });
const armor = (cat: string) => getArmor().find(a => a.category === cat)!.id;

describe('Guardian techniques', () => {
    it('Ever Ready: tracker, reset on long rest, only for guardians', () => {
        const ch = base({});
        expect(isEverReadyReactionAvailable(ch)).toBe(true);
        const used = setEverReadyUsed(ch, true);
        expect(isEverReadyReactionAvailable(used)).toBe(false);
        expect(isEverReadyReactionAvailable(resetEverReady(used))).toBe(true);
        expect(isEverReadyReactionAvailable({ ...ch, classId: 'other' } as Character)).toBe(false);
    });

    it('Punishing Shove: Str mod + rank*(rank-1), doubled on crit', () => {
        const abilityScores = { ...createEmptyCharacter().abilityScores, str: 18 };
        const mk = (prof: string) => base({ abilityScores, feats: [feat('punishing-shove')], skills: [{ name: 'Athletics', proficiency: prof }] as unknown as Character['skills'] });
        expect(getPunishingShoveDamage(mk('trained'))).toEqual({ success: 4, criticalSuccess: 8 });
        expect(getPunishingShoveDamage(mk('expert'))).toEqual({ success: 6, criticalSuccess: 12 });
        expect(getPunishingShoveDamage(mk('master'))?.success).toBe(10);
        expect(getPunishingShoveDamage(mk('legendary'))?.success).toBe(16);
        expect(getPunishingShoveDamage(base({}))).toBeNull();
    });

    it('Perfect Protection: DC 14, 12 Fortification, 10 Greater; needs medium/heavy armor', () => {
        const heavy = armor('heavy');
        const mk = (props: string[], id = heavy) => base({ feats: [feat('perfect-protection')], equippedArmor: id, equipment: [{ id, runes: { propertyRunes: props } }] as unknown as Character['equipment'] });
        expect(getPerfectProtectionDC(mk([]))).toBe(14);
        expect(getPerfectProtectionDC(mk(['fortification']))).toBe(12);
        expect(getPerfectProtectionDC(mk(['greaterFortification']))).toBe(10);
        expect(getPerfectProtectionDC(mk([], armor('light')))).toBeNull();
        expect(getPerfectProtectionDC(base({ equippedArmor: heavy }))).toBeNull();
    });
});
