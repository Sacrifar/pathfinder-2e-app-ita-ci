import { Character, CharacterFeat } from '../types';
import { LoadedFeat, getSpells, getFeatById as findFeat } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeArchetypeSpellcasting } from './spellcastingInitializer';
import { updateDedicationTrackingOnAdd, updateDedicationTrackingOnRemove, reconcileDedicationTracking } from './archetypeDedication';
import { resolveGrantedFeat } from './originGrants';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { fixedGrantedLore } from './grantedLore';
import { occupiesFeatSlot } from './featSlotUsage';
import { isSpecializationGrantTag } from './grantTags';
import { isDomainInitiateFromFeat } from './archetypeDomainFeats';
import { isGrantedFeatEntry } from './backgroundItemFeats';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { isRepeatableFeat } from './repeatableFeat';

export interface FeatSelection {
    feat: LoadedFeat;
    source: CharacterFeat['source'];
    slotType: CharacterFeat['slotType'];
    level: number;
    choices?: Record<string, string>;
    grantedItems?: Array<{ uuid: string; type: string; predicate?: unknown; preselectChoices?: Record<string, string>; allowDuplicate?: boolean }>;
    /** Marks the entry as picked through a heritage ChoiceSet (Versatile Human, Ancient Elf): the heritage id. */
    grantedBy?: string;
    /** The feat is picked in a Custom Feat Choice slot: stored so the slot's removal removes the feat too. */
    customSlot?: boolean;
    /** Index in `character.feats` of the entry the picker was opened on: the pick replaces that one, whatever slot it sits in */
    replaceIndex?: number;
}

const DYNAMIC_REF = /\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([^}]+)\}/;

/** The ChoiceSet flag whose pick a GrantItem uuid grants (undefined for a fixed grant) */
export const grantedChoiceFlag = (uuid: string): string | undefined => DYNAMIC_REF.exec(uuid)?.[1].split('.')[0];

/** Ids a feat may be stored or referenced under (grantedBy holds the slug, featId usually the Foundry _id). */
function featAliases(featId: string | undefined): string[] {
    if (!featId) return [];
    const f = findFeat(featId);
    return [featId, ...(f ? [f.id, f.rawId] : [])].filter((x): x is string => !!x);
}

/** Choice values of a granted feat in the order of its ChoiceSets (the `choices` array is index-mapped). */
function presetChoices(feat: LoadedFeat, preset: Record<string, string>): string[] {
    const parsed = parseFeatChoices(feat);
    const ordered = parsed.map(c => preset[c.flag]);
    return ordered.every(v => v !== undefined) && ordered.length > 0 ? ordered : Object.values(preset);
}

/** True when the copy `entry` already holds every value `preset` fixes: another copy would be the same pick again */
function holdsChoices(entry: CharacterFeat, featId: string, preset: Record<string, string>): boolean {
    const isLore = featId === 'additional-lore';
    const key = (value: string) => (isLore ? normalizeLoreName(value) : value.trim()).toLowerCase();
    const fixed = isLore && entry.source === 'bonus' ? fixedGrantedLore(entry.grantedBy) : undefined;
    const held = new Set([...(entry.choices ?? []), ...Object.values(entry.choiceMap ?? {}), ...(fixed ? [fixed] : [])].map(key));
    return Object.values(preset).every(value => held.has(key(value)));
}

/** «If you already have Terrain Stalker for underbrush, you can select a different type»: the copy is granted with the pick open */
const PICKS_ANOTHER_WHEN_HELD = new Set(['underbrush-trailblazer']);

/**
 * Resolves the feat GrantItems of `feat` and adds them as 'bonus' feats tagged grantedBy feat.id.
 * - Only grants that resolve to a feat are added: actions, conditions (`quickened` of the L20 feats), spells and
 *   ancestry features are not feats, and an unanswered dynamic grant (`{item|flags...}`) is skipped.
 * - A feat granted twice by the same feat is added twice (Jotunborn Lore: two Additional Lore).
 * - A feat the character already has from elsewhere is not added again, unless it can be taken more than once (each
 *   source gives its own copy): then it is left out only when the grant forbids a duplicate or fixes a pick already held.
 * - Bonus feats granted by the replaced feat are removed; the feat's own previous grants are reused (they keep
 *   their choices) when they are granted again.
 */
export function applyGrantedFeats(
    character: Character,
    feats: CharacterFeat[],
    feat: LoadedFeat,
    grantedItems: FeatSelection['grantedItems'],
    choices: Record<string, string> | undefined,
    level: number,
    slotType: CharacterFeat['slotType'],
    replacedFeatId: string | undefined,
    choiceParentId?: string
): CharacterFeat[] {
    const replaced = featAliases(replacedFeatId);
    const own = [feat.id, feat.rawId].filter((x): x is string => !!x);
    const repeatable = isRepeatableFeat(feat);
    const isOwnGrant = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && own.includes(f.grantedBy) && (!repeatable || f.level === level) && (!choiceParentId || f.choiceParentId === choiceParentId);
    const isReplacedGrant = (f: CharacterFeat) => !isOwnGrant(f) && f.source === 'bonus' && f.level === level && !!f.grantedBy && replaced.includes(f.grantedBy) && (!choiceParentId || f.choiceParentId === choiceParentId);
    const pool = feats.filter(isOwnGrant);
    const base = feats.filter(f => !isOwnGrant(f) && !isReplacedGrant(f));
    // A feat the replaced parent granted that a feat staying on the sheet grants too stays, handed over to that feat (B611)
    const keepShared = (result: CharacterFeat[]) => keepSharedGrants(character, feats.filter(isReplacedGrant), result);
    if (!grantedItems || grantedItems.length === 0) {
        return keepShared(feats.filter(f => isOwnGrant(f) || base.includes(f)));
    }

    const added: CharacterFeat[] = [];
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    for (const granted of grantedItems) {
        if (granted.type !== 'feat') continue; // spells / items: no feat entry (spells: see Batch 7)
        if (granted.predicate !== undefined) {
            facts ??= buildSheetFacts({ ...character, feats });
            if (evaluateSheetPredicate(granted.predicate, facts) !== 'pass') continue;
        }
        let uuid = granted.uuid;
        const dyn = DYNAMIC_REF.exec(uuid);
        if (dyn) {
            const [flag, ...props] = dyn[1].split('.');
            const key = choices ? Object.keys(choices).find(k => k === flag || k.includes(`_${flag}_`)) : undefined;
            let value: unknown = key ? choices![key] : undefined;
            if (props.length > 0 && typeof value === 'string' && value.startsWith('{')) {
                try { value = JSON.parse(value); } catch { value = undefined; }
                for (const prop of props) value = value && typeof value === 'object' ? (value as Record<string, unknown>)[prop] : undefined;
            }
            if (typeof value !== 'string') continue; // unanswered choice: nothing to grant yet
            uuid = value;
        }
        const grantedFeat = resolveGrantedFeat(uuid);
        if (!grantedFeat) continue;
        const featId = grantedFeat.id;
        // Additional Lore granted for a fixed Lore (Eagle Knight: Politics) carries that Lore: nothing to ask the player
        const fixedLore = featId === 'additional-lore' && !granted.preselectChoices ? fixedGrantedLore(feat.id) : undefined;
        // Domain Initiate granted by Basic Dogma carries the domain picked with it
        const grantedDomainKey = featId === 'domain-initiate' && choices
            ? Object.keys(choices).find(k => k.includes('_domainInitiate_'))
            : undefined;
        const grantedDomain = grantedDomainKey ? choices![grantedDomainKey] : undefined;
        let preset = grantedDomain ? { domain: grantedDomain } : fixedLore ? { lore: fixedLore } : granted.preselectChoices;
        // Two grants of one feat with different fixed picks (Hellbreaker: two Additional Lore): each takes back its own copy,
        // never the one the other fixes
        const claimed = (f: CharacterFeat) => grantedItems.some(o => o !== granted && o.uuid === granted.uuid && !!o.preselectChoices && holdsChoices(f, featId, o.preselectChoices));
        const mine = preset ? pool.findIndex(f => f.featId === featId && holdsChoices(f, featId, preset!)) : -1;
        const reuse = mine >= 0 ? mine : pool.findIndex(f => f.featId === featId && !claimed(f));

        // Copies from other sources. A Domain Initiate tied to another feat's restricted domain does not count
        const elsewhere = base.filter(f => (f.featId === featId || f.featId === grantedFeat.rawId) && !isDomainInitiateFromFeat(f));
        if (elsewhere.length > 0) {
            if (!isRepeatableFeat(grantedFeat) || granted.allowDuplicate === false) continue;
            const fixedPick = preset;
            if (reuse < 0 && fixedPick && elsewhere.some(f => holdsChoices(f, featId, fixedPick))) {
                if (!PICKS_ANOTHER_WHEN_HELD.has(feat.id)) continue;
                preset = undefined;
            }
        }

        if (reuse >= 0) {
            const old = pool.splice(reuse, 1)[0];
            // An old copy left empty takes the Lore this grant fixes (Eagle Knight, or Hellbreaker's two)
            const lorePreset = featId === 'additional-lore' && !old.choices?.[0]?.trim() ? preset : undefined;
            added.push(lorePreset ? { ...old, choices: presetChoices(grantedFeat, lorePreset), choiceMap: lorePreset } : old);
            continue;
        }
        added.push({
            featId,
            level,
            source: 'bonus',
            slotType,
            grantedBy: feat.id, // Track the source feat (removed with it)
            ...(choiceParentId ? { choiceParentId } : {}),
            ...(preset ? { choices: presetChoices(grantedFeat, preset), choiceMap: preset } : {}),
        });
    }
    return keepShared([...base, ...added]);
}

/**
 * Sheets saved before each source gave its own copy of a repeatable feat: adds the copies the grant was skipped for. Only where
 * another copy is on the sheet (the old reason to skip) and for feats the player picked, whose grants were applied then (not
 * the ones an origin, a specialization or another feat gave). Adds only, whatever the level; a second run finds nothing.
 * Same object when nothing is missing.
 */
export function addMissingRepeatableGrants(character: Character): Character {
    // feats-grezzo: completa le concessioni salvate, anche sopra il livello (come alla scelta del talento)
    let feats = character.feats || [];
    const parents = feats.filter(f => !f.grantedBy || f.grantedBy === character.heritageId);
    const counted = new Set<CharacterFeat>(); // grants already matched to a parent
    for (const parent of parents) {
        const def = findFeat(parent.featId);
        const grants = def ? parseGrantedItems(def) : [];
        if (!def || grants.length === 0) continue;
        const isGrantOfDef = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && (f.grantedBy === def.id || f.grantedBy === def.rawId);
        const others = feats.filter(f => f !== parent && !isGrantOfDef(f));
        const skipped = applyGrantedFeats(character, [parent, ...others], def, grants, parent.choiceMap, parent.level, parent.slotType, undefined, parent.planChoiceId)
            .filter(f => isGrantOfDef(f) && !others.includes(f))
            .filter(f => {
                const target = findFeat(f.featId);
                return !!target && isRepeatableFeat(target) && others.some(o => canonId(o.featId) === target.id);
            });
        // A copy at the level of another take of this feat is that take's
        const otherTakes = new Set(parents.filter(p => p !== parent && p.level !== parent.level && canonId(p.featId) === def.id).map(p => p.level));
        const held = feats.filter(f => isGrantOfDef(f) && !counted.has(f) && !otherTakes.has(f.level));
        const missing = skipped.filter(copy => {
            const i = held.findIndex(f => canonId(f.featId) === canonId(copy.featId));
            if (i < 0) return true;
            counted.add(held.splice(i, 1)[0]);
            return false;
        });
        missing.forEach(f => counted.add(f));
        if (missing.length > 0) feats = [...feats, ...missing];
    }
    return feats === character.feats ? character : { ...character, feats };
}

/**
 * Adds a selected feat to the character: merges new choices into a feat already owned, otherwise replaces
 * the feat in the same slot (source + level + slotType, Nth slot = slotIndex) or appends it. Adds granted bonus
 * feats, drops the ones granted by the replaced feat, updates dedication tracking, recalculates, and adds
 * spells picked as feat choices to knownSpells.
 * Returns null when the slot holds a feat granted by a class specialization (it cannot be replaced).
 */
/** A feat a class specialization grants (Empiricism's That's Odd, a Bard muse feat...) or a free bonus grant (Lengthy Diversion, Order Explorer's feat) is extra: it never occupies a feat slot. */
const usesSlot = occupiesFeatSlot;

/**
 * Picker type of the sheet (CharacterSheetPage `selectionType`) → slot type it fills. ONE map for picking, removing and clearing
 * a slot ('secondClassFeat': a class feat slot of the Dual Class second class).
 */
export const FEAT_PICKER_SLOT: Readonly<Record<string, NonNullable<CharacterFeat['slotType']>>> = {
    archetypeFeat: 'archetype', ancestryFeat: 'ancestry', classFeat: 'class', secondClassFeat: 'secondClass', skillFeat: 'skill', generalFeat: 'general',
};

/**
 * Index in `character.feats` of the feat that occupies the open slot (Nth feat of that slot type and level, N = slotIndex),
 * the same one `applyFeatSelection` replaces; undefined when the slot is empty. Lets the picker leave it out of the
 * prerequisite view (picking another feat replaces it, so it cannot satisfy a prerequisite of the new feat).
 */
export function findOpenSlotFeatIndex(
    character: Character,
    slotType: CharacterFeat['slotType'] | undefined,
    level: number,
    slotIndex: number,
): number | undefined {
    if (!slotType) return undefined;
    const idxs = character.feats
        .map((f, i) => (f.level === level && f.slotType === slotType && usesSlot(f) ? i : -1))
        .filter(i => i >= 0);
    return idxs[slotIndex];
}

/** Where the picker opened on an entry of the sheet writes: that entry's level and slot type, never the current level's slot */
export interface OpenedFeatTarget {
    level: number;
    slotType: CharacterFeat['slotType'] | undefined;
    /** Picker type for the slot type; undefined when no picker fills it (the caller goes by the feat's category) */
    pickerType: string | undefined;
    /** Position among the feats of the same slot type and level (0 when the entry takes no slot) */
    slotIndex: number;
}

export function openedFeatTarget(character: Character, entryIndex: number): OpenedFeatTarget | undefined {
    const entry = character.feats[entryIndex];
    if (!entry) return undefined;
    const pickerType = Object.keys(FEAT_PICKER_SLOT).find(key => FEAT_PICKER_SLOT[key] === (entry.slotType ?? entry.source));
    const sameSlot = character.feats.filter(f => f.level === entry.level && f.slotType === entry.slotType && usesSlot(f));
    return { level: entry.level, slotType: entry.slotType, pickerType, slotIndex: Math.max(0, sameSlot.indexOf(entry)) };
}

/**
 * True when the picker cannot swap the entry: a granted feat follows its source, the heritage's pick is changed from the
 * heritage's own row and an impulse from the impulse browser.
 */
export function isLockedFeatEntry(character: Character, entry: CharacterFeat): boolean {
    return entry.source === 'heritage' || entry.slotType === 'impulse' || isGrantedFeatEntry(character, entry);
}

export function applyFeatSelection(character: Character, selection: FeatSelection, slotIndex: number): Character | null {
    const { feat, source, slotType, level: targetLevel, choices, grantedItems, grantedBy, customSlot, replaceIndex } = selection;

    const newFeat: CharacterFeat = {
        featId: feat.rawId || feat.id, // Use Foundry UUID (rawId) for registry lookups
        level: targetLevel,
        source: source,
        slotType: slotType,
        choices: choices ? Object.values(choices) : undefined,
        choiceMap: choices, // Store the full choice map for resolving dynamic references
        ...(grantedBy ? { grantedBy } : {}),
        ...(customSlot ? { customSlot: true } : {}),
    };

    console.log('[handleSelectFeat] Creating new feat:', {
        name: feat.name,
        id: feat.id,
        rawId: feat.rawId,
        featId: newFeat.featId,
        level: targetLevel,
        source: source,
        slotType: slotType,
        choices: choices,
        choiceKeys: choices ? Object.keys(choices) : [],
        choiceValues: newFeat.choices,
    });

    // Check if we're updating an existing feat with the same featId (for pending choices scenario)
    // This happens when user makes additional choices for a feat they already own
    const repeatable = isRepeatableFeat(feat);
    const existingSameFeatIndex = grantedBy ? -1 : character.feats.findIndex(f =>
        (f.featId === newFeat.featId || f.featId === feat.id || f.featId === feat.rawId) &&
        (!repeatable || (f.level === targetLevel && f.source === source && f.slotType === slotType))
    );

    let updatedFeats: CharacterFeat[];
    let replacedFeatId: string | undefined;

    if (replaceIndex === undefined && existingSameFeatIndex >= 0 && choices) {
        // We're updating an existing feat with new choices - merge the choices
        const existingFeat = character.feats[existingSameFeatIndex];
        console.log('[handleSelectFeat] Updating existing feat with new choices:', {
            featName: feat.name,
            existingChoices: existingFeat.choiceMap,
            newChoices: choices,
        });

        // Merge the choiceMaps (new choices overwrite/add to existing ones)
        const mergedChoiceMap = {
            ...(existingFeat.choiceMap || {}),
            ...choices,
        };

        // Convert merged choiceMap back to choices array
        const mergedChoices = Object.values(mergedChoiceMap);

        updatedFeats = [...character.feats];
        updatedFeats[existingSameFeatIndex] = {
            ...existingFeat,
            choices: mergedChoices,
            choiceMap: mergedChoiceMap,
        };

        console.log('[handleSelectFeat] Merged choices:', {
            mergedChoiceMap,
            mergedChoices,
        });
    } else {
        // Normal behavior: replace existing feat of same source, level, and slotType, or add new
        // Note: Kineticist level 1 impulses are handled by the dedicated KineticistImpulseBrowser
        const matchingFeats = character.feats.filter(
            f => f.source === source && f.level === targetLevel && f.slotType === slotType && usesSlot(f)
        );

        // Normal behavior: replace existing feat of same source, level, and slotType
        if (matchingFeats.length === 0 && replaceIndex === undefined) {
            // No matching feats - add new
            updatedFeats = [...character.feats, newFeat];
        } else {
            // Check if the existing feat was granted by a specialization (e.g., Bard Muse feat)
            // Replace the Nth matching feat (N = slot index within the level), append if fewer exist
            const matchingIdxs = character.feats
                .map((f, i) => (f.source === source && f.level === targetLevel && f.slotType === slotType && usesSlot(f) ? i : -1))
                .filter(i => i >= 0);
            const existingIndex = replaceIndex ?? matchingIdxs[slotIndex] ?? -1;
            const existingFeat = existingIndex >= 0 ? character.feats[existingIndex] : undefined;

            // If the feat was granted by a specialization, it cannot be replaced
            if (isSpecializationGrantTag(existingFeat?.grantedBy)) {
                console.warn('[handleSelectFeat] Cannot replace feat granted by specialization:', existingFeat);
                return null; // Prevent the feat replacement
            }

            if (!existingFeat) {
                updatedFeats = [...character.feats, newFeat];
            } else {
                replacedFeatId = existingFeat.featId;
                updatedFeats = [...character.feats];
                const sameFeat = featAliases(existingFeat.featId).includes(feat.id);
                updatedFeats[existingIndex] = sameFeat && !choices
                    ? { ...existingFeat, ...newFeat, choices: existingFeat.choices, choiceMap: existingFeat.choiceMap }
                    : { ...newFeat, ...(existingFeat.planChoiceId ? { planChoiceId: existingFeat.planChoiceId } : {}) };
            }
        }
    }

    // Granted feats: drop the ones of the replaced feat, (re)apply the ones of this feat
    const selectedEntry = replaceIndex !== undefined ? updatedFeats[replaceIndex]
        : updatedFeats.filter(f => f.level === targetLevel && f.source === source && f.slotType === slotType && usesSlot(f))[slotIndex];
    const currentChoices = choices || (selectedEntry && featAliases(selectedEntry.featId).includes(feat.id) ? selectedEntry.choiceMap : undefined);
    updatedFeats = applyGrantedFeats(character, updatedFeats, feat, grantedItems, currentChoices, targetLevel, slotType, replacedFeatId, selectedEntry?.planChoiceId);

    // Update archetype dedication tracking
    let updatedCharacter: Character = {
        ...character,
        feats: updatedFeats,
    };

    // Handle removal of replaced feat
    if (replacedFeatId) {
        updatedCharacter = updateDedicationTrackingOnRemove(updatedCharacter, replacedFeatId);
    }

    // Handle addition of new feat
    updatedCharacter = updateDedicationTrackingOnAdd(updatedCharacter, feat, targetLevel);
    // Dedications that the feat grants (Multitalented) are tracked too
    updatedCharacter = reconcileDedicationTracking(updatedCharacter);

    // Recalculate ALL character data to ensure clean state
    // This properly handles feat replacement by only applying effects from active feats
    updatedCharacter = recalculateCharacter(updatedCharacter);

    // Handle spell choices (like Arcane Tattoos)
    // Spells from feat choices need to be added to knownSpells
    let updatedKnownSpells = [...(updatedCharacter.spellcasting?.knownSpells ?? character.spellcasting?.knownSpells ?? [])];
    let hasSpellChoices = false;

    if (choices && Object.keys(choices).length > 0) {
        // Validate spell IDs against the actual spell database
        const allSpells = getSpells();
        const validSpellIds = new Set(allSpells.map(s => s.id.toLowerCase()));

        // Check if any of the choices are actual spells (validate against spell database)
        const spellChoices = Object.values(choices).filter(v => {
            const normalizedId = v.toLowerCase().replace(/\s+/g, '-');
            return v.includes('-') && validSpellIds.has(normalizedId);
        });

        if (spellChoices.length > 0) {
            hasSpellChoices = true;
            // Add spell slugs to knownSpells if not already present
            const added = [...new Set(spellChoices.map(v => v.toLowerCase().replace(/\s+/g, '-')))]
                .filter(slug => !updatedKnownSpells.includes(slug));
            updatedKnownSpells = [...updatedKnownSpells, ...added];
        }
    }

    // Initialize spellcasting if needed (for innate spells from feats like Arcane Tattoos)
    if (hasSpellChoices && !updatedCharacter.spellcasting) {
        updatedCharacter.spellcasting = {
            tradition: 'arcane', // Default for Arcane Tattoos
            spellcastingType: 'spontaneous',
            keyAbility: 'int',
            proficiency: 'untrained',
            spellSlots: {},
            knownSpells: updatedKnownSpells,
        };
    } else if (updatedCharacter.spellcasting) {
        updatedCharacter = { ...updatedCharacter, spellcasting: { ...updatedCharacter.spellcasting, knownSpells: updatedKnownSpells } };
    }

    // Handle archetype spellcasting (for devotion spells from archetype dedications)
    // This must be after recalculateCharacter and after innate spell handling
    updatedCharacter = initializeArchetypeSpellcasting(updatedCharacter);
    return updatedCharacter;
}

/**
 * Adds a feat whose innate spells were just chosen (e.g. Evolved Spellhorn), replacing the feat in the same slot.
 * Returns null when that slot holds a feat granted by a class specialization.
 */
export function applyFeatInnateSpellSelection(
    character: Character,
    pending: FeatSelection,
    spellChoiceMap: Record<string, string>
): Character | null {
    const { feat, source, slotType, level, choices, grantedItems } = pending;
    // Merge the spell choice map with existing choices
    const mergedChoices = { ...(choices || {}), ...spellChoiceMap };

    const newFeat: CharacterFeat = {
        featId: feat.rawId || feat.id, // Use Foundry UUID (rawId) for registry lookups
        level,
        source,
        slotType,
        choices: Object.values(mergedChoices),
        choiceMap: mergedChoices,
    };

    console.log('[handleApplyFeatInnateSpells] Creating feat with spell choices:', {
        name: feat.name,
        id: feat.id,
        level,
        source,
        slotType,
        choiceMap: mergedChoices,
    });

    // Replace existing feat or add new
    const matchingFeats = character.feats.filter(
        f => f.source === source && f.level === level && f.slotType === slotType && usesSlot(f)
    );

    let updatedFeats: CharacterFeat[];
    let replacedFeatId: string | undefined;

    if (matchingFeats.length === 0) {
        updatedFeats = [...character.feats, newFeat];
    } else {
        const existingIndex = character.feats.findIndex(
            f => f.source === source && f.level === level && f.slotType === slotType && usesSlot(f)
        );
        const existingFeat = character.feats[existingIndex];

        if (isSpecializationGrantTag(existingFeat?.grantedBy)) {
            console.warn('[handleApplyFeatInnateSpells] Cannot replace feat granted by specialization');
            return null;
        }

        replacedFeatId = existingFeat.featId;
        updatedFeats = [...character.feats];
        updatedFeats[existingIndex] = newFeat;
    }

    updatedFeats = applyGrantedFeats(character, updatedFeats, feat, grantedItems, mergedChoices, level, slotType, replacedFeatId);

    let updatedCharacter: Character = {
        ...character,
        feats: updatedFeats,
    };

    if (replacedFeatId) {
        updatedCharacter = updateDedicationTrackingOnRemove(updatedCharacter, replacedFeatId);
    }

    updatedCharacter = updateDedicationTrackingOnAdd(updatedCharacter, feat, level);
    updatedCharacter = reconcileDedicationTracking(updatedCharacter);
    updatedCharacter = recalculateCharacter(updatedCharacter);
    return updatedCharacter;
}

/**
 * The entries "Clear" takes: the feats in slots of `slotType` that its picker can change. Free grants (Lengthy Diversion, Order
 * Explorer's feat...) occupy no slot (B599); the heritage's entries and an imposed class archetype Dedication are locked.
 */
export function clearableSlotFeats(character: Character, slotType: CharacterFeat['slotType']): CharacterFeat[] {
    return (character.feats || []).filter(f => f.slotType === slotType && usesSlot(f) && !isLockedFeatEntry(character, f));
}

/**
 * Removes the `clearableSlotFeats` of `slotType` (all levels) plus the bonus feats they granted: the "Clear" button of a
 * feat picker. The dedication tracking follows the remaining feats, so the picker stops offering the feats of an archetype
 * whose Dedication went with the slot. Returns null when there is nothing to clear.
 */
export function clearFeatSlotType(character: Character, slotType: CharacterFeat['slotType']): Character | null {
    const slotFeats = clearableSlotFeats(character, slotType);
    if (slotFeats.length === 0) return null;
    const { removed, reparent } = planGrantedFeatRemoval(character, slotFeats);
    return recalculateCharacter(reconcileDedicationTracking({
        ...character,
        // A feat also granted by a parent that stays is kept and handed over to that parent: same grantedBy, level, slot and
        // choice link a new grant of that parent would get (B611), so it follows the parent's level and plan choices
        feats: character.feats
            .filter(f => !slotFeats.includes(f) && !removed.includes(f))
            .map(f => {
                const to = reparent.get(f);
                return to ? withParent(f, to) : f;
            }),
    }));
}

/** Where a feat kept by "Clear" goes: the fields applyGrantedFeats gives a grant of the surviving parent. */
interface Reparent {
    grantedBy: string; level: number; slotType: CharacterFeat['slotType']; choiceParentId?: string;
    /** Lore fixed by the new parent (Eagle Knight: Politics) for an Additional Lore that changes parent: replaces the old parent's choice. */
    lore?: string;
}

function withParent(f: CharacterFeat, to: Reparent): CharacterFeat {
    const { choiceParentId: _old, ...rest } = f;
    const moved: CharacterFeat = { ...rest, grantedBy: to.grantedBy, level: to.level, slotType: to.slotType, ...(to.choiceParentId ? { choiceParentId: to.choiceParentId } : {}) };
    const def = to.lore ? findFeat(f.featId) : undefined;
    return def && to.lore ? { ...moved, choices: presetChoices(def, { lore: to.lore }), choiceMap: { lore: to.lore } } : moved;
}

/** The Lore the new parent `granter` fixes for an Additional Lore copy that is handed over to it (same rule as applyGrantedFeats' fixedLore). */
function loreOfParent(x: CharacterFeat, granter: string): string | undefined {
    return canonId(x.featId) === 'additional-lore' ? fixedGrantedLore(granter) : undefined;
}

/** One key per feat whatever alias (slug or Foundry _id) it is stored under. */
const canonId = (featId: string): string => findFeat(featId)?.id ?? featId;

/**
 * Feats (one count per copy, keyed by canonId) that `parent` grants through its own GrantItem rules: same source and logic as
 * applyGrantedFeats, run as if its grants were not on the sheet yet (a repeated grant counts its copies: Jotunborn Lore's two
 * Additional Lore). `facts` are the feats the sheet keeps, so a grant with a `feat:…` predicate is judged on them and a grant a
 * copy from another source stands for (see applyGrantedFeats) is not counted.
 */
function featsGrantedBy(character: Character, parent: CharacterFeat, facts: CharacterFeat[]): { granter: string; granterIds: string[]; counts: Map<string, number> } | undefined {
    const def = findFeat(parent.featId);
    if (!def) return undefined;
    const grants = parseGrantedItems(def);
    if (grants.length === 0) return undefined;
    const granterIds = [def.id, def.rawId].filter((x): x is string => !!x);
    const others = facts.filter(f => f !== parent && !(f.source === 'bonus' && !!f.grantedBy && granterIds.includes(f.grantedBy)));
    const counts = new Map<string, number>();
    applyGrantedFeats(character, [parent, ...others], def, grants, parent.choiceMap, parent.level, parent.slotType, undefined)
        .filter(f => f.source === 'bonus' && f.grantedBy === def.id)
        .forEach(f => counts.set(canonId(f.featId), (counts.get(canonId(f.featId)) ?? 0) + 1));
    return { granter: def.id, granterIds, counts };
}

/**
 * Which of `candidates` (bonus feats on their way out) stay because a feat in `survivors` grants them too, and where they go.
 * A keeper covers only as many copies as it grants and does not already hold on the sheet (Jotunborn Lore's two Additional Lore
 * and Eagle Knight Dedication's one: one copy stays). A feat granted by a candidate that stays follows its parent's new level,
 * slot and choice link (chain). Returns what is removed and the `reparent` of what stays.
 */
function rescueGrants(character: Character, survivors: CharacterFeat[], candidates: CharacterFeat[]): { removed: CharacterFeat[]; reparent: Map<CharacterFeat, Reparent> } {
    const reparent = new Map<CharacterFeat, Reparent>();
    const doomed = new Set(candidates);
    const capacityOf = new Map<CharacterFeat, ReturnType<typeof featsGrantedBy>>();
    const capacity = (g: CharacterFeat) => {
        if (!capacityOf.has(g)) capacityOf.set(g, featsGrantedBy(character, g, survivors));
        return capacityOf.get(g);
    };
    const handedOver = new Map<string, number>(); // copies already given to a keeper: `${index}:${canonId}`
    const slot = (g: CharacterFeat) => survivors.indexOf(g);
    // A copy that really belongs to a surviving parent (same grantedBy and level: a feat taken twice shares the slug) goes first
    const belongs = (x: CharacterFeat) => survivors.some(g => !!x.grantedBy && g.level === x.level && featAliases(g.featId).includes(x.grantedBy));
    const ordered = [...candidates.filter(belongs), ...candidates.filter(x => !belongs(x))];
    let rescued = true;
    while (rescued) {
        rescued = false;
        for (const x of ordered) {
            if (!doomed.has(x)) continue;
            const key = canonId(x.featId);
            const keeper = survivors.find(g => {
                const cap = capacity(g);
                const total = cap?.counts.get(key) ?? 0;
                if (!cap || total === 0) return false;
                const held = survivors.filter(f => f.source === 'bonus' && !!f.grantedBy && cap.granterIds.includes(f.grantedBy) && !reparent.has(f) && canonId(f.featId) === key).length;
                return total - held - (handedOver.get(`${slot(g)}:${key}`) ?? 0) > 0;
            });
            if (keeper) {
                doomed.delete(x);
                const id = `${slot(keeper)}:${key}`;
                handedOver.set(id, (handedOver.get(id) ?? 0) + 1);
                const granter = capacity(keeper)!.granter;
                reparent.set(x, { grantedBy: granter, level: keeper.level, slotType: keeper.slotType, choiceParentId: keeper.planChoiceId, lore: loreOfParent(x, granter) });
                rescued = true;
                continue;
            }
            // Granted by a feat that was just rescued (chain): it stays with its parent, at the parent's new level and slot
            const parent = x.grantedBy ? [...reparent.entries()].find(([r]) => featAliases(r.featId).includes(x.grantedBy!)) : undefined;
            if (parent) {
                doomed.delete(x);
                reparent.set(x, { grantedBy: x.grantedBy!, level: parent[1].level, slotType: parent[1].slotType, choiceParentId: parent[1].choiceParentId });
                rescued = true;
            }
        }
    }
    return { removed: candidates.filter(f => doomed.has(f)), reparent };
}

/**
 * A feat dropped because its granting feat was replaced (applyGrantedFeats) stays when another feat on the sheet grants it too
 * (Alchemical Scholar replaced while Munitions Crafter stays): `result` gets it back, handed over to that feat.
 */
function keepSharedGrants(character: Character, dropped: CharacterFeat[], result: CharacterFeat[]): CharacterFeat[] {
    // Another copy on the sheet stands for a dropped one only when the feat can be had once
    const orphans = dropped.filter(x => {
        const def = findFeat(x.featId);
        return (!!def && isRepeatableFeat(def)) || !result.some(f => canonId(f.featId) === canonId(x.featId));
    });
    if (orphans.length === 0) return result;
    const { reparent } = rescueGrants(character, result, orphans);
    if (reparent.size === 0) return result;
    // A feat the kept one granted (it stays on the sheet, not among the dropped) follows its parent's new level, slot and choice link
    const moved = new Map<CharacterFeat, CharacterFeat>();
    const follow = (parent: CharacterFeat, to: Reparent) => {
        for (const z of result) {
            if (moved.has(z) || z.source !== 'bonus' || !z.grantedBy || z.level !== parent.level || !featAliases(parent.featId).includes(z.grantedBy)) continue;
            const zTo: Reparent = { grantedBy: z.grantedBy, level: to.level, slotType: to.slotType, choiceParentId: to.choiceParentId };
            moved.set(z, withParent(z, zTo));
            follow(z, zTo);
        }
    };
    reparent.forEach((to, f) => follow(f, to));
    return [...result.map(z => moved.get(z) ?? z), ...[...reparent].map(([f, to]) => withParent(f, to))];
}

/**
 * What "Clear" removes for `roots`: the bonus feats they grant (see collectGrantedFeats), except the ones a feat that stays
 * also grants (A in the ancestry slot and B in a class slot both grant X: X has a single entry with grantedBy = the first
 * parent). Those stay and `reparent` hands them to the surviving parent, so clearing that one later removes them too.
 */
export function planGrantedFeatRemoval(character: Character, roots: CharacterFeat[]): { removed: CharacterFeat[]; reparent: Map<CharacterFeat, Reparent> } {
    const all = collectGrantedFeats(character.feats, roots);
    if (all.length === 0) return { removed: all, reparent: new Map() };
    const doomed = new Set<CharacterFeat>([...roots, ...all]);
    return rescueGrants(character, character.feats.filter(f => !doomed.has(f)), all);
}

/**
 * The bonus feats (`source: 'bonus'` + `grantedBy`) that go away with `roots`: granted by a root or, transitively, by a feat
 * they granted (A → B → C). `grantedBy` holds the slug while a feat picked from the list is stored under its Foundry _id, so
 * the match goes through every alias of each removed feat. Roots themselves are never returned.
 */
export function collectGrantedFeats(feats: CharacterFeat[], roots: CharacterFeat[]): CharacterFeat[] {
    const removedIds = new Set(roots.flatMap(f => featAliases(f.featId)));
    const rootSet = new Set(roots);
    const granted: CharacterFeat[] = [];
    let grew = true;
    while (grew) {
        grew = false;
        for (const f of feats) {
            if (rootSet.has(f) || granted.includes(f)) continue;
            if (f.source !== 'bonus' || !f.grantedBy || !removedIds.has(f.grantedBy)) continue;
            granted.push(f);
            featAliases(f.featId).forEach(id => removedIds.add(id));
            grew = true;
        }
    }
    return granted;
}
