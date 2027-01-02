import { describe, it, expect } from 'vitest';
import { it as itDict } from './it';
import { en as enDict } from './en';
import { dictionaryStrings, flattenStrings, listItalianJsonFiles, readJsonFile, type ItalianString } from './glossarioLib';
import { findFeetDistances } from './regoleTestoIt';

/**
 * Scansione dei testi italiani (pezzo di SF-L9).
 *
 * 1. BLOCCANTE: in `src/i18n/it.ts` nessuna distanza in piedi («30 ft», «5 piedi», «30-foot»):
 *    in italiano le distanze sono in metri (1,5 m = 5 ft; decisione utente 2026-11-15).
 *    Eccezioni solo in `FT_ECCEZIONI`, ognuna con motivo.
 * 2. RAPPORTO (non bloccante): stringhe IT identiche all'EN e lunghe più di 2 parole, probabili testi
 *    non tradotti. Lista completa con `SCAN_IT_REPORT=1 npx vitest run src/i18n/scansioneIt.test.ts`.
 * 3. RAPPORTO (non bloccante): stessa scansione «ft» sui `src/data/i18n/*.it.json` (conteggio).
 */

// ---------------------------------------------------------------------------------------------
// Distanze in piedi
// ---------------------------------------------------------------------------------------------

/** Eccezioni volute: chiave di `it.ts` → motivo. Oggi vuota: nessuna distanza in piedi voluta. */
const FT_ECCEZIONI: Record<string, string> = {};

describe('scansione IT: distanze in piedi (funzione)', () => {
    it('riconosce ft / feet / foot / piedi dopo un numero', () => {
        expect(findFeetDistances('velocità 30 ft')).toEqual(['30 ft']);
        expect(findFeetDistances('emanazione di 10ft')).toEqual(['10ft']);
        expect(findFeetDistances('un raggio di 5 piedi')).toEqual(['5 piedi']);
        expect(findFeetDistances('2,5 feet di distanza')).toEqual(['2,5 feet']);
        expect(findFeetDistances('una scarica di 30-foot')).toEqual(['30-foot']);
        expect(findFeetDistances('FT 60 FT e 15 Ft.')).toEqual(['60 FT', '15 Ft']);
    });

    it('non scatta sui metri né sulle parole che contengono «ft» o «feet»', () => {
        expect(findFeetDistances('velocità 9 m')).toEqual([]);
        expect(findFeetDistances('Emanazione di 1,5 m')).toEqual([]);
        expect(findFeetDistances('ft')).toEqual([]);
        expect(findFeetDistances('1 software, 2 left, 3 feetless')).toEqual([]);
        expect(findFeetDistances('Livello 3 piedistallo')).toEqual([]);
    });

    it('ignora le annotazioni Foundry (@Template[...])', () => {
        expect(findFeetDistances('Emanazione @Template[type:emanation|distance:30 ft] di 9 m')).toEqual([]);
    });
});

describe('scansione IT: it.ts senza distanze in piedi', () => {
    const found = dictionaryStrings(itDict).flatMap((s) => {
        const hits = findFeetDistances(s.text);
        return hits.length > 0 && !(s.key in FT_ECCEZIONI) ? [`${s.key}: «${hits.join('», «')}» in «${s.text}»`] : [];
    });

    it('nessuna distanza in piedi: usa i metri (1,5 m = 5 ft), vedi docs/GLOSSARIO-IT.md', () => {
        expect(found).toEqual([]);
    });

    it('ogni eccezione ha un motivo e punta a una chiave che contiene ancora una distanza in piedi', () => {
        for (const [key, motivo] of Object.entries(FT_ECCEZIONI)) {
            expect(motivo.length, key).toBeGreaterThan(10);
            expect(findFeetDistances(itDict[key] ?? ''), `${key}: eccezione obsoleta`).not.toEqual([]);
        }
    });
});

// ---------------------------------------------------------------------------------------------
// Retaggio e aumenti di caratteristica (glossario righe «Heritage» e «attribute boost»)
// ---------------------------------------------------------------------------------------------

/**
 * Heritage = «Retaggio» (mai «eredità») e (attribute) boost = «aumento di caratteristica» (mai
 * «incremento», e «potenziamento» è la runa potency). Il controllo guarda le chiavi UI di `it.ts` il
 * cui testo EN dice heritage / boost. `eredità` resta valida per Inheritance / Heirloom / Legacy.
 */
const ERED = /eredit/i;
const INCREMENTO_O_POTENZIAMENTO = /increment[oi]\b|potenziament[oi]\b/i;

/** Chiavi con «boost» in EN che NON sono aumenti di caratteristica (potenziamenti di classe, eidolon, alchimista…). */
const BOOST_NON_CARATTERISTICA = /^(lightMortar\.|invBoost\.|invDistract\.|eidolon\.|alchemist\.boost|customSlots\.)/;

export function findHeritageBoostViolations(
    itStrings: Record<string, string>,
    enStrings: Record<string, string>,
): string[] {
    const out: string[] = [];
    for (const [key, itText] of Object.entries(itStrings)) {
        const enText = enStrings[key];
        if (typeof itText !== 'string' || typeof enText !== 'string') continue;
        if (/heritage/i.test(enText) && ERED.test(itText)) {
            out.push(`${key}: «eredità» per heritage, usa «retaggio» (${itText})`);
        }
        if (/\bboosts?\b/i.test(enText) && !BOOST_NON_CARATTERISTICA.test(key) && INCREMENTO_O_POTENZIAMENTO.test(itText)) {
            out.push(`${key}: «incremento/potenziamento» per boost, usa «aumento» (${itText})`);
        }
    }
    return out;
}

describe('scansione IT: retaggio e aumenti (funzione)', () => {
    it('segnala «eredità» dove l\'EN dice heritage e «incremento/potenziamento» dove dice boost', () => {
        expect(findHeritageBoostViolations({ 'a.b': 'Talento di eredità' }, { 'a.b': 'Heritage Feat' })).toHaveLength(1);
        expect(findHeritageBoostViolations({ 'a.b': 'Incrementi di caratteristica' }, { 'a.b': 'Attribute Boosts' })).toHaveLength(1);
        expect(findHeritageBoostViolations({ 'a.b': 'Incremento di caratteristica' }, { 'a.b': 'Attribute Boost' })).toHaveLength(1);
        expect(findHeritageBoostViolations({ 'a.b': 'Un potenziamento libero' }, { 'a.b': 'One free boost' })).toHaveLength(1);
    });

    it('non scatta su retaggio/aumento né su Inheritance, range increment o boost di classe', () => {
        expect(findHeritageBoostViolations({ 'a.b': 'Talento di retaggio' }, { 'a.b': 'Heritage Feat' })).toEqual([]);
        expect(findHeritageBoostViolations({ 'a.b': 'Aumenti di caratteristica' }, { 'a.b': 'Attribute Boosts' })).toEqual([]);
        expect(findHeritageBoostViolations({ 'a.b': 'Eredità dello Studioso' }, { 'a.b': "Scholar's Inheritance" })).toEqual([]);
        expect(findHeritageBoostViolations({ 'a.b': 'Incremento di gittata' }, { 'a.b': 'Range increment' })).toEqual([]);
        expect(findHeritageBoostViolations({ 'lightMortar.boost': 'Potenziamento Offensivo' }, { 'lightMortar.boost': 'Offensive Boost' })).toEqual([]);
    });
});

describe('scansione IT: it.ts usa «retaggio» e «aumento di caratteristica»', () => {
    it('nessuna chiave heritage con «eredità», nessuna chiave boost con «incremento/potenziamento»', () => {
        expect(findHeritageBoostViolations(itDict, enDict)).toEqual([]);
    });
});

// ---------------------------------------------------------------------------------------------
// Rapporti non bloccanti
// ---------------------------------------------------------------------------------------------

/** Chiavi con testo identico all'EN voluto (nomi propri, sigle, termini lasciati in inglese): chiave → motivo. */
const IDENTICHE_ECCEZIONI: Record<string, string> = {
    'biography.birthplacePlaceholder': 'Segnaposto con nomi propri di Golarion (Magnimar, Sandpoint, Westcrown): restano in originale',
};

/** Parole = sequenze con almeno una lettera, tolti i segnaposto `{x}`. */
function wordCount(text: string): number {
    return text
        .replace(/\{[^}]*\}/g, ' ')
        .split(/\s+/)
        .filter((w) => /\p{L}/u.test(w)).length;
}

export function findIdenticalToEnglish(it: Record<string, string>, en: Record<string, string>, exceptions: Record<string, string>): string[] {
    return Object.keys(it)
        .filter((k) => !(k in exceptions) && typeof en[k] === 'string' && it[k].trim() === en[k].trim() && wordCount(it[k]) > 2)
        .sort();
}

describe('scansione IT: rapporto stringhe identiche all\'EN (non bloccante)', () => {
    it('riconosce una stringa identica lunga più di 2 parole, non una breve né un segnaposto', () => {
        const itD = { a: 'This is untranslated', b: 'Mana pool', c: '{n} {unit}', d: 'Tradotto bene qui', e: 'Same text here' };
        const enD = { a: 'This is untranslated', b: 'Mana pool', c: '{n} {unit}', d: 'Translated well here', e: 'Same text here' };
        expect(findIdenticalToEnglish(itD, enD, {})).toEqual(['a', 'e']);
        expect(findIdenticalToEnglish(itD, enD, { e: 'voluto: esempio' })).toEqual(['a']);
    });

    // Soglia che può solo scendere (B12): oggi 0. Una stringa nuova identica all'EN fa fallire il test: o si traduce,
    // o si aggiunge a IDENTICHE_ECCEZIONI con il motivo. Mai alzare questo numero.
    const SOGLIA_IDENTICHE = 0;

    it('le stringhe IT identiche all\'EN (> 2 parole) non superano la soglia (lista completa con SCAN_IT_REPORT=1)', () => {
        const list = findIdenticalToEnglish(itDict, enDict, IDENTICHE_ECCEZIONI);
        console.info(`[scansione IT] stringhe IT identiche all'EN, > 2 parole: ${list.length}`);
        if (process.env.SCAN_IT_REPORT) {
            console.info(list.map((k) => `${k}\t${itDict[k]}`).join('\n'));
        }
        expect(list, `stringhe identiche all'EN oltre la soglia ${SOGLIA_IDENTICHE}: ${list.join(', ')}`).toHaveLength(SOGLIA_IDENTICHE);
    });

    it('le eccezioni ancora servono (la chiave è identica all\'EN e lunga)', () => {
        for (const [key, motivo] of Object.entries(IDENTICHE_ECCEZIONI)) {
            expect(motivo.length, key).toBeGreaterThan(10);
            expect(findIdenticalToEnglish(itDict, enDict, {}), `${key}: eccezione obsoleta`).toContain(key);
        }
    });
});

describe('scansione IT: distanze in piedi nei JSON italiani (non bloccante)', () => {
    it('conta le occorrenze per file (lista con SCAN_IT_REPORT=1) senza mai fallire', () => {
        const perFile: Record<string, { stringhe: number; esempi: string[] }> = {};
        for (const file of listItalianJsonFiles()) {
            const strings: ItalianString[] = flattenStrings(readJsonFile(file), file);
            for (const s of strings) {
                const hits = findFeetDistances(s.text);
                if (hits.length === 0) continue;
                const entry = (perFile[file] ??= { stringhe: 0, esempi: [] });
                entry.stringhe += 1;
                if (entry.esempi.length < 3) entry.esempi.push(`${s.key}: ${hits[0]}`);
            }
        }
        const totale = Object.values(perFile).reduce((n, f) => n + f.stringhe, 0);
        console.info(
            `[scansione IT] stringhe con distanze in piedi nei JSON italiani: ${totale} ` +
                `(${Object.entries(perFile)
                    .map(([f, v]) => `${f.split('/').pop()}: ${v.stringhe}`)
                    .join(', ')})`,
        );
        if (process.env.SCAN_IT_REPORT) {
            console.info(JSON.stringify(perFile, null, 2));
        }
        expect(totale).toBeGreaterThanOrEqual(0);
    });
});
