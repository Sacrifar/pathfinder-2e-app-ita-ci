/**
 * Elenchi e limiti della scheda incantesimi come funzioni pure (L2b): SpellsPanel e la stampa (`printSpells.ts`) usano
 * le stesse funzioni, così i valori non possono divergere. Estratte da SpellsPanel senza cambiarne il comportamento.
 */

import type { ArchetypeSpellcastingEntry, Character, InnateSpell } from '../types/character';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getCantripsKnown } from '../data/spellSlotProgression';
import { getClassNameById } from '../data/classSpecializations';
import { getBardMuseSpell } from '../data/classGrantedSpells';
import { getPreparationSource, isPreparedCaster } from './preparedSlots';
import { getBookSpellIds, getSpellbookSpells } from './wizardSpellbook';
import { getCurriculumSpellsForRank } from './wizardArcaneSchool';
import { getWitchSpells } from './witchSpells';
import { activeFamiliarAbilityIds } from './familiarEffects';
import { getSecondaryCasterClassId } from './secondaryClassView';
import { isProjection } from './projectionMark';
import { isFamiliarPet } from './petStats';
import { getFacelessTricksterSpells } from './facelessTrickster';
import { archetypeRepertoire, borrowedPolymathSpell } from './esotericPolymath';
import { spelldrinkerLoan } from './spelldrinker';
import { getBaseRepertoireLimits, getSorcererGiftSpells } from './sorcererBloodlineSpells';
import { getCrossbloodGiftPicks } from './sorcererCrossblood';
import { getAncestralMageSpellIds, getEvolutionPick, isArcaneLoan, getSorcererRepertoireBonus, getGiftCantripLimitBonus } from './sorcererEvolutions';
import { getDedicationSpellcasting } from './dedicationSpellcasting';
import { DEDICATION_SPELLCASTING } from './dedicationSpellcastingConfig';
import { hasCantripExpansion } from './sorcererSimpleFeats';
import { getSpellBlendingExtraCantrips } from './wizardThesisTools';
import { getClassExtraCantrips, schoolGrantsCurriculum } from './classSpellExtras';
import { splinterSpellRank } from './clericDomainSystem';
import { getFixedRankSpell } from './spellHeightening';
import { getEffectiveInnateSpellMaxUses } from './captivatorFeats';
import { innateRowKey } from './innateRows';
import { getItemGrantedSpellEntries, type ItemGrantedSpellEntry } from './itemGrantedSpellList';
import { withInnateFeatAlteration } from './elementalWrath';
import { getSacredPicks } from './sacredSpells';
import { getDeepLoreExtraSpellsPerRank, getRepertoireBaseIds, hasDeepLore, reservedDeepLoreSlot } from './deepLore';

// ── Indice slug → incantesimo ────────────────────────────────────────────────

// definiti in spellSlug.ts (senza dipendenze dagli altri moduli degli incantesimi: li usa anche wizardSpellbook senza creare cicli)
import { buildSpellSlugIndex, resolveSpellSlug, getSpellByStoredId, type SpellSlugIndex } from './spellSlug';
export { buildSpellSlugIndex, resolveSpellSlug };
export type { SpellSlugIndex };

export type SpellResolver = (slug: string) => LoadedSpell | undefined;

// ── Incantesimi noti e limiti ────────────────────────────────────────────────

/** Ids noti dell'incantatore (con Musa, Faceless Trickster ed Esoteric Polymath) che esistono davvero nel database incantesimi. */
export function getValidKnownSpellIds(character: Character, allSpells: readonly LoadedSpell[]): string[] {
    const knownList = getRepertoireBaseIds(character);
    const validIds = new Set(allSpells.map(s => s.id.toLowerCase()));
    return knownList.filter(spellId => {
        const normalizedId = spellId.toLowerCase().replace(/\s+/g, '-');
        return validIds.has(normalizedId) || allSpells.some(s => s.id.toLowerCase() === normalizedId);
    });
}

/** Count only rows actually added, once per spell even when several sources grant it. */
function extraRepertoireRanks(character: Character): number[] {
    const ids = new Set(getAncestralMageSpellIds(character));
    const occult = getEvolutionPick(character, 'occult');
    if (occult) ids.add(occult);
    if (!ids.size) return [];
    for (const gift of [...getSorcererGiftSpells(character), ...getCrossbloodGiftPicks(character)]) ids.delete(gift.spellId);
    return [...ids].flatMap(id => character.spellcasting?.grantedSpells?.includes(id) ? getSpellByStoredId(id)?.rank ?? [] : []);
}

/** Limite di incantesimi noti per rango (repertorio degli spontanei). */
export function getSpellsKnownLimits(character: Character, allSpells: readonly LoadedSpell[]): { [rank: number]: number } {
    const spellcasting = character.spellcasting;
    if (!spellcasting) return {};
    const addBardExtras = (limits: Record<number, number>) => {
        for (const granted of getFacelessTricksterSpells(character)) {
            if (granted.rank >= 1 && !(spellcasting.knownSpells || []).includes(granted.id)) limits[granted.rank] = (limits[granted.rank] || 0) + 1;
        }
        const id = borrowedPolymathSpell(character);
        const rank = id && allSpells.find(sp => sp.id.toLowerCase() === id.toLowerCase())?.rank;
        if (rank && rank > 0) limits[rank] = (limits[rank] || 0) + 1;
    };
    if (spellcasting.spellcastingType === 'spontaneous' && spellcasting.archetypeCasting) {
        // Archetype repertoire: one spell per archetype slot rank
        const archLimits: { [rank: number]: number } = {};
        // Rising Blood Magic grants a spell for each new rank. Exultant adds only slots.
        for (const [r, sl] of Object.entries(spellcasting.spellSlots || {})) {
            archLimits[Number(r)] = spellcasting.archetypeCasting === 'Bloodrager Archetype' ? 1 : Math.max(1, sl.max);
        }
        addBardExtras(archLimits);
        return archLimits;
    }
    if (spellcasting.spellcastingType === 'spontaneous') {
        const limits = getBaseRepertoireLimits(character); // uno per slot; Stregone/Oracolo: il rango senza Dono si completa con una scelta libera (B379)

        const extra = getDeepLoreExtraSpellsPerRank(character);
        if (extra) {
            for (const rank of Object.keys(limits).map(Number)) {
                if (rank > 0 && limits[rank] > 0) limits[rank] += extra;
            }
        }

        // Bard Muse Spell Logic: with a Muse spell the Rank 1 limit grows by 1
        const museSpell = getBardMuseSpell(character);
        if (museSpell && character.classId && getClassNameById(character.classId) === 'Bard') {
            limits[1] = (limits[1] || 0) + 1;
        }

        // Sacred Spells: i due scelti si sommano al repertorio (uno già imparato libera così la sua scelta normale)
        for (const picked of getSacredPicks(character)) if (picked.rank >= 1) limits[picked.rank] = (limits[picked.rank] || 0) + 1;

        addBardExtras(limits);

        // Il Dono è uno degli incantesimi «uno per slot» (B379): il limite di base lo lascia fuori e qui lo si somma per mostrare il totale
        for (const g of getSorcererGiftSpells(character)) {
            if (g.rank >= 1) limits[g.rank] = (limits[g.rank] || 0) + 1;
        }

        // Greater Crossblooded Evolution: i Doni scelti del lignaggio secondario si sommano al repertorio
        for (const g of getCrossbloodGiftPicks(character)) if (g.rank >= 1) limits[g.rank] = (limits[g.rank] || 0) + 1;
        const arcane = getEvolutionPick(character, 'arcane');
        const rank = arcane && spellcasting.spellRanks?.[arcane];
        if (rank && isArcaneLoan(character, arcane)) limits[rank] = (limits[rank] ?? 0) + 1;
        for (const r of extraRepertoireRanks(character)) if (r > 0) limits[r] = (limits[r] ?? 0) + 1;
        // Greater Mental Evolution: +1 repertoire spell per castable rank
        for (const [r, n] of Object.entries(getSorcererRepertoireBonus(character, spellcasting.spellSlots))) limits[Number(r)] = (limits[Number(r)] || 0) + n;

        return limits;
    }
    return {};
}

/** Read-only view for rows, badges and counts. Older saves can have learned
 * versions whose base comes back after the vacant place has been filled.
 * After the bases at that rank, allocate places in saved heightenedSpells
 * order, independent of which bases were rebuilt first. */
export function repertoireView(character: Character, knownIds: readonly string[], limits: Record<number, number>): Character {
    const sc = character.spellcasting;
    if (!sc?.heightenedSpells?.length || sc.spellcastingType !== 'spontaneous' || sc.archetypeCasting || !hasDeepLore(character)) return character;
    const known = knownIds.map(getSpellByStoredId).filter((s): s is LoadedSpell => !!s);
    const places = new Map<number, number>();
    for (const [key, limit] of Object.entries(limits)) {
        const rank = Number(key);
        places.set(rank, limit - reservedDeepLoreSlot(character, rank) - known.filter(s => (sc.spellRanks?.[s.id] ?? s.rank) === rank).length);
    }
    const bases = new Map(known.map(spell => [spell.id, spell.rank]));
    const heightenedSpells = sc.heightenedSpells.filter(h => {
        const baseRank = bases.get(h.spellId);
        if (baseRank === undefined || baseRank >= h.heightenedLevel) return false;
        const left = places.get(h.heightenedLevel) ?? 0;
        if (left <= 0) return false;
        places.set(h.heightenedLevel, left - 1);
        return true;
    });
    return { ...character, spellcasting: { ...sc, heightenedSpells } };
}

function mainDedication(casting?: string) {
    if (!casting) return undefined;
    return Object.values(DEDICATION_SPELLCASTING).find(c => casting === c.archetype + ' Archetype');
}

/** One connection per character. Prefer the first casting class, then the
 * second casting class, otherwise the dedication in the main block. */
function familiarCantripBonus(character: Character): number {
    if ((isProjection(character) || character.spellcasting?.archetypeCasting) && getSecondaryCasterClassId(character)) return 0;
    return character.pets?.some(pet => isFamiliarPet(pet)
        && activeFamiliarAbilityIds(pet.data, character).has('fam-cantrip-connection')) ? 1 : 0;
}

/** Daily choices in preparedSlots[0]. A class book can grow through Learn a Spell.
 * Each dedication tracks its own book and its own daily preparation. */
export function bookCantrips(character: Character | undefined, entry?: ArchetypeSpellcastingEntry) {
    const sc = entry ?? character?.spellcasting;
    const caster = !entry && character && isPreparedCaster(character) && getPreparationSource(character) === 'book' ? character : undefined;
    const dedication = entry ? DEDICATION_SPELLCASTING[entry.archetypeSlug] : mainDedication(character?.spellcasting?.archetypeCasting);
    if (!sc || (!caster && !dedication?.bookCantrips)) return undefined;
    const name = caster && getClassNameById(caster.classId);
    const automatic = caster && name === 'Witch' ? resolveUnique(getWitchSpells(caster).cantrips, getSpellByStoredId) : [];
    const known = resolveUnique(caster ? getBookSpellIds(caster) : sc.knownSpells, getSpellByStoredId)
        .filter(s => s.rank === 0 && !automatic.includes(s));
    const limit = caster ? getCantripsKnownLimit(caster) : dedication!.cantrips
        + (!entry && character ? familiarCantripBonus(character) + (hasCantripExpansion(character) ? 2 : 0) : 0);
    const protectedIds = new Set(caster ? getSpellbookSpells(caster).map(e => getSpellByStoredId(e.spellId)?.id) : []);
    const curriculum = caster && name === 'Wizard' && schoolGrantsCurriculum(caster)
        ? new Set(getCurriculumSpellsForRank(caster, 0)) : undefined;
    // Older books have no daily choices. Keep the player's order. Legacy curriculum
    // rows were added in bulk, so they remain selectable but never fill a slot here.
    const saved = sc.preparedSlots?.[0];
    let defaults: LoadedSpell[] | undefined;
    // The Necromancer Dedication already had an explicit preparation before class books did.
    if (!saved?.length && dedication?.archetype !== 'Necromancer') {
        const ids = [...sc.knownSpells, ...(caster ? getSpellbookSpells(caster) : [])
            .filter(e => e.source !== 'curriculum' || e.curriculumSlot).map(e => e.spellId)];
        let free = limit - (curriculum ? 1 : 0);
        defaults = resolveUnique(ids, getSpellByStoredId).filter(s => {
            if (!known.includes(s)) return false;
            if (curriculum?.has(s.id)) return true;
            if (!free) return false;
            free--;
            return true;
        });
    }
    const seen = new Set<string>();
    let ordinary = 0;
    const slots = Array.from({ length: limit }, (_, i) => {
        const id = saved?.[i]?.spellId;
        const spell = defaults ? defaults[i] : getSpellByStoredId(id);
        // A withdrawn grant is still prepared today, but is no longer a book option.
        if (spell?.rank !== 0 || seen.has(spell.id)) return undefined;
        if (!known.includes(spell) && !(id && caster?.spellcasting?.withdrawnCurriculum?.includes(id))) return undefined;
        if (curriculum && !curriculum.has(spell.id) && ++ordinary >= limit) return undefined;
        seen.add(spell.id);
        return spell;
    });
    const prepared = slots.filter((s): s is LoadedSpell => !!s);
    const canPrepare = (index: number, spell: LoadedSpell) => {
        const others = slots.filter((s, i) => i !== index && !!s);
        return known.includes(spell) && !others.includes(spell) && (!curriculum || others.length < limit - 1
            || curriculum.has(spell.id) || others.some(s => s && curriculum.has(s.id)));
    };
    return { known, limit, bookLimit: dedication?.bookCantrips ?? 0, slots, prepared, automatic, canPrepare, protectedIds };
}

export function updateArchetypeEntryOf(character: Character, slug: string, fn: (e: ArchetypeSpellcastingEntry) => ArchetypeSpellcastingEntry): Character {
    const sc = character.spellcasting!;
    if (sc.apparitionEntry?.archetypeSlug === slug) return { ...character, spellcasting: { ...sc, apparitionEntry: fn(sc.apparitionEntry) } };
    if (sc.archetypeEntry?.archetypeSlug === slug) return { ...character, spellcasting: { ...sc, archetypeEntry: fn(sc.archetypeEntry) } };
    return { ...character, spellcasting: { ...sc, archetypeEntries: (sc.archetypeEntries ?? []).map(e => e.archetypeSlug === slug ? fn(e) : e) } };
}

export function setBookCantrip(character: Character, index: number, id: string | null, entry?: ArchetypeSpellcastingEntry): Character {
    const dirge = bookCantrips(character, entry);
    const sc = character.spellcasting;
    if (!sc || !dirge || !Number.isInteger(index) || index < 0 || index >= dirge.limit) return character;
    if (id && !dirge.known.some(s => s.id === id && dirge.canPrepare(index, s))) return character;
    const source = entry ?? sc;
    const saved = source.preparedSlots?.[0];
    const slots = saved?.length ? [...saved] : dirge.slots.map(s => ({ spellId: s?.id ?? null }));
    while (slots.length <= index) slots.push({ spellId: null });
    slots[index] = { spellId: id };
    const preparedSlots = { ...source.preparedSlots, 0: slots };
    if (entry) return updateArchetypeEntryOf(character, entry.archetypeSlug, e => ({ ...e, preparedSlots }));
    return { ...character, spellcasting: { ...sc, preparedSlots } };
}

export { bookCantrips as dirgeCantrips, setBookCantrip as setDirgeCantrip };

/** Only at a player edit, never on load. Let the implicit list grow until a
 * change to the book would push out a cantrip that is already ready. */
export function keepReadyCantrips(before: Character, next: Character): Character {
    const sc = next.spellcasting;
    if (!sc || !before.spellcasting || before.spellcasting.preparedSlots?.[0]?.length || sc.preparedSlots?.[0]?.length
        || before.classId !== next.classId || before.spellcasting.archetypeCasting !== sc.archetypeCasting) return next;
    const old = bookCantrips(before);
    if (!old?.prepared.length) return next;
    const current = bookCantrips(next);
    if (!current || old.prepared.every(s => current.prepared.includes(s))
        || (old.known.length === current.known.length && old.known.every((s, i) => s === current.known[i]))) return next;
    const added = current.prepared.filter(s => !old.prepared.includes(s));
    const slots = old.slots.map(s => ({ spellId: (s ?? added.shift())?.id ?? null }));
    return { ...next, spellcasting: { ...sc, preparedSlots: { ...sc.preparedSlots, 0: slots } } };
}

/** Limite giornaliero per la classe che prepara, di repertorio per gli spontanei. */
export function getCantripsKnownLimit(character: Character): number {
    if (character.spellcasting?.archetypeCasting) {
        const bookLimit = mainDedication(character.spellcasting.archetypeCasting)?.bookCantrips;
        if (bookLimit) return bookLimit;
        return (getDedicationSpellcasting(character)?.cantrips ?? 2)
            + (hasCantripExpansion(character) ? 2 : 0); // Cantrip Expansion: +2 cantrips also for archetype casting
    }
    return getCantripsKnown(character.classId, character.level || 1)
        + familiarCantripBonus(character)
        + getGiftCantripLimitBonus(character, getSorcererGiftSpells(character).filter(g => g.rank === 0).length)
        + getCrossbloodGiftPicks(character).filter(g => g.rank === 0).length
        + extraRepertoireRanks(character).filter(r => r === 0).length
        + getClassExtraCantrips(getClassNameById(character.classId) ?? undefined, schoolGrantsCurriculum(character))
        + (hasCantripExpansion(character) ? 2 : 0) // Cantrip Expansion: +2 cantrips (prepared or repertoire)
        + getSacredPicks(character).filter(s => s.rank === 0).length // Sacred Spells: un trucchetto scelto si somma
        + getSpellBlendingExtraCantrips(character); // Wizard Spell Blending: slot scambiato per 2 trucchetti
}

/** Gli incantesimi noti raggruppati per rango (0-10). */
export function groupSpellsByRank(validKnownIds: readonly string[], resolve: SpellResolver): { [rank: number]: LoadedSpell[] } {
    const grouped: { [level: number]: LoadedSpell[] } = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [] };
    validKnownIds.forEach(spellId => {
        const spell = resolve(spellId);
        if (spell) {
            const level = spell.rank;
            if (!grouped[level]) grouped[level] = [];
            grouped[level].push(spell);
        }
    });
    return grouped;
}

// ── Focus, rituali, innati, oggetti ──────────────────────────────────────────

function resolveUnique(ids: readonly string[], resolve: SpellResolver): LoadedSpell[] {
    const seen = new Set<string>();
    return ids
        .map(spellId => resolve(spellId))
        .filter((spell): spell is LoadedSpell => {
            if (!spell || seen.has(spell.id)) return false;
            seen.add(spell.id);
            return true;
        });
}

export function getFocusSpellList(character: Character, resolve: SpellResolver): LoadedSpell[] {
    // Project the same cast copy for the row, details, dice, and print. The stored ids stay untouched.
    return resolveUnique(character.spellcasting?.focusSpells || [], resolve).map(spell => {
        const rank = splinterSpellRank(character, spell);
        return rank === undefined ? spell : getFixedRankSpell(spell, rank);
    });
}

/**
 * Trucchetto fra gli incantesimi di focalizzazione: solo il tratto 'cantrip'. 'composition' da solo non basta: Contro Esibizione e
 * le altre composizioni senza quel tratto costano 1 Punto.
 */
export const isFocusCantrip = (spell: LoadedSpell): boolean => spell.traits.includes('cantrip');

export function splitFocusSpells(focusSpells: readonly LoadedSpell[]): { cantrips: LoadedSpell[]; spells: LoadedSpell[] } {
    return { cantrips: focusSpells.filter(isFocusCantrip), spells: focusSpells.filter(s => !isFocusCantrip(s)) };
}

export function getRitualList(character: Character, resolve: SpellResolver): LoadedSpell[] {
    return resolveUnique(character.spellcasting?.rituals || [], resolve);
}

export type InnateSpellRow = InnateSpell & { spell: LoadedSpell };

export function getInnateSpellList(character: Character, resolve: SpellResolver): InnateSpellRow[] {
    // Rows a feat changed (Dokkaebi Fire's mental Ignition, Elemental Wrath's Acid Splash): a different spell from the original, so they never merge with, hide or replace
    // the row of the same spell from another source (Mariner's Fire, Feybound...)
    const altered = new WeakSet<object>();
    // Two sources of one spell keep two rows (each with its own uses): only the same row twice, or two identical at-will rows, show once
    const seen = new Set<string>();
    return (character.spellcasting?.innateSpells || [])
        .map(innate => {
            const original = resolve(innate.spellId);
            const retyped = original ? withInnateFeatAlteration(character, original, innate.source) : original;
            // Traits the source takes away from its own casting (Makari Lizardfolk: manipulate): a copy, the data spell stays whole
            const spell = retyped && innate.removedTraits?.length ? { ...retyped, traits: retyped.traits.filter(t => !innate.removedTraits!.includes(t)) } : retyped;
            const row = { ...innate, maxUses: getEffectiveInnateSpellMaxUses(character, innate), spell };
            if (original && spell !== original) altered.add(row);
            return row;
        })
        .filter((item): item is InnateSpell & { spell: LoadedSpell } => item.spell !== undefined)
        .filter(item => {
            if (item.itemGrantKey) return true;
            const atWill = !altered.has(item) && !item.usesGroup && !item.castCost && !item.conditionKey && getInnateUsesDisplay(item).isUnlimited;
            const key = atWill
                ? `atwill|${item.spell.id}|${item.heightenedRank ?? ''}|${item.tradition ?? ''}|${item.keyAbility ?? 'cha'}|${item.removedTraits?.join() ?? ''}`
                : innateRowKey({ ...item, spellId: item.spell.id });
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .sort((a, b) => {
            if (a.spell.rank !== b.spell.rank) return a.spell.rank - b.spell.rank;
            return a.spell.name.localeCompare(b.spell.name);
        });
}

/** Usi di una riga innata come li mostra il pannello: illimitato (∞) o `usi/massimo`. */
export function getInnateUsesDisplay(row: Pick<InnateSpellRow, 'uses' | 'maxUses' | 'itemGrantKey' | 'spell'>): { isUnlimited: boolean; displayUses: number; displayMax: number } {
    // Illimitato solo se: usi >= 999, oppure trucchetto (rango 0) non di oggetto personalizzato (maxUses spesso -1/0 nei dati);
    // per gli incantesimi di rango un maxUses -1 non vale «illimitato».
    const isUnlimited = row.maxUses >= 999 || (!row.itemGrantKey && row.spell.rank === 0);
    return {
        isUnlimited,
        displayUses: row.uses < 0 && !isUnlimited ? 0 : row.uses,
        displayMax: row.maxUses < 0 && !isUnlimited ? 0 : row.maxUses,
    };
}

/** Usi di un incantesimo da oggetto come li mostra il pannello: senza massimo (o >= 999) è illimitato (∞), altrimenti `left/maxCasts`. */
export function getItemUsesDisplay(row: { castsLeft?: number; maxCasts?: number }): { isUnlimited: boolean; left: number } {
    return {
        isUnlimited: (row.maxCasts ?? 999) >= 999,
        left: row.castsLeft ?? 999,
    };
}

export type ItemSpellRow = ItemGrantedSpellEntry & { spell: LoadedSpell };

/** Incantesimi concessi da oggetti investiti (tab Innati, anche per chi non incanta). */
export function getItemSpellList(character: Character, resolve: SpellResolver, innateRows: readonly InnateSpellRow[]): ItemSpellRow[] {
    return getItemGrantedSpellEntries(character)
        .filter(e => !e.itemGrantKey) // Custom item grants already have castable innate rows.
        .map(e => {
            const spell = resolve(e.spellId);
            // A borrowed spell with nothing to roll: the row, on screen and on paper, shows no damage
            return { ...e, spell: spell && e.noRolls ? { ...spell, damage: undefined, heightening: undefined } : spell };
        })
        .filter((e): e is ItemSpellRow => e.spell !== undefined)
        // Only two at-will copies are interchangeable. Keep separate uses and consumable stacks.
        .filter(e => e.wand || e.scroll || e.consumed || !getItemUsesDisplay(e).isUnlimited
            || !innateRows.some(i => !i.itemGrantKey && i.spell.id === e.spell.id && getInnateUsesDisplay(i).isUnlimited));
}

// ── Voci di dedica / apparizione ─────────────────────────────────────────────

/** Voci di incantesimi da dediche (prima, ulteriori) e da apparizione, nell'ordine del pannello. */
export function getArchetypeEntries(spellcasting: Character['spellcasting']): ArchetypeSpellcastingEntry[] {
    return [spellcasting?.archetypeEntry, ...(spellcasting?.archetypeEntries ?? []), spellcasting?.apparitionEntry]
        .filter((e): e is ArchetypeSpellcastingEntry => !!e);
}

export interface ArchetypeEntryView {
    preparation?: ReturnType<typeof archetypeRepertoire>['prep'];
    forms: string[];
    bardSignature: (id: string) => boolean;
    dirge?: ReturnType<typeof bookCantrips>;
    ranks: number[];
    cantrips: LoadedSpell[];
    /** Incantesimi con rango >= 1 mostrati sotto un rango: tutti quelli con rango <= r se la voce è `signature`, altrimenti quelli piazzati a r. */
    spellsAtRank: (rank: number) => LoadedSpell[];
}

export function getArchetypeEntryView(
    entry: ArchetypeSpellcastingEntry, getSpellById: (id: string) => LoadedSpell | undefined,
    /** Distintivo del singolo incantesimo (Rianimatore): compare anche nei ranghi sopra il suo */
    isSignature: (spellId: string) => boolean = () => false,
    character?: Character,
): ArchetypeEntryView {
    const dirge = bookCantrips(character, entry);
    const ranks = Object.keys(entry.spellSlots).map(Number).sort((a, b) => a - b);
    const { ids, prep, forms } = archetypeRepertoire(character, entry);
    const loan = character && entry.archetypeSlug === 'bloodrager' ? spelldrinkerLoan(character) : undefined;
    const bardSignature = (id: string) => forms.includes(id) || (prep?.id === id && prep.signature);
    const spells = ids
        .map(id => getSpellById(id))
        .filter((sp): sp is LoadedSpell => !!sp);
    const placedRank = (sp: LoadedSpell) => Math.max(sp.rank, entry.spellRanks?.[sp.id] ?? sp.rank);
    return {
        ranks,
        preparation: prep,
        forms, bardSignature,
        dirge,
        cantrips: dirge?.prepared ?? spells.filter(sp => sp.rank === 0),
        spellsAtRank: (rank: number) => {
            const atRank = spells.filter(sp => {
                if (sp.rank === 0) return false;
                if (bardSignature(sp.id)) return sp.rank <= rank && !!entry.spellSlots[rank]?.max;
                if (prep?.id === sp.id) return sp.rank === rank;
                return entry.signature || isSignature(sp.id) ? sp.rank <= rank : placedRank(sp) === rank;
            });
            if (loan?.rank === rank && (loan.spell.spelldrinker?.breath || !atRank.some(s => s.id === loan.spell.id))) atRank.push(loan.spell);
            return atRank;
        },
    };
}
