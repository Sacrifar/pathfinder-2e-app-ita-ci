/**
 * Testi italiani di azioni, background, condizioni, oggetti e mazzo dei critici: il nome di una condizione di gioco si scrive
 * maiuscolo. Lista chiusa degli usi comuni della parola, che restano minuscoli, con quante volte compare ogni frase.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const FILES = ['actions', 'backgrounds', 'conditions', 'equipment', 'equipment-combat', 'criticaldeck'].map(name => `${name}.it.json`);

/** Condizioni con pochi usi comuni: ogni minuscola è controllata. */
const CONDITION = /(?<![\p{L}_\-.])(?:(?:condannat|risucchiat|indebolit|sbigottit|accelerat|ingombrat|prosciugat|infiacchit|affaticat|nauseat|maldestr|paralizzat|spaventat|stordit|rallentat|immobilizzat|occultat|assordat|affascinat|abbagliat|stupefatt|impreparat|trattenut|pietrificat|accecat|velocizzat|afferrat|pron)[oaie]|priv[oaie] di sensi|in fuga|non individuat[oaie]|inosservat[oaie])(?![\p{L}_-])/gu;

/** Parole con troppi usi comuni: solo i contesti sicuri («diventa», «condizione», «valore di», oppure il valore dopo). */
const AMBIGUOUS = '(?:confus[oaie]|nascost[oaie]|invisibil[ei]|morent[ei]|ferit[oaie]|controllat[oaie]|rott[oaie]|osservat[oaie])';
const CONDITION_IN_CONTEXT = new RegExp(
    `(?<!\\p{L})(?:(?:diventa|diventi|diventare|condizione|condizione di|valore di) ${AMBIGUOUS}(?!\\p{L})|(?:già|è|sono) rott[oaie](?!\\p{L})|${AMBIGUOUS}(?= \\d))`,
    'gu',
);

/** Frase di uso comune → occorrenze nei file. */
const COMMON_USES: Readonly<Record<string, number>> = {
    // condannare, prosciugare, e aggettivi di descrizione
    'attacco maldestro del': 1, 'criminali condannati': 1, 'patria condannata': 1, 'sei stato condannato a essere': 1, 'Aspis condannata': 1,
    'venisse prosciugata': 1, 'vittima maldestra e goffa': 1, 'scivoloso e maldestro': 1, 'ti lascia nauseato e infreddolit': 1,
    'oggetto occultato': 2, 'troppo spaventato di te': 1, 'pericoli occultati': 1, 'Animali spaventati': 1,
    // affascinato = incuriosito, impreparato = chi non se l'aspetta
    'ti ha sempre affascinato': 3, 'straniero affascinato': 1, "essere affascinato dall'emozione": 1, 'da tempo affascinato': 1,
    'chi è impreparato': 1, 'Sei affascinato dall': 1, 'sei affascinato dalle': 1, 'hanno sempre affascinato': 1,
    'stato affascinato dai': 1, 'Sei anche affascinato': 1, 'era affascinata dalle': 1,
    // trattenere = tenere; pietrificato = materia
    'malapena trattenuto': 1, 'serpente pietrificato': 1, 'legno pietrificato': 5, 'seme pietrificato': 1, 'ti sei trattenuto': 1,
    'Sei trattenuto sul posto': 1, 'di chi viene trattenuto': 1, 'anima trattenuta': 1, 'né altrimenti trattenute': 1,
    // in fuga nel racconto
    'orso in fuga': 1, 'Ora sei solo in fuga': 1, 'Ora sei in fuga': 1, 'perennemente in fuga': 1, 'sei in fuga dalla legge': 1,
    'essere in fuga da conseguenze': 1, 'vissuto in fuga': 1, 'messi in fuga': 1, 'elfi in fuga': 1,
    // afferrare un oggetto o in senso figurato, e altro
    'ha afferrato un costrutt': 1, 'essere afferrata al volo': 14, 'facilmente afferrata': 1, 'trasversale afferrata': 1,
    'afferrato da una paur': 1, 'passare inosservata': 1,
    // indebolire, risucchiare, accelerare nel senso comune; lo stendardo accelerato è l'oggetto (Quickened Standard)
    'Sei fisicamente indebolito': 1, 'la vittima indebolita': 1, 'vede indebolita la': 1, 'intruso indebolito': 1, 'ti lascia indebolito': 1,
    'significativamente indebolito': 1, 'viene risucchiato nel fucile': 1, 'vengono risucchiati nella': 1, 'effetti accelerati': 1,
    'a un ritmo accelerato': 1, 'stendardo accelerato': 1,
};

/**
 * Atteggiamenti: maiuscoli come stato o cambio di stato («diventa Amichevole», «è Ostile»), minuscoli negli usi descrittivi
 * («creature ostili», «azione ostile»). «disponibile» non è qui: di solito vuol dire «che c'è».
 * Parola che precede + atteggiamento → occorrenze minuscole.
 */
const ATTITUDE = /(?<!\p{L})(?:ostil[ei]|amichevol[ei]|indifferent[ei]|scortes[ei]|maldispost[oaie])(?!\p{L})/gu;
const DESCRIPTIVE: Readonly<Record<string, number>> = {
    'creatura ostile': 9, "un'azione ostile": 27, 'effetto ostile': 1, 'viaggio indifferenti': 1, 'rivale amichevole': 1, 'e ostili': 1,
    'azioni ostili': 29, "dell'azione ostile": 3, 'creature ostili': 8, 'è ostile': 2, 'creature indifferenti': 1, 'spiriti ostili': 1,
    'potere ostile': 2, 'astanti amichevoli': 3, 'fatati amichevoli': 3, 'apertamente ostile': 3, 'sentimenti amichevoli': 1, 'atto ostile': 13,
    'invariabilmente ostili': 1, 'meteorologiche ostili': 1, 'modo ostile': 6, 'essere scortesi': 1, "l'azione ostile": 1, 'effetti ostili': 2,
    'incantesimo ostile': 1, 'incantesimi ostili': 1, 'fa ostile': 1, 'azione ostile': 1,
};

/** Testi italiani scritti a mano nei .ts: file → minuscole ammesse (usi comuni; in gmCheatSheet un messaggio interno).
 *  rollAtomWordsItSlugs: «criminale condannato» (il «convicted criminal» di Ex-Con Token Guard), non la condizione. */
const TS_COMMON_USES: Readonly<Record<string, number>> = {
    // «metabolismo accelerato», «la tua forza vitale viene risucchiata»: senso comune
    'data/classFeatureDescriptionsIt/_concesse.ts': 1, 'data/classFeatureDescriptionsIt/kineticist.ts': 1,
    'data/ancestryDescriptionsIt.ts': 2, 'data/classFeatureDescriptionsIt/animist.ts': 1, 'data/classFeatureDescriptionsIt/druid.ts': 1,
    'data/classFeatureDescriptionsIt/swashbuckler.ts': 1, 'data/classFeatureDescriptionsIt/witch.ts': 1,
    'data/classSpecializationDescriptionsIt.ts': 1, 'data/gmCheatSheet.ts': 1, 'data/heritageDescriptionsItParts/part4.ts': 1,
    'data/translations.ts': 1, 'utils/animistApparitions.ts': 1, 'utils/druidOrderSystem.ts': 1, 'utils/monkStances.ts': 1,
    'utils/strikeActionTicks.ts': 1, 'utils/witchPatron.ts': 1, 'utils/rollAtomWordsItSlugs.ts': 1,
};
const NOT_HAND_WRITTEN = ['pf2e', 'i18n', 'generated', 'custom-items', 'module', 'scripts', 'util', '__fixtures__'];

function tsFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        if (entry.isDirectory()) return NOT_HAND_WRITTEN.includes(entry.name) ? [] : tsFiles(`${dir}/${entry.name}`);
        return entry.name.endsWith('.ts') && !entry.name.includes('.test.') ? [`${dir}/${entry.name}`] : [];
    });
}

describe('condizioni nei testi scritti a mano in src/data e src/utils', () => {
    it('minuscole solo negli usi comuni contati per file', () => {
        // «prone» resta fuori: è anche la parola inglese, presente in questi file
        const lowercase = new RegExp(CONDITION.source.replace('|pron)[oaie]', '|morent)[oaie]|pron[oai]'), 'gu');
        const src = resolve(__dirname, '../..').replace(/\\/g, '/');
        const counts: Record<string, number> = {};
        for (const file of [...tsFiles(`${src}/data`), ...tsFiles(`${src}/utils`)]) {
            for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
                if (/^\s*(\/\/|\*|\/\*)/.test(line)) continue;
                const found = line.replace(/\s\/\/.*$/, '').match(lowercase)?.length ?? 0;
                if (found) counts[file.slice(src.length + 1)] = (counts[file.slice(src.length + 1)] ?? 0) + found;
            }
        }
        expect(counts, 'condizione minuscola in un testo: maiuscola se è quella di gioco').toEqual(TS_COMMON_USES);
    });
});

describe('atteggiamenti nei testi di azioni, background, condizioni e oggetti', () => {
    it('minuscoli solo negli usi descrittivi della lista; unfriendly è sempre «Maldisposto»', () => {
        const counts: Record<string, number> = {};
        for (const file of FILES) {
            const text = readFileSync(resolve(__dirname, file), 'utf8');
            expect(text, file).not.toMatch(/creatura (?:era |è )?(?:sfavorevole|scontrosa)|scontroso|non Amichevole|poco amichevole|sgradevole od Ostile/i);
            for (const match of text.matchAll(ATTITUDE)) {
                const previous = text.slice(Math.max(0, match.index - 30), match.index).match(/[\p{L}’']+ $/u)?.[0] ?? '';
                counts[previous + match[0]] = (counts[previous + match[0]] ?? 0) + 1;
            }
        }
        expect(counts).toEqual(DESCRIPTIVE);
    });

    it('i cambi di stato restano maiuscoli', () => {
        const all = FILES.map(file => readFileSync(resolve(__dirname, file), 'utf8')).join('\n');
        for (const phrase of ['diventa Amichevole', 'diventa Ostile', 'diventa Maldisposto', 'PNG inizia Indifferente', 'è Ostile all', 'fino a Collaborativo']) {
            expect(all, phrase).toContain(phrase);
        }
    });
});

describe('condizioni nei testi di azioni, background, condizioni e oggetti', () => {
    it('le etichette dei collegamenti usano i nomi del glossario', () => {
        for (const file of FILES) {
            expect(readFileSync(resolve(__dirname, file), 'utf8'), file).not.toMatch(/\{(?:Stupefatt[oa]|Prosciugat[oa]|Infiacchit[oa]|Velocizzat[oa]|Inferm[oa]|Privo di sensi)(?: \d)?\}/);
        }
    });

    it('minuscole solo negli usi comuni della lista, tante volte quante dice la lista', () => {
        const counts: Record<string, number> = Object.fromEntries(Object.keys(COMMON_USES).map(phrase => [phrase, 0]));
        const unexpected: string[] = [];
        for (const file of FILES) {
            let rest = readFileSync(resolve(__dirname, file), 'utf8');
            expect(rest.length, file).toBeGreaterThan(1000);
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
