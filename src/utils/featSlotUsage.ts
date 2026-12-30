// Which feat entries occupy a feat slot. ONE rule shared by the slot rows (featSlotRows), the picker (featSelection) and the
// custom-slot removal (customSlotRemoval): an entry granted for free (`source: 'bonus'`, e.g. Lengthy Diversion
// from Deceptive Tactics, the order feat of Order Explorer, Shield Block) or by a class specialization never fills a slot:
// it is listed as a free row (levelSections, printLevels), so a feat the player picks in that slot must not be swapped with it.
import type { Character, CharacterFeat } from '../types/character';
import { grantParents, redundantFeatCopies } from './redundantFeatCopies';
import { BATTLE_CREED_REACTIVE_STRIKE_GRANT, isSecondClassGrantTag, isSpecializationGrantTag, SECOND_CLASS_GRANT_PREFIX, WARRIOR_OF_LEGEND_GRANT } from './grantTags';
import { getFeatLevels } from '../data/classProgressions';
import { getFeatsWithMissingDedication, type FeatFacts } from './dedicationRequirements';

// Slug or Foundry _id -> slug (ids that are not feats, e.g. 'eldritch-trickster' or 'classarch:...', stay as they are).
// The lookup is injected, not imported: this module is read by customPack, which the data loader (pf2e-loader) pulls in through
// types/character -> customGear -> customMaterials -> customPack, so a static import of the loader here closes an import cycle
// (same dependency inversion as situationalToggles/activeRules). pf2e-loader registers `getFeatById` when it loads.
export type FeatRef = FeatFacts & { id: string; repeatable: boolean; level: number };
let featRefOf: (featId: string) => FeatRef | undefined = () => undefined;
let featCatalog: () => unknown = () => undefined;
export function registerFeatSlugResolver(resolver: (featId: string) => FeatRef | undefined, catalog: () => unknown): void {
    featRefOf = resolver;
    featCatalog = catalog;
    effectiveCache = new WeakMap();
}
const canonId = (featId: string): string => featRefOf(featId)?.id ?? featId;
/** Same decision as duplicate removal, including the Custom Pack's unlimited and unassigned entries. */
export const isRepeatableFeatId = (featId: string): boolean => featRefOf(featId)?.repeatable ?? false;

// At one level apply the other grants first, then Armor Proficiency one tier at a time.
// An unanswered copy sees every tier already earned, regardless of the order in the save.
export function armorStepOrder(entry: CharacterFeat): number {
    if (canonId(entry.featId) !== 'armor-proficiency') return 0;
    const tier = entry.choiceMap?.armorProficiency || entry.choices?.[0];
    return tier === 'light' ? 1 : tier === 'medium' ? 2 : tier === 'heavy' ? 3 : 4;
}

// Order derived lists only. The saved array indexes still identify the builder's slots.
const SLOT_ORDER = ['heritage', 'ancestry', 'class', 'secondClass', 'archetype', 'impulse', 'skill', 'general', 'bonus'];
export function compareFeatSlots(a: CharacterFeat, b: CharacterFeat): number {
    return (a.level ?? 1) - (b.level ?? 1)
        || SLOT_ORDER.indexOf(a.slotType ?? a.source) - SLOT_ORDER.indexOf(b.slotType ?? b.source)
        || canonId(a.featId).localeCompare(canonId(b.featId), 'en');
}

/** Moderate Creed keeps its place in the save below its grant level, without reserving or planning a feat. */
export function isDormantLevelGrant(character: { level?: number }, feat: { level?: number; grantedBy?: string }): boolean {
    return character.level !== undefined && feat.level !== undefined && feat.level > character.level
        && (feat.grantedBy === BATTLE_CREED_REACTIVE_STRIKE_GRANT || feat.grantedBy === SECOND_CLASS_GRANT_PREFIX + BATTLE_CREED_REACTIVE_STRIKE_GRANT);
}

/**
 * Dual Class: an entry the second class granted (`second-class:` tag, secondaryClassGrantedFeats.ts) is kept while the variant is
 * off (builder invariant: a domain chosen on its Domain Initiate comes back with the variant) and gives nothing meanwhile.
 * The same applies to a custom background grant while the source no longer grants that feat.
 */
export function isSuspendedFeatGrant(
    character: Partial<Pick<Character, 'variantRules' | 'level'>>,
    feat: Pick<CharacterFeat, 'grantedBy' | 'customBackgroundGrant'> & Partial<Pick<CharacterFeat, 'featId' | 'level'>>,
): boolean {
    return !!feat.customBackgroundGrant?.inactive || unrecognizedBackgroundFeat(feat)
        || isDormantLevelGrant(character, feat)
        || (isSecondClassGrantTag(feat.grantedBy) && !character.variantRules?.dualClass);
}

// Check the current catalog without changing the saved entry or adding another grant at each recalculation.
export function unrecognizedBackgroundFeat(feat: Partial<Pick<CharacterFeat, 'customBackgroundGrant' | 'featId'>>): boolean {
    return !!feat.customBackgroundGrant && !!feat.featId && !featRefOf(feat.featId);
}

/** A corrected typo stays in the save with its answers. Known grants still get an inactive row. */
export function isSupersededBackgroundTypo(feat: CharacterFeat): boolean {
    return !!feat.customBackgroundGrant?.inactive && unrecognizedBackgroundFeat(feat);
}

/** Possession in the builder, including future picks and hand-picked Free Archetype slots.
 * A suspended grant reserves nothing. Always write back to the full plan, never to this list. */
export function getOwnedFeatEntries(character: Pick<Character, 'feats' | 'variantRules'> & { level?: number }, entries = character.feats): CharacterFeat[] {
    return (entries ?? []).filter(f => !isSuspendedFeatGrant(character, f));
}

/**
 * Dual Class off: a skill feat picked at a level where only the second class gives a skill feat (Fighter + Rogue, level 3: GMG p. 193,
 * «the extra skill feat ... at levels where the other class doesn't provide them») has no slot and gives nothing meanwhile; it comes
 * back with the variant. Only when the first class's skill feat levels are known.
 */
export function isSecondClassOnlySkillFeat(
    character: Partial<Pick<Character, 'variantRules' | 'classId' | 'secondaryClassId'>>,
    feat: Pick<CharacterFeat, 'slotType'> & Partial<Pick<CharacterFeat, 'level'>>,
): boolean {
    const { classId, secondaryClassId } = character;
    if (feat.slotType !== 'skill' || feat.level === undefined || character.variantRules?.dualClass) return false;
    if (!classId || !secondaryClassId || classId === secondaryClassId) return false;
    const own = getFeatLevels(classId, 'skillFeats');
    return own.length > 0 && !own.includes(feat.level) && getFeatLevels(secondaryClassId, 'skillFeats').includes(feat.level);
}

/**
 * A feat the player picked by hand in an archetype slot is ignored while Free Archetype is off (the slot does not exist).
 * An entry GRANTED by something that is not a feat entry (`grantedBy`: Eldritch Trickster's Wizard Dedication, a class archetype's
 * Dedication...) is active whatever the variant: it never used a Free Archetype slot. An entry granted by a FEAT entry (Titan
 * Wrestler from a Wrestler Dedication) follows its granter: inactive when every granter entry is itself inactive (a hand-picked
 * Dedication with Free Archetype off), active otherwise. ONE rule for the feats tab (rows and detail note) and the recalculation.
 * The other variant that sets entries aside follows the same rule: an entry the SECOND class granted (Dual Class,
 * `isSuspendedFeatGrant`) is inactive while Dual Class is off, and so is a feat picked in a slot of the second class
 * (`slotType: 'secondClass'`, the slot does not exist), with the entries it granted following it as above.
 */
export function isInactiveArchetypeFeat(
    character: Partial<Pick<Character, 'variantRules' | 'classId' | 'secondaryClassId'>> & { feats?: Character['feats'] },
    feat: Pick<CharacterFeat, 'slotType' | 'grantedBy' | 'dedicationSlotConflict' | 'customBackgroundGrant'> & Partial<Pick<CharacterFeat, 'level' | 'choiceParentId' | 'featId'>>,
    seen: ReadonlySet<string> = new Set(),
): boolean {
    if (feat.dedicationSlotConflict) return true;
    if (isSuspendedFeatGrant(character, feat)) return true;
    const slotOff = (feat.slotType === 'archetype' && !character.variantRules?.freeArchetype)
        || (feat.slotType === 'secondClass' && !character.variantRules?.dualClass)
        || isSecondClassOnlySkillFeat(character, feat);
    if (!slotOff) return false;
    if (!feat.grantedBy) return true;
    const granterId = canonId(feat.grantedBy);
    if (seen.has(granterId)) return false;
    const granters = (character.feats ?? []).filter(f => canonId(f.featId) === granterId);
    if (granters.length === 0) return false;
    const visited = new Set(seen).add(granterId);
    // Two manual slots can share a single grant even while one is parked
    // (Deceptive Tactics). A granted parent can have its own saved answers.
    const owners = feat.choiceParentId || granters.some(g => g.grantedBy) ? grantParents(granters, feat) : granters;
    return owners.every(g => isInactiveArchetypeFeat(character, g, visited));
}

/** The reason an entry has no usable slot, shared by the feats tab, level plan and print. */
export function inactiveFeatNoteKey(
    character: Partial<Pick<Character, 'variantRules' | 'classId' | 'secondaryClassId'>>,
    feat: Pick<CharacterFeat, 'slotType' | 'grantedBy' | 'dedicationSlotConflict' | 'customBackgroundGrant'> & Partial<Pick<CharacterFeat, 'level' | 'featId'>>,
): 'feats.inactiveDualClass' | 'feats.inactiveFreeArchetype' | 'feats.inactiveDedicationSlot' | 'feats.inactiveBackground' | 'feats.unrecognizedBackgroundFeat' {
    if (feat.customBackgroundGrant?.inactive) return 'feats.inactiveBackground';
    if (unrecognizedBackgroundFeat(feat)) return 'feats.unrecognizedBackgroundFeat';
    if (feat.dedicationSlotConflict) return 'feats.inactiveDedicationSlot';
    return isSecondClassGrantTag(feat.grantedBy) || feat.slotType === 'secondClass' || isSecondClassOnlySkillFeat(character, feat)
        ? 'feats.inactiveDualClass' : 'feats.inactiveFreeArchetype';
}

/**
 * The feats that are ACTIVE: every entry except the inactive archetype ones (see `isInactiveArchetypeFeat`). `recalculateCharacter`
 * returns `feats` complete (builder invariant: nothing is deleted), so a reader that wants "what the character really has" goes
 * through this. Suspended grants are excluded. Callers still decide whether to include future picks.
 */
export function getActiveFeats(character: Partial<Pick<Character, 'variantRules'>> & { feats?: Character['feats'] }): CharacterFeat[] {
    const entries = character.feats ?? [];
    const invalid = invalidMuseGrants(entries);
    return entries.filter(f => !invalid.includes(f) && !isInactiveArchetypeFeat(character, f));
}

export function matchesMuse(feat: Pick<FeatRef, 'prerequisites' | 'level'> | undefined, muse: string): boolean {
    return feat?.level === 1 && feat.prerequisites.some(p => p.toLowerCase() === muse + ' muse');
}

/** Match a legacy grant by level and saved pick when no stable parent key exists. */
export function invalidMuseGrants(feats: readonly CharacterFeat[]): CharacterFeat[] {
    const museId = 'multifarious-muse';
    return feats.filter(child => {
        if (!child.grantedBy || canonId(child.grantedBy) !== museId) return false;
        const parents = feats.filter(f => canonId(f.featId) === museId
            && (child.choiceParentId ? f.planChoiceId === child.choiceParentId : f.level === child.level));
        // Older standalone grants have no recoverable parent.
        if (!parents.length) return false;
        const def = featRefOf(child.featId);
        return !parents.some(parent => {
            const [muse, pick] = parent.choices ?? [];
            return (!pick || canonId(pick) === def?.id) && matchesMuse(def, muse);
        });
    });
}

/** Entries in play before duplicate removal, shared with the plan that flags the extra copies. */
export function getFeatsInPlay(character: FeatView): CharacterFeat[] {
    const active = getActiveFeats(character).filter(f => (f.level ?? 1) <= (character.level || 1));
    const missing = withoutDedication(active, character);
    return missing.length ? active.filter(f => !missing.includes(f)) : active;
}

/** Call on the entries available at the level being evaluated, never on the saved plan. */
export function withoutDedication(entries: CharacterFeat[], character: FeatView): CharacterFeat[] {
    if (!entries.some(f => !f.grantedBy && !f.customSlot && featRefOf(f.featId)?.traits.includes('archetype'))) return [];
    return getFeatsWithMissingDedication(entries, featRefOf, character).map(u => u.feat);
}

// Redundant copies are marked by object identity. If two slots share an object,
// give the later slot its own identity so marking it cannot hide the first one.
export function separateFeatEntries(entries: CharacterFeat[]): CharacterFeat[] {
    if (new Set(entries).size === entries.length) return entries;
    return entries.map((entry, i) => entries.indexOf(entry) === i ? entry : { ...entry });
}

type FeatView = Partial<Pick<Character, 'feats' | 'level' | 'variantRules' | 'classId' | 'secondaryClassId'>>;
// A change of catalog or plan always produces a fresh in-play array, also invalidating deduplication.
const redundantCache = new WeakMap<readonly CharacterFeat[], Set<CharacterFeat>>();
let effectiveCache = new WeakMap<CharacterFeat[], Map<number, {
    catalog: unknown;
    free: boolean; dual: boolean; primary?: Character['classId']; secondary?: Character['secondaryClassId']; count: number; result: CharacterFeat[];
}>>();

/** Effects only. Keep planned picks on the sheet when a slot or the Dedication is unavailable. */
export function getEffectiveFeats(character: FeatView): CharacterFeat[] {
    const { feats, classId, secondaryClassId, variantRules } = character;
    if (!feats?.length) return [];
    const level = character.level || 1;
    const free = !!variantRules?.freeArchetype, dual = !!variantRules?.dualClass;
    // Recalculation creates many immutable views of the same plan. Callers may sort the returned list.
    let views = effectiveCache.get(feats);
    if (!views) effectiveCache.set(feats, views = new Map());
    const cached = views.get(level);
    const catalog = featCatalog();
    const match = cached && cached.catalog === catalog && cached.count === feats.length && cached.free === free && cached.dual === dual
        && cached.primary === classId && cached.secondary === secondaryClassId;
    const result = match ? cached.result : separateFeatEntries(getFeatsInPlay(character));
    if (!match) views.set(level, { catalog, free, dual, primary: classId, secondary: secondaryClassId, count: feats.length, result });
    const redundant = redundantFeatCopies(result, featRefOf, redundantCache);
    return redundant.size ? result.filter(f => !redundant.has(f)) : result.slice();
}

/** The copies in `entries` that give nothing: a non-repeatable feat the sheet holds more than once */
export function getRedundantFeats(entries: readonly CharacterFeat[]): Set<CharacterFeat> {
    // Diehard is a derived entry reconciled inside the calculation. Hiding either
    // copy from applyWarriorOfLegend would prevent it from retiring its own grant.
    return redundantFeatCopies(entries.filter(f => f.grantedBy !== WARRIOR_OF_LEGEND_GRANT), featRefOf);
}

export function occupiesFeatSlot(f: Pick<CharacterFeat, 'source' | 'grantedBy' | 'dedicationSlotConflict'>): boolean {
    // A displaced pick has its own inactive row even when a custom slot exists.
    if (f.dedicationSlotConflict) return false;
    // Heritage picks have their own row. Background and legacy bonuses can lack grantedBy.
    return f.source !== 'heritage' && f.source !== 'bonus' && !isSpecializationGrantTag(f.grantedBy);
}
