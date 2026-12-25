/**
 * Recalculation steps: spell-granting items, archetype spellcasting, prepared slots, innate and devotion spells, focus pool.
 * Moved out of characterRecalculator.ts (see the builder-mode notes there).
 */

import { getShareEidolonMagicSpells } from './summonerSpells';
import { Character } from '../types';
import type { ArchetypeSpellcastingEntry, InnateSpell } from '../types/character';
import { processInnateSpellsFromFeats } from './featChoices';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { migratePreparedSlots } from './preparedSlots';
import { getSpellGrantingItem, getSpellForItemChoice, getAllSpellGrantingItemIds } from '../data/spellGrantingItems';
import { getAllInnateSpellsForCharacter, isInnateSpellSource } from '../data/innateSpellSources';
import { compareFeatSlots, getEffectiveFeats, getFeatsInPlay, getRedundantFeats, isRepeatableFeatId } from './featSlotUsage';
import { branchFor } from './grantOwnership';
import { innateFeatOrigin, innateFeatSlot, innateRowKey, keepInnateUses, usesOnSheet } from './innateRows';
import { withInnateCapacity } from './captivatorFeats';
import { resourceSourcePlan } from './resourceSourcePlan';
import { projectUses } from './classResources';
import { isCustomId } from './customPack';
import { getClassNameById } from '../data/classSpecializations';
import {
    getDevotionSpellsForCharacter,
    hasArchetypeSpellcasting,
    getArchetypeSpellTradition,
    getArchetypeSpellKeyAbility,
} from '../data/devotionSpellSources';
import { calculateMaxFocusPoints, getFocusPointsFrom, getFocusSources } from './focusCalculator';
import { getDedicationSpellcastingList, DEDICATION_SPELLCASTING, type DedicationSpellcasting } from './dedicationSpellcasting';
import { getInnateBaseProficiency } from './innateSpellStats';
import { focusOnlyCasting, getCastTraditions } from './spellSources';
import { parkEntrySlotUses, parkSlotUses } from './dormantSlots';
import { getSpellByStoredId } from './spellSlug';
import { getEsotericaCantrips } from './investigatorMethodology';
import { getArchetypeFeatFocusSpellIds, getArchetypeFeatTradition, getArchetypeFeatKeyAbility, getArchetypeFeatKeyAbilityOnly, getNonMonkQiTradition, getArchetypeWitchHexes, getClassFocusSpellIds } from './archetypeSpellFeats';
import { getChampionDevotionSpellIds, getAllChampionDevotionSpellIds } from './championDevotion';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { getCustomItemInnateSpells } from './customItems';
import { applyCustomSpellEffects, applyCustomSpellProficiency, getCustomPackInnateSpells, hasRepeatableCustomInnate } from './customEffects';
import { recalculateSpellcastingProficiency } from './recalcDefenses';
import { resonanceOf } from './wayfinderSlots';
import { activeEquipment, ruleEquipment } from './grantedItemsActive';

type Spellcasting = NonNullable<Character['spellcasting']>;
type CastingFields = NonNullable<Spellcasting['archetypeBaseline']>;

function initialCasting(items: InnateSpell[]): CastingFields {
    return { tradition: items[0]?.tradition ?? 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained' };
}

/**
 * Process spell-granting items and add spells to character
 * Official items require investment; custom grants specify whether it is needed.
 *
 * IMPORTANT: This function also REMOVES spells from items that are no longer
 * invested or have been removed from equipment entirely.
 */
export function processSpellGrantingItems(character: Character): Character {
    const updated = { ...character };
    const customSpells = getCustomItemInnateSpells(character);

    // Initialize spellcasting if not present (for non-spellcasters using magic items)
    if (!updated.spellcasting) {
        updated.spellcasting = {
            ...initialCasting(customSpells),
            spellSlots: {},
            knownSpells: [],
            focusPool: { current: 0, max: 0 },
        };
        // The rank of the class from the start, like a stored block: the steps below read it (Scroll Adept)
        updated.spellcasting = recalculateSpellcastingProficiency(updated, true).spellcasting!;
    }

    // Copy so writes below never mutate the input's spellcasting object
    updated.spellcasting = { ...updated.spellcasting };
    updated.spellcasting.innateSpells = [
        ...(updated.spellcasting.innateSpells ?? []).filter(usesOnSheet),
        ...customSpells,
    ];

    // Initialize knownSpells array if not present
    if (!updated.spellcasting.knownSpells) {
        updated.spellcasting.knownSpells = [];
    }

    // Get a global map of ALL spells that could be granted by ANY spell-granting item
    // This is needed to identify which known spells come from spell-granting items
    // so we can remove them when items are uninvested or removed
    const allSpellGrantingSpells = getAllSpellGrantingItemIds();

    const grantedSpells = currentItemSpellIds(updated);

    // Drop spells that an item added earlier but no longer grants (uninvested, no uses left, removed).
    // Spells that merely share an id with an item choice (e.g. learned from the spell browser) are kept,
    // unless the save predates itemGrantedSpells and an item that can grant them is still in the inventory.
    // The field is written below, so that cleanup runs once: afterwards a spell learned by hand is never dropped.
    const legacySave = updated.spellcasting.itemGrantedSpells === undefined;
    const previouslyItemGranted = new Set(updated.spellcasting.itemGrantedSpells || []);
    const itemIdsInInventory = new Set((updated.equipment || []).map(i => i.id));
    updated.spellcasting.knownSpells = updated.spellcasting.knownSpells.filter(spellId => {
        if (grantedSpells.has(spellId)) return true;
        if (previouslyItemGranted.has(spellId)) return false;
        const sourceItem = legacySave ? allSpellGrantingSpells[spellId] : undefined;
        return !(sourceItem && itemIdsInInventory.has(sourceItem));
    });

    // Add any newly granted spells that aren't already in the list (and remember that the item added them)
    const itemGranted: string[] = [];
    for (const spellId of grantedSpells) {
        if (!updated.spellcasting.knownSpells.includes(spellId)) {
            updated.spellcasting.knownSpells = [...updated.spellcasting.knownSpells, spellId];
            itemGranted.push(spellId);
        } else if (previouslyItemGranted.has(spellId)) {
            itemGranted.push(spellId);
        }
    }
    updated.spellcasting.itemGrantedSpells = itemGranted;

    return updated;
}

function currentItemSpellIds(updated: Character): Set<string> {
    const grantedSpells = new Set<string>();

    // Process each equipment item
    // wayfinders in destructive interference and their stones grant nothing (grantedItemsActive.ruleEquipment)
    const granting = new Set(ruleEquipment(updated.equipment));
    for (const item of updated.equipment || []) {
        // Custom grants use their own innate entries and counters, never class spell slots.
        if (item.custom || !granting.has(item)) continue;
        // Skip items that aren't invested
        if (!item.invested) continue;

        // Get spell-granting item configuration
        const spellGrantingItem = getSpellGrantingItem(item.id);
        // `listOnly`: the item casts the spell itself, it never joins the known spells
        if (!spellGrantingItem || spellGrantingItem.listOnly) continue;

        // Selected spell choice; an item with one fixed spell needs no selection
        const selectedChoice = item.spellGrant?.selectedChoice
            || (spellGrantingItem.choices.length === 1 ? spellGrantingItem.choices[0].value : undefined);
        if (!selectedChoice) continue;

        // Get the spell configuration for this choice
        const spellChoice = getSpellForItemChoice(item.id, selectedChoice);
        if (!spellChoice || !spellChoice.spellId) continue;

        // Check daily uses (if applicable)
        const dailyUses = item.spellGrant?.dailyUses;
        if (dailyUses && dailyUses.current <= 0) continue;

        // An aeon stone's resonant power: only with the stone slotted in an invested wayfinder (utils/wayfinderSlots.ts)
        const silent = (spellId: string) => !!spellChoice.spellUses?.[spellId]?.resonant && resonanceOf(activeEquipment(updated.equipment), item) !== 'active';
        // Add to granted spells set
        if (!silent(spellChoice.spellId)) grantedSpells.add(spellChoice.spellId);
        for (const extra of spellChoice.extraSpellIds || []) if (!spellChoice.listOnlySpells?.includes(extra) && !silent(extra)) grantedSpells.add(extra);
    }

    return grantedSpells;
}

let spellRankCache: Map<string, number> | null = null;
function lookupSpellRank(spellId: string): number | undefined {
    if (!spellRankCache) {
        spellRankCache = new Map();
        for (const sp of getSpells()) {
            spellRankCache.set(sp.id.toLowerCase().replace(/\s+/g, '-'), sp.rank);
            const nameSlug = sp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            if (!spellRankCache.has(nameSlug)) spellRankCache.set(nameSlug, sp.rank);
        }
    }
    return spellRankCache.get(spellId.toLowerCase());
}

/** Runs the one-time preparedSlots migration once the slot maxima are known (slots all 0 = not set up yet) */
export function migratePreparedSlotsStep(character: Character): Character {
    const slots = character.spellcasting?.spellSlots;
    if (!slots || !Object.values(slots).some(s => s.max > 0)) return character;
    return migratePreparedSlots(character, lookupSpellRank);
}

/**
 * Apply spellcasting granted by multiclass caster dedications (Basic/Expert/Master Spellcasting).
 * A non-caster uses the main block for its first dedication. Casters keep all dedications in separate entries.
 */
export function processDedicationSpellcasting(character: Character): Character {
    return withWitchFamiliarSpells(buildDedicationEntries(character));
}

/**
 * Witch archetype lessons: «your familiar learns the associated spell». It joins the archetype's known spells (the main block or the
 * `witch` entry), rebuilt every pass: only the ids this step added are removed, so spells added by hand stay.
 */
function withWitchFamiliarSpells(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc) return character;
    const wanted = getArchetypeWitchHexes(character).flatMap(h => h.familiarSpellId ?? []);
    const rebuild = <T extends { knownSpells?: string[]; grantedSpells?: string[] }>(entry: T): T => {
        if (!wanted.length && !entry.grantedSpells) return entry;
        const mine = new Set(entry.grantedSpells ?? []);
        const book = (entry.knownSpells ?? []).filter(id => !mine.has(id));
        const added = wanted.filter(id => !book.includes(id));
        const { grantedSpells: _gone, ...rest } = entry;
        return { ...rest, knownSpells: [...book, ...added], ...(added.length ? { grantedSpells: added } : {}) } as unknown as T;
    };
    const isWitch = (e: ArchetypeSpellcastingEntry) => e.archetypeSlug === 'witch';
    let next = sc.archetypeCasting === 'Witch Archetype' ? rebuild(sc) : sc;
    if (next.archetypeEntry && isWitch(next.archetypeEntry)) next = { ...next, archetypeEntry: rebuild(next.archetypeEntry) };
    if (next.archetypeEntries?.some(isWitch)) next = { ...next, archetypeEntries: next.archetypeEntries.map(e => (isWitch(e) ? rebuild(e) : e)) };
    return next === sc ? character : { ...character, spellcasting: next };
}

const dedicationId = (slug: string) => DEDICATION_SPELLCASTING[slug]?.feats?.dedication ?? `${slug}-dedication`;
const mainDedicationSlug = (casting: string) =>
    Object.entries(DEDICATION_SPELLCASTING).find(([, c]) => `${c.archetype} Archetype` === casting)?.[0];

const ownBook = (sc?: Spellcasting) => (sc?.knownSpells ?? []).filter(id => !sc?.itemGrantedSpells?.includes(id));

/** Only these choices travel with the book. Slot maxima, grants from items and character-wide resources do not. */
function dedicationChoices(source?: Spellcasting | ArchetypeSpellcastingEntry) {
    return {
        ...(source?.spellRanks && { spellRanks: source.spellRanks }),
        ...(source?.signatureSpells?.length && { signatureSpells: source.signatureSpells }),
        ...(source?.heightenedSpells?.length && { heightenedSpells: source.heightenedSpells }),
        ...(source?.preparedSpells?.length && { preparedSpells: source.preparedSpells }),
        ...(source?.preparedSlots && { preparedSlots: source.preparedSlots }),
        ...(source?.lastPreparedSlots && { lastPreparedSlots: source.lastPreparedSlots }),
        ...(source?.grantedSpells && { grantedSpells: source.grantedSpells }),
    };
}

function withoutDedicationChoices(sc: Spellcasting): Spellcasting {
    const { spellRanks: _ranks, signatureSpells: _signatures, heightenedSpells: _versions, preparedSpells: _old,
        preparedSlots: _today, lastPreparedSlots: _last, grantedSpells: _grants, ...rest } = sc;
    return rest;
}

// Old C1 saves can contain two books for the same dedication. Resolve legacy slugs only when combining those books.
const spellKey = (id: string) => getSpellByStoredId(id)?.id ?? id;

function mergePreparations(a: Spellcasting['preparedSlots'], b: Spellcasting['preparedSlots']) {
    if (!a || !b) return a ?? b;
    const merged = { ...a };
    for (const [rank, slots] of Object.entries(b)) {
        const row = [...(a[Number(rank)] ?? [])];
        const matched = new Set<number>();
        for (const slot of slots) {
            // Same spell prepared twice in one book means two slots. Match each copy at most once.
            const i = row.findIndex((other, index) => !matched.has(index)
                && spellKey(other.spellId ?? '') === spellKey(slot.spellId ?? '')
                && other.altSpellId === slot.altSpellId && other.swappedFrom === slot.swappedFrom
                && !!other.miraculous === !!slot.miraculous && !!other.combined === !!slot.combined);
            if (i < 0) matched.add(row.push(slot) - 1);
            else {
                matched.add(i);
                if (slot.expended) row[i] = { ...row[i], expended: true };
            }
        }
        merged[Number(rank)] = row;
    }
    return merged;
}

function mergeMixedBook(entry: ArchetypeSpellcastingEntry, main: ArchetypeSpellcastingEntry): ArchetypeSpellcastingEntry {
    const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b].map(spellKey))];
    const versions = [...(entry.heightenedSpells ?? []), ...(main.heightenedSpells ?? [])];
    const prepared = [...(entry.preparedSpells ?? []), ...(main.preparedSpells ?? [])];
    // Both counters may record the same spend. Keep the larger count and let the dedication cap it.
    const spent = (e: ArchetypeSpellcastingEntry) => parkSlotUses(e.spellSlots, e.dormantSlotsUsed, {}).dormant;
    const used = spent(entry);
    for (const [rank, count] of Object.entries(spent(main))) {
        const r = Number(rank);
        used[r] = Math.max(used[r] ?? 0, count);
    }
    return {
        ...entry,
        knownSpells: union(entry.knownSpells, main.knownSpells),
        ...(entry.spellRanks || main.spellRanks ? { spellRanks: { ...main.spellRanks, ...entry.spellRanks } } : {}),
        signatureSpells: union(entry.signatureSpells, main.signatureSpells),
        heightenedSpells: versions.filter((h, i) => versions.findIndex(v =>
            spellKey(v.spellId) === spellKey(h.spellId) && v.heightenedLevel === h.heightenedLevel) === i),
        preparedSpells: prepared.filter((p, i) => prepared.findIndex(v =>
            spellKey(v.spellId) === spellKey(p.spellId) && v.slotLevel === p.slotLevel) === i),
        preparedSlots: mergePreparations(entry.preparedSlots, main.preparedSlots),
        lastPreparedSlots: mergePreparations(entry.lastPreparedSlots, main.lastPreparedSlots),
        spellSlots: {}, dormantSlotsUsed: used,
    };
}

/** Snapshot by source before a level or class change. The new class may hide the old main dedication. */
export function savedDedicationEntries(sc: Spellcasting, includeMain: boolean): ArchetypeSpellcastingEntry[] {
    const slug = includeMain && sc.archetypeCasting && mainDedicationSlug(sc.archetypeCasting);
    const main: ArchetypeSpellcastingEntry | undefined = slug ? {
        archetype: DEDICATION_SPELLCASTING[slug].archetype, archetypeSlug: slug, tradition: sc.tradition,
        spellcastingType: sc.spellcastingType, keyAbility: sc.keyAbility, proficiency: sc.proficiency,
        spellSlots: sc.spellSlots, knownSpells: ownBook(sc), cantrips: DEDICATION_SPELLCASTING[slug].cantrips,
        ...dedicationChoices(sc),
        ...(sc.dormantSlotsUsed && { dormantSlotsUsed: sc.dormantSlotsUsed }),
    } : undefined;
    const entries = [
        ...(sc.archetypeEntry ? [sc.archetypeEntry] : []),
        ...(sc.archetypeEntries ?? []),
        ...(sc.dormantArchetypeEntries ?? []),
    ];
    if (!main) return entries;
    // C1: while the caster stays the same, buildDedicationEntries calls us with includeMain=false.
    // Only the next class change hands its ambiguous book to the named dedication.
    if (sc.builtForClassId && isSpellcasterClass(sc.builtForClassId)) {
        const same = entries.filter(e => e.archetypeSlug === slug);
        if (same.length) return [mergeMixedBook(same.reduce(mergeMixedBook), main), ...entries.filter(e => e.archetypeSlug !== slug)];
    }
    return [main, ...entries];
}

function buildDedicationEntries(character: Character): Character {
    const existing = character.spellcasting;
    const isCasterClass = !!character.classId && isSpellcasterClass(character.classId);
    const list = getDedicationSpellcastingList(character, isCasterClass ? getClassNameById(character.classId) ?? undefined : undefined);
    const ded = list[0] ?? null;
    const mainSlug = !isCasterClass && existing?.archetypeCasting ? mainDedicationSlug(existing.archetypeCasting) : undefined;
    const known = existing ? savedDedicationEntries(existing, !isCasterClass) : [];
    const replaceBook = (book: string[]) => {
        // An item can grant the very same spell as the old or the new book.
        const itemGrantedSpells = [...currentItemSpellIds(character)].filter(id => !book.includes(id));
        return { knownSpells: [...book, ...itemGrantedSpells], itemGrantedSpells };
    };
    const activeSlugs = new Set(list.map(e => e.archetypeSlug));
    // The baseline and empty slots are derived. A preparation or a spent slot
    // still belongs to the player even when the dedication has no known spells.
    const hasPreparations = (slots: Spellcasting['preparedSlots']) =>
        Object.values(slots ?? {}).some(row => row.some(s =>
            s.spellId || s.altSpellId || s.expended || s.miraculous || s.combined || s.swappedFrom));
    const hasSavedData = (e: ArchetypeSpellcastingEntry) =>
        e.knownSpells.length > 0 || Object.keys(e.spellRanks ?? {}).length > 0
        || !!e.signatureSpells?.length || !!e.heightenedSpells?.length || !!e.preparedSpells?.length
        || hasPreparations(e.preparedSlots) || hasPreparations(e.lastPreparedSlots)
        || Object.values(e.dormantSlotsUsed ?? {}).some(used => used > 0)
        || Object.values(e.spellSlots ?? {}).some(s => s.used > 0);
    const dormant = known.filter(e => !activeSlugs.has(e.archetypeSlug) && hasSavedData(e))
        .filter((e, i, entries) => entries.findIndex(k => k.archetypeSlug === e.archetypeSlug) === i);
    const withDormant = (sc: NonNullable<Character['spellcasting']>): NonNullable<Character['spellcasting']> => {
        const { dormantArchetypeEntries: _drop, ...rest } = sc;
        return dormant.length > 0 ? { ...rest, dormantArchetypeEntries: dormant } : rest;
    };
    const findPrev = (slug: string) => known.find(p => p.archetypeSlug === slug);
    const toEntry = (entry: DedicationSpellcasting, prev?: ArchetypeSpellcastingEntry): ArchetypeSpellcastingEntry => {
        const slots: NonNullable<Character['spellcasting']>['spellSlots'] = {};
        for (const [rank, count] of Object.entries(entry.slots)) {
            const r = Number(rank);
            slots[r] = { max: count, used: Math.min(prev?.spellSlots?.[r]?.used ?? 0, count) };
        }
        const built: ArchetypeSpellcastingEntry = {
            archetype: entry.archetype,
            archetypeSlug: entry.archetypeSlug,
            tradition: entry.tradition,
            spellcastingType: entry.type,
            keyAbility: entry.keyAbility,
            proficiency: entry.proficiency,
            spellSlots: slots,
            knownSpells: prev?.knownSpells ?? [],
            cantrips: entry.cantrips,
            ...dedicationChoices(prev),
        };
        // Level down: spent slots of a missing / smaller rank are parked and come back with the rank (builder invariant)
        return parkEntrySlotUses(prev, built);
    };
    const extras = list.slice(1).map(e => toEntry(e, findPrev(e.archetypeSlug)));
    const withExtras = (sc: NonNullable<Character['spellcasting']>) => {
        const { archetypeEntries: _drop, ...rest } = sc;
        return withDormant(extras.length > 0 ? { ...rest, archetypeEntries: extras } : rest);
    };

    if (isCasterClass) {
        // Caster class + caster dedication (e.g. Wizard with Cleric Dedication): the dedication becomes a
        // separate, additional spellcasting entry. The class entry is left untouched.
        if (!existing) return character;
        const entry = ded;
        if (!entry) {
            if (!existing.archetypeEntry && !existing.archetypeEntries && !existing.dormantArchetypeEntries) return character;
            const { archetypeEntry: _drop, archetypeEntries: _drop2, ...rest } = existing;
            return { ...character, spellcasting: withDormant(rest) };
        }
        const prev = findPrev(entry.archetypeSlug);
        return {
            ...character,
            spellcasting: withExtras({ ...existing, archetypeEntry: toEntry(entry, prev) }),
        };
    }

    if (!ded) {
        if (existing?.archetypeCasting) {
            // Drop the dedication's slots and book. processInnateSpells restores the
            // four casting fields once the shared focus and innate rows are current.
            const { archetypeCasting: _drop, archetypeEntries: _drop2, archetypeBaseline: _old, ...rest } = withoutDedicationChoices(existing);
            // The cantrips belong to the dedication: parked in a dormant entry (withDormant), given back if it returns
            return { ...character, spellcasting: tagParkedSlots(parkEntrySlotUses(existing, withDormant({ ...rest, spellSlots: {}, ...(mainSlug ? replaceBook([]) : {}) })), mainSlug) };
        }
        if (existing?.dormantArchetypeEntries || existing?.archetypeBaseline) {
            const { archetypeBaseline: _old, ...rest } = existing;
            return { ...character, spellcasting: withDormant(rest) };
        }
        return character;
    }

    // The dedication returned (builder-mode: instinct switched back): its parked cantrips come back
    const switched = !!mainSlug && mainSlug !== ded.archetypeSlug; // another caster dedication took the block over: A's spells stay with A
    // Spent slots (active or parked in `dormantSlotsUsed`) belong to the dedication that spent them: a different one starts fresh
    const parkedFor = existing?.dormantSlotsFor ?? (existing?.archetypeCasting && !switched ? ded.archetypeSlug : undefined);
    const inherits = !switched && (!existing?.dormantSlotsUsed || parkedFor === ded.archetypeSlug);
    const { dormantSlotsUsed: _orphan, dormantSlotsFor: _orphanFor, ...existingNoParked } = existing ?? {} as NonNullable<Character['spellcasting']>;
    const existingForSlots = existing ? (inherits ? existing : existingNoParked as NonNullable<Character['spellcasting']>) : undefined;
    const parked = !existing?.archetypeCasting || switched ? findPrev(ded.archetypeSlug) : undefined;
    // A returning book brings its own spent slots. A new dedication never inherits the previous one's spending.
    const previousSlots = parked ?? (switched ? undefined : existingForSlots);
    const spellSlots: NonNullable<Character['spellcasting']>['spellSlots'] = {};
    for (const [rank, count] of Object.entries(ded.slots)) {
        const r = Number(rank);
        spellSlots[r] = { max: count, used: Math.min(previousSlots?.spellSlots?.[r]?.used ?? 0, count) };
    }

    const book = parked?.knownSpells;
    const parkedBlock = parkEntrySlotUses(previousSlots, withExtras({
            knownSpells: [],
            focusPool: { current: 0, max: 0 },
            ...(existingForSlots && (switched || parked) ? withoutDedicationChoices(existingForSlots) : existingForSlots),
            ...(switched ? replaceBook(book ?? []) : book?.length ? replaceBook([...new Set([...book, ...ownBook(existing)])]) : {}),
            ...dedicationChoices(parked),
            archetypeBaseline: initialCasting(getCustomItemInnateSpells(character)),
            tradition: ded.tradition,
            spellcastingType: ded.type,
            keyAbility: ded.keyAbility,
            proficiency: ded.proficiency,
            spellSlots,
            archetypeCasting: `${ded.archetype} Archetype`,
        } as NonNullable<Character['spellcasting']>));
    return { ...character, spellcasting: tagParkedSlots(parkedBlock, ded.archetypeSlug) };
}

/** Marks which dedication the parked slot uses of the main block belong to (see `dormantSlotsFor`). */
function tagParkedSlots(sc: NonNullable<Character['spellcasting']>, slug: string | undefined): NonNullable<Character['spellcasting']> {
    const { dormantSlotsFor: _drop, ...rest } = sc;
    return sc.dormantSlotsUsed && slug ? { ...rest, dormantSlotsFor: slug } : rest;
}

// Freeze the old slot-based key once, including copy zero. A new pick can precede
// an existing one, and suspended picks must still reserve their keys.
export function distinguishInnateCopies(character: Character): Character {
    // feats-grezzo: l'identità delle copie si assegna sul piano intero, prima di spostamenti e sospensioni.
    const entries = character.feats ?? [];
    const reserved = new Map<string, number>();
    for (const [i, f] of entries.entries()) {
        if (!f.innateOrigin && f.innateCopy === undefined) continue;
        const key = `${getFeatById(f.featId)?.id ?? f.featId}|${innateFeatSlot(f)}`;
        if (!reserved.has(key)) reserved.set(key, i);
    }
    let feats = entries;
    for (const [i, f] of entries.entries()) {
        if (!isRepeatableFeatId(f.featId)) continue;
        const feat = getFeatById(f.featId);
        if (!feat) continue;
        const id = feat.id;
        const key = `${id}|${innateFeatSlot(f)}`;
        if (f.innateOrigin && reserved.get(key) === i) continue;
        if (isCustomId(id)) {
            if (!hasRepeatableCustomInnate(id)) continue;
        } else if (!isInnateSpellSource(id) && !parseFeatChoices(feat).some(c => c.type === 'spell')) continue;
        const copy = { ...f, innateOrigin: innateFeatOrigin(f) };
        if (reserved.has(key) && reserved.get(key) !== i) {
            copy.innateCopy = 1;
            while (reserved.has(`${id}|${innateFeatSlot(copy)}`)) copy.innateCopy++;
        }
        if (feats === entries) feats = [...feats];
        feats[i] = copy;
        reserved.set(`${id}|${innateFeatSlot(copy)}`, i);
    }
    return feats === entries ? character : { ...character, feats };
}

function innateRowsAtLevel(updated: Character, legacyKeys: Map<string, string>, plan = false) {
    // Get all innate spells from backgrounds and feats (static sources)
    const newInnateSpells = getAllInnateSpellsForCharacter({ ...updated, feats: getEffectiveFeats(updated).sort(compareFeatSlots), castTraditions: getCastTraditions(updated) });

    // Process innate spells from feat choices (dynamic sources like Captivator Dedication cantrips)
    // This must be done AFTER static sources to properly merge
    const result = processInnateSpellsFromFeats({ ...updated, spellcasting: { ...updated.spellcasting! } });

    // One row per spell and source (innateRowKey): two sources of one spell keep their own uses
    const rows = new Map<string, InnateSpell>();
    const add = (spell: InnateSpell) => {
        const key = innateRowKey(spell);
        if (!rows.has(key)) rows.set(key, withInnateCapacity(updated, spell));
    };
    newInnateSpells.forEach(add);
    // A feat of the registry grants its picked spell there (Arcane Tattoos, Dragon Spit): its ChoiceSet would add it twice
    if (updated.feats) for (const spell of result.spellcasting?.innateSpells ?? []) { // feats-grezzo: solo controllo di presenza della lista (vedi processInnateSpellsFromFeats)
        if (!(spell.sourceKey && isInnateSpellSource(spell.sourceKey))) add(spell);
    }
    // Summoner, Share Eidolon Magic: the eidolon's innate spells
    getShareEidolonMagicSpells(result).forEach(add);
    // Palatine Detective, Esoterica methodology: one divine and one occult cantrip, at will, Intelligence
    for (const ec of getEsotericaCantrips(result)) add({ ...ec, uses: 0, maxUses: 0 });
    getCustomPackInnateSpells(updated, legacyKeys, plan).forEach(add);
    return rows;
}

/**
 * Process innate spells from backgrounds and feats
 * These are spells granted by sources like Zodiac Bound background or Efreeti Magic feat
 */
export function processInnateSpells(character: Character, fullPlan?: Character): Character {
    const updated = { ...character };

    // Initialize spellcasting if not present (for non-spellcasters with innate spells)
    if (!updated.spellcasting) {
        updated.spellcasting = {
            tradition: 'arcane', // Default, may be overridden by class
            spellcastingType: 'spontaneous',
            keyAbility: 'int',
            proficiency: 'untrained',
            spellSlots: {},
            knownSpells: [],
            focusPool: { current: 0, max: 0 },
        };
    }

    // Only spent rows need to survive while hidden. Rebuild the plan only when one is
    // missing, so removing its source or changing its spell also forgets the counter.
    const previous = [
        ...(updated.spellcasting.innateSpells ?? []).filter(usesOnSheet).map(s => withInnateCapacity(updated, s, true)),
        ...(updated.spellcasting.dormantInnateSpells ?? []),
    ];
    const legacyKeys = new Map<string, string>();
    const rows = innateRowsAtLevel(updated, legacyKeys);
    const missing = previous.some(s => s.uses < s.maxUses && !rows.has(innateRowKey(s)));
    const future: InnateSpell[] = [];
    if (missing) {
        const plan = resourceSourcePlan(updated, fullPlan);
        const complete = plan.fighterFlexibility?.temporaryFeats?.length ? distinguishInnateCopies(plan) : plan;
        const planned = innateRowsAtLevel(complete, legacyKeys, true);
        // Even at level 20 a lower copy can hide an entire branch, or just another answer of the
        // same feat. Its uses remain spent until the player removes the source or changes the spell.
        const inPlay = getFeatsInPlay(complete);
        for (const parent of getRedundantFeats(inPlay)) {
            const feats = branchFor(inPlay, parent);
            if (feats === inPlay) continue;
            for (const [key, spell] of innateRowsAtLevel({ ...complete, feats }, legacyKeys, true)) {
                if (!planned.has(key)) planned.set(key, spell);
            }
        }
        for (const [key, spell] of planned) if (!rows.has(key)) future.push(spell);
    }
    // Match just once, including legacy rows without a source key and shared-use groups.
    const kept = keepInnateUses([...rows.values(), ...future], previous, legacyKeys);
    const dormant = kept.slice(rows.size).filter(s => s.uses < s.maxUses);
    const customItems = getCustomItemInnateSpells(updated);
    const result = { ...updated, spellcasting: {
        ...updated.spellcasting,
        innateSpells: [...kept.slice(0, rows.size), ...customItems],
        dormantInnateSpells: dormant.length ? dormant : undefined,
    } };

    const sc = result.spellcasting;
    if (isSpellcasterClass(result.classId) || (!sc.archetypeCasting && Object.keys(sc.spellSlots ?? {}).length)) return result;
    // B417: at this step focusSpells is still the previous recalculation's list (processDevotionSpells rebuilds it later). The
    // focus spells the previous pass recorded as managed (archetype feat spells, devotion sources, Champion devotion) are rebuilt
    // there, so they do not count: the result is the same on the first and on every later recalculation.
    const rebuiltFocus = new Set([...(sc.archetypeFocusSpells ?? []), ...(sc.devotionFocusSpells ?? []), ...getAllChampionDevotionSpellIds()]);
    const keptFocus = (sc.focusSpells ?? []).filter(id => !rebuiltFocus.has(id));
    // The same four fields belong to the live block whenever no dedication owns
    // it, including old saves where the last removal left no trace.
    const baseline = underlyingCasting(result, sc, keptFocus, customItems);
    if (sc.archetypeCasting) sc.archetypeBaseline = baseline;
    else Object.assign(sc, baseline);
    if (sc.dormantArchetypeEntries) sc.dormantArchetypeEntries = sc.dormantArchetypeEntries.map(e => ({ ...e, baseline }));
    return result;
}

// Use the current shared sources on a fresh block without the caster dedications.
// Only the four fields leave this view, never books, slots or spending counters.
function underlyingCasting(character: Character, sc: Spellcasting, keptFocus: string[], customItems: InnateSpell[]): CastingFields {
    const excluded = new Set(sc.archetypeEntries?.map(e => dedicationId(e.archetypeSlug)));
    const main = sc.archetypeCasting && mainDedicationSlug(sc.archetypeCasting);
    if (main) excluded.add(dedicationId(main));
    const feats = getEffectiveFeats(character).filter(f => !excluded.has(getFeatById(f.featId)?.id ?? f.featId));
    // Custom focus is added after innate casting. Its previous rows do not count yet.
    const focusSpells = keptFocus.filter(id => !sc.customFocusSpells?.includes(id));
    const items = sc.itemGrantedSpells ?? [];
    const clean: Character = { ...character, feats, spellcasting: {
        ...initialCasting(customItems),
        spellSlots: {}, knownSpells: items, itemGrantedSpells: items, focusSpells,
        rituals: sc.rituals, focusPool: { current: 0, max: 0 },
    } };
    const initial = clean.spellcasting!;
    // Removing a dedication can also disable other feats and their innate spells.
    // Reuse the live rows only when the sources are unchanged.
    initial.innateSpells = excluded.size ? [...innateRowsAtLevel(clean, new Map()).values(), ...customItems] : sc.innateSpells;
    if (!focusSpells.length && initial.innateSpells?.length) {
        if (hasArchetypeSpellcasting(clean)) Object.assign(initial, neutralCastingEntry(clean));
        else {
            initial.tradition = initial.innateSpells.find(sp => sp.tradition)?.tradition ?? initial.tradition;
            initial.proficiency = getInnateBaseProficiency(clean.level || 1);
        }
    }
    Object.assign(initial, focusOnlyCasting(clean));
    let view = processDevotionSpells(clean);
    view = applyCustomSpellEffects(view, clean);
    view = recalculateSpellcastingProficiency(view);
    view = applyCustomSpellProficiency(view);
    const { tradition, spellcastingType, keyAbility, proficiency } = view.spellcasting!;
    return { tradition, spellcastingType, keyAbility, proficiency };
}

/**
 * The spell sources of a non-caster are gone (feat removed): give the entry back the defaults a source had overwritten
 * (Magical Scholastics left an occult / expert entry on a Fighter after its Dedication was removed; the same for the
 * tradition set by Wyldsinger / Shadow Magic). Does nothing while any spell, slot or casting archetype remains.
 */
function restoreEmptyCastingDefaults(result: Character): Character {
    const sc = result.spellcasting;
    if (sc && !(result.classId && isSpellcasterClass(result.classId)) && !sc.archetypeCasting
        && (sc.focusSpells?.length ?? 0) === 0 && (sc.knownSpells?.length ?? 0) === 0 && (sc.itemGrantedSpells?.length ?? 0) === 0
        && Object.keys(sc.spellSlots || {}).length === 0 && (sc.innateSpells?.length ?? 0) === 0 && sc.proficiency !== 'untrained') {
        const neutral = neutralCastingEntry(result);
        if (sc.tradition !== neutral.tradition || sc.keyAbility !== neutral.keyAbility || sc.proficiency !== neutral.proficiency) {
            return { ...result, spellcasting: { ...sc, ...neutral } };
        }
    }
    return result;
}

/** The neutral tradition / attribute / rank of the single spellcasting entry when no spell source claims it. */
function neutralCastingEntry(result: Character) {
    return { tradition: 'arcane', keyAbility: 'cha', proficiency: 'trained', ...focusOnlyCasting(result) } as const;
}

/**
 * Process devotion spells from archetype dedication feats
 * These are focus spells granted by archetype dedications like Blessed One Dedication
 *
 * This function:
 * 1. Initializes spellcasting data for non-spellcasters if needed
 * 2. Adds devotion spells to the focusSpells array
 * 3. Updates focus pool max for feats that grant Focus Points
 */
export function processDevotionSpells(character: Character): Character {
    // NOTE (decision 2026-11-19, the one base spell statistic): the stored block is never written with the base (spellSources.ts getSpellBaseProficiency). A written
    // rank would be sticky (the placeholder block of a non-caster is only reset by the branches below, which stop running when another source appears) and the class
    // caster's block is rebuilt from the class progression later in the pass anyway. Every reader takes max(stored, base) at read time (spellStats.ts
    // getSpellcastingStats) or reads the effective rank itself (Eldritch Shot, Magus Spellstrike, Wizard Bond, prerequisites...).
    const updated = { ...character };

    // Champions get their deity's devotion spell (Lay on Hands / Touch of the Void) from the class itself
    const championDevotion = getChampionDevotionSpellIds(updated);
    const hasArchetypeDevotion = hasArchetypeSpellcasting(updated);
    // Archetype spell feats (Arcane School Spell, Order Spell, ...): spell depends on the dedication choice
    const archetypeFeatSpells = getArchetypeFeatFocusSpellIds(updated);
    // A spell an archetype feat gave earlier and the class gives now stays: from here on it is the class's copy
    const classOwned = getClassFocusSpellIds(updated);
    const previousArchetypeSpells = new Set([...(updated.spellcasting?.archetypeFocusSpells || []), ...(updated.spellcasting?.devotionFocusSpells || [])]
        .filter(id => !classOwned.has(id)));

    if (!hasArchetypeDevotion && championDevotion.length === 0 && archetypeFeatSpells.length === 0) {
        // Nothing to grant: drop a Champion devotion spell left over from a deity / class change
        // (and the focus spells given by devotion sources / archetype spell feats that are gone: Cultivator, Wyldsinger...)
        const existing = updated.spellcasting?.focusSpells;
        if (updated.spellcasting && existing?.length) {
            const managed = new Set(getAllChampionDevotionSpellIds());
            if (existing.some(id => managed.has(id) || previousArchetypeSpells.has(id))) {
                updated.spellcasting = { ...updated.spellcasting, focusSpells: existing.filter(id => !managed.has(id) && !previousArchetypeSpells.has(id)) };
            }
        }
        if (updated.spellcasting?.archetypeFocusSpells || updated.spellcasting?.devotionFocusSpells) {
            const { archetypeFocusSpells: _dropped, devotionFocusSpells: _dropped2, ...rest } = updated.spellcasting;
            void _dropped; void _dropped2;
            updated.spellcasting = rest as NonNullable<Character['spellcasting']>;
        }
        // the tradition / key ability a gone spell source had set go back to the defaults
        return restoreEmptyCastingDefaults(updated);
    }

    // Initialize spellcasting if not present (for non-spellcasters with archetype devotion spells)
    if (!updated.spellcasting) {
        const featSpellTradition = archetypeFeatSpells.length ? getSpells().find(sp => sp.id === archetypeFeatSpells[0])?.traditions?.[0] : undefined;
        const tradition = getArchetypeSpellTradition(updated) || getArchetypeFeatTradition(updated) || (['arcane', 'divine', 'occult', 'primal'].includes(featSpellTradition || '') ? featSpellTradition as 'arcane' | 'divine' | 'occult' | 'primal' : 'divine');
        const keyAbility = getArchetypeSpellKeyAbility(updated) || 'cha';

        updated.spellcasting = {
            tradition,
            spellcastingType: 'spontaneous',
            keyAbility,
            proficiency: 'trained', // Archetype dedications grant trained proficiency
            spellSlots: {},
            knownSpells: [],
            focusPool: { current: 0, max: 0 },
        };
    }

    // Copy before mutating so the caller's object is untouched; Champion devotion spells are rebuilt from scratch
    const managed = new Set(getAllChampionDevotionSpellIds());
    // Archetype spell feat ids from the previous pass are rebuilt too (choice change / feat removal drops them)
    const focusSpells = (updated.spellcasting.focusSpells || []).filter(id => !managed.has(id) && !previousArchetypeSpells.has(id));
    updated.spellcasting = { ...updated.spellcasting, focusSpells, archetypeFocusSpells: archetypeFeatSpells };

    const classCasting = focusOnlyCasting(updated);
    if (classCasting && !updated.spellcasting.archetypeCasting) {
        updated.spellcasting = { ...updated.spellcasting, ...classCasting };
    }

    // Shadowdancer focus spells are occult, Charisma: a character without any other casting gets that instead of the placeholder
    const sc = updated.spellcasting;
    const featTradition = getArchetypeFeatTradition(updated);
    const noOtherCasting = !classCasting && !hasArchetypeDevotion && !sc.archetypeCasting && !Object.keys(sc.spellSlots || {}).length && !(sc.knownSpells || []).length;
    const qiTradition = getNonMonkQiTradition(updated);
    if (featTradition && noOtherCasting) {
        // The feat that fixes the tradition may state the attribute (Holy Bloom: Wisdom); proficiency restarts from trained here (the base statistic is read, never stored)
        updated.spellcasting = { ...sc, tradition: featTradition, keyAbility: getArchetypeFeatKeyAbility(updated), proficiency: 'trained' };
    } else if (qiTradition && noOtherCasting) {
        // Qi spells from an archetype and nothing else that casts: the block shows their tradition and Wisdom
        updated.spellcasting = { ...sc, tradition: qiTradition, keyAbility: 'wis', proficiency: 'trained' };
    } else if (!featTradition && noOtherCasting) {
        // A feat that states the attribute but no tradition (Waking Dream: Wisdom): only the attribute of the block changes, the tradition stays the neutral one
        // (not guessed); on a caster the focus spell stays on the class source, so this branch does not run
        const keyOnly = getArchetypeFeatKeyAbilityOnly(updated);
        if (keyOnly) updated.spellcasting = { ...sc, keyAbility: keyOnly, proficiency: 'trained' };
    }
    // A devotion dedication (Blessed One...) and no class source: the block is only the neutral placeholder (every source reads its own numbers from getSpellSources),
    // rebuilt every pass to its neutral values. Tradition, attribute and rank written there by an old version (Perfect Ki used to leave occult / Wisdom / expert) never
    // stay: the header would show them. The real rank is the base statistic, read (spellSources.ts getSpellBaseProficiency).
    const placeholder = updated.spellcasting;
    if (hasArchetypeDevotion && !classCasting && !placeholder.archetypeCasting && !Object.keys(placeholder.spellSlots || {}).length && !(placeholder.knownSpells || []).length
        && placeholder.proficiency !== 'untrained') {
        const neutral = neutralCastingEntry(updated);
        if (placeholder.tradition !== neutral.tradition || placeholder.keyAbility !== neutral.keyAbility || placeholder.proficiency !== neutral.proficiency) {
            updated.spellcasting = { ...placeholder, ...neutral };
        }
    }
    // (Perfect Ki Expert / Exemplar / Grandmaster used to raise the block here. Superseded by the one base statistic, 2026-11-19: their `subfeatures` rank 2 / 2 / 3
    // raises the base like every other feat, read by spellSources.ts getSpellBaseProficiency.)

    // Get all devotion spells from archetype dedication feats (plus the Champion class devotion spell)
    const sourceSpellIds = getDevotionSpellsForCharacter(updated);
    const devotionSpellIds = [...championDevotion, ...sourceSpellIds, ...archetypeFeatSpells];

    // Add devotion spells to focusSpells (avoiding duplicates). The ones a devotion source adds here are remembered, so they
    // go away again with the source (a spell a class already gave is not claimed)
    const claimed: string[] = [];
    for (const spellId of devotionSpellIds) {
        if (!focusSpells.includes(spellId)) {
            focusSpells.push(spellId);
            if (sourceSpellIds.includes(spellId) && !championDevotion.includes(spellId) && !archetypeFeatSpells.includes(spellId)) claimed.push(spellId);
        }
    }
    if (claimed.length) updated.spellcasting = { ...updated.spellcasting, devotionFocusSpells: claimed };
    else if (updated.spellcasting.devotionFocusSpells) {
        const { devotionFocusSpells: _gone, ...rest } = updated.spellcasting;
        void _gone;
        updated.spellcasting = rest as NonNullable<Character['spellcasting']>;
    }

    // Note: Focus pool is updated by updateFocusPool() which is called after this function

    return updated;
}

/**
 * Update focus pool for all characters
 * Calculates Focus Points from all sources (class features, archetype dedications, etc.)
 * This should be called for ALL characters, not just those with archetype spellcasting
 * A command that spends writes `current` and leaves the rest; one that gives points back goes through withFocusPoints (focusRecovery.ts)
 */
export function updateFocusPool(character: Character, fullPlan?: Character): Character {
    if (!character.spellcasting) return character;
    const { focusSpentSources, ...sc } = character.spellcasting;
    const max = calculateMaxFocusPoints(character);
    const pool = sc.focusPool ?? { max: 0, current: 0 };

    // A previous save may only remember how many spent points stopped fitting.
    // Reconstruct the smallest pool consistent with those points.
    const beyond = pool.spentBeyondMax ?? 0;
    let from = pool.dormantCurrent ?? pool.current;
    let fromMax = (pool.dormantCurrent === undefined ? pool.max : pool.dormantMax ?? max) + beyond;
    /** The sources there at the last spend or recovery; unknown in an old save */
    let sources = focusSpentSources;
    // Most spending commands write just current. A difference from the last projection
    // means the player acted at that maximum, which replaces the old reference.
    const shownNew = pool.dormantNew ?? 0;
    if (projectUses(from, fromMax, pool.max - shownNew) + shownNew !== pool.current) {
        from = pool.current;
        fromMax = pool.max;
        sources = undefined;
    }
    const spent = from < fromMax;
    // Keep the last spending reference intact until the plan loses the sources it was spent from.
    if (!max) {
        const plan = resourceSourcePlan(character, fullPlan);
        if (!(sources && spent ? getFocusPointsFrom(plan, sources) : calculateMaxFocusPoints(plan))) {
            return { ...character, spellcasting: { ...sc, focusPool: { current: 0, max: 0 } } };
        }
        // Even old saves without dormantMax keep their remembered current until a pool exists again.
        if (!pool.max && pool.dormantCurrent !== undefined && !pool.dormantMax) return character;
    }
    // The spent points stay with those sources: when one gives its place to another, the point of the new one arrives full.
    const kept = sources && spent ? getFocusPointsFrom(character, sources) : max;
    const dormantNew = kept < Math.min(fromMax, max) ? max - kept : 0;
    const remember = fromMax > 0 && (fromMax !== max || dormantNew > 0) && (spent || !max);
    // Refilled before the rest: the list follows the sources of the moment, ready for the next spend
    if (!spent) sources = focusSpentSources && getFocusSources(character);
    else if (!remember) sources ??= getFocusSources(character);
    const focusPool = {
        max, current: projectUses(from, fromMax, max - dormantNew) + dormantNew,
        ...(remember ? { dormantCurrent: from, dormantMax: fromMax } : {}),
        ...(dormantNew ? { dormantNew } : {}),
    };
    return { ...character, spellcasting: { ...sc, focusPool, ...(sources ? { focusSpentSources: sources } : {}) } };
}
