import { beforeAll, describe, expect, it } from 'vitest';
import { getGear, getFeats, getSpells, stripHtml } from '../data/pf2e-loader';
import { contentTranslationFiles, loadContentTranslations } from '../data/i18n';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';
import { cleanAndParseDescription } from './pf2eAnnotationParser';
import { stripFoundryUiNotes } from './foundryUiNotes';

/**
 * QA n241, FL13: le note di Foundry sulla sua interfaccia («drag the spell from the compendium…», «Select the apex attribute on the
 * details tab…») spariscono da tutte le rese, in inglese e in italiano; le altre note restano.
 */
const WAND_EN = '<p><strong>Effect</strong> You Cast the Spell.</p>\n<hr />\n<p><em>Note: To create a scroll or wand of a specific spell, drag the spell from the compendium or compendium browser into the inventory of a PC, NPC, or loot actor.</em></p>';
const UI_WORDS = /compendium browser|dal compendio|dal browser de|details tab of this item|drag the spell/i;

describe('note di Foundry sull\'interfaccia (QA n241, FL13)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('toglie la nota (e la linea che la precede), lascia il resto', () => {
        expect(stripFoundryUiNotes(WAND_EN)).toBe('<p><strong>Effect</strong> You Cast the Spell.</p>\n');
        expect(stripFoundryUiNotes('<p>A</p><hr /><p><em>Note: Select the apex attribute on the details tab of this item.</em></p>')).toBe('<p>A</p>');
        for (const it of [
            "<p><em>Nota: per creare una pergamena o una bacchetta di un incantesimo specifico, trascina l'incantesimo dal compendio o dal browser del compendio nell'inventario di un PG, PNG o loot actor.</em></p>",
            "<p><em>Nota: Per creare una pergamena o una bacchetta di un incantesimo specifico, trascina l'incantesimo dal compendio o dal browser dei compendi nell'inventario di un PG.</em></p>",
            "<p><em>Nota: per creare una pergamena o una bacchetta di un incantesimo specifico, trascina l'incantesimo dal compendio o dal navigatore del compendio nell'inventario di un PG.</em></p>",
        ]) expect(stripFoundryUiNotes(`<p>B</p>${it}`)).toBe('<p>B</p>');
        // le note sull'oggetto restano
        const price = '<p><em>Nota: Paizo non ha fornito un prezzo per questo oggetto, quindi lo abbiamo fissato per un oggetto monouso di livello 18.</em></p>';
        expect(stripFoundryUiNotes(price)).toBe(price);
        expect(stripFoundryUiNotes('<p>Niente note</p>')).toBe('<p>Niente note</p>');
    });

    it('nessuna resa di oggetti, incantesimi e talenti mostra la nota (EN e IT)', () => {
        const texts: Array<[string, string, boolean]> = [
            ...[...getGear(), ...getSpells(), ...getFeats()].map(e => [e.name, e.rawDescription || e.description, false] as [string, string, boolean]),
            ...(['equipment', 'spell', 'feat'] as const).flatMap(c => Object.entries(contentTranslationFiles[c].descriptions).map(([id, html]) => [`${c} ${id}`, html, true] as [string, string, boolean])),
        ];
        const withNote = texts.filter(([, html]) => /<em>\s*Not[ea]\s*:[^<]*(?:compendi|details tab)/i.test(html));
        // autocontrollo: le 19 bacchette e pergamene in inglese (la nota dei 6 oggetti eroici sta solo in description.gm, già tolto), e le loro traduzioni
        expect(withNote.length).toBeGreaterThanOrEqual(30);
        const found: string[] = [];
        for (const [label, html, italian] of withNote) {
            const lang = italian ? 'it' : 'en';
            for (const [how, rendered] of [
                ['semplice', stripHtml(html, italian)],
                ['pulita', cleanAndParseDescription(html, lang)],
                ['ricca', blocksToPlainText(parseDescriptionBlocks(html, lang))],
            ] as const) if (UI_WORDS.test(rendered)) found.push(`${label} [${how}]`);
        }
        expect(found).toEqual([]);
    });
});
