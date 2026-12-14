// Capienza della pagina 1 della scheda stampabile (/sheet/:id/print). La pagina A4 ha altezza fissa e `overflow: hidden`:
// senza questo calcolo un PG con molte armi o Sapienze verrebbe tagliato in silenzio. Qui si stima, in mm, quanto occupa
// ogni riga e si decide quante righe di un elenco stanno nel riquadro; il resto diventa «+N altri» (mai un taglio muto).
// Le costanti sono misurate sul CSS di `print-sheet.css` (Chromium 1248, 2026-11-16): se cambia l'altezza di una riga o
// dei riquadri vanno riviste e si rilancia `PRINT_MODE=route node scripts/qa/print-pdf.mjs` col PG a molte righe.
import type { PrintPage1, PrintSkillRow } from './printSheet';
import type { PrintStrikeRow } from './printStrikes';

/** Altezza utile del corpo a due colonne (misurata 257,7 mm: ~1,7 mm di margine). */
export const PRINT_BODY_MM = 256;
/** Spazio tra i riquadri di una colonna (`gap` di `.ps-col`). */
const COL_GAP_MM = 2.5;
/** Riquadro: bordo, padding e titolo. */
const SECTION_CHROME_MM = 7.8;
/** Intestazione colonne di un'abilita'. */
const SKILL_HEAD_MM = 2.9;
const SKILL_ROW_MM = 5.6;
const SKILL_LINE_MM = 3.1;
/** Colpi: intestazione di una tabella, distanza tra le due tabelle, riga vuota, riga «+N altri». */
const STRIKE_HEAD_MM = 2.6;
const STRIKE_GAP_MM = 2;
const STRIKE_ROW_MM = 7;
export const PRINT_MORE_LINE_MM = 3.3;
/** Righe di testo libero (riquadro Altro): minimo e altezza per ogni riga in piu'. */
const LINE_MIN_MM = 7.5;
const LINE_MM = 3.5;

/** Caratteri che entrano in una riga (stima prudente: carattere medio 8 pt, riquadro da ~96 mm). */
const SKILL_NAME_CHARS = 24;
const STRIKE_NAME_CHARS = 27;
const STRIKE_TRAIT_CHARS = 70;
/** «Specializzazione critica: », l'etichetta più lunga delle due lingue davanti al testo stampato */
const CRIT_LABEL_CHARS = 26;
const LINE_CHARS = 62;

export interface ClippedList<T> { items: T[]; hidden: number }

/** «+3 altri»: le voci che non entrano nel riquadro (mai un taglio silenzioso). */
export function moreLabel(t: (key: string) => string, n: number): string {
    return t('print.more').replace('{n}', String(n));
}

/** Tiene gli elementi iniziali che stanno in `maxChars` (stesso conteggio dell'elenco scritto «a, b, c»); gli altri vanno in `hidden`. */
export function clipList<T>(items: T[], maxChars: number, size: (item: T) => number): ClippedList<T> {
    const kept: T[] = [];
    let used = 0;
    for (const item of items) {
        const next = used + size(item) + (kept.length > 0 ? 2 : 0);
        if (kept.length > 0 && next > maxChars) break;
        kept.push(item);
        used = next;
    }
    return { items: kept, hidden: items.length - kept.length };
}

function skillRowHeight(row: PrintSkillRow): number {
    const lines = Math.max(1, Math.ceil(row.name.length / SKILL_NAME_CHARS));
    return Math.max(SKILL_ROW_MM, lines * SKILL_LINE_MM + 0.3);
}

export function strikeRowHeight(row: PrintStrikeRow): number {
    const nameLines = Math.max(1, Math.ceil(row.name.length / STRIKE_NAME_CHARS));
    const traitText = [...row.traits, ...row.notes, ...row.persistentNotes].join(', ');
    const traitLines = traitText ? Math.ceil(traitText.length / STRIKE_TRAIT_CHARS) : 0;
    // la specializzazione critica è un blocco a sé sotto i tratti
    const critLines = row.critSpecEffect ? Math.ceil((row.critSpecEffect.length + CRIT_LABEL_CHARS) / STRIKE_TRAIT_CHARS) : 0;
    return Math.max(STRIKE_ROW_MM, 1.4 + nameLines * 3.5 + (traitLines + critLines) * 3.2);
}

function textLineHeight(chars: number): number {
    return Math.max(LINE_MIN_MM, Math.ceil(chars / LINE_CHARS) * LINE_MM + 0.8);
}

export interface StrikeBlock {
    rows: PrintStrikeRow[];
    /** Righe che non entrano: la tabella mostra «+N altri». */
    hidden: number;
    /** Righe vuote da riempire a penna (solo se c'e' spazio). */
    blanks: number;
}

/**
 * Quante righe di Colpi stanno nello spazio `budgetMm` (solo righe e righe «+N altri»; intestazioni e riquadro sono gia' tolti).
 * Prima restano tutte le righe, poi le vuote fino al minimo; se non basta, ogni tipo con righe tiene almeno la prima
 * e le altre si aggiungono finche' c'e' posto, lasciando lo spazio per «+N altri».
 */
export function fitStrikes(
    melee: PrintStrikeRow[],
    ranged: PrintStrikeRow[],
    budgetMm: number,
    minRows = { melee: 3, ranged: 2 },
    height: (row: PrintStrikeRow) => number = strikeRowHeight,
): { melee: StrikeBlock; ranged: StrikeBlock } {
    const hM = melee.map(height);
    const hR = ranged.map(height);
    const total = [...hM, ...hR].reduce((s, h) => s + h, 0);
    if (total <= budgetMm) {
        let used = total;
        const blanks = { melee: 0, ranged: 0 };
        for (const kind of ['melee', 'ranged'] as const) {
            const count = kind === 'melee' ? melee.length : ranged.length;
            while (count + blanks[kind] < minRows[kind] && used + STRIKE_ROW_MM <= budgetMm) { blanks[kind]++; used += STRIKE_ROW_MM; }
        }
        return { melee: { rows: melee, hidden: 0, blanks: blanks.melee }, ranged: { rows: ranged, hidden: 0, blanks: blanks.ranged } };
    }
    let shownM = 0;
    let shownR = 0;
    let used = 0;
    const moreCost = (m: number, r: number) => (m < melee.length ? PRINT_MORE_LINE_MM : 0) + (r < ranged.length ? PRINT_MORE_LINE_MM : 0);
    const fits = (m: number, r: number, add: number) => used + add + moreCost(m, r) <= budgetMm;
    // la prima riga di ogni tipo (se ci sono righe): chi non c'entra finisce tutto in «+N altri»
    if (melee.length > 0 && fits(1, shownR, hM[0])) { shownM = 1; used += hM[0]; }
    if (ranged.length > 0 && fits(shownM, 1, hR[0])) { shownR = 1; used += hR[0]; }
    while (shownM < melee.length && fits(shownM + 1, shownR, hM[shownM])) { used += hM[shownM]; shownM++; }
    while (shownR < ranged.length && fits(shownM, shownR + 1, hR[shownR])) { used += hR[shownR]; shownR++; }
    return {
        melee: { rows: melee.slice(0, shownM), hidden: melee.length - shownM, blanks: 0 },
        ranged: { rows: ranged.slice(0, shownR), hidden: ranged.length - shownR, blanks: 0 },
    };
}

export interface PrintPage1Layout {
    skills: ClippedList<PrintSkillRow>;
    strikes: { melee: StrikeBlock; ranged: StrikeBlock };
    languages: ClippedList<string>;
    senses: ClippedList<string>;
    weapons: ClippedList<PrintPage1['weaponProficiencies'][number]>;
    armors: ClippedList<PrintPage1['armorProficiencies'][number]>;
    speed: ClippedList<string>;
    classDCs: ClippedList<PrintPage1['classDCs'][number]>;
    defenses: { resistances: ClippedList<string>; weaknesses: ClippedList<string>; immunities: ClippedList<string>; fastHealing: ClippedList<string>; regeneration: ClippedList<string>; conditions: ClippedList<string> };
    /** Stima dell'altezza usata nella colonna destra (mm), per i test e per la messa a punto. */
    rightUsedMm: number;
}

const str = (s: string) => s.length;

/** Decide cosa entra nella pagina 1: righe adattive per abilita' e Colpi, elenchi lunghi accorciati con «+N altri». */
export function layoutPage1(data: PrintPage1, labelChars = { prof: 5 }): PrintPage1Layout {
    // elenchi liberi: al massimo ~2-3 righe ciascuno, cosi' un PG con molte voci non spinge fuori pagina il resto
    const languages = clipList(data.languages, 105, str);
    const senses = clipList(data.senses, 90, str);
    const speedItems = [data.speed.land, ...data.speed.special];
    const speed = clipList(speedItems, 105, str);
    const classDCs = clipList(data.classDCs, 100, d => d.name.length + 4);
    const profSize = (p: { category: string }) => p.category.length + labelChars.prof;
    const weapons = clipList(data.weaponProficiencies, 170, profSize);
    const armors = clipList(data.armorProficiencies, 130, profSize);
    const defenses = {
        resistances: clipList(data.defenses.resistances, 150, str),
        weaknesses: clipList(data.defenses.weaknesses, 150, str),
        immunities: clipList(data.defenses.immunities, 150, str),
        fastHealing: clipList(data.defenses.fastHealing, 150, str),
        regeneration: clipList(data.defenses.regeneration, 150, str),
        conditions: clipList(data.defenses.conditions, 150, str),
    };

    // riquadro «Altro»: 5 righe (velocita', lingue, CD di classe, armi, armature), ciascuna alta per quanto va a capo
    const moreChars = (c: ClippedList<unknown>) => (c.hidden > 0 ? 10 : 0);
    const otherLines = [
        speed.items.join(' · ').length + 11 + moreChars(speed),
        languages.items.join(', ').length + 9 + moreChars(languages),
        classDCs.items.map(d => `${d.name} ${d.value}`).join(' · ').length + 12 + moreChars(classDCs),
        weapons.items.reduce((s, p) => s + profSize(p) + 2, 0) + 8 + moreChars(weapons),
        armors.items.reduce((s, p) => s + profSize(p) + 2, 0) + 8 + moreChars(armors),
    ];
    const otherMm = SECTION_CHROME_MM + otherLines.reduce((s, c) => s + textLineHeight(c), 0);
    const strikeFixed = SECTION_CHROME_MM + 2 * STRIKE_HEAD_MM + STRIKE_GAP_MM;
    // il minimo e' la prima riga di ogni tipo alla sua altezza vera (col testo del critico supera i 7 mm), piu' il suo «+N altri»
    const firstStrikeMm = (list: PrintStrikeRow[]) => list.length === 0 ? STRIKE_ROW_MM : strikeRowHeight(list[0]) + (list.length > 1 ? PRINT_MORE_LINE_MM : 0);
    const strikesMinMm = strikeFixed + firstStrikeMm(data.strikes.melee) + firstStrikeMm(data.strikes.ranged);
    const colFixed = 2 * COL_GAP_MM + otherMm;

    // abilita': tutte, salvo che lascino meno del minimo ai Colpi; le Sapienze stanno in fondo e sono le prime a cadere
    const skillBase = SECTION_CHROME_MM + SKILL_HEAD_MM;
    const skillBudget = PRINT_BODY_MM - colFixed - strikesMinMm - skillBase;
    const skillRows: PrintSkillRow[] = [];
    let skillUsed = 0;
    for (const row of data.skills) {
        const h = skillRowHeight(row);
        if (skillUsed + h > skillBudget) break;
        skillRows.push(row);
        skillUsed += h;
    }
    let skillHidden = data.skills.length - skillRows.length;
    if (skillHidden > 0) {
        // fa posto alla riga «+N altri»
        while (skillRows.length > 0 && skillUsed + PRINT_MORE_LINE_MM > skillBudget) {
            skillUsed -= skillRowHeight(skillRows[skillRows.length - 1]);
            skillRows.pop();
        }
        skillHidden = data.skills.length - skillRows.length;
    }
    const skillsMm = skillBase + skillUsed + (skillHidden > 0 ? PRINT_MORE_LINE_MM : 0);

    const strikeBudget = PRINT_BODY_MM - colFixed - skillsMm - strikeFixed;
    const strikes = fitStrikes(data.strikes.melee, data.strikes.ranged, strikeBudget);
    const strikeRowsMm = [strikes.melee, strikes.ranged].reduce(
        (s, b) => s + b.rows.reduce((x, r) => x + strikeRowHeight(r), 0) + b.blanks * STRIKE_ROW_MM + (b.hidden > 0 ? PRINT_MORE_LINE_MM : 0), 0);

    return {
        skills: { items: skillRows, hidden: skillHidden },
        strikes,
        languages, senses, weapons, armors, speed, classDCs, defenses,
        rightUsedMm: colFixed + skillsMm + strikeFixed + strikeRowsMm,
    };
}
