/**
 * Wizard Spellbook Utility Functions
 * Handles spellbook management, spell learning, and preparation mechanics
 *
 * Wizard spellbook system:
 * - Spellbook contains all learned spells (separate from prepared spells)
 * - Spells can be added to spellbook through Learn a Spell activity
 * - School choices grant additional spells when the corresponding rank is reached
 * - Some feats grant additional spellbook slots or learning benefits
 */

import type { Character, RestrictedSlot } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpellById, type LoadedSpell } from '../data/pf2e-loader';
import { getSpellByStoredId } from './spellSlug';
import { getCurriculumSpellsForRank, getCharacterArcaneSchoolId } from './wizardArcaneSchool';
import { getAutoHeightenRank } from './spellRanks';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { isSuspendedFeatGrant } from './featSlotUsage';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// SPELLBOOK DATA TYPES
// ============================================

export type WizardSpellbookData = NonNullable<Character['wizardSpellbook']>;
export type WizardSpellbookEntry = WizardSpellbookData['spells'][number];

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get wizard spellbook data from character
 */
export function getWizardSpellbook(character: Character): WizardSpellbookData {
    return character.wizardSpellbook || { spells: [] };
}

/**
 * Check if character is a wizard
 */
export function isWizard(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Wizard');
}

/**
 * Get all spells in wizard's spellbook
 */
export function getSpellbookSpells(character: Character): WizardSpellbookEntry[] {
    if (!isWizard(character)) return [];
    return getWizardSpellbook(character).spells;
}

/**
 * Get spells of a specific rank from spellbook
 */
export function getSpellsOfRank(character: Character, rank: number): WizardSpellbookEntry[] {
    const spells = getSpellbookSpells(character);
    return spells.filter(spell => spell.rank === rank);
}

/**
 * Check if a spell is in the spellbook
 */
export function isSpellInSpellbook(character: Character, spellId: string): boolean {
    const spells = getSpellbookSpells(character);
    return spells.some(spell => spell.spellId === spellId);
}

/**
 * Add a spell to the spellbook
 */
export function addSpellToSpellbook(
    character: Character,
    spellId: string,
    rank: number,
    source: WizardSpellbookEntry['source'] = 'learned',
    schoolGrantId?: string,
): Character {
    const spellbook = getWizardSpellbook(character);

    // Check if spell already exists
    if (isSpellInSpellbook(character, spellId)) {
        return character;
    }

    const newEntry: WizardSpellbookEntry = {
        spellId,
        rank,
        source,
        ...(schoolGrantId ? { schoolGrantId } : {}),
        dateAdded: new Date().toISOString(),
    };

    return {
        ...character,
        wizardSpellbook: {
            ...spellbook,
            spells: [...spellbook.spells, newEntry],
        },
    };
}

/**
 * Remove a spell from the spellbook (rare, but possible with certain abilities)
 */
export function removeSpellFromSpellbook(character: Character, spellId: string): Character {
    const spellbook = getWizardSpellbook(character);
    const filteredSpells = spellbook.spells.filter(spell => spell.spellId !== spellId);

    return {
        ...character,
        wizardSpellbook: {
            ...spellbook,
            spells: filteredSpells,
        },
    };
}

/** Player Core p. 198. The two first-rank choices must be distinct even after editing the first. */
export function getCurriculumChoices(character: Character) {
    const schoolId = getCharacterArcaneSchoolId(character);
    if (!schoolId || !isWizard(character)) return [];
    const saved = character.wizardSpellbook?.curriculum;
    const picks = saved?.schoolId === schoolId ? saved.picks : {};
    const choices = [];
    for (let rank = 0; rank <= Math.min(9, getAutoHeightenRank(character.level)); rank++) {
        const spells = [...new Set(getCurriculumSpellsForRank(character, rank))].map(resolveSpell)
            .filter((s): s is LoadedSpell => !!s && s.rank === rank);
        for (let index = 0; index < Math.min(spells.length, rank === 1 ? 2 : 1); index++) {
            const prefix = 'wizard-curriculum-' + rank + '-';
            const id = prefix + index;
            const options = spells.filter(s => s.id !== picks[prefix + (1 - index)]);
            const value = options.find(s => s.id === picks[id])?.id;
            choices.push({ id, rank, index, schoolId, options, value });
        }
    }
    return choices;
}

export function selectCurriculumSpell(character: Character, choice: { id: string; schoolId: string }, value: string): Character {
    const current = getCurriculumChoices(character).find(c => c.schoolId === choice.schoolId && c.id === choice.id);
    if (!current || (value && !current.options.some(s => s.id === value))) return character;
    const book = getWizardSpellbook(character);
    const picks = book.curriculum?.schoolId === choice.schoolId ? { ...book.curriculum.picks } : {};
    if (value) picks[choice.id] = value;
    else delete picks[choice.id];
    return { ...character, wizardSpellbook: { ...book, curriculum: { schoolId: choice.schoolId, picks } } };
}

/** Keep all unmarked entries, including legacy curriculum rows. Neither source nor date proves ownership. */
export function initializeSpellbookWithCurriculum(character: Character): Character {
    const book = character.wizardSpellbook;
    if (!book) return character;
    const { curriculum, ...rest } = book;
    const spells = book.spells.filter(e => !e.curriculumSlot).map(e => {
        const spell = resolveSpell(e.spellId);
        return spell && spell.rank !== e.rank ? { ...e, rank: spell.rank } : e;
    });
    const school = curriculum && curriculum.schoolId === getCharacterArcaneSchoolId(character) ? curriculum : undefined;
    if (school) {
        const stored = new Set(spells.map(e => resolveSpell(e.spellId)?.id));
        for (const { id, rank, value } of getCurriculumChoices(character)) {
            if (value && !stored.has(value)) spells.push({ spellId: value, rank, source: 'curriculum', curriculumSlot: id });
        }
    }
    const next = { ...character, wizardSpellbook: { ...rest, spells, ...(school ? { curriculum: school } : {}) } };
    const sc = character.spellcasting;
    if (!sc?.preparedSlots) return next;
    // A lower level hides a grant but keeps its answer. A school change can
    // withdraw even a hidden grant, so include the previous school's answers.
    const kept = new Set(Object.values(school?.picks ?? {}));
    const lost = new Set(book.spells.filter(e => e.curriculumSlot && e.rank > 0 && !kept.has(e.spellId)).map(e => e.spellId));
    if (!school && curriculum) for (const id of Object.values(curriculum.picks)) lost.add(id);
    if (!lost.size) return next;
    const pending = new Set(sc.withdrawnCurriculum);
    for (const slot of Object.values(sc.preparedSlots).flat()) {
        for (const id of [slot.swappedFrom ?? slot.spellId, slot.altSpellId]) {
            if (id && lost.has(resolveSpell(id)?.id ?? id)) pending.add(id);
        }
    }
    return pending.size ? { ...next, spellcasting: { ...sc, withdrawnCurriculum: [...pending] } } : next;
}

/**
 * Get signature spells for wizard
 */
export function getSignatureSpells(character: Character): string[] {
    const spellbook = getWizardSpellbook(character);
    return spellbook.signatureSpells || [];
}

/**
 * Set signature spells (for feats like Spell Mastery)
 */
export function setSignatureSpells(character: Character, spellIds: string[]): Character {
    const spellbook = getWizardSpellbook(character);

    return {
        ...character,
        wizardSpellbook: {
            ...spellbook,
            signatureSpells: spellIds,
        },
    };
}

/**
 * Add a signature spell
 */
export function addSignatureSpell(character: Character, spellId: string): Character {
    const signatureSpells = getSignatureSpells(character);
    if (signatureSpells.includes(spellId)) {
        return character;
    }

    return setSignatureSpells(character, [...signatureSpells, spellId]);
}

/**
 * Remove a signature spell
 */
export function removeSignatureSpell(character: Character, spellId: string): Character {
    const signatureSpells = getSignatureSpells(character);
    return setSignatureSpells(character, signatureSpells.filter(id => id !== spellId));
}

/**
 * Get spellbook capacity (number of spells that can be learned)
 * Most wizards have unlimited capacity, but some feats/abilities may limit it
 */
export function getSpellbookCapacity(_character: Character): number {
    // Default is unlimited
    return -1;
}

/**
 * Get number of spells learned from each source
 */
export function getSpellbookSourceBreakdown(character: Character, spells = getBookSpellEntries(character)): Record<string, number> {
    const breakdown: Record<string, number> = {
        curriculum: 0,
        learned: 0,
        feat: 0,
        thesis: 0,
    };

    spells.forEach(spell => {
        breakdown[spell.source] = (breakdown[spell.source] || 0) + 1;
    });

    return breakdown;
}

/**
 * Check if wizard can learn a spell of a specific rank
 */
export function canLearnSpellOfRank(character: Character, rank: number): boolean {
    // Wizards can learn spells of any rank up to their level
    return rank <= character.level;
}

/**
 * Get bonus spells from feats (like Expanded Spellbook, etc.)
 */
export function getBonusSpellbookSpells(_character: Character): number {
    // Check for feats that grant extra spellbook spells
    // This would be implemented with specific feat detection
    return 0;
}

// hasSpellbookProdigy: unica implementazione in wizardSimpleFeats.ts (era un doppione usato solo da un test).

/**
 * Check if character has Spell Mastery feat (level 20)
 */
export function hasSpellMastery(character: Character): boolean {
    return character.level >= 20 && hasEffectiveFeat(character, 'spell-mastery');
}

// ============================================
// SPELL MASTERY (Player Core, Wizard feat 20)
// ============================================
//
// «Select any four spells of 9th rank or lower that are in your spellbook; each spell you select must be of a different rank. These spells
// are automatically prepared when you make your daily preparations, and you gain an extra spell slot for each spell. You can select a
// different combination of spells by spending 1 week of downtime studying your spellbook and retraining your mastered spells.»
//
// Model: the picks are the spell ids in `choices` of the feat entry (nothing outside `character`); each valid pick becomes a restricted slot
// (`restrictedSlots`, source 'spell-mastery', see buildSpellMasterySlots) of the spell's rank that only holds that spell. A pick is valid when
// the spell is in the wizard's book (the same book the app prepares from: `spellcasting.knownSpells` plus `wizardSpellbook`, see
// getBookSpellIds), is not a cantrip or ritual, has a rank 1-9 from the catalog and no later pick has the same rank
// (the last pick of a rank wins); at most four count. Picks that do not count (no longer in the book, same rank,
// beyond four) stay saved (builder invariant) but weigh on neither the limit of four nor the ranks: they can be removed from the modal.
// The week of downtime to change the picks is not enforced.

export const SPELL_MASTERY_SLUG = 'spell-mastery';
export const SPELL_MASTERY_MAX_SPELLS = 4;
export const SPELL_MASTERY_SLOT_SOURCE = 'spell-mastery' as const;

/** Index of the Spell Mastery entry in the raw `feats` list (slug or _id), -1 if the character has none. */
function spellMasteryFeatIndex(character: Character): number {
    // feats-grezzo: scrivo le scelte sulla voce salvata del talento, anche se inattiva o sopra il livello (le scelte non si perdono col livello)
    return (character.feats ?? []).findIndex(f => !isSuspendedFeatGrant(character, f) && featIdMatches(f.featId, SPELL_MASTERY_SLUG));
}

/** Spell of a stored id: the Foundry `_id` or the name slug (`knownSpells` and picks can hold either form), resolved as the Spells panel does. */
export function resolveSpell(spellId: string): LoadedSpell | undefined {
    return getSpellById(spellId) ?? getSpellByStoredId(spellId);
}

/**
 * Ids of the wizard's book as the app reads it: `spellcasting.knownSpells` (spells added from the spells panel) plus the wizard spellbook
 * (curriculum, learned...), in the stored form. The single source of "what is in the book": `getPreparableSpellIds` starts from here and adds
 * what a feat lets a caster prepare without having it in the book (Sacred Spells).
 */
export function getBookSpellIds(character: Character): string[] {
    const ids = new Set<string>(character.spellcasting?.knownSpells ?? []);
    for (const e of getSpellbookSpells(character)) ids.add(e.spellId);
    return [...ids];
}

/** The book as entries with the canonical spell id (`LoadedSpell.id`) and the rank from the spell data; one per spell, ids with no spell data are left out. */
export function getBookSpellEntries(character: Character): WizardSpellbookEntry[] {
    const stored = getSpellbookSpells(character);
    const out: WizardSpellbookEntry[] = [];
    const seen = new Set<string>();
    for (const id of getBookSpellIds(character)) {
        const spell = resolveSpell(id);
        if (!spell || seen.has(spell.id)) continue;
        seen.add(spell.id);
        const entry = stored.find(e => e.spellId === id) ?? stored.find(e => resolveSpell(e.spellId)?.id === spell.id);
        out.push({ spellId: spell.id, rank: spell.rank, source: entry?.source ?? 'learned', ...(entry?.dateAdded ? { dateAdded: entry.dateAdded } : {}) });
    }
    return out;
}

/** Rank usable for Spell Mastery (1-9) of a spell; undefined for cantrips, rituals and rank 10. */
function spellMasteryRank(spell: LoadedSpell): number | undefined {
    if (spell.isRitual || spell.traits.includes('cantrip')) return undefined;
    return spell.rank >= 1 && spell.rank <= 9 ? spell.rank : undefined;
}

/** Usable Spell Mastery rank of a saved pick that is in the book; undefined when the pick is not in the book, has no spell data or has no usable rank. */
function pickRank(character: Character, spellId: string): number | undefined {
    const spell = resolveSpell(spellId);
    if (!spell) return undefined;
    const inBook = getBookSpellIds(character).some(id => resolveSpell(id)?.id === spell.id);
    return inBook ? spellMasteryRank(spell) : undefined;
}

const sameSpell = (a: string, b: string) => a === b || (resolveSpell(a) !== undefined && resolveSpell(a)?.id === resolveSpell(b)?.id);

/** The spell ids picked for Spell Mastery, as saved on the feat entry (valid or not). */
export function getSpellMasteryChoices(character: Character): string[] {
    const index = spellMasteryFeatIndex(character);
    // feats-grezzo: vedi spellMasteryFeatIndex
    return index < 0 ? [] : [...((character.feats ?? [])[index].choices ?? [])];
}

/**
 * The Spell Mastery spells that count today: level 20 with the feat; picks that are in the spellbook, of a usable rank, one per rank (the
 * LAST saved pick of a rank wins: the newest choice is the one the player made last, an older one that left the book and comes back does
 * not take the rank over), at most four, sorted by rank. The entries carry the rank from the spell data.
 */
export function getSpellMasterySpells(character: Character): WizardSpellbookEntry[] {
    if (!hasSpellMastery(character)) return [];
    const book = getBookSpellEntries(character);
    // per rank the last saved pick in the book wins; if more than four ranks remain (data that did not go through setSpellMasteryChoice) the
    // first four in saved order count
    const winners = new Map<number, { position: number; entry: WizardSpellbookEntry }>();
    getSpellMasteryChoices(character).forEach((spellId, position) => {
        const spell = resolveSpell(spellId);
        const entry = spell && book.find(e => e.spellId === spell.id);
        const rank = spell && entry ? spellMasteryRank(spell) : undefined;
        if (entry && rank !== undefined) winners.set(rank, { position, entry: { ...entry, rank } });
    });
    return [...winners.values()]
        .sort((a, b) => a.position - b.position)
        .slice(0, SPELL_MASTERY_MAX_SPELLS)
        .map(w => w.entry)
        .sort((a, b) => a.rank - b.rank);
}

/** Book spells that can be picked for Spell Mastery, grouped by their rank from the spell data (1-9, no cantrips or rituals). */
export function getSpellMasteryCandidates(character: Character): Record<number, WizardSpellbookEntry[]> {
    const out: Record<number, WizardSpellbookEntry[]> = {};
    for (const entry of getBookSpellEntries(character)) {
        const spell = getSpellById(entry.spellId);
        const rank = spell ? spellMasteryRank(spell) : undefined;
        if (rank !== undefined) (out[rank] ??= []).push({ ...entry, rank });
    }
    return out;
}

/**
 * Saved picks that do not count today: no longer in the book, unusable rank, same rank as a later pick, or beyond the fourth. Empty when
 * Spell Mastery is not active (level or feat).
 */
export function getInactiveSpellMasteryChoices(character: Character): string[] {
    if (!hasSpellMastery(character)) return [];
    const counted = new Set(getSpellMasterySpells(character).map(e => e.spellId));
    return getSpellMasteryChoices(character).filter(id => !counted.has(resolveSpell(id)?.id ?? id));
}

function withSpellMasteryChoices(character: Character, choices: string[]): Character {
    const index = spellMasteryFeatIndex(character);
    if (index < 0) return character;
    // feats-grezzo: vedi spellMasteryFeatIndex
    const feats = (character.feats ?? []).map((f, i) => (i === index ? { ...f, choices } : f));
    return { ...character, feats };
}

/**
 * Pick a spell for Spell Mastery (builder action). A pick of a rank that already has one replaces it; the fifth rank is refused. Only a
 * spell of the book (knownSpells + spellbook) with a usable rank is accepted, and only when the character has the feat entry. The pick is
 * saved with the canonical spell id. Saved picks that are not in the book (orphans) count for neither the limit of four nor the ranks and
 * are left as they are. Returns the same object if nothing changes.
 */
export function setSpellMasteryChoice(character: Character, spellId: string): Character {
    if (spellMasteryFeatIndex(character) < 0) return character;
    const spell = resolveSpell(spellId);
    const rank = spell ? pickRank(character, spellId) : undefined;
    if (!spell || rank === undefined) return character;
    const current = getSpellMasteryChoices(character);
    // drop the previous pick of the same spell (any stored form) and of the same rank; what is not in the book is kept as it is
    const kept = current.filter(id => !sameSpell(id, spell.id) && pickRank(character, id) !== rank);
    const countedRanks = new Set(kept.map(id => pickRank(character, id)).filter((r): r is number => r !== undefined));
    if (countedRanks.size >= SPELL_MASTERY_MAX_SPELLS) return character;
    const next = [...kept, spell.id];
    return next.length === current.length && next.every((id, i) => id === current[i]) ? character : withSpellMasteryChoices(character, next);
}

/**
 * Empty a rank (builder action, «— none —» in the modal): removes every saved pick whose spell has that rank in the spell data, the one that
 * counts and also the older or out-of-book ones, so no older pick can take the rank over later.
 */
export function clearSpellMasteryRank(character: Character, rank: number): Character {
    const current = getSpellMasteryChoices(character);
    const next = current.filter(id => {
        const spell = resolveSpell(id);
        return !(spell && spellMasteryRank(spell) === rank);
    });
    return next.length === current.length ? character : withSpellMasteryChoices(character, next);
}

/** Remove a Spell Mastery pick (builder action), also a saved pick that is no longer in the book. */
export function clearSpellMasteryChoice(character: Character, spellId: string): Character {
    const current = getSpellMasteryChoices(character);
    const next = current.filter(id => !sameSpell(id, spellId));
    return next.length === current.length ? character : withSpellMasteryChoices(character, next);
}

/**
 * The extra slots of Spell Mastery: one restricted slot of 1 per valid pick, of the spell's rank, that only holds that spell (the spell is
 * "automatically prepared" in it). `used` is carried over from `previous` (same rank), so casting survives a recalculation.
 */
export function buildSpellMasterySlots(character: Character, previous: RestrictedSlot[] | undefined): RestrictedSlot[] {
    return getSpellMasterySpells(character).map(entry => ({
        source: SPELL_MASTERY_SLOT_SOURCE,
        rank: entry.rank,
        max: 1,
        used: Math.min(previous?.find(p => p.source === SPELL_MASTERY_SLOT_SOURCE && p.rank === entry.rank)?.used ?? 0, 1),
        allowed: [entry.spellId],
    }));
}

/**
 * Check if character has Reclaim Spell feat (level 20)
 */
export function hasReclaimSpell(character: Character): boolean {
    return character.level >= 20 && hasEffectiveFeat(character, 'reclaim-spell');
}

/**
 * Get auto-prepared spells for the day
 * Includes Spell Mastery spells and any other auto-preparation sources
 */
export function getAutoPreparedSpells(character: Character): WizardSpellbookEntry[] {
    const autoPrepared: WizardSpellbookEntry[] = [];

    // Add Spell Mastery spells
    if (hasSpellMastery(character)) {
        autoPrepared.push(...getSpellMasterySpells(character));
    }

    // Other auto-preparation sources would be added here

    return autoPrepared;
}

/**
 * Get spellbook statistics for display
 */
export function getSpellbookStats(character: Character): {
    totalSpells: number;
    byRank: Record<number, number>;
    bySource: Record<string, number>;
    signatureSpells: number;
} {
    const spells = getBookSpellEntries(character);
    const byRank: Record<number, number> = {};
    const bySource = getSpellbookSourceBreakdown(character, spells);

    spells.forEach(spell => {
        byRank[spell.rank] = (byRank[spell.rank] || 0) + 1;
    });

    return {
        totalSpells: spells.length,
        byRank,
        bySource,
        signatureSpells: getSignatureSpells(character).length,
    };
}

/**
 * Recalculate spellbook spell ranks based on character level
 * Called when character levels up
 */
export function recalculateSpellbookRanks(character: Character): Character {
    const spellbook = getWizardSpellbook(character);
    const updatedSpells = spellbook.spells.map(spell => {
        // Update rank based on actual spell data (this would require spell lookup)
        // For now, just return the spell as-is
        return spell;
    });

    return {
        ...character,
        wizardSpellbook: {
            ...spellbook,
            spells: updatedSpells,
        },
    };
}

/**
 * Get daily spell slots based on wizard level and Constitution
 * This is a simplified version - actual calculation would be more complex
 */
export function getDailySpellSlots(character: Character): Record<number, number> {
    const level = character.level;
    const slots: Record<number, number> = {};

    // Standard wizard spell slot progression (PC1)
    const slotProgression: Record<number, number[]> = {
        1: [2, -1], // 2 slots of rank 1
        2: [3, -1],
        3: [4, 2, -1], // 4 slots of rank 1, 2 slots of rank 2
        4: [4, 3, -1],
        5: [4, 3, 2, -1],
        6: [4, 3, 3, -1],
        7: [4, 3, 3, 2, -1],
        8: [4, 3, 3, 3, -1],
        9: [4, 3, 3, 3, 2, -1],
        10: [4, 3, 3, 3, 3, -1],
        11: [4, 4, 3, 3, 3, 1, -1],
        12: [4, 4, 3, 3, 3, 2, -1],
        13: [4, 4, 4, 3, 3, 2, 1, -1],
        14: [4, 4, 4, 3, 3, 3, 1, -1],
        15: [4, 4, 4, 4, 3, 3, 2, -1],
        16: [4, 4, 4, 4, 3, 3, 3, 1],
        17: [4, 4, 4, 4, 4, 3, 3, 1],
        18: [4, 4, 4, 4, 4, 3, 3, 2],
        19: [4, 4, 4, 4, 4, 4, 3, 2],
        20: [4, 4, 4, 4, 4, 4, 3, 3],
    };

    const progression = slotProgression[level];
    if (progression) {
        for (let i = 0; i < progression.length; i++) {
            if (progression[i] !== -1) {
                slots[i + 1] = progression[i];
            }
        }
    }

    return slots;
}

/**
 * Get school spell slots (if any school grants extra slots)
 */
export function getSchoolSpellSlots(_character: Character): Record<number, number> {
    // Most schools don't grant extra slots, but some might
    return {};
}

/**
 * Check if spell is a school spell (initial or advanced)
 */
export function isSchoolSpell(character: Character, spellId: string): boolean {
    const spells = getSpellbookSpells(character);
    return spells.some(spell =>
        spell.spellId === spellId && (spell.source === 'curriculum')
    );
}

/**
 * Get spells that can be prepared for the day
 * This would integrate with the prepared spells system
 */
export function getPreparableSpells(character: Character): WizardSpellbookEntry[] {
    const spells = getSpellbookSpells(character);
    const level = character.level;

    // Filter spells that are of rank <= character level
    return spells.filter(spell => spell.rank <= level);
}

/**
 * Initialize wizard spellbook on character creation
 */
export function initializeWizardSpellbook(character: Character): Character {
    if (!isWizard(character)) {
        return character;
    }

    // Initialize with empty spellbook if not already present
    if (!character.wizardSpellbook) {
        character = {
            ...character,
            wizardSpellbook: { spells: [] },
        };
    }

    // Add curriculum spells if arcane school is selected
    if (getCharacterArcaneSchoolId(character)) {
        character = initializeSpellbookWithCurriculum(character);
    }

    return character;
}
