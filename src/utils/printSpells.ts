/**
 * Dati degli incantesimi per la stampa dedicata (L2b, route /sheet/:id/print): per ogni fonte di incantesimi (classe, dediche,
 * apparizioni) tradizione, tipo, attacco e CD, trucchetti, slot per rango con gli incantesimi, focus con punti, innati,
 * oggetti che concedono incantesimi, rituali.
 *
 * Nessuna formula propria: tutto arriva dalle stesse funzioni pure che usa il pannello (spellStats, spellPanelStats,
 * spellListData, preparedSlots, spellHeightening), quindi la stampa mostra gli stessi valori della tab Incantesimi.
 * Il modulo non traduce: i nomi sono quelli dei `LoadedSpell` (`name`/`nameIt`), l'interfaccia li localizza.
 */

import type { ArchetypeSpellcastingEntry, Character, FocusPool, Proficiency, RestrictedSlot } from '../types/character';
import type { AbilityName } from '../types/character';
import { getSpells, getSpellById, type LoadedSpell } from '../data/pf2e-loader';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { getSpellcastingStats, type SpellcastingStats } from './spellStats';
import { getFocusStatsGroups, getInnateOwnStripRows, getInnateStripRows, getItemRowStats, showsItemCasterStats, type InnateStripRow, type ItemRowStats } from './spellPanelStats';
import { innateStatsMatchHeader } from './innateSpellStats';
import { getStaffViews } from './staves';
import { getContentNameIt } from '../data/translations';
import { isSignatureSpell } from './spellHeightening';
import { hasUltimatePolymath } from './ultimatePolymath';
import { mainSpellRepertoire } from './mainSpellRepertoire';
import { isReanimatorArchetypeSignature } from './reanimatorFeats';
import { getSecondSpellMode } from './wizardBond';
import { getVisiblePreparedSlots, isPreparedCaster } from './preparedSlots';
import { dirgeCantrips, repertoireView } from './spellListData';
import type { SpellTradition } from './spellSources';
import { secondaryClassView } from './secondaryClassView';
import { getClassNameById } from '../data/classMetadata';
import {
    buildSpellSlugIndex, resolveSpellSlug, getValidKnownSpellIds, getSpellsKnownLimits, getCantripsKnownLimit,
    getFocusSpellList, splitFocusSpells, getRitualList, getInnateSpellList, getInnateUsesDisplay, getItemSpellList, getItemUsesDisplay,
    getArchetypeEntries, getArchetypeEntryView, type InnateSpellRow, type ItemSpellRow,
} from './spellListData';
import { needsInnateSourceName } from './innateSourceLabel';
import type { InnateSpell } from '../types/character';

export interface PrintSpellRef {
    spell: LoadedSpell;
    /** Rango a cui l'incantesimo compare (rango dello slot per i potenziati, altrimenti il suo). */
    rank: number;
    /** Rango proprio dell'incantesimo. */
    baseRank: number;
    heightened: boolean;
    /** Incantesimo firma (spontanei di classe). */
    signature?: boolean;
}

export interface PrintPreparedSlot {
    index: number;
    expended: boolean;
    /** Possibilità Miracolosa: lo slot tiene potenziale divino, l'incantesimo si sceglie al lancio. */
    miraculous: boolean;
    spell?: PrintSpellRef;
    /** Secondo incantesimo dello slot (Mago: Split Slot / Spell Combination). */
    altSpell?: PrintSpellRef;
    combined?: boolean;
}

export interface PrintRankBlock {
    rank: number;
    slotsMax: number;
    slotsUsed: number;
    slotsAvailable: number;
    /** Incantesimi sotto questo rango (spontanei, voci di dedica): noti a quel rango più i potenziati. Vuoto per i preparati. */
    spells: PrintSpellRef[];
    /** Un elemento per slot (solo incantatori preparati di classe). */
    preparedSlots?: PrintPreparedSlot[];
    /** Limite di incantesimi noti a questo rango (repertorio degli spontanei di classe). */
    knownLimit?: number;
    /** Posti del repertorio occupati a questo rango (con `knownLimit`): le potenziate in automatico dei distintivi sono in `spells` ma non contano. */
    knownCount?: number;
}

export interface PrintCastingEntry {
    /** 'class', 'secondary-class' oppure lo slug della dedica/apparizione. */
    id: string;
    /** `secondaryClass`: la seconda classe della Classe Doppia (blocco suo, numeri suoi: secondaryClassView). */
    kind: 'class' | 'secondaryClass' | 'archetype' | 'apparition';
    /** Nome inglese dell'archetipo (voci di dedica) o `archetypeCasting` del blocco di classe. */
    archetype?: string;
    /** Classe Doppia con due classi incantatrici: nome inglese della classe di ciascuna voce di classe (le distingue sulla carta). */
    className?: string;
    tradition: SpellTradition;
    spellcastingType: 'prepared' | 'spontaneous';
    keyAbility: AbilityName;
    proficiency: Proficiency;
    stats: SpellcastingStats;
    /** La fonte rende distintivo l'intero repertorio, a prescindere dalle singole scelte. */
    allSignature?: boolean;
    cantrips: { limit: number; spells: PrintSpellRef[]; automatic?: PrintSpellRef[]; book?: { limit: number; spells: PrintSpellRef[] } };
    ranks: PrintRankBlock[];
    /** Slot ristretti (Fonte Divina...), solo per la voce di classe. */
    restrictedSlots: RestrictedSlot[];
}

export interface PrintFocusGroup {
    key: string;
    tradition?: SpellTradition;
    stats: SpellcastingStats;
    spells: LoadedSpell[];
}

export interface PrintFocusData {
    pool?: FocusPool;
    groups: PrintFocusGroup[];
    cantrips: LoadedSpell[];
    spells: LoadedSpell[];
}

export interface PrintInnateRow {
    spell: LoadedSpell;
    /** Rango fisso se la fonte lo indica (Final Union...), altrimenti il rango dell'incantesimo. */
    rank: number;
    heightenedRank?: number;
    uses: number;
    maxUses: number;
    displayUses: number;
    displayMax: number;
    isUnlimited: boolean;
    isConstant: boolean;
    source: string;
    tradition?: SpellTradition;
    keyAbility?: AbilityName;
    itemGrantKey?: string;
    /** La stampa scrive la fonte quando la scrive la scheda (needsInnateSourceName); `shared` = l'uso è in comune con altre righe. */
    namedSource?: { source: string; sourceKey?: string; sourceType: InnateSpell['sourceType']; shared: boolean };
    /** Ranghi scelti a ogni lancio: la stampa li elenca nella nota. */
    castRanks?: number[];
    /** Chiavi i18n di costo e condizione del lancio (Punto Mitico, dopo un critico): scritte nella nota. */
    noteKeys?: string[];
    /** Frequenza dell'oggetto personalizzato che la concede: la stampa scrive il periodo se non è al giorno */
    frequency?: string;
}

export interface PrintInnateOwnStrip {
    tradition: SpellTradition;
    /** Testo di fonte dell'innato (es. "Esoterica ..."): l'interfaccia lo localizza. */
    source: string;
    stats: SpellcastingStats;
    /** Competenza mitica (Avenging Runelord) */
    mythic?: boolean;
}

export interface PrintInnateData {
    rows: PrintInnateRow[];
    /** Righe di intestazione (Carisma o caratteristica di default): vuote se per l'innato valgono i numeri del blocco. */
    strips: InnateStripRow[];
    /** Una riga per tradizione con una caratteristica diversa da Carisma (Esoterica: Int). */
    ownStrips: PrintInnateOwnStrip[];
    /** Numeri del blocco, mostrati al posto delle righe quando il PG non incanta di classe e i numeri innati coincidono col blocco. */
    headerStats?: SpellcastingStats;
}

export interface PrintItemSpellRow {
    spell: LoadedSpell;
    rank?: number;
    itemName: string;
    itemNameIt?: string;
    castsLeft?: number;
    maxCasts?: number;
    /** Senza massimo (o >= 999): la stampa scrive ∞ invece di `usi/massimo`. */
    isUnlimited: boolean;
    /** Usi rimasti come li mostra il pannello (999 se non tracciati). */
    left: number;
    frequency?: string;
    /** Le caselle sono ranghi di incantesimo, non lanci (Anello della Deviazione degli Incantesimi) */
    rankPool?: boolean;
    /** Numeri stampati dall'oggetto (Gate Attenuator, Cappello del Trovatore), come sulla riga della scheda */
    printedStats?: ItemRowStats;
}

/** Un bastone (GM Core, «Staves») come lo mostra il gruppo «Bastoni» del pannello: cariche e una riga per incantesimo e rango */
export interface PrintStaff {
    name: string;
    nameIt?: string;
    /** `null`: non preparato e senza cariche di un altro */
    charges: { left: number; max: number } | null;
    rows: { spell: LoadedSpell; rank: number; cost: number }[];
}

export interface SpellPrintData {
    /** Voci con slot: classe (se incanta) e dediche/apparizioni. */
    entries: PrintCastingEntry[];
    focus: PrintFocusData;
    innate: PrintInnateData;
    itemSpells: PrintItemSpellRow[];
    staves: PrintStaff[];
    /** Attacco / CD dell'incantatore per le righe degli oggetti senza numeri propri, quando la scheda li scrive nella sezione */
    itemStats?: SpellcastingStats;
    rituals: LoadedSpell[];
    /** Almeno una sezione ha contenuto (se false la stampa può omettere la pagina). */
    hasContent: boolean;
}

function ref(spell: LoadedSpell, rank: number, extra: Partial<PrintSpellRef> = {}): PrintSpellRef {
    const baseRank = (spell as LoadedSpell & { baseRank?: number }).baseRank ?? spell.rank;
    return { spell, rank, baseRank, heightened: baseRank < rank, ...extra };
}

function classEntry(character: Character, allSpells: readonly LoadedSpell[], resolve: (slug: string) => LoadedSpell | undefined): PrintCastingEntry | undefined {
    const sc = character.spellcasting;
    if (!sc) return undefined;
    const stats = getSpellcastingStats(character);
    const validKnown = getValidKnownSpellIds(character, allSpells);
    const knownLimits = getSpellsKnownLimits(character, allSpells);
    const repertoire = repertoireView(character, validKnown, knownLimits);
    const { byRank, extraAtRank, placesAt } = mainSpellRepertoire(repertoire, validKnown, resolve);
    const prepared = isPreparedCaster(character);
    const dirge = dirgeCantrips(character);
    // Stessa regola della riga del pannello (SpellRow): firma di base, Faceless Trickster, Arcane Evolution, Esoteric Polymath.
    const signature = (id: string) => isSignatureSpell(character, id);
    const slotRanks = Object.keys(sc.spellSlots || {}).map(Number).filter(r => r > 0).sort((a, b) => a - b);

    const ranks: PrintRankBlock[] = slotRanks.map(rank => {
        const slot = sc.spellSlots[rank];
        const block: PrintRankBlock = {
            rank,
            slotsMax: slot?.max ?? 0,
            slotsUsed: slot?.used ?? 0,
            slotsAvailable: slot ? slot.max - slot.used : 0,
            spells: [],
        };
        if (prepared) {
            block.preparedSlots = getVisiblePreparedSlots(character, rank).map((sl, index) => {
                const base = sl.spellId ? resolve(sl.spellId) : undefined;
                // Il secondo incantesimo esiste solo dove il pannello lo offre (Mago con Split Slot / Spell Combination valido)
                const alt = sl.altSpellId && getSecondSpellMode(character, rank, index) ? resolve(sl.altSpellId) : undefined;
                return {
                    index,
                    expended: !!sl.expended,
                    miraculous: !!sl.miraculous,
                    spell: base ? ref(base, rank) : undefined,
                    altSpell: alt ? ref(alt, rank) : undefined,
                    combined: alt ? sl.combined : undefined,
                };
            });
        } else {
            block.knownLimit = knownLimits[rank] || slot?.max || 0;
            const knownHere = (byRank[rank] || []).map(s => ref(s, rank, { signature: signature(s.id) }));
            const heightenedHere = extraAtRank(rank).map(s => ref(s, rank, { signature: signature(s.id) }));
            block.spells = [...knownHere, ...heightenedHere];
            // come il pannello (SpellsPanel, renderSpellLevelGroup): un potenziato occupa un posto solo se imparato a quel rango
            block.knownCount = placesAt(rank);
        }
        return block;
    });

    return {
        id: 'class',
        kind: 'class',
        allSignature: sc.spellcastingType === 'spontaneous' && hasUltimatePolymath(character),
        archetype: sc.archetypeCasting,
        tradition: sc.tradition,
        spellcastingType: sc.spellcastingType,
        keyAbility: stats.keyAbility,
        proficiency: stats.proficiency,
        stats,
        cantrips: dirge ? {
            limit: dirge.limit, spells: dirge.prepared.map(s => ref(s, 0)),
            automatic: dirge.automatic.map(s => ref(s, 0)),
            book: { limit: dirge.bookLimit, spells: dirge.known.map(s => ref(s, 0)) },
        } : { limit: getCantripsKnownLimit(character), spells: (byRank[0] || []).map(s => ref(s, 0)) },
        ranks,
        restrictedSlots: sc.restrictedSlots ?? [],
    };
}

function archetypeEntryData(character: Character, entry: ArchetypeSpellcastingEntry, isApparition: boolean): PrintCastingEntry {
    const stats = getSpellcastingStats(character, { kind: 'archetype', entry });
    const view = getArchetypeEntryView(entry, getSpellById, id => isReanimatorArchetypeSignature(character, entry, id), character);
    return {
        id: entry.archetypeSlug,
        kind: isApparition ? 'apparition' : 'archetype',
        allSignature: entry.signature,
        archetype: entry.archetype,
        tradition: entry.tradition,
        spellcastingType: entry.spellcastingType,
        keyAbility: entry.keyAbility,
        proficiency: stats.proficiency, // the rank the numbers use (the one base statistic can be above the stored entry rank)
        stats,
        cantrips: { limit: view.dirge?.limit ?? entry.cantrips, spells: view.cantrips.map(s => ref(s, 0)),
            ...(view.dirge && { book: { limit: view.dirge.bookLimit, spells: view.dirge.known.map(s => ref(s, 0)) } }) },
        ranks: view.ranks.map(rank => {
            const slot = entry.spellSlots[rank];
            return {
                rank,
                slotsMax: slot.max,
                slotsUsed: slot.used,
                slotsAvailable: slot.max - slot.used,
                spells: view.spellsAtRank(rank).map(s => ref(s, rank,
                    view.bardSignature(s.id) ? { signature: true } : {})),
            };
        }),
        restrictedSlots: [],
    };
}

function innateRow(row: InnateSpellRow, rows: readonly InnateSpellRow[]): PrintInnateRow {
    const { isUnlimited, displayUses, displayMax } = getInnateUsesDisplay(row);
    return {
        ...(needsInnateSourceName(row, rows) ? { namedSource: { source: row.source, sourceKey: row.sourceKey, sourceType: row.sourceType, shared: !!row.usesGroup } } : {}),
        ...(row.castRanks ? { castRanks: row.castRanks } : {}),
        ...(row.castCost || row.conditionKey ? { noteKeys: [...(row.castCost ? ['spells.innate.mythicCost'] : []), ...(row.conditionKey ? [row.conditionKey] : [])] } : {}),
        spell: row.spell,
        rank: row.heightenedRank ?? row.spell.rank,
        heightenedRank: row.heightenedRank,
        uses: row.uses,
        maxUses: row.maxUses,
        displayUses,
        displayMax,
        isUnlimited,
        isConstant: row.itemFrequency === 'constant',
        source: row.source,
        tradition: row.tradition,
        keyAbility: row.keyAbility,
        itemGrantKey: row.itemGrantKey,
        ...(row.itemFrequency || row.period ? { frequency: row.itemFrequency ?? (row.period === 'week' && row.maxUses === 2 ? 'twice-per-week' : row.period) } : {}),
    };
}

function itemRow(row: ItemSpellRow): PrintItemSpellRow {
    return {
        spell: row.spell,
        rank: row.rank,
        itemName: row.itemName,
        itemNameIt: row.itemNameIt,
        castsLeft: row.castsLeft,
        maxCasts: row.maxCasts,
        ...getItemUsesDisplay(row),
        frequency: row.frequency,
        ...(row.rankPool ? { rankPool: true } : {}),
    };
}

/** Per la pagina degli incantesimi della stampa: `null` se il PG non ha nessuna sezione di incantesimi (pagina omessa). */
export function getSpellPrintDataOrNull(character: Character, allSpells: readonly LoadedSpell[] = getSpells()): SpellPrintData | null {
    const data = getSpellPrintData(character, allSpells);
    return data.hasContent ? data : null;
}

export function getSpellPrintData(character: Character, allSpells: readonly LoadedSpell[] = getSpells()): SpellPrintData {
    const index = buildSpellSlugIndex(allSpells);
    const resolve = (slug: string) => resolveSpellSlug(index, slug);
    const sc = character.spellcasting;
    const hasClassSpellcasting = !!sc?.archetypeCasting || (character.classId ? isSpellcasterClass(character.classId) : false);

    const entries: PrintCastingEntry[] = [];
    const firstEntry = hasClassSpellcasting ? classEntry(character, allSpells, resolve) : undefined;
    // Classe Doppia: la seconda classe incantatrice ha la sua voce, calcolata sulla proiezione come la sotto-linguetta del pannello
    const secondView = secondaryClassView(character);
    const secondEntry = secondView ? classEntry(secondView, allSpells, resolve) : undefined;
    const nameOf = (c: Character) => (c.classId ? getClassNameById(c.classId) : undefined);
    if (firstEntry) entries.push(secondEntry ? { ...firstEntry, className: nameOf(character) } : firstEntry);
    if (secondEntry && secondView) entries.push({ ...secondEntry, id: 'secondary-class', kind: 'secondaryClass', className: nameOf(secondView) });
    for (const e of getArchetypeEntries(sc)) entries.push(archetypeEntryData(character, e, e === sc?.apparitionEntry));

    const focusSpells = getFocusSpellList(character, resolve);
    const split = splitFocusSpells(focusSpells);
    const focus: PrintFocusData = {
        pool: sc?.focusPool,
        groups: getFocusStatsGroups(character, focusSpells.map(s => s.id)).map(g => ({
            key: g.key,
            tradition: g.tradition,
            stats: g.stats,
            spells: g.spellIds.map(id => focusSpells.find(s => s.id === id)).filter((s): s is LoadedSpell => !!s),
        })),
        cantrips: split.cantrips,
        spells: split.spells,
    };

    const innateRows = getInnateSpellList(character, resolve);
    const showInnateStrip = innateRows.length > 0 && (hasClassSpellcasting || !innateStatsMatchHeader(character, innateRows));
    const ownStrips: PrintInnateOwnStrip[] = getInnateOwnStripRows(character, innateRows)
        .map(({ tradition, row, mythic, stats }) => ({ tradition, source: row.source, stats, ...(mythic ? { mythic } : {}) }));
    const innate: PrintInnateData = {
        rows: innateRows.map(row => innateRow(row, innateRows)),
        strips: showInnateStrip ? getInnateStripRows(character, innateRows) : [],
        ownStrips, // come il pannello: sempre, anche senza intestazione innata
        headerStats: !showInnateStrip && !hasClassSpellcasting ? getSpellcastingStats(character) : undefined,
    };

    const itemRows = getItemSpellList(character, resolve, innateRows);
    const itemSpells = itemRows.map(r => {
        const printedStats = getItemRowStats(character, r.itemId, r.spell.id);
        return { ...itemRow(r), ...(printedStats ? { printedStats } : {}) };
    });
    // on paper the header numbers of a non-caster are printed only inside the innate section: with no innate rows the item section writes them
    const itemStats = showsItemCasterStats(character, itemRows, !showInnateStrip && !hasClassSpellcasting && innateRows.length > 0) ? getSpellcastingStats(character) : undefined;
    const rituals = getRitualList(character, resolve);
    // FA5: i bastoni come nel gruppo «Bastoni» degli Innati (getStaffViews, la stessa fonte), con le cariche del momento
    const staves: PrintStaff[] = getStaffViews(character, name => getContentNameIt('equipment', name)).map(v => ({
        name: v.name,
        ...(v.nameIt ? { nameIt: v.nameIt } : {}),
        charges: v.prepared || v.external > 0 ? { left: v.left, max: v.max } : null,
        rows: v.rows.map(r => ({ spell: r.spell, rank: r.rank, cost: r.cost })),
    }));

    return {
        entries,
        focus,
        innate,
        itemSpells,
        staves,
        ...(itemStats ? { itemStats } : {}),
        rituals,
        hasContent: entries.length > 0 || focusSpells.length > 0 || innateRows.length > 0 || itemSpells.length > 0 || staves.length > 0 || rituals.length > 0,
    };
}
