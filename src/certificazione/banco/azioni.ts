/** Il copione è serializzabile. Le scelte aperte hanno un indice di variante, mai un id del loader. */
import type { AbilityName } from '../../types';
import { magiaArchetipo } from './magiaArchetipo';
import { aumentiDellOrigine, profiliDivini } from './assi';
import classi from '../classi.json';
import type { Personaggio, Piano, SceltaPiano, TipoPosto } from './piano';

/** Il copione conserva il nome Foundry. Il menu e la scheda mostrano il nome breve della linea, della metodologia o dell'archetipo. */
export const nomeNelMenu = (nome: string) => nome === 'Palatine Detective' ? 'Esoterica'
    : nome.replace(/^Bloodline: /, '').replace(/(.) Methodology$/, '$1');

/** La casella delle formule delle Scienze Alchemiche: la tiene solo la finestra dell'Investigatore */
export const FORMULA_METODOLOGIA = 'investigator-formula';

/** Palatine Detective: gli incantesimi innati oltre il primo, col livello da cui ci sono (il primo è nella ChoiceSet) */
const ESOTERICI: Record<string, [string, number][]> = {
    'Esoteric Spellcasting': [['spell2', 6], ['spell3', 8]], 'Greater Esoteric Spellcasting': [['spell5', 12], ['spell6', 14]],
};

/** L'abilità che fa scegliere la sottoclasse, con la casella o il campo dell'app che la tiene */
const ABILITA_DI_SOTTOCLASSE: Record<string, string> = {
    'Way of the Pistolero': 'pistoleroSkill', 'Empiricism Methodology': 'empiricism-skill', 'Palatine Detective': 'esoterica-skill',
};

type Comando =
    | { a: 'nuovo' | 'stirpe' | 'background' | 'classe' | 'retaggio' | 'talento retaggio' | 'specializzazione'; nome: string }
    | { a: 'aumenti iniziali'; chiave: AbilityName; stirpe: AbilityName[]; background: AbilityName[]; liberi: AbilityName[];
        /** I difetti della stirpe: la sessione non li sceglie, ma chi calcola i modificatori li toglie. Assente: nessuno. */
        difetti?: AbilityName[]; abilitaBackground?: string }
    // Tutte le caselle vuote di retaggio e background, come `lingue`. `minime`: quante i dati ne chiedono di sicuro.
    | { a: 'origine'; minime: number; variante: number; riservate: string[] }
    | { a: 'aumenti'; nomi: AbilityName[] }
    | { a: 'addestramento'; nomi: string[]; completa: boolean; riservate: string[] }
    | { a: 'abilità'; nome?: string; grado?: string; riservate: string[] }
    // L'aumento in più di Stylish Tricks: una casella del pannello di classe per il 3°, il 7° e il 15°
    | { a: 'abilità extra'; nome: string; grado: string }
    | { a: 'talento'; posto: TipoPosto; nome: string; alternative?: string[] }
    | { a: 'concessione'; nome: string; copia: number }
    | { a: 'sostituzioni'; nome: string; copia: number; minime: number; riservate: string[] }
    | { a: 'scelta'; scelta: SceltaPiano; copia: number; riservati: string[] }
    | { a: 'intelligenza' | 'lingue' | 'livello' | 'salva' }
    // `giro`: da dove si parte nell'elenco offerto, perché ogni Bardo impari incantesimi diversi. Assente: dal primo.
    | { a: 'repertorio'; giro?: number }
    | { a: 'firma'; variante: number; limite?: number }
    | { a: 'incantesimo'; nome: string; rango: number }
    // Chierico: la divinità, la santificazione che lei lascia scegliere, e gli incantesimi preparati in ogni slot
    | { a: 'divinità'; nome: string }
    | { a: 'santità'; valore: string }
    | { a: 'preparati' }
    // Una casella di classe del piano (fonte divina, abilità della divinità o della classe, Combat Flexibility). Senza valore decide la variante
    | { a: 'privilegio'; casella: string; fonte?: string; valore?: string; variante: number; riservati: string[]; alternative?: string[] }
    // Le finestre di scelta del Guerriero
    | { a: 'scelta classe'; tipo: 'fighterWeaponGroup' | 'fighterWeaponLegend' | 'fighterWarriorOfLegend'; valore: string }
    // Contratto K5 (contratti/stato.ts). I copioni del piano non la usano.
    | { a: 'spendi'; seme: number }
    // Contratto K7 (contratti/oggetti.ts). I copioni del piano non la usano.
    | { a: 'equipaggia'; tipo: 'armatura' | 'arma'; nome: string };

export type Azione = Comando & { livello: number };
export type Copione = Azione[];

const attributi: AbilityName[] = ['dex', 'con', 'wis', 'cha', 'str', 'int'];

// Umano e Tomb Born (Des, Cos libera). Due incrementi di Cos per Fast Recovery.
// I minimi della Dedizione hanno precedenza nel comporre le altre due serie di aumenti.
function iniziali(p: Personaggio, classe: string): Extract<Comando, { a: 'aumenti iniziali' }> {
    const chiave = attributi.find(a => a === (p.chiave ?? classi[classe.toLowerCase() as keyof typeof classi]?.chiave));
    if (!chiave) throw new Error(`${p.id}: chiave sconosciuta ${p.chiave}`);
    if (p.assi) {
        const scelti = aumentiDellOrigine(p.assi.origine, chiave, p.caratteristicheMinime);
        if (!scelti) throw new Error(`${p.id}: minimi incompatibili con ${p.assi.origine.stirpe}`);
        return { a: 'aumenti iniziali', ...scelti, abilitaBackground: p.assi.origine.abilitaBackground, difetti: p.assi.origine.aumentiStirpe.difetti };
    }
    if (p.origine) return { a: 'aumenti iniziali', chiave, ...p.origine.aumenti };
    const minimi: Record<string, number> = { ...p.caratteristicheMinime, con: Math.max(2, p.caratteristicheMinime.con ?? 0) };
    const background: AbilityName[] = ['dex', 'con'];
    // Il Truffatore deve qualificarsi con Des prima di poter scegliere la chiave della Dedizione.
    const chiavePrima = p.sottoclasse === 'Eldritch Trickster' ? 'dex' : chiave;
    const manca = (a: AbilityName) => (minimi[a] ?? 0) - Number(a === chiavePrima) - Number(background.includes(a));
    const priorita = [...new Set([chiave, ...attributi])];
    const stirpe = [...priorita].sort((a, b) => manca(b) - manca(a)).slice(0, 2);
    const residuo = (a: AbilityName) => manca(a) - Number(stirpe.includes(a));
    const liberi = [...priorita].sort((a, b) => residuo(b) - residuo(a)).slice(0, 4);
    if (attributi.some(a => residuo(a) > Number(liberi.includes(a)))) throw new Error(`${p.id}: minimi incompatibili`);
    return { a: 'aumenti iniziali', chiave, stirpe, background, liberi };
}

export function copione(classe: string, p: Personaggio): Copione {
    const azioni: Copione = [];
    let livello = 1;
    const aggiungi = (comando: Comando) => azioni.push({ ...comando, livello });
    const piano = classi[classe.toLowerCase() as keyof typeof classi];
    const origine = p.assi?.origine ?? p.origine;
    const profilo = p.assi?.profilo;
    aggiungi({ a: 'nuovo', nome: p.id });
    aggiungi({ a: 'stirpe', nome: origine?.stirpe ?? 'Human' });
    aggiungi({ a: 'background', nome: origine?.background ?? 'Tomb Born' });
    aggiungi({ a: 'classe', nome: classe });
    aggiungi({ a: 'retaggio', nome: origine?.retaggio ?? 'Versatile Human' });
    if (p.assi?.culto) aggiungi({ a: 'divinità', nome: p.assi.culto });
    if (profilo) {
        aggiungi({ a: 'divinità', nome: profilo.dio });
        if (profilo.sceltaSantita) aggiungi({ a: 'santità', valore: profilo.santita });
    }

    const riservati = [...p.posti, ...p.concessi].map(t => t.talento);
    const rimaste = new Set(p.scelte);
    const privilegio = (casella: string, valore?: string, variante = 0, alternative?: string[]) => aggiungi({
        ...(alternative?.length ? { alternative } : {}),
        a: 'privilegio', casella, ...(valore ? { valore } : {}), variante, riservati: valore ? [] : riservati,
    });
    // Il Guerriero non ha una casella di sottoclasse: Warrior of Legend si accende con la scelta della debolezza
    const debolezza = p.scelte.find(s => s.fonte === 'Warrior of Legend');
    const scuola = p.assi?.scuola;
    if (scuola) {
        privilegio('wizard-school', scuola.id, 0, scuola.alternative?.map(x => x.id));
        if (scuola.tesi) privilegio('wizard-thesis', scuola.tesi);
        if (scuola.tesi === 'experimental-spellshaping') privilegio('wizard-exp-feat');
        const extra = p.scelte.find(x => x.fonte === p.sottoclasse && x.flag === 'feat');
        if (extra) {
            privilegio('wizard-umt-feat', undefined, extra.variante);
            privilegio('wizard-umt-spell', undefined, extra.variante);
            rimaste.delete(extra);
        }
    } else if (debolezza) {
        aggiungi({ a: 'scelta classe', tipo: 'fighterWarriorOfLegend', valore: debolezza.valore! });
        rimaste.delete(debolezza);
    } else if (p.sottoclasse !== classe) aggiungi({ a: 'specializzazione', nome: p.sottoclasse });
    const terreno = p.sottoclasse === 'Vindicator'
        ? p.scelte.find(x => x.fonte === p.sottoclasse && x.flag === 'testo:elenco') : undefined;
    if (p.sottoclasse === 'Vindicator') {
        const culto = p.scelte.find(x => x.fonte === p.sottoclasse && x.flag === 'deity');
        const voto = p.scelte.find(x => x.fonte === p.sottoclasse && x.flag === 'scelta1');
        // Il piano comprende Deadly Simplicity. Il pugnale è semplice e fa 1d4.
        const opzioni = profiliDivini().filter(x => x.sceltaSantita && x.santita === voto?.valore
            && x.armi.some(a => a.toLowerCase() === 'dagger') && (!culto?.valore || x.dio === culto.valore));
        if (!culto || !voto || !opzioni.length) throw new Error('Vindicator senza culto compatibile con ' + voto?.valore);
        const scelta = opzioni[culto.variante % opzioni.length];
        aggiungi({ a: 'divinità', nome: scelta.dio });
        aggiungi({ a: 'santità', valore: scelta.santita });
        rimaste.delete(culto);
        rimaste.delete(voto);
        if (!terreno) throw new Error('Vindicator senza scelta del terreno');
        rimaste.delete(terreno);
    }
    const d = p.assi?.dettaglio;
    const alNono = d && ['giantEnergy', 'superstitionTraditions'].includes(d.casella);
    if (d && !alNono) privilegio(d.casella, d.valore, 0, d.alternative);
    if (profilo?.doppia) privilegio('cleric-font', profilo.fonte);
    if (profilo?.sceltaAbilita) privilegio('deity-skill', profilo.abilita);
    if (p.assi?.abilitaClasse) privilegio('class-skill', p.assi.abilitaClasse);
    const scegli = (scelta: SceltaPiano, copia = 0) => {
        const talentoLibero = ['advancedGeneralTraining', 'ancestralParagon', 'multitalented'].includes(scelta.flag);
        const addestramenti = ['skill', 'skillOne', 'skillTwo', 'druidicOrder'].includes(scelta.flag)
            ? p.aumenti.filter(x => x.livello > livello && x.grado === 'trained').map(x => x.abilita) : [];
        aggiungi({ a: 'scelta', scelta, copia, riservati: talentoLibero ? riservati : addestramenti });
        rimaste.delete(scelta);
    };
    const base = iniziali(p, classe);
    // Il piano garantisce i prerequisiti senza contare Int. Se le abilità ordinarie
    // non bastano, anticipa solo gli addestramenti necessari e libera i loro aumenti.
    const int = [base.chiave, ...base.stirpe, ...base.background, ...base.liberi].filter(a => a === 'int').length
        - (base.difetti ?? []).filter(a => a === 'int').length;
    const druido = [...p.posti, ...p.concessi].find(x => x.talento === 'Druid Dedication');
    const daSpendere = p.aumenti.filter(a => !(druido && a.livello > druido.livello && a.abilita === 'nature' && a.grado === 'trained'));
    const anticipate = daSpendere.filter(a => a.grado === 'trained').slice(0, Math.max(0, int - p.spazioInt));
    const aumenti = daSpendere.filter(a => !anticipate.includes(a));
    // l'abilità che darà la Dedizione imposta al 2° non si prende prima con una scelta libera
    const dallaDedizione = p.assi ? p.scelte.flatMap(s => (s.fonte.endsWith(' Dedication') && s.flag === 'skill' && s.valore ? [s.valore] : [])) : [];
    if (druido) dallaDedizione.push('nature');
    const addestra = (completa: boolean) => aggiungi({
        a: 'addestramento', completa, riservate: [...aumenti.map(a => a.abilita), ...(p.aumentiExtra ?? []).map(a => a.abilita), ...dallaDedizione, ...p.origine?.riservate ?? []],
        nomi: completa ? [...p.abilitaIniziali, ...anticipate.map(a => a.abilita)] : p.abilitaIniziali,
    });
    const truffatore = p.sottoclasse === 'Eldritch Trickster';
    if (truffatore) aggiungi({ ...base, chiave: 'dex' });
    // Le abilità del caso «già addestrato» precedono la concessione.
    // La Dedizione dello Spellshot arriva al 2°: le sue si addestrano con le altre, quando gli aumenti hanno già dato i posti di Intelligenza.
    if (p.giaAddestrato && p.giaAddestrato.fonte !== 'Spellshot Dedication') addestra(false);
    for (const scelta of rimaste) {
        if (scelta.fonte !== p.sottoclasse) continue;
        if (scelta.flag === 'skill' && ABILITA_DI_SOTTOCLASSE[scelta.fonte]) {
            privilegio(ABILITA_DI_SOTTOCLASSE[scelta.fonte], scelta.valore!);
            rimaste.delete(scelta);
        } else scegli(scelta);
    }
    if (p.sottoclasse === 'Palatine Detective') {
        // Un trucchetto divino e uno occulto, innati. Il numero del personaggio fa girare la scelta
        const numero = Number(/\d+$/.exec(p.id)![0]);
        privilegio('esoterica-divine', undefined, numero);
        privilegio('esoterica-occult', undefined, numero + 7);
    }
    if (!truffatore || base.chiave !== 'dex') aggiungi(base);
    if (p.origine) {
        aggiungi({ a: 'origine', minime: p.origine.caselle, variante: 0,
            riservate: [...p.abilitaIniziali, ...p.aumenti.map(a => a.abilita), ...p.origine.riservate] });
    } else if (!origine) aggiungi({ a: 'talento retaggio', nome: 'Fast Recovery' });

    const copie = new Map<string, number>();
    // PC pp. 158–161. La prima opzione di ciascun gruppo è legale anche senza compagno.
    // Animal Feature abilita Animal Strength. Le altre opzioni si verificano contro l'atteso in L8.
    const custode: Record<string, string> = {
        'Initiate Warden': 'Gravity Weapon', 'Advanced Warden': 'Animal Feature',
        'Masterful Warden': 'Ephemeral Tracking', 'Peerless Warden': "Hunter's Vision",
    };
    const scelteDi = (fonte: string, concesso = false) => {
        const copia = copie.get(fonte) ?? 0;
        copie.set(fonte, copia + 1);
        if (concesso) aggiungi({ a: 'concessione', nome: fonte, copia });
        if (custode[fonte]) scegli({ fonte, flag: 'wardenSpell', valore: custode[fonte], variante: 0 }, copia);
        // Una decisione per flag e per copia. L'indice di variante è globale al piano.
        const flags = new Set<string>();
        // Il Pet di Familiar è un dettaglio della concessione, senza le domande del Pet acquistato.
        if (concesso && fonte === 'Pet' && p.posti.some(x => x.livello === livello && x.talento === 'Familiar')) {
            for (const x of rimaste) if (x.fonte === fonte && !p.posti.some(y => y.talento === fonte)) rimaste.delete(x);
            return;
        }
        const scelte = [...rimaste].filter(s => s.fonte === fonte);
        // La gemma offre un trucchetto occulto anche quando il talento arriva
        // dal riempimento, senza ChoiceSet nel JSON.
        if (fonte === 'Awakened Jewel' && !scelte.some(s => s.flag === 'spell'))
            scegli({ fonte, flag: 'spell', valore: null, variante: 0 }, copia);
        // La prima copia è occulta, la seconda «the other available tradition»
        if (ESOTERICI[fonte]) scegli({ fonte, flag: 'tradition', valore: copia ? 'divine' : 'occult', variante: 0 }, copia);
        scelte.sort((a, b) => Number(b.flag === 'testo:tradizione') - Number(a.flag === 'testo:tradizione'));
        for (const s of scelte) {
            if (flags.has(s.flag)) continue;
            flags.add(s.flag);
            if (s.flag === 'testo:formula:7' && p.aumenti.some(x => x.abilita === 'crafting' && x.grado === 'master' && x.livello > livello)) continue;
            if (s.fonte === 'Greater Crossblooded Evolution' && s.flag === 'testo:incantesimo') {
                rimaste.delete(s); // le tre caselle hanno una riga di privilegio ciascuna
            } else if (s.fonte === 'Elemental Evolution' && s.flag === 'damage') {
                privilegio('elementalEvolution', s.valore!);
                rimaste.delete(s);
            } else if (s.flag === 'companionType' && p.assi) {
                privilegio('companion-' + classe.toLowerCase() + '-type', s.valore?.toLowerCase(), s.variante);
                rimaste.delete(s);
            } else scegli(s, copia);
            // Il talento preso con Ancestral Paragon può avere la propria domanda (Awakened Magic: quale trucchetto)
            if (s.flag === 'ancestralParagon' && s.valore && [...rimaste].some(x => x.fonte === s.valore)) scelteDi(s.valore);
        }
        for (const [flag, da] of ESOTERICI[fonte] ?? []) if (da <= livello) scegli({ fonte, flag, valore: null, variante: 0 }, copia);
        if (fonte === 'Arcane Evolution' || fonte === 'Occult Evolution') {
            aggiungi({ a: 'privilegio', casella: fonte.toLowerCase().replace(' ', '-') + '-spell-#', fonte, variante: 0, riservati: [] });
        }
        const doni = fonte === 'Blessed Blood (Sorcerer)' ? 'blessed-blood'
            : fonte === 'Greater Crossblooded Evolution' ? 'greater-crossblooded-gift' : undefined;
        if (doni) for (let i = 0; i < 3; i++) aggiungi({ a: 'privilegio', casella: doni + '-#-' + i, fonte, variante: 0, riservati: [] });
        // Il piano stabilisce la sovrapposizione prima della concessione. Il menu da solo non la dimostra:
        // il ricalcolo del piano può rigenerare la Dedizione del Truffatore anche nella scheda senza il talento.
        if (fonte === 'Druid Dedication' && fonte !== p.giaAddestrato?.fonte) {
            aggiungi({ a: 'sostituzioni', nome: fonte, copia, minime: 0, riservate: aumenti.filter(x => x.livello > livello).map(x => x.abilita) });
        }
        if (fonte === p.giaAddestrato?.fonte) {
            aggiungi({ a: 'sostituzioni', nome: fonte, copia, minime: p.assi ? 1 : Math.max(1, p.giaAddestrato.abilita.length),
                riservate: p.aumenti.filter(x => x.grado === 'trained' && x.livello > livello).map(x => x.abilita) });
        }
    };
    for (const nome of p.origine?.regalati ?? []) scelteDi(nome);
    const firma = p.scelte.find(s => s.fonte === 'Signature Spells');
    for (; livello <= 20; livello++) {
        if (livello > 1) aggiungi({ a: 'livello' });
        // WoI 64. La casella appartiene alla Dedizione ma nasce con il privilegio al 5°.
        if (terreno && livello === 5) scegli({ ...terreno, fonte: 'Vindicator Dedication',
            flag: 'tracklessTerrain', valore: terreno.variante % 2 ? 'urban' : 'natural' });
        // PC 198. Il ramo è già scelto. La Teoria Unificata ha la propria magia libera.
        if (scuola && p.sottoclasse !== 'School of Unified Magical Theory' && livello % 2 && livello <= 17) {
            const rango = Math.ceil(livello / 2);
            if (livello === 1) privilegio('wizard-curriculum-0-0');
            privilegio('wizard-curriculum-' + rango + '-0');
            if (livello === 1) privilegio('wizard-curriculum-1-1');
        }
        if (d && alNono && livello === 9) privilegio(d.casella, d.valore);
        if (livello % 5 === 0) {
            aggiungi({ a: 'aumenti', nomi: [...new Set<AbilityName>([base.chiave, 'int', 'con', 'dex', 'wis'])].slice(0, 4) });
            aggiungi({ a: 'intelligenza' });
        }
        const concessi = p.concessi.filter(t => t.livello === livello);
        // Ordine, stirpe di sangue ecc. possono addestrare prima del talento di abilità.
        for (const c of concessi) if (c.talento.endsWith(' Dedication')) scelteDi(c.talento, true);
        if (livello === 1) addestra(true);
        const aumento = aumenti.find(x => x.livello === livello);
        if (aumento || (livello > 1 && (['Rogue', 'Investigator'].includes(classe) || livello % 2 === 1))) {
            // l'aumento in più dello stesso livello va a un'altra abilità: il piano ha già deciso anche quello
            const extra = (p.aumentiExtra ?? []).filter(x => x.livello >= livello);
            // Greenwatch Initiate ha già portato Sopravvivenza a esperto: l'aumento torna libero
            const dato = aumento?.abilita === 'survival' && aumento.grado === 'expert'
                && p.posti.some(t => t.talento === 'Greenwatch Initiate' && t.livello < livello);
            aggiungi({ a: 'abilità', nome: dato ? undefined : aumento?.abilita, grado: dato ? undefined : aumento?.grado,
                riservate: [...p.aumenti.filter(x => x.livello > livello), ...extra].map(x => x.abilita) });
        }
        const inPiu = p.aumentiExtra?.find(x => x.livello === livello);
        if (inPiu) aggiungi({ a: 'abilità extra', nome: inPiu.abilita, grado: inPiu.grado });
        if (aumento?.abilita === 'crafting' && aumento.grado === 'master') {
            for (const s of rimaste) if (s.flag === 'testo:formula:7' && copie.has(s.fonte)) scegli(s);
        }
        // I ranghi che si aggiungono da soli alle copie già prese
        for (const [fonte, ranghi] of Object.entries(ESOTERICI)) p.posti.filter(t => t.talento === fonte).forEach((t, copia) => {
            for (const [flag, da] of ranghi) if (da === livello && t.livello < livello) scegli({ fonte, flag, valore: null, variante: 0 }, copia);
        });
        for (const posto of p.posti.filter(t => t.livello === livello)) {
            // Ambizione Naturale e Addestramento Generale danno il talento tramite la casella del genitore.
            if (!posto.origine) aggiungi({ a: 'talento', posto: posto.tipo, nome: posto.talento,
                ...(livello === 20 && posto.tipo === 'class' && p.alternativeFinali ? { alternative: p.alternativeFinali } : {}) });
            if (posto.talento === 'Incredible Companion (Ranger)') privilegio('companion-ranger-advancement', undefined, Number(p.id.slice(-2)) % 2);
            scelteDi(posto.talento, !!posto.origine);
        }
        for (const c of concessi) if (!c.talento.endsWith(' Dedication')) scelteDi(c.talento, true);
        aggiungi({ a: 'lingue' });
        if (p.sottoclasse === 'Alchemical Sciences Methodology') {
            // PC2, «two common 1st-level alchemical items … each time you gain a level, you learn one more». Alchemical Discoveries: due invece di una
            const scoperte = p.posti.some(t => t.talento === 'Alchemical Discoveries' && t.livello <= livello);
            for (let i = 0; i < (livello === 1 || scoperte ? 2 : 1); i++) privilegio(FORMULA_METODOLOGIA, undefined, livello + i);
        }
        if (p.assi?.gruppi && livello === 5) aggiungi({ a: 'scelta classe', tipo: 'fighterWeaponGroup', valore: p.assi.gruppi.maestria });
        if (p.assi?.gruppi && livello === 13) aggiungi({ a: 'scelta classe', tipo: 'fighterWeaponLegend', valore: p.assi.gruppi.leggenda });
        if (classe === 'Fighter') {
            // Combat Flexibility: un talento in più al 9° e al 15°, e un terzo con Ultimate Flexibility. Diverso da quelli dei posti
            const variante = Number(p.id.replace(/\D/g, ''));
            if (livello === 9) privilegio('fighter-flexibility-0', undefined, variante);
            if (livello === 15) privilegio('fighter-flexibility-1', undefined, variante);
            if (p.posti.some(t => t.talento === 'Ultimate Flexibility' && t.livello === livello)) privilegio('fighter-flexibility-2', undefined, variante);
        }
        if (livello === 4 && scuola?.tesi === 'experimental-spellshaping') privilegio('wizard-exp-daily');
        if (piano && 'preparati' in piano && piano.preparati) aggiungi({ a: 'preparati' });
        const magia = magiaArchetipo(livello, p.posti);
        if (magia?.ranghi) {
            const prima = magiaArchetipo(livello - 1, p.posti);
            if (magia.ranghi !== prima?.ranghi) aggiungi({ a: 'repertorio' });
            // Chi prepara per Dedizione non ha firme, e la scheda non gli offre posti da riempire: elenca tanti incantesimi quanti slot.
            if (!magia.preparata && magia.firme !== prima?.firme) aggiungi({ a: 'firma', variante: 0, limite: magia.firme });
        }
        if (piano && 'repertorio' in piano && piano.repertorio) {
            // bard-1 parte dal primo incantesimo offerto, bard-2 da dopo i suoi, e così via
            aggiungi({ a: 'repertorio', giro: Number(/\d+$/.exec(p.id)?.[0] ?? 1) - 1 });
            if (firma && livello >= 3) {
                aggiungi({ a: 'firma', variante: firma.variante });
                rimaste.delete(firma);
            }
        }
        aggiungi({ a: 'salva' });
    }
    if (rimaste.size) throw new Error(`${p.id}: scelte senza fonte ${JSON.stringify([...rimaste])}`);
    return azioni;
}

export const copioni = (piano: Piano): Copione[] => piano.personaggi.map(p => copione(piano.classe, p));
