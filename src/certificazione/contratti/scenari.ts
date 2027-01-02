/**
 * Contratto K2, concessione condivisa (docs/certificazione/contratti.md, §3): una voce data da due genitori resta finché ne resta uno,
 * e la scheda è quella di chi ha preso solo quello. Gli scenari stanno fuori dai PG del piano: si costruiscono con i comandi della UI e i
 * genitori si cercano nei dati, in ogni posto in cui il selettore li offre.
 */
import { ancestries, backgrounds, classes, getFeatById, getFeats, skills } from '../../data';
import { getDeities } from '../../data/deities';
import type { LoadedFeat } from '../../data/pf2e-loader';
import type { AbilityName, Character } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import { applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, getBoostSources, getLevelUpBoostRules, previewBoostScores, toggleBoostSource,
    toggleLevelUpBoost } from '../../utils/boostActions';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection } from '../../utils/characterSelections';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { applyCharacterChoice, getChoiceSlots } from '../../utils/choiceActions';
import { calculateDedicationAdditionalChoices } from '../../utils/dedicationAnalyzer';
import { pickFeat } from '../../utils/featActions';
import { parseFeatChoices, parseGrantedItems } from '../../utils/featChoiceParsing';
import { checkSlotFeatPrerequisites, featLevelFor, getPickedFeatSource, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable,
    type FeatSlotCategory } from '../../utils/featOffers';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { clearFeatSlotType, findOpenSlotFeatIndex } from '../../utils/featSelection';
import { getFeatSlotRows } from '../../utils/featSlotRows';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import { getCharacterSkillIncreaseLevels, hasAbilityBoostAtLevel } from '../../utils/levelingSchedule';
import { resolveGrantedFeat } from '../../utils/originGrants';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { chooseEldritchArchetype, getEldritchArchetypeOptions } from '../../utils/rogueChoices';
import { applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getSkillTrainingOffer, isSkillAlreadyTrained,
    toggleSkillPick } from '../../utils/skillActions';
import { apri, derivati, differenze, slug } from '../strati/proprieta';
import { enLabels, type Passo } from '../strati/scelte';
import { CLASSI_ATTESE, type ClasseAttesa as ClasseBanco } from '../atteso.schema';
import configurazioni from '../classi.json';
import { campo, confronta, rimuovi, sceltaDelRacket, type Dormiente } from './rimozione';

export interface Scenario {
    id: string;
    tipo: 'GrantItem' | 'scelta' | 'sottoclasse' | 'racket' | 'eldritch';
    classe: ClasseBanco;
    /** Slug della voce concessa da entrambi i genitori */
    voce: string;
    soloA(): Character;
    soloB(): Character;
    entrambi(): Character;
    /** Comandi della UI. Lanciano se la UI li rifiuta. */
    togliA(c: Character): Character;
    togliB(c: Character): Character;
    /** La scheda di partenza, senza genitori */
    nessuno(): Character;
    comandi: { A: string; B: string };
    /** Comando, natura del genitore tolto e ordine di presa: la chiave del rilievo distingue le cause */
    tolto: { A: string; B: string };
    /** Voce, genitore tolto, genitore che resta e dove sta rispetto a quello: il caso preciso in cui la causa vale */
    caso: { A: string; B: string };
    /** Le scelte che la scheda conserva di proposito dopo il comando (rimozione.ts) */
    dormiente?: Dormiente;
}
type Classe = Scenario['classe'];
type Comando = (c: Character) => Character | null;

// ---------- Schede di partenza ----------

const PRIORITA: AbilityName[] = ['dex', 'int', 'cha', 'wis', 'str', 'con'];
const sottoclasse = (c: Character) => {
    const box = getFeaturePlanChoices(c, enLabels).find(b => b.id === 'classSpecialization' || b.id === 'wizard-school');
    if (!box) throw new Error('Casella di sottoclasse assente per ' + c.classId);
    return box;
};
export const conSottoclasse = (valore: string): Comando => c => {
    const box = sottoclasse(c);
    return box.options.some(o => o.value === valore) ? salva(box.select(c, valore)) : null;
};

/**
 * Le schede da cui partono gli scenari: classe e sottoclasse. Il Guerriero non ha sottoclassi, e al suo posto si sceglie o si toglie
 * l'archetipo di classe Warrior of Legend.
 */
export const PARTENZE: readonly (readonly [Classe, string])[] =
    CLASSI_ATTESE.map(k => [k, configurazioni[k].partenza] as const);
/** La divinità del Chierico: arma preferita semplice, così la dottrina del combattente e il giocatore possono dare entrambi Deadly Simplicity */
const DIVINITA = 'Pharasma';
/** Le risposte che cambiano ciò che la classe concede al 1°, e il comando che le dà */
const cambi = (classe: Classe, base: Character): { valore: string; valori: string[]; con: (valore: string) => Comando } => {
    // Il Guardiano non ha né sottoclassi né archetipi di classe
    if (classe === 'guardian') return { valore: '', valori: [], con: () => () => null };
    if (classe !== 'fighter') {
        const box = sottoclasse(base);
        return { valore: box.value, valori: box.options.map(o => o.value), con: conSottoclasse };
    }
    const [posto] = getChoiceSlots(base, 'fighterWarriorOfLegend');
    // i tipi di danno della debolezza concedono le stesse voci: ne basta uno
    return { valore: posto.value, valori: [posto.value, posto.options.find(o => o !== posto.value)!],
        con: valore => c => salva(applyCharacterChoice(c, 'fighterWarriorOfLegend', 1, [valore])) };
};

/** Stirpe, background e classe, senza sottoclasse */
export function origine(classe: Classe): Character {
    let c = salva(applyAncestrySelection(createEmptyCharacter(), ancestries.find(a => a.name === 'Human')!.id));
    // Il primo background senza talenti che la scheda accetta così com'è: la voce contesa non deve venire anche da lì
    for (const b of backgrounds) {
        const con = applyBackgroundSelection(c, b.id, undefined, undefined);
        if (con && !con.feats.length) {
            c = salva(con);
            break;
        }
    }
    c = salva(applyClassSelection(c, classes.find(x => x.name.toLowerCase() === classe)!.id));
    // come la finestra delle divinità
    const config = configurazioni[classe];
    const conDivinita = 'rotazione' in config && 'conDivinita' in config.rotazione && config.rotazione.conDivinita;
    return conDivinita ? recalculateCharacter({ ...c, deityId: getDeities().find(d => d.name === DIVINITA)!.id }) : c;
}

/** Un personaggio umano di 20° con i soli comandi della UI: aumenti e addestramenti larghi, così i selettori offrono più genitori */
export function scheda(classe: Classe, specializzazione: string, primeCaratteristiche: AbilityName[] = [], abilita = skills): Character {
    let c = specializzazione ? conSottoclasse(specializzazione)(origine(classe))! : origine(classe);
    const priorita = [...new Set([...primeCaratteristiche, ...PRIORITA])];

    const fonti = getBoostSources(c).map(f => {
        let fonte = f;
        for (const [i, a] of priorita.entries()) {
            if (fonte.selected.length >= fonte.required) break;
            if (!fonte.selected.includes(a)) fonte = toggleBoostSource(fonte, a, fonte.backgroundOptions ? Math.min(i, fonte.required - 1) : undefined);
        }
        return fonte;
    });
    const regole = { alternateAncestryBoosts: false, voluntaryFlaws: [] };
    const aumenti = boostsFromSources(fonti, c.abilityBoosts.levelUp);
    c = salva(applyAbilityBoosts(c, previewBoostScores(c, aumenti, regole), aumenti, regole));
    c = salva({ ...c, level: 20 });
    for (let l = 2; l <= 20; l++) {
        if (!hasAbilityBoostAtLevel(l)) continue;
        const { required } = getLevelUpBoostRules(c.variantRules, c.abilityBoosts.levelUp, l);
        c = salva(applyLevelUpBoosts(c, l, priorita.reduce<AbilityName[]>((presi, a) => presi.length < required ? toggleLevelUpBoost(presi, a, required) : presi, [])));
    }

    const offerta = getSkillTrainingOffer(c);
    let scelte = offerta.initialPicks;
    for (const s of abilita) {
        if (s.id !== 'lore' && scelte.filter(Boolean).length < offerta.totalSlots && !isSkillAlreadyTrained(offerta, s.name, scelte.includes(s.name))) {
            scelte = toggleSkillPick(offerta, scelte, s.name);
        }
    }
    const dati = buildSkillTraining(offerta, scelte);
    c = salva(applySkillTraining(c, dati.skills, dati.manualSkillTraining, dati.classSkillChoice));
    // Prima si allarga, poi si sale: i prerequisiti chiedono soprattutto «esperto»
    const gradi = ['trained', 'expert', 'master', 'legendary', 'untrained'];
    for (const l of getCharacterSkillIncreaseLevels(c)) {
        const prima = getSkillProficienciesBeforeIncrease(c, l);
        const grado = (nome: string) => gradi.indexOf(prima.find(s => s.name === nome)?.proficiency ?? 'untrained');
        const s = getIncreasableSkills(prima, l).sort((a, b) => grado(a.name) - grado(b.name))[0];
        if (s) c = salva(applySkillIncrease(c, l, s.name));
    }
    // Riaperta: i contenitori vuoti che la migrazione aggiunge (character.ts, archetypeDedications) ci sono già dall'inizio
    return apri(c);
}

// ---------- Selettore dei talenti ----------

interface Posto { tipo: FeatSlotCategory; livello: number }

/** Il talento, se il selettore aperto su quel posto vuoto lo offre e lo accetta */
function offerto(c: Character, { tipo, livello }: Posto, id: string): LoadedFeat | undefined {
    if (!getFeatSlotRows(c, livello).some(r => r.slot.type === tipo && !r.feat)) return undefined;
    const def = getFeatById(id);
    const feat = def && getSlotFeats([def], { character: c, category: tipo, slotCategory: tipo, level: livello,
        ancestryId: tipo === 'ancestry' ? c.ancestryId : undefined, heritageId: tipo === 'ancestry' ? c.heritageId : undefined,
        classId: tipo === 'class' ? c.classId : undefined })[0];
    if (!feat) return undefined;
    const vista = getPrerequisiteCharacter(c, livello, undefined, findOpenSlotFeatIndex(c, tipo, livello, 0))!;
    return isSlotFeatSelectable(feat, { ownedFeatIds: getOwnedFeatIds(c), aboveSlotLevel: featLevelFor(c, feat) > livello,
        prerequisitesMet: checkSlotFeatPrerequisites(feat, c, vista).met }) ? feat : undefined;
}

const prendi = (posto: Posto, id: string): Comando => c => {
    const feat = offerto(c, posto, id);
    const preso = feat && pickFeat(c, { selectionType: posto.tipo + 'Feat', selectionLevel: posto.livello, selectionSlotIndex: 0, entryIndex: null },
        { feat, source: getPickedFeatSource(feat, posto.tipo), grantedItems: parseGrantedItems(feat) });
    return preso ? salva(preso) : null;
};

const TIPI: string[] = ['ancestry', 'class', 'skill', 'general'];
const vuoti = new WeakMap<Character, Posto[]>();
const posti = (c: Character): Posto[] => {
    if (!vuoti.has(c)) vuoti.set(c, Array.from({ length: 20 }, (_, i) => i + 1).flatMap(livello => getFeatSlotRows(c, livello)
        .flatMap(r => TIPI.includes(r.slot.type) && !r.feat && r.slotIndex === 0 ? [{ tipo: r.slot.type as FeatSlotCategory, livello }] : [])));
    return vuoti.get(c)!;
};

/** Le voci che le regole di un talento danno sempre */
const concessi = (f: LoadedFeat) => [...new Set(parseGrantedItems(f)
    .flatMap(g => g.type === 'feat' && !g.predicate ? resolveGrantedFeat(g.uuid)?.id ?? [] : []))];

const voceAMano = (c: Character, { tipo, livello }: Posto, id: string) =>
    c.feats.find(f => slug(f.featId) === id && f.level === livello && f.slotType === tipo && !f.grantedBy);

const caselle = (c: Character, posto: Posto, id: string): PlanChoice[] => {
    const f = voceAMano(c, posto, id);
    return f ? getFeatPlanChoices(c, enLabels, c.feats.indexOf(f)) : [];
};
/** La casella che concede un talento, sulla voce presa a mano in quel posto */
const casella = (c: Character, posto: Posto, id: string) => caselle(c, posto, id).find(b => b.grantsFeat);
/** Sceglie la voce. Se la casella è ancora vuota prova prima le risposte dell'altra (Multifarious Muse chiede la musa, poi il talento). */
const rispondi = (posto: Posto, id: string, voce: string): Comando => c => {
    const box = casella(c, posto, id);
    const o = box?.options.find(x => slug(x.value) === voce);
    if (box && o) return salva(box.select(c, o.value));
    const altra = box && !box.options.length ? caselle(c, posto, id).find(b => !b.grantsFeat && !b.value) : undefined;
    for (const x of altra?.options ?? []) {
        const con = salva(altra!.select(c, x.value));
        if (casella(con, posto, id)?.options.some(y => slug(y.value) === voce)) return rispondi(posto, id, voce)(con);
    }
    return null;
};
/** La stessa presa sulla stessa scheda si esegue una volta: le schede non cambiano mai sul posto */
const unaVolta = (f: Comando): Comando => {
    const esiti = new WeakMap<Character, { c: Character | null }>();
    return c => {
        if (!esiti.has(c)) esiti.set(c, { c: f(c) });
        return esiti.get(c)!.c;
    };
};
const poi = (a: Comando, b: Comando): Comando => c => {
    const x = a(c);
    return x && b(x);
};

// ---------- Genitori ----------

interface Genitore {
    nome: string;
    /** Il livello da cui dà la voce: quello del suo posto, il 1° per sottoclasse e archetipo */
    livello: number;
    metti: Comando;
    togli: Record<string, Comando>;
    /** Il tipo di posto, per non svuotare insieme anche l'altro genitore */
    tipo?: FeatSlotCategory;
    /** Per i talenti presi in un posto: la voce stessa, o chi la concede sempre, o chi la concede dalla casella */
    talento?: string;
    casella?: boolean;
    dormiente?: Dormiente;
}

const talenti = new Map<string, Genitore>();
/** Un talento nel suo posto, con l'eventuale risposta che concede la voce. `id` uguale alla voce: la copia presa a mano. */
export function talento(posto: Posto, id: string, risposta?: string): Genitore {
    const chiave = [posto.tipo, posto.livello, id, risposta].join('/');
    if (!talenti.has(chiave)) talenti.set(chiave, nuovoTalento(posto, id, risposta));
    return talenti.get(chiave)!;
}
function nuovoTalento(posto: Posto, id: string, risposta?: string): Genitore {
    const togliVoce = (daRiga: boolean): Comando => c => {
        const f = voceAMano(c, posto, id);
        const senza = f && rimuovi(c, f, daRiga);
        return senza ? salva(senza) : null;
    };
    return {
        nome: id + (risposta ? '=' + risposta : '') + '@' + posto.tipo + posto.livello, livello: posto.livello, tipo: posto.tipo, talento: id, casella: !!risposta,
        metti: unaVolta(risposta ? poi(talento(posto, id).metti, rispondi(posto, id, risposta)) : prendi(posto, id)),
        togli: {
            riga: togliVoce(true), posto: togliVoce(false),
            svuota: c => {
                const senza = clearFeatSlotType(c, posto.tipo);
                return senza && salva(senza);
            },
        },
    };
}

// ---------- Prerequisiti ----------

/** Un talento con ciò che va preso prima perché il selettore lo offra: niente, se la scheda di partenza lo offre già */
interface Fonte { id: string; pre: string[]; risposta?: string }

let perNome: Map<string, LoadedFeat> | undefined;
/** I talenti che i prerequisiti chiedono per nome, dal più lontano: la Dedizione, e prima ciò che lei stessa chiede */
function richiesti(f: LoadedFeat, visti = new Set([f.id])): string[] {
    perNome ??= new Map(getFeats().map(x => [x.name.toLowerCase(), x]));
    return f.prerequisites.flatMap(testo => testo.split(/[;,]/)).flatMap(testo => {
        const p = perNome!.get(testo.trim().toLowerCase());
        if (!p || visti.has(p.id)) return [];
        visti.add(p.id);
        return [...richiesti(p, visti), p.id];
    });
}

const preparate = new WeakMap<Character, Map<string, Character | null>>();
/** La partenza comune ai due genitori: i loro prerequisiti, ciascuno preso col selettore nel posto più basso che lo offre */
function preparata(base: Character, ids: string[]): Character | null {
    if (!ids.length) return base;
    if (!preparate.has(base)) preparate.set(base, new Map());
    const note = preparate.get(base)!, chiave = ids.join();
    if (!note.has(chiave)) {
        const c = preparata(base, ids.slice(0, -1)), id = ids[ids.length - 1];
        const p = c && posti(c).find(x => offerto(c, x, id));
        note.set(chiave, !c || c.feats.some(f => slug(f.featId) === id) ? c : p ? prendi(p, id)(c) : null);
    }
    return note.get(chiave)!;
}

/** Il talento come fonte per quella scheda; `undefined` se nessun posto lo offre, neppure dopo i suoi prerequisiti */
function fonteDi(base: Character, f: LoadedFeat): Fonte | undefined {
    if (!fonti.has(base)) fonti.set(base, new Map());
    const note = fonti.get(base)!;
    if (!note.has(f.id)) note.set(f.id, [[], richiesti(f)].map(pre => ({ id: f.id, pre })).find(({ pre }) => {
        const c = preparata(base, pre);
        return c && posti(c).some(x => offerto(c, x, f.id));
    }));
    return note.get(f.id);
}
const fonti = new WeakMap<Character, Map<string, Fonte | undefined>>();

/** Il primo posto libero in cui il selettore offre il genitore e la scheda riceve davvero la voce */
function primo(c: Character, liberi: Posto[], voce: string, id: string, risposta?: string): Genitore | undefined {
    for (const p of liberi) {
        if (!offerto(c, p, id)) continue;
        const g = talento(p, id, risposta);
        if (g.metti(c)?.feats.some(f => slug(f.featId) === voce)) return g;
        if (risposta) return undefined;
    }
    return undefined;
}

function crea(tipo: Scenario['tipo'], classe: Classe, voce: string, base: Character, A: Genitore, B: Genitore): Scenario[] {
    const soloA = A.metti(base), soloB = B.metti(base);
    const entrambi = soloA && B.metti(soloA);
    // Il selettore non offre B dopo A (voce già presa): quell'ordine non esiste per il giocatore
    if (!soloA || !soloB || !entrambi) return [];
    const esegui = (nome: string, g: Genitore, comando: string) => (c: Character) => {
        const senza = g.togli[comando](c);
        if (!senza) throw new Error('togliere ' + nome + ' dal comando ' + comando + ' rifiutato');
        return senza;
    };
    // «Svuota» vuota tutti i posti del tipo: con un prerequisito o l'altro genitore lì dentro non toglie il solo genitore
    const comandi = (g: Genitore, altro: Genitore) => Object.keys(g.togli).filter(k => k !== 'svuota'
        || (g.tipo !== altro.tipo && !base.feats.some(f => !f.grantedBy && f.slotType === g.tipo)));
    const natura = (g: Genitore) => !g.talento ? '' : g.talento === voce ? ' copia a mano' : g.casella ? ' casella' : ' talento';
    const nudo = (g: Genitore) => g.nome.replace(/@[a-z]+\d+$/, '');
    const caso = (via: Genitore, resta: Genitore) => voce + ' via ' + nudo(via) + ' resta ' + nudo(resta)
        + (resta.livello > via.livello ? ' più in alto' : resta.livello < via.livello ? ' più in basso' : ' allo stesso livello');
    const [dA, dB] = [comandi(A, B), comandi(B, A)];
    return Array.from({ length: Math.max(dA.length, dB.length) }, (_, i) => {
        const [a, b] = [dA[i % dA.length], dB[i % dB.length]];
        return {
            id: [classe, tipo, voce, A.nome + ' poi ' + B.nome, a + '/' + b].join(' '), tipo, classe, voce,
            soloA: () => soloA, soloB: () => soloB, entrambi: () => entrambi, nessuno: () => base,
            togliA: esegui('A', A, a), togliB: esegui('B', B, b), comandi: { A: a, B: b },
            tolto: { A: a + natura(A) + ' presa prima', B: b + natura(B) + ' presa dopo' }, caso: { A: caso(A, B), B: caso(B, A) }, dormiente: A.dormiente ?? B.dormiente,
        };
    });
}

/** Le coppie che nessuno scenario prova, con il motivo. Per coppia e non a contatore: gli scenari si possono generare più volte. */
const fuori = new Map<string, string>();
const escludi = (classe: Classe, voce: string, a: string, b: string, motivo: string) => { fuori.set([classe, voce, ...[a, b].sort()].join(' '), motivo); };
const haVoce = (c: Character, voce: string) => c.feats.some(f => slug(f.featId) === voce);

/** I due ordini di presa, ciascuno con ciascuno dei due nel posto più basso. Si parte dalla scheda con i prerequisiti di entrambi. */
function coppia(tipo: Scenario['tipo'], classe: Classe, voce: string, senza: Character, a: Fonte, b: Fonte): Scenario[] {
    const nome = (f: Fonte) => f.id + (f.risposta ? '=' + f.risposta : '');
    const base = preparata(senza, [...new Set([...a.pre, ...b.pre])]);
    if (!base || haVoce(base, voce)) {
        escludi(classe, voce, nome(a), nome(b), base ? 'un prerequisito dà già la voce' : 'prerequisiti che non si possono avere insieme');
        return [];
    }
    const liberi = posti(base);
    const altri = (g: Genitore) => liberi.filter(p => !g.nome.endsWith('@' + p.tipo + p.livello));
    const visti = new Set<string>();
    const trovati = [[a, b], [b, a]].flatMap(([basso, alto]) => {
        const x = primo(base, liberi, voce, basso.id, basso.risposta);
        const y = x && primo(base, altri(x), voce, alto.id, alto.risposta);
        if (!x || !y || visti.has([x.nome, y.nome].sort().join())) return [];
        visti.add([x.nome, y.nome].sort().join());
        return [...crea(tipo, classe, voce, base, x, y), ...crea(tipo, classe, voce, base, y, x)];
    });
    if (!trovati.length) escludi(classe, voce, nome(a), nome(b), 'il selettore non dà i due insieme');
    return trovati;
}

// ---------- Elenco ----------

/**
 * I genitori che il selettore offre a quella scheda, subito o dopo i loro prerequisiti: fissi per voce, e talenti con una casella che
 * concede. Fuori le voci ripetibili: ogni fonte ne dà una propria copia, quindi non sono condivise.
 */
function genitori(base: Character) {
    if (!cercati.has(base)) cercati.set(base, cercaGenitori(base));
    return cercati.get(base)!;
}
const cercati = new WeakMap<Character, ReturnType<typeof cercaGenitori>>();
function cercaGenitori(base: Character) {
    const unica = (v: string) => !!getFeatById(v) && !isRepeatableFeat(getFeatById(v)!);
    const fissi = new Map<string, Fonte[]>();
    /** Talenti che danno la voce ma che nessun posto offre a questa scheda, neppure dopo i loro prerequisiti */
    const assenti = new Map<string, string[]>();
    const conCasella: (Fonte & { voci: string[] })[] = [];
    for (const f of getFeats()) {
        const voci = concessi(f).filter(unica);
        const domande = parseFeatChoices(f).length > 0 && parseGrantedItems(f).some(g => !resolveGrantedFeat(g.uuid));
        if (!voci.length && !domande) continue;
        const da = fonteDi(base, f);
        for (const v of voci) {
            if (da) fissi.set(v, [...fissi.get(v) ?? [], da]);
            else assenti.set(v, [...assenti.get(v) ?? [], f.id]);
        }
        if (!da || !domande) continue;
        const partenza = preparata(base, da.pre)!, p = posti(partenza).find(x => offerto(partenza, x, f.id))!;
        const preso = prendi(p, f.id)(partenza);
        const box = preso && casella(preso, p, f.id);
        if (box) conCasella.push({ ...da, voci: box.options.map(o => slug(o.value)).filter(unica) });
    }
    return { fissi, assenti, conCasella };
}

function* perTalentiFissi(classe: Classe, base: Character): Generator<Scenario> {
    const { fissi, assenti } = genitori(base);
    for (const voce of new Set([...fissi.keys(), ...assenti.keys()])) {
        const elenco = fissi.get(voce) ?? [], mai = assenti.get(voce) ?? [];
        const aMano = fonteDi(base, getFeatById(voce)!);
        for (const [i, a] of elenco.entries()) {
            for (const b of elenco.slice(i + 1)) yield* coppia('GrantItem', classe, voce, base, a, b);
            if (aMano) yield* coppia('GrantItem', classe, voce, base, a, aMano);
            else escludi(classe, voce, a.id, voce, 'la voce non si può prendere a mano');
        }
        for (const [i, a] of mai.entries()) {
            for (const b of [...mai.slice(i + 1), ...elenco.map(f => f.id), voce]) escludi(classe, voce, a, b, 'un genitore mai offerto alla classe e alla stirpe della scheda');
        }
    }
}

function* perCaselle(classe: Classe, base: Character): Generator<Scenario> {
    const { fissi, conCasella } = genitori(base);
    const primoDi = (id: string, voce: string) => {
        const [g, ...altri] = fissi.get(voce) ?? [];
        for (const x of altri) escludi(classe, voce, id + '=' + voce, x.id, 'casella provata con il primo genitore fisso della voce');
        return g;
    };
    // Cambiare la risposta toglie la voce e lascia il talento: la partenza ha già la casella, con un'altra risposta
    for (const { id, pre, voci } of conCasella) {
        for (const voce of voci) {
            const g = primoDi(id, voce);
            const inizio = g && preparata(base, [...new Set([...pre, ...g.pre])]);
            const p = inizio && !haVoce(inizio, voce) ? posti(inizio).find(x => offerto(inizio, x, id)) : undefined;
            const altra = p && voci.find(v => v !== voce && !fissi.has(v) && talento(p, id, v).metti(inizio!));
            const partenza = altra && talento(p, id, altra).metti(inizio!);
            const B = partenza && primo(partenza, posti(partenza), voce, g.id);
            if (!B) {
                if (g) escludi(classe, voce, id + '→' + voce, g.id, 'il selettore non dà i due insieme');
                continue;
            }
            const A: Genitore = { nome: id + ':' + altra + '→' + voce, livello: p!.livello, tipo: p!.tipo, metti: unaVolta(rispondi(p!, id, voce)),
                togli: { risposta: rispondi(p!, id, altra!) } };
            yield* [...crea('scelta', classe, voce, partenza!, A, B), ...crea('scelta', classe, voce, partenza!, B, A)];
        }
    }
    for (const { id, pre, voci } of conCasella) {
        const con = (risposta: string): Fonte => ({ id, pre, risposta });
        // Ogni voce che ha anche un genitore fisso, col primo (i fissi fra loro sono tutti sopra); poi, per la prima voce che riesce,
        // un'altra casella e la copia a mano: il talento che sta nella casella non cambia i comandi. Le altre si contano fuori.
        for (const voce of voci) {
            const g = primoDi(id, voce);
            if (g) yield* coppia('scelta', classe, voce, base, con(voce), g);
        }
        for (const x of conCasella) {
            let fatta = false;
            for (const voce of x.id > id ? voci.filter(v => x.voci.includes(v)) : []) {
                if (fatta) {
                    escludi(classe, voce, id + '=' + voce, x.id + '=' + voce, 'due caselle provate con la prima voce che riesce');
                    continue;
                }
                const due = coppia('scelta', classe, voce, base, con(voce), { id: x.id, pre: x.pre, risposta: voce });
                yield* due;
                fatta = !!due.length;
            }
        }
        let fatta = false;
        for (const voce of voci) {
            if (fatta) {
                escludi(classe, voce, id + '=' + voce, voce, 'casella e copia a mano provate con la prima voce che riesce');
                continue;
            }
            const aMano = fonteDi(base, getFeatById(voce)!);
            const due = aMano ? coppia('scelta', classe, voce, base, con(voce), aMano) : [];
            if (!aMano) escludi(classe, voce, id + '=' + voce, voce, 'la voce non si può prendere a mano');
            yield* due;
            fatta = !!due.length;
        }
    }
}

/**
 * Per il contratto K1, i talenti con una domanda che si apre solo con una certa risposta (`showWhen`): i passi che la aprono e la
 * riempiono, su ogni scheda che può prenderli. I PG del piano non danno per forza quella risposta. `esclusi`: i talenti mai offerti.
 */
export function domandeDipendenti(base: Character) {
    const casi: { nome: string; passi: Passo[] }[] = [], esclusi: string[] = [];
    for (const f of getFeats()) {
        const domande = [...parseFeatChoices(f), ...calculateDedicationAdditionalChoices(f, base)].filter(d => d.showWhen);
        if (!domande.length) continue;
        const da = fonteDi(base, f);
        const partenza = da && preparata(base, da.pre)!;
        const p = partenza && posti(partenza).find(x => offerto(partenza, x, f.id))!;
        const preso = p && prendi(p, f.id)(partenza);
        const box = (c: Character, flag: string) => caselle(c, p!, f.id).find(b => b.id.endsWith('-' + flag));
        for (const { flag, showWhen } of domande) {
            const apre = preso ? box(preso, showWhen!.flag) : undefined;
            const aperta = apre?.options.some(o => o.value === showWhen!.value) ? salva(apre.select(preso!, showWhen!.value)) : undefined;
            const dipendente = aperta && box(aperta, flag);
            const valore = dipendente?.options[0]?.value;
            if (!preso || !aperta || !valore) {
                esclusi.push(f.id + '/' + flag);
                continue;
            }
            const passo = (x: string, prima: Character, dopo: Character): Passo => ({ prima, dopo,
                azione: { a: 'scelta', livello: base.level, copia: 0, riservati: [], scelta: { fonte: f.name, flag: x, valore: null, variante: 0 } } });
            casi.push({ nome: f.id + '/' + flag, passi: [passo(showWhen!.flag, preso!, aperta), passo(flag, aperta, salva(dipendente.select(aperta, valore)))] });
        }
    }
    return { casi, esclusi };
}

/** Quante coppie di genitori restano fuori dagli scenari già generati, per classe e motivo */
export function coppieFuori(): Record<string, number> {
    const conti: Record<string, number> = {};
    for (const [coppia, motivo] of fuori) {
        const chiave = coppia.split(' ')[0] + ' ' + motivo;
        conti[chiave] = (conti[chiave] ?? 0) + 1;
    }
    return conti;
}

/** La sottoclasse concede la voce, che si può avere anche a mano o da una casella con un'altra sottoclasse */
function* perSottoclasse(classe: Classe, tipo: 'sottoclasse' | 'racket', base: Character, asse = cambi(classe, base)): Generator<Scenario> {
    const { valori, con } = asse;
    const { fissi, conCasella } = genitori(base);
    const schede = new Map(valori.map(v => [v, con(v)(base)!]));
    for (const da of valori) for (const a of valori) {
        if (a === da) continue;
        const inizio = schede.get(da)!;
        // Per le dottrine ogni fonte di Domain Initiate dà una propria copia. Restano intatti racket e muse.
        const voci = schede.get(a)!.feats.filter(f => f.grantedBy && !haVoce(inizio, slug(f.featId))
            && !(classe === 'cleric' && isRepeatableFeat(getFeatById(f.featId)!)))
            .map(f => slug(f.featId));
        for (const voce of voci) {
            const A: Genitore = { nome: da + '→' + a, livello: 1, metti: unaVolta(con(a)), togli: { sottoclasse: con(da) } };
            const altri: Fonte[] = [{ id: voce, pre: [] }, ...fissi.get(voce) ?? [], ...conCasella.map(x => ({ id: x.id, pre: x.pre, risposta: voce }))];
            for (const { id, pre, risposta } of altri) {
                const partenza = preparata(inizio, pre);
                // La Dedizione di un archetipo di classe prende il posto di classe del 2° e sostituisce il talento che c'è
                // (classArchetypeDedication.ts, decisione D2 del 2026-11-08): il prerequisito messo lì se ne va con la sottoclasse
                const conA = partenza && A.metti(partenza);
                if (conA && pre.some(x => !haVoce(conA, x))) {
                    escludi(classe, voce, A.nome, id, 'la sottoclasse sostituisce un prerequisito');
                    continue;
                }
                const cerca = (liberi: Posto[]) => partenza && !haVoce(partenza, voce) ? primo(partenza, liberi, voce, id, risposta) : undefined;
                let B = partenza && cerca(posti(partenza));
                // Per lo stesso motivo l'altro genitore, se finisce in quel posto, va cercato in uno che la Dedizione non prende
                const suo = B, preso = suo && conA?.feats.some(f => f.grantedBy && f.level === suo.livello && f.slotType === suo.tipo && slug(f.featId) !== id);
                if (suo && preso && ['cleric', 'fighter', 'gunslinger', 'investigator'].includes(classe)) {
                    B = cerca(posti(partenza!).filter(p => p.tipo !== suo.tipo || p.livello !== suo.livello));
                    if (!B) {
                        escludi(classe, voce, A.nome, id, 'la sottoclasse prende l’unico posto dell’altro genitore');
                        continue;
                    }
                }
                const due = B ? [...crea(tipo, classe, voce, partenza!, A, B), ...crea(tipo, classe, voce, partenza!, B, A)] : [];
                // Una casella che lì non offre la voce non ne è un genitore: niente coppia da contare
                if (!due.length && !risposta) escludi(classe, voce, A.nome, id, 'il selettore non dà la voce con la sottoclasse di partenza');
                yield* due;
            }
        }
    }
}

/** La Dedizione dell'archetipo del Truffatore Mistico, data anche da un posto di classe o da Multitalented */
function perArchetipo(ladro: Character): Scenario[] {
    const trucco = 'racket_eldritch_trickster';
    const base = conSottoclasse(trucco)(ladro)!;
    const scegli = (id: string): Comando => c => id === '' || getEldritchArchetypeOptions(c).some(o => o.id === id) ? salva(chooseEldritchArchetype(c, id)) : null;
    return getEldritchArchetypeOptions(base).flatMap(({ id }) => {
        const voce = id + '-dedication';
        const conScelta = scegli(id)(base)!;
        const casi: [Character, Genitore][] = [
            [base, { nome: 'archetipo ' + id, livello: 1, metti: scegli(id), togli: { archetipo: scegli('') } }],
            [ladro, { nome: 'racket con archetipo ' + id, livello: 1, metti: poi(conSottoclasse(trucco), scegli(id)),
                togli: { racket: conSottoclasse(sottoclasse(ladro).value) }, dormiente: sceltaDelRacket(conScelta) }],
        ];
        return casi.flatMap(([partenza, A]) => {
            const liberi = posti(partenza);
            return [primo(partenza, liberi, voce, voce), primo(partenza, liberi, voce, 'multitalented', voce)]
                .flatMap(B => B ? [...crea('eldritch', 'rogue', voce, partenza, A, B), ...crea('eldritch', 'rogue', voce, partenza, B, A)] : []);
        });
    });
}

let elenco: Scenario[] | undefined;
export function scenari(): Scenario[] {
    if (elenco) return elenco;
    const schede = partenze();
    return elenco = TIPI_SCENARIO.flatMap(t => [...genera(t, schede)]);
}
export type Partenze = [Classe, Character][];
export const partenze = (classi: readonly Classe[] = CLASSI_ATTESE): Partenze =>
    PARTENZE.filter(([classe]) => classi.includes(classe)).map(([classe, specializzazione]) => [classe, scheda(classe, specializzazione)]);
export const TIPI_SCENARIO: Scenario['tipo'][] = ['racket', 'eldritch', 'sottoclasse', 'GrantItem', 'scelta'];
/** Gli scenari di un tipo, costruiti solo man mano che si chiedono */
export function* genera(tipo: Scenario['tipo'], schede: Partenze = partenze()): Generator<Scenario> {
    for (const [classe, base] of schede) {
        if (tipo === 'GrantItem' || tipo === 'scelta') yield* diClasse(tipo, classe, base);
        else if (tipo === 'eldritch') yield* classe === 'rogue' ? perArchetipo(base) : [];
        else if ((tipo === 'racket') === (classe === 'rogue')) {
            yield* perSottoclasse(classe, tipo, base);
            // La scuola e la tesi sono scelte indipendenti. La concessione
            // condivisibile di Familiar viene dalla seconda.
            if (classe === 'wizard') {
                const tesi = (pg: Character) => getFeaturePlanChoices(pg, enLabels).find(b => b.id === 'wizard-thesis')!;
                const box = tesi(base);
                yield* perSottoclasse(classe, tipo, base, {
                    valore: box.value, valori: box.options.map(o => o.value),
                    con: valore => c => salva(tesi(c).select(c, valore)),
                });
            }
        }
    }
}
export const diClasse = (tipo: 'GrantItem' | 'scelta', classe: Classe, base: Character) => (tipo === 'scelta' ? perCaselle : perTalentiFissi)(classe, base);

// ---------- Contratto ----------

/** L'ordine delle voci dice solo quale genitore è stato preso prima: qui non conta */
const ordinate = new WeakMap<Character, Character>();
const inOrdine = (c: Character): Character => {
    if (!ordinate.has(c)) ordinate.set(c, { ...c, feats: [...c.feats].sort((a, b) => a.level - b.level || (a.slotType ?? '').localeCompare(b.slotType ?? '')
        || slug(a.featId).localeCompare(slug(b.featId)) || (a.grantedBy ?? '').localeCompare(b.grantedBy ?? '')) });
    return ordinate.get(c)!;
};

/** La scheda senza la voce né ciò che la voce concede, ricalcolata */
function senzaVoce(c: Character, voce: string): Character {
    const via = new Set([voce]);
    for (let n = 0; n !== via.size;) {
        n = via.size;
        for (const f of c.feats) if (f.grantedBy && via.has(slug(f.grantedBy))) via.add(slug(f.featId));
    }
    return recalculateCharacter({ ...c, feats: c.feats.filter(f => !via.has(slug(f.featId)) && !(f.grantedBy && via.has(slug(f.grantedBy)))) });
}

/** Separa la causa del rilievo (la `voce` di eccezioni.json) dal caso preciso, che deve stare fra i suoi `casi` */
export const CASO = ' | ';

/**
 * I rilievi dello scenario: «scenario <tipo> <comando, natura e ordine del genitore tolto> <motivo> | <voce> via <genitore tolto> resta
 * <genitore rimasto> <più in alto, più in basso o allo stesso livello>».
 */
export function concessioneCondivisa(s: Scenario): string[] {
    const errori = new Set<string>();
    const insieme = s.voce + ' da ' + s.caso.A.slice((s.voce + ' via ').length);
    const segnala = (comando: string, motivo: string, caso = insieme) => errori.add(['scenario', s.tipo, comando, motivo].join(' ') + CASO + caso);
    // Le copie che valgono: nel salvataggio ne possono restare due, «ma l'effetto si applica una volta sola» (redundantFeatCopies.ts)
    const copie = (c: Character) => getEffectiveFeats(c).filter(f => slug(f.featId) === s.voce);
    const solo = (nome: string, c: Character) => {
        const n = copie(c).length;
        if (n !== 1) segnala(nome, n ? 'voce doppia' : 'voce assente');
        return n === 1 ? copie(c)[0].level : Infinity;
    };
    const uguali = (comando: string, trovata: () => Character, attesa: Character, copieAttese: number, caso?: string) => {
        let c: Character;
        try {
            c = trovata();
        } catch (e) {
            segnala(comando, (e as Error).message, caso);
            return;
        }
        const n = copie(c).length;
        if (n !== copieAttese) {
            segnala(comando, n < copieAttese ? 'voce persa' : n > 1 ? 'voce doppia' : 'voce rimasta', caso);
            // Il resto della scheda si confronta lo stesso: senza la voce da tutte e due le parti, un secondo danno resta visibile
            [c, attesa] = [senzaVoce(c, s.voce), senzaVoce(attesa, s.voce)];
        }
        const diff = confronta(inOrdine(c), inOrdine(attesa), s.dormiente);
        if (diff.length) segnala(comando, [...new Set(diff.map(campo))].sort().join(','), caso);
    };
    const { A, B } = s.comandi;
    const entrambi = s.entrambi();
    const primoLivello = Math.min(solo('presa', s.soloA()), solo('presa', s.soloB()));
    // Solo Diehard di Warrior of Legend si rigenera sotto la soglia dell'altra copia.
    if (solo('presa di entrambi', entrambi) > primoLivello && copie(entrambi).length === 1) {
        const leggenda = s.classe === 'fighter' && s.tipo === 'sottoclasse' && s.voce === 'diehard';
        if (!leggenda || copie(salva({ ...entrambi, level: primoLivello })).length !== 1)
            segnala('presa di entrambi', 'livello del genitore più alto');
    }
    if (copie(s.nessuno()).length) segnala('partenza', 'voce già presente');
    // La copia in più resta nel salvataggio, ma i valori sono quelli di chi ne ha una sola
    const [valida] = copie(entrambi);
    const una = { ...entrambi, feats: entrambi.feats.filter(f => slug(f.featId) !== s.voce || f === valida) };
    if (valida && una.feats.length < entrambi.feats.length) {
        const diff = differenze(derivati(entrambi), derivati(recalculateCharacter(una)), 'derivati').filter(via => !/talenti|feats/i.test(via));
        if (diff.length) segnala('presa di entrambi', [...new Set(diff.map(campo))].sort().join(','));
    }
    uguali(s.tolto.A, () => s.togliA(entrambi), s.soloB(), 1, s.caso.A);
    uguali(s.tolto.B, () => s.togliB(entrambi), s.soloA(), 1, s.caso.B);
    uguali(A + ' e ' + B, () => s.togliB(s.togliA(entrambi)), s.nessuno(), 0);
    uguali(B + ' e ' + A, () => s.togliA(s.togliB(entrambi)), s.nessuno(), 0);
    return [...errori].sort();
}
