/**
 * Inventario di una classe generato dai dati (progetto §2.4): sottoclassi di tutti i manuali, talenti di classe, scelte, concessioni
 * «se già addestrato», più i talenti che servono a riempire gli altri posti. Un manuale nuovo entra da solo. I prerequisiti li legge
 * `prerequisiti.ts`; i nomi che citano si risolvono qui sui dati.
 */
import { getClasses, getFeats, getWeapons, type LoadedFeat } from '../../data/pf2e-loader';
import { loadClassFeatures, type ClassFeature } from '../../data/classFeatures';
import { getGameData } from '../../data/gameDataStore';
import { getDeityData } from '../../data/deities';
import { ABILITA, CARATTERISTICHE, leggiPrerequisito, type Requisito } from './prerequisiti';
import { confronta } from './seme';

export interface SceltaInventario {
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
}

export interface Sottoclasse {
    nome: string;
    /** Abilità addestrate dalle regole della sottoclasse */
    abilita: string[];
    /** Caratteristiche chiave fra cui scegliere (vuoto: quella della classe) */
    chiavi: string[];
    /** Talenti dati; `posto` = livello del posto di classe che il talento occupa */
    talentiDati: Array<{ nome: string; livello: number; posto?: number }>;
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
}

/** Che cosa si sceglie, dal nome scelto: vale la parola chiave più vicina a «choose» (o a «of your choice»), non la prima dell'elenco */
const OGGETTI: Array<[string, RegExp]> = [
    ['chiave', /\bkey (attribute|ability)\b/i],
    ['scuola', /\bschools?\b/i],
    ['formula', /\bformulas?\b/i],
    ['abilita', new RegExp(`\\bskills?\\b|\\blore\\b|\\b(${ABILITA.join('|')})\\b`, 'i')],
    ['talento', /\bfeats?\b/i], ['arma', /\bweapons?\b/i],
    ['lingua', /\blanguages?\b/i], ['divinita', /\bdeity\b/i], ['danno', /\b(damage|energy) types?\b/i],
    // «Choose arcane, divine, occult, or primal magic»: la tradizione si sceglie solo se è la prima cosa nominata
    ['tradizione', /\btraditions?\b|^(?:choose|select) (?:an? |one )?(?:arcane|divine|occult|primal)(?:,| or )/i],
    ['incantesimo', /\b(spells?|cantrips?)\b/i],
    ['sottoclasse', /\b(muse|racket)\b/i],
    // il percorso di una Dedizione da incantatore: scelta di costruzione, resta alla sessione
    ['percorso', /\b(apparition|druidic order|conscious mind|bloodline|eidolon|patron)\b/i],
];
/**
 * Scelte che si fanno giocando (bersaglio, alleato, debilitazione, incantesimo da controbilanciare, preparativi del giorno):
 * forme strette, una forma nuova resta da classificare.
 */
const TAVOLO = new RegExp([
    'list you can choose from', 'choose (a|one) target\\b', 'choose a single target', 'choose a new creature', 'choose an ally',
    '(creature|enemy|ally|foe|target|audience|onlooker)s? of your choice', 'choose to exclude any senses', 'choose one item that a creature',
    'choose one of the following traits', 'spell of your choice active', 'choose whether to', '\\bchoose to\\b', 'unless you choose\\b',
    'choose a (foe|wild animal|large or larger corpse)', 'choose up to\\b', 'choose only one\\b', 'you choose one creature', 'must choose which creature',
    'to choose them', 'light you choose', 'you can either select a basic action', 'choose an item quirk', 'you choose a spell available to you',
    // i preparativi del giorno e le azioni di una scena non sono una scelta di costruzione
    'choose a single spell', 'choose any one spell', 'choose a composition cantrip',
].join('|'), 'i');
/** Dove una frase fa scegliere; «select this feat» è l'atto di prendere il talento, non una scelta */
const ANCORA = /\bchoose\b|\bselect\b(?! (?:this|the|it)\b)|\bof your choice\b|\bchosen from\b|\bspell repertoire with\b|\b(?:add|gain) (?:the )?formulas\b/gi;
/** Frasi che nominano una scelta senza chiederla: ripetibilità, rimandi, sostituzioni, permessi, effetti legati alla creazione del personaggio */
const RIPETIBILE = new RegExp([
    '\\bmore than once\\b', '\\bmultiple times\\b', '\\beach time\\b', '\\bevery time\\b',
    '\\bif you select\\b', '\\bduring character creation\\b', 'you can select (?:ancestry )?feats\\b', 'the cantrips you choose with\\b', '\\bswap out\\b',
].join('|'), 'i');

/** Le parole che dicono che cosa si sceglie: dopo l'ancora (compresa), o prima di «of your choice» / «chosen from» */
function finestra(clausola: string, m: RegExpMatchArray): { testo: string; indietro: boolean } {
    const prima = clausola.slice(0, m.index).split(/\s+/).filter(Boolean);
    const dopo = clausola.slice(m.index!).split(/\s+/).filter(Boolean);
    const ancora = m[0].toLowerCase();
    if (ancora === 'of your choice') return { testo: prima.slice(-3).join(' '), indietro: true };
    if (ancora === 'chosen from') return { testo: prima.slice(-6).join(' '), indietro: true };
    return { testo: dopo.slice(0, 9).join(' '), indietro: false };
}

/** L'oggetto la cui parola chiave sta più vicina all'ancora: la prima nel testo, o l'ultima se l'ancora segue */
function oggettoVicino(testo: string, indietro: boolean): string | undefined {
    const posizioni = OGGETTI.flatMap(([nome, forma], ordine) => [...testo.matchAll(new RegExp(forma.source, 'ig'))]
        .map(m => ({ nome, ordine, posto: m.index! })));
    return posizioni.sort((a, b) => (indietro ? b.posto - a.posto : a.posto - b.posto) || a.ordine - b.ordine)[0]?.nome;
}

/** Che cosa sceglie una frase: `tavolo`, uno o più oggetti, o `null` se non si riconosce */
export function oggettiDi(clausola: string): Array<string | null> {
    // «You can choose Strength as your key attribute» è una scelta di costruzione, non di tavolo
    if (TAVOLO.test(clausola) && !/\bkey (attribute|ability)\b/i.test(clausola)) return ['tavolo'];
    const trovati: string[] = [];
    for (const m of clausola.matchAll(ANCORA)) {
        const { testo, indietro } = finestra(clausola, m);
        const oggetto = oggettoVicino(testo, indietro);
        if (oggetto && !trovati.includes(oggetto)) trovati.push(oggetto);
    }
    if (!trovati.length) return [oggettoVicino(clausola, false) ?? null];
    // la tradizione da scegliere e gli incantesimi che dà: due caselle
    if (trovati.includes('tradizione') && !trovati.includes('incantesimo') && /\b(cantrips?|spells?)\b/i.test(clausola)) trovati.push('incantesimo');
    return trovati;
}

/**
 * Le scelte scritte solo nel testo. `conGiaAddestrato`: la frase «se eri già addestrato» resta una scelta (talenti di riempimento e di
 * classe); le Dedizioni e le sottoclassi la risolvono con i due casi del piano.
 */
export function scelteNelTesto(fonte: string, html: string, conGiaAddestrato = false): SceltaNelTesto[] {
    return frasi(testoSemplice(html))
        .filter(frase => conGiaAddestrato || leggiGiaAddestrato(frase) === null)
        .filter(frase => !RIPETIBILE.test(frase))
        .flatMap(frase => frase.split(/;\s+/))
        .filter(clausola => new RegExp(ANCORA.source, 'i').test(clausola))
        .flatMap(clausola => oggettiDi(clausola).map(oggetto => ({ fonte, frase: clausola, oggetto })));
}

/** Che cosa copre una ChoiceSet, dalla sua casella: le frasi dello stesso oggetto non sono un'altra scelta */
export function copreDi(flag: string, opzioni: string[] | null): string[] {
    const per: Array<[RegExp, string[]]> = [
        [/deity/i, ['divinita']], [/muse|racket/i, ['sottoclasse']], [/spell|cantrip/i, ['incantesimo', 'scuola']],
        [/skill|assurance|lore/i, ['abilita']], [/feat|ambition|talent|training/i, ['talento']], [/weapon|arma/i, ['arma']],
        [/language/i, ['lingua']], [/tradition/i, ['tradizione']],
        [/order|mind|bloodline|patron|mystery|eidolon|apparition|lesson|school|ancestry/i, ['percorso', 'scuola']],
    ];
    const dalNome = per.filter(([forma]) => forma.test(flag)).flatMap(([, oggetti]) => oggetti);
    const abilita = opzioni?.length && opzioni.every(o => (ABILITA as readonly string[]).includes(o)) ? ['abilita'] : [];
    // la Dedizione che una sottoclasse fa scegliere (Truffatore Mistico)
    const dedizioni = opzioni?.length && opzioni.every(o => / Dedication$/.test(o)) ? ['talento'] : [];
    return [...new Set([...dalNome, ...abilita, ...dedizioni])];
}

export interface Inventario {
    classe: string;
    sottoclassi: Sottoclasse[];
    talenti: Talento[];
    /** Talenti di classe che «Natural Ambition» non può dare (esclusioni della sua ChoiceSet) */
    esclusiAmbizione: string[];
    dedizioni: Dedizione[];
    riempimento: { skill: Talento[]; general: Talento[]; ancestry: Talento[] };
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
}

interface Regola { key?: string; path?: string; value?: unknown; uuid?: string; flag?: string; choices?: unknown; predicate?: unknown[] }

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
const abilitaDelle = (regole: Regola[]): string[] => regole.filter(r => r.key === 'ActiveEffectLike' && r.value === 1)
    .map(r => /^system\.skills\.(\w+)\.rank$/.exec(r.path ?? '')?.[1]).filter((x): x is string => !!x).sort(confronta);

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

/** Valori di una ChoiceSet se l'elenco è chiuso e ricavabile dai dati */
function opzioniDi(regola: Regola, conEtichetta: (etichetta: string) => string[]): string[] | null {
    const c = regola.choices as unknown;
    if (Array.isArray(c)) {
        const valori = c.map(v => String((v as { value?: unknown }).value ?? v).replace(/^system\.skills\.(\w+)\.rank$/, '$1'));
        return valori.length <= 20 ? valori.sort(confronta) : null;
    }
    const filtro = (c as { filter?: unknown[] } | undefined)?.filter;
    // un elenco scritto come `{ or: ['item:slug:shield', …] }` (Arcane Tattoos): i valori sono gli slug
    const slug = (filtro ?? []).flatMap(x => ((x as { or?: unknown[] } | null)?.or ?? []).map(y => /^item:slug:(.+)$/.exec(String(y))?.[1]))
        .filter((y): y is string => !!y);
    if (slug.length) return slug.length <= 20 ? slug.sort(confronta) : null;
    const etichetta = filtro?.length === 1 && typeof filtro[0] === 'string' ? /^item:tag:(.+)$/.exec(filtro[0])?.[1] : undefined;
    const valori = etichetta ? conEtichetta(etichetta) : [];
    return valori.length && valori.length <= 20 ? valori : null;
}

const scelteDi = (fonte: string, regole: Regola[] | undefined, conEtichetta: (e: string) => string[]): SceltaInventario[] =>
    (regole ?? []).filter(r => r.key === 'ChoiceSet')
        .map((r, i) => {
            const flag = r.flag ?? `scelta${i}`;
            const opzioni = opzioniDi(r, conEtichetta);
            return {
                fonte, flag, opzioni, copre: copreDi(flag, opzioni),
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
        ...feats.filter(f => tags.get(f.name)?.includes(etichetta)).map(f => f.name),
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
        const opzioni: Array<[string, string[]]> = etichetta === 'divinita'
            ? getDeityData().map(d => [d.name, [...(d.skills ?? [])]])
            : privilegiDati
                .filter(p => p.otherTags?.includes(etichetta) && !p.otherTags.includes('class-archetype'))
                // un'abilità che dipende da un'ulteriore scelta (stirpe draconica) non è nota: l'opzione resta fuori
                .filter(p => !((p.rules ?? []) as Regola[]).some(r => /^system\.skills\.\{/.test(r.path ?? '')))
                .map(p => [p.name, abilitaDelle((p.rules ?? []) as Regola[])]);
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

    const talento = (f: LoadedFeat): Talento => {
        const concede = ((f.rules ?? []) as Regola[])
            .filter(r => r.key === 'GrantItem' && !r.predicate && /feats-srd/.test(r.uuid ?? ''))
            .map(r => nomeConcesso(r.uuid)!).filter(n => perNome.has(n.toLowerCase()));
        const testo = testoSemplice(f.rawDescription ?? f.description);
        // «You gain the benefits of the Automatic Knowledge skill feat with any skill …» / «the Assurance skill feat in that skill»
        const nominati = (forma: RegExp) => [...testo.matchAll(forma)].map(m => m[1]).filter(n => concede.includes(n));
        return {
            nome: f.name,
            livello: f.level,
            requisiti: f.prerequisites.map(p => risolvi(leggiPrerequisito(p, nomiArmi))),
            volte: f.maxTakable === null ? 20 : f.maxTakable ?? 1,
            scelte: scelteDi(f.name, f.rules as Regola[] | undefined, conEtichetta),
            concede,
            concedeLiberi: nominati(/benefits of the ([A-Z][\w' ]+?) (?:skill )?feat with any skill\b/g),
            concedeStessaAbilita: nominati(/\bgain the ([A-Z][\w' ]+?) (?:skill )?feat in (?:that|the same) skill\b/g),
        };
    };

    const featDiClasse = feats.filter(f => f.category === 'class' && f.traits.some(t => t.toLowerCase() === tratto));
    const talenti = featDiClasse.map(f => {
        leggiTesto(f.name, f.rawDescription ?? f.description, true);
        return talento(f);
    });
    // «item:<slug>» dentro il `nor` della scelta di Ambizione Naturale
    const esclusi = new Set(((perNome.get('natural ambition')?.rules ?? []) as Regola[])
        .flatMap(r => ((r.choices as { filter?: Array<{ nor?: unknown[] }> } | undefined)?.filter ?? []).flatMap(x => x?.nor ?? []))
        .map(x => /^item:([a-z0-9'-]+)$/.exec(String(x))?.[1]));

    // sottoclassi: un privilegio della classe fa scegliere fra i privilegi con un'etichetta
    const etichetteSottoclasse = dellaClasse.flatMap(({ privilegio }) => etichetteDi((privilegio.rules ?? []) as Regola[]));
    const sottoclassi: Sottoclasse[] = privilegiDati.filter(p => p.otherTags?.some(t => etichetteSottoclasse.includes(t))).map(p => {
        const regole = (p.rules ?? []) as Regola[];
        const testo = testoSemplice(p.description);
        const posto = /as your (\d+)(?:st|nd|rd|th)-level class feat/i.exec(testo);
        const altraChiave = /choose (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) as your key attribute/i.exec(testo)?.[1];
        const libere = /additional skills equal to (\d+) plus your Intelligence modifier, instead of/i.exec(testo)?.[1];
        const ridotto = new RegExp(`the ([^.,]+?) ${tratto} feat has a prerequisite of (\\d+)(?:st|nd|rd|th) level instead of`, 'i').exec(testo);
        const gia = leggiTesto(p.name, p.description);
        return {
            nome: p.name,
            abilita: abilitaDelle(regole),
            armature: /trained in [^.;]*\bmedium armor\b/i.test(testo) ? ['medium'] : [],
            ...daSceltaDi(gia, regole),
            chiavi: altraChiave ? [...classe.keyAbility, CARATTERISTICHE[altraChiave.toLowerCase()]] : [],
            talentiDati: regole.filter(r => r.key === 'GrantItem' && /feats-srd/.test(r.uuid ?? '') && perNome.has(nomeConcesso(r.uuid)!.toLowerCase()))
                .map(r => {
                    const livello = Number((JSON.stringify(r.predicate ?? []).match(/"self:level",\s*(\d+)/) ?? [])[1] ?? 1);
                    return { nome: nomeConcesso(r.uuid)!, livello, ...(posto && Number(posto[1]) === livello ? { posto: livello } : {}) };
                }),
            scelte: scelteDi(p.name, regole, conEtichetta),
            giaAddestrato: gia,
            chiaveDaDedizione: /spellcasting ability score[^.]*as your key ability/i.test(testo),
            ...(libere ? { abilitaLibere: Number(libere) } : {}),
            privilegiTolti: [...testo.matchAll(/You do not gain the ([^.]+?) class feature/gi)].map(m => m[1].toLowerCase()),
            armaDivina: /trained in your deity.s favored weapon/i.test(testo),
            livelliRidotti: ridotto ? { [ridotto[1]]: Number(ridotto[2]) } : {},
        };
    });

    // dedizioni che una sottoclasse fa scegliere o dà
    const nomiDedizioni = [...new Set(sottoclassi.flatMap(s => [
        ...s.scelte.flatMap(c => c.opzioni ?? []), ...s.talentiDati.map(t => t.nome),
    ]).filter(n => perNome.get(n.toLowerCase())?.traits.includes('dedication')))].sort(confronta);
    const dedizioni: Dedizione[] = nomiDedizioni.map(nome => {
        const f = perNome.get(nome.toLowerCase())!;
        const base = talento(f);
        // una dedizione di classe (Avenger) chiede il nome della sottoclasse
        const requisiti = base.requisiti.map((r): Requisito => (r.tipo === 'ignoto' && sottoclassi.some(s => s.nome.toLowerCase() === r.testo)
            ? { tipo: 'sottoclasse', nome: r.testo } : r));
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

    return {
        classe: nomeClasse,
        sottoclassi,
        talenti,
        esclusiAmbizione: featDiClasse.filter(f => esclusi.has(f.id)).map(f => f.name),
        dedizioni,
        riempimento: {
            skill: altri(f => f.category === 'skill'),
            general: altri(f => haTratto(f, 'general')),
            // la stirpe è fissa nel pilota: Umano (progetto §2.3, punto 4)
            ancestry: altri(f => f.category === 'ancestry' && haTratto(f, 'human')),
        },
        privilegi,
        posti: {
            class: [...classe.classFeatLevels], skill: [...classe.skillFeatLevels], general: [...classe.generalFeatLevels],
            ancestry: [...classe.ancestryFeatLevels], aumenti: [...classe.skillIncreaseLevels],
        },
        abilitaClasse: classe.trainedSkills.map(s => s.toLowerCase()),
        abilitaLibere: classe.additionalSkills,
        difeseClasse: (['light', 'medium', 'heavy'] as const).filter(a => classe.defenses[a] > 0),
        chiaveClasse: [...classe.keyAbility],
        percezione: { base: classe.perception, master: privilegi['perception mastery'], legendary: privilegi['perception legend'] },
        armi,
        competenzeArmi: { ...classe.attacks },
        armiDivine: preferite(),
        abilitaDivine: Object.fromEntries(getDeityData().map(d => [d.name, d.skills ?? []])),
        testiConScelta,
        privilegiDiClasse: dellaClasse.map(x => x.privilegio.name),
        nonClassificate,
    };
}
