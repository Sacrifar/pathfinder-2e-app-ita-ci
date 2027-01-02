/**
 * PF2e Data Loader
 * Loads and transforms data from src/data/pf2e FoundryVTT-style JSON files
 */

import { additionalClassTraits, getCustomClasses, getCustomPackRevision } from '../utils/customPack';
import { registerFeatSlugResolver, type FeatRef } from '../utils/featSlotUsage';
import { getRequiredDedications, indexDedications, registerDedicationCatalog } from '../utils/dedicationRequirements';
import { isRepeatableFeat } from '../utils/repeatableFeat';
import { getCustomGearRevision } from '../utils/customGear';
import { getCustomLoadedWeapons, getCustomLoadedArmors, getCustomLoadedShields } from './customGearLoaded';
import { getCustomLoadedFeats, getCustomLoadedHeritages, getCustomLoadedBackgrounds } from './customPackLoaded';
import { getCustomLoadedSpells } from './customSpellsLoaded';
import { getCustomLoadedAncestries } from './customAncestryLoaded';
import { getCustomLoadedClasses } from './customClassLoaded';
import { fixKnownAncestrySystem, fixKnownSpellHeightening, fixKnownSpellDescription, fixKnownTypos, fixKnownActionCost, fixKnownTacticTraits, fixKnownFeatActionType, fixKnownFeatDescription, fixKnownFeatTraits, fixKnownRuleTypos, fixKnownFeatPrerequisites, fixKnownFeatRules, fixKnownGearRuleTypes, fixKnownGearRuleSelectors, fixKnownGearCarry, fixKnownGearPrice, fixKnownGearBulk, fixKnownBackpack, fixKnownShieldStats, fixKnownWeaponRules, fixKnownHeritageRuleTypes, fixKnownBackgroundRules, fixKnownAncestryFeatureRules, withGearRulesOnlyInText } from './errataSystem';
import { resolveItemRankInDice } from '../utils/itemRankDice';
import { withSupplementRules, withSupplementPrerequisites } from './featSupplementRules';
import { agreeItalianArticleBeforeTemplate, checkDcWords, cleanAndParseDescription, cleanInlineCommands, dropRepeatedLeadingWord, dropSaidPersistentType, englishHealing,followsEnglishSaveLabel, isSaveCheckType, labelEnglishActionLinks, labelEnglishFlatChecks,italianPersistentDamage, italianSaveWordsAfter, ITALIAN_SAVE_HEAD, ITALIAN_TRANSLATIONS, normalizeFlatCheckHead, tightenAfterAnnotation, parseCheckAnnotation, parseDamageAnnotation, parseUUIDAnnotation, repeatedCheckNameLength, uuidItemName, journalPageLinkText, resolveJournalPageLinks, replaceFoundryAnnotation, separateAdjacentChecks, dropEffectOnlyParagraphs } from '../utils/pf2eAnnotationParser';
import { resolveEmbeds } from '../utils/embedResolver';
import { stripFoundryUiNotes } from '../utils/foundryUiNotes';
import { getContentNameIt, getContentDescriptionIt } from './translations';
import { matchesRemasterAlias } from './remasterAliases';
import type { ContentCategory } from './i18n';
import type { Buff, EquippedItem } from '../types/character';
import { getGameData, isGameDataReady } from './gameDataStore';
import { SPELL_PERSISTENT_FROM_TEXT, SPELL_PERSISTENT_MARK, SPELLS_PERSISTENT_ONLY, getConditionalPersistentEntries, type PersistentTrigger } from './spellPersistentFromText';
import { formatDistance } from '../utils/formatDistance';
import { descriptionRollsOnlyHealing } from '../utils/spellTextHealing';

/**
 * Spells whose damage and healing are only in the overlays of the Foundry data (the top level was cleared by its migration 897). The damage against one kind of creature comes from the overlay
 * «Vs. Undead» / «Vs. Living» (formula, type, basic Fortitude save, +1d6 per rank), as the description says («The target takes 1d6 vitality damage with a basic Fortitude save»); the healing of
 * the other kind from the overlay «Healing» (6 Hit Points per rank, no dice: «The target regains 6 Hit Points»).
 */
const SPELL_DAMAGE_OVERLAY: Readonly<Record<string, { damage: string; save: string; increment: string; healingPerRank: { amount: number; type: string } }>> = {
    'Lay on Hands': { damage: '1d6 vitality', save: 'basic fortitude', increment: '1d6', healingPerRank: { amount: 6, type: 'vitality' } },
    'Touch of the Void': { damage: '1d6 void', save: 'basic fortitude', increment: '1d6', healingPerRank: { amount: 6, type: 'void' } },
};

// One pre-generated module replaces thousands of eager JSON imports on Windows.
// npm predev/prebuild/pretest/preaudit:effects regenerate the same sorted path maps
// and slim fields as the former globs. After editing raw JSON, restart via npm run dev.
// The blob is NOT imported here: loadGameData() (gameDataLoader.ts) loads it asynchronously into gameDataStore, and the
// getters below read it (synchronously) when they build their caches; before that they throw GameDataNotReadyError.

// ============ Types for raw FoundryVTT data ============

type AbilityName = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

interface RawPF2eItem {
    _id: string;
    name: string;
    img?: string;
    type: string;
    system: Record<string, unknown>;
}

/** Foundry `system.runes` of weapons/armor: fundamental runes as numbers, property runes as an array (an object like {"0": ""} when empty) */
interface RawItemRunes {
    potency?: number;
    striking?: number;
    resilient?: number;
    property?: string[] | Record<string, string>;
    reinforcing?: number | null;
}

/** Foundry `system.specific`: what a SPECIFIC item ships with (material and built-in runes). `system.runes` are the etched ones, so a specific item can carry its own in here */
interface RawItemSpecific {
    runes?: RawItemRunes;
}

interface RawWeaponSystem {
    meleeUsage?: LoadedWeapon['meleeUsage'];
    category: string;
    group: string;
    baseItem: string | null;
    damage: {
        damageType: string;
        dice: number;
        die: string;
        /** Persistent damage of an alchemical bomb (`number` dice of `faces`, or a flat `number` when `faces` is null) */
        persistent?: { faces: number | null; number: number; type: string } | null;
    };
    /** Splash damage of a bomb (the splash trait) */
    splashDamage?: { value?: number } | null;
    traits: {
        rarity: string;
        value: string[];
    };
    usage: { value: string };
    bulk: { value: number };
    price: { value: { gp?: number; sp?: number; cp?: number } };
    range: number | null;
    reload: { value: string };
    level: { value: number };
    description: { value: string };
    runes?: RawItemRunes;
    specific?: RawItemSpecific;
    apex?: { attribute: AbilityName };
    /** Item bonus to attack rolls built into the item (alchemical bombs moderate+: +1/+2/+3) */
    bonus?: { value?: number } | null;
}

interface RawActionSystem {
    actionType: { value: string };
    actions: { value: number | null };
    category: string;
    traits: { rarity: string; value: string[]; otherTags?: string[] };
    description: { value: string };
}

interface RawSpellSystem {
    level: { value: number };
    traits: {
        rarity: string;
        traditions: string[];
        value: string[];
    };
    time: { value: string };
    range: { value: string };
    area: { type: string | null; value: number | null } | null;
    target: { value: string };
    duration: { value: string; sustained: boolean };
    damage: Record<string, { formula: string; type: string; category?: string | null; kinds?: string[] }>;
    defense: { save: { statistic: string; basic: boolean } | null } | null;
    description: { value: string };
    ritual?: {
        primary?: { check: string };
        secondary?: { casters: number; checks: string };
    };
    cost?: { value: string };
    publication?: { title: string; license: string; remaster: boolean };
    heightening?: {
        type: 'fixed' | 'interval';
        interval?: number;
        levels?: Record<string, { damage?: Record<string, { formula: string; type: string }>; area?: { type: string; value: number } }>;
        damage?: Record<string, string>;
        area?: number;
    };
}

/** Raw Foundry rule element (ChoiceSet, GrantItem, FlatModifier, ...): shape varies by `key`. */
interface RawFoundryRule {
    key?: string;
    [field: string]: unknown;
}

interface RawFeatSystem {
    maxTakable?: number | null;
    /** Foundry `system.frequency`: uses per interval of the feat's own activity (`{ max: 1, per: 'day' }`) */
    frequency?: { max?: number; per?: string } | null;
    actionType: { value: string };
    actions: { value: number | null };
    category: string;
    level: { value: number };
    prerequisites: { value: Array<{ value: string }> };
    traits: { rarity: string; value: string[] };
    description: { value: string };
    publication?: { title?: string; license?: string; remaster?: boolean };
    rules?: RawFoundryRule[];
    subfeatures?: {
        proficiencies?: {
            [category: string]: {
                rank?: number;
                attribute?: string;
            }
        }
    };
}

interface RawConditionSystem {
    description: { value: string };
    group: string;
    value: { isValued: boolean; value: number | null };
    rules: RawFoundryRule[];
}

interface RawArmorSystem {
    acBonus: number;
    dexCap: number | null;
    checkPenalty: number | null;
    speedPenalty: number | null;
    strength: number | null;
    bulk: { value: number };
    category: string;
    baseItem?: string | null;
    group: string | null;
    price: { value: { gp?: number; sp?: number; cp?: number } };
    level: { value: number };
    description: { value: string };
    traits: { rarity: string; value: string[] };
    runes?: RawItemRunes;
    specific?: RawItemSpecific;
    apex?: { attribute: AbilityName };
}

interface RawShieldSystem {
    acBonus: number;
    hardness: number;
    hp: { max: number; value: number };
    speedPenalty: number;
    bulk: { value: number };
    price: { value: { gp?: number; sp?: number; cp?: number } };
    level: { value: number };
    description: { value: string };
    traits: { rarity: string; value: string[] };
    runes?: { reinforcing?: number | null };
    /** Foundry `system.baseItem`: the base shield an item is built on ('buckler', 'steel-shield', 'klar'...), null for unique ones */
    baseItem?: string | null;
}

interface RawAncestrySystem {
    hp: number;
    speed: number;
    size: string;
    boosts: Record<string, { value: string[] }>;
    flaws: Record<string, { value: string[] }>;
    languages: { value: string[]; custom: string };
    additionalLanguages: { count: number; value: string[]; custom: string };
    description: { value: string };
    traits: { rarity: string; value: string[] };
    vision: string;
    publication: { title: string; license: string; remaster: boolean };
}

interface RawHeritageSystem {
    ancestry: { name: string; slug: string; uuid: string } | null;
    description: { value: string };
    traits: { rarity: string; value: string[] };
    publication: { title: string; license: string; remaster: boolean };
    rules?: RawFoundryRule[]; // FoundryVTT rules array (ChoiceSet, GrantItem, etc.)
}

interface RawClassSystem {
    hp: number;
    keyAbility: { value: string[] };
    perception: number;
    savingThrows: { fortitude: number; reflex: number; will: number };
    attacks: { simple: number; martial: number; advanced: number; unarmed: number; other?: { name: string; rank: number } };
    defenses: { unarmored: number; light: number; medium: number; heavy: number };
    trainedSkills: { value: string[]; additional: number; custom?: string };
    rules?: RawFoundryRule[];
    ancestryFeatLevels: { value: number[] };
    classFeatLevels: { value: number[] };
    generalFeatLevels: { value: number[] };
    skillFeatLevels: { value: number[] };
    skillIncreaseLevels: { value: number[] };
    spellcasting: number;
    description: { value: string };
    traits: { rarity: string; value: string[] };
    items: Record<string, { name: string; level: number; img: string; uuid: string }>;
    publication: { title: string; license: string; remaster: boolean };
}

interface RawBackgroundSystem {
    boosts: Record<string, { value: string[] }>;
    description: { value: string };
    items: Record<string, { name: string; uuid: string }>;
    publication: { title: string; license: string; remaster: boolean };
    rules: RawFoundryRule[];
    trainedSkills: { value: string[]; custom: string; lore: string[] };
    traits: { rarity: string; value: string[] };
}

interface RawGearSystem {
    baseItem: string | null;
    bulk: { value: number; capacity?: number; ignored?: number; heldOrStowed?: number };
    category?: string;
    /** Wands with a fixed spell: the slim step keeps only name and rank (lotto I3) */
    spell?: { name: string; rank: number };
    description: { value: string };
    level: { value: number };
    material?: { grade: string | null; type: string | null };
    price: { value: { gp?: number; sp?: number; cp?: number; pp?: number }; per?: number };
    traits: { rarity: string; value: string[]; otherTags?: string[] };
    usage?: { value: string };
    uses?: { max: number; value: number };
    quantity?: number;
    stowing?: boolean;
    rules?: RawFoundryRule[];  // FlatModifier and other rules
    apex?: { attribute: AbilityName };  // Apex items that boost ability scores
    acBonus?: number;  // For items like Armored Cloak
    runes?: { potency?: number; striking?: number };  // Fundamental runes of weapon-type gear (Handwraps)
}

// ============ App-friendly types ============

// Italian fields filled from src/data/translations.ts + src/data/i18n (unofficial translations)
export interface LocalizedContentFields {
    nameIt?: string;
    descriptionIt?: string;
    rawDescriptionIt?: string;
}

function applyItalian<T extends { name: string } & LocalizedContentFields>(
    entity: T,
    category: ContentCategory,
    raw: RawPF2eItem
): T {
    const nameIt = getContentNameIt(category, entity.name);
    if (nameIt) entity.nameIt = nameIt;
    const descIt = getContentDescriptionIt(category, raw._id, entity.name);
    if (descIt) {
        entity.rawDescriptionIt = descIt;
        Object.defineProperty(entity, 'descriptionIt', {
            enumerable: true,
            configurable: true,
            get() { return lazyOwn(entity, 'descriptionIt', () => stripHtml(descIt, true)); },
            set(v: string) { setOwn(entity, 'descriptionIt', v); },
        });
    }
    return entity;
}

/** Defines `key` as a plain own data property (enumerable, writable): replaces the lazy accessor once a value is known. */
function setOwn(obj: object, key: string, value: string): void {
    Object.defineProperty(obj, key, { value, writable: true, enumerable: true, configurable: true });
}

/**
 * Lazy description cleaning: `description`/`descriptionIt` are accessors that run `stripHtml` at the first read and then
 * turn into ordinary own data properties (so spread, JSON.stringify and structuredClone see the same value as before).
 */
function lazyOwn(obj: object, key: string, compute: () => string): string {
    const value = compute();
    setOwn(obj, key, value);
    return value;
}

export interface LoadedWeapon extends LocalizedContentFields {
    meleeUsage?: { damage: { die: string; type: string }; group: string; traits?: string[] };
    /** Present only on the resolved melee profile of a combination weapon. */
    rangedGroup?: string;
    stabilized?: boolean;
    id: string;
    name: string;
    category: 'simple' | 'martial' | 'advanced' | 'unarmed';
    group: string;
    /** Foundry base item (`item:base:<slug>` roll option): a specific weapon (Aerekostes) shares the base of its standard weapon (falcata) */
    baseItem?: string;
    /** For a Strike a rule gives (ancestry, heritage, feat): the `slug` of that Strike rule when it has one (`razortooth-jaws`), which is what `item:slug:` predicates name; absent: the slug of the name */
    ruleSlug?: string;
    /** For a Strike a rule gives: the tags its source gives it (`other-tags` ItemAlteration: `lizardfolk-claws`, `anadi-fangs`), what `item:tag:` predicates read */
    tags?: string[];
    damage: string;
    damageType: string;
    /** Alchemical bomb: its own persistent damage (`number` dice of `faces`, or a flat `number` when `faces` is null) and its splash value */
    bombPersistent?: { number: number; faces: number | null; type: string };
    bombSplash?: number;
    traits: string[];
    rarity: string;
    hands: number;
    /** Foundry `system.usage.value` («worngloves», «held-in-one-hand»…): two items worn in the same slot are never worn together (GM Core, Usage) */
    usage?: string;
    bulk: number;
    priceGp: number;
    range: number | null;
    /** For a Strike an ITEM gives (the Rod of Razors' flechette): the id of that item. Its runes are the item's (the rule's `runes-potency` / `runes-striking` alterations read `@item.system.runes`) */
    grantedByItem?: string;
    /** `range` is a MAXIMUM range with no increments (a granted Strike whose rule says `range: { max: N }`: Sprite's Spark, quills, Rod of Razors): no range penalty per increment, no Far Shot */
    rangeIsMax?: boolean;
    reload: string;
    level: number;
    description: string;
    /** Descrizione Foundry con i tag (@Damage, @Check…), letta dalle attivazioni */
    rawDescription?: string;
    /** Fixed extra damage a Strike rule's source writes for its own Strike (Core Cannon: 3d6 force; Lavasoul: 1 fire): always applied, in the Strike's damage (`amount`: "3d6" or "1") */
    ruleExtraDamage?: Array<{ amount: string; damageType: string }>;
    /** Extra WEAPON damage dice the loaded ammunition gives this Strike (Magnetic Shot: 2 / 3 / 4): more dice of the weapon's own die, on top of the striking rune's. Set only on the Strike's copy (loadedAmmo.ts), read by getWeaponDamageParts */
    ammoExtraDice?: number;
    /** The Strike comes with weapon specialization, greater when the character already has it (major Bestial Mutagen's claw and jaws); read by getWeaponDamageParts */
    grantsWeaponSpecialization?: boolean;
    /** Attack / damage bonuses and penalties of the active effects on THIS weapon (weaponChoiceEffects.ts): they stack with the sheet's buffs by type. Set only on the Strike's copy (getEquippedStrikeItems) */
    effectBuffs?: Buff[];
    /** An active effect on THIS weapon grants its critical specialization (Celestial Armaments). Set only on the Strike's copy, like `effectBuffs` */
    effectCritSpec?: boolean;
    /** `damageType` was set by an active effect (One with the Spirits with its switch on): it wins over the weapon's «Custom damage type» (weaponStrikeDamageType). Set only on the Strike's copy, like `effectBuffs` */
    damageTypeFromEffect?: boolean;
    /** Texts of the active effects on THIS weapon under the outcome of its attack (Celestial Armaments' save on a critical hit). Set only on the Strike's copy, like `effectBuffs` */
    effectNotes?: Array<{ outcomes: Array<'criticalSuccess' | 'success' | 'failure' | 'criticalFailure'>; text: string; textIt: string; source: string; sourceIt?: string }>;
    /** Foundry rules (Resistance, FlatModifier...) read through utils/activeRules.ts while the weapon is wielded */
    rules?: Array<Record<string, unknown>>;
    /** Apex weapon (Heroic artifacts): attribute raised when invested (utils/equipmentRules.ts applyApexItem) */
    apex?: AbilityName;
    /** Set by the Inventor weapon innovation (utils/inventorWeapon.ts) */
    innovation?: boolean;
    /** `damage` already carries the one increase a weapon's damage die can get (weaponDie.ts). Set only on the Strike's copy */
    dieIncreased?: boolean;
    /** The die of the two-hand trait was counted from the increased one (Dynamic Weighting): in two hands too the increase is already in it */
    twoHandDieIncreased?: boolean;
    /** Special materials the Inventor weapon innovation gains (Manifold Alloy: cold-iron, silver) */
    innovationMaterials?: string[];
    /** Materials added by class features (Monk Metal/Adamantine Strikes); derived on the sheet, not stored in the data */
    materials?: string[];
    /** Property runes a rule gives to the Strike (ghost touch from Ghost Dedication, Moonsilver Necklace...): ids of the rune table; derived on the sheet (strikeRuleProperties) */
    ruleRunes?: string[];
    /** The inventory entry (`EquippedItem.instanceId`) a Strike's weapon data was built for (set by getEquippedStrikeItems, never on the catalog): every reader of the Strike's proficiency (MAP, Spirit Striking, range, the Commander's and the Privateer's critical specialization) finds a DESIGNATED weapon's familiarity from it (weaponFamiliarity.ts) */
    instanceId?: string;
    /** Runes built into a specific item (Foundry system.runes): Blood Red Bludgeon +1 striking, Aerekostes shifting... Absent on plain weapons */
    baseRunes?: LoadedWeaponBaseRunes;
    /** Item bonus to attack rolls of the item itself (Foundry system.bonus: bombs moderate+ +1/+2/+3). Competes with the potency rune: item bonuses do not stack. Absent when 0 */
    attackBonus?: number;
}

export interface LoadedWeaponBaseRunes {
    potencyRune?: number;
    strikingRune?: 'striking' | 'greaterStriking' | 'majorStriking' | 'mythicStriking';
    propertyRunes?: string[];
}

export interface LoadedArmorBaseRunes {
    potencyRune?: number;
    resilientRune?: 1 | 2 | 3 | 4;
    propertyRunes?: string[];
}

export interface LoadedAction extends LocalizedContentFields {
    id: string;
    name: string;
    cost: '1' | '2' | '3' | 'free' | 'reaction';
    category: string;
    traits: string[];
    /** Foundry system.traits.otherTags (e.g. commander-expert-tactic) */
    tags?: string[];
    description: string;
    rawDescription?: string; // Raw description with FoundryVTT tags like @Damage[...], @Check[...], etc.
    filePath: string;  // Path to the JSON file (e.g., './pf2e/actions/class/alchemist/quick-alchemy.json')
    /** True when the Foundry actionType is "passive" (no action cost to show) */
    passive?: boolean;
}

export interface LoadedSpell extends LocalizedContentFields {
    id: string;
    name: string;
    rank: number;
    baseRank?: number;  // Original rank for signature spells displayed at higher ranks
    fixedRank?: number; // Cast copy already heightened by its source (item or domain)
    spelldrinker?: { breath?: string }; // Temporary repertoire copy, never the catalog spell
    traditions: string[];
    traits: string[];
    rarity: string;
    castTime: string;
    range: string;
    area: string | null;
    duration: string;
    /** the spell is sustained (Foundry `duration.sustained`), also when `duration` is empty: it has a duration all the same */
    sustained?: boolean;
    damage: string | null;
    /** Unresolved formula only for spells whose damage itself depends on the casting rank. */
    rankDamageFormula?: string;
    /**
     * Every damage partial is healing only (Foundry kinds ["healing"], e.g. Cornucopia), or the data has no damage and every roll of the description is healing (Vital Beacon):
     * damage bonuses never apply. Heal / Harm also have the "damage" kind, so they are not flagged.
     */
    healingOnly?: boolean;
    /** Flat healing next to the damage branch, per spell rank (Lay on Hands: «The target regains 6 Hit Points … Heightened (+1) The amount of healing increases by 6») */
    healingPerRank?: { amount: number; type: string };
    save: string | null;
    description: string;
    rawDescription?: string;
    isRitual?: boolean;
    /** Ritual-only data (from system.ritual / system.cost) */
    ritualInfo?: { primaryCheck: string; secondaryCasters: number; secondaryCheck: string; cost: string };
    source: string;
    heightening?: SpellHeightening;
    /** Persistent damage that depends on an outcome (failure, critical hit...) or a condition, written only in the text (spellPersistentFromText.ts): NOT part of `damage` (utils/spellFailurePersistent.ts gives it at a rank) */
    conditionalPersistent?: Array<{ on: PersistentTrigger; formula: string; type: string; increment?: string; interval: number; byRank?: Record<number, string>; note?: { en: string; it: string } }>;
    /** No initial damage: the persistent damage is all the spell deals (spellPersistentFromText.ts, B250) */
    persistentOnly?: true;
    heightenedLevel?: number;  // For signature spells displayed at higher ranks
}

export interface SpellHeightening {
    type: 'fixed' | 'interval';
    interval?: number;  // For interval type: e.g., 2 = every 2 levels
    levels?: Record<string, HeighteningLevelData>;  // For fixed type: specific levels
    damage?: Record<string, string>;  // For interval type: damage increase per interval
    area?: number;  // Area increase per interval (for interval type)
}

export interface HeighteningLevelData {
    damage?: Record<string, DamageData>;  // Damage changes at this level
    area?: { type: string; value: number };  // Area changes at this level
    target?: string;  // Target changes at this level
    duration?: string;  // Duration changes at this level
}

export interface DamageData {
    applyMod?: boolean;
    category?: string | null;
    formula: string;
    type: string;
}

/** Preserve damage categories in both the base formula and fixed heightening steps. */
export function spellDamagePartial(d: DamageData, persistent = false): string {
    const category = persistent || d.category === 'persistent' || d.type === 'bleed' ? 'persistent ' : d.category === 'splash' ? 'splash ' : '';
    return `${d.formula} ${category}${d.type}`.trim();
}

export interface LoadedFeat extends LocalizedContentFields {
    id: string;
    rawId?: string; // Original Foundry UUID (_id from raw data) for matching with character.feats.featId
    /** Folder slug under `feats/archetype/` the feat is filed in (authoritative archetype membership); absent for non-archetype feats */
    archetypeFolder?: string;
    name: string;
    category: 'ancestry' | 'class' | 'skill' | 'general' | 'archetype' | 'mythic' | 'bonus';
    level: number;
    actionType: 'passive' | 'action' | 'reaction' | 'free';
    actionCost: number | null;
    altActionCosts?: number[]; // Alternative action costs (e.g., reaction OR 2-action activity)
    traits: string[];
    rarity: string;
    prerequisites: string[];
    description: string;
    rawDescription?: string; // Raw description with FoundryVTT tags like @Damage[...], @Check[...], etc.
    maxTakable?: number | null; // Foundry system.maxTakable (null = unlimited, 1/undefined = once)
    /** Foundry `system.frequency` of the feat's own activity (max uses per interval): the base the frequency rules of other feats change (featFrequency.ts) */
    frequency?: { max: number; per: string };
    /** false = talento pre-Remaster ("Legacy", solo informativo). Senza `publication` (custom) => true */
    remaster: boolean;
    /** Titolo della pubblicazione (publication.title), '' se assente */
    source: string;
    rules?: any[];
    subfeatures?: {
        proficiencies?: {
            [category: string]: {
                rank?: number;
                attribute?: string;
            }
        }
    };
}

export type ConditionRuleSelector =
    | 'all'
    | 'dex-based'
    | 'str-based'
    | 'con-based'
    | 'int-based'
    | 'wis-based'
    | 'cha-based'
    | 'attack'
    | 'ac'
    | 'saving-throw'
    | 'perception'
    | 'skill'
    | 'reflex'
    | 'speed';

export interface ConditionRule {
    selector: ConditionRuleSelector;
    type: 'status' | 'circumstance' | 'item' | 'untyped';
    value: number; // Parsed value (already negative for penalties)
    /** True when the Foundry rule has a `predicate` (e.g. Deafened: initiative and auditory checks only): situational, never always-on */
    conditional?: boolean;
}

/**
 * Maps a single FoundryVTT FlatModifier selector of a condition to ours.
 * Unknown selectors (`hp`, `str-damage`, ...) return null: the caller skips them instead of
 * falling back to 'all' (which would apply the penalty to every roll).
 */
function mapConditionSelector(rawSelector: string): ConditionRuleSelector | null {
    const s = rawSelector.toLowerCase();
    switch (s) {
        case 'all': return 'all';
        case 'dex-based':
        case 'str-based':
        case 'con-based':
        case 'int-based':
        case 'wis-based':
        case 'cha-based': return s;
        case 'attack':
        case 'attack-roll': return 'attack';
        case 'ac': return 'ac';
        case 'perception': return 'perception';
        case 'skill-check': return 'skill';
        case 'reflex': return 'reflex';
        case 'speed':
        case 'all-speeds': return 'speed';
        case 'saving-throw':
        case 'saving-throws':
        case 'save':
        case 'saves': return 'saving-throw';
        default:
            // Anything else (`hp`, `str-damage`, `fortitude`...) is not modelled here: skipped, never widened to all saves
            return null;
    }
}

const CONDITION_RULE_TYPES: ReadonlySet<string> = new Set(['status', 'circumstance', 'item', 'untyped']);

/** Foundry FlatModifier `type`; a missing or unknown type is `untyped` (Foundry's default), not `status`: Encumbered's -10 ft has none. */
function mapConditionRuleType(rawType: unknown): ConditionRule['type'] {
    return typeof rawType === 'string' && CONDITION_RULE_TYPES.has(rawType) ? rawType as ConditionRule['type'] : 'untyped';
}

export interface LoadedCondition extends LocalizedContentFields {
    id: string;
    name: string;
    description: string;
    isValued: boolean;
    value: number | null;
    group: string;
    rules: ConditionRule[];
    /** Slugs of the conditions this one grants (Foundry GrantItem: Unconscious → blinded, off-guard, prone). They vanish with it. */
    grants: string[];
    /** Subset of `grants` that stays when the granting condition is removed (Foundry onDeleteActions.granter "detach": Unconscious → Prone) */
    grantsDetached: string[];
    /** Value of the granted conditions that have one, read from the description (Encumbered: { clumsy: 1 }) */
    grantValues?: Record<string, number>;
}

export interface LoadedArmor extends LocalizedContentFields {
    id: string;
    name: string;
    category: 'light' | 'medium' | 'heavy' | 'unarmored';
    /** Foundry `system.baseItem`: the base armor ('chain-mail', 'breastplate'…), null for unique ones (read as `armor:base:<slug>` by armorAlterations.ts) */
    baseItem?: string | null;
    /** Derived (never in the catalog): the alterations of the worn items are already applied to these values (armorAlterations.ts, lotto H2) */
    itemAlterationsApplied?: true;
    group: string;
    acBonus: number;
    dexCap: number;
    checkPenalty: number;
    speedPenalty: number;
    strength: number | null;
    bulk: number;
    priceGp: number;
    level: number;
    traits: string[];
    rarity: string;
    description: string;
    rawDescription?: string;
    /** Foundry rules (Resistance, FlatModifier...) read through utils/activeRules.ts while the armor is worn */
    rules?: Array<Record<string, unknown>>;
    /** Apex armor (Heroic artifacts): attribute raised when invested (utils/equipmentRules.ts applyApexItem) */
    apex?: AbilityName;
    /** Runes built into a specific item (Foundry system.runes): Percher's Jacket +1... Absent on plain armor */
    baseRunes?: LoadedArmorBaseRunes;
}

export interface LoadedShield extends LocalizedContentFields {
    id: string;
    name: string;
    acBonus: number;
    hardness: number;
    hp: number;
    maxHp: number;
    speedPenalty: number;
    bulk: number;
    priceGp: number;
    level: number;
    traits: string[];
    rarity: string;
    description: string;
    rawDescription?: string;
    /** Foundry rules (Resistance, FlatModifier...) read through utils/activeRules.ts while the shield is equipped */
    rules?: Array<Record<string, unknown>>;
    /** Created by an item for a while (the Hardlight barrier): readers see it like any shield, browsers and shops do not list it */
    temporary?: boolean;
    /** Foundry `system.baseItem` ('buckler' for the Buckler and the shields built on it, 'klar', 'steel-shield'...): absent on unique shields and custom ones */
    baseItem?: string;
    /** Reinforcing rune built into a specific shield (Foundry system.runes.reinforcing): Dragon Shield 3... Absent on plain shields */
    baseRunes?: { reinforcingRune: 1 | 2 | 3 | 4 | 5 | 6 };
}

export interface LoadedAncestry {
    id: string;
    name: string;
    hp: number;
    speed: number;
    size: 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';
    boosts: string[]; // Ability abbreviations
    flaws: string[];
    languages: string[];
    bonusLanguages: number;
    traits: string[];
    rarity: string;
    vision: string;
    description: string;
    rawDescription?: string;
    source: string;
    remaster: boolean;
    /** Foundry rules (BaseSpeed swim, CreatureSize ChoiceSet, ...), read through utils/activeRules.ts */
    rules?: Array<Record<string, unknown>>;
    /** Names of the ancestry features the ancestry item grants (Skeleton: Basic Undead Benefits; Poppet: Flammable) */
    featureNames?: string[];
}

export interface LoadedHeritage {
    id: string;
    name: string;
    ancestrySlug: string | null; // null for versatile heritages
    traits: string[];
    rarity: string;
    description: string;
    source: string;
    remaster: boolean;
    rules?: any[]; // FoundryVTT rules array (ChoiceSet, GrantItem, etc.)
}

export interface LoadedClass {
    rawDescription?: string;
    id: string;
    name: string;
    hp: number;
    keyAbility: string[];
    perception: number;
    fortitude: number;
    reflex: number;
    will: number;
    attacks: {
        simple: number;
        martial: number;
        advanced: number;
        unarmed: number;
    };
    defenses: {
        unarmored: number;
        light: number;
        medium: number;
        heavy: number;
    };
    trainedSkills: string[];
    /** Skills in `trainedSkills` that a class feature of the character switches off (skill -> feature slug, '' = never). Ranger: nature -> vindicator */
    trainedSkillsUnlessFeature?: Record<string, string>;
    /** Skills the player picks one of at level 1 (Fighter: Acrobatics or Athletics; Animist: Nature or Occultism) */
    skillChoices?: { flag: string; options: string[] };
    /** Fixed specific Lore the class trains (Thaumaturge: Esoteric Lore) */
    classLore?: string;
    additionalSkills: number;
    ancestryFeatLevels: number[];
    classFeatLevels: number[];
    generalFeatLevels: number[];
    skillFeatLevels: number[];
    skillIncreaseLevels: number[];
    hasSpellcasting: boolean;
    traits: string[];
    rarity: string;
    description: string;
    source: string;
    remaster: boolean;
    /** `sourceName`: nome del file Foundry (dall'uuid dell'item) quando differisce dal nome mostrato (es. "Hexes" -> "Hex Spells"). */
    classFeatures: Array<{ name: string; level: number; sourceName?: string }>;
}

export interface LoadedBackground extends LocalizedContentFields {
    id: string;
    name: string;
    boosts: string[];
    trainedSkills: string[];
    trainedLore: string;
    /** All lore skills the background offers (player picks one when more than one) */
    loreOptions: string[];
    /** Skills the player must pick one from (ChoiceSet flag "skill", e.g. Martial Disciple: Acrobatics/Athletics) */
    skillChoices: string[];
    /** Skill-dependent feat grants (skill id -> feat slug), from predicated GrantItem rules (Martial Disciple) */
    skillFeatGrants: Record<string, string>;
    featId: string;
    /** All feats granted by the background (some grant two, e.g. Hermean Heritor) */
    featIds: string[];
    traits: string[];
    rarity: string;
    description: string;
    /** Description with its Foundry markup (paragraphs, lists), for RichDescription */
    rawDescription?: string;
    source: string;
    remaster: boolean;
    /** Foundry rules (Sense, Resistance, ...), read through utils/activeRules.ts */
    rules?: Array<Record<string, unknown>>;
}

export interface LoadedGear extends LocalizedContentFields {
    isAmmo?: boolean;
    id: string;
    name: string;
    nameIt?: string;
    level: number;
    priceGp: number;
    bulk: number;
    /** Projectiles per listed Bulk (Player Core / Guns & Gears ammunition tables). Magazines are individual units. */
    bulkPer?: number;
    /** Bulk when carried or stowed instead of worn. Zero is a valid value. */
    heldOrStowed?: number;
    traits: string[];
    /** Foundry classification tags (e.g. alchemical-food), separate from game traits. */
    otherTags?: string[];
    /** Foundry consumable category (elixir, other = alchemical tools, poison, drug, potion…); only on consumables */
    consumableCategory?: string;
    rarity: string;
    description: string;
    rawDescription?: string;
    category: 'equipment' | 'consumable' | 'treasure' | 'backpack' | 'kit';
    /** Pieces per listed Price. Inventory quantities always count individual pieces. */
    qty?: number;
    isContainer?: boolean;  // Whether this item can hold other items
    capacity?: number;      // Bulk capacity of this container
    bulkReduction?: number; // Amount of bulk ignored for items inside (e.g., 2 for backpack)
    sharesBackpackLimit?: boolean;
    rules?: any[];          // FlatModifier and other rules that provide bonuses
    apex?: AbilityName;     // Apex items that boost ability scores (e.g., Belt of Giant Strength)
    acBonus?: number;       // Direct AC bonus (e.g., Armored Cloak)
    investable?: boolean;   // Whether this item can be invested (has "invested" trait)
    /** Foundry `system.usage.value` («affixed-to-metal-armor-or-a-weapon», «held-in-one-hand»…) */
    usage?: string;
    /** Wand with a fixed spell (Foundry system.spell, slimmed to name and rank; utils/namedWands.ts) */
    fixedSpell?: { name: string; rank: number };
    /** Fundamental runes the item comes with (Foundry system.runes), e.g. Handwraps of Mighty Blows +1 */
    baseRunes?: { potencyRune?: number; strikingRune?: 'striking' | 'greaterStriking' | 'majorStriking' | 'mythicStriking' };
}

const STRIKING_BY_VALUE = ['', 'striking', 'greaterStriking', 'majorStriking', 'mythicStriking'] as const;

/** Foundry property rune ids of the "greaterX" form match the app tables' "xGreater" keys (greaterFrost -> frostGreater) */
function normalizePropertyRuneId(id: string): string {
    const m = /^greater([A-Z]\w*)$/.exec(id);
    return m ? `${m[1][0].toLowerCase()}${m[1].slice(1)}Greater` : id;
}

function parsePropertyRunes(raw: RawItemRunes['property']): string[] {
    const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
    return list.filter((id): id is string => typeof id === 'string' && id.length > 0).map(normalizePropertyRuneId);
}

/**
 * The items whose DESCRIPTION declares the built-in runes, so `system.specific.runes` is trusted for them (Foundry `_id`, with the slug in the comment).
 * `system.specific.runes` is NOT reliable on its own: Nyctessa's Staff has 2/2 there but its description names no rune at all (a Foundry data error),
 * so a generic "take the higher of the two" would give it +2 greater striking. Add an item here only after reading the rune statement in its description.
 */
const SPECIFIC_RUNES_DECLARED_BY_DESCRIPTION: ReadonlySet<string> = new Set([
    'U266pQUnWwKYImhD', // rod-of-razors: «A rod of razors gains the effects of a +2 adamantine greater striking halberd» (potency 2, striking 2 = greater striking)
]);

/**
 * The built-in runes of an item: `system.runes`, plus `system.specific.runes` ONLY for the items in SPECIFIC_RUNES_DECLARED_BY_DESCRIPTION (the HIGHEST of each
 * fundamental rune and the union of the property runes, never their sum). `system.runes` alone is wrong for the Rod of Razors (runes 0, the description says +2 greater
 * striking); for every other item the specific runes are ignored (the Greater / Major versions already carry the higher `system.runes`).
 */
function withSpecificRunes(itemId: string | undefined, runes: RawItemRunes | undefined, specific: RawItemSpecific | undefined): RawItemRunes | undefined {
    const s = itemId && SPECIFIC_RUNES_DECLARED_BY_DESCRIPTION.has(itemId) ? specific?.runes : undefined;
    if (!s) return runes;
    if (!runes) return s;
    const property = [...new Set([...parsePropertyRunesRaw(runes.property), ...parsePropertyRunesRaw(s.property)])];
    return {
        potency: Math.max(runes.potency || 0, s.potency || 0),
        striking: Math.max(runes.striking || 0, s.striking || 0),
        resilient: Math.max(runes.resilient || 0, s.resilient || 0),
        reinforcing: Math.max(runes.reinforcing || 0, s.reinforcing || 0),
        property,
    };
}

/** The property runes as listed in the data (array, or the `{"0": ""}` object), without normalising the ids */
function parsePropertyRunesRaw(raw: RawItemRunes['property']): string[] {
    const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
    return list.filter((id): id is string => typeof id === 'string' && id.length > 0);
}

/** The runes a specific weapon ships with (Foundry system.runes + system.specific.runes), or undefined for a plain weapon */
function parseWeaponBaseRunes(runes: RawItemRunes | undefined): LoadedWeaponBaseRunes | undefined {
    if (!runes) return undefined;
    const potencyRune = runes.potency || 0;
    const strikingRune = STRIKING_BY_VALUE[runes.striking || 0] || undefined;
    const propertyRunes = parsePropertyRunes(runes.property);
    if (!potencyRune && !strikingRune && propertyRunes.length === 0) return undefined;
    return {
        ...(potencyRune ? { potencyRune } : {}),
        ...(strikingRune ? { strikingRune } : {}),
        ...(propertyRunes.length > 0 ? { propertyRunes } : {}),
    };
}

/** The runes a specific armor ships with (Foundry system.runes), or undefined for a plain armor */
function parseArmorBaseRunes(runes: RawItemRunes | undefined): LoadedArmorBaseRunes | undefined {
    if (!runes) return undefined;
    const potencyRune = runes.potency || 0;
    const resilient = runes.resilient || 0;
    const propertyRunes = parsePropertyRunes(runes.property);
    if (!potencyRune && !resilient && propertyRunes.length === 0) return undefined;
    return {
        ...(potencyRune ? { potencyRune } : {}),
        ...(resilient >= 1 && resilient <= 4 ? { resilientRune: resilient as 1 | 2 | 3 | 4 } : {}),
        ...(propertyRunes.length > 0 ? { propertyRunes } : {}),
    };
}

// ============ Transform Functions ============

function transformWeapon(raw: RawPF2eItem): LoadedWeapon | null {
    if (raw.type !== 'weapon') return null;

    const sys = raw.system as unknown as RawWeaponSystem;
    if (!sys.damage) return null;

    const usage = sys.usage?.value || 'held-in-one-hand';
    const hands = usage.includes('two-hand') || usage.includes('held-in-two') ? 2 : 1;

    const price = sys.price?.value || {};
    const priceGp = (price.gp || 0) + (price.sp || 0) / 10 + (price.cp || 0) / 100;
    return {
        id: raw._id,
        name: raw.name,
        category: (sys.category || 'simple') as LoadedWeapon['category'],
        group: sys.group || 'other',
        ...(sys.meleeUsage && { meleeUsage: sys.meleeUsage }),
        ...(sys.baseItem ? { baseItem: sys.baseItem } : {}),
        ...(sys.usage?.value ? { usage: sys.usage.value } : {}),
        damage: `${sys.damage.dice}${sys.damage.die}`,
        damageType: sys.damage.damageType || 'slashing',
        traits: sys.traits?.value || [],
        rarity: sys.traits?.rarity || 'common',
        hands,
        bulk: sys.bulk?.value || 0,
        priceGp,
        range: sys.range,
        reload: sys.reload?.value || '-',
        level: sys.level?.value || 0,
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: sys.description?.value || '', // per le attivazioni delle armi magiche (Sparkblade…)
        rules: fixKnownWeaponRules(raw.name, itemRulesOf(sys)),
        ...(sys.apex?.attribute ? { apex: sys.apex.attribute } : {}),
        ...(parseWeaponBaseRunes(withSpecificRunes(raw._id, sys.runes, sys.specific)) ? { baseRunes: parseWeaponBaseRunes(withSpecificRunes(raw._id, sys.runes, sys.specific)) } : {}),
        // Foundry (character/document.ts): system.bonus is an item bonus to attack only for the `bomb` weapon group
        ...(sys.group === 'bomb' && sys.bonus?.value ? { attackBonus: sys.bonus.value } : {}),
        // The bomb's own persistent and splash damage (Player Core 2, «Splash Trait»: «1 acid damage, 1d6 persistent acid damage, and 1 acid splash damage»): rolls of their own on its Strike
        ...(sys.group === 'bomb' && sys.damage.persistent && sys.damage.persistent.number > 0 ? { bombPersistent: { number: sys.damage.persistent.number, faces: sys.damage.persistent.faces ?? null, type: sys.damage.persistent.type } } : {}),
        ...(sys.group === 'bomb' && sys.splashDamage?.value ? { bombSplash: sys.splashDamage.value } : {}),
    };
}

function transformAction(raw: RawPF2eItem, filePath: string): LoadedAction | null {
    if (raw.type !== 'action') return null;

    const sys = raw.system as unknown as RawActionSystem;
    const description = sys.description?.value || '';

    const { type, actions } = fixKnownActionCost(raw._id, sys.actionType?.value, sys.actions?.value);
    const { traits, tags } = fixKnownTacticTraits(raw._id, sys.traits?.value ?? [], sys.traits?.otherTags ?? []);
    let cost: LoadedAction['cost'] = '1';
    if (type === 'free' || type === 'reaction') cost = type;
    else if (actions === 2) cost = '2';
    else if (actions === 3) cost = '3';

    return {
        id: raw._id,
        name: raw.name,
        cost,
        category: sys.category || 'basic',
        traits,
        ...(tags.length ? { tags } : {}),
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(description)); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: description, // Keep original HTML with all FoundryVTT tags
        filePath,
        ...(type === 'passive' ? { passive: true } : {}),
    };
}

function transformSpell(raw: RawPF2eItem): LoadedSpell | null {
    if (raw.type !== 'spell') return null;

    const sys = raw.system as unknown as RawSpellSystem;

    // Get damage string
    let damage: string | null = null;
    // All damage partials, joined with " + " (e.g. "1d12 electricity + 1d4 sonic")
    // Initial damage first, persistent damage after it (Foundry may list it first: Ancient Dust); persistent partials
    // carry the word "persistent" ("1 persistent void") so they are not shown as plain damage
    // Foundry saves some persistent partials as normal damage without the category (Weight of the World): the table marks their type
    const markedTypes = SPELL_PERSISTENT_MARK[raw.name] ?? [];
    // Bleed damage is persistent damage even without the category (Blossoming Gore)
    const isPersistentPartial = (d: { category?: string | null; type?: string } | undefined) => d?.category === 'persistent' || d?.type === 'bleed' || (!!d && markedTypes.includes(d.type ?? ''));
    const damageIds = sys.damage
        ? Object.keys(sys.damage).sort((a, b) => Number(isPersistentPartial(sys.damage![a])) - Number(isPersistentPartial(sys.damage![b])))
        : [];
    if (sys.damage && damageIds.length > 0) {
        const parts = damageIds
            .map(id => sys.damage![id])
            .filter(d => d && d.formula)
            .map(d => spellDamagePartial(d, isPersistentPartial(d)));
        if (parts.length > 0) damage = parts.join(' + ');
    }
    // Lay on Hands / Touch of the Void: the data has no `damage` of its own, only the overlays «Healing» and «Vs. Undead» / «Vs. Living». The damage against the other kind of
    // creature is a roll like any other (description: «The target takes 1d6 vitality damage with a basic Fortitude save», Heightened +1: +1d6): read from that overlay
    // (the build strips `system.overlays` from the data, vite-plugins/pf2e-json-slim.ts, so the two overlays are written in SPELL_DAMAGE_OVERLAY)
    const overlay = !damage ? SPELL_DAMAGE_OVERLAY[raw.name] : undefined;
    const overlayHeightening = overlay ? { interval: 1, increment: overlay.increment } : undefined;
    const overlaySave = overlay?.save ?? null;
    if (overlay) damage = overlay.damage;
    // Persistent damage that Foundry lists only in the description (Acid Arrow...): extra persistent partial
    const textPersistent = SPELL_PERSISTENT_FROM_TEXT[raw.name];
    let textPersistentIndex = -1;
    // (one that depends on the saving throw is not part of `damage`: it goes to `failurePersistent`, see below)
    if (textPersistent && !textPersistent.onFailure && damage && !/\bpersistent\b/.test(damage)) {
        textPersistentIndex = damage.split(/\s+\+\s+/).length;
        damage = `${damage} + ${textPersistent.formula} persistent ${textPersistent.type}`;
    }

    // Get save
    let save: string | null = null;
    if (sys.defense?.save?.statistic) {
        save = `${sys.defense.save.basic ? 'basic ' : ''}${sys.defense.save.statistic}`;
    }

    // Get area
    let area: string | null = null;
    if (sys.area?.type && sys.area?.value) {
        area = `${sys.area.value}-foot ${sys.area.type}`;
    }

    // Get traits to check for cantrip
    const traits = sys.traits?.value || [];
    const isCantrip = traits.includes('cantrip');

    // Check if this is a ritual (rituals have the ritual property in system)
    const isRitual = sys.ritual !== undefined && sys.ritual !== null;

    // Parse heightening data
    let heightening: SpellHeightening | undefined;
    if (sys.heightening) {
        heightening = {
            type: sys.heightening.type,
            interval: sys.heightening.interval,
            levels: sys.heightening.levels ? Object.entries(sys.heightening.levels).reduce((acc, [level, data]) => {
                acc[level] = {
                    damage: data.damage,
                    area: data.area,
                };
                return acc;
            }, {} as Record<string, HeighteningLevelData>) : undefined,
            // Re-key by the position of the matching damage partial ('0', '1', ...) so the
            // heightening code can pair each increase with the right base partial.
            damage: sys.heightening.damage
                ? Object.entries(sys.heightening.damage).reduce((acc, [key, inc], i) => {
                    const idx = damageIds.indexOf(key);
                    acc[String(idx >= 0 ? idx : i)] = inc;
                    return acc;
                }, textPersistentIndex >= 0 && textPersistent ? { [String(textPersistentIndex)]: textPersistent.increment } as Record<string, string> : {} as Record<string, string>)
                : undefined,
            area: sys.heightening.area,
        };
    }

    heightening = fixKnownSpellHeightening(raw.name, heightening);
    const rankDamageFormula = damage && /@item\.(?:rank|level)\b/.test(damage) ? damage : undefined;
    // Persistent damage that depends on an outcome or a condition: apart from `damage` (see spellPersistentFromText.ts).
    const conditionalPersistent = getConditionalPersistentEntries(raw.name)
        .map(e => ({ ...e, interval: e.interval ?? (heightening?.interval || 1) }));
    const description = fixKnownSpellDescription(raw.name, sys.description?.value || '');

    return {
        id: raw._id,
        name: raw.name,
        rank: isCantrip ? 0 : (sys.level?.value || 0),
        traditions: sys.traits?.traditions || [],
        traits,
        rarity: sys.traits?.rarity || 'common',
        castTime: sys.time?.value || '2',
        range: sys.range?.value || '',
        area,
        duration: sys.duration?.value || '',
        // A sustained spell with no written time (Quench, Breath of Drought: `duration.value` empty) still HAS a duration: Widen Spell and Spiritual Expansion Spell skip it
        ...(sys.duration?.sustained ? { sustained: true } : {}),
        damage: rankDamageFormula ? resolveItemRankInDice(rankDamageFormula, sys.level?.value || 1) : damage,
        ...(rankDamageFormula ? { rankDamageFormula } : {}),
        ...((damageIds.length > 0 && damageIds.every(id => { const k = sys.damage[id]?.kinds; return Array.isArray(k) && k.length > 0 && k.every(x => x === 'healing'); }))
            || (!damage && descriptionRollsOnlyHealing(sys.description?.value || '')) ? { healingOnly: true } : {}),
        ...(overlay ? { healingPerRank: overlay.healingPerRank } : {}),
        save: save ?? overlaySave,
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(description)); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: description, // Keep original HTML with all FoundryVTT tags
        isRitual,
        ritualInfo: isRitual ? {
            primaryCheck: sys.ritual?.primary?.check || '',
            secondaryCasters: sys.ritual?.secondary?.casters || 0,
            secondaryCheck: sys.ritual?.secondary?.checks || '',
            cost: sys.cost?.value || '',
        } : undefined,
        source: sys.publication?.title || '',
        heightening: heightening ?? (overlayHeightening ? { type: 'interval', interval: overlayHeightening.interval ?? 1, damage: { '0': overlayHeightening.increment } } : undefined),
        ...(conditionalPersistent.length > 0 ? { conditionalPersistent } : {}),
        ...(SPELLS_PERSISTENT_ONLY.has(raw.name) && !damage ? { persistentOnly: true as const } : {}),
    };
}

function transformFeat(raw: RawPF2eItem): LoadedFeat | null {
    if (raw.type !== 'feat') return null;

    const sys = raw.system as unknown as RawFeatSystem;

    // Determine action type
    const type = fixKnownFeatActionType(raw._id, sys.actionType?.value);
    const actionType = type === 'action' || type === 'reaction' || type === 'free' ? type : 'passive';

    // Get action cost for action types
    let actionCost: number | null = null;
    if (actionType === 'action' && sys.actions?.value) {
        actionCost = sys.actions.value;
    }

    // For feats that can be used in multiple ways (e.g., reaction OR 2-action activity)
    // parse the description to extract alternative action costs
    const altActionCosts: number[] = [];
    const description = fixKnownFeatDescription(raw.name, sys.description?.value || '');

    // Check for reaction indicator
    const hasReaction = /<span[^>]*action-glyph[^>]*>R<\/span>/i.test(description) ||
        /<span[^>]*action-glyph[^>]*>reaction<\/span>/i.test(description);

    // Check for numeric action glyphs like <span class="action-glyph">2</span>
    const actionGlyphPattern = /<span[^>]*action-glyph[^>]*>(\d+)<\/span>/gi;
    const foundCosts = new Set<number>();

    let match;
    while ((match = actionGlyphPattern.exec(description)) !== null) {
        const costNum = parseInt(match[1]);
        if (!isNaN(costNum) && costNum >= 1 && costNum <= 3) {
            foundCosts.add(costNum);
        }
    }

    // If we found numeric action costs or reaction, process them
    if (foundCosts.size > 0 || hasReaction) {
        const costsArray = Array.from(foundCosts).sort();

        // Use the first numeric cost as actionCost if not already set
        if (actionCost === null && costsArray.length > 0) {
            actionCost = costsArray[0];
        }

        // Add remaining costs as alternatives
        for (const cost of costsArray) {
            if (actionCost !== cost) {
                altActionCosts.push(cost);
            }
        }

        // For reaction feats that also have a numeric cost alternative
        // mark the reaction as the primary if actionType is reaction
        // but don't add it to altActionCosts since it's not a "numeric" cost
        if (hasReaction && actionType !== 'reaction') {
            // This feat has both reaction and numeric cost options
            // Keep the reaction type but add the numeric cost to alternatives
            altActionCosts.push(...costsArray.filter(c => c !== actionCost));
        }
    }

    // Fallback: check for "X-action activity" patterns
    if (altActionCosts.length === 0) {
        const activityMatch = description.match(/(\d+)-action activity/gi);
        if (activityMatch) {
            activityMatch.forEach(match => {
                const costNum = parseInt(match.match(/\d+/)![0]);
                if (!isNaN(costNum) && costNum >= 1 && costNum <= 3) {
                    if (actionCost === null) {
                        actionCost = costNum;
                    } else if (actionCost !== costNum && !altActionCosts.includes(costNum)) {
                        altActionCosts.push(costNum);
                    }
                }
            });
        }
    }

    // Normalize category
    let category: LoadedFeat['category'] = 'general';
    const rawCategory = sys.category?.toLowerCase() || '';
    if (rawCategory === 'ancestry') category = 'ancestry';
    else if (rawCategory === 'class') category = 'class';
    else if (rawCategory === 'skill') category = 'skill';
    else if (rawCategory === 'general') category = 'general';
    else if (rawCategory === 'archetype') category = 'archetype';
    else if (rawCategory === 'mythic') category = 'mythic';
    else if (rawCategory === 'bonus') category = 'bonus';

    // Extract prerequisites as strings
    const prerequisites = (sys.prerequisites?.value || []).map(p => p.value);

    // Generate ID from name for consistency (matches granted item UUID format)
    // This ensures that feats granted via UUIDs can be found in the database
    // Parentheses are dropped ("Animal Empathy (Ranger)" -> animal-empathy-ranger) to match the repair in recalculateCharacter
    const id = raw.name.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, '');

    // Store the raw _id for matching with character.feats.featId
    const rawId = raw._id;

    return {
        id,
        rawId,
        name: raw.name,
        category,
        level: sys.level?.value || 1,
        actionType,
        actionCost,
        altActionCosts: altActionCosts.length > 0 ? altActionCosts : undefined,
        traits: fixKnownFeatTraits(id, sys.traits?.value || []),
        rarity: sys.traits?.rarity || 'common',
        prerequisites: fixKnownFeatPrerequisites(id, withSupplementPrerequisites(id, prerequisites)),
        // For display purposes (cleaned on first read: see lazyOwn)
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(description)); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: description, // Keep original HTML with all FoundryVTT tags
        maxTakable: sys.maxTakable,
        ...(sys.frequency && typeof sys.frequency.max === 'number' && typeof sys.frequency.per === 'string' ? { frequency: { max: sys.frequency.max, per: sys.frequency.per } } : {}),
        // Senza publication (custom) non marcare Legacy
        remaster: sys.publication ? sys.publication.remaster === true : true,
        source: sys.publication?.title || '',
        rules: withSupplementRules(id, fixKnownFeatRules(id, sys.rules)),
        subfeatures: sys.subfeatures,
    };
}

function transformCondition(raw: RawPF2eItem): LoadedCondition | null {
    if (raw.type !== 'condition') return null;

    const sys = raw.system as unknown as RawConditionSystem;

    // Parse rules into our format
    const rules: ConditionRule[] = [];
    const grants: string[] = [];
    const grantsDetached: string[] = [];
    if (sys.rules && Array.isArray(sys.rules)) {
        for (const rule of sys.rules) {
            if (rule.key === 'GrantItem' && typeof rule.uuid === 'string') {
                const m = rule.uuid.match(/conditionitems\.Item\.([\w-]+)$/);
                if (m) {
                    grants.push(m[1].toLowerCase());
                    // onDeleteActions.granter "detach": the granted condition outlives the one that granted it (Unconscious → Prone)
                    const onDelete = rule.onDeleteActions as { granter?: string } | undefined;
                    if (onDelete?.granter === 'detach') grantsDetached.push(m[1].toLowerCase());
                }
                continue;
            }
            if (rule.key === 'FlatModifier' && rule.selector && rule.value) {
                // A Foundry rule can list several selectors: one ConditionRule per known selector
                const rawSelectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).map(String);
                const selectors = rawSelectors
                    .map(mapConditionSelector)
                    .filter((s): s is ConditionRuleSelector => s !== null);
                if (selectors.length === 0) continue;

                // A predicate (initiative, auditory checks...) makes the rule situational
                const conditional = Array.isArray(rule.predicate) ? rule.predicate.length > 0 : !!rule.predicate;

                // Parse type
                const ruleType = mapConditionRuleType(rule.type);

                // Parse value - handle formulas like "-@item.badge.value"
                let value = 0;
                if (typeof rule.value === 'number') {
                    value = rule.value;
                } else if (typeof rule.value === 'string') {
                    // For formulas, we'll store -1 as placeholder (actual value computed at runtime)
                    if (rule.value.includes('@item.badge.value')) {
                        value = -1; // Marker that this uses the condition's value
                    }
                }

                for (const selector of new Set(selectors)) {
                    rules.push(conditional ? { selector, type: ruleType, value, conditional } : { selector, type: ruleType, value });
                }
            }
        }
    }

    // The GrantItem rule carries no value: the value of a granted valued condition (Encumbered → Clumsy 1) is only in the description link "…conditionitems.Item.Clumsy]{Clumsy 1}"
    const grantValues: Record<string, number> = {};
    for (const m of (sys.description?.value || '').matchAll(/conditionitems\.Item\.([\w-]+)\]\{[^}]*?\s(\d+)\}/g)) {
        const slug = m[1].toLowerCase();
        if (grants.includes(slug)) grantValues[slug] = Number(m[2]);
    }
    return {
        id: raw._id,
        name: raw.name,
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        isValued: sys.value?.isValued || false,
        value: sys.value?.value || null,
        group: sys.group || '',
        rules,
        grants,
        grantsDetached,
        grantValues,
    };
}

/** The Foundry rules of an armor/shield/weapon (undefined when it has none). */
function itemRulesOf(sys: unknown): Array<Record<string, unknown>> | undefined {
    const rules = (sys as { rules?: Array<Record<string, unknown>> }).rules;
    return Array.isArray(rules) && rules.length > 0 ? fixKnownRuleTypos(rules) : undefined;
}

function transformArmor(raw: RawPF2eItem): LoadedArmor | null {
    if (raw.type !== 'armor') return null;

    const sys = raw.system as unknown as RawArmorSystem;
    const price = sys.price?.value || {};
    const priceGp = (price.gp || 0) + (price.sp || 0) / 10 + (price.cp || 0) / 100;

    return {
        id: raw._id,
        name: raw.name,
        category: (sys.category || 'unarmored') as LoadedArmor['category'],
        baseItem: sys.baseItem ?? null,
        group: sys.group || '',
        acBonus: sys.acBonus || 0,
        dexCap: sys.dexCap !== undefined && sys.dexCap !== null ? sys.dexCap : 99,
        checkPenalty: sys.checkPenalty || 0,
        speedPenalty: sys.speedPenalty || 0,
        strength: sys.strength ?? null,
        bulk: sys.bulk?.value || 0,
        priceGp,
        level: sys.level?.value || 0,
        traits: sys.traits?.value || [],
        rarity: sys.traits?.rarity || 'common',
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: sys.description?.value || '',
        rules: itemRulesOf(sys),
        ...(sys.apex?.attribute ? { apex: sys.apex.attribute } : {}),
        ...(parseArmorBaseRunes(withSpecificRunes(raw._id, sys.runes, sys.specific)) ? { baseRunes: parseArmorBaseRunes(withSpecificRunes(raw._id, sys.runes, sys.specific)) } : {}),
    };
}

function transformShield(raw: RawPF2eItem): LoadedShield | null {
    if (raw.type !== 'shield') return null;

    const sys = raw.system as unknown as RawShieldSystem;
    const price = sys.price?.value || {};
    const priceGp = (price.gp || 0) + (price.sp || 0) / 10 + (price.cp || 0) / 100;
    const inText = fixKnownShieldStats(raw._id);
    const reinforcing = inText?.reinforcingRune ?? sys.runes?.reinforcing;

    return {
        id: raw._id,
        name: raw.name,
        acBonus: sys.acBonus || 0,
        hardness: inText?.hardness ?? (sys.hardness || 0),
        hp: inText?.hp ?? (sys.hp?.value || 0),
        maxHp: inText?.hp ?? (sys.hp?.max || 0),
        speedPenalty: sys.speedPenalty || 0,
        bulk: sys.bulk?.value || 0,
        priceGp,
        level: sys.level?.value || 0,
        traits: sys.traits?.value || [],
        rarity: sys.traits?.rarity || 'common',
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: sys.description?.value || '',
        rules: itemRulesOf(sys),
        ...(sys.baseItem ? { baseItem: sys.baseItem } : {}),
        ...(reinforcing && reinforcing >= 1 && reinforcing <= 6
            ? { baseRunes: { reinforcingRune: reinforcing as 1 | 2 | 3 | 4 | 5 | 6 } }
            : {}),
    };
}

function transformAncestry(raw: RawPF2eItem): LoadedAncestry | null {
    if (raw.type !== 'ancestry') return null;

    const system = fixKnownAncestrySystem(raw.name, raw.system);
    const sys = system as unknown as RawAncestrySystem;

    // Extract boosts from the record structure
    const boosts: string[] = [];
    if (sys.boosts) {
        for (const key of Object.keys(sys.boosts)) {
            const boost = sys.boosts[key];
            if (boost.value && boost.value.length > 0) {
                // If only one option, it's a fixed boost
                if (boost.value.length === 1) {
                    boosts.push(boost.value[0]);
                } else if (boost.value.length === 6) {
                    boosts.push('free'); // All 6 abilities = free choice
                }
            }
        }
    }

    // Extract flaws
    const flaws: string[] = [];
    if (sys.flaws) {
        for (const key of Object.keys(sys.flaws)) {
            const flaw = sys.flaws[key];
            if (flaw.value && flaw.value.length > 0) {
                flaws.push(...flaw.value);
            }
        }
    }

    // Map size
    const sizeMap: Record<string, 'tiny' | 'small' | 'medium' | 'large'> = {
        'tiny': 'tiny',
        'sm': 'small',
        'small': 'small',
        'med': 'medium',
        'medium': 'medium',
        'lg': 'large',
        'large': 'large',
    };

    return {
        id: raw._id,
        name: raw.name,
        hp: sys.hp || 8,
        speed: sys.speed || 25,
        size: sizeMap[sys.size?.toLowerCase()] || 'medium',
        boosts,
        flaws,
        languages: sys.languages?.value || [],
        bonusLanguages: sys.additionalLanguages?.count || 0,
        traits: sys.traits?.value || [],
        rarity: sys.traits?.rarity || 'common',
        vision: sys.vision || 'normal',
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: sys.description?.value || '',
        source: sys.publication?.title || '',
        remaster: sys.publication?.remaster || false,
        rules: (raw.system as unknown as { rules?: Array<Record<string, unknown>> }).rules || undefined,
        featureNames: ancestryGrantedFeatureNames({ ...raw, system }),
    };
}

/** Names of the `ancestryfeatures` items an ancestry JSON lists in `system.items`. */
function ancestryGrantedFeatureNames(raw: RawPF2eItem): string[] | undefined {
    const items = (raw.system as unknown as { items?: Record<string, { name?: string; uuid?: string }> }).items;
    const names = Object.values(items || {})
        .filter(i => typeof i?.name === 'string' && /\.ancestryfeatures\./.test(i.uuid || ''))
        .map(i => i.name as string);
    return names.length > 0 ? names : undefined;
}

function transformHeritage(raw: RawPF2eItem): LoadedHeritage | null {
    if (raw.type !== 'heritage') return null;

    const sys = raw.system as unknown as RawHeritageSystem;

    return {
        id: raw._id,
        name: raw.name,
        ancestrySlug: sys.ancestry?.slug || null,
        traits: sys.traits?.value || [],
        rarity: sys.traits?.rarity || 'common',
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        source: sys.publication?.title || '',
        remaster: sys.publication?.remaster || false,
        rules: fixKnownHeritageRuleTypes(raw.name, sys.rules) || undefined, // Include rules for ChoiceSet, GrantItem, etc.
    };
}

/**
 * "You're trained in the Intimidation skill and the Legal Lore or Warfare Lore skill." -> ['Legal Lore', 'Warfare Lore'].
 * Returns [] when the sentence has no Lore, grants several Lores, or has any unnamed Lore ("a Lore skill related to...").
 */
export function parseNamedLoresFromDescription(html: string): string[] {
    const text = html.replace(/<[^>]+>/g, ' ').replace(/@\w+\[[^\]]*\](\{[^}]*\})?/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ');
    const sentence = /trained in[^.]*\bLore\b[^.]*/i.exec(text)?.[0];
    if (!sentence || /\b(two|three|four|five)\b/i.test(sentence)) return [];
    const named = [...sentence.matchAll(/([A-Z][A-Za-z'-]*(?:\s(?:of|the)\s[A-Z][A-Za-z'-]*|\s[A-Z][A-Za-z'-]*)*)\s+Lore\b/g)].map(m => `${m[1]} Lore`);
    const all = sentence.match(/\bLore\b/g)?.length ?? 0;
    if (named.length === 0 || named.length !== all) return [];
    return named;
}

/**
 * Fixed skill trainings of a class rule list: `ActiveEffectLike` upgrade of `system.skills.<skill>.rank` to 1+
 * (no `{item|...}` placeholder: those are the ChoiceSet skills handled by `skillChoices`).
 * Returns skill -> feature slug that switches it off ('' when unconditional). A predicate other than a single
 * `not feature:<slug>` is not understood and the rule is skipped.
 */
export function classRankUpgradeSkills(rules: RawFoundryRule[]): Record<string, string> {
    const result: Record<string, string> = {};
    for (const r of rules) {
        if (r.key !== 'ActiveEffectLike' || r.mode !== 'upgrade' || typeof r.path !== 'string') continue;
        const skill = /^system\.skills\.([a-z]+)\.rank$/.exec(r.path)?.[1];
        if (!skill || typeof r.value !== 'number' || r.value < 1) continue;
        const predicate = r.predicate;
        if (predicate === undefined) { result[skill] = ''; continue; }
        if (!Array.isArray(predicate) || predicate.length !== 1) continue;
        const only = predicate[0] as { not?: unknown };
        const feature = typeof only?.not === 'string' ? /^feature:([\w-]+)$/.exec(only.not)?.[1] : undefined;
        if (feature) result[skill] = feature;
    }
    return result;
}

function transformClass(raw: RawPF2eItem): LoadedClass | null {
    if (raw.type !== 'class') return null;

    const sys = raw.system as unknown as RawClassSystem;

    // Extract class features from items
    const classFeatures: Array<{ name: string; level: number; sourceName?: string }> = [];
    if (sys.items) {
        for (const key of Object.keys(sys.items)) {
            const item = sys.items[key];
            if (item.name && item.level !== undefined) {
                // Il nome dell'item puo' differire dal file Foundry (es. "Deity" -> "Deity (Cleric)"): l'uuid punta al file giusto
                const uuidName = item.uuid?.split('.Item.')[1];
                classFeatures.push(uuidName && uuidName !== item.name
                    ? { name: item.name, level: item.level, sourceName: uuidName }
                    : { name: item.name, level: item.level });
            }
        }
    }
    // Sort by level
    classFeatures.sort((a, b) => a.level - b.level);

    // Class skill choices: Foundry ChoiceSet rules with a skill list (Fighter), or the Animist's
    // "Religion and either Nature or Occultism" which Foundry does not model (only `religion` in trainedSkills).
    // The Thaumaturge is trained in ALL of Arcana/Nature/Occultism/Religion: the plain list is kept as trained skills.
    let trainedSkillList = sys.trainedSkills?.value || [];
    let skillChoices: { flag: string; options: string[] } | undefined;
    const classRules: RawFoundryRule[] = sys.rules || [];
    const skillChoiceRule = classRules.find(
        (r: RawFoundryRule) => r.key === 'ChoiceSet' && Array.isArray(r.choices) && r.choices.length > 1 &&
            classRules.some((e: RawFoundryRule) => typeof e.path === 'string' && e.path.includes('rulesSelections.' + r.flag) && /system\.skills\./.test(e.path))
    );
    if (skillChoiceRule) {
        skillChoices = { flag: String(skillChoiceRule.flag), options: (skillChoiceRule.choices as Array<{ value?: unknown }>).map(c => String(c.value)) };
    } else if (raw.name === 'Animist') {
        // War of Immortals, Initial Proficiencies: "Trained in Religion and either Nature or Occultism"
        skillChoices = { flag: 'animistSkill', options: ['nature', 'occultism'] };
    }
    // Skills the class trains through a fixed ActiveEffectLike on `system.skills.<skill>.rank` (Ranger: Nature),
    // which Foundry keeps outside `trainedSkills`. A predicate `not feature:<slug>` (Ranger Vindicator replaces
    // Nature with Religion) cannot be evaluated here: it is recorded and resolved per character by
    // `getClassTrainedSkills` (utils/classTrainedSkills.ts).
    const trainedSkillsUnlessFeature = classRankUpgradeSkills(classRules);
    for (const skill of Object.keys(trainedSkillsUnlessFeature)) {
        if (!trainedSkillList.includes(skill)) trainedSkillList = [...trainedSkillList, skill];
    }
    // Commander: Foundry has no trainedSkills.custom, but the class is trained in Warfare Lore (Battlecry!)
    const classLore = sys.trainedSkills?.custom ? sys.trainedSkills.custom.trim() : (raw.name === 'Commander' ? 'Warfare Lore' : undefined);

    return {
        id: raw._id,
        name: raw.name,
        hp: sys.hp || 8,
        keyAbility: sys.keyAbility?.value || [],
        perception: sys.perception || 1,
        fortitude: sys.savingThrows?.fortitude || 1,
        reflex: sys.savingThrows?.reflex || 1,
        will: sys.savingThrows?.will || 1,
        attacks: {
            simple: sys.attacks?.simple || 0,
            martial: sys.attacks?.martial || 0,
            advanced: sys.attacks?.advanced || 0,
            unarmed: sys.attacks?.unarmed || 0,
        },
        defenses: {
            unarmored: sys.defenses?.unarmored || 0,
            light: sys.defenses?.light || 0,
            medium: sys.defenses?.medium || 0,
            heavy: sys.defenses?.heavy || 0,
        },
        trainedSkills: trainedSkillList,
        trainedSkillsUnlessFeature: Object.keys(trainedSkillsUnlessFeature).length > 0 ? trainedSkillsUnlessFeature : undefined,
        skillChoices,
        classLore,
        additionalSkills: sys.trainedSkills?.additional || 0,
        ancestryFeatLevels: sys.ancestryFeatLevels?.value || [],
        classFeatLevels: sys.classFeatLevels?.value || [],
        generalFeatLevels: sys.generalFeatLevels?.value || [],
        skillFeatLevels: sys.skillFeatLevels?.value || [],
        skillIncreaseLevels: sys.skillIncreaseLevels?.value || [],
        hasSpellcasting: sys.spellcasting > 0,
        traits: sys.traits?.value || [],
        rarity: sys.traits?.rarity || 'common',
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: sys.description?.value || '',
        source: sys.publication?.title || '',
        remaster: sys.publication?.remaster || false,
        classFeatures,
    };
}

function transformBackground(raw: RawPF2eItem): LoadedBackground | null {
    if (raw.type !== 'background') return null;

    const sys = raw.system as unknown as RawBackgroundSystem;

    // Extract boosts from the record structure
    // PF2E background boosts have two entries:
    // - "0": 2 fixed ability options (e.g., ["cha", "dex"])
    // - "1": either 2 options OR all 6 abilities (meaning free choice)
    const boosts: string[] = [];
    if (sys.boosts) {
        const boostKeys = Object.keys(sys.boosts).sort();
        for (const key of boostKeys) {
            const boost = sys.boosts[key];
            if (boost.value && boost.value.length > 0) {
                // If 6 abilities, it's a free choice
                if (boost.value.length === 6) {
                    boosts.push('free');
                } else {
                    // Add the available options
                    boosts.push(...boost.value);
                }
            }
        }
    }

    // Extract trained skills
    const trainedSkills: string[] = sys.trainedSkills?.value || [];

    // Get the granted feats (some backgrounds grant two)
    const featIds: string[] = [];
    if (sys.items) {
        for (const key of Object.keys(sys.items)) {
            const item = sys.items[key];
            if (item.name && item.uuid) {
                // Same slug convention as transformFeat ("Virtuosic Performer" -> "virtuosic-performer")
                featIds.push(item.name.toLowerCase().replace(/\s+/g, '-'));
            }
        }
    }
    const featId = featIds[0] || '';

    // Lore skills: clean up Foundry free text ("or Mercantile Lore", "**Boneyard Lore (with ...)")
    const cleanLore = (l: string) => fixKnownTypos(l.replace(/\*+/g, '').replace(/\(.*?\)/g, '').replace(/^\s*or\s+/i, '').trim());
    const loreOptions: string[] = [];
    if (sys.trainedSkills?.custom) {
        loreOptions.push(cleanLore(sys.trainedSkills.custom));
    }
    for (const l of sys.trainedSkills?.lore || []) {
        const c = cleanLore(l);
        if (c && !loreOptions.includes(c)) loreOptions.push(c);
    }
    // Foundry leaves trainedSkills.lore empty for many backgrounds that name their Lore skills only in the text
    // ("the Legal Lore or Warfare Lore skill"): read them from the trained-skills sentence, but only when every Lore
    // in it is named (a generic "a Lore skill of your choice" stays a free pick) and it is a single Lore.
    if (loreOptions.length === 0) {
        for (const l of parseNamedLoresFromDescription(sys.description?.value || '')) {
            const c = cleanLore(l);
            if (c && !loreOptions.includes(c)) loreOptions.push(c);
        }
    }
    const trainedLore = loreOptions[0] || '';

    // Skill ChoiceSet (the player picks which skill the background trains)
    const skillChoices: string[] = [];
    // skill -> feat the background grants with that pick
    const skillFeatGrants: Record<string, string> = {};
    const featSlug = (uuid: string) => (uuid.split('.').pop() || '').toLowerCase().replace(/\s+/g, '-');
    const bgRules = fixKnownBackgroundRules(((raw.system as unknown as { rules?: Array<{ key?: string; flag?: string; choices?: unknown }> }).rules) || []);
    for (const rule of bgRules) {
        if (rule.key !== 'ChoiceSet' || rule.flag !== 'skill' || !Array.isArray(rule.choices)) continue;
        for (const c of rule.choices as Array<{ value?: unknown }>) {
            // Anti-Thrune Saboteur: the option is { slug: skill, feat }, and the GrantItem reads the feat from the pick
            const pair = c?.value && typeof c.value === 'object' ? c.value as { slug?: unknown; feat?: unknown } : undefined;
            const value = typeof c?.value === 'string' ? c.value : pair?.slug;
            if (typeof value !== 'string') continue;
            const skill = value.toLowerCase();
            if (!skillChoices.includes(skill)) skillChoices.push(skill);
            if (typeof pair?.feat === 'string') skillFeatGrants[skill] = featSlug(pair.feat);
        }
    }

    // GrantItem rules predicated on "<rollOption>:<skill>" of the skill ChoiceSet
    const skillRule = (bgRules as Array<{ key?: string; flag?: string; rollOption?: string }>).find(r => r.key === 'ChoiceSet' && r.flag === 'skill');
    if (skillRule?.rollOption) {
        for (const rule of bgRules as Array<{ key?: string; predicate?: unknown[]; uuid?: string }>) {
            if (rule.key !== 'GrantItem' || !rule.uuid || !Array.isArray(rule.predicate)) continue;
            for (const p of rule.predicate) {
                if (typeof p !== 'string' || !p.startsWith(skillRule.rollOption + ':')) continue;
                const feat = featSlug(rule.uuid);
                if (feat) skillFeatGrants[p.slice(skillRule.rollOption.length + 1).toLowerCase()] = feat;
            }
        }
    }

    return {
        id: raw._id,
        name: raw.name,
        boosts,
        trainedSkills,
        skillChoices,
        skillFeatGrants,
        trainedLore,
        loreOptions,
        featId,
        featIds,
        traits: sys.traits?.value || [],
        rarity: sys.traits?.rarity || 'common',
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: sys.description?.value || '',
        source: sys.publication?.title || '',
        remaster: sys.publication?.remaster || false,
        rules: bgRules.length > 0 ? bgRules : undefined,
    };
}

/**
 * Clean up FoundryVTT UUID references from descriptions.
 * Converts @UUID[Compendium.pf2e.actionspf2e.Item.Treat Wounds] to "Treat Wounds"
 */
// Compendium packs whose item names have Italian translations
const UUID_PACK_CATEGORIES: Record<string, ContentCategory> = {
    conditionitems: 'condition', actionspf2e: 'action', 'spells-srd': 'spell',
    'feats-srd': 'feat', 'equipment-srd': 'equipment', backgrounds: 'background',
};

function cleanUuidReferences(text: string, italian = false): string {
    // Match @UUID[...] patterns and extract the item name
    // Pattern matches: @UUID[Compendium.pf2e.actionspf2e.Item.Treat Wounds]
    // The name is typically the last part after the last dot
    return resolveJournalPageLinks(text).replace(
        /@UUID\[Compendium\.[^\]]+\](?:\{([^}]+)\})?/g,
        (match, displayText) => {
            // If there's display text in curly braces, use that
            if (displayText) {
                return displayText;
            }

            // Extract the content inside the brackets
            const content = match.slice(6, -1); // Remove "@UUID[" and "]"

            // Try to extract the name (last segment after the last dot)
            // Handle cases like "Compendium.pf2e.actionspf2e.Item.Treat Wounds"
            const parts = content.split('.');
            if (parts.length >= 4) {
                // The name is after the 4th part (e.g., "Item.Treat Wounds" -> "Treat Wounds")
                // Or sometimes it's just the last part
                const lastPart = parts[parts.length - 1];

                // Also handle nested brackets like [[/act ...]]{...}
                const bracketMatch = lastPart.match(/\}\]([^\]]+)\]$/);
                if (bracketMatch) {
                    return bracketMatch[1];
                }

                // Check if there's a display text in curly braces at the end
                const curlyMatch = content.match(/\{([^}]+)\}$/);
                if (curlyMatch) {
                    return curlyMatch[1];
                }

                // Return the last part as the name (Italian name when translated)
                // A journal page link without label: the readable anchor, never the page id (the ones without anchor were dropped above)
                const pageText = journalPageLinkText(content);
                if (pageText !== undefined) return pageText;
                // The name after «.Item.» (the last dot-segment is empty for «A Little Bird Told Me...»): the same extraction as the rich parser
                const name = uuidItemName(content) || lastPart.replace(/\\/g, '').trim();
                // Effect items («Effect: Blood-Drinker Blade» → «Lama Succhiasangue»): the same words as the rich parser (parseUUIDAnnotation)
                // Class features too («Precise Strike» → «Colpo Preciso»): their names are not a content category
                if (italian && (parts[3] === 'Actor' || parts[2] === 'classfeatures' || /^(?:Spell Effect|Effect|Stance|Aura):\s*\S/.test(name))) return parseUUIDAnnotation(content, 'it');
                const cat = italian ? UUID_PACK_CATEGORIES[parts[2]] : undefined;
                return (cat && getContentNameIt(cat, name)) || name;
            }

            // If we can't parse it, just return a placeholder
            return '[link]';
        }
    );
}

/**
 * Clean up Foundry inline commands ([[/act ...]], [[/r ...]], [[/gmr ...]], [[/br ...]]):
 * the {label} when present, otherwise the action name / roll formula.
 */
function cleanActionLinks(text: string, italian = false): string {
    return cleanInlineCommands(text, italian ? 'it' : 'en');
}

/**
 * Clean up @Check[...] references
 * Converts @Check[reflex|against:kineticist|basic|options:area-effect] to "Reflex save"
 */
function cleanCheckReferences(text: string, italian = false): string {
    // @Check[perception]{Perception check}: the display label wins, as in Foundry
    return replaceFoundryAnnotation(italian ? normalizeFlatCheckHead(separateAdjacentChecks(text)) : separateAdjacentChecks(text), 'Check', (content, label, after, before) => {
        if (label) return label;
        // Extract the check type: first part before |, or the explicit "type:will" form
        const parts = content.split('|');
        const typePart = parts.find(p => p.startsWith('type:'));
        const saveType = typePart ? typePart.slice(5).trim() : parts[0];
        // Skill / Perception / flat / lore checks are not saves: "Athletics DC 20", never "Athletics save"
        if (!isSaveCheckType(saveType)) {
            const shown = parseCheckAnnotation(content, italian ? 'it' : 'en', before);
            // "una prova di @Check[performance|dc:10] di Esibizione": the skill is not named twice
            const repeated = italian ? repeatedCheckNameLength(content, after) : 0;
            // "Diplomazia @Check[diplomacy|dc:@self.level]." leaves nothing: no space before the full stop either
            const trimBefore = !shown && /^[\s.,;:)!?]/.test(after.slice(repeated));
            return repeated || trimBefore ? { text: shown, consumeAfter: repeated, trimBefore } : shown;
        }
        // A save: the same words as the rich view (parseCheckAnnotation, processAnnotations), so Browse, previews and the sheet agree
        // («tiro salvezza base su Riflessi CD 19», «basic Reflex save DC 19»). Before QA n240 this plain path dropped the DC and «base»
        // and glued «tiro salvezzasu Tempra» when the translation had no space before the annotation.
        const params = content.split('|').map(p => p.trim());
        const isBasic = params.includes('basic');
        const dcPart = params.find(p => p.startsWith('dc:'));
        // the translation's stray space before the punctuation ("@Check[will] , diventando") goes
        const tight = tightenAfterAnnotation(after);
        const tightened = after.length - tight.length;
        if (!italian) {
            // Capitalize the save type
            const name = saveType.charAt(0).toUpperCase() + saveType.slice(1);
            const dcWords = dcPart ? checkDcWords(dcPart.slice(3), 'en') : '';
            // "basic Reflex save", unless the text already says it ("a basic @Check[reflex|basic] save")
            const basic = isBasic && !/\bbasic\s*$/i.test(before.replace(/<[^>]*>/g, '')) ? 'basic ' : '';
            // "<strong>Saving Throw</strong> @Check[fortitude|dc:19]" (afflictions): "Saving Throw Fortitude DC 19", no "save" (QA n241, FL12)
            if (followsEnglishSaveLabel(before)) {
                const text = `${basic}${name}${dcWords}`;
                return tightened ? { text, consumeAfter: tightened } : text;
            }
            // "@Check[fortitude] save" in the source already has the word: it is said once, with the DC after it
            const saveWord = /^\s*(?:saves?|saving throws?)\b/i.exec(after);
            if (saveWord) return { text: `${basic}${name}${saveWord[0]}${dcWords}`, consumeAfter: saveWord[0].length };
            const text = `${basic}${name} save${dcWords}`;
            return tightened ? { text, consumeAfter: tightened } : text;
        }
        const parsed = parseCheckAnnotation(content, 'it', before);
        // "@Check[will|basic] base su Volontà" / "@Check[reflex] di Riflessi" / "@Check[fortitude] Tempra": the annotation already says them
        const abilityIt = /\bsu (\S+?)(?: CD|$)/.exec(parsed)?.[1]?.toLowerCase();
        const tail = /^(\s+base(?![A-Za-zÀ-ÿ]))?(\s+(?:su|di))?(\s+(Tempra|Riflessi|Volont[àa])(?![A-Za-zÀ-ÿ]))?/i.exec(after);
        let consumed = 0;
        if (tail) {
            const baseOk = !tail[1] || isBasic;
            if (tail[1] && baseOk) consumed += tail[1].length;
            if (tail[3] && baseOk && tail[4].toLowerCase() === abilityIt) consumed += (tail[2]?.length ?? 0) + tail[3].length;
        }
        // "@Check[fortitude] tiro salvezza (su Tempra)": the words after the annotation are not repeated, the same ability neither
        if (!consumed) consumed = italianSaveWordsAfter(after, parsed);
        if (!consumed) consumed = tightened;
        return {
            text: parsed,
            consumeAfter: consumed,
            // "un tiro salvezza su Tempra @Check[...]" / "tiro salvezza base @Check[reflex|basic]": the words written before go, the annotation says them;
            // what stays keeps a space before the words ("(tiro salvezza@Check[...]" → "(tiro salvezza base su Tempra", never "salvezzasu")
            rewriteBefore: kept => {
                const head = kept.replace(ITALIAN_SAVE_HEAD, '');
                return head !== kept && /[\p{L}\d]$/u.test(head) ? `${head} ` : head;
            },
        };
    });
}

/**
 * Clean up @Damage[...] references
 * Converts @Damage[(floor((@actor.level -8)/3)+3)d12[electricity],1d10[sonic]|options:area-damage]{text} to "text" or "damage"
 */
function cleanDamageReferences(text: string, italian = false, characterLevel?: number, featLevel?: number): string {
    // The display label wins; without one the roll itself is shown ("2d4 slashing", "1d6 persistent bleed"), exactly as in
    // the rich parser. The roll is never dropped: "takes @Damage[2d4[slashing]] damage" must keep its dice.
    return replaceFoundryAnnotation(text, 'Damage', (content, label, after, before, allBefore) => {
        // "{2d6 sonic damage} damage" / "1d4 rounds rounds": the text must not repeat the last word the annotation produced
        let shown = label || parseDamageAnnotation(content, italian ? 'it' : 'en', characterLevel, undefined, featLevel);
        // Persistent damage in Italian ("1d6 danni persistenti da sanguinamento"): the same rewrite as the rich parser (processAnnotations), so Browse and the sheet agree
        let following = after;
        if (!label && !italian) shown = englishHealing(dropSaidPersistentType(before, shown), after, content, allBefore);
        if (!label && italian) ({ parsed: shown, following } = italianPersistentDamage(shown, following, content, allBefore));
        const consumeAfter = after.length - dropRepeatedLeadingWord(shown, following).length;
        return consumeAfter ? { text: shown, consumeAfter } : shown;
    });
}

/**
 * Clean up @Localize[...] references
 * Converts @Localize[PF2E.NPC.Abilities.Glossary.Ferocity] to "[Special]"
 */
function cleanLocalizeReferences(text: string, italian = false): string {
    return replaceFoundryAnnotation(text, 'Localize', (_content, label) => label || (italian ? '[Speciale]' : '[Special]'));
}

/**
 * Clean up @Template[...] references
 * Converts @Template[emanation|distance:10] to "10-foot emanation"
 */
function cleanTemplateReferences(text: string, italian = false): string {
    return replaceFoundryAnnotation(text, 'Template', (content, label) => {
        // A display label ("20-foot emanation") wins; Italian shows "N ft"
        if (label) {
            if (!italian) return label;
            // «un @Template[burst…]{esplosione di 3 m}» -> «un'esplosione di 3 m» (B588)
            return { text: label.replace(/(\d+)-foot\s*/gi, '$1 ft ').trim(), consumeAfter: 0, rewriteBefore: kept => agreeItalianArticleBeforeTemplate(kept, content, label) };
        }
        const parts = content.split('|');
        // "burst|distance:10" or the explicit form "type:burst|distance:10"
        const typePart = parts.find((p: string) => p.startsWith('type:'));
        const type = typePart ? typePart.slice(5).trim() : parts.find((p: string) => !/^[a-z]+:/i.test(p)) ?? parts[0];
        const distancePart = parts.find((p: string) => p.startsWith('distance:'));
        const distance = distancePart ? distancePart.split(':')[1] : '';
        if (italian) {
            const shape = ITALIAN_TRANSLATIONS[type as keyof typeof ITALIAN_TRANSLATIONS] || type;
            const shown = distance ? `${shape} di ${formatDistance(Number(distance), 'it')}` : shape;
            // «un @Template[line…]» -> «una linea…», «un'esplosione…» (B539)
            return { text: shown, consumeAfter: 0, rewriteBefore: kept => agreeItalianArticleBeforeTemplate(kept, content) };
        }
        return distance ? `${distance}-foot ${type}` : type;
    });
}

/**
 * Clean up any leftover FoundryVTT syntax fragments
 * Removes things like |options:area-damage] or similar fragments
 */
function cleanLeftoverFragments(text: string): string {
    return text
        // Remove leftover pipe options like |options:area-damage]
        .replace(/\|options:[^\]\s,.]+/g, '')
        // Remove leftover |against:CLASS|basic patterns
        .replace(/\|against:[^\]\s,.]+/g, '')
        // Remove lone |basic fragments
        .replace(/\|basic(?=[\]\s,.])/g, '')
        // Remove any remaining brackets that shouldn't be there
        .replace(/(?<!\w)\]|\[(?!\w)/g, '');
}

export function stripHtml(html: string, italian = false, characterLevel?: number, featLevel?: number): string {
    // First, clean all FoundryVTT references
    const noted = stripFoundryUiNotes(html);
    let cleaned = cleanUuidReferences(resolveEmbeds(italian ? dropEffectOnlyParagraphs(noted) : noted, italian ? 'it' : 'en'), italian);
    cleaned = cleanActionLinks(cleaned, italian);
    cleaned = cleanCheckReferences(cleaned, italian);
    cleaned = cleanDamageReferences(cleaned, italian, characterLevel, featLevel);
    cleaned = cleanLocalizeReferences(cleaned, italian);
    cleaned = cleanTemplateReferences(cleaned, italian);
    cleaned = cleanLeftoverFragments(cleaned);

    // Then remove HTML tags and entities. Block-level tags (paragraph, list item, heading, row, <hr>, <br>) are
    // replaced by a space, never by nothing: "...the curse.</p><hr /><p><strong>Activate" must not read "curse.Activate".
    return cleaned
        .replace(/(?:<\/(?:p|li|ul|ol|h[1-6]|tr|td|th|table|div|section|blockquote)>|<br\s*\/?>|<hr\s*\/?>)+/gi, ' ')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\\n/g, ' ')
        // adjacent block tags / empty table cells / vanished annotations leave runs of spaces: one is enough
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}

/**
 * Clean HTML and parse FoundryVTT game mechanic tags like @Damage[...], @Check[...], etc.
 * Converts these tags into readable text format with support for Italian translations.
 * @param html The HTML string with FoundryVTT tags
 * @param language Target language ('en' or 'it')
 * @param characterLevel Optional character level for dynamic scaling calculations
 * @param featLevel Optional feat level for scaling calculations
 * @returns Cleaned text with annotations converted to readable format
 */
export function cleanDescriptionForDisplay(
    html: string,
    language: 'en' | 'it' = 'en',
    characterLevel?: number,
    featLevel?: number
): string {
    if (!html) return '';

    return cleanAndParseDescription(language === 'en' ? labelEnglishActionLinks(labelEnglishFlatChecks(labelEnglishSaveChecks(html))) : html, language, characterLevel, featLevel);
}

/** «<strong>Saving Throw</strong> @Check[fortitude|dc:19]» (afflictions), with the label kept as a tag (group 1). */
const ENGLISH_SAVE_LABEL_CHECK = /(<(strong|b|em|i)>\s*Saving\s+Throws?\s*<\/\2>\s*)@Check\[((?:type:)?(?:fortitude|reflex|will)\b[^\]]*)\](?!\{)/gi;

/**
 * EN, display path only (QA n241 FL12, review #487 B1): `cleanAndParseDescription` drops the tags before reading the annotations,
 * so `followsEnglishSaveLabel` cannot see the bold «Saving Throw» label and the text read «Saving Throw fortitude save DC 19».
 * Here, with the tags still there, the check gets its own words as a label: «Saving Throw Fortitude DC 19».
 * Not in `cleanAndParseDescription` itself: through `cleanCreatureText` its English output is the key of the Italian creature texts.
 */
function labelEnglishSaveChecks(html: string): string {
    if (!/Saving\s+Throw/i.test(html)) return html;
    return html.replace(ENGLISH_SAVE_LABEL_CHECK, (_m, head: string, _tag: string, content: string) => `${head}@Check[${content}]{${parseCheckAnnotation(content, 'en', head)}}`);
}

function transformGear(raw: RawPF2eItem): LoadedGear | null {
    // Filter for gear types only (exclude weapon, armor, shield)
    const validTypes = ['equipment', 'consumable', 'ammo', 'treasure', 'backpack', 'kit'];
    // Handwraps of Mighty Blows are a Foundry "weapon" item but are worn/invested gear (runes apply to unarmed strikes)
    const isHandwraps = raw.type === 'weapon' && raw._id === 'FNDq4NFSN0g2HKWO'; // handwraps-of-mighty-blows
    if (!raw.type || (!validTypes.includes(raw.type) && !isHandwraps)) return null;

    const sys = raw.system as unknown as RawGearSystem;
    if (!sys) return null;

    const price = sys.price?.value || {};
    const priceGp = (price.pp || 0) * 10 + (price.gp || 0) + (price.sp || 0) / 10 + (price.cp || 0) / 100;

    // Map category
    let category: LoadedGear['category'] = 'equipment';
    if (raw.type === 'consumable' || raw.type === 'ammo') category = 'consumable';
    else if (raw.type === 'treasure') category = 'treasure';
    else if (raw.type === 'backpack') category = 'backpack';
    else if (raw.type === 'kit') category = 'kit';

    // Foundry also gives the Sack, Misdirecting Haversack and Pathfinder's Pouch
    // a general storage capacity even though they don't set the stowing flag.
    const capacity = sys.bulk?.capacity;
    const isContainer = raw.type === 'backpack' && (sys.stowing === true || (capacity ?? 0) > 0);
    const bulkReduction = sys.bulk?.ignored;

    // PC / G&G / Treasure Vault list L per ten for these projectiles;
    // their upstream JSON incorrectly says negligible Bulk.
    const correctedLightBundle = raw.type === 'ammo' && ['blowgun-darts', 'backpack-ballista-bolts', 'wooden-taws'].includes(sys.baseItem ?? '');
    // The price can specify a bundle even when quantity is one (Candle, Spray Pellets).
    // Gear Bulk is per piece (PC p.287). Ammunition tables list Bulk per bundle.
    const qty = Math.max(1, sys.price?.per ?? sys.quantity ?? 1);
    const bulkPer = qty > 1 && (raw.type === 'ammo' || raw.name === 'Spray Pellets') ? qty : undefined;

    // Parse rules array (if present)
    const rules = withGearRulesOnlyInText(raw.name, sys.rules ? fixKnownGearCarry(raw.name, fixKnownGearRuleSelectors(raw.name, fixKnownGearRuleTypes(raw.name, fixKnownRuleTypos([...sys.rules])))) : undefined);

    // Parse apex attribute (for items like Belt of Giant Strength)
    const apex = sys.apex?.attribute as AbilityName | undefined;

    // Parse direct AC bonus (for items like Armored Cloak)
    const acBonus = sys.acBonus;

    // Check if this item can be invested (has "invested" trait)
    const traits = sys.traits?.value || [];
    const investable = traits.includes('invested');

    // Weapon-type gear (Handwraps) ships with its fundamental runes
    let baseRunes: LoadedGear['baseRunes'];
    if (raw.type === 'weapon' && sys.runes) {
        const potencyRune = sys.runes.potency || 0;
        const strikingRune = (['', 'striking', 'greaterStriking', 'majorStriking', 'mythicStriking'] as const)[sys.runes.striking || 0] || undefined;
        if (potencyRune || strikingRune) baseRunes = { ...(potencyRune ? { potencyRune } : {}), ...(strikingRune ? { strikingRune } : {}) };
    }

    return {
        id: raw._id,
        name: raw.name,
        level: sys.level?.value || 0,
        priceGp: fixKnownGearPrice(raw.name, priceGp),
        bulk: fixKnownGearBulk(raw.name, correctedLightBundle ? 0.1 : sys.bulk?.value ?? 0),
        ...(sys.bulk?.heldOrStowed !== undefined ? { heldOrStowed: sys.bulk.heldOrStowed } : {}),
        ...(bulkPer ? { bulkPer } : {}),
        traits,
        otherTags: sys.traits?.otherTags || [],
        ...(raw.type === 'ammo' && { isAmmo: true }),
        ...(raw.type === 'consumable' && (sys as { category?: string }).category ? { consumableCategory: (sys as { category?: string }).category } : {}),
        rarity: sys.traits?.rarity || 'common',
        get description(): string { return lazyOwn(this, 'description', () => stripHtml(sys.description?.value || '')); },
        set description(v: string) { setOwn(this, 'description', v); },
        rawDescription: sys.description?.value || '',
        category,
        qty,
        isContainer,
        capacity,
        bulkReduction,
        ...fixKnownBackpack(raw.name),
        rules,
        apex,
        acBonus,
        investable,
        baseRunes,
        ...(sys.usage?.value ? { usage: sys.usage.value } : {}),
        ...(sys.category === 'wand' && sys.spell?.name ? { fixedSpell: sys.spell } : {}),
    };
}

// ============ Cached data ============

let cachedWeapons: LoadedWeapon[] | null = null;
let cachedActions: LoadedAction[] | null = null;
let cachedSpells: LoadedSpell[] | null = null;
let cachedFeats: LoadedFeat[] | null = null;
let cachedFeatModules: unknown;
let cachedConditions: LoadedCondition[] | null = null;
let cachedArmor: LoadedArmor[] | null = null;
let cachedShields: LoadedShield[] | null = null;
let cachedAncestries: LoadedAncestry[] | null = null;
let cachedHeritages: LoadedHeritage[] | null = null;
let cachedClasses: LoadedClass[] | null = null;
let cachedBackgrounds: LoadedBackground[] | null = null;
let cachedGear: LoadedGear[] | null = null;
let gearById: Map<string, LoadedGear> | undefined;

// ============ Public API ============

export function getWeapons(): LoadedWeapon[] {
    const base = getBaseWeapons();
    const revision = getCustomGearRevision();
    if (mergedWeapons && mergedWeaponsRevision === revision) return mergedWeapons;
    mergedWeaponsRevision = revision;
    const custom = getCustomLoadedWeapons();
    mergedWeapons = custom.length === 0 ? base : [...base, ...custom].sort((a, b) => a.name.localeCompare(b.name));
    return mergedWeapons;
}

let mergedWeapons: LoadedWeapon[] | null = null;
let mergedWeaponsRevision = -1;
let mergedArmor: LoadedArmor[] | null = null;
let mergedArmorRevision = -1;
let mergedShields: LoadedShield[] | null = null;
let mergedShieldsRevision = -1;

function getBaseWeapons(): LoadedWeapon[] {
    const equipmentModules = getGameData('getWeapons').equipment;
    if (cachedWeapons) return cachedWeapons;

    const weapons: LoadedWeapon[] = [];

    for (const path in equipmentModules) {
        const module = equipmentModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const weapon = transformWeapon(raw as RawPF2eItem);
        if (weapon) {
            applyItalian(weapon, 'equipment', raw as RawPF2eItem);
            weapons.push(weapon);
        }
    }

    // Sort by name
    weapons.sort((a, b) => a.name.localeCompare(b.name));
    cachedWeapons = weapons;
    return weapons;
}

export function getWeaponsByCategory(category: LoadedWeapon['category']): LoadedWeapon[] {
    return getWeapons().filter(w => w.category === category);
}

export function searchWeapons(query: string): LoadedWeapon[] {
    const q = query.toLowerCase();
    return getWeapons().filter(w =>
        w.name.toLowerCase().includes(q) ||
        matchesRemasterAlias('equipment', w.name, q) ||
        w.traits.some(t => t.toLowerCase().includes(q))
    );
}

export function getActions(): LoadedAction[] {
    const actionModules = getGameData('getActions').actions;
    if (cachedActions) return cachedActions;

    const actions: LoadedAction[] = [];

    for (const path in actionModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = actionModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const action = transformAction(raw as RawPF2eItem, path);
        if (action) {
            applyItalian(action, 'action', raw as RawPF2eItem);
            actions.push(action);
        }
    }

    // Sort by name
    actions.sort((a, b) => a.name.localeCompare(b.name));
    cachedActions = actions;
    return actions;
}

export function getActionsByCategory(category: string): LoadedAction[] {
    return getActions().filter(a => a.category === category);
}

export function getActionsByCost(cost: LoadedAction['cost']): LoadedAction[] {
    return getActions().filter(a => !a.passive && a.cost === cost);
}

// Only unconditional actions. The folders also contain feat actions, legacy
// actions, later features, mutually exclusive choices and even other classes.
const INTRINSIC_ACTIONS: Record<string, readonly string[]> = {
    alchemist: ['Quick Alchemy'],
    barbarian: ['Rage', 'Quick-Tempered'],
    guardian: ['Taunt', 'Intercept Attack'],
    inventor: ['Overdrive', 'Explode'],
    investigator: ['Clue In', 'Devise a Stratagem', 'Pursue a Lead', 'Expeditious Inspection', 'Pointed Question', 'Quick Tincture'], // methodology filtered in characterActions
    kineticist: ['Base Kinesis', 'Channel Elements', 'Elemental Blast'],
    magus: ['Arcane Cascade', 'Spellstrike'],
    monk: ['Flurry of Blows'],
    necromancer: ['Command a Thrall'],
    psychic: ['Unleash Psyche'],
    ranger: ['Hunt Prey'],
    runesmith: ['Invoke Rune', 'Trace Rune'],
    summoner: ['Act Together', 'Manifest Eidolon', 'Share Senses'],
    swashbuckler: ['Confident Finisher'],
    thaumaturge: ['Exploit Vulnerability'],
    wizard: ['Drain Bonded Item'],
};

/**
 * Get intrinsic actions for a specific class
 * Class actions are stored in ./pf2e/actions/class/{className}/
 */
export function getActionsByClass(className: string): LoadedAction[] {
    const key = className.toLowerCase().replace(/\s+/g, '-');
    const intrinsic = INTRINSIC_ACTIONS[key];
    if (!Array.isArray(intrinsic)) return [];
    return getActions().filter(a => a.filePath.includes(`./pf2e/actions/class/${key}/`) && intrinsic.includes(a.name));
}

let mergedSpells: LoadedSpell[] | null = null;
let mergedSpellsBase: LoadedSpell[] | null = null;
let mergedSpellsCustom: LoadedSpell[] | null = null;

/** Game spells plus the Custom Pack's spells (same array while neither changes) */
export function getSpells(): LoadedSpell[] {
    const base = getBaseSpells();
    const custom = getCustomLoadedSpells();
    if (custom.length === 0) return base;
    if (mergedSpells && mergedSpellsBase === base && mergedSpellsCustom === custom) return mergedSpells;
    mergedSpellsBase = base;
    mergedSpellsCustom = custom;
    mergedSpells = [...base, ...custom].sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.name.localeCompare(b.name)));
    return mergedSpells;
}

function getBaseSpells(): LoadedSpell[] {
    const spellModules = getGameData('getSpells').spells;
    if (cachedSpells) return cachedSpells;

    const spells: LoadedSpell[] = [];

    for (const path in spellModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = spellModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const spell = transformSpell(raw as RawPF2eItem);
        if (spell) {
            applyItalian(spell, 'spell', raw as RawPF2eItem);
            spells.push(spell);
        }
    }

    // Sort by rank then name
    spells.sort((a, b) => {
        if (a.rank !== b.rank) return a.rank - b.rank;
        return a.name.localeCompare(b.name);
    });

    cachedSpells = spells;
    return spells;
}

let spellIndex: Map<string, LoadedSpell> | null = null;
let spellIndexSource: LoadedSpell[] | null = null;

/** O(1) lookup by spell id (slug). Same result as find(s => s.id === x). */
export function getSpellById(id: string | undefined | null): LoadedSpell | undefined {
    if (!id) return undefined;
    const all = getSpells();
    if (!spellIndex || spellIndexSource !== all) {
        const m = new Map<string, LoadedSpell>();
        for (const s of all) {
            if (!m.has(s.id)) m.set(s.id, s);
        }
        spellIndex = m;
        spellIndexSource = all;
    }
    return spellIndex.get(id);
}

export function getSpellsByRank(rank: number): LoadedSpell[] {
    return getSpells().filter(s => s.rank === rank);
}

export function getSpellsByTradition(tradition: string): LoadedSpell[] {
    return getSpells().filter(s => s.traditions.includes(tradition));
}

export function searchSpells(query: string): LoadedSpell[] {
    const q = query.toLowerCase();
    return getSpells().filter(s =>
        s.name.toLowerCase().includes(q) ||
        matchesRemasterAlias('spells', s.name, q) ||
        s.traits.some(t => t.toLowerCase().includes(q))
    );
}

// ============ Feat API ============

let mergedFeats: LoadedFeat[] | null = null;
let mergedFeatsRevision = -1;

/** Game feats plus the Custom Pack feats (rebuilt, as a new array, only when the pack changed). */
export function getFeats(): LoadedFeat[] {
    const base = getBaseFeats();
    const revision = getCustomPackRevision();
    if (mergedFeats && mergedFeatsRevision === revision) return mergedFeats;
    mergedFeatsRevision = revision;
    const custom = getCustomLoadedFeats();
    mergedFeats = custom.length === 0 ? base : [...base, ...custom].sort((a, b) => (a.level !== b.level ? a.level - b.level : a.name.localeCompare(b.name)));
    return mergedFeats;
}

function getBaseFeats(): LoadedFeat[] {
    const featModules = getGameData('getFeats').feats;
    if (cachedFeats && cachedFeatModules === featModules) return cachedFeats;

    const feats: LoadedFeat[] = [];

    for (const path in featModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = featModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const feat = transformFeat(raw as RawPF2eItem);
        if (feat) {
            applyItalian(feat, 'feat', raw as RawPF2eItem);
            const folder = /\/feats\/archetype\/([^/]+)\//.exec(path.split('\\').join('/'))?.[1];
            if (folder) feat.archetypeFolder = folder;
            feats.push(feat);
        }
    }

    // Sort by level then name
    feats.sort((a, b) => {
        if (a.level !== b.level) return a.level - b.level;
        return a.name.localeCompare(b.name);
    });

    indexDedications(feats);
    cachedFeatModules = featModules;
    mergedFeats = null;
    cachedFeats = feats;
    return feats;
}

let featIndex: Map<string, LoadedFeat> | null = null;
let featIndexSource: LoadedFeat[] | null = null;

/** O(1) lookup by feat id (slug) or rawId (Foundry _id). Same result as find(f => f.id === x || f.rawId === x). */
export function getFeatById(id: string | undefined | null): LoadedFeat | undefined {
    if (!id) return undefined;
    const all = getFeats();
    if (!featIndex || featIndexSource !== all) {
        const m = new Map<string, LoadedFeat>();
        for (const f of all) {
            if (!m.has(f.id)) m.set(f.id, f);
            if (f.rawId && !m.has(f.rawId)) m.set(f.rawId, f);
        }
        featIndex = m;
        featIndexSource = all;
    }
    return featIndex.get(id);
}

// featSlotUsage (read by customPack, which this module imports) cannot import the loader without an import cycle: it gets the lookup here.
// `repeatable` reads the whole description: remembered per feat, as getEffectiveFeats asks at every call
const featRefs = new WeakMap<LoadedFeat, FeatRef>();
registerDedicationCatalog(() => isGameDataReady() ? getFeats() : undefined, () => getCustomClasses().map(c => c.name), id => {
    const custom = getCustomClasses().find(c => c.id === id);
    const name = custom?.name ?? getClassById(id)?.name;
    return name ? [name.toLowerCase(), ...additionalClassTraits(custom)] : [];
});
registerFeatSlugResolver(id => {
    const feat = getFeatById(id);
    if (!feat) return undefined;
    let ref = featRefs.get(feat);
    if (!ref) featRefs.set(feat, ref = { id: feat.id, repeatable: isRepeatableFeat(feat), prerequisites: feat.prerequisites,
        requiredDedications: getRequiredDedications(feat),
        level: feat.level, name: feat.name, traits: feat.traits, ids: feat.rawId ? [feat.id, feat.rawId] : [feat.id] });
    return ref;
}, getFeats);

export function getFeatsByCategory(category: LoadedFeat['category']): LoadedFeat[] {
    return getFeats().filter(f => f.category === category);
}

export function getFeatsByLevel(level: number): LoadedFeat[] {
    return getFeats().filter(f => f.level === level);
}

export function searchFeats(query: string): LoadedFeat[] {
    const q = query.toLowerCase();
    return getFeats().filter(f =>
        f.name.toLowerCase().includes(q) ||
        matchesRemasterAlias('feats', f.name, q) ||
        f.traits.some(t => t.toLowerCase().includes(q))
    );
}

/**
 * Get level 1 impulse feats for a specific element trait
 * Used for Kineticist starting feat assignment
 */
export function getLevel1ImpulseFeatsForElement(elementTrait: string): LoadedFeat[] {
    return getFeats().filter(f =>
        f.level === 1 &&
        f.category === 'class' &&
        f.traits.includes('impulse') &&
        f.traits.includes(elementTrait)
    );
}

// ============ Condition API ============

export function getConditions(): LoadedCondition[] {
    const conditionModules = getGameData('getConditions').conditions;
    if (cachedConditions) return cachedConditions;

    const conditions: LoadedCondition[] = [];

    for (const path in conditionModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = conditionModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const condition = transformCondition(raw as RawPF2eItem);
        if (condition) {
            applyItalian(condition, 'condition', raw as RawPF2eItem);
            conditions.push(condition);
        }
    }

    // Sort by name
    conditions.sort((a, b) => a.name.localeCompare(b.name));

    cachedConditions = conditions;
    return conditions;
}

export function getArmor(): LoadedArmor[] {
    const base = getBaseArmor();
    const revision = getCustomGearRevision();
    if (mergedArmor && mergedArmorRevision === revision) return mergedArmor;
    mergedArmorRevision = revision;
    const custom = getCustomLoadedArmors();
    mergedArmor = custom.length === 0 ? base : [...base, ...custom].sort((x, y) => (x.level !== y.level ? x.level - y.level : x.name.localeCompare(y.name)));
    return mergedArmor;
}

function getBaseArmor(): LoadedArmor[] {
    const equipmentModules = getGameData('getArmor').equipment;
    if (cachedArmor) return cachedArmor;

    const armorList: LoadedArmor[] = [];

    for (const path in equipmentModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = equipmentModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const armor = transformArmor(raw as RawPF2eItem);
        if (armor) {
            applyItalian(armor, 'equipment', raw as RawPF2eItem);
            armorList.push(armor);
        }
    }

    // Sort by level then name
    armorList.sort((a, b) => {
        if (a.level !== b.level) return a.level - b.level;
        return a.name.localeCompare(b.name);
    });

    cachedArmor = armorList;
    return armorList;
}

export function getShields(): LoadedShield[] {
    const base = getBaseShields();
    const revision = getCustomGearRevision();
    if (mergedShields && mergedShieldsRevision === revision) return mergedShields;
    mergedShieldsRevision = revision;
    const custom = getCustomLoadedShields();
    mergedShields = [...base, ...custom, ...HARDLIGHT_BARRIER_SHIELDS].sort((x, y) => (x.level !== y.level ? x.level - y.level : x.name.localeCompare(y.name)));
    return mergedShields;
}

/** The shields the Hardlight Buckler bracelets create (stats from their descriptions: 24/40/56 HP, Hardness 6/10/14, BT = half the HP); see utils/hardlightBuckler.ts */
const HARDLIGHT_BARRIER_SHIELDS: LoadedShield[] = ([
    ['hardlight-barrier', 'Hardlight Barrier', 'Barriera di Luce Solida', 6, 6, 24],
    ['hardlight-barrier-greater', 'Hardlight Barrier (Greater)', 'Barriera di Luce Solida (Superiore)', 10, 10, 40],
    ['hardlight-barrier-major', 'Hardlight Barrier (Major)', 'Barriera di Luce Solida (Maggiore)', 16, 14, 56],
] as const).map(([id, name, nameIt, level, hardness, maxHp]) => ({
    id,
    name,
    nameIt,
    acBonus: 1,
    hardness,
    hp: maxHp,
    maxHp,
    speedPenalty: 0,
    bulk: 0,
    priceGp: 0,
    level,
    traits: ['magical'],
    rarity: 'common',
    description: 'A hardlight shield the size and shape of a buckler, created by a Hardlight Buckler. It is weightless and needs no hand to use; it takes no runes, talismans or other enhancements.',
    descriptionIt: 'Uno scudo di luce solida delle dimensioni e della forma di un brocchiere, creato da un Brocchiere di Luce Solida. Non pesa, non richiede una mano e non accetta rune, talismani o altri potenziamenti.',
    temporary: true,
}));

function getBaseShields(): LoadedShield[] {
    const equipmentModules = getGameData('getShields').equipment;
    if (cachedShields) return cachedShields;

    const shields: LoadedShield[] = [];

    for (const path in equipmentModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = equipmentModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const shield = transformShield(raw as RawPF2eItem);
        if (shield) {
            applyItalian(shield, 'equipment', raw as RawPF2eItem);
            shields.push(shield);
        }
    }

    // Sort by level then name
    shields.sort((a, b) => {
        if (a.level !== b.level) return a.level - b.level;
        return a.name.localeCompare(b.name);
    });

    cachedShields = shields;
    return shields;
}

// ============ Gear API ============

export function getGear(): LoadedGear[] {
    const equipmentModules = getGameData('getGear').equipment;
    if (cachedGear) return cachedGear;

    const gear: LoadedGear[] = [];

    for (const path in equipmentModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = equipmentModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const item = transformGear(raw as RawPF2eItem);
        if (item) {
            applyItalian(item, 'equipment', raw as RawPF2eItem);
            gear.push(item);
        }
    }

    // Sort by name
    gear.sort((a, b) => a.name.localeCompare(b.name));

    cachedGear = gear;
    gearById = new Map(gear.map(g => [g.id, g]));
    return gear;
}

export function getGearById(id: string): LoadedGear | undefined {
    getGear();
    return gearById?.get(id);
}

/** Only an unrecognized old entry may rely on a name. A custom item's checkbox is authoritative. */
export function isInventoryContainer(item: EquippedItem): boolean {
    if (item.custom) return !!item.isContainer;
    const ready = isGameDataReady();
    const gear = ready ? getGearById(item.id) : undefined;
    if (gear) return !!gear.isContainer;
    if (!item.isContainer && !/backpack|pouch|bag of/i.test(item.name)) return false;
    return !ready || !(getWeapons().some(w => w.id === item.id)
        || getArmor().some(a => a.id === item.id) || getShields().some(s => s.id === item.id));
}

/** Restore catalog storage before splitting copies, without altering unknown or homebrew gear. */
export function withCatalogStorage(item: EquippedItem): EquippedItem {
    if (item.custom || !isGameDataReady()) return item;
    const gear = getGearById(item.id);
    if (gear?.isContainer) return { ...item, isContainer: true, capacity: gear.capacity };
    if (!item.isContainer || isInventoryContainer(item)) return item;
    const { isContainer: _flag, capacity: _capacity, bulkReduction: _reduction, ...rest } = item;
    return rest;
}

export function getGearByCategory(category: LoadedGear['category']): LoadedGear[] {
    return getGear().filter(g => g.category === category);
}

export function getGearByLevel(level: number): LoadedGear[] {
    return getGear().filter(g => g.level === level);
}

export function searchGear(query: string): LoadedGear[] {
    const q = query.toLowerCase();
    return getGear().filter(g =>
        g.name.toLowerCase().includes(q) ||
        matchesRemasterAlias('equipment', g.name, q) ||
        g.traits.some(t => t.toLowerCase().includes(q))
    );
}

// Summary stats
export function getDataStats() {
    return {
        weapons: getWeapons().length,
        actions: getActions().length,
        spells: getSpells().length,
        feats: getFeats().length,
        conditions: getConditions().length,
        armor: getArmor().length,
        shields: getShields().length,
        gear: getGear().length,
        ancestries: getAncestries().length,
        heritages: getHeritages().length,
        classes: getClasses().length,
    };
}

// ============ Ancestry API ============

let mergedAncestries: LoadedAncestry[] | null = null;
let mergedAncestriesRevision = -1;

/** Game ancestries plus the Custom Pack ancestries. */
export function getAncestries(): LoadedAncestry[] {
    const base = getBaseAncestries();
    const revision = getCustomPackRevision();
    if (mergedAncestries && mergedAncestriesRevision === revision) return mergedAncestries;
    mergedAncestriesRevision = revision;
    const custom = getCustomLoadedAncestries();
    mergedAncestries = custom.length === 0 ? base : [...base, ...custom].sort((a, b) => a.name.localeCompare(b.name));
    return mergedAncestries;
}

function getBaseAncestries(): LoadedAncestry[] {
    const ancestryModules = getGameData('getAncestries').ancestries;
    if (cachedAncestries) return cachedAncestries;

    const ancestries: LoadedAncestry[] = [];

    for (const path in ancestryModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = ancestryModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const ancestry = transformAncestry(raw as RawPF2eItem);
        if (ancestry) {
            ancestries.push(ancestry);
        }
    }

    // Sort by name
    ancestries.sort((a, b) => a.name.localeCompare(b.name));

    cachedAncestries = ancestries;
    return ancestries;
}

// ============ Ancestry features (read-only plan rows) ============

// Small dedicated glob (55 files): ancestry-features is not part of the generated bundle.
const ancestryFeatureModules = import.meta.glob<{ default: unknown }>(
    ['./pf2e/ancestry-features/*/*.json', '!**/_folders.json'],
    { eager: true }
);

export interface LoadedAncestryFeature {
    name: string;
    /** Folder name = ancestry slug ("shared" and other folders without an ancestry never match) */
    ancestrySlug: string;
    level: number;
    /** Raw Foundry HTML description (shown when the read-only plan row is tapped) */
    description: string;
    /** Foundry rule elements of the feature (Poppet Flammable weakness, Undead Benefits); read through utils/activeRules.ts */
    rules?: Array<Record<string, unknown>>;
}

let cachedAncestryFeatures: LoadedAncestryFeature[] | null = null;

export function getAncestryFeatures(): LoadedAncestryFeature[] {
    if (cachedAncestryFeatures) return cachedAncestryFeatures;
    const out: LoadedAncestryFeature[] = [];
    for (const path in ancestryFeatureModules) {
        const mod = ancestryFeatureModules[path];
        const raw = ((mod as { default?: RawPF2eItem }).default || mod) as RawPF2eItem;
        const sys = raw.system as { category?: string; level?: { value?: number }; description?: { value?: string }; rules?: Array<Record<string, unknown>> };
        if (sys?.category !== 'ancestryfeature') continue;
        // Player Core 2, Kholo: Bite (gnoll) is filed under kobold in Foundry.
        const slug = raw._id === 'jatezR4bENwhC6GL' ? 'kholo' : /ancestry-features\/([^/]+)\//.exec(path)?.[1];
        if (!slug) continue;
        out.push({ name: raw.name, ancestrySlug: slug, level: sys.level?.value ?? 0, description: sys.description?.value ?? '', ...(sys.rules?.length ? { rules: fixKnownAncestryFeatureRules(raw.name, sys.rules) } : {}) });
    }
    out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
    cachedAncestryFeatures = out;
    return out;
}

export function getAncestryById(id: string): LoadedAncestry | undefined {
    return getAncestries().find(a => a.id === id);
}

export function getAncestryByName(name: string): LoadedAncestry | undefined {
    return getAncestries().find(a => a.name.toLowerCase() === name.toLowerCase());
}

// ============ Heritage API ============

let mergedHeritages: LoadedHeritage[] | null = null;
let mergedHeritagesRevision = -1;

/** Game heritages plus the Custom Pack heritages. */
export function getHeritages(): LoadedHeritage[] {
    const base = getBaseHeritages();
    const revision = getCustomPackRevision();
    if (mergedHeritages && mergedHeritagesRevision === revision) return mergedHeritages;
    mergedHeritagesRevision = revision;
    const custom = getCustomLoadedHeritages();
    mergedHeritages = custom.length === 0 ? base : [...base, ...custom].sort((a, b) => a.name.localeCompare(b.name));
    return mergedHeritages;
}

function getBaseHeritages(): LoadedHeritage[] {
    const heritageModules = getGameData('getHeritages').heritages;
    if (cachedHeritages) return cachedHeritages;

    const heritages: LoadedHeritage[] = [];

    for (const path in heritageModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = heritageModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const heritage = transformHeritage(raw as RawPF2eItem);
        if (heritage) {
            heritages.push(heritage);
        }
    }

    // Sort by name
    heritages.sort((a, b) => a.name.localeCompare(b.name));

    cachedHeritages = heritages;
    return heritages;
}

export function getHeritagesForAncestry(ancestrySlug: string): LoadedHeritage[] {
    return getHeritages().filter(h => h.ancestrySlug === ancestrySlug);
}

export function getHeritageById(heritageId: string): LoadedHeritage | undefined {
    const heritages = getHeritages();
    return heritages.find(h => h.id === heritageId);
}

export function getVersatileHeritages(): LoadedHeritage[] {
    return getHeritages().filter(h => h.ancestrySlug === null);
}

// ============ Class API ============

let mergedClasses: LoadedClass[] | null = null;
let mergedClassesRevision = -1;

/** Game classes plus the Custom Pack classes. */
export function getClasses(): LoadedClass[] {
    const base = getBaseClasses();
    const revision = getCustomPackRevision();
    if (mergedClasses && mergedClassesRevision === revision) return mergedClasses;
    mergedClassesRevision = revision;
    const custom = getCustomLoadedClasses();
    mergedClasses = custom.length === 0 ? base : [...base, ...custom].sort((a, b) => a.name.localeCompare(b.name));
    return mergedClasses;
}

function getBaseClasses(): LoadedClass[] {
    const classModules = getGameData('getClasses').classes;
    if (cachedClasses) return cachedClasses;

    const classes: LoadedClass[] = [];

    for (const path in classModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = classModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const classDef = transformClass(raw as RawPF2eItem);
        if (classDef) {
            classes.push(classDef);
        }
    }

    // Sort by name
    classes.sort((a, b) => a.name.localeCompare(b.name));

    cachedClasses = classes;
    return classes;
}

export function getClassById(id: string): LoadedClass | undefined {
    return getClasses().find(c => c.id === id);
}

export function getClassByName(name: string): LoadedClass | undefined {
    return getClasses().find(c => c.name.toLowerCase() === name.toLowerCase());
}

// ============ Background API ============

let mergedBackgrounds: LoadedBackground[] | null = null;
let mergedBackgroundsRevision = -1;

/** Game backgrounds plus the Custom Pack backgrounds. */
export function getBackgrounds(): LoadedBackground[] {
    const base = getBaseBackgrounds();
    const revision = getCustomPackRevision();
    if (mergedBackgrounds && mergedBackgroundsRevision === revision) return mergedBackgrounds;
    mergedBackgroundsRevision = revision;
    const custom = getCustomLoadedBackgrounds();
    mergedBackgrounds = custom.length === 0 ? base : [...base, ...custom].sort((a, b) => a.name.localeCompare(b.name));
    return mergedBackgrounds;
}

function getBaseBackgrounds(): LoadedBackground[] {
    const backgroundModules = getGameData('getBackgrounds').backgrounds;
    if (cachedBackgrounds) return cachedBackgrounds;

    const backgrounds: LoadedBackground[] = [];

    for (const path in backgroundModules) {
        // Skip _folders.json
        if (path.includes('_folders.json')) continue;

        const module = backgroundModules[path];
        const raw = (module as { default?: RawPF2eItem }).default || module;
        const background = transformBackground(raw as RawPF2eItem);
        if (background) {
            applyItalian(background, 'background', raw as RawPF2eItem);
            backgrounds.push(background);
        }
    }

    // Sort by name
    backgrounds.sort((a, b) => a.name.localeCompare(b.name));

    cachedBackgrounds = backgrounds;
    return backgrounds;
}

export function getBackgroundById(id: string): LoadedBackground | undefined {
    return getBackgrounds().find(b => b.id === id);
}

export function getBackgroundByName(name: string): LoadedBackground | undefined {
    return getBackgrounds().find(b => b.name.toLowerCase() === name.toLowerCase());
}

// ============ Pet API ============

export interface FamiliarAbility {
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    type: 'passive' | 'action' | 'reaction' | 'free';
    actionCost?: number;
    source: string;
}

let cachedFamiliarAbilities: FamiliarAbility[] | null = null;

/**
 * Get all familiar abilities
 * Familiars have base abilities (Damage avoidance, manual dexterity) and can learn more
 */
export function getFamiliarAbilities(): FamiliarAbility[] {
    if (cachedFamiliarAbilities) return cachedFamiliarAbilities;

    // Core familiar abilities from Pathfinder 2e Remaster
    const abilities: FamiliarAbility[] = [
        {
            id: 'fam_bark_skin',
            name: 'Bark Skin',
            nameIt: 'Pelle di Corteccia',
            description: 'Your familiar gains resistance to physical damage equal to half your level.',
            descriptionIt: 'Il tuo famiglio guadagna resistenza ai danni fisici pari alla metà del tuo livello.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_cloud_and_liquid',
            name: 'Cloud and Liquid Sight',
            nameIt: 'Vista attraverso Nuvole e Liquidi',
            description: 'Your familiar can see through clouds and fog, and can see underwater as well as a human can see through air.',
            descriptionIt: 'Il tuo famiglio può vedere attraverso nuvole e nebbia, e può vedere sott\'acqua come un umano vede attraverso l\'aria.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_darkvision',
            name: 'Darkvision',
            nameIt: 'Scurovisione',
            description: 'Your familiar can see in darkness as if it were bright light.',
            descriptionIt: 'Il tuo famiglio può vedere al buio come se fosse luce brillante.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_damage_avoidance',
            name: 'Damage Avoidance',
            nameIt: 'Evitamento Danni',
            description: 'Your familiar uses your saving throw modifiers for Fortitude and Reflex saves.',
            descriptionIt: 'Il tuo famiglio usa i tuoi modificatori di tiro salvezza per i tiri salvezza su Tempra e Riflessi.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_delicate_touch',
            name: 'Delicate Touch',
            nameIt: 'Tocco Delicato',
            description: 'Your familiar can use its Manipulator appendages to Perform Thievery actions and use items.',
            descriptionIt: 'Il tuo famiglio può usare i suoi appendici manipolatori per compiere azioni di Furto e usare oggetti.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_drawing_noticing',
            name: 'Drawing Notice',
            nameIt: 'Attirare l\'Attenzione',
            description: 'Your familiar can use a single action to Feint, Demoralize, or Impersonate.',
            descriptionIt: 'Il tuo famiglio può usare un\'azione singola per Ingannare, Demoralizzare o Impersonare.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_effortless_train',
            name: 'Effortless Training',
            nameIt: 'Addestramento Senza Sforzo',
            description: 'Your familiar can use a single action to Command an Animal.',
            descriptionIt: 'Il tuo famiglio può usare un\'azione singola per Comandare Animali.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_flier',
            name: 'Flier',
            nameIt: 'Volante',
            description: 'Your familiar gains a fly Speed of 20 feet.',
            descriptionIt: 'Il tuo famiglio guadagna una Velocità di volo di 6 m.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_forager',
            name: 'Forager',
            nameIt: 'Raccoglitore',
            description: 'Your familiar can forage for food while you travel, granting you a +2 circumstance bonus to Survival checks to Subsist.',
            descriptionIt: 'Il tuo famiglio può cercare cibo mentre viaggi, concedendoti un bonus di circostanza di +2 ai tiri di Sopravvivenza per Sussistere.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_labourer',
            name: 'Labourer',
            nameIt: 'Lavoratore',
            description: 'Your familiar can use a single action to Force Open.',
            descriptionIt: 'Il tuo famiglio può usare un\'azione singola per Forzare l\'Apertura.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_manual_dexterity',
            name: 'Manual Dexterity',
            nameIt: 'Destrezza Manuale',
            description: 'Your familiar can use one or more limbs to use items and Perform Interact actions.',
            descriptionIt: 'Il tuo famiglio può usare uno o più arti per usare oggetti e compiere azioni di Interagire.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_mobility',
            name: 'Mobility',
            nameIt: 'Mobilità',
            description: 'Your familiar gains a +10-foot status bonus to all its Speeds.',
            descriptionIt: 'Il tuo famiglio guadagna un bonus di status di +3 m a tutte le sue Velocità.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_speech',
            name: 'Speech',
            nameIt: 'Parlato',
            description: 'Your familiar can speak a language you know.',
            descriptionIt: 'Il tuo famiglio può parlare una lingua che conosci.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_swimmer',
            name: 'Swimmer',
            nameIt: 'Nuotatore',
            description: 'Your familiar gains a swim Speed of 20 feet.',
            descriptionIt: 'Il tuo famiglio guadagna una Velocità di nuoto di 6 m.',
            type: 'passive',
            source: 'Player Core',
        },
        {
            id: 'fam_winged',
            name: 'Winged',
            nameIt: 'Alato',
            description: 'Your familiar has wings, allowing it to fly.',
            descriptionIt: 'Il tuo famiglio ha le ali, che gli permettono di volare.',
            type: 'passive',
            source: 'Player Core',
        },
    ];

    cachedFamiliarAbilities = abilities;
    return abilities;
}
