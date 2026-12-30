import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { BOLD_CLOSE, BOLD_OPEN, ITALIC_CLOSE, ITALIC_OPEN, blocksToPlainText, parseDescriptionBlocks, splitEmphasis, stripEmphasis } from './richDescription';
import { RichDescription } from '../components/common/RichDescription';
import { getClassFeatureByName } from '../data/classFeatures';
import { getClassFeatureDescriptionIt } from '../data/classFeatureDescriptionsIt';
import { getFeatById } from '../data/pf2e-loader';

describe('parseDescriptionBlocks', () => {
    it('Critical Debilitation keeps all four outcomes and the internal rule in one bullet', () => {
        const html = getFeatById('critical-debilitation')!.rawDescription!;
        const markup = renderToStaticMarkup(createElement(RichDescription, { html, language: 'en' }));
        expect(markup.match(/<li\b/g)).toHaveLength(1);
        expect(markup.match(/degree-label /g)).toHaveLength(4);
        expect(markup).toMatch(/<li\b[^>]*>.*Critical Success.*Critical Failure.*<\/li>/s);
    });
    it('keeps paragraph and line breaks inside a single list item', () => {
        expect(parseDescriptionBlocks('<ol><li><p>First</p><p>second<br>third</p></li><li>Next</li></ol>'))
            .toEqual([{ type: 'list', ordered: true, items: [{ text: 'First second third', depth: 0 }, { text: 'Next', depth: 0 }] }]);
    });
    it('keeps paragraphs, headings, lists and rules as separate blocks', () => {
        const blocks = parseDescriptionBlocks('<p>Intro text.</p><h2>Single Gate</h2><p>Your gate.</p><ul><li>One</li><li><p>Two</p></li></ul><hr /><ol><li>First</li></ol>');
        expect(blocks).toEqual([
            { type: 'paragraph', text: 'Intro text.' },
            { type: 'heading', level: 3, text: 'Single Gate' },
            { type: 'paragraph', text: 'Your gate.' },
            { type: 'list', ordered: false, items: [{ text: 'One', depth: 0 }, { text: 'Two', depth: 0 }] },
            { type: 'rule' },
            { type: 'list', ordered: true, items: [{ text: 'First', depth: 0 }] },
        ]);
    });

    it('maps h1-h3 to level 3 and h4-h6 to level 4 and keeps nested list depth', () => {
        const blocks = parseDescriptionBlocks('<h4>Small</h4><ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>');
        expect(blocks[0]).toEqual({ type: 'heading', level: 4, text: 'Small' });
        expect(blocks[1]).toEqual({ type: 'list', ordered: false, items: [{ text: 'a', depth: 0 }, { text: 'b', depth: 1 }, { text: 'c', depth: 0 }] });
    });

    it('turns a table into rows of cells (cell paragraphs are only separators)', () => {
        const blocks = parseDescriptionBlocks('<table><thead><tr><th><p>Level</p></th><th><p>Repertoire</p></th></tr></thead><tbody><tr><td><p>1</p></td><td><p>4</p></td></tr><tr><td><p>5</p></td><td><p>6</p></td></tr></tbody></table><p>After.</p>');
        expect(blocks).toEqual([
            { type: 'table', rows: [
                [{ text: 'Level', header: true }, { text: 'Repertoire', header: true }],
                [{ text: '1', header: false }, { text: '4', header: false }],
                [{ text: '5', header: false }, { text: '6', header: false }],
            ] },
            { type: 'paragraph', text: 'After.' },
        ]);
    });

    it('keeps bold and italic as markers and removes every other tag and attribute', () => {
        const [block] = parseDescriptionBlocks('<p class="x" onclick="alert(1)"><strong>Bold</strong> and <em style="a">italic</em> and <a href="javascript:alert(1)">link</a><script>alert(1)</script></p>');
        expect(block.type).toBe('paragraph');
        const text = (block as { text: string }).text;
        expect(text).toContain(`${BOLD_OPEN}Bold${BOLD_CLOSE}`);
        expect(text).toContain(`${ITALIC_OPEN}italic${ITALIC_CLOSE}`);
        expect(text).not.toMatch(/<|onclick|href|javascript:\/\//);
    });

    it('does not let emphasis break the degree-of-success lines', () => {
        const blocks = parseDescriptionBlocks('<p>You try.</p><p><strong>Critical Success</strong> You win.</p><p><strong>Failure</strong> You lose.</p>');
        expect(blocks.map(block => stripEmphasis((block as { text: string }).text))).toEqual(['You try.', 'Critical Success: You win.', 'Failure: You lose.']);
        expect(blocks.some(block => (block as { text: string }).text.includes(BOLD_OPEN))).toBe(false);
    });

    it('breaks the degree labels of a flat paragraph onto their own lines', () => {
        const [block] = parseDescriptionBlocks('<p>Roll. <strong>Success</strong> You hit. <strong>Failure</strong> You miss.</p>');
        expect((block as { text: string }).text).toBe('Roll.\nSuccess: You hit.\nFailure: You miss.');
    });

    it('removes the space a dropped link leaves before punctuation', () => {
        const [block] = parseDescriptionBlocks('<p>You gain <em>@UUID[Compendium.pf2e.spells-srd.Item.Heal]{Heal}</em>, and the <strong>Blessed Armament</strong>: a boon. See (<a>this</a>).</p>');
        expect(stripEmphasis((block as { text: string }).text)).toBe('You gain Heal, and the Blessed Armament: a boon. See (this).');
    });

    it('splits text without tags into paragraphs on newlines', () => {
        expect(parseDescriptionBlocks('First line.\nSecond line.')).toEqual([
            { type: 'paragraph', text: 'First line.' }, { type: 'paragraph', text: 'Second line.' },
        ]);
    });

    it('returns no blocks for empty input and drops empty paragraphs', () => {
        expect(parseDescriptionBlocks('')).toEqual([]);
        expect(parseDescriptionBlocks('<p> </p><p></p><p>X</p>')).toEqual([{ type: 'paragraph', text: 'X' }]);
    });

    it('renders the Runesmith repertoire table in both languages', () => {
        const en = getClassFeatureByName('Runic Repertoire')?.description ?? '';
        const it = getClassFeatureDescriptionIt('Runic Repertoire') ?? '';
        for (const [html, language] of [[en, 'en'], [it, 'it']] as const) {
            expect(html.length, language).toBeGreaterThan(0);
            const blocks = parseDescriptionBlocks(html, language, 5);
            const table = blocks.find(b => b.type === 'table');
            expect(table, language).toBeTruthy();
            if (table?.type === 'table') {
                expect(table.rows.length).toBeGreaterThan(10);
                expect(table.rows[0].every(cell => cell.header)).toBe(true);
            }
        }
    });

    it('IT: l\'etichetta «Tiro salvezza» in grassetto non si ripete davanti al @Check (revisione #479, M1)', () => {
        const blocks = parseDescriptionBlocks('<p><strong>Tiro salvezza</strong> @Check[fortitude|dc:19]; <strong>Insorgenza</strong> 1 minuto</p>', 'it');
        const text = blocks[0].type === 'paragraph' ? stripEmphasis(blocks[0].text) : '';
        expect(text).toBe('Tiro salvezza su Tempra CD 19; Insorgenza 1 minuto');
    });

    it('IT: un @Check a inizio paragrafo o di voce d\'elenco ha la maiuscola (revisione #479, B2)', () => {
        const blocks = parseDescriptionBlocks('<p>Effetto: Bobina</p><p>@Check[reflex|dc:17|basic] contro il fulmine</p><ul><li>Primo punto</li><li>@Check[will|dc:20] o spaventato</li></ul>', 'it');
        const texts = blocks.flatMap(b => b.type === 'paragraph' ? [stripEmphasis(b.text)] : b.type === 'list' ? b.items.map(i => stripEmphasis(i.text)) : []);
        expect(texts).toContain('Tiro salvezza base su Riflessi CD 17 contro il fulmine');
        expect(texts).toContain('Tiro salvezza su Volontà CD 20 o spaventato');
    });
});

describe('splitEmphasis', () => {
    it('splits runs and ignores unbalanced markers', () => {
        expect(splitEmphasis(`a ${BOLD_OPEN}b${BOLD_CLOSE} ${ITALIC_OPEN}c${BOLD_CLOSE}`)).toEqual([
            { text: 'a ', bold: false, italic: false },
            { text: 'b', bold: true, italic: false },
            { text: ' ', bold: false, italic: false },
            { text: 'c', bold: false, italic: true },
        ]);
        expect(blocksToPlainText(parseDescriptionBlocks('<p><strong>x</strong> y</p>'))).toBe('x y');
    });
});

describe('RichDescription', () => {
    it('renders real elements and no raw markup from the source', () => {
        const markup = renderToStaticMarkup(createElement(RichDescription, {
            language: 'en',
            html: '<h2>Title</h2><p onclick="x()">Hello <strong>bold</strong></p><ul><li>One</li></ul><table><tr><th>A</th></tr><tr><td>1</td></tr></table><p><strong>Success</strong> You win. <strong>Failure</strong> You lose.</p>',
        }));
        expect(markup).toContain('<h3 class="rich-description-heading">Title</h3>');
        expect(markup).toContain('<strong>bold</strong>');
        expect(markup).toContain('<ul class="rich-description-list">');
        expect(markup).toContain('<table class="rich-description-table">');
        expect(markup).toContain('degree-label degree-good');
        expect(markup).toContain('degree-label degree-bad');
        expect(markup).not.toContain('onclick');
    });

    it('shows the fallback text when the description is empty', () => {
        expect(renderToStaticMarkup(createElement(RichDescription, { html: '', language: 'it', empty: 'Nessuna descrizione' }))).toContain('Nessuna descrizione');
    });

    it('draws the Foundry action symbol as the cost icon, never as the bare letter (QA creature T5-T15, FL-6)', () => {
        const markup = renderToStaticMarkup(createElement(RichDescription, {
            language: 'it',
            html: '<p><strong>Attivazione</strong> <span class="action-glyph">2</span> visualizzazione, Interagire</p><p><strong>Attivazione</strong> <span class="action-glyph">R</span> visualizzazione</p>',
        }));
        expect(markup).toContain('Attivazione</span></strong> <svg');
        expect(markup.match(/<svg/g)).toHaveLength(2);
        expect(markup).toContain('data-icon="action-two"');
        expect(markup).toContain('data-icon="reaction"');
        expect(markup).not.toMatch(/<\/strong>\s*[2R]\s/);
        expect(markup).not.toMatch(/[-]/);
    });
});

describe('action glyphs', () => {
    it('every Foundry glyph letter becomes its cost; the plain text reads the symbols', () => {
        const text = (glyph: string) => blocksToPlainText(parseDescriptionBlocks(`<p>Attivazione <span class="action-glyph">${glyph}</span> comando</p>`, 'it'));
        expect(text('1')).toBe('Attivazione ◆ comando');
        expect(text('A')).toBe('Attivazione ◆ comando');
        expect(text('2')).toBe('Attivazione ◆◆ comando');
        expect(text('D')).toBe('Attivazione ◆◆ comando');
        expect(text('3')).toBe('Attivazione ◆◆◆ comando');
        expect(text('f')).toBe('Attivazione ◇ comando');
        expect(text('R')).toBe('Attivazione ⟲ comando');
        // a glyph text outside the known set stays readable
        expect(text('1 to 3')).toBe('Attivazione 1 to 3 comando');
    });

    it('splitEmphasis returns the glyph as its own segment, keeping the emphasis around it', () => {
        const [paragraph] = parseDescriptionBlocks('<p><strong>Attivazione <span class="action-glyph">r</span></strong> Interagire</p>', 'it');
        expect(paragraph.type).toBe('paragraph');
        const segments = splitEmphasis((paragraph as { text: string }).text);
        expect(segments).toContainEqual({ text: '', bold: true, italic: false, glyph: 'reaction' });
        expect(segments.map(s => s.text).join('')).toBe('Attivazione  Interagire');
    });
});

describe('QA n240 FL14: i nomi di incantesimo collegati (@UUID) sono in corsivo come quelli scritti', () => {
    it('Castigazione Divina: «Ferire» e «Guarire» in corsivo alla prima e alla seconda menzione', () => {
        const html = '<p>Quando lanci un incantesimo @UUID[Compendium.pf2e.spells-srd.Item.Harm] o @UUID[Compendium.pf2e.spells-srd.Item.Heal], puoi aggiungere il tuo tratto sacro. '
            + 'Ad esempio, potresti aggiungere il tratto sacro a un incantesimo <em>Guarire</em>.</p>';
        const [paragraph] = parseDescriptionBlocks(html, 'it');
        const segments = splitEmphasis((paragraph as { text: string }).text);
        const italic = segments.filter(s => s.italic).map(s => s.text.trim());
        expect(italic).toEqual(['Ferire', 'Guarire', 'Guarire']);
        expect(stripEmphasis((paragraph as { text: string }).text)).toContain('un incantesimo Ferire o Guarire, puoi');
    });

    it('un link già dentro <em> resta corsivo una volta sola; gli altri link (condizioni) non cambiano', () => {
        const [paragraph] = parseDescriptionBlocks('<p><em>@UUID[Compendium.pf2e.spells-srd.Item.Heal]</em> e @UUID[Compendium.pf2e.conditionitems.Item.Frightened]{Spaventato 1}</p>', 'it');
        const segments = splitEmphasis((paragraph as { text: string }).text);
        expect(segments.filter(s => s.italic).map(s => s.text)).toEqual(['Guarire']);
        expect(segments.some(s => !s.italic && s.text.includes('Spaventato 1'))).toBe(true);
    });
});

describe('QA n240: grado dell\'incantesimo e spazi dopo un @Check (Poltergeist Pernicioso)', () => {
    const assalto = '<p>infliggendo @Damage[(4 + floor((@item.rank - 4)/2))d10[void]] danni (tiro salvezza@Check[fortitude|name:Deathly Assault|traits:void|basic] ).</p>'
        + '<p>Le creature devono effettuare un tiro salvezza @Check[will|name:Frighten] , diventando @UUID[Compendium.pf2e.conditionitems.Item.Frightened]{Spaventate 2} in caso di fallimento.</p>';

    it('al grado dato i dadi sono calcolati: 4d10 al grado 4, 5d10 al grado 6', () => {
        expect(blocksToPlainText(parseDescriptionBlocks(assalto, 'it', undefined, undefined, 4))).toContain('infliggendo 4d10 danni da vuoto');
        expect(blocksToPlainText(parseDescriptionBlocks(assalto, 'it', undefined, undefined, 6))).toContain('infliggendo 5d10 danni da vuoto');
        // senza rango la formula resta descritta a parole (nessun numero inventato)
        expect(blocksToPlainText(parseDescriptionBlocks(assalto, 'it'))).toContain('grado dell\'incantesimo');
    });

    it('niente spazio prima della punteggiatura, «base» e parole staccate', () => {
        const text = blocksToPlainText(parseDescriptionBlocks(assalto, 'it', undefined, undefined, 4));
        expect(text).toContain('(tiro salvezza base su Tempra).');
        expect(text).toContain('tiro salvezza su Volontà, diventando Spaventate 2');
        expect(text).not.toMatch(/\s[,;.)]|salvezzasu/);
    });
});
