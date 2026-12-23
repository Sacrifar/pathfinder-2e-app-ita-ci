/**
 * Forme dei testi italiani uniformate dopo il QA delle creature T5-T15 (fuori lista FL-5…FL-9, docs/report/fix-fl-t05-t15.md).
 * Ogni schema vietato si cerca in tutti i *.it.json (creature comprese: i campi «en» sono inglesi e non toccano questi schemi),
 * nei valori di it.ts e nel testo grezzo dei moduli .ts/.tsx di src/data, src/utils, src/components e src/pages (test esclusi):
 * - «bonus +N oggetto / stato / circostanza» → «bonus di oggetto di +N» (glossario: item bonus = bonus di oggetto);
 * - «Tiro Salvezza» con la S maiuscola (etichetta delle afflizioni compresa) → «Tiro salvezza» / «tiro salvezza», anche nel codice:
 *   il parser delle annotazioni @Check scrive «tiro salvezza (base) su Tempra CD 19» (decisione utente 2026-12-04);
 * - «tiro salvezza Tempra» senza preposizione → «tiro salvezza su Tempra» («tiro salvezza Riflessi base» → «tiro salvezza base su Riflessi»);
 * - il tratto envision reso in modo diverso da «visualizzazione» dopo il simbolo d'azione o tra i tratti dell'attivazione;
 * - «Runefabbro» e «Fabbro di Rune»: la classe Runesmith è «Fabbro delle Rune» (translations.ts, decisione utente 2026-12-04);
 * - «cheat sheet» nei valori di it.ts: la finestra è il «Promemoria del GM».
 * Tiri salvezza: la forma giusta è «tiro salvezza su Tempra / Riflessi / Volontà» (anche «base su» e davanti a @Check), mai «di»
 * (glossario, decisione utente 2026-12-04). Nei testi la regola `tiro-salvezza-di` di glossario-vietati.json; qui si guarda in più
 * il codice che compone le frasi (loader, famiglie del bestiario, evocazioni, prerequisiti).
 * Nomi di incantesimo in corsivo: sempre nella forma di spells.it.json, con le maiuscole («<em>Guarigione</em>», mai
 * «<em>guarigione</em>» né «<em>Forma selvaggia</em>»), anche subito dopo il link (decisione utente 2026-12-04; prima del
 * passaggio erano 914 corsivi minuscoli e 19 con le maiuscole a metà, report docs/report/uniformazioni-testi.md).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listItalianJsonFiles, readJsonFile } from './glossarioLib';
import { it as itDict } from './it';

const SRC = join(__dirname, '..');
const REPO = join(SRC, '..');

const VIETATI: { nome: string; re: RegExp }[] = [
    { nome: 'bonus +N tipo', re: /\bbonus [+−-]\d+ (?:oggetto|stato|circostanza)\b/g },
    { nome: 'bonus senza spazio', re: /\b(?:bonus|penalità) di (?:\p{L}+ di )?[+−–-]\d+(?!d\d)\p{L}/gu },
    // envision: dopo il simbolo d'azione, oppure come voce di un elenco di tratti (seguita da «,» o «)»): la prosa tra
    // parentesi («(immaginare un luogo…)») resta libera
    { nome: 'envision', re: /<\/span>\s*\(?(?:immaginare|immaginazione|visualizzare)\b/gi },
    { nome: 'envision', re: /(?:\((?:comando, )?|\) |comand(?:o|are), )(?:immaginare|immaginazione|visualizzare)(?=,|\))/gi },
    { nome: 'Fabbro di Rune', re: /\bFabbr[oi] di Rune\b/gi },
    { nome: 'Runefabbro', re: /\bRunefabbr[oi]\b/gi },
    // la maiuscola resta nei nomi delle capacità, dopo una parola maiuscola o davanti a una («Tiri Salvezza su Riflessi»,
    // «Bonus di Stato ai Tiri Salvezza», «Tiro Salvezza Potenziato»), non dentro una frase o in un'etichetta
    // («un Tiro Salvezza su», «+1 ai Tiri Salvezza», «<strong>Tiro Salvezza</strong>»)
    { nome: 'Tiro Salvezza maiuscolo', re: /(?<!\p{Lu}\p{Ll}* (?:(?:al|del|di|nel|sul) )?)\bTiro Salvezza\b(?! \p{Lu})|(?<!\p{Lu}\p{Ll}* )\b(?:ai|nei|dei|sui) Tiri Salvezza\b/gu },
    { nome: 'salvezza senza «su»', re: /\bsalvezza\s+(?:base\s+)?(?:Tempra|Riflessi|Volont[àa])(?![\p{L}])/giu },
    // anche l'abbreviazione (decisione del coordinatore, revisione #479): «TS su Volontà», «TS base su Riflessi»
    { nome: 'TS senza «su»', re: /\bTS\s+(?:base\s+)?(?:Tempra|Riflessi|Volont[àa])(?![\p{L}])/gu },
    // runa Striking nella prosa: «spada lunga +2 colpo potente», senza «con/di/a/del» (decisione utente 2026-12-04)
    // anche con «runa di» e con un aggettivo di runa tra la cifra e la preposizione («+2 infuocate con runa di colpo potente», revisione #483)
    { nome: 'colpo potente con preposizione', re: /\+\d (?:\p{L}+ )?(?:con|di|a|del|della|dei|delle|da) (?:la |una )?(?:runa (?:di |del )?)?colpo potente\b/giu },
    // anche con la preposizione davanti e la cifra dopo, dentro il nome dell'arma («pugnale a colpo potente +1», «Spada Lunga del
    // Colpo Potente +1», «arma di colpo potente superiore +2» → «pugnale +1 colpo potente», «Spada Lunga +1 Colpo Potente», «arma +2
    // colpo potente superiore»; lotto uniformazioni C). Restano liberi i discorsi sulla runa («una runa di colpo potente», «le rune
    // di colpo potente») e le Fasciature dei Colpi Potenti, che sono un oggetto e non la runa
    { nome: 'preposizione davanti a colpo potente', re: /(?<!\brun[ae] )\b(?:con|col|di|a|del|della|dei|delle|da) (?:la |una )?colpo potente\b/giu },
    // la cifra va prima di «colpo potente», subito dopo l'arma: «klar +1 colpo potente ferente», mai «klar ferente colpo potente +1»
    // (revisione #526)
    { nome: 'cifra dopo colpo potente', re: /colpo potente(?: superiore| maggiore)?(?:<\/em>)?\s*\+\d/giu },
    // Ghost Touch = «Tocco Spettrale» come la runa, «tocco spettrale» in prosa (glossario, ritocchi 2026-11-16; revisione #526).
    // «Tocco Fantasma» con le due maiuscole resta libero: è la capacità Phantom Touch di una creatura
    { nome: 'tocco fantasma', re: /\b(?!Tocco Fantasma\b)[Tt]occo [Ff]antasm\p{L}*/gu },
    // Retributive Strike = «Colpo Punitivo» ovunque, anche la versione Esaltata (decisione utente 2026-12-04, PR #483)
    { nome: 'Colpo Retributivo', re: /\bColp[oi] Retributiv[oi]\b/gi },
    // danni persistenti con il tipo: «danni persistenti da fuoco», mai «danni da fuoco persistenti», anche senza numero davanti
    // (glossario, persistent damage con il tipo; PR #483). «danni da schizzo o persistenti» è un'altra cosa e resta libera
    { nome: 'danni da <tipo> persistenti', re: /\bdann[oi] da (?!schizzo\b)\p{L}+ persistent[ei]\b/giu },
    // Red Mantis = «Mantide Rossa»: la regola `mantis-rossa` di glossario-vietati.json non legge le tabelle dei moduli con chiavi inglesi
    // (SCHOOL_NAME_IT di wizardArcaneSchool.ts diceva «Scuola di Magia della Mantis Rossa», QA n244)
    { nome: 'Mantis Rossa', re: /\bMantis Ross[ae]\b/gi },
    // Un tiro salvezza non è un «tiro di Riflessi» né una «prova di Tempra» (QA n256, R2)
    { nome: 'salvezza chiamata prova/tiro di', re: /\b(?:prov[ae]|tir[oi]) (?:di|della) (?:Tempra|Riflessi|Volontà)(?![\p{L}])/giu },
    // Il tratto bravado è «spavalderia» (QA n256, FL8)
    { nome: 'tratto bravado', re: /tratto bravado/gi },
    // Anche le CD delle difese: «CD su Volontà» (decisione utente 2026-12-07; QA n256, FL13)
    { nome: 'CD senza «su»', re: /\bCD (?:Tempra|Riflessi|Volontà)(?![\p{L}])/gu },
];
/** Solo nei testi (JSON e it.ts): nel codice «cheat sheet» può restare negli identificatori e nei commenti. */
const VIETATI_TESTI: { nome: string; re: RegExp }[] = [
    { nome: 'cheat sheet', re: /\bcheat sheet\b/gi },
];

const trova = (testo: string, regole: { nome: string; re: RegExp }[], dove: string): string[] =>
    regole.flatMap(({ nome, re }) => (testo.match(re) ?? []).map((m) => `${dove} [${nome}]: ${m}`));

/** «tiro salvezza di Tempra», «tiri salvezza base di Riflessi»…: la forma giusta usa «su». */
const contaSalvezzaDi = (testo: string): number =>
    (testo.match(/salvezza\s+(?:base\s+)?(?:@Check\[[^\]]*\](?:\{[^}]*\})?\s+(?:base\s+)?)?di\s+(?:Tempra|Riflessi|Volont[àa]|@Check)/gi) ?? []).length;

const SALTA = new Set(['pf2e', 'generated', 'module', 'scripts', 'util', 'node_modules', '__fixtures__', '__reference__', 'i18n']);
const moduli = (): string[] => {
    const cammina = (cartella: string): string[] => readdirSync(cartella, { withFileTypes: true }).flatMap((e) => {
        const p = join(cartella, e.name);
        if (e.isDirectory()) return SALTA.has(e.name) ? [] : cammina(p);
        return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
    });
    return ['data', 'utils', 'components', 'pages'].flatMap((c) => cammina(join(SRC, c)));
};

describe('forme dei testi italiani (QA creature T5-T15, fuori lista)', () => {
    it('le regole trovano le forme vietate e lasciano passare quelle giuste', () => {
        const sbagliato = 'un bonus +1 oggetto alla CA; <strong>Tiro Salvezza</strong>; <span class="action-glyph">2</span> immaginare, Interagire; '
            + '10 minuti (comando, immaginazione, Interagire); Gestione Fabbro di Rune; CD di classe del fabbro di rune; Gestione Runefabbro; '
            + 'Cheat sheet del GM; un tiro salvezza Tempra; tiro salvezza Riflessi base; nei Tiri Salvezza su Volontà; un Tiro Salvezza su Tempra; '
            + 'un bonus di oggetto di +1alla CA; una penalità di –2ai tiri; un TS Volontà CD 20; TS Riflessi base; TS base Riflessi; '
            + 'una spada lunga +2 con colpo potente; un\'arma +1 a colpo potente; una Mazza +1 del Colpo Potente; '
            + 'la reazione Colpo Retributivo; Colpo Retributivo Esaltato; '
            + 'i danni da fuoco persistenti; 1 danno da veleno persistente; {Danni da Fuoco Persistenti}; '
            + 'un pugnale +1 con runa di colpo potente; guisarme +2 infuocate con runa di colpo potente superiore; '
            + 'un pugnale a colpo potente +1; Spada Lunga del Colpo Potente +1; un\'arma di colpo potente superiore +2; '
            + '{Infuocato Superiore} con colpo potente superiore; '
            + 'un <em>klar ferente colpo potente +1</em>; L\'arma diventa <em>colpo potente superiore</em> +2; '
            + 'la runa di proprietà tocco fantasma; un\'arma <em>tocco fantasmatico</em>; Tocco fantasma; '
            + '\'Red Mantis Magic School\': \'Scuola di Magia della Mantis Rossa\'';
        expect(trova(sbagliato, [...VIETATI, ...VIETATI_TESTI], 'x').map((r) => r.replace(/^x \[([^\]]+)\].*$/, '$1')).sort()).toEqual([
            'Colpo Retributivo', 'Colpo Retributivo', 'Fabbro di Rune', 'Fabbro di Rune', 'Mantis Rossa', 'Runefabbro', 'TS senza «su»', 'TS senza «su»', 'TS senza «su»',
            'Tiro Salvezza maiuscolo', 'Tiro Salvezza maiuscolo', 'Tiro Salvezza maiuscolo', 'bonus +N tipo', 'bonus senza spazio', 'bonus senza spazio',
            'cheat sheet', ...Array<string>(5).fill('cifra dopo colpo potente'), 'colpo potente con preposizione', 'colpo potente con preposizione', 'colpo potente con preposizione',
            'colpo potente con preposizione', 'colpo potente con preposizione',
            'danni da <tipo> persistenti', 'danni da <tipo> persistenti', 'danni da <tipo> persistenti',
            'envision', 'envision',
            ...Array<string>(7).fill('preposizione davanti a colpo potente'),
            'salvezza senza «su»', 'salvezza senza «su»', 'tocco fantasma', 'tocco fantasma', 'tocco fantasma',
        ]);
        expect(contaSalvezzaDi('un tiro salvezza di Tempra; tiro salvezza base di Riflessi; tiro salvezza di @Check[will]; tiro salvezza @Check[reflex|basic] di Riflessi; '
            + 'tiri salvezza su Volontà; tiro salvezza @Check[reflex] su Riflessi; CD del tiro salvezza di 19')).toBe(4);
        const giusto = 'un bonus di oggetto di +1 alla CA; un tiro salvezza su Tempra; ai tiri salvezza su Volontà; <strong>Tiro salvezza</strong>; '
            + '<span class="action-glyph">2</span> visualizzazione, Interagire; puoi immaginare un luogo; Gestione del Fabbro delle Rune; Promemoria del GM; '
            + 'tiro salvezza base su Riflessi CD 19; Tiro salvezza su Tempra; la CD del tiro salvezza di 19; Tiri Salvezza su Riflessi; Bonus di Stato ai Tiri Salvezza; '
            + 'Tiro Salvezza Potenziato; Difesa del Tiro Salvezza; (immaginare un luogo lontano); un bonus di oggetto di +1 alla CA; '
            + 'bonus di stato di +1d6 ai danni; TS su Volontà CD 20; TS base su Riflessi; tiro salvezza sui Riflessi; sulla Volontà; '
            + 'una spada lunga +2 colpo potente superiore; la runa di colpo potente; Bastone +1 Colpo Potente; '
            + 'la reazione Colpo Punitivo; Colpo Punitivo Esaltato; Percossa Punitiva; Proiezione Punitiva; Runa Punitiva; '
            + 'i danni persistenti da fuoco; 1 danno persistente da veleno; danni mentali persistenti; i danni da schizzo o persistenti; '
            + 'guisarme +2 colpo potente superiore e infuocate; il bonus sale a +3 se l\'arma ha una runa di colpo potente superiore; '
            + 'le rune di colpo potente; gli effetti di una Runa di Colpo Potente; una runa del colpo potente maggiore; '
            + 'un pugnale +1 colpo potente; Spada Lunga +1 Colpo Potente; un\'arma +2 colpo potente superiore; Dardo +1 Colpo Potente del Ritorno; '
            + 'fasciature dei colpi potenti +1 colpo potente; le Fasciature dei Colpi Potenti; Rune delle fasciature dei colpi potenti; '
            + 'la runa di proprietà tocco spettrale; Runa Tocco Spettrale; la capacità Tocco Fantasma (Phantom Touch); '
            + '\'Red Mantis Magic School\': \'Scuola di Magia della Mantide Rossa\'; Dio Mantide Achaekek';
        expect(trova(giusto, [...VIETATI, ...VIETATI_TESTI], 'x')).toEqual([]);
    });

    it('salvezze chiamate «prova/tiro di» e CD senza «su» (QA n256)', () => {
        const nomi = (testo: string) => trova(testo, VIETATI, 'x').map((r) => r.replace(/^x \[([^\]]+)\].*$/, '$1'));
        expect(nomi('ai tiri di Riflessi; prova di Tempra; la CD Volontà')).toEqual(['salvezza chiamata prova/tiro di', 'salvezza chiamata prova/tiro di', 'CD senza «su»']);
        expect(nomi('ai tiri salvezza su Riflessi; la CD su Volontà; CD di classe')).toEqual([]);
    });

    it('nessuna forma vietata nei file *.it.json', () => {
        const trovati = listItalianJsonFiles().flatMap((f) => trova(readFileSync(join(REPO, f), 'utf8'), [...VIETATI, ...VIETATI_TESTI], f));
        expect(trovati).toEqual([]);
    });

    it('nessuna forma vietata nei valori di it.ts', () => {
        const trovati = Object.entries(itDict).flatMap(([k, v]) => trova(String(v), [...VIETATI, ...VIETATI_TESTI], `it.ts#${k}`));
        expect(trovati).toEqual([]);
    });

    it('nessuna forma vietata nel testo grezzo dei moduli di src/data, src/utils, src/components e src/pages', () => {
        const file = moduli();
        expect(file.some((f) => /classFeatureDescriptionsIt[\\/]/.test(f))).toBe(true);
        const trovati = file.flatMap((f) => trova(readFileSync(f, 'utf8'), VIETATI, f.slice(SRC.length + 1)));
        expect(trovati).toEqual([]);
    });

    it('nessun «tiro salvezza di Tempra/Riflessi/Volontà» nei testi né nel codice che li compone (la forma giusta è «su»)', () => {
        // Decisione utente 2026-12-04 (glossario): sempre «su». Prima del passaggio erano 2289 casi in 81 file.
        const LIMITE = 0;
        const perFile = [
            ...listItalianJsonFiles().map((f) => [f, contaSalvezzaDi(readFileSync(join(REPO, f), 'utf8'))] as const),
            ['src/i18n/it.ts', Object.values(itDict).reduce((n, v) => n + contaSalvezzaDi(String(v)), 0)] as const,
            ...moduli().map((f) => [f.slice(SRC.length + 1), contaSalvezzaDi(readFileSync(f, 'utf8'))] as const),
        ].filter(([, n]) => n > 0);
        const totale = perFile.reduce((n, [, c]) => n + c, 0);
        expect(totale, perFile.map(([f, n]) => `${f}: ${n}`).join('\n')).toBeLessThanOrEqual(LIMITE);
    });

    it('nomi di incantesimo in corsivo sempre con le maiuscole di spells.it.json (testi, it.ts e moduli)', () => {
        // Decisione utente 2026-12-04: «<em>Guarigione</em>», mai «<em>guarigione</em>». Prima del passaggio: 914 minuscoli
        // (uniformazioni testi); il lotto uniformazioni C ha aggiunto <i>, gli spazi interni e le etichette @UUID (2 casi).
        const nomi = (readJsonFile('src/data/i18n/spells.it.json') as { names: Record<string, string> }).names;
        const canonico = new Map<string, string>();
        for (const it of Object.values(nomi)) if (it !== it.toLowerCase()) canonico.set(it.toLowerCase(), it);
        // <em> e <i>, e l'etichetta dei link agli incantesimi (@UUID[...spells...]{Nome}); uno spazio dentro il corsivo o
        // l'etichetta («<em>vedere l'invisibile </em>») conta come forma sbagliata: va fuori (lotto uniformazioni C)
        const corsivi = (testo: string, dove: string): string[] => [
            ...[...testo.matchAll(/<(em|i)>([^<]{2,60})<\/\1>/g)].map((m) => [m[2], m[0]] as const),
            ...[...testo.matchAll(/@UUID\[[^\]]*\bspells[^\]]*\]\{([^}]{2,60})\}/g)].map((m) => [m[1], m[0]] as const),
        ].flatMap(([nome, forma]) => {
            const giusto = canonico.get(nome.trim().toLowerCase());
            return giusto && nome !== giusto ? [`${dove}: ${forma} → ${giusto}`] : [];
        });
        expect(corsivi('<em>guarigione</em>, <em>Forma selvaggia</em>, <em>Guarigione</em>, <em>Forma Selvaggia</em>, <em>bonus</em>, '
            + '<i>guarigione</i>, <em>Guarigione </em>, <i>Guarigione</i>, @UUID[Compendium.pf2e.spells-srd.Item.Heal]{ guarigione}, '
            + '@UUID[Compendium.pf2e.spells-srd.Item.Heal]{Guarigione}, @UUID[Compendium.pf2e.equipment-srd.Item.X]{guarigione}', 'x'))
            .toEqual([
                'x: <em>guarigione</em> → Guarigione', 'x: <em>Forma selvaggia</em> → Forma Selvaggia', 'x: <i>guarigione</i> → Guarigione',
                'x: <em>Guarigione </em> → Guarigione', 'x: @UUID[Compendium.pf2e.spells-srd.Item.Heal]{ guarigione} → Guarigione',
            ]);
        const trovati = [
            ...listItalianJsonFiles().flatMap((f) => corsivi(readFileSync(join(REPO, f), 'utf8'), f)),
            ...Object.entries(itDict).flatMap(([k, v]) => corsivi(String(v), `it.ts#${k}`)),
            ...moduli().flatMap((f) => corsivi(readFileSync(f, 'utf8'), f.slice(SRC.length + 1))),
        ];
        expect(trovati).toEqual([]);
    });
});
