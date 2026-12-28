/**
 * QA n254: un collegamento a un effetto di Foundry dentro una frase mostra solo il nome tradotto, senza «Effetto: »;
 * un paragrafo (o una riga) che contiene solo il collegamento sparisce.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { stripHtml } from '../data/pf2e-loader';
import { cleanCreatureText } from './foundryCreatureToGMMonster';
import { cleanAndParseDescription } from './pf2eAnnotationParser';
import { parseDescriptionBlocks } from './richDescription';

const parse = (html: string) => cleanAndParseDescription(html, 'it').trim();
const SHOCK = '@UUID[Compendium.pf2e.feat-effects.Item.Effect: Surgical Shock (Failure)]';

describe('collegamenti agli effetti', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('nella frase: talento, incantesimo e oggetto col solo nome', () => {
        expect(parse(`Subisci ${SHOCK} ora.`)).toBe('Subisci Urto Chirurgico (Fallimento) ora.');
        expect(parse('Vedi @UUID[Compendium.pf2e.spell-effects.Item.Spell Effect: Aid] qui.')).not.toMatch(/Effetto|Aid/);
        expect(parse('Vedi @UUID[Compendium.pf2e.equipment-effects.Item.Effect: Blood-Drinker Blade] qui.'))
            .toBe('Vedi Lama Succhiasangue qui.');
    });

    it('l\'etichetta esplicita vince', () => {
        expect(parse('Sei in @UUID[Compendium.pf2e.feat-effects.Item.Effect: Emotional Fervor]{Fervore in corso}.'))
            .toBe('Sei in Fervore in corso.');
    });

    it.each([
        ['paragrafo', `<p>Prima.</p>\n<p>${SHOCK}</p>\n<p>Dopo.</p>`],
        ['più collegamenti e punteggiatura', `<p>Prima.</p><p>${SHOCK}, ${SHOCK}.</p><p>Dopo.</p>`],
        ['riga dopo <hr />', `<p>Prima.</p><hr />${SHOCK}<p>Dopo.</p>`],
    ])('da solo (%s) sparisce in tutte le rese italiane', (_caso, html) => {
        for (const out of [parse(html), stripHtml(html, true), JSON.stringify(parseDescriptionBlocks(html, 'it'))]) {
            expect(out).toContain('Dopo.');
            expect(out).not.toContain('Urto Chirurgico');
        }
    });

    // Il testo inglese di cleanCreatureText è la chiave delle traduzioni italiane delle creature: non deve cambiare
    it('creature: il testo inglese conserva il paragrafo e «Effect: » byte per byte', () => {
        expect(cleanCreatureText('<p>Roar.</p><p>@UUID[Compendium.pf2e.bestiary-effects.Item.Effect: Frightful Presence]</p>'))
            .toBe('Roar. Effect: Frightful Presence');
    });
});
