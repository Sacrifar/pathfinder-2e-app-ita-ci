import { describe, expect, it } from 'vitest';
import { agreeIndefiniteArticleWithNoun, articoloIndeterminativo, primaParola } from './italianArticles';

describe('articoloIndeterminativo', () => {
    it.each([
        // maschile: «uno» davanti a s impura, z, gn, ps, pn, x, y
        ['m', 'scoppio', 'uno '],
        ['m', 'spruzzo', 'uno '],
        ['m', 'zaino', 'uno '],
        ['m', 'gnomo', 'uno '],
        ['m', 'psicopompo', 'uno '],
        ['m', 'pneuma', 'uno '],
        ['m', 'xilofono', 'uno '],
        ['m', 'yeti', 'uno '],
        ['m', 'Scoppio', 'uno '],
        // i semiconsonantica (i + vocale) → «uno»; i + consonante resta «un»
        ['m', 'iato', 'uno '],
        ['m', 'iettatore', 'uno '],
        ['m', 'indice', 'un '],
        ['m', 'incanto', 'un '],
        // maschile: «un» altrove (s + vocale non è s impura)
        ['m', 'cono', 'un '],
        ['m', 'sentiero', 'un '],
        ['m', 'sole', 'un '],
        ['m', 'arco', 'un '],
        ['m', 'quadrato', 'un '],
        // femminile invariato (nessun «uno»)
        ['f', 'esplosione', "un'"],
        ['f', 'sfera', 'una '],
        ['f', 'zona', 'una '],
        ['f', 'scia', 'una '],
    ] as const)('%s «%s» → «%s»', (genere, parola, expected) => {
        expect(articoloIndeterminativo(genere, parola)).toBe(expected);
    });
});

describe('primaParola', () => {
    it.each([
        ['Esplosione di 3 m', 'esplosione'],
        ['  cono ', 'cono'],
        ['«raggio» di 6 m', 'raggio'],
        ['4,5 m', '4,5'],
        ['', ''],
    ])('%s → %s', (input, expected) => {
        expect(primaParola(input)).toBe(expected);
    });
});

describe('agreeIndefiniteArticleWithNoun', () => {
    it.each([
        // femminile con vocale → «un'»
        ['creando un ', 'esplosione di 3 m', "creando un'"],
        ['creando una ', 'emanazione', "creando un'"],
        ["creando un'", 'esplosione', "creando un'"],
        ['Un ', 'emanazione', "Un'"],
        ['Una ', 'esplosione', "Un'"],
        ['area: un ', 'area', "area: un'"],
        // femminile con consonante → «una»
        ['in un ', 'linea di 9 m', 'in una '],
        ["in un' ", 'linea', 'in una '],
        ['Un ', 'linea', 'Una '],
        ['in uno ', 'zona', 'in una '],
        // maschile → «un»
        ["in un' ", 'cono', 'in un '],
        ["in un'", 'cono di 4,5 m', 'in un '],
        ['in una ', 'cubo', 'in un '],
        ['in un ', 'cilindro', 'in un '],
        ['con un ', 'raggio di 6 m', 'con un '],
        ["Un'", 'diametro', 'Un '],
        // fuori elenco o senza articolo in coda: invariato
        ['in un ', '4,5 m', 'in un '],
        ['in un ', 'sfera', 'in un '],
        ['entro il ', 'cono', 'entro il '],
        ['in una grande ', 'esplosione', 'in una grande '],
        // l'«un» non deve essere la fine di un'altra parola
        ['qualcun ', 'esplosione', 'qualcun '],
        ['', 'esplosione', ''],
    ])('«%s» + «%s» → «%s»', (before, nome, expected) => {
        expect(agreeIndefiniteArticleWithNoun(before, nome)).toBe(expected);
    });

    it('accetta anche l\'apostrofo tipografico', () => {
        expect(agreeIndefiniteArticleWithNoun('in un’', 'cono')).toBe('in un ');
    });
});
