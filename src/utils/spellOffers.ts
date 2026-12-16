/**
 * Gli incantesimi offerti dal browser del pannello (SpellsPanel) e i limiti mostrati nel repertorio. Funzioni pure: il pannello le
 * chiama e il banco di certificazione fa lo stesso. L'elenco completo degli incantesimi arriva da fuori (`getSpells()`).
 * Cosa succede scegliendo («Impara / Prepara / Lancia») sta in spellsPanelState.addBrowserSpellTo; i limiti del repertorio in
 * spellListData (getSpellsKnownLimits, getCantripsKnownLimit).
 */
import { getClassNameById } from '../data/classSpecializations';
import type { LoadedSpell } from '../data/pf2e-loader';
import { matchesRemasterAlias } from '../data/remasterAliases';
import type { Character } from '../types/character';
import { getBloodragerCantripStatus, spellRequiresAttackRoll } from './bloodragerSpellFeatures';
import { getDeityClericSpellNames } from './classSpellExtras';
import { combinationPartner, getPreparationSource, isPreparedCaster, isSpellInPreparationBook, miraculousSpellFilter, miraculousSpellRank } from './preparedSlots';
import { getSacredListSpellIds } from './sacredSpells';
import { bondedSpellIds } from './animistApparitions';
import { getBlessedBloodSpellNames } from './sorcererEvolutions';
import { findArchetypeEntry, repertoireFilter } from './spellsPanelState';
import { getSecondSpellMode } from './wizardBond';
import { isCurriculumSpell, mustPrepareCurriculumSpell } from './wizardCurriculumSlot';

/** Da dove è stato aperto il browser */
export interface SpellBrowserQuery {
    character: Character;
    /** Linguetta del pannello ('rituals' offre i riti) */
    activeSubTab: string;
    /** Voce di classe o voce d'archetipo */
    browserTarget: 'class' | 'archetype';
    browserArchetypeSlug: string | null;
    /** Slot preparato da cui è stato aperto (rango del gruppo e indice) */
    browserSlotRank: number | null;
    browserSlotIndex: number | null;
    /** Si riempie il secondo incantesimo dello slot (Split Slot / Spell Combination) */
    browserSlotAlt: boolean;
    /** Miraculous Possibility */
    browserMiraculous: boolean;
}

/** I filtri che il giocatore muove nel browser */
export interface SpellBrowserFilters {
    rankFilter: number | 'all';
    /** 'mine' (la tradizione della voce), 'all' o una tradizione */
    traditionFilter: string;
    searchQuery: string;
    /** Lanciatore da libro in uno slot: lista completa invece del repertorio */
    showFullList: boolean;
}

/** I filtri di partenza del pannello */
export const DEFAULT_SPELL_BROWSER_FILTERS: SpellBrowserFilters = { rankFilter: 'all', traditionFilter: 'mine', searchQuery: '', showFullList: false };

/** Cosa sta riempiendo il browser: uno slot preparato, con che rango massimo, e se serve un trucchetto con tiro per colpire */
export function getSpellBrowserState(query: SpellBrowserQuery) {
    const { character, activeSubTab, browserTarget, browserSlotRank, browserSlotIndex, browserSlotAlt, browserMiraculous } = query;
    // Prepared caster filling one slot from the browser
    const slotMode = browserSlotRank !== null && browserSlotIndex !== null && browserTarget === 'class'
        && activeSubTab !== 'rituals' && isPreparedCaster(character);
    // Highest spell rank the browser may offer: a Spell Combination partner must be 2+ ranks below the slot
    const altMode = slotMode && browserSlotAlt
        ? getSecondSpellMode(character, browserSlotRank, browserSlotIndex) : null;
    const maxRank = !slotMode ? null
        : altMode === 'combination' ? browserSlotRank - 2
        : browserMiraculous ? miraculousSpellRank(browserSlotRank) : browserSlotRank;
    // Bloodrager: at least one of the two cantrips must require a spell attack roll, so the last one is filtered to those
    const bloodragerCantripMustAttack = browserTarget === 'class' && activeSubTab === 'class' && !slotMode
        && !!getBloodragerCantripStatus(character)?.nextMustAttack;
    return { slotMode, altMode, maxRank, bloodragerCantripMustAttack };
}

// Cleric Dedication grants no other benefits of the deity, even on the first casting entry.
function deitySpellNamesFor(character: Character, browserTarget: 'class' | 'archetype'): Set<string> {
    if (browserTarget === 'archetype' || character.spellcasting?.archetypeCasting) return new Set();
    const casting = getClassNameById(character.classId);
    if (casting === 'Sorcerer') return new Set(getBlessedBloodSpellNames(character)); // Blessed Blood: fino a 3 incantesimi della divinita'
    return new Set(casting === 'Cleric' ? getDeityClericSpellNames(character) : []);
}

/**
 * Gli incantesimi che il browser elenca (il pannello ne disegna solo i primi, per prestazioni).
 * `state`: lo stato già calcolato per la stessa `query` (il pannello lo ha; chi non lo passa lo fa calcolare qui).
 */
export function getOfferedSpells(
    allSpells: LoadedSpell[],
    query: SpellBrowserQuery,
    filters: SpellBrowserFilters = DEFAULT_SPELL_BROWSER_FILTERS,
    state: ReturnType<typeof getSpellBrowserState> = getSpellBrowserState(query),
): LoadedSpell[] {
    const { character, activeSubTab, browserTarget, browserArchetypeSlug, browserSlotRank, browserSlotIndex } = query;
    const { rankFilter, traditionFilter, searchQuery, showFullList } = filters;
    const { slotMode, altMode, maxRank, bloodragerCantripMustAttack } = state;
    let spells = allSpells;

    // Filter by rank
    if (rankFilter !== 'all') {
        spells = spells.filter(s => s.rank === rankFilter);
    }

    // Prepared slot mode: never above the slot rank; book casters only see their repertoire unless the full list is on
    if (slotMode && browserSlotRank !== null && browserSlotIndex !== null) {
        spells = spells.filter(s => s.rank >= 1 && s.rank <= maxRank!);
        if (query.browserSlotAlt) {
            const slot = character.spellcasting?.preparedSlots?.[browserSlotRank]?.[browserSlotIndex];
            if (!altMode || !slot?.spellId || slot.expended) return [];
            if (altMode === 'combination') spells = spells.filter(combinationPartner(slot.spellId, browserSlotRank));
        }
        if (query.browserMiraculous) spells = spells.filter(miraculousSpellFilter(character, browserSlotRank, browserSlotIndex, getDeityClericSpellNames));
        if (getPreparationSource(character) === 'book' && !showFullList) {
            spells = spells.filter(s => isSpellInPreparationBook(character, s));
        }
    }

    // Wizard: the last free slot of a rank is the curriculum slot (only curriculum spells)
    if (slotMode && !altMode && browserSlotRank !== null && browserSlotIndex !== null && mustPrepareCurriculumSpell(character, browserSlotRank, browserSlotIndex)) {
        spells = spells.filter(s => isCurriculumSpell(character, s.id));
    }

    // Filter for rituals only when on rituals tab (before tradition filter)
    if (activeSubTab === 'rituals') {
        // Show all rituals except unique ones (matching AON reference)
        spells = spells.filter(s => s.isRitual === true && s.rarity !== 'unique');
    } else {
        spells = spells.filter(repertoireFilter(character, browserTarget, browserArchetypeSlug));
        // Filter by tradition (default to character's tradition) - skip for rituals
        const entry = browserTarget === 'archetype' ? findArchetypeEntry(character, browserArchetypeSlug) : undefined;
        const tradToFilter = traditionFilter === 'all'
            ? undefined
            : traditionFilter === 'mine' ? (browserTarget === 'archetype' ? entry?.tradition : character.spellcasting?.tradition) : traditionFilter;
        if (tradToFilter) {
            const ownList = traditionFilter === 'mine';
            const deitySpellNames = deitySpellNamesFor(character, browserTarget);
            const sacred = new Set(getSacredListSpellIds(character)); // Sacred Spells: nella propria lista qualunque sia la tradizione
            const bonded = bondedSpellIds(character, entry);
            spells = spells.filter(s => s.traditions.includes(tradToFilter) || (ownList && (deitySpellNames.has(s.name) || sacred.has(s.id) || bonded.has(s.id))));
        }
    }

    if (bloodragerCantripMustAttack) spells = spells.filter(s => s.rank !== 0 || spellRequiresAttackRoll(s));

    // Filter by search
    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        spells = spells.filter(s =>
            s.name.toLowerCase().includes(q) ||
            (s.nameIt || '').toLowerCase().includes(q) ||
            matchesRemasterAlias('spells', s.name, q) ||
            s.traits.some(t => t.toLowerCase().includes(q))
        );
    }

    return spells;
}

/** Posti del repertorio di un rango: il limite degli incantesimi noti, o il numero di slot dove il limite non c'è */
export function getRankSpellLimit(character: Character, rank: number, knownLimits: { [rank: number]: number }): number {
    return knownLimits[rank] || character.spellcasting?.spellSlots[rank]?.max || 0;
}

/**
 * Caselle vuote del gruppo di un rango: il limite meno i noti del rango e meno le versioni potenziate che occupano un posto del
 * repertorio (per un preparato tutte le voci aggiunte; senza blocco incantesimi si conta come un preparato).
 */
export function getEmptySpellCount(
    character: Character,
    rank: number,
    limit: number,
    knownCount: number,
    extraSpells: ReadonlyArray<{ id: string }> = [],
): number {
    const spellcasting = character.spellcasting;
    const repertoireExtras = extraSpells.filter(s => !spellcasting || spellcasting.spellcastingType === 'prepared'
        || spellcasting.heightenedSpells?.some(h => h.spellId === s.id && h.heightenedLevel === rank)).length;
    return Math.max(0, limit - knownCount - repertoireExtras);
}
