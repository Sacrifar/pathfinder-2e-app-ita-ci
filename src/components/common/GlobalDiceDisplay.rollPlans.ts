/**
 * What an attack, damage or healing roll of the spell / impulse sections of the dice window will be with the armed ticks. ONE function per roll,
 * read by the button (title: `consume = false`, nothing is spent) and by the handler (the roll spends the ticks), so the title never says less
 * than the roll does. The Strikes do the same with their own functions (optionalRollStore, weaponCriticalDamage).
 */
import type { ImpulseRollData, SpellRollData } from '../../types/dice';
import type { SpellTextRoll } from '../../utils/spellDescriptionDamage';
import { SORCEROUS_POTENCY_ID } from '../../utils/sorcererPotency';
import { applyArmedModifiers, applyArmedToFormula } from '../../utils/optionalRollStore';
import { impulseAttackMapPenalty } from '../../utils/impulseAttackRoll';
import { formatMultipliedTitle } from '../../utils/weaponCriticalDamage';
import { planMultipliedRoll, splitSpellRolls, sumFlatTerms, type DamageFactor } from '../../utils/diceFormula';
import { spellRollTitleFormula } from './GlobalDiceDisplay.spellTitle';

export type AttackNumber = 1 | 2 | 3;

export const signedBonus = (bonus: number): string => `${bonus >= 0 ? '+' : ''}${bonus}`;

/**
 * Multiple attack penalty of a spell attack (Player Core, «Multiple Attack Penalty»: every check with the attack trait counts, spell attack rolls too):
 * -5 on the second attack of the turn, -10 from the third. No spell has the agile trait.
 */
export const spellAttackMapPenalty = (attackNumber: AttackNumber): number => (attackNumber - 1) * 5;

export function planSpellAttack(spellData: SpellRollData, attackNumber: AttackNumber, consume = true) {
    return applyArmedModifiers('spell-attack', spellData.spellAttack - spellAttackMapPenalty(attackNumber), spellData.existingAttackBonuses ?? [], spellData.scopeKey, undefined, consume);
}

/** The Impulse's ticks against the typed bonuses already in the attack bonus: of each type only the highest counts. */
export function planImpulseAttack(impulseData: ImpulseRollData, attackNumber: AttackNumber, consume = true) {
    return applyArmedModifiers('impulse-attack', impulseData.attackBonus - impulseAttackMapPenalty(impulseData.isAgile, attackNumber), impulseData.existingAttackBonuses ?? [], impulseData.scopeKey, undefined, consume);
}

/** "2d6 fire" → head "2d6" (the bonuses go here) and tail " fire" (the damage type, which the formula parser drops) */
function splitFormula(text: string): { head: string; tail: string } {
    const split = text.search(/\s/);
    return split === -1 ? { head: text, tail: '' } : { head: text.slice(0, split), tail: text.slice(split) };
}

/** Keep the complete alternatives in spellData for subsequent rolls. Different outcomes can share the
 * same initial damage (Rainbow Fumarole) or the same persistent damage (Summon Elemental Herald). */
export function spellWindowRolls(spellData: SpellRollData) {
    if (!spellData.textRolls) {
        const { initial, separate } = splitSpellRolls(spellData.damage);
        return { initial, separate: separate.map((damage): SpellTextRoll => ({ damage })), textRolls: undefined };
    }
    const separate: SpellTextRoll[] = [];
    const textRolls: SpellTextRoll[] = [];
    // Equal dice can describe different targets or conditions, even after splitting off a persistent part.
    const addDamage = (list: SpellTextRoll[], roll: SpellTextRoll, damage: string) => {
        if (!list.some(r => !r.healing && r.damage === damage && r.targetKey === roll.targetKey)) {
            list.push({ ...roll, damage });
        }
    };
    for (const roll of spellData.textRolls) {
        if (roll.healing) { textRolls.push(roll); continue; }
        const parts = splitSpellRolls(roll.damage);
        for (const part of parts.separate) addDamage(separate, roll, part);
        if (parts.initial) addDamage(textRolls, roll, parts.initial);
    }
    return { initial: undefined, textRolls, separate };
}

/** `factor`: undefined = normal damage, 2 = critical hit, 3 = «triple damage» */
export function planSpellDamage(spellData: SpellRollData, damage: string, factor: DamageFactor | undefined, consume = true) {
    const { head, tail } = splitFormula(splitSpellRolls(damage).initial);
    // The spell's own damage type (the first word of the tail): a flat bonus of another type comes back apart (`typedExtras`), never inside the total
    const ownType = tail.trim().split(/\s+/)[0]?.toLowerCase() || undefined;
    // No `existing` on purpose: the always-on status bonus (buffs and the Psychic's unleashed Psyche) is already taken out of the
    // Sorcerous Potency / Courageous Anthem ticks (resolveSpellDamage().alwaysOnStatus); a second reduction here would count it twice
    // Delayed Strikes use regular damage ticks, but cannot spend Sorcerous Potency armed for the cast.
    const kind = spellData.textRolls?.[0]?.kind;
    const armed = kind === 'secondary'
        ? { formula: head, criticalExtra: '', labelSuffix: '', typedExtras: [] }
        : applyArmedToFormula('spell-damage', head, [], spellData.scopeKey, factor !== undefined,
            kind === 'secondaryStrike' ? m => m.id !== SORCEROUS_POTENCY_ID : undefined, consume, ownType);
    // A flat bonus doubles on a critical hit (×2) / «triple» (×3) like the rest of the damage
    const typedExtras = armed.typedExtras.map(e => ({ ...e, value: factor ? e.value * factor : e.value }));
    // Critical hit / «triple»: the damage is rolled once and the total multiplied; the critical-only extras are added after
    const body = armed.formula + tail;
    const multiply = factor ? planMultipliedRoll(body, factor, armed.criticalExtra) : undefined;
    return {
        formula: multiply ? multiply.formula : body + armed.criticalExtra,
        multiply,
        typedExtras,
        labelSuffix: armed.labelSuffix,
        body,
        criticalExtra: armed.criticalExtra,
    };
}

/** "Damage + healing" spells (Heal, Harm...): the healing roll has no damage bonuses; only the `spell-healing` ticks apply to it */
export function planSpellHealing(spellData: SpellRollData, healing: string, consume = true) {
    const { head, tail } = splitFormula(healing);
    const armed = applyArmedToFormula('spell-healing', head, [], spellData.scopeKey, false, undefined, consume);
    return { formula: armed.formula + tail, labelSuffix: armed.labelSuffix };
}

/** Title of a spell damage button: the formula the roll will use, the flat damage of another type apart with its type (as the window shows it) */
export function spellDamageTitle(spellData: SpellRollData, damage: string, factor: DamageFactor | undefined, language: 'en' | 'it'): string {
    const plan = planSpellDamage(spellData, damage, factor, false);
    const formula = factor ? formatMultipliedTitle(factor, plan.body, plan.criticalExtra) : sumFlatTerms(plan.formula);
    const apart = plan.typedExtras.map(e => ` + ${e.value} ${e.damageType}`).join('');
    return spellRollTitleFormula(spellData, `${formula}${apart}`, language);
}

export function spellHealingTitle(spellData: SpellRollData, healing: string, language: 'en' | 'it'): string {
    return spellRollTitleFormula(spellData, sumFlatTerms(planSpellHealing(spellData, healing, false).formula), language, true);
}
