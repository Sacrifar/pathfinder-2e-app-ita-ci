/**
 * Situational effects of a character: rule elements that only apply in a situation.
 *
 *   - Effects behind a toggle (rage, a form, a stance, a condition, "while flying") are grouped by the
 *     toggle that switches them on. The panel shows the group, the player turns it on, recalculation
 *     applies the effects to the sheet numbers (see activeRules.ts / situationalToggles.ts).
 *   - FlatModifiers that depend on the target or the roll (`action:climb`, `target:trait:undead`, Eyes of the
 *     Cat "visual") stay out of the base totals and are offered as optional modifiers for one roll.
 *   - Anything else that still depends on roll context is listed as "unresolved" (no toggle can apply it).
 */

import { getCustomExtraDamageDice, getCustomOptionalModifiers } from './customEffects';
import { getBattleFormSaveModifiers } from './battleFormRollModifiers';
import { getGunslingerRollModifiers, livingFortification } from './gunslingerDeeds';
import { getOutskirtDwellerBoonModifiers } from './outskirtDwellerBoon';
import { getExemplarRollModifiers, IKON, IKON_BUFF_SOURCE } from './exemplarImmanence';
import { getBuffDisplayName } from './buffDisplayName';
import { getUsableIkonIds } from './exemplarIkons';
import { isSparkInOrJustCastOut } from './exemplarSpark';
import { isExemplarCharacter } from './exemplarStrikes';
import { getBloodMagicSelfModifiers } from './sorcererBloodMagic';
import { getActiveBloodMagicEffects, getKnownBloodMagicEffects, sorcererBloodline } from './sorcererBloodMagicEffects';
import { getSorcererFeatRollModifiers } from './sorcererEvolutions';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { hasClassFeatureOf } from './classFeatureOf';
import { getDragonDiscipleResistanceType, DRAGON_BLOODLINE_TYPE_REF } from './dragonDisciple';
import { describeDegreeAdjustments, parseDegreeAdjustmentRecord, DEGREE_KEYS, type DegreeKey, type DegreeAdjustmentRecord, type DegreeAdjustmentRule, type DegreeWhen } from './degreeOfSuccess';
import { getCourageousAnthemSaveModifiers } from './bardComposition';
import { GUARDS_FURY_TOGGLE, getGuardsFuryRageIncrease, hasGuardsFury, hasSuperstitiousResilience, isRaging } from './barbarianRage';
import { en, it } from '../i18n/barbarianLabels';
import { featRulePickState, featRuleNeedsMissingPick, featRuleReadsEmptyPick, isFeatOwnOptionAtom } from './featDailyPicks';
import { BATTLE, canEmbodyBattle, battleModifiers } from './animistEffects';
import type { Character } from '../types';
import { getInvalidAncestryFeats } from './ignoredFeats';
import { APPLIED_CLASS_FEATURES } from './classFeatureChoices';
import { getActiveRules, ENLARGE_FEATS, TOGGLE_WITH_PICK_OPTIONS, getAppliedClassFeatureRules, getClassFeatureRules, isUntrainedSkillBonus, buildRuleFlags, buildSheetFacts, evaluateSheetPredicate, evaluateRuleNumber, manualRuleKey, resolveSelectionRef, originChoiceRollOptions, factsForRule, type ActiveRule, type SheetFacts } from './activeRules';
import { DRAGONBLOOD_REF, resolveDragonbloodAtom } from './dragonbloodRef';
import { featRuleAwaitsPick } from './ruleValues';
import { ruleTypes } from './recalcDefenses';
import {
    BOMB_LAUNCHER_ID, BOMB_LAUNCHER_TOGGLE, CROSSBOW_CRACK_SHOT_TOGGLE, FAVORABLE_WINDS_TOGGLE, FEATHERLIGHT_FLETCHING_PREFIX,
} from './rangeToggles';
import { heldCrossbows } from './crossbowCrackShot';
import { hasFavorableWindsFeat, hasFeatherlightFletching, hasRangeIncrement } from './weaponRange';
import { HELD_OBJECT_TOGGLE, classifyAtom, deniedPredicateAtoms, getEffectiveToggles, getLibraryEffectToggles, isLinkedToggle, positivePredicateAtoms } from './situationalToggles';
import { BEASTKIN_HYBRID_TOGGLE } from './werecreatureArchetype';
import { getWeaponNoteTicks } from './weaponNotes';
import { mapFlatModifierSelector, mapEquipmentSelector, expandAbilityBasedSelector, hasCriticalCondition, DEFENSE_DC_SELECTORS } from './recalcModifiers';
import { effectRollOptions } from './effectInstances';
import { stanceEffects } from './stanceState';
import { isRuleOfUnchosenOracleSpell } from './oracleChoices';
import { getFighterRollModifiers } from './fighterStrikeModifiers';
import { getMasterMonsterHunterModifiers } from './rangerFeatEffects';
import { getWildNailsDamage } from './witchSimpleFeats';
import { getInvestigatorSituationalModifiers, athleticStrategistSubstitution } from './investigatorVials';
import { adjustedBonus, adjustEffectValue, listEffectAdjustments, listEffectAdjustmentToggles, listFeatAdjustments, ruleSelectors, ruleSlug } from './featAdjustModifiers';
import { isSingleRollModifier } from './recalcEffects';
import { offersOverdriveFire, OVERDRIVE_FIRE_TOGGLE } from './inventorWeapon';
import { applyAdjustmentsToTicks, addAdjustAlternativeTicks, applyAdjustMode, listTaggedToggleAdjustments } from './adjustModifierRules';
import { fitProficiencyTicks } from './proficiencyTicks';
import { getEffectById } from '../data/effectLibrary';
import { RUNE_WARD_TOGGLE, RUNE_WARD_VALUE, hasRuneWard } from './runeWard';
import { CHAMPION_AURA_ATOM, hasAuraDefaultOn } from './auraDefaultOn';
import { getBannerPosition } from './bannerPosition';
import { hasExpandAura } from './championAuraSystem';
import { championAuraReachesAMinion, hasChampionAuraOffers } from './championAuraAllies';
import { getFolioTacticIds, getTacticById } from './commanderTactics';
import { needsBannerAura } from './tacticBannerAura';
import { AGILE_SHIELD_GRIP_TOGGLE, hasAgileShieldGrip } from './agileShieldGrip';
import { STRIKE_TRAIT_TOGGLES, hasStrikeTraitFeat } from './strikeTraitToggles';
import { swashbucklerParry } from './swashbucklerParry';
import { getWrestlerGrappleTicks } from './wrestlerGrappleTicks';
import { isWeaponOwnAttackRule, isWeaponOwnDamageRule, predicateConditions } from './weaponOwnRules';
import { collectRollAtoms, rollAtomsJoinOf, type RollAtomsJoin } from './rollAtomTree';
import { getBackgrounds, getFeatById, getHeritageById, getShields, getWeapons } from '../data/pf2e-loader';
import { hasGreatShieldMastery } from './guardianSimpleFeats';
import { armorReflex } from './armorReflex';
import { getACItemBonus, getSaveItemBonus } from './pf2e-math';
import { traitNameIt } from './traitLabel';
import { getBuffBonus, getConditionSlug, getEffectiveConditions } from './conditionModifiers';
import { automaticInitiativeStatistic, initiativeSelector, initiativeStatisticOfAtom, initiativeStatisticsOfPredicate } from './initiativeStatistic';
import { evaluateWeaponPredicate, type PredicateWeapon } from './weaponPredicateFilter';
import { rollTwiceNote, type RollTwiceKeep } from './rollTwice';
import { isPersistentWeaponRule, usesWeaponFormula } from './weaponFormula';
import { isAutomaticRecoveryRule } from './automaticRecovery';
import { HUNTERS_EDGE_PRECISION_GROUP, SHARED_PRECISION_EFFECT_SLUG } from './sharedHuntersEdge';
import { FEATS_WITH_OWN_STRIKE_TICK } from './ownStrikeTickFeats';
import { localizeSourceByKind } from './sourceNameLabel';
import { allyRulesEffectNameIt } from '../data/allyBuffCatalog';
import { definitionAtoms, strikePropertyKind, strikePropertyNotRead, ITEM_ALTERATION_DEDICATED_SLUGS, itemAlterationDamageType, itemAlterationFacesRead,itemAlterationIsOwn, itemAlterationPredicate, itemAlterationRuneNotRead, itemAlterationTraitMode, itemAlterationTraitNotRead } from './strikePropertyRules';

/** The atoms of a predicate that can make it true: those of a list or an `and`, and every branch of an `or` (Gloom Blade: dim light OR darkness) */
function orPredicateAtoms(predicate: unknown, out: string[] = []): string[] {
    if (typeof predicate === 'string') out.push(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => orPredicateAtoms(p, out));
    else if (predicate && typeof predicate === 'object') {
        const p = predicate as { and?: unknown; or?: unknown };
        if (Array.isArray(p.and)) orPredicateAtoms(p.and, out);
        if (Array.isArray(p.or)) orPredicateAtoms(p.or, out);
    }
    return out;
}
import { oraclePsychicRolls } from './oraclePsychicRolls';
import { getOracleCurseKey, getOracleCurseboundApplied, TEMPEST_METAL_TOGGLE } from './oracleCurseEffects';
import { deityFavoredIdsOf } from './grantedStrikeAlterations';
import { wieldedWeapons } from './wieldedWeapons';
import { isRangedWeapon } from './weaponIsRanged';
import { isStrikeStanceActive } from './grantedUnarmedStrikes';
import { isBestialRageActive } from './barbarianAnimalInstinct';
import { foundrySlug } from './activeRules';
import { spellAreaToggleAtoms } from './spellAreaRules';
import { SPELLSHAPE_BAR_SLUGS } from './spellshapeBarSlugs';
import { getItemToggleRows, getShieldAcBonus, getShieldCoverBonus, TAKE_COVER_TOGGLE } from './itemToggleStats';
import { isShieldRaised } from './shieldStats';

export type SituationalEffectKind =
    | 'resistance' | 'weakness' | 'immunity' | 'fast-healing'
    | 'speed' | 'sense' | 'size' | 'modifier' | 'damage-dice' | 'map' | 'degree' | 'damage-alteration' | 'roll-twice';

export interface SituationalEffect {
    id: string;
    kind: SituationalEffectKind;
    source: { kind: string; name: string; slug?: string };
    /** resistance/weakness/immunity damage type, speed type, sense type, size */
    type?: string;
    value?: number;
    /** The value is the badge of this condition (`@actor.conditions.doomed.badge.value`): with the condition absent it is 0, so the label says "= condition value" */
    valueFromCondition?: string;
    /** FlatModifier whose value reads the weapon of the Strike (`@weapon.system.damage.dice`): the number is unknown here (`value` stays undefined) and is worked out per weapon (weaponFormula.ts) */
    weaponFormula?: string;
    /** `slug` of that rule: the AdjustModifier (multiply) rules of the same source point at it (Undead Slayer: double against vampires) */
    weaponRuleSlug?: string;
    /** The damage is persistent (book or rule): a reminder with the number, not part of the roll total */
    persistent?: boolean;
    /** The dice are splash damage of a Strike (lotto H7): the «Splash damage» roll of that Strike, never part of the roll total */
    splash?: boolean;
    /** The rule comes from an item (weapon): it applies to that item's own Strike only */
    ownerItemId?: string;
    /** FlatModifier: Foundry selectors, our bonus selectors and bonus type */
    selectors?: string[];
    bonusSelectors?: string[];
    bonusType?: string;
    /** DamageDice: the extra dice, e.g. `2d6` (`type` is the damage type) */
    dice?: string;
    /** Foundry `critical` of a damage rule: true = only on a critical hit, false = only when the hit is not critical */
    critical?: boolean;
    /** AdjustDegreeOfSuccess: [rolled degree, adjustment] pairs (success -> to-critical-success...), shown as a reminder for the roll */
    degreeAdjustments?: Array<[string, string]>;
    /** AdjustDegreeOfSuccess on saving throws: the same adjustment as a record, applied to the save's outcome (degreeOfSuccess.ts) */
    degreeRecord?: DegreeAdjustmentRecord;
    /** AdjustDegreeOfSuccess with a natural-d20 condition (Savage Critical): the roll applies the rule only on that d20 (`DegreeAdjustmentRule.when`) */
    degreeWhen?: DegreeWhen;
    /** The roll applies this degree rule on its own (its toggle is on; see `staticDegree`): listed in the panel, never offered as a tick */
    autoApplied?: boolean;
    /** RollTwice: fortune (`higher`) or misfortune (`lower`) on the rolls of `selectors`; offered as a tick on those rolls (rollTwice.ts) */
    rollTwice?: RollTwiceKeep;
    /** RollTwice or FlatModifier of an effect of a single roll (`removeAfterRoll`): the instance of the library effect that the roll consuming its tick switches off (spentEffects.ts) */
    endsEffect?: string;
    /** RollTwice of a library effect, or its modifier of a single roll: the instance of the effect that gives it (the tick goes away when the effect is switched off, spentEffects.ts) */
    fromEffect?: string;
    /** Also needs the target/roll context after the toggle is on (the effect becomes an optional roll modifier) */
    needsRoll: boolean;
    /** Roll-context atoms that stay unresolved (action:climb, item:trait:emotion, visual…) */
    rollAtoms: string[];
    /** How `rollAtoms` combine when they all come from one `or` / `and` of the predicate («A o B» / «A e B»); absent for one atom or a mix (lotto R6) */
    rollAtomsJoin?: RollAtomsJoin;
    /** The rule's predicate (choices resolved), kept only when it names `item:*` atoms: a weapon card evaluates them against its weapon (weaponPredicateFilter.ts) */
    predicate?: unknown;
    /** The rule's predicate can only hold through an action (`action:lie`, `action:seek`…): its tick never reaches an initiative roll (requiresAction) */
    needsAction?: boolean;
    /**
     * The rule needs more than one switch (implement held + Intensify Vulnerability, implement held + aura) and one of them is off:
     * it gives nothing yet, so it is no tick of a roll and a row that is on does not list it (the rows that are off say what it would give)
     */
    awaitsToggle?: boolean;
    /** The damage type is chosen at the table (Secrets of Steel: the type of Bespell Strikes' extra damage): there is no fixed type to show */
    typeVaries?: boolean;
    /** DamageAlteration property other than the damage type (e.g. "dice-faces": the damage die grows one step) */
    alterationProperty?: string;
    /** An item's own toggle that changes its numbers (alterationProperty `item-stats`): shield AC bonus and Hardness added, Bulk the new value (lotto H2) */
    itemStats?: { acBonus?: number; hardness?: number; bulk?: number };
    /** AdjustStrike: what the confirmed rule gives the Strikes (the rules of one source that wait for the same condition share one row and one confirmation) */
    strikeProperties?: Array<{ kind: 'trait' | 'material' | 'rune'; value: string }>;
    /** ItemAlteration behind a toggle: the traits the toggle takes from the Strikes, and the step of their damage die (-1 one step smaller, +1 larger) */
    strikeRemoved?: string[];
    strikeDieStep?: number;
    /** ItemAlteration runes behind a toggle (Gloom Blade, Frost Fair Yanyuedao): the weapon acts as having a potency rune +N and a striking rune of this grade (1 striking, 2 greater, 3 major) */
    strikeRunes?: { potency: number; striking: number };
    /** Unresolved effects: key of the manual confirmation (`activeToggles`); the player ticks it when the situation applies */
    manualKey?: string;
    /** Unresolved effects: the player confirmed it, so it is applied to the sheet */
    confirmed?: boolean;
    /** Unresolved effects: a choice of the source is still to be made (Draconic Resistance without a dragon): nothing to confirm yet */
    needsChoice?: boolean;
}

export interface SituationGroup {
    /** The roll option that switches the group on (self:effect:rage, self:condition:drained…) */
    toggle: string;
    on: boolean;
    /** The sheet state drives it (rage, a condition) */
    linked: boolean;
    effects: SituationalEffect[];
}

export interface SituationalEffects {
    groups: SituationGroup[];
    /** Target/roll dependent FlatModifiers that have no toggle: optional modifiers per roll */
    rollModifiers: SituationalEffect[];
    /**
     * Depend on the roll context or the target (resistances vs. a trait, …): listed with a manual confirmation
     * (`manualKey`) the player ticks when the situation applies; ticked ones are applied like any other rule.
     */
    unresolved: SituationalEffect[];
    /** AdjustDegreeOfSuccess of an effect that is on / an item in use that needs no confirmation (no predicate, or already true): applied by the roll itself (`staticDegreeRulesFor`) */
    staticDegree: SituationalEffect[];
    /**
     * RollTwice of a library effect that is on and holds for EVERY roll of its selector, with no condition left and not of a single roll (Outcast's Curse,
     * Ill Omen on a Critical Failure): turning it on is the player's choice, so the roll applies it on its own (`staticDegreeRulesFor`, the same single point
     * as `staticDegree`), never a tick to arm
     */
    staticRollTwice: SituationalEffect[];
    /**
     * AdjustDegreeOfSuccess of a Strike that holds ALWAYS when the weapon meets the rule's `item:*` condition and the d20 is the right one
     * (Savage Critical, Piercing Critical, Keen Flair: natural 19 on a weapon of the right proficiency): no tick, the weapon card
     * applies it per weapon (`weaponDegreeRulesFor`, weaponOptionalModifiers.ts) and the roll reads the d20.
     */
    weaponDegree: SituationalEffect[];
}

/** The Anadi's spider form (suboption of the ancestry's `change-shape` option), the one its Fangs wait for */
const SPIDER_FORM_TOGGLE = 'change-shape:spider';

const EFFECT_KEYS = new Set(['Sense', 'BaseSpeed', 'Resistance', 'Weakness', 'Immunity', 'FastHealing', 'CreatureSize', 'FlatModifier', 'DamageDice', 'MultipleAttackPenalty', 'AdjustDegreeOfSuccess', 'DamageAlteration', 'RollTwice', 'AdjustStrike']);
const KIND_BY_KEY: Record<string, SituationalEffectKind> = {
    Sense: 'sense', BaseSpeed: 'speed', Resistance: 'resistance', Weakness: 'weakness',
    Immunity: 'immunity', FastHealing: 'fast-healing', CreatureSize: 'size', FlatModifier: 'modifier', DamageDice: 'damage-dice', MultipleAttackPenalty: 'map', AdjustDegreeOfSuccess: 'degree', DamageAlteration: 'damage-alteration', RollTwice: 'roll-twice', AdjustStrike: 'damage-alteration',
};

/**
 * An `AdjustStrike` that adds a trait, a material or a property rune and that the sheet cannot decide by itself (it waits for the target, a feat's action,
 * a condition of the roll): a confirmation of the panel, like any rule that depends on the target. Once confirmed the rule applies and the Strikes it
 * names carry the badge (grantedStrikeAlterations.ts `strikeRuleProperties`). One the shared reader does not handle (a weapon or trait chosen at the
 * table, an aura of somebody else: strikePropertyNotRead) or whose choice is not made yet is never listed.
 */
function isListedStrikeProperty(ar: ActiveRule, character: Character): boolean {
    if (ar.rule.key !== 'AdjustStrike') return true;
    if (strikePropertyKind(ar.rule) === undefined || strikePropertyNotRead(ar.rule, ar.source.slug ?? '') !== null) return false;
    // The favored weapon of the deity (Shadow of Death): nothing to confirm without a deity or without a wielded favored weapon (the Fist counts when the deity's is `fist`)
    if (definitionAtoms(ar.rule).includes('item:deity-favored')) {
        const favored = deityFavoredIdsOf(character);
        // The same Strikes the weapons panel lists (strikeData.ts getEquippedStrikeItems): active items only, slug of the weapon's data, and none of them
        // while a stance gives its own Strikes (they replace the weapons and the Fist)
        // (their Strikes are unarmed, so they are favored only when the deity's is the fist: the same test as the Strikes' reader, strikeRuleProperties)
        if (isStrikeStanceActive(character) || isBestialRageActive(character)) return favored.includes('fist');
        const wielded = wieldedWeapons(character, getWeapons()).flatMap(({ def }) => {
            return def ? [def.ruleSlug ?? foundrySlug(def.name)] : [];
        });
        if (!favored.some(id => id === 'fist' || wielded.includes(id))) return false;
    }
    const value = resolveSelectionRef(ar.rule.value, ar.selections);
    return typeof value === 'string' && value !== '' && !value.includes('{');
}

/** Frequency of a RollTwice feat that the data only has in its text: shown under the tick while it is armed (Ascended Celestial: once per hour) */
const ROLL_TWICE_REMINDERS: Record<string, string> = { 'ascended-celestial-dedication': 'situational.ascendedCelestialWill' };

/** Weapons a RollTwice tick is limited to when the data does not say it (Felicitous Riposte: Opportune Riposte is a melee Strike or a Disarm, PC2) */
const ROLL_TWICE_WEAPON_PREDICATES: Record<string, unknown> = { 'felicitous-riposte': ['item:melee'] };
/**
 * Our bonus selectors a RollTwice rule can be a tick on: the rolls that show a d20 the dice window can double (saves, skills, Perception, Strike
 * attacks: `degreeRollSelector`) and the spell / impulse attack rolls. `all` / `check` (Critical Moment, Deck of Destiny) become a tick on saves,
 * skills and Perception, never on attacks. Initiative and recovery checks (`pd-recovery-check`) are not read: such a rule stays out of the panel.
 *
 * Attack rolls: Foundry's `attack-roll` / `attack` is EVERY attack roll, and the domains of a spell attack contain both (module/item/spellcasting-entry/
 * document.ts:155: `spell-attack`, `spell-attack-roll`, `attack`, `attack-roll`): the fortune / misfortune of a generic attack roll (Sure Strike, Ill Omen...)
 * reaches Strikes, spell attacks and impulse attacks. `strike-attack-roll` stays on Strikes only; `spell-attack-roll` on spell attacks only.
 * Only the fortune / misfortune ticks widen here: `selectorMatches` is untouched, so an `attack` tick of a Strike module or of a Foundry rule never reaches a spell. The
 * numeric exceptions (`everyAttackRoll`, read by `modifierAppliesToRoll`) are the player's conditional buff «to attack rolls» and the modifier of a single roll of
 * an effect to «attack rolls» (Aid, Mythic Allies: its buff reached the spell attacks too).
 */
const GENERIC_ATTACK_ROLL_SELECTORS = new Set(['attack', 'attack-roll']);
const SPELL_ATTACK_ROLL_SELECTORS = new Set(['spell-attack', 'spell-attack-roll']);
const IMPULSE_ATTACK_ROLL_SELECTORS = new Set(['impulse-attack', 'impulse-attack-roll']);
export function rollTwiceSelectors(e: Pick<SituationalEffect, 'selectors'>): string[] {
    return [...new Set((e.selectors ?? []).flatMap((s): string[] => {
        if (GENERIC_ATTACK_ROLL_SELECTORS.has(s)) return ['attack', 'spell-attack', 'impulse-attack'];
        if (SPELL_ATTACK_ROLL_SELECTORS.has(s)) return ['spell-attack'];
        if (IMPULSE_ATTACK_ROLL_SELECTORS.has(s)) return ['impulse-attack'];
        const mapped = degreeRollSelector(s);
        return mapped ? [mapped] : [];
    }))];
}

/**
 * DamageDice selectors the weapon damage roll can use. Weapon-specific selectors (`claw-damage`, `{item|id}-damage`),
 * spell damage and dice overrides/upgrades are not read. `melee-strike-damage` maps to `melee-damage`.
 */
const DAMAGE_DICE_SELECTORS: Record<string, string> = {
    'damage': 'damage', 'strike-damage': 'damage', 'weapon-damage': 'damage', 'melee-strike-damage': 'melee-damage', 'melee-damage': 'melee-damage',
    // Stone Blows: extra dice of the unarmed Strike only (offered on unarmed weapons, see weaponOptionalModifiers.ts)
    'unarmed-damage': 'unarmed-damage',
};

/**
 * `<group>-weapon-group-damage` (Counterclockwork Focus: firearms) -> `group-<group>-damage`: offered per weapon, only on the
 * weapons of that group (weaponOptionalModifiers.ts adds the selector of the weapon's own group).
 */
export function weaponGroupDamageSelector(selector: string): string | undefined {
    const m = selector.match(/^([a-z]+)-weapon-group-damage$/);
    return m ? `group-${m[1]}-damage` : undefined;
}

/**
 * Sources whose `dice-number` alteration a hand-written module already applies: Megaton Strike's unstable die is the tick of the Strike (inventorWeapon.ts /
 * classFeatureStrikes.ts: «Megaton Strike, unstable function»); reading its alteration here too would count the die twice.
 */
const DICE_ALTERATION_HANDLED_ELSEWHERE: ReadonlySet<string> = new Set(['megaton-strike']);

/**
 * A DamageAlteration `dice-number` with a slug and mode `add` (Foundry's initial mode: damage-alteration/rule-element.ts, so an absent `mode` is `add` too):
 * its value is added to the dice of the DamageDice rule of the same slug and source (see extraDiceFromAlteration). Other modes (override, upgrade...) are not read here.
 */
function isAddedDiceAlteration(ar: ActiveRule): boolean {
    const { rule, source } = ar;
    return rule.key === 'DamageAlteration' && rule.property === 'dice-number' && (rule.mode === undefined || rule.mode === 'add')
        && typeof rule.slug === 'string' && !!rule.slug && !DICE_ALTERATION_HANDLED_ELSEWHERE.has(String(source.slug));
}

/** The active `add` dice alterations of the sheet (computed once by the callers that read many DamageDice rules) */
export function addedDiceAlterations(character: Character): ActiveRule[] {
    return getActiveRules(character, ['DamageAlteration']).filter(isAddedDiceAlteration);
}

/**
 * Lethal Finisher (Swashbuckler 18; Player Core 2, Swashbuckler feats, level 18): the data has the 6d6 DamageDice plus a DamageAlteration `dice-number` (slug
 * `lethal-finisher-damage`, no `mode` = Foundry's initial `add`) with value 6 on a failure and 12 on a critical failure: 6d6 + 6 = 12d6 and 6d6 + 12 = 18d6, as the
 * description says (Success 6d6, Failure 12d6, Critical Failure 18d6). Blessed Sentinel (+1 die against fiends) has the same shape with `mode: add`.
 * Only an alteration of the same source and slug whose predicate passes counts: one that depends on the target (`target:trait:fiend`) stays a row of the
 * panel (the sheet does not know the target), never a die added silently.
 * Limit: rules of ACTIONS are not loaded by getActiveRules (Hellbreaker Strike has the same shape but is out of scope).
 */
function extraDiceFromAlteration(ar: ActiveRule, character: Character, selections: ActiveRule['selections'], flags?: Record<string, unknown>, alterations?: ActiveRule[]): number {
    const slug = typeof ar.rule.slug === 'string' ? ar.rule.slug : '';
    if (!slug) return 0;
    let extra = 0;
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    for (const alt of alterations ?? addedDiceAlterations(character)) {
        if (alt.source.slug !== ar.source.slug || alt.rule.slug !== slug) continue;
        // The pick (lethal-result:failure) lives in the sheet's roll options: only the alteration of the chosen result counts
        facts ??= buildSheetFacts(character);
        if (alt.rule.predicate !== undefined && evaluateSheetPredicate(alt.rule.predicate, facts) !== 'pass') continue;
        const v = evaluateRuleNumber(alt.rule.value as never, character, selections, flags ? { flags } : {});
        if (v && v > 0) extra += v;
    }
    return extra;
}

/** Feats whose persistent damage dedicated code already offers on the Strike (strikeActionTicks.ts, swashbucklerStrike.ts, classFeatureStrikes.ts, championFeatEffects.ts): the generic reader leaves them out (no second copy) */
const PERSISTENT_READ_ELSEWHERE: ReadonlySet<string> = new Set(['cutthroat-grapple', 'bleeding-finisher', 'persistent-boost', 'instrument-of-slaughter']);

/** Feats whose extra weapon dice on a critical hit a dedicated module offers (championFeatEffects.ts) */
const CRITICAL_WEAPON_DIE_READ_ELSEWHERE: ReadonlySet<string> = new Set(['instrument-of-zeal']);

/**
 * Sources whose `<strike>-damage` dice a dedicated module already offers (strikeActionTicks.ts: Goring Charge's horns, Stasian Smash's dynamo; monkStrikeAlterations.ts: Tiger Slash;
 * rangerFeatEffects.ts: Animal Strength): the generic reader does not offer them a second time (lotto H1)
 */
const STRIKE_SLUG_DICE_READ_ELSEWHERE: ReadonlySet<string> = new Set([
    'kishin-rage', 'effect-kishin-rage',
    'goring-charge', 'stasian-smash', 'tiger-slash', 'animal-strength',
    // the persistent damage of the Monk's stances: monkStrikeAlterations.ts (Fire Talon, Flooded River)
    'blazing-talon-surge', 'culverts-collapse', "culvert's-collapse",
]);

/** Library effects whose dice of ONE Strike are added to every roll of it while the effect is on (getAppliedDamageDice), never a tick: the slug of the effect (Kishin Rage) */
const STRIKE_DICE_ALWAYS_ON_EFFECTS: ReadonlySet<string> = new Set(['kishin-rage', 'effect-kishin-rage']);

/** Words before `-damage` that are no Strike: the generic selectors of Foundry (`strike-damage`, `spell-damage`, `persistent-damage`, `inline-damage`...) */
const NOT_A_STRIKE_SLUG: ReadonlySet<string> = new Set([
    'strike', 'melee-strike', 'ranged-strike', 'weapon', 'unarmed', 'fist-base', 'melee', 'ranged', 'spell', 'attack', 'thrown', 'inline', 'persistent', 'splash', 'area', 'basic', 'critical',
    'damage', 'healing', 'spell-healing', 'bomb', 'alchemical-bomb',
    // the blast of the Kineticist (Fire Gate, Metal Gate: the impulse code reads them)
    'elemental-blast',
]);

/**
 * `<slug>-damage` of Foundry: the damage of ONE Strike, named by its slug (`claw-damage`, `jaws-damage`, `fist-damage`): our selector `slug-<slug>-damage`, offered only on the Strike
 * with that slug (weaponOptionalModifiers.ts). Undefined for the generic selectors, the ones that name an item (`{item|id}-damage`) and the inline damage of an action.
 */
export function strikeSlugDamageSelector(selector: string): string | undefined {
    const m = /^([a-z][a-z0-9-]*)-damage$/.exec(selector);
    if (!m || NOT_A_STRIKE_SLUG.has(m[1]) || m[1].endsWith('-inline') || m[1].includes('weapon-group')) return undefined;
    return `slug-${m[1]}-damage`;
}

/** The extra dice of a plain DamageDice rule (`2d6`) with the bonus selectors it applies to, or undefined if not readable. */
/**
 * The damage type picked on Godling Dedication for the mythic feats that follow the domain (`godling-domain-damage` dropdown: spirit by default, or the type a current domain spell can deal),
 * read from its `ActiveEffectLike` on `flags.system.godlingDomainDamage`; undefined without a pick.
 */
function getGodlingDomainDamage(character: Character): string | undefined {
    for (const ar of getActiveRules(character, ['ActiveEffectLike'])) {
        if (ar.rule.path !== 'flags.system.godlingDomainDamage' || typeof ar.rule.value !== 'string') continue;
        const v = resolveSelectionRef(ar.rule.value, ar.selections);
        if (typeof v === 'string' && v && !v.includes('{')) return v;
    }
    return undefined;
}

export function readDamageDice(ar: ActiveRule, character: Character, flags?: Record<string, unknown>, weaponDie?: string, alterations?: ActiveRule[]): { dice: string; bonusSelectors: string[]; damageType?: string; critical?: boolean; persistent?: boolean; splash?: boolean } | undefined {
    const { rule, selections } = ar;
    if (rule.key !== 'DamageDice' || rule.override || rule.hasCritical) return undefined;
    // Persistent dice (lotto F1): a hand-written rule that asks for it (`persistentReminder: true`, ally catalog: Blazing Banner) or a Foundry rule of a feat / item whose
    // persistent damage no dedicated code reads (PERSISTENT_READ_ELSEWHERE): a persistent piece with the number, never part of the total (weaponOptionalModifiers.ts
    // joins the pieces of one source into the «Persistent damage» roll of the Strike).
    const persistent = isPersistentWeaponRule(rule);
    const persistentReminder = persistent && (rule.persistentReminder === true || !PERSISTENT_READ_ELSEWHERE.has(String(ar.source.slug)));
    // Splash dice of a Strike (lotto H7: Potent Nectar's `nectar-damage`): only a Strike's own selector (`slug-<strike>-damage`), as the roll of its own «Splash damage»; any other splash (spells, bombs) is not read here
    const splashOfStrike = rule.category === 'splash' && (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).some(s => typeof s === 'string' && strikeSlugDamageSelector(s) !== undefined);
    if ((persistent && !persistentReminder) || (rule.category === 'splash' && !splashOfStrike)) return undefined;
    // A rule without dieSize adds dice of the weapon's own die (Proud Nail, Clobber, Demolish Defenses): needs the weapon
    // A die that depends on the sheet (Artery Map: `match(when(lte(@actor.system.skills.medicine.rank, 3), "d6"), when(gte(...rank, 4), "d10"))`): the faces as numbers, the die from the result
    const matchedDie = typeof rule.dieSize === 'string' && rule.dieSize.startsWith('match(')
        ? evaluateRuleNumber(rule.dieSize.replace(/"d(\d+)"/g, '$1'), character, selections, flags ? { flags } : {})
        : undefined;
    const dieSize = matchedDie ? `d${matchedDie}` : typeof rule.dieSize === 'string' ? rule.dieSize : rule.dieSize === undefined ? weaponDie : undefined;
    if (typeof dieSize !== 'string' || !/^d\d+$/.test(dieSize)) return undefined;
    // Gird Champion (mythic): the favored weapon (`{actor|flags.system.godlingWeapon}-damage`, the feat's own ChoiceSet pick) and the domain damage type (`{actor|flags.system.godlingDomainDamage}`)
    const godlingRef = (text: string): string => text.replace(/\{actor\|flags\.system\.(godlingWeapon|godlingDomainDamage)\}/g, (m, flag: string) =>
        (flag === 'godlingWeapon' ? (typeof selections?.godlingWeapon === 'string' ? selections.godlingWeapon : undefined) : getGodlingDomainDamage(character) ?? 'spirit') ?? m);
    const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string').map(godlingRef);
    const readSlug = !STRIKE_SLUG_DICE_READ_ELSEWHERE.has(String(ar.source.slug));
    const bonusSelectors = [...new Set(selectors.map(s => DAMAGE_DICE_SELECTORS[s] ?? weaponGroupDamageSelector(s) ?? (readSlug ? strikeSlugDamageSelector(s) : undefined)).filter((s): s is string => !!s))];
    if (bonusSelectors.length === 0) return undefined;
    let n = evaluateRuleNumber(rule.diceNumber ?? 1, character, selections, flags ? { flags } : {});
    if (!n || n < 1) return undefined;
    n += extraDiceFromAlteration(ar, character, selections, flags, alterations);
    const t = resolveSelectionRef(typeof rule.damageType === 'string' ? godlingRef(rule.damageType) : rule.damageType, selections);
    // An unresolved reference (`{actor|flags...}` of an effect that was never set) is no damage type
    return { dice: `${n}${dieSize}`, bonusSelectors, damageType: typeof t === 'string' && t && !t.includes('{') ? t : undefined, ...(typeof rule.critical === 'boolean' ? { critical: rule.critical } : {}), ...(persistentReminder ? { persistent: true } : {}), ...(splashOfStrike ? { splash: true } : {}) };
}

export { hasCriticalCondition };

/** Slug Foundry gives a DamageDice rule: its own `slug`, else the slug of the item that carries it. */
function diceSlug(ar: ActiveRule): string {
    return typeof ar.rule.slug === 'string' && ar.rule.slug ? ar.rule.slug : ar.source.slug ?? '';
}

function isDamageTypeAlteration(ar: ActiveRule): boolean {
    return ar.rule.key === 'DamageAlteration' && ar.rule.property === 'damage-type' && ar.rule.mode === 'override' && typeof ar.rule.value === 'string';
}

/**
 * The `dice:slug:<slug>` atom of a DamageAlteration is resolved here (it names the DamageDice rule it alters):
 * returns the rest of the predicate, or null when the atom names another dice rule.
 */
function stripDiceSlugAtom(predicate: unknown, slug: string): unknown[] | null {
    const list = predicate === undefined ? [] : Array.isArray(predicate) ? predicate : [predicate];
    const rest: unknown[] = [];
    for (const p of list) {
        if (typeof p === 'string' && p.startsWith('dice:slug:')) {
            if (p.slice('dice:slug:'.length) !== slug) return null;
        } else rest.push(p);
    }
    return rest;
}

/**
 * DamageAlteration (damage-type override) on a DamageDice rule: the new damage type when the alteration targets this
 * dice rule's slug and its remaining conditions hold with the toggles on (Grudge Strike: vitality vs. void healing,
 * the player turns `target:negative-healing` on).
 */
export function getDamageTypeAlteration(character: Character, dice: ActiveRule, facts = buildSheetFacts(character)): string | undefined {
    const slug = diceSlug(dice);
    const diceSelectors = new Set((Array.isArray(dice.rule.selector) ? dice.rule.selector : [dice.rule.selector]).filter((x): x is string => typeof x === 'string'));
    let result: string | undefined;
    for (const alt of getActiveRules(character, ['DamageAlteration'])) {
        if (!isDamageTypeAlteration(alt)) continue;
        const selectors = (Array.isArray(alt.rule.selectors) ? alt.rule.selectors : [alt.rule.selectors]).filter((x): x is string => typeof x === 'string');
        if (!selectors.some(x => diceSelectors.has(x))) continue;
        const rest = stripDiceSlugAtom(alt.rule.predicate, slug);
        if (rest === null || !String(alt.rule.predicate ?? '').includes('dice:slug:')) continue;
        if (evaluateSheetPredicate(rest, facts) === 'pass') result = alt.rule.value as string;
    }
    return result;
}

/** Label note for extra dice of a named damage type: `+2d6 void` (on a critical hit the dice are rolled once and the total is multiplied: `+2d6 void ×2`). */
export function formatTypedDiceNote(extra: Array<{ damageType: string; dice: string }> | undefined, critical = false, factor: 2 | 3 = 2): string {
    if (!extra?.length) return '';
    return extra.map(e => `+${e.dice} ${e.damageType}${critical ? ` ×${factor}` : ''}`).join(' ');
}

/**
 * The formula of a Strike's title without the dice of ANOTHER type (Draining Strike's `+3d6` spirit): they roll inside the formula (the total keeps them, `diceGroupTypes` tells their type), but the title
 * names them once, apart («1d4+2 piercing (+3d6 spirit)»), instead of «1d4+2+3d6 piercing (+3d6 spirit)» that reads as a double count. One group is taken away per entry.
 */
export function withoutTypedDice(formula: string, extra: Array<{ damageType: string; dice: string }> | undefined): string {
    let out = formula;
    for (const e of extra ?? []) {
        const at = out.indexOf(`+${e.dice}`);
        if (at >= 0) out = `${out.slice(0, at)}${out.slice(at + e.dice.length + 1)}`;
    }
    return out;
}

/** Extra damage dice that apply to a weapon damage roll right now (no predicate, or it passes with the toggles on). */
export function getAppliedDamageDice(character: Character, opts: { ranged?: boolean; weaponDie?: string; weaponTraits?: string[]; weapon?: { name: string; ruleSlug?: string; tags?: string[]; baseItem?: string } } = {}): Array<{ name: string; dice: string; damageType?: string; weaponDie?: boolean }> {
    const facts = buildSheetFacts(character);
    const out: Array<{ name: string; dice: string; damageType?: string; weaponDie?: boolean }> = [];
    const alterations = addedDiceAlterations(character);
    for (const ar of getActiveRules(character, ['DamageDice'])) {
        // The dice of ONE Strike an effect that is on gives to every roll of it («your horns deal an additional 1d4 electricity damage»: Kishin Rage, lotto I1): added by themselves, of their own
        // type, no tick; only to the Strike the selector (`<slug>-damage`) and the predicate (`item:tag:`) name
        if (ar.source.kind === 'effect' && STRIKE_DICE_ALWAYS_ON_EFFECTS.has(ar.source.slug ?? '')) {
            const w = opts.weapon;
            const slug = w ? w.ruleSlug ?? foundrySlug(w.name) : undefined;
            const selectors = (Array.isArray(ar.rule.selector) ? ar.rule.selector : [ar.rule.selector]).filter((s): s is string => typeof s === 'string');
            if (w && slug && selectors.includes(`${slug}-damage`) && (Array.isArray(ar.rule.predicate) ? ar.rule.predicate : []).every(a => typeof a === 'string' && (a.startsWith('item:tag:') ? !!w.tags?.includes(a.slice('item:tag:'.length)) : evaluateWeaponPredicate(a, { name: w.name } as PredicateWeapon) === 'pass'))) {
                const d = readDamageDice({ ...ar, rule: { ...ar.rule, selector: 'damage' } }, character, undefined, opts.weaponDie, alterations);
                if (d) out.push({ name: ar.source.name, dice: d.dice, ...(d.damageType ? { damageType: d.damageType } : {}) });
            }
            continue;
        }
        // Gird Champion (mythic, lotto R4a): «deal an additional 1d6 spirit damage with Strikes made with your favored weapon» — always on, no target: the dice of the Strike with the weapon the
        // feat's ChoiceSet picked (by its slug or its base type), in the type of the domain damage (spirit, or the one picked on Godling Dedication), part of that Strike's damage
        if (ar.source.kind === 'feat' && ar.source.slug === 'gird-champion') {
            const w = opts.weapon;
            const d = w ? readDamageDice(ar, character, undefined, opts.weaponDie, alterations) : undefined;
            if (w && d && d.bonusSelectors.some(b => b === `slug-${w.ruleSlug ?? foundrySlug(w.name)}-damage` || (!!w.baseItem && b === `slug-${w.baseItem}-damage`))) {
                out.push({ name: ar.source.name, dice: d.dice, ...(d.damageType ? { damageType: d.damageType } : {}) });
            }
            continue;
        }
        // A saved panel toggle must not stack with the weapon's own tick.
        if (isOfferedPerWeapon(ar)) continue;
        const d = readDamageDice(ar, character, undefined, opts.weaponDie, alterations);
        // A persistent or splash piece is a roll of its own (buttons of the Strike), never part of the damage roll's total
        if (!d || d.critical !== undefined || d.persistent || d.splash) continue;
        if (opts.ranged && !d.bonusSelectors.includes('damage')) continue;
        // Unarmed-only extra dice (Stone Blows) are ticked per unarmed Strike, never added to every weapon roll
        if (d.bonusSelectors.every(b => b === 'unarmed-damage')) continue;
        // Dice of a weapon group (Counterclockwork Focus) are ticked per weapon of that group, never added to every roll
        if (d.bonusSelectors.every(b => b.startsWith('group-'))) continue;
        // Dice of ONE Strike (`claw-damage`: `slug-claw-damage`) are ticked on that Strike, never added to every weapon roll
        if (d.bonusSelectors.every(b => b.startsWith('slug-'))) continue;
        if (evaluateSheetPredicate(ar.rule.predicate, facts) !== 'pass') continue;
        out.push({ name: ar.source.name, dice: d.dice, ...(ar.rule.dieSize === undefined ? { weaponDie: true } : {}), damageType: getDamageTypeAlteration(character, ar, facts) ?? d.damageType });
    }
    // Custom Pack extra damage (always-on; a weapon trait filter is checked against this weapon)
    out.push(...getCustomExtraDamageDice(character, opts.weaponTraits));
    return out;
}

/** Bonus type shown for a FlatModifier: its `type`, else its damage category (precision…), else untyped. */
export function flatModifierBonusType(rule: { [k: string]: unknown }): string {
    // Le voci scritte a mano devono avere un `type`: «untyped» non cancella la precisione
    if (typeof rule.type === 'string' && !(rule.type === 'untyped' && rule.damageCategory === 'precision')) return rule.type;
    return typeof rule.damageCategory === 'string' && rule.damageCategory ? rule.damageCategory : 'untyped';
}

/**
 * The Strike damage selectors of a rule whose value reads the weapon (`@weapon.*`): the roll that knows the weapon is the Strike's damage roll.
 * `fist-damage`, `{item|id}-damage` (a Strike a feat or item gives), foxfire and bomb selectors have no Strike on the sheet: no tick.
 */
const WEAPON_FORMULA_SELECTORS: Record<string, string> = {
    'strike-damage': 'damage', 'weapon-damage': 'damage', 'unarmed-damage': 'unarmed-damage',
    'melee-strike-damage': 'melee-damage', 'ranged-strike-damage': 'ranged-damage',
};
function weaponFormulaSelector(selector: string): string | null {
    return WEAPON_FORMULA_SELECTORS[selector] ?? weaponGroupDamageSelector(selector) ?? null;
}

const STATISTIC_ATOM = /^check:statistic:([a-z-]+)$/;

/** The predicate with the `check:statistic:<S>` atoms settled for one statistic: true for S, false for the others (true / false when nothing is left to confirm). */
function reduceStatistic(predicate: unknown, statistic: string): unknown {
    const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
    const and = (list: unknown[]): unknown => {
        const parts = list.map(p => reduceStatistic(p, statistic));
        if (parts.some(p => p === false)) return false;
        const rest = parts.filter(p => p !== true);
        return rest.length === 0 ? true : rest.length === 1 ? rest[0] : rest;
    };
    if (typeof predicate === 'string') { const m = STATISTIC_ATOM.exec(predicate); return m ? m[1] === statistic : predicate; }
    if (Array.isArray(predicate)) return and(predicate);
    if (predicate && typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        if ('and' in p) return and(asList(p.and));
        if ('or' in p) {
            const parts = asList(p.or).map(x => reduceStatistic(x, statistic));
            if (parts.some(x => x === true)) return true;
            const rest = parts.filter(x => x !== false);
            return rest.length === 0 ? false : rest.length === 1 ? rest[0] : { or: rest };
        }
        if ('not' in p) { const r = reduceStatistic(p.not, statistic); return r === true ? false : r === false ? true : { not: r }; }
    }
    return predicate;
}

/** The predicate with a plain atom taken out of its lists (an `and` that held it loses one condition; nothing left = true) */
function dropAtom(predicate: unknown, atom: string): unknown {
    if (predicate === atom) return true;
    if (Array.isArray(predicate)) {
        const rest = predicate.map(p => dropAtom(p, atom)).filter(p => p !== true);
        return rest.length === 0 ? true : rest.length === 1 ? rest[0] : rest;
    }
    return predicate;
}

/**
 * A degree rule whose predicate names the statistic of the check (Rope Runner: `check:statistic:athletics` with `action:climb`, `check:statistic:acrobatics`
 * with `action:balance`, inside an `or`): the atom says WHICH roll, not a d20 result, so it is one rule per statistic with that skill as its selector.
 * Statistics whose branch can never hold are dropped. Any other rule comes back as it is.
 */
export function expandStatisticRule(ar: ActiveRule): Array<{ ar: ActiveRule; statistic?: string }> {
    if (ar.rule.key !== 'AdjustDegreeOfSuccess' || ar.rule.predicate === undefined) return [{ ar }];
    const statistics = [...new Set(predicateAtoms(ar.rule.predicate).map(a => STATISTIC_ATOM.exec(a)?.[1]).filter((s): s is string => !!s))];
    if (statistics.length === 0 || !statistics.every(s => degreeRollSelector(s))) return [{ ar }];
    return statistics.flatMap(statistic => {
        // Rope Runner: Player Core 2 says the critical success on Climb / Balance is general; only the climb Speed and not being off-guard are tied to ropes.
        // The rule's `rope-runner` switch is dropped, so the tick is offered on every Climb and Balance (coordinator decision, manual followed)
        const ownSwitch = ar.source.slug === 'rope-runner' ? 'rope-runner' : undefined;
        const reduced = reduceStatistic(ar.rule.predicate, statistic);
        const predicate = ownSwitch ? dropAtom(reduced, ownSwitch) : reduced;
        if (predicate === false) return [];
        return [{ ar: { ...ar, rule: { ...ar.rule, selector: statistic, predicate: predicate === true ? [] : predicate } }, statistic }];
    });
}

function describe(ar: ActiveRule, character: Character, index: number | string, rollAtoms: string[], needsRoll: boolean, flags?: Record<string, unknown>, alterations?: ActiveRule[]): SituationalEffect {
    const { rule, source, selections } = ar;
    const kind = KIND_BY_KEY[String(rule.key)];
    const effect: SituationalEffect = {
        id: `${source.kind}:${source.id}:${rule.key}:${index}`,
        kind,
        source: { kind: source.kind, name: source.name, slug: source.slug },
        needsRoll,
        rollAtoms,
        ...(requiresAction(rule.predicate) ? { needsAction: true } : {}),
    };
    const num = evaluateRuleNumber(rule.value, character, selections, flags ? { flags } : {});
    switch (rule.key) {
        case 'DamageDice': {
            // Dice of the weapon's own die: shown as "N dice of the weapon" (the real die is known when the damage is rolled)
            const d = readDamageDice(ar, character, flags, 'd6', alterations);
            effect.dice = d && ar.rule.dieSize === undefined ? d.dice.replace(/d6$/, 'd(arma)') : d?.dice;
            effect.type = getDamageTypeAlteration(character, ar) ?? d?.damageType;
            if (!effect.type && typeof ar.rule.damageType === 'string' && ar.rule.damageType.includes('{')) effect.typeVaries = true;
            if (d && ar.rule.category === 'precision') effect.bonusType = 'precision';
            effect.bonusSelectors = d?.bonusSelectors;
            effect.selectors = d?.bonusSelectors;
            effect.value = d ? Number(d.dice.split('d')[0]) : undefined;
            if (d?.critical !== undefined) effect.critical = d.critical;
            if (d?.persistent) effect.persistent = true;
            if (d?.splash) effect.splash = true;
            break;
        }
        case 'AdjustDegreeOfSuccess': {
            // Saving-throw, skill and Perception rules become ticks on that roll (isDegreeRollEffect); the other rolls (attacks, d20 conditions) only show a reminder of what to apply
            effect.selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
            const adj = rule.adjustment as Record<string, unknown> | undefined;
            effect.degreeAdjustments = Object.entries(adj ?? {}).flatMap(([from, to]): Array<[string, string]> => {
                if (typeof to === 'string') return [[from, to]];
                const up = (to as { upgrade?: unknown } | null)?.upgrade;
                return typeof up === 'string' ? [[from, up]] : [];
            });
            // A condition on the roll itself (natural d20, distance from the DC, outcome: Savage Critical, Ageless Patience) is read from the roll, not
            // confirmed by a tick: the rule carries it as `when` (d20WhenOf). One that is not supported stays a reminder (no degree record)
            const d20When = d20WhenOf(rule.predicate);
            effect.degreeRecord = d20When === null ? undefined : parseDegreeAdjustmentRecord(adj);
            const when = d20When ? simplifyWhen(d20When, effect.degreeRecord) : undefined;
            if (when) effect.degreeWhen = when;
            // Foundry data bug: Shield Your Eyes lists success -> critical success, but the text turns a critical failure into a failure
            if (source.slug === 'shield-your-eyes') {
                effect.degreeAdjustments = [['criticalFailure', 'to-failure']];
                effect.degreeRecord = { criticalFailure: 'to-failure' };
            }
            break;
        }
        case 'DamageAlteration':
            {
                const value = resolveSelectionRef(rule.value, ar.selections);
                effect.type = typeof value === 'string' && !value.includes('{') ? value : undefined;
            }
            if (rule.property === 'dice-faces') effect.alterationProperty = 'dice-faces';
            // Tear Teeth (Blood Red Bludgeon): the bleed takes two dice instead of one: a number of dice, not a damage type
            if (rule.property === 'dice-number') {
                // Foundry's initial mode is `add` (damage-alteration/rule-element.ts): the value is dice ADDED (Blessed Sentinel: +1 die against fiends), not the new total
                effect.alterationProperty = rule.mode === undefined || rule.mode === 'add' ? 'dice-number-add' : 'dice-number';
                effect.type = undefined;
                effect.value = typeof rule.value === 'number' ? rule.value : undefined;
            }
            effect.selectors = (Array.isArray(rule.selectors) ? rule.selectors : [rule.selectors]).filter((x): x is string => typeof x === 'string');
            break;
        case 'MultipleAttackPenalty': effect.value = num; effect.selectors = ['attack']; break;
        case 'AdjustStrike': {
            // The trait / material / rune the rule gives the Strikes once confirmed (the panel names it)
            const kind = strikePropertyKind(rule);
            const value = resolveSelectionRef(rule.value, selections);
            effect.alterationProperty = `strike-${kind ?? 'trait'}`;
            effect.type = typeof value === 'string' ? value : undefined;
            if (kind && typeof value === 'string') effect.strikeProperties = [{ kind, value }];
            break;
        }
        case 'RollTwice':
            effect.selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
            effect.rollTwice = rule.keep === 'lower' ? 'lower' : 'higher';
            if (source.kind === 'effect') effect.fromEffect = source.id;
            if (rule.removeAfterRoll === true && source.kind === 'effect') effect.endsEffect = source.id;
            break;
        case 'Sense': effect.type = String(rule.selector ?? rule.type ?? ''); break;
        case 'BaseSpeed': effect.type = String(rule.selector ?? ''); effect.value = num; break;
        case 'CreatureSize': { const v = resolveSelectionRef(rule.value, selections); effect.type = typeof v === 'string' ? v : undefined; break; }
        case 'FlatModifier': {
            // A background's statistic can be the pick of its own ChoiceSet (Mechanical Symbiosis: the entity's skill): the row names the pick
            // The same for an effect of a single roll (Cutting Eye: the save picked on the effect), whose tick is the only place the modifier lives
            const singleRoll = isSingleRollModifier(ar);
            const rawSelector = source.kind === 'background' || singleRoll ? resolveSelectionRef(rule.selector, selections) : rule.selector;
            const selectors = (Array.isArray(rawSelector) ? rawSelector : [rawSelector]).filter((s): s is string => typeof s === 'string');
            effect.selectors = selectors;
            // `strike-damage` with weapon conditions (Smithing Weapons: hammer/knife/pick) is an optional damage modifier of the Strike
            // Fixed melee Strike bonuses are applied by recalcModifiers. Only unresolved roll conditions need a tick.
            // `cha-skill-check` / `dex-skill-check` (Brevic Outcast, Fiddle of the Maestro, Voice of Elements): every skill of that key ability (lotto F3)
            effect.bonusSelectors = selectors.flatMap(s => (/-skill-check$/.test(s) ? expandAbilityBasedSelector(s) : null) ?? [s]).map(s => mapFlatModifierSelector(s) ?? (usesWeaponFormula(rule.value) ? weaponFormulaSelector(s) : null) ?? (s === 'strike-damage' && rollAtoms.some(a => a.replace(/^not:/, '').startsWith('item:')) ? 'damage' : s === 'melee-strike-damage' ? 'melee-damage' : null)).filter((s): s is string => !!s);
            // Initiative with some statistics only (Battlefield Surveyor: predicate `perception`; Operatic Adventurer: an `or` of three skills): their own
            // selectors, so an initiative rolled with another statistic never gets it. The row then names the skills: they are no «only if» to confirm
            const statistics = selectors.includes('initiative') ? initiativeStatisticsOfPredicate(rule.predicate) : null;
            if (statistics) {
                effect.bonusSelectors = (effect.bonusSelectors ?? []).flatMap(s => (s === 'initiative' ? statistics.map(initiativeSelector) : [s]));
                if (statistics.some(s => s !== 'perception')) effect.rollAtoms = rollAtoms.filter(a => !initiativeStatisticOfAtom(a));
            }
            // Precision (Precise Strike, sneak attack…) is a damage category, not a bonus type: Foundry writes it as `damageCategory`
            effect.bonusType = flatModifierBonusType(rule);
            // A typeless modifier with a damage type (Caustic Drool: +1 acid) shows it in the label; numbers are untouched
            if (typeof rule.damageType === 'string' && rule.damageType) {
                const dt = resolveSelectionRef(rule.damageType, selections);
                if (typeof dt === 'string' && dt && !dt.includes('{')) effect.type = dt;
                else if (typeof dt === 'string' && dt) effect.typeVaries = true;
            }
            effect.value = num;
            if (singleRoll) {
                // The number the buff gave before (Scout Dedication: Scout +1 -> +2), and the effect the roll that consumes the tick switches off
                effect.value = adjustEffectValue(num ?? 0, rule, listEffectAdjustments(character));
                effect.endsEffect = source.id;
                effect.fromEffect = source.id;
            }
            // A flat splash (Bolt of War: 10 piercing splash): not «+10 to the damage», a roll of its own on the Strike (the «Splash damage» button); the row says so (lotto H7)
            if (rule.damageCategory === 'splash') effect.splash = true;
            // `@weapon.*` formulas (Fang Sharpener: 1 bleed per weapon die): no number without a Strike, the weapon card works it out
            // (the evaluator reads an unknown `@weapon.*` variable as 0: the value stays undefined, never that 0)
            if (usesWeaponFormula(rule.value)) {
                effect.weaponFormula = rule.value;
                effect.value = undefined;
                if (typeof rule.slug === 'string') effect.weaponRuleSlug = rule.slug;
                // Persistent damage is a reminder with the number, never part of the total (weaponOptionalModifiers.ts)
                if (isPersistentWeaponRule(rule, source.slug)) effect.persistent = true;
                // A weapon's own rule (Chaplain's Cudgel: `item:id:{item|_id}`) belongs to that weapon alone
                if (source.kind === 'item') effect.ownerItemId = source.id;
            }
            const condRef = typeof rule.value === 'string' ? rule.value.match(/^@actor\.conditions\.([a-z-]+)\.badge\.value$/) : null;
            if (condRef) {
                effect.valueFromCondition = condRef[1];
                if (!num) effect.value = undefined;
            }
            // Vivacious Speed (Swashbuckler level 3) upgrades the Stylish Combatant speed bonus (AdjustModifier on its slug): show the extra speed the panache toggle adds
            if (source.slug === 'stylish-combatant' && rule.slug === 'stylish-combatant-speed' && num !== undefined
                && hasClassFeatureOf(character, 'Swashbuckler') && (character.level || 1) >= 3) {
                // Without panache half of it (rounded down to 5 ft) always applies: the toggle only adds the difference
                const lvl = character.level || 1;
                effect.value = Math.max(num, 5 * Math.floor((lvl + 5) / 4)) - 5 * Math.floor((lvl + 5) / 8);
            }
            if (hasCriticalCondition(rule) || (usesWeaponFormula(rule.value) && typeof rule.critical === 'boolean')) effect.critical = rule.critical as boolean;
            break;
        }
        default: {
            // Claws of the Dragon: the dragon's damage type comes from the Dragon Disciple choice, not from a rule element
            if (rule.type === DRAGON_BLOODLINE_TYPE_REF) {
                effect.type = getDragonDiscipleResistanceType(character);
                effect.value = num;
                break;
            }
            // 'custom' types carry only a label / definition (Arcane Cascade): show that text, never the raw word "custom"
            if (rule.type === 'custom') {
                effect.type = ruleTypes(rule.type, selections, rule.label, {}, rule.definition).join(', ') || undefined;
                effect.value = num;
                break;
            }
            const t = resolveSelectionRef(rule.type, selections);
            effect.type = Array.isArray(t) ? t.join(', ') : typeof t === 'string' && !t.includes('{') ? t : undefined;
            effect.value = num;
        }
    }
    return effect;
}

/**
 * Precise Strike rows are already applied by the weapon sheet (damage breakdown with the Panache toggle, Finisher box),
 * so the situational panel does not list them again. Display only: collectSituationalEffects still returns them.
 */
export function isPreciseStrikeEffect(e: SituationalEffect): boolean {
    return e.source.kind === 'classFeature' && e.source.slug === 'precise-strike';
}

/** A rule whose selectors are all defensive DCs (`fortitude-dc`...): nothing on the player's sheet reads it (the GM sees the DCs), so the panel would show an inert row */
export function isDefenseDCOnlyEffect(e: SituationalEffect): boolean {
    const sel = [...(e.selectors ?? []), ...(e.bonusSelectors ?? [])];
    return (e.selectors ?? []).length > 0 && (e.selectors ?? []).every(s => DEFENSE_DC_SELECTORS.includes(s)) && sel.length > 0;
}

/**
 * Groups for the situational panel: every toggle stays, Precise Strike effects are left out of them. A group whose only rules are
 * defensive-DC ones (Root Boots «Grip Ground») is left out too: its switch would do nothing.
 */
export function groupsForPanel(groups: SituationGroup[]): SituationGroup[] {
    return groups
        .filter(g => g.effects.length === 0 || !g.effects.every(isDefenseDCOnlyEffect))
        // The persistent dice of a Strike are the «Persistent damage» buttons of the weapon card and its dice window (lotto F1): no inert row here
        .map(g => ({ ...g, effects: g.effects.filter(e => !isPreciseStrikeEffect(e) && !isDefenseDCOnlyEffect(e) && !(e.kind === 'damage-dice' && (e.persistent || e.splash))) }));
}

/**
 * Feats whose Strike damage is already a weapon tick: Precise Debilitations (rogueDebilitations.ts, against a marked target)
 * and Enchanting Shot on bows / crossbows (eldritchArcherFeats.ts,
 * 2d6 mental, 3d6/4d6 with a greater/major striking rune). Their Foundry DamageDice rule is left out of the situational
 * effects: the `enchanting-shot` toggle would add a second, group-conditioned copy of the same dice to every weapon card.
 */
const FEATS_WITH_PER_WEAPON_TICK = new Set(['enchanting-shot', 'precise-debilitations', 'vicious-swing']);

/**
 * Feats whose roll modifier is already a tick of a hand-written module (situationalToggleCoverage.audit.test.ts «gestito altrove»): the generic row of
 * the panel would be inert (its only condition is the feat's own toggle, which has no group to switch on) and a duplicate of that tick.
 * Dragon Roar: +4 circumstance to the damage of the Strike, the tick of the Dragon Tail Strike (monkStrikeAlterations.ts).
 * Brutal Finish: the extra weapon dice and the failure effect are the tick of the weapon card (fighterStrikeModifiers.ts); its panel group was an inert twin (QA 01-21).
 */
// (`secrets-of-steel`: its `critical` 1d8 under the toggle «Colpi Incantati attivi» is the second tick of bespellStrikes.ts, with the type of Bespell Strikes: lotto R5)
// (`advantageous-assault`, `dual-handed-assault`: their `@weapon.*` damage is the tick of fighterStrikeModifiers.ts, with the hands and the dice of that weapon)
const FEATS_WITH_TICK_ELSEWHERE = new Set(['dragon-roar', 'brutal-finish', 'advantageous-assault', 'dual-handed-assault', 'secrets-of-steel', 'dual-finisher']);

/** Selectors read without a roll selector of ours: the Speeds (recalcMovementSenses.ts), the Hit Points (recalcDefenses.ts), the numbers of a weapon itself (weaponOwnRules.ts) */
const READ_WITHOUT_ROLL_SELECTOR = /^(?:speed|all-speeds|[a-z]+-speed|hp|\{item\|_?id\}-.+)$/;

/**
 * A bonus or extra dice of an item that a row of the panel could not switch on: no statistic, Strike or tick of ours reads its selectors through the panel.
 * Either nothing reads it at all (the splash of the Alchemist Goggles) or its own module gives the tick (Staff of Healing: spellHealingBonus.ts, on the Heal
 * roll). Items only: a feat's number of this kind is read by the module of that feat (Overdrive, Sticky Bomb...), and
 * situationalToggleCoverage.audit.test.ts keeps the list of those.
 */
function isUnreadItemNumber(effect: SituationalEffect): boolean {
    return effect.source.kind === 'item' && (effect.kind === 'modifier' || effect.kind === 'damage-dice') && !effect.bonusSelectors?.length && !effect.weaponFormula
        && !!effect.selectors?.length && !effect.selectors.some(s => READ_WITHOUT_ROLL_SELECTOR.test(s));
}

// Feats whose whole action is the tick of the Strike (Loose Cannon, Deadly Aim): their Foundry rules are not listed in the panel (ownStrikeTickFeats.ts)
function isOwnStrikeTickFeatRule(ar: ActiveRule): boolean {
    return ar.source.kind === 'feat' && FEATS_WITH_OWN_STRIKE_TICK.has(String(ar.source.slug ?? ar.source.id));
}

function isOfferedPerWeapon(ar: ActiveRule): boolean {
    return ar.source.kind === 'feat' && ar.rule.key === 'DamageDice' && FEATS_WITH_PER_WEAPON_TICK.has(String(ar.source.slug ?? ar.source.id));
}

/**
 * A MAP rule the panel does not list: Agile Grace's (-3/-6 with agile Strikes) always applies (strikeMap.getPassiveMapStep), so no toggle or tick for it;
 * the MAP of an effect (Share Hunter's Edge, Flurry: `allyExtraRules`) is a tick on each Strike (classFeatureStrikes.getStrikeMapModifiers), and a manual
 * confirmation here would drop its condition and make that tick disappear (-5 again) besides being a duplicate row.
 */
/** I dadi di precisione di un vantaggio condiviso da un Ranger (effetto accettato, sharedHuntersEdge.ts) */
function isSharedPrecisionDice(e: SituationalEffect): boolean {
    return e.kind === 'damage-dice' && e.source.kind === 'effect' && e.source.slug === SHARED_PRECISION_EFFECT_SLUG;
}

function isPassiveMapRule(ar: ActiveRule): boolean {
    if (ar.rule.key !== 'MultipleAttackPenalty') return false;
    return ar.source.kind === 'effect' || (ar.source.kind === 'feat' && ar.source.slug === 'agile-grace');
}

/**
 * Can the fixed "object in hand (not a weapon)" row (−1 free hand) change something NOW? Only the rules that read the free hands (`rules`) and
 * that something on the sheet can apply count, compared with the toggle off and on:
 *   - an `AdjustModifier` that points at the modifier of an effect (Dueling Parry on the Parry effect) counts only with an effect that has that
 *     `slug` switched on (as the Protective Sheath row does), and only a `pass` applies it: Aldori Parry waits for `aldori-dueling-sword`, a roll
 *     atom the sheet never settles, so it never gets the row;
 *   - any other rule (Desert Rat's Speed, Laughing Shadow's damage, Deflect Projectile's AC) counts while it is not a `fail`.
 * A row already on stays (to be switched off) while any of those rules exists.
 */
function heldObjectCanChangeSomething(character: Character, rules: ActiveRule[], isOn: boolean): boolean {
    if (rules.length === 0) return false;
    const stored = (character.activeToggles ?? []).filter(t => t !== HELD_OBJECT_TOGGLE);
    let withoutObject: ReturnType<typeof buildSheetFacts> | undefined;
    let withObject: ReturnType<typeof buildSheetFacts> | undefined;
    let live = false;
    for (const { rule } of rules) {
        const adjusts = rule.key === 'AdjustModifier' && typeof rule.slug === 'string' && rule.slug !== '';
        if (adjusts && !(character.activeEffects ?? []).some(a => {
            const def = getEffectById(a.effectId);
            return !!def && def.rules.some(r => (r as { key?: string }).key === 'FlatModifier' && (r as { slug?: string }).slug === rule.slug
                && ruleSelectors(r as { [k: string]: unknown }).some(s => ruleSelectors(rule).includes(s)));
        })) continue;
        withoutObject ??= buildSheetFacts({ ...character, activeToggles: stored });
        withObject ??= buildSheetFacts({ ...character, activeToggles: [...stored, HELD_OBJECT_TOGGLE] });
        const applies = (o: string) => (adjusts ? o === 'pass' : o !== 'fail');
        const off = applies(evaluateSheetPredicate(rule.predicate, withoutObject));
        const on = applies(evaluateSheetPredicate(rule.predicate, withObject));
        if (off !== on) return true;
        if (off) live = true;
    }
    return isOn && live;
}

/** B499: invalid (previous ancestry) feats stay stored but offer nothing, as in the recalculation. */
function withoutIgnoredFeats(character: Character): Character {
    const ignored = new Set(getInvalidAncestryFeats(character));
    // feats-grezzo: toglie proprio i talenti invalidi dall'elenco completo
    return ignored.size > 0 ? { ...character, feats: (character.feats || []).filter(f => !ignored.has(f)) } : character;
}

/** Collect every rule of the character that depends on a situation. */
export function collectSituationalEffects(storedCharacter: Character, options: { inPlayerSession?: boolean } = {}): SituationalEffects {
    const character = withoutIgnoredFeats(storedCharacter);
    const facts = buildSheetFacts(character, { collect: true });
    const on = getEffectiveToggles(character);
    // The facts with the switches as they are (built only for a rule that needs more than one: awaitsToggle)
    let settled: ReturnType<typeof buildSheetFacts> | undefined;
    const libraryToggles = getLibraryEffectToggles(character);
    const effectPickAtoms = new Set(Object.entries(effectRollOptions(stanceEffects(character), facts.rollOptions)).map(([option, value]) => `${option}:${value}`));
    // Options of the heritage's and background's own choices: the sheet settles them, picked or not, so a row never asks to confirm one
    const originOptions = new Set([
        ...originChoiceRollOptions(character.heritageId ? getHeritageById(character.heritageId)?.rules : undefined),
        ...originChoiceRollOptions(character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId)?.rules : undefined),
    ]);
    const groups = new Map<string, SituationGroup>();
    const rollModifiers: SituationalEffect[] = [];
    const unresolved: SituationalEffect[] = [];
    const addedAlterations = addedDiceAlterations(character);
    const staticDegree: SituationalEffect[] = [];
    const staticRollTwice: SituationalEffect[] = [];
    const weaponDegree: SituationalEffect[] = [];

    // Toggleable roll options and the atoms their own predicate requires ("dire-growth" requires "change-shape:animal")
    const optionRequires = new Map<string, Set<string>>();
    // The whole predicates, one per source that declares the option (see unavailableOptions)
    const optionPredicates = new Map<string, unknown[]>();
    for (const { rule } of getActiveRules(character, ['RollOption'])) {
        if (rule.toggleable !== true || typeof rule.option !== 'string' || rule.predicate === undefined) continue;
        // Only the atoms that must hold: an atom inside `not` / `nor` (or one alternative of an `or`) is no requirement
        optionRequires.set(rule.option, new Set(positivePredicateAtoms(rule.predicate)));
        optionPredicates.set(rule.option, [...(optionPredicates.get(rule.option) ?? []), rule.predicate]);
    }
    // Options whose prerequisite is off: the option is not on the sheet, so it reads as a roll condition unless it is told apart. Its switch can
    // still be stored on (the stance ended without passing from the panel): a rule that reads it does not hold
    const unavailableOptions = (now: ReturnType<typeof buildSheetFacts>): string[] => [...optionPredicates]
        .filter(([option, predicates]) => !now.toggleableOptions.has(option) && !now.rollOptions.has(option) && predicates.every(p => evaluateSheetPredicate(p, now) === 'fail'))
        .map(([option]) => option);

    // Toggleable roll options of each source: the option a RollTwice rule names that its OWN source declares (Ascended Celestial's
    // `ascended-celestial-will`) is the tick itself: the player arms it on the roll, so no second switch in the panel
    const ownToggles = new Map<string, Set<string>>();
    for (const { rule, source } of getActiveRules(character, ['RollOption'])) {
        if (rule.toggleable !== true || typeof rule.option !== 'string') continue;
        ownToggles.set(source.id, (ownToggles.get(source.id) ?? new Set()).add(rule.option));
    }

    // AdjustModifier of feats behind their own toggle (Twitchy, United Assault): the number the toggle gives replaces the base one
    const featAdjustments = listFeatAdjustments(character);

    // Class-feature rules (kinetic aura, overdrive, panache, arcane cascade...) read actor flags such as Precise Strike's dice
    const flags = buildRuleFlags(character, getClassFeatureRules(character, ['ActiveEffectLike']), buildSheetFacts(character));

    // Conditional degree rules of class features outside APPLIED_CLASS_FEATURES (Bravery, Mental Wards, Guardian Mastery): only their
    // AdjustDegreeOfSuccess is read (their other rules are applied elsewhere or not at all); the applied features already come above
    // (with Dual Class getClassFeatureRules reads both classes: Wizard + Fighter has Bravery)
    const classDegreeRules = getClassFeatureRules(character, ['AdjustDegreeOfSuccess']).filter(r => !r.fromAura && !APPLIED_CLASS_FEATURES.has(r.source.slug));
    const handsRules: ActiveRule[] = [];
    // The active rules of one key do not change inside the loops below: computed once, on first use (not once per rule)
    let damageDiceRules: ActiveRule[] | undefined;
    const getDamageDiceRules = () => (damageDiceRules ??= getActiveRules(character, ['DamageDice']));
    let flatModifierRules: ActiveRule[] | undefined;
    const getFlatModifierRules = () => (flatModifierRules ??= getActiveRules(character, ['FlatModifier']));
    // A degree rule that names the statistic of the check (`check:statistic:athletics` inside an or/and: Rope Runner) becomes one rule per statistic
    // (selector = that skill, the predicate reduced to what the player still confirms): the id keeps the rule's index, with the statistic after it
    [...getActiveRules(character),...getAppliedClassFeatureRules(character), ...classDegreeRules].flatMap((ar, i) => expandStatisticRule(ar).map(e => ({ ar00: e.ar, index: e.statistic ? `${i}:${e.statistic}` : i }))).forEach(({ ar00, index }) => {
        if (JSON.stringify(ar00.rule.predicate ?? '').includes('hands-free')) handsRules.push(ar00);
        // A rule the player confirmed by hand lost its predicate: put it back to classify the rule as before (it stays in the list, ticked)
        const confirmed = ar00.confirmedPredicate !== undefined;
        const ar0 = confirmed ? { ...ar00, rule: { ...ar00.rule, predicate: ar00.confirmedPredicate } } : ar00;
        // A zero proficiency tick must also disappear from the panel. Keep other rules of the source
        // (Tales of the Road +2) and attacks that add level directly (Warrior's Training Ring).
        if (character.variantRules?.proficiencyWithoutLevel && ar0.rule.key === 'FlatModifier'
            && ar0.rule.type === 'proficiency' && ar0.rule.value === '@actor.level'
            && ar0.rule.selector !== 'strike-attack-roll') return;
        // A roll atom of this rule with the choice references it names replaced by the player's picks (of the source, or of the heritage)
        const resolveRowAtom = (a: string) => resolveDragonbloodAtom(resolveAtomChoices(a, ar0.selections), character);
        // A rule whose target or type is a pick of the feat not made yet has nothing to offer: no row and no tick (not even «choice still to make»)
        if (ar0.source.kind === 'feat' && featRuleAwaitsPick(ar0.rule, getFeatById(ar0.source.id), ar0.selections)) return;
        // Illusory Disguise: its `proficiency` FlatModifier (level to Deception when untrained) would be summed as a bonus
        // for a character already trained; only the +4 status stays as an optional modifier
        if (ar0.source.kind === 'effect' && ar0.source.slug === 'illusory-disguise' && ar0.rule.key === 'FlatModifier' && ar0.rule.type === 'proficiency') return;
        // Explosion of Power: its damage-type rules (force / spirit / mental / fire) only make sense while that is the Blood Magic effect chosen in the selector
        // (sorcererBloodMagicEffects.ts); with the lineage (or another feat's) effect chosen they were listed all the same. Only for a character with a selector (a bloodline
        // known): a sorcerer-archetype character has no selector (no modal) and keeps the rows. A second effect from Blood Sovereignty counts too (getActiveBloodMagicEffects)
        if (ar0.source.kind === 'feat' && ar0.source.slug === 'explosion-of-power' && isDamageTypeAlteration(ar0)
            && sorcererBloodline(character) !== undefined
            && getKnownBloodMagicEffects(character).length > 0
            && !getActiveBloodMagicEffects(character).some(e => e.key === 'explosion-of-power')) return;
        // DamageAlteration: its `dice:slug:` atom names the DamageDice rule it alters (resolved here, only if that rule is active)
        let ar = ar0;
        if (ar.source.kind === 'feat' && ar.rule.key === 'FlatModifier') {
            // The chosen skill triggers the bonus, but the next check can be of ANY skill.
            if (ar.source.slug === 'mortal-possibility') ar = { ...ar, rule: { ...ar.rule, selector: 'skill-check' } };
            if (ar.source.slug === 'cut-from-the-air' && !wieldedWeapons(character, getWeapons()).some(({ def }) =>
                def && def.category !== 'unarmed' && !isRangedWeapon(def))) {
                const hand = { gte: ['hands-free', 1] };
                handsRules.push({ ...ar, rule: { ...ar.rule, predicate: [hand] } });
                if (on.has('hands-free:0')) return;
            }
        }
        if (isDamageTypeAlteration(ar0)) {
            const target = String(ar0.rule.predicate ?? '').match(/dice:slug:([a-z0-9-]+)/)?.[1];
            if (target && !getDamageDiceRules().some(d => diceSlug(d) === target)) return;
            const own = stripDiceSlugAtom(ar0.rule.predicate, target ?? '') ?? [];
            ar = { ...ar0, rule: { ...ar0.rule, predicate: own } };
        }
        // A bonus to untrained skill checks is already on those skills (processFeatFlatModifiers): no tick, it would count twice
        if (isUntrainedSkillBonus(ar)) return;
        // Diverse Mystery: one rule per revelation spell, only the chosen spell's rules exist
        if (isRuleOfUnchosenOracleSpell(character, ar.rule.predicate)) return;
        // Strike damage offered per weapon by its own module: no toggle in the panel and no second generic tick
        if (isOfferedPerWeapon(ar) || isPassiveMapRule(ar) || isOwnStrikeTickFeatRule(ar)) return;
        // Initiative bonus already on by itself with its statistic (recalcModifiers): a tick would only repeat it
        if (automaticInitiativeStatistic(ar)) return;
        // An automatic success at the recovery check is applied by the persistent damage line (persistentRecovery.ts): a row here would do nothing
        if (isAutomaticRecoveryRule(ar.rule as Record<string, unknown>)) return;
        if (!isListedStrikeProperty(ar, character)) return;
        // Megaton Strike's unstable die is already the tick «Megaton Strike, unstable function» of the Inventor module: a row here would be a duplicate of it
        if (ar.rule.key === 'DamageAlteration' && ar.rule.property === 'dice-number' && DICE_ALTERATION_HANDLED_ELSEWHERE.has(String(ar.source.slug))) return;
        // withElementalWrath already retypes the innate cantrip, including heightened and persistent damage.
        if (ar.source.slug === 'elemental-wrath' && ar.rule.key === 'DamageAlteration' && ar.rule.property === 'damage-type') return;
        // Extra damage written in a weapon's own rules (Fungicidal Hatchet, Callooh Callay): a tick on that weapon's Strike (weaponOwnRules.ts)
        // Not the splash behind a toggle of the weapon itself (Bolt of War): it is the rule that makes the panel row of that toggle (the player turns the activation on there; the «Splash damage» button
        // then appears on the Strike). Without that row the toggle could not be switched on from the sheet (lotto H7, review of #178)
        // The same for any extra damage of the weapon's own rules behind such a toggle (Iris of the Sky, Sear the Sky: the +1d6 fire and the persistent fire): the row of the
        // toggle is where the player turns the activation on, and the Strike offers the pieces only then (weaponOwnRules.ts settles them by the toggle)
        const splashBehindOwnToggle = ar.rule.predicate !== undefined && (ar.rule.damageCategory === 'splash'
            || (ar.source.kind === 'item' && !ar.rule.override && predicateAtoms(ar.rule.predicate).some(a => ownToggles.get(ar.source.id)?.has(a))));
        const isWeaponOwnPiece = ar.source.kind === 'item' && isWeaponOwnDamageRule(ar.rule) && getWeapons().some(w => w.id === ar.source.id);
        // Every switch of the weapon its own piece names (also inside a `nor` next to a positive one: Chimera Flail's «Pouncing Whirl used») has its row, so the player can set it and clear it
        if (isWeaponOwnPiece) {
            for (const atom of predicateConditions(ar.rule.predicate).map(a => (a.startsWith('not:') ? a.slice(4) : a))) {
                if (!ownToggles.get(ar.source.id)?.has(atom) || groups.has(atom)) continue;
                groups.set(atom, { toggle: atom, on: toggleIsOn(character, atom, on), linked: isLinkedToggle(atom), effects: [] });
            }
        }
        if (isWeaponOwnPiece && !splashBehindOwnToggle) return;
        // The same for a number on the weapon's own attack rolls with no switch of the weapon (Pick of Arcane Accuracy, Arcing Hand Crossbow): it is a tick of that Strike
        if (ar.source.kind === 'item' && isWeaponOwnAttackRule(ar.rule) && getWeapons().some(w => w.id === ar.source.id)
            && !predicateAtoms(ar.rule.predicate).some(a => ownToggles.get(ar.source.id)?.has(a))) return;
        // Critical-only / non-critical-only rules are optional per roll even without a predicate
        // A feat / effect FlatModifier that reads the weapon of the Strike (`@weapon.*`) is a tick even without a predicate: no other path applies it
        // (an active effect's rule without a predicate always applies: classFeatureStrikes.ts adds it to the Strike's base damage, no tick)
        const appliesByItself = ar.source.kind === 'effect' && ar.rule.predicate === undefined && typeof ar.rule.critical !== 'boolean';
        const weaponFormulaRule = ar.rule.key === 'FlatModifier' && usesWeaponFormula(ar.rule.value) && ar.source.kind !== 'classFeature' && !appliesByItself;
        const critical = hasCriticalCondition(ar.rule) || (weaponFormulaRule && typeof ar.rule.critical === 'boolean');
        // A degree adjustment of an effect that is on / an item in use needs no confirmation when it has no predicate or the sheet already settles it:
        // it is applied by the roll on its own (staticDegree below), instead of being dropped here
        const staticDegreeCandidate = ar.rule.key === 'AdjustDegreeOfSuccess' && (ar.source.kind === 'effect' || ar.source.kind === 'item');
        // A fortune / misfortune rule of a library effect that is on is a tick on its roll even with no condition left (Sure Strike: «the next attack roll»);
        // the player arms it and the roll that consumes it ends an effect of a single roll (spentEffects.ts)
        const rollTwiceEffect = ar.rule.key === 'RollTwice' && ar.source.kind === 'effect';
        // A modifier of a single roll of an effect that is on (Aid, Hand Chords) is no buff (recalcEffects.ts): it is a tick on its roll, with or without a condition
        const singleRollEffect = isSingleRollModifier(ar);
        if (!EFFECT_KEYS.has(String(ar.rule.key)) || (ar.rule.predicate === undefined && !critical && !staticDegreeCandidate && !weaponFormulaRule && !rollTwiceEffect && !singleRollEffect)) return;
        if (ar.rule.key === 'DamageDice' && !readDamageDice(ar, character, flags, 'd6', addedAlterations)) {
            // The dice of a weapon's own rule (selector `{item|_id}-damage`) have no roll selector of the sheet: they are the tick of that weapon's Strike (weaponOwnRules.ts). What the
            // panel owes the player is the switch itself: a row with no line of its own, the toggle the weapon's rules read (Iris of the Sky, Sear the Sky)
            if (splashBehindOwnToggle) {
                for (const atom of predicateAtoms(ar.rule.predicate)) {
                    if (!ownToggles.get(ar.source.id)?.has(atom) || groups.has(atom)) continue;
                    groups.set(atom, { toggle: atom, on: toggleIsOn(character, atom, on), linked: isLinkedToggle(atom), effects: [] });
                }
            }
            return;
        }
        // A background modifier whose statistic is a choice not made yet changes nothing: no row (its switch would be inert)
        if (ar.source.kind === 'background' && ar.rule.key === 'FlatModifier' && resolveSelectionRef(ar.rule.selector, ar.selections) === undefined) return;
        facts.needed = new Set();
        const outcome = evaluateSheetPredicate(ar.rule.predicate, facts);
        if (outcome === 'fail') return;
        // A `dice-number` alteration that ADDS dice to the DamageDice of the same source and slug (Lethal Finisher; see extraDiceFromAlteration) and passes by
        // itself (no toggle or manual condition behind it, not confirmed by hand) is already in that tick's dice: no second row «the number of damage dice becomes 6»
        // that would contradict the 12d6. One that waits for the TARGET (Blessed Sentinel: a fiend) is offered below as a manual confirmation that adds the die
        const addsToOwnDice = isAddedDiceAlteration(ar) && getDamageDiceRules().some(d => d.source.slug === ar.source.slug && diceSlug(d) === ar.rule.slug);
        if (outcome === 'pass' && facts.needed.size === 0 && ar.confirmedPredicate === undefined && addsToOwnDice) return;
        // A situation that an effect of the library already stands for (Avert Gaze on: `self:effect:avert-gaze`) is on and not asked again
        const needed = [...facts.needed].filter(a => !libraryToggles.has(a));
        // The predicate names a toggleable option that requires one of the needed toggles (Dire Growth requires the animal
        // form): the option is a needed toggle too, even while its own requirement is still off and the check stopped early
        // The same when no toggle of the rule is needed yet because the option itself reads as a roll atom (Glutton for Flesh: the +10 of Grave Strength
        // names `ghoul-fully-satiated`, whose RollOption requires `ghoul-satiated`): the rule goes under that option's toggle, never to the manual confirmations
        const ruleAtoms = new Set(predicateAtoms(ar.rule.predicate));
        for (const [option, requires] of optionRequires) {
            if (!ruleAtoms.has(option) || needed.includes(option)) continue;
            if (needed.some(t => requires.has(t)) || [...requires].some(t => (facts.toggleableOptions.has(t) || classifyAtom(t) === 'toggle') && !toggleIsOn(character, t, on))) needed.push(option);
        }
        // Change Shape names its shapes as alternatives (`or` hybrid / animal) and the check stops at the first that holds: with hybrid on,
        // the animal tick would vanish and the shape could not be switched from the panel. Every shape the rule names is listed
        if (needed.some(t => t.startsWith('change-shape:'))) {
            for (const atom of ruleAtoms) if (atom.startsWith('change-shape:') && !needed.includes(atom)) needed.push(atom);
        }
        // RollTwice: a fortune / misfortune effect is a tick on the roll, so it needs a selector the dice window can double: any other stays out of the panel
        if (ar.rule.key === 'RollTwice') {
            if (rollTwiceSelectors({ selectors: (Array.isArray(ar.rule.selector) ? ar.rule.selector : [ar.rule.selector]).filter((s): s is string => typeof s === 'string') }).length === 0) return;
            const own = ownToggles.get(ar.source.id);
            for (let i = needed.length - 1; i >= 0; i--) if (own?.has(needed[i])) needed.splice(i, 1);
        }

        // What the feat's own box has already decided is no condition: its other options are gone, the picked one holds (Hold Mark after the pick)
        const openPredicate = ar.source.kind === 'feat' ? withoutPickedChoices(ar.rule.predicate, factsForRule(facts, ar)) : ar.rule.predicate;
        // With every needed toggle on, does the rule still depend on the roll context?
        let needsRoll = false;
        let rollAtoms: string[] = [];
        if (outcome === 'conditional') {
            const probe = buildSheetFacts(character);
            probe.toggles = new Set([...on, ...needed.filter(a => classifyAtom(a) === 'toggle' || facts.toggleableOptions.has(a))]);
            // Only a condition the rule wants: one it names to exclude («not off-guard») stays off, or the predicate would never hold
            const denied = deniedPredicateAtoms(ar.rule.predicate);
            probe.conditions = new Set([...probe.conditions, ...needed.filter(a => classifyAtom(a) === 'condition' && !denied.has(a)).map(a => a.slice('self:condition:'.length))]);
            // Options a `disabledIf` switched off (Precision) come on with the toggles the player would turn on
            for (const [option, disabledIf] of probe.offOptionRules ?? []) {
                if (evaluateSheetPredicate(disabledIf, probe) === 'fail') { probe.offOptions.delete(option); probe.rollOptions.add(option); }
            }
            needsRoll = evaluateSheetPredicate(ar.rule.predicate, probe) === 'conditional';
            rollAtoms = collectRollAtoms(openPredicate).map(resolveRowAtom);
            // What the player already picked in the effect's own ChoiceSet (Cover: `cover-level:cover-standard`) is settled, not a condition to confirm
            if (ar.source.kind === 'effect') rollAtoms = rollAtoms.filter(a => !effectPickAtoms.has(a.replace(/^not:/, '')));
            // The same for the choice of the heritage or background («kijimuna-gnome:climb» next to «action:climb»)
            rollAtoms = rollAtoms.filter(a => {
                const atom = a.replace(/^not:/, '');
                const sep = atom.lastIndexOf(':');
                return !(sep > 0 && originOptions.has(atom.slice(0, sep)));
            });
        }
        // A rule that needs the feat's own option on (Do You Know Who I Am?: in a city) has nothing to offer until that pick is made
        if (ar.source.kind === 'feat' && featRuleNeedsMissingPick(character, ar.source.id, ar.rule.predicate)) return;
        // A rule that reads the feat's own option pick (Discerning Strike: thorough-reports) is offered per roll once the pick matches
        const pickState = ar.source.kind === 'feat' ? featRulePickState(character, ar.source.id, ar.rule.predicate) : 'none';
        // ...and never when the pick is missing or another value (Web Walker with no pick: no "if webbing" row)
        if (needed.length === 0 && ar.source.kind === 'feat' && pickState === 'unpicked' && featRuleReadsEmptyPick(character, ar.source.id, ar.rule.predicate)) return;
        // For a switch with an outcome (Death from Above), the outcome sets the dice already
        // applied by getAppliedDamageDice. It is not a second decision on the damage roll.
        const pickRule = pickState === 'picked'
            && !(ar.rule.key === 'DamageDice' && TOGGLE_WITH_PICK_OPTIONS.has(ar.source.slug ?? ''));
        // The feat's own option atoms are settled by the pick: not roll conditions to confirm
        if (ar.source.kind === 'feat') rollAtoms = rollAtoms.filter(a => !isFeatOwnOptionAtom(character, ar.source.id, a));
        // The own toggle of a RollTwice rule is the tick itself (see ownToggles): not a condition to confirm on top of it
        if (ar.rule.key === 'RollTwice') rollAtoms = rollAtoms.filter(a => !ownToggles.get(ar.source.id)?.has(a));
        // The same for the rule of a statistic: the feat's own switch (when the predicate still has it) is not a line to confirm on the roll.
        // Rope Runner's own switch is dropped from its reduced predicate (expandStatisticRule), so it has none left
        if (typeof index === 'string') rollAtoms = rollAtoms.filter(a => !ownToggles.get(ar.source.id)?.has(a));
        // A weapon's own `@weapon` rule (Chaplain's Cudgel: `item:id:{item|_id}`): the atom just says «this weapon», settled by `ownerItemId` on the weapon card
        if (weaponFormulaRule && ar.source.kind === 'item') rollAtoms = rollAtoms.filter(a => !/^(?:not:)?item:id:/.test(a));
        // A die the sheet cannot decide because it depends on the target (Blessed Sentinel: +1 die against a fiend): a manual confirmation the player ticks, and
        // the confirmed rule adds the die (extraDiceFromAlteration). Listed only while the feat's own switch is on (without it there is no die to add to)
        if (addsToOwnDice && rollAtoms.some(a => /^(?:not:)?target:/.test(a))) {
            if (!needed.every(t => toggleIsOn(character, t, on))) return;
            needed.length = 0;
        }
        // A roll atom still holding an unanswered choice reference (Virtuosic Performer before its pick, Traditional Resistances before the
        // Dragonblood exemplar) has no readable text: nothing to list yet
        if (needed.length === 0 && rollAtoms.some(a => a.includes('{item|') || a.includes(DRAGONBLOOD_REF))) return;
        // A damage-type alteration whose type is still a choice the sheet does not hold (Wand of Chromatic Burst: the color is picked at the table, one button of the Esplosione per color):
        // nothing readable to list (the row would say «il tipo di danno diventa {item|flags…}»), lotto fix-QA R1
        if (ar.rule.key === 'DamageAlteration' && ar.rule.property === 'damage-type' && typeof ar.rule.value === 'string' && /\{(?:item|actor)\|/.test(ar.rule.value)) {
            const type = resolveSelectionRef(ar.rule.value, ar.selections as Record<string, unknown>);
            if (typeof type !== 'string' || type.includes('{')) return;
        }
        if (needed.length === 0 && outcome === 'pass' && !critical && !pickRule && !staticDegreeCandidate && !weaponFormulaRule && !rollTwiceEffect && !singleRollEffect) return;

        const effect = describe(ar, character, index, rollAtoms, needsRoll || critical || pickRule || singleRollEffect, flags, addedAlterations);
        // The tick already lives in a hand-written module (Dragon Roar): no inert row in the panel (group, roll ticks or «depends on the target»)
        if (effect.source.kind === 'feat' && FEATS_WITH_TICK_ELSEWHERE.has(String(effect.source.slug))) return;
        // A number the panel cannot apply (Alchemist Goggles: the extra splash damage of a bomb that misses): its switch would do nothing, so no row
        if (isUnreadItemNumber(effect)) return;
        // AdjustModifier of the same feat behind its own toggle (United Assault: the picked bonus instead of +1): show the number the toggle really gives
        if (ar.source.kind === 'feat' && effect.kind === 'modifier' && effect.value !== undefined && ar.rule.key === 'FlatModifier') {
            const adj = featAdjustments.find(a => a.featId === ar.source.id && a.slug === ruleSlug(ar) && a.selectors.some(s => (effect.selectors ?? []).includes(s)) && a.needed.every(n => needed.includes(n)));
            if (adj) effect.value = adjustedBonus(effect.value, adj);
        }
        // The conditions on the roll itself (natural d20, delta, outcome) are read by the roll: they are not "only if" lines to confirm
        if (effect.kind === 'degree' && effect.degreeRecord) effect.rollAtoms = effect.rollAtoms.filter(a => !/^check:/.test(a));
        // «solo se: A o B»: whether the atoms still listed are alternatives (`or`) or all needed (`and`)
        const atomsJoin = effect.rollAtoms.length > 1 ? rollAtomsJoinOf(openPredicate, a => effect.rollAtoms.includes(resolveRowAtom(a)), resolveRowAtom) : undefined;
        if (atomsJoin) effect.rollAtomsJoin = atomsJoin;
        if (staticDegreeCandidate && needed.length === 0 && outcome === 'pass') {
            // Only an adjustment of a roll that shows an outcome (skill, Perception, save) is kept; any other (attack, `all`...) was dropped here before
            const sig = `${effect.source.name}|${(effect.selectors || []).join(',')}|${JSON.stringify(effect.degreeRecord)}`;
            if (isDegreeRollEffect(effect) && !staticDegree.some(x => `${x.source.name}|${(x.selectors || []).join(',')}|${JSON.stringify(x.degreeRecord)}` === sig)) staticDegree.push(effect);
            return;
        }
        if (predicateAtoms(ar.rule.predicate).some(a => a.startsWith('item:') || a === 'unarmed')) effect.predicate = settleSheetAtoms(resolvePredicateChoices(ar.rule.predicate, ar.selections), facts);
        if (needed.length === 0) {
            // Savage Critical / Piercing Critical / Keen Flair: valid whenever the weapon meets the rule, so no tick: one rule per weapon card
            if (isWeaponDegreeRule(effect)) {
                const sig = `${effect.source.name}|${(effect.selectors || []).join(',')}|${JSON.stringify(effect.degreeRecord)}|${JSON.stringify(effect.predicate)}`;
                if (!weaponDegree.some(x => `${x.source.name}|${(x.selectors || []).join(',')}|${JSON.stringify(x.degreeRecord)}|${JSON.stringify(x.predicate)}` === sig)) weaponDegree.push(effect);
                return;
            }
            // A Speed modifier (land-speed -> 'speed') is no roll: no roll reads 'speed', so a tick would do nothing. It goes with the BaseSpeed
            // rules to the manual confirmations (below), and once confirmed recalculateSpeed applies it (Arcane Locomotion: +5 ft with the enhancement)
            const speedOnly = !!effect.bonusSelectors?.length && effect.bonusSelectors.every(s => s === 'speed');
            if ((effect.kind === 'modifier' || effect.kind === 'damage-dice') && effect.bonusSelectors?.length && !speedOnly) { rollModifiers.push(effect); return; }
            // A save's / skill's / Perception's degree adjustment is a tick on the roll (the player confirms the condition), never an "unresolved" reminder
            if (isDegreeRollEffect(effect)) { rollModifiers.push(effect); return; }
            // A fortune / misfortune effect that is on, with no condition left and not of a single roll, applies on its own (the player chose it by turning it on)
            if (effect.kind === 'roll-twice' && effect.fromEffect && !effect.endsEffect && effect.rollAtoms.length === 0 && outcome === 'pass') {
                if (!staticRollTwice.some(x => x.id === effect.id)) staticRollTwice.push(effect);
                return;
            }
            // Otherwise a fortune / misfortune effect is a tick on its roll (the player confirms the conditions or arms it), never a reminder
            if (effect.kind === 'roll-twice') { if (!rollModifiers.some(x => x.id === effect.id)) rollModifiers.push(effect); return; }
            effect.manualKey = manualRuleKey(ar.source, ar0.rule);
            effect.confirmed = confirmed;
            effect.needsChoice = hasUnmadeChoice(ar);
            // AdjustStrike rules of one source with the same condition share the confirmation (manualRuleKey): one row lists everything they give
            const sameKey = effect.strikeProperties ? unresolved.find(x => x.manualKey === effect.manualKey && x.strikeProperties) : undefined;
            if (sameKey) {
                for (const p of effect.strikeProperties!) if (!sameKey.strikeProperties!.some(q => q.kind === p.kind && q.value === p.value)) sameKey.strikeProperties!.push(p);
                return;
            }
            // The same rule can reach the sheet from two sources: list it once
            const sig = `${effect.source.kind}|${effect.source.name}|${effect.kind}|${effect.value}|${effect.type}|${effect.dice}|${(effect.selectors || []).join(',')}|${effect.rollAtoms.join(',')}`;
            if (!unresolved.some(x => `${x.source.kind}|${x.source.name}|${x.kind}|${x.value}|${x.type}|${x.dice}|${(x.selectors || []).join(',')}|${x.rollAtoms.join(',')}` === sig)) unresolved.push(effect);
            return;
        }
        // Listed under each switch it needs, but it holds only when the switches on satisfy the predicate (`or` alternatives included).
        // The own switch of a RollTwice rule is the tick itself (see ownToggles above): read as on. Also a rule behind one dependent option only
        // (Stalwart Song's `stalwart-song`): its switch can be on with the prerequisite off
        if (needed.length > 1 || needed.some(t => optionPredicates.has(t))) {
            settled ??= buildSheetFacts(character);
            const toggles = ar.rule.key === 'RollTwice' ? new Set([...settled.toggles, ...(ownToggles.get(ar.source.id) ?? [])]) : settled.toggles;
            const current = { ...settled, toggles, offOptions: new Set([...settled.offOptions, ...unavailableOptions(settled)]) };
            if (evaluateSheetPredicate(resolvePredicateChoices(ar.rule.predicate, ar.selections), current) === 'fail') effect.awaitsToggle = true;
        }
        // A degree rule whose only conditions are toggles that are on plus conditions on the roll itself (Ageless Patience: its toggle, natural 1, delta >= -9):
        // the toggle is the player's confirmation and the roll reads the rest, so it applies on its own (no tick to arm). It stays listed in its
        // group either way (the panel shows it as it is: applied while the toggle is on); `autoApplied` keeps it out of the roll's ticks
        if (effect.degreeWhen && isDegreeRollEffect(effect) && !effect.awaitsToggle && effect.rollAtoms.every(a => needed.includes(a)) && needed.every(t => toggleIsOn(character, t, on))) {
            effect.autoApplied = true;
            const sig = `${effect.source.name}|${(effect.selectors || []).join(',')}|${JSON.stringify(effect.degreeRecord)}|${JSON.stringify(effect.degreeWhen)}`;
            if (!staticDegree.some(x => `${x.source.name}|${(x.selectors || []).join(',')}|${JSON.stringify(x.degreeRecord)}|${JSON.stringify(x.degreeWhen)}` === sig)) staticDegree.push(effect);
        }
        // A rule that needs a toggle AND a toggleable option that itself requires that toggle (Dire Growth needs
        // change-shape:animal) is listed once, under the more specific option: not again under the form
        // A condition the rule names only negated («not Off-Guard»: Cut From the Air) has its own place on the sheet and switches the rule off: no row under it
        const denied = deniedPredicateAtoms(ar.rule.predicate);
        const rows = needed.filter(t => !denied.has(t) || !isLinkedToggle(t));
        const listedUnder = rows.filter(t => !rows.some(d => d !== t && optionRequires.get(d)?.has(t)));
        for (const toggle of listedUnder.length > 0 ? listedUnder : rows) {
            let g = groups.get(toggle);
            if (!g) {
                g = { toggle, on: toggleIsOn(character, toggle, on), linked: isLinkedToggle(toggle), effects: [] };
                groups.set(toggle, g);
            }
            // The same rule can reach the sheet from two sources (class feature + its effect): list it once per situation
            const sig = `${effect.source.kind}|${effect.source.name}|${effect.kind}|${effect.value}|${effect.bonusType}|${effect.type}|${effect.dice}|${(effect.selectors || []).join(',')}`;
            const twin = g.effects.findIndex(x => `${x.source.kind}|${x.source.name}|${x.kind}|${x.value}|${x.bonusType}|${x.type}|${x.dice}|${(x.selectors || []).join(',')}` === sig);
            // Of two equal rules the one that holds stays: the twin waiting for another switch would be filtered out, and the row would lose both
            if (twin < 0) g.effects.push(effect);
            else if (g.effects[twin].awaitsToggle && !effect.awaitsToggle) g.effects[twin] = effect;
        }
    });

    // AdjustModifier of a feat whose FlatModifier always applies (Twitchy: initiative +1, +4 when an opponent rolls Deception / Diplomacy
    // initiative): no rule needs the toggle, so the loop above built no group: it is built here with the increase the toggle adds
    for (const adj of featAdjustments) {
        for (const toggle of adj.needed) {
            if (groups.has(toggle)) continue;
            // Exact condition values come from the sheet. Flipping a toggle cannot change them (Lifeblood's Call).
            if (/^self:condition:[a-z-]+:\d+$/.test(toggle)) continue;
            const targets = getFlatModifierRules().filter(t => t.source.kind === 'feat' && t.source.id === adj.featId && ruleSlug(t) === adj.slug
                && ruleSelectors(t.rule).some(s => adj.selectors.includes(s)) && !predicateAtoms(t.rule.predicate).includes(toggle));
            const effects: SituationalEffect[] = [];
            for (const t of targets) {
                const base = evaluateRuleNumber(t.rule.value, character, t.selections);
                if (base === undefined) continue;
                const delta = adjustedBonus(base, adj) - base;
                if (delta <= 0) continue;
                const selectors = ruleSelectors(t.rule);
                effects.push({
                    id: `feat:${adj.featId}:AdjustModifier:${adj.slug}`, kind: 'modifier', source: { kind: 'feat', name: t.source.name, slug: t.source.slug },
                    value: delta, selectors, bonusSelectors: selectors.map(s => mapFlatModifierSelector(s)).filter((s): s is string => !!s),
                    bonusType: flatModifierBonusType(t.rule), needsRoll: false, rollAtoms: [],
                });
            }
            if (effects.length > 0) groups.set(toggle, { toggle, on: toggleIsOn(character, toggle, on), linked: false, effects });
        }
    }

    // AdjustModifier that names its modifiers by tag, behind a toggle of its source (Curse-Marked «I am cursed»: the +2 against curses becomes a -2
    // penalty): the modifiers are ticks of their own, so no rule needs the toggle and the row is built here, with the number it gives them
    // (the ids are the ticks': while the row is on it repeats nothing, applyAdjustmentsToTicks changes the number of the tick)
    for (const adj of listTaggedToggleAdjustments(character)) {
        if (groups.has(adj.toggle)) continue;
        const effects = rollModifiers.filter(e => adj.targetIds.includes(e.id) && e.value !== undefined)
            .map(e => ({ ...e, value: applyAdjustMode(adj.mode, e.value!, adj.value) }));
        if (effects.length > 0) groups.set(adj.toggle, { toggle: adj.toggle, on: toggleIsOn(character, adj.toggle, on), linked: false, effects });
    }

    // AdjustModifier of a feat that points at the modifier of an effect of the library (Protective Sheath: the Parry effect's +1 circumstance to AC
    // becomes +2): the feat's own toggle is the player's confirmation (processEffectBonuses applies it while an effect with that slug is on),
    // the group shows what the toggle adds to the effect's number
    for (const adj of listEffectAdjustmentToggles(character)) {
        // Raise Haft's toggle lives in the Guardian modal (GuardianModal.tsx): no second row for it here
        if (adj.featSlug === 'raise-haft') continue;
        // Only while an effect with that slug is switched on: with the Parry effect off the toggle would change nothing, so the panel does not list it
        const target = (character.activeEffects ?? []).flatMap(a => { const e = getEffectById(a.effectId); return e ? e.rules.map(r => ({ effect: e, rule: r as { [k: string]: unknown } })) : []; })
            .find(t => t.rule.key === 'FlatModifier' && t.rule.slug === adj.slug && ruleSelectors(t.rule).some(s => adj.selectors.includes(s)));
        if (!target) continue;
        const base = evaluateRuleNumber(target.rule.value, character, {});
        if (base === undefined) continue;
        const delta = adjustEffectValue(base, target.rule, [adj]) - base;
        if (delta <= 0) continue;
        const selectors = ruleSelectors(target.rule);
        for (const toggle of adj.needed) {
            if (groups.has(toggle)) continue;
            groups.set(toggle, {
                toggle, on: toggleIsOn(character, toggle, on), linked: false,
                effects: [{
                    id: `feat:${adj.featId}:AdjustModifier:${adj.slug}`, kind: 'modifier', source: { kind: 'feat', name: adj.featName, slug: adj.featSlug },
                    value: delta, selectors, bonusSelectors: selectors.map(s => mapFlatModifierSelector(s)).filter((s): s is string => !!s),
                    bonusType: flatModifierBonusType(target.rule), needsRoll: false, rollAtoms: [],
                }],
            });
        }
    }

    // Rune Ward: the Foundry rule needs the triggering spell (`item:type:spell` + its tradition), which no sheet roll knows: the toggle is the
    // player's declaration that the reaction is used against that spell, and applies the bonus (runeWard.ts)
    if (hasRuneWard(character) && !groups.has(RUNE_WARD_TOGGLE)) {
        groups.set(RUNE_WARD_TOGGLE, {
            toggle: RUNE_WARD_TOGGLE,
            on: toggleIsOn(character, RUNE_WARD_TOGGLE, on),
            linked: false,
            effects: [
                { id: 'feat:rune-ward:ac', kind: 'modifier', source: { kind: 'feat', name: 'Rune Ward', slug: 'rune-ward' }, value: RUNE_WARD_VALUE, selectors: ['ac'], bonusSelectors: ['ac'], bonusType: 'circumstance', needsRoll: false, rollAtoms: [] },
                { id: 'feat:rune-ward:saves', kind: 'modifier', source: { kind: 'feat', name: 'Rune Ward', slug: 'rune-ward' }, value: RUNE_WARD_VALUE, selectors: ['saving-throw'], bonusSelectors: ['all-saves'], bonusType: 'circumstance', needsRoll: false, rollAtoms: [] },
            ],
        });
    }

    // Agile Shield Grip: the Foundry rules (DamageDice override d4 on shield-boss/spikes-damage + ItemAlteration agile) alter the boss / spikes
    // Strike, not a bonus: the toggle is the grip itself and applyAgileShieldGrip (agileShieldGrip.ts) rewrites the Strike when it is on
    if (hasAgileShieldGrip(character) && !groups.has(AGILE_SHIELD_GRIP_TOGGLE)) {
        groups.set(AGILE_SHIELD_GRIP_TOGGLE, {
            toggle: AGILE_SHIELD_GRIP_TOGGLE,
            on: toggleIsOn(character, AGILE_SHIELD_GRIP_TOGGLE, on),
            linked: false,
            effects: [{
                id: 'feat:agile-shield-grip:boss-spikes', kind: 'damage-alteration', alterationProperty: 'shield-grip',
                source: { kind: 'feat', name: 'Agile Shield Grip', slug: 'agile-shield-grip' }, needsRoll: false, rollAtoms: [],
            }],
        });
    }

    // Area of a spell widened by a feat or an item with a switch (Overwhelming Harm: Harm at 3 actions, 18 m; Folding Drums: composition cantrips with an emanation, +9 m): the
    // Foundry rules (ItemAlteration `area-size`) change the spell, not a bonus: the toggle is the declaration, spellAreaWithRules (spellAreaRules.ts) widens the area the rows show (lotto H3)
    for (const { atom, source } of spellAreaToggleAtoms(character)) {
        if (groups.has(atom) || !facts.toggleableOptions.has(atom)) continue;
        groups.set(atom, {
            toggle: atom,
            on: toggleIsOn(character, atom, on),
            linked: false,
            effects: [{
                id: `${source.kind}:${source.slug}:spell-area`, kind: 'damage-alteration', alterationProperty: 'spell-area',
                source: { kind: source.kind, name: source.name, slug: source.slug }, needsRoll: false, rollAtoms: [],
            }],
        });
    }

    // Champion's aura (class, second class or Champion Dedication): continuous, so it is on by default. The radius joins the switch where the switch changes
    // something: the group of the aura feats that change a number of the sheet (Aura of Determination...), or a row of its own when a minion receives the
    // aura or, in a player session, the allies are offered it. Otherwise no row (the panel has no informative rows). Unconscious: the aura ended.
    // Expand Aura is an action with a duration: both radii
    const hasAura = hasAuraDefaultOn(character, CHAMPION_AURA_ATOM);
    const auraGroup = groups.get(CHAMPION_AURA_ATOM);
    const reachesOthers = () => (options.inPlayerSession && hasChampionAuraOffers(character)) || championAuraReachesAMinion(character);
    if (hasAura && (auraGroup || reachesOthers())) {
        const area: SituationalEffect = {
            id: 'class-feature:champions-aura:area', kind: 'damage-alteration', alterationProperty: hasExpandAura(character) ? 'champion-aura-expand' : 'champion-aura',
            source: { kind: 'classFeature', name: "Champion's Aura", slug: 'champions-aura' }, needsRoll: false, rollAtoms: [],
        };
        if (auraGroup) auraGroup.effects.unshift(area);
        else groups.set(CHAMPION_AURA_ATOM, { toggle: CHAMPION_AURA_ATOM, on: toggleIsOn(character, CHAMPION_AURA_ATOM, on), linked: false, effects: [area] });
    }

    // A Strike a feat gives only «while you are taking persistent <kind> damage» (Scalding Spit): the sheet's conditions carry no damage type, so the player
    // confirms it by hand; the toggle IS the situation and getRuleGrantedStrikes reads it (the atom is decided in evaluateSheetPredicate). Off by default.
    // The same for a Strike of one form of the Anadi (Fangs: «in your spider form»): the ancestry's Change Shape is a RollOption with suboptions, which no
    // other reader turns into a switch (lotto 1I-a)
    for (const { rule, source } of getActiveRules(character, ['Strike'])) {
        const atom = predicateAtoms(rule.predicate).find(a => /^self:condition:persistent-damage:[a-z-]+$/.test(a) || a === SPIDER_FORM_TOGGLE);
        if (!atom) continue;
        const grant: SituationalEffect = {
            id: `${source.kind}:${source.slug}:strike-grant`, kind: 'damage-alteration', alterationProperty: 'strike-grant',
            source: { kind: source.kind, name: source.name, slug: source.slug }, needsRoll: false, rollAtoms: [],
        };
        // The same atom can already have its group (Torch Goblin's FlatModifier reads it too): one row, with the Strike added to it
        const existing = groups.get(atom);
        if (existing) { if (!existing.effects.some(e => e.id === grant.id)) existing.effects.push(grant); continue; }
        groups.set(atom, { toggle: atom, on: toggleIsOn(character, atom, on), linked: false, effects: [grant] });
    }

    // Exemplar ikon feats with a transcendence action (Rejoin in Flight, Burn out of Time, Heaven Rains an Ending): their dice / penalty name the ikon's weapon
    // (`item:tag:physical-ikon:*`, left out of the panel's rule rows), so exemplarImmanence.ts adds them to the Strike of the linked weapon; the switch of the
    // RollOption itself is the only row the panel owes: on while the player uses the action (the same toggle exemplarImmanence reads)
    for (const { rule, source } of getActiveRules(character, ['RollOption'])) {
        if (rule.toggleable !== true || typeof rule.option !== 'string' || !(rule.option in EXEMPLAR_IKON_ACTION_TOGGLES) || groups.has(rule.option)) continue;
        // The ikon the talent is imbued in is chosen on the Exemplar sheet (exemplarIkons.imbues): until then the talent names no weapon and the switch would do nothing (featChoicePending)
        const imbuedIkon = character.exemplarIkons?.imbues?.[EXEMPLAR_IKON_ACTION_TOGGLES[rule.option]];
        if (!imbuedIkon || !isExemplarCharacter(character)) continue;
        groups.set(rule.option, {
            toggle: rule.option, on: toggleIsOn(character, rule.option, on), linked: false,
            effects: [{
                id: `${source.kind}:${source.slug}:ikon-action`, kind: 'damage-alteration', alterationProperty: 'ikon-action',
                source: { kind: source.kind, name: source.name, slug: source.slug }, needsRoll: false, rollAtoms: [],
            }],
        });
    }

    // The same for the transcendence actions of two ikons (granted actions, not feats): Fracture Mountains (Titan's Breaker) and Flowing Spirit Strike (Gleaming Blade);
    // the switch is there once the ikon is one of the character's ikons (exemplarImmanence.ts reads it)
    if (isExemplarCharacter(character)) {
        for (const [option, ikonId, name] of EXEMPLAR_IKON_ACTION_BY_IKON) {
            // Foundry: `disabledIf: not divine-spark:<ikon>`: the switch is there while the spark is in the ikon, or just left it by this very action
            if (groups.has(option) || !getUsableIkonIds(character).includes(ikonId) || !isSparkInOrJustCastOut(character, ikonId)) continue;
            groups.set(option, {
                toggle: option, on: toggleIsOn(character, option, on), linked: false,
                effects: [{
                    id: `class-feature:${option}:ikon-action`, kind: 'damage-alteration', alterationProperty: 'ikon-action',
                    source: { kind: 'classFeature', name, slug: option }, needsRoll: false, rollAtoms: [],
                }],
            });
        }
    }

    // Beastkin's Change Shape (a RollOption with the suboption `hybrid`): its natural hybrid form has its own tick, also without any rule with a number
    // (the jaws are its Strike): the row comes from the RollOption itself (lotto 1K)
    for (const { rule, source } of getActiveRules(character, ['RollOption'])) {
        if (source.kind !== 'heritage' || source.slug !== 'beastkin' || rule.option !== 'change-shape') continue;
        // A shared hybrid tick left on with no row of its own (Dedication above the level) still gives the jaws: it must be possible to switch it off
        for (const atom of on.has('change-shape:hybrid') ? ['change-shape:hybrid', BEASTKIN_HYBRID_TOGGLE] : [BEASTKIN_HYBRID_TOGGLE]) {
            if (atom !== BEASTKIN_HYBRID_TOGGLE && groups.has(atom)) continue;
            const grant: SituationalEffect = {
                id: `${source.kind}:${source.slug}:strike-grant`, kind: 'damage-alteration', alterationProperty: 'strike-grant',
                source: { kind: source.kind, name: source.name, slug: source.slug }, needsRoll: false, rollAtoms: [],
            };
            const existing = groups.get(atom);
            if (existing) { if (!existing.effects.some(e => e.id === grant.id)) existing.effects.push(grant); continue; }
            groups.set(atom, { toggle: atom, on: toggleIsOn(character, atom, on), linked: false, effects: [grant] });
        }
    }

    // Follow-Up Assault, Toppling Dance: ItemAlteration traits on melee weapons: the toggle is the action itself and getStrikeTraits
    // (strikeTraitToggles.ts) puts the traits on every melee Strike while it is on
    for (const def of STRIKE_TRAIT_TOGGLES) {
        if (!hasStrikeTraitFeat(character, def.slug) || groups.has(def.slug)) continue;
        // A requirement that is a stance (Wolf Drag: "You are in Wolf Stance") is a state to be in, not something the toggle switches on: no row outside it
        if (def.requiresToggle && !on.has(def.requiresToggle)) continue;
        groups.set(def.slug, {
            toggle: def.slug,
            on: toggleIsOn(character, def.slug, on),
            linked: false,
            effects: [{
                id: `feat:${def.slug}:strike-traits`, kind: 'damage-alteration', alterationProperty: `strike-traits:${def.slug}`,
                source: { kind: 'feat', name: def.name, slug: def.slug }, needsRoll: false, rollAtoms: [],
            }],
        });
    }

    // ItemAlteration traits behind a toggle (Grasping Reach, Fighter's Fork, Student of the Staff in Arcane Cascade): the shared reader of the Strikes
    // (grantedStrikeAlterations.ts `strikeAlterationTraits`) applies the traits while the toggle is on; the row is the toggle itself, one per option
    for (const ar of getActiveRules(character, ['ItemAlteration'])) {
        const slug = ar.source.slug ?? '';
        // A trait added or removed, or the die of the weapon one step up / down (Grasping Reach)
        const mode = itemAlterationTraitMode(ar.rule);
        const faces = itemAlterationFacesRead(ar.rule, slug);
        if (ITEM_ALTERATION_DEDICATED_SLUGS.has(slug) || (!faces && (mode === undefined || itemAlterationTraitNotRead(ar.rule, slug) !== null))) continue;
        // The own item of a feat is its action (Megaton Strike's `unstable`), not a Strike; only an inventory weapon has Strikes of its own
        if (itemAlterationIsOwn(ar.rule) && ar.source.kind !== 'item') continue;
        const own = ownToggles.get(ar.source.id);
        const value = resolveSelectionRef(ar.rule.value, ar.selections);
        const traits = faces ? [] : (Array.isArray(value) ? value : [value]).filter((v): v is string => typeof v === 'string' && v !== '' && !v.includes('{'));
        if (!faces && traits.length === 0) continue;
        for (const atom of positivePredicateAtoms(itemAlterationPredicate(ar.rule))) {
            if (!(own?.has(atom) || classifyAtom(atom) === 'toggle')) continue;
            // A switch that exists only with a surki evolution (the digging wedge): without it the row would change nothing
            if ([...(optionRequires.get(atom) ?? [])].some(a => a.startsWith('evolution:')) && !facts.toggleableOptions.has(atom)) continue;
            let group = groups.get(atom);
            if (!group) { group = { toggle: atom, on: toggleIsOn(character, atom, on), linked: false, effects: [] }; groups.set(atom, group); }
            let effect = group.effects.find(e => e.id === `${ar.source.kind}:${ar.source.id}:strike-alteration`);
            if (!effect) {
                effect = {
                    id: `${ar.source.kind}:${ar.source.id}:strike-alteration`, kind: 'damage-alteration', alterationProperty: 'strike-trait', strikeProperties: [],
                    source: { kind: ar.source.kind, name: ar.source.name, slug }, needsRoll: false, rollAtoms: [],
                };
                group.effects.push(effect);
            }
            if (faces) effect.strikeDieStep = (effect.strikeDieStep ?? 0) + (ar.rule.mode === 'downgrade' ? -1 : 1);
            else if (mode === 'remove') { for (const t of traits) if (!(effect.strikeRemoved ??= []).includes(t)) effect.strikeRemoved.push(t); }
            else for (const t of traits) if (!effect.strikeProperties!.some(p => p.value === t)) effect.strikeProperties!.push({ kind: 'trait', value: t });
        }
    }

    // ItemAlteration runes behind a toggle of the item's own (lotto H6: Gloom Blade `lighting:dim-light` «+2 striking in dim light or darkness», Frost Fair Yanyuedao
    // `environment:severe-cold` «+3 major striking»): the shared reader of the Strikes (grantedStrikeAlterations.ts `strikeAlterationRunes`) raises the weapon's runes while the
    // toggle is on, by max with the real ones; the row is the toggle itself, with the runes it gives (potency and striking of the same toggle in one effect)
    for (const ar of getActiveRules(character, ['ItemAlteration'])) {
        const slug = ar.source.slug ?? '';
        if (ar.source.kind !== 'item' || itemAlterationRuneNotRead(ar.rule, slug) !== null) continue;
        const own = ownToggles.get(ar.source.id);
        if (!own) continue;
        const gives = Math.min(3, ar.rule.value as number);
        const field = ar.rule.property === 'runes-potency' ? 'potency' : 'striking';
        // Every atom of the predicate that is the item's own toggle (the `or` of Gloom Blade names the dim light and the darkness: only the first is a toggle)
        for (const atom of orPredicateAtoms(itemAlterationPredicate(ar.rule))) {
            if (!own.has(atom)) continue;
            let group = groups.get(atom);
            if (!group) { group = { toggle: atom, on: toggleIsOn(character, atom, on), linked: false, effects: [] }; groups.set(atom, group); }
            let effect = group.effects.find(e => e.id === `item:${ar.source.id}:strike-runes`);
            if (!effect) {
                effect = {
                    id: `item:${ar.source.id}:strike-runes`, kind: 'damage-alteration', alterationProperty: 'strike-runes', strikeRunes: { potency: 0, striking: 0 },
                    source: { kind: ar.source.kind, name: ar.source.name, slug }, needsRoll: false, rollAtoms: [],
                };
                group.effects.push(effect);
            }
            effect.strikeRunes![field] = Math.max(effect.strikeRunes![field], gives);
        }
    }

    // ItemAlteration damage type behind a switch of a library effect (One with the Spirits: «you can choose to have that Strike deal spirit damage»): the shared
    // reader of the Strikes (grantedStrikeAlterations.ts) changes the type of the weapons' damage while the toggle is on; the row is the toggle itself
    for (const ar of getActiveRules(character, ['ItemAlteration'])) {
        const type = ar.source.kind === 'effect' ? itemAlterationDamageType(ar.rule) : undefined;
        if (!type) continue;
        for (const atom of positivePredicateAtoms(itemAlterationPredicate(ar.rule))) {
            if (!facts.toggleableOptions.has(atom) || groups.has(atom)) continue;
            groups.set(atom, {
                toggle: atom,
                on: toggleIsOn(character, atom, on),
                linked: false,
                effects: [{
                    id: `effect:${ar.source.id}:strike-damage-type`, kind: 'damage-alteration', alterationProperty: 'strike-damage-type', type,
                    source: { kind: ar.source.kind, name: ar.source.name, slug: ar.source.slug }, needsRoll: false, rollAtoms: [],
                }],
            });
        }
    }

    // An item's own toggle that changes its numbers (Sapling Shield expanded: shield AC +1, Hardness +2, Bulk 4; Walking Cauldron walking: Bulk 0): the item stat readers
    // (itemToggleStats.ts) apply it while the toggle is on. The row is the toggle itself, with what it changes; it joins the group the item's other rules already made (Speed -5)
    for (const row of getItemToggleRows(character)) {
        let group = groups.get(row.atom);
        if (!group) { group = { toggle: row.atom, on: toggleIsOn(character, row.atom, on), linked: false, effects: [] }; groups.set(row.atom, group); }
        group.effects.push({
            id: `item:${row.source.slug}:item-stats`, kind: 'damage-alteration', alterationProperty: 'item-stats', itemStats: row.changes,
            source: row.source, needsRoll: false, rollAtoms: [],
        });
    }

    // Take Cover with a raised tower shield (a real one, or the expanded Sapling Shield): the higher AC bonus needs the action (Player Core), so the player confirms it here.
    // With Great Shield Mastery (continual Take Cover) nothing to confirm: no row. The AC reader is sheetStats.getAC.
    if (character.equippedShield && isShieldRaised(character) && !hasGreatShieldMastery(character)) {
        const shieldData = getShields().find(s => s.id === character.equippedShield);
        const cover = getShieldCoverBonus(character, shieldData);
        const base = getShieldAcBonus(character, shieldData);
        if (shieldData && cover > base && !groups.has(TAKE_COVER_TOGGLE)) {
            groups.set(TAKE_COVER_TOGGLE, {
                toggle: TAKE_COVER_TOGGLE, on: toggleIsOn(character, TAKE_COVER_TOGGLE, on), linked: false,
                effects: [{
                    id: `item:${foundrySlug(shieldData.name)}:take-cover`, kind: 'damage-alteration', alterationProperty: 'item-stats', itemStats: { acBonus: cover - base },
                    source: { kind: 'item', name: shieldData.name, slug: foundrySlug(shieldData.name) }, needsRoll: false, rollAtoms: [],
                }],
            });
        }
    }

    // Guard's Fury: its AdjustModifier raises the Rage damage, which is no FlatModifier (barbarianRage.getRageDamageBonus applies it),
    // so the loop above finds nothing that needs the toggle: the group is built here, with the increase the toggle adds
    const guardsFuryIncrease = hasGuardsFury(character) ? getGuardsFuryRageIncrease(character) : 0;
    if (guardsFuryIncrease > 0 && !groups.has(GUARDS_FURY_TOGGLE)) {
        groups.set(GUARDS_FURY_TOGGLE, {
            toggle: GUARDS_FURY_TOGGLE,
            on: toggleIsOn(character, GUARDS_FURY_TOGGLE, on),
            linked: false,
            effects: [{
                id: 'feat:guards-fury:rage-damage', kind: 'modifier', source: { kind: 'feat', name: "Guard's Fury", slug: 'guards-fury' },
                value: guardsFuryIncrease, selectors: ['strike-damage'], bonusType: 'untyped', needsRoll: false, rollAtoms: [],
            }],
        });
    }

    // Bomb Launcher (item): the bombs fired with it have an increment of 60 ft. Its only rule is an AdjustStrike (no bonus), so no rule creates its row: the
    // toggle is the declaration «this bomb is loaded in the launcher», and weaponRange.ts reads it (increment 60) while the item is in the inventory
    // (the row exists only while there is a bomb in the inventory to load into it, as the held-object row exists only while it can change something)
    const ownsBomb = (character.equipment ?? []).some(e => getWeapons().some(w => w.id === e.id && w.group === 'bomb'));
    if ((character.equipment ?? []).some(e => e.id === BOMB_LAUNCHER_ID) && ownsBomb && !groups.has(BOMB_LAUNCHER_TOGGLE)) {
        groups.set(BOMB_LAUNCHER_TOGGLE, {
            toggle: BOMB_LAUNCHER_TOGGLE,
            on: toggleIsOn(character, BOMB_LAUNCHER_TOGGLE, on),
            linked: false,
            effects: [{
                id: 'item:bomb-launcher:range-increment', kind: 'damage-alteration', alterationProperty: 'range-increment:bomb-launcher',
                source: { kind: 'item', name: 'Bomb Launcher', slug: 'bomb-launcher' }, needsRoll: false, rollAtoms: [],
            }],
        });
    }

    // Range effects the player switches on (weaponRange.ts reads the toggles): none has a rule that creates a row (AdjustStrike / ItemAlteration give no bonus), so
    // each row is built here and exists only while it can change something. The weapons are the ones in the inventory that have a range increment (own, fallback or thrown-N)
    const ownedRanged = (character.equipment ?? []).flatMap(e => getWeapons().filter(w => w.id === e.id && hasRangeIncrement(w)));
    const rangeRow = (toggle: string, id: string, property: string, name: string, slug: string, kind: 'feat' | 'item' | 'effect'): void => {
        if (groups.has(toggle)) return;
        groups.set(toggle, {
            toggle, on: toggleIsOn(character, toggle, on), linked: false,
            effects: [{ id, kind: 'damage-alteration', alterationProperty: property, source: { kind, name, slug }, needsRoll: false, rollAtoms: [] }],
        });
    };
    // (Aquatic Combat is no row of this panel: it is an effect of the library, rangeToggles.ts, and the weapons read it from the active effects)
    if (ownedRanged.length > 0 && hasFavorableWindsFeat(character)) rangeRow(FAVORABLE_WINDS_TOGGLE, 'feat:favorable-winds:range-increment', 'range-increment:favorable-winds', 'Favorable Winds', 'favorable-winds', 'feat');
    // Featherlight Fletching: one chosen ranged weapon, so one row per ranged weapon in the inventory (the player ticks the weapon it is on). The effect lasts 1 minute
    // after the activation even when the consumable is used up: a toggle already on keeps its row (and its effect) without the item
    const slugOfName = (n: string): string => n.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (hasFeatherlightFletching(character)) {
        for (const w of [...new Map(ownedRanged.map(x => [x.name, x])).values()]) {
            const atom = FEATHERLIGHT_FLETCHING_PREFIX + slugOfName(w.name);
            rangeRow(atom, `item:featherlight-fletching:${atom}`, `range-increment:featherlight:${w.name}`, 'Featherlight Fletching', 'featherlight-fletching', 'item');
        }
    }
    for (const atom of on) {
        if (!atom.startsWith(FEATHERLIGHT_FLETCHING_PREFIX) || groups.has(atom)) continue;
        const known = ownedRanged.find(w => FEATHERLIGHT_FLETCHING_PREFIX + slugOfName(w.name) === atom);
        rangeRow(atom, `item:featherlight-fletching:${atom}`, `range-increment:featherlight:${known?.name ?? atom.slice(FEATHERLIGHT_FLETCHING_PREFIX.length)}`, 'Featherlight Fletching', 'featherlight-fletching', 'item');
    }

    if (canEmbodyBattle(character)) {
        groups.set(BATTLE, { toggle: BATTLE, on: on.has(BATTLE), linked: false,
            effects: battleModifiers(character).map(({ selector, bonus }) => ({
                id: BATTLE + ':' + selector, kind: 'modifier', source: { kind: 'feat', name: 'Embodiment of Battle', slug: 'embodiment-of-battle' },
                value: bonus, selectors: [selector], bonusSelectors: [selector], bonusType: 'status', needsRoll: false, rollAtoms: [],
            })) });
    }
    const parry = swashbucklerParry(character, facts);
    for (const { toggle, name, bonus } of [...(parry?.options ?? []), ...livingFortification(character, facts)]) {
        groups.set(toggle, { toggle, on: on.has(toggle), linked: false, effects: [{
            id: `feat:${toggle}:ac`, kind: 'modifier', source: { kind: 'feat', name, slug: foundrySlug(name) },
            value: bonus, selectors: ['ac'], bonusSelectors: ['ac'], bonusType: 'circumstance', needsRoll: false, rollAtoms: [],
        }] });
    }
    // Free hands (Desert Rat, Dueling Parry, Laughing Shadow...): the number comes from the weapons and the shield held (handsFree.ts, never asked); what
    // the sheet cannot see is an object in hand, one fixed row that takes a free hand away. It exists only while the toggle can change something now
    if (!groups.has(HELD_OBJECT_TOGGLE) && (parry?.objectMatters || heldObjectCanChangeSomething(character, handsRules, toggleIsOn(character, HELD_OBJECT_TOGGLE, on)))) {
        groups.set(HELD_OBJECT_TOGGLE, { toggle: HELD_OBJECT_TOGGLE, on: toggleIsOn(character, HELD_OBJECT_TOGGLE, on), linked: false, effects: [] });
    }

    // Weapon Innovation under Overdrive: the extra damage may be fire. Its only readers in the data are the feature's own option and an AdjustModifier nobody reads
    // here, so the row is built by hand (classFeatureStrikes.ts changes the type of the Overdrive damage)
    if (offersOverdriveFire(character, on)) {
        groups.set(OVERDRIVE_FIRE_TOGGLE, { toggle: OVERDRIVE_FIRE_TOGGLE, on: toggleIsOn(character, OVERDRIVE_FIRE_TOGGLE, on), linked: false, effects: [] });
    }

    // Commander Dedication (Battlecry!): the banner gives a 30-foot aura for the tactics and no bonus, so no rule of the sheet builds its row; the aura is
    // continuous (auraDefaultOn.ts) and the row is its switch: off, the tactics that need the aura can't be used (tacticBannerAura.ts). A Commander,
    // second class included, already has the row of the class feature. With no such tactic in the folio the switch would change nothing: no row
    if (!groups.has('commanders-banner') && !hasClassFeatureOf(character, 'Commander') && hasAuraDefaultOn(character, 'commanders-banner')
        && getFolioTacticIds(character).some(id => needsBannerAura(getTacticById(id)?.description ?? ''))) {
        groups.set('commanders-banner', {
            toggle: 'commanders-banner', on: toggleIsOn(character, 'commanders-banner', on), linked: false,
            effects: [{
                id: 'feat:commander-dedication:banner-aura', kind: 'damage-alteration', alterationProperty: 'banner-tactics-aura',
                source: { kind: 'feat', name: 'Commander Dedication', slug: 'commander-dedication' }, needsRoll: false, rollAtoms: [],
            }],
        });
    }

    // No champion's aura (unconscious): the rows of the aura feats go too, their switch could not light it again
    if (!hasAura) groups.delete(CHAMPION_AURA_ATOM);
    if (groups.has(CROSSBOW_CRACK_SHOT_TOGGLE) && !heldCrossbows(character).length) groups.delete(CROSSBOW_CRACK_SHOT_TOGGLE);
    // The same for the banner stowed or lost: no row of the class feature or of its feats
    if (character.commanderTactics?.bannerPosition === 'gone') groups.delete('commanders-banner');

    // A suppressed defence is absent from the recalculated sheet. Keep the active switch available to restore it.
    if (getOracleCurseboundApplied(character) > 0 && getOracleCurseKey(character) === 'tempest') {
        const active = on.has(TEMPEST_METAL_TOGGLE);
        const protectedFromElectricity = [...(character.resistances ?? []), ...(character.immunities ?? [])]
            .some(e => e.origin === 'derived' && e.type.toLowerCase() === 'electricity');
        if (active || protectedFromElectricity) {
            groups.set(TEMPEST_METAL_TOGGLE, { toggle: TEMPEST_METAL_TOGGLE, on: active, linked: false, effects: [] });
        }
    }
    // Pennant of Victory is a brandish ability: out of hand its switch cannot light it. One already running stays, to be switched off
    const pennant = 'self:effect:pennant-of-victory';
    if (getBannerPosition(character) !== 'held' && !groups.get(pennant)?.on) groups.delete(pennant);

    // A spellshape of the «Spellshape» bar (Consecrate Spell) is armed there, for the next Cast: the panel has no second switch for it (lotto H3)
    for (const atom of [...groups.keys()]) if (atom.startsWith('spellshape:') && SPELLSHAPE_BAR_SLUGS.includes(atom.slice('spellshape:'.length))) groups.delete(atom);

    return { groups: [...groups.values()].sort((a, b) => Number(b.on) - Number(a.on) || a.toggle.localeCompare(b.toggle)), rollModifiers, unresolved, staticDegree, staticRollTwice, weaponDegree };
}

/** Toggles of the Exemplar ikon feats' transcendence actions (read by exemplarImmanence.ts: dice or penalty on the Strike of the ikon's weapon) */
const EXEMPLAR_IKON_ACTION_TOGGLES: Record<string, string> = { 'rejoin-in-flight': 'mated-birds-in-paired-flight', 'burn-out-of-time': 'eternity-incinerating-blaze', 'heaven-rains-an-ending': 'infinite-blades-celestial-arrow' };

/** Transcendence actions of weapon ikons (granted actions): [toggle, ikon id, action name] */
const EXEMPLAR_IKON_ACTION_BY_IKON: ReadonlyArray<readonly [string, string, string]> = [
    ['fracture-mountains', IKON.breaker, 'Fracture Mountains'],
    ['flowing-spirit-strike', IKON.blade, 'Flowing Spirit Strike'],
];

/** The selectors of a Strike attack roll that `degreeRollSelector` maps (`attack`, `strike-attack`, `ranged-attack`) */
const ATTACK_DEGREE_SELECTORS = new Set(['attack', 'strike-attack', 'ranged-attack']);

/**
 * A degree rule of a Strike with a d20 condition (`when.natural`) whose only other conditions are the weapon's own (`item:*`): it needs no
 * confirmation. Exemplar ikon rules (`item:tag:physical-ikon:*`) are left out: the ikon system offers them per Strike (getExemplarCritThreshold).
 */
function isWeaponDegreeRule(e: SituationalEffect): boolean {
    if (e.kind !== 'degree' || !e.degreeRecord || Object.keys(e.degreeRecord).length === 0 || !e.degreeWhen) return false;
    const selectors = (e.selectors ?? []).map(s => degreeRollSelector(s));
    if (selectors.length === 0 || !selectors.every((s): s is string => !!s && ATTACK_DEGREE_SELECTORS.has(s))) return false;
    const atoms = e.rollAtoms.filter(a => !/^check:/.test(a));
    return atoms.length > 0 && atoms.every(a => a.startsWith('item:') && !a.startsWith('item:tag:physical-ikon:'));
}

/** A predicate without its `check:*` atoms (the d20 conditions the roll reads), for the weapon-side evaluation of a degree rule */
function stripCheckAtoms(predicate: unknown): unknown {
    if (typeof predicate === 'string') return /^check:/.test(predicate) ? undefined : predicate;
    if (Array.isArray(predicate)) return predicate.map(stripCheckAtoms).filter(p => p !== undefined);
    if (predicate && typeof predicate === 'object') return Object.fromEntries(Object.entries(predicate).map(([k, v]) => [k, stripCheckAtoms(v)]));
    return predicate;
}

/**
 * The always-on degree rules of ONE weapon's Strike (Savage Critical on a legendary weapon, Piercing Critical on a legendary firearm or
 * crossbow, Keen Flair on a master one): the rules whose `item:*` conditions the weapon definitely meets. `selector` is `attack` or `ranged-attack`.
 */
export function weaponDegreeRulesFor(character: Character, weapon: PredicateWeapon, selector: 'attack' | 'ranged-attack'): DegreeAdjustmentRule[] {
    return collectSituationalEffects(character).weaponDegree
        .filter(e => modifierAppliesToRoll({ selectors: (e.selectors ?? []).map(s => degreeRollSelector(s)!) }, [selector]))
        .filter(e => evaluateWeaponPredicate(stripCheckAtoms(e.predicate), weapon) === 'pass')
        .map(e => ({ label: e.source.name, adjustments: e.degreeRecord!, ...(e.degreeWhen ? { when: e.degreeWhen } : {}) }));
}

/**
 * The degree adjustments that apply to a roll on their own (no tick): rules of an effect that is on or an item in use with no predicate
 * or one the sheet already settles (Silvertongue Mutagen on Diplomacy, Orchestral Brooch on Performance). `rollSelector` is the selector
 * the roll asks with (`skill-diplomacy`, `perception`, `fortitude`...).
 */
export function staticDegreeRulesFor(character: Character, rollSelector: string): DegreeAdjustmentRule[] {
    const { staticDegree, staticRollTwice } = collectSituationalEffects(character);
    // Fortune / misfortune of a generic attack roll also reaches the spell and impulse attacks (`rollTwiceSelectors`)
    const applies = (e: SituationalEffect) => modifierAppliesToRoll({ selectors: rollTwiceSelectors(e) }, [rollSelector]);
    return [
        ...staticDegree
            .filter(e => modifierAppliesToRoll({ selectors: (e.selectors ?? []).map(s => degreeRollSelector(s)!) }, [rollSelector]))
            .map(e => ({ label: e.source.name, adjustments: e.degreeRecord!, ...(e.degreeWhen ? { when: e.degreeWhen } : {}) })),
        // Fortune / misfortune that the roll carries on its own: no degree adjustment (`adjustments` empty), only the `rollTwice` the roll reads
        ...staticRollTwice.filter(applies).map(e => ({ label: e.source.name, adjustments: {}, rollTwice: e.rollTwice! })),
    ];
}

/** A `{item|flags…rulesSelections.<flag>}` the source's ChoiceSet has not answered in the rule's type or value (Draconic Resistance without a dragon). */
function hasUnmadeChoice(ar: ActiveRule): boolean {
    return (['type', 'value'] as const).some(k => {
        const raw = ar.rule[k];
        if (typeof raw !== 'string' || !raw.includes('{item|')) return false;
        const v = resolveSelectionRef(raw, ar.selections);
        return v === undefined || (typeof v === 'string' && v.includes('{'));
    });
}

/** Every string atom of a Foundry predicate (nested and/or/not included). */
/** The predicate asks something of the d20 result (`check:total:natural:1`, `check:total:delta`, `check:outcome:...`): the roll answers it, not the player. */
export function hasD20Condition(predicate: unknown): boolean {
    // `check:statistic:<skill>` names the roll, not its d20 result (expandStatisticRule): never a condition on the d20
    return predicateAtoms(predicate).some(a => /^(?:not:)?check:/.test(a) && !STATISTIC_ATOM.test(a)) && d20WhenOf(predicate) === null;
}

/**
 * The conditions on the roll itself that a predicate asks and the degree rule carries (`DegreeAdjustmentRule.when`, evaluated by the roll):
 * `check:roll:total:natural:N` / `check:total:natural:N` (Savage Critical, Piercing Critical, Keen Flair, Branched Tree of Pain: 19; Ageless
 * Patience: 1), `{ gte|gt|lte|lt: ['check:total:delta', N] }` (total − DC) and `check:outcome:<degree>`, all at the top level of the predicate.
 * undefined = no condition on the roll; null = one that is not supported (atoms inside or/not, other `check:*`): the rule stays a reminder.
 * Non-check atoms (toggles, `item:*`) are left to the caller.
 */
export function d20WhenOf(predicate: unknown): DegreeWhen | null | undefined {
    const all = predicateAtoms(predicate).filter(a => /^(?:not:)?check:/.test(a));
    if (all.length === 0) return undefined;
    const when: DegreeWhen = {};
    const items = Array.isArray(predicate) ? predicate : [predicate];
    let seen = 0;
    for (const item of items) {
        if (typeof item === 'string') {
            if (!/^check:/.test(item)) continue;
            seen++;
            const nat = item.match(/^check:(?:roll:)?total:natural:(\d+)$/);
            if (nat) { if (when.natural !== undefined && when.natural !== Number(nat[1])) return null; when.natural = Number(nat[1]); continue; }
            const out = item.match(/^check:outcome:([a-z-]+)$/);
            const key = out ? DEGREE_KEYS.find(k => k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`) === out[1]) : undefined;
            if (key) { if (when.outcome !== undefined && when.outcome !== key) return null; when.outcome = key; continue; }
            return null;
        }
        if (item && typeof item === 'object' && Object.keys(item).length === 1) {
            const [op, args] = Object.entries(item)[0];
            if (['gte', 'gt', 'lte', 'lt'].includes(op) && Array.isArray(args) && args.length === 2 && args[0] === 'check:total:delta' && typeof args[1] === 'number') {
                seen++;
                const n = args[1];
                if (op === 'gte' || op === 'gt') when.deltaGte = Math.max(when.deltaGte ?? -Infinity, op === 'gt' ? n + 1 : n);
                else when.deltaLte = Math.min(when.deltaLte ?? Infinity, op === 'lt' ? n - 1 : n);
                continue;
            }
        }
        if (predicateAtoms(item).some(a => /^(?:not:)?check:/.test(a))) return null;
    }
    // Every check atom of the predicate must have been read at the top level (not nested in or/not): the delta atom sits inside its comparison
    return seen === all.length && Object.keys(when).length > 0 ? when : null;
}

/** `check:outcome:success` next to a `success` adjustment says nothing the adjustment does not: the redundant `outcome` is dropped from `when` (undefined when nothing is left). */
export function simplifyWhen(when: DegreeWhen, record: DegreeAdjustmentRecord | undefined): DegreeWhen | undefined {
    const keys = Object.keys(record ?? {});
    const { outcome, ...rest } = when;
    const redundant = outcome !== undefined && keys.length === 1 && keys[0] === outcome;
    const out: DegreeWhen = redundant ? rest : when;
    return Object.keys(out).length === 0 ? undefined : out;
}

function predicateAtoms(predicate: unknown, out: string[] = []): string[] {
    if (typeof predicate === 'string') out.push(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => predicateAtoms(p, out));
    else if (predicate && typeof predicate === 'object') Object.values(predicate).forEach(p => predicateAtoms(p, out));
    return out;
}

function toggleIsOn(character: Character, toggle: string, on: Set<string>): boolean {
    const cond = toggle.match(/^self:condition:([a-z-]+)$/);
    if (cond) return buildSheetFacts(character).conditions.has(cond[1]);
    return on.has(toggle);
}

/** `{item|flags.system.rulesSelections.<flag>}` inside a roll atom: the option the player picked (Spellmaster's Resilience: the tradition) */
export function resolveAtomChoices(atom: string, selections: Record<string, unknown>): string {
    return atom.replace(/\{item\|flags\.(?:pf2e|system)\.rulesSelections\.[\w.-]+\}/g, ref => {
        const v = resolveSelectionRef(ref, selections);
        return typeof v === 'string' && v && !v.includes('{') ? v : ref;
    });
}

/** The predicate with `{item|flags...rulesSelections...}` references replaced by the player's picks (resolveAtomChoices). */
function resolvePredicateChoices(predicate: unknown, selections: Record<string, unknown>): unknown {
    if (typeof predicate === 'string') return resolveAtomChoices(predicate, selections);
    if (Array.isArray(predicate)) return predicate.map(p => resolvePredicateChoices(p, selections));
    if (predicate && typeof predicate === 'object') return Object.fromEntries(Object.entries(predicate).map(([k, v]) => [k, resolvePredicateChoices(v, selections)]));
    return predicate;
}

/**
 * The predicate without what the feat's own box has settled: an alternative on another option drops out (with everything it asked), the
 * picked option holds and is not listed again. Nothing else is decided here.
 */
function withoutPickedChoices(predicate: unknown, facts: SheetFacts): unknown {
    const simplify = (node: unknown): unknown => {
        if (typeof node === 'string') {
            const sep = node.lastIndexOf(':');
            const option = sep > 0 ? node.slice(0, sep) : '';
            const picked = facts.featChoiceOptions?.has(option) ? facts.choiceOptions[option] : undefined;
            return picked ? picked === node.slice(sep + 1) : node;
        }
        if (Array.isArray(node)) {
            const parts = node.map(simplify);
            return parts.includes(false) ? false : parts.filter(part => part !== true);
        }
        if (!node || typeof node !== 'object') return node;
        const p = node as Record<string, unknown>;
        if ('and' in p) {
            const inner = simplify(p.and);
            return typeof inner === 'boolean' ? inner : Array.isArray(inner) && inner.length === 0 ? true : { and: inner };
        }
        if ('or' in p && Array.isArray(p.or)) {
            const parts = p.or.map(simplify);
            if (parts.some(part => part === true || (Array.isArray(part) && part.length === 0))) return true;
            const open = parts.filter(part => part !== false);
            return open.length === 0 ? false : { or: open };
        }
        if ('not' in p) {
            const inner = simplify(p.not);
            return typeof inner === 'boolean' ? !inner : { not: inner };
        }
        return node;
    };
    if (!facts.featChoiceOptions?.size) return predicate;
    const out = simplify(predicate);
    return typeof out === 'boolean' ? [] : out;
}

/**
 * The predicate a weapon card evaluates, with the atoms the SHEET already decides settled (`feat:flying-blade` the character has or not): the weapon filter only
 * reads `item:*` atoms, and an `or` of alternatives (the finishers: `item:melee` OR Flying Blade + thrown + first increment) would stay open for a character
 * without the feat. A settled atom becomes the empty `and` (holds) or the empty `or` (never holds); the atoms the sheet leaves open stay.
 */
export function settleSheetAtoms(predicate: unknown, facts: SheetFacts): unknown {
    if (typeof predicate === 'string') {
        if (predicate.startsWith('item:')) return predicate;
        const outcome = evaluateSheetPredicate(predicate, { ...facts, needed: new Set() });
        return outcome === 'pass' ? { and: [] } : outcome === 'fail' ? { or: [] } : predicate;
    }
    if (Array.isArray(predicate)) return predicate.map(p => settleSheetAtoms(p, facts));
    if (predicate && typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        const keys = Object.keys(p);
        if (keys.length === 1 && (keys[0] === 'and' || keys[0] === 'or' || keys[0] === 'not' || keys[0] === 'nor')) {
            const v = p[keys[0]];
            return { [keys[0]]: Array.isArray(v) ? v.map(x => settleSheetAtoms(x, facts)) : settleSheetAtoms(v, facts) };
        }
    }
    return predicate;
}

// ---------------------------------------------------------------------------
// Optional per-roll modifiers
// ---------------------------------------------------------------------------

/** A note that holds for some outcomes of a roll, in both languages (hand-written text: the Foundry `Note` texts are language keys with no text in the data) */
export interface OutcomeNote {
    outcomes: DegreeKey[];
    /** Outcomes where the player can CHOOSE this note's effect instead of the outcome's own (a finisher that succeeds can apply its failure effect instead: PC2) */
    insteadOn?: DegreeKey[];
    /** The source named after the text, when it is not the tick that carries it (Certain Stratagem's note rides on the Devise a Stratagem tick) */
    source?: string;
    sourceIt?: string;
    text: string;
    textIt: string;
}

export interface OptionalRollModifier {
    id: string;
    name: string;
    bonus: number;
    /** An ability substitution also replaces the typed modifiers already counted on the attack. */
    replacementAttackBonuses?: import('./optionalRollStore').ExistingBonuses;
    replacementSkillBonuses?: import('./optionalRollStore').ExistingBonuses;
    /** Replace the Reflex ability and its item pool together. ABP save potency stays outside the new pool. */
    reflexReplacement?: { remove: number; keepItem: number };
    /** PC2 103, 108: the displayed bonus includes the investigation bonus this tick increases. */
    leadBonus?: number;
    /** Extra damage dice (`1d6`) instead of a number; `bonus` is 0 */
    dice?: string;
    /** Extra dice of the weapon itself change size on a fatal critical hit. */
    weaponDie?: boolean;
    /** One checkbox and one expenditure, with separate damage rolls for the spell's types. */
    spellDamage?: { formula: string; damageType: string }[];
    /** All ticks of the same expenditure disappear from the open weapon window together. */
    spends?: 'spellstrike' | 'eldritch-shot';
    bonusType: string;
    /** Our bonus selectors it applies to ('perception', 'skill-athletics', 'all-saves'…) */
    selectors: string[];
    /**
     * A conditional buff «to attack rolls» (`attack`, no weapon traits): besides the Strikes its `selectors` answer to, it also applies to spell attack and impulse attack rolls
     * (Player Core: they are all attack rolls), like the same buff without a condition. A flag, not more selectors: the panel row keeps the one name the player chose in the buff form.
     */
    everyAttackRoll?: boolean;
    /** Foundry roll-context atoms the player confirms ("visual", "action:climb"…) */
    conditions: string[];
    /** How `conditions` combine («A o B» / «A e B», lotto R6); absent for one condition or a mix */
    conditionsJoin?: RollAtomsJoin;
    source: string;
    /** Foundry `critical`: true = only on a critical hit (added after the doubling), false = only when the hit is not critical */
    critical?: boolean;
    /** Multiple attack penalty the Strike takes on its second attack while this is ticked (Flurry: 3, agile 2; the third doubles it) */
    mapPenalty?: number;
    /** Italian text of `source` when it is composed (Spellstrike with the spell name) */
    sourceIt?: string;
    /** Damage dice that a critical hit does NOT double (added after the doubling, or plainly on a normal hit): save spells in a Spellstrike */
    undoubled?: boolean;
    /**
     * Degree-of-success reminder instead of a number (Savage Critical: a success becomes a critical success); the player applies it to the result.
     * Which of the two note fields: `degreeNote` when the note is the ONLY content of the tick (no dice, no number: Culvert's Collapse, Blazing Talon
     * Surge, Bloody Debilitation: persistent damage reminders); `reminderText` when the note ACCOMPANIES a value the tick adds (Tiger Slash: extra dice + bleed note).
     */
    degreeNote?: string;
    degreeNoteIt?: string;
    /** AdjustDegreeOfSuccess of a saving throw, skill or Perception check (Emotionless, Sure Feet...): the adjustment the roll applies to its outcome when this tick is armed (`degreeNote` is its text) */
    degreeRule?: DegreeAdjustmentRecord;
    /** Condition on the natural d20 of `degreeRule` (Savage Critical: 19): the roll's outcome applies the rule only then */
    degreeWhen?: DegreeWhen;
    /** The Strike missed: the damage roll is only these `dice`, with the total halved (Certain Stratagem, Confident Finisher) */
    halfOnMiss?: boolean;
    /** Requires this source's note on the attack, or on its armed attack modifier when using a physical d20. */
    requiresAttackNote?: boolean;
    /** The Strike failed: the damage roll is only these `dice`, whole (Precise Finisher: the full Precise Strike damage instead of half); read like `halfOnMiss`, never halved */
    fullOnMiss?: boolean;
    /** With `halfOnMiss` / `fullOnMiss`: the effect is «on a failure», not «on a miss», so it gives nothing on a critical failure (finisher trait: Confident and Precise Finisher) */
    onFailureOnly?: boolean;
    /**Italian text of `name` for the roll label, when `name` is an internal key that carries English prose (Brutal Finish); the key stays `name` */
    nameIt?: string;
    /** Brutal Finish: the `dice` are extra damage dice on a hit; on a Strike KNOWN to have failed (typed AC) the damage roll is only these `dice`, whole (the failure effect), no weapon damage */
    failureDice?: boolean;
    /**
     * A note of the roll's outcome (Retreating Finisher: «Failure: you Step as a free action»): the tick is armed on the attack roll and the roll carries the notes
     * (`CheckRollDegree.notes`); the dice window shows those of the outcome the typed AC gives, or all of them as «if you fail: …» while there is no outcome.
     * Never changes the roll's number.
     */
    outcomeNotes?: OutcomeNote[];
    /** Damage type of a flat damage modifier that is a separate component (Smithing Weapons: +1 fire) */
    damageType?: string;
    /** Damage type of the extra `dice`, shown on the tick only (Red Mantis: +2d6 bleed); the roll itself is unchanged */
    diceType?: string;
    /** i18n key of a short reminder shown under the tick only while it is armed (Enchanting Shot: critical hit = Stunned 1); never changes the roll */
    reminderKey?: string;
    /** Same as `reminderKey` for a text with a computed value (Tiger Slash: persistent bleed 1d4+Str on a critical hit), English / Italian; never changes the roll. Use it when the tick also carries a value (dice / bonus); a tick that is only a note uses `degreeNote` */
    reminderText?: string;
    reminderTextIt?: string;
    /** Rule predicate with `item:*` atoms: a weapon card keeps the modifier only if the weapon can satisfy it (weaponPredicateFilter.ts) */
    weaponPredicate?: unknown;
    /** Explicit pack filter, including free labels which cannot be expressed as Foundry predicates. */
    weaponTraits?: string[];
    /** A roll that also asks for one of these selectors never takes the modifier (Deafened's auditory skill tick: not on an initiative rolled with a skill) */
    excludeSelectors?: string[];
    /** Ids of ticks that cannot be armed together with this one: arming it switches them off (Deafened on Perception: "hearing only" vs "sound plus other senses") */
    exclusiveWith?: string[];
    /** Ticks of one group are alternatives (arming one switches the others off), without naming ids: the first hit of the round against the prey deals ONE hunter's edge precision die, whoever grants it (HUNTERS_EDGE_PRECISION_GROUP) */
    exclusiveGroup?: string;
    /** A weapon tick armed by the first attack roll of its weapon in a dice window (Backswing under Follow-Up Assault, which always follows a missed Strike); armed once, so the player can switch it off (weaponTraitTicks.autoArmOnAttack) */
    armOnAttack?: boolean;
    /** With `armOnAttack`: the text asks only for damage, so the dice also go with the damage of a missed Strike, whole (StrikeTraitToggle.onAnyDamage: Duchy Defender) */
    onAnyDamage?: boolean;
    /**
     * One tick for several rolls of the SAME cast (Sorcerous Potency on Heal: healing and damage to the undead): each listed selector
     * takes the modifier once, and it is consumed only when all of them were rolled (or the cast ends: `finishCastModifiers`).
     */
    sharedAcross?: string[];
    /** Damage belongs to one attack, even on a miss. Only next-eligible follows a change of weapon. */
    singleStrike?: 'window' | 'next-eligible' | 'this-weapon';
    /** Only when the rule sets a turn deadline. A once-per-round trigger alone does not. */
    expiresAtTurnEnd?: boolean;
    /** Disarm unused declarations at the start of the next turn, also on encounter end or rest. */
    untilTurnStart?: boolean;
    /** The weapon's damage die for the Strike's damage roll while this tick is armed (Dual-Handed Assault): one step up (`step`) or set to a size (`size`, the weapon's two-hand die) — `applyDieChange`, optionalRollStore.ts */
    dieChange?: { step?: 1; size?: string };
    /** While this tick is armed the Strike's damage is of this type (Dazing Blow: «bludgeoning damage»): the damage roll's label and type (optionalRollStore.ts `armedDamageType`) */
    setsDamageType?: string;
    /** While this tick is armed these extra dice of the Strike are left out: its own `dice` take their place (Conductive Weapon: 1d12 instead of the shock rune's 1d6) */
    replacesDice?: { dice: string; damageType: string };
    /**
     * A tick for one action whose rolls take different numbers (Deadly Aim: −2 on the attack roll, +4/+6/+8 on the damage roll): the value for a roll
     * that asks for one of these selectors; `bonus` is the value for every other roll the tick answers to (optionalRollStore.optionalBonusFor).
     */
    bonusBySelector?: Record<string, number>;
    /**
     * The bonus depends on the cast it was ticked for (Sorcerous Potency: the spell's rank): it ends with that cast
     * (`finishCastModifiers`: window closed or another spell opened) even if no roll used it, so it never carries over to the next spell.
     */
    castBound?: boolean;
    /** The effect of a single roll that this tick belongs to (the effect instance): the roll that consumes the tick switches the effect off (spentEffects.ts) */
    endsEffect?: string;
    /** The library effect (instance) that gives this tick: with the effect switched off, an armed tick goes away too (spentEffects.ts) */
    fromEffect?: string;
    /**
     * Fortune (`higher`) / misfortune (`lower`) from a RollTwice rule: while armed, the roll throws two d20 and keeps the higher / lower one; a fortune
     * and a misfortune tick on the same roll cancel each other out and two of the same kind count once (rollTwice.ts, Player Core). `degreeNote` is its text.
     */
    rollTwice?: RollTwiceKeep;
    /**
     * The value of this modifier reads the weapon of the Strike (`@weapon.system.damage.dice`, Fang Sharpener): `bonus` is 0 until the weapon card
     * works it out (weaponOptionalModifiers.ts). Only listed for a Strike (`listOptionalRollModifiers(character, { forStrike: true })`): any other roll
     * never sees it, so it never applies blind.
     */
    weaponFormula?: string;
    /** Rule `slug` (the AdjustModifier multiply of the same source points at it), persistent flag and owner item of a `weaponFormula` modifier: see SituationalEffect */
    weaponRuleSlug?: string;
    persistent?: boolean;
    ownerItemId?: string;
    /** Range penalty rule this tick brings when armed on a ranged attack (Triangulate: no penalty at the 2nd increment, the later ones one less): read by the weapon window, see weaponRange.ts `combineRangeRules` */
    rangeRule?: { ignoreUpTo?: number; plus?: number; step?: number };
    /** Persistent damage dice of a weapon's own rule (Drake Rifle `1d4`): joined with the flat persistent part of the same weapon into ONE reminder (weaponOptionalModifiers.ts) */
    persistentDice?: string;
    /** The damage is not the Strike's (Funeral Flames: dealt by Dismissing the spell after a hit): a critical hit never multiplies it */
    notFromStrike?: boolean;
    /**
     * The persistent damage of a Strike as a roll of its own (lotto F1; weaponOptionalModifiers.ts `mergePersistentReminders`): the formula of each button of the Strike's
     * «Persistent damage» («1d4+2»; on a critical hit it is rolled once and the total multiplied ×2 / ×3 as for the Strike's damage (`multiplies`); a piece «only on a critical hit» is rolled as written),
     * never part of the damage roll's total. A modifier with it is no tick: the card and the dice window show it as buttons (PersistentStrikeButtons).
     */
    persistentRoll?: { base: string; multiplies: boolean; damageType: string; criticalOnly: boolean; nonCriticalOnly: boolean;
        trigger?: import('../data/spellPersistentFromText').PersistentTrigger;
        /** Splash damage (lotto H7), a roll of its own like the persistent one: it is never multiplied on a critical hit (Player Core, «Splash Trait»: «You don't multiply splash damage on a critical hit»); `criticalOnly` is a splash that replaces the extra damage of a critical hit (Tidal Crossbow) */
        splash?: boolean;
        /** Damage the animal companion deals when your Strike hits (bear, shark, drake Support, companionSupport.ts): not persistent, not the Strike's damage, never multiplied */
        fromCompanion?: boolean;
        /** What the player checks before rolling it, as written text (the companion's reach), not a roll atom */
        requirement?: { en: string; it: string } };
    /** A piece of splash damage of a weapon's own rule (`category: 'splash'` dice, `damageCategory: 'splash'` flat): `splashDice` or `bonus`; weaponOptionalModifiers.ts `mergeSplashRolls` joins the pieces of one source into the «Splash damage» roll */
    splash?: boolean;
    splashDice?: string;
}

/**
 * Bonus selector (the one the roll asks with) that a Foundry AdjustDegreeOfSuccess selector stands for, for the rolls that show an outcome
 * against a typed DC: saving throws (`saving-throw` = every save), Perception, skills (`athletics`, `skill-check` = every skill, Lore).
 * `all` / `check` (Warren Navigator, Grandmother Spider: any check) is `check`: every roll that shows an outcome against a typed DC except attacks
 * (a Strike card would list the tick on every weapon: attacks keep their own selectors). null when the roll has no such outcome yet (spell and
 * impulse attacks, initiative, recovery checks, choices not made...): the rule stays a reminder.
 */
export function degreeRollSelector(selector: string | undefined): string | null {
    if (!selector) return null;
    if (selector === 'all' || selector === 'check') return 'check';
    if (selector === 'saving-throw') return 'all-saves';
    if (selector === 'fortitude' || selector === 'reflex' || selector === 'will') return selector;
    // `skill-check` is every skill (selectorMatches reads it as `skill-*`); the Foundry mapping covers named skills and Lore, Perception
    const mapped = selector === 'skill-check' ? 'skill-*' : mapEquipmentSelector(selector);
    // Strike attack rolls (`attack`, `attack-roll`, `strike-attack-roll`, `ranged-attack-roll`): the weapon attack shows its outcome against a typed AC (L-K16-3b-3). Spell and impulse attacks have no such rule
    if (mapped === 'attack' || mapped === 'strike-attack' || mapped === 'ranged-attack') return mapped;
    return mapped === 'perception' || mapped === 'lore-skill-check' || mapped?.startsWith('skill-') ? mapped : null;
}

/** AdjustDegreeOfSuccess that changes the outcome of a saving throw, a skill check or a Perception check: offered as a tick on that roll (degreeOfSuccess.ts), not as a reminder */
function isDegreeRollEffect(e: SituationalEffect): boolean {
    return e.kind === 'degree' && !!e.degreeRecord && Object.keys(e.degreeRecord).length > 0 && (e.selectors ?? []).length > 0 && (e.selectors ?? []).every(s => degreeRollSelector(s));
}

/** Does the modifier apply to a roll that asks for these bonus selectors? (its own selectors match and no excluded one is asked) */
export function modifierAppliesToRoll(m: Pick<OptionalRollModifier, 'selectors' | 'excludeSelectors' | 'everyAttackRoll'>, bonusSelectors: string[]): boolean {
    const matches = m.selectors.some(s => bonusSelectors.some(b => selectorMatches(s, b)))
        || (!!m.everyAttackRoll && bonusSelectors.some(b => b === 'spell-attack' || b === 'impulse-attack'));
    return matches && !(m.excludeSelectors ?? []).some(x => bonusSelectors.includes(x));
}

/** Strike damage selectors of class-feature rules, as read in `effect.selectors` (raw Foundry or mapped dice selectors). */
const CLASS_STRIKE_SELECTORS = new Set(['strike-damage', 'damage', 'weapon-damage', 'melee-strike-damage', 'melee-damage']);

function selectorMatches(selector: string, bonusSelector: string): boolean {
    return selector === bonusSelector
        || (selector === 'all-saves' && ['fortitude', 'reflex', 'will'].includes(bonusSelector))
        || (selector === 'skill-*' && bonusSelector.startsWith('skill-'))
        // Every skill check / Lore skills only (skill rolls ask with `skill-<slug>`, Lore slugs end in "-lore")
        || (selector === 'skill-check' && bonusSelector.startsWith('skill-'))
        // Any check against a typed DC (Warren Navigator): saves, Perception and every skill; Strike attacks have their own selectors
        || (selector === 'check' && (['fortitude', 'reflex', 'will', 'perception'].includes(bonusSelector) || bonusSelector.startsWith('skill-')))
        || (selector === 'lore-skill-check' && /^skill-.+-lore$/.test(bonusSelector))
        // A ranged Strike also gets the plain attack modifiers
        || (selector === 'attack' && bonusSelector === 'ranged-attack')
        // Strike-only attack modifiers (Foundry `strike-attack-roll`) answer to the weapon attack roll, melee or ranged;
        // spell attacks and impulses ask for `spell-attack` / `impulse-attack` and never match
        || (selector === 'strike-attack' && (bonusSelector === 'attack' || bonusSelector === 'ranged-attack'))
        // Generic damage modifiers apply to ranged Strikes too; melee-damage ones do not
        || (selector === 'damage' && bonusSelector === 'ranged-damage')
        // Melee-only extra damage dice apply to the plain damage roll of a melee weapon
        || (selector === 'melee-damage' && bonusSelector === 'damage')
}

/**
 * Deafened (condition data: -2 status to Perception for initiative and to skill checks with the auditory trait; both rules
 * carry a predicate): on an initiative rolled with Perception the penalty always holds and getInitiativeCheck applies it; here only the
 * ticks the player confirms (skill checks that are auditory, Perception checks that involve sound). They stack by type with the other
 * status penalties in the roll (stackOptionalBonus).
 */
export function getDeafenedRollModifiers(character: Character): OptionalRollModifier[] {
    if (!getEffectiveConditions(character).some(c => getConditionSlug(c.id) === 'deafened')) return [];
    const base = { name: 'Deafened', bonus: -2, bonusType: 'status', source: 'Deafened', sourceIt: 'Assordato' };
    const degreeRecord: DegreeAdjustmentRecord = { all: 'to-critical-failure' };
    const degreeTick: OptionalRollModifier = {
        id: 'condition:deafened:auditory-degree', name: 'Deafened', bonus: 0, bonusType: 'untyped', selectors: ['perception'], excludeSelectors: ['initiative'],
        conditions: ['deafened:hearing-only'], source: 'Deafened', sourceIt: 'Assordato', degreeRule: degreeRecord,
        degreeNote: describeDegreeAdjustments(degreeRecord, 'en'), degreeNoteIt: describeDegreeAdjustments(degreeRecord, 'it'),
        exclusiveWith: ['condition:deafened:sound-other-senses'],
    };
    // The same Perception checks when the sound is only part of the information (other senses help): no automatic failure, only the -2 status penalty.
    // Mutually exclusive with the "hearing only" tick above: a check is one or the other
    const soundAndSensesTick: OptionalRollModifier = {
        ...base, id: 'condition:deafened:sound-other-senses', selectors: ['perception'], excludeSelectors: ['initiative'],
        conditions: ['deafened:sound-other-senses'], exclusiveWith: ['condition:deafened:auditory-degree'],
    };
    return [
        // Skill checks only: an initiative rolled with a skill (selectors `initiative` + `skill-x`) never takes it
        { ...base, id: 'condition:deafened:auditory', selectors: ['skill-*'], excludeSelectors: ['initiative'], conditions: ['item:trait:auditory'] },
        // Perception checks with the auditory trait: any result becomes a critical failure (condition rule `all -> to-critical-failure`, predicate item:trait:auditory).
        // A tick the player confirms, like the -2: the roll shows "Critical failure (Deafened)" against the typed DC; no DC on an initiative
        degreeTick,
        // Perception checks that involve sound but also rely on other senses: -2 status (condition text), no automatic failure
        soundAndSensesTick,
    ];
}

/**
 * Every optional roll modifier of the character: FlatModifiers that have no toggle (Eyes of the Cat)
 * and ones whose toggle is on, that still depend on the target or the roll.
 */
export function listOptionalRollModifiers(storedCharacter: Character, opts: { forStrike?: boolean } = {}): OptionalRollModifier[] {
    // The conditional bonuses of the defensive DCs (Root Boots vs Shove...) are not shown to the player (the GM sees the DCs): a tick here would do nothing
    // The persistent dice of a Strike only exist for a Strike (forStrike: the «Persistent damage» buttons of its card): any other list never carries them (lotto F1)
    // Pack effects restricted to weapon traits also need a Strike to check the weapon.
    return listAllOptionalRollModifiers(storedCharacter, opts).filter(m =>
        !m.selectors.every(s => DEFENSE_DC_SELECTORS.includes(s))
        && (opts.forStrike || !(m.weaponTraits?.length || (m.persistent && m.persistentDice) || m.splash)));
}

/** Kinds of source whose Italian name is not found by the name alone: the modifier carries it, read from the table of its kind */
const NAMED_BY_KIND = new Set(['ancestry', 'heritage', 'background', 'item']);
function italianSourceFields(source: { kind: string; name: string }): { sourceIt?: string; nameIt?: string } {
    // An effect received from an ally carries its own Italian name: a feat with the same English name may read differently
    if (!NAMED_BY_KIND.has(source.kind) && !(source.kind === 'effect' && allyRulesEffectNameIt(source.name))) return {};
    const italian = localizeSourceByKind(source.kind, source.name, 'it');
    return italian !== source.name ? { sourceIt: italian, nameIt: italian } : {};
}

function listAllOptionalRollModifiers(storedCharacter: Character, opts: { forStrike?: boolean } = {}): OptionalRollModifier[] {
    const character = withoutIgnoredFeats(storedCharacter);
    const { groups, rollModifiers } = collectSituationalEffects(character);
    // A rule behind two switches is listed under both rows: it is offered only when it holds (awaitsToggle)
    const effects = [...rollModifiers, ...groups.filter(g => g.on).flatMap(g => g.effects.filter(e => !e.awaitsToggle))];
    const seen = new Set<string>();
    const out: OptionalRollModifier[] = [];
    out.push(...oraclePsychicRolls(character));
    const reflex = armorReflex(character);
    if (reflex.bulwark && !reflex.mighty && reflex.dex !== reflex.bulwarkValue) {
        const nameIt = traitNameIt('bulwark');
        out.push({
            id: 'armor:bulwark', name: 'Bulwark', source: 'Bulwark', nameIt, sourceIt: nameIt,
            selectors: ['reflex'], conditions: ['damaging-effect'], bonusType: 'untyped',
            bonus: reflex.bulwarkValue - reflex.dex, exclusiveGroup: 'reflex-armor',
        });
    }
    for (const e of effects) {
        // The intensified lantern replaces both +1 options. Keep the aura switch
        // available even while the check only offers the higher status bonus.
        if (e.source.slug === 'initiate-benefit-lantern' && effects.some(other =>
            other.source.slug === 'intensify-vulnerability' && other.value === 2
            && other.rollAtoms.includes('implement:lantern:equipped'))) continue;
        // Class-feature Strike damage is offered per weapon (classFeatureStrikes.ts)
        if (e.source.kind === 'classFeature' && (e.selectors || []).some(s => CLASS_STRIKE_SELECTORS.has(s))) continue;
        // Exemplar ikon feats (item:tag:physical-ikon:<ikon>) name the ikon's weapon: offered per Strike by exemplarImmanence.ts
        if (e.rollAtoms.some(a => a.replace(/^not:/, '').startsWith('item:tag:physical-ikon:'))) continue;
        // Dice of the weapon's own die: only a Strike knows the die. Those that exist only on a critical hit (Brutal Critical, Sacred Weapon, Fatal Bullet) are offered
        // there (weaponOptionalModifiers.ts puts the die in); the others are left out here
        if (e.dice?.includes('d(arma)') && !(opts.forStrike && e.critical === true && !CRITICAL_WEAPON_DIE_READ_ELSEWHERE.has(String(e.source.slug)))) continue;
        // Degree adjustment of a save / skill / Perception check (Emotionless: success -> one degree better vs fear/emotion; Sure Feet on Athletics): a tick on that roll
        if (isDegreeRollEffect(e)) {
            // A rule already applied by the roll on its own (staticDegree) is no tick
            if (e.autoApplied) continue;
            if (seen.has(e.id)) continue;
            seen.add(e.id);
            const record = e.degreeRecord!;
            const selectors = (e.selectors ?? []).map(s => degreeRollSelector(s)!);
            // Skill / Perception ticks never apply to an initiative rolled with that skill (no DC there: the tick would be spent for nothing)
            const excludeSelectors = selectors.some(s => !['fortitude', 'reflex', 'will', 'all-saves'].includes(s)) ? ['initiative'] : undefined;
            // The conditions on the roll itself (`check:*`) are read from the roll, not confirmed: they are no "only if" for the player. An `item:*` predicate lets a weapon card keep or drop the tick (Final Shot: firearms only)
            const conditions = e.rollAtoms.filter(a => !/^check:/.test(a));
            if (e.source.kind === 'classFeature' && e.source.slug === 'guardian-mastery') {
                if (!reflex.armor) continue;
                const abp = character.variantRules?.automaticBonusProgression;
                const bonus = reflex.armor.acBonus + (abp ? 0 : getACItemBonus(character)) + (reflex.bulwark ? 1 : 0);
                const save = getSaveItemBonus(character);
                const other = getBuffBonus(character.buffs?.filter(b => b.type === 'item' && b.bonus > 0), 'reflex');
                // calculateSavingThrow already included the higher of Resilient (or ABP) and item buffs.
                const remove = reflex.included + Math.max(save, other) - (abp ? save : 0);
                const keepItem = Math.max(abp ? 0 : save, other);
                const net = Math.max(bonus, keepItem) - remove;
                const delta = net ? `${net > 0 ? '+' : ''}${net} · ` : '';
                out.push({
                    id: e.id, name: e.source.name, source: e.source.name, selectors, conditions,
                    bonus, bonusType: 'item', reflexReplacement: { remove, keepItem }, exclusiveGroup: 'reflex-armor', degreeRule: record,
                    degreeNote: delta + describeDegreeAdjustments(record, 'en'),
                    degreeNoteIt: delta + describeDegreeAdjustments(record, 'it'),
                });
                continue;
            }
            const note = e.degreeWhen?.natural !== undefined ? ` (d20 ${e.degreeWhen.natural})` : '';
            out.push({ id: e.id, name: e.source.name, bonus: 0, bonusType: 'untyped', selectors, conditions, ...(e.source.kind === 'ancestry' && e.rollAtomsJoin && conditions.length === e.rollAtoms.length ? { conditionsJoin: e.rollAtomsJoin } : {}), source: e.source.name, ...italianSourceFields(e.source), degreeRule: record, ...(e.degreeWhen ? { degreeWhen: e.degreeWhen } : {}), degreeNote: describeDegreeAdjustments(record, 'en') + note, degreeNoteIt: describeDegreeAdjustments(record, 'it') + note, ...(excludeSelectors ? { excludeSelectors } : {}), ...(e.predicate !== undefined ? { weaponPredicate: e.predicate } : {}) });
            continue;
        }
        // Fortune / misfortune (RollTwice): a tick that makes the roll throw two d20 and keep the higher / lower one (rollTwice.ts)
        if (e.kind === 'roll-twice' && e.rollTwice) {
            if (seen.has(e.id)) continue;
            seen.add(e.id);
            const selectors = rollTwiceSelectors(e);
            if (selectors.length === 0) continue;
            // Saves are rolled with `all-saves`-style selectors and have no initiative; the d20 of a skill / Perception tick never replaces an initiative's
            const excludeSelectors = selectors.some(s => !['fortitude', 'reflex', 'will', 'all-saves'].includes(s)) ? ['initiative'] : undefined;
            out.push({ id: e.id, name: e.source.name, bonus: 0, bonusType: 'untyped', selectors, conditions: e.rollAtoms.filter(a => !/^check:/.test(a)), ...(e.rollAtomsJoin ? { conditionsJoin: e.rollAtomsJoin } : {}), source: e.source.name, ...italianSourceFields(e.source), rollTwice: e.rollTwice, ...(e.endsEffect ? { endsEffect: e.endsEffect } : {}), ...(e.fromEffect ? { fromEffect: e.fromEffect } : {}), degreeNote: rollTwiceNote(e.rollTwice, 'en'), degreeNoteIt: rollTwiceNote(e.rollTwice, 'it'), ...(ROLL_TWICE_REMINDERS[e.source.slug ?? ''] ? { reminderKey: ROLL_TWICE_REMINDERS[e.source.slug ?? ''] } : {}), ...(excludeSelectors ? { excludeSelectors } : {}), ...(e.predicate !== undefined ? { weaponPredicate: e.predicate } : ROLL_TWICE_WEAPON_PREDICATES[e.source.slug ?? ''] ? { weaponPredicate: ROLL_TWICE_WEAPON_PREDICATES[e.source.slug ?? ''] } : {}) });
            continue;
        }
        // Only the five Enlarge feats already include this bonus in the Strike.
        const enlarge = e.source.kind === 'feat' && ENLARGE_FEATS.has(e.source.slug ?? '') && e.selectors?.includes('melee-strike-damage');
        const meleeStrikeOnly = e.kind === 'modifier' && e.source.kind !== 'item' && !enlarge && !!e.bonusSelectors?.length && e.bonusSelectors.every(s => s === 'melee-damage');
        // `@weapon.*` formula: only a Strike knows the weapon (weaponOptionalModifiers.ts works the number out); any other roll never gets it
        if (e.weaponFormula && !opts.forStrike) continue;
        // Persistent dice with no condition left (Pierce the Eye with its switch on): never part of the damage total, so the Strike's button is their only place
        const persistentDiceOfStrike = !!opts.forStrike && e.kind === 'damage-dice' && !!e.persistent && !!e.dice;
        if ((e.kind !== 'modifier' && e.kind !== 'damage-dice') || !(e.needsRoll || meleeStrikeOnly || e.weaponFormula || persistentDiceOfStrike) || !(e.value || e.weaponFormula || persistentDiceOfStrike) || seen.has(e.id) || !e.bonusSelectors?.length) continue;
        seen.add(e.id);
        // A modifier of a single roll: the roll that consumes its tick ends the effect. «Attack roll» is every attack roll, spells and impulses included (where the
        // modifier was a buff it already reached them; the ticks that existed before, Vision of Weakness and Ride Them Down!, only reached Strikes)
        const oneRoll = e.endsEffect ? { endsEffect: e.endsEffect, fromEffect: e.fromEffect, ...((e.selectors ?? []).some(s => GENERIC_ATTACK_ROLL_SELECTORS.has(s)) ? { everyAttackRoll: true } : {}) } : {};
        // ...and it is called as the effect is in the library: by the name alone «Scout» would read another entry's Italian name
        const effectItalian = e.endsEffect ? localizeSourceByKind('effect', e.source.name, 'it') : e.source.name;
        out.push({ id: e.id, name: e.source.name, ...oneRoll, bonus: e.kind === 'damage-dice' ? 0 : (e.value ?? 0), ...(e.weaponFormula ? { weaponFormula: e.weaponFormula, ...(e.weaponRuleSlug ? { weaponRuleSlug: e.weaponRuleSlug } : {}), ...(e.persistent ? { persistent: true } : {}), ...(e.ownerItemId ? { ownerItemId: e.ownerItemId } : {}) } : {}), ...(e.dice && e.kind === 'damage-dice' && e.splash ? { splash: true, splashDice: e.dice, ...(e.type ? { damageType: e.type } : {}) } : e.dice && e.kind === 'damage-dice' && e.persistent ? { persistent: true, persistentDice: e.dice, ...(e.type ? { damageType: e.type } : {}) } : { ...(e.dice ? { dice: e.dice } : {}), ...(e.dice && e.type ? { diceType: e.type } : {}) }), ...(e.critical !== undefined ? { critical: e.critical } : {}), ...(e.kind === 'modifier' && e.type && (e.bonusSelectors.includes('damage') || e.weaponFormula) ? { damageType: e.type } : {}), bonusType: e.bonusType || 'untyped', selectors: e.bonusSelectors, conditions: e.rollAtoms, ...(e.rollAtomsJoin ? { conditionsJoin: e.rollAtomsJoin } : {}), source: e.source.name, ...italianSourceFields(e.source), ...(effectItalian !== e.source.name ? { sourceIt: effectItalian, nameIt: effectItalian } : {}), ...(e.predicate !== undefined ? { weaponPredicate: e.predicate } : {}), ...(isSharedPrecisionDice(e) ? { exclusiveGroup: HUNTERS_EDGE_PRECISION_GROUP } : {}) });
        if (e.needsAction) keepOffInitiative(out[out.length - 1]);
    }
    const fromRules = out.length;
    // Conditional buffs (+2 to Will against fear) are optional per roll: never part of the always-on totals (conditionModifiers.ts)
    for (const buff of character.buffs || []) {
        if (!buff.condition || !buff.bonus) continue;
        const id = `buff:${buff.id}`;
        if (seen.has(id)) continue;
        seen.add(id);
        // An Exemplar immanence buff carries a technical source (`exemplar-ikon-immanence`): the row names the ikon instead (QA g2 FL-2)
        const ikonBuff = buff.source === IKON_BUFF_SOURCE;
        out.push({
            id, name: buff.name, bonus: buff.bonus, bonusType: buff.type, selectors: [buff.selector], conditions: [buff.condition],
            source: ikonBuff ? buff.name : buff.source || buff.name,
            ...(ikonBuff ? { sourceIt: getBuffDisplayName(buff, 'it') } : {}),
            ...(buff.nameIt ? { nameIt: buff.nameIt, sourceIt: buff.nameIt } : {}),
            ...(buff.selector === 'attack' && !buff.weaponTraits?.length ? { everyAttackRoll: true } : {}),
            ...(buff.weaponTraits?.length ? { weaponTraits: buff.weaponTraits } : {}),
        });
    }
    out.push(...getCustomOptionalModifiers(character).filter(m => !seen.has(m.id)));
    out.push(...getDeafenedRollModifiers(character));
    // Seasonal Boon (Outskirt Dweller): the status bonus to initiative of the background's action (lotto 1K)
    out.push(...getOutskirtDwellerBoonModifiers(character));
    // Battle form bonuses to the saves that hold only against something (battleFormRollModifiers.ts)
    out.push(...getBattleFormSaveModifiers(character));
    if (isRaging(character) && hasSuperstitiousResilience(character)) {
        out.push({
            id: 'barbarian:superstitious-resilience', name: en['barbarian.magicSave'],
            source: en['barbarian.magicSave'], sourceIt: it['barbarian.magicSave'],
            bonus: 2, bonusType: 'status', selectors: ['all-saves'], conditions: [],
        });
    }
    out.push(...getFighterRollModifiers(character).filter(m => !seen.has(m.id)));
    // Wild Witch's Armaments (nails): extra slashing damage on the second consecutive nails hit, confirmed by the player
    const nails = getWildNailsDamage(character);
    if (nails > 0) {
        out.push({ id: 'witch:wild-nails', name: "Wild Witch's Armaments", bonus: nails, bonusType: 'untyped', selectors: ['damage'], conditions: ['second consecutive nails Strike on the same enemy'], source: "Wild Witch's Armaments (Eldritch Nails)", sourceIt: "Armamenti del Fattucchiere Selvaggio (Unghie Occulte)" });
    }
    // armedTickSync also reads general ticks with forStrike enabled.
    if (hasClassFeatureOf(character, 'Investigator') || characterHasEffectiveFeatId(character, "investigator's-stratagem")) {
        // Read the same value as the panel, including Investigator Expertise.
        const leadBonus = groups.find(g => g.on && g.toggle === 'self:effect:pursue-a-lead')
            ?.effects.find(e => e.source.kind === 'classFeature' && e.bonusSelectors?.includes('perception'))?.value ?? 0;
        if (leadBonus) {
            for (const tick of out) {
                if (tick.source !== 'Lie Detector' || !tick.id.startsWith('feat:')) continue;
                tick.leadBonus = leadBonus;
                tick.bonus += leadBonus;
            }
        }
        out.push({
            id: 'investigator:skill-stratagem', name: 'Skill Stratagem', source: 'Skill Stratagem', sourceIt: 'Stratagemma di Abilità',
            bonus: leadBonus + 1, bonusType: 'circumstance', leadBonus, untilTurnStart: true, conditions: ['investigator-skill-stratagem-target'],
            selectors: ['perception', ...['int', 'wis', 'cha'].flatMap(a => expandAbilityBasedSelector(`${a}-skill-check`) ?? [])],
            excludeSelectors: ['initiative'],
        });
    }
    // Athletic Strategist (Investigator): Int instead of Str when the Devise a Stratagem roll replaces the Athletics check
    const athleticStrategist = athleticStrategistSubstitution(character);
    if (athleticStrategist) {
        out.push({ id: 'investigator:athletic-strategist', name: 'Athletic Strategist', ...athleticStrategist, untilTurnStart: true, bonusType: 'untyped', selectors: ['skill-athletics'], conditions: ['Disarm, Grapple, Reposition, Shove or Trip with the Devise a Stratagem roll replacing the Athletics d20 (Int instead of Str)'], source: 'Athletic Strategist', sourceIt: 'Stratega Atletico' });
    }
    out.push(...getInvestigatorSituationalModifiers(character).filter(m => !seen.has(m.id)));
    out.push(...getMasterMonsterHunterModifiers(character));
    out.push(...getBloodMagicSelfModifiers(character));
    out.push(...getSorcererFeatRollModifiers(character));
    out.push(...getExemplarRollModifiers(character));
    // Player Core 2, Slippery Prey. These replace MAP only on repeated Escape checks, never on a Strike.
    if (!opts.forStrike && characterHasEffectiveFeatId(character, 'slippery-prey')) {
        for (const skill of ['acrobatics', 'athletics']) {
            const rank = character.skills.find(s => s.name.toLowerCase() === skill)?.proficiency;
            if (!rank || rank === 'untrained' || rank === 'legendary') continue;
            const step = rank === 'master' ? 3 : 4;
            for (const attempt of [2, 3]) out.push({
                id: `slippery-prey:${skill}:${attempt}`, name: 'Slippery Prey', source: 'Slippery Prey',
                bonus: -step * (attempt - 1), bonusType: 'untyped', selectors: ['skill-' + skill],
                conditions: [attempt === 2 ? 'escape-second' : 'escape-third'], exclusiveGroup: 'slippery-prey',
            });
        }
    }
    out.push(...getGunslingerRollModifiers(character));
    // Wrestler Submission Hold / Spinebreaker: outcome reminders on the Athletics check to Grapple (wrestlerGrappleTicks.ts)
    out.push(...getWrestlerGrappleTicks(character));
    // Notes of a weapon on a check (Scalding Gauntlets on Grapple): the roll carries their text (weaponNotes.ts)
    out.push(...getWeaponNoteTicks(character));
    // Courageous Anthem (Bard): +1 status to saves against fear, ticked for that save
    // (one tick only: the Courageous Anthem effect of the library already offers the same one)
    out.push(...getCourageousAnthemSaveModifiers(character).filter(m => !out.some(o => o.source === m.source && o.conditions.includes('fear') && o.selectors.includes('all-saves'))));
    // AdjustModifier (upgrade) of a feat that reads its own option pick: Do You Know Who I Am? +1 -> +2 in a metropolis
    for (const { rule, source } of getActiveRules(character, ['AdjustModifier'])) {
        if (source.kind !== 'feat' || rule.mode !== 'upgrade' || typeof rule.value !== 'number') continue;
        if (featRulePickState(character, source.id, rule.predicate) !== 'picked') continue;
        // Only the FlatModifier the adjustment refers to (same slug, else a shared selector), not every modifier of the feat
        const target = adjustTargetIds(character, source.id, rule);
        for (const m of out) {
            if (target.has(m.id) && m.bonus < (rule.value as number)) m.bonus = rule.value as number;
        }
    }
    // AdjustModifier of feats / items / heritages (lotto E3): the number a settled one gives replaces the tick's; one that waits for the roll adds a tick with the difference
    applyAdjustmentsToTicks(character, out);
    addAdjustAlternativeTicks(character, out);
    for (const m of out) decorateAgileHandTick(m);
    // The hand-written ticks (and the buffs) have no rule predicate: their action is in the conditions
    for (const m of out.slice(fromRules)) {
        if (ACTION_WORDED_TICK_SOURCES.has(m.source) || (m.conditions.length > 0 && m.conditions.every(c => ACTION_ATOM.test(c)))) keepOffInitiative(m);
    }
    return fitProficiencyTicks(character, out);
}

/** Rolling initiative is no action (Lie, Feint, Seek…): a tick that holds only through one never reaches it, whatever the statistic rolled */
function keepOffInitiative(m: OptionalRollModifier): void {
    // A modifier OF the initiative is never kept off it: it would do nothing
    if (m.selectors.some(s => s.startsWith('initiative'))) return;
    m.excludeSelectors = [...new Set([...(m.excludeSelectors ?? []), 'initiative'])];
}

// Avoid Notice is the one action that is an initiative roll (with Stealth): Cover, «Stealth checks to Hide, Sneak, or Avoid Notice»
const ACTION_ATOM = /^(self:)?action:(?!avoid-notice$)/;

/** Hand-written ticks whose action is in words: Escape (Break Free), the Athletics actions of Devise a Stratagem, the reroll of a Feint / Request / Demoralize, Recall Knowledge */
const ACTION_WORDED_TICK_SOURCES = new Set(['Slippery Prey', 'Break Free (Bands of Imprisonment)', 'Athletic Strategist', 'Just One More Thing', 'Master Monster Hunter']);

/**
 * Does the predicate hold only through an action? Read in three values, with every action atom false and every other atom open. A text that also names
 * initiative keeps its way in (Whispering Veil «Perception checks for initiative and to Seek»: an `or` with an initiative atom is not false).
 */
function requiresAction(predicate: unknown): boolean {
    const not = (v: boolean | undefined) => (v === undefined ? undefined : !v);
    const all = (v: (boolean | undefined)[]) => (v.includes(false) ? false : v.every(x => x === true) ? true : undefined);
    const any = (v: (boolean | undefined)[]) => (v.includes(true) ? true : v.every(x => x === false) ? false : undefined);
    const read = (p: unknown): boolean | undefined => {
        if (typeof p === 'string') return ACTION_ATOM.test(p) ? false : undefined;
        if (Array.isArray(p)) return all(p.map(read));
        if (!p || typeof p !== 'object') return undefined;
        const [op, arg] = Object.entries(p)[0] ?? [];
        const values = () => (Array.isArray(arg) ? arg : [arg]).map(read);
        if (op === 'and') return all(values());
        if (op === 'or') return any(values());
        if (op === 'not') return not(read(arg));
        if (op === 'nor') return not(any(values()));
        if (op === 'nand') return not(all(values()));
        return undefined;
    };
    return read(predicate) === false;
}

/**
 * Agile Hand (Spell Trickster, slug or Foundry _id): the -2 on Thievery to Pick a Lock / Disable a Device with the Telekinetic Hand is a tick on the roll
 * (the feat's own FlatModifier, read by the generic path); here it only gets the critical-failure reminder (the spell ends, no new use for 24 hours) and
 * never an initiative rolled with Thievery, which is no such action.
 */
const AGILE_HAND_TICK_ID = /^feat:(agile-hand|jZbhRBR2yawntSmd):FlatModifier:/;
function decorateAgileHandTick(m: OptionalRollModifier): void {
    if (!AGILE_HAND_TICK_ID.test(m.id) || !m.selectors.includes('skill-thievery')) return;
    m.reminderKey = 'situational.agileHandCritFail';
    m.excludeSelectors = [...new Set([...(m.excludeSelectors ?? []), 'initiative'])];
}

/** Ids (as built by `describe`) of the FlatModifier rules of a feat an AdjustModifier rule points at: same `slug`, else a shared selector. */
export function adjustTargetIds(character: Character, featId: string, adjust: { [k: string]: unknown }): Set<string> {
    const selectorsOf = (r: { [k: string]: unknown }): string[] => [r.selector, r.selectors].flat().filter((s): s is string => typeof s === 'string');
    const adjustSelectors = selectorsOf(adjust);
    const ids = new Set<string>();
    [...getActiveRules(character), ...getAppliedClassFeatureRules(character)].forEach((ar, index) => {
        if (ar.source.kind !== 'feat' || ar.source.id !== featId || ar.rule.key !== 'FlatModifier') return;
        const slugged = typeof adjust.slug === 'string' && adjust.slug !== '';
        const hit = slugged ? ar.rule.slug === adjust.slug : selectorsOf(ar.rule).some(s => adjustSelectors.includes(s));
        if (hit) ids.add(`feat:${featId}:FlatModifier:${index}`);
    });
    return ids;
}

/** Optional modifiers for a roll with the given bonus selector ('perception', 'skill-athletics', 'attack', 'fortitude'…). */
export function getOptionalRollModifiers(character: Character, bonusSelector: string): OptionalRollModifier[] {
    return listOptionalRollModifiers(character).filter(m => m.selectors.some(s => selectorMatches(s, bonusSelector)));
}

export { selectorMatches };
