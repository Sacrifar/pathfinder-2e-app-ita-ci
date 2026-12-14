import type { Character } from '../types/character';
import type { DegreeAdjustmentRule, DegreeResult } from './degreeOfSuccess';
import { resolveDegree } from './degreeOfSuccess';
import { getSaveDegreeAdjustments, staticSaveDegreeRules, type SaveType } from './saveDegreeUpgrades';
import { staticDegreeRulesFor, type OptionalRollModifier } from './situationalEffects';
import { localizeSourceName } from './sourceNameLabel';
import { rollTwiceOfRoll, type RollTwiceKeep } from './rollTwice';

/** What a saving throw roll carries to the dice window to show its outcome against a DC the player types in. */
export interface SaveRollDegree {
    save: SaveType;
    /** Class-feature upgrades (always) plus the ticks the player armed for this roll (Emotionless vs fear...) */
    rules: DegreeAdjustmentRule[];
    /** A fortune / misfortune tick armed for this save or an effect that is on and carries it: keep the higher / lower of two d20 */
    rollTwice?: RollTwiceKeep;
    /** A fortune and a misfortune cancel out on this save: a normal roll, the label says so */
    rollTwiceCancelled?: boolean;
    /** Effects that are on and give fortune / misfortune to this save by themselves (named in the roll label) */
    rollTwiceFrom?: string[];
}

/** Rules of a save roll: the unconditional upgrades of the character, then the armed ticks that carry a degree rule. */
export function buildSaveRollDegree(character: Character, save: SaveType, used: OptionalRollModifier[]): SaveRollDegree {
    // An effect that is on / an item in use with no condition (Reckless Abandon, Tempt Fate): no tick; a fortune / misfortune effect that is on comes with them (`rollTwice`)
    const statics = staticDegreeRulesFor(character, save);
    const rules = [
        ...staticSaveDegreeRules(getSaveDegreeAdjustments(character)[save]),
        ...statics.filter(s => !s.rollTwice),
        ...used.filter(m => m.degreeRule).map(m => ({ label: m.name, adjustments: m.degreeRule! })),
    ];
    // Fortune / misfortune: the ticks armed for this save and the effects that are on: the roll throws two d20 (rollTwice.ts)
    const fortune = rollTwiceOfRoll(used, statics);
    return {
        save, rules,
        ...(fortune.keep ? { rollTwice: fortune.keep } : {}),
        ...(fortune.cancelled ? { rollTwiceCancelled: true } : {}),
        ...(fortune.from ? { rollTwiceFrom: fortune.from } : {}),
    };
}

/** Source of the applied rule(s) as shown next to the outcome: a label of several features ("Juggernaut, Juggernaut Mutagen (Greater)") is localized one name at a time. */
export function saveSourceLabel(label: string, language: string): string {
    return label.split(', ').map(n => localizeSourceName(n, language)).join(', ');
}

/** The roll's outcome against a DC: natural d20 and the roll's rules; null while no DC has been given. */
export function saveRollOutcome(roll: { total: number; d20: number | undefined; saveRoll: SaveRollDegree }, dc: number | null): DegreeResult | null {
    if (dc === null || !Number.isFinite(dc)) return null;
    return resolveDegree({ total: roll.total, natural: roll.d20, dc }, roll.saveRoll.rules);
}
