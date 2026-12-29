/**
 * The persistent damage of a Strike as buttons (lotto F1). At the table the player rolls it apart from the damage: it is taken at the end of the target's turns, so it never
 * enters the damage roll's total (Player Core, «Persistent Damage»: the target takes it at the end of each of its turns, then a DC 15 flat check can end it).
 * Critical hit (Player Core, «Doubling and Halving Damage»: the damage is rolled once and the TOTAL is doubled; the Acid Flask in GM Core: «On a critical hit, the target takes 2
 * acid damage and 2d6 persistent acid damage»): the persistent damage of a damage that applies on every hit is rolled once and multiplied ×2 (×3 with Triple), the same plan as
 * the Strike's damage (`planMultipliedRoll`); one that is «only on a critical hit» (Accursed Claws, Fang Sharpener) is already its critical effect and is not doubled again.
 */
import type { OptionalRollModifier } from './situationalEffects';
import type { RollAtomsJoin } from './rollAtomTree';
import { planMultipliedRoll, type MultipliedRollPlan } from './diceFormula';

export interface PersistentStrikeButton {
    trigger?: import('../data/spellPersistentFromText').PersistentTrigger;
    id: string;
    kind: 'base' | 'critical' | 'triple' | 'criticalOnly';
    /** The dice to roll (the same for the base and the multiplied buttons: the total is multiplied, never the number of dice) */
    formula: string;
    /** The multiplication of a critical (×2) or triple (×3) button: passed to the roll as `multiply` */
    multiply?: MultipliedRollPlan;
    damageType: string;
    source: string;
    sourceIt?: string;
    conditions: string[];
    /** «A o B» / «A e B» (lotto R6) */
    conditionsJoin?: RollAtomsJoin;
    /** Splash damage (lotto H7): the button is «Splash damage», never multiplied on a critical hit */
    splash?: boolean;
    /** Damage of the supporting animal companion: not persistent, never multiplied */
    fromCompanion?: boolean;
    /** Written condition of the roll (the companion's reach) */
    requirement?: { en: string; it: string };
}

/** The buttons of the persistent pieces among a Strike's optional modifiers, in their order. */
export function persistentStrikeButtons(mods: ReadonlyArray<OptionalRollModifier>): PersistentStrikeButton[] {
    const out: PersistentStrikeButton[] = [];
    for (const m of mods) {
        const p = m.persistentRoll;
        if (!p) continue;
        const common = { damageType: p.damageType, source: m.source ?? m.name, ...(m.sourceIt ? { sourceIt: m.sourceIt } : {}), conditions: m.conditions, ...(m.conditionsJoin ? { conditionsJoin: m.conditionsJoin } : {}), ...(p.splash ? { splash: true } : {}), ...(p.fromCompanion ? { fromCompanion: true } : {}), ...(p.requirement ? { requirement: p.requirement } : {}) };
        if (p.criticalOnly) { out.push({ ...common, id: `${m.id}:crit-only`, kind: 'criticalOnly', formula: p.base }); continue; }
        out.push({ ...common, id: `${m.id}:base`, kind: 'base', formula: p.base, trigger: p.trigger });
        // «only when it is not a critical hit»: no critical amount
        if (p.nonCriticalOnly || !p.multiplies) continue;
        out.push({ ...common, id: `${m.id}:x2`, kind: 'critical', formula: p.base, trigger: p.trigger, multiply: planMultipliedRoll(p.base, 2) });
        out.push({ ...common, id: `${m.id}:x3`, kind: 'triple', formula: p.base, trigger: p.trigger, multiply: planMultipliedRoll(p.base, 3) });
    }
    return out;
}

/** The modifiers that are ticks: the persistent pieces have their own buttons, no checkbox (nothing to arm: the roll is a separate one) */
export function withoutPersistentRolls<T extends Pick<OptionalRollModifier, 'persistentRoll'>>(mods: ReadonlyArray<T>): T[] {
    return mods.filter(m => !m.persistentRoll);
}
