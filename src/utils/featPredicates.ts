/**
 * Foundry predicates, roll options and effect value formulas evaluated against a character.
 * Split out of featChoices.ts (see the builder-mode notes there).
 */

import { getFeatById } from '../data/pf2e-loader';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import type { Character } from '../types';
import { parseFeatChoices } from './featChoiceParsing';

/**
 * Predicate matching system for complex feat rules
 * Evaluates PF2e-style predicates against character state
 */
export interface PredicateObject {
    or?: unknown;
    and?: unknown;
    not?: unknown;
    nor?: unknown;
    lte?: Record<string, number>;
}

/** Atoms that only hold inside a roll context (the action used, its target, the item rolled). */
const ROLL_CONTEXT_PREFIXES = new Set(['action', 'target', 'item']);

/**
 * `rollOptions`: the options to check plain atoms against. When omitted they are
 * collected from the character's feats (once per call); processRollOptions passes
 * the options it has collected so far, so the two never recurse into each other.
 */
export function evaluatePredicate(
    character: Character,
    predicate: unknown,
    rollOptions?: Record<string, unknown>
): boolean {
    if (!predicate) return true;

    let options = rollOptions;
    const getOptions = () => (options ??= processRollOptions(character));
    const sub = (p: unknown) => evaluatePredicate(character, p, getOptions());

    // A predicate array means all entries must hold
    if (Array.isArray(predicate)) {
        return predicate.every(sub);
    }

    const pred = predicate as PredicateObject;

    // Handle "or" predicate
    if (pred.or && Array.isArray(pred.or)) {
        return pred.or.some(sub);
    }

    // Handle "and" predicate
    if (pred.and && Array.isArray(pred.and)) {
        return pred.and.every(sub);
    }

    // Handle "not" predicate
    if (pred.not && Array.isArray(pred.not)) {
        return !pred.not.some(sub);
    }

    // Handle "nor" predicate (none of these)
    if (pred.nor && Array.isArray(pred.nor)) {
        return !pred.nor.some(sub);
    }

    // Handle "lte" (less than or equal)
    if (pred.lte !== undefined) {
        const [path, value] = Object.entries(pred.lte)[0] as [string, number];
        return getCharacterValue(character, path) <= value;
    }

    // Handle simple string predicates (format: "type:value")
    if (typeof predicate === 'string') {
        // Split on first colon to get type and rest
        const colonIndex = predicate.indexOf(':');
        if (colonIndex === -1) {
            // Simple flag check - check if it's in roll options
            return !!getOptions()[predicate];
        }

        const type = predicate.substring(0, colonIndex);
        const value = predicate.substring(colonIndex + 1);

        switch (type) {
            case 'defense':
                // Format: "defense:light:rank:0" means light armor is untrained
                return checkDefensePredicate(character, value);
            default: {
                // Roll-context atoms (action:disarm, target:…) never hold on the sheet
                if (ROLL_CONTEXT_PREFIXES.has(type)) return false;
                // Check against roll options
                return !!getOptions()[predicate];
            }
        }
    }

    return true;
}

/**
 * Get a character value by path
 */
export function getCharacterValue(character: Character, path: string): number {
    const parts = path.split('.');
    let value: unknown = character;

    for (const part of parts) {
        if (value && typeof value === 'object' && part in value) {
            value = (value as Record<string, unknown>)[part];
        } else {
            return 0;
        }
    }

    return typeof value === 'number' ? value : 0;
}

/**
 * Check defense proficiency predicate
 * Format: "light:rank:0" = light armor untrained, "light:rank:1" = light armor trained
 */
export function checkDefensePredicate(character: Character, value: string): boolean {
    const [armorType, prop, expectedRank] = value.split(':');

    if (!prop || prop !== 'rank') return true;

    const armorProf = character.armorProficiencies?.find(p => p.category === armorType);

    if (expectedRank === '0') {
        // Check if untrained
        return !armorProf || armorProf.proficiency === 'untrained';
    }

    if (armorProf) {
        const proficiencyOrder = ['untrained', 'trained', 'expert', 'master', 'legendary'];
        const currentIdx = proficiencyOrder.indexOf(armorProf.proficiency);
        const expectedIdx = parseInt(expectedRank);
        return currentIdx >= expectedIdx;
    }

    return false;
}

/**
 * Process RollOption rules from feats
 * These set flags that can be used by other rules as predicates
 * Also processes rollOption field from ChoiceSet rules (e.g., Champion Dedication)
 */
export function processRollOptions(character: Character, planning = false): Record<string, unknown> {
    const rollOptions: Record<string, unknown> = {};

    if (!character.feats) return rollOptions;


    for (const charFeat of planning ? getActiveFeats(character) : getEffectiveFeats(character)) {
        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat?.rules) continue;

        // Build choices map
        const choices: Record<string, string> = {};
        const featChoices = parseFeatChoices(feat);
        if (charFeat.choices && Array.isArray(charFeat.choices)) {
            charFeat.choices.forEach((choiceValue: string, index: number) => {
                if (featChoices[index]) {
                    choices[featChoices[index].flag] = choiceValue;

                    // Handle rollOption field from ChoiceSet
                    // When a choice with rollOption is made, set the flag
                    const rollOptionFlag = featChoices[index].rollOption;
                    if (rollOptionFlag) {
                        // Set the roll option flag with the choice value
                        // e.g., "champion-dedication": "light-and-medium"
                        rollOptions[`${rollOptionFlag}:${choiceValue}`] = true;
                        rollOptions[rollOptionFlag] = choiceValue;
                    }
                }
            });
        }

        // Process RollOption rules
        if (feat.rules && Array.isArray(feat.rules)) {
            for (const rule of feat.rules) {
                if (rule.key === 'RollOption' && rule.option) {
                    // `toggleable: 'totm'` (target of the moment) is never on by default: same as buildSheetFacts
                    if (rule.toggleable === 'totm') continue;
                    const optionValue = rule.value || true;

                    // Check if this RollOption has a predicate
                    if (rule.predicate) {
                        // Evaluate against the options collected so far: a fresh
                        // processRollOptions call here would recurse forever.
                        if (evaluatePredicate(character, rule.predicate, rollOptions)) {
                            rollOptions[rule.option] = optionValue;
                        }
                    } else {
                        rollOptions[rule.option] = optionValue;
                    }
                }
            }
        }
    }

    return rollOptions;
}

/** Split "a, f(b, c), d" into ["a", " f(b, c)", " d"] (top-level commas only). */
export function splitTopLevelArgs(src: string): string[] {
    const out: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of src) {
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (ch === ',' && depth === 0) {
            out.push(cur);
            cur = '';
        } else {
            cur += ch;
        }
    }
    out.push(cur);
    return out;
}

/**
 * Evaluate complex effect value formulas from ActiveEffectLike rules
 * Handles FoundryVTT-style formulas like:
 * - "max(@actor.system.proficiencies.defenses.medium.rank, 1)"
 * - "ternary(gte(@actor.level,13),min(@actor.system.proficiencies.defenses.unarmored.rank,2),1)"
 */
export function evaluateEffectValue(
    value: number | string,
    character: Character,
    rollOptions: Record<string, unknown>
): number {
    // If already a number, return it
    if (typeof value === 'number') {
        return value;
    }

    // Handle simple numeric strings
    if (/^\d+$/.test(value)) {
        return parseInt(value, 10);
    }

    // Function calls (max/min/ternary/gte): split arguments at top-level commas only,
    // so nested calls like max(a, ternary(gte(x,13), min(y,2), 1)) evaluate correctly.
    const trimmed = value.trim();
    const call = /^(max|min|ternary|gte)\((.*)\)$/s.exec(trimmed);
    if (call) {
        const args = splitTopLevelArgs(call[2]);
        const ev = (a: string) => evaluateEffectValue(a.trim(), character, rollOptions);
        switch (call[1]) {
            case 'max': return Math.max(...args.map(ev));
            case 'min': return Math.min(...args.map(ev));
            case 'gte': return ev(args[0]) >= ev(args[1]) ? 1 : 0;
            case 'ternary': return ev(args[0]) ? ev(args[1]) : ev(args[2]);
        }
    }

    // Handle @actor references
    // @actor.level -> character.level
    // @actor.system.proficiencies.defenses.{type}.rank -> armor proficiency rank
    const actorLevelMatch = value.match(/@actor\.level/);
    if (actorLevelMatch) {
        return character.level;
    }

    // @actor.system.proficiencies.defenses.{type}.rank
    const defenseRankMatch = value.match(/@actor\.system\.proficiencies\.defenses\.(\w+)\.rank/);
    if (defenseRankMatch) {
        const armorType = defenseRankMatch[1];
        const armorProf = character.armorProficiencies?.find(p => p.category === armorType);
        if (armorProf) {
            const proficiencyOrder = ['untrained', 'trained', 'expert', 'master', 'legendary'];
            return proficiencyOrder.indexOf(armorProf.proficiency);
        }
        return 0; // untrained
    }

    // @actor.system.proficiencies.defenses.unarmored.rank
    const unarmoredRankMatch = value.match(/@actor\.system\.proficiencies\.defenses\.unarmored\.rank/);
    if (unarmoredRankMatch) {
        // Check if character has unarmored defense from class or feats
        // For simplicity, if they have armor proficiencies, assume they might have unarmored
        // This would need to be enhanced with proper unarmored defense tracking
        return 0; // Default to untrained for archetype dedications
    }

    // Default to parsing as number or return 0
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? 0 : parsed;
}
