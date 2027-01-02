/**
 * Dice types for the dice rolling system
 */

import type { OptionalRollModifier, OutcomeNote } from '../utils/situationalEffects';
import type { ExistingBonuses } from '../utils/optionalRollStore';
import type { RollLabelPart } from '../utils/rollLabel';
import type { SpellTextRoll } from '../utils/spellDescriptionDamage';
import type { SaveRollDegree } from '../utils/saveRollDegree';
import type { CheckRollDegree } from '../utils/checkRollDegree';
import type { DegreeAdjustmentRule } from '../utils/degreeOfSuccess';
import type { RollTwiceKeep } from '../utils/rollTwice';
import type { WeaponRangeRoll } from '../utils/weaponRange';
import type { AttackColumns } from '../utils/criticalDeck';

export interface WeaponRollData {
    weaponId: string;
    /** Equipped-weapon key (itemKey): scopes the ticked optional modifiers to this weapon */
    scopeKey?: string;
    weaponName: string;
    /** The name as label parts (name/nameIt), rendered in the language of whoever reads the session log; `weaponName` stays the roller's own text */
    nameParts?: RollLabelPart[];
    damage: string;  // Damage formula (e.g., "1d8+3")
    /** Original flat amount if the displayed damage was raised to 1. Apply ticks before the minimum. */
    damageBeforeMinimum?: string;
    /** The Strike deals direct damage only through a custom amount on a hit. */
    onHitOnly?: boolean;
    damageType: string;  // Damage type (e.g., "slashing")
    attackBonus: number;  // Base attack bonus without MAP
    /** Ranged attack in this same window after the single-use action has been spent. */
    subsequentAttack?: Pick<WeaponRollData, 'attackBonus' | 'existingBonuses' | 'range'>;
    isTwoHanded: boolean;  // Whether weapon is in two-handed mode
    isAgile: boolean;  // Whether weapon has agile trait (reduced MAP)
    mapStep?: number;  // Always-on MAP of the second attack (5, 4 agile, 3 agile with Agile Grace); the third takes twice as much
    element?: string;  // Optional: legacy single elemental type (kept for backward compatibility)
    elementalTypes?: string[];  // Optional: array of elemental types for multi-colored dice (e.g., ['fire', 'cold', 'acid'])
    extraTypedDamage?: Array<{ damageType: string; value: number }>;  // Flat damage of another type, NOT inside `damage` (Arcane Cascade force, spirit Rage, a custom «+3 fire»): the roll reports it apart (`DiceRoll.typedExtras`), never in the total
    labelTypedDamage?: Array<{ damageType: string; value: number }>;  // Flat damage INSIDE `damage` that the label of the roll names («+2 precision»)
    diceGroupTypes?: Array<string | undefined>;  // Damage type of each dice term of `damage`, in order (undefined = none): colours the 3D dice
    rollGroupTypes?: Array<string | undefined>;  // The same for one damage roll whose formula lost a term (withoutReplacedDice)
    extraTypedDice?: Array<{ damageType: string; dice: string }>;  // Extra dice of another damage type already inside `damage` (Grudge Strike 2d6 void/vitality): shown in the label
    isRanged?: boolean;  // Ranged Strike: also takes the ranged-attack optional modifiers
    /** Alchemical bomb / unarmed attack: which row of the critical hit and fumble decks the Strike takes (criticalDeck.ts `deckWeaponKind`) */
    bomb?: boolean;
    unarmed?: boolean;
    /** Ranged or thrown weapon: the range increment the player declares on the attack roll (weaponRange.ts `attackRangePenalty`); without it the window has no range choice */
    range?: WeaponRangeRoll;
    /**
     * A melee weapon that can be thrown (`range.canMelee`): the numbers of the thrown Strike, a ranged Strike (Dexterity, ranged-attack and ranged-damage
     * selectors, its own ticks). The fields above are the melee Strike; the window takes these ones when the player declares a range increment 1-6
     * (thrownStrike.ts `resolveWeaponStrike`)
     */
    thrown?: StrikeView;
    /** The pristine numbers (the Strike as loaded, with the whole list of ticks), kept inside a data the window resolved to the thrown Strike or to a range increment that hides ticks (the roll stores it): the resolver is idempotent and can go back to any increment */
    meleeView?: StrikeView;
    attackMinD20?: number;  // Attack roll: a d20 below this counts as this value (Perfected Form fortune effect)
    criticalDice?: string;  // Dice added (not doubled) on a critical hit, e.g. "+1d10" from the deadly trait
    fatalDie?: number;  // Fatal trait (fatal-d12): on a critical hit the weapon's dice become this size and one more is added (weaponCriticalDamage.ts)
    /** Only present when an active rule supplies additional dice of a fatal weapon. */
    fatalDamage?: { damage: string; extraTypedDice: Array<{ damageType: string; dice: string }> };
    optionalModifiers?: OptionalRollModifier[];  // Situational attack/damage modifiers the player can tick for this roll
    /** Typed bonuses already inside `attackBonus` / `damage` (buffs, potency rune): a ticked bonus of the same type keeps only the highest (strikeData.getStrikeExistingBonuses) */
    existingBonuses?: { attack: ExistingBonuses; damage: ExistingBonuses };
    /** Lowest natural d20 that counts as a critical success on the attack roll (Keen Flair: 19); default 20 */
    critOnNatural?: number;
    /** Degree rules of the attack that apply with no tick (an effect that is on: Desperate Swing), for the outcome against the typed AC */
    degreeStatics?: DegreeAdjustmentRule[];
    /** Notes of the outcome every Strike of this weapon carries, with no tick (the Pernicious Spore Bomb, a Strike under Desperate Swing): shown under the outcome (strikeOutcomeTicks.ts) */
    outcomeNotes?: Array<OutcomeNote & { source: string; sourceIt?: string }>;
}

/** What one mode of a Strike changes in the roll data of a weapon: the melee and the thrown Strike of a melee weapon that can be thrown (weaponStrikeView.ts) */
export type StrikeView = Pick<WeaponRollData, 'attackBonus' | 'damage' | 'damageBeforeMinimum' | 'onHitOnly' | 'diceGroupTypes' | 'extraTypedDice' | 'extraTypedDamage' | 'labelTypedDamage' | 'isRanged' | 'optionalModifiers' | 'existingBonuses' | 'critOnNatural' | 'criticalDice' | 'fatalDie' | 'fatalDamage' | 'degreeStatics' | 'outcomeNotes'>;

export interface ImpulseRollData {
    impulseType: 'blast' | 'attack' | 'damage';
    impulseName: string;
    /** The name as label parts, rendered in the language of whoever reads the session log */
    nameParts?: RollLabelPart[];
    element: string;  // For kineticist element (air, fire, earth, etc.)
    /**
     * Tipo di danno del termine iniziale (o dell'unico termine) per il titolo dei bottoni: Esplosione = tipo scelto (es. 'cold'
     * con Versatile Blasts); altri impulsi = tipo del tag @Damage. Il tiro non lo usa.
     */
    damageType?: string;
    /** Tipi dei termini di `otherDamage` ("persistent fire"; '' se senza tipo o cura), nello stesso ordine: solo per il titolo */
    otherDamageTypes?: string[];
    attackBonus: number;  // Base attack bonus without MAP
    /** Typed bonuses already inside `attackBonus` (buffs, condition penalties): a ticked one of the same type keeps only the highest (impulseRollModifiers.getImpulseAttackExistingBonuses) */
    existingAttackBonuses?: ExistingBonuses;
    damage: string;  // Damage formula
    /**
     * Impulses whose rolled `damage` has more terms than the initial damage (persistent damage, healing): the first initial-damage
     * term (with the always-on bonus) and the other terms, so that the ticked damage modifiers only go to the initial one.
     * `initialDamage` is '' when there is no initial damage at all (nothing to arm). Both undefined: `damage` is one initial term.
     */
    initialDamage?: string;
    otherDamage?: string;
    /** The rolled formula is a healing roll (not damage): the dice window shows a single "Healing" button, no critical one */
    healing?: boolean;
    isAgile: boolean;  // Whether blast is agile
    isMelee: boolean;  // Whether blast is melee (affects damage mod)
    isTwoActions: boolean;  // For blast: whether it's 2-action version (affects damage mod)
    /** Situational attack/damage modifiers the player can tick for this roll (selectors `impulse-attack` / `impulse-damage`) */
    optionalModifiers?: OptionalRollModifier[];
    /** Scope of the ticks above (optionalRollStore.scopedModifierId): the roll only consumes the ticks of this window */
    scopeKey?: string;
    /** Fortune / misfortune of an effect that is on that applies to the attack roll with no tick (Ill Omen «Critical Failure»): `staticDegreeRulesFor(character, 'impulse-attack')` */
    degreeStatics?: DegreeAdjustmentRule[];
}

export interface SpellRollData {
    spellId: string;
    spellName: string;
    /** The name as label parts (name/nameIt), rendered in the language of whoever reads the session log */
    nameParts?: RollLabelPart[];
    rank: number;  // 0 for cantrips, or the base rank of the spell
    heightenedLevel?: number;  // The level at which the spell is heightened (if different from base rank)
    damage?: string;  // Damage formula if any
    /** Healing-only spell (Soothe): `damage` holds the healing formula and the dice window and the log say «Healing», not «Damage» */
    healingOnly?: boolean;
    /** Alternative heals of one cast, one per use and never summed (Vital Beacon): one button each, `damage` is the first one */
    healingSteps?: string[];
    /** Dictionary key of the note under those buttons, when the spell has one (it states that spell's own rule) */
    healingStepsNoteKey?: string;
    /** Alternative or labelled rolls from the text: one button each, `damage` is the first damage one */
    textRolls?: SpellTextRoll[];
    /** Heal Mount: what Lay on Hands restores to the champion's mount, instead of `healing` */
    mountHealing?: string;
    /** "Damage + healing" spells (Heal, Harm, Lay on Hands...): the healing formula, without the damage bonuses (`damage` is the damage branch) */
    healing?: string;
    /** Persistent damage that depends on an outcome or a condition ("2d6 persistent fire"), apart from `damage`: each one has its own roll (utils/spellFailurePersistent.ts) */
    conditionalPersistent?: Array<{ on: 'failure' | 'criticalFailure' | 'criticalHit' | 'hit' | 'success' | 'always'; damage: string; note?: { en: string; it: string } }>;
    element?: string;  // For elemental spells
    spellAttack: number;  // Spell attack bonus
    spellDC: number;  // Spell DC
    castTime: string;  // Action cost
    requiresAttackRoll?: boolean;  // True if spell requires an attack roll (has 'attack' trait)
    optionalModifiers?: OptionalRollModifier[];  // Situational spell attack modifiers the player can tick (Deck of Destiny)
    /** Typed bonuses already inside `spellAttack` (buffs, condition penalties): a ticked one of the same type keeps only the highest (spellRollModifiers.getSpellAttackExistingBonuses). The damage roll has none: its reduction is in the ticks themselves */
    existingAttackBonuses?: ExistingBonuses;
    /** Scope of the scoped ticks among `optionalModifiers` (Courageous Anthem): the roll also consumes only the ticks of this window */
    scopeKey?: string;
    /** Fortune / misfortune of an effect that is on that applies to the spell attack roll with no tick (Ill Omen «Critical Failure»): `staticDegreeRulesFor(character, 'spell-attack')` */
    degreeStatics?: DegreeAdjustmentRule[];
}

/** One group of a group-initiative throw: the i-th d20 of the throw belongs to the i-th group. */
export interface GroupInitiativeGroup {
    name: string;
    /** Combatant ids (session.monsters) that share the group's d20 */
    memberIds: string[];
    /** Initiative modifier of the type (chosen skill of the stat block, Perception by default, +0 for quick combatants) */
    modifier: number;
    skill: string;
}
/** A single 3D throw of N d20 (formula "Nd20"), one die per monster type; published as N log rolls once the dice have stopped. */
export interface GroupInitiativeSpec { groups: GroupInitiativeGroup[] }

export interface DiceRoll {
    id?: string;
    kind?: 'roll' | 'initiative';
    initiativeSkill?: string;
    formula: string;
    label: string;
    /** The label as parts, rendered in the language of whoever reads the roll (session log); `label` stays as the fallback text */
    labelParts?: RollLabelPart[];
    /** Etichetta da mostrare nella finestra dei dadi di questo dispositivo, quando differisce da `label` (nomi di creatura e Colpi nella lingua di chi tira). Mai pubblicata in sessione. */
    displayLabel?: string;
    /** Group initiative throw (GM): the roll itself is never published, its dice are split in one log roll per group */
    groupInitiative?: GroupInitiativeSpec;
    /** Published log roll of ONE group: the combatants it sets and the `order` block that keeps them contiguous */
    groupResult?: { memberIds: string[]; order: number };
    total: number;
    rolls: Array<{
        count: number;
        sides: number;
        results: number[];
        total: number;
        /** "Roll twice": the d20 that was thrown and not kept (`results` holds the kept one only) */
        discarded?: number[];
    }>;
    /** Fortune / misfortune: the formula throws two d20 (`2d20+X`) and the roll keeps the higher / lower one (utils/rollTwice.ts) */
    rollTwice?: RollTwiceKeep;
    /** Fortune and misfortune cancelled out: a normal roll, without the weapon's minimum d20 (Perfected Form) */
    rollTwiceCancelled?: boolean;
    modifier: number;
    isCritSuccess: boolean;
    isCritFailure: boolean;
    /** Degree of success against the typed DC / AC, once known (set by the dice window; absent without a DC: no degree exists, so a natural 1 / 20 is no critical) */
    outcomeDegree?: 0 | 1 | 2 | 3;
    /** Natural d20 value from which the roll is flagged as critical success (Keen Flair: 19); default 20 */
    critOnNatural?: number;
    timestamp: number;
    /** Table seen at throw time, before waiting for 3D dice or connectivity. Zero means never cleared. */
    initiativeClearedAt?: number;
    rollsClearedAt?: number;
    /** Manual roll (physical d20 typed in, prepared total): already final, no 3D dice are thrown and it is shared at once */
    manual?: boolean;
    /** UX-02 (GM tracker initiative): the roll does not open the dice window; use with `manual` (no 3D dice, shared at once) */
    quiet?: boolean;
    /** Local only (never shared): the total of a roll with 3D dice is final, because the dice stopped or will never land (fallback, library failed). Until then the total is provisional. */
    landed?: boolean;
    /** The total is half the dice (rounded down): damage of a missed Strike with Certain Stratagem */
    halved?: boolean;
    /** With `halved`: how many of the LAST dice groups of the formula are added whole (an activation that asks only for damage, on the damage of a missed Strike) */
    unhalvedDice?: number;
    /** The total is twice the dice (critical hit of a stat block creature, rolled normally and doubled): kept when the 3D dice correct the roll */
    doubled?: boolean;
    /** With `doubled`: how many of the LAST dice groups of the formula are added after the doubling (the deadly / fatal die of a critical hit) */
    undoubledDice?: number;
    /** With `doubled`: the flat part of the formula (sum of the flat terms) added after the multiplication too (a flat extra of a critical hit, splash...) */
    undoubledFlat?: number;
    /** With `doubled`: the tail of `formula` that is NOT multiplied ("+1d10", the deadly die), for the breakdown «(2d8+4) ×2 + 1d10 = 37» */
    undoubledText?: string;
    /** With `doubled`: the multiplier when it is not 2 («triplo danno» ×3, carte opzionali del gruppo); absent = ×2 */
    damageFactor?: 3;
    /** Flat damage of a type OTHER than the roll's own (Oath of the Slayer: +3 spirit on a vitality spell): NEVER part of `total`, shown and published apart (weaknesses, resistances and immunities work per type) */
    typedExtras?: Array<{ damageType: string; value: number }>;
    /** Local throw plan. The main formula and total describe the Strike. Only the resulting typedExtras travel to the GM. */
    spellDamage?: Array<{ formula: string; damageType: string; factor: number; nonAttack?: boolean }>;
    /** Explicit mark of a DAMAGE roll made where the app creates it without weapon/spell/impulse data (stat block attacks of the GM): only these (and
     *  the rolls with those data) show the damage type of their label as an icon. Never set on recharge, checks, saves or initiative. Old rolls: text. */
    damage?: boolean;
    element?: string;  // Optional: for kineticist elemental blasts (air, fire, earth, metal, water, wood)
    weaponData?: WeaponRollData;  // Optional: weapon data for weapon-specific dicebox actions
    impulseData?: ImpulseRollData;  // Optional: impulse data for impulse-specific dicebox actions
    spellData?: SpellRollData;  // Optional: spell data for spell-specific dicebox actions
    /** Saving throw of the character: the dice window offers a DC field and shows the outcome with the character's degree adjustments */
    saveRoll?: SaveRollDegree;
    /** Skill / Perception check of the character: the dice window offers a DC field and shows the outcome with the armed degree ticks (Sure Feet...) */
    degreeRoll?: CheckRollDegree;
    /** Attack roll made on the sheet without weapon / spell / impulse data (battle form Strike, barbarian blast): the rows of the critical decks.
     *  Local only (not part of the published roll) */
    deckAttack?: AttackColumns;
    /** The attack roll is a creature's (monster, summon, companion), not the sheet character's: its level and the hard DC for that level, when known
     *  (the DC of the critical card's effects; the level for the GM's level rule). Local only, like `deckAttack` */
    deckAttacker?: { level?: number; dc?: number };
}

export interface DiceConfig {
    enable3D?: boolean;
    soundEnabled?: boolean;
    autoHide?: boolean;
    hideDelay?: number;
}

export interface DiceTheme {
    name: string;
    diceColor: string;
    labelColor: string;
    outlineColor: string;
    texture?: string;
    material?: 'plastic' | 'metal' | 'wood' | 'glass';
}

export const defaultDiceThemes: Record<string, DiceTheme> = {
    default: {
        name: 'Default',
        diceColor: '#f59e0b',
        labelColor: '#ffffff',
        outlineColor: '#000000',
        material: 'plastic'
    },
    fantasy: {
        name: 'Fantasy',
        diceColor: '#8b5cf6',
        labelColor: '#ffd700',
        outlineColor: '#4c1d95',
        material: 'plastic'
    },
    classic: {
        name: 'Classic',
        diceColor: '#ef4444',
        labelColor: '#ffffff',
        outlineColor: '#000000',
        material: 'plastic'
    }
};
