/**
 * Damage roll of a Strike of an animal companion (mounts and class companions included), an eidolon or the Inventor's construct (PetAttackRolls).
 * It reads the formula the card already shows (`attack.damage`): weapon dice, Strength, stage and specialization dice, the bigger die of the
 * Apocalypse Rider Dedication's Special (set in `buildPetAttack`), the scorpion's poison dice. Rolled like the character's Strike: a critical hit
 * rolls the same dice and multiplies the total (×2, or ×3 with the optional «triple damage» cards), through `planMultipliedRoll`.
 * Player Core «Critical Hits»: all the damage doubles, the dice of another type and precision damage too. Deadly / fatal add their die AFTER the
 * multiplication (Player Core p. 282, read by `criticalDamage`, the same rule as the summons' stat block).
 */
import { criticalDamage } from '../services/gmSessionMonsterRolls';
import { multipliedBreakdown, planMultipliedRoll, type MultipliedRollPlan } from './diceFormula';

export interface PetDamageParts {
    /** The weapon dice and the flat modifier, without spaces ("2d8+4") */
    base: string;
    /** Dice of another type written after the base ("+ 1d4 poison"): rolled with it, named apart in the label */
    extras: Array<{ dice: string; damageType: string }>;
}

/** «2d6+3 + 1d4 poison» → base «2d6+3», extras [1d4 poison]; undefined without a die to roll (empty or old data) */
export function parsePetDamage(damage: string | undefined): PetDamageParts | undefined {
    const [head, ...rest] = (damage ?? '').split(/\s+\+\s+/);
    const base = head.replace(/\s+/g, '');
    if (!/^\d+d\d+([+-]\d+)?$/i.test(base)) return undefined;
    const extras = rest.flatMap(part => {
        const match = /^(\d+d\d+)\s+([a-z-]+)$/i.exec(part.trim());
        return match ? [{ dice: match[1], damageType: match[2].toLowerCase() }] : [];
    });
    return { base, extras };
}

export type PetDamageMode = 'normal' | 'crit' | 'triple';

export interface PetDamageRoll {
    /** What the dice roller throws */
    formula: string;
    /** Critical / triple: the plan handed to `rollDice` (`multiply`) */
    multiply?: Pick<MultipliedRollPlan, 'factor' | 'undoubledDice' | 'undoubledFlat' | 'undoubledText'>;
    /** The sum shown in the button's title: «2d8+4», «(2d8+4) ×2», «(1d8+3) ×2 + 1d10» */
    title: string;
    extras: PetDamageParts['extras'];
    /** Deadly / fatal of the Strike, when the critical uses it */
    trait?: ReturnType<typeof criticalDamage>['trait'];
}

/**
 * The roll of one damage button. `precision`: the precision dice against the hunted prey (Ranger's Precision edge shared with the companion),
 * added to the dice and multiplied by a critical hit like the rest.
 * `ticks`: the dice and the flat damage of the abilities ticked on the companion's roll (utils/petStrikeOptions.ts), part of the Strike's damage,
 * so a critical hit multiplies them too.
 */
export function planPetDamageRoll(damage: string | undefined, traits: readonly string[] | undefined, mode: PetDamageMode, precision?: string, ticks?: { dice?: readonly string[]; flat?: number }): PetDamageRoll | undefined {
    const parts = parsePetDamage(damage);
    if (!parts) return undefined;
    const flat = ticks?.flat ? `${ticks.flat > 0 ? '+' : '-'}${Math.abs(ticks.flat)}` : '';
    const added = [...parts.extras.map(extra => extra.dice), ...(precision ? [precision] : []), ...(ticks?.dice ?? [])].map(dice => `+${dice}`).join('') + flat;
    if (mode === 'normal') {
        const formula = `${parts.base}${added}`;
        return { formula, title: formula, extras: parts.extras };
    }
    // Fatal changes the size of the weapon dice (the first term only); deadly / fatal add their die after the multiplication
    const critical = criticalDamage(parts.base, (traits ?? []).join(','));
    const base = critical.extra ? critical.formula.slice(0, critical.formula.length - critical.extra.length - 1) : parts.base;
    const plan = planMultipliedRoll(`${base}${added}`, mode === 'triple' ? 3 : 2, ...(critical.extra ? [critical.extra] : []));
    const { formula, ...multiply } = plan;
    const title = multipliedBreakdown({ doubled: true, formula, total: 0, damageFactor: plan.factor, undoubledText: plan.undoubledText }).replace(/ = 0$/, '');
    return { formula, multiply, title, extras: parts.extras, ...(critical.trait ? { trait: critical.trait } : {}) };
}
