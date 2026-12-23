/**
 * QA n264: tre condizioni «solo se: …» restavano in inglese («Equipped», «To Avoid Danger») e nessun controllo le vedeva.
 * Qui si rende in italiano ogni condizione che una regola può mostrare (dati di gioco e regole scritte nel codice) con gli stessi
 * resolver della scheda: quando il testo è il pezzo di slug messo in maiuscole (il ripiego di `formatRollAtom`), è inglese rimasto.
 * L'elenco noto sta in rollAtomEnglish.known.ts e si può solo accorciare: una condizione nuova non tradotta fa rosso, e anche una
 * tradotta che resta nell'elenco.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { it as itDict } from '../i18n/it';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { formatRollAtoms, prettifySlug } from './rollAtomLabel';
import { collectRollConditions, type RollConditions } from './rollAtomConditions.testhelper';
import { SAME_WORDS, UNTRANSLATED_ATOMS } from './rollAtomEnglish.known';

/** Riempite prima dei test: le condizioni dei dati e del codice */
let atoms: RollConditions['atoms'];
let negatedAtoms: RollConditions['negatedAtoms'];

const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;

/** I numeri e le parole di SAME_WORDS si scrivono così anche in italiano */
const sameInItalian = (word: string): boolean => /^\d+$/.test(word) || SAME_WORDS.has(word);

/** L'etichetta italiana della condizione (`atom` anche negato, «not:…»), se è il ripiego dallo slug inglese */
function englishLeft(atom: string, sources: Set<string>): boolean {
    const parts = atom.replace(/^not:/, '').split(':');
    const fallbacks = new Set([prettifySlug(parts.join(':'))]);
    // I pezzi iniziali messi in maiuscole: davanti a una parola uguale nelle due lingue dicono che il resto è ancora inglese
    const prefixes = new Set<string>();
    for (let i = 1; i < parts.length; i++) {
        fallbacks.add(prettifySlug(parts.slice(i).join(':')));
        fallbacks.add(parts.slice(i).map(prettifySlug).join(' '));
        prefixes.add(prettifySlug(parts.slice(0, i).join(':')));
        prefixes.add(parts.slice(0, i).map(prettifySlug).join(' '));
        prefixes.add(prettifySlug(parts[i - 1]));
    }
    // Con il nome di ogni voce che la scrive: un'opzione che ripete la voce stessa non si mostra come condizione
    return [...sources].some(source => {
        // «non: X» di una condizione negata si giudica come «X»
        const shown = formatRollAtoms([atom], { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) }, source || undefined)
            ?.replace(/^non: /, '');
        return !!shown && [...fallbacks].some(word => {
            if (!word) return false;
            // Da sola: un nome resta un nome, un numero rimasto senza il suo «cosa» no («1», «17»)
            if (shown === word) return !SAME_WORDS.has(word);
            if (!shown.endsWith(`: ${word}`)) return false;
            // «Terreno: Arena», «d20 naturale: 19» sono a posto; «Fully Flighted: 2» no, perché lo è già ciò che precede
            return !sameInItalian(word) || prefixes.has(shown.slice(0, -(word.length + 2)));
        });
    });
}

beforeAll(async () => {
    await loadContentTranslations();
    ({ atoms, negatedAtoms } = collectRollConditions());
});

describe('condizioni «solo se» rimaste in inglese', () => {
    it('la scansione legge i dati e il codice', () => {
        expect(atoms.size).toBeGreaterThan(1500);
        for (const atom of ['to-avoid-danger', 'implement:lantern:equipped', 'implement:regalia:equipped', 'target:trait:undead']) expect(atoms.has(atom), atom).toBe(true);
    });

    it('numeri, parole uguali e nomi lasciati in originale non contano come inglese', () => {
        const any = new Set(['']);
        for (const atom of ['check:roll:total:natural:19', 'action:perform:opera', 'terrain:arena', 'self:trait:monitor', 'target:trait:strix', 'angel-form:balisse', 'agile']) {
            expect(englishLeft(atom, any), atom).toBe(false);
        }
        // il numero non salva ciò che lo precede (atomi inventati: quelli veri che si leggevano così ora hanno il nome italiano)
        for (const atom of ['zz-fully-flighted:2', 'zz-dance-of-intercession:1']) expect(englishLeft(atom, any), atom).toBe(true);
    });

    it('prova anche la forma negata', () => {
        expect(negatedAtoms.has('item:trait:unarmed')).toBe(true);
        expect(englishLeft('not:zz-playing', new Set(['']))).toBe(true);
    });

    it('nessuna condizione nuova in inglese; quelle tradotte si tolgono dall\'elenco', () => {
        const found = [...atoms]
            .filter(([atom, sources]) => englishLeft(atom, sources) || (negatedAtoms.has(atom) && englishLeft(`not:${atom}`, sources)))
            .map(([atom]) => atom).sort();
        expect(found).toEqual([...UNTRANSLATED_ATOMS].sort());
    });
});
