import { Fragment, useMemo } from 'react';
import { DegreeOfSuccessText } from './DegreeOfSuccessText';
import { Icon } from './Icon';
import { getActionIconName } from '../../utils/actionIcons';
import { ACTION_COST_LABEL_KEY, type ActionCost } from '../../utils/actionCostLabels';
import { peekDictionary } from '../../i18n/dictionaries';
import { parseDescriptionBlocks, splitEmphasis, type RichBlock } from '../../utils/richDescription';
import type { ParseLanguage } from '../../utils/pf2eAnnotationParser';

interface RichDescriptionProps {
    /** Raw Foundry / Italian description (HTML with @UUID, @Check... annotations). */
    html: string;
    language: ParseLanguage;
    characterLevel?: number;
    featLevel?: number;
    /** Rank a spell is shown at: dice counts written with `@item.rank` are computed with it (parseDescriptionBlocks). */
    itemRank?: number;
    /** Spell callers use Boolean(spell.save): a saving throw is rolled by the target. */
    targetRolls?: boolean;
    bareLabels?: boolean;
    className?: string;
    /** Shown when the description has no content. */
    empty?: string;
}

/** Action symbol of the text: the same catalogue icon as the other activations (`ActionIcon`), named with the cost
 *  («2 Azioni»). No language hook: the description also renders outside the provider (tests, static markup). */
function GlyphIcon({ cost, language }: { cost: ActionCost; language: ParseLanguage }) {
    const label = peekDictionary(language === 'it' ? 'it' : 'en')?.[ACTION_COST_LABEL_KEY[cost]];
    return <Icon name={getActionIconName(cost)} size="1.15em" label={label} className="action-icon" />;
}

/** Inline text of a block: bold / italic runs, degree-of-success labels at the start of a line, action symbols as icons. */
function InlineText({ text, targetRolls, bareLabels, language }: { text: string; targetRolls?: boolean; bareLabels?: boolean; language: ParseLanguage }) {
    const segments = splitEmphasis(text);
    let atLineStart = true;
    return <>
        {segments.map((segment, index) => {
            if (segment.glyph) {
                atLineStart = false;
                return <GlyphIcon key={index} cost={segment.glyph} language={language} />;
            }
            // Degree labels are only detected at the start of a line; a run that follows other text on the same line is plain
            const lineStart = atLineStart;
            atLineStart = segment.text.endsWith('\n');
            let node = lineStart || segment.text.includes('\n')
                ? <DegreeOfSuccessText text={segment.text} targetRolls={targetRolls} bareLabels={bareLabels} />
                : <Fragment>{segment.text}</Fragment>;
            if (segment.italic) node = <em>{node}</em>;
            if (segment.bold) node = <strong>{node}</strong>;
            return <Fragment key={index}>{node}</Fragment>;
        })}
    </>;
}

function Block({ block, targetRolls, bareLabels, language }: { block: RichBlock; targetRolls?: boolean; bareLabels?: boolean; language: ParseLanguage }) {
    switch (block.type) {
        case 'paragraph':
            return <p className="rich-description-p"><InlineText text={block.text} targetRolls={targetRolls} bareLabels={bareLabels} language={language} /></p>;
        case 'heading':
            return block.level === 3
                ? <h3 className="rich-description-heading">{block.text}</h3>
                : <h4 className="rich-description-heading">{block.text}</h4>;
        case 'list': {
            const items = block.items.map((item, index) => <li key={index} className="rich-description-li" style={item.depth > 0 ? { marginLeft: `${item.depth * 1.25}em` } : undefined}>
                <InlineText text={item.text} targetRolls={targetRolls} bareLabels={bareLabels} language={language} />
            </li>);
            return block.ordered ? <ol className="rich-description-list">{items}</ol> : <ul className="rich-description-list">{items}</ul>;
        }
        case 'table': {
            let headerRows = 0;
            while (headerRows < block.rows.length - 1 && block.rows[headerRows].every(cell => cell.header)) headerRows++;
            const renderRow = (row: typeof block.rows[number], key: number) => <tr key={key}>
                {row.map((cell, index) => cell.header
                    ? <th key={index} scope={headerRows > 0 && key < headerRows ? 'col' : undefined}><InlineText text={cell.text} language={language} /></th>
                    : <td key={index}><InlineText text={cell.text} language={language} /></td>)}
            </tr>;
            return <div className="rich-description-table-wrap" tabIndex={0}>
                <table className="rich-description-table">
                    {headerRows > 0 && <thead>{block.rows.slice(0, headerRows).map((row, i) => renderRow(row, i))}</thead>}
                    <tbody>{block.rows.slice(headerRows).map((row, i) => renderRow(row, i + headerRows))}</tbody>
                </table>
            </div>;
        }
        default:
            return <hr className="rich-description-rule" />;
    }
}

/**
 * Description with its structure: paragraphs, sub-headings, lists, simple tables and emphasis, plus the
 * degree-of-success colouring of {@link DegreeOfSuccessText}. Built from React elements only (no raw HTML).
 */
export function RichDescription({ html, language, characterLevel, featLevel, itemRank, targetRolls, bareLabels, className, empty }: RichDescriptionProps) {
    const blocks = useMemo(() => parseDescriptionBlocks(html, language, characterLevel, featLevel, itemRank), [html, language, characterLevel, featLevel, itemRank]);
    return <div className={`rich-description${className ? ` ${className}` : ''}`}>
        {blocks.length === 0 && empty
            ? <p className="rich-description-p">{empty}</p>
            : blocks.map((block, index) => <Block key={index} block={block} targetRolls={targetRolls} bareLabels={bareLabels} language={language} />)}
    </div>;
}
