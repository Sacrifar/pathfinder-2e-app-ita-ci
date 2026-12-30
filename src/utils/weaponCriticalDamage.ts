/**
 * Danno critico di un'arma: UNA sola costruzione per il tiro e per il title del bottone "Crit" nella finestra dadi,
 * così non possono più divergere.
 *
 * Tiro: il danno normale (dadi e bonus piatti, spunte armate incluse) tirato UNA volta, col totale poi moltiplicato (×2, ×3);
 * gli extra del critico (`criticalExtra`: modificatori Foundry `critical: true`, dadi non moltiplicati) e i dadi del tratto
 * letale/critico (`criticalDice`) si tirano in coda e si sommano dopo la moltiplicazione.
 * Title: la stessa cosa in forma leggibile, coi numeri fissi sommati, `(1d8+5)×2 + 1d10` per il tiro `1d8+4+1+1d10`: il raddoppio
 * riguarda solo la parte tra parentesi.
 */
import { planMultipliedRoll, sumFlatTerms, type DamageFactor, type MultipliedRollPlan } from './diceFormula';

export interface WeaponCriticalInput {
    /** Formula di danno col bonus delle spunte, prima del raddoppio (`applyArmedToFormula(..., critical=true).formula`). */
    formula: string;
    /** Extra del critico non raddoppiati, "+1d6+2" (`applyArmedToFormula(...).criticalExtra`). */
    criticalExtra?: string;
    /** Dadi del tratto letale/critico non raddoppiati, "+1d10" (`WeaponRollData.criticalDice`). */
    criticalDice?: string;
    /**
     * Fatale (`fatal-d12`): sul critico i dadi dell'arma (il primo termine di dadi della formula) diventano di questa taglia e se ne
     * aggiunge uno, non raddoppiato (`WeaponRollData.fatalDie`). I dadi di altre fonti restano della loro taglia.
     */
    fatalDie?: number;
}

/** The same tagged dice feed the card, roll label and formula. Resize them while
 * their origin is known, before they can be confused with a rune of the same size. */
export function fatalRuleDice<T extends { dice?: string; weaponDie?: boolean }>(dice: T[], faces: number): T[] {
    return dice.map(d => d.weaponDie && d.dice ? { ...d, dice: withWeaponFaces(d.dice, faces) } : d);
}

function withWeaponFaces(formula: string, faces: number): string {
    return formula.replace(/(\d+)d\d+/, (_m, n: string) => `${n}d${faces}`);
}

/** Aggiunge " + x" / " - x" a un termine che inizia già col suo segno ("+1d10", "-1"). */
function spacedTerm(term: string): string {
    const clean = term.replace(/\s+/g, '');
    if (clean.startsWith('-')) return ` - ${clean.slice(1)}`;
    return ` + ${clean.replace(/^\+/, '')}`;
}

/**
 * Title di un danno critico: `(<corpo>)×2 + <extra>`. Il corpo è ciò che si raddoppia (anche più termini col tipo di danno,
 * "2d6 fuoco + 1d4 fuoco persistente": l'impulso); gli extra sono termini col proprio segno ("+1d10", "-1"), non raddoppiati.
 */
export function formatCriticalTitle(body: string, ...extras: string[]): string {
    return formatMultipliedTitle(2, body, ...extras);
}

/** Come `formatCriticalTitle` con fattore 2 o 3 (`(<corpo>)×3 + <extra>`). */
export function formatMultipliedTitle(factor: DamageFactor, body: string, ...extras: string[]): string {
    return `(${sumFlatTerms(body)})×${factor}${extras.filter(Boolean).map(extra => spacedTerm(sumFlatTerms(extra))).join('')}`;
}

/**
 * `rollFormula` is the formula THROWN: the normal damage (same dice, no doubling) followed by the parts a critical hit adds apart;
 * `plan` says how the total is built from it (body × factor, then the apart parts added).
 */
export function weaponCriticalDamage(input: WeaponCriticalInput, factor: DamageFactor = 2): { rollFormula: string; title: string; plan: MultipliedRollPlan } {
    const extra = input.criticalExtra ?? '';
    const fatal = input.fatalDie ? `+1d${input.fatalDie}` : '';
    const dice = (input.criticalDice ?? '') + fatal;
    const base = input.fatalDie ? withWeaponFaces(input.formula.replace(/\s+/g, '').toLowerCase(), input.fatalDie) : input.formula;
    const plan = planMultipliedRoll(base, factor, extra, dice);
    return { rollFormula: plan.formula, title: formatMultipliedTitle(factor, base.replace(/\s+/g, ''), extra, dice), plan };
}
