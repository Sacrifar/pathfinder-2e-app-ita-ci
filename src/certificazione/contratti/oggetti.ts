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
import { removeWeaponCopy } from '../../utils/weaponInventory';
import { confronta, impronta } from '../banco/seme';
import { scelteDa } from '../confronto/adattatore';
import { slug as slugDelNome } from '../oracolo/abilita';
import { bonusCompetenza, calcola, esitoDi, PUGNO, type Calcolo } from '../oracolo/calcola';
import { grezzo } from '../oracolo/datiGrezzi';
import { opzioniArma } from '../oracolo/maschera';
import { armaDaiDati, armaturaDaiDati, penalitaIniziativa, penalitaProva, penalitaVelocita } from '../oracolo/oggetti';
import { opzioniAttacco } from '../oracolo/profili';
import type { Arma, Armatura, Classe, Grado, Scelte } from '../oracolo/tipi';
import { misura } from '../strati/numeri';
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

/** Quanto è stato provato, e quanto no: le categorie senza oggetti, le misure che l'oracolo non giudica */
export type Conteggi = Record<'senza oggetto' | 'grado da una regola del PG' | 'penalità corretta da una regola del PG'
    | 'misure giudicate' | 'misure mascherate', Record<string, number>>;
export interface EsitoOggetti extends EsitoContratto { provati: { armature: number; armi: number }; conteggi: Conteggi }

// ---------- Oggetti ----------

export interface Candidato { nome: string; id: string; file: string }

/** I candidati di una categoria. Il file del JSON si riconosce dal nome e si conferma con l'`_id`. */
export function candidati(tipo: TipoOggetto, categoria: Categoria): Candidato[] {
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
/** Le misure di un Colpo che l'oracolo calcola una per una */
const DEL_COLPO = (id: string) => ['attack:' + id, 'damage:' + id, 'dice:' + id, 'faces:' + id, ...[0, 1, 2].map(i => `map:${id}:${i}`)];

// ---------- Contratto ----------

/** `soli`: i livelli da provare, per i difetti sintetici. Il giro li prova tutti. */
export function equipaggiato(c: Costruito, soli?: readonly number[]): EsitoOggetti {
    const errori = new Set<string>();
    const provati = { armature: 0, armi: 0 };
    const conteggi: Conteggi = { 'senza oggetto': {}, 'grado da una regola del PG': {}, 'penalità corretta da una regola del PG': {},
        'misure giudicate': {}, 'misure mascherate': {} };
    const conta = (tipo: keyof Conteggi, voce: string) => { conteggi[tipo][voce] = (conteggi[tipo][voce] ?? 0) + 1; };
    const copione = c.passi.map(p => p.azione);
    const diClasse = copione.find(a => a.a === 'classe');
    if (diClasse?.a !== 'classe') throw new Error('Copione senza classe');
    const classe = diClasse.nome.toLowerCase() as Classe;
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
            const scelte: Scelte = { ...scelteDa(classe, copione, base).scelte, colpi: { fist: PUGNO } };
            const senza = calcola(scelte, l);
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
                    /** Contro l'oracolo, se giudica la misura. Lo stesso atteso già confrontato col grado mostrato è lo stesso rilievo. */
                    giudica(cosa: string, calc: Calcolo, k: string, trovato: number | undefined, conteggio = cosa) {
                        const e = esitoDi(calc, k);
                        conta(e.tipo === 'giudicata' ? 'misure giudicate' : 'misure mascherate', chiave + ' ' + conteggio);
                        if (e.tipo === 'giudicata' && attesi.get(cosa) !== e.valore) uguale(cosa + ' (oracolo)', e.valore, trovato ?? 0);
                    },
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

            for (const categoria of ARMATURE) {
                const elenco = candidati('armatura', categoria);
                if (!elenco.length) { conta('senza oggetto', categoria); continue; }
                const scelta = elenco[(impronta(nomePg + categoria) + i) % elenco.length];
                const armatura = armaturaDaiDati(scelta.file);
                const k = caso('armature', categoria + ' ' + scelta.file);
                const pg = equipaggia(base, 'armatura', scelta.nome);
                const [voce, ...altre] = nuova(base, pg);
                if (!voce || altre.length || voce.id !== scelta.id || pg.equippedArmor !== scelta.id) { k.nota('non indossata'); continue; }
                const m = misure(pg);
                const calc = calcola({ ...scelte, armatura }, l);

                // Il grado: la riga delle competenze resta la stessa, e l'armatura indossata usa quella
                k.uguale('grado mostrato', mostrato(categoria), m['proficiency:' + categoria]);
                k.uguale('grado dell’armatura indossata', GRADI[mostrato(categoria)], pg.armorClass.proficiency);
                k.giudica('grado', calc, 'proficiency:' + categoria, m['proficiency:' + categoria]);
                // La CA: rispetto a quella senza armatura cambiano solo competenza, Destrezza e bonus d'oggetto
                const des = Math.min(senza.mod.dex, armatura.limiteDes) - senza.mod.dex;
                const competenza = (x: string) => bonusCompetenza(mostrato(x) as Grado, l);
                k.uguale('CA', primaMisure.ac + des + armatura.bonus + competenza(categoria) - competenza('unarmored'), m.ac);
                k.giudica('CA', calc, 'ac', m.ac);
                // Le penalità, con i modificatori dell'oracolo: non dipendono dalla maschera
                const forza = senza.mod.str;
                const passo = penalitaVelocita(armatura, forza);
                k.uguale('Velocità', passo ? Math.max(5, primaMisure.speed + passo) : primaMisure.speed, m.speed);
                k.giudica('Velocità', calc, 'speed', m.speed);
                k.uguale('iniziativa', primaMisure.initiative + penalitaIniziativa(armatura, forza), m.initiative);
                for (const x of Object.keys(primaMisure).filter(n => n.startsWith('skill:'))) {
                    const p = penalitaCorretta({ ...scelte, livello: l }, armatura, x.slice(6), forza, mostrato(categoria) > 0, gradoAbilita);
                    if (p !== penalitaProva(armatura, x.slice(6), forza)) conta('penalità corretta da una regola del PG', x.slice(6));
                    k.uguale('abilità ' + x.slice(6), primaMisure[x] + p, m[x]);
                    k.giudica('abilità ' + x.slice(6), calc, x, m[x], 'abilità');
                }
                intatte(k, m, x => ['ac', 'speed', 'initiative'].includes(x) || x.startsWith('skill:'));

                stabile(k, pg, itemKey(voce), 'armatura', scelta.nome);
                const svestito = svesti(p, pg);
                if (svestito.equippedArmor || !svestito.equipment.some(e => itemKey(e) === itemKey(voce))) { k.nota('non tolta'); continue; }
                const senzaArmatura = misure(svestito);
                for (const x of new Set([...Object.keys(primaMisure), ...Object.keys(senzaArmatura)])) k.uguale('tolta, resta ' + x, primaMisure[x], senzaArmatura[x]);
                comePrima(k, elimina(p, svestito, scelta));
                provati.armature++;
            }

            /** Il Colpo `id` contro il grado e contro l'oracolo */
            const colpo = (k: Caso, arma: Arma, id: string, m: Record<string, number>, calc: Calcolo) => {
                const categoria = mostrato(arma.categoria), regola = gradoDaRegola(scelte, arma, mostrato);
                if (regola > categoria) conta('grado da una regola del PG', arma.nome);
                const grado = Math.max(categoria, regola) as Grado;
                const mod = Math.max(...opzioniAttacco(arma).map(x => calc.mod[x]));
                k.uguale('attack', mod + bonusCompetenza(grado, l), m['attack:' + id]);
                for (const x of DEL_COLPO(id)) k.giudica(x.split(':')[0], calc, x, m[x]);
            };
            for (const categoria of ARMI) {
                if (categoria === 'unarmed') {
                    // Il pugno c'è sempre, anche quando la categoria non ha un oggetto da impugnare
                    const k = caso('armi', 'pugno');
                    if (primaMisure['attack:fist'] === undefined) k.nota('Colpo assente');
                    else { colpo(k, PUGNO, 'fist', primaMisure, senza); provati.armi++; }
                }
                const elenco = candidati('arma', categoria);
                if (!elenco.length) { conta('senza oggetto', categoria); continue; }
                const scelta = elenco[(impronta(nomePg + categoria) + i) % elenco.length];
                const conRegola = elenco.filter(x => gradoDaRegola(scelte, armaDaiDati(x.file), mostrato) > mostrato(categoria));
                const daRegola = conRegola[(impronta(nomePg) + i) % conRegola.length];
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
                    colpo(k, arma, COPIA, m, calcola({ ...scelte, colpi: { ...scelte.colpi, [COPIA]: arma } }, l));
                    intatte(k, m, n => COLPO(n, COPIA));
                    stabile(k, pg, id, 'arma', x.nome);
                    comePrima(k, salva({ ...pg, equipment: removeWeaponCopy(pg.equipment, id) }));
                    provati.armi++;
                }
            }
        }
    } finally {
        p.chiudi();
    }
    return { errori: [...errori].sort(), provati, conteggi };
}
