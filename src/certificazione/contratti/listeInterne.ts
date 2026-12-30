/**
 * Le liste dentro i talenti: tutte e sole le opzioni ammesse. L'atteso non viene dal lettore dell'app (`featChoiceParsing`) ma dalla regola
 * `ChoiceSet` grezza del talento e dalla sua description: grado, tradizione, tratti, livello, gradi in un'abilità, elenco scritto per esteso.
 *
 * Tre risposte, come in `banco/requisiti.ts`. Un filtro che dipende da qualcosa che la regola non dice da sola («feature:dragon-instinct»,
 * i tag che il loader non porta) dà `undefined`: la voce non fa né un rosso né un verde, e si conta.
 */
import { getAncestryById, getFeats, getSpells } from '../../data';
import type { LoadedFeat, LoadedSpell } from '../../data/pf2e-loader';
import type { Character } from '../../types';
import { isCustomId } from '../../utils/customPack';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { ABILITA, GRADI } from '../banco/prerequisiti';
import { almenoUna, no, tutte, valuta, type Esito } from '../banco/requisiti';
import { getDeities } from '../../data/deities';
import { etichette, type Lettore } from './catalogo';
import { aggiungi, pgPer, trova } from './offerta';
import { dizionarioDeiDati, fattiDi, postoGiusto, siRipete } from './offertaVersi';

type Deity = ReturnType<typeof getDeities>[number];
interface Voce { tipo: string; livello: number; tratti: readonly string[]; tradizioni: readonly string[]; rarita: string; slug: string; categoria: string }
const daTalento = (f: LoadedFeat): Voce => ({ tipo: 'feat', livello: f.level, tratti: f.traits, tradizioni: [], rarita: f.rarity, slug: f.id, categoria: f.category });
const slugDi = (nome: string) => nome.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Per Foundry un trucchetto è di livello 1
const daIncantesimo = (s: LoadedSpell): Voce => ({ tipo: 'spell', livello: Math.max(1, s.rank), tratti: s.traits, tradizioni: s.traditions, rarita: s.rarity, slug: slugDi(s.name), categoria: 'spell' });

/** Il predicato di Foundry su una voce. `livello` è quello del personaggio (`self:level`). */
export function filtro(p: unknown, v: Voce, livello: number): Esito {
    if (Array.isArray(p)) return tutte(p.map(x => filtro(x, v, livello)));
    if (p && typeof p === 'object') {
        const [[chiave, x]] = Object.entries(p) as [string, unknown][];
        const lista = [x].flat();
        switch (chiave) {
            case 'and': return tutte(lista.map(y => filtro(y, v, livello)));
            case 'or': return almenoUna(lista.map(y => filtro(y, v, livello)));
            case 'nor': return no(almenoUna(lista.map(y => filtro(y, v, livello))));
            case 'not': return no(filtro(x, v, livello));
            case 'lte': case 'gte': {
                const numeri = lista.map(y => y === 'item:level' || y === 'item:rank' ? v.livello : y === 'self:level' ? livello : typeof y === 'number' ? y : undefined);
                const [a, b] = numeri;
                return a === undefined || b === undefined ? undefined : chiave === 'lte' ? a <= b : a >= b;
            }
            default: return undefined;
        }
    }
    const m = /^item:(level|rank|trait|tradition|rarity|category|type|slug):([\w -]+)$/.exec(String(p));
    if (!m) return undefined;
    switch (m[1]) {
        case 'level': case 'rank': return v.livello === Number(m[2]);
        case 'trait': return v.tratti.includes(m[2]);
        case 'tradition': return v.tradizioni.includes(m[2]);
        case 'rarity': return v.rarita === m[2];
        case 'category': return v.categoria === m[2];
        case 'type': return v.tipo === m[2];
        default: return v.slug === slugDi(m[2]);
    }
}

/**
 * Il testo del talento stringe il filtro della regola: l'opzione che manca non è un errore, quella di troppo sì. Una voce per talento, col
 * motivo dalla description.
 */
export const RISTRETTE: Record<string, string> = {
    'dracomancer': '«from those listed for a dragon spellcaster of your draconic benefactor’s type»: un elenco per tipo di drago',
    'elite-dracomancer': 'come Dracomancer',
    'greater-esoteric-spellcasting': '«choose a tradition from which you can cast innate spells due to the Esoteric Spellcasting feat»',
    'otherworldly-acumen': '«from the same tradition as an innate spell you previously gained from another elf ancestry feat»',
    'multifarious-muse': '«a 1st-level feat that requires that muse»: solo i talenti della musa scelta',
    'skill-mastery': '«a skill feat associated with one of the skills you chose»',
    'order-cross-training': '«a Hellknight order other than the one to which you belong»',
    'signature-synergy': '«for the purpose of meeting its prerequisites, your summoner level is equal to your character level - 4»; lo prova `offerta`',
};

/** I trucchetti di ogni mente cosciente (`class-features/the-*.json`): i due comuni e quello unico di superficie, che è di 1° rango. */
const MENTI: Record<string, string[]> = {
    'distant grasp': ['telekinetic-hand', 'telekinetic-projectile', 'telekinetic-rend'],
    'infinite eye': ['detect-magic', 'guidance', 'glimpse-weakness'],
    'oscillating wave': ['frostbite', 'ignition', 'thermal-stasis'],
    'silent whisper': ['daze', 'message', 'forbidden-thought'],
    'tangible dream': ['figment', 'shield', 'imaginary-weapon'],
    'unbound step': ['phase-bolt', 'warp-step', 'distortion-lens'],
};
/** Parallel Breakthrough: «a 1st-rank psi cantrip for a conscious mind other than your own; the unique surface cantrip or one of the common cantrips» */
const deiPsi = (s: LoadedSpell, sottoclassi: ReadonlySet<string>): Esito => Object.entries(MENTI).some(([mente, x]) => !sottoclassi.has(mente) && x.includes(slugDi(s.name)));

type Regola = { key?: string; flag?: string; predicate?: unknown; choices?: unknown };
const soloTesto = (f: LoadedFeat) => (f.rawDescription || f.description).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function atteseIncantesimo(f: LoadedFeat, p: unknown, s: LoadedSpell, livello: number): Esito {
    // Un rituale non si impara come incantesimo né si lancia da uno slot o come innato
    if (s.isRitual) return false;
    const testo = soloTesto(f), trucchetto = s.traits.includes('cantrip');
    const perSlug = JSON.stringify(p).includes('item:slug:');
    // Il testo distingue «two cantrips» da «a 1st-rank spell»; il filtro no
    if (!perSlug && trucchetto !== /\bcantrips?\b/i.test(testo)) return false;
    const e = filtro(p, daIncantesimo(s), livello);
    if (e === false && /\bor lower\b|\blower-rank spell\b/.test(testo)) {
        // «a 6th-rank or lower arcane spell»: il filtro dice solo il grado pieno
        return filtro(p, { ...daIncantesimo(s), livello: Math.max(...String(JSON.stringify(p)).match(/item:level:(\d+)/g)?.map(x => Number(x.slice(11))) ?? [s.rank]) }, livello) ? undefined : false;
    }
    // «either a common spell or another to which you have access»: chi ha accesso a un incantesimo raro lo dice il GM
    return e && s.rarity !== 'common' && !perSlug ? undefined : e;
}

function attesoTalento(p: unknown, x: LoadedFeat, c: Character, giudica: (t: string) => Esito, posseduti: ReadonlySet<string>): Esito {
    const e = filtro(p, daTalento(x), c.level);
    if (!e) return e;
    // La Dedizione multiclasse della propria classe non si prende (Player Core, «Multiclass Archetypes»)
    if (x.traits.includes('multiclass') && postoGiusto(x, 'class', c) === false) return false;
    // «You must meet its prerequisites»: un requisito che manca si può anche solo segnalare, quindi non rende illegale l'offerta
    if (posseduti.has(x.id) && !siRipete(x) || x.rarity !== 'common' || x.traits.includes('mythic')) return undefined;
    return tutte(x.prerequisites.map(giudica)) === true ? true : undefined;
}

/** «Compendium.pf2e.feats-srd.Item.Airborne Form» nel piano è l'`_id` o lo slug della voce */
function forme(v: string): string[] {
    const nome = /^Compendium\..*\.([^.]+)$/.exec(v)?.[1];
    if (!nome) return [v];
    const talento = getFeats().find(x => x.rawId === nome || x.name === nome);
    return [v, nome, slugDi(nome), ...talento ? [talento.id, talento.rawId ?? talento.id] : []];
}

/** Animal Senses (Ancestry Guide p. 80): «You must have low-light vision before you can gain darkvision with this feat».
 * La scheda del banco ha già risposto alla casella. Partiamo dalla stirpe e dalle copie precedenti, perché la scelta
 * corrente potrebbe aver dato proprio la visione crepuscolare necessaria. «Choosing a different sense each time». */
function sensoAmmesso(c: Character, i: number, f: LoadedFeat) {
    const precedenti = c.feats.filter(x => x.level < c.feats[i].level && (x.featId === f.id || x.featId === f.rawId));
    const scelti = new Set(precedenti.map(x => x.choiceMap?.animalSenses ?? x.choiceMap?.['animal-senses_animalSenses_0'] ?? x.choices?.[0]));
    const crepuscolare = getAncestryById(c.ancestryId)?.vision === 'low-light-vision' || scelti.has('low-light-vision');
    return (senso: string) => !scelti.has(senso) && (senso !== 'darkvision' || crepuscolare);
}

export interface ContiListe { caselle: number; opzioni: number; giudicate: number; nonLette: Map<string, number> }
export const contiListe = (): ContiListe => ({ caselle: 0, opzioni: 0, giudicate: 0, nonLette: new Map() });

/**
 * I domini di ogni divinità, per i due talenti che ne danno uno («choose one of your deity's domains»): tutti e soli quelli del suo elenco.
 * I domini alternativi li concede il GM: non fanno né un rosso né un verde.
 */
export function confrontaDomini(quali: (d: Deity, i: number) => boolean, conti: ContiListe, segnala: (voce: string, dettaglio: string) => void, leggi: Lettore = getFeatPlanChoices) {
    for (const id of ['domain-initiate', 'deitys-domain']) {
        // Senza risposte: un dominio già preso, qui o in un altro talento, cambierebbe l'elenco
        const f = getFeats().find(x => slugDi(x.name) === id)!, con = aggiungi(pgPer(f, 1, false), f, 1)!, i = trova(con, f, 1);
        const c = { ...con, feats: con.feats.map(x => ({ ...x, choices: undefined, choiceMap: undefined })) };
        for (const [n, d] of getDeities().entries()) {
            if (isCustomId(d.id) || !quali(d, n)) continue;
            const offerti = new Set(leggi({ ...c, deityId: d.id }, etichette('en'), i).filter(b => !b.text).flatMap(b => b.options.map(o => o.value)));
            conti.caselle++;
            conti.opzioni += offerti.size;
            for (const x of d.domains) if (!offerti.has(x)) segnala('lista ' + id + ' manca il dominio ' + x, d.name);
            for (const x of offerti) if (!d.domains.includes(x) && !d.alternateDomains?.includes(x)) segnala('lista ' + id + ' di troppo il dominio ' + x, d.name);
            conti.giudicate += new Set([...d.domains, ...offerti]).size;
        }
    }
}

/** La casella del piano che nasce dalla regola `r`: stesso flag, o l'unica se il talento ha una sola scelta */
function casellaDi(r: Regola, caselle: PlanChoice[], regole: Regola[]): PlanChoice | undefined {
    const con = caselle.filter(b => !b.text && b.id.replace(/^feat-\d+-/, '') === r.flag);
    return con.length === 1 ? con[0] : regole.length === 1 && caselle.length === 1 && !caselle[0].text ? caselle[0] : undefined;
}

export function confrontaListe(c: Character, i: number, f: LoadedFeat, conti: ContiListe, segnala: (voce: string, dettaglio: string) => void, leggi: Lettore = getFeatPlanChoices) {
    const regole = ((f.rules ?? []) as Regola[]).filter(r => r.key === 'ChoiceSet');
    const caselle = leggi(c, etichette('en'), i);
    const d = dizionarioDeiDati(), fatti = fattiDi(c);
    const posseduti = new Set([...fatti.talenti].map(slugDi));
    const risposte = new Set(caselle.map(b => b.value));
    const nonLetta = (motivo: string) => conti.nonLette.set(motivo, (conti.nonLette.get(motivo) ?? 0) + 1);
    for (const r of regole) {
        const casella = casellaDi(r, caselle, regole);
        const k = r.choices as { filter?: unknown; itemType?: string; config?: string; predicate?: unknown[] } | unknown[] | string | undefined;
        if (!casella) { nonLetta('nessuna casella con lo stesso nome'); continue; }
        const offerte = new Map(casella.options.map(o => [o.value, o.label]));
        const senso = f.id === 'animal-senses' && r.flag === 'animalSenses' ? sensoAmmesso(c, i, f) : undefined;
        const giudica = (chi: string, valori: string[], atteso: Esito) => {
            // Una risposta già data a una casella vicina non si ripropone; una regola con una condizione può non valere su questa scheda
            if (atteso === undefined || (!senso && valori.some(v => risposte.has(v))) || atteso && (r.predicate || RISTRETTE[f.id])) return;
            conti.giudicate++;
            const presente = valori.some(v => offerte.has(v));
            if (presente !== atteso) segnala('lista ' + f.id + ' ' + r.flag + (atteso ? ' manca ' : ' di troppo ') + chi, c.name + ' L' + c.level);
        };
        conti.caselle++;
        conti.opzioni += offerte.size;
        if (Array.isArray(k)) {
            const attese = k as { value?: unknown; predicate?: unknown }[];
            if (attese.some(o => o.value === undefined || typeof o.value === 'object')) { nonLetta('elenco con valori composti'); continue; }
            const note = new Set(attese.map(o => String(o.value)));
            if ([...note].every(v => ABILITA.includes(v as never))) {
                // «You become trained in Arcana or Religion»: chi lo è già sceglie altro. Si giudica solo chi non lo è in nessuna
                if ([...note].some(v => (fatti.abilita.get(v) ?? 0) > 0)) { nonLetta('abilità già addestrate'); continue; }
            }
            for (const o of attese) {
                const valore = String(o.value);
                giudica(valore, forme(valore), o.predicate ? undefined : senso ? senso(valore) : true);
            }
            const formeNote = new Set([...note].flatMap(forme));
            for (const v of offerte.keys()) if (!formeNote.has(v)) giudica(v, [v], false);
        } else if (k && typeof k === 'object' && k.filter && k.itemType === 'spell') {
            for (const s of getSpells()) if (!isCustomId(s.id) && !risposte.has(s.id)) giudica(slugDi(s.name), [s.id, s.name, slugDi(s.name)], f.id === 'parallel-breakthrough' ? deiPsi(s, fatti.sottoclassi) : atteseIncantesimo(f, k.filter, s, c.level));
        } else if (k && typeof k === 'object' && k.filter && k.itemType === 'feat') {
            for (const x of getFeats()) {
                if (isCustomId(x.id) || risposte.has(x.id) || risposte.has(x.rawId ?? '')) continue;
                giudica(x.id, [x.id, x.rawId ?? x.id], attesoTalento(k.filter, x, c, t => valuta(t, fatti, d), posseduti));
            }
        } else if (k && typeof k === 'object' && k.config === 'skills') {
            const p = k.predicate?.[0] as string | { gte?: [string, number] } | undefined;
            const pari = typeof p === 'string' ? /:rank:(\d)$/.exec(p)?.[1] : undefined, almeno = typeof p === 'object' ? p.gte?.[1] : undefined;
            for (const s of c.skills) {
                const n = s.name.toLowerCase(), g = GRADI.indexOf(s.proficiency as never) + 1;
                // La risposta già data ha cambiato il grado: di quella abilità non si sa più che cosa valesse prima
                if (n.endsWith(' lore') || [...risposte].some(v => v.toLowerCase() === n)) continue;
                giudica(n, [n, s.name], pari !== undefined ? g === Number(pari) : almeno !== undefined ? g >= almeno : p ? undefined : true);
            }
        } else {
            conti.caselle--;
            conti.opzioni -= offerte.size;
            nonLetta(typeof k === 'string' ? k : 'filtro ' + ((k as { itemType?: string })?.itemType ?? (k as { config?: string })?.config ?? 'per tag'));
        }
    }
}
