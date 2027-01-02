/**
 * Innate Spell Sources Database
 *
 * This file defines backgrounds, feats, and other sources that grant innate spells.
 * Each entry defines the spells granted and their usage frequency.
 *
 * Unlike spell-granting items, innate spells from backgrounds/feats are permanent
 * character abilities and don't require investment.
 *
 * ================================
 * MODULAR REGISTRATION SYSTEM
 * ================================
 *
 * New in this version: You can now register innate spell sources from separate files!
 *
 * To add a new innate spell source from a separate file:
 *
 * ```typescript
 * import { registerInnateSpellSource } from '@/data/innateSpellSources';
 *
 * registerInnateSpellSource({
 *     id: 'my-new-heritage',
 *     type: 'heritage',
 *     name: 'My New Heritage',
 *     nameIt: 'La Mia Nuova Eredità',
 *     spells: [], // No fixed spells
 *     spellSelection: {
 *         frequency: 'at-will',
 *         tradition: 'primal',
 *         filter: {
 *             traditions: ['primal'],
 *             rank: 0,
 *         },
 *     },
 * });
 * ```
 *
 * This approach allows:
 * - Separating innate spell data by ancestry/feature
 * - Adding new sources without editing this file
 * - Better code organization and maintainability
 *
 * ================================
 * SPELL SELECTION CONFIGURATION
 * ================================
 *
 * For sources that require the user to choose spells (like heritage cantrips),
 * use the `spellSelection` property:
 *
 * ```typescript
 * spellSelection: {
 *     frequency: 'at-will',           // How often the spell can be cast
 *     tradition: 'primal',            // The spell's tradition (optional)
 *     filter: {
 *         traditions: ['primal'],     // Filter by available traditions
 *         rank: 0,                    // 0 = cantrips, 1+ = spell rank
 *         rarity: 'common',           // Optional: filter by rarity
 *         spellIds: ['id1', 'id2'],   // Optional: specific spells only
 *         excludeSpellIds: ['id3'],   // Optional: exclude specific spells
 *     },
 * }
 * ```
 */

import type { Character, CharacterFeat, InnateSpell } from '../types';
import { HARROW_CHOSEN_ID, SIGN_BOUND_ID, ZODIAC_BOUND_ID } from '../utils/backgroundBoostRule';
import { CARAVAN_SIGNS, savedSign } from './backgroundSigns';
import { getEffectiveFeats } from '../utils/featSlotUsage';
import { innateFeatSlot } from '../utils/innateRows';
import { isRepeatableFeat } from '../utils/repeatableFeat';
import { ANCESTRY_INNATE_SPELL_SOURCES } from './innateSpellSourcesAncestry';
import { ARCHETYPE_INNATE_SPELL_SOURCES } from './innateSpellSourcesArchetype';
import { ARCHETYPE_INNATE_SPELL_SOURCES_E2 } from './innateSpellSourcesArchetype2';
import { HELLKNIGHT_INNATE_SPELL_SOURCES } from './innateSpellSourcesHellknight';
import { CLASS_INNATE_SPELL_SOURCES } from './innateSpellSourcesClass';
import { FEYBOUND_INNATE_SPELL_SOURCES } from './innateSpellSourcesFeybound';
import { getInnateCondition } from './innateSpellConditions';
import { getFeatById, getHeritageById, getSpellById, getSpells } from './pf2e-loader';
import { FEAT_INNATE_SPELL_SOURCES } from './innateSpellSourcesFeats';
import type { InnateSpellPool } from './innateSpellPools';
import { getSpellBySlug } from '../utils/spellSlug';
import { getDedicationBloodlineKey, getDedicationExemplar, getDragonbloodLineageTradition, isSorcererClass } from '../utils/bloodlineSkills';
import { getClassIdByName } from './classMetadata';
import { normalizeBloodlineId } from './spellSlotProgression';

/**
 * Frequency of use for innate spells
 */
export type InnateSpellFrequency = 'at-will' | 'once-per-day' | 'twice-per-day' | 'three-per-day' | 'once-per-week' | 'twice-per-week' | 'once-per-hour' | 'once-per-10-minutes';

/**
 * Definition of a single innate spell grant
 */
export type InnateTradition = 'arcane' | 'divine' | 'occult' | 'primal';

export interface InnateSpellGrant {
    removedTraits?: string[];
    spellId: string;           // The spell ID from pf2e data
    frequency: InnateSpellFrequency; // How often it can be used
    tradition: InnateTradition; // Spell tradition
    heightenedRank?: number;   // Fixed rank the spell is heightened to (e.g. Final Union: 10)
    /** Level-gated rank overrides (highest matching minLevel wins), e.g. Call of the Green Man: 5th rank, 6th from level 17 */
    heightenedRankByLevel?: { minLevel: number; rank: number }[];
    /** The grant only exists from this character level (Stonebound Magic: 6 / 8 / 10 / 12) */
    minLevel?: number;
    /** The grant only exists with one of these heritages (Foundry _id or slug): One With the Earth gives a different spell to dryads and lampads */
    heritageIds?: string[];
    /** Ranks the player picks at each casting; `heightenedRank` is the one shown first */
    castRanks?: number[];
    /** The only forms of a battle form spell the source gives (InnateSpell.formOnly) */
    formOnly?: string[];
    castCost?: InnateSpell['castCost'];
    conditionKey?: string;
    /** The grant is for characters with (`true`) or without (`false`) void healing: Mortal Herald casts Harm instead of Heal */
    voidHealing?: boolean;
    /** The rank follows a skill's proficiency (Arcane Sense: `heightenedRank`, then master and legendary) */
    rankBySkill?: { skill: string; master: number; legendary: number };
}

/**
 * Spell filter for innate spell sources that require user selection
 */
export interface InnateSpellFilter {
    traditions?: ('arcane' | 'divine' | 'occult' | 'primal')[]; // Required traditions
    rank?: number;              // Spell rank (0 for cantrips)
    maxRank?: number;           // Ranked spells only, from rank 1 up to this rank
    rarity?: 'common' | 'uncommon' | 'rare' | 'unique'; // Rarity filter
    spellIds?: string[];        // Specific spell IDs (when limited to certain spells)
    excludeSpellIds?: string[]; // Spells to exclude from the list
}

/**
 * Single spell selection configuration
 * Used for sources that require the user to choose multiple spells (e.g., Evolved Spellhorn)
 */
export interface InnateSpellSelection {
    /** Extra picks after the base questions. Keep their saved positions when the prerequisite is inactive. */
    requiresFeatChoice?: InnateSpellSource['requiresFeatChoice'];
    /** A specific option can change the casting rules of this selection (Pirate's Pet). */
    overrides?: Record<string, Pick<InnateSpellGrant, 'frequency' | 'heightenedRank' | 'removedTraits'>>;
    key: string;               // Unique key for this selection (e.g., 'rank1', 'rank2')
    label: string;             // Display label for this selection
    labelIt?: string;          // Italian label
    frequency: InnateSpellFrequency; // Frequency of the selected spell
    tradition?: 'arcane' | 'divine' | 'occult' | 'primal'; // Tradition of the selected spell
    heightenedRank?: number;   // Fixed rank the chosen spell is cast at (e.g. Hag Magic: 4)
    heightenedRankByLevel?: { minLevel: number; rank: number }[]; // Level-gated rank overrides (Backup Runic Enhancement)
    filter: InnateSpellFilter; // Filter for available spells
}

/**
 * Definition of an innate spell source (heritage, background, or feat)
 */
export interface InnateSpellSource {
    id: string;                // Heritage, background, or feat ID
    type: 'heritage' | 'background' | 'feat'; // Source type
    name: string;              // Source name (English)
    nameIt?: string;           // Source name (Italian)
    spells: InnateSpellGrant[] | // Fixed spells granted
    ((choiceValue: string) => InnateSpellGrant[]); // Or function for choice-based grants

    // Spell selection configuration for sources that require user to choose spells
    // Used for single selection (heritages with cantrips)
    spellSelection?: {
        frequency: InnateSpellFrequency; // Frequency of the selected spell
        tradition?: 'arcane' | 'divine' | 'occult' | 'primal'; // Tradition of the selected spell
        heightenedRank?: number; // Fixed rank the chosen spell is cast at
        /** Level-gated rank overrides of the chosen spell (Entrancing Magic: half level rounded up; Fey Illusions) */
        heightenedRankByLevel?: { minLevel: number; rank: number }[];
        filter?: InnateSpellFilter; // Filter for available spells
    };

    /** Fixed grants given together with the picked spell(s) of `spellSelection` (Neighborly Graces: Speak with Animals at will + a pick) */
    fixedSpells?: InnateSpellGrant[];

    /** Picks saved with a spell the source no longer offers (id or slug -> id of today's spell): the old pick still counts (Kitsune's Ghost Sound is Figment) */
    renamedPicks?: Record<string, string>;

    /** «X or Y once per day», chosen at each casting: every limited spell of `spells` gets its own row and they share one use */
    sharedUse?: boolean;

    /** «Use mythic proficiency to determine any attack rolls or spell DCs»: attack and DC of this source's spells use 10 + level */
    mythicProficiency?: boolean;

    /** The source is replaced by a feat that stands in for it: with one of these feats (slug or _id, at or below the character level) it grants nothing (Fadrim: Light is replaced by the lineage feats' spell) */
    suppressedByFeats?: string[];

    // Multiple spell selections for sources that require choosing multiple spells
    // Used for feats like Evolved Spellhorn (rank 1 + rank 2)
    spellSelections?: InnateSpellSelection[];
    /** Recheck imported answers against the same filter as the menu. Some older sources offer legacy picks outside their filter. */
    validateSelections?: boolean;

    // The player picks the tradition of this source's spells (stored under INNATE_TRADITION_KEY in the feat's
    // choiceMap; for a heritage without spell selection, heritageChoice is the tradition itself). The first
    // option is the default when nothing was chosen yet. Overrides the tradition of every grant of this source.
    traditionChoice?: InnateTradition[];
    // Spell pickers only list spells on the chosen tradition (Otherworldly Acumen)
    spellsFollowTradition?: boolean;
    // The tradition follows the character's draconic exemplar (Dragonblood lineage feat, else a Draconic sorcerer's
    // exemplar); when neither exists the traditionChoice picker is used.
    traditionFromDragonblood?: boolean;
    // The spells need a feat with this choice value at or below the character level (Elytron Surki: Fly needs
    // Grand Metamorphosis with the glowing-wings evolution). Feat ids list both the Foundry _id and the slug.
    requiresFeatChoice?: { featIds: string[]; value: string; firstFlag?: string };
    // A higher rank from a level, only with this feat choice (Locate Lawbreakers: 5th rank at 14th for the Order of the Gate)
    rankWithFeatChoice?: { featIds: string[]; value: string; minLevel: number; rank: number };
    // Fixed grants that depend on the `traditionChoice` (Speaker's Defense: two spells per kind of Speaker)
    spellsByTradition?: Partial<Record<InnateTradition, InnateSpellGrant[]>>;
    // A permanent pick between ways of getting the spell, asked in the Plan and saved under INNATE_VARIANT_KEY (Unfettered Growth)
    variants?: { value: string; labelKey: string; grants: InnateSpellGrant[] }[];
    // The `spells` function reads the pick saved on another feat (Fey Ascension follows the creature of Fey Influence)
    choiceFromFeat?: { featId: string; flag: string };
    // The tradition already follows from the pick of another feat, so it is not asked again (Speaker's Defense: the kind of Speaker)
    traditionFromFeat?: { featId: string; flag: string; traditions: Record<string, InnateTradition> };
    // Spellcasting attribute of the source's spells when the text says one (default Charisma): Soul Warden, Dream Magic
    keyAbility?: InnateSpell['keyAbility'];
    // The same, but only for who does not already cast spells of that tradition (Words of Unraveling); the others keep Charisma
    keyAbilityIfNotCasting?: { tradition: InnateTradition; keyAbility: InnateSpell['keyAbility'] };
    // The picks come from a list that depends on an answer: the Runelord's sin, the draconic benefactor's type (innateSpellPools)
    pool?: InnateSpellPool;
}

/** The pool answer of a source: the one of the feat it follows, else the one saved on its own entry. An unknown value counts as no answer. */
export function getPoolAnswer(
    source: InnateSpellSource | undefined,
    choiceMap: Record<string, string> | undefined,
    activeFeats: Array<{ featId: string; choiceMap?: Record<string, string> }>,
): string | undefined {
    const pool = source?.pool;
    if (!pool) return undefined;
    const parent = pool.fromFeat ? activeFeats.find(f => resolveInnateSourceKey(f.featId) === pool.fromFeat) : undefined;
    const answer = parent?.choiceMap?.[pool.key] ?? choiceMap?.[pool.key];
    return pool.options.some(o => o.value === answer) ? answer : undefined;
}

/** Spell ids one selection of a source allows: its own filter, or what the pool answer lists (plus the spells the feat names) */
export function selectionSpellIds(source: InnateSpellSource | undefined, selection: { key: string; filter?: InnateSpellFilter }, answer: string | undefined): string[] {
    const pool = source?.pool;
    if (!pool || !answer) return filterSpellsByConfig(getSpells(), selection.filter);
    const listed = pool.spells(answer, selection.key).flatMap(slug => getSpellBySlug(slug)?.id ?? []);
    return [...new Set([...(pool.base ?? []), ...listed])];
}

/** A saved pick (spell id or slug) is among the spells of the pool answer. Without a pool or an answer, or for an unknown spell, every pick is. */
export function isPickInPool(source: InnateSpellSource | undefined, selectionKey: string, answer: string | undefined, pick: string): boolean {
    if (!source?.pool || !answer) return true;
    const spell = getSpellById(pick) ?? getSpellBySlug(pick);
    return !spell || selectionSpellIds(source, { key: selectionKey }, answer).includes(spell.id);
}

/** The tradition another feat of the character has already decided for this source, if any. `activeFeats`: the ones that count (variant rules) */
export function getTraditionFromFeat(
    source: InnateSpellSource,
    activeFeats: Array<{ featId: string; choices?: string[]; choiceMap?: Record<string, string> }>,
): InnateTradition | undefined {
    const from = source.traditionFromFeat;
    if (!from) return undefined;
    const other = activeFeats.find(f => resolveInnateSourceKey(f.featId) === from.featId);
    const pick = other?.choiceMap?.[from.flag] ?? other?.choices?.[0];
    return pick ? from.traditions[pick] : undefined;
}

/** choiceMap key of the `variants` pick */
export const INNATE_VARIANT_KEY = 'innateVariant';

/**
 * The saved pick of one of several selections. The old generic ChoiceSet question stored `<feat>_<flag>_<index>`, or only `choices`
 * (Dracomancer before it was registered): those picks still count.
 */
export function getSavedSelection(entry: { featId?: string; choices?: string[]; choiceMap?: Record<string, string> }, key: string, index: number): string | undefined {
    if (!entry.choiceMap) return entry.choices?.[index];
    const mapped = entry.choiceMap[key] ?? Object.entries(entry.choiceMap).find(([stored]) => stored.endsWith(`_${key}_${index}`))?.[1];
    if (mapped !== undefined || !entry.choices?.[index] || !entry.featId) return mapped;
    // Editing one answer creates a partial map on old sheets. Only these feats had the same positional spell questions.
    const id = resolveInnateSourceKey(entry.featId);
    if (id === 'fLDhS0e6fBDjiCUA' || id === 'AYXqqeLSqCYhgUY7' || id === 'kIIcgcc5SWFkyiBj' || id === 'Ezk3OgfPaRlEEyAD') return entry.choices[index];
}

/**
 * The ACTIVE feats of a character-like object: the entries of an archetype slot taken by hand with Free Archetype off (and what
 * only they granted) do not count. Legacy partial builds without a level include future entries.
 */
function activeInnateFeats<T extends { featId: string; slotType?: CharacterFeat['slotType']; grantedBy?: string }>(
    character: { variantRules?: Character['variantRules']; feats?: T[] }
): T[] {
    const view = character as unknown as Partial<Character>;
    return getEffectiveFeats({ ...view, level: view.level ?? Infinity }) as unknown as T[];
}

function isSuppressedByFeat(
    source: InnateSpellSource | undefined,
    character: { level?: number; variantRules?: Character['variantRules']; feats?: Array<{ featId: string; level?: number; slotType?: CharacterFeat['slotType']; grantedBy?: string }> }
): boolean {
    const ids = source?.suppressedByFeats;
    if (!ids || ids.length === 0) return false;
    return activeInnateFeats(character).some(f =>
        (character.level === undefined || f.level === undefined || f.level <= character.level) &&
        (ids.includes(f.featId) || ids.includes(resolveInnateSourceFeatKey(f.featId))));
}

/** A row without its casting condition when the character has the feat that lifts it (Fey Cantrips: the Kirakor Sprite's Figment also makes visions) */
function withoutLiftedCondition<T extends InnateSpell>(spell: T, character: Parameters<typeof isSuppressedByFeat>[1]): T {
    const lifter = spell.conditionKey && spell.sourceKey
        ? getInnateCondition(spell.sourceKey, getSpellById(spell.spellId)?.name)?.liftedByFeat
        : undefined;
    if (!lifter || !isSuppressedByFeat({ suppressedByFeats: [lifter] } as unknown as InnateSpellSource, character)) return spell;
    const free = { ...spell };
    delete free.conditionKey;
    return free;
}

/** The Foundry _id of a feat stored by slug (and the slug of one stored by _id), for the lists of feat ids a registry entry names */
function resolveInnateSourceFeatKey(featId: string): string {
    const loaded = getFeatById(featId);
    return loaded?.rawId && loaded.rawId !== featId ? loaded.rawId : (loaded?.id ?? featId);
}

type InnateChoiceBuild = {
    level?: number;
    variantRules?: Character['variantRules'];
    feats?: Array<Pick<CharacterFeat, 'featId'> & Partial<Pick<CharacterFeat, 'level' | 'choices' | 'choiceMap' | 'slotType' | 'grantedBy'>>>;
};

function meetsFeatChoiceRequirement(
    source: Pick<InnateSpellSource, 'requiresFeatChoice'> | undefined,
    character: InnateChoiceBuild
): boolean {
    const req = source?.requiresFeatChoice;
    if (!req) return true;
    return activeInnateFeats(character).some(f =>
        req.featIds.includes(f.featId) &&
        (character.level === undefined || f.level === undefined || f.level <= character.level) &&
        (req.firstFlag
            ? (getSavedSelection(f, req.firstFlag, 0) ?? f.choices?.[0]) === req.value
            : f.choices?.includes(req.value) || Object.values(f.choiceMap || {}).includes(req.value)));
}

/** choiceMap key holding the chosen tradition of a source with `traditionChoice` */
export const INNATE_TRADITION_KEY = 'tradition';

const INNATE_TRADITIONS: readonly string[] = ['arcane', 'divine', 'occult', 'primal'];

/** What the draconic exemplar is read from (a whole Character, or the part of it a caller has) */
type ExemplarBuild = Partial<Pick<Character, 'level' | 'classId' | 'secondaryClassId' | 'variantRules' | 'sorcererExemplar'
    | 'classSpecializationId' | 'secondaryClassSpecializationId'>>
    & { feats?: Array<{ featId: string; level?: number; choices?: string[]; choiceMap?: Record<string, string>; slotType?: CharacterFeat['slotType']; grantedBy?: string }> };

/** The active feats the character has at its level */
const exemplarFeats = (character: ExemplarBuild) => activeInnateFeats(character)
    .filter(f => character.level === undefined || f.level === undefined || f.level <= character.level);

export { getDragonbloodLineageTradition };

/**
 * The class field of the exemplar is left over on who is not a Draconic sorcerer now (Dual Class switched off, another
 * bloodline). A partial build with no class cannot tell, and keeps the field.
 */
function classExemplarCounts(build: Character): boolean {
    if (!build.classId) return true;
    if (!isSorcererClass(build)) return false;
    const specialization = build.classId === getClassIdByName('Sorcerer') ? build.classSpecializationId : build.secondaryClassSpecializationId;
    // normalizeBloodlineId also reads the bare slug of old saves
    return !specialization || normalizeBloodlineId(specialization) === 'bloodline_draconic';
}

/**
 * Tradition of the character's draconic exemplar, if it can be told: the Dragonblood lineage feat, else the Draconic sorcerer's
 * exemplar (the class's, or for a non-Sorcerer the one chosen on the Sorcerer Dedication).
 */
export function getDraconicExemplarTradition(character: ExemplarBuild): InnateTradition | undefined {
    const lineage = getDragonbloodLineageTradition(character);
    if (lineage) return lineage;
    // bloodlineSkills reads the classes, the variant rules and the entry's choices only
    const build = character as Character;
    if (!isSorcererClass(build)) {
        const dedication = exemplarFeats(character).find(f => getFeatById(f.featId)?.id === 'sorcerer-dedication'
            && getDedicationBloodlineKey(f) === 'draconic');
        // With the Dedication the class field does not count, even before an exemplar is chosen on the feat
        if (dedication) return getDedicationExemplar(build, dedication) as InnateTradition | undefined;
    }
    const ex = classExemplarCounts(build) ? character.sorcererExemplar : undefined;
    return ex && INNATE_TRADITIONS.includes(ex) ? ex as InnateTradition : undefined;
}

/**
 * Convert frequency to daily uses count
 * For simplicity in tracking, we convert frequencies to daily uses:
 * - at-will: 999 (essentially unlimited)
 * - once-per-day: 1 (twice-per-day: 2, three-per-day: 3)
 * - once-per-week: 1 (but note once per week in description)
 * - once-per-hour, once-per-10-minutes: 1, given back at the table when the time has passed (InnateSpell.period)
 */
export function frequencyToDailyUses(frequency: InnateSpellFrequency): number {
    switch (frequency) {
        case 'at-will': return 999;
        case 'once-per-day': return 1;
        case 'twice-per-day': return 2;
        case 'three-per-day': return 3;
        case 'once-per-week': return 1; // TODO: Track weekly separately if needed
        case 'twice-per-week': return 2; // TODO: Track weekly separately if needed
        case 'once-per-hour':
        case 'once-per-10-minutes': return 1;
        default: return 1;
    }
}

/**
 * Get frequency display text
 */
export function getFrequencyText(frequency: InnateSpellFrequency, language: 'en' | 'it' = 'en'): string {
    if (language === 'it') {
        switch (frequency) {
            case 'at-will': return 'A volontà';
            case 'once-per-day': return '1/giorno';
            case 'twice-per-day': return '2/giorno';
            case 'three-per-day': return '3/giorno';
            case 'once-per-week': return '1/settimana';
            case 'twice-per-week': return '2/settimana';
            case 'once-per-hour': return '1/ora';
            case 'once-per-10-minutes': return '1/10 min';
            default: return '1/giorno';
        }
    }
    switch (frequency) {
        case 'at-will': return 'At will';
        case 'once-per-day': return '1/day';
        case 'twice-per-day': return '2/day';
        case 'three-per-day': return '3/day';
        case 'once-per-week': return '1/week';
        case 'twice-per-week': return '2/week';
        case 'once-per-hour': return '1/hour';
        case 'once-per-10-minutes': return '1/10 min';
        default: return '1/day';
    }
}

/** The frequencies that are not «per day», as the row keeps them (InnateSpell.period) */
const PERIOD_OF: Partial<Record<InnateSpellFrequency, InnateSpell['period']>> = {
    'once-per-week': 'week', 'twice-per-week': 'week', 'once-per-hour': 'hour', 'once-per-10-minutes': '10min',
};

/**
 * Convert innate spell grant to InnateSpell object for character
 */
export function innateSpellGrantToCharacterSpell(
    grant: InnateSpellGrant,
    source: string,
    sourceType: 'heritage' | 'background' | 'feat' | 'item',
    level?: number
): InnateSpell {
    let rank = grant.heightenedRank;
    if (level !== undefined && grant.heightenedRankByLevel) {
        for (const step of grant.heightenedRankByLevel) {
            if (level >= step.minLevel && (rank === undefined || step.rank > rank)) rank = step.rank;
        }
    }
    return {
        spellId: grant.spellId,
        uses: frequencyToDailyUses(grant.frequency),
        maxUses: frequencyToDailyUses(grant.frequency),
        source,
        sourceType,
        tradition: grant.tradition,
        ...(grant.removedTraits ? { removedTraits: grant.removedTraits } : {}),
        ...(rank ? { heightenedRank: rank } : {}),
        ...(grant.castRanks ? { castRanks: grant.castRanks } : {}),
        ...(PERIOD_OF[grant.frequency] ? { period: PERIOD_OF[grant.frequency] } : {}),
        ...(grant.formOnly ? { formOnly: grant.formOnly } : {}),
        ...(grant.castCost ? { castCost: grant.castCost } : {}),
        ...(grant.conditionKey ? { conditionKey: grant.conditionKey } : {}),
    };
}

/**
 * Zodiac Sign Choices for Zodiac Bound background
 */
export const ZODIAC_SIGNS = {
    'underworld-dragon': { name: 'The Underworld Dragon', nameIt: 'Il Drago del Sottosuolo', ability: 'int' },
    'swordswoman': { name: 'The Swordswoman', nameIt: 'La Spadaccina', ability: 'dex' },
    'sea-dragon': { name: 'The Sea Dragon', nameIt: 'Il Drago di Mare', ability: 'con' },
    'swallow': { name: 'The Swallow', nameIt: 'La Rondine', ability: 'dex' },
    'ox': { name: 'The Ox', nameIt: 'Il Bue', ability: 'str' },
    'sovereign-dragon': { name: 'The Sovereign Dragon', nameIt: 'Il Drago Sovrano', ability: 'cha' },
    'ogre': { name: 'The Ogre', nameIt: 'L\'Orco', ability: 'str' },
    'forest-dragon': { name: 'The Forest Dragon', nameIt: 'Il Drago della Foresta', ability: 'wis' },
    'blossom': { name: 'The Blossom', nameIt: 'Il Fiore', ability: 'cha' },
    'dog': { name: 'The Dog', nameIt: 'Il Cane', ability: 'con' },
    'sky-dragon': { name: 'The Sky Dragon', nameIt: 'Il Drago del Cielo', ability: 'int' },
    'archer': { name: 'The Archer', nameIt: 'L\'Arciere', ability: 'dex' },
} as const;

/**
 * Spells granted by each zodiac sign
 * Note: Using _id from PF2E spell data files
 */
export const ZODIAC_SPELLS: Record<string, InnateSpellGrant[]> = {
    'underworld-dragon': [
        { spellId: '6DfLZBl8wKIV03Iq', frequency: 'at-will', tradition: 'divine' }, // Ignition
    ],
    'swordswoman': [
        { spellId: 'dDiOnjcsBFbAvP6t', frequency: 'at-will', tradition: 'divine' }, // Gale Blast
    ],
    'sea-dragon': [
        { spellId: 'MZGkMsPBztFN0pUO', frequency: 'once-per-week', tradition: 'divine' }, // Water Breathing
    ],
    'swallow': [
        { spellId: 'Q7QQ91vQtyi1Ux36', frequency: 'once-per-day', tradition: 'divine' }, // Jump
    ],
    'ox': [
        { spellId: 'X9dkmh23lFwMjrYd', frequency: 'once-per-day', tradition: 'divine' }, // Ant Haul
    ],
    'sovereign-dragon': [
        { spellId: 'aIHY2DArKFweIrpf', frequency: 'once-per-day', tradition: 'divine' }, // Command
    ],
    'ogre': [
        { spellId: '4koZzrnMXhhosn0D', frequency: 'once-per-day', tradition: 'divine' }, // Fear
    ],
    'forest-dragon': [
        { spellId: 'uZK2BYzPnxUBnDjr', frequency: 'at-will', tradition: 'divine' }, // Tangle Vine
    ],
    'blossom': [
        { spellId: 'UKsIOWmMx4hSpafl', frequency: 'once-per-day', tradition: 'divine' }, // Dizzying Colors
    ],
    'dog': [
        { spellId: 'EfFMLVbmkBWmzoLF', frequency: 'once-per-week', tradition: 'divine' }, // Clear Mind
    ],
    'sky-dragon': [
        { spellId: 'XSujb7EsSwKl19Uu', frequency: 'once-per-day', tradition: 'divine' }, // Bless
    ],
    'archer': [
        { spellId: 'Gb7SeieEvd0pL2Eh', frequency: 'once-per-day', tradition: 'divine' }, // Sure Strike
    ],
};

const PLANE_CANTRIPS: Record<string, string> = {
    'Plane of Air Lore': 'dDiOnjcsBFbAvP6t', // Gale Blast
    'Plane of Earth Lore': 'zA0jNIBRgLsyTpbm', // Scatter Scree
    'Plane of Fire Lore': '6DfLZBl8wKIV03Iq', // Ignition
    'Plane of Metal Lore': 'iYRDFxeVpJ5KIjmr', // Needle Darts
    'Plane of Water Lore': 'eSL5hVT9gXrnRLtd', // Spout
    'Plane of Wood Lore': 'BX5UIAUarWG43Fg2', // Root Reading
};

/** Database of all innate spell sources */
export const INNATE_SPELL_SOURCES: Record<string, InnateSpellSource> = {
    // ================================
    // BACKGROUNDS
    // ================================

    'YGJzgmHNqw9C72Kb': { // elementally-infused
        id: 'YGJzgmHNqw9C72Kb', type: 'background', name: 'Elementally Infused', nameIt: 'Infuso Elementale',
        spells: choice => {
            const spellId = PLANE_CANTRIPS[choice.trim()];
            return typeof spellId === 'string' ? [{ spellId, tradition: 'primal', frequency: 'at-will' }] : [];
        },
    },
    'zodiac-bound': {
        id: 'zodiac-bound',
        type: 'background',
        name: 'Zodiac Bound',
        nameIt: 'Legato allo Zodiaco',
        spells: (zodiacSign: string) => {
            return savedSign(ZODIAC_SPELLS, zodiacSign) ?? [];
        },
    },
    [SIGN_BOUND_ID]: { // sign-bound
        id: SIGN_BOUND_ID,
        type: 'background',
        name: 'Sign Bound',
        nameIt: 'Legato dai Segni',
        spells: choice => {
            const sign = savedSign(CARAVAN_SIGNS, choice);
            return sign ? [{ spellId: sign.spellId, frequency: sign.frequency, tradition: 'occult' }] : [];
        },
    },
    [HARROW_CHOSEN_ID]: { // harrow-chosen
        id: HARROW_CHOSEN_ID,
        type: 'background',
        name: 'Harrow-Chosen',
        nameIt: "Prescelto dell'Harrow",
        spells: [],
        spellSelection: { tradition: 'occult', frequency: 'at-will', filter: { traditions: ['occult'], rank: 0, rarity: 'common' } },
    },

    // ================================
    // HERITAGES
    // ================================

    // GNOME HERITAGES
    'D3hTAqgwSank8OyO': { // fey-touched-gnome
        id: 'D3hTAqgwSank8OyO', // fey-touched-gnome
        type: 'heritage',
        name: 'Fey-Touched Gnome',
        nameIt: 'Gnomo Fatato',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            tradition: 'primal',
            filter: { traditions: ['primal'], rank: 0 },
        },
    },

    'etkuQkjkNLPLnjkA': { // wellspring-gnome
        id: 'etkuQkjkNLPLnjkA', // wellspring-gnome
        type: 'heritage',
        name: 'Wellspring Gnome',
        nameIt: 'Gnomo della Sorgente',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            filter: { traditions: ['arcane', 'divine', 'occult'], rank: 0 },
        },
    },

    // ELF HERITAGES
    'jEtVesbqYcWGbBYk': { // seer-elf
        id: 'jEtVesbqYcWGbBYk', // seer-elf
        type: 'heritage',
        name: 'Seer Elf',
        nameIt: 'Elfo Veggente',
        spells: [
            { spellId: 'gpzpAAAJ1Lza2JVl', frequency: 'at-will', tradition: 'arcane' }, // Detect Magic
        ],
    },

    // DWARF HERITAGES
    'erZPj5701KiVAqoi': { // forge-blessed-dwarf
        id: 'erZPj5701KiVAqoi', // forge-blessed-dwarf
        type: 'heritage',
        name: 'Forge-Blessed Dwarf',
        nameIt: 'Nano Benedetto dalla Fucina',
        spells: [], // Requires deity selection - handled separately
    },

    // VERSATILE HERITAGES
    'Ga7UEU186pjq7LBD': { // talos
        id: 'Ga7UEU186pjq7LBD', // talos
        type: 'heritage',
        name: 'Talos',
        nameIt: 'Talos',
        spells: [
            { spellId: 'vJZ83ehQiM906lea', frequency: 'at-will', tradition: 'arcane' }, // Detect Metal
        ],
    },

    // CATFOLK HERITAGES
    '3F5ffk7cmnrBhPcT': { // liminal-catfolk
        id: '3F5ffk7cmnrBhPcT', // liminal-catfolk
        type: 'heritage',
        name: 'Liminal Catfolk',
        nameIt: 'Felinide Liminale',
        spells: [
            { spellId: 'gpzpAAAJ1Lza2JVl', frequency: 'at-will', tradition: 'occult' }, // Detect Magic
        ],
    },

    // CENTAUR HERITAGES
    '1FmcZqnmDm8H0DRB': { // budding-speaker-centaur
        id: '1FmcZqnmDm8H0DRB', // budding-speaker-centaur
        type: 'heritage',
        name: 'Budding Speaker Centaur',
        nameIt: 'Centauro Oratore in Erba',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            filter: { traditions: ['divine', 'primal'], rank: 0 },
        },
    },

    // DRAGONET HERITAGES
    'EG0zqAipDIMGBAKz': { // homing-drake
        id: 'EG0zqAipDIMGBAKz', // homing-drake
        type: 'heritage',
        name: 'Homing Drake',
        nameIt: 'Drake Messaggero',
        spells: [
            { spellId: 'tXa5vOu5giBNCjdR', frequency: 'at-will', tradition: 'arcane' }, // Know the Way
        ],
    },

    // GOBLIN HERITAGES
    'gf2CfXocpIQgRsCY': { // dokkaebi-goblin
        id: 'gf2CfXocpIQgRsCY', // dokkaebi-goblin
        type: 'heritage',
        name: 'Dokkaebi Goblin',
        nameIt: 'Goblin Dokkaebi',
        spells: [
            { spellId: '0zU8CPejjQFnhZFI', frequency: 'at-will', tradition: 'occult' }, // Figment
        ],
    },

    // LIZARDFOLK HERITAGES
    'e6ykfotynKPzR2PT': { // makari-lizardfolk
        id: 'e6ykfotynKPzR2PT', // makari-lizardfolk
        type: 'heritage',
        name: 'Makari Lizardfolk',
        nameIt: 'Lucertoloide Makari',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            tradition: 'divine', // «which you can cast as a divine innate cantrip at will»
            filter: {
                spellIds: ['qwZBXN6zBoB9BHXE', 'RA7VKcen3p56rVyZ'], // Divine Lance, Forbidding Ward
            },
        },
    },

    // KHOLO HERITAGES
    'kXp8qRh5AgtD4Izi': { // witch-kholo
        id: 'kXp8qRh5AgtD4Izi', // witch-kholo
        type: 'heritage',
        name: 'Witch Kholo',
        nameIt: 'Kholo Strega',
        spells: [
            { spellId: '0zU8CPejjQFnhZFI', frequency: 'at-will', tradition: 'occult' }, // Figment
        ],
    },

    // YAOGUAI HERITAGES
    'RXn2y7QVHVB0XHr8': { // born-of-elements
        id: 'RXn2y7QVHVB0XHr8', // born-of-elements
        type: 'heritage',
        name: 'Born of Elements',
        nameIt: 'Nato dagli Elementi',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            tradition: 'primal',
            filter: {
                spellIds: [
                    'kBhaPuzLUSwS6vVf', // Electric Arc
                    'IxhGEKl63R4QBvkj', // Frostbite
                    '6DfLZBl8wKIV03Iq', // Ignition
                    'iYRDFxeVpJ5KIjmr', // Needle Darts
                    '9I8mp7RkjeXbkYfx', // Timber
                    'zA0jNIBRgLsyTpbm', // Scatter Scree
                    '1Yoipc5jNcMehtEW', // Slashing Gust
                    'eSL5hVT9gXrnRLtd', // Spout
                ],
            },
        },
    },

    'Iaq8C3bbC9EzZhBJ': { // born-of-celestial
        id: 'Iaq8C3bbC9EzZhBJ', // born-of-celestial
        type: 'heritage',
        name: 'Born of Celestial',
        nameIt: 'Nato dal Celeste',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            tradition: 'divine',
            filter: { traditions: ['divine'], rank: 0 },
        },
    },

    // YAKSHA HERITAGES
    'WczVM4KQq7xybsPZ': { // respite-of-loam-and-leaf
        id: 'WczVM4KQq7xybsPZ', // respite-of-loam-and-leaf
        type: 'heritage',
        name: 'Respite of Loam and Leaf',
        nameIt: 'Rifugio di Terra e Foglia',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            tradition: 'primal',
            filter: { traditions: ['primal'], rank: 0 },
        },
    },

    // CONRASU HERITAGES
    'GpnHIonrLN8TFZci': { // rite-of-invocation
        id: 'GpnHIonrLN8TFZci', // rite-of-invocation
        type: 'heritage',
        name: 'Rite of Invocation',
        nameIt: 'Rito dell\'Invocazione',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            filter: { traditions: ['arcane', 'occult'], rank: 0 },
        },
    },

    // AUTOMATON HERITAGES
    'J0eAmntxXywr9sGt': { // mage-automaton
        id: 'J0eAmntxXywr9sGt', // mage-automaton
        type: 'heritage',
        name: 'Mage Automaton',
        nameIt: 'Automa Mago',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            tradition: 'arcane',
            filter: { traditions: ['arcane'], rank: 0 },
        },
    },

    // SAMSARAN HERITAGES
    'DR6okTFLHi3MYbzK': { // oracular-samsaran
        id: 'DR6okTFLHi3MYbzK', // oracular-samsaran
        type: 'heritage',
        name: 'Oracular Samsaran',
        nameIt: 'Samsarano Oracolare',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            filter: { traditions: ['arcane', 'divine', 'occult'], rank: 0 },
        },
    },

    // MINOTAUR HERITAGES
    'bHgGh3vtXL7fkhIy': { // ghost-bull-minotaur
        id: 'bHgGh3vtXL7fkhIy', // ghost-bull-minotaur
        type: 'heritage',
        name: 'Ghost Bull Minotaur',
        nameIt: 'Minotauro Fantasma',
        spells: [
            { spellId: 'tXa5vOu5giBNCjdR', frequency: 'at-will', tradition: 'occult' }, // Know the Way
        ],
    },

    // SHISK HERITAGES
    '0TFf82gcfxXG9A54': { // spellkeeper-shisk
        id: '0TFf82gcfxXG9A54', // spellkeeper-shisk
        type: 'heritage',
        name: 'Spellkeeper Shisk',
        nameIt: 'Shisk Custode di Incantesimi',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            filter: { traditions: ['occult', 'primal'], rank: 0 },
        },
    },

    // KOBOLD HERITAGES
    'VRyX00OuPGsJSurM': { // spellhorn-kobold
        id: 'VRyX00OuPGsJSurM',
        type: 'heritage',
        name: 'Spellhorn Kobold',
        nameIt: 'Coboldo Corno Magico',
        spells: [],
        spellSelection: {
            frequency: 'at-will',
            tradition: 'arcane',
            filter: { traditions: ['arcane'], rank: 0, rarity: 'common' },
        },
    },

    // ================================
    // ANCESTRY FEATS
    // ================================

    'AJVx3sHm6f6i8ZQW': { // efreeti-magic
        id: 'AJVx3sHm6f6i8ZQW',
        type: 'feat',
        name: 'Efreeti Magic',
        nameIt: 'Magia dell\'Efreeti',
        spells: [
            { spellId: 'wzctak6BxOW8xvFV', frequency: 'once-per-day', tradition: 'arcane' }, // Enlarge
            { spellId: '2oH5IufzdESuYxat', frequency: 'once-per-day', tradition: 'arcane' }, // Illusory Object
        ],
    },

    'YG6OCTbbqZwqRTr3': { // arcane-eye
        id: 'YG6OCTbbqZwqRTr3',
        type: 'feat',
        name: 'Arcane Eye',
        nameIt: 'Occhio Arcano',
        spells: (enhancement: string) => {
            // Only grants spell if enhanced
            if (enhancement === 'arcane-eye') {
                return [
                    { spellId: 'jwK43yKsHTkJQvQ9', frequency: 'once-per-hour', tradition: 'arcane' }, // See the Unseen
                ];
            }
            return [];
        },
    },

    'N8Ci3w5gQ68rj6a6': { // arcane-camouflage
        id: 'N8Ci3w5gQ68rj6a6',
        type: 'feat',
        name: 'Arcane Camouflage',
        nameIt: 'Camuffamento Arcano',
        spells: [
            { spellId: '3JG1t3T4mWn6vTke', frequency: 'once-per-day', tradition: 'arcane' }, // Blur
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-day', tradition: 'arcane' }, // Invisibility
        ],
    },

    'BTQj2N5erpJDWNFA': { // astral-blink
        id: 'BTQj2N5erpJDWNFA',
        type: 'feat',
        name: 'Astral Blink',
        nameIt: 'Lampo Astrale',
        spells: [
            { spellId: 'zjG6NncHyAKqSF7m', frequency: 'once-per-day', tradition: 'arcane' }, // Dimensional Steps
        ],
    },

    'h9b5CId7S7gV7j2t': { // axial-recall
        id: 'h9b5CId7S7gV7j2t',
        type: 'feat',
        name: 'Axial Recall',
        nameIt: 'Richiamo Assiale',
        spells: [
            { spellId: '5bTt2CvYHPvaR7QQ', frequency: 'once-per-week', tradition: 'arcane' }, // Interplanar Teleport
        ],
    },

    // KOBOLD FEATS
    // Evolved Spellhorn removed from registry - now uses ChoiceSet rules in JSON
    // Resplendent Spellhorn removed from registry - now uses ChoiceSet rules in JSON

    // KOBOLD FEATS (cont.)
    // Dracomancer removed from registry - now uses ChoiceSet rules in JSON
    // Elite Dracomancer removed from registry - now uses ChoiceSet rules in JSON

    // ================================
    // SINGLE SPELL SELECTION FEATS
    // ================================

    // ELF FEATS
    // Otherworldly Acumen removed from registry - now uses ChoiceSet rules in JSON

    // HUMAN FEATS
    // Ornate Tattoo removed from registry - now uses ChoiceSet rules in JSON

    // ================================
    // PREDEFINED SPELL LIST SELECTIONS
    // (These use specific spell IDs and must stay in registry until ChoiceSet supports spellIds filter)
    // ================================

    // ANCESTRY "X MAGIC" FEATS: one at-will cantrip (heightened to half level rounded up)
    // Registered with a single-entry spellSelections so the feat prompts for the cantrip.
    ...Object.fromEntries(([
        ['yJ8Ez5dEscIk1xr5', 'first-world-magic', 'First World Magic', 'Magia del Primo Mondo', 'primal', ['primal']],
        ['Pat4H0VbmApblZxc', 'otherworldly-magic', 'Otherworldly Magic', 'Magia Ultraterrena', 'arcane', ['arcane']],
        ['jNDjLsqpq13RqzD4', 'studious-magic', 'Studious Magic', 'Magia Studiosa', 'arcane', ['arcane']],
        ['LaThPZtOGJ1VTNxl', 'awakened-magic', 'Awakened Magic', 'Magia Risvegliata', 'primal', ['primal']],
        ['af2fSePLvqMNNp0r', 'wildborn-magic', 'Wildborn Magic', 'Magia Selvatica', 'primal', ['primal']],
        ['gsDDw5KAb7qlPkms', 'shrouded-magic', 'Shrouded Magic', 'Magia Velata', 'occult', ['occult']],
        ['mAAlean6DuWd3wDT', 'open-mind', 'Open Mind', 'Mente Aperta', 'occult', ['occult']],
        ['O8FRS2PI66r73fBZ', 'pantheon-magic', 'Pantheon Magic', 'Magia del Panteon', 'divine', ['divine']],
    ] as const).map(([id, _slug, name, nameIt, tradition, traditions]): [string, InnateSpellSource] => [id, {
        id, // slug: see key comment
        type: 'feat',
        name,
        nameIt,
        spells: [],
        spellSelections: [{
            key: 'cantrip',
            label: `Choose a ${traditions.join(' or ')} cantrip`,
            labelIt: 'Scegli un trucchetto',
            frequency: 'at-will',
            tradition,
            filter: { traditions: [...traditions], rank: 0 },
        }],
    }])),

    'fLDhS0e6fBDjiCUA': { // bone-magic: the list of the cantrip and the casting tradition are independent
        id: 'fLDhS0e6fBDjiCUA', type: 'feat', name: 'Bone Magic', nameIt: 'Magia delle Ossa', spells: [],
        traditionChoice: ['primal', 'occult'], validateSelections: true,
        spellSelections: [{
            key: 'cantrip', label: 'Choose a primal or occult cantrip', labelIt: 'Scegli un trucchetto primale o occulto',
            frequency: 'at-will', tradition: 'primal', filter: { traditions: ['primal', 'occult'], rank: 0 },
        }],
    },

    // KITSUNE FEATS
    'RP7TlsqNuge0dltp': { // kitsune-spell-mysteries
        id: 'RP7TlsqNuge0dltp',
        type: 'feat',
        name: 'Kitsune Spell Mysteries',
        nameIt: 'Misteri degli Incantesimi Kitsune',
        spells: [],
        spellSelection: {
            frequency: 'once-per-day',
            tradition: 'divine',
            filter: {
                spellIds: [
                    '7ZinJNzxq0XF0oMx', // Bane
                    '2oH5IufzdESuYxat', // Illusory Object
                    '8xRzLhwGL7Dgy3EZ', // Sanctuary
                ],
            },
        },
    },

    // MERFOLK FEATS
    'ZhXlvowfVIAr8E2x': { // apprentice-sea-witch
        id: 'ZhXlvowfVIAr8E2x',
        type: 'feat',
        name: 'Apprentice Sea Witch',
        nameIt: 'Apprendista Fattucchiere Marino',
        sharedUse: true,
        spells: [
            { spellId: 'WzLKjSw6hsBhuklC', frequency: 'once-per-day', tradition: 'primal' }, // Create Water
            { spellId: 'jfVCuOpzC6mUrf6f', frequency: 'once-per-day', tradition: 'primal' }, // Hydraulic Push
        ],
    },

    // NAGAJI FEATS
    'V4W2hTr5lm5vS8Dq': { // nagaji-spell-mysteries
        id: 'V4W2hTr5lm5vS8Dq',
        type: 'feat',
        name: 'Nagaji Spell Mysteries',
        nameIt: 'Misteri degli Incantesimi Nagaji',
        spells: [],
        spellSelection: {
            frequency: 'once-per-day',
            tradition: 'occult',
            filter: {
                spellIds: [
                    'vLA0q0WOK2YPuJs6', // Charm
                    'aEM2cttJ2eYcLssW', // Fleet Step
                    'rfZpqmj0AIIdkVIs', // Heal
                ],
            },
        },
    },

    '5H2KmhiIGuPxKwBK': { // nagaji-spell-expertise
        id: '5H2KmhiIGuPxKwBK',
        type: 'feat',
        name: 'Nagaji Spell Expertise',
        nameIt: 'Maestria con gli Incantesimi Nagaji',
        spells: [],
        spellSelection: {
            frequency: 'once-per-day',
            tradition: 'occult',
            filter: {
                rank: 5,
                spellIds: [
                    'zR67Rt3UMHKC5evy', // Flicker
                    'zfn5RqAdF63neqpP', // Control Water
                    'GP3wewkQXEPrLxYj', // Subconscious Suggestion
                ],
            },
        },
    },

    // ORC FEATS
    'RrtqD8WmoUumauJD': { // mask-of-power
        id: 'RrtqD8WmoUumauJD',
        type: 'feat',
        name: 'Mask of Power',
        nameIt: 'Maschera del Potere',
        spells: [],
        spellSelection: {
            frequency: 'once-per-day',
            // Tradition varies by warmask type
            filter: {
                spellIds: [
                    '4koZzrnMXhhosn0D', // Fear
                    'R8bqnYiThB6MYTxD', // Phantom Pain
                    'Gb7SeieEvd0pL2Eh', // Sure Strike
                ],
            },
        },
    },

    // NECROMANCER FEATS
    // Final Union (level 20): constantly under the effect of a 10th-rank Bind Heroic Spirit
    'e2tvXcAf6cOXkw3A': { // final-union
        id: 'e2tvXcAf6cOXkw3A',
        type: 'feat',
        name: 'Final Union (10th-rank Bind Heroic Spirit)',
        nameIt: 'Unione Finale (Legare lo Spirito Eroico di 10° grado)',
        spells: [
            { spellId: 'NjSzfuDu5i4rUR3a', frequency: 'at-will', tradition: 'occult', heightenedRank: 10 }, // Bind Heroic Spirit (constant, 10th rank)
        ],
    },

    // SARANGAY
    // Awakened Jewel (level 1): "one cantrip from the occult spell list ... innate spell at will" (the "as long as you possess
    // your head gem" condition is not tracked). Without a pick nothing is granted.
    'XVQ0grwx919KQ6ak': { // awakened-jewel
        id: 'XVQ0grwx919KQ6ak',
        type: 'feat',
        name: 'Awakened Jewel',
        nameIt: 'Gioiello Risvegliato',
        spells: [],
        spellSelection: { frequency: 'at-will', tradition: 'occult', filter: { traditions: ['occult'], rank: 0 } },
    },

    // TODO: Add more innate spell granting feats as needed
    // - Studious Magic/Advent (Anadi)
    // - Advanced Targeting System (Android)
    // - Nanite Shroud (Android)
    // - Emissary Assistance (Athamaru)
    // - Awakened Magic (Awakened Animal)
    // And many more...

    // Generated ancestry feat / heritage grants (audit 7.1 / 7.2)
    ...ANCESTRY_INNATE_SPELL_SOURCES,
    ...ARCHETYPE_INNATE_SPELL_SOURCES,
    ...ARCHETYPE_INNATE_SPELL_SOURCES_E2,
    ...HELLKNIGHT_INNATE_SPELL_SOURCES,
    ...CLASS_INNATE_SPELL_SOURCES,
    ...FEYBOUND_INNATE_SPELL_SOURCES,
    ...FEAT_INNATE_SPELL_SOURCES,
};

// ================================
// MODULAR REGISTRATION SYSTEM
// ================================

/**
 * Internal registry for all innate spell sources
 * Uses a Map for O(1) lookups and easy extension
 */
const innateSpellRegistry = new Map<string, InnateSpellSource>();

/**
 * Register an innate spell source
 * Can be called multiple times to build up the registry from multiple files
 */
export function registerInnateSpellSource(source: InnateSpellSource): void {
    innateSpellRegistry.set(source.id, source);
}

/**
 * Register multiple innate spell sources at once
 */
export function registerInnateSpellSources(sources: InnateSpellSource[]): void {
    for (const source of sources) {
        innateSpellRegistry.set(source.id, source);
    }
}

/**
 * Get all registered innate spell sources as a Record
 * Provides backward compatibility with code expecting INNATE_SPELL_SOURCES object
 */
export function getInnateSpellSources(): Record<string, InnateSpellSource> {
    return Object.fromEntries(innateSpellRegistry);
}

/**
 * Get a single innate spell source by ID
 */
function lookupInnateSource(sourceId: string): InnateSpellSource | undefined {
    return innateSpellRegistry.get(resolveInnateSourceKey(sourceId));
}

export function getInnateSpellSource(sourceId: string): InnateSpellSource | undefined {
    return lookupInnateSource(sourceId);
}

/**
 * Check if a source has spell selection (requires user to choose spells)
 * Returns true for both single and multiple spell selections
 */
export function hasSpellSelection(sourceId: string): boolean {
    const source = lookupInnateSource(sourceId);
    return source?.spellSelection !== undefined || source?.spellSelections !== undefined;
}

/**
 * Check if a source needs any player choice: a spell pick or a tradition pick
 */
export function hasInnateChoice(sourceId: string): boolean {
    const source = lookupInnateSource(sourceId);
    return hasSpellSelection(sourceId) || (source?.traditionChoice?.length ?? 0) > 0;
}

/**
 * Check if a source has multiple spell selections (e.g., Evolved Spellhorn)
 */
export function hasMultipleSpellSelections(sourceId: string): boolean {
    const source = lookupInnateSource(sourceId);
    return source?.spellSelections !== undefined && source.spellSelections.length > 0;
}

/**
 * Get spell selection configuration for a source (single selection)
 */
export function getSpellSelection(sourceId: string): InnateSpellSource['spellSelection'] | undefined {
    const source = lookupInnateSource(sourceId);
    return source?.spellSelection;
}

/**
 * Get multiple spell selection configurations for a source
 * Returns array of selections for feats like Evolved Spellhorn
 */
/** Key used for the synthesized selection of single-spellSelection sources */
export const SINGLE_SPELL_KEY = 'spell';

/** Without a character, return the whole catalog, including choices that require an enhancement. */
export function getSpellSelections(sourceId: string, character?: InnateChoiceBuild): InnateSpellSelection[] {
    const source = lookupInnateSource(sourceId);
    if (source?.spellSelections?.length) {
        return character ? source.spellSelections.filter(s => meetsFeatChoiceRequirement(s, character)) : source.spellSelections;
    }
    if (source?.spellSelection) {
        // Synthesize a single selection so feat modals can prompt for single-choice sources
        return [{
            key: SINGLE_SPELL_KEY,
            label: 'Choose a spell',
            labelIt: 'Scegli un incantesimo',
            frequency: source.spellSelection.frequency,
            tradition: source.spellSelection.tradition,
            heightenedRank: source.spellSelection.heightenedRank,
            heightenedRankByLevel: source.spellSelection.heightenedRankByLevel,
            filter: source.spellSelection.filter || {},
        }];
    }
    return [];
}

// ================================
// AUTO-REGISTRATION
// ================================

// Automatically register all sources from INNATE_SPELL_SOURCES
// This maintains backward compatibility while enabling the modular system
// NOTE: This must come AFTER the registry and registration functions are defined
Object.values(INNATE_SPELL_SOURCES).forEach(source => {
    registerInnateSpellSource(source);
});

// Debug log to verify registration
console.log('[innateSpellSources] Auto-registration complete:', {
    sourcesCount: Object.keys(INNATE_SPELL_SOURCES).length,
    registrySize: innateSpellRegistry.size,
    registeredIds: Array.from(innateSpellRegistry.keys()),
    spellhornRegistered: innateSpellRegistry.has('VRyX00OuPGsJSurM'),
});

// Expose to global scope for debugging (only in development)
if (import.meta.env.DEV) {
    (globalThis as Record<string, unknown>).__innateSpellRegistry = innateSpellRegistry;
    (globalThis as Record<string, unknown>).__INNATE_SPELL_SOURCES = INNATE_SPELL_SOURCES;
    console.log('[innateSpellSources] Debug info available at window.__innateSpellRegistry');
}

// Export for backward compatibility (read-only view of registry)
export const INNATE_SPELL_SOURCES_READONLY = getInnateSpellSources();

/**
 * Get innate spells from a source
 * Returns array of InnateSpell objects for character
 * @param sourceId - The ID of the innate spell source
 * @param sourceType - The type of source (heritage, background, or feat)
 * @param choiceValue - For single selection: the spell ID; for multiple selections: object with selection keys (e.g., { rank1: 'spell-id-1', rank2: 'spell-id-2' })
 */
export interface InnateSpellContext {
    level?: number;                       // character level (level-gated ranks)
    choiceMap?: Record<string, string>;   // the feat's choiceMap (holds the tradition choice)
    autoTradition?: InnateTradition;      // tradition already determined by the character (draconic exemplar)
    poolAnswer?: string;                  // answer of the source's `pool` (getPoolAnswer)
    heritageId?: string;                  // the character's heritage (grants limited to certain heritages)
    voidHealing?: boolean;                // healed by void energy (generalStats.negativeHealing)
    skills?: ReadonlyArray<{ name: string; proficiency: string }>; // ranks that follow a skill
    castTraditions?: readonly string[];   // traditions of the spells the character casts from a class or a dedication (keyAbilityIfNotCasting)
}

/**
 * A spell picked for a source whose spells follow the chosen tradition (Minor Magic, Otherworldly Acumen) is valid only on that
 * tradition. Sources without `spellsFollowTradition`, an unknown tradition or an unknown spell accept every pick.
 */
export function isPickOnTradition(source: InnateSpellSource | undefined, tradition: string | undefined, spellId: string): boolean {
    if (!source?.spellsFollowTradition || !tradition) return true;
    const spell = getSpellById(spellId);
    return !spell || spell.traditions.includes(tradition);
}

/** The feat's stored picks with a new tradition: nothing is deleted, picks off the new tradition just stop being valid until it comes back */
export function withInnateTradition(picks: Record<string, string>, tradition: InnateTradition): Record<string, string> {
    return { ...picks, [INNATE_TRADITION_KEY]: tradition };
}

/** Tradition a source's spells use, or undefined when the source keeps the tradition of each grant */
export function resolveSourceTradition(
    source: InnateSpellSource,
    choiceValue?: string | Record<string, string>,
    ctx?: InnateSpellContext
): InnateTradition | undefined {
    const ofPool = ctx?.poolAnswer ? source.pool?.tradition?.(ctx.poolAnswer) : undefined;
    if (ofPool) return ofPool;
    if ((source.traditionFromDragonblood || source.traditionFromFeat) && ctx?.autoTradition) return ctx.autoTradition;
    const options = source.traditionChoice;
    if (!options || options.length === 0) return undefined;
    const hasSpellPick = source.spellSelection !== undefined || (source.spellSelections?.length ?? 0) > 0;
    const stored = ctx?.choiceMap?.[INNATE_TRADITION_KEY]
        ?? (choiceValue && typeof choiceValue === 'object' ? choiceValue[INNATE_TRADITION_KEY] : undefined)
        // Heritage without a spell pick: heritageChoice is the tradition itself
        ?? (!hasSpellPick && typeof choiceValue === 'string' ? choiceValue : undefined);
    if (stored && (options as readonly string[]).includes(stored)) return stored as InnateTradition;
    // A spell picked before the tradition was asked (Merge with the Source without Speaker in Training) says which tradition it was
    if (source.spellsFollowTradition && source.traditionFromFeat && typeof choiceValue === 'string' && choiceValue) {
        const spell = getSpellById(choiceValue) ?? getSpellBySlug(choiceValue);
        const ofPick = spell && options.find(option => spell.traditions.includes(option));
        if (ofPick) return ofPick;
    }
    return options[0];
}

/** The heritage id (Foundry _id or slug) is one of the listed ids (which may name either form) */
function heritageMatches(ids: string[], heritageId: string): boolean {
    if (ids.includes(heritageId)) return true;
    const loaded = getHeritageById(heritageId);
    return !!loaded && (ids.includes(loaded.id) || ids.includes(loaded.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")));
}

export function getInnateSpellsFromSource(
    sourceId: string,
    sourceType: 'heritage' | 'background' | 'feat',
    choiceValue?: string | Record<string, string>,
    ctx?: InnateSpellContext
): InnateSpell[] {
    const source = lookupInnateSource(sourceId);
    if (!source) return [];

    let spellGrants: InnateSpellGrant[];
    // The grants come from the player's pick (not from a fixed `spells` list)
    const isPlayerPick = !!(source.spellSelections?.length || source.spellSelection || typeof source.spells === 'function');

    if (source.spellSelections && source.spellSelections.length > 0) {
        // Multiple spell selections (e.g., Evolved Spellhorn)
        // choiceValue should be an object with selection keys
        if (choiceValue && typeof choiceValue === 'object') {
            spellGrants = source.spellSelections
                .map(selection => {
                    let spellId = choiceValue[selection.key];
                    if (!spellId || !isPickInPool(source, selection.key, ctx?.poolAnswer, spellId)) return null;
                    if (source.validateSelections || selection.filter.maxRank !== undefined) {
                        const spell = getSpellById(spellId) ?? getSpellBySlug(spellId);
                        if (!spell || !filterSpellsByConfig([spell], selection.filter).length) return null;
                        spellId = spell.id;
                    }
                    return {
                        spellId,
                        frequency: selection.frequency,
                        tradition: selection.tradition || 'arcane',
                        ...(selection.heightenedRank ? { heightenedRank: selection.heightenedRank } : {}),
                        ...(selection.heightenedRankByLevel ? { heightenedRankByLevel: selection.heightenedRankByLevel } : {}),
                        ...selection.overrides?.[spellId],
                    } as InnateSpellGrant;
                })
                .filter((grant): grant is InnateSpellGrant => grant !== null);
        } else {
            spellGrants = [];
        }
    } else if (source.spellSelection) {
        // Single spell selection (e.g., heritage cantrips)
        // choiceValue is the spell ID
        const savedId = typeof choiceValue === 'string'
            ? choiceValue
            : (choiceValue ? (choiceValue[SINGLE_SPELL_KEY] || Object.values(choiceValue)[0]) : undefined);
        const singleId = savedId ? source.renamedPicks?.[savedId] ?? savedId : savedId;
        // `choices[0]` may belong to another question of the feat (the Runelord's skill): only a spell is a spell pick
        const spell = singleId && (getSpellById(singleId) ?? getSpellBySlug(singleId));
        if (singleId && spell && isPickInPool(source, SINGLE_SPELL_KEY, ctx?.poolAnswer, singleId)
            && (source.type !== 'background' || filterSpellsByConfig([spell], source.spellSelection.filter).length)) {
            spellGrants = [{
                spellId: singleId,
                frequency: source.spellSelection.frequency,
                tradition: source.spellSelection.tradition || 'arcane',
                ...(source.spellSelection.heightenedRank ? { heightenedRank: source.spellSelection.heightenedRank } : {}),
                ...(source.spellSelection.heightenedRankByLevel ? { heightenedRankByLevel: source.spellSelection.heightenedRankByLevel } : {}),
            }];
        } else {
            spellGrants = [];
        }
    } else if (typeof source.spells === 'function') {
        // Choice-based source (function) - requires choiceValue as string
        if (!choiceValue || typeof choiceValue !== 'string') return [];
        spellGrants = source.spells(choiceValue);
    } else {
        // Fixed spells
        spellGrants = source.spells;
    }

    // A pick saved by the generic ChoiceSet question is the spell's slug (Arcane Tattoos, Merge with the Source): resolve it to the _id
    if (isPlayerPick) {
        spellGrants = spellGrants.map(grant => {
            if (getSpellById(grant.spellId)) return grant;
            const bySlug = getSpellBySlug(grant.spellId);
            return bySlug ? { ...grant, spellId: bySlug.id } : grant;
        });
    }
    if (source.spellsByTradition) {
        const chosen = resolveSourceTradition(source, choiceValue, ctx);
        spellGrants = (chosen && source.spellsByTradition[chosen]) || [];
    }

    // A picked spell that is not on the chosen tradition (tradition changed after the pick) grants nothing: the choice stays
    // saved (builder-mode invariant) and counts again when the tradition goes back. Fixed grants (`spells` list, `fixedSpells`) are not picks.
    if (isPlayerPick && source.spellsFollowTradition) {
        const pickedTradition = resolveSourceTradition(source, choiceValue, ctx);
        spellGrants = spellGrants.filter(grant => isPickOnTradition(source, pickedTradition, grant.spellId));
    }

    if (source.variants) {
        const picked = ctx?.choiceMap?.[INNATE_VARIANT_KEY];
        spellGrants = source.variants.find(v => v.value === picked)?.grants ?? [];
    }

    if (source.fixedSpells) spellGrants = [...source.fixedSpells, ...spellGrants];

    const sourceName = source.nameIt ? `${source.name} (${source.nameIt})` : source.name;
    const tradition = resolveSourceTradition(source, choiceValue, ctx);

    if (ctx?.level !== undefined) spellGrants = spellGrants.filter(grant => !grant.minLevel || ctx.level! >= grant.minLevel);
    spellGrants = spellGrants.filter(grant => !grant.heritageIds || (ctx?.heritageId !== undefined && heritageMatches(grant.heritageIds, ctx.heritageId)));
    spellGrants = spellGrants.filter(grant => grant.voidHealing === undefined || grant.voidHealing === !!ctx?.voidHealing);
    spellGrants = spellGrants.map(grant => {
        const rule = grant.rankBySkill;
        if (!rule) return grant;
        const proficiency = ctx?.skills?.find(s => s.name.toLowerCase() === rule.skill)?.proficiency;
        return proficiency === 'legendary' ? { ...grant, heightenedRank: rule.legendary } : proficiency === 'master' ? { ...grant, heightenedRank: rule.master } : grant;
    });

    const unlessCasting = source.keyAbilityIfNotCasting;
    const keyAbility = unlessCasting && !ctx?.castTraditions?.includes(unlessCasting.tradition) ? unlessCasting.keyAbility : source.keyAbility;

    return spellGrants.map(grant => {
        // Casting restrictions written only in the source's text (innateSpellConditions.ts); a grant's own condition wins
        const condition = grant.conditionKey ? undefined : getInnateCondition(source.id, getSpellById(grant.spellId)?.name);
        return {
            ...innateSpellGrantToCharacterSpell(tradition ? { ...grant, tradition } : grant, sourceName, sourceType, ctx?.level),
            sourceKey: source.id,
            ...(source.sharedUse && grant.frequency !== 'at-will' ? { usesGroup: source.id } : {}),
            ...(keyAbility ? { keyAbility } : {}),
            ...(source.mythicProficiency ? { mythicProficiency: true } : {}),
            ...(condition ? { conditionKey: `spells.innate.condition.${condition.key}` } : {}),
            ...(condition?.effectId ? { requiresEffectId: condition.effectId } : {}),
            ...(condition?.stateToggle ? { stateToggle: condition.stateToggle } : {}),
        };
    });
}

/**
 * Check if a source grants innate spells
 */
export function isInnateSpellSource(sourceId: string): boolean {
    const result = innateSpellRegistry.has(resolveInnateSourceKey(sourceId));
    return result;
}

/** Feats that may be stored by slug instead of Foundry _id */
const FEAT_SLUG_ALIASES: Record<string, string> = {
    'final-union': 'e2tvXcAf6cOXkw3A',
};

/**
 * Resolve a stored feat id (slug or Foundry _id) to the key used by the innate registry (_id).
 * Returns the id unchanged when no registry entry matches either form.
 */
export function resolveInnateSourceKey(featId: string): string {
    if (featId === ZODIAC_BOUND_ID) return 'zodiac-bound';
    if (innateSpellRegistry.has(featId)) return featId;
    const alias = FEAT_SLUG_ALIASES[featId];
    if (alias) return alias;
    const loaded = getFeatById(featId);
    if (loaded) {
        if (loaded.rawId && innateSpellRegistry.has(loaded.rawId)) return loaded.rawId;
        if (innateSpellRegistry.has(loaded.id)) return loaded.id;
    }
    return featId;
}

/**
 * Traits the heritage's own innate spells lose (`ItemAlteration` on spells, `traits` / `remove`, innate casting only: Makari Lizardfolk,
 * «When you cast this cantrip, it loses the manipulate trait»). The rule names the heritage's own pick, which is the row it grants.
 */
function removedSpellTraits(rules: unknown): string[] {
    if (!Array.isArray(rules)) return [];
    return (rules as Array<{ key?: unknown; itemType?: unknown; property?: unknown; mode?: unknown; value?: unknown; predicate?: unknown }>)
        .flatMap(r => (r.key === 'ItemAlteration' && r.itemType === 'spell' && r.property === 'traits' && r.mode === 'remove'
            && typeof r.value === 'string' && Array.isArray(r.predicate) && r.predicate.includes('spellcasting:innate') ? [r.value] : []));
}

/**
 * Get all innate spells for a character
 * Aggregates from heritage, background, and feats
 */
export function getAllInnateSpellsForCharacter(character: {
    heritageId?: string;
    heritageChoice?: string;
    backgroundId?: string;
    backgroundChoice?: string;
    backgroundLoreChoice?: string;
    backgroundChoices?: Character['backgroundChoices'];
    level?: number;
    classId?: string;
    secondaryClassId?: string;
    sorcererExemplar?: string;
    variantRules?: Character['variantRules'];
    feats?: Array<{ featId: string; level?: number; choices?: string[]; choiceMap?: Record<string, string>; slotType?: CharacterFeat['slotType']; grantedBy?: string }>;
    generalStats?: { negativeHealing?: boolean };
    skills?: InnateSpellContext['skills'];
    castTraditions?: InnateSpellContext['castTraditions'];
}): InnateSpell[] {
    const innateSpells: InnateSpell[] = [];

    // Heritage innate spells
    if (character.heritageId && isInnateSpellSource(character.heritageId) &&
        meetsFeatChoiceRequirement(innateSpellRegistry.get(character.heritageId), character) &&
        !isSuppressedByFeat(innateSpellRegistry.get(character.heritageId), character)) {
        const heritageSpells = getInnateSpellsFromSource(
            character.heritageId,
            'heritage',
            character.heritageChoice,
            { level: character.level, heritageId: character.heritageId }
        ).map(spell => withoutLiftedCondition(spell, character));
        const removed = removedSpellTraits(getHeritageById(character.heritageId)?.rules);
        innateSpells.push(...(removed.length ? heritageSpells.map(spell => ({ ...spell, removedTraits: removed })) : heritageSpells));
    }

    // Background innate spells
    const background = character.backgroundId && getInnateSpellSource(character.backgroundId);
    if (background && background.type === 'background') {
        const pick = background.id === 'YGJzgmHNqw9C72Kb' ? character.backgroundLoreChoice
            : background.spellSelection ? character.backgroundChoices?.[SINGLE_SPELL_KEY] : character.backgroundChoice;
        const backgroundSpells = getInnateSpellsFromSource(
            background.id,
            'background',
            typeof pick === 'string' ? pick : undefined,
            { level: character.level, heritageId: character.heritageId }
        );
        innateSpells.push(...backgroundSpells);
    }

    // Feat innate spells
    if (character.feats?.length) {
        // Makari Lizardfolk: «The tradition of any spells or magical abilities you gain from a lizardfolk heritage or ancestry feat is divine
        // instead of its normal tradition» (text only, no rule; the heritage's own cantrip is already divine in its source)
        const divineLizardfolk = !!character.heritageId && getHeritageById(character.heritageId)?.name === 'Makari Lizardfolk';
        for (const rawFeat of activeInnateFeats(character)) {
            // Feats above the current level are ignored (builder-mode invariant); slug aliases resolve to the _id
            if (character.level !== undefined && rawFeat.level !== undefined && rawFeat.level > character.level) continue;
            const resolvedKey = resolveInnateSourceKey(rawFeat.featId);
            const feat = resolvedKey !== rawFeat.featId ? { ...rawFeat, featId: resolvedKey } : rawFeat;
            if (isInnateSpellSource(feat.featId)) {
                const ctx: InnateSpellContext = {
                    level: character.level,
                    heritageId: character.heritageId,
                    voidHealing: character.generalStats?.negativeHealing,
                    skills: character.skills,
                    castTraditions: character.castTraditions,
                    choiceMap: feat.choiceMap,
                    poolAnswer: getPoolAnswer(innateSpellRegistry.get(feat.featId), feat.choiceMap,
                        activeInnateFeats(character).filter(f => character.level === undefined || f.level === undefined || f.level <= character.level)),
                    autoTradition: innateSpellRegistry.get(feat.featId)?.traditionFromDragonblood
                        ? getDraconicExemplarTradition(character)
                        : getTraditionFromFeat(innateSpellRegistry.get(feat.featId)!,
                            activeInnateFeats(character).filter(f => character.level === undefined || f.level === undefined || f.level <= character.level)),
                };
                const definition = getFeatById(feat.featId);
                const divine = divineLizardfolk && !!definition?.traits.includes('lizardfolk');
                const repeatable = definition && isRepeatableFeat(definition);
                const boost = innateSpellRegistry.get(feat.featId)?.rankWithFeatChoice;
                const rank = boost && (character.level ?? 0) >= boost.minLevel && meetsFeatChoiceRequirement({ requiresFeatChoice: boost }, character) ? boost.rank : undefined;
                const add = (spells: InnateSpell[]) => innateSpells.push(...spells.map(spell => ({
                    ...spell,
                    ...(repeatable && spell.maxUses < 999 ? { copyKey: innateFeatSlot(rawFeat) } : {}),
                    ...(divine ? { tradition: 'divine' as const } : {}),
                    ...(rank ? { heightenedRank: rank } : {}),
                })));
                // Check if this feat has multiple spell selections (e.g., Evolved Spellhorn)
                if (hasMultipleSpellSelections(feat.featId)) {
                    // For multiple selections, use choiceMap if available
                    // choiceMap structure: { 'rank1': 'spell-id-1', 'rank2': 'spell-id-2', ... }
                    const picks = Object.fromEntries(getSpellSelections(feat.featId, character)
                        .map((selection, index) => [selection.key, getSavedSelection(feat, selection.key, index)])
                        .filter((pair): pair is [string, string] => !!pair[1]));
                    // With a choiceMap and no pick yet the fixed spells of the source still show
                    if (feat.choiceMap || Object.keys(picks).length) add(getInnateSpellsFromSource(feat.featId, 'feat', picks, ctx));
                } else {
                    // Single selection: prefer the explicit spell choice, else first choice (or the pick of the feat the source follows)
                    const follows = innateSpellRegistry.get(feat.featId)?.choiceFromFeat;
                    const followed = follows && activeInnateFeats(character).find(f => resolveInnateSourceKey(f.featId) === follows.featId);
                    const choiceValue = follows ? followed?.choiceMap?.[follows.flag] ?? followed?.choices?.[0] : feat.choiceMap?.[SINGLE_SPELL_KEY] ?? feat.choices?.[0];
                    add(getInnateSpellsFromSource(feat.featId, 'feat', choiceValue, ctx));
                }
            }
        }
    }

    return innateSpells;
}

/**
 * Apply spell filter to get matching spells from a list
 * Used by HeritageSpellModal and similar components
 */
export function filterSpellsByConfig(
    spells: Array<{ id: string; traditions: string[]; rank: number; rarity: string; traits?: string[]; isRitual?: boolean }>,
    filter?: InnateSpellFilter
): string[] {
    if (!filter) return spells.map(s => s.id);

    return spells
        .filter(spell => {
            // Filter by tradition
            if (filter.traditions && filter.traditions.length > 0) {
                if (!filter.traditions.some(t => spell.traditions.includes(t))) {
                    return false;
                }
            }

            // Filter by rank
            if (filter.rank !== undefined && spell.rank !== filter.rank) {
                return false;
            }
            if (filter.maxRank !== undefined &&
                (spell.rank < 1 || spell.rank > filter.maxRank || spell.isRitual || spell.traits?.includes('focus'))) return false;

            // Filter by rarity
            if (filter.rarity && spell.rarity !== filter.rarity) {
                return false;
            }

            // Filter by specific spell IDs
            if (filter.spellIds && filter.spellIds.length > 0) {
                if (!filter.spellIds.includes(spell.id)) {
                    return false;
                }
            }

            // Exclude specific spell IDs
            if (filter.excludeSpellIds && filter.excludeSpellIds.length > 0) {
                if (filter.excludeSpellIds.includes(spell.id)) {
                    return false;
                }
            }

            return true;
        })
        .map(s => s.id);
}
