/**
 * Accordo dell'articolo indeterminativo italiano davanti a un nome reso da un @Template (B539, B588).
 *
 * Le descrizioni IT scrivono l'articolo prima del segnaposto («un @Template[burst…]») e il nome compare solo
 * a render («esplosione di 3 m»): l'articolo va accordato in genere e in elisione col nome che segue.
 * Elenco CHIUSO dei nomi: un nome fuori elenco lascia il testo com'è (meglio nessuna correzione che una sbagliata).
 */

export type GenereNome = 'f' | 'm';

/** Genere dei nomi che i @Template rendono (forme di ITALIAN_TRANSLATIONS ed etichette IT usate nei JSON). */
export const GENERE_NOMI_TEMPLATE: Readonly<Record<string, GenereNome>> = {
    esplosione: 'f',
    emanazione: 'f',
    linea: 'f',
    area: 'f',
    zona: 'f',
    cono: 'm',
    cilindro: 'm',
    cubo: 'm',
    quadrato: 'm',
    raggio: 'm',
    diametro: 'm',
    sentiero: 'm',
};

/** Prima parola di un testo, in minuscolo e senza punteggiatura ai bordi («Esplosione di 3 m» → «esplosione»). */
export function primaParola(testo: string): string {
    const w = testo.trim().split(/\s+/)[0] ?? '';
    return w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase();
}

const INIZIA_CON_VOCALE = /^[aeiouàèéìòù]/i;

/** Maschile che vuole «uno»: s impura (s + consonante), z, gn, ps, pn, x, y, i semiconsonantica (i + vocale) (es. «scoppio», «zaino», «gnomo», «yeti», «iato»). */
const VUOLE_UNO = /^(s[^aeiouàèéìòù\s]|z|gn|ps|pn|x|y|i[aeiouàèéìòù])/i;

/** Articolo indeterminativo (minuscolo, con lo spazio o l'apostrofo finale) per un nome già in italiano. */
export function articoloIndeterminativo(genere: GenereNome, parola: string): string {
    if (genere === 'm') return VUOLE_UNO.test(parola) ? 'uno ' : 'un ';
    return INIZIA_CON_VOCALE.test(parola) ? "un'" : 'una ';
}

/** Un'«un» + spazio, «un'» (con o senza spazio), «una», «uno» che chiude `before`, preceduto da un confine di parola. */
const ARTICOLO_IN_CODA = /(^|[^\p{L}'’])(un['’]\s*|(?:una|uno|un)\s+)$/iu;

/**
 * Accorda l'articolo indeterminativo che chiude `before` col nome `nome` (già in italiano):
 * femminile + vocale → «un'», femminile + consonante → «una», maschile → «un» (o «uno» davanti a s impura, z, gn, ps, pn, x, y).
 * Il maiuscolo iniziale si conserva. Nome fuori elenco o nessun articolo in coda: `before` invariato.
 */
export function agreeIndefiniteArticleWithNoun(before: string, nome: string): string {
    const parola = primaParola(nome);
    const genere = GENERE_NOMI_TEMPLATE[parola];
    if (!genere) return before;
    return before.replace(ARTICOLO_IN_CODA, (_m, lead: string, articolo: string) => {
        const maiuscolo = articolo[0] === 'U';
        let nuovo = articoloIndeterminativo(genere, parola);
        if (maiuscolo) nuovo = nuovo.charAt(0).toUpperCase() + nuovo.slice(1);
        return `${lead}${nuovo}`;
    });
}
