import type { InitiativeEntry } from './gmSessionLogic';

/**
 * "Initiative with Hidden Enemies" (GM Core): whoever rolls Stealth for initiative compares THAT roll with the Perception DC
 * (10 + Perception modifier) of each enemy. Equal or higher: undetected by that enemy (not unnoticed); lower: detected.
 * The enemy's own initiative roll plays no part. GM-only information: nothing here is ever published to the session.
 */

export const isStealthInitiative = (skill: string | undefined): boolean => skill?.trim().toLowerCase() === 'stealth';

/** Perception DC from a Perception modifier; undefined when the modifier is not known (the DC is then "unknown", never guessed). */
export const perceptionDc = (perceptionModifier: number | undefined | null): number | undefined =>
    typeof perceptionModifier === 'number' && Number.isFinite(perceptionModifier) ? 10 + perceptionModifier : undefined;

/** CD di Percezione di un membro: quella pubblicata se una regola `perception-dc` sempre attiva la cambia, altrimenti 10 + Percezione */
export const memberPerceptionDc = (m: { perception?: number | null; perceptionDC?: number } | undefined): number | undefined =>
    typeof m?.perceptionDC === 'number' && Number.isFinite(m.perceptionDC) ? m.perceptionDC : perceptionDc(m?.perception);

export type StealthCombatant = Pick<InitiativeEntry, 'id' | 'name' | 'isMonster' | 'total' | 'initiativeSkill'> & { perceptionDc?: number };

export interface StealthObserver { id: string; name: string; dc?: number }
export interface StealthOutcome {
    /** The combatant that rolled Stealth */
    id: string;
    name: string;
    isMonster: boolean;
    /** The Stealth total compared with the DCs */
    total: number;
    /** Enemies whose DC the total equals or beats */
    undetectedBy: StealthObserver[];
    /** Enemies whose DC is above the total */
    detectedBy: StealthObserver[];
    /** Enemies with no known Perception: no outcome */
    unknownDc: StealthObserver[];
}

/** One outcome per combatant that rolled Stealth; observers are the opposite side (monsters hide from players, players from monsters). */
export function stealthOutcomes(entries: readonly StealthCombatant[]): StealthOutcome[] {
    return entries.filter(entry => isStealthInitiative(entry.initiativeSkill)).map(hider => {
        const outcome: StealthOutcome = { id: hider.id, name: hider.name, isMonster: hider.isMonster, total: hider.total, undetectedBy: [], detectedBy: [], unknownDc: [] };
        for (const observer of entries.filter(entry => entry.isMonster !== hider.isMonster)) {
            const seen: StealthObserver = { id: observer.id, name: observer.name, ...(observer.perceptionDc !== undefined ? { dc: observer.perceptionDc } : {}) };
            if (observer.perceptionDc === undefined) outcome.unknownDc.push(seen);
            else if (hider.total >= observer.perceptionDc) outcome.undetectedBy.push(seen);
            else outcome.detectedBy.push(seen);
        }
        return outcome;
    });
}

export interface ObserverSummary { name: string; count: number; dc?: number }

/** Observers with the same name and DC are merged ("Lupo ×3, CD 17"): a group of ten wolves is one line, not ten. Order of first appearance. */
export function summarizeObservers(observers: readonly StealthObserver[]): ObserverSummary[] {
    const merged = new Map<string, ObserverSummary>();
    for (const { name, dc } of observers) {
        const key = `${dc ?? '?'}|${name}`;
        const found = merged.get(key);
        if (found) found.count += 1;
        else merged.set(key, { name, count: 1, ...(dc !== undefined ? { dc } : {}) });
    }
    return [...merged.values()];
}
