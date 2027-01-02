/**
 * Damage formulas of the Psychic area-blast feats, from the feat texts (Foundry data):
 * - Violent Unleash: ceil(level/2)d6 force, 20 ft emanation, basic Reflex
 * - Psi Catastrophe: level d6 bludgeoning, 20 ft emanation, basic Reflex
 * - Cranial Detonation: 10d6 bludgeoning, 15 ft emanation around each felled enemy, basic Reflex
 */

export interface PsychicBlast {
    featName: string;
    formula: string;
    damageType: 'force' | 'bludgeoning';
    /** Emanation size; absent for a single target (Psi Burst: range 30 ft) or a weapon rider (Psi Strikes) */
    areaFeet?: 15 | 20;
    /** Basic Reflex save (false for Psi Strikes, an extra damage die on a Strike) */
    save: boolean;
    kind: 'blast' | 'burst' | 'strike';
}

/** Dark Archive pp. 13, 19. A shift replaces the damage and its trait, never adds a save to Psi Strikes. */
export function mindshiftChoices(blast: PsychicBlast, oscillatingWave: boolean) {
    const shifts = oscillatingWave ? ['mental', 'fire', 'cold'] as const : ['mental'] as const;
    return [blast.damageType, ...shifts].map(damageType => ({
        damageType,
        trait: damageType === blast.damageType ? undefined : damageType,
        save: !blast.save ? undefined : damageType === 'mental' ? 'will' : 'reflex',
    }));
}

export function getViolentUnleashDice(level: number): number {
    return Math.ceil(Math.max(1, level) / 2);
}

export function getPsychicBlasts(
    has: { violentUnleash: boolean; psiCatastrophe: boolean; cranialDetonation: boolean; psiBurst?: boolean; psiStrikes?: boolean },
    level: number,
): PsychicBlast[] {
    const lvl = Math.max(1, level);
    const out: PsychicBlast[] = [];
    // Psi Burst (level 2, once per round): one creature within 30 ft, ceil(level/2)d4 bludgeoning, basic Reflex
    if (has.psiBurst) out.push({ featName: 'Psi Burst', formula: `${getViolentUnleashDice(lvl)}d4`, damageType: 'bludgeoning', save: true, kind: 'burst' });
    // Psi Strikes (level 4, once per turn): +1d6 force on a Strike (until the Psyche subsides while unleashed)
    if (has.psiStrikes) out.push({ featName: 'Psi Strikes', formula: '1d6', damageType: 'force', save: false, kind: 'strike' });
    if (has.violentUnleash) out.push({ featName: 'Violent Unleash', formula: `${getViolentUnleashDice(lvl)}d6`, damageType: 'force', areaFeet: 20, save: true, kind: 'blast' });
    if (has.psiCatastrophe) out.push({ featName: 'Psi Catastrophe', formula: `${lvl}d6`, damageType: 'bludgeoning', areaFeet: 20, save: true, kind: 'blast' });
    if (has.cranialDetonation) out.push({ featName: 'Cranial Detonation', formula: '10d6', damageType: 'bludgeoning', areaFeet: 15, save: true, kind: 'blast' });
    return out;
}
