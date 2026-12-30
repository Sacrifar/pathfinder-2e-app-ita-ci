/**
 * Lotto 5 dei nomi ufficiali (docs/report/nomi-lotto5.md): i nomi italiani degli oggetti.
 * - L'etichetta di un collegamento a un oggetto usa le parole del nome che l'app mostra (nella frase può essere al plurale, in minuscolo o
 *   senza il grado: «fasciature dei colpi possenti», «frecce»), come la guardia dei link agli incantesimi.
 * - I nomi di prima di più parole non tornano nei testi. L'elenco è quello con cui si ritrovano gli oggetti salvati
 *   (`LOT_5_FORMER_NAMES`): un nome aggiunto lì vale anche qui. Le parole sole («Corazza», «Sacro», «Scala») sono anche parole comuni.
 * - Le forme che vanno bene in un punto solo («guanto chiodato», «clava») o solo dentro un nome più lungo («Arco da Guanto d'Arme») stanno in
 *   `LIMITED_FORMS`, con le frasi permesse scritte per intero.
 * La ricerca copre i dati, i dizionari e i testi mostrati che stanno nel codice (`src/utils`, `src/components`), commenti esclusi.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { LOT_5_FORMER_NAMES } from '../utils/formerItalianItemNamesLot5';

const ROOT = process.cwd();
const NAMES = (JSON.parse(readFileSync(join(ROOT, 'src/data/i18n/equipment.it.json'), 'utf8')) as { names: Record<string, string> }).names;

const SKIP = new Set(['pf2e', 'generated', 'module', 'scripts', 'util', '__fixtures__', '__reference__']);
const sources = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : sources(path);
    return /\.json$|\.tsx?$/.test(entry.name) && !entry.name.includes('.test.') && !entry.name.startsWith('formerItalianItemNames') ? [path] : [];
});
const FILES = [...sources('src/data'), ...sources('src/utils'), ...sources('src/components'), 'src/i18n/it.ts'];
/**
 * I commenti del codice possono dire «runa di potenza» o un nome di prima: si tolgono tutti (di riga, in coda, a blocco, JSX). Li trova il
 * parser di TypeScript: stanno solo nello spazio prima di un elemento, quindi un «//» in una stringa, in un'espressione regolare o in un
 * indirizzo web resta.
 */
const withoutComments = (source: string, file: string): string => {
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const parts: string[] = [];
    const visit = (node: ts.Node): void => {
        if (node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode) return;
        const children = node.getChildren(tree);
        if (children.length > 0) return children.forEach(visit);
        const start = node.getStart(tree);
        parts.push(source.slice(node.getFullStart(), start).replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), source.slice(start, node.end));
    };
    visit(tree);
    return parts.join('');
};
/** I tag di stile in mezzo alla frase: «una runa <em>potenza +1</em>» si cerca come «una runa potenza +1». */
const STYLE_TAG = /<\/?(?:em|strong|b|i|u|sub|sup|span)(?: class=\\?"[^"\\]*\\?")?>/gi;
const shownText = (source: string, file: string): string => (file.endsWith('.json') ? source : withoutComments(source, file))
    .replace(/\\'/g, '\'').replace(STYLE_TAG, '');
/** Ogni file si legge una volta sola: togliere i commenti a tutto il codice costa qualche secondo. */
const alreadyRead = new Map<string, string>();
const read = (file: string): string => {
    const text = alreadyRead.get(file) ?? shownText(readFileSync(join(ROOT, file), 'utf8'), file);
    alreadyRead.set(file, text);
    return text;
};

const SMALL_WORDS = new Set(['di', 'del', 'della', 'dello', 'dell', 'dei', 'degli', 'delle', 'da', 'dal', 'd', 'il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'a', 'al', 'alla', 'e',
    'con', 'per', 'in', 'runa', 'rune']);
/** La parola senza la fine: singolare e plurale, maschile e femminile sono la stessa. */
const stem = (word: string): string => (word.length <= 4
    ? word.replace(/[aeiou]$/, '')
    : word.replace(/(chi|che|ghi|ghe)$/, end => end[0]).replace(/[aeiou]{1,2}$/, ''));
const stems = (name: string): string[] => (name.replace(/ \([^)]*\)/g, '').toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter(word => !SMALL_WORDS.has(word)).map(stem);

/** Etichette volute, dove l'originale non scrive il nome dell'oggetto: `oggetto|etichetta` → che cosa dice l'inglese. */
const LABEL_AS_WRITTEN: Record<string, string> = {
    'Animal Pheromones (Greater)|feromoni alchemici': '{alchemical pheromones}',
    'Animal Pheromones (Lesser)|feromoni alchemici': '{alchemical pheromones}',
    'Animal Pheromones (Moderate)|feromoni alchemici': '{alchemical pheromones}',
    'Black Powder (Dose)|dosi': '{Doses}',
    'Musical Instrument (Virtuoso heavy)|strumento a percussione da virtuoso': '{virtuoso percussion instrument}',
    'Orc Warmask|Maschera da Guerra': '{Warmask}',
    'Religious Symbol (Silver)|Simbolo Religioso': '{Religious Symbol}',
    'Religious Symbol (Wooden)|simbolo religioso': '{religious symbol}',
    'Replacement Filter (Level 1)|filtro di livello 1': '{level 1 filter}',
    'Replacement Filter (Level 5)|filtro di livello 5': '{level 5 filter}',
    'Replacement Filter (Level 10)|filtro di livello 10': '{level 10 filter}',
    'Thieves\' Tools (Concealable Picks)|Grimaldelli Nascondibili': '{Replacement Picks}: la parte tra parentesi del nome',
    'Yiggite Preacher Snakeskin|Vesti da Chiostro Moderate': '{Moderate Cloister Robes}: il collegamento porta all\'oggetto che funziona come quelle',
};

const labels = (text: string): [string, string][] => [...text.matchAll(/equipment-srd\.Item\.([^\]]+)\]\{([^}]*)\}/g)].map(m => [m[1], m[2]]);
/** Le etichette che non dicono il nome di oggi dell'oggetto; un oggetto senza nome italiano è un errore (collegamento sbagliato). */
const labelProblems = (text: string): string[] => labels(text).flatMap(([item, label]) => {
    const name = NAMES[item];
    if (!name) return [`${item}|${label}: oggetto senza nome italiano`];
    const written = stems(label);
    return stems(name).every(word => written.includes(word)) ? [] : [`${item}|${label}`];
});

/** Nomi di prima che restano liberi: oggi sono parte di un altro nome o una frase comune. */
const STILL_USED: Record<string, string> = {
    'Bastone a Spada': 'capacità di creatura Sword Cane Duelist (nomi delle capacità: fuori dal lotto)',
    'Bastone da Passeggio': 'il bastone per camminare, nelle descrizioni e nei Colpi',
    'Cambio di Taglia': '«questo cambio di taglia non concede bonus»',
    'Coda a Frusta': 'la coda di una creatura',
    'Colpo Potente': '«sferrare un colpo potente»',
    'Colpo Rapido': 'talento Quick Shot',
    'Cuoio di Hodag': 'dentro «Armatura di Cuoio di Hodag»',
    'Dipinto Maggiore di una Leggenda': 'cambiano solo le maiuscole',
    'Flauto d\'Argento da Virtuoso': 'cambiano solo le maiuscole',
    'Ghiandole Velenifere': 'le ghiandole di una creatura',
    'Il Demone': '«il demone subisce 3d6 danni»: la creatura',
    'Scudo Magnetico': 'oggi è Lodestone Shield',
    'Serbatoio Magico': '«creano un serbatoio magico»',
    'Tocco Spettrale': 'Colpo di creatura Ghostly Touch; della runa si occupa glossario-vietati.json',
    'Taglia-Cani': 'capacità di creatura Dogslicer Cruelty (fuori dal lotto)',
    'Utensili da Cucina': '«vari utensili da cucina»',
    'Violino di Legno Crepuscolare di una leggenda': 'cambiano solo le maiuscole',
};
/**
 * Forme di prima con un uso ancora giusto: `wrong` è l'uso sbagliato (singolare e plurale), `allowed` le sole frasi permesse, ognuna scritta com'è nel
 * file e presente una volta. `former` lega la riga al nome di prima, che la ricerca dei nomi interi salta.
 */
const LIMITED_FORMS: { former?: string; wrong: RegExp; examples: string[]; fine: string; allowed: string[] }[] = [
    { former: 'Arco da Guanto', wrong: /(?<!\p{L})arc(?:o|hi) da guanto(?!\p{L}| d['’]arme)/giu, examples: ['un Arco da Guanto', 'due archi da guanto carichi'],
        fine: 'un arco da guanto d\'arme', allowed: [] },
    { former: 'Brocchiere da Guanto', wrong: /(?<!\p{L})brocchier[ei] da guanto(?!\p{L}| d['’]arme)/giu, examples: ['il Brocchiere da Guanto', 'brocchieri da guanto'],
        fine: 'il Brocchiere da Guanto d\'Arme', allowed: [] },
    { former: 'Pozione di Resistenza', wrong: /(?<!\p{L})pozion[ei] di resistenza(?!\p{L}| all['’]| al | son[oi]r)/giu, examples: ['una pozione di resistenza', 'Pozioni di Resistenza (Superiori)'],
        fine: 'Pozione di Resistenza all\'Acido, Pozione di Resistenza al Fuoco, Pozione di Resistenza Sonora', allowed: [] },
    // l'arma Spiked Gauntlet è «Guanto d'Arme Chiodato»; sull'arma rh4T08EsddrwfHcs l'inglese dice «spiked glove»
    { former: 'Guanto Chiodato', wrong: /(?<!\p{L})guant[oi] chiodat[oi](?!\p{L})/giu, examples: ['un Guanto Chiodato', 'i guanti chiodati'],
        fine: 'un guanto d\'arme chiodato', allowed: ['"rh4T08EsddrwfHcs": "<p>Un guanto chiodato'] },
    // Club e Cudgel sono «Randello»; restano una parola comune e quattro capacità o talenti (i nomi delle capacità sono fuori dal lotto)
    { wrong: /(?<!\p{L})clav[ae](?!\p{L})/giu, examples: ['una clava', 'Clave'], fine: 'un randello, la clavicola, il clavicembalo',
        allowed: ['antenne a clava', '"Club Offensive": "Offensiva di Clava"', '"Manifest Bone Club": "Manifestare la Clava d\'Osso"',
            '"Release Claw (Boiling Club)": "Rilasciare l\'Artiglio (Clava Bollente)"', '\'Goblin Club\': { nameIt: \'Clava Goblin\' }'] },
    // solo il singolare: «guisarme» è anche la parola inglese dei campi `en`
    { wrong: /(?<!\p{L})guisarma(?!\p{L})/giu, examples: ['una guisarma'], fine: 'una giusarma', allowed: [] },
    { wrong: /(?<!\p{L})run[ae] (?:di )?potenza(?!\p{L})/giu, examples: ['Runa Potenza +1', 'le rune di potenza dell\'armatura'], fine: 'la runa di potenziamento +1', allowed: [] },
    // nella fonte il valore sta in fondo: «armatura resiliente superiore +2»
    { wrong: /\+[1-4] (?:(?:superiore|maggiore) )?resilient[ei](?!\p{L})/giu, examples: ['una corazza +1 resiliente', 'maglia elfica +2 superiore resiliente'],
        fine: 'un corsaletto resiliente superiore +2', allowed: [] },
];
const ROWS = LOT_5_FORMER_NAMES.trim().split('\n');
const FORMER = [...new Set(ROWS.map(row => row.split('|')[0]))].filter(name => /[ -]/.test(name));
const pattern = (names: readonly string[]): RegExp => new RegExp(
    `(?<!\\p{L})(?:${[...names].sort((a, b) => b.length - a.length).map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, '[\'’]')).join('|')})(?!\\p{L})`, 'giu');
const FORMER_PATTERN = pattern(FORMER.filter(name => !(name in STILL_USED) && !LIMITED_FORMS.some(form => form.former === name)));

describe('nomi degli oggetti dopo il lotto 5', () => {
    it('la ricerca legge la frase senza tag e il codice senza commenti, ma con gli indirizzi web', () => {
        expect(shownText('una runa <em>potenza +1</em>, <span class=\\"x\\">runa</span> di <strong>potenza</strong>', 'a.json')).toBe('una runa potenza +1, runa di potenza');
        const code = (source: string): string => shownText(source, 'a.tsx');
        expect(code('/** Clava */\nconst a = 1; // runa di potenza\nconst b = 2; /* runa\n  di potenza */')).toBe('\nconst a = 1; \nconst b = 2; ');
        expect(code('<p>{/* runa di potenza */}Runa</p>')).toBe('<p>{}Runa</p>');
        const kept = ['const url = "https://a.it/x"; const n = \'Runa Potenza\';', '<p>Vedi https://a.it Runa Potenza</p>', 's.replace(/\\//g, \'Clava\');',
            'const t = `/* ${x ? `${y} //` : \'\'} */ Clava`;', 'const l = "l\'arma // qui";'];
        for (const source of kept) expect(code(source)).toBe(source);
    });

    it('la guardia delle etichette riconosce il nome di prima e lascia passare plurale, minuscolo e nome senza grado', () => {
        const link = (item: string, label: string) => labelProblems(`@UUID[Compendium.pf2e.equipment-srd.Item.${item}]{${label}}`);
        expect(link('Handwraps of Mighty Blows', 'fasciature dei colpi possenti')).toEqual([]);
        expect(link('Wayfinder', 'navimagneti')).toEqual([]);
        expect(link('Elixir of Life (Minor)', 'elisir della vita minore')).toEqual([]);
        expect(link('Handwraps of Mighty Blows', 'Fasciature dei Colpi Potenti')).toHaveLength(1);
        expect(link('Wayfinder', 'Trovastrada')).toHaveLength(1);
        expect(link('Rapier', 'Stocco')).toHaveLength(1);
        expect(link('Un Oggetto Che Non Esiste', 'Prova')).toHaveLength(1);
    });

    it('in tutti i testi l\'etichetta di un collegamento a un oggetto dice il nome che l\'app mostra', () => {
        const texts = FILES.map(read);
        expect(texts.reduce((sum, text) => sum + labels(text).length, 0)).toBeGreaterThan(300);
        const found = new Set(texts.flatMap(labelProblems));
        expect([...found].filter(problem => !(problem in LABEL_AS_WRITTEN))).toEqual([]);
        expect(Object.keys(LABEL_AS_WRITTEN).filter(key => !found.has(key)), 'eccezioni che non servono più').toEqual([]);
    }, 60_000); // la prima lettura di tutti i file

    it('nessun nome di prima di più parole resta nei testi', () => {
        expect('Un Trovastrada Arcaico, le fasciature dei colpi potenti e una camicia di maglia'.match(FORMER_PATTERN)).toEqual(['Trovastrada Arcaico', 'fasciature dei colpi potenti', 'camicia di maglia']);
        const found = FILES.filter(file => !file.endsWith('nomi-duplicati-whitelist.json')).flatMap(file => [...read(file).matchAll(FORMER_PATTERN)].map(m => `${file}: ${m[0]}`));
        expect(found).toEqual([]);
        expect(Object.keys(STILL_USED).filter(name => !FORMER.includes(name)), 'eccezioni che non sono nomi di prima').toEqual([]);
        for (const folder of ['src/utils/', 'src/components/']) expect(FILES.some(file => file.startsWith(folder)), folder).toBe(true);
    });

    it('le forme di prima con un uso ancora giusto restano solo lì', () => {
        const texts = FILES.map(file => [file, read(file)] as const);
        for (const { former, wrong, examples, fine, allowed } of LIMITED_FORMS) {
            if (former) expect(FORMER).toContain(former);
            for (const example of examples) expect(example.match(wrong), example).toHaveLength(1);
            expect(fine.match(wrong), fine).toBeNull();
            for (const phrase of allowed) expect(texts.reduce((sum, [, text]) => sum + text.split(phrase).length - 1, 0), phrase).toBe(1);
            const found = texts.flatMap(([file, text]) => [...allowed.reduce((rest, phrase) => rest.replace(phrase, ''), text).matchAll(wrong)].map(m => `${file}: ${m[0]}`));
            expect(found).toEqual([]);
        }
    });

    it('nessun oggetto porta ancora un nome di prima, salvo quelli passati a un altro oggetto', () => {
        const reused = new Set(['Falcione', 'Scudo Magnetico', 'Mazzafrusto', 'Manganello', 'Sfollagente']);
        expect(ROWS.length).toBeGreaterThan(300);
        for (const row of ROWS) {
            const [former, english] = row.split('|');
            expect(NAMES[english], row).not.toBe(former);
            if (Object.values(NAMES).includes(former)) expect(reused, row).toContain(former);
        }
    });
});
