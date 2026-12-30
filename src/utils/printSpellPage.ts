// Pagina 4 della scheda stampabile (/sheet/:id/print): incantesimi. Nessun dato proprio: parte da `getSpellPrintDataOrNull`
// (printSpells.ts, gli stessi numeri e liste del pannello Incantesimi) e lo trasforma in una sequenza di righe a altezza fissa
// (voce di incantesimi, trucchetti, ranghi con le caselle degli slot, focus, innati, oggetti, rituali) che si distribuisce su
// due colonne per facciata. Prima di aggiungere facciate si rinuncia allo spazio facoltativo per scrivere a penna.
//
// Le altezze (mm) sono quelle di `print-sheet.css` (classi `ps-sp-*`): se cambiano vanno cambiate in entrambi i posti e si
// rilancia `PRINT_MODE=route node scripts/qa/print-pdf.mjs` col PG di prova a molti incantesimi.
import type { Character } from '../types';
import type { AbilityName, Proficiency } from '../types/character';
import type { LoadedSpell } from '../data/pf2e-loader';
import { classTranslations } from '../data/translations';
import { localizeArchetypeName } from './archetypeDedication';
import { getFrequencyText } from '../data/innateSpellSources';
import { getSpellActionCost } from '../components/desktop/spellActionIcon';
import { localizeCastTime } from './spellText';
import type { SpellTradition } from './spellSources';
import type { SpellcastingStats } from './spellStats';
import { makePrintTranslator } from './printSheet';
import type { PrintLanguage } from './printSheet';
import { getAutoHeightenRank } from './spellHeightening';
import { getSpellPrintDataOrNull } from './printSpells';
import { isFocusCantrip } from './spellListData';
import { restrictedSlotAllowedLabels } from './restrictedSpellLabel';
import { getInnateSourceName } from './innateSourceLabel';
import type { PrintCastingEntry, PrintPreparedSlot, PrintSpellRef, SpellPrintData } from './printSpells';

export type SpellCostKey = '1' | '2' | '3';

export type SpellUsage =
    | { mode: 'unlimited' }
    | { mode: 'constant' }
    /** `left` usi rimasti su `max`: la stampa disegna le caselle già spese piene */
    /** `period`: scritto accanto alle caselle quando gli usi non sono al giorno («1/ora») */
    | { mode: 'counted'; left: number; max: number; period?: string };

/** Il periodo di un incantesimo di un oggetto che non è al giorno, con la scritta compatta degli innati */
function periodOf(frequency: string | undefined, language: PrintLanguage, rankPool?: boolean): { period?: string } {
    // Ring of Spell Turning: the boxes are spell ranks, not casts
    if (rankPool) return { period: language === 'it' ? 'gradi/giorno' : 'ranks/day' };
    if (frequency === '10min') return { period: '1/10 min' };
    if (frequency === '30min') return { period: '1/30 min' };
    if (frequency === 'minute') return { period: '1/min' };
    if (frequency === 'round') return { period: '1/round' };
    if (frequency === 'once') return { period: language === 'it' ? 'una volta sola' : 'once only' };
    if (frequency === 'recharge') return { period: language === 'it' ? 'ricarica' : 'recharge' };
    const known = frequency === 'week' ? 'once-per-week' : frequency === 'hour' ? 'once-per-hour' : frequency;
    return known === 'once-per-week' || known === 'twice-per-week' || known === 'once-per-hour' ? { period: getFrequencyText(known, language) } : {};
}

export type SpellPageLine =
    | { kind: 'all-signature' }
    | { kind: 'entry'; entryKind: PrintCastingEntry['kind']; archetype?: string; className?: string; tradition: SpellTradition; spellcastingType: 'prepared' | 'spontaneous'; keyAbility: AbilityName; proficiency: Proficiency; attack: number; dc: number }
    | { kind: 'heading'; id: 'cantrips' | 'focus' | 'innate' | 'items' | 'rituals'; count?: string; points?: { max: number; spent: number } }
    /** Attacco e CD di una fonte (focus, innati) */
    | { kind: 'stats'; tradition?: SpellTradition; keyAbility: AbilityName; proficiency: Proficiency | 'mythic'; attack: number; dc: number }
    /** Numeri stampati da un oggetto per il suo incantesimo (Gate Attenuator, Cappello del Trovatore) */
    | { kind: 'item-stats'; item: string; attack?: number; dc: number }
    /** Nome di un oggetto troppo lungo per la nota accanto all'incantesimo (30 mm), su una riga sua; per gli oggetti SENZA numeri propri (FL-8) */
    | { kind: 'item-name'; item: string }
    | { kind: 'rank'; rank: number; boxes?: { max: number; spent: number }; known?: string }
    | { kind: 'restricted'; source: string; rank: number; max: number; spent: number; allowed: string[] }
    | {
        kind: 'spell';
        name: string;
        /** Secondo incantesimo dello slot (Mago) */
        altName?: string;
        combined?: boolean;
        castCost?: SpellCostKey;
        castText?: string;
        /** Rango da scrivere accanto al nome (focus, innati, rituali, oggetti) */
        rank?: number;
        /** Incantesimo potenziato: rango proprio dell'incantesimo (si scrive «↑R1») */
        heightenedFrom?: number;
        signature?: boolean;
        /** Slot preparato: casella (piena se esaurito); assente per le liste dei spontanei, focus, innati */
        slotBox?: { spent: boolean };
        /** Slot senza incantesimo: riga da compilare a penna */
        empty?: boolean;
        miraculous?: boolean;
        usage?: SpellUsage;
        /** Testo corto a destra del nome (oggetto, costo del rito) */
        note?: string;
    }
    | { kind: 'blank' };

/** Colonna: 296 mm di pagina - 16 di padding - 10 di intestazione = 270 mm; 2 mm di margine di sicurezza. */
export const SPELL_COL_MM = 268;

/** Altezza (mm) di ogni tipo di riga: stessi valori delle classi `ps-sp-*` del CSS. */
const LINE_MM = { entry: 9, 'all-signature': 3.6, heading: 5.4, stats: 3.6, 'item-stats': 3.6, 'item-name': 3.6, rank: 4.4, restricted: 4.4, spell: 3.5, blank: 3.5 } as const;
export const spellLineMm = (line: SpellPageLine): number => LINE_MM[line.kind];

/** Righe che non possono restare sole in fondo a una colonna (introducono quelle dopo). */
const INTRO_KINDS = new Set<SpellPageLine['kind']>(['entry', 'all-signature', 'heading', 'stats', 'item-stats', 'item-name', 'rank']);

/** `.ps-sp-note` è larga 30 mm a 6 pt corsivo (circa 30 caratteri: «Bacchetta Magica (Incantesimo di 1° Rango)» ne ha 42 e usciva troncata); oltre questa lunghezza il nome sta su una riga sua. */
const ITEM_NOTE_MAX_CHARS = 24;

/** Righe vuote da scrivere a penna al massimo per elenco (repertorio, trucchetti). */
const MAX_BLANKS = 6;

const spellName = (spell: LoadedSpell, language: PrintLanguage) => (language === 'it' && spell.nameIt ? spell.nameIt : spell.name);

function castOf(spell: LoadedSpell, language: PrintLanguage): Pick<Extract<SpellPageLine, { kind: 'spell' }>, 'castCost' | 'castText'> {
    const cost = getSpellActionCost(spell.castTime);
    if (cost === '1' || cost === '2' || cost === '3') return { castCost: cost };
    // libera e reazione si scrivono a parole (come le azioni della pagina 3), i tempi lunghi con il testo localizzato
    if (cost) return { castText: makePrintTranslator(language)(`print.cost.${cost}`) };
    const text = localizeCastTime(spell.castTime, language);
    return text ? { castText: text } : {};
}

function line(spell: LoadedSpell, language: PrintLanguage, extra: Partial<Extract<SpellPageLine, { kind: 'spell' }>> = {}): SpellPageLine {
    return { kind: 'spell', name: spellName(spell, language), ...castOf(spell, language), ...extra };
}

function refLine(r: PrintSpellRef, language: PrintLanguage, extra: Partial<Extract<SpellPageLine, { kind: 'spell' }>> = {}): SpellPageLine {
    return line(r.spell, language, {
        ...(r.heightened ? { heightenedFrom: r.baseRank } : {}),
        ...(r.signature ? { signature: true } : {}),
        ...extra,
    });
}

function slotLine(slot: PrintPreparedSlot, language: PrintLanguage): SpellPageLine {
    const box = { spent: slot.expended };
    if (slot.miraculous && !slot.spell) return { kind: 'spell', name: '', miraculous: true, slotBox: box };
    if (!slot.spell) return { kind: 'spell', name: '', empty: true, slotBox: box };
    return refLine(slot.spell, language, {
        slotBox: box,
        ...(slot.altSpell ? { altName: spellName(slot.altSpell.spell, language), combined: !!slot.combined } : {}),
    });
}

const statsLine = (stats: SpellcastingStats, tradition?: SpellTradition, mythic?: boolean): SpellPageLine =>
    ({ kind: 'stats', ...(tradition ? { tradition } : {}), keyAbility: stats.keyAbility, proficiency: mythic ? 'mythic' : stats.proficiency, attack: stats.spellAttack, dc: stats.spellDC });

function entryLines(e: PrintCastingEntry, language: PrintLanguage, compact: boolean): SpellPageLine[] {
    const localClass = (name: string) => (language === 'it' ? (classTranslations[name]?.nameIt ?? name) : name);
    const archetype = e.kind === 'archetype' && e.archetype
        ? (language === 'it' ? classTranslations[e.archetype]?.nameIt
            ?? localizeArchetypeName(e.archetype.toLowerCase(), feat => feat.nameIt || feat.name, language) : e.archetype)
        : undefined;
    const out: SpellPageLine[] = [{
        kind: 'entry', entryKind: e.kind, ...(archetype ? { archetype } : {}),
        ...(e.className ? { className: localClass(e.className) } : {}), tradition: e.tradition, spellcastingType: e.spellcastingType,
        keyAbility: e.keyAbility, proficiency: e.proficiency, attack: e.stats.spellAttack, dc: e.stats.spellDC,
    }];
    const blanksFor = (known: number, limit: number): SpellPageLine[] =>
        Array.from({ length: Math.max(0, Math.min(MAX_BLANKS, limit - known)) }, () => ({ kind: 'blank' as const }));

    // I gradi sono in ordine crescente. La prima occorrenza è il grado minimo disponibile
    // anche per chi ha imparato l'incantesimo più in alto. Ogni fonte ha il suo repertorio.
    const printed = compact && e.allSignature && e.ranks.some(rb => rb.spells.length) ? new Set<string>() : undefined;
    if (printed) out.push({ kind: 'all-signature' });
    if (e.cantrips.spells.length > 0 || e.cantrips.limit > 0) {
        const book = e.cantrips.book;
        const t = makePrintTranslator(language);
        if (book) {
            const total = book.limit ? `${book.spells.length}/${book.limit}` : String(book.spells.length);
            out.push({ kind: 'heading', id: 'cantrips', count: `${t('stats.knownSpells')} ${total}` });
            for (const r of book.spells) out.push(refLine(r, language));
        }
        const count = e.cantrips.limit > 0 ? `${e.cantrips.spells.length}/${e.cantrips.limit}` : String(e.cantrips.spells.length);
        out.push({ kind: 'heading', id: 'cantrips', count: book ? `${t('spells.preparedCantrips')} ${count}` : count });
        for (const r of e.cantrips.spells) out.push(refLine(r, language));
        for (const r of e.cantrips.automatic ?? []) out.push(refLine(r, language));
        out.push(...blanksFor(e.cantrips.spells.length, e.cantrips.limit));
    }
    for (const rb of e.ranks) {
        const prepared = !!rb.preparedSlots;
        if (rb.slotsMax === 0 && rb.spells.length === 0) continue;
        const rows = printed && !prepared ? rb.spells.filter(r => {
            if (printed.has(r.spell.id)) return false;
            printed.add(r.spell.id);
            return true;
        }) : rb.spells;
        // A learned version still occupies a place when its name was printed at a lower rank.
        // Keep the compact fallback for inconsistent counts beyond the repertoire limit.
        const known = printed && rb.knownLimit && (rb.knownCount ?? 0) > rb.knownLimit
            ? rows.length : rb.knownCount ?? rows.length;
        out.push({
            kind: 'rank', rank: rb.rank,
            ...(!prepared ? { boxes: { max: rb.slotsMax, spent: rb.slotsUsed } } : {}),
            ...(rb.knownLimit ? { known: `${known}/${rb.knownLimit}` } : {}),
        });
        if (rb.preparedSlots) {
            for (const sl of rb.preparedSlots) out.push(slotLine(sl, language));
        } else {
            for (const r of rows) out.push(refLine(r, language));
            if (rb.knownLimit) out.push(...blanksFor(known, rb.knownLimit));
        }
    }
    for (const rs of e.restrictedSlots) {
        // gli ammessi (slug con chiave, o ID Foundry di incantesimi: Gifted Power, Spell Mastery) diventano l'etichetta nella lingua della stampa
        const translate = makePrintTranslator(language);
        out.push({ kind: 'restricted', source: rs.source, rank: rs.rank, max: rs.max, spent: rs.used, allowed: restrictedSlotAllowedLabels(rs, translate, language) });
    }
    return out;
}

function sectionLines(data: SpellPrintData, language: PrintLanguage, level?: number): SpellPageLine[] {
    const out: SpellPageLine[] = [];

    // Focus: punti (caselle spese piene) e, per gruppo di fonte, attacco/CD e incantesimi
    const focusGroups = data.focus.groups.filter(g => g.spells.length > 0);
    if (focusGroups.length > 0) {
        const pool = data.focus.pool;
        out.push({ kind: 'heading', id: 'focus', ...(pool ? { points: { max: pool.max, spent: Math.max(0, pool.max - pool.current) } } : {}) });
        for (const g of focusGroups) {
            out.push(statsLine(g.stats, focusGroups.length > 1 ? g.tradition : undefined));
            // un incantesimo di focalizzazione si potenzia da solo al rango di metà livello (arrotondato per eccesso), come sulla scheda viva
            for (const s of g.spells) out.push(line(s, language, isFocusCantrip(s) ? {} : { rank: s.fixedRank ?? (level !== undefined ? getAutoHeightenRank(level) : s.rank) }));
        }
    }

    // Innati: numeri della fonte (come il pannello) e righe con la frequenza
    if (data.innate.rows.length > 0) {
        out.push({ kind: 'heading', id: 'innate' });
        const multipleStrips = data.innate.strips.length > 1;
        for (const s of data.innate.strips) out.push(statsLine(s.stats, multipleStrips ? s.traditions[0] : undefined));
        for (const s of data.innate.ownStrips) out.push(statsLine(s.stats, s.tradition, s.mythic));
        if (data.innate.headerStats) out.push(statsLine(data.innate.headerStats));
        // La fonte accanto all'incantesimo (come sulla scheda); se è troppo lunga per la nota sta su una riga sua, e quelle righe
        // vanno in fondo, raccolte per fonte, perché sotto un titolo non finisca una riga di un'altra fonte
        const t = makePrintTranslator(language);
        const labelled = data.innate.rows.map(r => {
            const label = [
                r.namedSource && getInnateSourceName(r.namedSource, language),
                r.namedSource?.shared && t('spells.innate.sharedUse'),
                r.castRanks && `${t('spell.rank')} ${r.castRanks.join('/')}`,
                ...(r.noteKeys ?? []).map(key => t(key)),
            ].filter(Boolean).join(' · ');
            return { r, label, long: label.length > ITEM_NOTE_MAX_CHARS };
        }).sort((a, b) => (a.long && b.long ? a.label.localeCompare(b.label) : Number(a.long) - Number(b.long)));
        let headerOf: string | undefined;
        for (const { r, label, long } of labelled) {
            const usage: SpellUsage = r.isConstant ? { mode: 'constant' } : r.isUnlimited ? { mode: 'unlimited' } : { mode: 'counted', left: r.displayUses, max: r.displayMax, ...periodOf(r.frequency, language) };
            if (long && headerOf !== label) { out.push({ kind: 'item-name', item: label }); headerOf = label; }
            out.push(line(r.spell, language, { ...(r.rank > 0 ? { rank: r.rank } : {}), usage, ...(label && !long ? { note: label } : {}) }));
        }
    }

    // Incantesimi concessi da oggetti (bacchette, pergamene, oggetti investiti) e bastoni
    if (data.itemSpells.length > 0 || data.staves.length > 0) {
        out.push({ kind: 'heading', id: 'items' });
        if (data.itemStats) out.push(statsLine(data.itemStats));
        let nameLineOf: string | undefined;
        for (const r of data.itemSpells) {
            const usage: SpellUsage = r.frequency === 'constant' ? { mode: 'constant' } : r.isUnlimited ? { mode: 'unlimited' } : { mode: 'counted', left: r.castsLeft ?? r.left, max: r.maxCasts ?? 0, ...periodOf(r.frequency, language, r.rankPool) };
            const item = language === 'it' && r.itemNameIt ? r.itemNameIt : r.itemName;
            // a full line of its own above the spell: the note beside the name is cut at 30 mm, so a long item name never goes in it (FL-8)
            const longName = item.length > ITEM_NOTE_MAX_CHARS;
            if (r.printedStats) { out.push({ kind: 'item-stats', item, ...(r.printedStats.attack !== undefined ? { attack: r.printedStats.attack } : {}), dc: r.printedStats.dc }); nameLineOf = undefined; }
            // un bastone con tre incantesimi: il nome lungo si scrive una volta sola sopra la serie, non a ogni riga (3,6 mm l'una)
            else if (longName && nameLineOf !== item) { out.push({ kind: 'item-name', item }); nameLineOf = item; }
            else if (!longName) nameLineOf = undefined;
            out.push(line(r.spell, language, { ...(r.rank ? { rank: r.rank } : {}), usage, ...(longName ? {} : { note: item }) }));
        }
        // Bastoni (FA5): nome e cariche su una riga, poi una riga per incantesimo e rango con il costo in cariche (come il gruppo «Bastoni»)
        const t = makePrintTranslator(language);
        for (const s of data.staves) {
            const name = language === 'it' && s.nameIt ? s.nameIt : s.name;
            const charges = s.charges ? `${s.charges.left}/${s.charges.max}` : t('staff.notPrepared');
            out.push({ kind: 'item-name', item: `${name} · ${t('staff.charges')} ${charges}` });
            for (const r of s.rows) {
                const cost = r.rank === 0 ? t('staff.free') : `${r.cost} ${t(r.cost === 1 ? 'staff.chargeOne' : 'staff.chargeMany')}`;
                out.push(line(r.spell, language, { ...(r.rank > 0 ? { rank: r.rank } : {}), note: cost }));
            }
        }
    }

    // Rituali: rango e costo (il costo e' testo inglese grezzo senza traduzione: in italiano non si stampa)
    if (data.rituals.length > 0) {
        out.push({ kind: 'heading', id: 'rituals' });
        for (const s of data.rituals) out.push(line(s, language, { ...(s.rank > 0 ? { rank: s.rank } : {}), ...(language === 'en' && s.ritualInfo?.cost ? { note: s.ritualInfo.cost } : {}) }));
    }
    return out;
}

/** Tutte le righe della pagina, in ordine di lettura, con le righe vuote da scrivere (`blank`) dove il repertorio non è pieno. */
export function buildSpellPageLines(data: SpellPrintData, language: PrintLanguage, level?: number): SpellPageLine[] {
    const sections = sectionLines(data, language, level);
    const list = (compact: boolean) => [...data.entries.flatMap(e => entryLines(e, language, compact)), ...sections];
    const lines = list(false);
    // Anche le apparizioni hanno un repertorio tutto distintivo. Se l'elenco completo
    // entra già, conserviamo le stesse righe e la stessa divisione tra le colonne.
    if (data.entries.some(e => e.allSignature) && layoutSpellPage(lines).additionalPages.length) return list(true);
    return lines;
}

export interface SpellColumns {
    columns: [SpellPageLine[], SpellPageLine[]];
    /** Compatibilità con i lettori della prima facciata. Nessuna voce viene più nascosta. */
    hidden: 0;
}

/** Sotto questa altezza totale le righe restano in una colonna sola (due colonne per pochi incantesimi sarebbero solo spazio). */
const BALANCE_MIN_MM = 60;
/** Righe dopo le quali una colonna può finire: l'inizio di una voce, di una sezione o di un rango. */
const BREAK_KINDS = new Set<SpellPageLine['kind']>(['entry', 'heading', 'rank', 'restricted']);

/**
 * Se tutte le righe starebbero in una colonna sola, le divide in due colonne di altezza simile (alla riga con cui comincia una
 * voce, una sezione o un rango se la divisione resta equilibrata, altrimenti dove capita): una pagina a metà con la colonna di
 * destra vuota si legge male. Un'intestazione non resta mai sola in fondo alla prima colonna.
 */
function balanceColumns(lines: SpellPageLine[]): SpellColumns {
    const total = lines.reduce((s, l) => s + spellLineMm(l), 0);
    let before = 0;
    let best: { at: number; gap: number; onBreak: boolean } | undefined;
    for (let i = 1; i < lines.length; i++) {
        before += spellLineMm(lines[i - 1]);
        if (INTRO_KINDS.has(lines[i - 1].kind)) continue; // l'intestazione resterebbe sola in fondo
        const gap = Math.abs(before - total / 2);
        const onBreak = BREAK_KINDS.has(lines[i].kind);
        // un punto di rottura naturale batte gli altri se la divisione resta entro il 25% del totale
        const better = !best
            || (onBreak && !best.onBreak && gap <= total * 0.25)
            || (onBreak === best.onBreak && gap < best.gap)
            || (!onBreak && best.onBreak && best.gap > total * 0.25 && gap < best.gap);
        if (better) best = { at: i, gap, onBreak };
    }
    const at = best?.at ?? lines.length;
    return { columns: [lines.slice(0, at), lines.slice(at)], hidden: 0 };
}

/** Riempie due colonne per volta, tenendo insieme titolo, numeri e prima riga anche a cavallo di facciata. */
export function flowSpellColumns(lines: SpellPageLine[], colMm = SPELL_COL_MM): SpellColumns & { additionalPages: SpellColumns[] } {
    const totalMm = lines.reduce((s, l) => s + spellLineMm(l), 0);
    if (totalMm <= colMm && totalMm > BALANCE_MIN_MM) return { ...balanceColumns(lines), additionalPages: [] };
    let at = 0;
    function continuation(): SpellPageLine | undefined {
        if (!at || !lines[at] || BREAK_KINDS.has(lines[at].kind)) return;
        for (let i = at - 1; i >= 0; i--) {
            const line = lines[i];
            if (line.kind === 'heading') return { kind: 'heading', id: line.id };
            if (line.kind === 'rank') return { kind: 'rank', rank: line.rank };
            if (line.kind === 'entry' || line.kind === 'restricted') return;
        }
    }
    function nextColumn(firstOnPage = false) {
        const start = at;
        const title = firstOnPage && continuation();
        // Leave room for at least one original line, even with a very small test column.
        const repeat = title && spellLineMm(title) + spellLineMm(lines[start]) <= colMm;
        let used = repeat ? spellLineMm(title) : 0;
        while (at < lines.length && used + spellLineMm(lines[at]) <= colMm) {
            used += spellLineMm(lines[at++]);
        }
        if (at < lines.length) {
            const end = at;
            while (at > start && INTRO_KINDS.has(lines[at - 1].kind)) at--;
            // Una catena di sole intestazioni più alta della colonna non deve bloccare la stampa.
            if (at === start) at = Math.max(start + 1, end);
        }
        const column = lines.slice(start, at);
        return repeat ? [title, ...column] : column;
    }
    const nextPage = (): SpellColumns => ({ columns: [nextColumn(true), nextColumn()], hidden: 0 });
    const first = nextPage();
    const additionalPages: SpellColumns[] = [];
    while (at < lines.length) additionalPages.push(nextPage());
    return { ...first, additionalPages };
}

export interface PrintPage4 {
    name: string;
    columns: SpellColumns;
    additionalPages: SpellColumns[];
    /** Righe vuote da scrivere tolte per far stare gli incantesimi */
    blanksDropped: boolean;
}

/**
 * Con le righe vuote da scrivere; se così qualche voce non entra, senza (i nomi hanno la precedenza sullo spazio per scrivere).
 * `blanksDropped` = nella pagina ci sono meno righe vuote di quante ne volesse l'elenco (non toglie voci: sono solo spazio).
 */
export function layoutSpellPage(lines: SpellPageLine[]): Omit<PrintPage4, 'name'> {
    const { additionalPages, ...columns } = flowSpellColumns(lines);
    if (!additionalPages.length || !lines.some(l => l.kind === 'blank')) {
        return { columns, additionalPages, blanksDropped: false };
    }
    // Se mancano soltanto le ultime righe a penna, lasciamo intatta la prima facciata.
    const shown = columns.columns[0].length + columns.columns[1].length;
    if (lines.slice(shown).every(l => l.kind === 'blank')) {
        return { columns, additionalPages: [], blanksDropped: true };
    }
    const { additionalPages: rest, ...first } = flowSpellColumns(lines.filter(l => l.kind !== 'blank'));
    return { columns: first, additionalPages: rest, blanksDropped: true };
}

/** Pagina 4 del PG, o `null` se non ha né incantesimi, né focus, né innati, né oggetti con incantesimi, né rituali (pagina omessa). */
export function buildPrintPage4(character: Character, language: PrintLanguage): PrintPage4 | null {
    const data = getSpellPrintDataOrNull(character);
    if (!data) return null;
    const laid = layoutSpellPage(buildSpellPageLines(data, language, character.level));
    return { name: character.name, ...laid };
}
