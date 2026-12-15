/** Il copione è serializzabile. Le scelte aperte hanno un indice di variante, mai un id del loader. */
import type { AbilityName } from '../../types';
import type { Personaggio, Piano, SceltaPiano, TipoPosto } from './piano';

type Comando =
    | { a: 'nuovo' | 'stirpe' | 'background' | 'classe' | 'retaggio' | 'talento retaggio' | 'specializzazione'; nome: string }
    | { a: 'aumenti iniziali'; chiave: AbilityName; stirpe: AbilityName[]; background: AbilityName[]; liberi: AbilityName[] }
    | { a: 'aumenti'; nomi: AbilityName[] }
    | { a: 'addestramento'; nomi: string[]; completa: boolean; riservate: string[] }
    | { a: 'abilità'; nome?: string; grado?: string; riservate: string[] }
    | { a: 'talento'; posto: TipoPosto; nome: string }
    | { a: 'concessione'; nome: string; copia: number }
    | { a: 'sostituzioni'; nome: string; copia: number; minime: number; riservate: string[] }
    | { a: 'scelta'; scelta: SceltaPiano; copia: number; riservati: string[] }
    | { a: 'intelligenza' | 'lingue' | 'repertorio' | 'livello' | 'salva' }
    | { a: 'firma'; variante: number }
    | { a: 'incantesimo'; nome: string; rango: number };

export type Azione = Comando & { livello: number };
export type Copione = Azione[];

/** Campi che il comando riscrive. La sessione risolve le caselle e le concessioni sulla copia effettiva. */
export function campiSostituiti(a: Azione): string[] {
    switch (a.a) {
        case 'stirpe': return ['ancestryId'];
        case 'background': return ['backgroundId'];
        case 'classe': return ['classId', 'abilityBoosts.class'];
        case 'retaggio': return ['heritageId'];
        case 'talento retaggio': return ['heritageChoice'];
        case 'specializzazione': return ['classSpecializationId'];
        case 'aumenti iniziali': return ['abilityBoosts.ancestry', 'abilityBoosts.background', 'abilityBoosts.class', 'abilityBoosts.free'];
        case 'aumenti': return ['abilityBoosts.levelUp.' + a.livello];
        case 'abilità': return ['skillIncreases.' + a.livello];
        case 'intelligenza': return ['intBonusSkills.' + a.livello];
        case 'scelta':
            switch (a.scelta.flag) {
                case 'mastermind': return ['mastermindSkill'];
                case 'eldritchTrickster': return ['eldritchTricksterArchetype'];
                case 'deity': return ['deityId'];
                default: return [];
            }
        // Queste azioni verificano o riempiono posti liberi, senza riscrivere decisioni.
        case 'nuovo': case 'livello': case 'salva': case 'concessione': case 'talento':
        case 'addestramento': case 'sostituzioni': case 'lingue': case 'repertorio':
        case 'incantesimo': case 'firma': return [];
    }
}

const attributi: AbilityName[] = ['dex', 'con', 'wis', 'cha', 'str', 'int'];

// Umano e Tomb Born (Des, Cos libera). Due incrementi di Cos per Fast Recovery.
// I minimi della Dedizione hanno precedenza nel comporre le altre due serie di aumenti.
function iniziali(p: Personaggio, classe: string): Extract<Comando, { a: 'aumenti iniziali' }> {
    const chiave = attributi.find(a => a === (p.chiave ?? (classe === 'Bard' ? 'cha' : 'dex')));
    if (!chiave) throw new Error(`${p.id}: chiave sconosciuta ${p.chiave}`);
    const minimi: Record<string, number> = { ...p.caratteristicheMinime, con: Math.max(2, p.caratteristicheMinime.con ?? 0) };
    const background: AbilityName[] = ['dex', 'con'];
    const manca = (a: AbilityName) => (minimi[a] ?? 0) - Number(a === chiave) - Number(background.includes(a));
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
    aggiungi({ a: 'stirpe', nome: 'Human' });
    aggiungi({ a: 'background', nome: 'Tomb Born' });
    aggiungi({ a: 'classe', nome: classe });
    aggiungi({ a: 'retaggio', nome: 'Versatile Human' });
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
    const addestra = (completa: boolean) => aggiungi({
        a: 'addestramento', nomi: p.abilitaIniziali, completa, riservate: p.aumenti.map(a => a.abilita),
    });
    // Le abilità del caso «già addestrato» precedono la concessione.
    if (p.giaAddestrato) addestra(false);
    for (const scelta of rimaste) if (scelta.fonte === p.sottoclasse) scegli(scelta);
    const base = iniziali(p, classe);
    aggiungi(base);
    aggiungi({ a: 'talento retaggio', nome: 'Fast Recovery' });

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
        }
        // Il piano stabilisce la sovrapposizione prima della concessione. Il menu da solo non la dimostra:
        // il ricalcolo del piano può rigenerare la Dedizione del Truffatore anche nella scheda senza il talento.
        if (fonte === p.giaAddestrato?.fonte) {
            aggiungi({ a: 'sostituzioni', nome: fonte, copia, minime: Math.max(1, p.giaAddestrato.abilita.length),
                riservate: p.aumenti.filter(x => x.grado === 'trained' && x.livello > livello).map(x => x.abilita) });
        }
    };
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
        const aumento = p.aumenti.find(x => x.livello === livello);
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
            aggiungi({ a: 'repertorio' });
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
