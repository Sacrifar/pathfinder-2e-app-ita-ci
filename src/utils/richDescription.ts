/**
 * Rich description rendering model.
 *
 * `cleanDescriptionForDisplay` flattens a Foundry description to one line of plain text (every tag becomes a space).
 * This module keeps the *structure* instead: paragraphs, sub-headings, lists, simple tables, rules and bold / italic
 * runs. It returns data (never HTML), so the UI renders it with React elements and no `dangerouslySetInnerHTML`:
 * the source tags are never copied, only the allow-listed ones are understood and every attribute is dropped.
 *
 * Every block of text goes through the same annotation pipeline as the plain version (@UUID, @Check, @Damage...,
 * embeds, formulas, degree-of-success line breaks), so the wording of a block equals what the plain text would say.
 *
 * Inline emphasis travels inside the text as the private-use markers below (U+E010-U+E013); `splitEmphasis` turns a
 * block text into plain / bold / italic segments.
 */
import { breakDegreeOfSuccessLines, dropEffectOnlyParagraphs, labelEnglishActionLinks, labelEnglishFlatChecks,parsePF2EAnnotations, type ParseLanguage } from './pf2eAnnotationParser';
import { resolveEmbeds } from './embedResolver';
import { stripFoundryUiNotes } from './foundryUiNotes';
import { resolveItemRankInDice } from './itemRankDice';
import type { ActionCost } from './actionCostLabels';

export const BOLD_OPEN = '';
export const BOLD_CLOSE = '';
export const ITALIC_OPEN = '';
export const ITALIC_CLOSE = '';

/**
 * Action symbol of the Foundry texts (`<span class="action-glyph">2</span>`, the Pathfinder font draws it as an icon): one
 * private-use marker per cost (U+E014-U+E018). `splitEmphasis` returns it as a `glyph` segment and the UI draws the cost icon,
 * as every other activation does; the plain text reads ◆ / ◆◆ / ◆◆◆ / ◇ / ⟲. Without this the bare letter showed through
 * («Attivazione 2 visualizzazione», «Attivazione R visualizzazione»).
 */
export const ACTION_GLYPH_MARKERS: Readonly<Record<ActionCost, string>> = {
    '1': '', '2': '', '3': '', free: '', reaction: '',
};
const GLYPH_TEXT_COST: Readonly<Record<string, ActionCost>> = { '1': '1', a: '1', '2': '2', d: '2', '3': '3', t: '3', f: 'free', r: 'reaction' };
const MARKER_COST: ReadonlyMap<string, ActionCost> = new Map(Object.entries(ACTION_GLYPH_MARKERS).map(([cost, marker]) => [marker, cost as ActionCost]));
const GLYPH_PLAIN: Readonly<Record<ActionCost, string>> = { '1': '◆', '2': '◆◆', '3': '◆◆◆', free: '◇', reaction: '⟲' };
const GLYPH_MARKERS_RE = /[-]/g;
const ACTION_GLYPH_RE = /<span\b[^>]*\baction-glyph\b[^>]*>\s*([^<]*?)\s*<\/span>/gi;

/** Foundry action-glyph spans → markers; a glyph text outside the known set stays as it is. */
function markActionGlyphs(source: string): string {
    return source.replace(ACTION_GLYPH_RE, (whole, glyph: string) => {
        const cost = GLYPH_TEXT_COST[glyph.toLowerCase()];
        return cost ? ACTION_GLYPH_MARKERS[cost] : whole;
    });
}

/**
 * A link to a spell (`@UUID[Compendium.pf2e.spells-srd.Item.Heal]{label}`) is a spell name: italic, as the texts write the spell
 * names they do not link (`<em>Guarire</em>`). Without this the same name read in two styles in one text (Divine Castigation,
 * QA n240 FL14). A link already inside `<em>` stays italic once (the emphasis depth only counts).
 */
const SPELL_LINK_RE = /@UUID\[Compendium\.pf2e\.spells-srd\.Item\.[^\]]+\](?:\{[^}]*\})?/g;
function italicSpellLinks(source: string): string {
    return source.replace(SPELL_LINK_RE, link => `<em>${link}</em>`);
}

export interface RichCell { text: string; header: boolean }
export interface RichListItem { text: string; depth: number }

export type RichBlock =
    | { type: 'paragraph'; text: string }
    | { type: 'heading'; level: 3 | 4; text: string }
    | { type: 'list'; ordered: boolean; items: RichListItem[] }
    | { type: 'table'; rows: RichCell[][] }
    | { type: 'rule' };

/** A run of text, or (with `glyph`, empty text) an action symbol. */
export interface RichSegment { text: string; bold: boolean; italic: boolean; glyph?: ActionCost }

const MARKERS_RE = /[-]/g;
const DEGREE_LABELS = 'Successo Critico|Fallimento Critico|Critical Success|Critical Failure|Successo|Fallimento|Success|Failure';
// "<strong>Critical Success</strong> ..." -> the degree label stays plain so the line-start detection keeps working
const EMPHASISED_DEGREE_RE = new RegExp(`[\\uE010\\uE012]*(${DEGREE_LABELS})(:?)[\\uE011\\uE013]*`, 'g');

const BLOCK_TAGS = new Set([
    'p', 'div', 'section', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'blockquote', 'figure', 'figcaption',
    'details', 'summary', 'pre', 'address', 'dl', 'dt', 'dd', 'caption',
]);
const INLINE_TAGS = new Set(['a', 'span', 'sup', 'sub', 'u', 's', 'del', 'ins', 'code', 'mark', 'small', 'abbr', 'kbd', 'label', 'font']);
const TOKEN_RE =/<!--[\s\S]*?-->|<(\/?)([A-Za-z][A-Za-z0-9-]*)(?:\s[^>]*)?\/?>/g;

/** Removes the markers (plain text of a block: previews, headings, tests). */
export function stripEmphasis(text: string): string {
    return text.replace(MARKERS_RE, '').replace(GLYPH_MARKERS_RE, marker => GLYPH_PLAIN[MARKER_COST.get(marker)!]);
}

/** Splits a block text into runs sharing the same emphasis. Unbalanced markers never leak out. */
export function splitEmphasis(text: string): RichSegment[] {
    const segments: RichSegment[] = [];
    let bold = 0;
    let italic = 0;
    let current = '';
    const push = () => {
        if (current) segments.push({ text: current, bold: bold > 0, italic: italic > 0 });
        current = '';
    };
    for (const char of text) {
        switch (char) {
            case BOLD_OPEN: push(); bold++; break;
            case BOLD_CLOSE: push(); bold = Math.max(0, bold - 1); break;
            case ITALIC_OPEN: push(); italic++; break;
            case ITALIC_CLOSE: push(); italic = Math.max(0, italic - 1); break;
            default: {
                const glyph = MARKER_COST.get(char);
                if (glyph) { push(); segments.push({ text: '', bold: bold > 0, italic: italic > 0, glyph }); } else current += char;
            }
        }
    }
    push();
    return segments;
}

interface TableState {
    rows: RichCell[][];
    row: RichCell[] | null;
    cell: { header: boolean } | null;
    caption: string;
}

/**
 * Parses a Foundry / Italian description into renderable blocks.
 * Unknown tags are dropped (their text is kept); `<script>`-like content never reaches the output as markup.
 */
export function parseDescriptionBlocks(html: string, language: ParseLanguage = 'en', characterLevel?: number, featLevel?: number, itemRank?: number): RichBlock[] {
    if (!html) return [];
    // A spell shown at a known rank: the dice counts written with its rank are computed («(4 + floor((@item.rank - 4)/2))d10» -> «4d10» at rank 4),
    // instead of reading «(4 + metà di (il rango dell'incantesimo - 4) (arrotondato per difetto))d10»
    // Foundry's notes about its own interface («drag the spell from the compendium…») go (QA n241, FL13)
    const noted = stripFoundryUiNotes(html);
    const clean = language === 'it' ? dropEffectOnlyParagraphs(noted) : noted;
    const ranked = itemRank !== undefined && itemRank > 0 ? resolveItemRankInDice(clean, itemRank) : clean;
    let source = italicSpellLinks(markActionGlyphs(resolveEmbeds(ranked, language)));
    // «reduce the flat check … to @Check[flat|dc:5]» → «to DC 5» (QA n242 FL7)
    if (language === 'en') source = labelEnglishActionLinks(labelEnglishFlatChecks(source));
    // Text without any tag: blank lines (or single newlines) separate paragraphs
    if (!/<[A-Za-z]/.test(source)) {
        source = source.split(/\n+/).map(part => `<p>${part}</p>`).join('');
    }

    const blocks: RichBlock[] = [];
    let buffer = '';
    let headingLevel: 3 | 4 | null = null;
    const lists: boolean[] = [];
    let liOpen = 0;
    let table: TableState | null = null;
    let tableDepth = 0;

    const inline = (raw: string): string => {
        if (!raw.trim()) return '';
        let text = parsePF2EAnnotations(raw, language, characterLevel, featLevel);
        text = text.replace(EMPHASISED_DEGREE_RE, '$1$2');
        text = breakDegreeOfSuccessLines(text);
        // empty emphasis pairs (an annotation that vanished) and spaces they leave behind
        text = text.replace(/([])\s*([])/g, ' ').replace(/[ \t]{2,}/g, ' ');
        return text.trim();
    };

    const pushList = (item: RichListItem, ordered: boolean) => {
        const last = blocks[blocks.length - 1];
        if (last?.type === 'list' && last.ordered === ordered) last.items.push(item);
        else blocks.push({ type: 'list', ordered, items: [item] });
    };

    const flush = () => {
        const text = inline(buffer);
        buffer = '';
        if (!text || !stripEmphasis(text).trim()) return;
        if (headingLevel) blocks.push({ type: 'heading', level: headingLevel, text: stripEmphasis(text) });
        else if (liOpen > 0 || lists.length > 0) pushList({ text, depth: Math.max(0, lists.length - 1) }, lists[lists.length - 1] ?? false);
        else blocks.push({ type: 'paragraph', text });
    };

    const closeTable = () => {
        if (!table) return;
        if (table.cell) endCell();
        if (table.row?.length) table.rows.push(table.row);
        const caption = inline(table.caption);
        if (caption) blocks.push({ type: 'paragraph', text: caption });
        if (table.rows.length) blocks.push({ type: 'table', rows: table.rows });
        table = null;
    };

    function endCell() {
        if (!table?.cell) return;
        const text = inline(buffer);
        buffer = '';
        if (!table.row) table.row = [];
        table.row.push({ text, header: table.cell.header });
        table.cell = null;
    }

    let last = 0;
    const text = (chunk: string) => {
        if (!chunk) return;
        if (table && !table.cell) table.caption += chunk;
        else buffer += chunk;
    };

    for (const match of source.matchAll(TOKEN_RE)) {
        text(source.slice(last, match.index));
        last = (match.index ?? 0) + match[0].length;
        if (match[0].startsWith('<!--')) continue;
        const closing = match[1] === '/';
        const name = match[2].toLowerCase();

        // Nested tables are not supported: their cells are read as plain text of the outer cell
        if (name === 'table') {
            if (!closing) {
                if (tableDepth === 0) { flush(); table = { rows: [], row: null, cell: null, caption: '' }; }
                tableDepth++;
            } else if (tableDepth > 0) {
                tableDepth--;
                if (tableDepth === 0) closeTable();
            }
            continue;
        }
        if (table) {
            if (tableDepth === 1) {
                if (name === 'tr') {
                    if (table.cell) endCell();
                    if (table.row?.length) table.rows.push(table.row);
                    table.row = [];
                    continue;
                }
                if (name === 'td' || name === 'th') {
                    if (table.cell) endCell();
                    if (!closing) { table.cell = { header: name === 'th' }; buffer = ''; } else endCell();
                    continue;
                }
            }
            if (name === 'strong' || name === 'b') { text(closing ? BOLD_CLOSE : BOLD_OPEN); continue; }
            if (name === 'em' || name === 'i') { text(closing ? ITALIC_CLOSE : ITALIC_OPEN); continue; }
            // Block tags inside a cell are only separators
            text(' ');
            continue;
        }

        if (name === 'strong' || name === 'b') { buffer += closing ? BOLD_CLOSE : BOLD_OPEN; continue; }
        if (name === 'em' || name === 'i') { buffer += closing ? ITALIC_CLOSE : ITALIC_OPEN; continue; }
        if (/^h[1-6]$/.test(name)) {
            flush();
            headingLevel = closing ? null : (Number(name[1]) <= 3 ? 3 : 4);
            continue;
        }
        if (name === 'ul' || name === 'ol') {
            flush();
            if (closing) lists.pop(); else lists.push(name === 'ol');
            if (closing && lists.length === 0) liOpen = 0;
            continue;
        }
        if (name === 'li') {
            flush();
            if (!closing) liOpen++; else liOpen = Math.max(0, liOpen - 1);
            continue;
        }
        // A paragraph or line break separates text within the same bullet. Only the li boundary starts another item.
        if (liOpen > 0 && (name === 'br' || name === 'p' || name === 'hr')) { buffer += ' '; continue; }
        if (name === 'br') { flush(); continue; }
        if (name === 'hr') {
            flush();
            if (blocks.length && blocks[blocks.length - 1].type !== 'rule') blocks.push({ type: 'rule' });
            continue;
        }
        if (BLOCK_TAGS.has(name)) { flush(); continue; }
        // Inline tags that carry no emphasis (a, span, sup, sub, u, code...) vanish, as in HTML: "(<a>this</a>)" must not read "( this )".
        // Any other unknown tag is only a separator.
        if (!INLINE_TAGS.has(name)) buffer += ' ';
    }
    text(source.slice(last));
    if (table) closeTable();
    flush();

    // A rule at the very end carries nothing
    while (blocks.length && blocks[blocks.length - 1].type === 'rule') blocks.pop();
    return blocks;
}

/** Plain text of the blocks (paragraphs separated by blank lines): handy for previews and tests. */
export function blocksToPlainText(blocks: RichBlock[]): string {
    return blocks.map(block => {
        switch (block.type) {
            case 'paragraph': return stripEmphasis(block.text);
            case 'heading': return block.text;
            case 'list': return block.items.map(item => `• ${stripEmphasis(item.text)}`).join('\n');
            case 'table': return block.rows.map(row => row.map(cell => stripEmphasis(cell.text)).join(' | ')).join('\n');
            default: return '';
        }
    }).filter(Boolean).join('\n\n');
}
