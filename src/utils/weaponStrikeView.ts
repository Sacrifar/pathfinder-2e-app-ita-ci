/**
 * The numbers of one Strike with a weapon, mode by mode: what the dice window of the weapon needs to roll the attack and the damage
 * (attack bonus, damage formula, typed bonuses already inside them, optional modifiers, degree rules, critical data).
 * One builder for the two modes of a melee weapon that can be thrown (dagger, Light Hammer): the melee Strike as it is, and the thrown Strike,
 * which is a ranged Strike (Player Core: «make a ranged Strike with a thrown weapon»): the same functions on `asThrownWeapon(weapon)`.
 */
import type { Character, EquippedItem, WeaponCustomization, WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import type { StrikeView } from '../types/dice';
import type { DegreeAdjustmentRule } from './degreeOfSuccess';
import { getStrikeTraits } from './championSanctification';
import { applyBlessedArmamentRune } from './championBlessingSystem';
import { applySpellheartRunes, getSpellheartStrikeNotes } from './spellheartPassives';
import { resolveUnarmedRunes } from './fistStrike';
import { isRangedWeapon, withoutBombRunes } from './pf2e-math';
import { getStrikePrecisionFlat, mergeTypedDamage } from './classFeatureStrikes';
import { getStrikeDamageSources } from './strikeDamageSources';
import { fatalRuleDice } from './weaponCriticalDamage';
import { hasNoDirectDamage } from './strikeRuleDice';
import { criticalNaturalOf, getWeaponDegreeStatics, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getStrikeOutcomeNotes } from './strikeOutcomeTicks';
import { runeOutcomeNotes } from './runePersistent';
import { getSupportStrikeNotes } from './companionSupport';
import { staticCheckDegreeRules } from './checkRollDegree';
import { getExemplarCritThreshold } from './exemplarImmanence';
import { getStrikeAttackBonus, getStrikeExistingBonuses } from './strikeData';
import { deadlyCriticalDice, fatalDieOf, minimumFlatDamage } from './diceFormula';
import { itemKey } from './equipmentInstance';
import { asThrownWeapon, buildWeaponRangeRoll, getBaseRangeIncrement, type WeaponRangeRoll } from './weaponRange';
import { activeElementalParts, damageRunes } from './conditionalDamage';

/** The dice terms of a formula ("1d6 + 4 + 2d8" has two): the index of `diceGroupTypes`, which colours the 3D dice term by term */
export const countDiceTerms = (formula: string): number => (formula.match(/\d+d\d+/g) ?? []).length;

export interface StrikeViewBuild {
    /** The weapon with the Strike's traits applied (the grip, the sanctification...) */
    weapon: LoadedWeapon;
    weaponRunes: WeaponRunes | undefined;
    /** The base damage of the grip, before the elemental runes and the rules' dice */
    baseDamage: string;
    view: StrikeView;
}

/**
 * `baseWeapon` is the loaded weapon, or `asThrownWeapon(weapon)` for the thrown Strike of a melee weapon. `elementalDamage` gives the active elemental dice
 * of the runes (the same for both modes).
 */
export function buildWeaponStrikeView(
    character: Character,
    baseWeapon: LoadedWeapon,
    equippedItem: EquippedItem,
    isTwoHanded: boolean,
    elementalDamage: (runes: WeaponRunes | undefined) => string,
): StrikeViewBuild {
    const weaponCustomization = equippedItem.customization as WeaponCustomization | undefined;
    const weapon = { ...baseWeapon, traits: getStrikeTraits(baseWeapon.traits, character, baseWeapon, { hands: isTwoHanded ? 2 : 1, improvised: weaponCustomization?.improvised }) };
    // A bomb has no runes at all (Player Core / GM Core): what is saved on the entry does nothing
    const weaponRunes = damageRunes(character, withoutBombRunes(weapon, applySpellheartRunes(character, equippedItem, applyBlessedArmamentRune(character, equippedItem, (equippedItem as { runesResolved?: boolean }).runesResolved ? equippedItem.runes as WeaponRunes | undefined : resolveUnarmedRunes(character, weapon, equippedItem.runes as WeaponRunes | undefined)))));

    // The parts of the damage, ONE function shared with the card (strikeDamageSources.ts, MAPPA D1): the roll's own dice and fixed bonus, the rules' and class
    // features' dice (their "weapon damage die" is the die the base damage rolls in this grip, steps included) and the custom extra damage
    const sources = getStrikeDamageSources(character, weapon, isTwoHanded, { ...(equippedItem.instanceId ? { instanceId: equippedItem.instanceId } : {}), runes: weaponRunes, customization: weaponCustomization, ruleExtraDamage: equippedItem.ruleExtraDamage });
    const baseDamage = sources.baseDamage;
    const damageParts = sources.parts;
    const suppressed = !!damageParts?.baseSuppressed;
    const noDirect = !suppressed && (!baseDamage || hasNoDirectDamage(weapon.damage));
    const elemental = noDirect ? '' : elementalDamage(weaponRunes);
    // The damage type of each of those dice, so that the window names them like the card does (title and roll label). Only when they are the dice the caller added
    const runeParts = activeElementalParts(weaponRunes, character.activeConditionalDamage, itemKey(equippedItem));
    const typedRuneDice = runeParts.map(p => p.dice).join('+') === elemental ? runeParts : [];
    const { strikeWeapon, classStrike, applied: appliedRuleDice } = sources.ruleDice;
    const withElemental = elemental ? `${baseDamage}+${elemental}` : baseDamage;
    // Custom weapon option "extra damage": dice and flat of their own type, added to every Strike
    const customExtra = sources.customExtra;
    // The flat extras of ANOTHER damage type stay out of the formula and of the total (resistances, weaknesses and immunities work per type): `extraTypedDamage`, reported apart by the roll
    const extraFlat = sources.extraFlat;
    const customExtraText = [
        ...customExtra.dice.map(d => `+${d.dice}`),
        ...extraFlat.same.map(f => (f.value > 0 ? `+${f.value}` : `${f.value}`)),
    ].join('');
    const compose = (dice: typeof sources.ruleDiceList) => ({
        damage: baseDamage || suppressed ? (withElemental + dice.map(d => '+' + d.dice).join('') + customExtraText).replace(/^\+/, '') : '',
        extraTypedDice: [...typedRuneDice, ...dice.flatMap(d => d.damageType ? [{ damageType: d.damageType, dice: d.dice }] : []), ...customExtra.dice],
    });
    const { damage: formula, extraTypedDice } = compose(sources.ruleDiceList);
    const flat = mergeTypedDamage([...(damageParts?.typedOther ?? []), ...extraFlat.other]);
    // A flat addend can be the only surviving damage. Roll it exactly once.
    const flatBase = suppressed && !formula ? flat.shift() : undefined;
    const fullDamage = flatBase ? String(flatBase.value) : formula;
    const fatalDie = suppressed ? undefined : fatalDieOf(weapon.traits);
    const criticalDice = suppressed ? '' : deadlyCriticalDice(weapon.traits, baseDamage);
    const damage = minimumFlatDamage(fullDamage);

    const ranged = isRangedWeapon(weapon);
    const weaponDegreeStatics = getWeaponDegreeStatics(character, baseWeapon, weaponCustomization, ranged, equippedItem.instanceId);
    const outcomeNotes = getStrikeOutcomeNotes(character, baseWeapon);
    // La stessa nota può già arrivare dall'effetto di libreria acceso su quest'arma (Maniglia Fantasmagorica - Arma): resta una
    const strikeNotes = [...outcomeNotes, ...getSpellheartStrikeNotes(character, equippedItem).filter(n => !outcomeNotes.some(o => o.text === n.text)), ...getSupportStrikeNotes(character), ...runeOutcomeNotes(weaponRunes?.propertyRunes ?? [])];
    const exemplarCritNatural = getExemplarCritThreshold(character, { id: baseWeapon.id, instanceId: equippedItem.instanceId ?? baseWeapon.instanceId, damageType: baseWeapon.damageType });
    const exemplarCritRules: DegreeAdjustmentRule[] = exemplarCritNatural === undefined ? [] : [{ label: 'Branched Tree of Pain', adjustments: { success: 'to-critical-success' }, when: { natural: exemplarCritNatural } }];
    // Keen rune (GM Core): «a critical hit on a 19 on the die as long as that result is a success». Foundry has no rule for it (empty
    // `system.rules`): read from the resolved runes (etched, built into a specific weapon, Blessed Armament; none on a bomb)
    const keenCritRules: DegreeAdjustmentRule[] = weaponRunes?.propertyRunes?.includes('keen') ? [{ label: 'Keen', adjustments: { success: 'to-critical-success' }, when: { natural: 19 } }] : [];

    const view: StrikeView = {
        attackBonus: getStrikeAttackBonus(character, weapon, 0, weaponRunes, equippedItem),
        damage,
        damageBeforeMinimum: damage === fullDamage ? undefined : fullDamage,
        onHitOnly: sources.onHitOnly,
        diceGroupTypes: [
            ...Array(countDiceTerms(typedRuneDice.length ? baseDamage : withElemental)).fill(sources.onHitOnly ? sources.effectiveType : undefined),
            ...typedRuneDice.map(d => d.damageType),
            ...appliedRuleDice.map(d => d.damageType),
            ...classStrike.dice.map(d => d.damageType),
            ...customExtra.dice.map(d => d.damageType),
        ],
        extraTypedDice,
        // Flat damage of another type, NOT in `damage` (Arcane Cascade's force, the Rage of a spirit instinct, a custom «+3 fire»): one value per type, with its type
        extraTypedDamage: flat,
        // Flat damage inside `damage` that the label of the roll names («+2 precision», a custom «+3 slashing» on a slashing weapon)
        labelTypedDamage: [
            ...(damageParts ? getStrikePrecisionFlat(character, strikeWeapon) : []),
            ...extraFlat.same.map(f => ({ damageType: f.damageType, value: f.value })),
        ],
        isRanged: ranged,
        optionalModifiers: getWeaponOptionalModifiers(character, baseWeapon, weaponRunes, weaponCustomization, itemKey(equippedItem), { hands: isTwoHanded ? 2 : 1, criticalDice }),
        // The typed bonuses already inside the attack bonus and the damage: a ticked one of the same type keeps only the highest
        existingBonuses: getStrikeExistingBonuses(character, weapon, weaponRunes, weaponCustomization, classStrike.flat),
        // One source for the d20 that makes a success critical: the Foundry rules of the weapon (Savage Critical, Piercing Critical, Keen Flair: 19), the Exemplar ikon
        // or the Keen rune. The header (critOnNatural, on the die alone) and the outcome against the typed AC (degreeStatics) read the same rules
        critOnNatural: criticalNaturalOf([...weaponDegreeStatics, ...exemplarCritRules, ...keenCritRules]),
        criticalDice: criticalDice || undefined,
        fatalDie,
        ...(fatalDie && sources.ruleDiceList.some(d => d.weaponDie)
            ? { fatalDamage: compose(fatalRuleDice(sources.ruleDiceList, fatalDie)) } : {}),
        // The Exemplar ikon threshold is a rule too, so the outcome against the typed AC (and the banner that follows it) upgrades a hitting 19 like the die alone does
        degreeStatics: [...staticCheckDegreeRules(character, ranged ? 'ranged-attack' : 'attack'), ...weaponDegreeStatics, ...exemplarCritRules, ...keenCritRules],
        // Notes every Strike of this weapon carries under the outcome, with no tick (strikeOutcomeTicks.ts)
        ...(strikeNotes.length ? { outcomeNotes: strikeNotes } : {}),
    };
    const rollType = suppressed ? flatBase?.damageType ?? extraTypedDice[0]?.damageType : sources.onHitOnly ? sources.effectiveType : undefined;
    const rollWeapon = rollType ? { ...weapon, damageType: rollType, damageTypeFromEffect: true } : weapon;
    return { weapon: rollWeapon, weaponRunes, baseDamage: minimumFlatDamage(baseDamage), view };
}

export interface WeaponStrikeViews extends StrikeViewBuild {
    /** The range data of the roll window (increment, penalty rules, `canMelee`), undefined for a weapon with no range increment */
    range: WeaponRangeRoll | undefined;
    /** The thrown Strike of a melee weapon that can be thrown (`range.canMelee`); undefined for every other weapon */
    thrown: StrikeView | undefined;
}

/**
 * The Strike of a weapon for the roll window: the Strike as the weapon is (`view`), its range data, and, only for a melee weapon that can be thrown,
 * the thrown Strike (the same builder on `asThrownWeapon`). The one decision of «has a thrown Strike»: the window's panel does not take it.
 */
export function buildWeaponStrikeViews(
    character: Character,
    baseWeapon: LoadedWeapon,
    equippedItem: EquippedItem,
    isTwoHanded: boolean,
    elementalDamage: (runes: WeaponRunes | undefined) => string,
): WeaponStrikeViews {
    const main = buildWeaponStrikeView(character, baseWeapon, equippedItem, isTwoHanded, elementalDamage);
    const range = buildWeaponRangeRoll(character, main.weapon, main.weaponRunes);
    // The thrown Strike reads the increment of the Strike's traits (main.weapon: its thrown trait may come from a feat, Hurl at the Horizon), not only the loaded weapon's
    const thrown = range?.canMelee ? buildWeaponStrikeView(character, asThrownWeapon(baseWeapon, getBaseRangeIncrement(main.weapon).value), equippedItem, isTwoHanded, elementalDamage).view : undefined;
    return { ...main, range, thrown };
}
