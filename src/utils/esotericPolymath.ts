import type { Character, CharacterFeat } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { getBardMuseSpell } from '../data/classGrantedSpells';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { secondaryClassView } from './secondaryClassView';
import { getAutoHeightenRank } from './spellRanks';
import { getEffectiveFeats } from './featSlotUsage';
import { museMatches } from './bardMuse';
import { getFacelessTricksterSpells } from './facelessTrickster';
import { getSacredPicks } from './sacredSpells';
import { getSpellByStoredId } from './spellSlug';

type Book = NonNullable<NonNullable<Character['spellbook']>['esotericPolymath']>;
const isPolymath = (feat: CharacterFeat) => feat.featId === 'esoteric-polymath' || feat.featId === '4HZTLPKPteEFsa7n';
const bardIsSecond = (c: Character) => c.secondaryClassId && getClassNameById(c.secondaryClassId) === 'Bard';
const spellIdOf = (id: string) => getSpellByStoredId(id)?.id ?? id;

export function hasEsotericPolymath(character: Character): boolean {
    return getEffectiveFeats(character).some(isPolymath);
}

export function hasPolymathMuse(character: Character): boolean {
    return getClassNameById(character.classId) === 'Bard' && museMatches(character.classSpecializationId, 'polymath');
}

/** Include grants, never the spell borrowed from the book itself. */
export function repertoireBeforePreparation(character: Character, known = character.spellcasting?.knownSpells): string[] {
    const ids = new Set(known);
    const muse = getBardMuseSpell(character);
    if (muse && getClassNameById(character.classId) === 'Bard') ids.add(muse);
    for (const spell of getFacelessTricksterSpells(character)) ids.add(spell.id);
    for (const spell of getSacredPicks(character)) ids.add(spell.id);
    return [...ids];
}

/** Deep Lore is already in knownSpells. Exclude item-only entries before adding
 * the other grants, since a muse or feat may independently grant the same spell. */
function bookRepertoire(character: Character): Set<string> {
    const sc = character.spellcasting;
    const items = new Set(sc?.itemGrantedSpells?.map(spellIdOf));
    const known = (sc?.knownSpells ?? []).map(spellIdOf).filter(id => !items.has(id));
    // The full caster's rank follows level even before the sheet has built its slots.
    const max = getAutoHeightenRank(character.level);
    return new Set(repertoireBeforePreparation(character, known).filter(id => {
        const spell = getSpellByStoredId(id);
        return spell && spell.rank <= max;
    }));
}

/** Old books mixed a snapshot of knownSpells with additions. Preserve marked scrolls
 * even if subsequently learned, and any entries that exist only in the book. */
function readBook(character: Character): Book {
    const book = character.spellbook?.esotericPolymath;
    if (book?.additionsOnly) return book;
    const known = new Set((character.spellcasting?.knownSpells ?? []).map(spellIdOf));
    const scrolls = (book?.manualSpells ?? []).map(spellIdOf);
    const additions = (book?.occultSpells ?? []).map(spellIdOf).filter(id => !known.has(id));
    return {
        additionsOnly: true,
        occultSpells: [...new Set([...additions, ...scrolls])],
        manualSpells: scrolls,
        dailyPreparation: book?.dailyPreparation ? spellIdOf(book.dailyPreparation) : null,
    };
}

function withBook(character: Character, book: Book): Character {
    return { ...character, spellbook: { ...character.spellbook, esotericPolymath: book } };
}

function inBook(character: Character, book: Book, id: string): boolean {
    return book.occultSpells.includes(id) || bookRepertoire(character).has(id);
}

export function addSpellToEsotericPolymathBook(character: Character, spellId: string, fromScroll = false): Character {
    if (!hasEsotericPolymath(character)) return character;
    const book = readBook(character);
    const id = spellIdOf(spellId);
    if (inBook(character, book, id)) return character;
    return withBook(character, {
        ...book,
        occultSpells: [...book.occultSpells, id],
        manualSpells: fromScroll ? [...(book.manualSpells ?? []), id] : book.manualSpells,
    });
}

export function removeSpellFromEsotericPolymathBook(character: Character, spellId: string): Character {
    const book = readBook(character);
    const id = spellIdOf(spellId);
    if (!book.occultSpells.includes(id) || bookRepertoire(character).has(id)) return character;
    return withBook(character, {
        ...book,
        occultSpells: book.occultSpells.filter(s => s !== id),
        manualSpells: book.manualSpells?.filter(s => s !== id),
        dailyPreparation: book.dailyPreparation === id ? null : book.dailyPreparation,
    });
}

export function setEsotericPolymathDailyPreparation(character: Character, spellId: string | null): Character {
    if (!spellId && !character.spellbook?.esotericPolymath?.dailyPreparation) return character;
    const book = readBook(character);
    const id = spellId ? spellIdOf(spellId) : null;
    if (id && (!hasEsotericPolymath(character) || !inBook(character, book, id))) return character;
    return withBook(character, { ...book, dailyPreparation: id });
}

/** A level change suspends the effect. Only losing the feat or the last copy
 * of the spell ends today's choice. Use the complete plan, including inactive feats. */
export function reconcileEsotericPolymath(character: Character, sourcePlan: () => Character): Character {
    const sc = character.spellcasting;
    if (sc?.heightenedSpells?.some(h => h._esotericPolymath)) {
        character = { ...character, spellcasting: { ...sc, heightenedSpells: sc.heightenedSpells.filter(h => !h._esotericPolymath) } };
    }
    const secondary = character.secondarySpellcasting;
    if (secondary?.heightenedSpells?.some(h => h._esotericPolymath)) {
        character = { ...character, secondarySpellcasting: { ...secondary, heightenedSpells: secondary.heightenedSpells.filter(h => !h._esotericPolymath) } };
    }
    const saved = character.spellbook?.esotericPolymath;
    if (!saved) return character;
    // The host recalculates both classes. Only the Bard's own block can supply choices.
    const owner = bardIsSecond(character) ? secondaryClassView(character) : character;
    if (!owner) return character;
    const book = readBook(owner);
    const id = book.dailyPreparation;
    if (id && (!hasEsotericPolymath(owner) || !inBook(owner, book, id))) {
        // Check the whole plan only when the active repertoire lost the choice.
        const plan = sourcePlan();
        const bard = bardIsSecond(plan) ? secondaryClassView(plan) : plan;
        const planned = bard?.spellcasting && {
            ...bard, spellcasting: { ...bard.spellcasting, spellSlots: calculateSpellSlots(bard.classId, bard.level) },
        };
        if (!planned || !hasEsotericPolymath(planned) || !inBook(planned, book, id)) {
            return withBook(character, { ...book, dailyPreparation: null });
        }
    }
    return book === saved ? character : withBook(character, book);
}

export function polymathPreparation(character: Character, forSpellId?: string) {
    const saved = character.spellbook?.esotericPolymath;
    // Called for every row of every rank. Only resolve grants for the selected spell.
    if (!saved?.dailyPreparation || (forSpellId && saved.additionsOnly && saved.dailyPreparation !== forSpellId)) return;
    if (bardIsSecond(character) || !hasEsotericPolymath(character)) return;
    const book = readBook(character);
    const id = book.dailyPreparation;
    if (!id || (forSpellId && forSpellId !== id)) return;
    const isInRepertoire = bookRepertoire(character).has(id);
    if (isInRepertoire || book.occultSpells.includes(id)) return { id, isInRepertoire };
}

/** Readers that start from knownSpells need today's spell even when its source is a grant. */
export function getEffectiveRepertoire(character: Character, prep = polymathPreparation(character)): string[] {
    const known = character.spellcasting?.knownSpells ?? [];
    return prep && !known.includes(prep.id) ? [...known, prep.id] : known;
}

export function borrowedPolymathSpell(character: Character): string | undefined {
    const prep = polymathPreparation(character);
    return prep?.isInRepertoire ? undefined : prep?.id;
}

export function canCastAsSignatureFromEsotericPolymath(character: Character, spellId: string): boolean {
    return !!polymathPreparation(character, spellId)?.isInRepertoire;
}

export function getEsotericPolymathAvailableSpells(character: Character) {
    if (!hasEsotericPolymath(character)) return [];
    const book = readBook(character);
    const repertoire = bookRepertoire(character);
    return [...new Set([...repertoire, ...book.occultSpells])].flatMap(id => {
        const spell = getSpellByStoredId(id);
        if (!spell) return [];
        const isInRepertoire = repertoire.has(id);
        return [{
            spell, isInRepertoire,
            isDailyPreparation: book.dailyPreparation === id,
            removable: !isInRepertoire,
            fromScroll: book.manualSpells?.includes(id),
            effect: isInRepertoire ? 'esotericPolymath.inRepertoire' : 'esotericPolymath.notInRepertoire',
        }];
    });
}
