/**
 * Recalculation steps: spell-granting items, archetype spellcasting, prepared slots, innate and devotion spells, focus pool.
 * Moved out of characterRecalculator.ts (see the builder-mode notes there).
 */

import { getShareEidolonMagicSpells } from './summonerSpells';
import { Character } from '../types';
import type { ArchetypeSpellcastingEntry, FocusPool, InnateSpell } from '../types/character';
import { processInnateSpellsFromFeats } from './featChoices';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { migratePreparedSlots } from './preparedSlots';
import { getSpellGrantingItem, getSpellForItemChoice, getAllSpellGrantingItemIds } from '../data/spellGrantingItems';
import { getAllInnateSpellsForCharacter, isInnateSpellSource } from '../data/innateSpellSources';
import { compareFeatSlots, getEffectiveFeats, isRepeatableFeatId } from './featSlotUsage';
import { innateFeatOrigin, innateFeatSlot, innateRowKey, keepInnateUses, usesOnSheet } from './innateRows';
import { withInnateCapacity } from './captivatorFeats';
import { resourceSourcePlan } from './resourceSourcePlan';
import { isCustomId } from './customPack';
import { getClassNameById } from '../data/classSpecializations';
import {
    getDevotionSpellsForCharacter,
    hasArchetypeSpellcasting,
    getArchetypeSpellTradition,
    getArchetypeSpellKeyAbility,
} from '../data/devotionSpellSources';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getDedicationSpellcastingList, DEDICATION_SPELLCASTING, type DedicationSpellcasting } from './dedicationSpellcasting';
import { getInnateBaseProficiency } from './innateSpellStats';
import { focusOnlyClassView } from './spellSources';
import { getFocusOnlyClassCasting } from '../data/focusOnlyClassCasting';
import { parkEntrySlotUses } from './dormantSlots';
import { getEsotericaCantrips } from './investigatorMethodology';
import { isVindicator } from './rangerHuntersEdge';
import { getArchetypeFeatFocusSpellIds, getArchetypeFeatTradition, getArchetypeFeatKeyAbility, getArchetypeFeatKeyAbilityOnly, getNonMonkQiTradition, getArchetypeWitchHexes, withQiTraditionInUse, getClassFocusSpellIds } from './archetypeSpellFeats';
import { getChampionDevotionSpellIds, getAllChampionDevotionSpellIds } from './championDevotion';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { getCustomItemInnateSpells } from './customItems';
import { getCustomPackInnateSpells, hasRepeatableCustomInnate } from './customEffects';
import { resonanceOf } from './wayfinderSlots';
import { activeEquipment, ruleEquipment } from './grantedItemsActive';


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
            tradition: customSpells[0]?.tradition ?? 'arcane',
            spellcastingType: 'spontaneous',
            keyAbility: 'cha', // Innate spells use Charisma by default
            proficiency: 'trained', // Innate spells are trained
            spellSlots: {},
            knownSpells: [],
            focusPool: { current: 0, max: 0 },
        };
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

    // Get all gear data

    // Get a global map of ALL spells that could be granted by ANY spell-granting item
    // This is needed to identify which known spells come from spell-granting items
    // so we can remove them when items are uninvested or removed
    const allSpellGrantingSpells = getAllSpellGrantingItemIds();

    // First, collect all spells that should be granted by currently invested items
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
 * Only for characters whose class is not itself a spellcaster (one spellcasting entry is modelled).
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

function buildDedicationEntries(character: Character): Character {
    const existing = character.spellcasting;
    const isCasterClass = !!character.classId && isSpellcasterClass(character.classId);
    const list = getDedicationSpellcastingList(character, isCasterClass ? getClassNameById(character.classId) ?? undefined : undefined);
    const ded = list[0] ?? null;

    // Entries from the second caster dedication on (the first lives in `archetypeEntry` / the main block)
    const prevExtras = existing?.archetypeEntries ?? [];
    // Non-caster class: the main block IS the dedication's entry. Its spells are the dedication's, so they are an entry
    // like any other for the dormant bookkeeping below (E11 / QA v5 D M-1: Bloodrager cantrips stayed after the instinct changed)
    const mainSlug = !isCasterClass && existing?.archetypeCasting ? mainDedicationSlug(existing.archetypeCasting) : undefined;
    const mainEntry: ArchetypeSpellcastingEntry[] = mainSlug && existing ? [{
        archetype: existing.archetypeCasting!.replace(/\s+Archetype$/, ''), archetypeSlug: mainSlug, tradition: existing.tradition,
        spellcastingType: existing.spellcastingType, keyAbility: existing.keyAbility, proficiency: existing.proficiency,
        spellSlots: existing.spellSlots, knownSpells: existing.knownSpells ?? [], cantrips: 0,
        ...(existing.preparedSlots && { preparedSlots: existing.preparedSlots }),
        ...(existing.archetypeBaseline ? { baseline: existing.archetypeBaseline } : {}),
        ...(existing.grantedSpells ? { grantedSpells: existing.grantedSpells } : {}),
        ...(existing.dormantSlotsUsed ? { dormantSlotsUsed: existing.dormantSlotsUsed } : {}),
    }] : [];
    // Every entry seen so far (active or dormant): an entry whose dedication is above the level keeps its spells
    const known = [
        ...(existing?.archetypeEntry ? [existing.archetypeEntry] : []),
        ...prevExtras,
        ...mainEntry,
        ...(existing?.dormantArchetypeEntries ?? []),
    ];
    const activeSlugs = new Set(list.map(e => e.archetypeSlug));
    // Keep an otherwise empty snapshot only while its source is still planned. The
    // Trickster's grant can be temporarily absent in a view without that feat.
    const hasPlannedSource = (slug: string) => {
        if (character.eldritchTricksterArchetype === slug) return true;
        const dedication = dedicationId(slug);
        // feats-grezzo: anche le voci future o inattive conservano la base, senza concedere incantesimi.
        return character.feats?.some(f => (getFeatById(f.featId)?.id ?? f.featId) === dedication);
    };
    // B360: a dedication with no known spells still keeps its spent slots.
    const hasSpentSlots = (e: ArchetypeSpellcastingEntry) =>
        Object.keys(e.dormantSlotsUsed ?? {}).length > 0 || Object.values(e.spellSlots ?? {}).some(s => s.used > 0);
    const dormant = known.filter((e, i) =>
        !activeSlugs.has(e.archetypeSlug)
        && (e.knownSpells.length > 0 || hasSpentSlots(e) || (e.baseline && hasPlannedSource(e.archetypeSlug)))
        && known.findIndex(k => k.archetypeSlug === e.archetypeSlug) === i);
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
            ...(prev?.preparedSlots && { preparedSlots: prev.preparedSlots }),
            cantrips: entry.cantrips,
            ...(prev?.spellRanks ? { spellRanks: prev.spellRanks } : {}),
            ...(prev?.grantedSpells ? { grantedSpells: prev.grantedSpells } : {}),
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
            if (!existing.archetypeEntry && !existing.archetypeEntries) return character;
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
            // Dedication no longer applies (e.g. feat removed): drop its slots and give the entry back its own tradition /
            // type / key ability / proficiency (Cleric Dedication must not leave a divine prepared Wisdom master entry on a Fighter)
            // (grantedSpells: the marks leave with the dedication's spells, parked in its dormant entry)
            const { archetypeCasting: _drop, archetypeEntries: _drop2, archetypeBaseline, grantedSpells: _marks, preparedSlots: _prepared, ...rest } = existing;
            const className = character.classId ? getClassNameById(character.classId) ?? '' : '';
            const focusOnly = getFocusOnlyClassCasting(withQiTraditionInUse(character), className);
            const baseline = archetypeBaseline ?? {
                tradition: focusOnly?.tradition ?? 'arcane', spellcastingType: 'spontaneous' as const,
                keyAbility: focusOnly?.keyAbility ?? 'cha', proficiency: 'trained' as const,
            };
            // The cantrips belong to the dedication: parked in a dormant entry (withDormant), given back if it returns
            return { ...character, spellcasting: tagParkedSlots(parkEntrySlotUses(existing, withDormant({ ...rest, ...baseline, spellSlots: {}, ...(mainSlug ? { knownSpells: [] } : {}) })), mainSlug) };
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
    // Another dedication took the block over (A -> B): B starts fresh, but when A comes back its own spent slots (kept in its
    // dormant entry) are restored (B339)
    const returning = switched ? findPrev(ded.archetypeSlug) : undefined;
    const spellSlots: NonNullable<Character['spellcasting']>['spellSlots'] = {};
    for (const [rank, count] of Object.entries(ded.slots)) {
        const r = Number(rank);
        spellSlots[r] = { max: count, used: Math.min(switched ? 0 : (existing?.spellSlots?.[r]?.used ?? 0), count) };
    }

    const parked = (!existing?.archetypeCasting && !existing?.knownSpells?.length) || switched ? findPrev(ded.archetypeSlug)?.knownSpells : undefined;
    // Keep the underlying entry, including a parked one. An innate-only placeholder
    // is derived later, when the current rows (not the previous pass's) are known.
    const baseline = () => {
        if (!existing) return undefined;
        const saved = findPrev(ded.archetypeSlug)?.baseline;
        // A legacy save may have no snapshot. Never copy the dedication's own
        // prepared/spontaneous type and key ability into the underlying entry.
        if (existing.archetypeCasting) return existing.archetypeBaseline ?? saved;
        if (saved) return saved;
        const { tradition, spellcastingType, keyAbility, proficiency } = existing;
        return { tradition, spellcastingType, keyAbility, proficiency };
    };
    // The main block is the dedication's entry (non-caster class): its spent slots follow the same parking rule
    const parkedBlock = parkEntrySlotUses(switched ? returning : existingForSlots, withExtras({
            knownSpells: [],
            focusPool: { current: 0, max: 0 },
            ...existingForSlots,
            ...(parked?.length ? { knownSpells: parked } : switched ? { knownSpells: [] } : {}),
            ...(parked?.length || switched ? { preparedSlots: findPrev(ded.archetypeSlug)?.preparedSlots } : {}),
            // The marks of the spells a feat added go with their own dedication
            ...(parked?.length || switched ? { grantedSpells: findPrev(ded.archetypeSlug)?.grantedSpells } : {}),
            // Remember what the entry was before the dedication took it over (kept while the dedication stays)
            ...(existing ? { archetypeBaseline: baseline() } : {}),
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
    const newInnateSpells = getAllInnateSpellsForCharacter({ ...updated, feats: getEffectiveFeats(updated).sort(compareFeatSlots) });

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
        for (const [key, spell] of planned) if (!rows.has(key)) future.push(spell);
    }
    // Match just once, including legacy rows without a source key and shared-use groups.
    const kept = keepInnateUses([...rows.values(), ...future], previous, legacyKeys);
    const dormant = kept.slice(rows.size).filter(s => s.uses < s.maxUses);
    const result = { ...updated, spellcasting: {
        ...updated.spellcasting,
        innateSpells: [...kept.slice(0, rows.size), ...getCustomItemInnateSpells(updated)],
        dormantInnateSpells: dormant.length ? dormant : undefined,
    } };

    // Innate-only characters (no spellcasting class / archetype / focus spells): innate spells use
    // their own tradition and Charisma, trained. (Also fixes characters saved with the old defaults.)
    const sc = result.spellcasting;
    // B417: at this step focusSpells is still the previous recalculation's list (processDevotionSpells rebuilds it later). The
    // focus spells the previous pass recorded as managed (archetype feat spells, devotion sources, Champion devotion) are rebuilt
    // there, so they do not count: the result is the same on the first and on every later recalculation.
    const rebuiltFocus = new Set([...(sc?.archetypeFocusSpells ?? []), ...(sc?.devotionFocusSpells ?? []), ...getAllChampionDevotionSpellIds()]);
    const keptFocus = (sc?.focusSpells ?? []).filter(id => !rebuiltFocus.has(id));
    // A real snapshot (e.g. the Monk's Wisdom entry) still belongs to its
    // source while the level hides its focus spells. Only the empty and
    // innate-only entries share the spontaneous Charisma placeholder.
    const baseline = sc.archetypeBaseline;
    const placeholder = !baseline || (baseline.spellcastingType === 'spontaneous' && baseline.keyAbility === 'cha');
    if (sc.archetypeCasting && placeholder && !sc.focusSpells?.length && !sc.itemGrantedSpells?.length) {
        // A Champion without a devotion spell has no class entry to preserve yet.
        const owner = focusOnlyClassView(result);
        if (!owner || (getClassNameById(owner.classId) === 'Champion' && !getChampionDevotionSpellIds(result).length)) {
            sc.archetypeBaseline = innateBaseline(result, sc.archetypeCasting, sc.innateSpells);
        }
    }
    if (sc && !(result.classId && isSpellcasterClass(result.classId)) && !sc.archetypeCasting
        && keptFocus.length === 0 && Object.keys(sc.spellSlots || {}).length === 0
        && (sc.innateSpells?.length ?? 0) > 0 && hasArchetypeSpellcasting(result)) {
        // B419 (SR8): a devotion dedication (Blessed One...) is a spell source of its own, with its own tradition, attribute and rank
        // (Player Core p.403, p.298). The innate spells no longer take over the single block: it goes back to the neutral entry and
        // every source reads its own numbers from getSpellSources (spellSources.ts). Also cleans a sheet saved dirty by the old rewrite.
        const neutral = neutralCastingEntry(result);
        if (sc.tradition === neutral.tradition && sc.keyAbility === neutral.keyAbility && sc.proficiency === neutral.proficiency) return result;
        result.spellcasting = { ...sc, ...neutral };
    } else if (sc && !(result.classId && isSpellcasterClass(result.classId)) && !sc.archetypeCasting
        && keptFocus.length === 0 && Object.keys(sc.spellSlots || {}).length === 0
        && (sc.innateSpells?.length ?? 0) > 0) {
        const firstTradition = sc.innateSpells?.find(sp => sp.tradition)?.tradition;
        result.spellcasting = {
            ...sc,
            tradition: firstTradition || sc.tradition,
            keyAbility: 'cha',
            proficiency: getInnateBaseProficiency(result.level || 1), // trained, expert from level 12 (recomputed, never sticky)
        };
    } else {
        return restoreEmptyCastingDefaults(result);
    }

    return result;
}

// A placeholder has no choices of its own. Always follow the first active tradition
// in sheet order, even if a later row still provides the saved tradition. The rank
// belongs to the dedication's level, independently of when it was picked or restored.
function innateBaseline(character: Character, casting: string, rows: InnateSpell[]): NonNullable<Character['spellcasting']>['archetypeBaseline'] {
    const slug = rows.length ? mainDedicationSlug(casting) : undefined;
    const id = slug && dedicationId(slug);
    const source = id && getEffectiveFeats(character).find(f => (getFeatById(f.featId)?.id ?? f.featId) === id);
    return {
        tradition: rows.find(s => s.tradition)?.tradition ?? 'arcane',
        spellcastingType: 'spontaneous', keyAbility: 'cha',
        proficiency: source ? getInnateBaseProficiency(source.level) : 'trained',
    };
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
function neutralCastingEntry(result: Character): { tradition: 'arcane' | 'divine' | 'occult' | 'primal'; keyAbility: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'; proficiency: 'trained' } {
    // SR8b: the focus-only class values only apply when the class really has its source (Monk: qi spell, Ranger: warden spell)
    const ownerId = focusOnlyClassView(result)?.classId;
    const focusOnly = ownerId ? getFocusOnlyClassCasting(withQiTraditionInUse(result), getClassNameById(ownerId) ?? '') : undefined;
    return { tradition: focusOnly?.tradition ?? 'arcane', keyAbility: focusOnly?.keyAbility ?? 'cha', proficiency: 'trained' };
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

    // Focus-only classes (no spell slots): the class decides tradition and key ability of its focus spells.
    // Skipped when an archetype dedication already decided them.
    // Dual Class: a focus-only second class decides them when the first class casts nothing of its own (focusOnlyClassView)
    const owner = focusOnlyClassView(updated);
    const className = owner?.classId ? getClassNameById(owner.classId) : null;
    const classCasting = className ? getFocusOnlyClassCasting(withQiTraditionInUse(updated), className) : undefined;
    if (classCasting && !hasArchetypeDevotion && !updated.spellcasting.archetypeCasting) {
        updated.spellcasting = { ...updated.spellcasting, ...classCasting, ...(className === 'Ranger' && isVindicator(updated) ? { tradition: 'divine' as const } : {}) };
    } else if (className === 'Monk' && classCasting && !updated.spellcasting.archetypeCasting) {
        // The Monk's tradition is a choice that can change after the block was built: it follows it beside a devotion dedication too
        updated.spellcasting = { ...updated.spellcasting, tradition: classCasting.tradition };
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
 * Riserva focus con `current` impostato (Riposo, Refocus): riposare riempie anche i punti ricordati
 * da un livello sotto il talento, quindi `dormantCurrent` va tolto.
 */
export function withFocusCurrent(pool: FocusPool, current: number): FocusPool {
    const { dormantCurrent: _dormant, dormantMax: _dormantMax, spentBeyondMax: _beyond, ...rest } = pool;
    void _dormant;
    void _dormantMax;
    void _beyond;
    return { ...rest, current };
}

/** Riposo lungo: la riserva torna piena (anche quella "dormiente"). */
export function restFocusPool(pool: FocusPool): FocusPool {
    return withFocusCurrent(pool, pool.max);
}

/**
 * Update focus pool for all characters
 * Calculates Focus Points from all sources (class features, archetype dedications, etc.)
 * This should be called for ALL characters, not just those with archetype spellcasting
 */
export function updateFocusPool(character: Character, fullPlan?: Character): Character {
    const sc = character.spellcasting;
    if (!sc) return character;
    const max = calculateMaxFocusPoints(character);
    const pool = sc.focusPool ?? { max: 0, current: 0 };
    const project = (current: number, fromMax: number, toMax: number) =>
        Math.max(0, Math.min(toMax, current + Math.max(0, toMax - fromMax)));

    // A previous save may only remember how many spent points stopped fitting.
    // Reconstruct the smallest pool consistent with those points.
    const beyond = pool.spentBeyondMax ?? 0;
    let from = pool.dormantCurrent ?? pool.current;
    let fromMax = (pool.dormantCurrent === undefined ? pool.max : pool.dormantMax ?? max) + beyond;
    // Most spending commands write just current. A difference from the last projection
    // means the player acted at that maximum, which replaces the old reference.
    if (project(from, fromMax, pool.max) !== pool.current) {
        from = pool.current;
        fromMax = pool.max;
    }
    // Keep the last spending reference intact until the plan loses its final source.
    if (!max) {
        const plannedMax = calculateMaxFocusPoints(resourceSourcePlan(character, fullPlan));
        if (!plannedMax) return { ...character, spellcasting: { ...sc, focusPool: { current: 0, max: 0 } } };
        // Even old saves without dormantMax keep their remembered current until a pool exists again.
        if (!pool.max && pool.dormantCurrent !== undefined && !pool.dormantMax) return character;
    }
    const remember = fromMax > 0 && fromMax !== max && (from < fromMax || !max);
    const focusPool = {
        max, current: project(from, fromMax, max),
        ...(remember ? { dormantCurrent: from, dormantMax: fromMax } : {}),
    };
    return { ...character, spellcasting: { ...sc, focusPool } };
}
