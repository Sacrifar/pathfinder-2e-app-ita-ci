/** QA n256: residui nei testi italiani delle creature, nomi dei diari appesi e formula dei dadi a scaglioni */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cleanAndParseDescription, parsePF2EAnnotations } from './pf2eAnnotationParser';
import { stripTrailingAbilityName } from './trailingAbilityName';

describe('«Effetto dell’incantesimo» e nomi del glossario in coda', () => {
    it('Kanya: toglie l’etichetta, ma lascia una frase che finisce col punto', () => {
        expect(stripTrailingAbilityName("Bonus di +2 invece di +1. Effetto dell'incantesimo: Inno di Coraggio (Kanya)", ['Coraggio della Musa']))
            .toBe('Bonus di +2 invece di +1.');
        expect(stripTrailingAbilityName("Poi vale l'Effetto dell'incantesimo: il bersaglio cade.", ['Coraggio'])).toContain('il bersaglio cade.');
    });

    it.each([
        ['entro 9 m. Percezione Tellurica', 'entro 9 m.'],
        ['tiro salvezza su Volontà CD 30 Presenza Spaventosa', 'tiro salvezza su Volontà CD 30'],
        ['60 (2 segmenti); Difese della Truppa', '60 (2 segmenti)'],
        ['(Aura, Magico) Telepatia', '(Aura, Magico)'],
        ['disattivata da fuoco. Rigenerazione', 'disattivata da fuoco.'],
    ])('toglie il nome incollato: %s', (testo, atteso) => {
        expect(stripTrailingAbilityName(testo, ['Altra Capacità'])).toBe(atteso);
    });

    it.each([
        'Il colpo infligge 2d6 danni più Afferrare',
        'che può usare solo per un Attacco di Opportunità',
        'come se usasse la capacità Fiuto',
        'Poi usa Calpestare.',
        'La ferita si chiude. Rigenerazione.',
        'Entro 9 m Fiuto.',
        'tiro salvezza su Volontà CD 30 Presenza Spaventosa.',
        'The creature uses Constrict. Regeneration',
    ])('lascia le frasi vere: %s', testo => {
        expect(stripTrailingAbilityName(testo, ['Altra Capacità'])).toBe(testo);
    });

    it('le 5 «Effetto:» in mezzo non sono più nei testi italiani, la chiave inglese le conserva', () => {
        for (const [file, label] of [['l01', 'Frost Vial'], ['l28', 'Frost Vial'], ['l48', 'Impersonated Ability'], ['l56', 'Aberrant Blood Magic']]) {
            const { entries } = JSON.parse(readFileSync(join(__dirname, '..', 'data', 'i18n', 'creatures-tranche-texts', `${file}.it.json`), 'utf8')) as { entries: { en: string; it: string }[] };
            const colpite = entries.filter(e => e.en.includes(`Effect: ${label}`));
            expect(colpite.length).toBeGreaterThan(0);
            for (const e of colpite) expect(e.it).not.toMatch(/Effetto: /);
        }
    });
});

const DIARIO = '@UUID[Compendium.pf2e.journals.JournalEntry.vx5.JournalEntryPage.K9K]';

describe('collegamento al diario in un paragrafo a sé', () => {
    const html = `<p>Ottieni l'azione.</p>\n<p>${DIARIO}{Taumaturgo}</p>`;

    it('in italiano sparisce dal testo reso', () => {
        expect(parsePF2EAnnotations(html, 'it')).not.toContain('Taumaturgo');
        expect(cleanAndParseDescription(html, 'it')).not.toContain('Taumaturgo');
    });

    it('in inglese il testo delle creature (chiave delle traduzioni) resta identico', () => {
        expect(cleanAndParseDescription(html.replace('Taumaturgo', 'Thaumaturge'), 'en')).toBe("Ottieni l'azione. Thaumaturge");
    });

    it('dentro una frase o come unico testo resta', () => {
        expect(parsePF2EAnnotations(`<p>Vedi ${DIARIO}{Taumaturgo}.</p>`, 'it')).toContain('Taumaturgo');
        expect(parsePF2EAnnotations(`<p>${DIARIO}{Taumaturgo}</p>`, 'it')).toContain('Taumaturgo');
    });
});

describe('dadi a scaglioni di livello', () => {
    const danno = '@Damage[(5+floor((@actor.level - 4)/2))d6|options:area-damage]';

    it('in italiano si legge come nel manuale', () => {
        expect(parsePF2EAnnotations(danno, 'it')).toContain('6d6 (+1d6 all’8° e poi ogni 2 livelli)');
        expect(parsePF2EAnnotations('@Damage[(6 + floor((@actor.level - 10) / 2))d6]', 'it')).toContain('6d6 (+1d6 ogni 2 livelli oltre il 10°)');
        expect(parsePF2EAnnotations(danno, 'it')).not.toContain('arrotondato');
    });

    it('in inglese la chiave resta com’era', () => {
        expect(parsePF2EAnnotations(danno, 'en')).toContain('(5 + half of (your level - 4) (rounded down))d6');
    });
});
