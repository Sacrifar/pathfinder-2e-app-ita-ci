/**
 * Archetype Dedication Constraint Utilities
 * Handles the Pathfinder 2e rule: After taking an Archetype Dedication feat,
 * you must take 2 feats from that archetype before taking another dedication.
 */

import { Character, type CharacterFeat } from '../types';
import { getFeats, LoadedFeat, getFeatById } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classMetadata';
import { FORM_LOCK, isNativeClassPick } from './dedicationRequirements';
import { getDedicationRuleException } from '../data/dedicationRuleExceptions';
import { getClassArchetypeDedications, isClassArchetypeDedicationGrant } from './classArchetypeDedication';
import { getAdditionalFeatOffer, isAdditionalFeatOfArchetype, isAnyAdditionalFeat } from '../data/archetypeAdditionalFeats';
import { getCustomClassById } from './customPack';
import { getActiveFeats, getOwnedFeatEntries, isInactiveSecondClassGrant } from './featSlotUsage';
import { featAliases, grantedChoiceFlag, planGrantedFeatRemoval } from './grantOwnership';
import { isBackgroundOwnEntry } from './backgroundOwnEntry';
import { getFeatChoiceValue, parseGrantedItems } from './featChoiceParsing';
import { resolveGrantedFeat } from './originGrants';
import { fixedGrantedLore } from './grantedLore';
import { normalizeLoreName } from './ancestryBackgroundEffects';

// Cache for the UUID to name-based ID mapping
let uuidToNameIdMap: Record<string, string> | null = null;
let uuidMapSource: LoadedFeat[] | undefined;

/**
 * Build a mapping from old UUID-based IDs to new name-based IDs
 * This is used for migrating characters that have feats stored with UUID IDs
 * NOTE: Uses rawId from already-loaded feats instead of re-loading JSON files
 */
function buildUuidToNameIdMap(): Record<string, string> {
    const allFeats = getFeats();
    if (uuidToNameIdMap && uuidMapSource === allFeats) {
        return uuidToNameIdMap;
    }

    const map: Record<string, string> = {};
    uuidMapSource = allFeats;

    // Build map using the rawId property already available in loaded feats
    // This avoids loading 5,800+ JSON files again
    for (const feat of allFeats) {
        if (feat.rawId && feat.id !== 'keep-up-the-good-fight') {
            map[feat.rawId] = feat.id;
        }
    }

    uuidToNameIdMap = map;
    return map;
}

/**
 * Migrate a character's feat IDs from old UUID-based format to new name-based format
 * This ensures that feats stored with old UUID IDs can still be displayed correctly
 */
export function migrateFeatIds(character: Character): Character {
    const updated = { ...character };

    if (!updated.feats || updated.feats.length === 0) {
        return updated;
    }

    const uuidMap = buildUuidToNameIdMap();
    let hasMigrated = false;

    // Migrate all feat IDs in the character's feat list
    const migratedFeats = updated.feats.map(feat => {
        // Two different feats share this slug. Preserve explicit IDs and disambiguate old saves by slot.
        if (feat.featId === 'keep-up-the-good-fight') {
            const slot = feat.slotType ?? feat.source;
            const owner = slot === 'secondClass' ? character.secondaryClassId : slot === 'class' ? character.classId : undefined;
            const guardian = owner && getClassNameById(owner) === 'Guardian'
                || character.feats.filter(f => f.featId === feat.featId).length > 1;
            hasMigrated = true;
            return { ...feat, featId: guardian ? 'DYayudEG8sZRB3Ot' : 'xdv75qkv5TOFlHmM' };
        }
        // If this feat ID is in the UUID map, replace it with the name-based ID
        if (uuidMap[feat.featId]) {
            hasMigrated = true;
            return {
                ...feat,
                featId: uuidMap[feat.featId]
            };
        }
        return feat;
    });

    if (hasMigrated) {
        updated.feats = migratedFeats;
    }

    // Before addMissingRepeatableGrants runs, count the old copies already carrying a player's pick.
    updated.feats = linkLegacyGrants(updated);
    return updated;
}

export interface ArchetypeDedicationInfo {
    archetypeName: string;
    dedicationLevel: number;
    featsCount: number;
    remainingFeatsNeeded: number;
}

/**
 * Check if a feat is an Archetype Dedication feat
 */
export function isArchetypeDedication(feat: LoadedFeat): boolean {
    const name = feat.name.toLowerCase();
    if (!name.endsWith(' dedication')) return false; // not "Dedication to the Five" / halfling "Unassuming Dedication"
    const traits = feat.traits.map(t => t.toLowerCase());
    // Standard archetypes carry `archetype`; Sanguimancer only `dedication`; the mythic destiny archetypes
    // (Archfiend, Godling, Wildspell...) carry `destiny` + `mythic`. Halfling's Unassuming Dedication has none of them.
    return traits.includes('archetype') || traits.includes('dedication') || (traits.includes('destiny') && traits.includes('mythic'));
}

/**
 * Extract the archetype name from a dedication feat name
 * e.g., "Bastion Dedication" -> "bastion"
 */
export function getArchetypeNameFromDedication(featName: string): string {
    return featName.toLowerCase().replace('dedication', '').trim();
}

/**
 * Item archetypes (artifacts) have no Dedication: their level-2 feat is the entry point, and the archetype is
 * not subject to the two-feat rule of Dedications. Entry feat name -> archetype name (lowercase).
 */
export const ARCHETYPE_ENTRY_FEATS: Readonly<Record<string, string>> = {
    'First Frost': 'gelid shard',
    'Spectral Dagger': 'splinter of finality',
    'Ursine Avenger Form': 'ursine avenger hood',
};

/** The entry feat of an item archetype (no Dedication), if this feat is one. */
export function isArchetypeEntryFeat(feat: LoadedFeat): boolean {
    return !!feat.archetypeFolder && ARCHETYPE_ENTRY_FEATS[feat.name] !== undefined && feat.traits.some(t => t.toLowerCase() === 'archetype');
}

/** True for an item archetype (lowercase name, e.g. "gelid shard"). */
export function isItemArchetype(archetypeNameLower: string): boolean {
    return Object.values(ARCHETYPE_ENTRY_FEATS).includes(archetypeNameLower);
}

/** Archetype of a Dedication or of an item archetype's entry feat (lowercase). */
export function archetypeNameOfEntry(feat: LoadedFeat): string {
    return isArchetypeEntryFeat(feat) ? ARCHETYPE_ENTRY_FEATS[feat.name] : getArchetypeNameFromDedication(feat.name);
}

let dedicationFolderByArchetype: Map<string, string> | null = null;
let dedicationFolderSource: LoadedFeat[] | null = null;

/** Archetype name ("war mage") -> folder its Dedication is filed in under `feats/archetype/`. */
function getDedicationFolder(archetypeNameLower: string): string | undefined {
    const feats = getFeats();
    if (!dedicationFolderByArchetype || dedicationFolderSource !== feats) {
        dedicationFolderByArchetype = new Map();
        for (const f of feats) {
            if (f.archetypeFolder && isArchetypeDedication(f)) dedicationFolderByArchetype.set(getArchetypeNameFromDedication(f.name), f.archetypeFolder);
            else if (isArchetypeEntryFeat(f)) dedicationFolderByArchetype.set(ARCHETYPE_ENTRY_FEATS[f.name], f.archetypeFolder!);
        }
        dedicationFolderSource = feats;
    }
    return dedicationFolderByArchetype.get(archetypeNameLower);
}

/** True when the prerequisite names exactly that Dedication (a clause of the text), not a longer one ending in the same words. */
function namesDedication(prerequisite: string, dedicationNameLower: string): boolean {
    return prerequisite.toLowerCase().split(/\s*(?:[;,]|\s+or\s+|\s+and\s+)\s*/).some(clause => {
        const text = clause.trim();
        return text === dedicationNameLower || text.startsWith(`${dedicationNameLower} `) || text.startsWith(`${dedicationNameLower}(`);
    });
}

let featsByLowerName: Map<string, LoadedFeat[]> | null = null;
let featsByLowerNameSource: LoadedFeat[] | null = null;

/** Feats with that lowercase name, in data order (index: the prerequisite chain walk used to scan every feat per prerequisite). */
function featsWithLowerName(nameLower: string): LoadedFeat[] {
    const feats = getFeats();
    if (!featsByLowerName || featsByLowerNameSource !== feats) {
        featsByLowerName = new Map();
        for (const f of feats) {
            const key = f.name.toLowerCase();
            const list = featsByLowerName.get(key);
            if (list) list.push(f); else featsByLowerName.set(key, [f]);
        }
        featsByLowerNameSource = feats;
    }
    return featsByLowerName.get(nameLower) ?? [];
}

/**
 * Check if a feat belongs to a specific archetype
 * This checks if the feat has the archetype's name as a trait,
 * or if the feat name starts with the archetype name,
 * or if the feat has the archetype's dedication as a prerequisite
 */
export function isFeatOfArchetype(feat: LoadedFeat, archetypeName: string, depth = 0, allowAdditional = true): boolean {
    const archNameLower = archetypeName.toLowerCase().trim();
    const featTraits = feat.traits.map(t => t.toLowerCase());

    // Additional Feats the archetype offers as its own (Wrestler: Crushing Grab, Palatine Detective: Cast Out...).
    // `allowAdditional` false for an owned feat taken natively: the Monk's own class-slot Crushing Grab
    // is no feat of the Wrestler archetype (it must not count toward the Dedication or go with it when removed).
    if (allowAdditional && isAdditionalFeatOfArchetype(feat.name, archNameLower)) return true;

    // Only archetype feats belong to an archetype: class/skill/ancestry feats also carry class or ancestry
    // traits (Reach Spell has `wizard`), and must never be counted or deleted with a dedication.
    // Mythic destiny archetypes (Archfiend...) tag their feats `mythic` instead, but only those filed in an archetype folder:
    // the general mythic feats (Avenger of Envy...) must never be taken for archetype feats by name.
    if (!featTraits.includes('archetype') && !(featTraits.includes('mythic') && feat.archetypeFolder)) return false;

    // The feat has the archetype name as a trait
    if (featTraits.includes(archNameLower) && !(feat.id === FORM_LOCK && archNameLower === 'monk')) return true;

    // Filed in the folder of the archetype's Dedication (authoritative: covers feats whose prerequisite is a general
    // feat or a long chain, e.g. War Mage's Battlefield Arcana after Steady Spellcasting)
    if (feat.archetypeFolder && feat.archetypeFolder === getDedicationFolder(archNameLower)) return true;

    // The feat name starts with the archetype name as a whole word ("Marshall ..." is not "marshal")
    const featNameLower = feat.name.toLowerCase();
    const escaped = archNameLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`^${escaped}(?![a-z])`).test(featNameLower)) return true;

    // The feat has the archetype's dedication as a prerequisite (e.g. "Herbalist Dedication")
    const dedicationName = `${archNameLower} dedication`;
    // (whole phrase: "Avenging Runelord Dedication" is not "Runelord Dedication")
    if (feat.prerequisites.some(prereq => namesDedication(prereq, dedicationName))) return true;

    // A higher feat of the archetype names a lower one as prerequisite (Advanced Trickery needs Basic Trickery)
    if (depth >= 3) return false;
    return feat.prerequisites.some(prereq => {
        const prereqName = prereq.trim().toLowerCase();
        const lower = featsWithLowerName(prereqName).find(f => f.id !== feat.id);
        return !!lower && isFeatOfArchetype(lower, archetypeName, depth + 1, allowAdditional);
    });
}

/**
 * Class archetypes (Palatine Detective, Spellshot...) force their Dedication as the 2nd-level class feat. Provisional
 * decision (2026-11-08, from Pathbuilder): that Dedication does NOT open the two-feat requirement. Flip this constant
 * (or pass `countClassArchetypeDedications`) to count it again; lot 2b adds the automatic grant on top of this hook.
 */
export const CLASS_ARCHETYPE_DEDICATION_COUNTS_IN_RULE = false;

export interface DedicationConstraintOptions {
    /** Class archetype Dedications open the requirement too (default: CLASS_ARCHETYPE_DEDICATION_COUNTS_IN_RULE). */
    countClassArchetypeDedications?: boolean;
}

function countClassDedications(options?: DedicationConstraintOptions): boolean {
    return options?.countClassArchetypeDedications ?? CLASS_ARCHETYPE_DEDICATION_COUNTS_IN_RULE;
}

function isTrackedEntry(entry: CharacterFeat, options?: DedicationConstraintOptions): boolean {
    return countClassDedications(options) || !isClassArchetypeDedicationGrant(entry.grantedBy);
}

type DedicationTracking = NonNullable<Character['archetypeDedications']>;

let dedicationFeatByArchetype: Map<string, LoadedFeat> | null = null;
let dedicationFeatSource: LoadedFeat[] | null = null;

/** The Dedication feat of an archetype (lowercase name, e.g. "palatine detective"). */
function getDedicationFeatOfArchetype(archetypeNameLower: string): LoadedFeat | undefined {
    const feats = getFeats();
    if (!dedicationFeatByArchetype || dedicationFeatSource !== feats) {
        dedicationFeatByArchetype = new Map();
        for (const f of feats) if (isArchetypeDedication(f) && !dedicationFeatByArchetype.has(getArchetypeNameFromDedication(f.name))) dedicationFeatByArchetype.set(getArchetypeNameFromDedication(f.name), f);
        dedicationFeatSource = feats;
    }
    return dedicationFeatByArchetype.get(archetypeNameLower);
}

/**
 * Display name of an archetype in messages ("fighter" -> "Guerriero" in Italian, "Fighter" in English). It comes from
 * the Dedication feat of the archetype, "Dedizione del Guerriero" minus the Italian prefix; falls back to the capitalised slug.
 */
export function localizeArchetypeName(archetypeNameLower: string, getName: (feat: LoadedFeat) => string, language: string): string {
    const capitalised = archetypeNameLower.replace(/(^|\s)([a-z])/g, (_m, sp: string, ch: string) => sp + ch.toUpperCase());
    const dedication = getDedicationFeatOfArchetype(archetypeNameLower);
    if (!dedication) return capitalised;
    if (language !== 'it') return capitalised;
    const localized = getName(dedication);
    const stripped = localized.replace(/^Dedizione\s+(?:(?:del|dello|della|dei|degli|delle|di)\s+|(?:dell|d)['’]\s*)?/i, '').trim();
    return stripped && stripped !== localized ? stripped : capitalised;
}

/** A class archetype Dedication (traits `class` + dedication: Palatine Detective, Spellshot...). */
export function isClassArchetypeDedication(feat: LoadedFeat): boolean {
    return isArchetypeDedication(feat) && feat.traits.some(t => t.toLowerCase() === 'class');
}

/**
 * A mythic destiny Dedication (Archfiend, Godling, Wildspell...: traits `destiny` + `mythic`, level 12). Decision 2026-11-08
 * (War of Immortals): destiny feats are not `dedication`-trait feats, so the two-feat rule does not apply to them: they
 * neither open a requirement nor are blocked by an open one. A character can only have ONE mythic destiny (see
 * getMythicDestinies).
 */
export function isMythicDestinyDedication(feat: LoadedFeat): boolean {
    if (!isArchetypeDedication(feat)) return false;
    const traits = feat.traits.map(t => t.toLowerCase());
    return traits.includes('destiny') && traits.includes('mythic');
}

/**
 * Archetype names (lower case) of the mythic destiny Dedications of a character, in the order they were taken.
 * Inactive archetype-slot Dedications (Free Archetype off) do not count, like feats above the level.
 */
export function getMythicDestinies(character: Character): string[] {
    const destinies: string[] = [];
    for (const charFeat of [...getActiveFeats(character)].sort((a, b) => a.level - b.level)) {
        const feat = getFeatById(charFeat.featId);
        if (!feat || !isMythicDestinyDedication(feat)) continue;
        const name = getArchetypeNameFromDedication(feat.name);
        if (!destinies.includes(name)) destinies.push(name);
    }
    return destinies;
}

/**
 * Non-blocking notice "only one mythic destiny": the destinies of the character when it has more than one, else [].
 * The first is the one the character keeps by the rules, the others are the extra ones.
 */
export function findExtraMythicDestinies(character: Character): string[] {
    const destinies = getMythicDestinies(character);
    return destinies.length > 1 ? destinies : [];
}

/** True when taking this feat would give the character a second, different mythic destiny. */
export function isSecondMythicDestiny(character: Character, feat: LoadedFeat): boolean {
    if (!isMythicDestinyDedication(feat)) return false;
    const own = getArchetypeNameFromDedication(feat.name);
    return getMythicDestinies(character).some(d => d !== own);
}

/** Feats counted toward `archName`'s requirement: the pooled archetypes of its exception are counted too. */
function effectiveFeatsCount(tracking: DedicationTracking, archName: string): number {
    const own = tracking[archName]?.featsCount ?? 0;
    const linked = (getDedicationRuleException(archName)?.countsFromArchetypes ?? [])
        .reduce((sum, other) => sum + (tracking[other]?.featsCount ?? 0), 0);
    return own + linked;
}

/** Every Dedication requirement that is still open in a tracking record (insertion order). */
function openConstraintsOf(tracking: DedicationTracking | undefined, options: DedicationConstraintOptions = {}): ArchetypeDedicationInfo[] {
    if (!tracking) return [];
    const countClass = countClassDedications(options);
    const open: ArchetypeDedicationInfo[] = [];
    for (const [archName, info] of Object.entries(tracking)) {
        // Item archetypes (Gelid Shard...) have no Dedication and are not subject to the two-feat rule
        if (isItemArchetype(archName)) continue;
        if (!countClass) {
            const dedication = getDedicationFeatOfArchetype(archName);
            if (dedication && isClassArchetypeDedication(dedication)) continue;
        }
        // Mythic destinies are outside the two-feat rule (decision 2026-11-08, War of Immortals)
        const destinyDedication = getDedicationFeatOfArchetype(archName);
        if (destinyDedication && isMythicDestinyDedication(destinyDedication)) continue;
        const featsRequired = getDedicationRuleException(archName)?.featsRequired ?? 2;
        const remaining = Math.max(0, featsRequired - effectiveFeatsCount(tracking, archName) + 1); // +1 because the Dedication counts
        if (remaining > 0) {
            open.push({
                archetypeName: archName,
                dedicationLevel: info.dedicationLevel,
                featsCount: effectiveFeatsCount(tracking, archName),
                remainingFeatsNeeded: remaining,
            });
        }
    }
    return open;
}

/**
 * All the Dedication requirements still open for a character: after a Dedication you need two other feats of its
 * archetype (or the number / pooled archetypes its exception in dedicationRuleExceptions.ts says) before another
 * Dedication. Exceptions can leave more than one archetype open at the same time.
 */
export function getOpenDedicationConstraints(character: Character, options?: DedicationConstraintOptions): ArchetypeDedicationInfo[] {
    return openConstraintsOf(character.archetypeDedications, options);
}

/**
 * Get active archetype dedication constraint for a character: the first requirement still open, or null.
 * (With exceptions several can be open: see getOpenDedicationConstraints.)
 */
export function getActiveDedicationConstraint(character: Character, options?: DedicationConstraintOptions): ArchetypeDedicationInfo | null {
    return getOpenDedicationConstraints(character, options)[0] ?? null;
}

/** True when `candidate` (lower-case archetype name) may be entered while the open requirement `open` is not complete. */
function isDedicationAllowedByConstraint(open: ArchetypeDedicationInfo, candidate: string): boolean {
    if (candidate === open.archetypeName) return true;
    return (getDedicationRuleException(open.archetypeName)?.exemptDedications ?? []).includes(candidate);
}

/** Filter once for both ownership and simulation. A pick can precede its same-level Dedication in storage. */
function dedicationPlan(active: CharacterFeat[], warnings?: DedicationConstraintOptions) {
    const entries = active.filter(entry => isTrackedEntry(entry, warnings));
    const tracking: DedicationTracking = {};
    for (const entry of [...entries].sort((a, b) => a.level - b.level)) {
        const feat = getFeatById(entry.featId);
        if (!feat || !(isArchetypeDedication(feat) || isArchetypeEntryFeat(feat))) continue;
        tracking[archetypeNameOfEntry(feat)] ??= { dedicationLevel: entry.level, featsCount: 1 };
    }
    return { entries, dedications: tracking, warnings };
}

/** Ordinary membership wins in every slot, including older picks below the printed level.
 * Only infer an Additional Feat offer when no owned archetype claims the feat directly. */
function owningArchetype(character: Character, entry: CharacterFeat, feat: LoadedFeat, tracking: DedicationTracking): string | undefined {
    if (isNativeClassPick(feat.id, character, entry)) return undefined;
    const names = Object.keys(tracking).filter(name => tracking[name].dedicationLevel <= entry.level);
    const ordinary = names.find(name => isFeatOfArchetype(feat, name, 0, false));
    if (ordinary || !isAnyAdditionalFeat(feat.name)) return ordinary;
    if (entry.slotType !== 'archetype') {
        if (entry.slotType && entry.slotType !== 'class' && entry.slotType !== 'secondClass') return undefined;
        if (entry.grantedBy || entry.source === 'bonus' || entry.source === 'heritage') return undefined;
        const classId = entry.slotType === 'secondClass' ? character.secondaryClassId : character.classId;
        const custom = getCustomClassById(classId);
        const name = (custom?.name ?? (classId && getClassNameById(classId)))?.toLowerCase();
        if (feat.traits.some(t => t.toLowerCase() === name || custom?.additionalFeatTraits?.includes(t.toLowerCase()))) return undefined;
    }
    let owner: string | undefined;
    for (const name of names) {
        const { dedicationLevel } = tracking[name];
        if (owner && tracking[owner].dedicationLevel <= dedicationLevel) continue;
        const offer = getAdditionalFeatOffer(feat.name, [name]);
        if (offer && offer.level <= entry.level) owner = name;
    }
    return owner;
}

/** A feat can belong to the archetype even when the exception excludes it from the count. */
function countsTowardArchetype(feat: LoadedFeat, archName: string): boolean {
    const excluded = getDedicationRuleException(archName)?.nonCountingFeats ?? [];
    return !excluded.includes(feat.id) && !(feat.rawId && excluded.includes(feat.rawId));
}

/**
 * Preview a pick on a tracking record without adding it to the sheet. The actual picker
 * reconciles the entire plan, including the slot and any replacements, in one pass.
 */
export function updateDedicationTrackingOnAdd(
    character: Character,
    newFeat: LoadedFeat,
    featLevel: number
): Character {
    const active = getActiveFeats(character);
    const present = active.some(f => f.level === featLevel && (f.featId === newFeat.id || f.featId === newFeat.rawId));
    const entry: CharacterFeat = { featId: newFeat.id, level: featLevel, source: 'class' };
    const plan = dedicationPlan(present ? active : [entry]);
    const { tracking } = evaluateDedications(character, plan, present ? undefined : character.archetypeDedications);
    return { ...character, archetypeDedications: tracking };
}

/**
 * Update archetype dedication tracking when a feat is removed
 */
export function updateDedicationTrackingOnRemove(
    character: Character,
    removedFeatId: string
): Character {
    const updated = { ...character };

    if (!updated.archetypeDedications) {
        return updated;
    }

    // slug or Foundry _id (the sheet stores either)
    const removedFeat = getFeatById(removedFeatId);

    if (!removedFeat) {
        return updated;
    }

    updated.archetypeDedications = { ...updated.archetypeDedications };
    // If removing a dedication, remove the entire tracking entry
    if (isArchetypeDedication(removedFeat) || isArchetypeEntryFeat(removedFeat)) {
        const archName = archetypeNameOfEntry(removedFeat);
        delete updated.archetypeDedications[archName];
    } else {
        // Callers already removed the entry. Its id alone cannot tell which slot or offer it used.
        return recalculateDedicationTracking(character);
    }

    return updated;
}

/*
 * Regola delle copie. Ogni copia aggiunta ha il grantedBy del suo concedente.
 * La deduplica conserva la scelta già fatta, anche fissa, in qualunque ordine arrivino le fonti.
 * Regola del conteggio. Piano e findIrregularDedications contano con la stessa funzione,
 * in ordine di livello. Un talento precedente alla Dedizione corrente non le appartiene.
 */

/** Resolve the saved pick even on sheets with just the positional choices. A predicate that is false
 * at the current character level does not undo a grant already stored on the sheet. */
function legacyGrants(feat: LoadedFeat, parent?: CharacterFeat) {
    return parseGrantedItems(feat).flatMap(rule => {
        if (rule.type !== 'feat') return [];
        const flag = grantedChoiceFlag(rule.uuid);
        const target = resolveGrantedFeat(flag && parent ? getFeatChoiceValue(parent, feat, flag) : rule.uuid);
        if (!target) return [];
        const lore = target.id === 'additional-lore' ? rule.preselectChoices?.lore ?? fixedGrantedLore(feat.id) : undefined;
        return [{ parent, grantedBy: feat.id, id: target.id, lore }];
    });
}

type LegacyGrant = ReturnType<typeof legacyGrants>[number];

/** Match both ways: a bonus must identify one source, and that source must have room for the matching copies.
 * A saved plan key identifies the parent directly. Otherwise prefer the fixed Lore, then slot type, then level. */
function legacyMatchRank(entry: CharacterFeat, grant: LegacyGrant): number {
    const feat = getFeatById(entry.featId);
    if (feat?.id !== grant.id) return -1;
    const parent = grant.parent;
    if (entry.choiceParentId && parent?.planChoiceId && entry.choiceParentId !== parent.planChoiceId) return -1;
    const lore = grant.lore && getFeatChoiceValue(entry, feat, 'lore');
    if (grant.lore && lore && normalizeLoreName(lore) !== normalizeLoreName(grant.lore)) return -1;
    const key = entry.choiceParentId && entry.choiceParentId === parent?.planChoiceId;
    const slot = entry.slotType && entry.slotType === parent?.slotType;
    const level = parent && entry.level === parent.level;
    if (parent && !key && !lore && !slot && !level) return -1;
    return (key ? 8 : 0) + (lore ? 4 : 0) + (slot ? 2 : 0) + (level ? 1 : 0);
}

/** Rebuild missing links for bonuses a Dedication could have granted, on open or direct removal. */
function linkLegacyGrants(character: Character, removed?: LoadedFeat[], ties?: Map<CharacterFeat, LegacyGrant[]>): CharacterFeat[] {
    const feats = character.feats; // feats-grezzo: ricostruisce i legami anche sopra il livello attuale
    const eligible = feats.filter(f => f.source === 'bonus' && !f.grantedBy
        && !((f.level ?? 1) <= 1 && isBackgroundOwnEntry(character.backgroundId, f)));
    if (!eligible.length) return feats;
    const targets = new Set<string>();
    const owned = getOwnedFeatEntries(character);
    const grants = owned.flatMap(f => {
        const def = getFeatById(f.featId);
        if (!def) return [];
        const claims = legacyGrants(def, f);
        if (removed ? removed.some(r => r.id === def.id) : isArchetypeDedication(def)) {
            claims.forEach(g => targets.add(g.id));
        }
        return claims;
    });
    // Removing a custom slot can take the parent off the sheet before calling us.
    for (const def of removed ?? []) {
        if (owned.some(f => getFeatById(f.featId)?.id === def.id)) continue;
        const claims = legacyGrants(def);
        claims.forEach(g => targets.add(g.id));
        grants.push(...claims);
    }
    if (!targets.size) return feats;
    // Identical GrantItems (Linguist) have a shared capacity. Existing tags consume it first.
    const pending = new Map<LegacyGrant, number>();
    for (const grant of grants) {
        if (!targets.has(grant.id)) continue;
        const same = [...pending.keys()].find(g => g.parent === grant.parent && g.id === grant.id && g.lore === grant.lore);
        pending.set(same ?? grant, (same ? pending.get(same)! : 0) + 1);
    }
    const links = new Map<CharacterFeat, string>();
    const bonuses = [...eligible, ...owned.filter(f => f.source === 'bonus' && f.grantedBy)];
    const matches = bonuses.flatMap(entry => [...pending.keys()].flatMap(grant => {
        if (entry.grantedBy && getFeatById(entry.grantedBy)?.id !== grant.grantedBy) return [];
        const rank = legacyMatchRank(entry, grant);
        return rank < 0 ? [] : [{ entry, grant, rank: rank + (entry.grantedBy ? 16 : 0) }];
    }));
    // Never break a tie by array order. A contested copy or grant also blocks weaker guesses.
    const reserved = new Set<CharacterFeat>();
    for (const rank of [...new Set(matches.map(m => m.rank))].sort((a, b) => b - a)) {
        const group = matches.filter(m => m.rank === rank && pending.has(m.grant) && !reserved.has(m.entry));
        for (const { entry } of group) reserved.add(entry);
        for (const grant of new Set(group.map(m => m.grant))) {
            const candidates = group.filter(m => m.grant === grant);
            const capacity = pending.get(grant)!;
            for (const { entry } of candidates) {
                if (entry.grantedBy) continue;
                // A new tagged copy is not historical evidence for assigning the player's old pick
                // on reopen. Only a removal needs to resolve the remaining capacity by elimination.
                const possible = (removed ? group : matches).filter(m => m.entry === entry && m.rank === rank);
                if (candidates.length <= capacity && possible.length === 1) links.set(entry, grant.grantedBy);
                else ties?.set(entry, possible.map(m => m.grant));
            }
            if (candidates.length >= capacity) pending.delete(grant);
            else pending.set(grant, capacity - candidates.length);
        }
    }
    return links.size ? feats.map(f => links.has(f) ? { ...f, grantedBy: links.get(f) } : f) : feats;
}

/** Resolve the affected grants while both parents are still present, before "Clear" plans the cascade. */
export function linkGrantsForRemoval(character: Character, roots: CharacterFeat[]): CharacterFeat[] {
    const removed = roots.map(f => getFeatById(f.featId)).filter((f): f is LoadedFeat => !!f && isArchetypeDedication(f));
    return removed.length ? linkLegacyGrants(character, removed) : character.feats; // feats-grezzo: comprende anche i posti futuri da svuotare
}

/** A tied legacy bonus covers just one proposal. Prefer covering an empty one, so a preset
 * survives intact. Break equivalent ties by granter id, never by the order of the parents. */
export function completeLegacyGrants(character: Character, missing: Map<CharacterFeat, CharacterFeat>): Character {
    const ties = new Map<CharacterFeat, LegacyGrant[]>();
    linkLegacyGrants(character, undefined, ties);
    const additions = new Set(missing.keys());
    const filled = new Map<CharacterFeat, CharacterFeat>();
    const hasPick = (copy: CharacterFeat) => !!(copy.choices?.some(Boolean) || Object.values(copy.choiceMap ?? {}).some(Boolean));
    // Reserve the matching proposals for existing choices before assigning any empty copies.
    for (const [held, grants] of [...ties].sort(([a], [b]) => Number(hasPick(b)) - Number(hasPick(a)))) {
        const candidates = [...additions].filter(copy => grants.some(g =>
            g.parent === missing.get(copy) && g.id === copy.featId && (!g.lore || g.lore === copy.choiceMap?.lore)));
        const [covered] = candidates.sort((a, b) => Number(hasPick(a)) - Number(hasPick(b))
            || a.grantedBy!.localeCompare(b.grantedBy!));
        if (!covered) continue;
        additions.delete(covered);
        // Even when every proposal fixes a choice, an empty row can hold one of them.
        // Preserve the row's plan key and take the source, slot and choices from the proposal.
        if (!hasPick(held)) filled.set(held, { ...held, ...covered });
    }
    if (!filled.size && !additions.size) return character;
    const feats = character.feats.map(f => filled.get(f) ?? f); // feats-grezzo: completa anche le copie dei livelli futuri
    return { ...character, feats: [...feats, ...additions] };
}

/**
 * Remove an archetype dedication and ALL its associated feats
 * This is used when completely removing a dedication from the character
 */
export function removeDedicationAndArchetypeFeats(
    character: Character,
    dedicationFeatId: string
): { character: Character; removedFeatIds: string[] } {
    const dedicationFeat = getFeatById(dedicationFeatId);

    // Item archetypes (Gelid Shard...) have no Dedication: removing their entry feat removes the whole archetype
    if (!dedicationFeat || !(isArchetypeDedication(dedicationFeat) || isArchetypeEntryFeat(dedicationFeat))) {
        return { character, removedFeatIds: [] };
    }

    const archName = archetypeNameOfEntry(dedicationFeat);

    // The archetype's own feats (other archetypes' dedications stay)
    const feats = linkLegacyGrants(character, [dedicationFeat]);
    // The only visible Dedication can be a manual copy covering another feat's grant.
    // In that case the archetype itself stays, including its other picks.
    const owned = getOwnedFeatEntries(character, feats);
    const dedications = owned.filter(f => getFeatById(f.featId)?.id === dedicationFeat.id);
    if (dedications.length) {
        const plan = planGrantedFeatRemoval({ ...character, feats }, dedications);
        if (dedications.some(f => plan.restored.has(f))) {
            return {
                character: reconcileDedicationTracking({ ...character, feats: plan.feats }),
                removedFeatIds: plan.removed.map(f => f.featId),
            };
        }
    }
    const { dedications: tracking } = dedicationPlan(getActiveFeats(character));
    // Even an untracked sheet still identifies the archetype.
    tracking[archName] ??= character.archetypeDedications?.[archName] ?? { dedicationLevel: dedicationFeat.level, featsCount: 1 };
    const roots = owned.filter(charFeat => {
        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat) return false;
        if (isArchetypeDedication(feat) || isArchetypeEntryFeat(feat)) return archetypeNameOfEntry(feat) === archName;
        return owningArchetype(character, charFeat, feat, tracking) === archName;
    });
    // And what those very entries granted, transitively (Vigilante: Social Purview grants Acrobat Dedication, which grants
    // more). Same rule as removing a single feat from the sheet; the caller may have taken the Dedication off already
    const parents = roots.some(f => getFeatById(f.featId)?.id === dedicationFeat.id)
        ? roots : [...roots, { featId: dedicationFeat.id, level: dedicationFeat.level, source: 'class' as const }];
    const { removed: given, restored, feats: remaining } = planGrantedFeatRemoval({ ...character, feats }, parents);
    const keptIds = new Set(getOwnedFeatEntries(character, remaining).flatMap(f => featAliases(f.featId)));
    const removedFeatIds = [...new Set([dedicationFeatId, ...[...roots, ...given].map(f => f.featId)])]
        .filter(id => !keptIds.has(id));

    // Update character
    let updatedCharacter: Character = {
        ...character,
        feats: remaining,
        archetypeDedications: { ...character.archetypeDedications },
    };

    // Remove the archetype dedication tracking
    delete updatedCharacter.archetypeDedications![archName];
    // A cascade may also have removed other dedications and archetype feats: rebuild the counters
    if (given.length || restored.size) updatedCharacter = recalculateDedicationTracking(updatedCharacter);

    return { character: updatedCharacter, removedFeatIds };
}

/**
 * Removes ONE copy of a Dedication that is stored more than once (a hand-picked copy next to the one granted by a
 * class feature, e.g. Eldritch Trickster): only that entry goes, the archetype's other feats stay and so does the
 * granted copy. Returns null when the Dedication is not duplicated: the caller then removes the whole archetype.
 * `preferredIndex` (index in `character.feats`) picks the copy when it is one of them; otherwise the last copy
 * that is not granted (`grantedBy`), otherwise the last one.
 */
export function removeSingleDedicationEntry(character: Character, featId: string, preferredIndex?: number): Character | null {
    const def = getFeatById(featId);
    const ids = [featId, def?.id, def?.rawId].filter((x): x is string => !!x);
    const idxs = character.feats.flatMap((f, i) => ids.includes(f.featId) && !isInactiveSecondClassGrant(character, f) ? [i] : []);
    if (idxs.length < 2) return null;
    let target = preferredIndex !== undefined && idxs.includes(preferredIndex) ? preferredIndex : undefined;
    if (target === undefined) {
        const manual = idxs.filter(i => !character.feats[i].grantedBy);
        target = (manual.length ? manual : idxs)[(manual.length ? manual : idxs).length - 1];
    }
    const { feats } = planGrantedFeatRemoval(character, [character.feats[target]]);
    return reconcileDedicationTracking({ ...character, feats });
}

export interface DedicationRuleCheck {
    /** Always true: an irregular Dedication is a warning, never a block (user decision 2026-11-08). */
    allowed: true;
    /** True when the feat is a Dedication that breaks the two-feat rule. */
    irregular: boolean;
    /** English description of the warning (the UI builds its own localized text from `constraints`). */
    reason?: string;
    /** The open requirements the Dedication does not respect. */
    constraints?: ArchetypeDedicationInfo[];
}

/** Open requirements that a Dedication of `candidate` (lower-case archetype) does not respect, given a tracking record. */
function unrespectedConstraints(
    tracking: DedicationTracking | undefined, candidate: string, options?: DedicationConstraintOptions,
): ArchetypeDedicationInfo[] {
    return openConstraintsOf(tracking, options).filter(open => !isDedicationAllowedByConstraint(open, candidate));
}

/** Whether a feat is subject to the two-feat rule (only Dedications are; class archetype ones follow the provisional flag). */
function isRuleSubject(feat: LoadedFeat, options?: DedicationConstraintOptions): boolean {
    if (isArchetypeEntryFeat(feat) || !isArchetypeDedication(feat) || isMythicDestinyDedication(feat)) return false;
    return countClassDedications(options) || !isClassArchetypeDedication(feat);
}

/**
 * Dedication rule check for a feat about to be selected (Player Core 2 p.173): a Dedication taken while another
 * archetype still needs feats is IRREGULAR. It is reported, not blocked: `allowed` is always true.
 * Exceptions (dedicationRuleExceptions.ts) and the variant `freeArchetypeIgnoreDedicationRestriction` make it regular.
 * Feats of other archetypes are not subject to the rule (they already need their own Dedication).
 */
export function canSelectFeatWithDedicationConstraint(
    character: Character,
    feat: LoadedFeat,
    _featLevel: number,
    options?: DedicationConstraintOptions,
): DedicationRuleCheck {
    // Free Archetype variant that drops the two-feat restriction: nothing to report
    if (character.variantRules?.freeArchetypeIgnoreDedicationRestriction) return { allowed: true, irregular: false };
    if (!isRuleSubject(feat, options)) return { allowed: true, irregular: false };

    const broken = unrespectedConstraints(character.archetypeDedications, getArchetypeNameFromDedication(feat.name), options);
    if (broken.length === 0) return { allowed: true, irregular: false };
    // Feats of the same level can be picked in any order: the open requirement may be one that this very Dedication
    // satisfies (Horatio, level 6: Eldritch Archer already picked, then Scrollmaster, which completes Pathfinder Agent)
    const sameLevel = sameLevelReorderingResult(character, feat, _featLevel, options);
    if (sameLevel && sameLevel.length === 0) return { allowed: true, irregular: false };
    if (sameLevel) {
        return {
            allowed: true,
            irregular: true,
            constraints: sameLevel,
            reason: sameLevel.map(c => `${c.archetypeName} needs ${c.remainingFeatsNeeded} more feat(s)`).join('; '),
        };
    }
    return {
        allowed: true,
        irregular: true,
        constraints: broken,
        reason: broken.map(c => `${c.archetypeName} needs ${c.remainingFeatsNeeded} more feat(s)`).join('; '),
    };
}

/**
 * Whole-build check for a Dedication about to be picked at `featLevel`, used when the tracking record says it is
 * irregular. Only meaningful when the level already holds other archetype feats (otherwise there is no other order):
 * returns null when it does not apply, [] when some order of that level makes the new Dedication (and every other
 * Dedication) regular, or the constraints it breaks in the most favourable order.
 */
function sameLevelReorderingResult(
    character: Character, feat: LoadedFeat, featLevel: number, options: DedicationConstraintOptions = {},
): ArchetypeDedicationInfo[] | null {
    const sameId = (id: string) => id === feat.id || (!!feat.rawId && id === feat.rawId);
    const others = getActiveFeats(character).filter(f => !sameId(f.featId));
    const plan = dedicationPlan(others, options);
    const hasSameLevelArchetypeFeat = plan.entries.some(f => {
        if (f.level !== featLevel) return false;
        const loaded = getFeatById(f.featId);
        return !!loaded && (isArchetypeDedication(loaded) || isArchetypeEntryFeat(loaded) || loaded.traits.some(t => t.toLowerCase() === 'archetype')
            || owningArchetype(character, f, loaded, plan.dedications));
    });
    if (!hasSameLevelArchetypeFeat) return null;
    const key = (d: IrregularDedication) => `${d.featId}@${d.level}`;
    const before = new Set(evaluateDedications(character, plan).irregular.map(key));
    const candidateId = feat.rawId || feat.id;
    const proposed = dedicationPlan([...others, { featId: candidateId, level: featLevel, source: 'class' }], options);
    const after = evaluateDedications(character, proposed).irregular.filter(d => !before.has(key(d)));
    if (after.length === 0) return [];
    const own = after.find(d => sameId(d.featId)) ?? after[0];
    return own.constraints;
}

export interface IrregularDedication {
    featId: string;
    featName: string;
    level: number;
    archetypeName: string;
    /** Requirements still open when it was taken, in the most favourable order of that level's feats. */
    constraints: ArchetypeDedicationInfo[];
}

/** All orderings of a short list (levels hold few archetype feats; callers cap the length). */
function permutations<T>(items: T[]): T[][] {
    if (items.length <= 1) return [items];
    return items.flatMap((item, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map(rest => [item, ...rest]));
}

/**
 * The Dedications of a character that break the two-feat rule, simulating the build level by level.
 * Feats taken at the same level can be picked in any order, so the order that gives the fewest irregular Dedications
 * is used (Horatio, level 6: Scrollmaster first makes the Eldritch Archer Dedication regular). A Dedication that is
 * granted by another feat or by a heritage (Multitalented, Ancient Elf, Social Purview...) is always regular.
 * Returns [] when the variant `freeArchetypeIgnoreDedicationRestriction` is on.
 */
export function findIrregularDedications(character: Character, options?: DedicationConstraintOptions): IrregularDedication[] {
    if (character.variantRules?.freeArchetypeIgnoreDedicationRestriction) return [];
    return evaluateDedications(character, dedicationPlan(getActiveFeats(character), options ?? {})).irregular;
}

/** One chronological count for the plan and the warnings. Only the warning view needs
 * to try alternative orders within a level. The final counts are independent of that order. */
function evaluateDedications(
    character: Character, plan = dedicationPlan(getActiveFeats(character)),
    initial: DedicationTracking = {},
) {
    interface Entry { featId: string; level: number; feat: LoadedFeat; granted: boolean; owner?: string }
    const entries: Entry[] = [];
    const dedications = { ...initial, ...plan.dedications };
    const { warnings } = plan;
    for (const charFeat of plan.entries) {
        // Grand Bazaar p. 122: the two free modifications do not count toward another Dedication.
        if (charFeat.grantedBy && getFeatById(charFeat.grantedBy)?.id === 'spell-trickster-dedication') continue;
        const feat = getFeatById(charFeat.featId);
        if (!feat) continue;
        const dedication = isArchetypeDedication(feat) || isArchetypeEntryFeat(feat);
        const owner = dedication ? undefined : owningArchetype(character, charFeat, feat, dedications);
        if (!dedication && !owner) continue;
        entries.push({ featId: charFeat.featId, level: charFeat.level, feat, granted: charFeat.source === 'bonus' && !!charFeat.grantedBy, owner });
    }
    const levels = [...new Set(entries.map(e => e.level))].sort((a, b) => a - b);

    // Runs one ordering of a level's entries over a tracking record; returns the new record and the irregular entries
    const simulate = (start: DedicationTracking, order: Entry[]) => {
        const tracking: DedicationTracking = { ...start };
        const irregular: IrregularDedication[] = [];
        for (const e of order) {
            if (isArchetypeDedication(e.feat) || isArchetypeEntryFeat(e.feat)) {
                const archName = archetypeNameOfEntry(e.feat);
                // The same Dedication present twice (granted at level 1 + a hand-picked copy higher up): one Dedication, counted
                // from the lowest level; the copy neither resets the feats already counted nor is judged by the two-feat rule.
                if (tracking[archName]) continue;
                const broken = !warnings || e.granted || !isRuleSubject(e.feat, warnings) ? [] : unrespectedConstraints(tracking, archName, warnings);
                if (broken.length) irregular.push({ featId: e.featId, featName: e.feat.name, level: e.level, archetypeName: archName, constraints: broken });
                tracking[archName] = { dedicationLevel: e.level, featsCount: 1 };
            } else if (e.owner && tracking[e.owner] && countsTowardArchetype(e.feat, e.owner)) {
                const info = tracking[e.owner];
                tracking[e.owner] = { ...info, featsCount: info.featsCount + 1 };
            }
        }
        return { tracking, irregular };
    };

    let tracking = initial;
    const result: IrregularDedication[] = [];
    for (const level of levels) {
        const group = entries.filter(e => e.level === level).sort((a, b) => Number(!!a.owner) - Number(!!b.owner));
        const orders = warnings && group.length <= 6 ? permutations(group) : [group];
        let best: ReturnType<typeof simulate> | null = null;
        for (const order of orders) {
            const run = simulate(tracking, order);
            if (!best || run.irregular.length < best.irregular.length) best = run;
            if (best.irregular.length === 0) break;
        }
        if (best) { tracking = best.tracking; result.push(...best.irregular); }
    }
    return { tracking, irregular: result };
}

/**
 * Recalculate archetype dedication tracking from character's feats
 * Useful for migration or fixing corrupted data
 */
export function recalculateDedicationTracking(character: Character): Character {
    return { ...character, archetypeDedications: evaluateDedications(character).tracking };
}


/**
 * Brings the tracking in line with the feats the character owns. The tracking is derived data: a Dedication that another
 * feat grants (Multitalented, Ancient Elf, Social Purview...) is added to `feats` by the grant, not through the picker
 * that updates the tracking one feat at a time, so without this its archetype feats (Basic Wizard Spellcasting...) are
 * hidden from the pickers ("missing dedication"). It also drops the entries of Dedications that are gone with their granter.
 * Pure: the same object comes back when the tracking already matches.
 */
export function reconcileDedicationTracking(character: Character): Character {
    const fresh = recalculateDedicationTracking(character).archetypeDedications ?? {};
    const current = character.archetypeDedications ?? {};
    const freshNames = Object.keys(fresh);
    const same = freshNames.length === Object.keys(current).length && freshNames.every(name =>
        current[name]?.dedicationLevel === fresh[name].dedicationLevel && current[name]?.featsCount === fresh[name].featsCount);
    return same ? character : { ...character, archetypeDedications: fresh };
}

/**
 * Drops the tracking entries of class archetype Dedications without a counting copy (the sheet recorded
 * them on reload, and they were never removed when the doctrine / methodology / patron changed). A hand-picked copy of
 * the same Dedication keeps its entry. Pure: the same object comes back when nothing is stale.
 */
export function pruneGrantedDedicationTracking(character: Character, options?: DedicationConstraintOptions): Character {
    const tracking = character.archetypeDedications;
    if (!tracking || Object.keys(tracking).length === 0) return character;
    const stale: string[] = [];
    for (const e of getClassArchetypeDedications()) {
        const loaded = getFeatById(e.dedicationId);
        if (!loaded) continue;
        const name = archetypeNameOfEntry(loaded);
        if (!(name in tracking)) continue;
        const hasTrackedCopy = (character.feats ?? []).some(f => isTrackedEntry(f, options)
            && (f.featId === loaded.id || (!!loaded.rawId && f.featId === loaded.rawId)));
        if (!hasTrackedCopy) stale.push(name);
    }
    if (stale.length === 0) return character;
    const next = { ...tracking };
    for (const name of stale) delete next[name];
    return { ...character, archetypeDedications: next };
}
