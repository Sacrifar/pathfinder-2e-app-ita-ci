/** QA n255: «sui/sulle» prima di un tiro salvezza e collegamenti agli effetti rimasti appesi dopo il punto */
import { describe, expect, it } from 'vitest';
import { cleanAndParseDescription, dropEffectOnlyParagraphs, parsePF2EAnnotations } from './pf2eAnnotationParser';

const EFFETTO = '@UUID[Compendium.pf2e.spell-effects.Item.Spell Effect: Acid Grip]';

describe('«sui» e «sulle» prima del tiro salvezza', () => {
    it.each(['sui', 'sulle'])('«tiro salvezza %s @Check» non raddoppia le parole', prep => {
        const out = parsePF2EAnnotations(`<p>danni con un tiro salvezza ${prep} @Check[reflex|basic] contro la CD.</p>`, 'it');
        expect(out).toContain('con un tiro salvezza base su Riflessi contro');
        expect(out).not.toContain(`salvezza ${prep}`);
    });
});

describe('collegamento a un effetto come ultima frase del paragrafo', () => {
    it.each(['.', '!', '?'])('dopo «%s» viene tolto', punto => {
        expect(dropEffectOnlyParagraphs(`<p>Bonus alle Velocità${punto} ${EFFETTO}</p>`)).toBe(`<p>Bonus alle Velocità${punto}</p>`);
    });

    it('anche con etichetta, punto finale e voce di elenco', () => {
        expect(dropEffectOnlyParagraphs(`<ul><li>Freddo. ${EFFETTO}{Stretta Acida}.</li></ul>`)).toBe('<ul><li>Freddo.</li></ul>');
    });

    it('dentro una frase resta', () => {
        for (const testo of [`<p>Ottieni ${EFFETTO}.</p>`, `<p>Fine. ${EFFETTO} dura 1 round.</p>`]) {
            expect(dropEffectOnlyParagraphs(testo)).toBe(testo);
        }
    });

    it('in italiano sparisce dal testo reso, in inglese la creatura resta com\'era', () => {
        const html = `<p>Bonus alle Velocità. ${EFFETTO}</p>`;
        expect(parsePF2EAnnotations(html, 'it')).not.toContain('Stretta Acida');
        expect(cleanAndParseDescription(html, 'en')).toContain('Acid Grip');
    });
});
