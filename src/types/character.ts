import { migrateInventory } from "../utils/containerCopies";
import { generateId } from "../utils/uuid";
import { sanitizeSummonPets } from '../utils/summonedCreatures';
import { migrateFamiliarPets } from '../utils/familiarMigration';
import { mergeClassCompanionDuplicates } from '../utils/classCompanionMigration';
import { getBackgroundById, getFeatById, getHeritageById, getSpells, isInventoryContainer, withCatalogStorage } from '../data/pf2e-loader';
import { isGameDataReady } from '../data/gameDataStore';
import { getBattleFormMinRank } from '../data/battleFormMinRank';
import type { InnateSpellFrequency } from '../data/innateSpellSources';
import type { ItemFrequency } from '../data/spellGrantingItems';
import type { CustomEffect } from './customPack';
import type { GMMonster } from '../data/gmMonsters';
import { sanitizeCustomEffect } from '../utils/customPack';
import { customTrait } from '../utils/customTerms';
import { migrateConfirmedHeritageSpeed } from '../utils/heritageChoiceMigration';
import { migrateConfirmedBackgroundRows, migrateSharedBackgroundChoice } from '../utils/backgroundChoiceMigration';
import { backgroundBoostRule } from '../utils/backgroundBoostRule';
/**
 * Core Character Types for Pathfinder 2e
 */

export type AbilityName = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export interface AbilityScores {
    str: number;
    dex: number;
    con: number;
    int: number;
    wis: number;
    cha: number;
}

export type Proficiency = 'untrained' | 'trained' | 'expert' | 'master' | 'legendary';

export interface SkillProficiency {
    name: string;
    ability: AbilityName;
    proficiency: Proficiency;
    assuranceRanks?: number;
}

export interface SavingThrow {
    name: 'fortitude' | 'reflex' | 'will';
    ability: AbilityName;
    proficiency: Proficiency;
}

/**
 * Where a resistance/weakness/immunity entry comes from. 'manual' entries are added in DefensePanel and
 * survive recalculation; 'derived' ones are rebuilt from rule elements on every recalculation.
 * Entries without an origin (stored before Batch 3) are manual.
 */
export type DefenseEntryOrigin = 'manual' | 'derived';

/** Source of a derived entry: the ancestry/heritage/background/feat/item (or armor rune) that grants it */
export interface DefenseEntrySource {
    kind: 'ancestry' | 'heritage' | 'background' | 'feat' | 'item' | 'rune' | 'effect';
    name: string;
    nameIt?: string;
}

interface DerivedDefenseFields {
    origin?: DefenseEntryOrigin;
    source?: DefenseEntrySource;
    /** Depends on a state the sheet can't know (rage, stance, form, roll context): shown as situational */
    conditional?: boolean;
    condition?: string;
}

export interface Resistance extends DerivedDefenseFields {
    id: string;
    type: string; // e.g., "Fire", "Cold", "Electricity", "Acid", "Poison", "Mental", "Physical"
    value: number;
    /** Damage the resistance doesn't apply to (Foundry `exceptions`, e.g. "adamantine") */
    exceptions?: string[];
    /** Damage the resistance is doubled against (Foundry `doubleVs`, e.g. "non-magical"): written next to the entry, never applied */
    doubleVs?: string[];
}

export interface Immunity extends DerivedDefenseFields {
    id: string;
    type: string; // e.g., "Fire", "Disease", "Mind-affecting", "Non-magical"
}

export type Weakness = Resistance;

export interface FastHealingEntry extends DerivedDefenseFields {
    id: string;
    value: number;
}

/** Regeneration (FastHealing rule with `type: "regeneration"`): HP back at the start of the turn; damage of the `deactivatedBy` types switches it off until the end of the creature's next turn */
export interface RegenerationEntry extends DerivedDefenseFields {
    id: string;
    value: number;
    /** Damage types that deactivate it (Foundry `deactivatedBy`, e.g. ["acid", "fire"]) */
    deactivatedBy?: string[];
}

export interface ArmorClass {
    base: number;
    proficiency: Proficiency;
    itemBonus: number;
    acBonus?: number;  // Armor bonus from equipped armor
    dexCap?: number;
}

export interface HitPoints extends HitPointPool {
    /** Stored only while custom definitions are missing. Has its own level history, never shared with the full pool. */
    dormantView?: HitPointPool & { fullCurrent: number; fullMax: number };
    temporary: number;
    /** Manual base maximum; drained still reduces the effective maximum. */
    maxOverride?: number;
    /** Calculated base behind a manual maximum, needed if a definition goes missing before reset. */
    calculatedMax?: number;
    /** Derived: temporary HP currently granted by Custom Pack effects, the highest source */
    customTempHpGrant?: number;
    /**
     * Whose the temporary HP are, for the Custom Pack (utils/customTempHp.ts): the source that grants `customTempHpGrant`, the pool at the last
     * recalculation, the HP that came from elsewhere, and what is left of the sources with spent HP (at the maximum they had then).
     */
    customTempHp?: { source?: string; shown: number; other?: number; spent?: { id: string; max: number; current: number }[] };
}

export interface HitPointPool {
    current: number;
    max: number;
    /** Drained value whose Hit Points were already lost: only a higher one takes more (drainedHitPoints.ts). */
    drainedValue?: number;
    /** Current HP before the maximum clamped them (level went down): restored on the way back up unless the HP were changed meanwhile */
    dormantCurrent?: number;
    /** With `dormantCurrent`: the HP shown now, when Drained left them below what the maximum allows */
    dormantShown?: number;
    /** With `dormantCurrent`: the HP of the lower levels where Drained changed, up to that maximum before Drained (lowest first) */
    dormantLower?: { upTo: number; hp: number }[];
    /** With `dormantCurrent`: the Drained value those HP had already paid */
    dormantDrained?: number;
    /** With `dormantCurrent`: the character was at full HP while drained, and still follows the maximum */
    dormantFull?: boolean;
}

export interface Speed {
    land: number;
    swim?: number;
    climb?: number;
    fly?: number;
    burrow?: number;
    earth?: number;  // For earth-glide abilities
    incorporeal?: number;  // For incorporeal movement
}

export type CreatureSize = 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';

/** A sense with its acuity/range and where it comes from (derived by recalculateSenses). */
export interface SenseDetail {
    type: string;                  // Foundry sense slug: darkvision, scent, tremorsense, ...
    acuity?: 'precise' | 'imprecise' | 'vague';
    range?: number;                // feet; undefined = unlimited
    source: string;                // ancestry / heritage / feat / background / item name
    sourceIt?: string;
    conditional?: boolean;         // only in a situation the sheet can't know (rage, a form, a toggle)
    condition?: string;
}

/** A speed granted only in a situation the sheet can't know (rage, a form, a toggle). */
export interface ConditionalSpeed {
    type: 'land' | 'swim' | 'climb' | 'fly' | 'burrow';
    value: number;
    source: string;
    sourceIt?: string;
    condition?: string; // Free text from a custom definition, never a fact about the character
}

export interface MagicalItemProperties {
    // For items with daily charges (Staves, some magical items)
    charges?: {
        current: number;
        max: number;
    };
    // For Staves: list of spell IDs linked to this staff
    linkedSpells?: string[];
    // For Wands: overcharge flag when risking wand breakage
    overcharge?: boolean;
    // For Wands: track daily usage
    dailyUses?: {
        current: number;
        max: number;
    };
}

export type StrikingRune = 'striking' | 'greaterStriking' | 'majorStriking' | 'mythicStriking';

export type ResilientRune = 1 | 2 | 3 | 4;

export type ReinforcingRune = 1 | 2 | 3 | 4 | 5 | 6;

export type MaterialGrade = 'low' | 'standard' | 'high';

export type SpecialMaterial =
    | 'none'
    // Precious metals
    | 'silver' | 'gold' | 'platinum'
    // Special materials
    | 'coldIron' | 'adamantine' | 'mithral' | 'orichalcum' | 'darkwood' | 'dragonscale'
    | 'dawnsilver' | 'duskwood' | 'peachwood' | 'keepStone' | 'siccatite' | 'sisterstone' | 'sovereignSteel' | 'throneglass'
    // Alchemical materials
    | 'aboundedum' | 'abysium' | 'baarrhal' | 'djezet' | 'inubrix' | 'katapesh'
    | 'noqual' | 'orcblood' | 'siccatiteHot' | 'siccatiteCold' | 'skymetal'
    // Homebrew material from the Custom Pack (utils/customMaterials.ts)
    | `custom:${string}`;

export type AbilityOverride = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha' | 'auto';

export interface WeaponRunes {
    potencyRune?: number;        // +1 through +4 (mythic) potency rune
    strikingRune?: StrikingRune; // Striking through Mythic Striking
    propertyRunes?: string[];    // Array of property rune IDs/names
}

export interface ArmorRunes {
    potencyRune?: number;        // +1, +2, +3, or +4 armor potency rune
    resilientRune?: ResilientRune; // Resilient through Mythic Resilient
    propertyRunes?: string[];    // Array of property rune IDs/names
    /** Damage type chosen for an Energy-Resistant / Energy-Absorbing rune, by rune id */
    energyTypes?: Record<string, string>;
}

export interface ShieldRunes {
    reinforcingRune?: ReinforcingRune; // Minor through Supreme reinforcing
    propertyRunes?: string[];    // Array of property rune IDs/names
    // Shields can also have weapon runes if they have shield boss or spikes
    weaponRunes?: WeaponRunes;
}

/**
 * Spell-granting item configuration
 * Used for items like Gate Attenuator that grant spells with selections
 */
export interface ItemSpellGrant {
    // The selected choice (e.g., element for Gate Attenuator)
    selectedChoice?: string;  // e.g., "air", "earth", "fire", etc.

    // Daily uses tracking
    dailyUses?: {
        current: number;
        max: number;
    };

    // Last reset timestamp (for daily uses)
    lastReset?: string;  // ISO date string
}

export interface WeaponCustomization {
    // Material & Physical Properties
    material?: SpecialMaterial;  // Special material override
    materialGrade?: MaterialGrade;
    isLarge?: boolean;           // Large weapon toggle (affects bulk/cost/damage)
    bulkOverride?: number;       // Manual bulk override

    // Advanced Customization
    attackAbilityOverride?: AbilityOverride; // Force specific ability (auto = default logic)
    customName?: string;         // Custom display name (e.g., "Goblin Smasher")

    // Manual Bonuses
    bonusAttack?: number;        // Flat bonus added to the attack roll (Pathbuilder "Attack Override")
    bonusDamage?: number;        // Flat bonus added to the base damage (Pathbuilder "Damage Override"), e.g. +7 on 2d6+1 gives 2d6+8
    customDamageType?: string;   // Custom damage type

    // Trait Mechanics
    criticalSpecialization?: boolean; // Enable critical specialization effect
    improvised?: boolean;        // Improvised weapon (Magus Resurgent Maelstrom adjusts die/traits)

    // Ammunition Tracking
    linkedAmmunitionId?: string; // ID of ammunition item linked to this weapon
    ammunitionRemaining?: number; // Current ammo count

    // Custom weapon options (utils/weaponCustomOptions.ts). All optional: older saves are unaffected.
    increaseDiceSteps?: number;  // Die-size steps added to the base die (d6 -> d8 = 1), 0..3
    extraDamage?: WeaponExtraDamage[]; // Extra damage added to every Strike (dice or flat, with a damage type)
    proficiencyOverride?: WeaponProficiencyOverride; // Proficiency rank used for this weapon instead of the computed one (absent = computed)
    extraTraits?: string[];      // Free text shown verbatim as the first chips of the weapon card (e.g. "(Enchanting Shot) ◇◇"); known trait slugs also reach the calculations
    itemLevel?: number;          // Informational item level of a custom weapon
}

export type WeaponProficiencyOverride = 'trained' | 'expert' | 'master' | 'legendary';

export interface WeaponExtraDamage {
    id: string;
    amount: string;      // "2d6" (N dice dX) or "3" (flat typed damage bonus)
    damageType: string;  // lowercase English damage type: acid, mental, fire...
}

export interface ArmorCustomization {
    // Customization options for armor
    material?: SpecialMaterial;
    materialGrade?: MaterialGrade;
    customName?: string;         // Custom display name
    bonusAC?: number;            // Manual AC bonus override
    checkPenaltyOverride?: number; // Override armor check penalty
    speedPenaltyOverride?: number; // Override speed penalty
    dexCapOverride?: number;     // Override Dex cap
    bulkOverride?: number;       // Manual bulk override (optional: older saves keep the armor's own bulk)
}

export interface ShieldCustomization {
    // Customization options for shields
    material?: SpecialMaterial;
    materialGrade?: MaterialGrade;
    customName?: string;         // Custom display name
    hardnessOverride?: number;   // Manual hardness override
    maxHPOverride?: number;      // Manual max HP override
    currentHP?: number;          // Current shield HP
    broken?: boolean;            // Whether shield is broken
}

export type CustomActivationActions = 'free' | 'reaction' | '1' | '2' | '3' | 'minutes' | 'none';
export type CustomActivationFrequencyPer = 'day' | 'hour' | 'encounter' | 'week';

/** Structured activation of a homebrew item (official items only describe theirs in the text). */
export interface CustomItemActivation {
    id: string;
    name: string;
    actions: CustomActivationActions;
    traits: string[];
    trigger?: string;
    requirements?: string;
    frequency?: { max: number; per: CustomActivationFrequencyPer };
    description: string;
}

export type CustomModifierKind = 'bonus' | 'resistance' | 'weakness' | 'sense' | 'speed';
export type CustomBonusType = 'status' | 'circumstance' | 'item' | 'untyped';
export type CustomSenseAcuity = 'precise' | 'imprecise' | 'vague';
export type CustomMoveType = 'fly' | 'swim' | 'climb' | 'burrow';

/**
 * Mechanical effect of a homebrew item, applied while the item is worn/invested (see utils/customItems.ts
 * `customItemRules`). Only the fields of the `kind` are used:
 * bonus (selector, bonusType, value: negative = penalty), resistance/weakness (damageType, value),
 * sense (sense, acuity, range), speed (move, value).
 */
export interface CustomItemModifier {
    id: string;
    kind: CustomModifierKind;
    selector?: string;
    bonusType?: CustomBonusType;
    value?: number;
    damageType?: string;
    sense?: string;
    acuity?: CustomSenseAcuity;
    range?: number;
    move?: CustomMoveType;
}

/** Homebrew item created by the user. Lives on the inventory entry. */
export interface CustomItemGrantedSpell {
    spellId: string;
    rank?: number;
    frequency: InnateSpellFrequency | 'constant';
    tradition?: 'arcane' | 'divine' | 'occult' | 'primal';
    /** Defaults to true for investable items. */
    needsInvestment?: boolean;
}

export interface CustomItemData {
    description: string;
    level: number;
    priceGp: number;
    category: 'equipment' | 'consumable' | 'treasure' | 'backpack';
    rarity: string;
    traits: string[];
    usage?: string;
    activations?: CustomItemActivation[];
    modifiers?: CustomItemModifier[];
    grantedSpells?: CustomItemGrantedSpell[];
    /** Works only while invested (adds the logical `invested` trait and enables the invest toggle). */
    investable?: boolean;
    /** Custom Pack effects (temp HP, Dex cap, proficiency...) applied while the item is worn/invested (utils/customEffects.ts) */
    effects?: CustomEffect[];
}

/** Mutable state of a homebrew item (kept apart from `custom`, which is the item's definition). */
export interface CustomItemState {
    /** Uses spent, by activation id */
    uses: Record<string, number>;
    /** Spell uses spent, keyed by the grant definition (independent of activations). */
    spellUses?: Record<string, number>;
    /** Timestamp of the last reset of the uses */
    lastReset?: number;
}

/** State of a Hardlight Buckler bracelet's barrier */
export interface HardlightBarrierState {
    /** The barrier is up: a temporary shield entry (`tempInstanceId`) sits in the shield slot */
    active?: boolean;
    /** HP of the barrier, remembered between activations (it does not start full again); undefined = never used */
    hp?: number;
    tempInstanceId?: string;
    /** The shield that was in the slot when the barrier came up: put back when it ends */
    previousShield?: { id: string; instanceId?: string };
}

/** Stato di turno di Trick Magic Item su un oggetto (bastone, bacchetta, pergamena): vedi `EquippedItem.trick` */
export interface ItemTrickState {
    /** Successo nel turno: vale per tutto l'oggetto («for the rest of the current turn, you can spend actions to activate the item as if you could normally use it»), non per un solo incantesimo */
    ready?: boolean;
    failed?: boolean;
    locked?: boolean;
}

export interface EquippedItem {
    id: string;
    instanceId?: string; // Unique per inventory entry (id is the shared game-data id)
    name: string;
    bulk: number;
    quantity?: number; // Stackable items quantity (default 1)
    invested?: boolean;
    /** Investiture order: counter set when the item is invested, removed when it is not (see `nextInvestedAt`). Missing on old data: the array order counts. */
    investedAt?: number;
    /** Heroic apex artifacts: the attribute chosen for the apex raise (default: the item's own `system.apex.attribute`) */
    apexChoice?: AbilityName;
    worn?: boolean;
    /** Inventor: this weapon is the weapon innovation (utils/inventorWeapon.ts) */
    innovation?: 'weapon';
    wielded?: {
        hands: 1 | 2;
        melee?: boolean; // Combination weapon, ranged by default
        stabilized?: boolean; // Deployed support for a kickback weapon
    };
    containerId?: string;  // ID of the container this item is in (if any)
    isContainer?: boolean;   // Whether this item is a container (backpack, pouch, etc.)
    capacity?: number;       // Bulk capacity of this container (if isContainer)
    bulkReduction?: number;  // How much bulk is ignored for items inside (Backpack: 2 if worn)
    magical?: MagicalItemProperties;  // Properties for magical items (Staves, Wands, etc.)

    // Item-specific customization (based on item type)
    runes?: WeaponRunes | ArmorRunes | ShieldRunes;  // Rune system for weapons, armor, or shields
    customization?: WeaponCustomization | ArmorCustomization | ShieldCustomization; // Advanced customization options
    /** DERIVED, never stored: the extra damage a rule of the weapon / Strike gives to every Strike (strikeData.ts adds it to the Strike item; the options window drops it before saving) */
    ruleExtraDamage?: WeaponExtraDamage[];
    /** The runes built into this specific item (Blood Red Bludgeon +1 striking...) were already merged into `runes` (utils/baseRunes.ts) */
    baseRunesApplied?: boolean;
    /** A shield with corrected numbers (Worldscale Shield...): its HP already count against them (`restoreCorrectedShields`, utils/shieldStats.ts) */
    shieldStatsCorrected?: boolean;
    /** Damage remembered when lowering the level temporarily leaves this shield at zero. */
    dormantShieldDamage?: number;
    /** Hardlight Buckler (bracelet): state of its barrier between activations (utils/hardlightBuckler.ts) */
    hardlight?: HardlightBarrierState;
    /** Temporary shield an item created (the Hardlight barrier): key of the item that made it; the entry is deleted when the shield ends */
    temporaryOf?: string;

    // Spell-granting items (like Gate Attenuator)
    spellGrant?: ItemSpellGrant;
    /** Generic wand (Magic Wand, Wand of Widening: utils/wands.ts): the spell it holds (chosen on the item) and its overcharge state; the casts spent are `grantedSpellCasts`, all reset by a long rest except broken / destroyed */
    wand?: { spellId?: string; overcharged?: boolean; checkPending?: boolean; broken?: boolean; destroyed?: boolean };
    /** Generic scroll (utils/scrolls.ts): the spell it holds (chosen on the item); casting it consumes one of `quantity` */
    scroll?: { spellId?: string };
    /**
     * Staff (utils/staves.ts): prepared today, charges spent, the extra charges a prepared caster added by expending a slot (`bonus` = its rank) and which slot it was (to undo).
     * The maximum is never stored (rank of the highest spell slot + `bonus`); a long rest clears it all.
     */
    staff?: { prepared?: boolean; spent?: number; bonus?: number; slot?: { rank: number; index: number };
        /** Cariche messe da chi ha preparato il bastone (un altro: «preparato da un altro»), inserite a mano; si lanciano solo con Trick Magic Item (utils/staves.ts) */
        external?: { max: number } };
    /**
     * Trick Magic Item (utils/trickMagicItem.ts), per qualsiasi oggetto con un incantesimo (bastone, bacchetta, pergamena): incantesimi per cui la prova è riuscita in questo turno,
     * prova fallita nel turno, fallimento critico fino alle preparazioni giornaliere (il riposo lungo lo azzera).
     */
    trick?: ItemTrickState;

    // Choices the item's rules ask for (Druid's Crown type, Essence Charm skill, Broadleaf Shield resistance):
    // rule flag -> picked value. Read by utils/itemRuleChoices.ts.
    ruleChoices?: Record<string, string>;

    /** Present only for user-created (homebrew) items; id is `custom-<uuid>` and has no game-data entry. */
    custom?: CustomItemData;
    /** Spent uses of the custom item's activations; reset by rest (day/encounter) or by hand (hour/week). */
    customState?: CustomItemState;
    /** Alchemist Quick Alchemy: made with a Versatile Vial, stays potent only until the start of the creator's next turn (Player Core 2: Create Consumable) (see alchemistQuickAlchemy.ts). */
    quickAlchemy?: boolean;
    /** Casts spent of the spells granted by this (non-custom) item, by spell id; reset by long rest. */
    grantedSpellCasts?: Record<string, number>;
    /**
     * Spellheart or talisman: the key (instanceId, or id) of the item it is affixed to (utils/spellheartAffix.ts).
     * Aeon stone: the key of the wayfinder it is slotted in (utils/wayfinderSlots.ts). Each reader checks the item kind.
     */
    affixedTo?: string;
    /** The entry was put in the inventory by a feat / heritage / background (`<kind>:<id>`, utils/grantedItems.ts): rebuilt at every recalculation, it goes away with its source. */
    grantedBy?: string;
    /** Granted entry whose source is below the character level or temporarily invalid (another ancestry): it keeps all its state but is left out of recalculation and rules; it is active again with its source (utils/grantedItems.ts). */
    grantedInactive?: boolean;
    /** Set when a granted armor / shield that was worn / carried became inactive and was taken off its slot; on reactivation it goes back to the slot only if this is set (then removed). */
    releasedFromSlot?: 'armor' | 'shield';
}

export interface RestrictedSlot {
    source: 'divine-font' | 'conjurer-of-corpses' | 'unholy-resurrection' | 'conscious-spell-specialization' | 'master-summoner' | 'sorcerer-divine-evolution' | 'sorcerer-primal-evolution' | 'oracle-gifted-power' | 'spell-mastery';
    rank: number;
    max: number;
    used: number;
    /** Spell slugs these slots may hold: ['heal'] (Healing Font), ['harm'] (Harmful Font), both (Versatile Font), ['summon-undead'] */
    allowed: string[];
}

/** Spellcasting from a multiclass caster dedication when the character's class already casts */
export interface ArchetypeSpellcastingEntry {
    /** Snapshot of the non-caster's original block while the dedication is parked. */
    baseline?: NonNullable<Character['spellcasting']>['archetypeBaseline'];
    archetype: string;
    archetypeSlug: string;
    tradition: 'arcane' | 'divine' | 'occult' | 'primal';
    spellcastingType: 'prepared' | 'spontaneous';
    keyAbility: AbilityName;
    proficiency: Proficiency;
    spellSlots: SpellSlots;
    /** Spent slots parked while the rank is missing or smaller (level went down); see dormantSlots.ts */
    dormantSlotsUsed?: { [rank: number]: number };
    knownSpells: string[];
    /** Daily preparations belonging to this dedication when it changes position. */
    preparedSlots?: { [rank: number]: PreparedSlot[] };
    lastPreparedSlots?: { [rank: number]: PreparedSlot[] };
    preparedSpells?: PreparedSpell[];
    /** Individual repertoire choices from the main block, distinct from the apparition-wide signature flag. */
    signatureSpells?: string[];
    heightenedSpells?: HeightenedSpell[];
    /** Spell ids currently added to knownSpells by a feat (Witch archetype lessons); rebuilt on every recalculation */
    grantedSpells?: string[];
    cantrips: number;
    /**
     * Rank a known spell is placed at when it is higher than its own rank (spontaneous archetypes: a rank-1
     * spell learned in a rank-2 slot). spellId -> rank (>= the spell's base rank). Missing = its own rank.
     */
    spellRanks?: Record<string, number>;
    /** Every known spell can be cast heightened in any slot of a higher rank (Animist apparition spells) */
    signature?: boolean;
    /** Repertoire is derived (no add/remove/heighten controls) */
    readOnly?: boolean;
}

export interface PreparedSpell {
    spellId: string;
    slotLevel: number;
    uses: number;
    maxUses: number;
}

/**
 * Innate spells are spells granted by heritages, backgrounds, feats, or items
 * that can be cast a specific number of times per day.
 * Unlike prepared or spontaneous spells, they don't use spell slots.
 */
export interface InnateSpell {
    spellId: string;      // The spell ID from pf2e data
    uses: number;         // Current uses remaining today
    maxUses: number;      // Effective maximum, including extra uses from feats
    baseMaxUses?: number; // Before feat adjustments, for rows whose capacity can change
    spentBeyondMax?: number; // Uses already spent above the current capacity
    source: string;       // Source description (e.g., "Heritage: Fey-Touched", "Background")
    sourceType: 'heritage' | 'background' | 'feat' | 'item'; // Where the spell comes from
    /** Registry id of the source (heritage, background, feat): two sources of one spell keep their own row and uses */
    sourceKey?: string;
    /** Distinguishes repeatable grants without changing the source used for labels and rules. */
    copyKey?: string;
    /** Rows that share one use («X or Y», chosen at each casting): spending one spends them all */
    usesGroup?: string;
    /** Ranks the player picks at each casting (Skeletal Transformation: 3rd to 5th); `heightenedRank` is the starting one */
    castRanks?: number[];
    /** Uses that are not per day. Per hour or per 10 minutes: the player gives the use back when the time has passed (the rest does too) */
    period?: Extract<ItemFrequency, 'week' | 'hour' | '10min'>;
    /** A battle form spell the source limits to these forms (variant or option key: 'water', 'snake', 'cloud'; 'disciple-dragon' = the Dragon Disciple's dragon) */
    formOnly?: string[];
    /** Each casting costs 1 Mythic Point, which takes the place of a Hero Point (`heroPoints`): Celestial Rebirth's Raise Dead */
    castCost?: 'mythicPoint';
    /** UI key of a condition of the casting, written on the row (Hurricane Swing: after a critical hit; innateSpellConditions.ts) */
    conditionKey?: string;
    /** Library effect (`ActiveEffect.effectId`) that must be on to cast the row (Desperate Wish: Starlit Transformation) */
    requiresEffectId?: string;
    /** A state with no library effect (Accursed Magic: curse maelstrom): checkbox on the row, saved in `activeToggles` */
    stateToggle?: string;
    /** Attack and DC use mythic proficiency, 10 + level (Avenging Runelord) */
    mythicProficiency?: boolean;
    /** Identifies a custom item copy and grant, keeping identical spells independent. */
    itemGrantKey?: string;
    itemFrequency?: CustomItemGrantedSpell['frequency'];
    tradition?: 'arcane' | 'divine' | 'occult' | 'primal'; // Tradition of the innate spell
    heightenedRank?: number; // Fixed heightened rank (e.g. Final Union's 10th-rank Bind Heroic Spirit)
    keyAbility?: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'; // Spellcasting attribute when the source says otherwise (default Cha), e.g. Esoterica: Int
    removedTraits?: string[]; // Traits the spell loses when cast from this source (Makari Lizardfolk: manipulate)
}

/**
 * Heightened spells are higher-rank versions of spells that spontaneous casters (like Bards)
 * can add to their repertoire as they gain levels.
 */
export interface HeightenedSpell {
    spellId: string;          // Base spell ID
    heightenedLevel: number;  // The level to which it's heightened (must be > base rank)
    _esotericPolymath?: boolean; // Internal flag: was this added by Esoteric Polymath?
}

/** One prepared slot of a prepared caster (rank >= 1). spellId null = nothing prepared */
export interface PreparedSlot {
    spellId: string | null;
    expended?: boolean;
    /** Miraculous Possibility: this slot holds divine potential; the spell is chosen when cast (cleared on rest) */
    miraculous?: boolean;
    /** Wizard only (Split Slot / Spell Combination): second spell prepared in the same slot */
    altSpellId?: string | null;
    /** true = Spell Combination (both spells are cast together); absent = Split Slot (cast one, the other dissipates) */
    combined?: boolean;
    /** Reanimator: spell prepared before the slot was swapped for Summon Undead. It stays the saved preparation and returns at rest */
    swappedFrom?: string;
}

export interface SpellSlots {
    [level: number]: {
        max: number;
        used: number;
    };
}

export interface FocusPool {
    current: number;
    max: number;
    /** Current and maximum at the last spend or recovery, while the sheet has a different maximum. */
    dormantCurrent?: number;
    dormantMax?: number;
    /** Points of this maximum from sources that came after that spend or recovery, in the place of others: they arrive full. */
    dormantNew?: number;
    /** Legacy saves: spent points removed by a lower maximum. */
    spentBeyondMax?: number;
}

export interface CharacterFeat {
    /** Unlabelled bonus copies from older saves acquire this link when the custom background is available. */
    customBackgroundGrant?: { id: string; inactive?: boolean };
    /** Initial level and slot of a repeatable innate source. Stays with the copy when it moves. */
    innateOrigin?: string;
    /** Tie-breaker for otherwise identical copies granting innate spells in the same slot. */
    innateCopy?: number;
    /** Stable ownership for child grants when multiple copies of a feat occupy the same level. */
    planChoiceId?: string;
    choiceParentId?: string;
    featId: string;
    level: number;
    source: 'ancestry' | 'class' | 'general' | 'skill' | 'bonus' | 'heritage';
    slotType?: 'ancestry' | 'class' | 'secondClass' | 'general' | 'skill' | 'archetype' | 'impulse'; // The type of slot this feat occupies (for distinguishing archetypes from class feats, and kineticist impulses; 'secondClass': a class feat slot of the Dual Class second class)
    choices?: string[];
    // IMPORTANT: Choices persist even when level decreases (builder mode support)
    // Example: If user selects Rogue Dedication at level 6 with Stealth skill choice,
    // then goes back to level 2, the choice remains. When returning to level 6,
    // the choice is still there and effects are reapplied.
    // Stores choice VALUES only (e.g., "system.skills.thievery.rank", "Bon Mot")
    // The flag mapping is determined by parsing the feat's ChoiceSet rules in order
    choiceMap?: Record<string, string>; // Full choice map with flag names for resolving dynamic references
    /** Aristocratic Arms: for each pick saved in the choices (the `instanceId` of an inventory entry), the catalog id of its weapon: the selected TYPE stays when that copy leaves the inventory (aristocraticArmsPicks.ts) */
    designatedWeapons?: Record<string, string>;
    grantedBy?: string; // featId of the feat that granted this bonus feat (for cleanup when source feat is removed)
    /** Picked through a Custom Feat Choice slot (CustomSlotsModal): removing that slot removes this feat with it, even when a standard slot of the same type/level is free. */
    customSlot?: boolean;
    /** Stable link to the added slot, independent of empty neighbours. */
    customSlotId?: number;
    /** Recomputed on opening: the mandatory Dedication occupies this pick's ordinary slot. */
    dedicationSlotConflict?: boolean;
}

export type BonusType = 'status' | 'circumstance' | 'item' | 'penalty';

export type BonusSelector =
    | 'ac'
    | 'fortitude'
    | 'reflex'
    | 'will'
    | 'perception'
    | 'initiative'
    | `initiative-${string}`   // Initiative rolled with that statistic only (`initiative-perception`, `initiative-deception`: initiativeStatistic.ts)
    | 'attack'
    | 'damage'
    | 'strike-damage'      // Weapon/unarmed Strike damage only, never spell or impulse damage (United Assault; Foundry `strike-damage`)
    | 'speed'
    | 'all-saves'
    | 'impulse-attack'
    | 'skill-*'
    | `skill-${string}`
    | 'lore-skill-check'   // Lore skills only (Brooch of Inspiration); 'skill-check' is covered by `skill-${string}`
    | 'ranged-attack'      // Ranged Strikes only (Large Bore Modifications)
    | 'melee-attack'       // Melee Strikes only (Double Slice)
    | 'strike-attack'      // Every Strike (weapon or unarmed) but not spell attacks or impulses (Foundry `strike-attack-roll`)
    | 'unarmed-attack'     // Unarmed Strikes only (Bestial Mutagen)
    | 'dex-attack'         // Attack rolls using Dexterity (Quicksilver Mutagen)
    | 'str-attack'
    | 'int-attack' | 'wis-attack' | 'cha-attack' | 'con-attack'
    | 'dex-damage'
    | 'str-damage'
    | 'spell-attack'       // Spell attack rolls (Deck of Destiny, Shadow Signet)
    | 'spell-dc'           // Spell DC
    | 'fortitude-dc' | 'reflex-dc' | 'will-dc' | 'perception-dc' | 'athletics-dc' | 'deception-dc' // Defensive DCs (10 + statistic) against enemy actions
    | 'resistance'         // Temporary resistance: bonus = value, Buff.resistanceType = damage type (Inertial Barrier)
    | 'ability-*'
    | `ability-${AbilityName}`;

export interface Buff {
    id: string;
    name: string;
    nameIt?: string;
    bonus: number;  // Can be negative for penalties
    type: BonusType;
    selector: BonusSelector;
    duration?: number;  // In rounds, undefined = permanent
    /** Round count at creation, before countdown or manual corrections. Absent on older saves. */
    initialDuration?: number;
    seenTurn?: boolean;
    /** 'turn-end' = the duration runs out at the end of the owner's turn; absent = rounds drop at the start of it (Player Core, «Durations»).
     *  'daily' = no round counter, lasts until the next daily preparations (the long rest drops it) */
    expiry?: 'turn-end' | 'daily';
    /** Set by the end-of-turn tick on a timed buff: only from then on does a turn start count a round (a buff added before your turn covers it) */
    ownTurnEnded?: boolean;
    source?: string;  // Optional description of source
    /** Situation the bonus applies to (e.g. "against fear effects"): offered as an optional roll modifier, never in the always-on totals */
    condition?: string;
    /** selector 'resistance': damage type resisted (e.g. 'physical'); the buff's `bonus` is the resistance value */
    resistanceType?: string;
    /** Custom Pack weapon filter (attack/damage selectors): counts only for Strikes whose weapon has at least one of these traits */
    weaponTraits?: string[];
    /** Foundry `slug` of the FlatModifier that gave this buff (its own, else the item's): an AdjustModifier with the same slug changes the number (adjustModifierRules.ts) */
    slug?: string;
    /** The proficiency buff of an effect that makes you trained in the skill of its selector (Cognitive Mutagen): the sheet shows the rank too */
    grantsTrained?: boolean;
    /** Original ability of an effect expanded into per-skill buffs, for checks that substitute another ability. */
    skillAbility?: AbilityName;
}

/** One switched-on effect of the effect library (src/data/effectLibrary.ts): the effect id plus the choices made when it was switched on */
/** Offerta esplicita ai compagni di sessione (fase 7, categorie composition/spell/ability): solo chiave di catalogo, grado, scelte e round */
export interface ManualAllyOffer {
    key: string;
    rank?: number;
    choices?: Record<string, string>;
    /** Round rimasti, scalati all'inizio del turno; assente = nessuna scadenza */
    rounds?: number;
    /** Come `ActiveEffect.seenTurn` */
    seenTurn?: boolean;
}

/** Battle form the character is in right now (state of the Form tab): which form, at which spell rank, with which picks, until when */
export interface BattleFormState {
    /** Foundry `_id` of the form's effect item (BattleFormDef.id in data/battleForms.ts) */
    formId: string;
    /** Spell rank the form was cast at (numbers scale with it) */
    rank: number;
    /** ChoiceSet picks by flag (dragon type, ...) */
    choices?: Record<string, string>;
    /** 'untamed-form': the Druid's focus spell (+2 status to attack when the character's own bonus is used) */
    source: 'spell' | 'untamed-form' | 'feat' | 'item';
    /** Source 'feat': English name of the feat or heritage that gives the form (data/featBattleForms.ts); absent in states saved before it */
    grantedBy?: string;
    /** Round rimasti, scalati all'inizio del turno; assente = nessuna scadenza */
    roundsRemaining?: number;
    /** Temporary HP the form raised at activation (absent when it raised none); used to take them away when the form ends */
    tempHpGranted?: number;
    /** The form's temporary HP were added to those of the rage (Dragon Transformation) instead of replacing them: the end of the form takes back only its part */
    tempHpStacked?: boolean;
    /** Reached with True Shapeshift: the shape granted no temporary HP, those on the sheet are what was left */
    shapeshifted?: boolean;
    /** ISO timestamp of the activation (informational) */
    startedAt?: string;
}

export interface ActiveEffect {
    /** Instance id (the same effect can be on twice, e.g. Resist Energy for two energy types) */
    id: string;
    /** Foundry `_id` of the effect item in the library */
    effectId: string;
    /** Spell rank chosen for effects whose numbers scale with it (`@item.level`) */
    rank?: number;
    /** ChoiceSet picks by flag (energy type, saving throw, ...) */
    choices?: Record<string, string>;
    /** Effetto ricevuto da un alleato della sessione (fase 7): chi lo concede e la chiave di catalogo (`allyBuffCatalog.ts`) */
    fromAlly?: {
        uid: string;
        /** Nome del personaggio che concede, per la dicitura «da <nome>» */
        name: string;
        key: string;
        /** Il concedente non e' fresco/online: non si sa se l'offerta c'e' ancora, l'effetto resta finche' non torna a confermarla */
        unconfirmed?: boolean;
    };
    /** Round rimasti (rete di sicurezza per gli effetti a durata): scalati all'inizio del turno, l'effetto sparisce a 0 */
    roundsRemaining?: number;
    /** Come `Buff.ownTurnEnded`: per un effetto a tempo acceso a mano (non `fromAlly`) un inizio turno conta solo dopo che una fine turno l'ha visto */
    ownTurnEnded?: boolean;
    /**
     * Acceso durante almeno un proprio turno in iniziativa (inizio o fine, anche senza contatore). Solo allora la fine dello scontro chiude
     * ciò che dura al massimo 1 minuto: quello acceso per preparare lo scontro dopo resta
     */
    seenTurn?: boolean;
    /**
     * Come `Buff.expiry`: l'effetto finisce a fine turno. L'inizio turno porta `roundsRemaining` da 1 a 0 senza toglierlo, la fine turno
     * toglie quelli a 0 (0 = «fino alla fine di questo turno», 1 = «fino alla fine del prossimo»)
     */
    expiry?: 'turn-end';
    /** Il numero (`rank`) lo ha deciso un altro (il GM che applica l'effetto): non segue il livello della scheda anche se il personaggio ha il talento */
    rankFixed?: boolean;
    /** Mutageno Persistente: niente contatore, dura fino alle prossime preparazioni giornaliere (mutagenDuration.ts) */
    persistent?: boolean;
    /** Elisir Eterno: durata indefinita, resta anche dopo il riposo; uno solo alla volta (mutagenDuration.ts) */
    eternal?: boolean;
    /** PF rimasti del Guardiano Spirituale (`EffectDef.spirit.hitPoints`); assente = pieni (spiritEffects.ts) */
    hp?: number;
}

/** A condition card, in the same shape as the character's own `conditions` */
export interface MinionCondition {
    id: string;
    value?: number;
    duration?: number;
}

/** What one minion has on it (utils/minionStates.ts) */
export interface MinionState {
    effects?: ActiveEffect[];
    conditions?: MinionCondition[];
    /** Conditional bonuses the player has ticked on this minion's card (key of the modifier line, utils/minionModifiers.ts) */
    ticks?: string[];
}

export interface CustomResource {
    id: string;
    name: string;
    max: number;
    current: number;
    frequency: 'daily' | 'per-encounter';
    description?: string;
}

/** Uses last left at another maximum of the resource with this id, to find them again there (utils/classResources.ts) */
export type DormantResource = Omit<CustomResource, 'name' | 'description'>;

/** Critical Hit / Fumble Deck: the card numbers (1-53) already drawn since the last shuffle, and the last card drawn */
export interface CriticalDeckState {
    hit?: number[];
    fumble?: number[];
    /** `table`: it came from the deck of the session (the cards of the two lists above are those of this sheet only) */
    last?: { kind: 'hit' | 'fumble'; number: number; column?: string; table?: boolean };
}

export interface RestCooldown {
    lastTreatWoundsTime?: number;  // timestamp
    lastRefocusTime?: number;  // timestamp
}

// ============ Pets & Companions ============

export type PetType = 'familiar' | 'animal-companion' | 'eidolon' | 'summon';

export interface PetAttack {
    name: string;
    nameIt?: string;
    actionCost: number | null;  // null for free attacks
    attackBonus: number;
    damage: string;
    damageType: string;
    traits?: string[];
}

export interface PetAbility {
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    type: 'passive' | 'action' | 'reaction' | 'free';
    actionCost?: number;
    /** Companion/eidolon abilities: what the ability is in the book's stat block / eidolon entry */
    kind?: 'sense' | 'special' | 'support' | 'advanced-maneuver' | 'initial' | 'symbiosis' | 'transcendence';
    /** Eidolon abilities: level from which the ability is available (1, 7, 17) */
    minLevel?: number;
    /** Advanced maneuver: companion stages that know it (nimble or savage) */
    requiresStages?: Array<'nimble' | 'savage'>;
}

export interface FamiliarData {
    abilities: PetAbility[];  // Typically 2 base abilities
    selectedAbilities: string[];  // IDs of selected abilities
    masterAbilitiesCount: number;  // Number of abilities available from master (base 2, +1 with feats)
    familiarAbilitiesCount: number;  // Number of abilities familiar can learn
    /** Current HP, with the maximum they were saved against (companionHp.ts): without it the familiar is at full HP */
    hitPoints?: { current: number; max: number };
    customFamiliarId?: string;  // Specific familiar of the Custom Pack it was created from
    /** Values chosen for the abilities that ask for one (Skilled, Resistance, Fast Movement, Elemental, Damage Avoidance), by ability id */
    abilityChoices?: Record<string, string[]>;
    /** Saved abilities that do not exist in the rules (familiarMigration.ts): shown with a warning, they use no daily choice */
    unrecognizedAbilities?: UnrecognizedFamiliarAbility[];
}

export interface UnrecognizedFamiliarAbility {
    id: string;
    name: string;
    nameIt?: string;
}

/**
 * Animal companion of a Ranger, Druid, Champion or Commander: the only place its data live (the Pets tab shows a card derived from it).
 * Stats are derived (utils/animalCompanion.ts): the stage comes from the companion feats at the current level, so only the choices and the HP are stored.
 */
export interface ClassCompanionState {
    companionTypeId: string;     // Selected companion type ID (legacy ids are mapped on read)
    incredibleChoice?: 'nimble' | 'savage';  // Choice made with Incredible Companion
    name?: string;
    notes?: string;
    /** Picks in order, as in AnimalCompanionData: only as many as the feats grant apply (the rest are kept) */
    specializations?: CompanionSpecialization[];
    baseSize?: 'tiny' | 'small' | 'medium' | 'large' | 'huge';
    racerSpeed?: 'land' | 'swim' | 'fly';
    auspiceTrait?: 'celestial' | 'fiend' | 'monitor';
    apocalypseAttack?: string;  // As in AnimalCompanionData
    inDarkness?: boolean;  // As in AnimalCompanionData
    maneuveringInFlight?: boolean;  // As in AnimalCompanionData
    /** Soul Vessel Mount: the mount consumed a soul, for the next minute (see AnimalCompanionData) */
    soulConsumed?: boolean;
    /** The copies of `pets[]` were already merged, or the player keeps a second companion on purpose (classCompanionMigration.ts) */
    separateFromPets?: boolean;
    hitPoints: {
        current: number;
        max: number;             // Refreshed by the recalculation; the displayed maximum is always derived
    };
    /** Legacy fields of the old invented stat blocks: ignored */
    stage?: 'young' | 'mature' | 'nimble' | 'savage';
    level?: number;
    bonusAbilities?: string[];
}

export type CompanionSpecialization = 'ambusher' | 'bully' | 'daredevil' | 'racer' | 'tracker' | 'wrecker'
    | 'peerless-mascot' | 'auspice'  // Only with Peerless Mascot Companion / Auspicious Mount
    | 'spirit-blessed';  // Only with Specialized Spirit Companion, always applied

export interface AnimalCompanionData {
    companionType: string;  // e.g., 'wolf', 'bear', 'bird'
    classSource?: 'ranger' | 'druid' | 'commander' | 'champion';  // Only on the cards derived from the class fields, never saved in pets[]
    size: 'tiny' | 'small' | 'medium' | 'large' | 'huge';
    level: number;  // Same as the master's level
    stage: 'young' | 'mature' | 'nimble' | 'savage' | 'indomitable';  // Progression stage (indomitable: megafauna only)
    megafauna?: boolean;  // Megafauna companion of the Mammoth Lord Dedication: advanced by the Mammoth Lord feats
    trainedAnimal?: boolean;  // Companion of the Animal Trainer Dedication: advanced by the Animal Trainer feats
    // Animal Trainer: mature skill increase replaced by Performance expert, and specialization skill
    // increase replaced by Performance legendary
    performanceInsteadOfMature?: 'intimidation' | 'stealth' | 'survival';
    performanceInsteadOfSpecialization?: string;
    specialization?: 'undead' | 'construct' | null;  // Special companion types
    baseSize?: 'tiny' | 'small' | 'medium' | 'large' | 'huge';  // Young size picked by the player when the type allows more than one (horse, Small megafauna)
    // Specializations picked by the player, in order; only as many as the specialized companion
    // feats taken up to the master's level apply (the rest are kept, builder mode)
    specializations?: CompanionSpecialization[];
    racerSpeed?: 'land' | 'swim' | 'fly';  // Speed that gets Racer's +10-foot status bonus
    auspiceTrait?: 'celestial' | 'fiend' | 'monitor';  // Auspice: matches the deity's servitors
    // Apocalypse Rider Dedication, Special: name (English, as in the type) of the unarmed attack one die size bigger,
    // picked only for a mount the character already had
    apocalypseAttack?: string;
    // Night Terror, the two switches of the mount's card: at night or without natural sunlight; while Maneuvering in Flight
    inDarkness?: boolean;
    maneuveringInFlight?: boolean;
    /** Soul Vessel Mount: the mount consumed a soul; for the next minute faster, with Strikes at mythic proficiency (soulVesselMount.ts) */
    soulConsumed?: boolean;
    hitPoints: {
        current: number;
        max: number;
    };
    armorClass: number;
    attacks: PetAttack[];
    specialAbilities: PetAbility[];
    perception: number;
    Fortitude: Proficiency;
    reflex: Proficiency;
    will: Proficiency;
    speed: Speed;
}

export type EidolonAttribute = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export interface EidolonData {
    type: string;  // e.g., 'angel', 'demon', 'elemental'
    size: 'small' | 'medium' | 'large';  // Starting size: the player's choice among the sizes of the type (template.sizes), otherwise ignored
    level: number;  // Same as summoner
    hitPoints: {
        current: number;
        max: number;
    };
    sharesHP: boolean;  // Eidolon shares HP pool with summoner
    armorClass: number;
    attacks: PetAttack[];
    evolutionPoints?: number;  // Legacy: Secrets of Magic has no evolution points (evolutions are feats)
    selectedEvolutions: PetAbility[];
    // Four ability boosts at 5th, 10th, 15th and 20th level (Secrets of Magic), keyed by level.
    // Boosts above the summoner's level are kept and ignored, like the master's own choices.
    abilityBoosts?: Partial<Record<number, EidolonAttribute[]>>;
    perception: number;
    saves: {
        fortitude: Proficiency;
        reflex: Proficiency;
        will: Proficiency;
    };
    speed: Speed;
    actTogetherUsed: boolean;  // Tracks if Act Together was used this round
    /** Key attribute chosen with the eidolon (Remaster): Strength or Dexterity gets +4, the other +2 (default Strength) */
    keyAttribute?: 'str' | 'dex';
    /** Attribute raised by 1 by Eidolon Transcendence (17th level) */
    transcendenceBoost?: EidolonAttribute;
    /** Damage types / traits chosen for the two starting unarmed attacks (the type suggests forms, the player decides) */
    primaryDamageType?: string;
    primaryTrait?: 'disarm' | 'nonlethal' | 'shove' | 'trip';
    secondaryDamageType?: string;
    /** Link cantrip active on the eidolon: boost eidolon (+2 stato per damage die) or reinforce eidolon (+1 status AC/saves, resistance) */
    spellEffect?: 'boost' | 'reinforce';
    /** Spell-Repelling Form: +1 status to saves against magic, applied while the toggle is on */
    saveVsMagic?: boolean;
    /** Evolution Surge: +20 ft status bonus to Speed while on */
    surgeSpeed?: boolean;
    /** Shrink Down in use: the size chosen; applied only while it is smaller than the eidolon's size and allowed */
    shrunkTo?: 'tiny' | 'small' | 'medium' | 'large';
    /** Phase Out in use (resistance to all damage but force, spirit and vitality) */
    phaseOut?: boolean;
    /** Eidolon currently manifested (Manifest Eidolon); informative, tracked by the player */
    manifested?: boolean;
    /** Choices tied to evolution feats (damage type, trait, attack index) */
    evolution?: EidolonEvolutionChoices;
    /** Dragon eidolon: damage type and area of its Dragon Breath (petAreaDamage.ts; default fire, cone) */
    breathDamageType?: string;
    breathShape?: 'cone' | 'line';
    /** Innate spells of the eidolon (Magical Understudy / Adept / Master) by slot key (c1, c2, a1, a2, m3..m7) -> spell id */
    innateSpells?: Record<string, string>;
}

export interface EidolonEvolutionChoices {
    /** Energy Heart / Dual Energy Heart: energy types (acid, cold, electricity, fire) and the attack (0 primary, 1 secondary) that deals the first */
    energyTypes?: string[];
    energyAttack?: 0 | 1;
    /** Advanced Weaponry: trait gained and attack (0 primary, 1 secondary) */
    advancedTrait?: string;
    advancedAttack?: 0 | 1;
    /** Weighty Impact: the attack (0 primary, 1 secondary) with shove or trip that gains the other trait */
    weightyAttack?: 0 | 1;
    /** Ranged Combatant: damage type of the ranged unarmed attack */
    rangedDamageType?: string;
    /** Eidolon's Wrath: damage type of the link spell */
    wrathDamageType?: string;
    /** Elemental eidolon: chosen element (air, earth, fire, metal, water, wood) */
    element?: string;
}

/**
 * Creature evocata da un incantesimo `summon` (o da un oggetto/talento). E' un minion: agisce nel turno di chi la evoca
 * (2 azioni, 0 reazioni, Player Core p. 301), senza iniziativa propria, e non cambia le statistiche del personaggio.
 */
export interface SummonData {
    /** Id della creatura nell'archivio (slug di creatureIndex, senza il prefisso `db:`). */
    creatureId: string;
    /** Copia dello statblock al momento dell'evocazione (contenuto inglese): la scheda non dipende dal caricamento dell'archivio. */
    statblock: GMMonster;
    sourceKind: 'spell' | 'feat' | 'item' | 'manual';
    /** Slug dell'incantesimo, del talento o dell'oggetto che ha evocato la creatura. */
    sourceId?: string;
    sourceName?: string;
    /** Rango a cui e' stato lanciato (gia' potenziato): dalla fonte, non scelto a mano. */
    castRank: number;
    hp: { current: number; max: number };
    /** PF temporanei (Staff of Summoning: pari al rango; Summoning Handscroll: 10); assorbono il danno per primi. */
    tempHp?: number;
    /** Round rimasti (10 = 1 minuto), calati all'inizio del turno dell'evocatore; assente = finche' non la congedi. */
    roundsRemaining?: number;
    /** La durata e' «sostenuta»: va sostenuta ogni turno (un'azione) altrimenti l'incantesimo finisce a fine turno. */
    requiresSustain: boolean;
    /** Mantenuta (o evocata) in questo turno; si azzera a fine turno. */
    sustained: boolean;
    /** A fine turno non era sostenuta: l'effetto e' finito. Solo un avviso, la creatura non viene rimossa da sola. */
    lapsed?: boolean;
    summonedAt: number;
    notes?: string;
}

export type PetSpecificData = FamiliarData | AnimalCompanionData | EidolonData | SummonData;

export interface Pet {
    id: string;
    name: string;
    type: PetType;
    data: PetSpecificData;
    notes?: string;
}

export interface CharacterWithPets extends Omit<Character, 'pets'> {
    pets: Pet[];
}

// ============ Biography & Appearance ============

export interface CharacterBiography {
    // Quick Stats
    age?: string;
    gender?: string;
    pronouns?: string;
    height?: string;
    weight?: string;
    ethnicity?: string;
    nationality?: string;
    birthplace?: string;

    // Visual
    appearance?: string;    // Physical description
    avatarUrl?: string;     // URL to character portrait/image

    // Personality
    attitude?: string;      // Personality/behavior
    beliefs?: string;       // Religious/philosophical beliefs
    likes?: string;         // Preferences
    dislikes?: string;      // Aversions
    catchphrases?: string;  // Memorable quotes/catchphrases

    // Relationships (printed sheet: Allies / Enemies / Organizations)
    allies?: string;
    enemies?: string;
    organizations?: string;
}

/** Frozen before the first batch. Retrying must reproduce the same gift documents. */
export interface PendingSale {
    saleId: string;
    code: string;
    fromUid: string;
    fromName: string;
    shares: { uid: string; name: string; copper: number }[];
    lines: { key: string; label: string; quantity: number }[];
    sellerCp: number;
    totalCp: number;
    retry?: 'attempted' | 'refused';
}

export interface Character {
    id: string;
    name: string;
    player?: string;

    // Core Identity
    ancestryId: string;
    heritageId?: string;
    /** Size picked for ancestries with a size ChoiceSet (Automaton, Fleshwarp, Awakened Animal) */
    ancestrySize?: CreatureSize;
    heritageChoice?: string; // Choice for heritages with spell selection (e.g., chosen cantrip for Fey-Touched Gnome)
    /** ChoiceSet picks of the heritage rules, by flag (Warden Human: wardenHumanBB -> 'hp'). Read by activeRules. */
    heritageChoices?: Record<string, string>;
    /** Picks of the heritage's curated skill grant (Lorekeeper Shisk: Lore + skill), see data/featSkillGrants.ts */
    heritageGrantPicks?: string[];
    /** ChoiceSet picks of the background rules, by flag (Energy Scarred: backgroundEnergyScarred -> 'fire'). Read by activeRules. */
    backgroundChoices?: Record<string, string>;
    classSkillChoice?: string; // Level 1 class skill choice (Fighter: Acrobatics/Athletics, Animist: Nature/Occultism)
    secondaryClassSkillChoice?: string; // Dual Class: the same level 1 skill choice of the second class (its view sees it as classSkillChoice)
    deitySkillChoice?: string; // Cleric / Champion class: the divine skill picked when the deity has two (Shelyn: crafting/performance)
    backgroundSkillChoice?: string; // Skill picked from the background's skill ChoiceSet (e.g. Martial Disciple: acrobatics/athletics)
    psychicSubconsciousMind?: string; // Psychic subconscious mind slug (e.g. 'gathered-lore'); decides the key attribute
    // Automatic Bonus Progression skill potency picks per ABP level (3,6,9,13,15,17,20) - see utils/characterChoices.ts
    abpSkillChoices?: Record<number, string[]>;
    heritageSkillChoice?: string; // Skill chosen for heritages that train a skill (e.g. Skilled Human); expert at level 5
    backgroundLoreChoice?: string; // Lore chosen when the background offers several (e.g. Ruby Phoenix Fanatic)
    /** Languages picked for the free Intelligence/ancestry slots, in slot order. Holds the emptied slots too ('∅3' = the third): read it with getLanguageChoices, write it with chooseLanguages (utils/chosenLanguages.ts) */
    chosenLanguages?: string[];
    unassignedLanguageSlots?: number; // Derived: free language slots not yet filled (Int bonus etc.)
    backgroundId: string;
    /** Old personal backgrounds granted an untagged bonus. Only adopt it on the first opening. */
    customBackgroundGrantMigrated?: boolean;
    backgroundChoice?: string; // Choice for backgrounds with options (e.g., zodiac sign for Zodiac Bound)
    classId: string;
    /** Summoner with a dragon eidolon: tradition chosen for the eidolon (arcane, divine, occult or primal) */
    eidolonTradition?: 'arcane' | 'divine' | 'occult' | 'primal';
    /** Summoner: Master Summoner (6th level) rank of the spell slot sacrificed each day for two summon/incarnate slots */
    masterSummonerRank?: number;
    classSpecializationId?: string | string[]; // Class specialization (Muse, Doctrine, Instinct, etc.) - can be array for dual-selection classes like Kineticist
    kineticistGateMode?: 'single' | 'dual'; // Gate type can be selected before its element child slots.
    /** Bespell Strikes: the damage type of the extra damage (the type of the spell just cast; force when unset), chosen next to the Strikes */
    bespellStrikesType?: string;
    sorcererExemplar?: string; // Sorcerer sub-choice: Draconic exemplar tradition (arcane/divine/occult/primal) or Genie type (janni/jaathoom/ifrit/faydhaan/jabali)
    kineticistJunctions?: {
        baseJunctions?: string[]; // Automatic base junctions for Single Gate (one per element)
        [level: number]: { // Level 5, 9, 13, 17
            choice: 'expand_the_portal' | 'fork_the_path';
            junctionIds?: string[]; // For expand_the_portal - selected junction IDs
            gateId?: string; // Gate owning the selected junction (used for skill grants).
            skillChoice?: string; // Replacement training when the skill junction's skill is already trained.
            newElementGateId?: string; // For fork_the_path - new element gate ID
            newElementImpulseId?: string; // Threshold impulse for either Fork the Path or Expand the Portal.
        };
    };
    secondaryClassId?: string; // For Dual Class variant rule
    /** Dual Class: specialization of the second class (bloodline, doctrine, patron...), read instead of classSpecializationId when its spells are computed */
    secondaryClassSpecializationId?: string | string[];
    /**
     * Dual Class: the second class's own spellcasting (slots, repertoire / preparation, tradition, attribute, rank), kept entirely
     * separate from `spellcasting` (Gamemastery Guide p. 192). Only the class-owned keys are stored (secondaryClassSpellcasting.ts);
     * focus pool, focus spells, innate spells and rituals stay in `spellcasting`. Rebuilt by recalculation; kept while Dual Class is off.
     */
    secondarySpellcasting?: Character['spellcasting'];
    level: number;
    xp?: number; // Experience points

    // Archetype Dedication Tracking
    archetypeDedications?: {
        [archetypeName: string]: {
            dedicationLevel: number; // Level when dedication was taken
            featsCount: number; // Number of archetype feats taken (including dedication)
        };
    };

    // Deity
    deityId?: string;

    // Ability Scores
    abilityScores: AbilityScores;
    abilityBoosts: {
        ancestry: AbilityName[];
        background: AbilityName[];
        class: AbilityName;
        free: AbilityName[];
        levelUp: { [level: number]: AbilityName[] };
    };
    // Manual starting scores (e.g. rolled stats) replacing the default base 10 per ability; boosts apply on top
    abilityBaseScores?: Partial<Record<AbilityName, number>>;
    /** Optional rule (Player Core, Alternate Ancestry Boosts): the ancestry's boosts and flaws are replaced by two free boosts */
    alternateAncestryBoosts?: boolean;
    /** Optional rule (Player Core, Voluntary Flaws): extra attribute flaws, at most one per attribute and none on the ancestry's own flaws */
    voluntaryFlaws?: AbilityName[];

    // HP
    hitPoints: HitPoints;

    // Hero Points (0-3)
    heroPoints?: number;

    // Skills
    skills: SkillProficiency[];

    // Manual skill training selections from level 1 (skill names chosen by user)
    // These are stored separately from calculated proficiencies to survive recalculation
    manualSkillTraining?: string[];

    // Saves
    saves: {
        fortitude: Proficiency;
        reflex: Proficiency;
        will: Proficiency;
    };

    // Combat
    perception: Proficiency;
    /** Initiative choices are optional for compatibility with stored/exported characters. */
    initiativeSkill?: string;
    initiativeContext?: 'standard' | 'duel' | 'gm';
    initiativeRequirementsMet?: boolean;
    initiativeUseBattlePlan?: boolean;
    initiativePreparedTotal?: number;
    armorClass: ArmorClass;
    speed: Speed;

    // Proficiencies
    weaponProficiencies: { category: string; proficiency: Proficiency }[];
    armorProficiencies: { category: string; proficiency: Proficiency }[];
    // Class DC proficiencies from archetype dedications (e.g., rogue, fighter, monk)
    classDCs?: Array<{
        classType: string;  // e.g., 'rogue', 'fighter', 'monk'
        proficiency: Proficiency;
        ability: AbilityName;  // e.g., 'dex' for rogue, choice of 'str'/'dex' for fighter/monk
        dedicated?: boolean;  // Whether this is a dedicated class DC (from actual class, not archetype)
    }>;
    // Derived by recalculateCharacter(): rank + key attribute of the character's own class DC
    classDCProficiency?: Proficiency;
    classKeyAbility?: AbilityName;
    // Fighter Weapon Mastery (L5) / Weapon Legend (L13): weapon group slug (e.g. 'sword') the player chose.
    // fighterWeaponLegendGroup defaults to fighterWeaponGroup when unset.
    fighterWeaponGroup?: string;
    fighterWeaponLegendGroup?: string;
    // Warrior of Legend (Fighter alternate class feature): cursed weakness damage type; unset = standard Fighter
    fighterWarriorOfLegend?: 'bludgeoning' | 'piercing' | 'slashing';
    // Monk Path to Perfection choices: [L7 save, L11 save, L15 legendary save]
    monkPathToPerfection?: Array<'fortitude' | 'reflex' | 'will'>;
    // Track which feats grant spellcasting (for archetype dedication spellcasters)
    spellcastingFromFeats?: string[];  // Names of feats that grant spellcasting

    // Feats
    feats: CharacterFeat[];

    // Skill Increases (level -> skill name)
    skillIncreases: { [level: number]: string };

    // Custom slots (Pathbuilder "Custom" menu): manual extras, applied by recalculateCharacter, never deleted by level changes
    /** Extra ability MODIFIER points per level 1-20 (summed directly onto the modifier, 0..10 each) */
    extraAbilityIncreases?: { [level: number]: Partial<Record<'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha', number>> };
    /** Extra feat slots, filled with the normal pickers (type + level 1-20) */
    extraFeatSlots?: Array<{ type: 'general' | 'class' | 'ancestry' | 'skill'; level: number; slotId?: number }>;
    /** Number of extra skill increases per level (0..10) */
    extraSkillIncreases?: { [level: number]: number };
    /** Skills chosen for the extra skill increases: level -> skill names by slot index ('' = empty slot) */
    extraSkillIncreaseChoices?: { [level: number]: string[] };

    // Skill Bonus from INT increases (Remastered rule: +1 Trained skill per INT boost after level 1)
    // Maps level -> array of skill names selected at that level
    intBonusSkills: { [level: number]: string[] };

    // Equipment
    // Equipment
    equipment: EquippedItem[];
    /** Durable receipts: keep even when the received item is later removed. */
    receivedSessionGiftIds?: string[];
    /** Portable fingerprints of actual deliveries, scoped to the recipient account. Never written by the seller. */
    sessionGiftCredits?: string[];
    /** Split sale whose delivery is still unknown. Saved with the sheet, never carried by duplicates, files or links. */
    pendingSale?: PendingSale;
    equippedArmor?: string;
    equippedShield?: string;
    /** Exact inventory entry (`EquipmentItem.instanceId`) of the worn armor, when several copies share `equippedArmor`. Optional: absent = first entry with that game id. */
    equippedArmorInstanceId?: string;
    /** Same as `equippedArmorInstanceId`, for the carried shield. */
    equippedShieldInstanceId?: string;
    /** Blessed Shield rune when the shield HP were last counted. Absent on older sheets. */
    shieldHpBlessing?: number;
    // Shield state for HP tracking and Raise Shield action
    shieldState?: {
        currentHp: number;
        raised: boolean;  // True when shield is raised (+2 AC)
        /** The mark of `EquippedItem.shieldStatsCorrected`, for these HP */
        statsCorrected?: boolean;
        dormantShieldDamage?: number;
    };
    currency: {
        cp: number;
        sp: number;
        gp: number;
        pp: number;
    };

    // Conditions
    /** `source`: origine automatica della condizione (es. `bloodrager` = Risucchiato dai lanci del Furiasangue); assente = messa a mano */
    conditions: { id: string; value?: number; duration?: number; source?: string }[];
    /** Derived by recalculation: carried Bulk exceeds 5 + Str mod (Encumbered: clumsy 1, -10 ft Speeds) */
    encumberedByBulk?: boolean;
    /** Derived by recalculation (AdjustModifier `penalty:slug:<condition>`: Svetocher, Sanguine Tenacity, No Stranger to Death): how much lower the value of each status condition counts for its PENALTY (not for lost HP), by condition slug */
    conditionPenaltyRelief?: Record<string, { all?: number; fortitude?: number }>;
    buffs: Buff[];
    /**
     * Effects switched on from the effect library (spell/item/feat effect items: Resist Energy, Cheetah's Elixir...).
     * Their rules are read by `getActiveRules` (kind 'effect') on every recalculation; removing one removes its numbers.
     */
    activeEffects?: ActiveEffect[];
    /**
     * Effects and conditions of the minions (animal companion, familiar, construct, summoned creature), by minion id
     * (`Pet.id`, `class-companion-<source>`, `construct`). They never touch the character's own numbers (utils/minionStates.ts).
     */
    minionStates?: Record<string, MinionState>;
    /** Buff degli alleati (fase 7): chiavi di catalogo delle aure che il giocatore ha sospeso (non vengono offerte agli alleati) */
    suspendedAuras?: string[];
    /** Buff degli alleati (fase 7): offerte esplicite (composizioni, incantesimi, capacita') che il giocatore ha scelto di concedere */
    manualAllyOffers?: ManualAllyOffer[];
    /** Custom buffs paused by the player, kept outside the active modifier list. */
    pausedBuffs?: Buff[];

    // Active conditional damage for weapons (rune IDs that are currently active)
    activeConditionalDamage: string[];

    /** Ids of the animal companion cards using the Support action (companionSupportState.ts): until the start of your next turn */
    companionSupport?: string[];

    // Resistances & Immunities
    resistances: Resistance[];
    immunities: Immunity[];
    /** Derived from Weakness rules (recalcDefenses) */
    weaknesses?: Weakness[];
    /** Derived from FastHealing rules (recalcDefenses) */
    fastHealing?: FastHealingEntry[];
    /** Derived from FastHealing rules of type regeneration (recalcDefenses), kept apart from fast healing */
    regeneration?: RegenerationEntry[];

    // Custom Resources (for daily/per-encounter abilities)
    customResources: CustomResource[];
    /** Last GM initiative clear applied to this sheet, shared across devices. */
    lastInitiativeClear?: { sessionCode: string; initiativeClearedAt: number };
    /** Legacy saves: the spent use of Studious Capacity while above the current level (`migrateCharacter` moves it to `dormantResources`). */
    dormantStudiousCapacity?: true;
    /** Resources with spent uses whose maximum changed or that hide below their level: the uses last left, at the old maximum. */
    dormantResources?: DormantResource[];

    // Rest Cooldowns
    restCooldowns?: RestCooldown;

    // Pets & Companions
    pets: Pet[];

    // Variant Rules (GMG Options)
    variantRules: {
        freeArchetype: boolean;          // Extra class feats for archetypes
        freeArchetypeIgnoreDedicationRestriction: boolean; // FA: Can take multiple dedications without 2 feat requirement
        dualClass: boolean;               // Two classes at level 1
        ancestryParagon: boolean;         // Extra ancestry feats
        automaticBonusProgression: boolean; // ABP - built-in item bonuses
        gradualAbilityBoosts: boolean;    // 1 boost per level instead of 4 every 5
        proficiencyWithoutLevel: boolean; // Proficiency sans level (0/2/4/6/8)
        /** Table option: Critical Hit / Fumble Deck. Optional (absent = off), so older characters and fixtures stay as they are */
        criticalDeck?: boolean;
        /** Table option of the deck, «Deadly Variant» (card «The Rules»): every critical / critical fumble offers a card, not only the natural die. Optional (absent = off) */
        criticalDeckDeadly?: boolean;
    };
    /** The cards already out of the two decks (utils/criticalDeck.ts) */
    criticalDeck?: CriticalDeckState;

    // Spellcasting (optional)
    spellcasting?: {
        /** Class this entry was built for; if the current class differs the entry is rebuilt (set by initializeSpellcastingForClass) */
        builtForClassId?: string;
        tradition: 'arcane' | 'divine' | 'occult' | 'primal';
        spellcastingType: 'prepared' | 'spontaneous';
        keyAbility: AbilityName;
        proficiency: Proficiency;
        spellSlots: SpellSlots;
        /** Spent slots of ranks that do not exist at the current level (level went down): restored when the rank comes back (cf. FocusPool.dormantCurrent) */
        dormantSlotsUsed?: { [rank: number]: number };
        /** Archetype slug of the dedication whose spent slots sit in `dormantSlotsUsed` (main block of a non-caster class): another dedication does not inherit them */
        dormantSlotsFor?: string;
        /** Spent uses of restricted slots (Divine Font...) above their current maximum or missing at this level, by `source` */
        dormantRestrictedUsed?: { [source: string]: number };
        knownSpells: string[];
        /** Chosen rank when a dedication occupies the main block (same meaning as on its separate entry). */
        spellRanks?: Record<string, number>;
        preparedSpells?: PreparedSpell[];
        /** Curriculum spells still prepared today after a change of school or formula. Recheck their source at rest. */
        withdrawnCurriculum?: string[];
        /** Rebuilt with spellSlots, only for a paid Spell Blending trade. */
        blendedCantrips?: number;
        /** Slot-by-slot preparation (rank 0 for book cantrips). May be longer than the current slot max (level went down) */
        preparedSlots?: { [rank: number]: PreparedSlot[] };
        /** Last complete preparation (saved at the first slot spent of the day), for "Repeat last preparation"; never holds `expended` */
        lastPreparedSlots?: { [rank: number]: PreparedSlot[] };
        focusPool?: FocusPool;
        /**
         * From the first spent Focus Point to the long rest: where the points came from at the last spend (feats, and how many from the rest). The spent
         * ones stay while those sources do. With a full pool it follows the sources of the moment.
         */
        focusSpentSources?: { feats: string[]; other: number };
        focusSpells?: string[];
        /** Focus spell ids added by archetype spell feats (Arcane School Spell, Order Spell...); rebuilt on every recalculation */
        archetypeFocusSpells?: string[];
        /** Focus spell ids added to focusSpells by devotion sources (Dedications such as Cultivator, Shadowcaster...); removed again when the source is gone */
        devotionFocusSpells?: string[];
        /** Spell ids currently added to knownSpells by class features (sorcerer gifts, oracle mystery); rebuilt on every recalculation */
        grantedSpells?: string[];
        /** Spell ids added to knownSpells by invested spell-granting items (removed again when the item is uninvested/removed) */
        itemGrantedSpells?: string[];
        rituals?: string[];  // IDs of known rituals (time-based spells that don't use slots)
        /** Create Undead added by Macabre Virtuoso (Reanimator), so it is removed again when the feat is gone (reanimator.ts) */
        reanimatorRitual?: boolean;
        innateSpells?: InnateSpell[];  // Spells granted by backgrounds/feats/items with daily uses
        dormantInnateSpells?: InnateSpell[]; // Spent rows whose source only applies at a higher level
        /** Focus spell ids added by Custom Pack effects (tracked so they are removed again with their source) */
        customFocusSpells?: string[];
        // Heightening system for spontaneous casters (Bard, Sorcerer, etc.)
        heightenedSpells?: HeightenedSpell[];  // Higher-rank versions of spells in repertoire
        signatureSpells?: string[];  // Spell IDs that can be heightened freely without adding to repertoire
        archetypeCasting?: string;  // Set (to the archetype name) when slots come from a spellcasting archetype dedication
        /** Tradition / type / key ability / proficiency the entry had before a caster dedication took it over; restored when the dedication goes away */
        archetypeBaseline?: { tradition: 'arcane' | 'divine' | 'occult' | 'primal'; spellcastingType: 'prepared' | 'spontaneous'; keyAbility: AbilityName; proficiency: Proficiency };
        /** Extra slots of the highest rank that can only hold specific spells (Cleric Divine Font, Necromancer Conjurer of Corpses) */
        restrictedSlots?: RestrictedSlot[];
        /** Second spellcasting entry from a caster archetype dedication, for characters whose class already casts (Wizard with Cleric Dedication) */
        archetypeEntry?: ArchetypeSpellcastingEntry;
        /** Further caster dedications beyond the first (Fighter with Wizard + Cleric Dedication: the second is here) */
        archetypeEntries?: ArchetypeSpellcastingEntry[];
        /** Entries of caster dedications above the current level, kept so their spells come back when leveling up again */
        dormantArchetypeEntries?: ArchetypeSpellcastingEntry[];
        /** Animist apparition spellcasting (spontaneous, derived on every recalculation) */
        apparitionEntry?: ArchetypeSpellcastingEntry;
        /** Second class of Dual Class only: focus spell ids this class added to the shared `spellcasting.focusSpells` (rebuilt on every recalculation) */
        classFocusSpells?: string[];
        /** Second class of Dual Class only: ritual ids this class added to the shared `spellcasting.rituals` (rebuilt on every recalculation) */
        classRituals?: string[];
    };

    // Formula Book & Crafting
    formulas?: string[];  // IDs of formulas the character knows
    previousAlchemicalCraftingFormulas?: string[]; // Slots of the removed feat, never used to grant items
    crafting?: {
        /** Herbalist daily preparations default to the wilderness when unspecified. */
        herbalistPreparationsInWilderness?: boolean;
        dailyItems: { id: string; quantity: number }[];  // Temporary items (Alchemist/Advanced Alchemy)
        projects: Array<{
            id: string;  // Unique project ID
            name: string;  // Item being crafted: its English name (older sheets: the Italian name of that day, see findItemBySavedName)
            targetValue: number;  // Total cost in silver pieces (sp)
            progress: number;  // Accumulated progress in sp
            /** Actual expenses in copper. Absent for legacy projects, which never charge or refund coins. */
            paidCopper?: number;
            daysSpent: number;
            isFinished: boolean;
        }>;
    };

    // Commander Tactics
    tactics?: {
        known: string[];  // IDs of known tactics (available for selection)
        prepared: string[];  // IDs of prepared tactics (3 daily tactics)
    };
    commanderBanner?: string;  // Selected banner type (optional)
    cryHavocSquadmates?: number;  // Squadmates taking part in Cry Havoc! (cryHavoc.ts; none = 1)

    // Esoteric Polymath Spellbook (Bard feat)
    spellbook?: {
        esotericPolymath?: {
            occultSpells: string[];  // Additions made in the book. The repertoire is derived.
            additionsOnly?: true;  // Absent on old sheets that also stored a copy of knownSpells
            manualSpells?: string[];  // Subset marked as learned from scrolls
            dailyPreparation: string | null;  // Spell ID selected for today
        };
        deepLore?: {
            extraSpells: Record<number, string>;  // Extra spells per rank: { 1: spellId, 2: spellId, ... }
        };
    };

    /** Monk Immortal Techniques: already used this round (manual reset) */
    immortalTechniquesUsed?: boolean;

    /** Alchemist Persistent Mutagen: the once-per-day extension was used (reset by a long rest) */
    persistentMutagenUsed?: boolean;
    /** Mutagenist field benefit: no new temporary Hit Points from a mutagen for 1 minute (rounds left) */
    mutagenTempHpLock?: { roundsRemaining: number };
    /** Mutagenist field vials drunk: the drawback of that mutagen (card id or `physical:…`) is suppressed for these rounds */
    mutagenVials?: Record<string, number>;
    /** Blazing Mutagen: the mutagens (card id or `physical:…`) with the additive still burning */
    mutagenBlazing?: string[];

    // Barbarian Rage Tracking
    // Tracks active rage state and its effects
    activeRage?: {
        firstTurnEnded?: boolean;
        roundsRemaining?: number;  // Rounds left (Rage lasts 1 minute = 10 rounds); undefined on legacy rages = no timer
        maxRounds?: number;  // Starting duration in rounds
        damageBonus: number;  // Current damage bonus from rage
        tempHP: number;  // Temporary HP from raging
        tempHpLeft?: number;  // How many of the current temporary HP are the Rage's (utils/rageTempHp.ts); undefined on rages saved before it
        acPenalty: number;  // AC penalty (from Reckless Rage)
        startedAt?: string;  // ISO timestamp when rage was activated
        totemType?: string;  // Selected totem type for rage-specific effects
        instinctEmpowered?: boolean;  // Instinct's optional rage choice in use (draconic rage, spirit rage, larger weapon…)
        explosionUsed?: boolean;  // Elemental Explosion already used during this Rage
        animalisticBrutality?: string;  // Trait chosen once during this Rage, validated on read
        secondWind?: boolean;  // Second Wind took the temporary HP before the minute had passed: Fatigued when this Rage ends
    };
    // After a Rage, no temporary HP from the Rage action for 1 minute (counted at the start of the owner's turns; Revitalizing Rage:
    // one full turn: 1 once a turn has started, gone at its end); cleared by hand, by a long rest and when the initiative is reset
    rageTempHpLock?: { roundsRemaining: number };
    /** Superstitious Resilience has a separate 10-minute wait, even across encounters. */
    rageHealingRounds?: number;
    /** Where the temporary HP came from and how many of them are left: they end with that effect card, or (`until`, a source that
     *  needs no card) at the start of your next turn / with the encounter, `rounds` turns at most; the long rest ends them all
     *  (utils/tempHpFromEffect.ts). `seenTurn`: as `ActiveEffect.seenTurn`, for a share counted in rounds */
    tempHpFromEffect?: { instanceId: string; effectId: string; left: number; until?: 'turn-start' | 'encounter'; rounds?: number; seenTurn?: boolean };
    /** Steal Death: uses of the reaction within the current minute; rider and apocalypse mount have fast healing 4 + this (stealDeath.ts) */
    stealDeathUses?: number;
    barbarianBreathUsed?: boolean; // Dragon's Rage Breath spent (once per 10 minutes; the player clears it)
    // Barbarian instinct choices that change the damage type of Rage (dragon type, element and its damage type)
    barbarianInstinctChoice?: {
        dragonType?: string;  // Dragon Instincts table key (e.g. 'cinder', 'red')
        elementalElement?: string;  // 'air' | 'earth' | 'fire' | 'metal' | 'water' | 'wood'
        elementalDamageType?: string;  // damage type chosen among the element's options
        elementalEvolution?: string;  // Elemental Evolution feat: second damage type for Rage (used while instinctEmpowered)
        animal?: string;  // Animal Instinct: key of the animal table (e.g. 'bear')
        furyFeat?: string;  // Fury Instinct: slug of the bonus 1st-level barbarian feat
        giantEnergy?: string;  // Giant Instinct: 'cold' | 'electricity' | 'fire' (Raging Resistance)
        superstitionTraditions?: string;  // Superstition Instinct: 'arcane-occult' | 'arcane-primal' | 'divine-occult' | 'divine-primal'
    };

    // Oracle Curse Tracking
    // Tracks cursebound value and curse effects for Oracle class
    oracleCurse?: {
        curseboundValue: number;  // Current cursebound value (0-4)
        maxCurseboundValue: number;  // Maximum cursebound value based on level and feats
        lastReset?: string;  // ISO date string of last Refocus (for cursebound reduction)
        mysteryId?: string;  // Selected mystery ID (for reference)
    };

    /** Oracle choices: Divine Access (deity + up to 3 cleric spells), Diverse Mystery and Paradoxical Mystery revelation spells (spell ids) */
    oracleChoices?: {
        divineAccessDeityId?: string;
        divineAccessSpells?: string[];
        diverseMysterySpell?: string;
        paradoxicalSpell?: string;
    };

    // Fighter Combat Stance Tracking
    // Tracks the active combat stance for Fighter class
    activeFighterStance?: string | null;  // ID of the currently active stance
    /** Reactive Strike reactions spent this turn (manual counter in the Fighter modal; reset at the start of the turn) */
    fighterReactionsUsed?: number;

    // Fighter Combat Flexibility Tracking
    // Tracks temporary feats gained through Combat Flexibility (Level 8+)
    fighterFlexibility?: {
        temporaryFeats: Array<{
            featId: string;
            level: number;
            sourceDate: string;  // ISO date string when feat was selected
        }>;
        lastUpdateDate: string;  // ISO date string of last daily preparation
    };

    // Cleric Domain Tracking
    // Tracks selected domains for Domain Initiate feats
    clericDomains?: string[];  // Domain IDs selected through Domain Initiate feats
    divineFontChoice?: 'heal' | 'harm';  // Cleric font when the deity allows both
    sanctification?: 'holy' | 'unholy' | 'none';  // Chosen only when the deity's sanctification modal is 'can'
    mindWeaponHealingUsed?: boolean;  // Holy rune on the Mind Smith's weapon (not an inventory entry): Holy Healing of the day, cleared by the daily preparations (utils/holyHealing.ts)
    championDevotionChoice?: 'heal' | 'harm' | 'shields';  // Champion devotion spell (Lay on Hands / Touch of the Void / Shields of the Spirit)
    monkQiTradition?: 'divine' | 'occult';  // Qi spells (Monk or from an archetype): tradition chosen with the first one (PC2); unset = divine

    // Cleric Focus Pool Tracking
    // Tracks focus points for casting domain spells
    clericFocusPool?: {
        currentPoints: number;
        maxPoints: number;
    };

    // Champion Cause & Aura Tracking
    // Tracks champion cause selection, aura state, and reaction uses
    championData?: {
        cause?: string;  // Selected cause
        auraActive?: boolean;  // Whether champion's aura is active
        reactionUsesThisRound?: number;  // Times reaction used this round (for display)
        lastReactionRound?: number;  // Round number of last reaction use (for tracking)
        blessingSelections?: string[];  // Selected blessings (blessed-armament, blessed-shield, blessed-swiftness)
        sacrificedArmorId?: string;  // Sacrifice Armor: id dell'armatura resa Broken (finche' non viene riparata)
        servitorTrait?: string;  // Celestial / Fiendish Form: tratto di servitore (archon, angel, azata / daemon, demon, devil)
        blessedArmament?: { itemId: string; rune: string };  // Blessed Armament: arma (id oggetto o handwraps) e runa del giorno
    };

    // Guardian Taunt & Aegis Tracking
    // Tracks taunted enemies, bodyguard charge, and shield-related abilities
    /** Guardian Tough to Kill: the once-per-day dying 3+ -> dying 2 was used (reset by a long rest) */
    toughToKillUsed?: boolean;
    /** Guardian's Techniques (Ever Ready): the initiative reaction (guardian reactions only) was spent; manual, cleared by a long rest */
    guardianEverReadyUsed?: boolean;
    guardianTaunt?: {
        activeTaunts?: Array<{
            targetId: string;  // ID/Nickname of taunted creature
            targetName?: string;  // Display name of creature
            penalty: number;  // Penalty (-1 or -2 with Bodyguard)
            startedAt: string;  // ISO timestamp when taunt was applied
        }>;
        maxTaunts?: number;  // Maximum taunts allowed (1 normally, 3 with Group Taunt)
        bodyguardChargeId?: string;  // ID of the selected bodyguard charge ally
        bodyguardChargeName?: string;  // Name of the bodyguard charge
        shieldBonusActive?: boolean;  // Whether Guardian's Aegis bonus is active
        shieldBonusValue?: number;  // Shield bonus value from Guardian's Aegis
        activeStance?: string;  // ID of currently active stance (Covering Stance, Hampering Stance)
        shieldSalvationUsed?: boolean;  // Whether Shield Salvation was used today
        savedShieldKeys?: string[]; // Shields saved since daily preparations
        armorBreakActive?: boolean;  // Whether Armor Break is active (broken armor benefits)
        brokenArmorKeys?: string[]; // Armor Break, per inventory copy until repaired
    };

    // Inventor modifications (class feature names: initial at 1, breakthrough at 7, revolutionary at 15).
    // Kept above the current level like feats (builder mode); their rules apply from `level`.
    inventorModifications?: Array<{ name: string; level: number }>;
    /** Inventor weapon innovation choices (Complex Simplicity traits, Deadly Strike, Offensive Boost type) */
    inventorWeaponChoices?: import('../utils/inventorWeapon').InventorWeaponChoices;
    /** Inventor construct companion choices (size, second attack type, current HP); stats derive in utils/inventorConstruct.ts */
    inventorConstruct?: import('../utils/inventorConstruct').InventorConstructState;

    // Magus Arcane Cascade Stance Tracking
    // Tracks active Arcane Cascade stance for Magus class
    // Damage type chosen for the Arcane Cascade extra damage ('weapon-damage' = the weapon's type); default force
    arcaneCascadeDamageType?: string;
    activeMagusStance?: {
        stanceId: string;  // The hybrid study/stance ID
        stanceName: string;  // English name of stance
        stanceNameIt: string;  // Italian name of stance
        activatedAt: string;  // ISO timestamp when stance was activated
    };

    // Magus Standby Spell Tracking (Level 8 feat)
    // Tracks pre-prepared spell for Spellstrike
    magusStandbySpell?: {
        standbySpellId: string;  // ID of the spell prepared as standby
        lastUpdated: string;  // ISO timestamp of last update
    };

    // Magus Capture Magic Tracking (Level 8 feat)
    // Tracks damage type change for Arcane Cascade
    magusCaptureMagic?: {
        damageType: string;  // Current damage type (force, mental, negative, positive, electricity, fire, cold)
        lastUpdated: string;  // ISO timestamp of last update
    };

    // Daily Feat Usage Tracking
    // Tracks usage of feats with daily uses (Studious Capacity, True Hypercognition, etc.)
    dailyFeatUses?: {
        studiousCapacity?: {
            used: boolean;  // Whether used today
            lastUsed?: string;  // ISO date string of last use
        };
        trueHypercognition?: {
            actionsUsed: number[];  // Which action numbers have been used (1-5)
            lastReset?: string;  // ISO date string of last reset
        };
        [featName: string]: unknown;
    };

    // Wizard Arcane School & Thesis Tracking
    // Tracks selected arcane school and arcane thesis for Wizard class
    wizardArcaneSchool?: string;  // Selected arcane school ID (e.g., 'school-of-battle-magic')
    wizardArmedSpellshape?: 'elemental-defense' | 'energy-ablation' | 'forcible-energy' | 'dizzying-spell' | 'secondary-detonation' | 'knockback-spell' | 'explosive-arrival';  // Wizard: spellshape armed for the next Cast a Spell (resistance applied on cast)
    wizardElement?: string;  // Elemental School: chosen element (air/earth/fire/metal/water/wood)
    wizardRootedBranch?: string;  // School of Rooted Wisdom: Foundry _id of the secondary branch (Cascade Bearers, Emerald Boughs, ...)

    // Wizard Arcane Thesis Selection
    // Tracks selected arcane thesis for Wizard class
    wizardArcaneThesis?: string;  // Selected arcane thesis ID (e.g., 'experimental-spellshaping')

    // Wizard Spellbook Tracking
    // Tracks all learned spells in the wizard's spellbook
    wizardSpellbook?: {
        spells: Array<{
            spellId: string;  // Spell ID
            rank: number;  // Spell rank (0-9)
            source: 'curriculum' | 'learned' | 'feat' | 'thesis';  // How spell was added
            curriculumSlot?: string; // Rebuilt from the plan, never inferred on legacy entries
            schoolGrantId?: string; // School responsible for an extra spell outside the curriculum
            dateAdded?: string;  // ISO date string when spell was learned
        }>;
        curriculum?: { schoolId: string; picks: Record<string, string> };
        signatureSpells?: string[];  // Spell IDs for signature spells (from Spell Mastery feat)
    };

    // Wizard Staff Nexus Tracking (for Staff Nexus thesis)
    // Tracks staff charges and preparation capacity
    wizardSpellBlending?: { trades: Array<{ from: number; to: number }>; cantripTradeRank?: number };  // Wizard (Spell Blending): scambi di slot del giorno
    wizardBondConservation?: boolean;  // Wizard (Bond Conservation): uso extra di Drain Bonded Item disponibile (entro la fine del turno successivo)
    wizardUmtSpell?: string;  // Wizard (Teoria Magica Unificata): incantesimo di 1o rango extra scelto, tenuto anche nello spellbook
    arrivalReminder?: { kind: string; en: string; it: string; damageType?: string };  // Evocatore (barra Plasmaggio): promemoria di Arrivo Ostentato lasciato dal lancio o da Manifestare; vive e muore col chip castSpellshape (campo a parte: un promemoria per barra, mai quello del Mago)
    wizardSpellshapeReminder?: { kind: string; en: string; it: string };  // Wizard: promemoria dell'effetto del plasmaggio sull'ultimo incantesimo lanciato (si chiude a mano)
    wizardStaffNexus?: {
        charges?: number;  // Current charges in the staff
        maxCharges?: number;  // Maximum charges based on expended spells
        preparedSpells?: string[];  // Spell IDs used to prepare the staff
        lastPreparation?: string;  // ISO date string of last staff preparation
    };

    // Wizard Spell Substitution Tracking (for Spell Substitution thesis)
    // Tracks daily spell substitution uses
    wizardSpellSubstitution?: {
        remainingSubstitutions?: number;  // Remaining substitutions for the day
        lastReset?: string;  // ISO date string of last reset
    };

    // Wizard Experimental Spellshaping Tracking (for Experimental Spellshaping thesis)
    // Tracks daily spellshape feat selection
    wizardDailySpellshape?: {
        selectedFeatId?: string;  // Currently selected spellshape feat
        maxFeatLevel?: number;  // Maximum feat level selectable (half character level)
        lastPreparation?: string;  // ISO date string of last daily preparation
    };

    // Witch Patron & Lesson Tracking
    // Tracks selected patron, lessons learned, and hex usage for Witch class
    witchHexSpell?: 'patrons-puppet' | 'phase-familiar'; // Hex Spells first hex choice (default Patron's Puppet)
    witchPatron?: string;  // Original patron for Seneschal, also read from older saves
    witchFamiliarSpells?: Record<string, string>; // spell id per patron or lesson, parked while unavailable

    // Witch Hex Casting Tracking
    // Tracks hex casting per round (can only cast one hex per round normally)
    witchHexCasting?: {
        hexCastThisRound?: boolean;  // Whether a hex has been cast this round
        lastHexCastRound?: number;  // Round number of last hex cast (for tracking)
        sustainedHexes?: Array<{
            hexId: string;  // ID of the hex being sustained
            roundsSustained: number;  // Number of rounds sustained
            maxRounds: number;  // Maximum rounds it can be sustained
        }>;
    };

    // Witch Focus Pool Tracking
    // Tracks focus points for casting focus hexes
    witchFocusPool?: {
        currentPoints: number;  // Current focus points
        maxPoints: number;  // Maximum focus points (based on hexes known, max 3)
        lastRefocus?: string;  // ISO date string of last Refocus
    };

    // Witch Cauldron Tracking (for Cauldron feat)
    // Tracks daily potion/oil creation
    witchCauldron?: {
        temporaryItems?: Array<{
            itemId: string;  // Item ID
            name: string;  // Item name
            level: number;  // Item level
            createdDate: string;  // ISO date string when created
        }>;
        dailySlots: number;  // Number of items that can be created daily (1/2/3 based on proficiency)
        lastPreparation?: string;  // ISO date string of last daily preparation
    };

    // Witch's Armaments Tracking (for Witch's Armaments feat)
    // Tracks selected unarmed attacks from Witch's Armaments feat
    witchArmaments?: {
        selectedTypes: string[];  // Selected armament types ('nails', 'teeth', 'hair')
        maxSelections: number;  // Maximum number of selections (3)
    };

    // Commander Tactics Tracking
    // Tracks the prepared tactics and daily preparation status for Commander class
    commanderTactics?: {
        preparedTactics: string[];  // IDs of the 3 prepared tactics (can be increased by feats)
        lastPreparationDate?: string;  // ISO date string of last daily preparation
        bannerPlanted?: boolean;  // Older saves: whether the banner is planted (read through utils/bannerPosition.ts)
        bannerPosition?: 'held' | 'pack' | 'planted' | 'companion' | 'gone';  // Where the banner is (default: held)
        bannerLocation?: string;  // Location description if banner is planted
        squadmates?: string[];  // Names of the squadmates (up to 2 + Int modifier), free text
        drilledReactionsGiven?: number;  // Drilled Reactions: allies given an extra reaction this round (manual counter)
    };

    // Runesmith Runes Tracking
    // Runic repertoire (known runes, free-text names) and currently etched runes (oldest first)
    runesmithData?: {
        repertoire: { name: string; level: number }[];
        etched: string[];       // names of etched runes, oldest first (the oldest fades when over the maximum)
        tattoo?: string;        // Runic Tattoo rune (does not count towards the etched limit)
        diacritics?: Record<string, string>; // base etched rune name -> diacritic rune name (max one each, no etched slot)
        traced?: string[];      // runes currently traced on a target (manual list, until the end of the Runesmith's next turn)
        tattooInvoked?: boolean; // Runic Tattoo invoked: drained of power until the next daily preparations (manual reset)
        lexiconSwapUsed?: boolean; // Living Lexicon: today's rune swap already used (manual reset at daily preparations)
        formulaPicks?: string[]; // Runic Crafter: property-rune formula slots, keys "weapon:<id>" / "armor:<id>" (kept above current level: builder invariant)
        invokedDiacritics?: string[]; // unique diacritics invoked and locked out (can't be etched/traced again for 10 minutes); manual/rest reset
    };

    // Exemplar Ikons Tracking
    // Tracks the selected ikons and Divine Spark location for Exemplar class
    exemplarIkons?: {
        selectedIkons: string[];  // IDs of the 3 selected ikons (must have at least 1 weapon ikon)
        activeIkon?: string;  // ID of ikon currently holding Divine Spark
        dailyChoices?: {
            [ikonId: string]: string;  // Daily choices for ikons (e.g., damage type for Skin Hard as Horn)
        };
        /** La scintilla e' stata espulsa dalla Trascendenza: niente immanenza finche' non la rimetti (Shift Immanence) */
        sparkCastOut?: boolean;
        /** Energized Spark: tipo energetico (tratto) scelto al tavolo per il danno spirito; vuoto = spirito */
        energizedType?: string;
        /** Arma dell'inventario (equipment id) legata a ciascun ikon d'arma */
        weaponItems?: { [ikonId: string]: string };
        /** Twin Stars: l'ikon impresso e' diviso in due copie gemelle (tratto twin su entrambe; l'immanenza vale per entrambe) */
        twinSplit?: boolean;
        /** Ikon in cui e' impresso ciascun talento "ikon" (chiave: slug del talento) */
        imbues?: { [featSlug: string]: string };
        /** Spark Transcendence appena usata: gli effetti "dopo Spark Transcendence" degli epiteti sono pronti (Shift Immanence li chiude) */
        epithetReady?: boolean;
        /** Warped by Rage: rinunci all'effetto di Enlarge dell'immanenza (consentito quando l'ikon del corpo e' potenziato) */
        warpedForgone?: boolean;
        /** Ikon la cui Trascendenza e' stata usata per ultima */
        transcendedIkon?: string;
        /** Effetti degli epiteti gia' usati (immunita' di 10 minuti del bersaglio, ecc.): chiave = id epiteto */
        epithetUsed?: { [epithetId: string]: boolean };
    };

    // Exemplar epithets (Root liv. 3, Dominion liv. 7, Sovereignty liv. 15): ids from utils/exemplarEpithets.ts
    exemplarEpithets?: {
        root?: string;
        dominion?: string;
        sovereignty?: string;
        /** Energized Spark concesso dall'epiteto di dominio: tratto energetico scelto tra le due/quattro opzioni */
        energizedChoice?: string;
    };

    // Necromancer tracking (thralls are temporary; fatal method / grim fascination live in classSpecializationId)
    necromancerData?: {
        /** Consume Thrall (free action, once per day) already used since the last daily preparations */
        consumeThrallUsed?: boolean;
        /** Create Undead ritual added by Undead Creator (so it is removed again when the feat is gone) */
        undeadCreatorRitual?: boolean;
        /** Inevitable Return reactions used this turn (1, or 2 with Endless Return) */
        inevitableReturnUsed?: number;
        thralls?: Array<{
            id: string;
            size: 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';
            /** Thrall variant (see necromancerThrallModel); standard when missing */
            kind?: 'standard' | 'amalgamation' | 'conglomerate-of-limbs' | 'living-graveyard' | 'perfected' | 'bloody-tendril' | 'skeletal-lancer' | 'recurring-nightmare';
            /** Current Hit Points; full when missing */
            hitPoints?: number;
            note?: string;
        }>;
    };

    // Animist Apparitions Tracking
    // Tracks attuned apparitions, primary apparition, and practice for Animist class
    animistApparitions?: {
        /**
         * ID delle apparizioni sintonizzate, per posizione: un posto per ogni apparizione (2/3/4 secondo il livello).
         * I posti oltre il tetto del livello restano parcheggiati; '' = posto vuoto sotto uno parcheggiato.
         * Leggere solo con getActive* di utils/animistApparitions.ts (mai il campo grezzo).
         */
        boundApparitions: string[];
        primaryApparition?: string;  // ID of primary apparition (grants vessel spell); read with getActivePrimaryApparition
        secondPrimaryApparition?: string;
        spiritFamiliar?: {
            apparitionId: string;  // Which apparition is manifested as familiar
            active: boolean;
            abilities: string[];   // Familiar/master abilities
        };
        animisticPractice?: 'liturgist' | 'medium' | 'seer' | 'shaman';
        relinquishControlActive?: boolean;  // Legacy state to migrate to the Relinquish Control situational toggle
        circleOfSpiritsUsed?: boolean;  // Track if used this round
        eternalGuideSettlement?: string;  // Level 20 feat - chosen settlement
    };

    // Monk Ki Pool Tracking
    // Tracks ki points for Monk class abilities
    monkKiPool?: {
        currentPoints: number;  // Current ki points
        maxPoints: number;  // Maximum ki points based on level
        lastRefocus?: string;  // ISO date string of last refocus (ki restoration)
    };

    // Monk Stance Tracking
    // Tracks the currently active monk stance
    activeMonkStance?: {
        stanceId: string;  // ID of the active stance
        stanceName: string;  // Name of the stance
        stanceNameIt?: string;  // Italian name of the stance
        startedAt?: string;  // ISO timestamp when stance was activated
    };

    // Magus Hybrid Study Tracking
    // Tracks the selected hybrid study and Arcane Cascade status
    magusHybridStudy?: {
        studyId: string;  // ID of the selected hybrid study
        studyName: string;  // Name of the study
        studyNameIt: string;  // Italian name of the study
        cascadeActive: boolean;  // Whether Arcane Cascade stance is active
        cascadeStartedAt?: string;  // ISO timestamp when cascade was activated
    };

    // Magus Spellstrike Tracking
    // Tracks the Spellstrike charge status
    magusSpellstrike?: {
        isCharged: boolean;  // Whether Spellstrike is currently charged
        lastRecharged?: string;  // ISO timestamp of last recharge
        rechargeCount?: number;  // Number of recharges used (for daily limits)
        /** Spell chosen for the next Spellstrike (spell id + rank it is cast at); dice go on the weapon damage roll */
        selectedSpell?: { spellId: string; rank: number };
        /** Double Spellstrike (level 19, once per day): second spell, combined rank at most 10 */
        selectedSpell2?: { spellId: string; rank: number };
        /** Double Spellstrike armed for the next Spellstrike */
        doubleActive?: boolean;
        /** Double Spellstrike already used today */
        doubleUsed?: boolean;
    };

    /** Eldritch Archer Dedication: spell chosen for the next Eldritch Shot (entry it is cast from, spell id, rank); its dice go on the bow / crossbow damage roll */
    eldritchShot?: {
        selectedSpell?: { source: string; spellId: string; rank: number };
    };

    // Psychic Conscious Mind Tracking
    // Tracks the selected Conscious Mind for Psychic class
    /** Parallel Breakthrough (Psychic feat, level 6): name of the 1st-rank psi cantrip of another conscious mind */
    psychicParallelBreakthrough?: string;
    psychicConsciousMind?: string;  // ID of the selected Conscious Mind (e.g., 'the-distant-grasp')

    // Psychic Unleash Psyche Tracking
    // Tracks the Unleash Psyche state for Psychic class
    psychicUnleashPsyche?: {
        isActive: boolean;  // Whether Psyche is currently Unleashed
        roundsRemaining: number;  // Rounds remaining for Unleashed Psyche (max 2)
        roundsUntilRecover: number;  // Rounds until can use Unleash Psyche again (recovery period)
        startedAt?: string;  // ISO timestamp when Psyche was Unleashed
    };

    // Psychic Amp Tracking
    // Tracks amp usage and costs for Psychic psi cantrips
    psychicAmpTracking?: {
        focusPointsSpent: number;  // Focus points spent on amps this encounter
        lastAmpCast?: string;  // ISO timestamp of last amp cast
        /** Amp prepared for the next cast of a psi cantrip (cleared when the cast is done) */
        activeAmp?: {
            cantrip: string;  // spell slug of the psi cantrip
            kind: string;  // 'standard' | alternate amp id | 'strain-mind'
            rank: number;  // spell rank the amp was added at
            hpLost?: number;  // Strain Mind: Hit Points lost instead of the Focus Point
        };
        strainMindAt?: string;  // ISO timestamp of the last Strain Mind (once per hour)
        /** Oscillating Wave, Conservation of Energy: energy of the last spell cast ('add' = fire, 'remove' = cold); the next one must be the opposite until Refocus */
        energyPolarity?: 'add' | 'remove';
    };

    // Thaumaturge Implement Tracking
    // Tracks the implements owned by the Thaumaturge
    thaumaturgeImplements?: {
        implements: string[];  // List of implement IDs owned (e.g., ['amulet', 'mirror', 'tome'])
        /** Inventory copy designated as the one-handed weapon implement. */
        weaponInstanceId?: string;
        esotericaPool?: number;  // Current esoterica pool points (for certain implement abilities)
        /** Implements with the Adept Benefit: [0] chosen with Implement Adept, [1] with Second Adept (owned implement IDs) */
        adeptImplements?: string[];
        /** Implement with the Paragon Benefit (Implement Paragon): one of the adept implements */
        paragonImplement?: string;
        /** Tome: the two skills with temporary proficiency, chosen at the daily preparations ([0] first, [1] second skill) */
        tomeSkills?: string[];
        /** Thaumaturgic Expertise (0) / Thaumaturgic Mastery (1): the extra skill increase, only Arcana, Nature, Occultism or Religion */
        extraSkillIncreases?: string[];
    };

    // Thaumaturge Esoterica Tracking
    // Tracks daily use of esoterica abilities (talismans, scrolls, etc.)
    thaumaturgeEsoterica?: {
        dailyTalismansUsed?: number;  // Talismans used today (vs max from feats)
        dailyScrollsUsed?: number;  // Scrolls used today (vs max from feats)
        lastPreparationDate?: string;  // ISO timestamp of last daily preparation
        scrollCrafting?: Array<{  // Daily scroll crafting details
            rank: number;
            spellId?: string;  // Selected spell for the scroll
            used?: boolean;  // Whether this scroll has been used
        }>;
        talismanCrafting?: Array<{  // Daily talisman crafting details
            itemId?: string;  // Selected talisman
            level: number;
            used?: boolean;  // Whether this talisman has been used
        }>;
    };

    // Investigator Devise a Stratagem Tracking
    // Tracks the active Devise a Stratagem state
    investigatorDeviseStratagem?: {
        isActive: boolean;           // Whether a stratagem is currently active
        attackRoll?: number;         // The attack roll result (before substitution)
        targetId?: string;           // The target creature ID
        roundUsed?: number;          // Round when the stratagem was devised
        intModApplied: boolean;      // Whether Intelligence modifier has been applied
    };

    // Investigator Methodology Tracking
    // Tracks the selected methodology for Investigator class
    investigatorMethodology?: 'alchemical-sciences' | 'empiricism' | 'forensic-medicine' | 'interrogation' | 'esoterica';
    // Palatine Detective (Investigator class archetype): Esoterica methodology choices (trained skill, one common divine and one common occult cantrip, cast as innate spells with Int)
    empiricismSkill?: 'arcana' | 'crafting' | 'occultism' | 'society';
    esoterica?: { skill?: 'occultism' | 'religion'; occultCantrip?: string; divineCantrip?: string };

    // Rogue Mastermind: second trained skill (Arcana, Nature, Occultism or Religion)
    /** Way of the Pistolero: the way skill, Deception or Intimidation (chosen in the Gunslinger modal) */
    pistoleroSkill?: 'deception' | 'intimidation';
    mastermindSkill?: 'arcana' | 'nature' | 'occultism' | 'religion';
    /** Oracle, Lore mystery: the Lore the player names (class or Dual Class second class); the Dedication keeps its own on the feat */
    oracleMysteryLore?: string;
    // Rogue Debilitating Strike: debilitation ids chosen, in priority order (max 1 in play, 2 from level 15; the others stay saved), '' = a place
    // the player emptied. See rogueDebilitations.ts
    rogueDebilitations?: string[];
    // Rogue daily counters (rogueDailyResources.ts), all reset by a long rest
    roguePoisonWeaponUsed?: number;      // Poison Weapon: prepared poisons already spent (max = level)
    roguePoisonWeaponApplied?: boolean;  // Poison Weapon: a poison is on the weapon (poison damage tick: 1d4, 2d4 Improved, 4d4 Deadly)
    rogueStratagemAllies?: number;       // Inspired Stratagem: allies reviewed with today (0-5)
    rogueStratagemUsed?: number;         // Inspired Stratagem: allies who already used the reaction
    // Rogue Eldritch Trickster: spellcasting archetype whose Dedication is granted (id, e.g. 'wizard'), see rogueEldritchTrickster.ts
    eldritchTricksterArchetype?: string;

    // Investigator Alchemical Sciences: versatile vials spent since the last long rest (see investigatorVials.ts)
    investigatorVials?: { used: number };
    // Alchemist research field: ids of the (max 2) field formulas picked explicitly (also in `formulas`), see alchemistFieldFormulas.ts
    alchemistFieldFormulas?: string[];

    // Investigator Alchemical Sciences: ids of the elixir/tool formulas picked with the methodology (also in `formulas`)
    investigatorFormulas?: string[];

    // Investigator Pursue a Lead Tracking
    // Tracks the Pursue a Lead exploration activity state
    investigatorPursueALead?: {
        activeInvestigation?: string;  // The current question/lead being investigated
        investigationTargets: string[]; // Creatures or subjects being investigated
        roundStarted?: number;          // When the investigation started
        cluesFound: number;             // Number of clues found
    };

    // Druid Order Tracking
    // Tracks the selected Druid order and its benefits
    druidOrder?: string;  // Selected order ID (order_animal, order_leaf, order_storm, order_wild)
    druidVoiceOfNature?: 'animal-empathy' | 'plant-empathy';  // Voice of Nature: the level-1 druid feat granted
    druidVerdantWeapon?: string;  // Verdant Weapon: id of the level-0 weapon the seed is imprinted with
    /** Munizione caricata (lotto D8): `instanceId` of a ranged weapon of the inventory -> `instanceId` of the ammunition loaded in it (utils/loadedAmmo.ts). Never pruned: a gone object just does nothing. */
    loadedAmmo?: Record<string, string>;
    druidArmedSpellshape?: string;  // Druid spellshape armed for the next Cast a Spell (druidGaps.ts)
    // Generic «Plasmaggio» bar (spellshapeBar.ts): one spellshape armed for the next Cast a Spell across ALL bars (arming here disarms the Wizard's and the Druid's, and vice versa)
    // Spell Trickster modifications (spellModifications.ts): per SPELL (slug of its name), the feat slug of the modification the player casts it with; absent/«Normal» = no key.
    // Persistent, never consumed by a cast; a choice whose feat is lost or above the level reads as Normal and is kept
    spellModification?: Record<string, string>;
    armedSpellshape?: string;  // feat slug of the armed spellshape
    // Damage type of Ostentatious Arrival's explosion, picked while it is armed (spellshapeBar.ts); dropped when it is consumed or disarmed; absent = the default (fire)
    armedSpellshapeDamage?: string;
    castSpellshape?: string;  // feat slug of the spellshape the last cast consumed: shown as a chip until it is closed or the next cast consumes another
    // The spell the last cast (the one that left `castSpellshape`) was made with: slug of its name. The spellshape's traits, area and damage type (spellshapeEffects.ts) show only on
    // that spell, every row of it, until the next cast; absent when the cast carried no known spell (restricted slots)
    castSpellshapeSpell?: string;
    // Spellshapes with a frequency (spellshapeBar.ts: Quickened Casting, Heraldic Proclamation 1/day; Seneschal Spell, Spiritual Secret 1/hour; Grasping Spirits Spell 1/10 minutes):
    // feat slug -> how many times the Cast that consumed it was counted. Counted, never blocking; the long rest clears it, «Available again» clears one slug. Absent = nothing spent
    spellshapeUses?: Record<string, number>;

    // Commander tactics with a limited use already spent (tactic ids; utils/tacticUse.ts). Stays when the tactic is unprepared and prepared again
    usedTactics?: string[];

    // Druid Wild Shape Tracking
    // Tracks the active wild shape form and its duration
    druidWildShape?: {
        isActive: boolean;           // Whether currently wild shaped
        currentFormId?: string;      // ID of the active form
        startedAt?: string;          // ISO timestamp when wild shape was activated
        durationRemaining?: number;  // Rounds remaining (or -1 for 24-hour duration)
        durationTotal?: number;      // True Shapeshift: the shorter duration kept after changing shape (absent = the shape's own)
        extendedDuration?: boolean;  // True for extended duration forms
    };

    // Druid Animal Companion Tracking
    // Tracks the Animal Order companion state
    druidCompanion?: ClassCompanionState;

    // Ranger Hunt Prey Tracking
    // Tracks the hunted prey and their duration
    rangerHuntPrey?: {
        prey: Array<{
            targetId: string;            // Target identifier
            targetName: string;          // Target name
            startedAt: string;           // ISO timestamp when marked as prey
            durationRemaining?: number;  // Rounds remaining (optional)
            isHunted: boolean;          // Whether actively hunted
        }>;
        maxPrey: number;               // Maximum number of prey (1, or 3+ with feats)
        activeAbilities: string[];     // Active prey-related abilities
    };

    // Ranger Manifold Edge (level 18): hunter's edge used for the current Hunt Prey instead of the level 1 edge
    rangerManifoldEdge?: 'flurry' | 'outwit' | 'precision';
    /** Animal Strength: instance key of the carried weapon whose runes apply to Animal Feature's claws / jaws */
    rangerAnimalStrengthWeapon?: string;

    // Ranger Animal Companion Tracking
    // Tracks the Ranger animal companion state
    rangerCompanion?: ClassCompanionState;
    /** Commander's Companion: animal companion type chosen by the player (young; mature/nimble-savage via Battle-Tested/Battle-Hardened) */
    commanderCompanion?: ClassCompanionState;
    /** Champion's Faithful Steed: young animal companion mount (mature via Loyal Warhorse, nimble/savage via Imposing Destrier) */
    championCompanion?: ClassCompanionState;

    /** Stylish Tricks: the extra skill increase at 3rd / 7th / 15th level ([0], [1], [2]); only Acrobatics or the style skill */
    swashbucklerStylishTricks?: string[];

    // Swashbuckler Panache Tracking
    // Tracks the panache state for Swashbuckler class
    swashbucklerPanache?: {
        hasPanache: boolean;         // Currently has panache
        panacheSource?: string;      // What granted panache (e.g., 'tumble-through', 'demoralize')
        panacheGainedAt?: string;    // ISO timestamp when panache was gained
        expiresAt?: string;          // Legacy ISO expiry (real time); no longer written
        turnsRemaining?: number;     // "Until the end of your next turn": owner turn ends left (see turnEffects)
        encounterOnly: boolean;      // Panache is lost at end of encounter
    };

    // Gunslinger Archetype Tracking
    // Tracks Gunslinger archetype dedication state for non-gunslinger characters
    gunslingerArchetype?: {
        selectedWay?: 'drifter' | 'pistolero' | 'sniper' | 'vanguard' | 'triggerbrand' | 'spellshot';  // Selected gunslinger way
        deeds: {
            hasInitialDeed: boolean;    // From Slinger's Readiness (Level 6)
            hasSlingersReload: boolean; // From Practiced Reloads (Level 10)
        };
        proficiencies: {
            gunslingerDC: {
                trained: boolean;
                expert: boolean;
            };
            perception: {
                master: boolean;
            };
        };
        lastUpdated?: string;  // ISO timestamp of last update
    };

    // Swashbuckler Archetype Tracking
    // Tracks Swashbuckler archetype dedication state for non-swashbuckler characters
    swashbucklerArchetype?: {
        selectedStyle?: 'battledancer' | 'braggart' | 'fencer' | 'gymnast' | 'rascal' | 'wit';  // Selected swashbuckler style
        feats: {
            hasDedication: boolean;           // Swashbuckler Dedication (Level 2)
            hasEvasiveness: boolean;          // Evasiveness (Level 12)
            hasRiposte: boolean;              // Swashbuckler's Riposte (Level 6)
            hasSwashbucklersSpeed: boolean;   // Swashbuckler's Speed (Level 8)
        };
        proficiencies: {
            swashbucklerDC: {
                trained: boolean;
            };
        };
        trainedSkill?: string;  // Skill trained by dedication
        lastUpdated?: string;  // ISO timestamp of last update
    };

    // Psychic Archetype Tracking
    // Tracks Psychic archetype dedication state for non-psychic characters
    psychicArchetype?: {
        selectedConsciousMind?: string;  // Selected conscious mind ID
        selectedPsiCantrips: string[];   // Psi cantrips from dedication and Psi Development
        feats: {
            hasDedication: boolean;            // Psychic Dedication (Level 2)
            hasBasicSpellcasting: boolean;     // Basic Psychic Spellcasting (Level 4)
            hasExpertSpellcasting: boolean;    // Expert Psychic Spellcasting (Level 8)
            hasMasterSpellcasting: boolean;    // Master Psychic Spellcasting (Level 12)
            hasBasicThoughtform: boolean;      // Basic Thoughtform (Level 4)
            hasAdvancedThoughtform: boolean;   // Advanced Thoughtform (Level 6)
            hasPsiDevelopment: boolean;        // Psi Development (Level 6)
        };
        proficiencies: {
            occultism: {
                trained: boolean;
            };
            spellcasting: {
                rank: number;  // Spellcasting rank (0 = cantrips only, 1-3 for spell slots)
            };
        };
        focusPool: {
            maxFocusPoints: number;
            currentFocusPoints: number;
        };
        lastUpdated?: string;  // ISO timestamp of last update
    };

    // Thaumaturge Archetype Tracking
    // Tracks Thaumaturge archetype dedication state for non-thaumaturge characters
    thaumaturgeArchetype?: {
        selectedImplement?: string;  // Selected implement ID
        esotericaPool: {
            current: number;
            max: number;
        };
        feats: {
            hasDedication: boolean;           // Thaumaturge Dedication (Level 2)
            hasBasicThaumaturgy: boolean;     // Basic Thaumaturgy (Level 4)
            hasImplementInitiate: boolean;    // Implement Initiate (Level 6)
            hasAdvancedThaumaturgy: number;   // Advanced Thaumaturgy (Level 6) - repeatable
            hasMagicalKnowledge: boolean;     // Magical Knowledge (Level 8)
            hasResolute: boolean;             // Resolute (Level 12)
        };
        proficiencies: {
            thaumaturgeDC: {
                trained: boolean;
            };
            will: {
                master: boolean;  // From Resolute feat
            };
            skills: {
                arcana: 'untrained' | 'trained' | 'expert' | 'master';
                nature: 'untrained' | 'trained' | 'expert' | 'master';
                occultism: 'untrained' | 'trained' | 'expert' | 'master';
                religion: 'untrained' | 'trained' | 'expert' | 'master';
            };
        };
        lastUpdated?: string;  // ISO timestamp of last update
    };

    // Werecreature Archetype Tracking
    // Tracks Werecreature archetype dedication state for non-werecreature characters
    /** `currentForm` is read only from older sheets: the shape is the panel tick in `activeToggles` (getCurrentForm, migrateWerecreatureShape) */
    werecreatureArchetype?: {
        selectedType?: 'werebat' | 'werebear' | 'wereboar' | 'werecrocodile' | 'weremoose' | 'wererat' | 'wereshark' | 'weretiger' | 'werewolf';
        currentForm: 'humanoid' | 'animal' | 'hybrid';
        forcedTransformation: boolean;  // Full moon forced into hybrid
        /** Cache, never read: flags are always derived by getWerecreatureArchetype from effective feats. */
        feats: {
            hasDedication: boolean;           // Werecreature Dedication (Level 2)
            hasBeastkinResilience: boolean;   // Beastkin Resilience (removes silver weakness)
            hasRapidHybridization: boolean;   // Rapid Hybridization (Level 4)
            hasWingsOfTheMoon: boolean;       // Wings of the Moon (Level 4)
            hasDireGrowth: boolean;           // Dire Growth (Level 6)
            hasFeralSenses: boolean;          // Feral Senses (Level 4)
            hasUndyingBeast: boolean;         // Undying Beast (Level 10)
        };
        /** Cache, never read: derived by getWerecreatureArchetype (half level with the Dedication, 0 with Beastkin Resilience). */
        silverWeakness: number;
        lastUpdated?: string;  // ISO timestamp of last update
    };

    // Metadata
    notes?: string;
    biography?: CharacterBiography;  // Detailed character biography and appearance
    senses?: string[];  // List of senses like darkvision, low-light vision
    senseDetails?: SenseDetail[];  // Same senses with acuity/range/source, plus conditional ones
    conditionalSpeeds?: ConditionalSpeed[];  // Speeds that apply only in a situation (rage, forms, toggles)
    /** Inventory items already granted by feats / heritage / background: `<source kind>:<source id>|<uuid>` -> instanceId of the entry ('' when a hand-added copy stood for it). A pair in the ledger is never granted again (sold, used up or deleted items stay gone); the key leaves with its source (utils/grantedItems.ts). */
    grantedItemLedger?: Record<string, string>;
    crackShotInstanceId?: string; // Crossbow reloaded for Crossbow Crack Shot
    activeToggles?: string[];  // Situational roll options the player switched on (Foundry style: self:effect:untamed-form); rage, stances, conditions, armor and shield are derived from sheet state instead
    manualBattleForm?: boolean;  // Player switch "battle form active" for polymorph battle forms cast as spells (not Druid Wild Shape, which has its own state): ignores armor check penalty and Speed reduction (utils/inventorArmor.ts)
    battleForm?: BattleFormState;  // Polymorph battle form switched on from the Form tab (data-driven, utils/battleFormState.ts); never overwrites the character's own stats, the tab computes the form's numbers on the side
    sacredFormWeapon?: string;  // Sacred Form: slug of the deity's favored weapon the sacred armament takes the form of (absent = generic armament); ignored, never cleared, while the deity does not allow it (utils/battleFormSacredWeapon.ts)
    qiSpellDamageType?: Record<string, string>;  // Monk qi spells: damage type picked for Qi Blast / Inner Upheaval / Qi Form (utils/qiSpellDamageTypes.ts)
    languages?: string[];  // List of known languages
    /** Applied custom buffs: snapshot of their effects (customEffects.ts reads it; removing an entry removes the effects at the next recalculation) */
    customBuffs?: {
        id: string; name: string; nameIt?: string; effects: CustomEffect[];
        description?: string; descriptionIt?: string;
        /** One clock per applied model, shared by all its effects. */
        duration?: number; initialDuration?: number; ownTurnEnded?: boolean; seenTurn?: boolean;
    }[];
    generalStats?: GeneralFeatStats;  // Dying limit, recovery DC, rest healing, investiture limit, void healing (generalFeatEffects.ts)
    createdAt: string;
    updatedAt: string;
}

/** Stats from ActiveEffectLike paths with no other home (Diehard, Toughness, Fast Recovery, Incredible Investiture, Revenant) */
export interface GeneralFeatStats {
    dyingMax: number;               // Die at this dying value (4, Diehard 5)
    recoveryDcModifier: number;     // Added to the recovery check DC (Toughness -1)
    restHealingMultiplier: number;  // HP regained from resting (Fast Recovery 2)
    restHealingAddend?: number;     // HP added to those regained overnight (Hillock Halfling: +level)
    investitureMax: number;         // Invested items limit (10, 12 with Incredible Investiture, more for Thaumaturge)
    negativeHealing: boolean;       // Healed by void, harmed by vitality (Revenant)
    recoveryIgnoresDying?: boolean; // The dying value is not added to the recovery check DC (Nine Lives Catfolk)
}

export interface CharacterSummary {
    id: string;
    name: string;
    level: number;
    ancestryId: string;
    classId: string;
    updatedAt: string;
}

// Default variant rules object
const DEFAULT_VARIANT_RULES = {
    freeArchetype: false,
    freeArchetypeIgnoreDedicationRestriction: false,
    dualClass: false,
    ancestryParagon: false,
    automaticBonusProgression: false,
    gradualAbilityBoosts: false,
    proficiencyWithoutLevel: false,
};

// Utility function to create empty character
export function createEmptyCharacter(): Character {
    return {
        id: generateId(),
        name: '',
        ancestryId: '',
        backgroundId: '',
        customBackgroundGrantMigrated: true,
        classId: '',
        secondaryClassId: undefined,
        level: 1,
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        abilityBoosts: {
            ancestry: [],
            background: [],
            class: 'str',
            free: [],
            levelUp: {}
        },
        hitPoints: { current: 0, max: 0, temporary: 0 },
        heroPoints: 1, // Start with 1 hero point
        skills: [],
        saves: { fortitude: 'untrained', reflex: 'untrained', will: 'untrained' },
        perception: 'untrained', // Becomes trained/expert once a class is chosen (recalculateSavesAndPerception)
        armorClass: { base: 10, proficiency: 'untrained', itemBonus: 0 },
        speed: { land: 25 },
        weaponProficiencies: [],
        armorProficiencies: [],
        feats: [],
        skillIncreases: {},
        intBonusSkills: {},
        equipment: [],
        equippedArmor: '',
        equippedShield: '',
        shieldState: undefined,
        currency: { cp: 0, sp: 0, gp: 15, pp: 0 },
        conditions: [],
        buffs: [],
        activeConditionalDamage: [],
        resistances: [],
        immunities: [],
        customResources: [],
        pets: [],
        kineticistJunctions: {},
        variantRules: { ...DEFAULT_VARIANT_RULES },
        activeRage: undefined,
        wizardArcaneSchool: undefined,
        wizardArcaneThesis: undefined,
        wizardSpellbook: { spells: [] },
        wizardStaffNexus: undefined,
        wizardSpellSubstitution: undefined,
        wizardDailySpellshape: undefined,
        commanderTactics: undefined,
        exemplarIkons: undefined,
        monkKiPool: undefined,
        activeMonkStance: undefined,
        magusHybridStudy: undefined,
        magusSpellstrike: undefined,
        swashbucklerPanache: undefined,
        gunslingerArchetype: undefined,
        swashbucklerArchetype: undefined,
        psychicArchetype: undefined,
        thaumaturgeArchetype: undefined,
        werecreatureArchetype: undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
}

/**
 * Migration map for old class IDs to new class IDs
 * This handles cases where FoundryVTT data was updated and IDs changed
 */
const CLASS_ID_MIGRATION_MAP: Record<string, string> = {
    // Add old ID → new ID mappings here as needed
    'IiG7DgeLWYrSNXuX': 'RggQN3bX5SEcsffR', // Old Kineticist → New Kineticist
};

// JSON imports are untyped at runtime. Only records can be merged into nested
// sheet fields; nulls, arrays and non-finite numbers must not reach the UI.
function storedRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown> : {};
}

const CUSTOM_ITEM_CATEGORIES: CustomItemData['category'][] = ['equipment', 'consumable', 'treasure', 'backpack'];

export const CUSTOM_ACTIVATION_ACTIONS: CustomActivationActions[] = ['free', 'reaction', '1', '2', '3', 'minutes', 'none'];
export const CUSTOM_ACTIVATION_PERIODS: CustomActivationFrequencyPer[] = ['day', 'hour', 'encounter', 'week'];
export const CUSTOM_MODIFIER_KINDS: CustomModifierKind[] = ['bonus', 'resistance', 'weakness', 'sense', 'speed'];
export const CUSTOM_BONUS_TYPES: CustomBonusType[] = ['status', 'circumstance', 'item', 'untyped'];
/** Fixed bonus selectors (besides `skill-<slug>`): the ones the equipment buff pipeline understands. */
export const CUSTOM_BONUS_SELECTORS = [
    'ac', 'fortitude', 'reflex', 'will', 'all-saves', 'perception', 'initiative', 'attack', 'damage',
    'land-speed', 'spell-attack', 'spell-dc',
] as const;
export const CUSTOM_SENSES = ['low-light-vision', 'darkvision', 'greater-darkvision', 'scent', 'tremorsense', 'lifesense', 'wavesense', 'echolocation'] as const;
export const CUSTOM_SENSE_ACUITIES: CustomSenseAcuity[] = ['precise', 'imprecise', 'vague'];
export const CUSTOM_MOVE_TYPES: CustomMoveType[] = ['fly', 'swim', 'climb', 'burrow'];
/** Hard limits applied when a custom item is validated. */
export const CUSTOM_ITEM_LIMITS = { activations: 10, modifiers: 20, grantedSpells: 10, name: 80, text: 2000, short: 300, uses: 99, value: 99, range: 1000 } as const;
export const CUSTOM_SPELL_FREQUENCIES: CustomItemGrantedSpell['frequency'][] = [
    'at-will', 'constant', 'once-per-day', 'twice-per-day', 'three-per-day', 'once-per-hour', 'once-per-week', 'twice-per-week',
];
export const CUSTOM_SPELL_TRADITIONS: NonNullable<CustomItemGrantedSpell['tradition']>[] = ['arcane', 'divine', 'occult', 'primal'];

/** Unknown spells and malformed grant definitions are discarded, never persisted as broken references. */
export function sanitizeCustomGrantedSpells(value: unknown): CustomItemGrantedSpell[] {
    if (!Array.isArray(value) || value.length === 0) return [];
    const spells = new Map(getSpells().map(sp => [sp.id, sp]));
    const out: CustomItemGrantedSpell[] = [];
    const seen = new Set<string>();
    for (const entry of value.slice(0, CUSTOM_ITEM_LIMITS.grantedSpells)) {
        const raw = storedRecord(entry);
        const spell = typeof raw.spellId === 'string' ? spells.get(raw.spellId) : undefined;
        if (!spell || !CUSTOM_SPELL_FREQUENCIES.includes(raw.frequency as CustomItemGrantedSpell['frequency'])) continue;
        if (raw.rank !== undefined && (typeof raw.rank !== 'number' || !Number.isInteger(raw.rank) || raw.rank < spell.rank || raw.rank > 10)) continue;
        if (raw.tradition !== undefined && !CUSTOM_SPELL_TRADITIONS.includes(raw.tradition as NonNullable<CustomItemGrantedSpell['tradition']>)) continue;
        if (raw.needsInvestment !== undefined && typeof raw.needsInvestment !== 'boolean') continue;
        const grant: CustomItemGrantedSpell = {
            spellId: spell.id, frequency: raw.frequency as CustomItemGrantedSpell['frequency'],
            ...(raw.rank !== undefined ? { rank: raw.rank as number } : {}),
            ...(raw.tradition !== undefined ? { tradition: raw.tradition as CustomItemGrantedSpell['tradition'] } : {}),
            ...(raw.needsInvestment !== undefined ? { needsInvestment: raw.needsInvestment as boolean } : {}),
        };
        const key = JSON.stringify([grant.spellId, grant.rank ?? spell.rank, grant.frequency, grant.tradition ?? null, grant.needsInvestment !== false]);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(grant);
    }
    return out;
}

function limitedText(value: unknown, max: number): string {
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function limitedId(value: unknown, fallback: string): string {
    const id = typeof value === 'string' ? value.trim().slice(0, 60) : '';
    return id || fallback;
}

/** Valid `bonus` selector: one of the fixed ones or `skill-<slug>`. */
export function isCustomBonusSelector(value: unknown): value is string {
    return typeof value === 'string'
        && ((CUSTOM_BONUS_SELECTORS as readonly string[]).includes(value) || /^skill-[a-z0-9]+(-[a-z0-9]+)*$/.test(value) && value.length <= 50);
}

export function sanitizeCustomActivations(value: unknown): CustomItemActivation[] {
    if (!Array.isArray(value)) return [];
    const out: CustomItemActivation[] = [];
    const ids = new Set<string>();
    for (const entry of value) {
        if (out.length >= CUSTOM_ITEM_LIMITS.activations) break;
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const raw = entry as Record<string, unknown>;
        const name = limitedText(raw.name, CUSTOM_ITEM_LIMITS.name);
        if (!name) continue;
        let id = limitedId(raw.id, `act-${out.length + 1}`);
        while (ids.has(id)) id = `${id}-${out.length + 1}`;
        ids.add(id);
        const freq = raw.frequency && typeof raw.frequency === 'object' && !Array.isArray(raw.frequency) ? raw.frequency as Record<string, unknown> : undefined;
        const per = CUSTOM_ACTIVATION_PERIODS.find(p => p === freq?.per);
        const max = Math.floor(storedNumber(freq?.max, 0));
        const trigger = limitedText(raw.trigger, CUSTOM_ITEM_LIMITS.short);
        const requirements = limitedText(raw.requirements, CUSTOM_ITEM_LIMITS.short);
        out.push({
            id,
            name,
            actions: CUSTOM_ACTIVATION_ACTIONS.find(a => a === raw.actions) ?? 'none',
            traits: sanitizeCustomTraits(raw.traits),
            ...(trigger ? { trigger } : {}),
            ...(requirements ? { requirements } : {}),
            ...(per && max >= 1 ? { frequency: { max: Math.min(CUSTOM_ITEM_LIMITS.uses, max), per } } : {}),
            description: limitedText(raw.description, CUSTOM_ITEM_LIMITS.text),
        });
    }
    return out;
}

function sanitizeCustomTraits(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    const traits = value
        .filter((t): t is string => typeof t === 'string')
        .map(customTrait)
        .filter(Boolean);
    return [...new Set(traits)];
}

export function sanitizeCustomModifiers(value: unknown): CustomItemModifier[] {
    if (!Array.isArray(value)) return [];
    const out: CustomItemModifier[] = [];
    const ids = new Set<string>();
    for (const entry of value) {
        if (out.length >= CUSTOM_ITEM_LIMITS.modifiers) break;
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const raw = entry as Record<string, unknown>;
        const kind = CUSTOM_MODIFIER_KINDS.find(k => k === raw.kind);
        if (!kind) continue;
        let id = limitedId(raw.id, `mod-${out.length + 1}`);
        while (ids.has(id)) id = `${id}-${out.length + 1}`;
        const numeric = Math.trunc(storedNumber(raw.value, 0));
        const value99 = Math.max(-CUSTOM_ITEM_LIMITS.value, Math.min(CUSTOM_ITEM_LIMITS.value, numeric));
        let modifier: CustomItemModifier | undefined;
        if (kind === 'bonus') {
            const selector = typeof raw.selector === 'string' ? raw.selector.trim().toLowerCase() : '';
            if (!isCustomBonusSelector(selector) || value99 === 0) continue;
            modifier = { id, kind, selector, bonusType: CUSTOM_BONUS_TYPES.find(b => b === raw.bonusType) ?? 'untyped', value: value99 };
        } else if (kind === 'resistance' || kind === 'weakness') {
            const damageType = typeof raw.damageType === 'string' ? raw.damageType.trim().toLowerCase().replace(/\s+/g, '-') : '';
            if (!/^[a-z][a-z-]{0,29}$/.test(damageType) || value99 <= 0) continue;
            modifier = { id, kind, damageType, value: value99 };
        } else if (kind === 'sense') {
            const sense = (CUSTOM_SENSES as readonly string[]).find(s => s === raw.sense);
            if (!sense) continue;
            const vision = sense === 'low-light-vision' || sense === 'darkvision' || sense === 'greater-darkvision';
            const range = Math.max(0, Math.min(CUSTOM_ITEM_LIMITS.range, Math.trunc(storedNumber(raw.range, 0))));
            modifier = {
                id, kind, sense,
                ...(vision ? {} : { acuity: CUSTOM_SENSE_ACUITIES.find(a => a === raw.acuity) ?? 'imprecise', ...(range > 0 ? { range } : {}) }),
            };
        } else {
            const move = CUSTOM_MOVE_TYPES.find(m => m === raw.move);
            const speed = Math.max(0, Math.min(CUSTOM_ITEM_LIMITS.range, numeric));
            if (!move || speed <= 0) continue;
            modifier = { id, kind, move, value: speed };
        }
        ids.add(id);
        out.push(modifier);
    }
    return out;
}

/** Validates `EquippedItem.customState` against the activations of the item. */
export function sanitizeCustomState(value: unknown): CustomItemState | undefined {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
    const raw = value as Record<string, unknown>;
    const uses: Record<string, number> = {};
    if (raw.uses && typeof raw.uses === 'object' && !Array.isArray(raw.uses)) {
        for (const [id, count] of Object.entries(raw.uses as Record<string, unknown>)) {
            const n = Math.floor(storedNumber(count, 0));
            if (n > 0) uses[id.slice(0, 70)] = Math.min(CUSTOM_ITEM_LIMITS.uses, n); // 70: `mat:` + an activation id (60)
        }
    }
    const lastReset = storedNumber(raw.lastReset, NaN);
    const spellUses: Record<string, number> = {};
    for (const [key, count] of Object.entries(storedRecord(raw.spellUses)).slice(0, CUSTOM_ITEM_LIMITS.grantedSpells)) {
        if (key.length > 256 || typeof count !== 'number' || !Number.isFinite(count) || count <= 0) continue;
        spellUses[key] = Math.min(CUSTOM_ITEM_LIMITS.uses, Math.floor(count));
    }
    return { uses, ...(Object.keys(spellUses).length ? { spellUses } : {}), ...(Number.isFinite(lastReset) ? { lastReset } : {}) };
}

/** Validates the stored `custom` data of an inventory entry; undefined when it is not a usable object. */
export function sanitizeCustomItem(value: unknown): CustomItemData | undefined {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
    const raw = value as Record<string, unknown>;
    const category = CUSTOM_ITEM_CATEGORIES.find(c => c === raw.category) ?? 'equipment';
    const activations = sanitizeCustomActivations(raw.activations);
    const modifiers = sanitizeCustomModifiers(raw.modifiers);
    const grantedSpells = sanitizeCustomGrantedSpells(raw.grantedSpells);
    const effects = (Array.isArray(raw.effects) ? raw.effects : []).map(sanitizeCustomEffect).filter((e): e is CustomEffect => !!e);
    return {
        ...(effects.length ? { effects } : {}),
        ...(activations.length ? { activations } : {}),
        ...(modifiers.length ? { modifiers } : {}),
        ...(grantedSpells.length ? { grantedSpells } : {}),
        ...(raw.investable === true ? { investable: true } : {}),
        description: typeof raw.description === 'string' ? raw.description : '',
        level: Math.max(0, Math.floor(storedNumber(raw.level, 0))),
        priceGp: Math.max(0, storedNumber(raw.priceGp, 0)),
        category,
        rarity: typeof raw.rarity === 'string' && raw.rarity ? raw.rarity : 'common',
        traits: Array.isArray(raw.traits) ? raw.traits.filter((t): t is string => typeof t === 'string') : [],
        ...(typeof raw.usage === 'string' && raw.usage ? { usage: raw.usage } : {}),
    };
}

/**
 * The picks of a stored feat entry as the array the app reads (`CharacterFeat.choices`): an imported or old sheet may hold an object (`{}`) or another
 * value, which crashed every reader that iterates it. An object with numeric keys keeps its values in key order; anything else that is not an array
 * is empty; the elements of an array are text (a number becomes its text, anything else ''). A valid array comes back as the same array.
 */
export function normalizeStoredFeatChoices(value: unknown): string[] | undefined {
    if (value === undefined) return undefined;
    const list: unknown[] = Array.isArray(value) ? value
        : value && typeof value === 'object' ? Object.entries(value).filter(([key]) => /^\d+$/.test(key)).sort((a, b) => Number(a[0]) - Number(b[0])).map(([, v]) => v)
        : [];
    return Array.isArray(value) && value.every(v => typeof v === 'string') ? value as string[]
        : list.map(v => (typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : ''));
}

/** Feats (slug and Foundry `_id`) whose rank was a box and is now automatic (errataSystem, `dropRankChoices`), with how many boxes */
const FORMER_RANK_BOXES: Record<string, number> = {
    'linguist-dedication': 1, u6SDVWbzHnBBPNMo: 1, 'red-mantis-assassin-dedication': 1, UuPZ7drPBnSmI8Eo: 1,
    'animal-actor': 1, pShjDoTqAdX1m3DK: 1, 'dandy-dedication': 2, '4M5zIlJ8EvjQDtg9': 2,
};

/** The entry without the picks of its removed rank boxes, which were the first ones: the other picks move up. */
function withoutRankPick(entry: CharacterFeat): CharacterFeat {
    const boxes = FORMER_RANK_BOXES[entry.featId] ?? 0;
    if (boxes === 0) return entry;
    const choices = entry.choices ?? [];
    let picks = 0; // '1' trained, '2' expert, '' never picked
    while (picks < boxes && picks < choices.length && ['1', '2', ''].includes(choices[picks])) picks++;
    const isRank = (key: string) => /(^|_)(rank|deceptionRank|societyRank)(_\d+)?$/.test(key);
    // An alias ends with the position of its box, which counted the rank boxes: it moves up too. None of these feats has
    // more than one pick of its own, so on a sheet saved since then no position reaches `boxes` and nothing moves twice
    const moved = (key: string) => key.replace(/_(\d+)$/, (suffix, n) => (Number(n) >= boxes ? `_${Number(n) - boxes}` : suffix));
    // (the map can hold the rank with no pick saved at all)
    if (picks === 0 && Object.keys(entry.choiceMap ?? {}).every(key => !isRank(key) && moved(key) === key)) return entry;
    const choiceMap = entry.choiceMap && Object.fromEntries(Object.entries(entry.choiceMap).flatMap(([key, value]) => (isRank(key) ? [] : [[moved(key), value]])));
    return { ...entry, choices: choices.slice(picks), ...(choiceMap ? { choiceMap } : {}) };
}

/**
 * Dedications that showed a «skill of your choice» box their text does not give (featSkillGrants), with how many choices of their
 * own they keep: the saved pick trains nothing, and its name would stay written under the feat.
 */
const FORMER_SKILL_BOXES: Record<string, number> = {
    'linguist-dedication': 0, u6SDVWbzHnBBPNMo: 0, 'field-propagandist-dedication': 0, UFghSYXiBJIDV0jI: 0,
    'shieldmarshal-dedication': 0, '3SGS0chf3SKosG5H': 0, 'runescarred-dedication': 0, luKAFJAvdbAgEwV7: 0,
    'guerrilla-dedication': 1, EVgqBU9BsEdPlRxD: 1,
    // Marshal (the skill) and Captivator (the skill and two cantrips): «trained or expert», no other skill
    'marshal-dedication': 1, MYzRfNExDYp25rro: 1, 'captivator-dedication': 3, IrxtH1BFlUOS0DnQ: 3,
};

function withoutSkillPick(entry: CharacterFeat): CharacterFeat {
    const own = FORMER_SKILL_BOXES[entry.featId];
    // The box was saved as `grantPick_N`, and before the curated grants as `additionalSkill` / `conditionalSkill_…`
    const stale = Object.keys(entry.choiceMap ?? {}).filter(key => /(^|_)(grantPick|additionalSkill|conditionalSkill)(_|$)/.test(key));
    if (own === undefined || ((entry.choices?.length ?? 0) <= own && stale.length === 0)) return entry;
    const choiceMap = entry.choiceMap && Object.fromEntries(Object.entries(entry.choiceMap).filter(([key]) => !stale.includes(key)));
    return { ...entry, choices: (entry.choices ?? []).slice(0, own), ...(choiceMap ? { choiceMap } : {}) };
}

/** Marshal Dedication saved the data's typo for «Intimidation, trained» (errataSystem): the option now has the right value */
function withoutMarshalTypo(entry: CharacterFeat): CharacterFeat {
    if (entry.featId !== 'marshal-dedication' && entry.featId !== 'MYzRfNExDYp25rro') return entry;
    const fix = (v: string) => (v === 'imtimidation-trained' ? 'intimidation-trained' : v);
    if (![...(entry.choices ?? []), ...Object.values(entry.choiceMap ?? {})].includes('imtimidation-trained')) return entry;
    return {
        ...entry,
        ...(entry.choices ? { choices: entry.choices.map(fix) } : {}),
        ...(entry.choiceMap ? { choiceMap: Object.fromEntries(Object.entries(entry.choiceMap).map(([k, v]) => [k, fix(v)])) } : {}),
    };
}

/** The character with every feat entry's `choices` normalized (normalizeStoredFeatChoices); the same object when nothing needs it. */
export function normalizeFeatEntries(character: Character): Character {
    if (!Array.isArray(character.feats)) return character;
    let changed = false;
    const feats = character.feats.map(entry => {
        if (!entry || typeof entry !== 'object') return entry;
        const choices = normalizeStoredFeatChoices((entry as { choices?: unknown }).choices);
        const migrated = withoutMarshalTypo(withoutSkillPick(withoutRankPick(choices === entry.choices ? entry : { ...entry, choices })));
        if (migrated === entry) return entry;
        changed = true;
        return migrated;
    });
    return changed ? { ...character, feats } : character;
}

function storedNumber(value: unknown, fallback: number): number {
    const number = typeof value === 'string' && value.trim() ? Number(value) : value;
    return typeof number === 'number' && Number.isFinite(number) ? number : fallback;
}

/** A count of uses or points: a whole number from 0 up */
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** Switched-on library effects from a save or an imported file: only entries with id and effect, only fields of the right type */
function sanitizeActiveEffects(value: unknown): ActiveEffect[] {
    if (!Array.isArray(value)) return [];
    return (value as ActiveEffect[]).filter(effect => typeof effect?.id === 'string' && typeof effect?.effectId === 'string')
        .map(effect => ({
            id: effect.id,
            // Un effetto accettato prima che la voce passasse a regole scritte a mano → libreria punta all'id nuovo (altrimenti non ha piu' definizione)
            effectId: MIGRATED_EFFECT_IDS[effect.effectId] ?? effect.effectId,
            ...(typeof effect.rank === 'number' && Number.isFinite(effect.rank) ? { rank: effect.rank } : {}),
            ...(effect.choices && typeof effect.choices === 'object' ? { choices: Object.fromEntries(Object.entries(effect.choices).filter(([, v]) => typeof v === 'string')) } : {}),
            ...(effect.fromAlly && typeof effect.fromAlly.uid === 'string' && typeof effect.fromAlly.key === 'string'
                ? { fromAlly: {
                    uid: effect.fromAlly.uid,
                    name: typeof effect.fromAlly.name === 'string' ? effect.fromAlly.name : '',
                    key: effect.fromAlly.key,
                    ...(effect.fromAlly.unconfirmed === true ? { unconfirmed: true } : {}),
                } }
                : {}),
            ...(typeof effect.roundsRemaining === 'number' && Number.isFinite(effect.roundsRemaining) ? { roundsRemaining: effect.roundsRemaining } : {}),
            ...(effect.ownTurnEnded === true ? { ownTurnEnded: true } : {}),
            ...(effect.seenTurn === true ? { seenTurn: true } : {}),
            ...(effect.expiry === 'turn-end' ? { expiry: 'turn-end' as const } : {}),
            ...(effect.rankFixed === true ? { rankFixed: true } : {}),
            ...(effect.persistent === true ? { persistent: true } : {}), ...(effect.eternal === true ? { eternal: true } : {}),
            ...(typeof effect.hp === 'number' && Number.isFinite(effect.hp) ? { hp: Math.max(0, Math.floor(effect.hp)) } : {}),
        }));
}

/** `minionStates` from a save or an imported file; undefined when nothing is left (Firestore refuses `undefined` fields: none is written) */
function sanitizeMinionStates(value: unknown): Character['minionStates'] {
    const out: NonNullable<Character['minionStates']> = {};
    for (const [id, raw] of Object.entries(storedRecord(value))) {
        const state = storedRecord(raw);
        const effects = sanitizeActiveEffects(state.effects);
        const conditions = (Array.isArray(state.conditions) ? state.conditions as MinionCondition[] : [])
            .filter(condition => typeof condition?.id === 'string')
            .map(condition => ({
                id: condition.id,
                ...(typeof condition.value === 'number' && Number.isFinite(condition.value) ? { value: condition.value } : {}),
                ...(typeof condition.duration === 'number' && Number.isFinite(condition.duration) ? { duration: condition.duration } : {}),
            }));
        const ticks = (Array.isArray(state.ticks) ? state.ticks : []).filter((tick): tick is string => typeof tick === 'string');
        if (effects.length === 0 && conditions.length === 0 && ticks.length === 0) continue;
        out[id] = { ...(effects.length ? { effects } : {}), ...(conditions.length ? { conditions } : {}), ...(ticks.length ? { ticks } : {}) };
    }
    return Object.keys(out).length > 0 ? out : undefined;
}

/** Stato di un bastone (`EquippedItem.staff`) da un salvataggio o da un file importato: solo numeri interi non negativi, mai un oggetto con altra forma */
function cleanStaff(value: unknown): EquippedItem['staff'] | undefined {
    const raw = storedRecord(value);
    const whole = (n: unknown, max: number) => Math.min(max, Math.max(0, Math.floor(storedNumber(n, 0))));
    // Cariche messe da un altro preparatore («preparato da un altro»): il bastone non è «preparato» da chi lo tiene, ma le cariche inserite a mano restano
    const external = whole(storedRecord(raw.external).max, 99);
    if (raw.prepared !== true && external === 0) return undefined;
    const slot = storedRecord(raw.slot);
    const hasSlot = typeof slot.rank === 'number' && typeof slot.index === 'number';
    return {
        ...(raw.prepared === true ? { prepared: true } : {}),
        spent: whole(raw.spent, 99),
        ...(external > 0 ? { external: { max: external } } : {}),
        ...(whole(raw.bonus, 10) > 0 ? { bonus: whole(raw.bonus, 10) } : {}),
        ...(hasSlot ? { slot: { rank: whole(slot.rank, 10), index: whole(slot.index, 99) } } : {}),
    };
}

/** Stato di Trick Magic Item di un oggetto (`EquippedItem.trick`) da un salvataggio o da un file importato: solo tre indicatori veri/falsi */
function cleanTrick(value: unknown): ItemTrickState | undefined {
    const raw = storedRecord(value);
    const trick = { ...(raw.ready === true ? { ready: true } : {}), ...(raw.failed === true ? { failed: true } : {}), ...(raw.locked === true ? { locked: true } : {}) };
    return Object.keys(trick).length ? trick : undefined;
}

const BATTLE_FORM_SOURCES: ReadonlyArray<BattleFormState['source']> = ['spell', 'untamed-form', 'feat', 'item'];

/** Stored battle form state, cleaned: an unusable value (no form id, rank not a positive whole number) gives undefined; picks keep only string pairs; a non-positive or non-numeric timer means no expiry */
export function sanitizeBattleFormState(raw: unknown): BattleFormState | undefined {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
    const s = raw as Record<string, unknown>;
    if (typeof s.formId !== 'string' || !s.formId) return undefined;
    const rank = typeof s.rank === 'number' ? Math.trunc(s.rank) : NaN;
    if (!Number.isFinite(rank) || rank < 1) return undefined;
    const choices = typeof s.choices === 'object' && s.choices !== null && !Array.isArray(s.choices)
        ? Object.fromEntries(Object.entries(s.choices as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string'))
        : undefined;
    const rounds = typeof s.roundsRemaining === 'number' && Number.isFinite(s.roundsRemaining) && s.roundsRemaining > 0 ? Math.trunc(s.roundsRemaining) : undefined;
    const tempHpGranted = typeof s.tempHpGranted === 'number' && Number.isFinite(s.tempHpGranted) && s.tempHpGranted > 0 ? Math.trunc(s.tempHpGranted) : undefined;
    return {
        formId: s.formId,
        rank,
        ...(choices && Object.keys(choices).length > 0 ? { choices } : {}),
        source: BATTLE_FORM_SOURCES.includes(s.source as BattleFormState['source']) ? s.source as BattleFormState['source'] : 'spell',
        ...(typeof s.grantedBy === 'string' && s.grantedBy ? { grantedBy: s.grantedBy } : {}),
        ...(rounds !== undefined && rounds > 0 ? { roundsRemaining: rounds } : {}),
        ...(tempHpGranted !== undefined && tempHpGranted > 0 ? { tempHpGranted } : {}),
        ...(tempHpGranted !== undefined && tempHpGranted > 0 && s.tempHpStacked === true ? { tempHpStacked: true } : {}),
        ...(typeof s.startedAt === 'string' && s.startedAt ? { startedAt: s.startedAt } : {}),
    };
}

/**
 * Id di effetti attivi rinominati: Scudi Frantumati (Shattershields) era una voce a regole scritte a mano del catalogo alleati
 * (`ally-rules:<chiave>`), dal Lotto 3 degli impulsi e' l'effetto di libreria `6hh788S8hznyD66m`.
 */
const MIGRATED_EFFECT_IDS: Readonly<Record<string, string>> = {
    'ally-rules:ability:kineticist:shattershields': '6hh788S8hznyD66m',
};

/** The saved record of the Custom Pack temporary HP; undefined when it is broken (the sheet opens as one saved before the field). */
function storedCustomTempHp(value: unknown): HitPoints['customTempHp'] {
    const { source, shown, other, spent } = storedRecord(value);
    const valid = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
    if (!valid(shown) || (source !== undefined && typeof source !== 'string')) return undefined;
    const kept = (Array.isArray(spent) ? spent : []).map(storedRecord).flatMap(({ id, max, current }) =>
        typeof id === 'string' && valid(max) && valid(current) && current < max ? [{ id, max, current }] : []);
    return { shown, ...(source !== undefined ? { source } : {}), ...(valid(other) && other > 0 ? { other } : {}), ...(kept.length ? { spent: kept } : {}) };
}

/**
 * Migration utility to ensure backwards compatibility
 * Adds missing fields to existing characters loaded from localStorage
 */
/**
 * The weapon bound to an Exemplar weapon ikon and to the Champion's Blessed Armament used to be saved as the CATALOG id of the weapon, so two copies
 * shared it; it is the `instanceId` of one inventory entry. A catalog id becomes the first entry of that item, the one in hand first. A value no entry
 * answers to stays as it is (a choice is never deleted). Idempotent: an instanceId finds no item with that id. Needs the entries' instanceIds.
 */
function migrateBoundWeapons(character: Character): void {
    const equipment = character.equipment ?? [];
    const entryOf = (value: string): string => {
        if (equipment.some(item => item.instanceId === value)) return value;
        const copies = equipment.filter(item => item.id === value);
        return (copies.find(item => item.wielded) ?? copies[0])?.instanceId ?? value;
    };
    const weaponItems = character.exemplarIkons?.weaponItems;
    if (weaponItems) {
        character.exemplarIkons = {
            ...character.exemplarIkons!,
            weaponItems: Object.fromEntries(Object.entries(weaponItems).map(([ikon, value]) => [ikon, entryOf(value)])),
        };
    }
    const armament = character.championData?.blessedArmament;
    if (armament?.itemId) {
        character.championData = { ...character.championData, blessedArmament: { ...armament, itemId: entryOf(armament.itemId) } };
    }
}

/**
 * Materiali legacy salvati che si riscrivono con l'id Remaster: darkwood è il nome pre-Remaster di duskwood (stesse regole via
 * `canonicalMaterialId`, stesso prezzo e livello via `materialPrices.ts`), e la voce legacy nel menu dei materiali compariva
 * accanto a duskwood con lo stesso nome «Legno Crepuscolare». Mithral resta: ha un nome suo («Mitral», decisione utente).
 */
const LEGACY_SAVED_MATERIALS: Readonly<Record<string, SpecialMaterial>> = { darkwood: 'duskwood' };

/** Foundry `_id` of Drained, how the sheet stores the condition (older sheets: the slug) */
const DRAINED_CONDITION_ID = '4D2KBtexWXa6oUMR';

/** Personalizzazione con il materiale legacy riscritto (idempotente: senza materiale legacy restituisce lo stesso oggetto). */
function migrateLegacyMaterial<T>(customization: T): T {
    const material = (customization as { material?: unknown } | null | undefined)?.material;
    if (typeof material !== 'string' || !Object.prototype.hasOwnProperty.call(LEGACY_SAVED_MATERIALS, material)) return customization;
    return { ...customization, material: LEGACY_SAVED_MATERIALS[material] };
}

/** Inventory and its references migrate together, even when custom definitions prevent saving a recalculation. */
export function migrateStoredInventory(character: Character): void {
    migrateInventory(character, isGameDataReady() ? { withCatalogStorage, isInventoryContainer } : undefined);
    migrateBoundWeapons(character);

    // Worn armor / carried shield: pin the exact inventory copy. Legacy sheets (no instance id) point at the first
    // entry with that game id, i.e. the copy every reader already used; a stale id (entry deleted/changed) is dropped.
    for (const [idKey, instanceKey] of [['equippedArmor', 'equippedArmorInstanceId'], ['equippedShield', 'equippedShieldInstanceId']] as const) {
        const gameId = character[idKey];
        const current = character[instanceKey];
        const exact = gameId && current ? character.equipment.find(i => i.instanceId === current && i.id === gameId) : undefined;
        if (exact) continue;
        const first = gameId ? character.equipment.find(i => i.id === gameId) : undefined;
        if (first?.instanceId) character[instanceKey] = first.instanceId;
        else delete character[instanceKey];
    }

    // Older sheets could show the same copy both in use and inside a container.
    for (const item of character.equipment) {
        if (!item.containerId) continue;
        const inDefense = item.instanceId && (item.instanceId === character.equippedArmorInstanceId || item.instanceId === character.equippedShieldInstanceId);
        if (inDefense || item.worn || item.invested || item.wielded) delete item.containerId;
    }
}

/** Also used when creating a bonus entry without a selectable slot (Aquatic Adaptation). */
export function withDefaultFeatSlot(feat: CharacterFeat): CharacterFeat {
    // Older saves use the source as the slot type, even for entries outside the selectable slots.
    return feat.slotType ? feat : { ...feat, slotType: feat.source as CharacterFeat['slotType'] };
}

export function migrateCharacter(data: object | null | undefined): Character {
    // Start from a complete empty character so fields missing in old/foreign data
    // (conditions, buffs, skills, ...) get safe defaults instead of crashing the UI.
    const defaults = createEmptyCharacter();
    const character = { ...defaults, ...data } as Character;
    // Import can run before the pack is available. Leave adoption to prepareStoredCharacter.
    if (storedRecord(data).customBackgroundGrantMigrated !== true) delete character.customBackgroundGrantMigrated;
    for (const key of Object.keys(defaults) as (keyof Character)[]) {
        const fallback = defaults[key];
        const value = character[key];
        const fields = character as unknown as Record<string, unknown>;
        if (Array.isArray(fallback)) {
            fields[key] = Array.isArray(value) ? value.filter(entry => entry != null) : fallback;
        } else if (fallback && typeof fallback === 'object') {
            fields[key] = { ...fallback, ...storedRecord(value) };
        } else if (typeof fallback === 'string' && typeof value !== 'string') {
            fields[key] = fallback;
        }
    }
    character.level = Math.max(1, Math.min(20, Math.floor(storedNumber(character.level, defaults.level))));
    character.feats = normalizeFeatEntries(character).feats;
    if (character.lastInitiativeClear !== undefined) {
        const { sessionCode, initiativeClearedAt } = storedRecord(character.lastInitiativeClear);
        if (typeof sessionCode === 'string' && sessionCode.trim() && typeof initiativeClearedAt === 'number'
            && Number.isSafeInteger(initiativeClearedAt) && initiativeClearedAt > 0) {
            character.lastInitiativeClear = { sessionCode, initiativeClearedAt };
        } else {
            delete character.lastInitiativeClear;
        }
    }
    character.heroPoints = storedNumber(character.heroPoints, 1);
    if (character.xp != null) character.xp = storedNumber(character.xp, 0);
    for (const ability of Object.keys(defaults.abilityScores) as AbilityName[]) {
        character.abilityScores[ability] = storedNumber(character.abilityScores[ability], 10);
    }
    for (const field of ['current', 'max', 'temporary'] as const) {
        character.hitPoints[field] = storedNumber(character.hitPoints[field], 0);
    }
    // A null/invalid override is absence, not an override of the calculated max.
    const maxOverride = storedNumber(character.hitPoints.maxOverride, NaN);
    character.hitPoints.maxOverride = Number.isFinite(maxOverride) && maxOverride > 0 ? maxOverride : undefined;
    if (!character.hitPoints.maxOverride || !Number.isFinite(character.hitPoints.calculatedMax)) delete character.hitPoints.calculatedMax;
    const dormantHp = storedNumber(character.hitPoints.dormantCurrent, NaN);
    if (Number.isFinite(dormantHp) && dormantHp >= 0) character.hitPoints.dormantCurrent = dormantHp;
    else delete character.hitPoints.dormantCurrent;
    for (const field of ['dormantShown', 'dormantDrained'] as const) {
        const value = storedNumber(character.hitPoints[field], NaN);
        if (Number.isFinite(value) && value >= 0) character.hitPoints[field] = value;
        else delete character.hitPoints[field];
    }
    const lowerHp = character.hitPoints.dormantLower;
    if (!Array.isArray(lowerHp) || !lowerHp.every(e => Number.isFinite(e?.upTo) && Number.isFinite(e.hp))) delete character.hitPoints.dormantLower;
    if (character.hitPoints.dormantFull !== true) delete character.hitPoints.dormantFull;
    const view = character.hitPoints.dormantView;
    if (view && Number.isFinite(view.fullCurrent) && Number.isFinite(view.fullMax)
        && Number.isFinite(view.current) && Number.isFinite(view.max) && view.current >= 0 && view.current <= view.max
        && view.max > 0 && [view.drainedValue, view.dormantCurrent, view.dormantShown, view.dormantDrained]
            .every(v => v === undefined || (Number.isFinite(v) && v >= 0))
        && (view.dormantLower === undefined || (Array.isArray(view.dormantLower)
            && view.dormantLower.every(e => Number.isFinite(e?.upTo) && Number.isFinite(e.hp) && e.hp >= 0)))
        && (view.dormantFull === undefined || view.dormantFull === true)) {
        character.hitPoints.dormantView = view;
    } else delete character.hitPoints.dormantView;
    // A stored Drained without its paid value comes from a sheet saved before the app took the HP: opening it takes none
    const storedDrained = character.conditions.find(c => c.id === 'drained' || c.id === DRAINED_CONDITION_ID);
    const drained = storedNumber(character.hitPoints.drainedValue ?? storedDrained?.value ?? (storedDrained && 1), 0);
    if (drained > 0) character.hitPoints.drainedValue = drained;
    else delete character.hitPoints.drainedValue;
    const customTempHp = storedCustomTempHp(character.hitPoints.customTempHp);
    if (customTempHp) character.hitPoints.customTempHp = customTempHp;
    else delete character.hitPoints.customTempHp;
    const dormantResources = Array.isArray(character.dormantResources) ? character.dormantResources.filter(r =>
        typeof r?.id === 'string' && isCount(r.max) && isCount(r.current) && r.current < r.max) : [];
    if (character.dormantStudiousCapacity === true && !dormantResources.some(r => r.id === 'bard-studious-capacity')) {
        dormantResources.push({ id: 'bard-studious-capacity', frequency: 'daily', max: 1, current: 0 });
    }
    delete character.dormantStudiousCapacity;
    if (dormantResources.length) character.dormantResources = dormantResources;
    else delete character.dormantResources;
    const currency = storedRecord((data as Partial<Character> | null | undefined)?.currency);
    for (const coin of ['cp', 'sp', 'gp', 'pp'] as const) {
        // Missing denominations in an import are zero; do not add starting gold.
        character.currency[coin] = storedNumber(currency[coin], 0);
    }
    character.speed.land = storedNumber(character.speed.land, defaults.speed.land);
    for (const movement of ['swim', 'climb', 'fly', 'burrow', 'earth', 'incorporeal'] as const) {
        if (character.speed[movement] !== undefined) {
            const value = storedNumber(character.speed[movement], NaN);
            if (Number.isFinite(value)) character.speed[movement] = value;
            else delete character.speed[movement];
        }
    }
    character.armorClass.base = storedNumber(character.armorClass.base, 10);
    character.armorClass.itemBonus = storedNumber(character.armorClass.itemBonus, 0);
    const abilities = Object.keys(defaults.abilityScores);
    const isAbility = (entry: unknown): entry is AbilityName => typeof entry === 'string' && abilities.includes(entry);
    const boosts = (value: unknown): AbilityName[] => Array.isArray(value) ? value.filter(isAbility) : [];
    // boostActions uses '' in AbilityName[] for an empty slot, even after a single named pick.
    const savedBackground: unknown[] = Array.isArray(character.abilityBoosts.background) ? character.abilityBoosts.background : [];
    const background = character.backgroundId && isGameDataReady()
        ? getBackgroundById(character.backgroundId) : undefined;
    const backgroundBoosts = background?.boosts;
    function migrateBackgroundBoosts(): AbilityName[] {
        if (!savedBackground.length) return [];
        // Until the data is available we cannot tell which positions matter.
        if (!backgroundBoosts) return savedBackground.filter(b => b === '' || isAbility(b)) as AbilityName[];

        const options = backgroundBoosts.filter(isAbility);
        const freeCount = backgroundBoosts.filter(b => b === 'free').length;
        const picks = [...new Set(boosts(savedBackground))];
        // These slots depend on the current sign, deity or allowed group. Keep positions
        // (including a free pick made first) and let the boost reader mask dormant picks.
        if (backgroundBoostRule(background?.id)
            && savedBackground.length <= 2 && savedBackground.every(b => b === '' || isAbility(b))) {
            return [...savedBackground] as AbilityName[];
        }
        if (!options.length) return picks.slice(0, freeCount);

        const forced = options.length === 1 ? options[0] : undefined;
        const [first, second] = savedBackground;
        // A blank first slot lets the recalculator supply the forced boost. Never repeat it in slot 1.
        const validFirst = first === '' || (isAbility(first) && options.includes(first));
        const validSecond = savedBackground.length === 1 || second === ''
            || (freeCount > 0 && isAbility(second) && second !== first && second !== forced);
        if (savedBackground.length <= 2 && validFirst && validSecond) {
            return [...savedBackground] as AbilityName[];
        }

        // Repair foreign lists. The Hunted has two identical option groups flattened by the loader.
        const allowed = picks.filter(b => options.includes(b));
        const groupSize = new Set(options).size;
        if (!freeCount && options.length === 2 * groupSize && options.slice(groupSize).every((b, i) => b === options[i])) {
            return allowed.slice(0, 2);
        }
        const named = forced ?? allowed[0];
        const result = named ? [named] : [];
        if (!freeCount) return result;
        // Prefer a valid free pick already in its slot, then recover a displaced one.
        const free = isAbility(second) && second !== named ? second : picks.find(b => b !== named);
        return free ? [named ?? ('' as AbilityName), free] : result;
    }
    character.abilityBoosts.background = migrateBackgroundBoosts();
    character.abilityBoosts.ancestry = boosts(character.abilityBoosts.ancestry);
    character.abilityBoosts.free = boosts(character.abilityBoosts.free);
    character.abilityBoosts.levelUp = Object.fromEntries(Object.entries(storedRecord(character.abilityBoosts.levelUp))
        .map(([level, value]) => [level, boosts(value)]));
    character.skillIncreases = Object.fromEntries(Object.entries(character.skillIncreases)
        .filter(([, value]) => typeof value === 'string'));
    sanitizeCustomSlots(character);
    character.intBonusSkills = Object.fromEntries(Object.entries(character.intBonusSkills)
        .map(([level, value]) => [level, Array.isArray(value) ? value.filter(skill => typeof skill === 'string') : []]));
    character.skills = character.skills.filter(skill => typeof skill?.name === 'string');
    character.conditions = character.conditions.filter(condition => typeof condition?.id === 'string');
    character.equipment = character.equipment.filter(item => typeof item?.id === 'string').map(item => {
        const { custom, customState, grantedSpellCasts, staff, trick, affixedTo, ...rest } = item;
        const cleanCustom = sanitizeCustomItem(custom);
        const quantity = storedNumber(item.quantity, 1);
        // customState also holds the uses of a homebrew material's activations on official weapons / armor / shields
        const material = (item.customization as { material?: unknown } | undefined)?.material;
        const cleanState = cleanCustom || (typeof material === 'string' && material.startsWith('custom:')) ? sanitizeCustomState(customState) : undefined;
        const cleanCasts = Object.fromEntries(Object.entries(storedRecord(grantedSpellCasts)).slice(0, 20)
            .filter(([, n]) => typeof n === 'number' && Number.isFinite(n) && n > 0)
            .map(([id, n]) => [id.slice(0, 60), Math.min(99, Math.floor(n as number))]));
        return {
            ...rest,
            ...(rest.customization ? { customization: migrateLegacyMaterial(rest.customization) } : {}),
            ...(Object.keys(cleanCasts).length ? { grantedSpellCasts: cleanCasts } : {}),
            ...(typeof affixedTo === 'string' && affixedTo ? { affixedTo: affixedTo.slice(0, 60) } : {}),
            ...(cleanStaff(staff) ? { staff: cleanStaff(staff) } : {}),
            ...(cleanTrick(trick) ? { trick: cleanTrick(trick) } : {}),
            name: typeof item.name === 'string' ? item.name : item.id,
            bulk: storedNumber(item.bulk, 0),
            quantity: quantity < 0 ? 1 : quantity,
            ...(cleanCustom ? { custom: cleanCustom } : {}),
            ...(cleanState ? { customState: cleanState } : {}),
        };
    });
    const normalizeBuffs = (value: unknown): Buff[] => Array.isArray(value)
        ? (value as Buff[]).filter(buff => typeof buff?.id === 'string').map(buff => ({
            ...buff,
            name: typeof buff.name === 'string' ? buff.name : buff.id,
            bonus: storedNumber(buff.bonus, 0),
            source: typeof buff.source === 'string' ? buff.source : undefined,
        })) : [];
    character.buffs = normalizeBuffs(character.buffs);
    if (character.pausedBuffs != null) character.pausedBuffs = normalizeBuffs(character.pausedBuffs);
    if (character.activeEffects != null) character.activeEffects = sanitizeActiveEffects(character.activeEffects);
    if (character.minionStates != null) {
        const states = sanitizeMinionStates(character.minionStates);
        if (states) character.minionStates = states;
        else delete character.minionStates;
    }
    // Buff degli alleati: stringhe e forme valide; la convalida contro il catalogo la fa getAllyOffers (il catalogo puo' cambiare)
    if (character.suspendedAuras != null) {
        const suspended = Array.isArray(character.suspendedAuras)
            ? [...new Set(character.suspendedAuras.filter((key): key is string => typeof key === 'string'))] : [];
        if (suspended.length > 0) character.suspendedAuras = suspended;
        else delete character.suspendedAuras;
    }
    if (character.manualAllyOffers != null) {
        const offers = Array.isArray(character.manualAllyOffers)
            // Round rovinati (non interi o <= 0): l'offerta si scarta, il default del catalogo vale solo quando si aggiunge
            ? character.manualAllyOffers.filter(offer => typeof offer?.key === 'string'
                && (offer.rounds == null || (typeof offer.rounds === 'number' && Number.isInteger(offer.rounds) && offer.rounds > 0))).map(offer => ({
                key: offer.key,
                ...(typeof offer.rank === 'number' && Number.isFinite(offer.rank) ? { rank: offer.rank } : {}),
                ...(offer.choices && typeof offer.choices === 'object' && !Array.isArray(offer.choices)
                    ? { choices: Object.fromEntries(Object.entries(offer.choices).filter(([, v]) => typeof v === 'string')) } : {}),
                ...(typeof offer.rounds === 'number' ? { rounds: offer.rounds } : {}),
                ...(offer.seenTurn === true ? { seenTurn: true } : {}),
            })) : [];
        if (offers.length > 0) character.manualAllyOffers = offers;
        else delete character.manualAllyOffers;
    }
    character.resistances = character.resistances.filter(entry => typeof entry?.type === 'string')
        .map(entry => ({ ...entry, value: storedNumber(entry.value, 0) }));
    character.immunities = character.immunities.filter(entry => typeof entry?.type === 'string');

    // Spell lists and slot counters in older/partial exports may be null or absent.
    // Keep every valid spell and preparation, including choices above current level.
    // Same pass for the second class's block (Dual Class, `secondarySpellcasting`).
    const sanitizeCasting = (raw: Character['spellcasting']): Character['spellcasting'] => {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
        const casting = { ...raw };
        for (const key of ['knownSpells', 'focusSpells', 'rituals', 'signatureSpells'] as const) {
            casting[key] = Array.isArray(casting[key]) ? casting[key]!.filter(id => typeof id === 'string') : [];
        }
        for (const key of ['preparedSpells', 'innateSpells', 'heightenedSpells'] as const) {
            const entries = casting[key];
            // These collections all identify their spell with spellId.
            (casting as unknown as Record<string, unknown>)[key] = Array.isArray(entries)
                ? entries.filter(entry => typeof entry?.spellId === 'string') : key === 'preparedSpells' ? undefined : [];
        }
        casting.spellSlots = Object.fromEntries(Object.entries(storedRecord(casting.spellSlots)).map(([rank, value]) => {
            const slot = storedRecord(value);
            return [rank, { ...slot, max: storedNumber(slot.max, 0), used: storedNumber(slot.used, 0) }];
        }));
        const dormantSlots = Object.entries(storedRecord(casting.dormantSlotsUsed))
            .filter(([, used]) => typeof used === 'number' && Number.isFinite(used) && used > 0);
        if (dormantSlots.length > 0) casting.dormantSlotsUsed = Object.fromEntries(dormantSlots) as { [rank: number]: number };
        else delete casting.dormantSlotsUsed;
        if (typeof casting.dormantSlotsFor !== 'string' || !casting.dormantSlotsUsed) delete casting.dormantSlotsFor;
        const dormantRestricted = Object.entries(storedRecord(casting.dormantRestrictedUsed))
            .filter(([, used]) => typeof used === 'number' && Number.isFinite(used) && used > 0);
        if (dormantRestricted.length > 0) casting.dormantRestrictedUsed = Object.fromEntries(dormantRestricted) as { [source: string]: number };
        else delete casting.dormantRestrictedUsed;
        if (casting.preparedSlots != null) {
            casting.preparedSlots = Object.fromEntries(Object.entries(storedRecord(casting.preparedSlots)).map(([rank, value]) => [
                rank, Array.isArray(value) ? value.map(entry => {
                    const slot = storedRecord(entry);
                    const { swappedFrom, ...rest } = slot;
                    return { ...rest, spellId: typeof slot.spellId === 'string' ? slot.spellId : null, ...(typeof swappedFrom === 'string' ? { swappedFrom } : {}) };
                }) : [],
            ]));
        } else {
            // Let the existing legacy-preparation migration run for absent data.
            casting.preparedSlots = undefined;
        }
        if (casting.lastPreparedSlots != null) {
            casting.lastPreparedSlots = Object.fromEntries(Object.entries(storedRecord(casting.lastPreparedSlots)).map(([rank, value]) => [
                rank, Array.isArray(value) ? value.map(entry => {
                    const slot = storedRecord(entry);
                    const { expended: _expended, swappedFrom: _swappedFrom, ...rest } = slot;
                    return { ...rest, spellId: typeof slot.spellId === 'string' ? slot.spellId : null };
                }) : [],
            ]));
        }
        if (Array.isArray(casting.dormantInnateSpells)) {
            casting.dormantInnateSpells = casting.dormantInnateSpells.filter(s =>
                typeof s?.spellId === 'string' && Number.isFinite(s.uses) && s.uses >= 0 && s.uses < s.maxUses);
        } else delete casting.dormantInnateSpells;
        if (casting.focusPool != null) {
            const pool = storedRecord(casting.focusPool);
            casting.focusPool = {
                current: storedNumber(pool.current, 0),
                max: storedNumber(pool.max, 0),
                // Preserve the reference pool across reloads at a different maximum.
                ...(typeof pool.dormantCurrent === 'number' && Number.isFinite(pool.dormantCurrent) ? { dormantCurrent: pool.dormantCurrent } : {}),
                ...(typeof pool.dormantMax === 'number' && Number.isFinite(pool.dormantMax) && pool.dormantMax > 0 ? { dormantMax: pool.dormantMax } : {}),
                ...(isCount(pool.dormantNew) && pool.dormantNew > 0 ? { dormantNew: pool.dormantNew } : {}),
                ...(typeof pool.spentBeyondMax === 'number' && Number.isFinite(pool.spentBeyondMax) && pool.spentBeyondMax > 0 ? { spentBeyondMax: pool.spentBeyondMax } : {}),
            };
        }
        const { feats: spentFeats, other: spentOther } = storedRecord(casting.focusSpentSources);
        if (Array.isArray(spentFeats) && spentFeats.every((id): id is string => typeof id === 'string') && isCount(spentOther)) {
            casting.focusSpentSources = { feats: spentFeats, other: spentOther };
        } else delete casting.focusSpentSources;
        return casting;
    };
    character.spellcasting = sanitizeCasting(character.spellcasting);
    if (character.secondarySpellcasting !== undefined) {
        const secondary = sanitizeCasting(character.secondarySpellcasting);
        if (secondary) {
            // The second class's block never holds the shared lists: the pass above fills them with [] when absent
            for (const key of ['focusSpells', 'rituals', 'innateSpells', 'dormantInnateSpells', 'focusPool', 'focusSpentSources'] as const) delete secondary[key];
            for (const key of ['classFocusSpells', 'classRituals'] as const) {
                const list = secondary[key] as unknown;
                if (list === undefined) continue;
                const ids = Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : [];
                if (ids.length > 0) secondary[key] = ids; else delete secondary[key];
            }
            character.secondarySpellcasting = secondary;
        } else delete character.secondarySpellcasting;
    }
    const secondarySpec = character.secondaryClassSpecializationId as unknown;
    if (secondarySpec !== undefined && typeof secondarySpec !== 'string' && !(Array.isArray(secondarySpec) && secondarySpec.every(id => typeof id === 'string'))) {
        delete character.secondaryClassSpecializationId;
    }

    // Migrate class ID if needed (handles old FoundryVTT data)
    if (character.classId && CLASS_ID_MIGRATION_MAP[character.classId]) {
        character.classId = CLASS_ID_MIGRATION_MAP[character.classId];
    }

    // Migrate secondary class ID if needed (for dual class)
    if (character.secondaryClassId && CLASS_ID_MIGRATION_MAP[character.secondaryClassId]) {
        character.secondaryClassId = CLASS_ID_MIGRATION_MAP[character.secondaryClassId];
    }

    // Optional ability rules: well-formed values only (alternate boosts flag, one voluntary flaw per attribute)
    if (character.alternateAncestryBoosts !== undefined && typeof character.alternateAncestryBoosts !== 'boolean') {
        character.alternateAncestryBoosts = undefined;
    }
    if (character.voluntaryFlaws !== undefined) {
        const abilityKeys = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
        character.voluntaryFlaws = Array.isArray(character.voluntaryFlaws)
            ? [...new Set(character.voluntaryFlaws.filter(a => abilityKeys.includes(a)))]
            : undefined;
    }

    if (character.manualBattleForm !== undefined && typeof character.manualBattleForm !== 'boolean') character.manualBattleForm = undefined;

    // Battle form state: well-formed or dropped (an unknown form id stays: the catalog is checked where the form is read).
    // A rank below the form's own minimum (older saves) is raised to it.
    if (character.battleForm !== undefined) {
        const state = sanitizeBattleFormState(character.battleForm);
        const minRank = state ? getBattleFormMinRank(state.formId) : undefined;
        character.battleForm = state && minRank !== undefined && state.rank < minRank ? { ...state, rank: minRank } : state;
    }

    // Situational toggles: keep only well-formed, unique option strings
    if (character.activeToggles !== undefined) {
        character.activeToggles = Array.isArray(character.activeToggles)
            ? [...new Set(character.activeToggles.filter((t): t is string => typeof t === 'string' && t.length > 0))]
            : undefined;
    }

    // Migrate variantRules (added in v0.1.0)
    if (!character.variantRules) {
        character.variantRules = { ...DEFAULT_VARIANT_RULES };
    } else {
        // Ensure all variant rule keys exist
        for (const key of Object.keys(DEFAULT_VARIANT_RULES)) {
            if (typeof character.variantRules[key as keyof typeof DEFAULT_VARIANT_RULES] !== 'boolean') {
                character.variantRules[key as keyof typeof DEFAULT_VARIANT_RULES] = DEFAULT_VARIANT_RULES[key as keyof typeof DEFAULT_VARIANT_RULES];
            }
        }
        // Optional table option (absent = off): only a boolean stays
        if (character.variantRules.criticalDeck !== undefined && typeof character.variantRules.criticalDeck !== 'boolean') {
            delete character.variantRules.criticalDeck;
        }
        if (character.variantRules.criticalDeckDeadly !== undefined && typeof character.variantRules.criticalDeckDeadly !== 'boolean') {
            delete character.variantRules.criticalDeckDeadly;
        }
    }

    // Migrate feats to add slotType (added for archetype support)
    if (character.feats) {
        // Unresolved dynamic grants stored by older versions ('feat}', 'heritage}'); granted non-feats
        // ('quickened') are dropped on recalculation (ensureOriginGrantedFeats), which can look them up
        character.feats = character.feats.filter(feat => typeof feat?.featId === 'string' && !/[{}]/.test(feat.featId));
        // ChoiceSet values stored as the literal "[object Object]" (object stringified by an old version, e.g. Clan Lore):
        // drop the choice so the UI asks again
        const isBrokenChoice = (v: unknown) => typeof v === 'string' && v.includes('[object Object]');
        character.feats = character.feats.map(feat => {
            const brokenMap = feat.choiceMap && Object.values(feat.choiceMap).some(isBrokenChoice);
            const brokenList = Array.isArray(feat.choices) && feat.choices.some(isBrokenChoice);
            if (!brokenMap && !brokenList) return feat;
            const repaired = { ...feat };
            if (brokenMap) repaired.choiceMap = Object.fromEntries(Object.entries(feat.choiceMap!).filter(([, v]) => !isBrokenChoice(v)));
            if (brokenList) repaired.choices = feat.choices!.filter(v => !isBrokenChoice(v));
            return repaired;
        });
        character.feats = character.feats.map(withDefaultFeatSlot);
        // A string `source` outside the six known groups (hand-edited / foreign sheet, e.g. 'archetype') becomes the group of its
        // slotType when that is one (same fallback as FeatsPanel), else 'class'; the slotType (already set above from the old
        // source) keeps the slot the entry occupies. A feat with no source at all is left alone (it would otherwise start
        // matching the class slot of its level); the panel's fallback shows it.
        const FEAT_SOURCES: readonly string[] = ['ancestry', 'class', 'general', 'skill', 'bonus', 'heritage'];
        character.feats = character.feats.map(feat => {
            if (typeof feat.source !== 'string' || FEAT_SOURCES.includes(feat.source)) return feat;
            const source = (feat.slotType && FEAT_SOURCES.includes(feat.slotType) ? feat.slotType : 'class') as CharacterFeat['source'];
            return { ...feat, source };
        });
    }

    // Migrate pets array (added earlier)
    if (!character.pets) {
        character.pets = [];
    } else if (Array.isArray(character.pets)) {
        // Creature evocate: scarta le voci illeggibili e dà un valore neutro ai campi mancanti (gli altri Pet restano come sono)
        character.pets = migrateFamiliarPets(sanitizeSummonPets(character.pets));
    }
    mergeClassCompanionDuplicates(character, id => getFeatById(id)?.rawId);

    // Migrate shieldState (added earlier)
    if (character.shieldState === undefined) {
        character.shieldState = undefined;
    } else if (character.shieldState && 'currentHp' in character.shieldState && !Number.isFinite(character.shieldState.currentHp)) {
        // HP of the shield saved as `null` («Opzioni scudo» saved with an empty field): not written, so the shield is whole
        const { currentHp: _unreadable, ...rest } = character.shieldState;
        character.shieldState = rest as Character['shieldState'];
    }

    // Migrate restCooldowns (added earlier)
    if (!character.restCooldowns) {
        character.restCooldowns = {};
    }

    // Migrate spellcasting.rituals (added for Spellcasting Enhancements)
    if (character.spellcasting && !character.spellcasting.rituals) {
        character.spellcasting.rituals = [];
    }

    // Migrate spellcasting.innateSpells (added for Innate Spells support)
    if (character.spellcasting && !character.spellcasting.innateSpells) {
        character.spellcasting.innateSpells = [];
    }

    // Resistances/immunities stored before derived entries existed are manual ones
    // and their damage type is lowercase like the derived ones ("Fire" -> "fire")
    const normType = <T extends { type: string; origin?: string }>(e: T): T => {
        const withOrigin = e.origin ? e : { ...e, origin: 'manual' as const };
        return withOrigin.origin === 'manual' && typeof withOrigin.type === 'string' && withOrigin.type !== withOrigin.type.toLowerCase()
            ? { ...withOrigin, type: withOrigin.type.toLowerCase() }
            : withOrigin;
    };
    character.resistances = character.resistances.map(normType);
    character.immunities = character.immunities.map(normType);

    // Migrate heritageChoice (added for Heritage Innate Spells)
    if (character.heritageChoice === undefined) {
        character.heritageChoice = undefined;
    }

    migrateStoredInventory(character);

    // Migrate deityId (added for Notes & Biology module)
    if (character.deityId === undefined) {
        character.deityId = undefined;
    }

    // Migrate biography (added for Notes & Biology module)
    if (!character.biography) {
        character.biography = undefined;
    } else if (typeof character.biography === 'object' && !Array.isArray(character.biography)) {
        // Alleati, nemici, organizzazioni: solo stringhe, qualunque altro valore si scarta
        const biography = { ...character.biography } as Record<string, unknown>;
        for (const field of ['allies', 'enemies', 'organizations']) {
            if (field in biography && typeof biography[field] !== 'string') delete biography[field];
        }
        character.biography = biography as CharacterBiography;
    }

    // A Rogue has a single racket. Imported one-element arrays must also grant its dedication.
    for (const field of ['classSpecializationId', 'secondaryClassSpecializationId'] as const) {
        const spec = character[field];
        if (Array.isArray(spec) && spec.length === 1 && typeof spec[0] === 'string' && spec[0].startsWith('racket_')) {
            character[field] = spec[0];
        }
    }
    // Old Witch characters stored 'lesson_*' ids as the patron: no longer valid, clear so the user re-picks the patron
    {
        const spec = character.classSpecializationId;
        if (typeof spec === 'string' ? spec.startsWith('lesson_') : Array.isArray(spec) && spec.some(s => typeof s === 'string' && s.startsWith('lesson_'))) {
            character.classSpecializationId = undefined;
        }
    }

    // Migrate equipment weapon customization (added for Weapon Options system)
    if (character.equipment) {
        character.equipment = character.equipment.map(item => {
            // Initialize weapon customization fields if they don't exist
            if (!item.runes) {
                item.runes = undefined;
            }
            if (!item.customization) {
                item.customization = undefined;
            }
            // Migrate quantity (added for stackable items)
            if (item.quantity === undefined) {
                item.quantity = 1;
            }
            return item;
        });
    }

    // Migrate Commander tactics (added for Commander class support)
    if (!character.tactics) {
        character.tactics = { known: [], prepared: [] };
    }

    // Migrate commanderBanner (added for Commander class support)
    if (character.commanderBanner === undefined) {
        character.commanderBanner = undefined;
    }

    // Migrate archetypeDedications (added for Archetype Dedication Constraints)
    if (!character.archetypeDedications) {
        character.archetypeDedications = {};
    }

    // Migrate activeConditionalDamage (added for conditional damage system)
    if (!character.activeConditionalDamage) {
        character.activeConditionalDamage = [];
    }

    // Migrate heroPoints (added for interactive hero points)
    if (character.heroPoints === undefined) {
        character.heroPoints = 1;
    }

    // Migrate spellcasting.heightenedSpells and signatureSpells (added for Heightening system)
    if (character.spellcasting) {
        if (!character.spellcasting.heightenedSpells) {
            character.spellcasting.heightenedSpells = [];
        }
        if (!character.spellcasting.signatureSpells) {
            character.spellcasting.signatureSpells = [];
        }
    }

    // Migrate spellbook (added for Esoteric Polymath feat)
    if (!character.spellbook) {
        character.spellbook = {};
    }

    // Migrate dailyFeatUses (added for daily feat usage tracking)
    if (!character.dailyFeatUses) {
        character.dailyFeatUses = {};
    }

    // Spellshape chip bound to its spell: only a string, and only with a chip (spellshapeEffects.ts)
    if (character.castSpellshapeSpell !== undefined && (typeof character.castSpellshapeSpell !== 'string' || !character.castSpellshapeSpell || !character.castSpellshape)) {
        delete character.castSpellshapeSpell;
    }

    // Spellshape uses (frequency of the spellshapes, spellshapeBar.ts): keep the positive counts, drop the field when it is not an object or holds nothing valid
    if (character.spellshapeUses !== undefined) {
        const raw = character.spellshapeUses as unknown;
        const kept = raw && typeof raw === 'object' && !Array.isArray(raw)
            ? Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([, n]) => typeof n === 'number' && Number.isFinite(n) && n > 0))
            : {};
        if (Object.keys(kept).length > 0) character.spellshapeUses = kept as Record<string, number>;
        else delete character.spellshapeUses;
    }

    // Spent Commander tactics: a list of ids or nothing
    if (character.usedTactics !== undefined) {
        const raw = character.usedTactics as unknown;
        const kept = Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : [];
        if (kept.length > 0) character.usedTactics = kept;
        else delete character.usedTactics;
    }

    // Oracle Lore mystery: a name or no field at all (the default of older sheets; a value that is not text would break the recalculation)
    if (typeof character.oracleMysteryLore !== 'string' || !character.oracleMysteryLore) delete character.oracleMysteryLore;

    // Migrate championData (added for Champion class support)
    if (!character.championData) {
        character.championData = {};
    }

    // Migrate swashbucklerPanache (added for Swashbuckler class support)
    if (!character.swashbucklerPanache) {
        character.swashbucklerPanache = undefined;
    }

    // Migrate gunslingerArchetype (added for Gunslinger Archetype support)
    if (!character.gunslingerArchetype) {
        character.gunslingerArchetype = undefined;
    }

    // Migrate swashbucklerArchetype (added for Swashbuckler Archetype support)
    if (!character.swashbucklerArchetype) {
        character.swashbucklerArchetype = undefined;
    }

    // Migrate psychicArchetype (added for Psychic Archetype support)
    if (!character.psychicArchetype) {
        character.psychicArchetype = undefined;
    }

    // Migrate thaumaturgeArchetype (added for Thaumaturge Archetype support)
    if (!character.thaumaturgeArchetype) {
        character.thaumaturgeArchetype = undefined;
    }

    // Migrate werecreatureArchetype (added for Werecreature Archetype support)
    if (!character.werecreatureArchetype) {
        character.werecreatureArchetype = undefined;
    }

    // Migrate commanderTactics (added for Commander class support)
    if (!character.commanderTactics) {
        character.commanderTactics = undefined;
    }

    // Migrate exemplarIkons (added for Exemplar class support)
    if (!character.exemplarIkons) {
        character.exemplarIkons = undefined;
    }

    // Migrate guardianTaunt (added for Guardian class support)
    if (!character.guardianTaunt) {
        character.guardianTaunt = {
            activeTaunts: [],
            maxTaunts: 1,
            bodyguardChargeId: undefined,
            bodyguardChargeName: undefined,
            shieldBonusActive: false,
            shieldBonusValue: 0,
            activeStance: undefined,
            shieldSalvationUsed: false,
            armorBreakActive: false,
        };
    }

    // Before per-copy tracking only the items in the two slots can be identified.
    const aegis = character.guardianTaunt;
    if (aegis.shieldSalvationUsed && !aegis.savedShieldKeys) {
        const key = character.equippedShieldInstanceId ?? character.equippedShield;
        character.guardianTaunt = { ...aegis, savedShieldKeys: key ? [key] : [], shieldSalvationUsed: !!key };
    }
    if (aegis.armorBreakActive && !aegis.brokenArmorKeys) {
        const key = character.equippedArmorInstanceId ?? character.equippedArmor;
        character.guardianTaunt = { ...character.guardianTaunt, brokenArmorKeys: key ? [key] : [], armorBreakActive: !!key };
    }

    // A Speed row of the heritage ticked by hand in an older sheet becomes the heritage pick; a background value saved while its
    // choices shared one flag moves to its own, then a background row ticked by hand becomes the background pick
    const withHeritage = migrateConfirmedHeritageSpeed(character, getHeritageById);
    return migrateConfirmedBackgroundRows(migrateSharedBackgroundChoice(withHeritage, getBackgroundById), getBackgroundById);
}

const CUSTOM_SLOT_ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;

/** Normalizes the manual extra slots/increases of a stored or imported character (invalid entries are dropped). */
function sanitizeCustomSlots(character: Character): void {
    const lvl = (k: string) => { const n = Number(k); return Number.isInteger(n) && n >= 1 && n <= 20 ? n : 0; };
    const clamp = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.floor(n))) : 0; };
    const rec = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
    const abil: NonNullable<Character['extraAbilityIncreases']> = {};
    for (const [k, v] of Object.entries(rec(character.extraAbilityIncreases))) {
        const l = lvl(k);
        if (!l) continue;
        const row: Partial<Record<typeof CUSTOM_SLOT_ABILITIES[number], number>> = {};
        for (const a of CUSTOM_SLOT_ABILITIES) { const n = clamp(rec(v)[a]); if (n) row[a] = n; }
        if (Object.keys(row).length) abil[l] = row;
    }
    const skills: NonNullable<Character['extraSkillIncreases']> = {};
    for (const [k, v] of Object.entries(rec(character.extraSkillIncreases))) { const l = lvl(k); const n = clamp(v); if (l && n) skills[l] = n; }
    const choices: NonNullable<Character['extraSkillIncreaseChoices']> = {};
    for (const [k, v] of Object.entries(rec(character.extraSkillIncreaseChoices))) {
        const l = lvl(k);
        if (l && Array.isArray(v)) choices[l] = v.slice(0, 10).map(x => typeof x === 'string' ? x : '');
    }
    const types = ['general', 'class', 'ancestry', 'skill'];
    const ids = new Set<number>();
    const slots = (Array.isArray(character.extraFeatSlots) ? character.extraFeatSlots : [])
        .filter(s => s && types.includes(s.type) && lvl(String(s.level)) > 0)
        .slice(0, 100).map(({ type, level, slotId }) => {
            const slot = { type, level: Number(level) };
            if (!slotId || !Number.isSafeInteger(slotId) || slotId < 1 || ids.has(slotId)) return slot;
            ids.add(slotId);
            return { ...slot, slotId };
        });
    if (Object.keys(abil).length) character.extraAbilityIncreases = abil; else delete character.extraAbilityIncreases;
    if (Object.keys(skills).length) character.extraSkillIncreases = skills; else delete character.extraSkillIncreases;
    if (Object.keys(choices).length) character.extraSkillIncreaseChoices = choices; else delete character.extraSkillIncreaseChoices;
    if (slots.length) character.extraFeatSlots = slots; else delete character.extraFeatSlots;
}
