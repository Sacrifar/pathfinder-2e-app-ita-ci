/**
 * Prerequisite Validator for Pathfinder 2e Feats
 * Parses and validates common prerequisite patterns against character data
 */

import { Character, Proficiency, AbilityName } from '../types';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { knownStances } from './fuseStance';
import { getOwnedClassFeatures } from './fighterWarriorOfLegend';
import { getSpecializationById, CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';

/** Lower-cased name of the specialization kind ("instinct", "eidolon", "single gate"...) that offers this option, '' if unknown. */
function specializationTypeNameOf(specId: string): string {
    for (const types of Object.values(CLASS_SPECIALIZATIONS_BY_NAME)) {
        const type = types.find(t => t.options.some(opt => opt.id === specId));
        if (type) return type.name.toLowerCase();
    }
    return '';
}
import { getDevotionSpellsForCharacter } from '../data/devotionSpellSources';
import { getHeritageById, getAncestryById, getFeats, getFeatById, getWeapons, getSpells, getSpellById, getArmor, type LoadedArmor } from '../data/pf2e-loader';
import { getArmorProficiencyRank } from './armorItemProficiency';
import { getDeityById } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { getOracleCurseKey } from './oracleCurseEffects';
import { calculateSpellSlots, getSpellcasterConfig } from '../data/spellSlotProgression';
import { REMASTER_ALIASES } from '../data/remasterAliases.generated';
import { getPreparableSpellIds, getPreparationSource } from './preparedSlots';
import { getMaxSlotRank } from './spellRanks';
import { getSpellBySlug, getSpellByStoredId, spellNameSlug } from './spellSlug';
import { SPELL_SLUG_ALIASES } from './spellModifications';
import { getSacredListSpellIds } from './sacredSpells';
import { archetypeRepertoire, getEffectiveRepertoire } from './esotericPolymath';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { ANIMIST_APPARITIONS, bondedSpellIds } from './animistApparitions';
import { getApparitionSlotCounts, getFeatRepertoireSpells, isAnimistClass } from './animistApparitionCasting';
import { fixKnownFeatPrerequisites } from '../data/errataSystem';
import { isTerrainLoreName } from '../data/terrainLores';
import { COMPANION_FEAT_IDS, hasCompanionFeat } from './animalCompanion';
import { COMPANION_SOURCES } from './companionIds';
import { getApocalypseMountPerks, getCompanionStepFromFeats, hasMegafaunaCompanionSource, hasTrainedAnimalSource, isCompanionTemplateAvailable } from './companionStage';
import { getAdditionalFeatOffer } from '../data/archetypeAdditionalFeats';
import { isAnimalCompanionPet } from './petStats';
import { getAnimalCompanionById } from '../data/pets';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { hasDeceptiveTactics } from './commanderSimpleFeats';
import { hasConstructCompanion } from './inventorConstruct';
import { getBeastLordCompanions } from './beastLord';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import { hasAvengerRacket } from './rogueAvenger';
import { isVindicator } from './rangerHuntersEdge';
import { getActions, getClassById } from '../data';
import { getGrantedFeatIdsForLevel } from '../data/classGrantedFeats';
import { checkDruidOrderPrereq } from './druidOrderSystem';
import { getCustomFeatById, getCustomSpecialById, getUnmetCustomRequirements, describeCustomRequirement, isCustomId } from './customPack';
import { buildSheetFacts, evaluateSheetPredicate, getClassFeatureRules } from './activeRules';
import { automaticOfferSources, isOwnClassDedication, OWN_CLASS_DEDICATION_PREREQ } from './featAvailability';
import { dedicationRequirement, isMonkFormLock, type LeadingCondition } from './dedicationRequirements';
import { getSpellBaseProficiency, getSpellSources, type SpellSourceStats } from './spellSources';
import { secondaryClassModalView } from './secondaryClassView';
import { getSorcererBloodlineFocusSpells } from './sorcererBloodlineSpells';
import { getDedicationBloodlineKey, qualifyingBloodlineTradition } from './bloodlineSkills';
import { classFeatSlotOf, classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { getDedicationEidolon } from './summonerDedication';
import { getRageInstinct } from './barbarianRage';
import { hasInitiateBenefit } from './thaumaturgeImplement';
import { getSorcererBloodline } from './sorcererBloodline';
import { getWitchPatronOf } from './witchSpells';
import { WITCH_PATRONS } from './witchPatron';
import { HELLKNIGHT_ORDER_WEAPONS } from '../data/hellknightOrders';

export interface PrereqResult {
    met: boolean;
    reasons: string[];
    /** The feat's own wording of each blocking prerequisite that is not met (for display: `reasons` are English sentences). */
    unmet?: string[];
    /** The feat's level when the character's level is below it (a blocking reason that is not part of `unmet`, shown on its own). */
    levelRequired?: number;
    /** Non-blocking requirements shown to the player, including narrative ones. */
    warnings?: string[];
    /** Subset of warnings the parser checked and found unmet, but the picker allows. */
    checkedWarnings?: string[];
}

interface LoadedFeatLike {
    id?: string;
    name?: string;
    category?: string;
    prerequisites: string[];
    level: number;
    traits?: string[];
}

/** Class archetype Dedication (traits archetype + class + dedication): its prerequisites are shown, never blocking (D3, 2026-11-08). */
function isClassArchetypeDedicationLike(feat: LoadedFeatLike): boolean {
    const traits = (feat.traits ?? []).map(t => t.toLowerCase());
    return traits.includes('archetype') && traits.includes('class') && traits.includes('dedication');
}

// Proficiency levels in order
const PROFICIENCY_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

// Minimum level required for each proficiency (reserved for advanced validation)
// const PROFICIENCY_MIN_LEVEL: Record<Proficiency, number> = {
//     'untrained': 1,
//     'trained': 1,
//     'expert': 1,
//     'master': 7,
//     'legendary': 15,
// };

// Skill name mappings (for fuzzy matching)
const SKILL_ALIASES: Record<string, string> = {
    'acrobatics': 'acrobatics',
    'arcana': 'arcana',
    'athletics': 'athletics',
    'crafting': 'crafting',
    'deception': 'deception',
    'diplomacy': 'diplomacy',
    'intimidation': 'intimidation',
    'lore': 'lore',
    'medicine': 'medicine',
    'nature': 'nature',
    'occultism': 'occultism',
    'performance': 'performance',
    'religion': 'religion',
    'society': 'society',
    'stealth': 'stealth',
    'survival': 'survival',
    'thievery': 'thievery',
};

/** "Lore", "any Lore", "a Lore skill", "any Lore skill", "at least one Lore": a generic Lore requirement (any named Lore qualifies) */
const ANY_LORE_PATTERN = /^(?:(?:any|an?|at least one|one)\s+)?lore(?:\s+skills?)?$/;

/**
 * "Lore about a specific terrain", "terrain Lore", "Lore skill associated with that terrain": a Lore of any terrain
 * (Efficient Explorer, Ambush Tactics). The Scout background, Additional Lore and the like store it as "<Terrain> Lore".
 */
const TERRAIN_LORE_PATTERN = /^(?:(?:an?|any|one)\s+)?(?:terrain\s+lore(?:\s+skill)?|lore(?:\s+skill)?\s+(?:about|in|of|on|related to|associated with|for)\s+(?:an?\s+|one\s+|that\s+|the\s+|this\s+)?(?:specific\s+|particular\s+|single\s+)?terrain)$/;

/** A Lore skill on the character sheet: "Cooking Lore", "Lore: Cooking", "Lore (Cooking)" */
function isNamedLoreSkill(name: string): boolean {
    const n = name.trim().toLowerCase();
    return /\blore$/.test(n) || /^lore\s*[:(]/.test(n);
}

// Ability name mappings
const ABILITY_ALIASES: Record<string, AbilityName> = {
    'strength': 'str',
    'str': 'str',
    'dexterity': 'dex',
    'dex': 'dex',
    'constitution': 'con',
    'con': 'con',
    'intelligence': 'int',
    'int': 'int',
    'wisdom': 'wis',
    'wis': 'wis',
    'charisma': 'cha',
    'cha': 'cha',
};

// Skills that can be substituted with Performance via Versatile Performance feat
const VERSATILE_PERFORMANCE_SKILLS = ['deception', 'diplomacy', 'intimidation'];

let rawIdToSlug: Map<string, string> | null = null;

function getRawIdToSlug(): Map<string, string> {
    if (!rawIdToSlug) {
        const map = new Map<string, string>();
        for (const f of getFeats()) {
            if (f.rawId) map.set(f.rawId, f.id);
        }
        rawIdToSlug = map;
    }
    return rawIdToSlug;
}

/** Feats can be stored by slug or by Foundry rawId; return the slug form (lowercase). */
export function featIdToSlug(featId: string): string {
    return (getRawIdToSlug().get(featId) || featId).toLowerCase();
}

let prereqIndexesWarm = false;

/**
 * Builds the lazy, character-independent indexes of this module (raw id -> slug, feat names, weapon slugs) ahead of time,
 * so the first prerequisite evaluation of the feat picker does not pay for them (~450 ms on the first opening, B271).
 * Idempotent and without effect on the verdicts: it only fills caches that checkPrerequisites would fill on first use.
 */
export function warmPrereqIndexes(): void {
    if (prereqIndexesWarm) return;
    prereqIndexesWarm = true;
    getRawIdToSlug();
    getFeatsByPrereqName();
    weaponsBySlug();
    getActions();
}

/** Runs warmPrereqIndexes once the browser is idle (requestIdleCallback, or a short timeout where it does not exist). Returns the cancel function. */
export function scheduleWarmPrereqIndexes(): () => void {
    const g = globalThis as typeof globalThis & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (handle: number) => void };
    if (typeof g.requestIdleCallback === 'function') {
        const handle = g.requestIdleCallback(warmPrereqIndexes);
        return () => g.cancelIdleCallback?.(handle);
    }
    const timer = setTimeout(warmPrereqIndexes, 300);
    return () => clearTimeout(timer);
}

/** Test hook: forget the lazy indexes so the next use (or warm-up) rebuilds them. */
export function resetPrereqIndexes(): void {
    rawIdToSlug = null;
    featsByPrereqName = null;
    weaponSlugIndex = undefined;
    prereqIndexesWarm = false;
}

const slugFeatIdsCache = new WeakMap<Character, Character>();

/** Return a character whose feat entries all use slug ids, so name-based checks match both forms. */
export function withSlugFeatIds(character: Character): Character {
    if (!character.feats?.length) return character;
    // Memoized per character object: a picker checks hundreds of feats against the same character
    const cached = slugFeatIdsCache.get(character);
    if (cached) return cached;
    const result = buildSlugFeatIds(character);
    slugFeatIdsCache.set(character, result);
    return result;
}

function buildSlugFeatIds(character: Character): Character {
    return {
        ...character,
        // feats-grezzo: copia con gli id in slug, stessa lista completa (il filtro dei talenti inattivi lo applicano i lettori che la usano)
        feats: character.feats.map(f => {
            const slug = featIdToSlug(f.featId);
            return slug === f.featId ? f : { ...f, featId: slug };
        }),
    };
}

/**
 * Check if a character has the Versatile Performance feat
 * This feat allows using Performance instead of Diplomacy/Intimidation/Deception
 * for certain actions and prerequisites
 */
export function hasVersatilePerformance(character: Character): boolean {
    // getEffectiveFeats, non getActiveFeats: è un EFFETTO (Performance al posto di Diplomazia/Intimidazione/Inganno), non un prerequisito;
    // sotto il livello del talento (invariante del builder) la voce resta ma non dà nulla
    return getEffectiveFeats(character).some(feat =>
        featIdToSlug(feat.featId).includes('versatile-performance')
    );
}

/**
 * Dual Class: the character seen with the second class as its class (secondaryClassModalView), slug feat ids, memoized per
 * character object like the other prerequisite caches (a picker checks hundreds of feats against the same character).
 * `null` without an active second class.
 */
const secondClassViewCache = new WeakMap<Character, Character | null>();
function secondClassPrereqView(character: Character): Character | null {
    let view = secondClassViewCache.get(character);
    if (view === undefined) {
        const projection = secondaryClassModalView(character);
        view = projection ? withSlugFeatIds(projection) : null;
        secondClassViewCache.set(character, view);
    }
    return view;
}

/**
 * Snarecrafter (Player Core 2): "If you are a ranger, you can use Survival instead of Crafting for all prerequisites and functions of
 * feats from this archetype". The character as those prerequisites see it: Crafting at the better of the two ranks.
 */
function survivalAsCrafting(character: Character): Character {
    const survival = character.skills.find(s => s.name.toLowerCase() === 'survival')?.proficiency ?? 'untrained';
    return {
        ...character,
        skills: character.skills.map(s => s.name.toLowerCase() === 'crafting' && PROFICIENCY_ORDER.indexOf(survival) > PROFICIENCY_ORDER.indexOf(s.proficiency)
            ? { ...s, proficiency: survival } : s),
    };
}

const isSnarecrafterFeat = (feat: LoadedFeatLike): boolean =>
    feat.id === 'snarecrafter-dedication' || feat.prerequisites.some(p => p.toLowerCase() === 'snarecrafter dedication');

// Changes to the action, its check or its outcomes. Merely granting another
// action that includes an ordinary Feint (One-On-One) does not qualify.
const DECEPTIVE_TACTICS_FEATS = new Set([
    'confabulator', '6Z4e3B9vePYpibcy', 'lengthy-diversion', 'HEBXaS656MZTiWFu',
    'fleeing-diversion', 'Z7M3ImHWqUyGu6cN', 'tumbling-diversion', '7QNc7FnfT7GZa5w3',
    'overextending-feint', '9CaaU5szcf3mtJXD', 'goading-feint', 'hXYnwpi95E77qfAu',
    "devrin's-dazzling-diversion", 'woQhda2ZoO1GMYNz', 'grovel', 'gS9FYlD0Vt8yyZkP',
    'pistol-twirl', 'A2EBy2L4acrehiAA', 'pistol-phenom-dedication', 'PFMsj4LtdAIuGn4R',
    'showstopper', 'UZpBsHE57rmS0x6S', 'stumbling-feint', 'kYA6LkDw4AzKI156',
    'stumbling-stance', '7FRYyKXDKjGoANYj', 'twisting-petal-stance', 'VN6Cws7BBta81AQ9',
]);

function withWarfareLore(character: Character): Character {
    if (!hasDeceptiveTactics(character)) return character;
    const lore = character.skills.find(s => s.name.toLowerCase() === 'warfare lore');
    if (!lore || lore.proficiency === 'untrained') return character;
    const skills = [...character.skills];
    const index = skills.findIndex(s => s.name.toLowerCase() === 'deception');
    if (index < 0) skills.push({ ...lore, name: 'Deception' });
    else if (PROFICIENCY_ORDER.indexOf(skills[index].proficiency) < PROFICIENCY_ORDER.indexOf(lore.proficiency)) {
        skills[index] = { ...skills[index], proficiency: lore.proficiency };
    }
    return { ...character, skills };
}

/** Versatile Performance applies only to skill feat prerequisites, including nested alternatives. */
function withPerformance(character: Character): Character {
    const performance = character.skills?.find(s => s.name.toLowerCase() === 'performance');
    if (!performance || performance.proficiency === 'untrained' || !hasVersatilePerformance(character)) return character;
    const skills = [...character.skills];
    for (const name of VERSATILE_PERFORMANCE_SKILLS) {
        const index = skills.findIndex(s => s.name.toLowerCase() === name);
        if (index < 0) skills.push({ ...performance, name });
        else if (PROFICIENCY_ORDER.indexOf(skills[index].proficiency) < PROFICIENCY_ORDER.indexOf(performance.proficiency)) {
            skills[index] = { ...skills[index], proficiency: performance.proficiency };
        }
    }
    return { ...character, skills };
}

/** What a Custom Pack requirement asks before its Dedication: "Double Slice or ...", "level 4 and ...", "Strength or Dexterity 14, ...". */
function checkLeadingCondition({ text, kind }: LeadingCondition, character: Character): SinglePrereqResult {
    if (kind === 'feat') return { met: getUnmetCustomRequirements(character, [{ type: 'feat', featName: text }], id => getFeatById(id)?.name).length === 0 };
    const lower = text.toLowerCase();
    if (kind === 'text') return parseAndCheckPrereq(text, character);
    const number = /\+?\d+/.exec(lower)![0];
    if (lower.includes('level')) return { met: character.level >= Number(number) };
    // The score is written once for all the abilities listed before it
    const abilities = lower.split(number)[0].split(/[\s,]+/).filter(word => word in ABILITY_ALIASES);
    const met = (ability: string) => parseAndCheckPrereq(`${ability} ${number}`, character).met;
    return { met: / and /.test(lower) ? abilities.every(met) : abilities.some(met) };
}

/**
 * Check if a character meets the prerequisites for a feat
 */
export function checkPrerequisites(feat: LoadedFeatLike, rawCharacter: Character, slotClassId?: string | null, grantTraits?: readonly string[]): PrereqResult {
    const character = withSlugFeatIds(rawCharacter);
    const unmetReasons: string[] = [];
    const unmetPrereqs: string[] = [];
    const warnings: string[] = [];
    const checkedWarnings: string[] = [];
    const nonBlockingPrereqs = isClassArchetypeDedicationLike(feat);

    // Check level requirement
    const levelRequired = character.level < feat.level ? feat.level : undefined;
    if (levelRequired !== undefined) {
        unmetReasons.push(`Requires level ${feat.level}`);
    }

    // Player Core 2: a multiclass Dedication of the character's own class cannot be taken (blocking, unlike the other Dedication prerequisites)
    if (isOwnClassDedication(character, feat)) {
        unmetReasons.push(OWN_CLASS_DEDICATION_PREREQ);
        unmetPrereqs.push(OWN_CLASS_DEDICATION_PREREQ);
    }

    // Custom Pack feats/specials: structured requirements (feat / proficiency / ability); free-text ones only warn
    const customDef0 = feat.id && isCustomId(feat.id) ? (getCustomFeatById(feat.id) ?? getCustomSpecialById(feat.id)) : undefined;
    const customDef = customDef0;
    if (customDef) {
        const reqs = 'requirements' in customDef ? customDef.requirements : [];
        const unverified = new Set<(typeof reqs)[number]>();
        const unmet = reqs.filter(r => {
            if (r.type !== 'feat' || !/\bdedication\W*$/i.test(r.featName)) {
                return getUnmetCustomRequirements(character, [r], id => getFeatById(id)?.name).length > 0;
            }
            // A pack can put a list of alternatives in one feat requirement.
            // Resolve actual names, since a custom id survives a rename.
            const owned = new Set(getActiveFeats(character).map(f => getFeatById(f.featId)?.name.toLowerCase()));
            // Without its Dedication an archetype feat is suspended (getFeatsWithMissingDedication): an alternative before it is not enough.
            const suspended = !!feat.traits?.some(t => t.toLowerCase() === 'archetype') && !/ dedication$/i.test(customDef.name);
            const meets = (condition: LeadingCondition) => {
                const result = checkLeadingCondition(condition, character);
                if (result.warnings?.length) unverified.add(r);
                return result.met;
            };
            return !dedicationRequirement(r.featName).some(({ names, before }) => {
                const has = names.some(name => owned.has(name.toLowerCase()));
                return (has || !suspended) && before.reduceRight((met, condition) => condition.or
                    ? met || meets(condition) : met && meets(condition), has);
            });
        });
        for (const r of unmet) { const text = describeCustomRequirement(r); unmetReasons.push(text); unmetPrereqs.push(text); }
        for (const r of reqs) if (r.type === 'special' || (unverified.has(r) && !unmet.includes(r))) warnings.push(describeCustomRequirement(r));
        return {
            met: unmetReasons.length === 0,
            reasons: unmetReasons,
            ...(levelRequired !== undefined ? { levelRequired } : {}),
            ...(unmetPrereqs.length > 0 ? { unmet: unmetPrereqs } : {}),
            ...(warnings.length > 0 ? { warnings } : {}),
        };
    }

    // The Ranger may be the first or the Dual Class second class (classFeatSlotOf answers on a class view too)
    const ranger = isSnarecrafterFeat(feat) && !!classFeatSlotOf(rawCharacter, 'Ranger');
    // Seasoned Command has only the skill category. Archetype skill feats can have only the trait.
    const skillFeat = feat.category === 'skill' || (feat.traits?.includes('skill') ?? !feat.id);
    const deceptive = feat.id && DECEPTIVE_TACTICS_FEATS.has(feat.id);
    const seenBy = (c: Character) => {
        const view = ranger ? survivalAsCrafting(c) : skillFeat ? withPerformance(c) : c;
        return deceptive ? withWarfareLore(view) : view;
    };
    const primary = seenBy(character);

    // A class archetype's additional list supplies the entry dedication, not the rest of the chain.
    // Check the original folder, never a partial match or a custom homonym.
    const original = feat.id && !isCustomId(feat.id) && feat.prerequisites.some(p => / dedication$/i.test(p)) ? getFeatById(feat.id) : undefined;
    const offer = original?.archetypeFolder && getAdditionalFeatOffer(original.name, [...automaticOfferSources(character)]);
    for (const prereq of mergeSplitHeritagePrereqs(fixKnownFeatPrerequisites(feat.id, feat.prerequisites))) {
        // Know-It-All (AoN 4607): only the Thaumaturge route waives the muse.
        // A Bard slot or Bard Dedication grant still checks it on a mixed build.
        if (prereq === 'enigma muse' && feat.id && featIdMatches(feat.id, 'know-it-all')
            && slotClassId !== getClassIdByName('Bard') && !grantTraits?.includes('bard')
            && (hasClassFeatureOf(rawCharacter, 'Thaumaturge') || characterHasEffectiveFeatId(rawCharacter, 'thaumaturge-dedication'))) continue;
        if (prereq === 'Wizard Dedication' && original?.id === 'basic-wizard-spellcasting'
            && characterHasEffectiveFeatId(character, 'spellshot-dedication')) continue;
        if (offer && character.level >= offer.level && prereq.toLowerCase() === original?.archetypeFolder?.replace(/-/g, ' ') + ' dedication') continue;
        if (prereq === 'Wrestler Dedication' && isMonkFormLock(feat.id, rawCharacter, slotClassId)) continue;
        let result = parseAndCheckPrereq(prereq, primary, feat.id, grantTraits);
        // Dual Class (Gamemastery Guide p. 193): the character has the class features of BOTH classes. A prerequisite the first class
        // does not meet (a muse, an order, an instinct) or only warns about (a class feature it does not have: non-blocking) is checked
        // again on the character seen with the second class as its class: met by either, it is met, without the warning. Only a
        // clean pass counts: a "cannot verify" warning from the second class never overturns a checked "no" of the first (a fury
        // Barbarian + Fighter is not a "dragon instinct" just because the Fighter view has no specialization to compare)
        if (!result.met || result.warnings?.length) {
            const second = secondClassPrereqView(rawCharacter);
            if (second) {
                const bySecond = parseAndCheckPrereq(prereq, seenBy(second), feat.id, grantTraits);
                if (bySecond.met && !bySecond.warnings?.length) result = bySecond;
            }
        }
        if (!result.met) {
            // Anyone may take a class archetype Dedication (Pathbuilder does too): the prerequisite is only displayed
            const nimbleRoll = feat.id && featIdToSlug(feat.id) === 'nimble-strike' && prereq.trim().toLowerCase() === 'nimble roll';
            if (nonBlockingPrereqs || nimbleRoll) {
                warnings.push(prereq);
                checkedWarnings.push(prereq);
            }
            else { unmetReasons.push(result.reason || prereq); unmetPrereqs.push(prereq); }
        }
        // The parser works on lowercase text: show the feat's own wording when the whole prerequisite is the warning
        if (result.warnings) warnings.push(...result.warnings.map(w => (w === prereq.toLowerCase() ? prereq : w)));
    }

    return {
        met: unmetReasons.length === 0,
        reasons: unmetReasons,
        ...(levelRequired !== undefined ? { levelRequired } : {}),
        ...(unmetPrereqs.length > 0 ? { unmet: unmetPrereqs } : {}),
        ...(warnings.length > 0 ? { warnings } : {}),
        ...(checkedWarnings.length > 0 ? { checkedWarnings } : {}),
    };
}

interface SinglePrereqResult {
    met: boolean;
    reason?: string;
    warnings?: string[];
}

/**
 * Prerequisites about the character's story or situation ("you died", "evil alignment", "worships Milani",
 * "attended the University of Lepidstadt") that the sheet has no data for: they warn instead of blocking.
 */
const NARRATIVE_PREREQ = /^(?:you|your)\b|\balignment\b|\bworship|\bbackground\b|\battended\b|\bearned the trust\b|\bwere (?:killed|mummified|animated)\b|\bcursed\b|\bgm['’]s discretion\b|\bwilling to augment\b|\blanguages?\b|\bcompleted ritual\b|\bcrafted a soul cage\b|\bliving creature\b|\bhave slain\b|\bfrom kyonin\b|\bsecond mark\b|\breturned as\b|\bbonded with you\b|\bsphinx\b|\bosiriani\b|\balready wielding\b|,\s*or\s+you['’]?ve\s+trained\s+with\b/;

export function isNarrativePrerequisite(prereq: string): boolean {
    return NARRATIVE_PREREQ.test(prereq.trim().toLowerCase());
}

let featsByPrereqName: Map<string, { id: string; name: string }> | null = null;

function getFeatsByPrereqName(): Map<string, { id: string; name: string }> {
    if (!featsByPrereqName) {
        const map = new Map<string, { id: string; name: string }>();
        for (const f of getFeats()) {
            const entry = { id: f.id, name: f.name };
            for (const key of [f.name.toLowerCase(), f.id.toLowerCase()]) if (!map.has(key)) map.set(key, entry);
        }
        featsByPrereqName = map;
    }
    return featsByPrereqName;
}

/** Feat referred to by a prerequisite string that is just its name ("werecreature dedication"); matches name or slug. */
export function findFeatByPrereqName(prereq: string): { id: string; name: string } | undefined {
    const index = getFeatsByPrereqName();
    const text = prereq.trim().toLowerCase().replace(/^feat:/, '').trim();
    const feat = index.get(text) ?? index.get(text.replace(/\s+/g, '-'));
    if (feat) return feat;
    // Class actions named as prerequisites ("Extract Element"): granted by class data, so they keep blocking until granted
    const action = getActions().find(a => a.name.toLowerCase() === text);
    return action ? { id: action.name.toLowerCase().replace(/\s+/g, '-'), name: action.name } : undefined;
}

// A picker checks hundreds of feats against ONE character: what only depends on the character (class grants,
// devotion spells) is computed once per character object (characters are immutable) instead of once per feat.
const classGrantCache = new WeakMap<Character, Map<string, boolean>>();
const devotionSpellsCache = new WeakMap<Character, string[]>();

const grantItemRulesCache = new WeakMap<Character, ReturnType<typeof getClassFeatureRules>>();
const sheetFactsCache = new WeakMap<Character, ReturnType<typeof buildSheetFacts>>();

function cachedGrantItemRules(character: Character) {
    let rules = grantItemRulesCache.get(character);
    if (!rules) {
        rules = getClassFeatureRules(character, ['GrantItem']);
        grantItemRulesCache.set(character, rules);
    }
    return rules;
}

function cachedSheetFacts(character: Character) {
    let facts = sheetFactsCache.get(character);
    if (!facts) {
        facts = buildSheetFacts(character);
        sheetFactsCache.set(character, facts);
    }
    return facts;
}

const spellSourcesCache = new WeakMap<Character, SpellSourceStats[]>();

/** SR8b: the spell sources of the character (spellSources.ts), cached per character object like the other derived facts. */
function cachedSpellSources(character: Character): SpellSourceStats[] {
    let sources = spellSourcesCache.get(character);
    if (!sources) {
        sources = getSpellSources(character);
        spellSourcesCache.set(character, sources);
    }
    return sources;
}

function cachedDevotionSpells(character: Character): string[] {
    let spells = devotionSpellsCache.get(character);
    if (!spells) {
        spells = getDevotionSpellsForCharacter(character);
        devotionSpellsCache.set(character, spells);
    }
    return spells;
}

/** Class grants may live in class data instead of character.feats. Do not persist synthetic feats. */
function hasClassGrantedPrerequisite(slug: string, character: Character): boolean {
    let bySlug = classGrantCache.get(character);
    if (!bySlug) {
        bySlug = new Map();
        classGrantCache.set(character, bySlug);
    }
    let granted = bySlug.get(slug);
    if (granted === undefined) {
        granted = computeClassGrantedPrerequisite(slug, character);
        bySlug.set(slug, granted);
    }
    return granted;
}

function computeClassGrantedPrerequisite(slug: string, character: Character): boolean {
    const specializations = Array.isArray(character.classSpecializationId) ? character.classSpecializationId : [character.classSpecializationId];
    if (specializations.some(id => id && getGrantedFeatIdsForLevel(character.classId, id, character.level)
        .some(featId => featIdToSlug(featId) === slug))) return true;

    // The class feature itself ("reflow elements"), or a class item that grants a feat directly rather than through GrantItem rules.
    if (getOwnedClassFeatures(character, getClassById(character.classId)?.classFeatures ?? []).some(feature => {
        const featureSlug = feature.name.toLowerCase().replace(/\s+/g, '-');
        return feature.level <= character.level && (featureSlug === slug || getFeatById(featureSlug)?.id === slug);
    })) return true;

    return cachedGrantItemRules(character).some(({ rule }) => {
        if (typeof rule.uuid !== 'string') return false;
        const reference = /^Compendium\.pf2e\.(actionspf2e|feats-srd)\.Item\.(.+)$/.exec(rule.uuid);
        if (!reference) return false; // Choice-dependent grants belong to their saved feat entries.
        const [, pack, id] = reference;
        const granted = pack === 'feats-srd' ? getFeatById(id) || getFeatById(id.toLowerCase().replace(/\s+/g, '-'))
            : getActions().find(action => action.id === id || action.name === id);
        const grantedSlug = granted?.name.toLowerCase().replace(/\s+/g, '-');
        return grantedSlug === slug && evaluateSheetPredicate(rule.predicate, cachedSheetFacts(character)) === 'pass';
    });
}

/** Class features named in prerequisites, with the classes that have them (class or archetype Dedication). */
const CLASS_FEATURE_PREREQS_MAP: Record<string, string[]> = {
    'rage': ['barbarian'],
    'sneak attack': ['rogue'],
    'spellcasting': ['wizard', 'cleric', 'druid', 'bard', 'sorcerer', 'witch', 'magus', 'oracle', 'psychic', 'summoner', 'animist', 'necromancer'],
    'divine ally': ['champion'],
    'wild shape': ['druid'],
    'flurry of blows': ['monk'],
    'hunting prey': ['ranger'],
    'panache': ['swashbuckler'],
};
const CLASS_FEATURE_PREREQS = new Set(Object.keys(CLASS_FEATURE_PREREQS_MAP));

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

/** A card can outlive its source or be filled in later. Use effective grants at the slot's level. */
function hasAnimalCompanion(character: Character, mature = false): boolean {
    const fromClass = COMPANION_SOURCES.some(source => hasCompanionFeat(character, source))
        || hasClassGrantedPrerequisite('animal-companion', character);
    const ordinary = fromClass || getApocalypseMountPerks(character, undefined).apocalypseMount
        || characterHasEffectiveFeatId(character, 'beastmaster-dedication', 'cavalier-dedication', 'drake-rider-dedication',
            'unicorn-rider-dedication', 'spirit-companion', 'demon-hunting-companion')
        // Undead Master's version grants an undead companion instead (Book of the Dead p. 41).
        || (characterHasEffectiveFeatId(character, 'additional-companion')
            && !characterHasEffectiveFeatId(character, 'undead-master-dedication'));
    const megafauna = hasMegafaunaCompanionSource(character);
    const trained = hasTrainedAnimalSource(character);
    if (!mature) return ordinary || megafauna || trained;

    const animals = (character.pets ?? []).filter(isAnimalCompanionPet);
    if (!animals.length) {
        return (ordinary && getCompanionStepFromFeats(character) !== 'young')
            || (megafauna && getCompanionStepFromFeats(character, { megafauna: true }) !== 'young')
            || (trained && getCompanionStepFromFeats(character, { trainedAnimal: true }) !== 'young');
    }
    if (fromClass && getCompanionStepFromFeats(character) !== 'young') return true;
    return animals.some(({ data }) => {
        const source = data.megafauna ? megafauna : data.trainedAnimal ? trained : ordinary;
        if (!source) return false;
        const template = getAnimalCompanionById(data.companionType);
        return template && !template.fixedRanks && isCompanionTemplateAvailable(character, template)
            && getCompanionStepFromFeats(character, data) !== 'young';
    });
}

/** Animal, construct or similar class/feat companions (not familiars, pets or eidolons). */
export function hasAnyCompanion(character: Character): boolean {
    return COMPANION_SOURCES.some(source => hasCompanionFeat(character, source))
        || hasConstructCompanion(character)
        || getBeastLordCompanions(character).length > 0
        || (character.pets ?? []).some(pet => pet.type === 'animal-companion');
}

/** Met by any option; not met only when every option is checked and fails, otherwise it warns. */
function anyOfPrereqs(options: string[], whole: string, character: Character): SinglePrereqResult {
    const results = options.map(option => parseAndCheckPrereq(option, character));
    if (results.some(r => r.met && !r.warnings?.length)) return { met: true };
    return results.some(r => r.met) ? { met: true, warnings: [whole] } : { met: false, reason: `Requires ${whole}` };
}

/** All parts needed: not met as soon as one is checked and fails, a warning when one cannot be checked. */
function allOfPrereqs(parts: string[], whole: string, character: Character): SinglePrereqResult {
    const results = parts.map(part => parseAndCheckPrereq(part, character));
    if (results.some(r => !r.met)) return { met: false, reason: `Requires ${whole}` };
    return results.some(r => r.warnings?.length) ? { met: true, warnings: [whole] } : { met: true };
}

/**
 * "A or B" where the two sides are not the same kind of thing, so no single pattern below reads the whole sentence:
 * "powerful fist or expert in unarmed attacks", "charisma +2 or ability to cast spells from spell slots",
 * "legendary in thievery or master in arcana, ...", "animal instinct or untamed order",
 * "armor, construct, or weapon innovation" (the kind is written once).
 */
function checkAlternativesPrereq(prereq: string, character: Character): SinglePrereqResult | null {
    const text = prereq.trim().replace(/\.$/, '');

    const mixed = /^(.+?)\s+or\s+((?:(?:untrained|trained|expert|master|legendary)\s+(?:in|at|with)|ability to cast|able to cast)\s.+)$/.exec(text);
    if (mixed && !/^(?:ability|able)\b/.test(mixed[1])) return anyOfPrereqs([mixed[1], mixed[2]], text, character);

    const options = text.split(/\s*,\s*(?:or\s+)?|\s+or\s+/).map(o => o.trim()).filter(Boolean);
    if (options.length < 2) return null;
    // A trailing threshold also covers bare attributes to its left (Str, Dex, or Con +2).
    // Keep explicit thresholds and let the usual three-way check handle mixed alternatives.
    if (/\bor\b/.test(text) && options.some(o => {
        const match = /^([a-z]+)\s+\+?\d+$/.exec(o);
        return match && Object.prototype.hasOwnProperty.call(ABILITY_ALIASES, match[1]);
    })) {
        let threshold = '';
        for (let i = options.length - 1; i >= 0; i--) {
            const [name, value] = options[i].split(/\s+/);
            if (!Object.prototype.hasOwnProperty.call(ABILITY_ALIASES, name)) threshold = '';
            else if (value) threshold = /^\+?\d+$/.test(value) ? value : '';
            else if (threshold) options[i] += ' ' + threshold;
        }
        return anyOfPrereqs(options, text, character);
    }
    // Two class choices of two classes: only a checked "yes" counts (a character without that class does not "maybe" have an instinct)
    if (options.every(option => /\s(?:instinct|order)$/.test(option))) {
        const result = anyOfPrereqs(options, text, character);
        return result.warnings ? { met: false, reason: `Requires ${text}` } : result;
    }

    const kind = /\s(mystery|innovation)$/.exec(text)?.[1];
    return kind ? anyOfPrereqs(options.map(option => option.endsWith(` ${kind}`) ? option : `${option} ${kind}`), text, character) : null;
}

/** Skill of each magical tradition, and the skills used to Decipher Writing (Player Core, "Decipher Writing") */
const TRADITION_SKILLS: Record<string, string> = { arcane: 'arcana', divine: 'religion', occult: 'occultism', primal: 'nature' };
const DECIPHER_WRITING_SKILLS = ['arcana', 'occultism', 'religion', 'society'];

/** What was picked on an owned feat, as slugs; undefined without the feat. */
function pickedOn(character: Character, featSlug: string): string[] | undefined {
    return pickedOnCopies(character, featSlug)[0];
}

/** The picks of every copy of a repeatable feat */
function pickedOnCopies(character: Character, featSlug: string): string[][] {
    return getActiveFeats(character)
        .filter(f => featIdToSlug(f.featId) === featSlug)
        .map(f => [...Object.values(f.choiceMap ?? {}), ...(f.choices ?? [])].map(v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-')));
}

/**
 * Tradition of the patron (Witch, main or second class, or Witch Dedication): null with a witch whose patron is not picked,
 * undefined without a patron at all.
 */
function patronTradition(character: Character): string | null | undefined {
    const witch = classViewOf(character, 'Witch');
    if (witch) return getWitchPatronOf(witch)?.tradition ?? null;
    const picked = pickedOn(character, 'witch-dedication');
    // By id (what the choice saves) or by name, as getWitchDedicationPatronSkill does
    return picked && (Object.values(WITCH_PATRONS).find(p => picked.includes(p.id) || picked.includes(p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')))?.tradition ?? null);
}

/** Same for the eidolon (Summoner or Summoner Dedication). */
function eidolonTradition(character: Character): string | null | undefined {
    const summoner = classViewOf(character, 'Summoner');
    if (summoner) return (summoner.classSpecializationId && summoner.spellcasting?.tradition) || null;
    // The type picked on the Dedication gives the tradition (the dragon: the one picked with it); null until then
    const dedication = getDedicationEidolon(character);
    return dedication && (dedication.tradition ?? null);
}

/** Proficiency requirements written as a sentence, which the "<rank> in <list of names>" patterns cannot read. */
function checkProficiencySentencePrereq(prereq: string, character: Character): SinglePrereqResult | null {
    const text = prereq.trim().replace(/\.$/, '');
    const rank = '(trained|expert|master|legendary)';
    const idx = (p: string | undefined) => PROFICIENCY_ORDER.indexOf((p ?? 'untrained') as Proficiency);
    const skillIdx = (name: string) => idx(character.skills?.find(s => s.name.toLowerCase() === name)?.proficiency);
    const answer = (ok: boolean): SinglePrereqResult => ok ? { met: true } : { met: false, reason: `Requires ${text}` };

    // These articles introduce properties of a choice, never the name of the choice.
    if (text === 'an instinct that allows you to change your additional damage from rage to a different damage type') {
        const chosen = getRageInstinct(character, 'choice');
        if (!chosen && hasClassFeatureOf(character, 'Barbarian')) return { met: true, warnings: [prereq] };
        return answer(!!chosen && ['dragon', 'elemental', 'spirit', 'decay'].includes(chosen));
    }
    if (text === 'an implement that grants a reaction') {
        return answer(['amulet', 'bell', 'weapon', 'shield'].some(id => hasInitiateBenefit(character, id)));
    }
    if (text === 'a bloodline based on a specific type of creature' || text === 'a bloodline that corresponds with a creature trait') {
        const dedication = getEffectiveFeats(character).find(f => featIdToSlug(f.featId) === 'sorcerer-dedication');
        const line = getSorcererBloodline(classViewOf(character, 'Sorcerer') ?? character)
            ?? (dedication && getDedicationBloodlineKey(dedication));
        if (!line || line === 'imperial' || line === 'harrow') return answer(false);
        // Entreat leaves the match to the GM. Shadow can come from a velstrac or a planar journey.
        if (text.endsWith('creature trait') || line === 'shadow') return { met: true, warnings: [prereq] };
        return answer(true);
    }

    // Powerful Fist: the Monk's class feature, also given by the Monk Dedication (Player Core 2)
    if (text === 'powerful fist') {
        return answer(hasClassFeatureOf(character, 'Monk') || getActiveFeats(character).some(f => featIdToSlug(f.featId) === 'monk-dedication'));
    }

    // Barbarian Dedication (Player Core 2): "Choose an instinct... You have that instinct for all purposes", whatever the class option is
    const instinct = /^([a-z]+) instinct$/.exec(text);
    const chosenInstinct = instinct ? getRageInstinct(character, 'choice') : null;
    if (instinct && chosenInstinct) return answer(chosenInstinct === instinct[1]);

    // Ancestral Weaponry: an ancestry's Weapon Familiarity that says "access to all uncommon weapons with the X trait" is enough;
    // the sheet cannot rule out other ways to that access, so without one it only warns
    if (/^a feat granting access to\b/.test(text)) {
        const familiar = getActiveFeats(character).some(f => featIdToSlug(f.featId).endsWith('-weapon-familiarity')
            && /access to [^.]*all uncommon (?:weapons with the [a-z]+ trait|[a-z]+ weapons)/i.test(getFeatById(f.featId)?.description ?? ''));
        return familiar ? { met: true } : { met: true, warnings: [prereq] };
    }

    // Hellknight order feats and Hell's Armaments: checked against the order picked on the Hellknight Dedication.
    // Without a pick (or without the dedication) they only warn, like any membership of an organization.
    const orderFeat = /^order of the (chain|gate|godclaw|nail|pyre|rack|scourge)$/.exec(text);
    const orderWeapon = new RegExp(`^${rank} in at least one of your order['’]s favou?red weapons$`).exec(text);
    if (orderFeat || orderWeapon) {
        const order = pickedOn(character, 'hellknight-dedication')?.find(v => v in HELLKNIGHT_ORDER_WEAPONS);
        if (!order) return { met: true, warnings: [prereq] };
        if (orderWeapon) return answer(bestWeaponRankIdx(character, w => HELLKNIGHT_ORDER_WEAPONS[order].includes(weaponSlug(w.name))) >= idx(orderWeapon[1]));
        if (orderFeat![1] === order) return { met: true };
        // Order Cross-Training gives the lesser benefit of the other order picked on it (a copy without a pick only warns)
        const crossPicks = pickedOnCopies(character, 'order-cross-training');
        if (crossPicks.some(picks => picks.includes(orderFeat![1]))) return { met: true };
        return crossPicks.some(picks => !picks.some(v => v in HELLKNIGHT_ORDER_WEAPONS)) ? { met: true, warnings: [prereq] } : answer(false);
    }

    const save = new RegExp(`^${rank} in at least one saving throw$`).exec(text);
    if (save) return answer(Object.values(character.saves ?? {}).some(p => idx(p) >= idx(save[1])));

    const decipher = new RegExp(`^${rank} in (?:a decipher writing skill|at least one skill to decipher writing)$`).exec(text);
    if (decipher) return answer(DECIPHER_WRITING_SKILLS.some(name => skillIdx(name) >= idx(decipher[1])));

    // "expert in one of Nature, Stealth, or Survival"
    const oneOf = new RegExp(`^${rank} in one of (.+)$`).exec(text);
    if (oneOf) return parseAndCheckPrereq(`${oneOf[1]} in ${oneOf[2]}`, character);

    // "... or religion depending on bloodline": the sheet accepts any of the listed skills
    const depending = new RegExp(`^(${rank}\\b.+?),?\\s+depending on\\s.+$`).exec(text);
    if (depending) return parseAndCheckPrereq(depending[1], character);

    // Golem Grafter: an ally can bring the skills, so it never blocks
    const ally = /^(.+?), or an ally with\b/.exec(text);
    if (ally) {
        const own = parseAndCheckPrereq(ally[1], character);
        return own.met && !own.warnings?.length ? { met: true } : { met: true, warnings: [prereq] };
    }

    // "martial weapons and either Diplomacy or Intimidation", "Diplomacy as well as either Arcana, Nature, Occultism, or Religion"
    // (the data misses the comma between Nature and Occultism)
    const andEither = new RegExp(`^${rank} in (.+?) (?:and|as well as) either (.+)$`).exec(text);
    if (andEither) {
        return allOfPrereqs([`${andEither[1]} in ${andEither[2]}`, `${andEither[1]} in ${andEither[3].replace('nature occultism', 'nature, occultism')}`], text, character);
    }

    // "trained in Nature, Charisma +1", "master in Crafting, Quick Repair": the part after the comma is another requirement
    const extra = new RegExp(`^(${rank} in [a-z]+), (.+)$`).exec(text);
    if (extra && (/^(?:strength|dexterity|constitution|intelligence|wisdom|charisma) \+\d+$/.test(extra[3]) || findFeatByPrereqName(extra[3]))) {
        return allOfPrereqs([extra[1], extra[3]], text, character);
    }

    // Mortal Herald: "master in Religion or your deity's divine skill"
    const divine = new RegExp(`^${rank} in religion or your deity['’]s divine skill$`).exec(text);
    if (divine) {
        const deity = character.deityId ? getDeityById(character.deityId) : undefined;
        return answer(['religion', ...(deity?.skills ?? []).map(s => s.name.toLowerCase())].some(name => skillIdx(name) >= idx(divine[1])));
    }

    // Halcyon: "master in either Arcana or Nature and expert in the other"
    const either = new RegExp(`^${rank} in either (\\w+) or (\\w+) and ${rank} in the other$`).exec(text);
    if (either) {
        const [a, b] = [skillIdx(either[2]), skillIdx(either[3])];
        const [high, low] = [idx(either[1]), idx(either[4])];
        return answer((a >= high && b >= low) || (b >= high && a >= low));
    }

    // Expert Witch / Summoner Spellcasting: the tradition of the patron or of the eidolon, not any the character casts from
    const tradition = new RegExp(`^${rank} in the skill associated with your (patron|eidolon)['’]s tradition$`).exec(text);
    if (tradition) {
        const own = tradition[2] === 'patron' ? patronTradition(character) : eidolonTradition(character);
        if (own === null) return { met: true, warnings: [prereq] };
        return answer(!!own && skillIdx(TRADITION_SKILLS[own]) >= idx(tradition[1]));
    }
    return null;
}

/**
 * Parse a single prerequisite string and check it against character
 */
function parseAndCheckPrereq(original: string, character: Character, featId?: string, grantTraits?: readonly string[]): SinglePrereqResult {
    // Foundry distingue il compagno (Fell Rider) dal talento «Animal Companion» con le maiuscole.
    const prereq = original.toLowerCase();
    const subconscious = /^(.+) subconscious mind$/.exec(prereq);
    if (subconscious) {
        return classViewOf(character, 'Psychic')?.psychicSubconsciousMind === subconscious[1].replace(/ /g, '-')
            ? { met: true } : { met: false, reason: `Requires ${original}` };
    }
    if (prereq === 'any oracle mystery') {
        return getOracleCurseKey(character) ? { met: true } : { met: false, reason: 'Requires an oracle mystery' };
    }
    if (original === 'animal companion' || prereq === 'an animal companion') {
        // Book of the Dead p. 41: only this archetype's additional feats apply to its undead companion.
        if (featId && !isCustomId(featId) && characterHasEffectiveFeatId(character, 'undead-master-dedication')) {
            const offer = getAdditionalFeatOffer(getFeatById(featId)?.name ?? '', ['undead master']);
            if (offer && character.level >= offer.level) return { met: true };
        }
        return hasAnimalCompanion(character) ? { met: true } : { met: false, reason: 'Requires an animal companion' };
    }
    // Foundry aggiunge la classe ai nomi, ma i requisiti usano i nomi del manuale.
    // Solo frasi intere: «animal companion or familiar» e i requisiti sul tipo restano distinti.
    const { ranger, druid } = COMPANION_FEAT_IDS;
    if (prereq === 'animal companion') {
        return hasCompanionFeat(character, 'ranger') || hasCompanionFeat(character, 'druid')
            || hasClassGrantedPrerequisite('animal-companion', character)
            ? { met: true } : { met: false, reason: 'Requires Animal Companion' };
    }
    if (prereq === 'mature animal companion') {
        // Chorus Companion chiede lo stadio, anche se raggiunto per un'altra via.
        const met = featId && featIdToSlug(featId) === 'chorus-companion'
            ? hasAnimalCompanion(character, true)
            : characterHasEffectiveFeatId(character, ranger.mature, druid.mature);
        return met ? { met } : { met, reason: 'Requires Mature Animal Companion' };
    }
    if (prereq === 'incredible companion') {
        const met = featId && featIdToSlug(featId) === 'paragon-companion'
            ? characterHasEffectiveFeatId(character, 'incredible-construct-companion')
            : characterHasEffectiveFeatId(character, ranger.incredible, druid.incredible);
        return met ? { met } : { met, reason: 'Requires Incredible Companion' };
    }
    // Occult Evolution has "the grants" in Foundry. Match the entire alternative before splitting on "or".
    const bloodline = /^bloodline (?:that|the) grants (arcane|divine|occult|primal|divine or occult) spells$/.exec(prereq);
    if (bloodline) {
        const tradition = qualifyingBloodlineTradition(character);
        return tradition && bloodline[1].split(' or ').includes(tradition) ? { met: true } : { met: false, reason: prereq };
    }
    // Player Core p. 175: a planned Nimble Roll above this level cannot qualify Nimble Strike.
    if (prereq.trim() === 'nimble roll') {
        return getEffectiveFeats(character).some(f => featIdToSlug(f.featId) === 'nimble-roll')
            ? { met: true } : { met: false, reason: 'Requires Nimble Roll' };
    }
    // Narrative conditions the character data cannot represent ("member of the Ulfen Guard",
    // "..., or you've trained with a champion of ..."): never block the feat on them.
    // "<checkable>, or you've trained with ...": the checkable branch is evaluated; when it is met nothing is shown,
    // otherwise the feat stays selectable but the whole prerequisite is shown as "to verify" (B205, Jalmeri Heavenseeker).
    const narrativeAlternative = /^(.+?),\s*or\s+you['’]?ve\s+trained\s+with\b/.exec(prereq);
    if (narrativeAlternative) {
        const checkable = parseAndCheckPrereq(narrativeAlternative[1].trim(), character);
        return checkable.met && !checkable.warnings?.length ? { met: true } : { met: true, warnings: [prereq] };
    }

    // Pattern: "<prerequisite>, trained in X and Y" - the rank clause after a comma is its own prerequisite
    // (only when the text does not itself start with a rank, so "expert in A, B, or C" stays one list).
    const commaRank = RANK_START.test(prereq.trim()) ? null
        : prereq.match(/^(.+?),\s*((?:untrained|trained|expert|master|legendary)\s+(?:in|at)\s.+)$/i);
    if (commaRank) {
        const head = parseAndCheckPrereq(commaRank[1].trim(), character);
        const tail = parseAndCheckPrereq(commaRank[2].trim(), character);
        const warnings = [...(head.warnings ?? []), ...(tail.warnings ?? [])];
        if (head.met && tail.met) return { met: true, ...(warnings.length ? { warnings } : {}) };
        return { met: false, reason: [head.reason, tail.reason].filter(Boolean).join(' and '), ...(warnings.length ? { warnings } : {}) };
    }

    if (/^member of\b/.test(prereq.trim())) return { met: true };

    // Alternatives of different kinds and sentences about proficiencies: read before the patterns that would take a piece of them
    const phrase = checkAlternativesPrereq(prereq, character) ?? checkProficiencySentencePrereq(prereq, character);
    if (phrase) return phrase;

    // Magical Knowledge: "trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other"
    // (one of the four at the higher rank, a DIFFERENT one at the lower rank)
    const twoOfFour = /^(trained|expert|master) in at least one of ([a-z]+(?:, [a-z]+)*,? or [a-z]+) and (trained|expert|master) in at least one other\.?$/.exec(prereq.trim());
    if (twoOfFour) {
        const names = twoOfFour[2].split(/,\s*(?:or\s+)?|\s+or\s+/).map(n => n.trim()).filter(Boolean);
        const low = PROFICIENCY_ORDER.indexOf(twoOfFour[1] as Proficiency);
        const high = PROFICIENCY_ORDER.indexOf(twoOfFour[3] as Proficiency);
        const rank = (n: string) => PROFICIENCY_ORDER.indexOf(character.skills?.find(s => s.name.toLowerCase() === n)?.proficiency ?? 'untrained');
        const ranks = names.map(rank);
        const ok = ranks.some((r, i) => r >= high && ranks.some((o, j) => j !== i && o >= low));
        return ok ? { met: true } : { met: false, reason: `Requires ${twoOfFour[1]} in one of ${names.join(', ')} and ${twoOfFour[3]} in another` };
    }

    // Class-archetype Dedications name the class option they replace: Rogue racket "Avenger", Ranger edge "Vindicator"
    // (the Dedication is also granted automatically by that option)
    const classOption = prereq.trim().toLowerCase();
    if (classOption === 'at least two stances') {
        return knownStances(character, character.level).length >= 2
            ? { met: true } : { met: false, reason: 'Requires at least two stances' };
    }
    if (classOption === 'avenger') return hasAvengerRacket(character) ? { met: true } : { met: false, reason: 'Requires the Avenger racket' };
    if (classOption === 'vindicator') return isVindicator(character) ? { met: true } : { met: false, reason: "Requires the Vindicator hunter's edge" };
    const way = /^way of the ([a-z]+)$/.exec(classOption);
    const method = /^(.+) methodology$/.exec(classOption);
    if (way || method) {
        const cls = way ? 'Gunslinger' : 'Investigator';
        const names = method ? method[1].split(' or ') : [classOption];
        const allowed = CLASS_SPECIALIZATIONS_BY_NAME[cls].flatMap(group => group.options)
            .filter(option => names.includes(option.name.toLowerCase()));
        if (allowed.length) {
            const view = classViewOf(character, cls);
            const spec = view?.classSpecializationId || (method && view?.investigatorMethodology);
            const selected = Array.isArray(spec) ? spec : [spec];
            const owns = !!view && allowed.some(o => selected.includes(o.id)
                || selected.includes(o.name.toLowerCase().replace(/^way of the /, '').replace(/ /g, '-')));
            const dedication = way && getEffectiveFeats(character).find(f => featIdToSlug(f.featId) === 'gunslinger-dedication');
            const chosen = dedication && (dedication.choiceMap?.way ?? dedication.choices?.[0] ?? character.gunslingerArchetype?.selectedWay);
            return owns || (way && chosen === way[1]) ? { met: true } : { met: false, reason: `Requires ${original}` };
        }
    }

    // "You speak at least three languages."
    const languagesMatch = /^you speak at least (\w+) languages?\.?$/.exec(prereq.trim());
    if (languagesMatch) {
        const required = NUMBER_WORDS[languagesMatch[1]] ?? Number(languagesMatch[1]);
        if (Number.isFinite(required)) {
            return (character.languages?.length ?? 0) >= required
                ? { met: true } : { met: false, reason: `Requires at least ${languagesMatch[1]} languages` };
        }
    }

    // "you don't have an animal companion, construct companion, or other companion that functions similarly" (Captain)
    if (/^you (?:don['’]t|do not) have an animal companion, construct companion, or other companion\b/.test(prereq.trim())) {
        return hasAnyCompanion(character) ? { met: false, reason: 'Requires no animal, construct or similar companion' } : { met: true };
    }

    // "deity is Achaekek" / "your deity is Sarenrae or Iomedae"
    const deityMatch = /^(?:your )?deity is (.+?)\.?$/.exec(prereq.trim());
    if (deityMatch) {
        const wanted = deityMatch[1].split(/,\s*(?:or\s+)?|\s+or\s+/).map(n => n.trim()).filter(Boolean);
        const deity = character.deityId ? getDeityById(character.deityId) : undefined;
        const names = [deity?.name, deity?.id, character.deityId].filter((n): n is string => !!n).map(n => n.toLowerCase());
        return wanted.some(n => names.includes(n) || names.includes(n.replace(/\s+/g, '-')))
            ? { met: true } : { met: false, reason: `Requires deity ${deityMatch[1]}` };
    }

    // Druid orders (own order + Order Explorer): "leaf order", "tempest surge order spell"...
    const orderResult = checkDruidOrderPrereq(prereq, character);
    if (orderResult !== null) return orderResult ? { met: true } : { met: false, reason: `Requires ${prereq}` };

    // Pattern: "ability to cast 6th-rank or higher spells from spell slots", "able to cast spells", "ability to cast focus spells"
    const castingPhrase = checkSpellcastingPrereq(prereq, character);
    if (castingPhrase) return castingPhrase;

    // Pattern: "expert strikes", "master proficiency in a weapon" - weapon proficiency phrases.
    const weaponPhrase = checkWeaponPhrasePrereq(prereq, character);
    if (weaponPhrase) return weaponPhrase;

    // Pattern: "trained in Crafting and Intimidation", "trained in light armor and simple weapons",
    // "master in spell attack rolls and spell DCs" - rank + list of skills/Lores/gear/saves/Perception/spells.
    // Must precede the generic "and" split, which would orphan the second item from its rank.
    const listResult = checkRankedListPrereq(prereq, character);
    if (listResult) return listResult;

    // Pattern: "X and Y" - compound prerequisites with "and"
    // Must check FIRST before other patterns
    if (prereq.includes(' and ') && !findFeatByPrereqName(prereq)) {
        const parts = prereq.split(' and ').map(p => p.trim());
        const results = parts.map(part => parseAndCheckPrereq(part, character));

        const allMet = results.every(r => r.met);
        const reasons = results.map(r => r.reason).filter((r): r is string => !!r);

        // No part could be verified (each one only warns with its own text): the warning is the whole prerequisite, not its lowercase
        // pieces («you died; returned as a ghost.»), so the caller shows the feat's own wording and the Italian table finds it (fix-giro-o3-g2)
        if (allMet && results.every((r, i) => r.warnings?.length === 1 && r.warnings[0] === parts[i])) {
            return { met: true, warnings: [prereq] };
        }

        const warnings = results.flatMap(r => r.warnings ?? []);
        const extra = warnings.length ? { warnings } : {};
        if (allMet) {
            return { met: true, ...extra };
        }

        return {
            met: false,
            reason: reasons.join(' and '),
            ...extra,
        };
    }

    // Pattern: "Rogue Dedication or Investigator Dedication" - met by owning any listed dedication
    const dedicationOptions = prereq.split(/\s+or\s+/).map(option => option.trim());
    if (dedicationOptions.length > 1 && dedicationOptions.every(option => /\bdedication$/.test(option))) {
        const owned = getActiveFeats(character).some(feat => {
            const featSlug = feat.featId.toLowerCase();
            const featName = getFeatById(feat.featId)?.name.toLowerCase();
            return dedicationOptions.some(option => featSlug === option.replace(/\s+/g, '-') || featName === option);
        });
        return owned ? { met: true } : { met: false, reason: `Requires ${dedicationOptions.join(' or ')}` };
    }

    // Pattern: "Courtly Graces or Streetwise", "A, B, or C", "Acrobat or Dandy Dedication" - alternatives between feats
    const featAlternatives = checkFeatAlternativesPrereq(prereq, character, grantTraits);
    if (featAlternatives) return featAlternatives;

    // Use the derived senses so vision granted by any source (including heritages) counts.
    if (prereq === 'low-light vision') {
        const hasLowLightVision = character.senses?.some(sense =>
            sense.toLowerCase().replace(/\s+/g, '-') === 'low-light-vision'
        );
        return hasLowLightVision ? { met: true } : { met: false, reason: 'Requires low-light vision' };
    }

    // Check for devotion spells/focus spells as prerequisites
    // Examples: "lay on hands", "hymn of healing", etc.
    // Devotion spells are granted by feats but tracked in character.spellcasting.focusSpells
    const devotionSpellPrereqs: Record<string, string> = {
        'lay on hands': 'zNN9212H2FGfM7VS', // Lay on Hands devotion spell ID
        // Add more devotion spells as needed
    };

    for (const [spellName, spellId] of Object.entries(devotionSpellPrereqs)) {
        if (prereq.toLowerCase().includes(spellName)) {
            // Check if character has this devotion spell in their focus spells
            const hasDevotionSpell = character.spellcasting?.focusSpells?.includes(spellId) ?? false;

            // Also check if character gets it from their feats via devotionSpellSources
            const devotionSpells = cachedDevotionSpells(character);
            const getsDevotionSpell = devotionSpells.includes(spellId);

            if (hasDevotionSpell || getsDevotionSpell) {
                return { met: true };
            }

            return {
                met: false,
                reason: `Requires ${spellName}`
            };
        }
    }

    // Check for specific feats as prerequisites (by name)
    // IMPORTANT: This must be checked BEFORE generic "spellcasting" or other feature checks
    // to avoid "Basic Captivator Spellcasting" matching the "spellcasting" feature check
    const prereqNormalized = prereq.toLowerCase().replace(/feat:/, '').trim().replace(/\s+/g, '-');
    const exactMatch = getActiveFeats(character).some(feat =>
        feat.featId.toLowerCase() === prereqNormalized
    );

    if (exactMatch || hasClassGrantedPrerequisite(prereqNormalized, character)) {
        return { met: true };
    }

    // These are actual class features, explicitly lost with Battle Creed. Do not fall through to a narrative warning.
    if (prereqNormalized === 'miraculous-spell' || prereqNormalized === 'resolute-faith') {
        return { met: false, reason: `Requires ${prereq}` };
    }

    // A prerequisite that is a feat's own name ("Basic Wizard Spellcasting") is that feat, not the class feature, ancestry or
    // specialization its words contain ("wizard", "spellcasting"): the Wizard Dedication alone does not satisfy it.
    // Bare class-feature names ("rage", "sneak attack") stay with the class feature check below.
    const namedPrereqFeat = CLASS_FEATURE_PREREQS.has(prereq.trim()) ? undefined : findFeatByPrereqName(prereq);
    if (namedPrereqFeat) {
        const namedSlug = namedPrereqFeat.id.toLowerCase();
        const owned = getActiveFeats(character).some(f => featIdToSlug(f.featId) === namedSlug) || hasClassGrantedPrerequisite(namedSlug, character);
        return owned ? { met: true } : { met: false, reason: `Requires ${namedPrereqFeat.name}` };
    }

    // Foundry sometimes omits the class suffix (Predictive Purchase, Ricochet Stance).
    // Resolve in the requesting feat's class, including when taken through an archetype.
    const requesting = getFeatById(featId);
    if (requesting?.category === 'class' && !CLASS_FEATURE_PREREQS.has(prereq.trim())) {
        const variants = requesting.traits.flatMap(trait => {
            const qualified = getFeatsByPrereqName().get(`${prereq.trim()} (${trait})`);
            return qualified && getClassIdByName(trait) ? [qualified] : [];
        });
        // Shared Sight accepts either Soulsight (Bard or Sorcerer), regardless of trait order.
        if (variants.length) return variants.some(f => characterHasEffectiveFeatId(character, f.id))
            ? { met: true } : { met: false, reason: `Requires ${variants.length === 1 ? variants[0].name : original}` };
    }

    // Pattern: "X, Y, or another lineage feat associated with Z" (Fiendish Magic, Celestial Magic):
    // met by any named feat, or by any owned feat with the lineage trait
    if (/another lineage feat/.test(prereq)) {
        const named = prereq
            .split(/another lineage feat/)[0]
            .split(/,|\s+or\s+/)
            .map(n => n.trim().replace(/\s+/g, '-'))
            .filter(n => n.length > 0);
        const hasLineage = getActiveFeats(character).some(f => {
            const slug = f.featId.toLowerCase();
            if (named.includes(slug)) return true;
            return !!getFeatById(f.featId)?.traits?.includes('lineage');
        });
        return hasLineage ? { met: true } : { met: false, reason: prereq };
    }

    // Pattern: "trained/expert/master in [save]" - Check saving throw proficiencies
    // Must check BEFORE skill proficiencies since "expert in Reflex saves" would match the skill pattern
    const saveProfMatch = prereq.match(/(untrained|trained|expert|master|legendary)\s+in\s+(\w+)\s+saves/i);
    if (saveProfMatch) {
        const requiredProf = saveProfMatch[1].toLowerCase() as Proficiency;
        const saveName = saveProfMatch[2].toLowerCase();

        return checkSaveProficiency(saveName, requiredProf, character);
    }

    // Pattern: "trained/expert in at least one skill" - Check if character has any skill at that proficiency
    const atLeastOneMatch = prereq.match(/(untrained|trained|expert|master|legendary)\s+in\s+at\s+least\s+one\s+skill/i);
    if (atLeastOneMatch) {
        const requiredProf = atLeastOneMatch[1].toLowerCase() as Proficiency;
        return checkAtLeastOneSkillProficiency(requiredProf, character);
    }

    // Pattern: "trained in a skill with the Recall Knowledge action" - Check Recall Knowledge skills
    const recallKnowledgeMatch = prereq.match(/(untrained|trained|expert|master|legendary)\s+in\s+a\s+(?:skill\s+with\s+the\s+recall\s+knowledge\s+action|recall\s+knowledge\s+skill|skill\s+used\s+to\s+recall\s+knowledge)/i);
    if (recallKnowledgeMatch) {
        const requiredProf = recallKnowledgeMatch[1].toLowerCase() as Proficiency;
        return checkRecallKnowledgeSkillProficiency(requiredProf, character);
    }

    // Pattern: "trained in [skill]" / "expert in [skill]" / etc.
    // Extended to handle comma-separated lists: "expert in Arcana, Nature, Occultism, or Religion"
    // Also handles "or" without comma: "trained in Deception or Diplomacy"
    const skillProfMatch = prereq.match(/(untrained|trained|expert|master|legendary)\s+in\s+([\w\s,]+)/i);
    if (skillProfMatch) {
        const requiredProf = skillProfMatch[1].toLowerCase() as Proficiency;
        let skillsText = skillProfMatch[2];

        // Check if multiple skills are listed (comma or "or" separated)
        // First, replace " or " (with spaces) with comma to normalize delimiters
        // This handles both "A, B, or C" and "A or B" formats
        skillsText = skillsText.replace(/\s+or\s+/gi, ',');

        // Split by commas, trim each skill name, and filter empty strings
        const skillNames = skillsText
            .split(',')
            .map(s => s.trim().toLowerCase())
            .filter(s => s.length > 0);

        // No skill name at all: the sentence asks something the sheet cannot check (an order's favored weapons), so it warns
        // and never blocks, like the other unverifiable prerequisites (user decision 2026-11-08)
        const isSkillName = (name: string) => !!SKILL_ALIASES[name] || ANY_LORE_PATTERN.test(name) || TERRAIN_LORE_PATTERN.test(name) || /\blore$/.test(name);
        if (!skillNames.some(isSkillName)) return { met: true, warnings: [prereq] };

        // If multiple skills, check if character meets requirement for ANY of them
        if (skillNames.length > 1) {
            for (const skillName of skillNames) {
                const result = checkSkillProficiency(skillName, requiredProf, character);
                if (result.met) {
                    return { met: true }; // At least one skill meets the requirement
                }
            }
            // None of the skills met the requirement - return failure with the first skill as reason
            return {
                met: false,
                reason: `Requires ${requiredProf} in ${skillNames.join(' or ')}`,
            };
        }

        // Single skill - use original logic
        const skillName = skillNames[0];
        return checkSkillProficiency(skillName, requiredProf, character);
    }

    // Pattern: "[ability] +2" (modifier format) or "[ability] 14" (score format)
    // Examples: "Int +2", "Strength 16", "Dex +1"
    const abilityMatch = prereq.match(/(strength|str|dexterity|dex|constitution|con|intelligence|int|wisdom|wis|charisma|cha)\s+(\+)?(\d+)/i);
    if (abilityMatch) {
        const abilityKey = ABILITY_ALIASES[abilityMatch[1].toLowerCase()];
        const hasPlus = abilityMatch[2] === '+';
        const requiredValue = parseInt(abilityMatch[3]);

        if (abilityKey) {
            const currentScore = character.abilityScores[abilityKey];

            if (hasPlus) {
                // Modifier format: "Int +2" means mod of +2, which is score 14
                // Mod +0 = score 10, +1 = 12, +2 = 14, +3 = 16, +4 = 18, etc.
                const requiredScore = 10 + (requiredValue * 2);
                if (currentScore >= requiredScore) {
                    return { met: true };
                }
                return {
                    met: false,
                    reason: `Requires ${abilityMatch[1]} +${requiredValue}`
                };
            } else {
                // Direct score format: "Int 14" means score of 14
                if (currentScore >= requiredValue) {
                    return { met: true };
                }
                return {
                    met: false,
                    reason: `Requires ${abilityMatch[1]} ${requiredValue}`
                };
            }
        }
    }

    // Pattern: class feature checks (simple)
    const classFeatures = CLASS_FEATURE_PREREQS_MAP;

    for (const [feature, classes] of Object.entries(classFeatures)) {
        if (prereq.includes(feature)) {
            // Only the bare feature is settled here: "courageous anthem" contains "rage", and a tradition, an instinct,
            // a dice count or a negation ("2d6", "can't already use") asks for more than owning the feature.
            // Those texts are skipped and reach the default case (non-blocking warning, user decision 2026-11-08)
            const bareFeature = new RegExp(`(^|[^a-z])${feature}([^a-z]|$)`).test(prereq)
                && !/tradition|instinct|can['’]t|\d+d\d+/.test(prereq);
            if (!bareFeature) continue;
            // Check if character's base class matches
            // classId is the Foundry _id: the map is keyed by class name
            const className = (character.classId ? getClassById(character.classId)?.name : undefined)?.toLowerCase() ?? '';
            if (classes.includes(className)) {
                return { met: true };
            }

            // Also check if character has an archetype dedication for any of these classes
            // This allows archetype characters to access class feats that require class features
            const hasArchetypeDedication = getActiveFeats(character).some(feat => {
                const featNameLower = feat.featId.toLowerCase();
                // Check if this is a dedication feat for one of the classes that have this feature
                return classes.some(className =>
                    featNameLower.includes(`${className}-dedication`) ||
                    featNameLower.includes(`${className} dedication`)
                );
            });

            if (hasArchetypeDedication) {
                return { met: true };
            }

            return {
                met: false,
                reason: `Requires ${feature}`
            };
        }
    }

    // Dragon Disciple (Mighty Wings, Disciple's Breath, Deflecting Cloud): "dragon wings sorcerer bloodline spell". The spell must be one of the
    // sorcerer's bloodline focus spells (initial; advanced / greater with Advanced / Greater Bloodline). Read before the ancestry check below:
    // "sorcerer" contains "orc".
    const bloodlineSpell = prereq.match(/^(.+?)\s+sorcerer\s+bloodline\s+spell$/i);
    if (bloodlineSpell) {
        const wanted = bloodlineSpell[1].trim().toLowerCase();
        const has = getSorcererBloodlineFocusSpells(character)
            .some(id => getSpellById(id)?.name.toLowerCase() === wanted);
        return has ? { met: true } : { met: false, reason: `Requires ${bloodlineSpell[0]}` };
    }

    // Heritage checks: "unbreakable goblin heritage", "cavern elf or umbral gnome heritage",
    // "grimple or haniver gremlin heritage" (shared ancestry suffix), "any heritage except mitflit",
    // "firefly sprite heritage or Darklands Light" (heritage or feat)
    const heritageResult = checkHeritagePrereq(prereq, character);
    if (heritageResult) return heritageResult;

    // Ancestry checks
    // Word start only: "sorcerer" contains "orc" and "self" contains "elf"
    if (/\b(?:human|elf|dwarf|gnome|halfling|goblin|orc|leshy)/.test(prereq)) {
        const ancestryMatch = prereq.match(/\b(human|elf|dwarf|gnome|halfling|goblin|orc|leshy)/i);
        if (ancestryMatch) {
            const requiredAncestry = ancestryMatch[1].toLowerCase();
            const currentAncestryName = (character.ancestryId ? getAncestryById(character.ancestryId)?.name : '')?.toLowerCase();
            if (character.ancestryId?.toLowerCase() === requiredAncestry || currentAncestryName === requiredAncestry) {
                return { met: true };
            }
            return {
                met: false,
                reason: `Requires ${ancestryMatch[1]} ancestry`
            };
        }
    }

    // Class specialization checks (instinct, muse, doctrine, bloodline, etc.)
    // Pattern: "[specialization name] [type]" e.g., "dragon instinct", "enigma muse", "warpriest doctrine"
    const specializationTypes = ['instinct', 'muse', 'doctrine', 'bloodline', 'research field', 'mystery', 'philosophy', 'way', 'hybrid study', 'rune', 'style', 'element', 'conscious mind', 'lesson', 'gate', 'innovation', 'implement', 'arcane school', 'eidolon'];
    const specTypePattern = new RegExp(`(\\w+\\s*\\w*?)\\s+(${specializationTypes.join('|')})`, 'i');
    const specMatch = /^an?\s/.test(prereq) ? null : prereq.match(specTypePattern);

    // Bard Dedication permits the chosen muse's feats without granting its starting abilities;
    // Multifarious Muse makes the chosen muse one of the Bard's own muses (its first ChoiceSet, flag 'muse').
    if (specMatch && specMatch[2].toLowerCase() === 'muse') {
        const requiredMuse = specMatch[1].trim().toLowerCase().replace(/\s+/g, '-');
        const hasDedicationMuse = getActiveFeats(character).some(feat => {
            const slug = featIdToSlug(feat.featId);
            if (slug !== 'bard-dedication' && slug !== 'multifarious-muse') return false;
            // The muse is the feat's first ChoiceSet (dedicationMuse / muse); older saves store only its value.
            const muse = (slug === 'bard-dedication' ? feat.choiceMap?.dedicationMuse : feat.choiceMap?.muse) ?? feat.choices?.[0];
            return muse?.trim().toLowerCase().replace(/\s+/g, '-') === requiredMuse;
        });
        if (hasDedicationMuse) return { met: true };
    }

    if (specMatch && character.classSpecializationId) {
        const requiredSpecName = specMatch[1].toLowerCase().trim();

        const specId = Array.isArray(character.classSpecializationId)
            ? character.classSpecializationId[0]
            : character.classSpecializationId;
        const characterSpec = getSpecializationById(specId);

        // A specialization of another kind never satisfies the prerequisite by name: a Summoner's dragon eidolon
        // is not a "dragon instinct". Kinds whose name carries none of the known words keep the name-only check.
        const requiredType = specMatch[2].toLowerCase();
        const specTypeName = characterSpec ? specializationTypeNameOf(characterSpec.id) : '';
        // For an instinct a Druid order is another kind too: the animal order is not the "animal instinct"
        const otherKinds = requiredType === 'instinct' ? [...specializationTypes, 'order'] : specializationTypes;
        const otherKind = !specTypeName.includes(requiredType)
            && otherKinds.some(type => specTypeName.includes(type));
        if (characterSpec && otherKind) return { met: false, reason: `Requires ${specMatch[0]}` };

        if (characterSpec) {
            // Check if the character's specialization matches the prerequisite
            // Compare names (case-insensitive)
            const charSpecName = characterSpec.name.toLowerCase();
            const charSpecNameIt = characterSpec.nameIt?.toLowerCase() || '';

            // Check for exact match or partial match (to handle "dragon" matching "dragon instinct")
            if ([charSpecName, charSpecNameIt].some(name => name && (name.includes(requiredSpecName) || requiredSpecName.includes(name)))) {
                return { met: true };
            }
            // An untranslated option of an unknown kind (Liturgist) proves neither an innovation
            // nor its absence. In particular "elemental stances" isn't the name of an element.
            if (!charSpecNameIt && !specTypeName.includes(requiredType)) return { met: true, warnings: [prereq] };

            return {
                met: false,
                reason: `Requires ${specMatch[0]}`
            };
        }
    }

    // A feat name that is not owned (possession was already checked above, by slug and Foundry _id): blocks, with a readable reason
    const namedFeat = findFeatByPrereqName(prereq);
    if (namedFeat) {
        const owned = getActiveFeats(character).some(f => featIdToSlug(f.featId) === namedFeat.id.toLowerCase());
        return owned ? { met: true } : { met: false, reason: `Requires ${namedFeat.name}` };
    }

    // A recognized "<name> muse" prerequisite that the Bard's muse choices do not satisfy keeps blocking
    if (specMatch && specMatch[2].toLowerCase() === 'muse') return { met: false, reason: `Requires ${specMatch[0]}` };

    // Story / situation conditions the sheet cannot represent warn but never block
    if (isNarrativePrerequisite(prereq)) return { met: true, warnings: [prereq] };

    // Anything else the validator does not understand (companion, spells, class choices...) cannot be verified:
    // it is shown as a non-blocking warning, like Pathbuilder does (user decision, 2026-11-08). Recognized
    // prerequisites (level, skills, ability scores, owned feats, ...) are handled above and still block.
    return { met: true, warnings: [prereq] };
}

/**
 * The data sometimes splits one heritage list across two prerequisites (One With the Earth: ["dryad or lampad", "nymph heritage"]).
 * A bare "a or b" entry followed by "<ancestry> heritage" is one prerequisite: "dryad or lampad nymph heritage".
 */
function mergeSplitHeritagePrereqs(prereqs: string[]): string[] {
    const merged: string[] = [];
    for (let i = 0; i < prereqs.length; i++) {
        const current = prereqs[i];
        const next = prereqs[i + 1];
        if (next && /^[a-z'-]+(?:\s+or\s+[a-z'-]+)+$/i.test(current.trim()) && /^[a-z'-]+\s+heritage$/i.test(next.trim())) {
            merged.push(`${current.trim()} ${next.trim()}`);
            i++;
        } else {
            merged.push(current);
        }
    }
    return merged;
}

/** A heritage name written in a prerequisite matches the character's heritage ("grimple" and "grimple gremlin" both match "Grimple Gremlin"). */
function heritageNameMatches(wanted: string, heritageName: string): boolean {
    const slug = (s: string) => s.replace(/\s+/g, '-');
    return wanted === heritageName || slug(wanted) === slug(heritageName) || heritageName.startsWith(`${wanted} `);
}

/**
 * Heritage prerequisites. The ancestry suffix is shared by every option of a list ("grimple or haniver gremlin heritage"),
 * a list may mix heritages with feats ("firefly sprite heritage or Darklands Light") and "any heritage except X" excludes.
 * Returns null when the text is not a heritage prerequisite or when it cannot be settled (the caller keeps the warning).
 */
function checkHeritagePrereq(prereq: string, character: Character): SinglePrereqResult | null {
    const text = prereq.trim().replace(/\.$/, '');
    const heritageName = (character.heritageId ? getHeritageById(character.heritageId)?.name : '')?.toLowerCase() || '';

    const except = /^any heritage except (.+)$/i.exec(text);
    if (except) {
        const excluded = except[1].split(/\s*,\s*(?:or\s+)?|\s+or\s+/).map(s => s.trim().toLowerCase()).filter(Boolean);
        if (heritageName && !excluded.some(w => heritageNameMatches(w, heritageName))) return { met: true };
        return { met: false, reason: `Requires ${text}` };
    }

    if (!/\bheritage\b/i.test(text)) return null;
    const options = text.split(/\s*,\s*(?:or\s+)?|\s+or\s+/).map(o => o.trim()).filter(Boolean);
    const endsWithHeritage = /\s+heritage$/i.test(text);
    const heritageOptions: string[] = [];
    const otherOptions: string[] = [];
    for (const option of options) {
        if (/\s+heritage$/i.test(option)) heritageOptions.push(option.replace(/\s+heritage$/i, '').toLowerCase());
        else if (endsWithHeritage) heritageOptions.push(option.toLowerCase()); // "grimple or haniver gremlin heritage": the suffix is shared
        else otherOptions.push(option);
    }
    if (heritageOptions.length === 0) return null;
    if (heritageName && heritageOptions.some(w => heritageNameMatches(w, heritageName))) return { met: true };

    // The remaining options (feats) can also satisfy it; "not met" needs every one of them to be a known feat.
    const feats = otherOptions.map(option => findFeatByPrereqName(option.toLowerCase()));
    if (feats.some(feat => feat && getActiveFeats(character).some(f => featIdToSlug(f.featId) === feat.id.toLowerCase()))) return { met: true };
    if (feats.some(feat => !feat)) return null;
    return { met: false, reason: `Requires ${text}` };
}

/** Companion names are a state the sheet derives from many sources (class, pets, familiars), not just the feat of that name: left to the warning. */
const COMPANION_PREREQ_NAMES = new Set(['animal companion', 'construct companion', 'familiar', 'pet']);

/**
 * "<feat A> or <feat B>" / "A, B, or C" (Leverage Connections: "Courtly Graces or Streetwise"): met by owning any of the
 * feats, by slug or Foundry _id or class grant, like a single feat name. A trailing "Dedication" applies to every option
 * ("Acrobat, Celebrity, Dandy, or Gladiator Dedication"). Returns null unless the answer is certain: owning one of the
 * feats is enough even when other options are not feats, but "not met" needs every option to be a known feat; otherwise
 * the text keeps its previous handling (unverifiable warning).
 */
function checkFeatAlternativesPrereq(prereq: string, character: Character, grantTraits?: readonly string[]): SinglePrereqResult | null {
    const text = prereq.trim().replace(/^feat:\s*/, '');
    if (!/\s+or\s+/.test(text)) return null;
    const options = text.split(/\s*,\s*(?:or\s+)?|\s+or\s+/).map(o => o.trim()).filter(Boolean);
    if (options.length < 2) return null;
    const shared = /\sdedication$/.test(options[options.length - 1]);
    // "Guardian or Sentinel Dedication" names the class itself, whereas
    // "Acrobat or Dandy Dedication" abbreviates two archetypes.
    const classes = options.map(option => shared && !option.endsWith(' dedication') && getClassIdByName(option));
    if (classes.some(id => id && id === character.classId)) return { met: true };
    const feats = options.map((option, i) => {
        if (classes[i]) return grantTraits?.includes(option) ? findFeatByPrereqName(`${option} dedication`) : undefined;
        if (CLASS_FEATURE_PREREQS.has(option) || COMPANION_PREREQ_NAMES.has(option)) return undefined;
        return findFeatByPrereqName(option) ?? (shared && !/\sdedication$/.test(option) ? findFeatByPrereqName(`${option} dedication`) : undefined);
    });
    const owns = (feat: { id: string }) => {
        const slug = feat.id.toLowerCase();
        return getActiveFeats(character).some(f => featIdToSlug(f.featId) === slug) || hasClassGrantedPrerequisite(slug, character);
    };
    if (feats.some(feat => feat && owns(feat))) return { met: true };
    if (feats.some((feat, i) => !feat && !classes[i])) return null;
    return { met: false, reason: `Requires ${feats.map((feat, i) => feat?.name ?? options[i]).join(' or ')}` };
}

const ARMOR_TERMS: Record<string, string> = {
    'unarmored': 'unarmored', 'unarmored defense': 'unarmored',
    'light armor': 'light', 'medium armor': 'medium', 'heavy armor': 'heavy',
};
const WEAPON_TERMS: Record<string, string> = {
    'simple weapons': 'simple', 'simple weapon': 'simple',
    'martial weapons': 'martial', 'martial weapon': 'martial',
    'advanced weapons': 'advanced', 'advanced weapon': 'advanced',
    'unarmed attacks': 'unarmed', 'unarmed attack': 'unarmed', 'unarmed': 'unarmed',
};

const RANK_START = /^(untrained|trained|expert|master|legendary)\b/i;

type PrereqTerm =
    | { kind: 'armor' | 'weapon'; category: string }
    | { kind: 'armorItem'; armor: LoadedArmor }
    | { kind: 'skill'; name: string }
    | { kind: 'save'; name: string }
    | { kind: 'perception' }
    | { kind: 'spell' };

function classifyPrereqTerm(raw: string): PrereqTerm | null {
    const item = raw.trim().replace(/^(?:either|all)\s+/, '');
    if (ARMOR_TERMS[item]) return { kind: 'armor', category: ARMOR_TERMS[item] };
    if (WEAPON_TERMS[item]) return { kind: 'weapon', category: WEAPON_TERMS[item] };
    if (item === 'perception') return { kind: 'perception' };
    const save = item.match(/^(fortitude|reflex|will)(?:\s+saves?)?$/);
    if (save) return { kind: 'save', name: save[1] };
    if (/^spell\s+(attack(\s+rolls?)?|dcs?)$/.test(item)) return { kind: 'spell' };
    if (SKILL_ALIASES[item] || ANY_LORE_PATTERN.test(item) || TERRAIN_LORE_PATTERN.test(item) || /^[a-z][a-z' -]*\s+lore$/.test(item)) return { kind: 'skill', name: item };
    // One armor by name («trained in Hellknight plate»): the rank with that armor, from its category or from a rule that names it
    const armor = getArmor().find(a => a.name.toLowerCase() === item.toLowerCase());
    if (armor) return { kind: 'armorItem', armor };
    return null;
}

/**
 * "<rank> in <list>" (also "<rank> at <skill>" and "<rank> <skill>"): the rank applies to every item.
 * Items are skills, Lores, armor/weapon categories, saves, Perception or spell attack/DC.
 * Commas/"and" require all; any "or" makes the list alternatives (a mix like "A, B, or C" counts as alternatives).
 * Returns null when some item is not understood, so the other patterns can handle the text.
 * Spell attack rolls and spell DCs: the best rank among the casting entries and the spell sources (bestSpellcastingRankIdx; one rank for both).
 */
function checkRankedListPrereq(prereq: string, character: Character): SinglePrereqResult | null {
    const trimmed = prereq.trim();
    const m = trimmed.match(/^(untrained|trained|expert|master|legendary)\s+(?:in|at)\s+(.+)$/i)
        ?? trimmed.match(/^(untrained|trained|expert|master|legendary)\s+([a-z]+)$/i);
    if (!m) return null;
    const requiredProf = m[1].toLowerCase() as Proficiency;
    const text = m[2].trim();
    // "light, medium, or heavy armor": the word is written once
    const sharedArmor = /\barmor$/.test(text);
    const items = text.split(/\s*,\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+/).map(s => s.trim()).filter(Boolean)
        .map(s => sharedArmor && /^(?:light|medium|heavy)$/.test(s) ? `${s} armor` : s);
    if (items.length === 0) return null;
    const terms = items.map(classifyPrereqTerm);
    if (terms.some(t => !t)) return null;

    const requiredIdx = PROFICIENCY_ORDER.indexOf(requiredProf);
    const rankIdx = (p: Proficiency | undefined) => PROFICIENCY_ORDER.indexOf(p ?? 'untrained');
    const meets = (term: PrereqTerm): SinglePrereqResult => {
        switch (term.kind) {
            case 'armor':
            case 'weapon': {
                const list = term.kind === 'armor' ? character.armorProficiencies : character.weaponProficiencies;
                const best = (list ?? [])
                    .filter(p => p.category === term.category || p.category === 'all')
                    .reduce((max, p) => Math.max(max, PROFICIENCY_ORDER.indexOf(p.proficiency)), 0);
                return best >= requiredIdx ? { met: true } : { met: false };
            }
            case 'armorItem': return rankIdx(getArmorProficiencyRank(character, term.armor)) >= requiredIdx ? { met: true } : { met: false };
            case 'skill': return checkSkillProficiency(term.name, requiredProf, character);
            case 'save': return checkSaveProficiency(term.name, requiredProf, character);
            case 'perception': return rankIdx(character.perception) >= requiredIdx ? { met: true } : { met: false };
            case 'spell': return bestSpellcastingRankIdx(character) >= requiredIdx ? { met: true } : { met: false };
        }
    };
    const results = terms.map(t => meets(t!));
    const anyOr = /\s+or\s+/.test(text);
    const met = anyOr ? results.some(r => r.met) : results.every(r => r.met);
    if (met) return { met: true };
    if (items.length === 1 && results[0].reason) return { met: false, reason: results[0].reason };
    return { met: false, reason: `Requires ${requiredProf} in ${text}` };
}

/** Every spellcasting entry the character has: the main one plus caster-archetype entries. */
function getCastingEntries(character: Character) {
    const sc = character.spellcasting;
    if (!sc) return [];
    return [sc, sc.archetypeEntry, ...(sc.archetypeEntries ?? [])].filter((e): e is NonNullable<typeof e> => !!e);
}

/** Highest rank (1-10) with at least one spell slot across all entries; 0 when the character has no slots. */
function highestSlotRank(character: Character): number {
    let best = 0;
    for (const entry of getCastingEntries(character)) {
        for (const [rank, slot] of Object.entries(entry.spellSlots ?? {})) {
            if (Number(rank) > best && (slot?.max ?? 0) > 0) best = Number(rank);
        }
    }
    return best;
}

/**
 * Spell attack / spell DC rank: the best across the entries (each entry stores one rank for both) and across the spell sources
 * (SR8b: since B419 the single block no longer carries the rank of a devotion / innate / focus-feat source: Player Core p.403,
 * each source has its own rank, and a prerequisite "expert in spell DCs" is met by any of them).
 */
function bestSpellcastingRankIdx(character: Character): number {
    const fromEntries = getCastingEntries(character)
        .reduce((max, e) => Math.max(max, PROFICIENCY_ORDER.indexOf(e.proficiency ?? 'untrained')), 0);
    const fromSources = cachedSpellSources(character)
        .reduce((max, s) => Math.max(max, PROFICIENCY_ORDER.indexOf(s.proficiency)), fromEntries);
    // The one base statistic (spellSources.ts): a feat that raises it (Expert Snowcasting...) counts even when the character has no spell source yet
    return Math.max(fromSources, PROFICIENCY_ORDER.indexOf(getSpellBaseProficiency(character)));
}

/** Traditions the character can cast: the entries that really cast (slots / casting dedication) plus every spell source. */
function castingTraditions(character: Character): Set<string> {
    const sc = character.spellcasting;
    const sources = cachedSpellSources(character);
    const out = new Set<string>(sources.map(s => s.tradition));
    for (const entry of getCastingEntries(character)) {
        // The main block of a character with sources but no slot of its own (Fighter with Blessed One + an innate) is only the
        // neutral placeholder (arcane / Cha / trained): it must not make an arcane caster out of it, the sources already name
        // every real tradition. Without any source (legacy sheets, hand-built entries) the block counts as before.
        if (entry === sc && sources.length > 0 && Object.keys(sc.spellSlots ?? {}).length === 0 && !sc.archetypeCasting) continue;
        out.add(entry.tradition);
    }
    return out;
}

function hasFocusSpellcasting(character: Character): boolean {
    const sc = character.spellcasting;
    return (sc?.focusPool?.max ?? 0) > 0 || (sc?.focusSpells?.length ?? 0) > 0
        || (sc?.archetypeFocusSpells?.length ?? 0) > 0 || cachedDevotionSpells(character).length > 0;
}

const SPELL_RANK_WORDS: Record<string, number> = {
    '1st': 1, '2nd': 2, '3rd': 3, '4th': 4, '5th': 5, '6th': 6, '7th': 7, '8th': 8, '9th': 9, '10th': 10,
};

/**
 * Spellcasting prerequisites, evaluated on the slots the character really has (every entry, highest rank):
 * "ability to cast spells from spell slots", "can cast 3rd rank spells", "ability to cast 6th-rank or higher spells
 * from spell slots", "ability to cast divine spells", "ability to cast focus spells", "able to cast spells".
 * "cast at least one <trait> spell" and "cast <spell> with a spell slot" read the spells of every entry (collectCastableSpells).
 * Returns null for anything else.
 */
function checkSpellcastingPrereq(prereq: string, character: Character): SinglePrereqResult | null {
    const text = prereq.trim().replace(/^you['’]re\s+/, '').replace(/\.$/, '');
    const fail = (): SinglePrereqResult => ({ met: false, reason: `Requires ${text}` });
    const verb = '(?:ability to cast|able to cast|can cast)';

    const ranked = text.match(new RegExp(`^${verb}\\s+(\\d+(?:st|nd|rd|th))[- ]rank(?:\\s+or\\s+higher)?\\s+spells?(?:\\s+(?:from|using)\\s+(?:spell\\s+)?slots)?$`));
    if (ranked) {
        const rank = SPELL_RANK_WORDS[ranked[1]];
        if (!rank) return null;
        return highestSlotRank(character) >= rank ? { met: true } : fail();
    }

    if (new RegExp(`^${verb}\\s+spells?\\s+(?:from|using)\\s+(?:spell\\s+)?slots$`).test(text)) {
        return highestSlotRank(character) >= 1 ? { met: true } : fail();
    }

    if (new RegExp(`^${verb}\\s+focus\\s+spells$`).test(text)) {
        return hasFocusSpellcasting(character) ? { met: true } : fail();
    }

    // "ability to cast spells": any way of casting counts (slots, focus, innate)
    if (new RegExp(`^${verb}\\s+spells$`).test(text)) {
        return highestSlotRank(character) >= 1 || hasFocusSpellcasting(character)
            || (character.spellcasting?.innateSpells?.length ?? 0) > 0 ? { met: true } : fail();
    }

    // "ability to cast divine spells": the tradition of any entry
    const tradition = text.match(new RegExp(`^${verb}\\s+(?:an?\\s+)?((?:arcane|divine|occult|primal)(?:(?:,\\s*|\\s+or\\s+)(?:arcane|divine|occult|primal))*)\\s+spells?$`));
    if (tradition) {
        const wanted = tradition[1].split(/,\s*|\s+or\s+/).map(t => t.trim());
        const have = castingTraditions(character);
        return wanted.some(w => have.has(w)) ? { met: true } : fail();
    }

    // "ability to cast at least one polymorph spell", "... one spell with the darkness trait"
    const trait = text.match(new RegExp(`^${verb}\\s+at\\s+least\\s+one\\s+(?:spell\\s+with\\s+the\\s+(\\w+)\\s+trait|(\\w+)\\s+spell)$`));
    if (trait) {
        // Remaster spells no longer carry the school: 'necromancy' also matches the vitality/void traits that replaced it
        const t = (trait[1] ?? trait[2]).toLowerCase();
        const wanted = t === 'necromancy' ? ['necromancy', 'vitality', 'void'] : [t];
        return collectCastableSpells(character, false)
            .some(id => getSpellById(id)?.traits.some(x => wanted.includes(x.toLowerCase())))
            ? { met: true } : fail();
    }
    // One named spell or alternatives. Only decide when the entire phrase resolves.
    const named = text.match(new RegExp(`^${verb}\\s+(.+?)(\\s+with\\s+a\\s+spell\\s+slot)?$`));
    if (!named) return null;
    const names = named[1].includes(' or ') ? named[1].split(/,\s*(?:or\s+)?|\s+or\s+/) : [named[1]];
    // The generic "and" parser would otherwise check just Heal in "cast heal and harm".
    if (named[1].includes(' and ')) return { met: true, warnings: [prereq] };
    // Both editions can still exist in the data and in saved repertoires.
    const spells = names.map(name => {
        const slug = spellNameSlug(name);
        return [getSpellBySlug(slug), getSpellBySlug(legacySpells.get(slug))]
            .flatMap(spell => spell && !spell.isRitual ? [spell.id] : []);
    });
    if (spells.some(matches => matches.length === 0)) return null;
    const available = collectCastableSpells(character, !!named[2]);
    return spells.some(matches => matches.some(id => available.includes(id))) ? { met: true } : fail();
}

const legacySpells = new Map(REMASTER_ALIASES.spells.map(([old, current]) => [spellNameSlug(old), current]));
for (const [old, current] of Object.entries(SPELL_SLUG_ALIASES)) legacySpells.set(old, current);
const castableCache = new WeakMap<Character, { all?: string[]; slots?: string[] }>();

/**
 * Spell ids the character can cast, from the data we have. Traits are read on the loaded spell, so a heightened
 * spell keeps them. `slotOnly` keeps only entries that have spell slots (repertoire, prepared slots, spellbook):
 * innate, focus and devotion spells are excluded. Prepared casters whose slots are still empty are read through
 * their spell list (knownSpells / spellbook): "can prepare" counts as "can cast" for a prerequisite.
 */
function collectCastableSpells(character: Character, slotOnly: boolean): string[] {
    const cache = castableCache.get(character) ?? {};
    const key = slotOnly ? 'slots' : 'all';
    if (cache[key]) return cache[key];
    const ids = new Set<string>();
    const sc = character.spellcasting;
    // The daily apparitionEntry may be absent or hold only today's repertoire. Any attunement
    // is possible, but only apparition slots can cast these spells (War of Immortals pp. 12–14).
    if (sc && isAnimistClass(character)) {
        const slots = getApparitionSlotCounts(character.level);
        const repertoire = [...ANIMIST_APPARITIONS.flatMap(a => a.spells), ...getFeatRepertoireSpells(character)];
        for (const { name, rank } of repertoire) {
            if (rank > 0 && !slots[rank - 1]) continue;
            const spell = getSpellBySlug(name);
            if (spell) ids.add(spell.id);
        }
    }
    for (const entry of getCastingEntries(character)) {
        const hasSlots = Object.values(entry.spellSlots ?? {}).some(slot => (slot?.max ?? 0) > 0);
        if (slotOnly && !hasSlots) continue;
        const archetype = 'archetype' in entry ? entry.archetype : entry.archetypeCasting?.replace(/ Archetype$/, '');
        const classId = archetype ? getClassIdByName(archetype) : character.classId;
        const config = classId ? getSpellcasterConfig(classId) : undefined;
        // Basic Red Mantis Magic grants the list and the first slots together. The
        // dedication alone has no cantrips, even if the sheet has an empty entry.
        if (archetype === 'Red Mantis' && !hasSlots) continue;
        if (entry.spellcastingType === 'prepared' && (config?.type === 'prepared' || archetype === 'Red Mantis')) {
            // A plan view changes the level without replacing the main block's saved slots.
            const slots = !archetype && config ? calculateSpellSlots(config.classId, character.level) : entry.spellSlots;
            const max = getMaxSlotRank({ spellcasting: { spellSlots: slots } });
            const book = config && getPreparationSource(config) === 'book';
            const learned = book && !archetype ? getPreparableSpellIds(character) : entry.knownSpells;
            const deity = !archetype && config?.className === 'Cleric' && character.deityId ? getDeityById(character.deityId) : undefined;
            const extra = archetype === 'Animist'
                ? bondedSpellIds(character, 'archetype' in entry ? entry : undefined)
                : new Set(!archetype && !book ? getSacredListSpellIds(character) : []);
            if (archetype === 'Red Mantis') {
                // Basic Red Mantis Magic adds the curriculum to this divine list, not the school's focus spells.
                const school = getAllArcaneSchools().find(s => s.name === 'Red Mantis Magic School');
                if (school) for (const id of Object.values(school.curriculumSpells).flat()) extra.add(id);
            }
            for (const id of learned ?? []) {
                const spell = getSpellByStoredId(id) ?? getSpellBySlug(legacySpells.get(id));
                // A former bond can leave a non-divine pick saved. Only the current bond extends this list.
                if (archetype === 'Animist' && !spell?.traditions.includes(entry.tradition)) continue;
                if (spell && spell.rank <= max) ids.add(spell.id);
            }
            if (!book) for (const spell of getSpells()) {
                if (spell.rank > max || spell.isRitual || spell.traits.includes('focus')) continue;
                if ((spell.rarity === 'common' && spell.traditions.includes(entry.tradition))
                    || extra.has(spell.id) || deity?.spells?.some(s => s.name === spell.name)) ids.add(spell.id);
            }
            continue;
        }
        const repertoire = 'archetypeSlug' in entry ? archetypeRepertoire(character, entry).ids : getEffectiveRepertoire(character);
        repertoire.forEach(id => ids.add(id));
        if (entry === sc) {
            character.wizardSpellbook?.spells.forEach(sp => ids.add(sp.spellId));
            sc.preparedSpells?.forEach(p => ids.add(p.spellId));
            Object.values(sc.preparedSlots ?? {}).forEach(slots => slots.forEach(slot => slot.spellId && ids.add(slot.spellId)));
            sc.heightenedSpells?.forEach(sp => { if (!sp._esotericPolymath) ids.add(sp.spellId); });
        }
    }
    if (!slotOnly) {
        sc?.innateSpells?.forEach(sp => ids.add(sp.spellId));
        sc?.focusSpells?.forEach(id => ids.add(id));
        sc?.archetypeFocusSpells?.forEach(id => ids.add(id));
        cachedDevotionSpells(character).forEach(id => ids.add(id));
    }
    cache[key] = [...ids].flatMap(id => {
        const spell = getSpellByStoredId(id) ?? getSpellBySlug(legacySpells.get(id));
        return slotOnly && spell?.rank === 0 ? [] : [spell?.id ?? id];
    });
    castableCache.set(character, cache);
    return cache[key];
}

const weaponSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Best proficiency index among the weapons accepted by `accept` (category, group, single-weapon and familiarity ranks). */
function bestWeaponRankIdx(character: Character, accept: (w: ReturnType<typeof getWeapons>[number]) => boolean): number {
    return getWeapons().filter(accept)
        .reduce((max, w) => Math.max(max, getWeaponProficiencyIndexForWeapon(character, w)), 0);
}

function deityFavoredWeaponRankIdx(character: Character): number {
    const favored = (character.deityId ? getDeityById(character.deityId)?.favoredWeapons : undefined) ?? [];
    return favored.reduce((max, ref) => Math.max(max, ref.id === 'fist'
        ? getWeaponProficiencyIndexForWeapon(character, { name: 'Fist', category: 'unarmed', traits: [] })
        : bestWeaponRankIdx(character, w => weaponSlug(w.name) === ref.id)), 0);
}

/**
 * Weapon-rank prerequisites, evaluated per weapon with `getWeaponProficiencyIndexForWeapon`:
 * - "expert in at least one weapon from the bow or crossbow weapon group", "trained ... in the bow or firearm groups"
 * - "expert proficiency in a spear or polearm" (spear/polearm group), "expert proficiency in your staff" (the Staff weapon)
 * - "expert in your deity's favored weapon" / "trained with your deity's favored weapon" (best favored weapon)
 * - "deity with a simple or unarmed attack favored weapon"
 * - firearms by category or by hands, the Staff Acrobat list, the weapon chosen in Unconventional Weaponry
 * "expert strikes", "master proficiency in a weapon", "expert in any kind of weapon or unarmed attack" mean ANY weapon,
 * so the highest rank across all weapon proficiencies is the exact reading.
 * "your order's favored weapons" (Hellknight) is read earlier, in checkProficiencySentencePrereq.
 */
function checkWeaponPhrasePrereq(prereq: string, character: Character): SinglePrereqResult | null {
    const text = prereq.trim().replace(/\.$/, '');
    const fail = (): SinglePrereqResult => ({ met: false, reason: `Requires ${text}` });
    const rank = '(untrained|trained|expert|master|legendary)';
    const idx = (m: RegExpMatchArray) => PROFICIENCY_ORDER.indexOf(m[1].toLowerCase() as Proficiency);

    const anyWeapon = text.match(new RegExp(`^${rank}\\s+(?:strikes|proficiency\\s+in\\s+a\\s+weapon|in\\s+any\\s+kind\\s+of\\s+weapon(?:\\s+or\\s+unarmed\\s+attacks?)?)$`, 'i'));
    if (anyWeapon) {
        const best = (character.weaponProficiencies ?? [])
            .reduce((max, p) => Math.max(max, PROFICIENCY_ORDER.indexOf(p.proficiency)), 0);
        return best >= idx(anyWeapon) ? { met: true } : fail();
    }

    const group = text.match(new RegExp(`^${rank}\\s+(?:in|with)\\s+at\\s+least\\s+one\\s+(?:type\\s+of\\s+)?weapon\\s+(?:from|in)\\s+the\\s+(.+?)\\s+(?:weapon\\s+)?groups?$`, 'i'));
    if (group) {
        const groups = group[2].split(/,\s*|\s+or\s+|\s+and\s+/).map(g => g.trim()).filter(Boolean);
        return bestWeaponRankIdx(character, w => groups.includes(w.group.toLowerCase())) >= idx(group) ? { met: true } : fail();
    }

    const named = text.match(new RegExp(`^${rank}\\s+proficiency\\s+in\\s+(an?\\s+spear\\s+or\\s+polearm|your\\s+staff)$`, 'i'));
    if (named) {
        const best = /staff$/.test(named[2])
            ? bestWeaponRankIdx(character, w => weaponSlug(w.name) === 'staff')
            : bestWeaponRankIdx(character, w => ['spear', 'polearm'].includes(w.group.toLowerCase()));
        return best >= idx(named) ? { met: true } : fail();
    }

    const deityWeapon = text.match(new RegExp(`^${rank}\\s+(?:in|with)\\s+your\\s+deity['’]s\\s+favou?red\\s+weapon$`, 'i'));
    if (deityWeapon) return deityFavoredWeaponRankIdx(character) >= idx(deityWeapon) ? { met: true } : fail();

    if (/^deity with a simple or unarmed attack favou?red weapon$/.test(text)) {
        const favored = (character.deityId ? getDeityById(character.deityId)?.favoredWeapons : undefined) ?? [];
        const ok = favored.some(ref => ref.id === 'fist'
            || getWeapons().some(w => weaponSlug(w.name) === ref.id && w.category === 'simple'));
        return ok ? { met: true } : fail();
    }

    // "trained in martial firearms": the rank with every firearm of that category
    const firearms = text.match(new RegExp(`^${rank}\\s+(?:in|with)\\s+(simple|martial|advanced)\\s+firearms$`, 'i'));
    if (firearms) {
        const all = getWeapons().filter(w => w.group.toLowerCase() === 'firearm' && w.category === firearms[2]);
        return all.length > 0 && all.every(w => getWeaponProficiencyIndexForWeapon(character, w) >= idx(firearms)) ? { met: true } : fail();
    }

    const oneHanded = text.match(new RegExp(`^${rank}\\s+(?:in|with)\\s+at\\s+least\\s+one\\s+type\\s+of\\s+one-handed\\s+firearm$`, 'i'));
    if (oneHanded) return bestWeaponRankIdx(character, w => w.group.toLowerCase() === 'firearm' && w.hands === 1) >= idx(oneHanded) ? { met: true } : fail();

    // Staff Acrobat: "at least one of the following weapons: staff, ..., or any weapon in the spear or polearm group (...)"
    const listed = text.match(new RegExp(`^${rank}\\s+with\\s+at\\s+least\\s+one\\s+of\\s+the\\s+following\\s+weapons:\\s*(.+?),?\\s+or\\s+any\\s+weapon\\s+in\\s+the\\s+(.+?)\\s+group\\b`, 'i'));
    if (listed) {
        const names = listed[2].split(/,\s*/).map(weaponSlug);
        const groups = listed[3].split(/\s+or\s+/);
        return bestWeaponRankIdx(character, w => names.includes(weaponSlug(w.name)) || groups.includes(w.group.toLowerCase())) >= idx(listed) ? { met: true } : fail();
    }

    // Unconventional Expertise: the weapon picked in the Unconventional Weaponry feat
    const unconventional = text.match(new RegExp(`^${rank}\\s+(?:in|with)\\s+the\\s+weapon\\s+you\\s+chose\\s+for\\s+unconventional\\s+weaponry$`, 'i'));
    if (unconventional) {
        const feat = getActiveFeats(character).find(f => featIdToSlug(f.featId) === 'unconventional-weaponry');
        if (!feat) return fail();
        const weapon = feat.choices?.[0] ? findWeaponByPrereqName(feat.choices[0]) : undefined;
        if (!weapon) return { met: true, warnings: [prereq] };
        return getWeaponProficiencyIndexForWeapon(character, weapon) >= idx(unconventional) ? { met: true } : fail();
    }

    // "trained in sawtooth sabres", "trained in clan daggers", "trained in butterfly swords": specific weapons by name
    const specific = text.match(new RegExp(`^${rank}\\s+(?:in|with)\\s+(.+)$`, 'i'));
    if (specific) {
        const items = specific[2].split(/\s*,\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+/).map(s => s.trim()).filter(Boolean);
        const weapons = items.map(findWeaponByPrereqName);
        if (items.length === 0 || weapons.some(w => !w)) return null;
        const ranks = weapons.map(w => getWeaponProficiencyIndexForWeapon(character, w!));
        const needed = idx(specific);
        return (/\s+or\s+/.test(specific[2]) ? ranks.some(r => r >= needed) : ranks.every(r => r >= needed)) ? { met: true } : fail();
    }
    return null;
}

/** Weapon named in a prerequisite ("sawtooth sabres", "clan daggers"): British spelling and plural accepted. */
export function findWeaponByPrereqName(name: string): ReturnType<typeof getWeapons>[number] | undefined {
    const base = weaponSlug(name.replace(/sabre/gi, 'saber'));
    const candidates = new Set([base, base.replace(/s$/, ''), base.replace(/es$/, '')]);
    const index = weaponsBySlug();
    // First weapon (data order) matching any candidate, like the former linear find
    let best: { weapon: ReturnType<typeof getWeapons>[number]; order: number } | undefined;
    for (const slug of candidates) {
        const hit = index.get(slug);
        if (hit && (!best || hit.order < best.order)) best = hit;
    }
    return best?.weapon;
}

let weaponSlugIndex: { source: ReturnType<typeof getWeapons>; map: Map<string, { weapon: ReturnType<typeof getWeapons>[number]; order: number }> } | undefined;

/** slug -> first weapon with that slug; rebuilt only when the weapon list changes (prerequisites are checked for every feat on each plan rebuild). */
function weaponsBySlug() {
    const source = getWeapons();
    if (weaponSlugIndex?.source === source) return weaponSlugIndex.map;
    const map = new Map<string, { weapon: ReturnType<typeof getWeapons>[number]; order: number }>();
    source.forEach((weapon, order) => {
        const slug = weaponSlug(weapon.name);
        if (!map.has(slug)) map.set(slug, { weapon, order });
    });
    weaponSlugIndex = { source, map };
    return map;
}

/**
 * Check if character has required skill proficiency
 *
 * Versatile Performance: If the character has Versatile Performance feat,
 * Performance proficiency can substitute for Deception, Diplomacy, or Intimidation
 * when checking prerequisites.
 */
function checkSkillProficiency(
    skillName: string,
    requiredProf: Proficiency,
    character: Character
): SinglePrereqResult {
    // "expert in any Lore skill" / "a Lore": any named Lore (stored as "<Subject> Lore" or "Lore: <Subject>") at that rank
    if (ANY_LORE_PATTERN.test(skillName.trim().toLowerCase())) {
        const requiredLoreIdx = PROFICIENCY_ORDER.indexOf(requiredProf);
        const hasLore = (character.skills ?? []).some(s =>
            isNamedLoreSkill(s.name) && PROFICIENCY_ORDER.indexOf(s.proficiency) >= requiredLoreIdx);
        return hasLore ? { met: true } : { met: false, reason: `Requires ${requiredProf} in any Lore skill` };
    }
    // "trained in Lore about a specific terrain": any terrain Lore at that rank, whoever granted it
    if (TERRAIN_LORE_PATTERN.test(skillName.trim().toLowerCase())) {
        const requiredLoreIdx = PROFICIENCY_ORDER.indexOf(requiredProf);
        const hasTerrainLore = (character.skills ?? []).some(s =>
            isTerrainLoreName(s.name) && PROFICIENCY_ORDER.indexOf(s.proficiency) >= requiredLoreIdx);
        return hasTerrainLore ? { met: true } : { met: false, reason: `Requires ${requiredProf} in a Lore about a specific terrain` };
    }
    const charSkill = character.skills.find(s =>
        s.name.toLowerCase() === skillName ||
        SKILL_ALIASES[skillName] === s.name.toLowerCase()
    );

    const currentProf = charSkill?.proficiency || 'untrained';
    const currentIdx = PROFICIENCY_ORDER.indexOf(currentProf);
    const requiredIdx = PROFICIENCY_ORDER.indexOf(requiredProf);

    if (currentIdx >= requiredIdx) {
        return { met: true };
    }

    return {
        met: false,
        reason: `Requires ${requiredProf} in ${skillName}`,
    };
}

/**
 * Check if character has required saving throw proficiency
 */
function checkSaveProficiency(
    saveName: string,
    requiredProf: Proficiency,
    character: Character
): SinglePrereqResult {
    // Map save names to character.saves properties
    const saveMap: Record<string, keyof typeof character.saves> = {
        'fortitude': 'fortitude',
        'fort': 'fortitude',
        'reflex': 'reflex',
        'ref': 'reflex',
        'will': 'will',
    };

    const saveKey = saveMap[saveName.toLowerCase()];
    if (!saveKey) {
        // If we can't map it, assume it's met to avoid false negatives
        return { met: true };
    }

    const currentProf = character.saves?.[saveKey] || 'untrained';
    const currentIdx = PROFICIENCY_ORDER.indexOf(currentProf);
    const requiredIdx = PROFICIENCY_ORDER.indexOf(requiredProf);

    if (currentIdx >= requiredIdx) {
        return { met: true };
    }

    return {
        met: false,
        reason: `Requires ${requiredProf} in ${saveName} saves`,
    };
}

/**
 * Check if character has at least one skill at required proficiency level
 */
function checkAtLeastOneSkillProficiency(
    requiredProf: Proficiency,
    character: Character
): SinglePrereqResult {
    const requiredIdx = PROFICIENCY_ORDER.indexOf(requiredProf);

    // Check if any skill meets the required proficiency
    const hasOneSkill = character.skills?.some(skill => {
        const currentIdx = PROFICIENCY_ORDER.indexOf(skill.proficiency);
        return currentIdx >= requiredIdx;
    });

    if (hasOneSkill) {
        return { met: true };
    }

    return {
        met: false,
        reason: `Requires at least one skill ${requiredProf}`,
    };
}

/**
 * Check if character has required proficiency in any Recall Knowledge skill
 * Recall Knowledge skills: Arcana, Crafting, Lore, Medicine, Nature, Occultism, Religion, Society
 */
function checkRecallKnowledgeSkillProficiency(
    requiredProf: Proficiency,
    character: Character
): SinglePrereqResult {
    // Skills that can use Recall Knowledge action
    const recallKnowledgeSkills = [
        'arcana', 'crafting', 'medicine', 'nature', 'occultism', 'religion', 'society',
        'lore' // Covers all Lore skills
    ];

    const requiredIdx = PROFICIENCY_ORDER.indexOf(requiredProf);

    // Check if any Recall Knowledge skill meets the required proficiency
    const hasRecallKnowledgeSkill = character.skills?.some(skill => {
        const skillNameLower = skill.name.toLowerCase();
        const isRecallKnowledgeSkill = recallKnowledgeSkills.some(rkSkill =>
            skillNameLower === rkSkill || skillNameLower.includes(rkSkill)
        );
        if (!isRecallKnowledgeSkill) return false;

        const currentIdx = PROFICIENCY_ORDER.indexOf(skill.proficiency);
        return currentIdx >= requiredIdx;
    });

    if (hasRecallKnowledgeSkill) {
        return { met: true };
    }

    return {
        met: false,
        reason: `Requires ${requiredProf} in a skill with the Recall Knowledge action`,
    };
}

/**
 * Extract skill name from feat prerequisites (for skill feat filtering)
 */
export function extractSkillFromPrerequisites(prerequisites: string[]): string | null {
    for (const prereq of prerequisites) {
        const match = prereq.match(/(trained|expert|master|legendary)\s+in\s+(\w+)/i);
        if (match) {
            return match[2].toLowerCase();
        }
    }
    return null;
}
