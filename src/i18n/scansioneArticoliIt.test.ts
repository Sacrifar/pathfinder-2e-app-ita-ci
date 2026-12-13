import { describe, it, expect } from 'vitest';
import { ITALIAN_TRANSLATIONS, agreeItalianArticleBeforeTemplate } from '../utils/pf2eAnnotationParser';
import { flattenStrings, listItalianJsonFiles, readJsonFile, type ItalianString } from './glossarioLib';

/**
 * Scansione degli articoli indeterminativi davanti ai segnaposto @Template nei testi IT (B588).
 *
 * Il loader accorda a render l'articolo davanti a @Template (B539, B588,
 * `agreeItalianArticleBeforeTemplate`), con o senza etichetta (`{esplosione di 3 m}`): «un @Template[line…]»
 * → «una linea», «un @Template[burst…]{esplosione…}» → «un'esplosione», «un'@Template[cone…]» → «un cono».
 * Restano sbagliati solo gli errori che il loader non può vedere: l'articolo scritto per esteso nel testo
 * («un esplosione») e i nomi di etichetta fuori dall'elenco chiuso di `italianArticles.ts`.
 *
 * Il nome reso è la prima parola dell'etichetta, se c'è, oppure `ITALIAN_TRANSLATIONS[forma]`.
 * Il controllo simula la correzione del loader e segnala l'articolo che resta disaccordato.
 * Un nome di genere non noto (`NOME_GENERE`) non viene controllato.
 * Vale per `src/data/i18n/*.it.json`; `it.ts` non contiene @Template.
 */

type Genere = 'f' | 'm';

/** Genere dei nomi che i template rendono in italiano (forme di ITALIAN_TRANSLATIONS ed etichette note). */
const NOME_GENERE: Record<string, Genere> = {
    esplosione: 'f',
    emanazione: 'f',
    linea: 'f',
    cono: 'm',
    cilindro: 'm',
    quadrato: 'm',
    cubo: 'm',
    raggio: 'm',
    diametro: 'm',
    sentiero: 'm',
};

const ARTICOLO_TEMPLATE = /(^|[^\p{L}'’])(un['’]|un|una|uno)(\s*)@Template\[([^\]]*)\](?:\{([^}]*)\})?/giu;
const FINE_ARTICOLO = /(un['’]|una|uno|un)\s*$/iu;
const VOCALE_INIZIALE = /^[aeiouàèéìòù]/i;

export interface ArticoloDisaccordato {
    articolo: string;
    nome: string;
    contesto: string;
}

function formaTemplate(content: string): string {
    const parte = content.split('|').map((p) => p.trim()).find((p) => p.startsWith('type:') || !/^[a-z]+:/i.test(p)) ?? '';
    return parte.replace(/^type:/, '').trim();
}

/** Articoli indeterminativi non accordati davanti a un @Template (come resi dal loader) o a «un esplosione» scritto per esteso. */
export function findArticoliDisaccordati(text: string): ArticoloDisaccordato[] {
    const out: ArticoloDisaccordato[] = [];
    for (const m of text.matchAll(ARTICOLO_TEMPLATE)) {
        const [tutto, lead, articoloScritto, sep, content, etichetta] = m;
        const inizio = (m.index ?? 0) + lead.length;
        let before = text.slice(0, inizio) + articoloScritto + sep;
        // A render il loader accorda l'articolo col nome reso (forma tradotta o prima parola dell'etichetta)
        before = agreeItalianArticleBeforeTemplate(before, content, etichetta);
        const articolo = (FINE_ARTICOLO.exec(before)?.[1] ?? articoloScritto).toLowerCase().replace('’', "'");
        const nome = (etichetta ? etichetta.trim().split(/\s+/)[0] : (ITALIAN_TRANSLATIONS as Record<string, string>)[formaTemplate(content)] ?? '')
            .toLowerCase()
            .replace(/[^\p{L}]+$/u, '');
        const genere = NOME_GENERE[nome];
        if (!genere) continue;
        const sbagliato =
            genere === 'f'
                ? articolo === 'un' || articolo === 'uno' || (articolo === "un'" && !VOCALE_INIZIALE.test(nome))
                : articolo === "un'" || articolo === 'una';
        if (sbagliato) out.push({ articolo, nome, contesto: tutto.trim().slice(0, 80) });
    }
    // «un esplosione» / «un emanazione» scritti per esteso (nome femminile con vocale iniziale)
    for (const m of text.matchAll(/(^|[^\p{L}'’])(un)\s+(esplosion\w*|emanazion\w*)/giu)) {
        out.push({ articolo: m[2].toLowerCase(), nome: m[3].toLowerCase(), contesto: m[0].trim().slice(0, 80) });
    }
    return out;
}

describe('scansione articoli IT (funzione)', () => {
    const n = (t: string) => findArticoliDisaccordati(t).length;

    it('«un esplosione» per esteso viene segnalato', () => {
        expect(n('Una nube in un esplosione di fuoco.')).toBe(1);
        expect(n("Una nube in un'esplosione di fuoco.")).toBe(0);
        expect(n('entro un emanazione di 9 m')).toBe(1);
    });

    it('template con etichetta femminile e «un»: il loader accorda a render (B588), 0 violazioni', () => {
        expect(n('creando un @Template[burst|distance:10]{esplosione di 3 m} in un punto')).toBe(0);
        expect(n('entro un @Template[emanation|distance:30]{emanazione di 9 m di raggio} centrata')).toBe(0);
        expect(n("creando un'@Template[burst|distance:10]{esplosione di 3 m} in un punto")).toBe(0);
    });

    it("«un'» davanti a un nome maschile o a un femminile con consonante: corretto a render (B588 «un'cono»)", () => {
        expect(n("in un'@Template[cone|distance:30]")).toBe(0);
        expect(n("in un'@Template[line|distance:60]")).toBe(0);
        expect(n('in un @Template[cone|distance:30]')).toBe(0);
        expect(n('in una @Template[line|distance:60]')).toBe(0);
    });

    it('lo scanner vede ancora un errore che il loader non corregge: articolo in testo semplice', () => {
        expect(n('entro un esplosione di 3 m')).toBe(1);
        expect(n('Un emanazione di 9 m circonda il bersaglio')).toBe(1);
        expect(n("entro un'esplosione di 3 m")).toBe(0);
    });

    it('template senza etichetta: «un» è accordato dal loader, quindi non si segnala', () => {
        expect(n('in un @Template[emanation|distance:20] subiscono')).toBe(0);
        expect(n('Un @Template[burst|distance:10] subisce')).toBe(0);
        expect(n('in un @Template[line|distance:60] deve')).toBe(0);
    });

    it("etichette maschili («raggio», «diametro») restano valide con «un» e il loader corregge «un'»", () => {
        expect(n('un @Template[emanation|distance:15]{raggio di 4,5 m}')).toBe(0);
        expect(n("un'@Template[emanation|distance:15]{raggio di 4,5 m}")).toBe(0);
        expect(n('un @Template[cylinder|distance:15]{diametro di 3 m}')).toBe(0);
    });
});

describe('scansione articoli IT: src/data/i18n/*.it.json', () => {
    /** Violazioni note non ancora corrette: «file#chiave» → conteggio. Oggi vuota. */
    const NOTE: Record<string, number> = {};

    const trovate: string[] = [];
    for (const file of listItalianJsonFiles()) {
        const strings: ItalianString[] = flattenStrings(readJsonFile(file), file);
        for (const s of strings) {
            const v = findArticoliDisaccordati(s.text);
            if (v.length === 0) continue;
            const id = `${file}#${s.key}`;
            if (NOTE[id] === v.length) continue;
            trovate.push(`${id}: ${v.map((x) => `«${x.articolo}» + ${x.nome} (${x.contesto})`).join('; ')}`);
        }
    }

    it('nessun articolo indeterminativo disaccordato davanti a template o «un esplosione»', () => {
        expect(trovate).toEqual([]);
    });
});
