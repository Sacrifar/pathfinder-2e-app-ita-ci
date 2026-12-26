/**
 * Guardia (QA n253): nel dizionario italiano della UI i nomi delle condizioni sono maiuscoli (chiavi del GM comprese);
 * le parole usate in senso comune stanno nelle liste chiuse `SENSO_COMUNE*`.
 */
import { describe, expect, it } from 'vitest';
import { it as itDict } from './it';

const CONDIZIONI = /(?<![\p{L}])(?:accecat|abbagliat|affaticat|assordat|condannat|infiacchit|maldestr|nauseat|paralizzat|pietrificat|prosciugat|rallentat|spaventat|stordit|stupefatt|impreparat|occultat|immobilizzat|velocizzat|affascinat)[oaie](?![\p{L}])/gu;

/** Chiave → parole minuscole che lì non sono il nome di una condizione. */
const SENSO_COMUNE: Record<string, string[]> = {};

const voci = Object.entries(itDict as Record<string, string>);
const minuscole = (entries: [string, string][], pattern: RegExp, comuni: Record<string, string[]>) => entries
    .flatMap(([k, v]) => [...v.matchAll(pattern)]
        .filter(m => /^\p{Ll}/u.test(m[0]) && !comuni[k]?.includes(m[0]))
        .map(m => `${k}: ${m[0]}`));

/** QA n254: nel materiale del GM valgono anche i nomi che fuori da lì sono spesso parole comuni. */
const CONDIZIONI_GM = /(?<![\p{L}])(?:(?:afferrat|trattenut|nascost|rott|inosservat|individuat|amichevol|ostil|sanguinant)[oaie]|non individuat[oaie]|pron[oaie]|privo di sensi|priv[aie] di sensi)(?![\p{L}])/gu;
/** «PNG non ostile»: indole del personaggio, non l'atteggiamento della condizione. */
/** «Mostra nascosti»: righe dell'elenco tolte dal GM, non creature con la condizione Nascosto. */
const SENSO_COMUNE_GM: Record<string, string[]> = { 'gm.npcFieldHint': ['ostili'], 'gm.npcToggleHint': ['ostile'], 'gm.minion.showHidden': ['nascosti'] };
const delGm = voci.filter(([k]) => k.startsWith('gm.') || k.startsWith('gmCheat.'));

describe('condizioni maiuscole nel dizionario italiano', () => {
    it('nessun nome di condizione in minuscolo', () => {
        expect(minuscole(voci, CONDIZIONI, SENSO_COMUNE)).toEqual([]);
    });

    it('nelle chiavi del GM anche Afferrato, Nascosto, Rotto, Non Individuato…', () => {
        expect(minuscole(delGm, CONDIZIONI_GM, SENSO_COMUNE_GM)).toEqual([]);
    });

    it('tiri salvezza «su Tempra/Riflessi/Volontà», mai «di», «sui» o «sulla»', () => {
        const sbagliate = voci.filter(([, v]) => /tir[oi] salvezza(?: base)? (?:di|sul|sulla|sui) (?:Tempra|Riflessi|Volontà)/i.test(v)).map(([k]) => k);
        expect(sbagliate).toEqual([]);
    });

    it('«CD su Tempra/Riflessi/Volontà», mai «CD di», «della», «del», «dei» o «sulla»', () => {
        const sbagliate = voci.filter(([, v]) => /(?<![\p{L}])CD (?:di|della|del|dei|sulla|sul|sui) (?:Tempra|Riflessi|Volontà)/iu.test(v)).map(([k]) => k);
        expect(sbagliate).toEqual([]);
    });
});
