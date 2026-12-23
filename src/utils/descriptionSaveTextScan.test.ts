import { beforeAll, describe, expect, it } from 'vitest';
import { cleanDescriptionForDisplay, getActions, getFeats, getGear, getSpells, stripHtml } from '../data/pf2e-loader';
import { cleanCreatureText } from './foundryCreatureToGMMonster';
import { contentTranslationFiles, loadContentTranslations, type ContentCategory } from '../data/i18n';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';

/**
 * QA n240 (Corno della Ruggine, Poltergeist Pernicioso): the words of a saving throw in every description, EN and IT, in both renderings
 * (plain text of the loader, `stripHtml`: Browse lists, previews; rich view, `parseDescriptionBlocks`: the details):
 *   - the numeric DC of a save @Check (`dc:19`) is said («CD 19» / «DC 19»); before the fix the plain text dropped it;
 *   - no glued «salvezzasu» / «salvezzabase» (a translation without a space before the annotation);
 *   - no space before the punctuation right after a save («su Tempra )», «su Volontà ,»).
 */
interface Text { label: string; html: string; italian: boolean }

const SAVE_CHECK = /@Check\[(?:type:)?(?:fortitude|reflex|will)\b([^\]]*)\](\{[^}]*\})?/g;

/** Numeric DCs of the save @Checks without a display label (a label wins, as in Foundry, and may say anything). */
function numericSaveDcs(html: string): string[] {
    const dcs: string[] = [];
    for (const m of html.matchAll(SAVE_CHECK)) {
        if (m[2]?.slice(1, -1).trim()) continue;
        const dc = /\|dc:(\d+)(?:\||$)/.exec(m[1])?.[1];
        if (dc) dcs.push(dc);
    }
    return dcs;
}

function issues({ label, html, italian }: Text, rendered: string, how: string): string[] {
    const out: string[] = [];
    const word = italian ? 'CD' : 'DC';
    for (const dc of numericSaveDcs(html)) if (!new RegExp(`\\b${word} ${dc}\\b`).test(rendered)) out.push(`${label} [${how}]: manca «${word} ${dc}»`);
    const glued = /salvezza(?:su|base)\b/.exec(rendered);
    if (glued) out.push(`${label} [${how}]: «${rendered.slice(Math.max(0, glued.index - 30), glued.index + 30)}»`);
    const spaced = italian ? /(?:su (?:Tempra|Riflessi|Volontà)|CD \d+)[ \t]+[,;)]/.exec(rendered) : /\bsave(?: DC \d+)?[ \t]+[,;)]/.exec(rendered);
    if (spaced) out.push(`${label} [${how}]: spazio prima della punteggiatura «${rendered.slice(Math.max(0, spaced.index - 30), spaced.index + 30)}»`);
    // revisione #485: le parole dette due volte (B1 «Tiro salvezza tiro salvezza», B3 «su Riflessi CD 19 su Riflessi», B2 «CD 25 con CD 25»)
    const repeated = italian
        ? /salvezza\s+tiro\s+salvezza|\bsu (Tempra|Riflessi|Volontà)(?: CD \d+)?\s+(?:su|di) \1(?![\p{L}])|\bCD (\d+)\s+(?:con\s+(?:la\s+)?)?CD \2\b/iu.exec(rendered)
        : /\bsave\s+saving throw\b|\bSaving Throw\s+(?:basic\s+)?(?:Fortitude|Reflex|Will)\s+save\b|\bDC (\d+)\s+(?:with\s+(?:a\s+)?)?DC \1\b/i.exec(rendered);
    if (repeated) out.push(`${label} [${how}]: parole ripetute «${rendered.slice(Math.max(0, repeated.index - 30), repeated.index + repeated[0].length + 20)}»`);
    return out;
}

/** Issues of the texts with a save @Check, and how many such texts there were (a scan over nothing must not pass). */
function scan(texts: Text[]): { scanned: number; withDc: number; found: string[] } {
    const withSave = texts.filter(t => /@Check\[(?:type:)?(?:fortitude|reflex|will)\b/.test(t.html));
    return {
        scanned: withSave.length,
        withDc: withSave.filter(t => numericSaveDcs(t.html).length > 0).length,
        found: withSave.flatMap(t => [
            ...issues(t, stripHtml(t.html, t.italian), 'semplice'),
            ...issues(t, blocksToPlainText(parseDescriptionBlocks(t.html, t.italian ? 'it' : 'en')), 'ricca'),
            // terza resa (revisione #487 B1): EquipmentBrowser, CraftingPanel, ItemActivationsSection, ConditionBrowser, ImpulseDetailModal
            ...issues(t, cleanDescriptionForDisplay(t.html, t.italian ? 'it' : 'en'), 'display'),
        ]),
    };
}
const expectClean = (texts: Text[], minScanned: number, minWithDc: number) => {
    const { scanned, withDc, found } = scan(texts);
    expect(found).toEqual([]);
    expect(scanned).toBeGreaterThanOrEqual(minScanned);
    expect(withDc).toBeGreaterThanOrEqual(minWithDc);
};

const english = (entities: Array<{ name: string; description: string; rawDescription?: string }>): Text[] =>
    entities.map(e => ({ label: `${e.name} [en]`, html: e.rawDescription || e.description, italian: false }));
const italian = (category: ContentCategory): Text[] =>
    Object.entries(contentTranslationFiles[category].descriptions).map(([id, html]) => ({ label: `${category} ${id} [it]`, html, italian: true }));

describe('testo dei tiri salvezza in tutte le descrizioni (QA n240)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('la guardia vede i difetti di prima (testo semplice del Poltergeist Pernicioso e del Tetano)', () => {
        const polter: Text = { label: 'x', html: '(tiro salvezza@Check[fortitude|basic] ) @Check[will] , e', italian: true };
        expect(issues(polter, '(tiro salvezzasu Tempra ) tiro salvezza su Volontà , e', 'vecchio')).toHaveLength(2);
        const tetano: Text = { label: 'x', html: '<strong>Tiro salvezza</strong> @Check[fortitude|dc:19|showDC:all]', italian: true };
        expect(issues(tetano, 'Tiro salvezza su Tempra', 'vecchio')).toEqual(['x [vecchio]: manca «CD 19»']);
        expect(issues({ ...tetano, italian: false }, 'Saving Throw Fortitude save', 'vecchio')).toEqual([
            'x [vecchio]: manca «DC 19»',
            'x [vecchio]: parole ripetute «Saving Throw Fortitude save»',
        ]);
        expect(issues({ ...tetano, italian: false }, 'Saving Throw Fortitude DC 19', 'nuovo')).toEqual([]);
    });

    it('la guardia vede le parole ripetute trovate dalla revisione di #485 (B1, B2, B3)', () => {
        const t: Text = { label: 'x', html: '@Check[fortitude|dc:34]', italian: true };
        expect(issues(t, 'Mantide Tiro salvezza tiro salvezza su Tempra CD 34', 'vecchio')).toHaveLength(1);
        expect(issues({ ...t, html: '@Check[reflex|dc:19]' }, '(tiro salvezza base su Riflessi CD 19 su Riflessi)', 'vecchio')).toHaveLength(1);
        expect(issues({ ...t, html: '@Check[will|dc:25]' }, 'tiro salvezza su Volontà CD 25 con CD 25.', 'vecchio')).toHaveLength(1);
        // una doppia prova legittima non è un doppione
        expect(issues({ ...t, html: '@Check[reflex|dc:20]' }, 'tiro salvezza su Riflessi CD 20 o una prova di Acrobazia CD 20', 'nuovo')).toEqual([]);
    });

    it('i due testi di B1 e i sei di B3 escono giusti nelle due rese', () => {
        const desc = contentTranslationFiles.equipment.descriptions;
        const cases: Array<[string, string, RegExp]> = [
            ['spell', 'ExQk8AwDphmckEmZ', /Tiro salvezza su Tempra CD 29/],
            ['equipment', 'ChIhgRwtnhTukICY', /Tiro salvezza su Tempra CD 34/],
            ['equipment', '6o6zvitwlNHNaNJM', /tiro salvezza su Riflessi CD 45; questo/],
            ['equipment', '4CnzS57PB3Em02YN', /tiro salvezza su Volontà CD 25\./],
        ];
        for (const [category, id, expected] of cases) {
            const html = (category === 'spell' ? contentTranslationFiles.spell.descriptions : desc)[id];
            expect(html, `${category} ${id}`).toBeTruthy();
            for (const rendered of [stripHtml(html, true), blocksToPlainText(parseDescriptionBlocks(html, 'it'))]) {
                expect(rendered).toMatch(expected);
                expect(issues({ label: id, html, italian: true }, rendered, 'nuovo')).toEqual([]);
            }
        }
        for (const id of ['WdxabLnY4c5epMql', 'Q3cmIfjVVNWzyR2f', 'ergvi4pLRMndtiQj', 'eZximo6owpLhQPZ7', 'SQrkh42q3EYgygx8']) {
            expect(desc[id], id).toBeTruthy();
            expect(stripHtml(desc[id], true)).not.toMatch(/su Riflessi CD \d+ su Riflessi/);
        }
    });

    it('QA n241 FL12: Horn of Rust in inglese, «Saving Throw Fortitude DC 19» senza «save» ripetuto', () => {
        const horn = getGear().find(g => g.id === '4eC5wMw1vcDDgC4x');
        expect(horn).toBeTruthy();
        const html = horn!.rawDescription || horn!.description;
        for (const rendered of [stripHtml(html, false), blocksToPlainText(parseDescriptionBlocks(html, 'en')), cleanDescriptionForDisplay(html, 'en')]) {
            expect(rendered).toMatch(/Saving Throw Fortitude DC 19/);
            expect(issues({ label: 'Horn of Rust', html, italian: false }, rendered, 'nuovo')).toEqual([]);
        }
    });

    it('revisione #487 B1: il testo inglese delle creature (chiave delle traduzioni italiane) non cambia', () => {
        // cleanCreatureText passa da cleanAndParseDescription senza l'etichetta di cleanDescriptionForDisplay: le 246 voci dei
        // creatures-* scritte su «Saving Throw fortitude save DC N» devono restare agganciate
        const affliction = '<p><strong>Saving Throw</strong> @Check[fortitude|dc:19|showDC:all|traits:disease]</p>';
        expect(cleanCreatureText(affliction)).toBe('Saving Throw fortitude save DC 19');
        expect(cleanDescriptionForDisplay(affliction, 'en').trim()).toBe('Saving Throw Fortitude DC 19');
    });

    // soglie minime, poco sotto la misura del 2026-12-05 (descrizioni con un tiro salvezza / con una CD numerica, EN + IT):
    // incantesimi 80 / 26, talenti 768 / 2, equipaggiamento 2011 / 1936, azioni 150 / 0
    it('incantesimi', () => { expectClean([...english(getSpells()), ...italian('spell')], 70, 20); });
    it('talenti', () => { expectClean([...english(getFeats()), ...italian('feat')], 700, 1); });
    it('equipaggiamento', () => { expectClean([...english(getGear()), ...italian('equipment')], 1800, 1700); });
    it('azioni', () => { expectClean([...english(getActions()), ...italian('action')], 130, 0); });
});
