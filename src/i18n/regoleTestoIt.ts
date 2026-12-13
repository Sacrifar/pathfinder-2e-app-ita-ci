/**
 * Regole pure sul testo italiano, condivise tra le guardie sui file (`scansioneIt.test.ts`, `tipoDannoIncollatoIt.test.ts`)
 * e l'audit del testo a schermo (`src/audit/testoIt.audit.test.ts`).
 * Stanno qui, e non in un `*.test.ts`, perché importare un file di test farebbe girare anche i suoi `describe`.
 */
import { DAMAGE_TYPES } from '../data/damageTypes';
import { stripMarkup } from './glossarioLib';

/** Numero (anche 1,5 / 2.5), spazi o trattino opzionali, poi ft / feet / foot / piedi / piede. */
const FT_PATTERN = /\d+(?:[.,]\d+)?\s*-?\s*(?:ft|feet|foot|piedi|piede)(?![\p{L}\p{N}])/giu;

export function findFeetDistances(text: string): string[] {
    return Array.from(stripMarkup(text).matchAll(FT_PATTERN), (m) => m[0]);
}

const WORDS = [...DAMAGE_TYPES.map(d => d.it).filter(word => !word.includes(' ')), 'sonori', 'mentali', 'spirituali', 'contundenti', 'perforanti', 'taglienti'];
const TYPE = `(?<!\\p{L})(?:${WORDS.join('|')})`;

/** Un tipo di danno incollato alla parola o al tag che segue (revisione di #312). */
export const GLUED: RegExp[] = [
    // «sonoro,vitalità»
    new RegExp(`${TYPE}[,;:](?=\\p{L})`, 'giu'),
    // «sonoroda un incantesimo»: solo davanti a parole di collegamento, cosi' «velenoso» o «forzare» non contano
    new RegExp(`${TYPE}(?=(?:da|di|dal|del|con|per|che|al|alla|nel|su|o|e)(?!\\p{L}))`, 'giu'),
    // «(sonoro)<em>Distruzione»: un tag in linea che si apre senza spazio
    new RegExp(`${TYPE}\\)?<(?:em|strong|a|span)\\b`, 'giu'),
];
