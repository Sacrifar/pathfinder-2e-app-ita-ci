import { describe, it, expect } from 'vitest';
import { it as itDict } from './it';
import glossary from './glossario-vietati.json';
import whitelistFile from './glossario-whitelist.json';
import {
    applyWhitelist,
    describeViolation,
    dictionaryStrings,
    findViolations,
    loadJsonStrings,
    type ItalianString,
    type TextRule,
    type WhitelistEntry,
} from './glossarioLib';

/**
 * K1b-3: caratteri sospetti nei testi italiani: «?» dentro una parola o dopo una cifra (accento,
 * trattino o «°» persi nella codifica), apostrofo al posto dell'accento, codifica corrotta.
 * Regole: glossario-vietati.json ("chars"); eccezioni: glossario-whitelist.json; docs/GLOSSARIO-IT.md.
 */
const CHARS = glossary.chars as unknown as TextRule[];
const CHAR_IDS = new Set(CHARS.map((r) => r.id));
const WHITELIST = (whitelistFile.entries as unknown as WhitelistEntry[]).filter((w) => CHAR_IDS.has(w.rule));

const sample = (text: string): ItalianString[] => [{ file: 'src/data/i18n/prova.it.json', key: 'descriptions/PROVA', text }];
const rules = (text: string) => findViolations(sample(text), CHARS).map((x) => x.rule);

describe('caratteri sospetti (funzione)', () => {
    it('«?» dentro una parola (accento o trattino perso)', () => {
        expect(rules('Attivazione?Oscurità per i Miei Nemici')).toEqual(['interrogativo-in-parola']);
        expect(rules('è molto più facile? Sì')).toEqual([]);
    });

    it('«?» dopo una cifra (ordinale perso)', () => {
        expect(rules('incantesimi di 3? grado o inferiore')).toEqual(['ordinale-perso']);
        expect(rules('Intensificato (5?)')).toEqual(['ordinale-perso']);
        expect(rules('incantesimi di 3° grado')).toEqual([]);
    });

    it("apostrofo al posto dell'accento", () => {
        expect(rules("perche' costa di piu'")).toEqual(['apostrofo-per-accento']);
        expect(rules("e' vero")).toEqual(['apostrofo-per-accento']);
        expect(findViolations(sample("perche' costa di piu'"), CHARS)[0].match).toBe("perche'");
    });

    it("i troncamenti veri non scattano: po', mo', di', fa' e gli elisi (l'ha, dell'incantesimo)", () => {
        expect(rules("un po' più veloce, a mo' di scudo, fa' attenzione, di' la verità")).toEqual([]);
        expect(rules("l'incantesimo dell'altro, un'altra volta, quest'anno")).toEqual([]);
    });

    it('apostrofo tipografico e maiuscole', () => {
        expect(rules('PERCHÉ non PERCHE’ costa')).toEqual(['apostrofo-per-accento']);
    });

    it('codifica corrotta (U+FFFD, mojibake)', () => {
        expect(rules('pi� facile')).toEqual(['codifica-corrotta']);
        expect(rules('piÃ¨ facile')).toEqual(['codifica-corrotta']);
        expect(rules('più facile')).toEqual([]);
    });

    it('ogni regola ha id univoco, motivo e una regex valida', () => {
        const ids = CHARS.map((r) => r.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const r of CHARS) {
            expect(r.motivo.length, r.id).toBeGreaterThan(10);
            expect(() => new RegExp(r.pattern, r.flags ?? ''), r.id).not.toThrow();
        }
    });
});

describe('caratteri sospetti nei testi attuali', () => {
    const violations = findViolations([...loadJsonStrings(), ...dictionaryStrings(itDict)], CHARS);
    const { unexpected, obsolete } = applyWhitelist(violations, WHITELIST);

    it('nessun carattere sospetto fuori dalla whitelist', () => {
        expect(unexpected.map(describeViolation)).toEqual([]);
    });

    it('la whitelist non contiene voci ormai corrette (da togliere)', () => {
        expect(obsolete).toEqual([]);
    });
});
