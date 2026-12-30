/**
 * Secondo lettore dei prerequisiti per tutto il catalogo: non importa nulla da `prereqValidator` né da ciò che lo alimenta.
 * Tre risposte: sì, no, `undefined`. L'ultima vuol dire «dal testo non si può dire con certezza»: chi chiama la conta e la dichiara,
 * non la indovina. Un nome che i dati non hanno, un requisito narrativo («member of the Pathfinder Society») e una lista che mescola «e» e
 * «o» restano `undefined`.
 */
import { ABILITA, CARATTERISTICHE, GRADI, type Grado } from './prerequisiti';

export type Esito = boolean | undefined;

/** Ciò che i requisiti guardano, al livello del posto. I nomi sono in inglese e in minuscolo. */
export interface Fatti {
    /** 0 non addestrato … 4 leggendario; comprese le Sapienze («cooking lore») */
    abilita: ReadonlyMap<string, number>;
    percezione: number;
    salvezze: Readonly<Record<'fortitude' | 'reflex' | 'will', number>>;
    caratteristiche: Readonly<Record<string, number>>;
    talenti: ReadonlySet<string>;
    /** I privilegi della tabella della classe, fino al livello del posto */
    privilegi: ReadonlySet<string>;
    /** La sottoclasse è un archetipo di classe (Battle Creed, Bloodrager): toglie privilegi alla tabella, e quali lo dice solo il testo */
    archetipoDiClasse: boolean;
    classe: string;
    /** La sottoclasse, come la scrivono i requisiti: «enigma», «animal», «untamed» */
    sottoclassi: ReadonlySet<string>;
    retaggio: string;
    stirpe: string;
    /** I tratti di stirpe e retaggio, col nome del retaggio versatile («plant», «ardande») */
    tratti: ReadonlySet<string>;
    focalizzazione: boolean;
    /** La classe ha slot incantesimo propri (tabella della classe) */
    slotDiClasse: boolean;
    /** Nessuna fonte di magia: né slot, né trucchetti, né innati, né focalizzazione */
    senzaMagia: boolean;
}
/** Ciò che esiste nei dati, per distinguere «non ce l'ha» da «non so che cosa sia». */
export interface Dizionario {
    talenti: ReadonlySet<string>;
    /** Privilegio → classi che lo danno */
    privilegi: ReadonlyMap<string, ReadonlySet<string>>;
    /** «enigma muse» → { classe: bard, nome: enigma } */
    sottoclassi: ReadonlyMap<string, { classe: string; nome: string }>;
    retaggi: ReadonlySet<string>;
    /** Nomi che sono anche un'azione o un incantesimo: «Base Kinesis» è un talento e l'azione che la classe dà a tutti */
    altreVoci: ReadonlySet<string>;
}

export const no = (e: Esito): Esito => e === undefined ? undefined : !e;
export const tutte = (e: Esito[]): Esito => e.includes(false) ? false : e.includes(undefined) ? undefined : true;
export const almenoUna = (e: Esito[]): Esito => e.includes(true) ? true : e.includes(undefined) ? undefined : false;

/** Player Core, «Recall Knowledge»: Arcana, Crafting, Lore, Medicine, Nature, Occultism, Religion, Society. */
const RICORDARE = ['arcana', 'crafting', 'medicine', 'nature', 'occultism', 'religion', 'society'];
const SALVEZZE = ['fortitude', 'reflex', 'will'] as const;
/** Le parole che dicono di che cosa è il nome: in «bones or lore mystery» vale anche per «bones». */
const SUFFISSI = ['dedication', 'heritage', 'muse', 'racket', 'order', 'mystery', 'innovation', 'methodology', 'instinct', 'cause', 'patron', 'hybrid study', 'doctrine', 'skill feat', 'feat', 'archetype'];

const pulito = (t: string) => t.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/\.$/, '').toLowerCase();

/** «a, b, or c» → le voci e la congiunzione; `null` se mescola «e» e «o», o se non dice quale delle due */
function elenco(t: string): { voci: string[]; e: boolean } | null {
    const e = /\band\b/.test(t), o = /\bor\b/.test(t);
    if (e === o) return null;
    return { voci: t.split(/\s*,\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+/).map(v => v.trim()).filter(Boolean), e };
}

/** Il grado in una cosa sola */
function inUna(voce: string, minimo: number, f: Fatti): Esito {
    if ((ABILITA as readonly string[]).includes(voce)) return (f.abilita.get(voce) ?? 0) >= minimo;
    if (voce === 'perception') return f.percezione >= minimo;
    const salvezza = SALVEZZE.find(s => new RegExp('^' + s + '(?: saves?)?$').test(voce));
    if (salvezza) return f.salvezze[salvezza] >= minimo;
    const sapienze = [...f.abilita].filter(([n, g]) => n.endsWith(' lore') && g >= minimo);
    if (/^(?:lore|(?:any|an?) lore skill)$/.test(voce)) return sapienze.length > 0;
    // Una Sapienza con un nome proprio: chi ne ha un'altra con lo stesso senso la decide il GM, chi non ne ha nessuna no
    if (/^[a-z' -]+ lore$/.test(voce) && !/ (?:about|related|or|and) /.test(voce)) return sapienze.some(([n]) => n === voce) ? true : sapienze.length ? undefined : false;
    if (/^(?:a|any) (?:recall knowledge skill|skill (?:used to|with the) recall knowledge(?: action)?)$/.test(voce)) {
        return RICORDARE.some(a => (f.abilita.get(a) ?? 0) >= minimo) || sapienze.length > 0;
    }
    if (voce === 'at least one skill') return [...f.abilita.values()].some(g => g >= minimo);
    if (voce === 'at least one saving throw') return SALVEZZE.some(s => f.salvezze[s] >= minimo);
    return undefined;
}

function nome(t: string, f: Fatti, d: Dizionario): Esito {
    if (t === 'focus pool' || t === 'you have a focus pool') return f.focalizzazione;
    const senza = t.replace(/ (?:skill )?feat$/, '');
    const sub = d.sottoclassi.get(t);
    if (sub) {
        if (sub.classe === f.classe) return f.sottoclassi.has(sub.nome) || (f.talenti.has('multifarious muse') || f.talenti.has('order explorer') ? undefined : false);
        // La Dedizione della classe fa scegliere la stessa sottoclasse: quale, non lo si legge da qui
        return f.talenti.has(sub.classe + ' dedication') ? undefined : false;
    }
    // «lethoci heritage or xyloshi heritage» è un elenco, non un nome
    const retaggio = / heritage$/.test(t) && !/ or |, /.test(t) ? t.replace(/ heritage$/, '') : undefined;
    if (retaggio) {
        const noti = [...d.retaggi].filter(r => retaggio === r || retaggio.startsWith(r + ' ') || r.startsWith(retaggio + ' '));
        if (!noti.length) return undefined;
        return noti.some(r => r === f.retaggio);
    }
    const talento = d.talenti.has(senza), classi = d.privilegi.get(t);
    if (f.talenti.has(senza)) return true;
    if (f.privilegi.has(t)) return f.archetipoDiClasse ? undefined : true;
    if (classi) {
        // Lo danno anche le Dedizioni («sneak attack», «rage»): chi ne ha una non si giudica da qui
        return [...f.talenti].some(x => x.endsWith(' dedication')) || classi.has(f.classe) && f.sottoclassi.size > 1 ? undefined : false;
    }
    if (talento) return d.altreVoci.has(senza) ? undefined : false;
    return undefined;
}

export function valuta(testo: string, f: Fatti, d: Dizionario): Esito {
    const t = pulito(testo);
    const ancora = (x: string) => valuta(x, f, d);
    // I dati nominano una voce intera, anche con una virgola o un «or» nel nome («In Lightning, Life», «Trick or Treat»)
    const intero = nome(t, f, d);
    if (intero !== undefined) return intero;
    // «ardande trait, plant trait, or wood trait»: chi non li ha dalla stirpe può averli presi da un talento, e allora non si giudica
    if (/^[a-z]+ trait(?:(?:, or |, | or )[a-z]+ trait)+$/.test(t)) return t.match(/[a-z]+(?= trait)/g)!.some(x => f.tratti.has(x)) ? true : f.talenti.size ? undefined : false;
    if (t.includes(';')) return tutte(t.split(';').map(ancora));

    // «Celebrity Dedication or Dandy Dedication, trained in Deception»: la virgola prima di un grado è un'altra richiesta
    const richieste = t.split(/,\s*(?=(?:trained|expert|master|legendary) in )/);
    if (richieste.length > 1) return tutte(richieste.map(ancora));
    // «trained in Nature, Charisma +1»: senza «and» né «or» ogni voce è una richiesta a sé
    if (t.includes(',') && !/\b(?:and|or)\b/.test(t)) return tutte(t.split(/\s*,\s*/).map(ancora));
    // «trained in Diplomacy as well as either Arcana, … or Religion»
    const insieme = /^((?:trained|expert|master|legendary) in )(.+) as well as (.+)$/.exec(t);
    if (insieme) return tutte([ancora(insieme[1] + insieme[2]), ancora(insieme[1] + insieme[3])]);
    // «legendary in Thievery or master in Arcana, …», «Wis +2 or ability to cast divine spells»
    const gradi = t.split(/\s+or\s+(?=(?:trained|expert|master|legendary) (?:in|at) )/);
    if (gradi.length > 1) return almenoUna(gradi.map(ancora));

    const conGrado = /^(trained|expert|master|legendary) (?:in|at) (?:either |one of )?(.+)$/.exec(t);
    if (conGrado) {
        const minimo = GRADI.indexOf(conGrado[1] as Grado) + 1;
        const una = inUna(conGrado[2], minimo, f);
        if (una !== undefined) return una;
        const voci = elenco(conGrado[2]);
        if (!voci || voci.voci.length < 2) return undefined;
        const esiti = voci.voci.map(v => inUna(v, minimo, f));
        return voci.e ? tutte(esiti) : almenoUna(esiti);
    }

    const car = '(?:strength|dexterity|constitution|intelligence|wisdom|charisma|wis)';
    if (new RegExp('^' + car + '(?:,? (?:or )?' + car + '|(?: or)? ?\\+\\d|, )*$').test(t) && /\+\d$/.test(t)) {
        const comune = Number(/\+(\d)$/.exec(t)![1]);
        const pezzi = t.split(/\s*,\s*(?:or\s+)?|\s+or\s+/).map(p => new RegExp('^(' + car + ')(?: \\+(\\d))?$').exec(p));
        if (pezzi.some(p => !p)) return undefined;
        return pezzi.some(p => f.caratteristiche[p![1] === 'wis' ? 'wis' : CARATTERISTICHE[p![1]]] >= Number(p![2] ?? comune));
    }

    // Chi non ha magia di nessun tipo non lancia niente. Chi ne ha una parte si giudica solo dove il testo dice «slot».
    if (/^(?:you're )?(?:the )?(?:able to|ability to|can|you can) (?:cast|prepare)\b/.test(t) && !/ or /.test(t.replace(/\d\w+-rank or higher/, '')) && f.senzaMagia) return false;
    if (/^(?:ability|able) to cast spells (?:from|using) (?:spell )?slots$/.test(t) || /^(?:you have )?a? ?spellcasting class feature$/.test(t)) {
        if (f.slotDiClasse) return true;
        return f.senzaMagia ? false : undefined;
    }

    if (/ or /.test(t)) {
        const voci = elenco(t);
        if (!voci || voci.e) return undefined;
        const suffisso = SUFFISSI.find(s => voci.voci[voci.voci.length - 1].endsWith(' ' + s));
        return almenoUna(voci.voci.map(v => {
            const proprio = ancora(v);
            // «Celebrity or Dandy Dedication»: con la parola che l'elenco porta in fondo. Se vale da solo e con quella, contano entrambe
            const conSuffisso = suffisso && !v.endsWith(suffisso) ? ancora(v + ' ' + suffisso) : proprio;
            return conSuffisso === undefined ? proprio === true && suffisso !== 'dedication' ? true : undefined : conSuffisso;
        }));
    }
    return undefined;
}
