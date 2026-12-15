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
}

export interface Dedizione extends Talento {
    giaAddestrato: GiaAddestrato | null;
}

/** Una frase con una scelta scritta solo nel testo; `oggetto` = che cosa si sceglie (`null`: non classificata) */
export interface SceltaNelTesto {
    fonte: string;
    frase: string;
    oggetto: string | null;
}

const OGGETTI: Array<[string, RegExp]> = [
    ['chiave', /\bkey (attribute|ability)\b/i],
    ['abilita', /\bskills?\b|\blore\b/i], ['talento', /\bfeats?\b/i], ['incantesimo', /\b(spells?|cantrips?)\b/i], ['arma', /\bweapons?\b/i],
    ['lingua', /\blanguages?\b/i], ['divinita', /\bdeity\b/i], ['danno', /\b(damage|energy) types?\b/i], ['tradizione', /\btraditions?\b/i],
    ['sottoclasse', /\b(muse|racket)\b/i],
    // il percorso di una Dedizione da incantatore: scelta di costruzione, resta alla sessione
    ['percorso', /\b(apparition|druidic order|conscious mind|bloodline|eidolon)\b/i],
    // scelte che si fanno giocando (bersaglio, alleato, debilitazione): forme strette, una forma nuova resta da classificare
    ['tavolo', /list you can choose from|choose (a|one) target\b|choose a new creature|choose an ally|(creature|enemy|ally) of your choice|choose to exclude any senses|choose one item that a creature|choose one of the following traits/i],
];

export function scelteNelTesto(fonte: string, html: string): SceltaNelTesto[] {
    return frasi(testoSemplice(html))
        .filter(frase => /\bchoose\b|of your choice|\bselect\b/i.test(frase) && leggiGiaAddestrato(frase) === null)
        .map(frase => ({ fonte, frase, oggetto: OGGETTI.find(([, forma]) => forma.test(frase))?.[0] ?? null }));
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

/** I dati grezzi dei talenti: il loader non tiene `otherTags` */
function etichette(): Map<string, string[]> {
    const esito = new Map<string, string[]>();
    for (const modulo of Object.values(getGameData('inventario del banco').feats)) {
        const raw = ((modulo as { default?: unknown }).default ?? modulo) as { name?: string; system?: { traits?: { otherTags?: string[] } } };
        if (raw.name && raw.system?.traits?.otherTags?.length) esito.set(raw.name, raw.system.traits.otherTags);
    }
    return esito;
}

/** Le armi preferite delle divinità, per arma */
function preferite(): Record<string, string[]> {
    const esito: Record<string, string[]> = {};
    for (const divinita of getDeityData()) {
        for (const arma of divinita.weapons ?? []) (esito[arma.id.replace(/-/g, ' ')] ??= []).push(divinita.name);
    }
    for (const nomi of Object.values(esito)) nomi.sort(confronta);
    return esito;
}

/** Valori di una ChoiceSet se l'elenco è chiuso e ricavabile dai dati */
function opzioniDi(regola: Regola, conEtichetta: (etichetta: string) => string[]): string[] | null {
    const c = regola.choices as unknown;
    if (Array.isArray(c)) {
        const valori = c.map(v => String((v as { value?: unknown }).value ?? v).replace(/^system\.skills\.(\w+)\.rank$/, '$1'));
        return valori.length <= 20 ? valori.sort(confronta) : null;
    }
    const filtro = (c as { filter?: unknown[] } | undefined)?.filter;
    const etichetta = filtro?.length === 1 && typeof filtro[0] === 'string' ? /^item:tag:(.+)$/.exec(filtro[0])?.[1] : undefined;
    const valori = etichetta ? conEtichetta(etichetta) : [];
    return valori.length && valori.length <= 20 ? valori : null;
}

const scelteDi = (fonte: string, regole: Regola[] | undefined, conEtichetta: (e: string) => string[]): SceltaInventario[] =>
    (regole ?? []).filter(r => r.key === 'ChoiceSet')
        .map((r, i) => ({ fonte, flag: r.flag ?? `scelta${i}`, opzioni: opzioniDi(r, conEtichetta) }));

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
    const feats = [...getFeats()].sort((a, b) => confronta(a.name, b.name) || a.level - b.level);
    const perNome = new Map(feats.map(f => [f.name.toLowerCase(), f]));
    const tags = etichette();
    const privilegiDati = [...new Map([...loadClassFeatures().values()].map(f => [f.id, f])).values()]
        .sort((a, b) => confronta(a.name, b.name));
    const conEtichetta = (etichetta: string): string[] => [
        ...feats.filter(f => tags.get(f.name)?.includes(etichetta)).map(f => f.name),
        ...privilegiDati.filter(p => p.otherTags?.includes(etichetta)).map(p => p.name),
    ].sort(confronta);

    const testiConScelta: Inventario['testiConScelta'] = [];
    const nonClassificate: string[] = [];
    /** Legge il testo di una fonte: raccoglie le scelte solo nel testo e la concessione «se già addestrato» */
    const leggiTesto = (fonte: string, html: string): GiaAddestrato | null => {
        let gia: GiaAddestrato | null = null;
        for (const frase of frasi(testoSemplice(html))) {
            const esito = leggiGiaAddestrato(frase);
            if (esito === 'sconosciuta') nonClassificate.push(`${fonte}: ${frase}`);
            else if (esito && esito !== 'altro') gia = esito;
        }
        testiConScelta.push(...scelteNelTesto(fonte, html));
        return gia;
    };

    // privilegi della classe: nome → livello, con ciò che concedono o citano
    const privilegi: Record<string, number> = {};
    const segna = (nome: string, livello: number) => {
        const chiave = nome.toLowerCase();
        privilegi[chiave] = Math.min(privilegi[chiave] ?? livello, livello);
    };
    const dadiPerNome = new Map<string, (livello: number) => number>();
    const delaClasse: Array<{ privilegio: ClassFeature; livello: number }> = [];
    for (const { name, sourceName, level } of classe.classFeatures) {
        const privilegio = privilegiDati.find(p => p.name === (sourceName ?? name)) ?? privilegiDati.find(p => p.name === name);
        if (!privilegio) continue;
        delaClasse.push({ privilegio, livello: level });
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
        const talento = perNome.get(r.nome) ?? perNome.get(`${r.nome} (${tratto})`);
        if (talento) return { tipo: 'talento', nome: talento.name };
        if (privilegi[r.nome] !== undefined) return { tipo: 'privilegio', nome: r.nome, livello: privilegi[r.nome] };
        return { tipo: 'ignoto', testo: r.nome };
    };

    const talento = (f: LoadedFeat): Talento => ({
        nome: f.name,
        livello: f.level,
        requisiti: f.prerequisites.map(p => risolvi(leggiPrerequisito(p, nomiArmi))),
        volte: f.maxTakable === null ? 20 : f.maxTakable ?? 1,
        scelte: scelteDi(f.name, f.rules as Regola[] | undefined, conEtichetta),
    });

    const featDiClasse = feats.filter(f => f.category === 'class' && f.traits.some(t => t.toLowerCase() === tratto));
    const talenti = featDiClasse.map(f => {
        leggiTesto(f.name, f.rawDescription ?? f.description);
        return talento(f);
    });
    // «item:<slug>» dentro il `nor` della scelta di Ambizione Naturale
    const esclusi = new Set(((perNome.get('natural ambition')?.rules ?? []) as Regola[])
        .flatMap(r => ((r.choices as { filter?: Array<{ nor?: unknown[] }> } | undefined)?.filter ?? []).flatMap(x => x?.nor ?? []))
        .map(x => /^item:([a-z0-9'-]+)$/.exec(String(x))?.[1]));

    // sottoclassi: un privilegio della classe fa scegliere fra i privilegi con un'etichetta
    const etichetteSottoclasse = delaClasse.flatMap(({ privilegio }) => ((privilegio.rules ?? []) as Regola[])
        .filter(r => r.key === 'ChoiceSet')
        .flatMap(r => ((r.choices as { filter?: unknown[] })?.filter ?? []).map(x => /^item:tag:(.+)$/.exec(String(x))?.[1]))
        .filter((x): x is string => !!x));
    const sottoclassi: Sottoclasse[] = privilegiDati.filter(p => p.otherTags?.some(t => etichetteSottoclasse.includes(t))).map(p => {
        const regole = (p.rules ?? []) as Regola[];
        const testo = testoSemplice(p.description);
        const posto = /as your (\d+)(?:st|nd|rd|th)-level class feat/i.exec(testo);
        const altraChiave = /choose (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) as your key attribute/i.exec(testo)?.[1];
        const libere = /additional skills equal to (\d+) plus your Intelligence modifier, instead of/i.exec(testo)?.[1];
        const ridotto = new RegExp(`the ([^.,]+?) ${tratto} feat has a prerequisite of (\\d+)(?:st|nd|rd|th) level instead of`, 'i').exec(testo);
        return {
            nome: p.name,
            abilita: regole.filter(r => r.key === 'ActiveEffectLike' && r.value === 1)
                .map(r => /^system\.skills\.(\w+)\.rank$/.exec(r.path ?? '')?.[1]).filter((x): x is string => !!x).sort(confronta),
            chiavi: altraChiave ? [...classe.keyAbility, CARATTERISTICHE[altraChiave.toLowerCase()]] : [],
            talentiDati: regole.filter(r => r.key === 'GrantItem' && /feats-srd/.test(r.uuid ?? '') && perNome.has(nomeConcesso(r.uuid)!.toLowerCase()))
                .map(r => {
                    const livello = Number((JSON.stringify(r.predicate ?? []).match(/"self:level",\s*(\d+)/) ?? [])[1] ?? 1);
                    return { nome: nomeConcesso(r.uuid)!, livello, ...(posto && Number(posto[1]) === livello ? { posto: livello } : {}) };
                }),
            scelte: scelteDi(p.name, regole, conEtichetta),
            giaAddestrato: leggiTesto(p.name, p.description),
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
        return { ...base, requisiti, giaAddestrato: leggiTesto(f.name, f.rawDescription ?? f.description) };
    });

    const lette = new Set(testiConScelta.map(t => t.fonte));
    const altri = (filtro: (f: LoadedFeat) => boolean) => feats.filter(filtro).map(f => {
        if (!lette.has(f.name)) {
            testiConScelta.push(...scelteNelTesto(f.name, f.rawDescription ?? f.description));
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
        chiaveClasse: [...classe.keyAbility],
        percezione: { base: classe.perception, master: privilegi['perception mastery'], legendary: privilegi['perception legend'] },
        armi,
        competenzeArmi: { ...classe.attacks },
        armiDivine: preferite(),
        abilitaDivine: Object.fromEntries(getDeityData().map(d => [d.name, d.skills ?? []])),
        testiConScelta,
        privilegiDiClasse: delaClasse.map(x => x.privilegio.name),
        nonClassificate,
    };
}
