/**
 * Inventario di una classe generato dai dati (progetto §2.4): sottoclassi di tutti i manuali, talenti di classe, scelte, concessioni
 * «se già addestrato», più i talenti che servono a riempire gli altri posti. Un manuale nuovo entra da solo. I prerequisiti li legge
 * `prerequisiti.ts`; i nomi che citano si risolvono qui sui dati.
 */
import { getClasses, getFeats, getWeapons, type LoadedFeat } from '../../data/pf2e-loader';
import { loadClassFeatures, type ClassFeature } from '../../data/classFeatures';
import { getGameData } from '../../data/gameDataStore';
import { getDeityData } from '../../data/deities';
import { foundrySlug } from '../../utils/foundrySlug';
import { elencoOrigini, gruppiArmi, leggiPrerequisitoDiClasse, profiliDivini, talentoSemplice, type Origine, type Profilo } from './assi';
import { ABILITA, CARATTERISTICHE, DEDIZIONI_EQUIVALENTI, leggiPrerequisito, TALENTI_AGGIUNTIVI, vieArchetipo, type Requisito } from './prerequisiti';
import { confronta } from './seme';
import { REVISIONE, type VoceTesto } from './scelteTesto';
import { withSupplementFeatTags } from '../../data/featSupplementRules';
import { dettaglioDi, type Dettaglio } from './dettagli';
import classi from '../classi.json';
export interface SceltaInventario {
    /** La ChoiceSet sostituisce una concessione se un'altra fonte ha già dato quel talento. */
    inveceDi?: string;
    fonte: string;
    flag: string;
    /** `null`: elenco aperto (o non ricavabile dai dati), il valore lo sceglie la sessione */
    opzioni: string[] | null;
    /** Il valore lo decidono le competenze nelle armature (Armor Proficiency): il tipo successivo a quelli già addestrati */
    difese?: boolean;
    /** Gli oggetti delle frasi del testo che questa scelta già copre */
    copre: string[];
}

/** Scelta che decide l'abilità di una concessione «già addestrata» (ordine, mistero, stirpe, patrono, eidolon, divinità) */
export interface DaScelta {
    flag: string;
    /** Opzione → abilità che dà */
    opzioni: Record<string, string[]>;
}

export interface GiaAddestrato {
    /** Abilità nominate nella frase */
    abilita: string[];
    /** La frase nomina anche un'abilità decisa da un'altra scelta (ordine, mistero, stirpe magica, divinità) */
    daScelta: boolean;
    frase: string;
}

export interface Talento {
    nome: string;
    livello: number;
    requisiti: Requisito[];
    /** Quante volte si può prendere */
    volte: number;
    scelte: SceltaInventario[];
    /** Talenti che le sue regole danno sempre (GrantItem senza condizioni) */
    concede: string[];
    /** Fra i concessi: quelli che il testo dà «con qualsiasi abilità» (Enigma's Knowledge): la scelta si fa giocando */
    concedeLiberi: string[];
    /** Fra i concessi: quelli che il testo dà «nella stessa abilità» scelta qui (Quah Bond → Assurance) */
    concedeStessaAbilita: string[];
    /** Talento di stirpe di una classe con le origini a rotazione: i tratti delle stirpi che lo possono prendere */
    stirpi?: string[];
    /** Talento d'archetipo che va in un posto di abilità invece che di classe */
    diAbilita?: true;
}

/** `abilita`: quelle che le sue regole addestrano */
export interface TalentoDiStirpe extends Talento { abilita: string[]; aperta: boolean }

export interface Sottoclasse {
    dettaglio?: Dettaglio;
    percorsiImposti?: string[][];
    scuola?: { id: string; senzaTesi: boolean };
    alternativa?: boolean;
    nome: string;
    /** Abilità addestrate dalle regole della sottoclasse */
    abilita: string[];
    /** Caratteristiche chiave fra cui scegliere (vuoto: quella della classe) */
    chiavi: string[];
    /** Talenti dati; `posto` = livello del posto di classe che il talento occupa */
    talentiDati: Array<{ nome: string; livello: number; posto?: number; soloArmaSemplice?: true }>;
    scelte: SceltaInventario[];
    giaAddestrato: GiaAddestrato | null;
    /** La chiave può essere la caratteristica da incantesimo della dedizione scelta (Truffatore Mistico) */
    chiaveDaDedizione: boolean;
    /** Abilità libere al 1° quando la sottoclasse sostituisce quelle della classe («instead of», Avenger) */
    abilitaLibere?: number;
    /** Privilegi di classe che la sottoclasse non dà (minuscoli) */
    privilegiTolti: string[];
    /** Addestra nell'arma preferita della divinità */
    armaDivina: boolean;
    /** Talento → livello del prerequisito per questa sottoclasse, più basso di quello del talento */
    livelliRidotti: Record<string, number>;
    /** Armature in cui addestra, oltre a quelle della classe */
    armature: string[];
    daScelta?: DaScelta;
    /** La classe non ha sottoclassi (Guerriero): è la classe com'è, senza una casella da scegliere */
    senzaCasella?: true;
    /** Livello da cui la dottrina rende esperti nell'arma preferita della divinità */
    armaEsperta?: number;
    /** La dottrina sostituisce la fonte divina (Battle Creed) */
    senzaFonte?: true;
}

export interface Dedizione extends Talento {
    giaAddestrato: GiaAddestrato | null;
    daScelta?: DaScelta;
}

/** Una frase con una scelta scritta solo nel testo; `oggetto` = che cosa si sceglie (`null`: non classificata) */
export interface SceltaNelTesto {
    fonte: string;
    frase: string;
    oggetto: string | null;
    decisione?: string;
    maestroIn?: string;
}

/** Dove una frase fa scegliere; «select this feat» è l'atto di prendere il talento, non una scelta */
const ANCORA = /\bchoose\b|\bselect\b(?! (?:this|the|it)\b)|\bof your choice\b|\bchosen from\b|\bspell repertoire with\b|\b(?:add|gain) (?:the )?formulas\b/i;

/** Le clausole di un testo che chiedono una scelta (le candidate: che cosa si sceglie lo dice `REVISIONE`) */
export function clausoleConScelta(html: string, conGiaAddestrato: boolean): string[] {
    return frasi(testoSemplice(html))
        .filter(frase => conGiaAddestrato || leggiGiaAddestrato(frase) === null)
        .flatMap(frase => frase.split(/;\s+/))
        .filter(clausola => ANCORA.test(clausola));
}

/**
 * Le scelte scritte solo nel testo di una fonte, dalla revisione a mano (`scelteTesto.ts`). `conGiaAddestrato`: la frase «se eri già
 * addestrato» resta una scelta (talenti di riempimento e di classe); le Dedizioni e le sottoclassi la risolvono con i due casi del piano.
 * Una fonte non rivista, o rivista su un testo con un altro numero di frasi (anche zero, anche se quelle rimaste sono tutte del caso
 * «già addestrato»), dà una voce `oggetto: null`: il confronto col numero registrato viene prima di ogni filtro.
 */
export function scelteNelTesto(fonte: string, html: string, conGiaAddestrato = false, revisione: Readonly<Record<string, VoceTesto>> = REVISIONE): SceltaNelTesto[] {
    const candidate = clausoleConScelta(html, true);
    const voce = revisione[fonte];
    if (!voce && !candidate.length) return [];
    if (!voce || voce[0] !== candidate.length) {
        // almeno una voce non classificata, anche se le frasi rimaste sono tutte del caso «già addestrato» che questa fonte risolve a parte
        const viste = clausoleConScelta(html, conGiaAddestrato);
        const frasiDaDire = viste.length ? viste : candidate.length ? candidate : [`la revisione prevedeva ${voce![0]} frasi di scelta, il testo non ne ha`];
        return frasiDaDire.map(frase => ({ fonte, frase, oggetto: null }));
    }
    return voce[1].map(s => ({ fonte, frase: voce[2], ...(typeof s === 'string' ? { oggetto: s } : s) }));
}

/** Che cosa copre una ChoiceSet, dalla sua casella: le frasi dello stesso oggetto non sono un'altra scelta */
export function copreDi(flag: string, opzioni: string[] | null, fonte?: string): string[] {
    const per: Array<[RegExp, string[]]> = [
        [/deity/i, ['divinita']], [/muse|racket/i, ['sottoclasse']], [/spell|cantrip/i, ['incantesimo', 'scuola']],
        [/skill|assurance|lore/i, ['abilita']], [/feat|ambition|talent|training/i, ['talento']], [/weapon|arma/i, ['arma']],
        [/language/i, ['lingua']], [/tradition/i, ['tradizione']],
        [/order|mind|bloodline|patron|mystery|eidolon|apparition|lesson|school|ancestry/i, ['percorso', 'scuola']],
    ];
    // Le tre evoluzioni di Mutazione sono alternative.
    const dalNome = per.filter(([forma]) => forma.test(flag)).flatMap(([, oggetti]) => oggetti);
    // Per «altro» ed «elenco» serve il riscontro della casella specifica della fonte.
    if (fonte === 'Bloodline Mutation' && flag === 'scelta4') dalNome.push('elenco');
    if (fonte === 'School of Rooted Wisdom' && flag === 'branch') dalNome.push('elenco');
    if (fonte === 'Adopted Ancestry' && flag === 'ancestry') dalNome.push('altro');
    if (fonte === 'Domain Initiate' && flag === 'domainInitiate') dalNome.push('dominio');
    if (fonte === 'Advanced Weapon Training' && flag === 'group') dalNome.push('gruppo');
    if (fonte === 'Warrior of Legend' && flag === 'warriorOfLegendCursedWeakness') dalNome.push('elenco');
    if ((fonte === 'Canny Acumen' && flag === 'cannyAcumen')
        || (fonte === 'Specialty Crafting' && flag === 'specialtyCrafting')
        || (fonte === 'Virtuosic Performer' && flag === 'performanceType')
        || (fonte === 'Wilderness Spotter' && flag === 'terrain')
        // Terrain Stalker non ha flag nel JSON.
        || (fonte === 'Terrain Stalker' && opzioni?.join(',') === 'rubble,snow,underbrush')) dalNome.push('elenco');
    const abilita = opzioni?.length && opzioni.every(o => (ABILITA as readonly string[]).includes(o)) ? ['abilita'] : [];
    // la Dedizione che una sottoclasse fa scegliere (Truffatore Mistico)
    const dedizioni = opzioni?.length && opzioni.every(o => / Dedication$/.test(o)) ? ['talento'] : [];
    return [...new Set([...dalNome, ...abilita, ...dedizioni])];
}

export interface Inventario {
    classe: string;
    sottoclassi: Sottoclasse[];
    secondarie?: string[];
    /** Prerequisito esplicito di una specializzazione assente nel Remaster. Da coprire con un'altra classe. */
    soloAltreClassi?: string[];
    talenti: Talento[];
    /** Talenti di classe che «Natural Ambition» non può dare (esclusioni della sua ChoiceSet) */
    esclusiAmbizione: string[];
    dedizioni: Dedizione[];
    /** Vie richieste dai talenti di classe, distinte dalle Dedizioni concesse dalle sottoclassi. */
    archetipi: Talento[];
    riempimento: { skill: Talento[]; general: Talento[]; ancestry: Talento[] };
    /** I talenti di stirpe con uno di questi tratti, per i PG vari. `aperta`: il testo fa scegliere qualcosa che le regole non dicono */
    diStirpe: (tratti: string[]) => TalentoDiStirpe[];
    /** Nome (minuscolo) di privilegio, azione o incantesimo di classe → livello a cui lo si ha */
    privilegi: Record<string, number>;
    posti: { class: number[]; skill: number[]; general: number[]; ancestry: number[]; aumenti: number[] };
    abilitaClasse: string[];
    abilitaLibere: number;
    /** Armature (leggera, media, pesante) in cui la classe è addestrata */
    difeseClasse: string[];
    chiaveClasse: string[];
    percezione: { base: number; master?: number; legendary?: number };
    armi: Record<string, string>;
    competenzeArmi: Record<string, number>;
    /** Arma → divinità che l'hanno come preferita */
    armiDivine: Record<string, string[]>;
    /** Divinità → la sua abilità divina */
    abilitaDivine: Record<string, string[]>;
    /** Scelte scritte solo nel testo di privilegi, sottoclassi, talenti di classe, dedizioni e talenti di riempimento */
    testiConScelta: SceltaNelTesto[];
    /** Nomi dei privilegi di classe: ogni personaggio li ha */
    privilegiDiClasse: string[];
    /** Frasi «già addestrato» di forma sconosciuta: devono essere zero */
    nonClassificate: string[];
    /** Le origini a rotazione; vuoto: Umano, Versatile Human e Tomb Born per tutti (Ladro e Bardo) */
    origini: Origine[];
    /** Le divinità, con fonte e santificazione, di una classe che ne serve una (Chierico); vuoto: nessuna */
    profili: Profilo[];
    /** Abilità di classe fra cui se ne sceglie una (Guerriero: Acrobazia o Atletica) */
    abilitaDaScegliere: string[];
    /** Gruppi d'armi fra cui la classe sceglie (Guerriero); vuoto: nessuna scelta */
    gruppiArmi: string[];
    /** I posti di abilità che un privilegio lega ad alcune abilità (Stylish Tricks) */
    vincoli?: Vincoli;
}

/** `abilita`: quelle fisse, a cui si aggiunge quella della sottoclasse. `aumenti`: agli stessi livelli c'è anche un aumento in più */
export interface Vincoli { livelli: number[]; abilita: string[]; aumenti: boolean }

/** Le abilità per caratteristica (Player Core, «Skills»). La Sapienza, che è di Intelligenza, qui non ha un nome suo. */
const ABILITA_DI: Record<string, string[]> = {
    Intelligence: ['arcana', 'crafting', 'occultism', 'society'],
    Wisdom: ['medicine', 'nature', 'religion', 'survival'],
    Charisma: ['deception', 'diplomacy', 'intimidation', 'performance'],
};

/**
 * «At 3rd level, 7th level, and 15th level, you gain an additional skill increase you can apply only to Acrobatics or …» (Stylish Tricks),
 * «At 3rd level and every odd-numbered level thereafter, you gain a skill feat. This feat must be for an Intelligence-, …» (Skillful Lessons)
 */
export function leggiVincoli(testo: string): Vincoli | undefined {
    const dispari = /^At 3rd level and every odd-numbered level thereafter, you gain a skill feat\. This feat must be for an? ((?:\w+-,? (?:or )?)+\w+-based) skill, or for the skill you gained from your methodology\./
        .exec(testo);
    if (dispari) return {
        livelli: Array.from({ length: 9 }, (_, i) => 3 + 2 * i), aumenti: false,
        abilita: Object.entries(ABILITA_DI).flatMap(([car, abilita]) => (dispari[1].includes(car + '-') ? abilita : [])),
    };
    const m = /^At ((?:\d+(?:st|nd|rd|th) level,? (?:and )?)+)you gain an additional skill increase you can apply only to ([A-Z]\w+) or the skill from your .+? You also gain an additional skill feat at these levels\./
        .exec(testo);
    return m ? { livelli: [...m[1].matchAll(/\d+/g)].map(x => Number(x[0])), abilita: [m[2].toLowerCase()], aumenti: true } : undefined;
}

/**
 * Le classi entrate dopo il pilota: origini a rotazione (`resto`: la loro metà dell'elenco) e, negli altri posti, solo talenti senza
 * scelte. Gli elenchi dei talenti di riempimento li provano già il Ladro e il Bardo: qui costerebbero personaggi in più senza coprire
 * nulla della classe.
 */
// Il testo delle competenze iniziali del Guerriero dà la scelta fra Acrobazia e Atletica.
const CON_ORIGINI: Record<string, { resto: number; abilitaDaScegliere: string[]; conGruppi: boolean; conDivinita?: boolean;
    percorsiImposti?: Record<string, string[][]>;
    secondaria?: string; principali?: string[]; scuolaArchetipo?: Record<string, string>;
    abilitaBase?: string; sostituzioni?: Record<string, string>;
}> =
    Object.fromEntries(Object.values(classi).flatMap(c => 'rotazione' in c ? [[c.nome, c.rotazione]] : []));

/**
 * I talenti che una dottrina o un credo dà nel testo, senza regole: «First Doctrine (1st): You gain the Domain Initiate cleric feat», «Moderate
 * Creed (9th): You gain Reactive Strike as a cleric feat», «You must select X as your 2nd-level class feat».
 */
export function talentiNelTesto(testo: string): Sottoclasse['talentiDati'] {
    const esito: Sottoclasse['talentiDati'] = [];
    const imposto = /You must select ([A-Z][\w' ]+?) as your (\d+)(?:st|nd|rd|th)- ?level class feat/.exec(testo);
    if (imposto) esito.push({ nome: imposto[1], livello: Number(imposto[2]), posto: Number(imposto[2]) });
    for (const tappa of testo.split(/(?=(?:[A-Z]\w+ )(?:Doctrine|Creed) \(\d+(?:st|nd|rd|th)\):)/)) {
        const livello = Number(/^\w+ \w+ \((\d+)/.exec(tappa)?.[1]);
        if (!livello) continue;
        for (const m of tappa.matchAll(/(If your deity's favored weapon is a simple weapon or an unarmed attack, )?you gain (?:the )?([A-Z][\w' ]+?) (?:as a )?(?:cleric|general) feat/gi)) {
            esito.push({ nome: m[2], livello, ...(m[1] ? { soloArmaSemplice: true as const } : {}) });
        }
    }
    return esito;
}

/** Livello da cui la dottrina rende esperti nell'arma preferita della divinità */
const livelloArmaEsperta = (testo: string): number | undefined => {
    const tappa = testo.split(/(?=(?:[A-Z]\w+ )(?:Doctrine|Creed) \(\d+(?:st|nd|rd|th)\):)/)
        .find(t => /gain expert proficiency with your deity's favored weapon/i.test(t));
    return tappa ? Number(/^\w+ \w+ \((\d+)/.exec(tappa)?.[1]) || undefined : undefined;
};

export interface Regola { key?: string; path?: string; value?: unknown; uuid?: string; flag?: string; choices?: unknown; predicate?: unknown[] }

export const testoSemplice = (html: string): string => html
    .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, '$1')
    .replace(/@UUID\[[^\]]*?\.Item\.([^\]]+)\]/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const frasi = (testo: string): string[] => testo.split(/(?<=[.!?])\s+/);

/** `null`: la frase non parla di «già addestrato»; `'sconosciuta'`: ne parla in una forma non prevista */
export function leggiGiaAddestrato(frase: string): GiaAddestrato | 'sconosciuta' | 'altro' | null {
    if (!/\balready (?:trained|an? expert|a master|expert)\b/i.test(frase)) return null;
    // «expert if it was already trained»: sale di grado, non c'è nulla da scegliere
    if (/\bexpert if\b/i.test(frase)) return 'altro';
    if (!/skill of your choice|different skill|another skill/i.test(frase)) return 'sconosciuta';
    const prima = frase.split(/;|, you are instead|, you instead|\. /)[0].toLowerCase();
    const abilita = ABILITA.filter(a => new RegExp(`\\b${a}\\b`).test(prima));
    return { abilita, daScelta: /associated|divine skill|order|mystery|bloodline|patron|those skills|deity/i.test(prima), frase };
}


/** I dati grezzi dei talenti: il loader non tiene `otherTags`, e il suo elenco comprende anche i contenuti personalizzati */
function datiGrezzi(): { etichette: Map<string, string[]>; id: Set<string> } {
    const etichette = new Map<string, string[]>();
    const id = new Set<string>();
    for (const modulo of Object.values(getGameData('inventario del banco').feats)) {
        const raw = ((modulo as { default?: unknown }).default ?? modulo) as { _id?: string; name?: string; system?: { traits?: { otherTags?: string[] } } };
        if (raw._id) id.add(raw._id);
        if (raw.name && raw.system?.traits?.otherTags?.length) etichette.set(raw.name, raw.system.traits.otherTags);
    }
    return { etichette, id };
}

/** Le abilità che un privilegio addestra; quelle decise da un'altra sua scelta non hanno un nome e restano fuori */
export const abilitaDelle = (regole: Regola[]): string[] => regole.filter(r => r.key === 'ActiveEffectLike' && r.value === 1)
    .map(r => /^system\.skills\.(\w+)\.rank$/.exec(r.path ?? '')?.[1]).filter((x): x is string => !!x).sort(confronta);

/** «the skill associated with the patron's tradition»: conta la tradizione, non l'abilità propria del patrono (Choir Politic: Religione, non Società) */
const ABILITA_DELLA_TRADIZIONE: Record<string, string> = { arcane: 'arcana', divine: 'religion', occult: 'occultism', primal: 'nature' };
const abilitaDellaTradizione = (regole: Regola[]): string[] => regole.filter(r => r.path === 'system.proficiencies.aliases.witch')
    .map(r => ABILITA_DELLA_TRADIZIONE[String(r.value)]).filter(x => !!x);

/** Parole della concessione «già addestrata» → etichetta delle opzioni nei dati (`divinita`: le divinità) e nome della casella */
const SCELTE_CON_ABILITA: Array<[RegExp, string, string]> = [
    [/\byour order\b|\bdruidic order\b/i, 'druid-order', 'druidicOrder'],
    [/\bmystery\b/i, 'oracle-mystery', 'mystery'],
    [/\bbloodline\b/i, 'sorcerer-bloodline', 'bloodline'],
    [/\bpatron\b/i, 'witch-patron', 'patron'],
    [/\beidolon\b/i, 'summoner-eidolon', 'eidolon'],
    [/\bdeity\b|\bdivine skill\b/i, 'divinita', 'deity'],
];

/** Le armi preferite delle divinità, per arma */
function preferite(): Record<string, string[]> {
    const esito: Record<string, string[]> = {};
    for (const divinita of getDeityData()) {
        for (const arma of divinita.weapons ?? []) (esito[arma.id.replace(/-/g, ' ')] ??= []).push(divinita.name);
    }
    for (const nomi of Object.values(esito)) nomi.sort(confronta);
    return esito;
}

/** Le etichette fra cui le ChoiceSet di un privilegio fanno scegliere le sottoclassi */
export function etichetteDi(regole: ReadonlyArray<{ key?: string; choices?: unknown }>): string[] {
    // un elenco scritto in linea è un array, che ha un suo `filter`: non è quello del filtro
    return regole.filter(r => r.key === 'ChoiceSet' && !Array.isArray(r.choices))
        .flatMap(r => ((r.choices as { filter?: unknown[] })?.filter ?? []).map(x => /^item:tag:(.+)$/.exec(String(x))?.[1]))
        .filter((x): x is string => !!x);
}

/** Un nome di prerequisito risolto su talenti e privilegi; ciò che non si trova resta `ignoto` */
export function risolviNome(
    nome: string, tratto: string, perNome: ReadonlyMap<string, { name: string; category: string; traits: string[] }>,
    privilegi: Readonly<Record<string, number>>,
): Requisito {
    const talento = perNome.get(nome) ?? perNome.get(`${nome} (${tratto})`);
    // un privilegio della classe vince su un talento omonimo che non è della classe (Surprise Attack dell'Assassino)
    const dellaClasse = talento?.category === 'class' && talento.traits.some(t => t.toLowerCase() === tratto);
    if (talento && (dellaClasse || privilegi[nome] === undefined)) return { tipo: 'talento', nome: talento.name };
    if (privilegi[nome] !== undefined) return { tipo: 'privilegio', nome, livello: privilegi[nome] };
    return { tipo: 'ignoto', testo: nome };
}

/** Gli slug (dal nome) degli incantesimi del catalogo */
function incantesimiDelCatalogo(): Set<string> {
    return new Set(Object.values(getGameData('inventario del banco').spells)
        .map(m => ((m as { default?: unknown }).default ?? m) as { name?: string })
        .flatMap(s => (s.name ? [foundrySlug(s.name)] : [])));
}

/**
 * Valori di una ChoiceSet se l'elenco è chiuso e ricavabile dai dati. Un elenco chiuso che nel catalogo non ha nessuna opzione
 * è un errore dei dati, non una scelta aperta: lancia.
 */
export function opzioniDi(regola: Regola, conEtichetta: (etichetta: string) => string[]): string[] | null {
    const c = regola.choices as unknown;
    if (Array.isArray(c)) {
        const valori = c.map(v => String((v as { value?: unknown }).value ?? v).replace(/^system\.skills\.(\w+)\.rank$/, '$1'));
        return valori.length <= 20 ? valori.sort(confronta) : null;
    }
    const filtro = (c as { filter?: unknown[] } | undefined)?.filter;
    // un elenco scritto come `{ or: ['item:slug:shield', …] }` (Arcane Tattoos): i valori sono gli slug
    const slug = (filtro ?? []).flatMap(x => ((x as { or?: unknown[] } | null)?.or ?? []).map(y => /^item:slug:(.+)$/.exec(String(y))?.[1]))
        .filter((y): y is string => !!y);
    if (slug.length) {
        // gli incantesimi che il catalogo non ha (Produce Flame nel filtro di Dragon Spit, sostituito da Ignition) non sono opzioni
        const catalogo = (c as { itemType?: string }).itemType === 'spell' ? incantesimiDelCatalogo() : null;
        const validi = catalogo ? slug.filter(s => catalogo.has(s)) : slug;
        if (!validi.length) throw new Error(`ChoiceSet «${regola.flag ?? ''}»: nessuna delle opzioni (${slug.join(', ')}) è nel catalogo`);
        return validi.length <= 20 ? validi.sort(confronta) : null;
    }
    const etichetta = filtro?.length === 1 && typeof filtro[0] === 'string' ? /^item:tag:(.+)$/.exec(filtro[0])?.[1] : undefined;
    const valori = etichetta ? conEtichetta(etichetta) : [];
    return valori.length && valori.length <= 20 ? valori : null;
}

const scelteDi = (fonte: string, regole: Regola[] | undefined, conEtichetta: (e: string) => string[]): SceltaInventario[] =>
    (regole ?? []).filter(r => r.key === 'ChoiceSet')
        .map((r, i) => {
            const flag = r.flag ?? `scelta${i}`;
            // Una seconda sottoclasse esclude sempre quella primaria. Il filtro del catalogo da solo non è l'elenco offerto.
            const opzioni = flag === 'bloodline' ? null : opzioniDi(r, conEtichetta);
            return {
                fonte, flag, opzioni, copre: copreDi(flag, opzioni, fonte),
                ...(Array.isArray(r.choices) && JSON.stringify(r.choices).includes('"defense:') ? { difese: true } : {}),
            };
        });

const nomeConcesso = (uuid: string | undefined) => /^Compendium\.pf2e\.[\w-]+\.Item\.(.+)$/.exec(uuid ?? '')?.[1];

/** I dadi per livello di un privilegio scritti nelle regole come `ternary(lt(@actor.level, N), a, …, z)` */
export function scaglioni(formula: string): ((livello: number) => number) | undefined {
    const soglie = [...formula.matchAll(/lt\(@actor\.level,\s*(\d+)\),\s*(\d+)/g)].map(m => [Number(m[1]), Number(m[2])]);
    const ultimo = /,\s*(\d+)\)+$/.exec(formula);
    return soglie.length && ultimo ? livello => soglie.find(([sotto]) => livello < sotto)?.[1] ?? Number(ultimo[1]) : undefined;
}

export function inventario(nomeClasse: string): Inventario {
    const classe = getClasses().find(c => c.name === nomeClasse);
    if (!classe) throw new Error(`Classe sconosciuta: ${nomeClasse}`);
    const tratto = nomeClasse.toLowerCase();
    const { etichette: tags, id: idDeiDati } = datiGrezzi();
    const feats = getFeats().filter(f => idDeiDati.has(f.rawId ?? '')).sort((a, b) => confronta(a.name, b.name) || a.level - b.level);
    const perNome = new Map(feats.map(f => [f.name.toLowerCase(), f]));
    const privilegiDati = [...new Map([...loadClassFeatures().values()].map(f => [f.id, f])).values()]
        .sort((a, b) => confronta(a.name, b.name));
    const conEtichetta = (etichetta: string): string[] => [
        ...feats.filter(f => withSupplementFeatTags(f.id, tags.get(f.name) ?? []).includes(etichetta)).map(f => f.name),
        ...privilegiDati.filter(p => p.otherTags?.includes(etichetta)).map(p => p.name),
    ].sort(confronta);

    const testiConScelta: Inventario['testiConScelta'] = [];
    const nonClassificate: string[] = [];
    /** La concessione con la frase che precede: dice quale scelta decide l'abilità («your eidolon's listed skills. For each …») */
    const contesti = new Map<GiaAddestrato, string>();
    /** Legge il testo di una fonte: raccoglie le scelte solo nel testo e la concessione «se già addestrato» */
    const leggiTesto = (fonte: string, html: string, conGiaAddestrato = false): GiaAddestrato | null => {
        let gia: GiaAddestrato | null = null;
        const tutte = frasi(testoSemplice(html));
        for (const [i, frase] of tutte.entries()) {
            const esito = leggiGiaAddestrato(frase);
            if (esito === 'sconosciuta') nonClassificate.push(`${fonte}: ${frase}`);
            else if (esito && esito !== 'altro') {
                gia = esito;
                contesti.set(esito, `${tutte[i - 1] ?? ''} ${frase}`);
            }
        }
        testiConScelta.push(...scelteNelTesto(fonte, html, conGiaAddestrato));
        return gia;
    };

    /** La scelta che decide l'abilità della concessione, con le abilità di ogni opzione lette dai dati */
    const daSceltaDi = (gia: GiaAddestrato | null, regole: Regola[]): { daScelta?: DaScelta } => {
        const trovata = gia?.daScelta ? SCELTE_CON_ABILITA.find(([forma]) => forma.test(contesti.get(gia) ?? '')) : undefined;
        if (!trovata) return {};
        const [, etichetta, casella] = trovata;
        const flag = regole.find(r => r.key === 'ChoiceSet' && etichetteDi([r]).includes(etichetta))?.flag ?? casella;
        const abilita = /\bpatron.s tradition\b/i.test(gia!.frase) ? abilitaDellaTradizione : abilitaDelle;
        const opzioni: Array<[string, string[]]> = etichetta === 'divinita'
            ? getDeityData().map(d => [d.name, [...(d.skills ?? [])]])
            : privilegiDati
                .filter(p => p.otherTags?.includes(etichetta) && !p.otherTags.includes('class-archetype'))
                // un'abilità che dipende da un'ulteriore scelta (stirpe draconica) non è nota: l'opzione resta fuori
                .filter(p => !((p.rules ?? []) as Regola[]).some(r => /^system\.skills\.\{/.test(r.path ?? '')))
                .map(p => [p.name, abilita((p.rules ?? []) as Regola[])]);
        return { daScelta: { flag, opzioni: Object.fromEntries(opzioni.filter(([, a]) => a.length).sort(([a], [b]) => confronta(a, b))) } };
    };

    // privilegi della classe: nome → livello, con ciò che concedono o citano
    const privilegi: Record<string, number> = {};
    const segna = (nome: string, livello: number) => {
        const chiave = nome.toLowerCase();
        privilegi[chiave] = Math.min(privilegi[chiave] ?? livello, livello);
    };
    const dadiPerNome = new Map<string, (livello: number) => number>();
    const dellaClasse: Array<{ privilegio: ClassFeature; livello: number }> = [];
    for (const { name, sourceName, level } of classe.classFeatures) {
        const privilegio = privilegiDati.find(p => p.name === (sourceName ?? name)) ?? privilegiDati.find(p => p.name === name);
        if (!privilegio) continue;
        dellaClasse.push({ privilegio, livello: level });
        segna(privilegio.name, level);
        segna(privilegio.name.replace(/s$/, ''), level);
        for (const regola of (privilegio.rules ?? []) as Regola[]) {
            if (regola.key === 'GrantItem' && nomeConcesso(regola.uuid)) segna(nomeConcesso(regola.uuid)!, level);
            if (/sneakAttackDamage\.number$/.test(regola.path ?? '') && typeof regola.value === 'string') {
                const dadi = scaglioni(regola.value);
                if (dadi) dadiPerNome.set(privilegio.name.toLowerCase(), dadi);
            }
            // Precise Strike del Rodomonte: «ceil(@actor.level/4) + 1»
            if (regola.path === 'flags.system.swashbuckler.preciseStrike') {
                const quarti = /^ceil\(@actor\.level\/(\d+)\) \+ (\d+)$/.exec(String(regola.value));
                if (quarti) dadiPerNome.set(privilegio.name.toLowerCase(), livello => Math.ceil(livello / Number(quarti[1])) + Number(quarti[2]));
            }
        }
        for (const m of privilegio.description.matchAll(/@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/g)) segna(m[1], level);
        if (/focus pool of/i.test(testoSemplice(privilegio.description))) segna('focus pool', level);
        leggiTesto(privilegio.name, privilegio.description);
    }

    const armi = Object.fromEntries(getWeapons().map(w => [w.name.toLowerCase(), w.category]));
    const nomiArmi = new Set(Object.keys(armi));

    /** I nomi dei prerequisiti risolti sui dati; ciò che non si trova resta `ignoto` */
    const risolvi = (r: Requisito): Requisito => {
        if (r.tipo === 'oppure') return { tipo: 'oppure', alternative: r.alternative.map(risolvi) };
        if (r.tipo === 'dadi') {
            const dadi = dadiPerNome.get(r.nome);
            const livello = dadi ? Array.from({ length: 20 }, (_, i) => i + 1).find(l => dadi(l) >= r.dadi) : undefined;
            return livello ? { tipo: 'privilegio', nome: r.nome, livello } : { tipo: 'ignoto', testo: `${r.nome} ${r.dadi}d6` };
        }
        if (r.tipo !== 'nome') return r;
        const daSottoclasse = new RegExp(`^(.+) ${tratto}$`).exec(r.nome)?.[1];
        if (daSottoclasse) return { tipo: 'sottoclasse', nome: daSottoclasse };
        return risolviNome(r.nome, tratto, perNome, privilegi);
    };

    const featDiClasse = feats.filter(f => f.category === 'class' && f.traits.some(t => t.toLowerCase() === tratto));
    // Il prerequisito omette il suffisso di classe, per esempio «Mature Animal Companion (Druid)».
    const suffisso = ` (${tratto})`;
    const talentiClasse = new Map(featDiClasse.map(f => {
        const nome = f.name.toLowerCase();
        return [nome.endsWith(suffisso) ? nome.slice(0, -suffisso.length) : nome, f.name];
    }));
    const talento = (f: LoadedFeat): Talento => {
        const concede = ((f.rules ?? []) as Regola[])
            .filter(r => r.key === 'GrantItem' && !r.predicate && /feats-srd/.test(r.uuid ?? ''))
            .map(r => nomeConcesso(r.uuid)!).filter(n => perNome.has(n.toLowerCase()));
        const testo = testoSemplice(f.rawDescription ?? f.description);
        // «You gain the benefits of the Automatic Knowledge skill feat with any skill …» / «the Assurance skill feat in that skill»
        const nominati = (forma: RegExp) => [...testo.matchAll(forma)].map(m => m[1]).filter(n => concede.includes(n));
        const suoDiClasse = f.category === 'class' && f.traits.some(t => t.toLowerCase() === tratto);
        const requisiti = f.prerequisites.map(p => (suoDiClasse && leggiPrerequisitoDiClasse(tratto, p)) || risolvi(leggiPrerequisito(p, nomiArmi, talentiClasse)));
        // «Select one domain from your deity's alternate domains»: serve una divinità che ne abbia
        if (suoDiClasse && tratto === 'cleric' && /from your deity's alternate domains\./i.test(testo)) requisiti.push({ tipo: 'divino', chiede: { alternativi: true } });
        return {
            nome: f.name,
            livello: f.level,
            requisiti,
            volte: f.maxTakable === null ? 20 : f.maxTakable ?? 1,
            scelte: scelteDi(f.name, f.rules as Regola[] | undefined, conEtichetta).map(c => {
                const pred = (f.rules as Regola[] | undefined)?.find(r => r.key === 'ChoiceSet' && r.flag === c.flag)?.predicate;
                const inveceDi = pred?.length === 1 && concede.find(n => pred[0] === 'feat:' + foundrySlug(n));
                return inveceDi ? { ...c, inveceDi } : c;
            }),
            concede,
            concedeLiberi: nominati(/benefits of the ([A-Z][\w' ]+?) (?:skill )?feat with any skill\b/g),
            concedeStessaAbilita: nominati(/\bgain the ([A-Z][\w' ]+?) (?:skill )?feat in (?:that|the same) skill\b/g),
        };
    };

    const soloAltreClassi = featDiClasse.filter(f => f.prerequisites.some(p =>
        p.toLowerCase().endsWith('or necromancer ' + tratto)) && !privilegiDati.some(p => p.name === 'Necromancer' && p.traits?.includes(tratto)));
    const talenti = featDiClasse.filter(f => !soloAltreClassi.includes(f)).map(f => {
        leggiTesto(f.name, f.rawDescription ?? f.description, true);
        const t = talento(f);
        if (/gain the service of a young animal companion/i.test(testoSemplice(f.rawDescription ?? f.description))) {
            t.scelte.push({ fonte: f.name, flag: 'companionType', opzioni: null, copre: [] });
        }
        return t;
    });
    const rotazione = CON_ORIGINI[nomeClasse];
    const nomiVia = new Set(talenti.flatMap(t => t.requisiti.flatMap(vieArchetipo)).flat());
    for (const nome of Object.values(rotazione?.percorsiImposti ?? {}).flat(2)) nomiVia.add(nome);
    const archetipi = [...nomiVia].map(nome => {
        const f = perNome.get(nome.toLowerCase());
        const aggiunto = TALENTI_AGGIUNTIVI[nome];
        // Un archetipo può dare anche un talento di abilità, che va nel suo posto (Text Decoder del Detective Palatino)
        if (!f || !['class', 'skill'].includes(f.category) || (!aggiunto && !f.traits.includes('archetype'))) throw new Error(`Talento d'archetipo mancante: ${nome}`);
        const t = talento(f);
        if (f.category === 'skill') t.diAbilita = true;
        const equivalenti = DEDIZIONI_EQUIVALENTI[tratto] ?? {};
        t.requisiti = t.requisiti.map(r => (r.tipo === 'talento' && equivalenti[r.nome] ? { tipo: 'talento', nome: equivalenti[r.nome] } : r));
        if (aggiunto) {
            t.livello = aggiunto.livello;
            t.requisiti.push({ tipo: 'talento', nome: aggiunto.dedizione });
        }
        const testo = f.rawDescription ?? f.description;
        t.requisiti = t.requisiti.map((r, i) => {
            const m = /^(master|legendary) in Arcana or Religion, depending on your chosen tradition$/i.exec(f.prerequisites[i]);
            return m ? { tipo: 'abilita', abilita: ['arcana', 'religion'], grado: m[1].toLowerCase() as 'master' | 'legendary', dellaTradizione: true } : r;
        });
        leggiTesto(f.name, testo, true);
        // Il tipo si sceglie quando si ottiene il compagno (Player Core p. 206), anche senza ChoiceSet.
        if (/gain the service of a young animal companion/i.test(testoSemplice(testo)) && !t.scelte.some(c => c.flag === 'companionType')) {
            t.scelte.push({ fonte: nome, flag: 'companionType', opzioni: null, copre: [] });
        }
        return t;
    });
    // «item:<slug>» dentro il `nor` della scelta di Ambizione Naturale
    const esclusi = new Set(((perNome.get('natural ambition')?.rules ?? []) as Regola[])
        .flatMap(r => ((r.choices as { filter?: Array<{ nor?: unknown[] }> } | undefined)?.filter ?? []).flatMap(x => x?.nor ?? []))
        .map(x => /^item:([a-z0-9'-]+)$/.exec(String(x))?.[1]));

    // sottoclassi: un privilegio della classe fa scegliere fra i privilegi con un'etichetta
    const etichetteSottoclasse = dellaClasse.flatMap(({ privilegio }) => etichetteDi((privilegio.rules ?? []) as Regola[]));
    const secondaria = rotazione?.secondaria;
    const secondarie = secondaria ? privilegiDati.filter(p => p.otherTags?.includes(secondaria)).map(p => foundrySlug(p.name)).sort() : [];
    const idDi = (nome: string) => {
        const id = privilegiDati.find(p => p.name === nome)?.id;
        if (!id) throw new Error('Privilegio assente: ' + nome);
        return id;
    };
    // una classe senza sottoclassi (Guerriero) ha la classe com'è e i suoi archetipi di classe (Warrior of Legend)
    const senzaSottoclassi = !!rotazione && !etichetteSottoclasse.length;
    const sottoclassi: Sottoclasse[] = privilegiDati.filter(p => (senzaSottoclassi
        ? p.otherTags?.includes('class-archetype') && p.traits?.includes(tratto)
        : p.otherTags?.some(t => t !== secondaria && etichetteSottoclasse.includes(t))
            || (secondaria && /curriculum.*school spells\s+initial:.*advanced:/i.test(testoSemplice(p.description))))).map(p => {
        const regole = (p.rules ?? []) as Regola[];
        const testo = testoSemplice(p.description);
        const posto = /as your (\d+)(?:st|nd|rd|th)-level class feat/i.exec(testo);
        const altraChiave = /choose (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) as your key attribute/i.exec(testo)?.[1];
        const libere = /additional skills equal to (\d+) plus your Intelligence modifier, instead of/i.exec(testo)?.[1];
        const ridotto = new RegExp(`the ([^.,]+?) ${tratto} feat has a prerequisite of (\\d+)(?:st|nd|rd|th) level instead of`, 'i').exec(testo);
        const gia = leggiTesto(p.name, p.description);
        // «You are trained in both Acrobatics and Athletics, rather than one or the other» (Warrior of Legend)
        const entrambe = /You are trained in (?:both (\w+) and (\w+)|(\w+), (\w+), and a number of additional skills)/i
            .exec(testo)?.slice(1).filter(Boolean).map(a => a.toLowerCase()) ?? [];
        const datiDalleRegole: Sottoclasse['talentiDati'] = regole.filter(r => r.key === 'GrantItem' && /feats-srd/.test(r.uuid ?? '') && perNome.has(nomeConcesso(r.uuid)!.toLowerCase()))
            .map(r => {
                const livello = Number((JSON.stringify(r.predicate ?? []).match(/"self:level",\s*(\d+)/) ?? [])[1] ?? 1);
                return { nome: nomeConcesso(r.uuid)!, livello, ...(posto && Number(posto[1]) === livello ? { posto: livello } : {}) };
            });
        const nelTesto = rotazione ? talentiNelTesto(testo) : [];
        const datiDalTesto = nelTesto.filter(t => !datiDalleRegole.some(x => x.nome === t.nome));
        // «as your 2nd- level class feat»: il posto lo dice il testo, la regola dà solo il livello
        for (const dato of datiDalleRegole) dato.posto ??= nelTesto.find(t => t.nome === dato.nome)?.posto;
        const armaEsperta = rotazione && livelloArmaEsperta(testo);
        const alternativa = rotazione?.principali && !rotazione.principali.includes(p.name);
        const archetipo = rotazione?.scuolaArchetipo?.[p.name];
        const dettaglio = dettaglioDi(p.name);
        if (dettaglio?.abilita) entrambe.push(dettaglio.abilita);
        const base = rotazione?.sostituzioni?.[p.name] ?? rotazione?.abilitaBase;
        return {
            nome: p.name,
            ...(secondaria ? { scuola: { id: archetipo ? idDi(archetipo) : p.id, senzaTesi: !!archetipo }, alternativa } : {}),
            abilita: [...new Set([...abilitaDelle(regole), ...entrambe, ...(base ? [base] : [])])],
            armature: /trained in [^.;]*\bmedium armor\b/i.test(testo) ? ['medium'] : [],
            ...daSceltaDi(gia, regole),
            chiavi: altraChiave ? [...classe.keyAbility, CARATTERISTICHE[altraChiave.toLowerCase()]] : !senzaSottoclassi && classe.keyAbility.length > 1 ? [...classe.keyAbility] : [],
            talentiDati: [...datiDalleRegole, ...datiDalTesto],
            ...(armaEsperta ? { armaEsperta } : {}),
            ...(rotazione && /instead gain the battle font/i.test(testo) ? { senzaFonte: true as const } : {}),
            ...(dettaglio ? { dettaglio } : {}),
            ...(rotazione?.percorsiImposti?.[p.name] ? { percorsiImposti: rotazione.percorsiImposti[p.name] } : {}),
            scelte: dettaglio ? [] : scelteDi(p.name, regole, conEtichetta),
            giaAddestrato: gia,
            chiaveDaDedizione: /spellcasting ability score[^.]*as your key ability/i.test(testo),
            ...(libere ? { abilitaLibere: Number(libere) } : {}),
            privilegiTolti: [
                ...(/no curriculum/i.test(testo) ? ['curriculum spells'] : []),
                ...[...testo.matchAll(/You do not gain the ([^.]+?) class feature/gi)].map(m => m[1].toLowerCase()),
                ...(rotazione ? [...testo.matchAll(/You don't gain (?:the )?([^.]+?) (?:as a )?class feature/gi)].map(m => m[1].toLowerCase()) : []),
            ],
            armaDivina: /trained in your deity.s favored weapon/i.test(testo),
            livelliRidotti: ridotto ? { [ridotto[1]]: Number(ridotto[2]) } : {},
        };
    });

    if (senzaSottoclassi) {
        // Parare con lo Scudo del Guerriero: lo dà la regola del privilegio, e l'archetipo di classe lo toglie
        const datiDaiPrivilegi = dellaClasse.flatMap(({ privilegio, livello }) => ((privilegio.rules ?? []) as Regola[])
            .filter(r => r.key === 'GrantItem' && /feats-srd/.test(r.uuid ?? ''))
            .map(r => ({ nome: perNome.get(nomeConcesso(r.uuid)!.toLowerCase())!.name, livello })));
        sottoclassi.unshift({
            nome: nomeClasse, senzaCasella: true, abilita: [], chiavi: [...classe.keyAbility], talentiDati: datiDaiPrivilegi, scelte: [], giaAddestrato: null,
            chiaveDaDedizione: false, privilegiTolti: [], armaDivina: false, livelliRidotti: {}, armature: [],
        });
    }

    // dedizioni che una sottoclasse fa scegliere o dà
    const nomiDedizioni = [...new Set(sottoclassi.flatMap(s => [
        ...s.scelte.flatMap(c => c.opzioni ?? []), ...s.talentiDati.map(t => t.nome),
    ]).filter(n => perNome.get(n.toLowerCase())?.traits.includes('dedication')))].sort(confronta);
    const dedizioni: Dedizione[] = nomiDedizioni.map(nome => {
        const f = perNome.get(nome.toLowerCase())!;
        const base = talento(f);
        // una dedizione di classe (Avenger) chiede il nome della sottoclasse
        const requisiti = base.requisiti.map((r): Requisito => (r.tipo !== 'ignoto' ? r
            // la metodologia che l'app chiama Esoterica è l'archetipo di classe Palatine Detective
            : f.name === 'Palatine Detective Dedication' && /^esoterica methodology$/i.test(r.testo) ? { tipo: 'sottoclasse', nome: 'palatine detective' }
            : sottoclassi.some(s => s.nome.toLowerCase() === r.testo) ? { tipo: 'sottoclasse', nome: r.testo } : r));
        const gia = leggiTesto(f.name, f.rawDescription ?? f.description);
        return { ...base, requisiti, giaAddestrato: gia, ...daSceltaDi(gia, (f.rules ?? []) as Regola[]) };
    });

    const lette = new Set(testiConScelta.map(t => t.fonte));
    const altri = (filtro: (f: LoadedFeat) => boolean) => feats.filter(filtro).map(f => {
        if (!lette.has(f.name)) {
            testiConScelta.push(...scelteNelTesto(f.name, f.rawDescription ?? f.description, true));
            lette.add(f.name);
        }
        return talento(f);
    });
    const haTratto = (f: LoadedFeat, t: string) => f.traits.some(x => x.toLowerCase() === t);
    const senzaScelteNelTesto = (html: string) => clausoleConScelta(html, true).length === 0;
    const origini = rotazione ? elencoOrigini(feats, classe.ancestryFeatLevels,
        new Set([...classe.trainedSkills.map(s => s.toLowerCase()), ...rotazione.abilitaDaScegliere,
            ...(rotazione.abilitaBase ? [rotazione.abilitaBase, ...Object.values(rotazione.sostituzioni ?? {})] : [])]), rotazione.resto, senzaScelteNelTesto,
        sottoclassi.reduce((n, s) => n + (s.dettaglio?.percorsi ?? s.percorsiImposti?.length ?? 1), 0)) : [];
    // con le origini a rotazione gli altri posti prendono solo talenti senza scelte (vedi CON_ORIGINI)
    const daScegliereNelTesto = (nome: string) => testiConScelta.some(t => t.fonte === nome && t.oggetto !== 'tavolo');
    // Un prerequisito non è riempimento, anche se chiede una scelta (Snare Crafting).
    const necessari = new Set(talenti.flatMap(t => t.requisiti.flatMap(r => r.tipo === 'talento' ? [r.nome] : [])));
    const riempi = (elenco: Talento[]) => (rotazione
        ? elenco.filter(t => necessari.has(t.nome) || (!t.scelte.length && !t.concede.length && !daScegliereNelTesto(t.nome))) : elenco);
    const diStirpe = (): Talento[] => {
        if (!rotazione) return altri(f => f.category === 'ancestry' && haTratto(f, 'human')); // Ladro e Bardo: Umano (progetto §2.3, punto 4)
        return feats.filter(f => talentoSemplice(f, senzaScelteNelTesto) && origini.some(o => haTratto(f, o.tratto)))
            .map(f => ({ ...talento(f), stirpi: f.traits.map(t => t.toLowerCase()) }));
    };

    const vincoli = dellaClasse.map(x => leggiVincoli(testoSemplice(x.privilegio.description))).find(Boolean);

    return {
        classe: nomeClasse, ...(vincoli ? { vincoli } : {}),
        sottoclassi, secondarie, soloAltreClassi: soloAltreClassi.map(f => f.name),
        talenti,
        esclusiAmbizione: featDiClasse.filter(f => esclusi.has(f.id)).map(f => f.name),
        dedizioni,
        archetipi,
        riempimento: {
            skill: riempi(altri(f => f.category === 'skill')),
            general: riempi(altri(f => haTratto(f, 'general'))),
            ancestry: diStirpe(),
        },
        origini,
        profili: rotazione?.conDivinita ? profiliDivini() : [],
        abilitaDaScegliere: rotazione?.abilitaDaScegliere ?? [],
        gruppiArmi: rotazione?.conGruppi ? gruppiArmi() : [],
        diStirpe: tratti => feats.filter(f => f.category === 'ancestry' && tratti.some(t => haTratto(f, t))).map(f => ({
            ...talento(f), abilita: abilitaDelle((f.rules ?? []) as Regola[]),
            aperta: clausoleConScelta(f.rawDescription ?? f.description, false).length > ((f.rules ?? []) as Regola[]).filter(r => r.key === 'ChoiceSet').length,
        })),
        privilegi,
        posti: {
            class: [...classe.classFeatLevels], skill: [...classe.skillFeatLevels], general: [...classe.generalFeatLevels],
            ancestry: [...classe.ancestryFeatLevels], aumenti: [...classe.skillIncreaseLevels],
        },
        // L'abilità sostituibile è già in ciascuna sottoclasse (base oppure
        // sostituta). Contarla anche qui darebbe Natura al Vindicator.
        abilitaClasse: classe.trainedSkills.map(s => s.toLowerCase())
            .filter(s => !rotazione?.sostituzioni || s !== rotazione.abilitaBase),
        abilitaLibere: classe.additionalSkills,
        difeseClasse: (['light', 'medium', 'heavy'] as const).filter(a => classe.defenses[a] > 0),
        chiaveClasse: [...classe.keyAbility],
        percezione: { base: classe.perception, master: privilegi['perception mastery'] ?? privilegi['battlefield surveyor'], legendary: privilegi['perception legend'] },
        armi,
        competenzeArmi: { ...classe.attacks },
        armiDivine: preferite(),
        abilitaDivine: Object.fromEntries(getDeityData().map(d => [d.name, d.skills ?? []])),
        testiConScelta,
        privilegiDiClasse: dellaClasse.map(x => x.privilegio.name),
        nonClassificate,
    };
}
