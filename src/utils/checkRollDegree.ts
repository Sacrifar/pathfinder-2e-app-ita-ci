import type { DegreeAdjustmentRule, DegreeResult } from './degreeOfSuccess';
import { resolveDegree } from './degreeOfSuccess';
import type { Character } from '../types/character';
import { staticDegreeRulesFor, type OptionalRollModifier, type OutcomeNote } from './situationalEffects';
import { rollTwiceOfRoll, type RollTwiceKeep } from './rollTwice';

/**
 * What a skill / Perception check carries to the dice window to show its outcome against a DC the player types in
 * (saving throws have their own `SaveRollDegree`, which also holds the class upgrades).
 */
export interface CheckRollDegree {
    /** The ticks the player armed for this roll that carry a degree rule (Sure Feet on Athletics, Just the Facts...) */
    rules: DegreeAdjustmentRule[];
    /** Name of the defence the total is compared with: the DC of a skill check, the AC of an attack (later lots) */
    dcLabel: 'dc' | 'ac';
    /** A fortune / misfortune tick armed for this roll or an effect that is on and carries it: keep the higher / lower of two d20 (rollTwice.ts) */
    rollTwice?: RollTwiceKeep;
    /** A fortune and a misfortune cancel out on this roll: a normal roll, the label says so */
    rollTwiceCancelled?: boolean;
    /** Effects that are on and give fortune / misfortune to this roll by themselves (named in the roll label) */
    rollTwiceFrom?: string[];
    /** The notes of the outcome of the armed ticks that carry them (Retreating Finisher: a free Step on a failure), with the name of their source: shown after the outcome */
    notes?: Array<OutcomeNote & { source: string; sourceIt?: string }>;
}

/**
 * Rules of a skill / Perception roll: the ones that apply on their own first (`staticCheckDegreeRules`: an effect that is on, an item in use),
 * then the armed ticks that carry a degree rule (the roll consumed them: `applyArmedModifiers(...).used`).
 */
export function buildCheckRollDegree(
    used: OptionalRollModifier[], dcLabel: CheckRollDegree['dcLabel'] = 'dc', statics: DegreeAdjustmentRule[] = [],
    /** More notes for the roll: the ticks armed for this Strike that the attack roll does not use (a damage tick: Brutal Finish...) and the notes the Strike carries with no tick */
    more: { ticks?: OptionalRollModifier[]; notes?: NonNullable<CheckRollDegree['notes']> } = {},
): CheckRollDegree {
    // Fortune / misfortune: the armed ticks and the effects that are on and carry it by themselves (statics with `rollTwice`: not degree rules)
    const fortune = rollTwiceOfRoll(used, statics);
    const fromTicks = [...used, ...(more.ticks ?? []).filter(m => !used.includes(m))];
    const notes = [
        ...fromTicks.flatMap(m => (m.outcomeNotes ?? []).map(n => ({ ...n, source: n.source ?? m.source, ...((n.sourceIt ?? m.sourceIt) ? { sourceIt: n.sourceIt ?? m.sourceIt } : {}) }))),
        ...(more.notes ?? []),
    ];
    return {
        ...(notes.length ? { notes } : {}),
        rules: [...statics.filter(s => !s.rollTwice), ...used.filter(m => m.degreeRule).map(m => ({ label: m.name, adjustments: m.degreeRule!, ...(m.degreeWhen ? { when: m.degreeWhen } : {}) }))],
        dcLabel,
        ...(fortune.keep ? { rollTwice: fortune.keep } : {}),
        ...(fortune.cancelled ? { rollTwiceCancelled: true } : {}),
        ...(fortune.from ? { rollTwiceFrom: fortune.from } : {}),
    };
}

/** Degree rules that need no tick on a roll with this selector (`skill-diplomacy`, `perception`...): Silvertongue Mutagen on, Orchestral Brooch on. */
export function staticCheckDegreeRules(character: Character, rollSelector: string): DegreeAdjustmentRule[] {
    return staticDegreeRulesFor(character, rollSelector);
}

/** The roll's outcome against a DC: natural d20 and the roll's rules; null while no DC has been given. */
export function checkRollOutcome(roll: { total: number; d20: number | undefined }, degreeRoll: Pick<CheckRollDegree, 'rules'>, dc: number | null): DegreeResult | null {
    if (dc === null || !Number.isFinite(dc)) return null;
    return resolveDegree({ total: roll.total, natural: roll.d20, dc }, degreeRoll.rules);
}
