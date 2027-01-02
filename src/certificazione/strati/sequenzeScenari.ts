/**
 * Gli scenari: pochi passi, come succedono al tavolo. Ogni passo fa la stessa cosa due volte, sulla scheda coi comandi veri (`t`) e sullo
 * stato tenuto con le regole (`m`), e dopo ogni passo i due si confrontano per intero, non solo sul valore che il passo doveva cambiare.
 */
import type { Character } from '../../types';
import type { PrintLanguage } from '../../utils/printSheet';
import type { Contesto } from '../oracolo/profili';
import { Tavolo } from './sequenze';
import { Modello, type Addosso, type Bonus, type Calcolata, type Effetto } from './sequenzeAtteso';

export interface Passo { nome: string; fai: (t: Tavolo, m: Modello, g: Giocatore) => Promise<void> }
export interface Scenario {
    famiglia: string;
    nome: string;
    passi: Passo[];
    /** Alla fine tutto è spento: il testo della scheda deve essere quello di partenza. */
    torna?: true;
    /** Ciò che va letto dopo ogni passo oltre alla testata: slot, zaino, scudo… */
    prepara?: (t: Tavolo, m: Modello) => void;
}

export const passo = (nome: string, fai: Passo['fai']): Passo => ({ nome, fai });

/** Un personaggio pronto per il tavolo: `contesto` e `pulite` vengono dall'oracolo, non dalla scheda. */
export interface Giocatore {
    id: string;
    pg: Character;
    contesto: Contesto;
    assoluti: Record<string, number>;
    /** I valori delle Sapienze: la scheda le chiama nella sua lingua, quindi qui contano i numeri e non i nomi. */
    sapienze: number[];
    /** Punti focalizzazione: uno per ogni incantesimo di focalizzazione che non è un trucchetto, fino a 3. */
    fuocoMax: number;
    /** Lo stesso personaggio a un altro livello o con altro addosso, ricalcolato dall'oracolo. */
    con: (livello: number, addosso?: Addosso) => Calcolata;
}

/** I due valori sono gli stessi, qualunque sia l'ordine delle voci. */
const scritto = (x: unknown): string => x && typeof x === 'object'
    ? '{' + Object.entries(x).map(([k, v]) => k + ': ' + scritto(v)).sort().join(', ') + '}' : String(x);
export interface Esito { errori: string[]; passi: number; comandi: number; nonGiudicate: string[] }

/**
 * Gioca uno scenario. Al primo passo che non torna si ferma: i passi seguenti partirebbero da uno stato già diverso e ripeterebbero lo
 * stesso errore con altri nomi.
 */
export async function gioca(s: Scenario, g: Giocatore, lingua: PrintLanguage, tavolo = new Tavolo(g.pg, lingua)): Promise<Esito> {
    const errori: string[] = [];
    const nonGiudicate = new Set<string>();
    let passi = 0;
    const dove = `${s.famiglia} | ${s.nome} | `;
    await tavolo.apri();
    try {
        const iniziale = tavolo.leggi();
        for (const [k, v] of Object.entries(g.assoluti)) if (iniziale.valori[k] !== v) errori.push(`${dove}partenza | ${k}: ${iniziale.valori[k]} ≠ ${v}`);
        if (errori.length) return { errori, passi, comandi: tavolo.comandi, nonGiudicate: [] };
        const foto = tavolo.fotografia();
        const elenco = (n: number[]) => n.sort((a, b) => a - b).join();
        const sapienze = Object.keys(iniziale.valori).filter(k => /^skill:.+-lore$/.test(k));
        const note = elenco(sapienze.map(k => iniziale.valori[k])) === elenco([...g.sapienze]);
        const m = new Modello(g.contesto, iniziale, new Set([...Object.keys(g.assoluti), ...note ? sapienze : []]), g.fuocoMax);
        s.prepara?.(tavolo, m);
        for (const p of s.passi) {
            await p.fai(tavolo, m, g);
            passi++;
            // I Colpi si leggono nella scheda delle armi: il passo può averne lasciata aperta un'altra
            await tavolo.scheda('weapons');
            const scarti = m.scarti(tavolo.leggi());
            for (const [tipo, valore] of Object.entries(m.resistenze)) {
                const vista = await tavolo.resistenzaMostrata(tipo);
                if (vista !== valore) scarti.push(`resistenza ${tipo}: ${vista} ≠ ${valore}`);
            }
            for (const [tipo, valore] of Object.entries(m.debolezze)) {
                const vista = await tavolo.debolezzaMostrata(tipo);
                if (vista !== valore) scarti.push(`debolezza ${tipo}: ${vista} ≠ ${valore}`);
            }
            for (const [nome, { leggi, atteso }] of m.osserva) {
                const vista = scritto(await leggi());
                if (vista !== scritto(atteso())) scarti.push(`${nome}: ${vista} ≠ ${scritto(atteso())}`);
            }
            for (const k of m.nonGiudicate()) nonGiudicate.add(k);
            errori.push(...scarti.map(x => `${dove}${passi}. ${p.nome} | ${x}`));
            if (errori.length) break;
        }
        if (s.torna && !errori.length) {
            await tavolo.scheda('weapons');
            const fine = tavolo.fotografia();
            foto.forEach((x, i) => { if (x !== fine[i]) errori.push(`${dove}fine | testo ${i} diverso: ${differenza(x, fine[i])}`); });
        }
    } catch (e) {
        errori.push(`${dove}${passi + 1}. ${s.passi[passi]?.nome} | ${e instanceof Error ? e.message : String(e)}`);
    } finally {
        await tavolo.chiudi();
    }
    return { errori, passi, comandi: tavolo.comandi, nonGiudicate: [...nonGiudicate] };
}

function differenza(a: string, b: string) {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return `«${a.slice(Math.max(0, i - 25), i + 40)}» → «${b.slice(Math.max(0, i - 25), i + 40)}»`;
}

// ---------- Passi comuni ----------

export const accendi = (b: Bonus) => passo(`accendi ${b.nome}`, async (t, m) => {
    await t.bonus(b);
    m.bonus.push(b);
});
export const spegni = (nome: string) => passo(`spegni ${nome}`, async (t, m) => {
    await t.togliBonus(nome);
    m.bonus = m.bonus.filter(b => b.nome !== nome);
});

/** Gli incantesimi dei bonus pronti, dalle loro descrizioni (spells/…/bless, mystic-armor, heroism .json). */
const PRONTI: Record<'bless' | 'mageArmor' | 'heroismSaves' | 'heroismAttack', Omit<Bonus, 'nome'>> = {
    bless: { tipo: 'status', valore: 1, su: 'attack', durata: 10 },
    mageArmor: { tipo: 'item', valore: 1, su: 'ac' },
    heroismSaves: { tipo: 'status', valore: 1, su: 'all-saves', durata: 100 },
    heroismAttack: { tipo: 'status', valore: 1, su: 'attack', durata: 100 },
};
export const pronto = (chiave: keyof typeof PRONTI) => passo(`accendi ${chiave}`, async (t, m) => {
    await t.pronto(chiave);
    m.bonus.push({ nome: t.nomePronto(chiave), ...PRONTI[chiave] });
});
export const spegniPronto = (chiave: keyof typeof PRONTI) => passo(`spegni ${chiave}`, async (t, m) => {
    await t.togliBonus(t.nomePronto(chiave));
    m.bonus = m.bonus.filter(b => b.nome !== t.nomePronto(chiave));
});

export const metti = (s: string, valore?: number) => passo(`metti ${s}${valore ? ' ' + valore : ''}`, async (t, m) => {
    await t.aggiungiCondizione(s, valore);
    m.metti(s, valore);
});
export const alza = (s: string) => passo(`alza ${s}`, async (t, m) => {
    await t.gradoCondizione(s, 1);
    m.grado(s, m.condizioni.get(s)! + 1);
});
export const abbassa = (s: string) => passo(`abbassa ${s}`, async (t, m) => {
    await t.gradoCondizione(s, -1);
    m.grado(s, m.condizioni.get(s)! - 1);
});
export const togli = (s: string) => passo(`togli ${s}`, async (t, m) => {
    await t.togliCondizione(s);
    m.togli(s);
});

export const danno = (n: number) => passo(`danno ${n}`, async (t, m) => {
    await t.danno(n);
    m.danno(n);
});
export const cura = (n: number) => passo(`cura ${n}`, async (t, m) => {
    await t.cura(n);
    m.cura(n);
});
/** Il colpo che consuma i PF temporanei e tutti quelli veri, con qualche punto in eccesso. */
const colpoAZero = passo('colpo a zero', async (t, m) => {
    const n = m.pf + m.temporanei + 3;
    await t.danno(n);
    m.danno(n);
});
export const curaPiena = passo('cura oltre il massimo', async (t, m) => {
    const n = m.massimo + 7;
    await t.cura(n);
    m.cura(n);
});
export const temporanei = (n: number) => passo(`${n} PF temporanei`, async (t, m) => {
    await t.temporanei(n);
    m.scriviTemporanei(n);
});
const rapido = (delta: -10 | -5 | 5 | 10) => passo(`pulsante ${delta}`, async (t, m) => {
    await t.rapido(delta);
    if (delta < 0) m.danno(-delta);
    else m.cura(delta);
});

const VELO = 'Velo di brace';
const resistenza = (nome: string, valore: number, carte: string[], fai: (t: Tavolo) => Promise<void>) => passo(nome, async (t, m) => {
    await fai(t);
    m.resistenzeProprie = { fire: valore };
    m.carte = carte;
    m.difese();
});
const resistenze: Passo[] = [
    resistenza('fuoco 5 a mano', 5, [], t => t.resistenza('Fire', 5)),
    resistenza('fuoco 9 da un effetto', 9, [VELO], t => t.bonus({ nome: VELO, tipo: 'untyped', valore: 9, su: 'resistance', danno: 'fire' })),
    resistenza('fuoco 3 a mano', 9, [VELO], t => t.resistenza('Fire', 3)),
    resistenza('finisce l’effetto', 5, [], t => t.togliBonus(VELO)),
    resistenza('tolta quella da 5', 3, [], t => t.togliResistenza('fire', 5)),
    resistenza('tolta quella da 3', 0, [], t => t.togliResistenza('fire', 3)),
];

// ---------- Effetti della libreria ----------

const su = (tipo: Bonus['tipo'], valore: number, ...bersagli: Bonus['su'][]) => bersagli.map(b => ({ tipo, valore, su: b }));
/** spells/…/heroism.json: +1 di stato a tiri per colpire, Percezione, tiri salvezza e abilità; +2 al 6° rango, +3 al 9°. */
export const EROISMO = (rango: 3 | 6 | 9): Effetto => ({ nome: 'Heroism', righe: su('status', rango / 3, 'attack', 'perception', 'all-saves', 'skill-*') });
/** equipment/juggernaut-mutagen-lesser.json: +1 di oggetto a Tempra e 5 PF temporanei; −2 a Volontà e Percezione. */
export const COLOSSO: Effetto = {
    nome: 'Juggernaut Mutagen (Lesser)', temporanei: 5, righe: [...su('item', 1, 'fortitude'), ...su('untyped', -2, 'will', 'perception')],
};
/** equipment/energy-mutagen-lesser.json, accordato al fuoco: resistenza 5 al fuoco, debolezza 5 alle altre tre energie. Il danno in più è solo delle armi da mischia, non del pugno. */
const ENERGIA: Effetto = { nome: 'Energy Mutagen (Lesser)', righe: [], resistenze: { fire: 5 }, debolezze: { acid: 5, cold: 5, electricity: 5 } };

export const attiva = (e: Effetto, opzioni?: { rango?: number; scelte?: string[] }) => passo(`attiva ${e.nome}${opzioni?.rango ? ' ' + opzioni.rango : ''}`, async (t, m) => {
    await t.effetto(e.nome, opzioni);
    m.attiva(e);
});
export const finisce = (e: Effetto) => passo(`finisce ${e.nome}`, async (t, m) => {
    await t.togliEffetto(e.nome);
    m.finisce(e.nome);
});

// ---------- Le famiglie ----------

const stato = (nome: string, valore: number, su: Bonus['su']): Bonus => ({ nome, tipo: 'status', valore, su });
const circostanza = (nome: string, valore: number, su: Bonus['su']): Bonus => ({ nome, tipo: 'circumstance', valore, su });

export const EFFETTI: Scenario[] = [
    {
        famiglia: 'effetti', nome: 'CA: due di stato e uno di circostanza', torna: true,
        passi: [accendi(stato('Inno', 1, 'ac')), accendi(stato('Egida', 2, 'ac')), accendi(circostanza('Riparo', 1, 'ac')), spegni('Egida'), spegni('Riparo'), spegni('Inno')],
    },
    {
        famiglia: 'effetti', nome: 'attacco: benedizione ed eroismo non si sommano', torna: true,
        passi: [pronto('bless'), pronto('heroismAttack'), accendi(circostanza('Aiuto', 2, 'strike-attack')), spegniPronto('heroismAttack'), spegniPronto('bless'), spegni('Aiuto')],
    },
    {
        famiglia: 'effetti', nome: 'tiri salvezza: tre tipi e due penalità senza tipo', torna: true,
        passi: [
            pronto('heroismSaves'), accendi(stato('Volontà ferrea', 3, 'will')), accendi({ nome: 'Talismano', tipo: 'item', valore: 2, su: 'all-saves' }),
            accendi({ nome: 'Fumo', tipo: 'untyped', valore: -1, su: 'all-saves' }), accendi({ nome: 'Rumore', tipo: 'untyped', valore: -2, su: 'reflex' }),
            spegni('Volontà ferrea'), spegni('Fumo'), spegni('Rumore'), spegni('Talismano'), spegniPronto('heroismSaves'),
        ],
    },
    {
        famiglia: 'effetti', nome: 'danno: spento il maggiore torna il minore', torna: true,
        passi: [accendi(stato('Marziale', 2, 'damage')), accendi(stato('Furore', 4, 'damage')), accendi(circostanza('Slancio', 1, 'damage')), spegni('Furore'), spegni('Marziale'), spegni('Slancio')],
    },
    {
        famiglia: 'effetti', nome: 'bonus e penalità dello stesso tipo valgono tutti e due', torna: true,
        passi: [
            metti('frightened', 2), pronto('heroismSaves'), accendi(circostanza('Riparo', 2, 'ac')), metti('off-guard'),
            togli('frightened'), spegni('Riparo'), togli('off-guard'), spegniPronto('heroismSaves'),
        ],
    },
    {
        famiglia: 'effetti', nome: 'Eroismo della libreria sopra benedizione e Volontà ferrea', torna: true,
        passi: [
            pronto('bless'), accendi(stato('Volontà ferrea', 3, 'will')), attiva(EROISMO(6), { rango: 6 }), metti('sickened', 1),
            finisce(EROISMO(6)), spegni('Volontà ferrea'), togli('sickened'), spegniPronto('bless'),
        ],
    },
];

export const CONDIZIONI_IN_SEQUENZA: Scenario[] = [
    {
        famiglia: 'condizioni', nome: 'Spaventato sale e scende sopra Infermo', torna: true,
        passi: [metti('sickened', 1), metti('frightened', 1), alza('frightened'), alza('frightened'), abbassa('frightened'), togli('frightened'), togli('sickened')],
    },
    {
        famiglia: 'condizioni', nome: 'tre condizioni su caratteristiche diverse', torna: true,
        passi: [metti('clumsy', 2), metti('enfeebled', 1), metti('stupefied', 3), alza('enfeebled'), abbassa('clumsy'), togli('stupefied'), togli('clumsy'), togli('enfeebled')],
    },
    {
        famiglia: 'condizioni', nome: 'Afferrato e Prono portano lo stesso Impreparato', torna: true,
        passi: [metti('grabbed'), metti('prone'), togli('grabbed'), metti('restrained'), togli('prone'), togli('restrained')],
    },
    {
        famiglia: 'condizioni', nome: 'chi si sveglia resta Prono', torna: true,
        passi: [metti('unconscious'), metti('fatigued'), togli('unconscious'), togli('fatigued'), togli('prone')],
    },
    {
        famiglia: 'condizioni', nome: 'Morente, Ferito e Condannato fino alla morte',
        passi: [colpoAZero, metti('dying', 1), alza('dying'), cura(5), colpoAZero, metti('dying', 1), metti('doomed', 1), alza('dying')],
    },
    {
        famiglia: 'condizioni', nome: 'Morente tolto a 0 PF lascia Privo di Sensi',
        passi: [colpoAZero, metti('dying', 2), abbassa('dying'), togli('dying'), cura(1), togli('prone'), togli('wounded')],
    },
    {
        famiglia: 'condizioni', nome: 'Risucchiato toglie PF che non tornano',
        passi: [metti('drained', 1), alza('drained'), danno(3), abbassa('drained'), togli('drained'), curaPiena],
    },
];

export const PUNTI_FERITA: Scenario[] = [
    {
        famiglia: 'PF e difese', nome: 'i temporanei prima, la cura non li tocca', torna: true,
        passi: [danno(4), temporanei(7), danno(5), cura(2), danno(3), curaPiena],
    },
    {
        famiglia: 'PF e difese', nome: 'zero con i temporanei e ripresa',
        passi: [temporanei(6), colpoAZero, metti('dying', 1), cura(3), danno(1), curaPiena],
    },
    {
        famiglia: 'PF e difese', nome: 'i pulsanti pronti non passano il massimo',
        passi: [rapido(5), temporanei(4), rapido(-5), rapido(-10), rapido(10), rapido(5)],
    },
    {
        famiglia: 'PF e difese', nome: 'la cura si ferma al massimo ridotto da Risucchiato', torna: true,
        passi: [danno(5), metti('drained', 1), curaPiena, togli('drained'), curaPiena],
    },
    { famiglia: 'PF e difese', nome: 'della stessa resistenza vale la più alta', torna: true, passi: resistenze },
    {
        famiglia: 'PF e difese', nome: 'mutageno dell’energia: una resistenza e tre debolezze', torna: true,
        passi: [
            resistenza('fuoco 3 a mano', 3, [], t => t.resistenza('Fire', 3)), attiva(ENERGIA, { scelte: ['fire'] }), danno(6),
            finisce(ENERGIA), resistenza('tolta quella da 3', 0, [], t => t.togliResistenza('fire', 3)), curaPiena,
        ],
    },
    {
        famiglia: 'PF e difese', nome: 'mutageno del colosso: i suoi PF temporanei finiscono con lui', torna: true,
        passi: [attiva(COLOSSO), danno(3), accendi({ nome: 'Mantello', tipo: 'item', valore: 2, su: 'fortitude' }), finisce(COLOSSO), spegni('Mantello')],
    },
    {
        famiglia: 'PF e difese', nome: 'i PF temporanei scritti dopo il mutageno restano quando finisce',
        passi: [attiva(COLOSSO), temporanei(9), danno(2), finisce(COLOSSO), danno(8), curaPiena],
    },
];
