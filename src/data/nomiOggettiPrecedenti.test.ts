/**
 * Lotto 5 dei nomi ufficiali (docs/report/nomi-lotto5.md): i nomi italiani degli oggetti.
 * - L'etichetta di un collegamento a un oggetto usa le parole del nome che l'app mostra (nella frase può essere al plurale, in minuscolo o
 *   senza il grado: «fasciature dei colpi possenti», «frecce»), come la guardia dei link agli incantesimi.
 * - I nomi di prima di più parole non tornano nei testi. L'elenco è quello con cui si ritrovano gli oggetti salvati
 *   (`LOT_5_FORMER_NAMES`): un nome aggiunto lì vale anche qui. Le parole sole («Corazza», «Sacro», «Scala») sono anche parole comuni.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOT_5_FORMER_NAMES } from '../utils/formerItalianItemNamesLot5';

const ROOT = process.cwd();
const NAMES = (JSON.parse(readFileSync(join(ROOT, 'src/data/i18n/equipment.it.json'), 'utf8')) as { names: Record<string, string> }).names;

const SKIP = new Set(['pf2e', 'generated', 'module', 'scripts', 'util']);
const sources = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : sources(path);
    return /\.json$|\.ts$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
});
const FILES = [...sources('src/data'), 'src/i18n/it.ts'];
const read = (file: string): string => readFileSync(join(ROOT, file), 'utf8').replace(/\\'/g, '\'');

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
    'Arco da Guanto': 'dentro «Arco da Guanto d\'Arme», il nome di oggi',
    'Bastone a Spada': 'capacità di creatura Sword Cane Duelist (nomi delle capacità: fuori dal lotto)',
    'Bastone da Passeggio': 'il bastone per camminare, nelle descrizioni e nei Colpi',
    'Brocchiere da Guanto': 'dentro «Brocchiere da Guanto d\'Arme»',
    'Cambio di Taglia': '«questo cambio di taglia non concede bonus»',
    'Coda a Frusta': 'la coda di una creatura',
    'Colpo Potente': '«sferrare un colpo potente»',
    'Colpo Rapido': 'talento Quick Shot',
    'Cuoio di Hodag': 'dentro «Armatura di Cuoio di Hodag»',
    'Dipinto Maggiore di una Leggenda': 'cambiano solo le maiuscole',
    'Flauto d\'Argento da Virtuoso': 'cambiano solo le maiuscole',
    'Ghiandole Velenifere': 'le ghiandole di una creatura',
    'Guanto Chiodato': 'il «spiked glove» sul Faro del Duellante, non l\'arma Spiked Gauntlet',
    'Il Demone': '«il demone subisce 3d6 danni»: la creatura',
    'Pozione di Resistenza': 'dentro «Pozione di Resistenza all\'Acido»',
    'Scudo Magnetico': 'oggi è Lodestone Shield',
    'Serbatoio Magico': '«creano un serbatoio magico»',
    'Tocco Spettrale': 'Colpo di creatura Ghostly Touch; della runa si occupa glossario-vietati.json',
    'Taglia-Cani': 'capacità di creatura Dogslicer Cruelty (fuori dal lotto)',
    'Utensili da Cucina': '«vari utensili da cucina»',
    'Violino di Legno Crepuscolare di una leggenda': 'cambiano solo le maiuscole',
};
const ROWS = LOT_5_FORMER_NAMES.trim().split('\n');
const FORMER = [...new Set(ROWS.map(row => row.split('|')[0]))].filter(name => /[ -]/.test(name));
const pattern = (names: readonly string[]): RegExp => new RegExp(
    `(?<!\\p{L})(?:${[...names].sort((a, b) => b.length - a.length).map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, '[\'’]')).join('|')})(?!\\p{L})`, 'giu');
const FORMER_PATTERN = pattern(FORMER.filter(name => !(name in STILL_USED)));

describe('nomi degli oggetti dopo il lotto 5', () => {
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
    });

    it('nessun nome di prima di più parole resta nei testi', () => {
        expect('Un Trovastrada Arcaico, le fasciature dei colpi potenti e una camicia di maglia'.match(FORMER_PATTERN)).toEqual(['Trovastrada Arcaico', 'fasciature dei colpi potenti', 'camicia di maglia']);
        const found = FILES.filter(file => !file.endsWith('nomi-duplicati-whitelist.json')).flatMap(file => [...read(file).matchAll(FORMER_PATTERN)].map(m => `${file}: ${m[0]}`));
        expect(found).toEqual([]);
        expect(Object.keys(STILL_USED).filter(name => !FORMER.includes(name)), 'eccezioni che non sono nomi di prima').toEqual([]);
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
