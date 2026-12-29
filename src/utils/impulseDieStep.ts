/**
 * Die-size alterations of impulse damage (Foundry DamageAlteration `dice-faces`, e.g. the Kineticist gate "Impulse Junction":
 * "increase the damage die size of fire damage dealt by the impulse by one step").
 * The rule reads the cast context (action cost, impulse trait, damage type), so the player confirms it in the situational
 * panel; confirmed rules keep their original predicate in `confirmedPredicate`, which is evaluated here per impulse cast.
 */
import type { Character } from '../types/character';
import { getActiveRules, getAppliedClassFeatureRules } from './activeRules';

export interface ImpulseCastContext {
    /** Actions spent on the cast (1, 2, 3) */
    actionCost: number;
    /** Impulse damage type ("fire") */
    damageType: string;
    /** Extra traits of the impulse (element, 'attack'…); 'impulse' is always assumed */
    traits?: string[];
}

const DIE_STEPS = [4, 6, 8, 10, 12];

/** One step up the die ladder (d4 d6 d8 d10 d12); a d12 stays a d12. */
export function stepDieFaces(faces: number, steps = 1): number {
    const i = DIE_STEPS.indexOf(faces);
    if (i < 0) return faces;
    return DIE_STEPS[Math.min(DIE_STEPS.length - 1, i + steps)];
}

/** Evaluates a Foundry predicate against the cast; atoms about the sheet itself (junction:*, class:*, self:*) are taken as met. */
function matches(predicate: unknown, atoms: Set<string>, cost: number): boolean {
    if (typeof predicate === 'string') {
        if (/^(junction|class|self|kinetic-gate|parent):/.test(predicate)) return true;
        return atoms.has(predicate);
    }
    if (Array.isArray(predicate)) return predicate.every(p => matches(p, atoms, cost));
    if (!predicate || typeof predicate !== 'object') return true;
    const p = predicate as Record<string, unknown>;
    const compare = (key: 'gte' | 'gt' | 'lte' | 'lt' | 'eq') => {
        const [a, b] = p[key] as [unknown, unknown];
        const value = a === 'action:cost' ? cost : undefined;
        if (value === undefined || typeof b !== 'number') return true;
        return key === 'gte' ? value >= b : key === 'gt' ? value > b : key === 'lte' ? value <= b : key === 'lt' ? value < b : value === b;
    };
    for (const k of ['gte', 'gt', 'lte', 'lt', 'eq'] as const) if (Array.isArray(p[k])) return compare(k);
    if (p.not !== undefined) return !matches(p.not, atoms, cost);
    if (Array.isArray(p.and)) return p.and.every(x => matches(x, atoms, cost));
    if (Array.isArray(p.or)) return p.or.some(x => matches(x, atoms, cost));
    return true;
}

/**
 * How many die steps the player's confirmed alterations add to the impulse damage of this cast (0 when none apply).
 * Only rules the player turned on count, and only when the cast satisfies the rule's own predicate.
 */
export function getImpulseDieSteps(character: Character, cast: ImpulseCastContext): number {
    const atoms = new Set<string>([
        'item:trait:impulse', `action:cost:${cast.actionCost}`, `self:action:cost:${cast.actionCost}`,
        `damage:type:${cast.damageType}`, `item:damage:type:${cast.damageType}`,
        ...(cast.traits ?? []).map(t => `item:trait:${t}`),
    ]);
    let steps = 0;
    for (const ar of [...getActiveRules(character, ['DamageAlteration']), ...getAppliedClassFeatureRules(character, ['DamageAlteration'])]) {
        const rule = ar.rule as Record<string, unknown>;
        if (rule.property !== 'dice-faces' || ar.confirmedPredicate === undefined) continue;
        const selectors = (Array.isArray(rule.selectors) ? rule.selectors : [rule.selectors]);
        if (!selectors.includes('impulse-damage')) continue;
        if (matches(ar.confirmedPredicate, atoms, cast.actionCost)) steps += typeof rule.value === 'number' ? rule.value : 1;
    }
    return steps;
}
