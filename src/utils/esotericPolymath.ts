import type { ArchetypeSpellcastingEntry, Character, CharacterFeat } from '../types/character';
import { getFeatById, type LoadedSpell } from '../data';
import { getClassNameById } from '../data/classMetadata';
import { getBardMuseSpell } from '../data/classGrantedSpells';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { getActiveSecondaryClassId, secondaryClassView } from './secondaryClassView';
import { getAutoHeightenRank, getMaxSlotRank, learnedSpellRank } from './spellRanks';
import { getDeepLoreSpellsForRepertoire } from './deepLoreGrants';
import { hasUltimatePolymath } from './ultimatePolymath';
import { getEffectiveFeats } from './featSlotUsage';
import { museMatches } from './bardMuse';
import { getFacelessTricksterSpells, plannedFacelessTricksterGrant } from './facelessTrickster';
import { getSacredPicks } from './sacredSpells';
import { getSpellByStoredId } from './spellSlug';

type Book = NonNullable<NonNullable<Character['spellbook']>['esotericPolymath']> & { previousLoan?: string };
const isPolymath = (feat: CharacterFeat) => feat.featId === 'esoteric-polymath' || feat.featId === '4HZTLPKPteEFsa7n';
const spellIdOf = (id: string) => getSpellByStoredId(id)?.id ?? id;

/** Global readers start on the host. A panel already projected onto the Bard stays there. */
export function bardView(character: Character): Character {
    const second = getActiveSecondaryClassId(character);
    return second && getClassNameById(second) === 'Bard' ? secondaryClassView(character)! : character;
}

export function bardDedicationEntry(character: Character) {
    const sc = character.spellcasting;
    if (getClassNameById(character.classId) === 'Bard' || sc?.archetypeCasting === 'Bard Archetype') return;
    return [sc?.archetypeEntry, ...(sc?.archetypeEntries ?? [])].find(e => e?.archetypeSlug === 'bard');
}

function mainBardCasting(character: Character) {
    return getClassNameById(character.classId) === 'Bard' || character.spellcasting?.archetypeCasting === 'Bard Archetype';
}

export function hasEsotericPolymath(character: Character): boolean {
    return getEffectiveFeats(character).some(isPolymath);
}

/** Only additions need a tradition check. Grants already belong to the Bard's repertoire. */
export function polymathTraditionFilter(character: Character) {
    const traditions = new Set(['occult']);
    const feat = getFeatById('impossible-polymath');
    if (feat && character.level >= feat.level && getClassNameById(bardView(character).classId) === 'Bard'
        && getEffectiveFeats(character).some(f => f.featId === feat.id || f.featId === feat.rawId)) {
        for (const skill of character.skills) {
            if (skill.proficiency === 'untrained') continue;
            if (skill.name === 'Arcana') traditions.add('arcane');
            if (skill.name === 'Nature') traditions.add('primal');
            if (skill.name === 'Religion') traditions.add('divine');
        }
    }
    return (spell: LoadedSpell) => spell.traditions.some(t => traditions.has(t));
}

export function hasPolymathMuse(character: Character): boolean {
    return getClassNameById(character.classId) === 'Bard' && museMatches(character.classSpecializationId, 'polymath');
}

/** Include grants, never the spell borrowed from the book itself. */
export function repertoireBeforePreparation(character: Character, known = character.spellcasting?.knownSpells): string[] {
    const ids = new Set(known);
    if (getClassNameById(character.classId) === 'Bard') {
        const muse = getBardMuseSpell(character);
        if (muse) ids.add(muse);
        for (const id of getDeepLoreSpellsForRepertoire(character)) ids.add(spellIdOf(id));
    }
    for (const spell of getFacelessTricksterSpells(character)) ids.add(spell.id);
    for (const spell of getSacredPicks(character)) ids.add(spell.id);
    return [...ids];
}

/** Exclude item-only entries before restoring independent grants, including Deep Lore. */
function bookRepertoire(character: Character): Set<string> {
    character = bardView(character);
    const sc = character.spellcasting;
    const entry = bardDedicationEntry(character);
    if (!entry && !mainBardCasting(character)) return new Set();
    const items = new Set(entry ? [] : sc?.itemGrantedSpells?.map(spellIdOf));
    const known = ((entry ?? sc)?.knownSpells ?? []).map(spellIdOf).filter(id => !items.has(id));
    // The full caster's rank follows level even before the sheet has built its slots.
    const max = entry || sc?.archetypeCasting ? getMaxSlotRank({ spellcasting: entry ?? sc }) : getAutoHeightenRank(character.level);
    const repertoire = entry ? [...known, ...getFacelessTricksterSpells(character, entry).map(s => s.id)]
        : repertoireBeforePreparation(character, known);
    return new Set(repertoire.filter(id => {
        const spell = getSpellByStoredId(id);
        // Learned only at a higher rank: below that rank it is not in the repertoire yet.
        return spell && learnedSpellRank(entry ?? sc ?? {}, spell) <= max;
    }));
}

/** Old books mixed a snapshot of knownSpells with additions. Preserve marked scrolls
 * even if subsequently learned, and any entries that exist only in the book. */
function readBook(character: Character): Book {
    const book = character.spellbook?.esotericPolymath;
    if (book?.additionsOnly) return book;
    const owner = bardView(character);
    const casting = mainBardCasting(owner) ? owner.spellcasting : bardDedicationEntry(owner)
        ?? owner.spellcasting?.dormantArchetypeEntries?.find(e => e.archetypeSlug === 'bard');
    const known = new Set((casting?.knownSpells ?? []).map(spellIdOf));
    const scrolls = (book?.manualSpells ?? []).map(spellIdOf);
    // The old picker only offered occult spells, even with Impossible Polymath.
    // Only non-occult matches prove the host's repertoire was copied. Scrolls are restored below.
    if (casting && casting !== owner.spellcasting) {
        for (const id of owner.spellcasting?.knownSpells ?? []) {
            const spell = getSpellByStoredId(id);
            if (spell && !spell.traditions.includes('occult') && !scrolls.includes(spell.id)) known.add(spell.id);
        }
    }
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
        previousLoan: book.previousLoan === id ? undefined : book.previousLoan,
        dailyPreparation: book.dailyPreparation === id ? null : book.dailyPreparation,
    });
}

// A cantrip already heightens automatically. Only a loan adds something to the repertoire.
function canPrepare(spell: LoadedSpell, isInRepertoire: boolean): boolean {
    return spell.rank > 0 || !isInRepertoire;
}

export function setEsotericPolymathDailyPreparation(character: Character, spellId: string | null): Character {
    if (!spellId && !character.spellbook?.esotericPolymath?.dailyPreparation) return character;
    const book = readBook(character);
    const id = spellId ? spellIdOf(spellId) : null;
    if (id && !getEsotericPolymathAvailableSpells(character).some(s => s.spell.id === id && s.canPrepare)) return character;
    return withBook(character, { ...book, dailyPreparation: id, previousLoan: undefined });
}

function hasEclecticPolymath(character: Character) {
    return getClassNameById(character.classId) === 'Bard' && hasEsotericPolymath(character)
        && getEffectiveFeats(character).some(f => f.featId === 'eclectic-polymath' || f.featId === 'yaxf1Tpk5iwPCSpW');
}

/** At rest the loan stops being castable. Only a new occult spell can be kept (Impossible Polymath). */
export function restPolymathBook(character: Character): Character {
    const saved: Book | undefined = character.spellbook?.esotericPolymath;
    if (!saved?.dailyPreparation && !saved?.previousLoan) return character;
    const id = hasEclecticPolymath(character) && borrowedPolymathSpell(character);
    const spell = id && getSpellByStoredId(id);
    const previousLoan = spell && spell.rank > 0 && spell.rank <= getAutoHeightenRank(character.level)
        && spell.traditions.includes('occult') ? spell.id : undefined;
    return withBook(character, { ...readBook(character), dailyPreparation: null, previousLoan });
}

/** Only player-chosen spells can be exchanged. Grants would return on recalculation. */
export function getPolymathSwap(character: Character) {
    const book: Book | undefined = character.spellbook?.esotericPolymath;
    const sc = character.spellcasting;
    if (!sc || !book?.previousLoan || book.dailyPreparation || !hasEclecticPolymath(character)) return;
    const spell = getSpellByStoredId(book.previousLoan);
    if (!spell || !spell.traditions.includes('occult') || !spell.rank || spell.rank > getAutoHeightenRank(character.level)
        || !book.occultSpells.includes(spell.id) || bookRepertoire(character).has(spell.id)) return;
    const fixed = new Set([...repertoireBeforePreparation(character, []), ...(sc.grantedSpells ?? []), ...(sc.itemGrantedSpells ?? [])].map(spellIdOf));
    const choices = sc.knownSpells.flatMap(id => {
        const other = getSpellByStoredId(id);
        return other && !fixed.has(other.id) && learnedSpellRank(sc, other) === spell.rank ? [other] : [];
    });
    if (choices.length) return { spell, choices };
}

export function keepPolymathSpell(character: Character, forget: string): Character {
    const swap = getPolymathSwap(character);
    if (!swap?.choices.some(s => s.id === forget)) return character;
    const sc = character.spellcasting!;
    const book = readBook(character);
    const replace = (id: string) => spellIdOf(id) === forget ? swap.spell.id : id;
    return withBook({ ...character, spellcasting: { ...sc,
        knownSpells: sc.knownSpells.map(replace),
        signatureSpells: sc.signatureSpells?.map(replace),
    } }, { ...book, previousLoan: undefined, occultSpells: [...new Set([...book.occultSpells, forget])] });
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
    const owner = bardView(character);
    const book = readBook(owner);
    const id = book.dailyPreparation;
    if (id && getSpellByStoredId(id)?.rank === 0 && bookRepertoire(owner).has(id)) {
        return withBook(character, { ...book, dailyPreparation: null });
    }
    if (id && (!hasEsotericPolymath(owner) || !inBook(owner, book, id))) {
        // Check the whole plan only when the active repertoire lost the choice.
        const plan = sourcePlan();
        const bard = bardView(plan);
        const planned = bard.spellcasting && {
            ...bard, spellcasting: { ...bard.spellcasting, spellSlots: calculateSpellSlots(bard.classId, bard.level) },
        };
        // The plan raises the level, but dedication slots and parked entries are still those of today.
        const sc = owner.spellcasting;
        const dedication = sc?.archetypeCasting === 'Bard Archetype' ? sc : bardDedicationEntry(owner)
            ?? sc?.dormantArchetypeEntries?.find(e => e.archetypeSlug === 'bard');
        const suspended = dedication?.knownSpells.some(s => spellIdOf(s) === id) || plannedFacelessTricksterGrant(bard, id);
        if (!planned || !hasEsotericPolymath(planned) || (!suspended && !inBook(planned, book, id))) {
            return withBook(character, { ...book, dailyPreparation: null });
        }
    }
    return book === saved ? character : withBook(character, book);
}

/** Only the casting entry that owns the book receives its daily spell. */
export function polymathPreparation(character: Character, forSpellId?: string, entry?: ArchetypeSpellcastingEntry) {
    const saved = character.spellbook?.esotericPolymath;
    // Called for every row of every rank. Only resolve grants for the selected spell.
    if (!saved?.dailyPreparation || (forSpellId && saved.additionsOnly && saved.dailyPreparation !== forSpellId)) return;
    if (entry ? entry.archetypeSlug !== 'bard' || !bardDedicationEntry(character) : !mainBardCasting(character)) return;
    if (bardView(character) !== character || !hasEsotericPolymath(character)) return;
    const book = readBook(character);
    const id = book.dailyPreparation;
    if (!id || (forSpellId && forSpellId !== id)) return;
    const isInRepertoire = bookRepertoire(character).has(id);
    const spell = getSpellByStoredId(id);
    if (!spell || !canPrepare(spell, isInRepertoire)) return;
    if (!isInRepertoire) {
        // Suspend the loan in every reader without deleting today's choice from the book.
        if (!book.occultSpells.includes(id) || !polymathTraditionFilter(character)(spell)) return;
    }
    return { id, isInRepertoire, signature: isInRepertoire || hasUltimatePolymath(character) };
}

/** Global readers (forms and effects) also see the Bard's separate entry. */
export function bardPreparation(character: Character) {
    const owner = bardView(character);
    return polymathPreparation(owner, undefined, bardDedicationEntry(owner));
}

export function getEffectiveRepertoire(character: Character, prep = polymathPreparation(character)): string[] {
    // Exclude item-only spells before adding independent grants and the daily preparation.
    const sc = character.spellcasting;
    const known = repertoireBeforePreparation(character, sc?.knownSpells?.filter(id => !sc.itemGrantedSpells?.includes(id)));
    return prep && !known.includes(prep.id) ? [...known, prep.id] : known;
}

export function archetypeRepertoire(character: Character | undefined, entry: ArchetypeSpellcastingEntry) {
    const prep = character && polymathPreparation(character, undefined, entry);
    const forms = character ? getFacelessTricksterSpells(character, entry).map(s => s.id) : [];
    const known = entry.knownSpells ?? [];
    const ids = forms.length ? [...new Set([...known.map(spellIdOf), ...forms])] : known;
    return { prep, forms, ids: prep && !ids.includes(prep.id) ? [...ids, prep.id] : ids };
}

export function borrowedPolymathSpell(character: Character): string | undefined {
    const prep = polymathPreparation(character);
    return prep?.isInRepertoire ? undefined : prep?.id;
}

export function canCastAsSignatureFromEsotericPolymath(character: Character, spellId: string): boolean {
    return !!polymathPreparation(character, spellId)?.signature;
}

export function getEsotericPolymathAvailableSpells(character: Character) {
    if (!hasEsotericPolymath(character)) return [];
    const book = readBook(character);
    const repertoire = bookRepertoire(character);
    const ultimate = hasUltimatePolymath(character);
    const allowed = polymathTraditionFilter(character);
    return [...new Set([...repertoire, ...book.occultSpells])].flatMap(id => {
        const spell = getSpellByStoredId(id);
        if (!spell) return [];
        const isInRepertoire = repertoire.has(id);
        if (!isInRepertoire && !allowed(spell)) return [];
        const preparable = canPrepare(spell, isInRepertoire);
        return [{
            spell, isInRepertoire, signature: isInRepertoire || ultimate,
            canPrepare: preparable,
            isDailyPreparation: preparable && book.dailyPreparation === id,
            removable: !isInRepertoire,
            fromScroll: book.manualSpells?.includes(id),
            effect: isInRepertoire || ultimate ? 'esotericPolymath.inRepertoire' : 'esotericPolymath.notInRepertoire',
        }];
    });
}
