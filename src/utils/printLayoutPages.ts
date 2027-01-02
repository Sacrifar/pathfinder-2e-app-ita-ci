// Capienza delle pagine 2 e 3 della scheda stampabile (/sheet/:id/print). Come per la pagina 1 (printLayout.ts) la pagina A4
// ha altezza fissa: qui si decide quante righe stanno e cosa diventa «+N altri» (mai un taglio silenzioso). Le costanti sono
// misurate sul CSS di `print-sheet.css` (Chromium 1248): se cambia l'altezza di una riga vanno ririviste e si rilancia
// `PRINT_MODE=route PRINT_PAGES=3 node scripts/qa/print-pdf.mjs` anche col PG a molte righe.
import type { PrintLevelRow, PrintLevelSlot } from './printLevels';
import type { InventoryGroupId, InventoryPrintData, InventoryPrintRow } from './printInventory';
import type { PrintActionRow } from './printActions';

// ---------------------------------------------------------------------------------------------------------------------
// Testo a righe fisse
// ---------------------------------------------------------------------------------------------------------------------

/** Righe che occupa un testo (a capo espliciti compresi) in un riquadro largo `charsPerLine` caratteri. */
export function countTextLines(text: string, charsPerLine: number): number {
    if (!text) return 0;
    return text.split('\n').reduce((sum, paragraph) => sum + Math.max(1, Math.ceil(paragraph.length / charsPerLine)), 0);
}

/**
 * Taglia un testo a `maxLines` righe di `charsPerLine` caratteri (a capo espliciti compresi) e chiude con «…» se ha tagliato.
 * La stima e' prudente: il CSS tiene comunque `overflow: hidden` sul riquadro, il controllo `.ps-clamp` del PDF la verifica.
 */
export function clampLines(text: string, maxLines: number, charsPerLine: number): { text: string; clipped: boolean } {
    if (maxLines <= 0) return { text: '', clipped: text.length > 0 };
    if (countTextLines(text, charsPerLine) <= maxLines) return { text, clipped: false };
    const kept: string[] = [];
    let used = 0;
    for (const paragraph of text.split('\n')) {
        const need = Math.max(1, Math.ceil(paragraph.length / charsPerLine));
        if (used + need <= maxLines) { kept.push(paragraph); used += need; continue; }
        const room = (maxLines - used) * charsPerLine;
        if (room > 1) {
            const cut = paragraph.slice(0, room - 1);
            const space = cut.lastIndexOf(' ');
            kept.push(`${(space > room * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`);
        } else if (kept.length > 0) {
            kept[kept.length - 1] = `${kept[kept.length - 1].replace(/…$/, '').trimEnd()}…`;
        }
        break;
    }
    return { text: kept.join('\n'), clipped: true };
}

// ---------------------------------------------------------------------------------------------------------------------
// Pagina 2: tabella dei livelli + inventario
// ---------------------------------------------------------------------------------------------------------------------

/** Intestazione col nome (altezza + distanza dal corpo), uguale sulle pagine 2 e 3. */
export const PRINT_SUBHEAD_MM = 10;
const PAGE_GAP_MM = 3;
/** Riquadro: bordo, padding e titolo. */
const SECTION_CHROME_MM = 7.8;

/** Tabella livelli: riga di intestazione, altezza di una riga di testo, padding e minimo (si scrive a penna). */
const LEVEL_HEAD_MM = 4.2;
const LEVEL_LINE_MM = 3.0;
const LEVEL_PAD_MM = 1.55;
const LEVEL_MIN_ROW_MM = 6;
/** Caratteri per riga di privilegi (colonna destra, ~89 mm a 7 pt). */
const LEVEL_FEATURE_CHARS = 62;

/** Inventario: righe per colonna, altezza di una riga, intestazione del riquadro e fascia Ingombro/ricchezza. */
export const INVENTORY_LINES_PER_COLUMN = 17;
const INVENTORY_MIN_LINES = 8;
const INVENTORY_MAX_LINES = INVENTORY_LINES_PER_COLUMN;
const INVENTORY_LINE_MM = 3.4;
const INVENTORY_STRIP_MM = 9.5;
/** Altezza utile di una pagina A4 della scheda: 296 mm meno il padding (8 mm sopra e sotto). */
export const PAGE_USABLE_MM = 280;

export type LevelLine =
    | { kind: 'slot'; slot: PrintLevelSlot; items: 1 }
    /** Aumenti del livello: incremento di caratteristica e/o aumento di abilita' ('' = ancora da scegliere) */
    | { kind: 'marker'; boost: boolean; skillIncrease?: string; /** aumento di abilita' aggiunto a mano (Custom) */ custom?: true; items: 1 }
    /** Talenti gratuiti e privilegi, uniti in righe «a, b, c» */
    | { kind: 'features'; names: string[]; /** nomi (tra `names`) di talenti gratuiti salvati sopra il livello del PG: in corsivo */ planned?: string[]; /** talento di una variante spenta, da solo sulla riga: barrato, col motivo */ inactive?: string; items: number }
    | { kind: 'more'; hidden: number; items: 0 };

export interface LevelRowLayout {
    level: number;
    left: LevelLine[];
    right: LevelLine[];
    heightMm: number;
}

/** Slot di classe e archetipo stanno a destra (con i privilegi), gli altri a sinistra: la scheda ufficiale li divide cosi'. */
const isRightSlot = (slot: PrintLevelSlot) => slot.type === 'class' || slot.type === 'secondClass' || slot.type === 'archetype';

/** Raggruppa i nomi brevi. Un nome lungo va a capo da solo nella sua cella. */
function wrapNames(names: string[], maxChars: number): string[][] {
    const lines: string[][] = [];
    let current: string[] = [];
    let used = 0;
    for (const name of names) {
        const next = used + name.length + (current.length > 0 ? 2 : 0);
        if (current.length > 0 && next > maxChars) { lines.push(current); current = []; used = 0; }
        current.push(name);
        used += name.length + (current.length > 1 ? 2 : 0);
    }
    if (current.length > 0) lines.push(current);
    return lines;
}

/** Righe di un riquadro: se sono piu' di `cap`, l'ultima diventa «+N altri» con le voci tolte. */
function capLines(lines: LevelLine[], cap: number): LevelLine[] {
    if (lines.length <= cap) return lines;
    const kept = lines.slice(0, Math.max(0, cap - 1));
    const hidden = lines.slice(kept.length).reduce((s, l) => s + l.items, 0);
    return [...kept, { kind: 'more', hidden, items: 0 }];
}

function naturalLevelLines(row: PrintLevelRow): { left: LevelLine[]; right: LevelLine[] } {
    const slotLine = (slot: PrintLevelSlot): LevelLine => ({
        kind: 'slot', slot: slot.nameWithChoices ? { ...slot, name: slot.nameWithChoices } : slot, items: 1,
    });
    const left: LevelLine[] = row.slots.filter(s => !isRightSlot(s)).map(slotLine);
    if (row.abilityBoost || row.skillIncrease !== undefined) {
        left.push({ kind: 'marker', boost: row.abilityBoost, ...(row.skillIncrease !== undefined ? { skillIncrease: row.skillIncrease } : {}), items: 1 });
    }
    for (const skillIncrease of row.extraSkillIncreases ?? []) left.push({ kind: 'marker', boost: false, skillIncrease, custom: true, items: 1 });
    const right: LevelLine[] = row.slots.filter(isRightSlot).map(slotLine);
    // An inactive feat takes a line of its own, after the others, so its reason is not cut off
    const inactive = [...(row.inactiveFreeFeats ?? [])];
    const namesLines = (list: string[]): LevelLine[] => {
        const on: string[] = [];
        const off: LevelLine[] = [];
        for (const name of list) {
            const i = inactive.findIndex(e => e.name === name);
            if (i < 0) on.push(name);
            else off.push({ kind: 'features', names: [name], inactive: inactive.splice(i, 1)[0].noteKey, items: 1 });
        }
        return [...wrapNames(on, LEVEL_FEATURE_CHARS).map((names): LevelLine => {
            const planned = names.filter(n => row.plannedFreeFeats?.includes(n));
            return { kind: 'features', names, ...(planned.length > 0 ? { planned } : {}), items: names.length };
        }), ...off];
    };
    // One occurrence per left entry leaves the right box (a granted copy of the same name stays there)
    const rightFree = [...row.freeFeats];
    for (const name of row.leftFreeFeats ?? []) rightFree.splice(rightFree.indexOf(name), 1);
    left.push(...namesLines(row.leftFreeFeats ?? []));
    right.push(...namesLines([...rightFree, ...row.features]));
    return { left, right };
}

const rowHeight = (lines: number) => Math.max(LEVEL_MIN_ROW_MM, lines * LEVEL_LINE_MM + LEVEL_PAD_MM);

/**
 * Righe della tabella 1-20: ogni riga ha tante righe di testo quante gliene servono (slot vuoti compresi: restano righe da
 * scrivere a penna). Se la tabella supera lo spazio, si accorcia prima la riga piu' alta (le altre restano intere) e le voci
 * tolte diventano «+N altri» nell'ultima riga della cella.
 */
export function layoutLevelTable(levels: PrintLevelRow[], budgetMm = Infinity): { rows: LevelRowLayout[]; usedMm: number } {
    const natural = levels.map(naturalLevelLines);
    // Stima per le righe bianche dell'inventario. PrintPage2 verifica l'altezza reale dopo il ritorno a capo.
    const lineCount = (lines: LevelLine[]) => lines.reduce((n, l) => n + Math.max(1,
        l.kind === 'slot' ? countTextLines(l.slot.name, 50)
            : l.kind === 'features' ? countTextLines(l.names.join(', '), LEVEL_FEATURE_CHARS) : 1), 0);
    const wanted = natural.map(n => Math.max(lineCount(n.left), lineCount(n.right), 1));
    const caps = [...wanted];
    const total = () => caps.reduce((s, c) => s + rowHeight(c), LEVEL_HEAD_MM);
    while (total() > budgetMm) {
        // la riga piu' alta perde una riga (a parita', l'ultima: i livelli alti sono i piu' vuoti)
        let pick = -1;
        caps.forEach((c, i) => { if (c > 2 && (pick < 0 || c >= caps[pick])) pick = i; });
        if (pick < 0) break;
        caps[pick]--;
    }
    const rows = levels.map((row, i) => ({
        level: row.level,
        left: capLines(natural[i].left, caps[i]),
        right: capLines(natural[i].right, caps[i]),
        heightMm: rowHeight(caps[i]),
    }));
    return { rows, usedMm: rows.reduce((s, r) => s + r.heightMm, LEVEL_HEAD_MM) };
}

export type InventoryLine =
    | { kind: 'group'; id: InventoryGroupId }
    | { kind: 'item'; row: InventoryPrintRow }
    | { kind: 'more'; hidden: number }
    | { kind: 'blank' };

export interface InventoryLayout {
    columns: [InventoryLine[], InventoryLine[]];
    /** Oggetti che non entrano nelle due colonne (la loro riga «+N altri» e' l'ultima della seconda colonna) */
    hidden: number;
}

/**
 * Inventario in due colonne di `INVENTORY_LINES_PER_COLUMN` righe: un'intestazione per ogni gruppo non vuoto e una riga per
 * oggetto; le righe che avanzano sono vuote (da scrivere a penna). Un'intestazione non resta mai sola in fondo a una colonna.
 */
export function layoutInventory(inventory: InventoryPrintData, linesPerColumn = INVENTORY_LINES_PER_COLUMN): InventoryLayout {
    const flat: InventoryLine[] = [];
    for (const group of inventory.groups) {
        if (group.items.length === 0) continue;
        flat.push({ kind: 'group', id: group.id });
        for (const row of group.items) flat.push({ kind: 'item', row });
    }
    const columns: [InventoryLine[], InventoryLine[]] = [[], []];
    let at = 0;
    for (let c = 0; c < 2; c++) {
        const isLast = c === 1;
        while (at < flat.length && columns[c].length < linesPerColumn) {
            const line = flat[at];
            // intestazione sola in fondo alla colonna: passa alla colonna dopo
            if (line.kind === 'group' && !isLast && columns[c].length >= linesPerColumn - 1) break;
            columns[c].push(line);
            at++;
        }
    }
    let hidden = 0;
    if (at < flat.length) {
        // l'ultima riga della seconda colonna diventa «+N altri»: se toglie un oggetto lo conta nel totale
        const dropped = columns[1].pop();
        hidden = flat.slice(at).filter(l => l.kind === 'item').length + (dropped?.kind === 'item' ? 1 : 0);
        columns[1].push({ kind: 'more', hidden });
    }
    for (const col of columns) while (col.length < linesPerColumn) col.push({ kind: 'blank' });
    return { columns, hidden };
}

export interface PrintPage2Layout {
    levels: { rows: LevelRowLayout[]; usedMm: number };
    inventory: InventoryLayout;
    /** Stima dell'altezza usata (mm), per i test e la messa a punto */
    usedMm: number;
}

/**
 * Pagina 2: la tabella dei livelli e l'inventario si dividono lo spazio. L'inventario parte dalle righe che gli servono (minimo 8,
 * massimo 17 per colonna), la tabella prende il resto; quello che la tabella non usa torna all'inventario come righe vuote da
 * scrivere a penna. Un PG con pochi oggetti non perde cosi' voci della tabella.
 */
export function layoutPage2(levels: PrintLevelRow[], inventory: InventoryPrintData): PrintPage2Layout {
    const flatLines = inventory.groups.reduce((s, g) => s + (g.items.length > 0 ? g.items.length + 1 : 0), 0);
    const needed = Math.min(INVENTORY_MAX_LINES, Math.max(INVENTORY_MIN_LINES, Math.ceil((flatLines + 1) / 2)));
    const fixed = PRINT_SUBHEAD_MM + PAGE_GAP_MM + PAGE_GAP_MM + SECTION_CHROME_MM + INVENTORY_STRIP_MM;
    // Si parte dall'inventario intero. PrintPage2 può ridurne le righe dopo aver compattato la tabella completa.
    const table = layoutLevelTable(levels);
    const available = PAGE_USABLE_MM - fixed;
    const lines = Math.max(needed, Math.floor((available - table.usedMm) / INVENTORY_LINE_MM));
    const usedMm = Math.min(table.usedMm, available - lines * INVENTORY_LINE_MM);
    return {
        levels: { rows: table.rows, usedMm },
        inventory: layoutInventory(inventory, lines),
        usedMm: fixed + usedMm + lines * INVENTORY_LINE_MM,
    };
}

// ---------------------------------------------------------------------------------------------------------------------
// Pagina 3: biografia, note e azioni
// ---------------------------------------------------------------------------------------------------------------------

/** Righe di testo dei riquadri (il CSS ha le stesse altezze: `ps-lines-N`) e caratteri per riga alla loro larghezza. */
export const PAGE3_BOX_LINES = { appearance: 4, attitude: 3, beliefs: 3, edicts: 2, anathema: 2, likes: 2, dislikes: 2, catchphrases: 2, notes: 5, relation: 5 } as const;
export const PAGE3_CHARS = { wide: 74, relation: 40, fullWidth: 120 } as const;

export type Page3BoxKey = keyof typeof PAGE3_BOX_LINES;

/** Testo di un riquadro di biografia: tagliato alle sue righe, con «…» se ha tagliato. */
export function clampPage3Box(key: Page3BoxKey, text: string): string {
    const chars = key === 'relation' ? PAGE3_CHARS.relation : key === 'notes' ? PAGE3_CHARS.fullWidth : PAGE3_CHARS.wide;
    return clampLines(text, PAGE3_BOX_LINES[key], chars).text;
}

/** Spazio per le azioni: corpo - intestazione - blocco biografia - note - relazioni (misurati sul CSS) - distanze. */
const ACTIONS_BUDGET_MM = 112;
const ACTIONS_TITLE_MM = SECTION_CHROME_MM;
const ACTION_HEAD_MM = 3.5;
const ACTION_LINE_MM = 2.9;
const ACTION_PAD_MM = 1.8;
const ACTION_GAP_MM = 1.4;
/** Caratteri per riga di una scheda d'azione (~92 mm a 6,5 pt). */
const ACTION_CHARS = 64;
const ACTION_MAX_TEXT_LINES = 4;

export interface ActionBoxLayout {
    row: PrintActionRow;
    /** Descrizione tagliata alle righe date */
    text: string;
    /** Righe di testo del riquadro (la classe CSS `ps-alines-N` ha la stessa altezza) */
    lines: number;
}

export interface PrintActionsLayout {
    /** Righe di due schede affiancate */
    rows: ActionBoxLayout[][];
    textLines: number;
    hidden: number;
    usedMm: number;
}

const boxHeight = (row: PrintActionRow, textLines: number) =>
    ACTION_HEAD_MM + (row.trigger ? ACTION_LINE_MM : 0) + textLines * ACTION_LINE_MM + ACTION_PAD_MM;

/**
 * Schede d'azione a due colonne. Il testo parte da 4 righe per scheda e scende fino a 0 (solo nome, tipo e tratti) finche' ci
 * stanno tutte; se non basta nemmeno cosi' restano le prime righe di schede e le altre diventano «+N altri» (mai un taglio
 * muto). Il tipo di azione (1, 2, 3, libera, reazione) e i tratti restano sempre.
 */
export function layoutActions(actions: PrintActionRow[], budgetMm = ACTIONS_BUDGET_MM): PrintActionsLayout {
    const pairs: PrintActionRow[][] = [];
    for (let i = 0; i < actions.length; i += 2) pairs.push(actions.slice(i, i + 2));
    const rowMm = (pair: PrintActionRow[], lines: number) => Math.max(...pair.map(r => boxHeight(r, Math.min(lines, countTextLines(r.descriptionPlain, ACTION_CHARS))))) + ACTION_GAP_MM;
    const avail = budgetMm - ACTIONS_TITLE_MM;
    let textLines = ACTION_MAX_TEXT_LINES;
    for (; textLines >= 0; textLines--) {
        if (pairs.reduce((s, p) => s + rowMm(p, textLines), 0) <= avail) break;
    }
    // 0 righe di testo = solo nome, tipo di azione e tratti (la scheda di un PG con molte azioni)
    const chosen = Math.max(0, textLines);
    let used = 0;
    let shownRows = 0;
    const moreMm = 3.5;
    for (const pair of pairs) {
        const h = rowMm(pair, chosen);
        const isLastRow = shownRows === pairs.length - 1;
        if (used + h + (isLastRow ? 0 : moreMm) > avail) break;
        used += h;
        shownRows++;
    }
    // se nemmeno la prima riga di schede sta, non c'e' nulla da mostrare (le azioni diventano tutte «+N altri»)
    const rows = pairs.slice(0, shownRows).map(pair => pair.map(row => {
        const text = clampLines(row.descriptionPlain, chosen, ACTION_CHARS).text;
        return { row, text, lines: countTextLines(text, ACTION_CHARS) };
    }));
    const shown = rows.reduce((s, r) => s + r.length, 0);
    const hidden = actions.length - shown;
    return { rows, textLines: chosen, hidden, usedMm: ACTIONS_TITLE_MM + used + (hidden > 0 ? moreMm : 0) };
}
