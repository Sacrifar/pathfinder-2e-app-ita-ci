/**
 * Foundry rule formulas that read the weapon of the Strike (`@weapon.system.damage.dice`, `@weapon.system.runes.striking`,
 * `@weapon.system.runes.potency`): the number is only known where the Strike is (the weapon card, the dice dialog). Outside a
 * Strike the formula stays unresolved and the rule never applies. One helper for the class features (classFeatureStrikes.ts) and the
 * feats / effects (weaponOptionalModifiers.ts).
 *
 * Not supported on purpose (no value on the sheet): `@weapon.level` (alchemical item level), `@weapon.flags...attackItemBonus`,
 * `@weapon.system.splashDamage.value`: they leave the formula unresolved.
 */

export interface WeaponFormulaInput {
    /** Weapon damage dice of this Strike: base dice + striking rune (or Automatic Bonus Progression) */
    damageDice: number;
    /** Dice the striking rune adds (0-4) */
    strikingBonus?: number;
    /** Potency bonus of the weapon (0-4: rune or Automatic Bonus Progression) */
    potency?: number;
}

/**
 * Feats whose Foundry rule has no `persistent` category but whose book text is persistent damage: Fang Sharpener
 * (Lost Omens Character Guide: «1 persistent bleed damage per weapon damage die»; the Foundry text says only «bleed damage»).
 */
const PERSISTENT_BY_BOOK = new Set(['fang-sharpener']);

/**
 * Persistent damage (bleed, fire...) is taken at the end of the target's turns, never added to the roll total: a damage rule that is
 * persistent (`damageCategory` / `category` `persistent`, any `bleed` rule, or a feat the book makes persistent) is a roll of its own.
 */
export function isPersistentWeaponRule(rule: { [k: string]: unknown }, sourceSlug?: string): boolean {
    // Bleed IS persistent damage (Player Core, glossary: «bleed: a type of persistent damage»), also where the Foundry rule has no category: flat
    // (Bleeding Canines) or dice (Scalpel's Point, Blood Red Bludgeon, Brutal Critical)
    return rule.damageCategory === 'persistent' || rule.category === 'persistent'
        || ((rule.key === 'FlatModifier' || rule.key === 'DamageDice') && rule.damageType === 'bleed' && rule.category !== 'splash')
        || (!!sourceSlug && PERSISTENT_BY_BOOK.has(sourceSlug));
}

/** Does a rule value mention `@weapon.`? */
export function usesWeaponFormula(value: unknown): value is string {
    return typeof value === 'string' && value.includes('@weapon.');
}

/**
 * The formula with the weapon's numbers in place of its `@weapon.*` tokens, or undefined when a token is left that the sheet does not know
 * (never a 0 in its place: the caller drops the rule).
 */
export function resolveWeaponFormula(value: string, weapon: WeaponFormulaInput): string | undefined {
    const resolved = value
        .replace(/@weapon\.system\.damage\.dice/g, String(weapon.damageDice))
        .replace(/@weapon\.system\.runes\.striking/g, String(weapon.strikingBonus ?? 0))
        .replace(/@weapon\.system\.runes\.potency/g, String(weapon.potency ?? 0));
    return resolved.includes('@weapon.') ? undefined : resolved;
}
