/**
 * Contratto K1, annullare al passo (docs/certificazione/contratti.md, §3). Per ogni passo del copione che aggiunge o cambia una voce,
 * ogni comando di rimozione della UI ridà la scheda di chi quella voce non l'ha mai presa. Il confronto si fa sulla scheda di quel
 * passo: i talenti presi dopo non c'entrano.
 */
import { isDeepStrictEqual } from 'node:util';
import { getClassIdByName } from '../../data/classMetadata';
import { backgrounds, getHeritagesForAncestry, getVersatileHeritages, skills } from '../../data';
import type { Character, CharacterFeat } from '../../types';
import { getAlchemicalCraftingFormulaChoices } from '../../utils/alchemicalCraftingFormulas';
import { isBackgroundOwnEntry } from '../../utils/backgroundOwnEntry';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { applyBackgroundSelection } from '../../utils/characterSelections';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { removeFeat, selectHeritage } from '../../utils/featActions';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { clearFeatSlotType, openedFeatTarget } from '../../utils/featSelection';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX, HERITAGE_GRANT_PREFIX } from '../../utils/redundantFeatCopies';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getSkillTrainingOffer, isSkillAlreadyTrained,
    toggleSkillPick } from '../../utils/skillActions';
import { toggleSignatureSpellOf } from '../../utils/spellsPanelState';
import { bookCantrips } from '../../utils/spellListData';
import { getStylishTricksSkills } from '../../utils/swashbucklerStylishTricks';
import { removeInvestigatorFormula } from '../../utils/investigatorVials';
import { FORMULA_METODOLOGIA } from '../banco/azioni';
import { sceltaFinestra } from '../banco/istinto';
import { apri, aumentoExtra, cambioFonte, chiave, dallaSottoclasse, derivati, differenze, esegui, incantesimi, indice, json, posto, postoExtra, slug } from '../strati/proprieta';
import { enLabels, type Costruito, type Passo } from '../strati/scelte';
import { senzaVolatili } from '../strati/volatili';
import { cambi, type Cambio } from './decisioni';
import { risorse, spendi, SPESI } from './stato';
import { daTalento } from './spendi';

export interface EsitoContratto {
    errori: string[];
    provati: Record<string, number>;
    /** Ciò che il contratto ha incontrato e non può provare, contato per motivo */
    nonProvati: Record<string, number>;
    /** Per ogni errore il primo passo che lo dà, con i percorsi interi: la chiave resta breve */
    dettagli: string[];
}

type Comando = (c: Character) => Character | null;

// ---------- Confronto ----------

interface Viste { salvata: Character; derivati: unknown; riaperta: Character; derivatiRiaperta: unknown }
const salvate = new WeakMap<Character, Character>();
const viste = new WeakMap<Character, Viste>();

function ricorda<K extends object, V>(mappa: WeakMap<K, V>, chiave: K, calcola: () => V): V {
    let v = mappa.get(chiave);
    if (v === undefined) mappa.set(chiave, v = calcola());
    return v;
}

export const salvata = (c: Character) => ricorda(salvate, c, () => prepareCharacterUpdate(c));
const vista = (c: Character) => ricorda(viste, c, () => {
    const s = salvata(c), r = apri(s);
    return { salvata: senzaVolatili(s) as Character, derivati: derivati(s), riaperta: senzaVolatili(r) as Character, derivatiRiaperta: derivati(r) };
});

export const grezzo = (c: Character) => JSON.stringify({ ...c, updatedAt: undefined });

/**
 * Una scelta che la scheda tiene di proposito, per quando la sua condizione torna: si toglie solo dal salvataggio, mai dai derivati,
 * che devono essere quelli di chi non ha mai risposto. `trovata` dice se la scheda è quella del comando o quella attesa.
 */
export type Dormiente = (c: Character, trovata: boolean) => void;

const ordine = (f: CharacterFeat) => [f.level, posto(f), JSON.stringify(f.choices ?? [])].join('|');

/**
 * I percorsi diversi fra due schede dopo il salvataggio, prima e dopo la riapertura. Due schede già identiche per intero (tolta la
 * sola data) restano identiche: salvataggio, derivati e apertura leggono soltanto la scheda.
 */
export function confronta(trovata: Character, attesa: Character, dormiente?: Dormiente): string[] {
    if (grezzo(trovata) === grezzo(attesa) || grezzo(salvata(trovata)) === grezzo(salvata(attesa))) return [];
    const a = vista(trovata), b = vista(attesa);
    const diverse = (x: Character, y: Character) => {
        const [p, q] = [json(x), json(y)];
        // Una domanda senza risposta è un buco nell'elenco (null nel salvataggio), un testo vuoto o, in coda, un posto che manca:
        // featPlanChoices.ts, «?? ''» e «choices[i] = ''» per le domande che la risposta nuova non fa più
        for (const f of [...p.feats, ...q.feats]) if (f.choices) {
            // B1926. Gli indici della mutazione ora sono stabili anche con una domanda nascosta.
            if (slug(f.featId) === 'bloodline-mutation') continue;
            f.choices = f.choices.map(v => v ?? '');
            while (f.choices.length && !f.choices[f.choices.length - 1]) f.choices.pop();
            if (!f.choices.length) delete f.choices;
        }
        dormiente?.(p, true);
        dormiente?.(q, false);
        for (const c of [p, q]) {
            // Una lista materializzata dall'ultimo focalizzato tolto e una
            // lista mai inizializzata hanno lo stesso contenuto. Solo [].
            if (Array.isArray(c.spellcasting?.focusSpells) && c.spellcasting.focusSpells.length === 0)
                delete c.spellcasting.focusSpells;
            if (c.classId !== getClassIdByName('Wizard') && isDeepStrictEqual(c.wizardSpellbook, { spells: [] })) delete c.wizardSpellbook;
            // L'ordine delle voci dice solo quando sono state prese; il registro degli archetipi vuoto è quello che la scheda non ha ancora
            c.feats.sort((f, g) => ordine(f) < ordine(g) ? -1 : ordine(f) > ordine(g) ? 1 : 0);
            if (!Object.keys(c.archetypeDedications ?? {}).length) delete c.archetypeDedications;
        }
        return differenze(p, q).map(via => via.replace(/^feats\.(\d+)/, (_, i) => {
            const f = p.feats[i] ?? q.feats[i];
            return 'feats[' + (f ? slug(f.featId) : '?') + ']';
        }));
    };
    return [
        ...diverse(a.salvata, b.salvata), ...differenze(a.derivati, b.derivati, 'derivati'),
        ...diverse(a.riaperta, b.riaperta).map(x => 'riaperta ' + x),
        ...differenze(a.derivatiRiaperta, b.derivatiRiaperta, 'riaperta derivati'),
    ];
}

/** La parte stabile di un percorso: senza posizioni, al più due segmenti (tre fra i derivati) */
export const campo = (via: string) => via.replace(/^riaperta /, '').split('.').filter(x => !/^\d+$/.test(x))
    .slice(0, via.includes('derivati') ? 3 : 2).join('.');

/**
 * L'abilità della Mente e l'archetipo del Truffatore Mistico restano salvati sotto un altro racket, dove nessuno li legge
 * (specializationSkills.ts, getEldritchDedicationSlug «undefined senza racket o scelta valida»). Con l'archetipo resta l'istantanea vuota
 * della sua magia: recalcSpells.ts, hasPlannedSource, «Keep an otherwise empty snapshot only while its source is still planned». Finché
 * c'è quell'istantanea la migrazione inizializza le quattro liste facoltative della magia (volatiliJson.ts, perApertura).
 */
export function sceltaDelRacket(dopo: Character): Dormiente {
    const archetipo = dopo.eldritchTricksterArchetype;
    return (c, trovata) => {
        if (c.mastermindSkill === dopo.mastermindSkill) delete c.mastermindSkill;
        if (c.eldritchTricksterArchetype === archetipo) delete c.eldritchTricksterArchetype;
        istantaneaVuota(archetipo)(c, trovata);
    };
}
/** La sola istantanea vuota: serve anche quando a tenerla è una copia della Dedizione presa a un livello più alto */
export function istantaneaVuota(archetipo: string | undefined): Dormiente {
    return c => {
        const sc = c.spellcasting;
        if (!sc || !archetipo) return;
        const vive = sc.dormantArchetypeEntries?.filter(e => e.archetypeSlug !== archetipo || e.knownSpells.length || Object.keys(e.dormantSlotsUsed ?? {}).length
            || Object.values(e.spellSlots ?? {}).some(s => s.used > 0));
        if (vive?.length) sc.dormantArchetypeEntries = vive;
        else delete sc.dormantArchetypeEntries;
        for (const k of ['focusSpells', 'rituals', 'signatureSpells', 'heightenedSpells'] as const) if (!sc[k]?.length) delete sc[k];
    };
}

/**
 * L'istantanea vuota dell'archetipo (vedi sopra) tiene la tradizione della stirpe scelta prima di cambiare racket; al ritorno nessuno
 * la legge: recalcSpells.ts, toEntry, la riscrive da quella di adesso. L'istantanea deve esserci in entrambe le schede.
 */
function tradizioneDormiente({ eldritchTricksterArchetype: archetipo }: Character): Dormiente {
    return c => {
        for (const e of c.spellcasting?.dormantArchetypeEntries ?? []) {
            if (archetipo && e.archetypeSlug === archetipo && !e.knownSpells.length) delete (e as Partial<typeof e>).tradition;
        }
    };
}

/**
 * Le sole caselle la cui risposta resta di proposito quando si chiudono: l'abilità sostitutiva di una Dedizione (conditionalSkill) e
 * quella di una concessione (grantPick). Il pannello le mostra spente: featChoiceDisplay.ts, getFeatChoiceDisplayLabels, «The saved picks
 * of a curated grant … with no box left: their condition no longer holds» e «…and of a Dedication without one». Le domande dipendenti
 * dei dati (showWhen) invece si puliscono: featPlanChoices.ts, setFeatPlanChoice, «Remove old aliases … of any dependent answers».
 */
const SOSTITUTIVA = /^(conditionalSkill|grantPick)_\d+$/;

/** Il nome della Conoscenza di Quah Bond sta nella cella dell'abilità sostitutiva: featPlanChoices.ts, setFeatPlanChoice, quahSubject «flag = 'grantPick_0'» */
const cella = (nome: string) => nome === 'quahLore' ? 'grantPick_0' : nome;

/**
 * Rimette nella sola scheda trovata, al posto della risposta uguale a quella data della casella che si è chiusa, ciò che la cella
 * aveva prima: di solito niente, per il nome di una Conoscenza la categoria «Lore»
 */
function rispostaNascosta(f: CharacterFeat, nome: string, valore: string, prima = '', dopo?: Character): Dormiente {
    return (c, trovata) => {
        if (!trovata) {
            // La prima risposta assegna identificativi a entrambe le estremità delle concessioni
            // già esistenti. Anche quando si nasconde, i due riferimenti devono restare coerenti.
            if (!dopo || prima) return;
            const voci = senzaVolatili(dopo).feats;
            const genitori = voci.filter(x => posto(x) === posto(f));
            const originari = c.feats.filter(x => posto(x) === posto(f));
            const id = genitori[0]?.planChoiceId;
            if (!id || genitori.length !== 1 || originari.length !== 1 || originari[0].planChoiceId) return;
            for (const figlio of voci.filter(x => x.choiceParentId === id && x.grantedBy && slug(x.grantedBy) === slug(f.featId))) {
                const copie = c.feats.filter(x => posto(x) === posto(figlio));
                if (copie.length !== 1 || copie[0].choiceParentId) continue;
                originari[0].planChoiceId = id;
                copie[0].choiceParentId = id;
            }
            return;
        }
        // L'identificativo del piano è già stato normalizzato: vale il posto, e la risposta deve essere proprio quella
        const chiavi = (x: CharacterFeat) => Object.keys(x.choiceMap ?? {})
            .filter(k => x.choiceMap![k] === valore && [k, k.replace(/_\d+$/, '')].some(n => n === nome || n.endsWith('_' + nome)));
        const stesse = c.feats.filter(x => posto(x) === posto(f));
        const voce = stesse.find(x => chiavi(x).length) ?? stesse[0];
        if (!voce) return;
        for (const k of chiavi(voce)) {
            if (prima) voce.choiceMap![k] = prima;
            else delete voce.choiceMap![k];
        }
        if (!Object.keys(voce.choiceMap ?? {}).length) delete voce.choiceMap;
        // Le posizioni oltre le domande dei dati sono delle sole caselle dinamiche: valgono quanto la loro chiave nella mappa
        const date = new Set(Object.values(voce.choiceMap ?? {}));
        if (!date.has(valore)) voce.choices = voce.choices?.map(v => v === valore ? prima : v);
        while (voce.choices?.length && !date.has(voce.choices[voce.choices.length - 1])) voce.choices.pop();
        if (!voce.choices?.length) delete voce.choices;
    };
}

/**
 * Tolto Alchemical Crafting, le formule confermate restano nel libro e i loro posti tornano a chi riprende il talento: character.ts,
 * previousAlchemicalCraftingFormulas «Slots of the removed feat, never used to grant items»; alchemicalCraftingFormulas.ts,
 * restoreAlchemicalCraftingChoices «Only reattach previously confirmed slots that are still legal and in the book». Vale solo per
 * le formule di quei posti: una formula in più, o in meno, resta un rilievo.
 */
function formuleConfermate(dopo: Character): Dormiente {
    const posti = getAlchemicalCraftingFormulaChoices(dopo);
    return c => {
        if (!isDeepStrictEqual(c.previousAlchemicalCraftingFormulas, posti)) return;
        delete c.previousAlchemicalCraftingFormulas;
        c.formulas = c.formulas?.filter(id => !posti.includes(id));
        if (!c.formulas?.length) delete c.formulas;
    };
}

// ---------- Voci e fonti ----------

const senzaId = (f: CharacterFeat) => json({ ...f, planChoiceId: undefined, choiceParentId: undefined });

/** Le voci nuove o cambiate dal passo, come posizioni nella scheda dopo. I soli legami tecnici non contano. */
export function vociCambiate({ prima, dopo }: Passo): number[] {
    return dopo.feats.flatMap((f, i) => {
        const j = indice(prima, f);
        return j >= 0 && isDeepStrictEqual(senzaId(prima.feats[j]), senzaId(f)) ? [] : [i];
    });
}

function padre(c: Character, f: CharacterFeat): CharacterFeat | undefined {
    if (f.choiceParentId) return c.feats.find(p => p.planChoiceId === f.choiceParentId);
    if (!f.grantedBy) return undefined;
    const possibili = c.feats.filter(p => p !== f && slug(p.featId) === slug(f.grantedBy!));
    // Le voci date dalle caselle della scheda hanno il legame salvato, letto sopra. Manca a quelle messe a mano nelle prove e ai salvataggi
    // che non lo portano: fra due copie di un ripetibile allo stesso livello lo dice la risposta della copia
    const vicini = possibili.filter(p => p.level === f.level);
    return vicini.find(p => Object.values(p.choiceMap ?? {}).some(v => slug(v) === slug(f.featId))) ?? vicini[0] ?? possibili[0];
}

/** La voce e chi l'ha concessa, dalla voce fino alla fonte prima */
export function catena(c: Character, f: CharacterFeat): CharacterFeat[] {
    const serie = [f];
    for (let p = padre(c, f); p && !serie.includes(p); p = padre(c, p)) serie.push(p);
    return serie;
}

type Fonte = 'mano' | 'sottoclasse' | 'retaggio' | 'origine';
function fonte(radice: CharacterFeat): Fonte {
    if (radice.source === 'heritage') return 'retaggio';
    if (dallaSottoclasse(radice) || radice.grantedBy === 'eldritch-trickster') return 'sottoclasse';
    // La voce propria del background ha slotType «bonus», che non è un posto: la riga è bloccata (isOriginFeatEntry)
    return radice.grantedBy || !radice.slotType || radice.source === 'bonus' ? 'origine' : 'mano';
}

const nomi = (feats: CharacterFeat[]) => feats.map(f => slug(f.featId)).sort().join('+');

/** «Rimuovi» del selettore, aperto dalla riga del talento o dal suo posto nel piano */
export function rimuovi(c: Character, f: CharacterFeat, daRiga: boolean): Character | null {
    // Due copie dello stesso talento nello stesso livello e tipo di posto si distinguono solo dal posto Custom
    const gemelle = c.feats.flatMap((x, n) => chiave(x) === chiave(f) && !!x.customSlot === !!f.customSlot ? [n] : []);
    const i = gemelle.length === 1 ? gemelle[0] : indice(c, f);
    const aperto = openedFeatTarget(c, i);
    return aperto ? removeFeat(c, { entryIndex: daRiga ? i : null, selectionType: aperto.pickerType ?? null, selectionLevel: aperto.level,
        selectionSlotIndex: aperto.slotIndex }, c.feats[i].featId) : null;
}

// ---------- Caselle ----------

/** Una casella ritrovata sulla scheda di turno: per il talento conta la voce, per il privilegio l'id */
interface Rif { f?: CharacterFeat; nome: string }
type Casella = { rif: Rif; box: PlanChoice };
const PRIVILEGI = {};
const lette = new WeakMap<Character, Map<object, Casella[]>>();

function caselle(c: Character, f?: CharacterFeat): Casella[] {
    const perFonte = ricorda(lette, c, () => new Map<object, Casella[]>());
    let elenco = perFonte.get(f ?? PRIVILEGI);
    if (!elenco) {
        const i = f ? indice(c, f) : -1;
        const box = !f ? getFeaturePlanChoices(c, enLabels) : i < 0 ? [] : getFeatPlanChoices(c, enLabels, i);
        elenco = box.filter(b => b.level <= c.level).map(b => ({ rif: { f, nome: f ? b.id.slice(b.parentId.length + 1) : b.id }, box: b }));
        perFonte.set(f ?? PRIVILEGI, elenco);
    }
    return elenco;
}

const trova = (c: Character, r: Rif) => caselle(c, r.f).find(x => x.rif.nome === r.nome)?.box;

/** Risponde come il giocatore: `null` se la casella non c'è o non offre il valore */
function rispondi(c: Character, r: Rif, valore: string): Character | null {
    const box = trova(c, r);
    if (!box || (!box.text && !box.options.some(o => o.value === valore))) return null;
    return box.value === valore ? c : box.select(c, valore);
}

/** I comandi che possono togliere l'addestramento da cui dipende una scelta sostitutiva */
function interruttori(c: Character, f: CharacterFeat, scelta: string): Comando[] {
    const comandi: Comando[] = [];
    const sotto = trova(c, { nome: 'classSpecialization' });
    for (const o of sotto?.options ?? []) if (o.value !== sotto!.value) comandi.push(x => rispondi(x, { nome: 'classSpecialization' }, o.value));
    const offerta = getSkillTrainingOffer(c);
    const libera = skills.find(s => s.id !== 'lore' && s.name.toLowerCase() !== scelta.toLowerCase() && !offerta.initialPicks.includes(s.name)
        && !isSkillAlreadyTrained(offerta, s.name, false));
    for (const nome of offerta.initialPicks.filter(Boolean)) comandi.push(x => {
        const o = getSkillTrainingOffer(x);
        let posti = toggleSkillPick(o, o.initialPicks, nome);
        if (libera) posti = toggleSkillPick(o, posti, libera.name);
        const d = buildSkillTraining(o, posti);
        return applySkillTraining(x, d.skills, d.manualSkillTraining, d.classSkillChoice);
    });
    for (const [k, nome] of Object.entries(c.skillIncreases)) {
        const l = Number(k);
        if (!l || l > c.level) continue;
        const altra = getIncreasableSkills(getSkillProficienciesBeforeIncrease(c, l), l)
            .find(s => s.name !== nome && s.name.toLowerCase() !== scelta.toLowerCase());
        if (altra) comandi.push(x => applySkillIncrease(x, l, altra.name));
    }
    for (const g of c.feats) {
        if (fonte(g) === 'mano' && g.level <= c.level && indice({ feats: [g] }, f) < 0) comandi.push(x => rimuovi(x, g, true));
    }
    return comandi;
}

// ---------- Togliere una fonte ----------

/** Un comando della UI che toglie una voce, da ripetere su più schede. `null`: la UI lo rifiuta su quella scheda. */
export interface Rimozione {
    nome: 'riga' | 'posto' | 'svuota' | 'stirpe' | 'retaggio' | 'background' | 'sottoclasse' | 'archetipo del racket' | 'flessibilità' | 'archetipo di classe' | 'classe';
    esegui: Comando;
    dormiente?: Dormiente;
}

/** La voce che il giocatore ha preso o l'origine da cui la voce discende, dalla scheda che ha ancora tutta la catena */
export const radiceDi = (c: Character, f: CharacterFeat) => catena(c, f).at(-1)!;

/**
 * Tutti i comandi con cui la UI toglie quella radice. Vuoto se non ce n'è uno: chi chiama lo conta. Il cambio di retaggio, background o
 * sottoclasse ha una voce per ogni altra opzione offerta.
 */
export function comandiDiRimozione(dopo: Character, radice: CharacterFeat): Rimozione[] {
    const cambio = cambioFonte(dopo, radice);
    if (cambio) return [{ nome: cambio.nome, esegui: cambio.via }];
    const retaggi = () => [...getHeritagesForAncestry(dopo.ancestryId), ...getVersatileHeritages()].filter(h => h.id !== dopo.heritageId)
        .map((h): Rimozione => ({ nome: 'retaggio', esegui: c => selectHeritage(c, h.id) }));
    const da = fonte(radice);
    if (da === 'mano') {
        const dormiente = formuleConfermate(dopo);
        return [
            { nome: 'riga', esegui: c => rimuovi(c, radice, true), dormiente },
            { nome: 'posto', esegui: c => rimuovi(c, radice, false), dormiente },
            { nome: 'svuota', esegui: c => clearFeatSlotType(c, radice.slotType!), dormiente },
        ];
    }
    if (da === 'retaggio' || radice.grantedBy?.startsWith(HERITAGE_GRANT_PREFIX)) return retaggi();
    if (da === 'sottoclasse') {
        const rif = { nome: 'classSpecialization' }, box = trova(dopo, rif);
        const altre = (box?.options ?? []).filter(o => o.value !== box!.value)
            .map((o): Rimozione => ({ nome: 'sottoclasse', esegui: c => rispondi(c, rif, o.value), dormiente: (c, trovata) => {
                sceltaDelRacket(dopo)(c, trovata);
                tradizioneDormiente(dopo)(c, trovata);
            } }));
        return radice.grantedBy !== 'eldritch-trickster' ? altre
            : [{ nome: 'archetipo del racket', esegui: c => chooseEldritchArchetype(c, '') }, ...altre];
    }
    if (isBackgroundOwnEntry(dopo.backgroundId, radice) || [BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX].some(p => radice.grantedBy?.startsWith(p))) {
        return backgrounds.filter(b => b.id !== dopo.backgroundId)
            .map((b): Rimozione => ({ nome: 'background', esegui: c => applyBackgroundSelection(c, b.id, undefined, undefined) }));
    }
    return [];
}

// ---------- Contratto ----------

/** Un comando eseguito: la scheda che ne esce, quella attesa e i percorsi diversi, già tolto ciò che la scheda conserva di proposito */
interface Prova { chiave: string; voce: string; etichetta: string; trovata: Character | null; attesa: Character | null; diff: string[] }

export function annullaAlPasso({ passi }: Pick<Costruito, 'passi'>): EsitoContratto {
    const errori = new Set<string>();
    const dettagli: string[] = [];
    const { provati, nonProvati } = percorri(passi, ({ chiave, voce, etichetta, diff }) => {
        if (!diff.length) return;
        const errore = [chiave, voce, [...new Set(diff.map(campo))].sort().join(',')].join(' ');
        if (errori.has(errore)) return;
        errori.add(errore);
        dettagli.push(etichetta + ' ' + chiave + ' ' + voce + ': ' + diff.slice(0, 12).join(' | ') + (diff.length > 12 ? ' … ' + diff.length : ''));
    });
    return { errori: [...errori].sort(), provati, nonProvati, dettagli };
}

/** Esegue ogni comando che annulla o cambia ogni passo, e consegna l'esito a chi giudica: la scheda può essere intatta o già spesa */
function percorri(passi: Passo[], giudica: (p: Prova) => void): Pick<EsitoContratto, 'provati' | 'nonProvati'> {
    const provati: Record<string, number> = { togli: 0, svuota: 0, sottoclasse: 0, scelta: 0, condizionale: 0 };
    const nonProvati: Record<string, number> = {};
    const salta = (motivo: string) => { nonProvati[motivo] = (nonProvati[motivo] ?? 0) + 1; };
    let etichetta = '';

    const conta = () => [...Object.values(provati), ...Object.values(nonProvati)].reduce((a, b) => a + b, 0);

    function prova(chiave: string, voce: string, trovata: Character | null, attesa: Character | null, dormiente?: Dormiente, eseguito?: Cambio['eseguito']) {
        provati[chiave]++;
        const diff = trovata && attesa ? confronta(trovata, attesa, dormiente) : ['comando rifiutato'];
        if (trovata && eseguito && !eseguito(salvata(trovata))) diff.unshift('comando senza effetto');
        giudica({ chiave, voce, etichetta, trovata, attesa, diff });
    }

    // La scheda di prima della presa, finché i passi seguenti toccano soltanto quella voce e le sue risposte
    let presa: { f: CharacterFeat; prima: Character } | undefined;

    for (const passo of passi) {
        const { azione, prima, dopo } = passo;
        if (grezzo(prima) === grezzo(dopo)) continue;
        etichetta = 'L' + azione.livello + ' ' + azione.a + (azione.a === 'scelta' ? ' ' + azione.scelta.flag : '');
        const inizio = conta();
        const cambiate = vociCambiate(passo).map(i => dopo.feats[i]);
        const catene = cambiate.map(f => catena(dopo, f));
        const radici = [...new Set(catene.map(s => s[s.length - 1]))];

        if (presa && !(radici.length === 1 && indice({ feats: [presa.f] }, radici[0]) === 0)) presa = undefined;
        if (azione.a === 'talento' && radici.length === 1 && indice(prima, radici[0]) < 0) presa = { f: radici[0], prima };

        const tipi = new Set<NonNullable<CharacterFeat['slotType']>>();
        for (const radice of radici) {
            const voce = slug(radice.featId);
            const da = fonte(radice);
            if (da === 'mano') {
                tipi.add(radice.slotType!);
                // Una risposta data a un livello successivo si confronta con la stessa rimozione da chi non ha risposto
                const senza = presa?.prima ?? (indice(prima, radice) < 0 ? prima : undefined);
                for (const daRiga of [true, false]) prova('togli', voce, rimuovi(dopo, radice, daRiga), senza ?? rimuovi(prima, radice, daRiga), formuleConfermate(dopo));
            } else if (da === 'retaggio') {
                // La riga del retaggio è bloccata (isLockedFeatEntry): la UI toglie la sua scelta cambiando retaggio
                for (const h of [...getHeritagesForAncestry(dopo.ancestryId), ...getVersatileHeritages()]) {
                    if (h.id !== dopo.heritageId) prova('togli', voce, selectHeritage(dopo, h.id), selectHeritage(prima, h.id));
                }
            } else if (da === 'origine') salta('voce di stirpe, retaggio, background o classe');
        }
        for (const tipo of tipi) prova('svuota', nomi(radici), clearFeatSlotType(dopo, tipo), clearFeatSlotType(prima, tipo) ?? prima, formuleConfermate(dopo));

        const dellaMente = azione.a === 'scelta' && ['mastermind', 'eldritchTrickster'].includes(azione.scelta.flag);
        // Una presa si prova togliendo la voce. Ogni altro passo è una decisione propria: che la voce toccata si possa togliere non la prova
        const scuola = azione.a === 'privilegio' && azione.casella === 'wizard-school';
        const presaDiVoce = scuola || ['talento', 'talento retaggio', 'concessione', 'livello', 'specializzazione'].includes(azione.a);
        if (!presaDiVoce && !dellaMente && radici.some(r => fonte(r) === 'sottoclasse')) sottoclassi(passo, false);
        const gesto = presaDiVoce ? inizio : conta();
        if (scuola || azione.a === 'specializzazione' || dellaMente || (presaDiVoce && radici.some(r => fonte(r) === 'sottoclasse'))) sottoclassi(passo, dellaMente);
        const altre = cambi(passo, salta);
        for (const { chiave, voce, trovata, attesa, dormiente, eseguito } of altre ?? []) prova(chiave, voce, trovata, attesa, dormiente, eseguito);
        if (dellaMente) finestraDelLadro(passo);
        else if (['repertorio', 'incantesimo', 'origine', 'privilegio'].includes(azione.a) || (!altre && ['scelta', 'sostituzioni'].includes(azione.a))) risposte(passo, cambiate);
        if (azione.a === 'abilità') {
            const scegli = (c: Character, nome: string) => applySkillIncrease(c, azione.livello, nome);
            for (const s of getIncreasableSkills(getSkillProficienciesBeforeIncrease(dopo, azione.livello), azione.livello)) {
                if (s.name !== dopo.skillIncreases[azione.livello]) prova('scelta', 'aumento di abilità', scegli(dopo, s.name), scegli(prima, s.name));
            }
        }
        if (azione.a === 'abilità extra') {
            const posto = postoExtra(azione.livello), scelta = dopo.swashbucklerStylishTricks?.[posto];
            prova('svuota', 'aumento extra', aumentoExtra(dopo, posto, undefined), aumentoExtra(prima, posto, undefined));
            for (const nome of getStylishTricksSkills(dopo)) {
                if (nome !== scelta) prova('scelta', 'aumento extra', aumentoExtra(dopo, posto, nome), aumentoExtra(prima, posto, nome));
            }
        }
        if (azione.a === 'privilegio' && azione.casella === 'pistoleroSkill') {
            for (const altra of ['deception', 'intimidation']) if (altra !== azione.valore) {
                prova('scelta', 'abilità del Pistolero', sceltaFinestra(dopo, azione.casella, altra)!, sceltaFinestra(prima, azione.casella, altra)!);
            }
        }
        if (azione.a === 'privilegio' && azione.casella === FORMULA_METODOLOGIA) {
            const nuova = dopo.investigatorFormulas!.find(id => !prima.investigatorFormulas?.includes(id))!;
            // Un elenco vuoto è quello che la finestra lascia al posto di quello assente
            prova('togli', 'formula della metodologia', removeInvestigatorFormula(dopo, nuova), prima,
                x => { if (!x.investigatorFormulas?.length) delete x.investigatorFormulas; });
        }
        if (azione.a === 'firma') {
            const vecchie = prima.spellcasting?.signatureSpells ?? [];
            let c: Character | null = dopo;
            for (const id of dopo.spellcasting?.signatureSpells ?? []) if (!vecchie.includes(id)) c = c && (toggleSignatureSpellOf(c, id) ?? null);
            // Un elenco vuoto è quello che l'apertura mette al posto di quello assente (volatiliJson.ts, perApertura)
            prova('togli', 'incantesimi distintivi', c, prima, x => { if (!x.spellcasting?.signatureSpells?.length) delete x.spellcasting?.signatureSpells; });
        }
        // Il passo ha cambiato la scheda e nessun comando lo ha provato: si dichiara. Capita anche con una casella dalla sola opzione rimasta
        if (conta() === gesto) salta('passo ' + azione.a + (azione.a === 'scelta' ? ' ' + azione.scelta.flag : '') + ' senza comando');
    }

    function sottoclassi({ azione, prima, dopo }: Passo, dellaMente: boolean) {
        const rif = { nome: azione.a === 'privilegio' && azione.casella === 'wizard-school' ? azione.casella : 'classSpecialization' };
        const box = trova(dopo, rif);
        if (!box) return salta('casella della sottoclasse assente');
        // La classe può concedere un talento predefinito già prima di scegliere la sottoclasse.
        // In quel passo si prova il cambio della classe. La casella non esiste ancora in prima.
        if (azione.a === 'classe' && !box.value && !trova(prima, rif)) return;
        for (const o of box.options) {
            if (o.value === box.value) continue;
            // Il culto è una scelta biografica indipendente dal vantaggio.
            // Ripartire senza le concessioni del vantaggio, ma con lo stesso culto.
            const base = azione.a === 'divinità' && box.value === 'edge_vindication' ? { ...prima, deityId: dopo.deityId } : prima;
            const subito = rispondi(base, rif, o.value);
            prova('sottoclasse', box.value, box.select(dopo, o.value),
                subito && azione.a === 'livello' ? { ...prepareCharacterUpdate(subito), level: azione.livello } : subito,
                dellaMente ? sceltaDelRacket(dopo) : tradizioneDormiente(dopo));
        }
    }

    /** L'abilità della Mente e l'archetipo del Truffatore Mistico hanno «nessuna», e nessuna casella nel piano */
    function finestraDelLadro({ azione, prima, dopo }: Passo) {
        const mente = azione.a === 'scelta' && azione.scelta.flag === 'mastermind';
        const scegli = mente ? chooseMastermindSkill : chooseEldritchArchetype;
        const attuale = mente ? dopo.mastermindSkill : dopo.eldritchTricksterArchetype;
        const offerte: string[] = mente ? getMastermindSkillOptions(dopo) ?? [] : getEldritchArchetypeOptions(dopo).map(o => o.id);
        const voce = mente ? 'mastermind' : 'eldritch-trickster';
        prova('scelta', voce, scegli(dopo, ''), prima);
        for (const v of offerte) if (v !== attuale) prova('scelta', voce, scegli(dopo, v), scegli(prima, v));
    }

    function risposte(passo: Passo, cambiate: CharacterFeat[]) {
        const { prima, dopo } = passo;
        for (const f of [undefined, ...cambiate.filter(x => indice(prima, x) >= 0)]) {
            // Il cambio della scuola è già provato da sottoclassi. Le risposte figlie restano indipendenti.
            const date = caselle(dopo, f).filter(({ rif, box }) => box.value && box.value !== trova(prima, rif)?.value
                && !(passo.azione.a === 'privilegio' && passo.azione.casella === 'wizard-school' && box.id === 'wizard-school'));
            if (f) {
                // Una risposta salvata sul talento che nessuna casella del piano mostra non si può cambiare di qui
                const risposteDi = (c: Character) => Object.values(c.feats[indice(c, f)]?.choiceMap ?? {});
                const gia = risposteDi(prima);
                for (const v of new Set(risposteDi(dopo))) {
                    if (v && !gia.includes(v) && !caselle(dopo, f).some(({ box }) => box.value === v)) salta('risposta salvata senza casella ' + slug(f.featId));
                }
            }
            if (!date.length) continue;
            const partenza = f ? prima : primaDiDeepLore(passo);
            for (const [n, { rif, box }] of date.entries()) {
                const voce = (f ? slug(f.featId) + '/' : '') + rif.nome.replace(/[-_]\d+$/, '');
                // Chi ha dato le altre risposte del passo e non questa. Quelle che questa apre si danno subito dopo.
                let senza = partenza;
                const aperte = date.filter((altra, m) => {
                    const c = m === n ? null : rispondi(senza, altra.rif, altra.box.value);
                    if (c) senza = c;
                    return !c && m !== n;
                });
                for (const o of box.options) {
                    if (o.value === box.value) continue;
                    let attesa = rispondi(senza, rif, o.value);
                    // PC 195, B1872. Nel primo passo del curriculum il solo trucchetto
                    // già pronto rimane fino al riposo. Il nuovo entra nel posto libero.
                    if (attesa?.spellcasting && box.id === 'wizard-curriculum-0-0' && !prima.wizardSpellbook?.curriculum
                        && !dopo.spellcasting?.preparedSlots?.[0]?.length) {
                        const libro = bookCantrips(dopo);
                        if (libro?.prepared.length === 1 && libro.prepared[0].id === box.value && libro.limit > 1) {
                            const sc = attesa.spellcasting;
                            const slots = libro.slots.map((s, i) => ({ spellId: i === 1 ? o.value : s?.id ?? null }));
                            attesa = { ...attesa, spellcasting: { ...sc, preparedSlots: { ...sc.preparedSlots, 0: slots },
                                withdrawnCurriculum: [...new Set([...sc.withdrawnCurriculum ?? [], box.value])] } };
                        }
                    }
                    const chiuse: Dormiente[] = [];
                    for (const altra of aperte) {
                        const con = attesa && rispondi(attesa, altra.rif, altra.box.value);
                        // Con la risposta nuova la casella sostitutiva non si apre: quella di prima resta nascosta (Quah Bond, che cambia Quah)
                        if (attesa && !trova(attesa, altra.rif) && altra.rif.f && SOSTITUTIVA.test(altra.rif.nome)) {
                            chiuse.push(rispostaNascosta(altra.rif.f, altra.rif.nome, salvataCome(dopo, altra.rif, altra.box.value)));
                        }
                        attesa = con ?? attesa;
                    }
                    if (attesa) prova('scelta', voce, box.select(dopo, o.value), attesa, chiuse.length ? (c, trovata) => chiuse.forEach(d => d(c, trovata)) : undefined);
                    else salta('opzione offerta solo dopo la prima risposta');
                }
                if (f) condizione(senza, dopo, rif, box);
            }
            if (f) genitori(prima, dopo, f);
        }
    }

    /** Il repertorio si impara col selettore, poi il piano riempie Deep Lore: la partenza ha già gli incantesimi del selettore */
    function primaDiDeepLore(passo: Passo): Character {
        const { prima, dopo } = passo;
        const vecchi = prima.spellbook?.deepLore?.extraSpells;
        const scelti = Object.entries(dopo.spellbook?.deepLore?.extraSpells ?? {}).flatMap(([k, id]) => vecchi?.[Number(k)] === id ? [] : [id]);
        if (!scelti.length || !dopo.spellcasting) return prima;
        return salvata(incantesimi(prima, { ...passo, dopo: { ...dopo, spellbook: prima.spellbook, spellcasting: { ...dopo.spellcasting,
            knownSpells: dopo.spellcasting.knownSpells.filter(id => !scelti.includes(id)) } } }));
    }

    /** Una voce concessa dalla risposta di un altro talento se ne va, con le proprie risposte, quando quella risposta cambia */
    function genitori(prima: Character, dopo: Character, f: CharacterFeat) {
        const figlia = dopo.feats[indice(dopo, f)];
        for (const p of figlia ? catena(dopo, figlia).slice(1) : []) {
            for (const { rif, box } of caselle(dopo, p)) {
                if (!box.grantsFeat || slug(box.value) !== slug(figlia.featId)) continue;
                for (const o of box.options) {
                    if (o.value !== box.value) prova('scelta', slug(p.featId) + '/' + rif.nome + ' con ' + slug(f.featId), box.select(dopo, o.value), rispondi(prima, rif, o.value));
                }
            }
        }
    }

    /** Il valore salvato della casella: una Conoscenza tiene il suo nome sotto la stessa chiave della categoria «Lore» che la casella mostra */
    function salvataCome(c: Character, { f, nome }: Rif, mostrato: string): string {
        return Object.entries(c.feats[indice(c, f!)]?.choiceMap ?? {}).find(([k]) => k.replace(/_\d+$/, '').endsWith('_' + nome))?.[1] ?? mostrato;
    }

    /** Ogni comando che, sulla scheda senza la risposta, fa sparire la casella e lascia il talento */
    function condizione(prima: Character, dopo: Character, rif: Rif, box: PlanChoice) {
        const f = rif.f!;
        const posta = { f, nome: cella(rif.nome) };
        const dinamica = SOSTITUTIVA.test(posta.nome);
        const comandi = caselle(prima, f).filter(x => x.rif.nome !== rif.nome && x.box.value)
            .flatMap(({ rif: r, box: b }) => b.options.filter(o => o.value !== b.value).map((o): Comando => c => rispondi(c, r, o.value)));
        if (dinamica) comandi.push(...interruttori(prima, f, box.value));
        let trovate = 0;
        for (const comando of comandi) {
            const senza = comando(prima);
            if (!senza || indice(senza, f) < 0 || trova(senza, rif)) continue;
            trovate++;
            prova('condizionale', slug(f.featId) + '/' + rif.nome.replace(/_\d+$/, ''), comando(dopo), senza,
                dinamica ? rispostaNascosta(f, posta.nome, salvataCome(dopo, posta, box.value), salvataCome(prima, posta, ''), dopo) : undefined);
        }
        if (dinamica && !trovate) salta('casella condizionale che nessun comando chiude');
    }

    return { provati, nonProvati };
}

// ---------- Contratto su un PG speso ----------

/**
 * Ciò che il gioco ha consumato e il comando non deve toccare: campi di stato e usi rimasti delle risorse con lo stesso massimo. Fra i
 * bonus contano quelli messi dal gioco (`messi`): gli altri li scrive il ricalcolo da un talento, e col talento se ne vanno.
 */
function statoToccato(prima: Character, trovata: Character, messi: Set<string>): string[] {
    const stato = (c: Character) => senzaVolatili({ ...c, buffs: c.buffs.filter(b => messi.has(b.id)) }) as Character;
    const [a, b] = [stato(prima), stato(trovata)];
    const da = risorse(prima), dopo = risorse(trovata);
    return [
        ...SPESI.filter(k => !isDeepStrictEqual(a[k], b[k])),
        ...(prima.hitPoints.temporary === trovata.hitPoints.temporary ? [] : ['hitPoints.temporary']),
        // Con un massimo diverso il giusto valore lo dice solo la scheda attesa
        ...[...da].flatMap(([k, r]) => dopo.get(k)?.max === r.max && dopo.get(k)!.rimasti !== r.rimasti ? ['usi ' + k.split('/')[0]] : []),
    ];
}

/**
 * Il talento alza la riserva di focalizzazione (0/1 diventa 1/2) e, tolto lui, un'app che taglia soltanto al massimo che resta ridà il punto
 * speso (1/1 invece di 0/1). È un difetto corretto: se torna ha questa chiave sola, come «ritorno focalizzazione solo tagliata al massimo» del contratto K5. Il massimo che resta è quello della scheda
 * attesa: «Svuota» toglie anche gli altri talenti (0/2 diventa 1/3, poi 1/1 invece di 0/1). Vale solo se il passo ha aggiunto tanti punti
 * quanti ne ha alzati nel massimo, e solo per il numero esatto che il taglio lascia.
 */
function soloTagliata(...schede: [prima: Character, speso: Character, trovata: Character, attesa: Character]): boolean {
    const [p, s, t, a] = schede.map(c => risorse(c).get('focalizzazione'));
    return !!p && !!s && !!t && !!a && s.max > p.max && s.rimasti - p.rimasti === s.max - p.max
        && t.max === a.max && t.max < s.max && t.rimasti > a.rimasti && t.rimasti === Math.min(t.max, s.rimasti);
}
const DI_FOCALIZZAZIONE = /^(riaperta )?spellcasting\.focusPool\.|^stato usi focalizzazione$/;

/**
 * K1 su un PG che ha già giocato: per ogni passo che aggiunge un talento si spende, si esegue il passo e lo si annulla o lo si cambia con
 * gli stessi comandi di `annullaAlPasso`. La scheda è quella spesa di prima del passo; dove il comando mette una scelta nuova, quella di
 * chi l'ha messa senza aver mai dato la prima. In più lo stato di gioco si confronta con quello di prima del passo, perché un comando
 * che cura o regala lo farebbe allo stesso modo su entrambe.
 */
export function annullaSpeso({ passi }: Pick<Costruito, 'passi'>, seme: number): EsitoContratto {
    const errori = new Set<string>();
    const provati = { speso: 0 };
    const nonProvati: Record<string, number> = {};
    const dettagli: string[] = [];

    for (const passo of passi) {
        const { azione, dopo } = passo;
        const aggiunte = vociCambiate(passo).map(i => dopo.feats[i]).filter(f => indice(passo.prima, f) < 0);
        if (!aggiunte.length) continue;
        // La chiave dice il comando e non la voce: la causa è dello stato di gioco, che è lo stesso per ogni talento
        const nota = (comando: string, diff: string[], voce = '') => {
            if (!diff.length) return;
            const errore = ['speso', comando, [...new Set(diff.map(campo))].sort().join(',')].join(' ');
            if (errori.has(errore)) return;
            errori.add(errore);
            dettagli.push('L' + azione.livello + ' ' + azione.a + ' ' + nomi(aggiunte) + (voce && ', ' + voce) + ' ' + errore + ': ' + diff.slice(0, 12).join(' | '));
        };
        const prima = spendi(passo.prima, seme);
        const messi = new Set(prima.buffs.filter(b => !daTalento(b) && !passo.prima.buffs.some(x => x.id === b.id)).map(b => b.id));
        const speso = salvata(esegui(prima, passo));
        for (const f of aggiunte) if (indice(speso, f) < 0) nota('passo', ['voce non presa']);

        const esito = percorri([{ azione, prima, dopo: speso }], ({ chiave, voce, trovata, attesa, diff }) => {
            provati.speso++;
            const tutte = trovata ? [...diff, ...statoToccato(prima, salvata(trovata), messi).map(k => 'stato ' + k)] : diff;
            if (trovata && attesa && tutte.some(d => DI_FOCALIZZAZIONE.test(d)) && soloTagliata(prima, speso, salvata(trovata), salvata(attesa))) {
                nota('focalizzazione', ['solo tagliata al massimo'], voce);
                nota(chiave, tutte.filter(d => !DI_FOCALIZZAZIONE.test(d)), voce);
            } else nota(chiave, tutte, voce);
        });
        for (const [motivo, n] of Object.entries(esito.nonProvati)) nonProvati[motivo] = (nonProvati[motivo] ?? 0) + n;
    }
    return { errori: [...errori].sort(), provati, nonProvati, dettagli };
}
