/** Il copione è serializzabile. Le scelte aperte hanno un indice di variante, mai un id del loader. */
import type { AbilityName } from '../../types';
import type { Personaggio, Piano, SceltaPiano, TipoPosto } from './piano';

type Comando =
    | { a: 'nuovo' | 'stirpe' | 'background' | 'classe' | 'retaggio' | 'talento retaggio' | 'specializzazione'; nome: string }
    | { a: 'aumenti iniziali'; chiave: AbilityName; stirpe: AbilityName[]; background: AbilityName[]; liberi: AbilityName[];
        /** I difetti della stirpe: la sessione non li sceglie, ma chi calcola i modificatori li toglie. Assente: nessuno. */
        difetti?: AbilityName[] }
    // Tutte le caselle vuote di retaggio e background, come `lingue`. `minime`: quante i dati ne chiedono di sicuro.
    | { a: 'origine'; minime: number; variante: number; riservate: string[] }
    | { a: 'aumenti'; nomi: AbilityName[] }
    | { a: 'addestramento'; nomi: string[]; completa: boolean; riservate: string[] }
    | { a: 'abilità'; nome?: string; grado?: string; riservate: string[] }
    | { a: 'talento'; posto: TipoPosto; nome: string }
    | { a: 'concessione'; nome: string; copia: number }
    | { a: 'sostituzioni'; nome: string; copia: number; minime: number; riservate: string[] }
    | { a: 'scelta'; scelta: SceltaPiano; copia: number; riservati: string[] }
    | { a: 'intelligenza' | 'lingue' | 'livello' | 'salva' }
    // `giro`: da dove si parte nell'elenco offerto, perché ogni Bardo impari incantesimi diversi. Assente: dal primo.
    | { a: 'repertorio'; giro?: number }
    | { a: 'firma'; variante: number }
    | { a: 'incantesimo'; nome: string; rango: number }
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
    const chiave = attributi.find(a => a === (p.chiave ?? (classe === 'Bard' ? 'cha' : 'dex')));
    if (!chiave) throw new Error(`${p.id}: chiave sconosciuta ${p.chiave}`);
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
    aggiungi({ a: 'nuovo', nome: p.id });
    aggiungi({ a: 'stirpe', nome: p.origine?.stirpe ?? 'Human' });
    aggiungi({ a: 'background', nome: p.origine?.background ?? 'Tomb Born' });
    aggiungi({ a: 'classe', nome: classe });
    aggiungi({ a: 'retaggio', nome: p.origine?.retaggio ?? 'Versatile Human' });
    aggiungi({ a: 'specializzazione', nome: p.sottoclasse });

    const riservati = [...p.posti, ...p.concessi].map(t => t.talento);
    const rimaste = new Set(p.scelte);
    const scegli = (scelta: SceltaPiano, copia = 0) => {
        const talentoLibero = ['advancedGeneralTraining', 'ancestralParagon', 'multitalented'].includes(scelta.flag);
        const addestramenti = ['skill', 'skillOne', 'skillTwo'].includes(scelta.flag)
            ? p.aumenti.filter(x => x.livello > livello && x.grado === 'trained').map(x => x.abilita) : [];
        aggiungi({ a: 'scelta', scelta, copia, riservati: talentoLibero ? riservati : addestramenti });
        rimaste.delete(scelta);
    };
    const base = iniziali(p, classe);
    // Il piano garantisce i prerequisiti senza contare Int. Se le abilità ordinarie
    // non bastano, anticipa solo gli addestramenti necessari e libera i loro aumenti.
    const int = [base.chiave, ...base.stirpe, ...base.background, ...base.liberi].filter(a => a === 'int').length
        - (base.difetti ?? []).filter(a => a === 'int').length;
    const anticipate = p.aumenti.filter(a => a.grado === 'trained').slice(0, Math.max(0, int - p.spazioInt));
    const aumenti = p.aumenti.filter(a => !anticipate.includes(a));
    const addestra = (completa: boolean) => aggiungi({
        a: 'addestramento', completa, riservate: [...aumenti.map(a => a.abilita), ...p.origine?.riservate ?? []],
        nomi: completa ? [...p.abilitaIniziali, ...anticipate.map(a => a.abilita)] : p.abilitaIniziali,
    });
    const truffatore = p.sottoclasse === 'Eldritch Trickster';
    if (truffatore) aggiungi({ ...base, chiave: 'dex' });
    // Le abilità del caso «già addestrato» precedono la concessione.
    if (p.giaAddestrato) addestra(false);
    for (const scelta of rimaste) if (scelta.fonte === p.sottoclasse) scegli(scelta);
    if (!truffatore || base.chiave !== 'dex') aggiungi(base);
    if (p.origine) {
        aggiungi({ a: 'origine', minime: p.origine.caselle, variante: 0,
            riservate: [...p.abilitaIniziali, ...p.aumenti.map(a => a.abilita), ...p.origine.riservate] });
    } else aggiungi({ a: 'talento retaggio', nome: 'Fast Recovery' });

    const copie = new Map<string, number>();
    const scelteDi = (fonte: string, concesso = false) => {
        const copia = copie.get(fonte) ?? 0;
        copie.set(fonte, copia + 1);
        if (concesso) aggiungi({ a: 'concessione', nome: fonte, copia });
        // Una decisione per flag e per copia. L'indice di variante è globale al piano.
        const flags = new Set<string>();
        const scelte = [...rimaste].filter(s => s.fonte === fonte);
        scelte.sort((a, b) => Number(b.flag === 'testo:tradizione') - Number(a.flag === 'testo:tradizione'));
        for (const s of scelte) {
            if (flags.has(s.flag)) continue;
            flags.add(s.flag);
            if (s.flag === 'testo:formula:7' && p.aumenti.some(x => x.abilita === 'crafting' && x.grado === 'master' && x.livello > livello)) continue;
            scegli(s, copia);
            // Il talento preso con Ancestral Paragon può avere la propria domanda (Awakened Magic: quale trucchetto)
            if (s.flag === 'ancestralParagon' && s.valore && [...rimaste].some(x => x.fonte === s.valore)) scelteDi(s.valore);
        }
        // Il piano stabilisce la sovrapposizione prima della concessione. Il menu da solo non la dimostra:
        // il ricalcolo del piano può rigenerare la Dedizione del Truffatore anche nella scheda senza il talento.
        if (fonte === p.giaAddestrato?.fonte) {
            aggiungi({ a: 'sostituzioni', nome: fonte, copia, minime: Math.max(1, p.giaAddestrato.abilita.length),
                riservate: p.aumenti.filter(x => x.grado === 'trained' && x.livello > livello).map(x => x.abilita) });
        }
    };
    for (const nome of p.origine?.regalati ?? []) scelteDi(nome);
    const firma = p.scelte.find(s => s.fonte === 'Signature Spells');
    for (; livello <= 20; livello++) {
        if (livello > 1) aggiungi({ a: 'livello' });
        if (livello % 5 === 0) {
            aggiungi({ a: 'aumenti', nomi: [...new Set<AbilityName>([base.chiave, 'int', 'con', 'dex', 'wis'])].slice(0, 4) });
            aggiungi({ a: 'intelligenza' });
        }
        const concessi = p.concessi.filter(t => t.livello === livello);
        // Ordine, stirpe di sangue ecc. possono addestrare prima del talento di abilità.
        for (const c of concessi) if (c.talento.endsWith(' Dedication')) scelteDi(c.talento, true);
        if (livello === 1) addestra(true);
        const aumento = aumenti.find(x => x.livello === livello);
        if (aumento || (livello > 1 && (classe === 'Rogue' || livello % 2 === 1))) {
            aggiungi({ a: 'abilità', nome: aumento?.abilita, grado: aumento?.grado, riservate: p.aumenti.filter(x => x.livello > livello).map(x => x.abilita) });
        }
        if (aumento?.abilita === 'crafting' && aumento.grado === 'master') {
            for (const s of rimaste) if (s.flag === 'testo:formula:7' && copie.has(s.fonte)) scegli(s);
        }
        for (const posto of p.posti.filter(t => t.livello === livello)) {
            // Ambizione Naturale e Addestramento Generale danno il talento tramite la casella del genitore.
            if (!posto.origine) aggiungi({ a: 'talento', posto: posto.tipo, nome: posto.talento });
            scelteDi(posto.talento, !!posto.origine);
        }
        for (const c of concessi) if (!c.talento.endsWith(' Dedication')) scelteDi(c.talento, true);
        aggiungi({ a: 'lingue' });
        if (classe === 'Bard') {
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
