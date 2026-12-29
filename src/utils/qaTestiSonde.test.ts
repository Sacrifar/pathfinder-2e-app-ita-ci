/**
 * Le sonde di scripts/qa cercano comandi e finestre dell'app anche per testo: quando un nome cambia non trovano più il comando o,
 * se la ricerca ha un'alternativa, passano senza provarlo (QA 28: «Retaggio», «Aumenti di caratteristica», «Talento generale»).
 * Qui: le chiavi dei dizionari che usano esistono, e nel loro codice non ci sono i nomi di prima. L'elenco dei nomi di prima è
 * quello dei testi (`glossario-vietati.json`, voci «…-precedenti»): un nome fuori da lì non viene riconosciuto.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { testo, voce } from '../../scripts/qa/testi-app.mjs';
import { en } from '../i18n/en';
import vietati from '../i18n/glossario-vietati.json';
import { it as italiano } from '../i18n/it';

const CARTELLA = join(process.cwd(), 'scripts', 'qa');

const sonde = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(voceDir => {
    const percorso = join(dir, voceDir.name);
    if (voceDir.isDirectory()) return sonde(percorso);
    return voceDir.name.endsWith('.mjs') ? [percorso] : [];
});

/** Le righe di codice, senza commenti; `\s*` delle espressioni vale uno spazio. */
const righe = (sorgente: string): string[] => sorgente.split(/\r?\n/)
    .map(riga => riga.replace(/^\s*(?:\/\/|\/?\*).*$/, '').replace(/\s\/\/ .*$/, '').replace(/\\s[*+]?/g, ' '));

/**
 * Nomi di prima che nei testi del gioco sono ancora parole buone, e quindi non stanno fra i termini vietati: qui si guardano solo
 * all'inizio di un testo cercato.
 */
const ETICHETTE_DI_PRIMA = /['"`/^(|]\s*(?:Retagg(?:io|i)|RETAGGI?O?|Talento (?:di|del) retaggio|Retroscena|RETROSCENA|Regala|Incrementi caratteristica|Condizione \(modificatore opzionale)(?![a-zà-ù])|Mutaforma\s*—/;
const PRECEDENTI = vietati.terms.filter(termine => termine.id.endsWith('-precedenti'))
    .map(termine => new RegExp(termine.pattern, ('flags' in termine ? termine.flags ?? '' : '').replace('g', '')));

/** Il gruppo più interno con alternative, `(a|b)` o `(?:a|b)`; l'«oppure» del codice (`||`) non conta. */
const GRUPPO = /(?<!\\)\((?:\?:)?([^()|]*(?:(?<!\|)\|(?!\|)[^()|]*)+)\)/;
/** La riga con un'alternativa per volta: `talento (di classe|generale)` contiene «talento generale» solo così. */
const varianti = (riga: string): string[] => {
    const gruppo = GRUPPO.exec(riga);
    if (!gruppo) return [riga];
    const [intero, alternative] = gruppo;
    return alternative.split('|').flatMap(una => varianti(riga.slice(0, gruppo.index) + una + riga.slice(gruppo.index + intero.length)));
};

const superato = (testoCercato: string): boolean => ETICHETTE_DI_PRIMA.test(testoCercato)
    // anche in minuscolo: le sonde scrivono spesso le etichette come si vedono, in maiuscolo
    || PRECEDENTI.some(nome => nome.test(testoCercato) || nome.test(testoCercato.toLowerCase()));

const superati = (sorgente: string): string[] => righe(sorgente)
    .filter(riga => [riga, ...varianti(riga)].some(superato)).map(riga => riga.trim().slice(0, 140));

describe('testi dell\'app cercati dalle sonde di QA', () => {
    const file = sonde(CARTELLA).map(percorso => ({ nome: relative(CARTELLA, percorso), sorgente: readFileSync(percorso, 'utf8') }));

    it('riconosce i nomi di prima e lascia stare quelli di oggi', () => {
        for (const riga of ['carta(/^\\s*RETAGGIO/i)', 'carta(/AUMENTI DI CARATTERISTICA/i)', 'carta(/Talento di retaggio/i)', 'choice(page, /Talento generale|General Feat/i)',
            'filter({ hasText: /Mutaforma\\s*—\\s*Scelta/i })', 'name: /^Regala$/']) expect(superati(riga), riga).toHaveLength(1);
        expect(superati("// carta(/^\\s*RETAGGIO/i)\ncarta(/Talento generico/i)\nmodale('scegli-retaggio', G)\nclic(voce('builder.heritage'))")).toEqual([]);
    });

    it('riconosce un nome di prima spezzato in un\'alternativa (le righe che al QA 28 saltavano il passo in silenzio)', () => {
        for (const riga of [
            ".filter({ hasText: /talento (di classe|generale)/i }).first().click({ timeout: 8000 });",
            'const SLOT = /Talento (di classe|di stirpe|di abilità|generale)/i;',
            'carta(/^\\s*(?:Aumenti|Incrementi) di (?:livello|caratteristica)/i)',
            "getByRole('tab', { name: 'Incrementi caratteristica' }).click()",
        ]) expect(superati(riga), riga).toHaveLength(1);
        expect(superati("clic(/Talento (di classe|di stirpe|generico)/i)\nif (a || (b && c)) tab(/Incrementi (attributo|abilità)/)")).toEqual([]);
    });

    it('nessuna sonda cerca un nome che l\'app non usa più', () => {
        expect(file.length).toBeGreaterThan(30);
        expect(file.flatMap(({ nome, sorgente }) => superati(sorgente).map(riga => `${nome}: ${riga}`))).toEqual([]);
    });

    it('le chiavi usate con testo() e voce() esistono in italiano e in inglese', () => {
        const usate = file.filter(({ nome }) => nome !== 'testi-app.mjs').flatMap(({ nome, sorgente }) =>
            [...righe(sorgente).join('\n').matchAll(/\b(?:testo|voce)\(\s*(\[[^\]]*\]|'[^']+')/g)]
                .flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(k => ({ nome, chiave: k[1] }))))
            .filter(({ chiave }) => /^[a-zA-Z]+\./.test(chiave));
        expect(usate.length).toBeGreaterThan(10);
        expect(usate.filter(({ chiave }) => !italiano[chiave] || !en[chiave])).toEqual([]);
    });

    it('voce() riconosce la chiave nelle due lingue, senza maiuscole; una chiave tolta fa fallire', () => {
        expect(voce('builder.heritage', { inizio: true }).test(` ${italiano['builder.heritage'].toUpperCase()} Nano`)).toBe(true);
        expect(voce('builder.heritage', { intero: true }).test(en['builder.heritage'])).toBe(true);
        expect(voce('builder.heritage', { intero: true }).test(italiano['builder.heritageFeat'])).toBe(false);
        expect(voce('rest.takeLongRest').test(italiano['rest.takeLongRest'])).toBe(true);
        expect(() => testo('builder.chiaveTolta')).toThrow('builder.chiaveTolta');
    });
});
