/**
 * Contratto K7 «PG equipaggiato» (docs/certificazione/contratti.md §3): ogni numero mostrato con un'armatura o un'arma usa la competenza
 * che la scheda mostra per quella categoria.
 *
 * L'atteso viene da due parti, mai dalle funzioni provate:
 * - il valore dall'oracolo (oracolo/calcola.ts), con l'oggetto letto dal JSON grezzo, per ogni misura che l'oracolo giudica;
 * - il grado dalla riga delle competenze della scheda, messo nella formula del Player Core (p. 400-406) con i modificatori
 *   dell'oracolo. Vale anche dove un talento non modellato maschera la misura.
 * Se una regola del PG dà a quell'arma un altro grado (familiarità, arma scelta, arma prediletta), l'atteso segue la regola grezza e il
 * caso si conta a parte.
 *
 * L'oggetto: fra i comuni della categoria, senza rune, senza regole proprie, del livello più basso che la categoria ha, quelli che
 * l'oracolo sa leggere. In ordine di nome, uno per livello, partendo da un punto che dipende dal nome del PG: così i PG coprono oggetti
 * diversi. In più, l'arma a cui una regola del PG dà un altro grado, se fra i candidati ce n'è una.
 *
 * Oltre a ogni oggetto da solo: ogni armatura indossata sopra un'altra, e a ogni livello un'arma con il tratto two-hand insieme a
 * un'armatura, con la presa cambiata e rimessa.
 *
 * Nessuna misura del Colpo si salta: è giudicata, è contata come mascherata col motivo, oppure è un rilievo «in più». Dove l'oracolo
 * maschera, dadi, facce, tipo, tratti e penalità da attacco multiplo vengono comunque dal JSON grezzo.
 */
import { act, createElement, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { DefensePanel } from '../../components/desktop/DefensePanel';
import { GearPanel } from '../../components/desktop/GearPanel';
import { getArmor, getWeapons } from '../../data';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { itemKey } from '../../utils/equipmentInstance';
import { getStrikeRows } from '../../utils/printStrikes';
import { removeWeaponCopy, toggleWeaponGrip } from '../../utils/weaponInventory';
import { confronta, impronta } from '../banco/seme';
import { scelteDa } from '../confronto/adattatore';
import { slug as slugDelNome } from '../oracolo/abilita';
import { bonusCompetenza, calcola, esitoDi, PUGNO, type Calcolo } from '../oracolo/calcola';
import { conOracolo } from '../oracolo/classi';
import { caricaAtteso } from '../atteso.schema';
import { grezzo } from '../oracolo/datiGrezzi';
import { copre, opzioniArma } from '../oracolo/maschera';
import { armaDaiDati, armaturaDaiDati, dadoDueMani, facceConPresa, forzaSufficiente, penalitaIniziativa, penalitaProva, penalitaVelocita, specializzazioneArmatura } from '../oracolo/oggetti';
import { opzioniAttacco } from '../oracolo/profili';
import type { Arma, Armatura, ClasseScelta, Grado, Scelte } from '../oracolo/tipi';
import { misura } from '../strati/numeri';
import { bonusAttacco, faccePugno, passoMAP } from '../strati/regoleClasse';
import { attesiDi } from '../strati/origine';
import { apri, derivati, differenze, livello, slug } from '../strati/proprieta';
import type { Costruito } from '../strati/scelte';
import { senzaVolatili } from '../strati/volatili';
import { perApertura } from '../strati/volatiliJson';
import { equipaggia, type TipoOggetto } from './equipaggia';
import type { EsitoContratto } from './stato';

export { equipaggia };

export const ARMATURE = ['unarmored', 'light', 'medium', 'heavy'] as const;
export const ARMI = ['unarmed', 'simple', 'martial', 'advanced'] as const;
type Categoria = typeof ARMATURE[number] | typeof ARMI[number];

/**
 * Quanto è stato provato, e quanto no: le categorie senza oggetti, le misure che l'oracolo non giudica (col motivo, salvo le abilità).
 * «altri casi»: armature scambiate, armatura e arma insieme, prese cambiate, armature di cui il PG raggiunge la Forza richiesta.
 * «ricalcolate»: fra le mascherate, quelle confrontate con l'oracolo senza la concessione non risolta (vedi `oracolo`).
 * «confronti indipendenti»: l'atteso viene dal JSON dell'oggetto e dal manuale, sia dove l'oracolo giudica sia dove maschera. Le abilità e
 * le Velocità per differenza dalla scheda senza armatura; il danno e il grado soltanto dove l'oracolo non dice niente.
 * «senza tabella di classe»: ciò che nessuno confronta finché l'oracolo non ha la tabella (oracolo/classi.ts); vuoto per le altre classi.
 */
export type Conteggi = Record<'altri casi' | 'senza oggetto' | 'grado da una regola del PG' | 'penalità corretta da una regola del PG'
    | 'misure giudicate' | 'misure mascherate' | 'misure ricalcolate' | 'confronti indipendenti' | 'senza tabella di classe', Record<string, number>>;
export interface EsitoOggetti extends EsitoContratto { provati: { armature: number; armi: number }; conteggi: Conteggi }

// ---------- Oggetti ----------

export interface Candidato { nome: string; id: string; file: string }

const giaScelti = new Map<string, Candidato[]>();
/** I candidati di una categoria: dipendono solo dai dati, quindi si cercano una volta. */
export function candidati(tipo: TipoOggetto, categoria: Categoria): Candidato[] {
    const chiave = tipo + ' ' + categoria;
    if (!giaScelti.has(chiave)) giaScelti.set(chiave, cercaCandidati(tipo, categoria));
    return giaScelti.get(chiave)!;
}
/** L'elemento di un elenco per un PG a un livello: il punto di partenza dipende dal seme, poi uno per livello */
const aTurno = <T>(elenco: readonly T[], seme: string, l: number): T | undefined => elenco[(impronta(seme) + l - 1) % elenco.length];
export const oggettoDi = (nomePg: string, tipo: TipoOggetto, categoria: Categoria, l: number) => aTurno(candidati(tipo, categoria), nomePg + categoria, l);

/** L'armatura chiede una Forza e il PG la raggiunge: solo allora si vede la riduzione delle penalità */
export const forzaRaggiunta = (a: Armatura, forza: number) => (a.forza ?? 0) > 0 && (a.penalitaProva < 0 || a.penalitaVelocita < 0) && forzaSufficiente(a, forza);

/** Il file del JSON si riconosce dal nome e si conferma con l'`_id`. */
function cercaCandidati(tipo: TipoOggetto, categoria: Categoria): Candidato[] {
    const elenco: readonly { id: string; name: string; category: string; rarity: string; level: number; baseRunes?: object }[] =
        tipo === 'arma' ? getWeapons() : getArmor();
    const adatti = elenco.filter(x => x.category === categoria && x.rarity === 'common' && !x.baseRunes).flatMap(x => {
        const file = slugDelNome(x.name);
        const j = grezzo('equipment', file);
        if (j?._id !== x.id || elenco.filter(y => y.name === x.name).length !== 1) return [];
        const letto = tipo === 'arma' ? armaDaiDati(file) : armaturaDaiDati(file);
        return letto.ignoto ? [] : [{ nome: x.name, id: x.id, file, livello: j.system.level?.value ?? 0 }];
    });
    const minimo = Math.min(...adatti.map(x => x.livello));
    return adatti.filter(x => x.livello === minimo).sort((a, b) => confronta(a.nome, b.nome)).map(({ nome, id, file }) => ({ nome, id, file }));
}

// ---------- Grado che una regola del PG dà a un'arma ----------

type Regola = Record<string, unknown>;
const GRADI = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const RIFERIMENTO = /\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w-]+)\}/g;

/** Il predicato di `definition` sulle opzioni dell'arma. Una forma che non si conosce è un errore, non un no. */
function soddisfa(p: unknown, vere: Set<string>, scelte: Record<string, string>): boolean {
    if (typeof p === 'string') return vere.has(p.replace(RIFERIMENTO, (tutto, flag: string) => scelte[flag]?.toLowerCase() ?? tutto));
    if (Array.isArray(p)) return p.every(x => soddisfa(x, vere, scelte));
    const [op, arg] = Object.entries(p as object)[0] ?? [];
    if (op === 'or') return (arg as unknown[]).some(x => soddisfa(x, vere, scelte));
    if (op === 'and') return (arg as unknown[]).every(x => soddisfa(x, vere, scelte));
    if (op === 'nor') return !(arg as unknown[]).some(x => soddisfa(x, vere, scelte));
    if (op === 'not') return !soddisfa(arg, vere, scelte);
    throw new Error('Predicato di arma non letto ' + JSON.stringify(p));
}

/** Predicato della regola sul PG: livello, classe e talenti. Il resto non si legge qui, ed è un errore. */
function sulPg(p: unknown, s: Scelte): boolean {
    return ([] as unknown[]).concat(p ?? []).every(x => {
        const [, tipo, nome] = (typeof x === 'string' && /^(class|feat):(.+)$/.exec(x)) || [];
        if (tipo === 'class') return nome === s.classe;
        if (tipo === 'feat') return s.talenti.some(t => t.slug === nome && t.livello <= s.livello);
        const [op, arg] = typeof x === 'object' && x ? Object.entries(x)[0] : [];
        const [chi, n] = Array.isArray(arg) ? arg : [];
        if (chi === 'self:level' && op === 'gte') return s.livello >= Number(n);
        if (chi === 'self:level' && op === 'lt') return s.livello < Number(n);
        throw new Error('Predicato di competenza non letto ' + JSON.stringify(x));
    });
}

const predilette = (s: Scelte) => {
    const armi = s.divinita ? grezzo('deities', s.divinita)?.system.weapons : undefined;
    return Array.isArray(armi) ? armi as string[] : undefined;
};

/**
 * Il grado più alto che le regole grezze del PG danno all'arma, 0 senza regole: `MartialProficiency` dei talenti, competenza in un'arma
 * base (`weapon-base-<slug>`), arma prediletta dell'Avenger (War of Immortals: addestrato, e segue il grado delle armi semplici o da guerra).
 */
export function gradoDaRegola(s: Scelte, arma: Arma, mostrato: (categoria: string) => number): number {
    // Le mani, che l'oracolo non mette fra le opzioni del Colpo: `held-in-two-hands` (Mauler: «two-handed weapons»)
    const uso = String((grezzo('equipment', arma.nome)?.system.usage as { value?: unknown } | undefined)?.value ?? '');
    const vere = new Set([...opzioniArma(arma, predilette(s)).vere, 'item:usage:hands:' + (/two-hands/.test(uso) ? 2 : 1)]);
    const valore = (v: unknown, chi: string) => {
        const di = typeof v === 'string' ? /^@actor\.system\.proficiencies\.attacks\.([\w-]+)\.rank$/.exec(v)?.[1] : undefined;
        const n = di ? mostrato(di) : Number(v);
        if (!Number.isInteger(n)) throw new Error('Grado non letto in ' + chi + ': ' + v);
        return n;
    };
    let grado = 0;
    for (const t of s.talenti.filter(x => x.livello <= s.livello)) {
        for (const r of (grezzo('feats', t.slug)?.system.rules ?? []) as Regola[]) {
            if (r.key === 'ActiveEffectLike' && typeof r.path === 'string') {
                const base = /^system\.proficiencies\.attacks\.weapon-base-(.+)\.rank$/.exec(r.path.replace(RIFERIMENTO, (x, f: string) => t.scelte?.[f] ?? x))?.[1];
                if (base && base === (arma.base ?? arma.nome) && sulPg(r.predicate, s)) grado = Math.max(grado, valore(r.value, t.slug));
            }
            if (r.key !== 'MartialProficiency' || r.kind === 'defense' || !soddisfa(r.definition, vere, t.scelte ?? {}) || !sulPg(r.predicate, s)) continue;
            const n = typeof r.sameAs === 'string' ? mostrato(r.sameAs) : valore(r.value ?? 1, t.slug);
            grado = Math.max(grado, typeof r.maxRank === 'string' ? Math.min(n, GRADI.indexOf(r.maxRank)) : n);
        }
    }
    if (s.classe === 'rogue' && s.sottoclasse === 'Avenger' && predilette(s)?.includes(arma.base ?? arma.nome)) {
        grado = Math.max(grado, 1, mostrato('simple'), mostrato('martial'));
    }
    return grado;
}

/**
 * La classe dà a quest'arma un grado che non è quello della categoria (arma preferita del Chierico, gruppo del Guerriero) e l'oracolo non ha
 * la tabella che lo dice: il tiro per colpire non si giudica e si conta a parte. Con la tabella la risposta è sempre no.
 */
export function gradoIgnoto(s: Scelte, arma: Arma): boolean {
    if (conOracolo(s.classe)) return false;
    const gruppo = arma.nome === PUGNO.nome ? 'brawling' : arma.gruppo;
    return !!predilette(s)?.includes(arma.base ?? arma.nome) || (!!gruppo && !!s.gruppiArmi?.includes(gruppo));
}

/**
 * La penalità di prova dopo le regole dei talenti del PG che la correggono (`armor-check-penalty`), lette dai JSON grezzi: l'oracolo lì
 * maschera l'abilità. Fra i 57 PG è solo Armored Stealth; una regola scritta in un'altra forma è un errore, non un caso saltato.
 */
export function penalitaCorretta(s: Scelte, armatura: Armatura, abilita: string, forza: number, addestrato: boolean, gradoAbilita: (abilita: string) => number): number {
    const regole = s.talenti.filter(t => t.livello <= s.livello).flatMap(t => (grezzo('feats', t.slug)?.system.rules ?? []) as Regola[]);
    const silenziosa = regole.some(r => r.key === 'RollOption' && r.option === 'armor:ignore-noisy-penalty' && r.domain === abilita);
    let p = penalitaProva(silenziosa ? { ...armatura, tratti: armatura.tratti.filter(t => t !== 'noisy') } : armatura, abilita, forza);
    for (const r of regole.filter(x => x.key === 'AdjustModifier' && x.slug === 'armor-check-penalty')) {
        if (typeof r.selector !== 'string') throw new Error('Penalità di prova: selettore non letto ' + JSON.stringify(r));
        if (r.selector !== abilita + '-check') continue;
        const vale = ([] as unknown[]).concat(r.predicate ?? []).every(x => {
            const senza = /^armor:trait:([\w-]+)$/.exec(String((x as { not?: unknown }).not))?.[1];
            if (!senza) throw new Error('Penalità di prova: predicato non letto ' + JSON.stringify(x));
            return !armatura.tratti.includes(senza);
        });
        // «non-noisy armor with which you are trained»: l'addestramento è solo nella description
        if (!vale || !addestrato) continue;
        const di = /^max\(@actor\.system\.skills\.([\w-]+)\.rank - 1, 0\)$/.exec(String(r.value))?.[1];
        const v = di ? Math.max(gradoAbilita(di) - 1, 0) : Number(r.value);
        if (!Number.isInteger(v) || (r.mode !== 'add' && r.mode !== 'downgrade')) throw new Error('Penalità di prova: valore non letto ' + JSON.stringify(r));
        // Una penalità già tolta non diventa un bonus
        if (p) p = r.mode === 'add' ? Math.min(0, p + v) : Math.min(p, v);
    }
    return p;
}

// ---------- Togliere ----------

/** I pannelli della scheda, per i comandi che vivono solo nel componente: il pulsante è quello che preme il giocatore. */
function pannelli() {
    const globale = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const prima = globale.IS_REACT_ACT_ENVIRONMENT;
    globale.IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    return {
        premi(pannello: (aggiorna: (c: Character) => void) => ReactElement, trova: (host: HTMLElement) => HTMLElement | null | undefined, cosa: string): Character {
            const esiti: Character[] = [];
            act(() => root.render(createElement(MemoryRouter, null, createElement(LanguageProvider, null, pannello(c => esiti.push(c))))));
            const pulsante = trova(host);
            if (!pulsante) throw new Error('Pulsante assente: ' + cosa);
            act(() => pulsante.click());
            if (esiti.length !== 1) throw new Error(cosa + ': ' + esiti.length + ' aggiornamenti');
            return salva(esiti[0]);
        },
        chiudi() {
            act(() => root.unmount());
            host.remove();
            globale.IS_REACT_ACT_ENVIRONMENT = prima;
        },
    };
}
type Pannelli = ReturnType<typeof pannelli>;

/** «Togli» dalla Difesa: l'armatura resta nell'inventario */
const svesti = (p: Pannelli, c: Character) => p.premi(onCharacterUpdate => createElement(DefensePanel, { character: c, ac: 0, onCharacterUpdate }),
    host => host.querySelector<HTMLElement>('.unequip-btn'), 'togli l’armatura');

/** «Rimuovi» dall'Equipaggiamento */
const elimina = (p: Pannelli, c: Character, { nome, id }: Candidato) => p.premi(
    onCharacterUpdate => createElement(GearPanel, { character: c, onAddGear: () => undefined, onCharacterUpdate }),
    host => {
        const nomi = [nome, getArmor().find(a => a.id === id)?.nameIt];
        const righe = [...host.querySelectorAll('.gear-item')].filter(r => nomi.includes(r.querySelector('.gear-name')?.textContent?.trim()));
        return righe.length === 1 ? righe[0].querySelector<HTMLElement>('.quantity-btn.minus') : null;
    }, 'rimuovi dall’inventario');

// ---------- Letture ----------

const COPIA = 'copia';
const nuova = (prima: Character, dopo: Character) => (dopo.equipment ?? []).filter(e => !(prima.equipment ?? []).some(x => itemKey(x) === itemKey(e)));

/** Le misure con i Colpi sotto un nome che non dipende né dalla posizione né dall'identificativo della copia */
function misure(c: Character, copia?: string): Record<string, number> {
    const righe = getStrikeRows(c, { language: 'en' });
    const nomi = new Map(righe.map(r => [r.key, r.key === copia ? COPIA : righe.filter(x => x.id === r.id).length === 1 ? r.id : r.key]));
    return Object.fromEntries(Object.entries(misura(c)).map(([k, v]) => {
        const [chiave, nome] = [...nomi].find(([x]) => new RegExp('^[A-Za-z]+:' + x.replace(/[^\w-]/g, '\\$&') + '(:|$)').test(k)) ?? [];
        return [chiave ? k.replace(chiave, nome!) : k, v];
    }));
}

/**
 * I soli campi che si scrivono in due modi con lo stesso significato, e solo con quel valore: un pezzo (`quantity` assente o 1, l'apertura
 * lo scrive) e nessuna armatura (`equippedArmor` assente o vuoto, con bonus 0 e limite 99 come li lascia «Togli» o assenti).
 */
function senzaNeutri(c: Character): Character {
    const { equippedArmor, armorClass: { acBonus, dexCap, ...ca }, ...resto } = c;
    return { ...resto, ...equippedArmor && { equippedArmor },
        armorClass: { ...ca, ...(equippedArmor || acBonus) && { acBonus }, ...(equippedArmor || dexCap !== 99) && dexCap !== undefined && { dexCap } },
        equipment: (c.equipment ?? []).map(({ quantity, ...e }) => ({ ...e, ...quantity !== undefined && quantity !== 1 && { quantity } })) };
}

const dati = (c: Character) => senzaVolatili(senzaNeutri(c));

/** La scheda, con la copia sotto un nome fisso */
const scheda = (c: Character, copia: string) => JSON.parse(JSON.stringify(derivati(c)).replaceAll(copia, COPIA));
/** La prima parte del percorso di ogni differenza: breve e uguale per ogni PG */
const dove = (vie: string[]) => [...new Set(vie.map(v => v.split('.').filter(x => !/^\d+$/.test(x)).slice(0, 2).join('.')))].sort().join(',');

const COLPO = (k: string, id: string) => new RegExp('^[A-Za-z]+:' + id + '(:|$)').test(k);
/** Le misure che ogni Colpo ha. Ogni altra chiave del Colpo si giudica, si conta come mascherata o è un rilievo: mai saltata. */
const DEL_COLPO = (id: string) => ['attack:' + id, 'damage:' + id, 'dice:' + id, 'faces:' + id, ...[0, 1, 2].map(i => `map:${id}:${i}`)];

const aggraziata = (arma: Arma) => !arma.distanza && arma.tratti.some(t => t === 'agile' || t === 'finesse');
type StatoClasse = ReturnType<typeof caricaAtteso>['classi'][ClasseScelta]['levels'][number]['state'];
/** Il danno di precisione che la classe dà a ogni Colpo con quell'arma, come lo scrive la riga; quello che chiede una situazione non c'è */
export function precisioneDiClasse(stato: Pick<StatoClasse,
    | 'preciseStrike'
    | 'slingersPrecision'
>, arma: Arma): string | undefined {
    if (stato.preciseStrike && aggraziata(arma)) return '+' + stato.preciseStrike.strike;
    if (arma.tratti.includes('repeating')) return undefined;
    if (stato.slingersPrecision && arma.gruppo === 'firearm') return '+' + stato.slingersPrecision.firearm;
    if (stato.slingersPrecision && arma.gruppo === 'crossbow') return '+' + stato.slingersPrecision.crossbow;
}

/** Il grado che la classe dà a un gruppo d'armi, oltre a quello della categoria (Tiratore: armi da fuoco e balestre) */
export function gradoDiClasse(stato: Pick<StatoClasse, 'firearmsAndCrossbows'>, arma: Arma): number {
    const gradi = arma.gruppo === 'firearm' || arma.gruppo === 'crossbow' ? stato.firearmsAndCrossbows : undefined;
    return arma.categoria === 'simple' || arma.categoria === 'martial' || arma.categoria === 'advanced' ? gradi?.[arma.categoria] ?? 0 : 0;
}

/** I tratti che la riga del Colpo mostra, riportati allo slug dei dati («Thrown 10 ft.» → `thrown-10`) */
const tratti = (c: Character, id: string) => (getStrikeRows(c, { language: 'en' }).find(r => r.key === id)?.traits ?? [])
    .map(t => slugDelNome(t).replace(/^((?:thrown|volley|reach)-\d+)-(?:ft|feet)$/, '$1')).sort().join(' ');
/** PC, Reach. Anche senza il tratto la stampa indica una portata diversa da 5 piedi. */
export function trattiAttesi(arma: Arma, portata: number, parata: boolean, stirpe?: string, grazia = false) {
    const elenco = arma.tratti.map(t => t === 'reach' ? 'reach-' + (portata + 5) : t);
    // Deadly Grace (Rodomonte 16): «an agile or finesse melee weapon that doesn't have the deadly trait … gains the deadly d8 trait»
    if (grazia && aggraziata(arma) && arma.categoria !== 'unarmed' && !arma.tratti.some(t => t.startsWith('deadly-'))) elenco.push('deadly-d8');
    if (stirpe === 'sprite' && !elenco.includes('magical')) elenco.push('magical');
    if (!arma.distanza && portata !== 5 && !arma.tratti.includes('reach')) elenco.push('reach-' + portata);
    if (parata && ['spear', 'polearm'].includes(arma.gruppo ?? '') && !elenco.includes('parry')) elenco.push('parry');
    return elenco.sort().join(' ');
}
/** Come l'oracolo dice che una chiave non la conosce: nessun talento e nessun oggetto la spiega */
const FUORI = 'misura non calcolata dall’oracolo';
const segno = (n: number) => (n > 0 ? '+' : '') + n;

/**
 * L'oracolo sulle scelte di un caso, e quello che resta quando un talento maschera la misura.
 * Un talento con una concessione che la maschera non sa risolvere (Multitalented senza la scelta salvata: può dare qualunque Dedizione)
 * copre tutto con `*`, anche CA e attacchi. Lì il valore si ricalcola senza quel talento, salvo che le sue altre regole o il suo
 * testo nominino proprio quella misura (le abilità): se la concessione la cambiasse davvero sarebbe un rilievo da guardare.
 */
function oracolo(s: Scelte, l: number) {
    const calc = calcola(s, l);
    const opachi = Object.keys(calc.maschere).filter(t => calc.maschere[t].includes('*') && calc.perche[t]?.length && calc.perche[t].every(m => m.startsWith('GrantItem non risolto')));
    const togli = (via: (slug: string) => boolean) => calcola({ ...s, talenti: s.talenti.filter(t => !via(t.slug)) }, l);
    let leggero: Calcolo | undefined, nudo: Calcolo | undefined;
    const valore = (e: ReturnType<typeof esitoDi>) => e.tipo === 'giudicata' ? e.valore : undefined;
    /** L'esito senza le concessioni non risolte; `undefined` se non sono loro a mascherare, o se il talento nomina la misura */
    const senzaConcessioni = (k: string) => {
        if (!opachi.length || opachi.some(t => copre(calc.maschere[t].filter(x => x !== '*'), k))) return undefined;
        return esitoDi(leggero ??= togli(t => opachi.includes(t)), k);
    };
    const esito = (k: string) => esitoDi(calc, k);
    /** Un oggetto che il talento concede può cambiare la misura? Una concessione non risolta conta come no: vedi sopra */
    const daConcessione = (t: string, k: string) => !opachi.includes(t) && copre(calc.concesse[t] ?? ['*'], k);
    const senzaMascherati = () => nudo ??= calcola({ ...s, talenti: s.talenti.filter(t => !(t.slug in calc.maschere)),
        origine: s.origine && { ...s.origine, senzaMaschere: true } }, l);
    return {
        calc, esito,
        ricalcolato: (k: string) => { const e = esito(k).tipo === 'mascherata' ? senzaConcessioni(k) : undefined; return e && valore(e); },
        /** Senza nessuno dei talenti che mascherano qualcosa: per un grado è il minimo, perché un talento lo può solo alzare */
        senzaTalenti: (k: string) => valore(esitoDi(senzaMascherati(), k)),
        /** Il grado più alto che quei talenti possono dare alla categoria; `Infinity` se le regole o il testo non lo dicono */
        massimo(categoria: string, minimo: number) {
            const chi = Object.keys(calc.maschere).filter(t => copre(calc.maschere[t], 'proficiency:' + categoria));
            return Math.max(minimo, ...chi.map(t => {
                const g = grezzo('feats', t);
                // «You become trained in all martial weapons» (Weapon Proficiency), non «Your eidolon is trained in unarmed attacks»
                if (!g || /\byou(?:'re|’re| are| become| also become)\b[^.]*\b(?:trained|expert|master|legendary)\b[^.]*\b(?:weapons?|armor|unarmed|unarmored)\b/i.test(g.system.description?.value ?? '')) return Infinity;
                return Math.max(0, ...(g.system.rules ?? []).map(r => {
                    // Vale per ogni arma della categoria solo se la definizione è vera con la categoria e nient'altro. Se chiede anche un gruppo, un
                    // tratto o un'arma base (Gunslinger Dedication) la categoria non sale: l'effetto sulla singola arma è in `gradoDaRegola`.
                    if (r.key === 'MartialProficiency') return soddisfa(r.definition, new Set(['item:category:' + categoria]), {}) ? Infinity : 0;
                    if (r.key === 'GrantItem') return daConcessione(t, 'proficiency:' + categoria) ? Infinity : 0;
                    const via = r.key === 'ActiveEffectLike' ? /proficiencies\.(?:attacks|defenses)\.(.+?)(?:\.rank)?$/.exec(String(r.path ?? ''))?.[1] : undefined;
                    if (via === undefined || via !== categoria && !via.includes('{')) return 0;
                    return via === categoria && typeof r.value === 'number' ? r.value : Infinity;
                }));
            }));
        },
        /** Una chiave del Colpo che niente spiega: l'oracolo non la conosce, e nessun talento che la maschera può aggiungere danno */
        inspiegata(k: string) {
            const e = senzaConcessioni(k) ?? esito(k);
            if (e.tipo !== 'mascherata') return e.tipo !== 'giudicata' && e.motivo === FUORI;
            const nuda = esitoDi(senzaMascherati(), k);
            return nuda.tipo !== 'giudicata' && nuda.motivo === FUORI && !e.motivo.split(', ').some(t => aggiungeDanno(t, daConcessione(t, k)));
        },
    };
}
/** Il talento può aggiungere danno a un Colpo? Dalle regole grezze e dal testo: nel dubbio sì. `concessione`: può farlo un oggetto che concede */
function aggiungeDanno(slugTalento: string, concessione: boolean): boolean {
    const g = grezzo('feats', slugTalento);
    const innocue = ['ActiveEffectLike', 'ChoiceSet', 'RollOption', 'Note', 'MartialProficiency', ...(concessione ? [] : ['GrantItem'])];
    return !g || (g.system.rules ?? []).some(r => !innocue.includes(String(r.key)))
        || /damage|weapon specialization/i.test(g.system.description?.value ?? '');
}
type Oracolo = ReturnType<typeof oracolo>;

// ---------- Contratto ----------

/** `soli`: i livelli da provare, per i difetti sintetici. Il giro li prova tutti. */
export function equipaggiato(c: Costruito, soli?: readonly number[]): EsitoOggetti {
    const errori = new Set<string>();
    const provati = { armature: 0, armi: 0 };
    const conteggi: Conteggi = { 'altri casi': {}, 'senza oggetto': {}, 'grado da una regola del PG': {}, 'penalità corretta da una regola del PG': {},
        'misure giudicate': {}, 'misure mascherate': {}, 'misure ricalcolate': {}, 'confronti indipendenti': {}, 'senza tabella di classe': {} };
    const conta = (tipo: keyof Conteggi, voce: string) => { conteggi[tipo][voce] = (conteggi[tipo][voce] ?? 0) + 1; };
    const copione = c.passi.map(p => p.azione);
    const diClasse = copione.find(a => a.a === 'classe');
    if (diClasse?.a !== 'classe') throw new Error('Copione senza classe');
    const classe = diClasse.nome.toLowerCase() as ClasseScelta;
    const situazioni = caricaAtteso().classi[classe].situations;
    const nomePg = c.livelli[0].name;
    const p = pannelli();

    try {
        for (const [i, costruito] of c.livelli.entries()) {
            const l = i + 1;
            if (soli && !soli.includes(l)) continue;
            const base = salva(costruito);
            const primaMisure = misure(base);
            const primaScheda = derivati(base), primaDati = dati(base);
            const altro = 21 - l;
            const altrove = livello(base, altro);
            const pugno = { ...PUGNO, dado: faccePugno(copione.flatMap(a => a.a === 'retaggio' ? [a.nome] : [])[0]) };
            const scelte: Scelte = { ...scelteDa(classe, copione, base).scelte, colpi: { fist: pugno } };
            const senza = calcola(scelte, l);
            const origine = attesiDi(base, copione, true);
            const stirpe = copione.flatMap(a => a.a === 'stirpe' ? [slugDelNome(a.nome)] : [])[0];
            const portata = Number(stirpe && (grezzo('ancestries', stirpe)?.system.reach ?? 5));
            const parata = scelte.talenti.some(t => t.slug === 'warrior-of-legend-dedication' && t.livello <= l);
            const grazia = scelte.talenti.some(t => t.slug === 'deadly-grace' && t.livello <= l);
            const statoClasse = caricaAtteso().classi[classe].levels[i].state;
            const mostrato = (categoria: string) => {
                const g = primaMisure['proficiency:' + categoria];
                if (g === undefined) throw new Error('Grado non mostrato per ' + categoria);
                return g;
            };

            const gradoAbilita = (nome: string) => GRADI.indexOf(base.skills.find(x => slugDelNome(x.name) === nome)?.proficiency ?? 'untrained');

            /** Un caso: `nota` registra la voce e scrive il dettaglio la prima volta che la incontra */
            const caso = (chiave: 'armature' | 'armi', prefisso: string) => {
                const nota = (cosa: string, atteso?: unknown, trovato?: unknown) => {
                    const voce = [chiave, prefisso, cosa].join(' ');
                    if (!errori.has(voce)) console.warn('K7', nomePg, 'L' + l, voce, atteso === undefined ? '' : `atteso ${atteso}, trovato ${trovato}`);
                    errori.add(voce);
                };
                const attesi = new Map<string, unknown>();
                const uguale = (cosa: string, atteso: unknown, trovato: unknown) => {
                    attesi.set(cosa, atteso);
                    if (atteso !== trovato) nota(cosa, atteso, trovato);
                };
                return {
                    nota, uguale,
                    /** Come `uguale`, con lo scarto nella voce: un'eccezione copre quello scarto e non un altro */
                    scarto(cosa: string, atteso: number, trovato: number, dettaglio: string) {
                        attesi.set(cosa, atteso);
                        if (atteso !== trovato) nota(cosa + ' ' + segno(trovato - atteso), dettaglio + ' ' + atteso, trovato);
                    },
                    /** Contro l'oracolo, se giudica la misura. Lo stesso atteso già confrontato col grado mostrato è lo stesso rilievo. */
                    giudica(cosa: string, o: Oracolo, k: string, trovato: number | undefined, conteggio = cosa) {
                        const e = o.esito(k);
                        conta(e.tipo === 'giudicata' ? 'misure giudicate' : 'misure mascherate',
                            chiave + ' ' + conteggio + (e.tipo !== 'giudicata' && conteggio !== 'abilità' ? ` (${e.motivo})` : ''));
                        const valore = e.tipo === 'giudicata' ? e.valore : o.ricalcolato(k);
                        if (e.tipo !== 'giudicata' && valore !== undefined) conta('misure ricalcolate', chiave + ' ' + conteggio);
                        if (valore !== undefined && attesi.get(cosa) !== valore) uguale(cosa + ' (oracolo)', valore, trovato ?? 0);
                    },
                    /** Il grado mostrato contro l'oracolo. Dove è mascherato, fra il minimo e il massimo che i talenti possono dare. */
                    grado(o: Oracolo, categoria: string, trovato: number) {
                        const k = 'proficiency:' + categoria;
                        this.giudica('grado', o, k, trovato);
                        if (o.esito(k).tipo === 'giudicata' || o.ricalcolato(k) !== undefined) return;
                        const nudo = o.senzaTalenti(k);
                        const minimo = nudo !== undefined && categoria === 'unarmored'
                            && scelte.talenti.some(t => t.slug === 'animal-skin' && t.livello <= l) ? Math.max(nudo, 2) : nudo;
                        if (minimo === undefined) { if (!conOracolo(classe)) this.senzaTabella('grado'); return; }
                        const massimo = o.massimo(categoria, minimo);
                        conta('confronti indipendenti', chiave + ' grado' + (massimo === minimo ? '' : massimo === Infinity ? ' (solo il minimo)' : ' (fra minimo e massimo)'));
                        if (trovato < minimo) nota('grado sotto il minimo', minimo, trovato);
                        if (trovato > massimo) nota('grado sopra il massimo', massimo, trovato);
                    },
                    /** Un confronto che non passa dall'oracolo: dal JSON dell'oggetto e dal manuale */
                    indipendente(cosa: string) { conta('confronti indipendenti', chiave + ' ' + cosa); },
                    /** Una misura che chiede la tabella della classe, e l'oracolo non l'ha: nessun confronto, e si vede nei conteggi */
                    senzaTabella(cosa: string) { conta('senza tabella di classe', chiave + ' ' + cosa); },
                };
            };
            type Caso = ReturnType<typeof caso>;

            /** Tolto l'oggetto, scheda e salvataggio sono quelli di prima */
            const comePrima = (k: Caso, dopo: Character) => {
                const vie = differenze(primaDati, dati(dopo));
                if (vie.length) k.nota('tolto, dati ' + dove(vie), vie.join(' '), '');
                const schede = differenze(primaScheda, derivati(dopo));
                if (schede.length) k.nota('tolto, scheda ' + dove(schede), schede.join(' '), '');
            };
            /** Il cambio di livello, in su nella prima metà e in giù nella seconda, e la riapertura */
            const stabile = (k: Caso, pg: Character, copia: string, tipo: TipoOggetto, nome: string) => {
                const prima = livello(pg, altro), dopo = equipaggia(altrove, tipo, nome);
                const copiaDopo = itemKey(nuova(altrove, dopo)[0]);
                const vie = [...differenze(dati(dopo), dati(prima)), ...differenze(scheda(dopo, copiaDopo), scheda(prima, copia))];
                if (vie.length) k.nota('ordine col livello ' + dove(vie), vie.join(' '), '');
                const riaperto = apri(pg);
                const aperte = [...differenze(perApertura(senzaNeutri(pg), slug), perApertura(senzaNeutri(riaperto), slug)), ...differenze(derivati(pg), derivati(riaperto))];
                if (aperte.length) k.nota('riapertura ' + dove(aperte), aperte.join(' '), '');
            };
            /** Le misure che l'oggetto non tocca restano quelle di prima */
            const intatte = (k: Caso, dopo: Record<string, number>, toccate: (chiave: string) => boolean) => {
                for (const x of new Set([...Object.keys(primaMisure), ...Object.keys(dopo)])) {
                    if (!toccate(x)) k.uguale('cambia ' + x, primaMisure[x], dopo[x]);
                }
            };

            const indossate: { prefisso: string; scelta: Candidato; armatura: Armatura; pg: Character; svestito: Character; m: Record<string, number> }[] = [];
            const ca = (categoria: string, limite: number, bonus: number) => 10 + Math.min(senza.mod.dex, limite) + bonus + bonusCompetenza(mostrato(categoria) as Grado, l);
            caso('armature', 'nessuna').uguale('CA', ca('unarmored', Infinity, 0), primaMisure.ac);
            for (const categoria of ARMATURE) {
                const scelta = oggettoDi(nomePg, 'armatura', categoria, l);
                if (!scelta) { conta('senza oggetto', categoria); continue; }
                const armatura = armaturaDaiDati(scelta.file);
                const k = caso('armature', categoria + ' ' + scelta.file);
                const pg = equipaggia(base, 'armatura', scelta.nome);
                const [voce, ...altre] = nuova(base, pg);
                if (!voce || altre.length || voce.id !== scelta.id || pg.equippedArmor !== scelta.id) { k.nota('non indossata'); continue; }
                const m = misure(pg);
                const o = oracolo({ ...scelte, armatura }, l);

                // Il grado: la riga delle competenze resta la stessa, e l'armatura indossata usa quella
                k.uguale('grado mostrato', mostrato(categoria), m['proficiency:' + categoria]);
                k.uguale('grado dell’armatura indossata', GRADI[mostrato(categoria)], pg.armorClass.proficiency);
                k.grado(o, categoria, m['proficiency:' + categoria]);
                // La CA per intero (PC p. 402): quella senza armatura si confronta una volta per livello, qui sopra
                k.uguale('CA', ca(categoria, armatura.limiteDes, armatura.bonus), m.ac);
                k.indipendente('CA');
                k.giudica('CA', o, 'ac', m.ac);
                // Le penalità, con i modificatori dell'oracolo: non dipendono dalla maschera
                const forza = senza.mod.str;
                const passo = penalitaVelocita(armatura, forza);
                if (forzaRaggiunta(armatura, forza)) conta('altri casi', 'Forza raggiunta ' + categoria);
                // Ogni Velocità, quella a terra per ultima perché è quella che l'oracolo giudica. Una sola voce per lo stesso scarto.
                const tipi = new Set([...Object.keys(base.speed), ...Object.keys(pg.speed)] as (keyof typeof base.speed)[]);
                for (const x of [...tipi].sort((a, b) => Number(a === 'land') - Number(b === 'land'))) {
                    const v = base.speed[x] ?? 0;
                    k.scarto('Velocità', passo && v ? Math.max(5, v + passo) : v, pg.speed[x] ?? 0, x);
                    if (x !== 'land') conta('altri casi', 'Velocità ' + x);
                }
                k.indipendente('Velocità');
                k.giudica('Velocità', o, 'speed', m.speed);
                k.uguale('iniziativa', primaMisure.initiative + penalitaIniziativa(armatura, forza), m.initiative);
                for (const x of Object.keys(primaMisure).filter(n => n.startsWith('skill:'))) {
                    const p = penalitaCorretta({ ...scelte, livello: l }, armatura, x.slice(6), forza, mostrato(categoria) > 0, gradoAbilita);
                    if (p !== penalitaProva(armatura, x.slice(6), forza)) conta('penalità corretta da una regola del PG', x.slice(6));
                    k.uguale('abilità ' + x.slice(6), primaMisure[x] + p, m[x]);
                    k.indipendente('abilità');
                    k.giudica('abilità ' + x.slice(6), o, x, m[x], 'abilità');
                }
                const resistenza = specializzazioneArmatura(armatura, l, situazioni);
                if (resistenza) {
                    const { chiave, valore } = resistenza;
                    k.uguale(chiave, Math.max(primaMisure[chiave] ?? 0, valore), m[chiave]);
                    k.indipendente('specializzazione');
                }
                // Guardian's Armor: con un'armatura media o pesante, resistenza ai danni fisici; Unyielding Force porta la base da 1 a 6
                const fisica = statoClasse.guardianArmor && ['medium', 'heavy'].includes(categoria)
                    ? statoClasse.guardianArmor.physical + (scelte.talenti.some(t => t.slug === 'unyielding-force' && t.livello <= l) ? 5 : 0) : 0;
                if (fisica) {
                    k.uguale('resistance:physical', Math.max(primaMisure['resistance:physical'] ?? 0, fisica), m['resistance:physical']);
                    k.indipendente('armatura del Guardiano');
                }
                intatte(k, m, x => ['ac', 'speed', 'initiative'].includes(x) || x.startsWith('skill:') || x === resistenza?.chiave
                    || !!fisica && x === 'resistance:physical');

                stabile(k, pg, itemKey(voce), 'armatura', scelta.nome);
                const svestito = svesti(p, pg);
                if (svestito.equippedArmor || !svestito.equipment.some(e => itemKey(e) === itemKey(voce))) { k.nota('non tolta'); continue; }
                const senzaArmatura = misure(svestito);
                for (const x of new Set([...Object.keys(primaMisure), ...Object.keys(senzaArmatura)])) k.uguale('tolta, resta ' + x, primaMisure[x], senzaArmatura[x]);
                comePrima(k, elimina(p, svestito, scelta));
                indossate.push({ prefisso: categoria + ' ' + scelta.file, scelta, armatura, pg, svestito, m });
                provati.armature++;
            }

            // Lo scambio: indossata sopra quella della categoria precedente, o dopo averla tolta, è la stessa scheda. L'inventario è lo
            // stesso nei due casi, quindi l'Ingombro della vecchia non conta. La CA salvata è quella di chi non ne aveva nessuna.
            for (const [j, { prefisso, scelta, pg }] of indossate.entries()) {
                const vecchia = indossate.at(j - 1)!;
                const [sopra, dopo] = [vecchia.pg, vecchia.svestito].map(x => {
                    const nuovo = equipaggia(x, 'armatura', scelta.nome);
                    const voce = nuova(vecchia.pg, nuovo)[0];
                    return voce ? { dati: dati(nuovo), scheda: scheda(nuovo, itemKey(voce)), ac: nuovo.armorClass } : undefined;
                });
                const k = caso('armature', prefisso);
                if (!sopra || !dopo) { k.nota('scambio non riuscito'); continue; }
                const vie = [...differenze(dopo.dati, sopra.dati), ...differenze(dopo.scheda, sopra.scheda), ...differenze(pg.armorClass, sopra.ac).map(v => 'CA.' + v)];
                if (vie.length) k.nota('scambio ' + dove(vie), vie.join(' '), '');
                conta('altri casi', 'scambio');
            }

            /** Il Colpo `id` contro il grado, contro il JSON grezzo e contro l'oracolo */
            const colpo = (k: Caso, arma: Arma, id: string, m: Record<string, number>, s: Scelte) => {
                const o = oracolo(s, l);
                const categoria = mostrato(arma.categoria), regola = gradoDaRegola(scelte, arma, mostrato);
                if (regola > categoria) conta('grado da una regola del PG', arma.nome);
                k.grado(o, arma.categoria, categoria);
                const grado = Math.max(categoria, regola, gradoDiClasse(statoClasse, arma)) as Grado;
                const mod = Math.max(...opzioniAttacco(arma).map(x => o.calc.mod[x]));
                // Martial Experience (Elfo): «When wielding a weapon you aren't proficient with, treat your level as your proficiency bonus»
                const inesperto = origine?.nonAddestrate.bonus ?? 0;
                const ignoto = gradoIgnoto(scelte, arma);
                if (!ignoto) k.uguale('attack', mod + (grado ? bonusCompetenza(grado, l) : inesperto) + bonusAttacco(s.talenti, l), m['attack:' + id]);
                else k.senzaTabella('attack');
                // Dadi, facce, penalità da attacco multiplo e tipo vengono dal JSON dell'arma: valgono anche dove l'oracolo maschera
                k.uguale('dice', arma.dado ? 1 : 0, m['dice:' + id] ?? 0);
                const semplicita = s.talenti.some(t => t.slug === 'deadly-simplicity' && t.livello <= l);
                k.uguale('faces', facceConPresa(arma, semplicita, predilette(s)), m['faces:' + id] ?? 0);
                const passo = passoMAP(arma.tratti.includes('agile'), s.talenti, l);
                for (const n of [0, 1, 2]) k.uguale('map ' + n, 0 - n * passo, m[`map:${id}:${n}`]);
                for (const x of [...(ignoto ? [] : ['attack']), 'dice', 'faces', 'map', 'map', 'map']) k.indipendente(x);
                const delColpo = Object.keys(m).filter(x => COLPO(x, id));
                const tipo = `tipo:${id}:`;
                k.uguale('tipo', arma.tipoDanno, delColpo.filter(x => x.startsWith(tipo)).map(x => x.slice(tipo.length)).join(' '));
                // Il danno: dove un talento non modellato lo maschera, l'oracolo lo calcola senza quel talento. Se un talento lo cambiasse
                // davvero sarebbe un rilievo da guardare, non un caso taciuto.
                const giudicato = o.esito('damage:' + id);
                let danno = giudicato.tipo === 'giudicata' ? giudicato.valore : o.ricalcolato('damage:' + id);
                if (danno === undefined) {
                    // Quel talento può dare anche il grado, che conta per la specializzazione: l'arma vale come una categoria che ha lo stesso
                    // grado senza di lui, la sua se possibile. Addestrato e non addestrato qui sono pari: la specializzazione parte da esperto.
                    const pari = [arma.categoria, ...ARMI].find(x => Math.max(1, o.senzaTalenti('proficiency:' + x) ?? -1) === Math.max(1, grado));
                    if (pari) danno = oracolo({ ...s, colpi: { ...s.colpi, [id]: { ...arma, categoria: pari } } }, l).senzaTalenti('damage:' + id);
                    if (danno !== undefined) {
                        k.indipendente('damage');
                        k.uguale('damage', danno, m['damage:' + id]);
                    } else if (!conOracolo(classe)) k.senzaTabella('damage');
                }
                for (const x of DEL_COLPO(id)) k.giudica(x.replace(':' + id, '').replace(':', ' '), o, x, m[x], x.split(':')[0]);
                const precisione = precisioneDiClasse(statoClasse, arma);
                const termine = (x: string) => x.startsWith(`componente:${id}:`) ? /:([+-]\d+(?:d\d+)?)precision$/.exec(x)?.[1] : undefined;
                if (precisione) {
                    k.uguale('precisione di classe', precisione, delColpo.flatMap(x => termine(x) ?? []).join(' '));
                    k.indipendente('precisione di classe');
                }
                for (const x of delColpo.filter(n => !n.startsWith(tipo) && !DEL_COLPO(id).includes(n) && !(precisione && termine(n)))) {
                    const cosa = x.replace(':' + id, '');
                    // Una base fissa (cerbottana): il danno prima del minimo di 1 è quello dell'oracolo, che non scende sotto la base
                    if (cosa === 'primaDelMinimo' && danno === undefined && !conOracolo(classe)) k.senzaTabella(cosa);
                    else if (cosa === 'primaDelMinimo' && o.esito(x).tipo !== 'giudicata' && danno !== undefined) k.uguale(cosa, danno, m[x]);
                    else if (o.inspiegata(x)) k.nota('in più ' + cosa, 0, m[x]);
                    else k.giudica(cosa, o, x, m[x]);
                }
            };
            for (const categoria of ARMI) {
                if (categoria === 'unarmed') {
                    // Il pugno c'è sempre, anche quando la categoria non ha un oggetto da impugnare. L'Animale Risvegliato non lo ha:
                    // «a special unarmed attack instead of the fist»; gli attacchi naturali li giudica lo strato dell'origine
                    const k = caso('armi', 'pugno');
                    if (origine && !origine.pugno) {
                        conta('senza oggetto', 'pugno');
                        if (primaMisure['attack:fist'] !== undefined) k.nota('Colpo in più');
                    } else if (primaMisure['attack:fist'] === undefined) k.nota('Colpo assente');
                    else { colpo(k, pugno, 'fist', primaMisure, scelte); provati.armi++; }
                }
                const scelta = oggettoDi(nomePg, 'arma', categoria, l);
                if (!scelta) { conta('senza oggetto', categoria); continue; }
                const daRegola = aTurno(candidati('arma', categoria).filter(x => gradoDaRegola(scelte, armaDaiDati(x.file), mostrato) > mostrato(categoria)), nomePg, l);
                for (const x of new Set([scelta, ...daRegola ? [daRegola] : []])) {
                    const k = caso('armi', categoria + ' ' + x.file);
                    const pg = equipaggia(base, 'arma', x.nome);
                    const [voce, ...altre] = nuova(base, pg);
                    const id = voce && itemKey(voce);
                    if (!voce || altre.length || voce.id !== x.id || getStrikeRows(pg, { language: 'en' }).filter(r => r.key === id).length !== 1) {
                        k.nota('Colpo assente');
                        continue;
                    }
                    const arma = armaDaiDati(x.file, { dueMani: voce.wielded?.hands === 2 });
                    const m = misure(pg, id);
                    k.uguale('grado mostrato', mostrato(categoria), m['proficiency:' + categoria]);
                    colpo(k, arma, COPIA, m, { ...scelte, colpi: { ...scelte.colpi, [COPIA]: arma } });
                    k.uguale('tratti', trattiAttesi(arma, portata, parata && !pg.equippedShield, stirpe, grazia), tratti(pg, id));
                    intatte(k, m, n => COLPO(n, COPIA));
                    stabile(k, pg, id, 'arma', x.nome);
                    comePrima(k, salva({ ...pg, equipment: removeWeaponCopy(pg.equipment, id) }));
                    provati.armi++;
                }
            }

            // Armatura e arma insieme, e la presa: un'arma con il tratto two-hand per livello, addosso a una delle armature già provate,
            // impugnata prima nei livelli pari e dopo nei dispari. Il Colpo è quello dell'arma da sola, il resto è quello dell'armatura da sola.
            const arma2 = aTurno(ARMI.flatMap(x => candidati('arma', x)).filter(x => dadoDueMani(armaDaiDati(x.file))), nomePg, l);
            const addosso = indossate[i % indossate.length];
            if (arma2 && addosso) {
                const { scelta, armatura } = addosso;
                const insieme = l % 2 ? equipaggia(addosso.pg, 'arma', arma2.nome) : equipaggia(equipaggia(base, 'arma', arma2.nome), 'armatura', scelta.nome);
                const voceArma = nuova(base, insieme).find(e => e.id === arma2.id);
                if (!voceArma || insieme.equippedArmor !== scelta.id) { caso('armi', 'insieme ' + arma2.file).nota('non equipaggiate'); continue; }
                const id = itemKey(voceArma);
                const impugnata = (cosa: 'insieme' | 'presa', pg: Character, mani: number | undefined) => {
                    const k = caso('armi', cosa + ' ' + arma2.file);
                    k.uguale('mani', mani, pg.equipment.find(e => itemKey(e) === id)?.wielded?.hands);
                    const arma = armaDaiDati(arma2.file, { dueMani: mani === 2 });
                    const m = misure(pg, id);
                    colpo(k, arma, COPIA, m, { ...scelte, armatura, colpi: { ...scelte.colpi, [COPIA]: arma } });
                    k.uguale('tratti', trattiAttesi(arma, portata, parata && !pg.equippedShield && armatura.categoria !== 'heavy', stirpe, grazia), tratti(pg, id));
                    for (const x of new Set([...Object.keys(addosso.m), ...Object.keys(m)])) if (!COLPO(x, COPIA)) k.uguale('cambia ' + x, addosso.m[x], m[x]);
                    conta('altri casi', cosa);
                    return k;
                };
                const mani = voceArma.wielded?.hands;
                impugnata('insieme', insieme, mani);
                const cambia = (pg: Character) => salva({ ...pg, equipment: toggleWeaponGrip(pg.equipment, id) });
                const altra = cambia(insieme);
                const k = impugnata('presa', altra, mani === 2 ? 1 : 2);
                const vie = differenze(dati(insieme), dati(cambia(altra)));
                if (vie.length) k.nota('rimessa, dati ' + dove(vie), vie.join(' '), '');
            }
        }
    } finally {
        p.chiudi();
    }
    return { errori: [...errori].sort(), provati, conteggi };
}
