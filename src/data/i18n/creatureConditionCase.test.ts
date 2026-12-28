/**
 * Testi italiani delle creature: il nome di una condizione di gioco si scrive maiuscolo («diventa Affaticato», «valore di Risucchiato»).
 * Lista chiusa degli usi comuni della parola, che restano minuscoli, con quante volte compare ogni frase: una minuscola fuori lista è un
 * errore, e lo è anche un conteggio diverso (una frase in più può essere una condizione di gioco con le stesse parole).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { it as it_ } from '../../i18n/it';

/** Condizioni con pochi usi comuni: ogni minuscola è controllata («accelerate» no: è anche il verbo inglese dei campi `en`). */
const CONDITION = /(?<!\p{L})(?:accelerat(?!e)|condannat|risucchiat|indebolit|sbigottit|ingombrat|prosciugat|infiacchit|affaticat|nauseat|maldestr|paralizzat|spaventat|stordit|rallentat|immobilizzat|occultat|assordat|affascinat|abbagliat|stupefatt|impreparat|trattenut|pietrificat|accecat|velocizzat|afferrat)[oaie](?!\p{L})/gu;

/**
 * Parole con troppi usi comuni («un passaggio nascosto», «cade ferito»): si controllano solo i contesti sicuri, cioè dopo
 * «diventa», «condizione» o «contro», oppure seguite dal valore («Morente 2»).
 */
const AMBIGUOUS = '(?:confus[oaie]|pron[oaie]|invisibil[ei]|nascost[oaie]|morent[ei]|ferit[oaie]|controllat[oaie])';
const CONDITION_IN_CONTEXT = new RegExp(
    `(?<!\\p{L})(?:(?:diventa|diventano|diventare|diventi|condizione|condizione di|condizioni|contro) ${AMBIGUOUS}(?!\\p{L})|${AMBIGUOUS}(?= \\d))`,
    'gu',
);

/** Frase di uso comune → occorrenze in tutti i testi delle creature. */
const COMMON_USES: Readonly<Record<string, number>> = {
    // prosciugare = svuotare, seccare
    'ha prosciugato il sangue': 2, 'ha prosciugato il grasso': 1, "ha prosciugato l'acqua": 2, 'ha prosciugato con successo': 1,
    'averne prosciugato i ricordi': 1, "letto d'acqua prosciugato": 1, 'completamente prosciugata di vitalità': 2, 'involucri prosciugati di sangue': 3,
    // risucchiare = tirare dentro, assorbire
    'sciolto e risucchiato': 1, 'viene risucchiato dai tentacoli': 1, 'risucchiati nella sua massa': 1, 'ectoplasma risucchiato': 1,
    'viene risucchiata interamente': 1, 'risucchiata verso': 1, "ha risucchiato l'anima": 2, 'viene risucchiata nel': 1,
    'sogni vengono risucchiati': 1,
    // indebolire = togliere forza a un sigillo, a un nemico, a un popolo; accelerare = rendere più rapido
    'indebolito da qualsiasi speranza': 1, 'recisi o indeboliti': 1, 'si è indebolita con': 2, 'indebolito ancora una volta': 2,
    'il genitore indebolito': 1, 'oggi molto indebolito': 1, 'rapidamente indebolita': 1, 'Vavakia indebolito': 1, 'indebolito istituzioni': 1,
    'malattia lo ha indebolito': 1, 'ciottoli indebolito': 1, 'a ritmo accelerato': 1,
    // condannare = destinare, giudicare
    'si ritrova condannato a': 14, 'un ruolo che ha condannato': 3, 'condannati a compiere': 3, 'umanoidi condannati a': 5,
    'ciclico, condannato e malleabile': 1, 'Perennemente condannato a': 1, 'insediamento condannato': 3, 'famigerato condannato': 1,
    'mondo condannato': 2, 'mondi condannati': 1, 'destino condannato': 1, 'scalatori condannati': 2, 'condannati a cercare': 1,
    'vittime condannate': 4, 'anime condannate a': 1, 'dei condannati': 3, 'condannati a rivivere': 1, 'esistenza condannata': 3,
    'anima condannata a': 2, 'oggetti condannati': 1, 'frenetiche e condannate': 1, "l'anima è condannata a": 1,
    // spaventato nella descrizione di un comportamento
    'quando è spaventato': 3, 'se spaventato attacca': 1, 'di chi è spaventato': 1, 'viene spaventato o minacciato': 1, 'un uro spaventato': 1,
    'essere spaventati abbastanza': 2, 'bambini spaventati': 1, 'arrabbiati o spaventati': 1, 'essere stata spaventata': 1,
    'troppo spaventati per': 8, 'menti spaventate': 2, 'ingenui e spaventati': 1, 'racconti spaventati': 1, 'cervi spaventati': 1,
    'spaventati a morte': 1, 'quando sono spaventati': 1, 'sembra spaventata e intimidita': 1,
    // altro
    'nemici nauseati': 1, 'sono nauseate e distratte': 1, 'razze ne siano nauseate': 1, 'combattimenti maldestri': 1, 'movimento maldestro': 1,
    'paralizzato dallo stupore': 1, 'vittime morte o paralizzate': 1, 'così affaticata da': 1,
    // pietrificare: la materia, le parti del corpo (anche la pietrificazione parziale, che non è la condizione), la sensazione
    'carne appena pietrificata': 1, 'carne pietrificata': 5, 'parti del corpo precedentemente pietrificate': 4, 'ossa magicamente pietrificate': 1,
    'mortali pietrificati': 1, 'Anche quando sono pietrificati': 1, 'organica non pietrificata': 1, 'pietrificate magicamente': 1,
    'vapore acqueo pietrificato': 1, 'legno pietrificato': 1, 'parzialmente pietrificato': 1, 'viene pietrificata. Non può': 1,
    'creatura vengono pietrificate': 1, 'parti del corpo pietrificate': 1, 'lentamente pietrificate': 1,
    'è stata pietrificata, in parte o del tutto': 1, 'la Durezza delle creature pietrificate': 1,
    // affascinato = incuriosito
    'mortali affascinati dai': 1, 'sono affascinati dai': 1, 'umanoidi affascinati': 1, 'alla creatura affascinata. Solo': 1,
    'è affascinato dalle': 1, 'particolarmente affascinati': 1, 'sono affascinati dalla': 1, 'sono affascinati anche': 1, 'più affascinato dalle': 1,
    // impreparato, stordito, immobilizzato, occultato, velocizzato nel senso comune
    'impreparati a una mandria': 1, 'agricoltore impreparato': 1, 'comunità impreparate': 1, 'a essere impreparati': 1, 'incaute e impreparate': 1,
    'regione impreparata': 1, 'per chi è impreparato': 1, 'vittime stordite e': 1, 'stordito dai cocktail': 2, "l'elementale stordito": 1,
    'addormentato o immobilizzato': 3, 'nascosti od occultati': 1, 'posizione occultata': 1, 'versione velocizzata': 1,
    // afferrare senza la condizione Grabbed: l'anima strappata dal corpo, i viticci che rallentano soltanto
    "L'anima, afferrata dall'eseneth": 1, 'vengono afferrate dai viticci': 1,
    // trattenere = tenere, conservare
    'energia trattenuta': 3, 'trattenuta sul posto': 1, 'trattenuta nella coda': 1,
    // diventare invisibili nelle descrizioni
    'diventano invisibili per fuggire': 1, 'per diventare invisibili': 6,
};

function creatureTextFiles(): Array<{ file: string; text: string }> {
    return readdirSync(__dirname, { withFileTypes: true })
        .filter(dir => dir.isDirectory() && dir.name.startsWith('creatures-'))
        .flatMap(dir => readdirSync(resolve(__dirname, dir.name))
            .filter(name => name.endsWith('.json'))
            .map(name => ({ file: `${dir.name}/${name}`, text: readFileSync(resolve(__dirname, dir.name, name), 'utf8') })));
}

describe('condizioni nel glossario delle capacità dei mostri (gm.glossary.*) e nello schermo del GM (gmCheat.*)', () => {
    it('sempre maiuscole, e nessun nome inglese di capacità', () => {
        const entries = Object.entries(it_ as Record<string, string>).filter(([key]) => key.startsWith('gm.glossary.') || key.startsWith('gmCheat.'));
        expect(entries.length).toBeGreaterThan(50);
        const lowercase = new RegExp(`${CONDITION.source}|(?<!\\p{L})${AMBIGUOUS}(?!\\p{L})`, 'u');
        const english = /\b(?:Grab|Knockdown|Push|Pull|Constrict)\b/;
        expect(entries.filter(([, text]) => lowercase.test(text) || english.test(text))).toEqual([]);
    });
});

describe('condizioni nei testi delle creature', () => {
    it('minuscole solo negli usi comuni della lista, tante volte quante dice la lista', () => {
        const files = creatureTextFiles();
        expect(files.length).toBeGreaterThan(100);
        const counts: Record<string, number> = Object.fromEntries(Object.keys(COMMON_USES).map(phrase => [phrase, 0]));
        const unexpected: string[] = [];
        for (const { file, text } of files) {
            let rest = text;
            for (const phrase of Object.keys(COMMON_USES)) {
                const parts = rest.split(phrase);
                counts[phrase] += parts.length - 1;
                rest = parts.join(' ');
            }
            for (const match of [...rest.matchAll(CONDITION), ...rest.matchAll(CONDITION_IN_CONTEXT)]) {
                unexpected.push(`${file}: …${rest.slice(Math.max(0, match.index - 40), match.index + 30)}…`);
            }
        }
        expect(unexpected, 'condizione minuscola: maiuscola se è quella di gioco, altrimenti l\'uso va in COMMON_USES').toEqual([]);
        expect(counts, 'occorrenze diverse dalla lista: controllare le frasi nuove, poi aggiornare il numero').toEqual(COMMON_USES);
    });
});
