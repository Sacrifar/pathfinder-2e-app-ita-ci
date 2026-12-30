/**
 * Contratto K6 «offerta per posto» (docs/certificazione/contratti.md §3): ciò che un posto offre dipende dal livello del posto, mai da
 * quello a cui si trova la scheda. Mai cancellare né nascondere per livello (docs/MAPPA-APP.md §2.9, invariante del builder).
 *
 * L'atteso è la stessa offerta letta con la scheda al livello del posto: cambia solo `level`. Il livello del posto viene dall'azione del
 * copione o dalla voce di `character.feats`; il limite delle sottocaselle dalla description del talento e dal livello scritto nei dati.
 * A 20 le due letture sarebbero la stessa: lì vale solo il limite, e il posto non entra nel conto.
 */
import { ancestries, classes, getFeatById, getFeats, getHeritagesForAncestry, getVersatileHeritages, skills } from '../../data';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import type { LoadedFeat } from '../../data/pf2e-loader';
import type { AbilityName, Character, CharacterFeat } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import { applyAncestrySelection, applyClassSelection, applyClassSpecializationSelection } from '../../utils/characterSelections';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { pickFeat, selectHeritage } from '../../utils/featActions';
import { parseFeatChoices, parseGrantedItems } from '../../utils/featChoiceParsing';
import { checkSlotFeatPrerequisites, featLevelFor, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { findOpenSlotFeatIndex } from '../../utils/featSelection';
import { foundrySlug } from '../../utils/foundrySlug';
import { getHeritageFeatChoices, getHeritageFeatOptions, getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import { isCustomId } from '../../utils/customPack';
import { resolveGrantedFeat } from '../../utils/originGrants';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import type { TipoPosto } from '../banco/piano';
import { livello, slug } from '../strati/proprieta';
import { enLabels, type Costruito } from '../strati/scelte';
import { catena } from './rimozione';
import type { EsitoContratto } from './stato';

type Segnala = (voce: string, dettaglio: string) => void;
/** Una voce per causa. Il dettaglio della prima occorrenza va nel registro del giro, per le prime 30: un elenco sbagliato ne dà migliaia. */
function raccolta(pg: string) {
    const errori = new Set<string>();
    const segnala: Segnala = (voce, dettaglio) => {
        if (!errori.has(voce) && errori.size < 30) console.warn('K6', pg, voce, '·', dettaglio);
        errori.add(voce);
    };
    return { errori, segnala };
}

/** L'elenco del selettore con il verdetto di ogni voce, come lo compone FeatBrowser. */
function offerta(c: Character, tipo: TipoPosto | undefined, l: number) {
    const allowedFeatIds = tipo ? undefined : getHeritageFeatOptions(getHeritageFeatChoices(c.heritageId!)[0], c).map(f => f.id);
    const elenco = getSlotFeats(getFeats(), {
        character: c, level: l, category: tipo ?? 'all', slotCategory: tipo, allowedFeatIds,
        ancestryId: tipo === 'ancestry' ? c.ancestryId : undefined,
        heritageId: tipo === 'ancestry' ? c.heritageId : undefined,
        classId: tipo === 'class' ? c.classId : undefined,
    });
    const ownedFeatIds = getOwnedFeatIds(c);
    const alPosto = getPrerequisiteCharacter(c, l, allowedFeatIds, tipo && findOpenSlotFeatIndex(c, tipo, l, 0))!;
    return new Map(elenco.map(f => {
        const esito = checkSlotFeatPrerequisites(f, c, alPosto);
        return [f.id, {
            voce: JSON.stringify([f.level, f.category, [...f.traits].sort()]),
            verdetto: JSON.stringify([esito.met, esito.reasons, esito.warnings ?? []]),
            selezionabile: isSlotFeatSelectable(f, { ownedFeatIds, aboveSlotLevel: featLevelFor(c, f) > l, prerequisitesMet: esito.met }),
        }];
    }));
}

/** Il talento indicato da un'opzione: per slug, oppure per uuid del compendio. */
const talentoDi = (valore: string) => valore.startsWith('Compendium.') ? resolveGrantedFeat(valore) : getFeatById(valore);
const daCompendio = (valori: string[]) => valori.length > 0 && valori.every(v => v.startsWith('Compendium.') && !!resolveGrantedFeat(v));
/** `condizione`: il `predicate` della ChoiceSet. Senza, la casella c'è sempre. */
interface CasellaDeiDati { flag: string; dal: number; condizione?: unknown }
/**
 * Le ChoiceSet dei dati che fanno scegliere un talento, lette dalle regole grezze e non dall'analisi dell'app. Senza `flag` vale il nome
 * del talento in camelCase, come in Foundry.
 */
function casellePerRegola(f: LoadedFeat): CasellaDeiDati[] {
    return ((f.rules ?? []) as Array<{ key?: string; flag?: string; predicate?: unknown; choices?: unknown }>).filter(r => {
        if (r.key !== 'ChoiceSet' || !r.choices) return false;
        if (Array.isArray(r.choices)) return daCompendio(r.choices.map(x => String((x as { value?: unknown }).value ?? '')));
        const { itemType, filter } = r.choices as { itemType?: string; filter?: unknown };
        return itemType === 'feat' || (itemType === undefined && /item:type:feat|item:category:(class|ancestry|general|skill)"/.test(JSON.stringify(filter ?? '')));
    }).map(r => ({ flag: r.flag ?? foundrySlug(f.name).replace(/-(\w)/g, (_, x: string) => x.toUpperCase()), dal: 0, condizione: r.predicate }));
}
const attese = new Map<string, CasellaDeiDati[]>();
/**
 * Le caselle di talento che `f` deve mostrare: quelle delle regole grezze e quelle che l'app ricava dal testo. La condizione viene solo
 * dalle regole grezze: se la dettasse l'analisi dell'app, una condizione sbagliata lì giustificherebbe la casella che manca.
 */
function caselleAttese(f: LoadedFeat) {
    if (!attese.has(f.id)) {
        const grezze = casellePerRegola(f);
        const analisi = parseFeatChoices(f).filter(x => x.type === 'feat' || daCompendio((x.options ?? []).map(o => o.value)))
            .map(x => ({ flag: x.flag, dal: x.minLevel ?? 0, condizione: grezze.find(y => y.flag === x.flag)?.condizione }));
        attese.set(f.id, [...grezze.filter(x => !analisi.some(y => y.flag === x.flag)), ...analisi]);
    }
    return attese.get(f.id)!;
}
const haCasella = (f: LoadedFeat) => caselleAttese(f).length > 0;

/**
 * La condizione di una casella della voce `i`, letta sulla scheda senza passare dal lettore dell'app. Contano le voci del livello del posto
 * o più in basso, e non ciò che concede la voce stessa: «If you already have the Qi Spells feat» (Jalmeri Heavenseeker Dedication, che lo
 * dà). `feature:x` è la sottoclasse, o la risposta a una casella («the instinct you chose for Barbarian Dedication», salvata senza
 * «-instinct»). Una forma che non si conosce è un errore, non un no.
 */
function soddisfatta(condizione: unknown, c: Character, i: number, l: number): boolean {
    if (Array.isArray(condizione)) return condizione.every(x => soddisfatta(x, c, i, l));
    const [, tipo, nome] = /^(feat|feature):([a-z0-9-]+)$/.exec(typeof condizione === 'string' ? condizione : '') ?? [];
    const altre = c.feats.filter(f => f.level <= l && !catena(c, f).includes(c.feats[i]));
    if (tipo === 'feat') return altre.some(f => slug(f.featId) === nome);
    if (tipo !== 'feature') throw new Error('Condizione di una casella non letta: ' + JSON.stringify(condizione));
    const sottoclasse = getSpecializationsForClass(c.classId).flatMap(g => g.options).find(o => o.id === c.classSpecializationId);
    return !!sottoclasse && foundrySlug(sottoclasse.name) === nome
        || altre.some(f => Object.values(f.choiceMap ?? {}).some(v => v === nome || v + '-instinct' === nome));
}
const serve = (x: CasellaDeiDati, c: Character, i: number, l: number) => x.dal <= l && (x.condizione === undefined || soddisfatta(x.condizione, c, i, l));
function caselle(c: Character, i: number) {
    const scelte = parseFeatChoices(getFeatById(c.feats[i].featId)!);
    const tutte = getFeatPlanChoices(c, enLabels, i);
    const talento = tutte.filter(b => (b.choiceIndex !== undefined && scelte[b.choiceIndex]?.type === 'feat') || daCompendio(b.options.map(o => o.value)));
    return { tutte, talento };
}
const flag = (b: PlanChoice) => b.id.replace(/^feat-\d+-/, '');

/**
 * Livello massimo che la description concede a un posto di livello `l`. Senza una riga propria vale il livello del posto.
 * - «your wizard level is equal to half your character level» (Advanced Arcana e gli altri talenti avanzati delle Dedizioni);
 * - «your summoner level is equal to your character level - 4» (Signature Synergy, Secrets of Magic);
 * - «The feat's level must be lower than the level at which you selected Elemental Overlap»;
 * - «4th-level spell trickster archetype feats […] You gain those feats, ignoring their level prerequisites» (Spell Trickster Dedication).
 */
export function tetto(f: LoadedFeat, l: number) {
    const testo = [f.description, f.rawDescription].join(' ').replace(/<[^>]+>/g, ' ').replace(/[’‘]/g, "'");
    const senza = /Choose up to two (\d+)th-level [^.]*feats[^.]*\.[^.]*ignoring their level prereq/i.exec(testo);
    if (senza) return Math.max(l, Number(senza[1]));
    if (/level is (?:equal to )?half your (?:character )?level/i.test(testo)) return Math.floor(l / 2);
    const meno = /level is (?:equal to )?your character level\s*[-–−]\s*(\d+)/i.exec(testo);
    if (meno) return l - Number(meno[1]);
    if (/feat's level must be lower than the level at which you selected/i.test(testo)) return l - 1;
    return l;
}

type StatoCasella = 'piena' | 'vuota' | 'sparita';
/**
 * Le caselle di talento della voce `i` nelle due letture, ognuna con il suo stato: `vuota` se in una delle due non ha voci, `sparita` se i
 * dati la chiedono e manca da tutte e due. Chi chiama decide se una casella vuota aspetta ancora una risposta vicina. Una casella
 * mostrata quando la sua condizione non vale è un errore, anche con una risposta. L'app però tiene di proposito una casella con la risposta
 * salvata (Instinct Ability già risposta, istinto cambiato dopo): lì il rosso sarebbe falso. I copioni non ci arrivano, perché non cambiano
 * mai una risposta.
 */
function confronta(chi: string, basso: Character, alto: Character, i: number, l: number, segnala: Segnala) {
    const f = getFeatById(basso.feats[i].featId)!;
    const [a, b] = [basso, alto].map(c => new Map(caselle(c, i).talento.map(x => [flag(x), x])));
    const stati = new Map<string, StatoCasella>();
    for (const x of caselleAttese(f)) {
        const mostrate = [a.get(x.flag), b.get(x.flag)].filter(y => !!y);
        if (serve(x, basso, i, l)) {
            if (!mostrate.length) stati.set(x.flag, 'sparita');
        } else if (x.condizione !== undefined && mostrate.length) {
            segnala(chi + ' ' + f.id + ' ' + x.flag + ' mostrata senza la sua condizione', 'posto L' + l + ' ' + JSON.stringify(x.condizione));
            a.delete(x.flag);
            b.delete(x.flag);
        }
    }
    for (const k of new Set([...a.keys(), ...b.keys()])) {
        const voce = chi + ' ' + f.id + ' ' + k, dove = 'posto L' + l;
        const x = a.get(k), y = b.get(k);
        // Una casella con un proprio livello minimo si apre più tardi: il suo posto è quello.
        if (!x && y && y.level > l) continue;
        if (!x || !y) {
            segnala(voce + ' casella solo ' + (x ? 'al livello del posto' : 'a 20'), dove);
            continue;
        }
        stati.set(k, x.options.length && y.options.length ? 'piena' : 'vuota');
        const [p, q] = [x, y].map(z => z.options.map(o => o.value));
        const solo = [...p.filter(v => !q.includes(v)).map(v => '-' + v), ...q.filter(v => !p.includes(v)).map(v => '+' + v)];
        if (solo.length) segnala(voce + ' elenco diverso', dove + ' a 20 ' + solo.length + ': ' + solo.slice(0, 6).join(' '));
        else if (p.join() !== q.join()) segnala(voce + ' ordine diverso', dove);
        const stato = (z: PlanChoice) => JSON.stringify([z.value, z.stalePick ?? null, !!z.duplicate, !!z.optional]);
        if (stato(x) !== stato(y)) segnala(voce + ' risposta diversa', dove + ' ' + stato(x) + ' a 20 ' + stato(y));
        for (const v of new Set([...p, ...q])) {
            const t = talentoDi(v);
            if (!t) segnala(voce + ' voce fuori dai dati', dove + ' ' + v);
            else if (t.level > tetto(f, l)) segnala(voce + ' sopra il livello del posto', dove + ' ' + t.id + ' L' + t.level + ', limite ' + tetto(f, l));
        }
    }
    return stati;
}

export function offertaPerPosto(costruito: Costruito): EsitoContratto {
    const nome = costruito.passi[0]?.dopo.name ?? '';
    const { errori, segnala } = raccolta(nome);
    const provati = { posti: 0, sottocaselle: 0 };
    let aVenti = 0;
    /** L'ultimo stato visto di ogni casella: una vuota può aspettare la risposta di una vicina, ma finito il copione è un rilievo. */
    const ultimi = new Map<string, { voce: string; l: number; stato: StatoCasella; attesa: boolean }>();
    for (const { azione, prima, dopo } of costruito.passi) {
        const l = azione.livello;
        if (azione.a === 'talento' || azione.a === 'talento retaggio') {
            const tipo = azione.a === 'talento' ? azione.posto : undefined;
            const chi = 'posti ' + (tipo ?? 'heritage') + ' ';
            const a = offerta(livello(prima, l), tipo, l);
            if (!a.size) segnala(chi + 'elenco vuoto', 'L' + l);
            if (l === 20) aVenti++;
            else {
                const b = offerta(livello(prima, 20), tipo, l);
                for (const id of new Set([...a.keys(), ...b.keys()])) {
                    const x = a.get(id), y = b.get(id);
                    if (!x || !y) segnala(chi + id + ' offerto solo ' + (x ? 'al livello del posto' : 'a 20'), 'L' + l);
                    else for (const k of ['voce', 'verdetto', 'selezionabile'] as const) {
                        if (x[k] !== y[k]) segnala(chi + id + ' ' + k + ' diverso', 'L' + l + ' ' + x[k] + ' a 20 ' + y[k]);
                    }
                }
                provati.posti++;
            }
        }
        // La casella nasce con il talento e può dipendere da una risposta vicina: si guarda dopo ognuno dei due gesti.
        if (!['talento', 'talento retaggio', 'concessione', 'scelta'].includes(azione.a)) continue;
        const voci = dopo.feats.flatMap((f, i) => f.level === l && haCasella(getFeatById(f.featId)!) ? [i] : []);
        if (!voci.length) continue;
        const basso = livello(dopo, l), alto = l === 20 ? basso : livello(dopo, 20);
        for (const i of voci) {
            for (const [k, stato] of confronta('sottocaselle', basso, alto, i, l, segnala)) {
                const voce = getFeatById(dopo.feats[i].featId)!.id + ' ' + k, prima = ultimi.get(voce + ' L' + l);
                ultimi.set(voce + ' L' + l, { voce, l, stato, attesa: stato !== 'piena' || !!prima?.attesa });
                if (l < 20 && stato === 'piena') provati.sottocaselle++;
            }
        }
    }
    for (const { voce, l, stato } of ultimi.values()) if (stato !== 'piena') segnala('sottocaselle ' + voce + ' ' + stato, 'posto L' + l + ' a copione finito');
    console.warn('K6', nome, 'posti a L20, senza secondo livello', aVenti, '· sottocaselle piene solo dopo una risposta vicina',
        [...ultimi.values()].filter(x => x.attesa && x.stato === 'piena').map(x => x.voce).join() || 'nessuna');
    return { errori: [...errori].sort(), provati };
}

const MASSIMI = [[15, 3], [7, 2], [2, 1]] as const;
/**
 * Un'abilità sale a ogni livello, anche dopo il posto: ciò che arriva più tardi non deve entrare nella sua offerta. `ferme` sono quelle
 * che restano addestrate, tranne la prima, esperta dal 3°: servono ai talenti che chiedono un grado preciso e non solo un minimo.
 */
export function aumenti(prime: string[], ferme: string[] = []) {
    const gradi = new Map(prime.filter(s => !ferme.includes(s)).map(s => [s, 0]));
    prime = [...gradi.keys()];
    const scelte: Record<number, string> = {};
    for (let l = 2; l <= 20; l++) {
        if (l === 3 && ferme.length) {
            scelte[l] = ferme[0];
            continue;
        }
        const grado = MASSIMI.find(([da]) => l >= da)![1];
        const s = prime.find(x => gradi.get(x) === grado - 1) ?? prime.find(x => gradi.get(x)! < grado)!;
        gradi.set(s, gradi.get(s)! + 1);
        scelte[l] = s;
    }
    return scelte;
}

const TIPI: Record<string, CharacterFeat['slotType']> = { ancestry: 'ancestry', skill: 'skill', general: 'general', class: 'class' };
export function aggiungi(c: Character, f: LoadedFeat, l: number, tipo = TIPI[f.category]) {
    const pg = tipo && pickFeat(c, { selectionType: tipo + 'Feat', selectionLevel: l, selectionSlotIndex: 0, entryIndex: null },
        { feat: f, source: f.category as CharacterFeat['source'], grantedItems: parseGrantedItems(f) });
    return pg ? salva(pg) : undefined;
}

/** Le caselle che non fanno scegliere un talento ricevono la prima risposta, nell'ordine in cui la scheda le mostra. */
function rispondi(c: Character) {
    const fatte = new Set<string>();
    for (;;) {
        const aperta = c.feats.flatMap((_, i) => {
            const { tutte, talento } = caselle(c, i);
            return tutte.filter(b => !talento.includes(b));
        }).find(b => !b.value && b.options.length > 0 && !fatte.has(b.id));
        if (!aperta) return c;
        fatte.add(aperta.id);
        c = salva(aperta.select(c, aperta.options[0].value));
    }
}

const ATTRIBUTI: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
/** Il PG più semplice che può prendere il talento in un posto di livello `l`: classe e stirpe dai tratti, poi i talenti che i prerequisiti nominano. */
export function pgPer(f: LoadedFeat, l: number, gradiBassi: boolean): Character {
    const haTratto = (x: { name: string }) => f.traits.includes(foundrySlug(x.name));
    const richiesti = f.prerequisites.join(' ') + ' ' + f.archetypeFolder;
    const classe = (!f.traits.includes('archetype') && classes.find(haTratto))
        || classes.find(k => ['Rogue', 'Investigator', 'Fighter'].includes(k.name) && !richiesti.toLowerCase().includes(k.name.toLowerCase()))!;
    const stirpe = ancestries.find(haTratto) ?? ancestries.find(a => a.name === 'Human')!;
    const retaggio = getVersatileHeritages().find(haTratto) ?? getHeritagesForAncestry(stirpe.id)[0];
    const testo = (f.rawDescription + ' ' + richiesti).toLowerCase();
    const nomi = skills.map(s => s.name.toLowerCase());
    const nominate = nomi.filter(s => testo.includes(s));
    const prime = [...nominate, ...nomi.filter(s => !testo.includes(s))];
    let c: Character = { ...createEmptyCharacter(), name: f.id, level: l };
    c = salva(applyAncestrySelection(c, stirpe.id));
    c = salva(applyClassSelection(c, classe.id));
    c = salva(selectHeritage(c, retaggio.id));
    c = salva({ ...c, manualSkillTraining: nomi, skillIncreases: aumenti(prime, gradiBassi ? nominate : []), abilityBaseScores: Object.fromEntries(ATTRIBUTI.map(a => [a, 14])),
        abilityBoosts: { ...c.abilityBoosts, levelUp: { 5: ATTRIBUTI.slice(0, 4), 10: ATTRIBUTI.slice(2), 15: ATTRIBUTI.slice(0, 4), 20: ATTRIBUTI.slice(2) } } });
    const specializzazione = getSpecializationsForClass(classe.id)[0]?.options[0];
    if (specializzazione) c = salva(applyClassSpecializationSelection(c, specializzazione.id));
    const richiama = (t: LoadedFeat, visti: string[]) => {
        for (const p of t.prerequisites) {
            const nome = getFeats().find(x => p.toLowerCase().split(' or ').includes(x.name.toLowerCase()));
            if (!nome || visti.includes(nome.id) || nome.level >= t.level) continue;
            richiama(nome, [...visti, nome.id]);
            c = aggiungi(c, nome, nome.level) ?? c;
        }
    };
    richiama(f, [f.id]);
    return c;
}
export function conTalento(c: Character, f: LoadedFeat, l: number, tipo?: CharacterFeat['slotType']) {
    const con = aggiungi(c, f, l, tipo);
    return con && rispondi(con);
}

export const trova = (c: Character, f: LoadedFeat, l: number) => c.feats.findIndex(x => x.level === l && getFeatById(x.featId)?.id === f.id);

const condizionate = (f: LoadedFeat) => caselleAttese(f).filter(x => x.condizione !== undefined);
/** Ogni casella di `f` ha una condizione che la scheda non soddisfa: non se ne aspetta nessuna. */
const nessunaAttesa = (c: Character, f: LoadedFeat, l: number) => condizionate(f).length === caselleAttese(f).length
    && !condizionate(f).some(x => soddisfatta(x.condizione, c, trova(c, f, l), l));
/** Le condizioni delle caselle di `f` valgono tutte, o non ne vale nessuna. */
const nelloStato = (c: Character, f: LoadedFeat, l: number, vale: boolean) => trova(c, f, l) >= 0
    && condizionate(f).every(x => soddisfatta(x.condizione, c, trova(c, f, l), l) === vale);

/** Una scheda da provare: il suo nome nelle voci, se le condizioni di `f` valgono, l'ultimo livello, e come si fa da quella che non ha ancora `f`. */
interface Caso { nome: string; vale?: boolean; fino?: number; scheda: (prima: Character, l: number) => Character | undefined }
/**
 * Un talento senza caselle condizionate ha un caso solo. Gli altri ne hanno uno in cui la condizione vale e uno in cui no. Se la condizione
 * nomina un talento, conta anche dove sta: più in basso, allo stesso livello, dato da un altro talento, sopra il posto.
 */
function casi(f: LoadedFeat): Caso[] {
    const semplice = (c: Character, l: number) => conTalento(c, f, l);
    const condizioni = condizionate(f).flatMap(x => x.condizione);
    if (!condizioni.length) return [{ nome: '', scheda: semplice }];
    const conRisposta = (vale: boolean) => (prima: Character, l: number) => {
        const c = semplice(prima, l);
        if (!c || nelloStato(c, f, l, vale)) return c;
        for (const i of c.feats.keys()) for (const b of caselle(c, i).tutte) for (const o of b.options) {
            const prova = salva(b.select(c, o.value));
            if (nelloStato(prova, f, l, vale)) return prova;
        }
    };
    const senza: Caso = { nome: ' senza la sua condizione', vale: false, scheda: conRisposta(false) };
    const nominato = condizioni.map(p => typeof p === 'string' && p.startsWith('feat:') ? getFeatById(p.slice(5)) : undefined).find(t => !!t);
    if (!nominato) return [{ nome: ' con la sua condizione', vale: true, scheda: conRisposta(true) }, senza];

    /** `t` nel primo posto libero fra `da` e `a`, poi `f` */
    const con = (t: LoadedFeat, prima: Character, l: number, da: number, a: number) => {
        for (let x = da; x <= a; x++) {
            // Una concessione bonus (es. Shield Block del Guerriero) non occupa il posto generale.
            if (prima.feats.some(y => y.level === x && y.slotType === TIPI[t.category] && y.source !== 'bonus')) continue;
            const c = aggiungi(prima, t, x);
            return c && semplice(rispondi(c), l);
        }
    };
    const chiLoDa = getFeats().find(g => g.id !== f.id && !isCustomId(g.id) && g.level < f.level
        && parseGrantedItems(g).some(x => x.type === 'feat' && !x.predicate && resolveGrantedFeat(x.uuid)?.id === nominato.id));
    return [
        { nome: ' con la sua condizione', vale: true, scheda: (prima, l) => con(nominato, prima, l, nominato.level, l - 1) },
        // Allo stesso livello servono due posti: `f`, d'archetipo, va in quello di Archetipo Gratuito
        { nome: ' con la sua condizione allo stesso livello', vale: true, scheda: (prima, l) => {
            const c = aggiungi(salva({ ...prima, variantRules: { ...prima.variantRules, freeArchetype: true } }), nominato, l);
            return c && conTalento(rispondi(c), f, l, 'archetype');
        } },
        ...chiLoDa ? [{ nome: ' con la sua condizione data da un altro talento', vale: true,
            scheda: (prima: Character, l: number) => con(chiLoDa, prima, l, chiLoDa.level, l - 1) }] : [],
        { nome: ' con la sua condizione solo più in alto', vale: false, fino: 19, scheda: (prima, l) => con(nominato, prima, l, l + 1, l + 1) },
        senza,
    ];
}

/** Quante caselle di talento sono vuote, o assenti benché i dati le chiedano. */
function daRiempire(c: Character, f: LoadedFeat, l: number) {
    const i = trova(c, f, l);
    const { talento } = i < 0 ? { talento: [] } : caselle(c, i);
    if (!talento.length) return i >= 0 && nessunaAttesa(c, f, l) ? 0 : Infinity;
    return talento.filter(b => !b.options.length).length
        + caselleAttese(f).filter(x => serve(x, c, i, l) && !talento.some(b => flag(b) === x.flag)).length;
}

/** Le altre risposte del talento e di quelli che i prerequisiti hanno portato, una per volta, finché ogni sua casella di talento ha almeno una voce. */
function conVoci(c: Character, f: LoadedFeat, l: number, vale: boolean | undefined) {
    const vuote = (x: Character) => vale === undefined || nelloStato(x, f, l, vale) ? daRiempire(x, f, l) : Infinity;
    let migliore = c, mancano = vuote(c);
    const proprio = (x: CharacterFeat) => x.level === l && (getFeatById(x.featId)?.id === f.id || getFeatById(x.grantedBy)?.id === f.id);
    for (const i of [...c.feats.keys()].sort((a, b) => Number(proprio(c.feats[b])) - Number(proprio(c.feats[a])))) {
        if (!mancano) break;
        const { tutte, talento } = caselle(c, i);
        for (const b of tutte.filter(y => !talento.includes(y))) for (const o of b.options) {
            if (!mancano) break;
            const prova = salva(b.select(c, o.value));
            const n = vuote(prova);
            if (n < mancano) [migliore, mancano] = [prova, n];
        }
    }
    return migliore;
}

/** [2, 3, 4, 9] → «2-4, 9» */
const intervalli = (livelli: number[]) => livelli.filter((l, i) => livelli[i - 1] !== l - 1)
    .map(da => {
        let a = da;
        while (livelli.includes(a + 1)) a++;
        return a === da ? String(da) : da + '-' + a;
    }).join(', ');

/**
 * La regola delle sottocaselle su ogni talento dei dati, non solo quelli dei copioni, a ogni livello del posto dal suo a 20. Le voci di
 * una casella vuota o sparita, e di un talento che non si costruisce, dicono a quali livelli: un'eccezione non copre gli altri.
 * Un talento con una casella condizionata si prova in più casi: la scheda che soddisfa la condizione deve mostrarla, l'altra no.
 */
export function sottocaselleDeiDati(quali: (f: LoadedFeat) => boolean = () => true): EsitoContratto {
    const { errori, segnala } = raccolta('dati');
    const provati = { talenti: 0 };
    for (const f of getFeats().filter(quali)) {
        if (!haCasella(f)) continue;
        let piene = 0;
        const mancanti = new Map<string, number[]>();
        const manca = (motivo: string, l: number) => mancanti.set(motivo, [...mancanti.get(motivo) ?? [], l]);
        const basi = new Map<string, Character>();
        for (const { nome: caso, vale, fino = 20, scheda } of casi(f)) for (let l = Math.max(1, f.level); l <= fino; l++) {
            // Il secondo PG, con i gradi bassi, solo se il primo lascia qualcosa da riempire.
            const con = (gradiBassi: boolean) => {
                const base = l + ' ' + gradiBassi;
                if (!basi.has(base)) basi.set(base, pgPer(f, l, gradiBassi));
                const pronto = scheda(basi.get(base)!, l);
                return pronto && (vale === undefined || nelloStato(pronto, f, l, vale)) ? conVoci(pronto, f, l, vale) : undefined;
            };
            let c = con(false);
            if (!c || daRiempire(c, f, l)) {
                const altro = con(true);
                if (altro && (!c || daRiempire(altro, f, l) < daRiempire(c, f, l))) c = altro;
            }
            const i = c ? trova(c, f, l) : -1;
            if (!c || i < 0) {
                manca('non costruito' + caso, l);
                continue;
            }
            const stati = confronta('talenti', livello(c, l), livello(c, 20), i, l, segnala);
            if (!stati.size && !nessunaAttesa(c, f, l)) manca('senza caselle' + caso, l);
            for (const [k, stato] of stati) {
                if (stato !== 'piena') manca(k + ' ' + stato + caso, l);
                else if (l < 20) piene++;
            }
        }
        if (piene) provati.talenti++;
        for (const [motivo, livelli] of mancanti) segnala('talenti ' + f.id + ' ' + motivo + ' a ' + intervalli(livelli), 'nessuna risposta la riempie');
    }
    console.warn('K6 dati: talenti confrontati', provati.talenti);
    return { errori: [...errori].sort(), provati };
}
