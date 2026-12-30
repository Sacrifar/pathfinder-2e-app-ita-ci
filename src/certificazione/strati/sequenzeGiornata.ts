/**
 * Gli scenari di una giornata d'avventura: risorse, durate, equipaggiamento, livello e ricarica della pagina, più le sequenze tirate a
 * sorte. Le famiglie dei soli numeri (effetti, condizioni, PF) stanno in sequenzeScenari.ts.
 * Fonti degli attesi (Player Core, righe del .txt): slot del Bardo p. 97 r. 7742-7775; Rifocalizzare p. 298 r. 22836-22848; inizio e fine
 * del turno p. 435-436 r. 33452-33515; riposo p. 439 r. 33755-33775; Alzare lo Scudo p. 419 r. 32248-32253; oggetto rotto p. 269
 * r. 20721-20728 e p. 270 r. 20760; scudo d'acciaio p. 274 e equipment/steel-shield.json; Morente e Ferito come in sequenzeAtteso.ts.
 */
import { mulberry32 } from '../banco/seme';
import { armaDaiDati, armaturaDaiDati } from '../oracolo/oggetti';
import type { Arma } from '../oracolo/tipi';
import type { Tavolo } from './sequenze';
import type { Addosso, Bonus, Modello } from './sequenzeAtteso';
import {
    abbassa, accendi, alza, attiva, COLOSSO, cura, curaPiena, danno, EROISMO, finisce, metti, passo, pronto, spegni, temporanei, togli,
    type Passo, type Scenario,
} from './sequenzeScenari';

// ---------- Risorse ----------

/** Slot giornalieri del Bardo per rango, dalla tabella: 3 per rango, 2 per il rango appena arrivato, 1 solo di 10°. */
export function slotDelBardo(livello: number): Record<string, number> {
    const alto = Math.min(9, Math.ceil(livello / 2));
    const out: Record<string, number> = {};
    for (let r = 1; r <= alto; r++) out[r] = r === alto && livello % 2 === 1 && livello < 19 ? 2 : 3;
    if (livello >= 19) out[10] = 1;
    return out;
}

export const guardaSlot = (t: Tavolo, m: Modello) => {
    m.osserva.set('slot', {
        leggi: () => t.slot(),
        atteso: () => Object.fromEntries(Object.entries(slotDelBardo(m.c.livello)).map(([r, n]) => [r, `${n - (m.slotUsati[r] ?? 0)}/${n}`])),
    });
};
const guardaFuoco = (t: Tavolo, m: Modello) => {
    m.osserva.set('focalizzazione', { leggi: () => t.focalizzazione(), atteso: () => ({ punti: m.fuoco, max: m.fuocoMax }) });
};
const guardaRisorse = (t: Tavolo, m: Modello) => {
    m.osserva.set('risorse', { leggi: () => t.risorse(Object.keys(m.risorse)), atteso: () => Object.fromEntries(Object.entries(m.risorse).map(([n, r]) => [n, `${r.resta} / ${r.max}`])) });
};
const guardaZaino = (t: Tavolo, m: Modello) => {
    m.osserva.set('zaino', { leggi: () => t.zaino(Object.keys(m.zaino)), atteso: () => ({ ...m.zaino }) });
};

const lancia = (rango: number) => passo(`lancia un incantesimo di rango ${rango}`, async (t, m) => {
    await t.lancia(rango);
    m.slotUsati[rango] = (m.slotUsati[rango] ?? 0) + 1;
});
const finisciGliSlot = (rango: number) => passo(`finisce gli slot di rango ${rango}`, async (t, m) => {
    const max = slotDelBardo(m.c.livello)[rango];
    for (let i = m.slotUsati[rango] ?? 0; i < max; i++) await t.lancia(rango);
    m.slotUsati[rango] = max;
    if (await t.puoLanciare(rango)) throw new Error('Il comando Lancia risponde ancora a slot finiti');
});
const lanciaFuoco = passo('lancia un incantesimo di focalizzazione', async (t, m) => {
    await t.lanciaFuoco();
    m.fuoco--;
});
const finisciIlFuoco = passo('finisce i punti focalizzazione', async (t, m) => {
    for (; m.fuoco > 0; m.fuoco--) await t.lanciaFuoco();
    if (await t.puoLanciareFuoco()) throw new Error('Il comando Lancia risponde ancora senza punti focalizzazione');
});
const rifocalizza = passo('rifocalizza', async (t, m) => {
    await t.rifocalizza();
    m.fuoco = Math.min(m.fuocoMax, m.fuoco + 1);
});
export const riposa = passo('riposo lungo', async (t, m) => {
    await t.riposa();
    m.riposa();
});
const curaFerite = (dadi: number) => passo(`Curare Ferite riuscito, ${dadi} ai dadi`, async (t, m) => {
    // CD 15, successo: 2d8 PF e la condizione Ferito finisce (PC p. 242 e actions/treat-wounds.json)
    await t.curaFerite(dadi);
    m.cura(dadi);
    m.condizioni.delete('wounded');
});

const risorsa = (nome: string, max: number, quando: 'daily' | 'per-encounter') => passo(`aggiunge ${nome}`, async (t, m) => {
    await t.nuovaRisorsa(nome, max, quando);
    m.risorse[nome] = { resta: max, max, quando };
});
const usa = (nome: string) => passo(`usa ${nome}`, async (t, m) => {
    await t.risorsa(nome, -1);
    m.risorse[nome].resta--;
});
const prendi = (nome: string, quanti: number) => passo(`prende ${nome}`, async (t, m) => {
    await t.prendi(nome);
    m.zaino[nome] = quanti;
});
const conta = (nome: string, delta: 1 | -1) => passo(`${nome} ${delta > 0 ? '+1' : '−1'}`, async (t, m) => {
    await t.quantita(nome, delta);
    m.zaino[nome] += delta;
});

export const RISORSE_INCANTATORE: Scenario[] = [
    {
        famiglia: 'risorse', nome: 'slot spesi, finiti e tornati col riposo', torna: true,
        prepara: guardaSlot,
        passi: [lancia(1), danno(2), finisciGliSlot(1), curaPiena, riposa, lancia(1), riposa],
    },
    {
        famiglia: 'risorse', nome: 'punti focalizzazione: Rifocalizzare ne rende uno, la notte tutti', torna: true,
        prepara: guardaFuoco,
        passi: [lanciaFuoco, rifocalizza, finisciIlFuoco, rifocalizza, lanciaFuoco, riposa],
    },
];

export const RISORSE: Scenario[] = [
    {
        famiglia: 'risorse', nome: 'usi al giorno e per incontro',
        prepara: guardaRisorse,
        passi: [
            risorsa('Bacchetta', 2, 'daily'), risorsa('Grido', 1, 'per-encounter'), usa('Bacchetta'), usa('Grido'),
            passo('fine dell’incontro', async (t, m) => { await t.fineIncontro(); m.fineIncontro(); }), usa('Bacchetta'), riposa,
        ],
    },
    {
        famiglia: 'risorse', nome: 'frecce e pozioni non tornano con la notte',
        prepara: guardaZaino,
        passi: [
            // equipment/arrows.json: la confezione è di 10
            prendi('Arrows', 10), conta('Arrows', -1), prendi('Healing Potion (Minor)', 1), conta('Healing Potion (Minor)', 1), conta('Arrows', -1),
            conta('Healing Potion (Minor)', -1), riposa, passo('beve l’ultima pozione', async (t, m) => {
                await t.quantita('Healing Potion (Minor)', -1);
                m.zaino['Healing Potion (Minor)'] = 0;
            }),
        ],
    },
];

/** Chiede l'addestramento in Medicina (PC p. 242). */
export const MEDICINA: Scenario[] = [{
    famiglia: 'risorse', nome: 'Curare Ferite toglie Ferito e rende i PF tirati',
    passi: [metti('wounded', 2), danno(6), curaFerite(5), danno(3)],
}];

// ---------- Durate ----------

const fineTurno = passo('fine del turno', async (t, m) => { await t.fineTurno(); m.fineTurno(); });
const inizioTurno = passo('inizio del turno', async (t, m) => { await t.inizioTurno(); m.inizioTurno(); });
const fineIncontro = passo('fine dell’incontro', async (t, m) => { await t.fineIncontro(); m.fineIncontro(); });

const b = (nome: string, tipo: Bonus['tipo'], valore: number, su: Bonus['su'], durata?: number): Bonus => ({ nome, tipo, valore, su, ...durata && { durata } });

/**
 * Tanto danno quanto ne cura una notte: con Risucchiato che cala nella stessa notte il manuale non dice se la cura si ferma al massimo di
 * prima o a quello di dopo, e così i due modi danno lo stesso numero.
 */
const dannoDiUnaNotte = passo('danno pari alla cura di una notte', async (t, m) => {
    const n = m.curaDellaNotte;
    await t.danno(n);
    m.danno(n);
});

export const DURATE: Scenario[] = [
    {
        famiglia: 'durate', nome: 'un bonus di due round finisce all’inizio del secondo turno dopo', torna: true,
        passi: [accendi(b('Guardia', 'circumstance', 1, 'ac', 2)), accendi(b('Coro', 'status', 1, 'will', 3)), fineTurno, inizioTurno, fineTurno, inizioTurno, fineTurno, inizioTurno],
    },
    {
        famiglia: 'durate', nome: 'Spaventato cala a fine turno, Infermo resta', torna: true,
        passi: [metti('sickened', 1), metti('frightened', 2), inizioTurno, fineTurno, fineTurno, togli('sickened')],
    },
    {
        famiglia: 'durate', nome: 'finito l’incontro cade ciò che dura un minuto, la notte il resto', torna: true,
        passi: [
            pronto('bless'), pronto('heroismSaves'), accendi(b('Stendardo', 'item', 1, 'perception')), fineTurno, inizioTurno, fineIncontro, riposa, spegni('Stendardo'),
        ],
    },
    {
        famiglia: 'durate', nome: 'la notte abbassa Risucchiato e Condannato, toglie Affaticato, lascia Goffo',
        passi: [metti('drained', 2), metti('doomed', 1), metti('fatigued'), metti('clumsy', 1), dannoDiUnaNotte, riposa, togli('clumsy'), riposa],
    },
    {
        famiglia: 'durate', nome: 'la notte finisce gli effetti della libreria e i loro PF temporanei', torna: true,
        passi: [attiva(EROISMO(3)), attiva(COLOSSO), danno(2), fineTurno, inizioTurno, riposa],
    },
];

// ---------- Equipaggiamento ----------

/** Cambia ciò che si ha addosso: l'oracolo ricalcola le basi dai dati grezzi degli oggetti. */
export const cambia = (nome: string, fai: (t: Tavolo) => Promise<void>, addosso: (prima: Addosso) => Addosso) => passo(nome, async (t, m, g) => {
    await fai(t);
    m.addosso = addosso(m.addosso);
    m.nuovaBase(g.con(m.c.livello, m.addosso));
});
export const indossa = (nome: string, file: string) => cambia(`indossa ${nome}`, t => t.indossa(nome), a => ({ ...a, armatura: armaturaDaiDati(file) }));
export const togliArmatura = cambia('toglie l’armatura', t => t.togliArmatura(), a => ({ ...a, armatura: undefined }));
const impugna = (nome: string, file: string, dueMani: boolean, fai: (t: Tavolo) => Promise<void>, verbo: string) =>
    cambia(`${verbo} ${nome}`, fai, a => ({ ...a, armi: { ...a.armi, [nome]: armaDaiDati(file, { dueMani }) } }));
const senzaArma = (nome: string, fai: (t: Tavolo) => Promise<void>, verbo: string) => cambia(`${verbo} ${nome}`, fai, a => {
    const { [nome]: _via, ...armi } = a.armi ?? {};
    return { ...a, armi };
});

/** equipment/bastard-sword.json: d8 a una mano, d12 a due (tratto two-hand, PC p. 283). */
const SPADA = 'Bastard Sword';
const spada = (dueMani: boolean, fai: (t: Tavolo) => Promise<void>, verbo: string) => impugna(SPADA, 'bastard-sword', dueMani, fai, verbo);
export const prendeSpada = spada(false, t => t.prendiArma(SPADA), 'prende');
const aDueMani = spada(true, t => t.presa(SPADA), 'a due mani');
const aUnaMano = spada(false, t => t.presa(SPADA), 'a una mano');
const riprendeSpada = spada(false, t => t.impugna(SPADA), 'riprende');

const guardaScudo = (t: Tavolo, m: Modello) => {
    m.osserva.set('scudo', { leggi: () => t.scudo(), atteso: () => m.scudo && { pf: m.scudo.pf, max: m.scudo.max, rotto: m.scudoRotto, alzato: m.scudo.alzato } });
};
const colpoAlloScudo = (n: 5 | 1) => passo(`${n} danni allo scudo`, async (t, m) => {
    await t.pfScudo(n === 5 ? -5 : -1);
    m.scudo!.pf -= n;
    // Uno scudo rotto non si può usare: smette di essere alzato (PC p. 269)
    if (m.scudoRotto) m.scudo!.alzato = false;
});
/** Con lo scudo in mano si può colpire: arma da guerra, 1d4 contundenti (PC p. 278, r. 21414, e p. 274, r. 21093). */
const COLPO_DI_SCUDO: Arma = { nome: 'shield-bash', categoria: 'martial', dado: 4, tratti: [], tipoDanno: 'bludgeoning' };
const prendeScudo = passo('imbraccia lo scudo d’acciaio', async (t, m, g) => {
    await t.imbraccia('Steel Shield');
    m.addosso = { ...m.addosso, armi: { ...m.addosso.armi, 'Shield Bash': COLPO_DI_SCUDO } };
    m.nuovaBase(g.con(m.c.livello, m.addosso));
    m.scudo = { pf: 20, max: 20, soglia: 10, bonus: 2, alzato: false };
});
const alzaScudo = passo('alza lo scudo', async (t, m) => {
    await t.alzaScudo();
    m.scudo!.alzato = true;
});

const investi = (nome: string, su: Bonus['su']) => passo(`investe ${nome}`, async (t, m) => {
    await t.investi(nome);
    m.fissi.push({ nome, righe: [{ tipo: 'item', valore: 1, su }] });
});
const disinvesti = (nome: string) => passo(`toglie l’investitura a ${nome}`, async (t, m) => {
    await t.investi(nome);
    m.fissi = m.fissi.filter(e => e.nome !== nome);
});

export const EQUIPAGGIAMENTO: Scenario[] = [
    {
        famiglia: 'equipaggiamento', nome: 'armatura indossata, cambiata e tolta con altri bonus di oggetto',
        passi: [
            indossa('Leather Armor', 'leather-armor'), accendi(b('Amuleto', 'item', 1, 'ac')), indossa('Chain Shirt', 'chain-shirt'),
            accendi(b('Egida', 'item', 3, 'ac')), metti('clumsy', 1), togliArmatura, togli('clumsy'), spegni('Egida'), spegni('Amuleto'),
        ],
    },
    {
        famiglia: 'equipaggiamento', nome: 'spada a una mano, a due, riposta e ripresa',
        passi: [prendeSpada, metti('enfeebled', 1), aDueMani, togli('enfeebled'), aUnaMano, senzaArma(SPADA, t => t.riponi(SPADA), 'ripone'), riprendeSpada],
    },
    {
        // equipment/staff.json: arma semplice, d4 a una mano e d8 a due. Nel catalogo si cerca scrivendo il suo nome
        famiglia: 'equipaggiamento', nome: 'il bastone semplice si trova cercandolo per nome',
        passi: [impugna('Staff', 'staff', false, t => t.prendiArma('Staff'), 'prende'), impugna('Staff', 'staff', true, t => t.presa('Staff'), 'a due mani')],
    },
    {
        famiglia: 'equipaggiamento', nome: 'scudo alzato, rotto e riparato',
        prepara: guardaScudo,
        passi: [
            prendeScudo, alzaScudo, accendi(b('Riparo', 'circumstance', 1, 'ac')), colpoAlloScudo(5), colpoAlloScudo(5),
            passo('ripara lo scudo', async (t, m) => { await t.pfScudo(5); m.scudo!.pf += 5; }), alzaScudo, spegni('Riparo'),
        ],
    },
    {
        famiglia: 'equipaggiamento', nome: 'lo scudo resta alzato fino all’inizio del turno dopo',
        prepara: guardaScudo,
        passi: [prendeScudo, alzaScudo, fineTurno, inizioTurno],
    },
    {
        famiglia: 'equipaggiamento', nome: 'due oggetti investiti con lo stesso bonus valgono uno',
        // equipment/bracelet-of-dashing.json e boots-of-elvenkind.json: +1 di oggetto ad Acrobazia quando investiti
        passi: [
            passo('prende il bracciale', t => t.prendi('Bracelet of Dashing')), investi('Bracelet of Dashing', 'skill:acrobatics'),
            passo('prende gli stivali', t => t.prendi('Boots of Elvenkind')), investi('Boots of Elvenkind', 'skill:acrobatics'),
            disinvesti('Bracelet of Dashing'), disinvesti('Boots of Elvenkind'),
        ],
    },
];

// ---------- Livello e ricarica ----------

const livello = (delta: 1 | -1) => passo(`livello ${delta > 0 ? 'su' : 'giù'}`, async (t, m, g) => {
    await t.livello(delta);
    m.nuovaBase(g.con(m.c.livello + delta, m.addosso));
});
/** F5: il testo della scheda deve essere quello di un attimo prima, parola per parola. */
const ricarica = passo('ricarica la pagina', async t => {
    await t.scheda('weapons');
    const prima = t.fotografia();
    await t.ricarica();
    await t.scheda('weapons');
    t.fotografia().forEach((x, i) => { if (x !== prima[i]) throw new Error(`Ricaricata, il testo ${i} cambia: ${prima[i].slice(0, 400)} → ${x.slice(0, 400)}`); });
});

export const LIVELLO: Scenario[] = [
    {
        famiglia: 'livello e ricarica', nome: 'giù e su con bonus, condizione e ferite', torna: true,
        passi: [accendi(b('Inno', 'status', 1, 'ac')), metti('frightened', 1), danno(3), livello(-1), livello(1), togli('frightened'), spegni('Inno'), curaPiena],
    },
    {
        famiglia: 'livello e ricarica', nome: 'ricarica a metà combattimento', torna: true,
        passi: [
            danno(5), temporanei(4), metti('grabbed'), accendi(b('Coro', 'status', 1, 'all-saves', 3)), fineTurno, ricarica, inizioTurno, togli('grabbed'), spegni('Coro'),
            danno(4), ricarica, curaPiena,
        ],
    },
    {
        famiglia: 'livello e ricarica', nome: 'due livelli giù, ricarica, due su', torna: true,
        passi: [attiva(COLOSSO), metti('drained', 1), livello(-1), livello(-1), ricarica, livello(1), livello(1), togli('drained'), finisce(COLOSSO), curaPiena],
    },
    {
        famiglia: 'livello e ricarica', nome: 'l’equipaggiamento resta addosso attraverso livelli e ricarica',
        passi: [
            indossa('Leather Armor', 'leather-armor'), prendeSpada, aDueMani, livello(-1), ricarica, livello(1), togliArmatura,
        ],
    },
];
export const LIVELLO_INCANTATORE: Scenario[] = [{
    famiglia: 'livello e ricarica', nome: 'gli slot spesi restano spesi dopo giù, su e ricarica',
    prepara: guardaSlot,
    passi: [lancia(1), lancia(1), livello(-1), livello(1), ricarica, riposa],
}];

// ---------- Sequenze a sorte ----------

const BERSAGLI: Bonus['su'][] = ['ac', 'fortitude', 'reflex', 'will', 'all-saves', 'perception', 'strike-attack', 'damage', 'skill-*'];
const CON_GRADO = ['frightened', 'sickened', 'clumsy', 'enfeebled', 'stupefied'];
const SENZA_GRADO = ['off-guard', 'grabbed', 'prone', 'fatigued', 'blinded'];

/**
 * Una sequenza a sorte: `quanti` gesti che accendono, alzano, abbassano, spengono, feriscono, curano, ricaricano o cambiano livello, poi tutto
 * si spegne in ordine sparso e i PF tornano pieni. Dipende solo dal seme. Due proprietà valgono per ogni seme: alla fine la scheda è quella
 * di partenza (`torna`) e una ricarica non cambia niente (il passo `ricarica`).
 */
export function aSorte(seme: number, quanti = 9): Scenario {
    const caso = mulberry32(seme);
    const uno = <T>(x: readonly T[]) => x[Math.floor(caso() * x.length)];
    const bonus: string[] = [];
    const gradi = new Map<string, number>();
    const passi: Passo[] = [];
    let sotto = 0, ricariche = 0;
    const gesti: [peso: number, quando: () => boolean, fai: () => void][] = [
        [4, () => bonus.length < 5, () => {
            const nome = 'Bonus ' + (passi.length + 1);
            bonus.push(nome);
            const tipo = uno(['status', 'circumstance', 'item', 'untyped'] as const);
            passi.push(accendi(b(nome, tipo, 1 + Math.floor(caso() * 3), uno(BERSAGLI))));
        }],
        [3, () => bonus.length > 1, () => passi.push(spegni(bonus.splice(Math.floor(caso() * bonus.length), 1)[0]))],
        [3, () => CON_GRADO.some(c => !gradi.has(c)), () => {
            const c = uno(CON_GRADO.filter(x => !gradi.has(x)));
            gradi.set(c, 1 + Math.floor(caso() * 2));
            passi.push(metti(c, gradi.get(c)));
        }],
        [2, () => SENZA_GRADO.some(c => !gradi.has(c)), () => {
            const c = uno(SENZA_GRADO.filter(x => !gradi.has(x)));
            gradi.set(c, 0);
            passi.push(metti(c));
        }],
        [2, () => [...gradi.values()].some(v => v > 0 && v < 4), () => {
            const c = uno([...gradi].filter(([, v]) => v > 0 && v < 4).map(([s]) => s));
            gradi.set(c, gradi.get(c)! + 1);
            passi.push(alza(c));
        }],
        [2, () => [...gradi.values()].some(v => v > 1), () => {
            const c = uno([...gradi].filter(([, v]) => v > 1).map(([s]) => s));
            gradi.set(c, gradi.get(c)! - 1);
            passi.push(abbassa(c));
        }],
        [1, () => gradi.size > 1, () => {
            const c = uno([...gradi.keys()]);
            gradi.delete(c);
            passi.push(togli(c));
        }],
        // Danno e cura solo al livello di partenza: per i PF segnati a un livello e portati a un altro non c'è una regola
        [2, () => !sotto, () => passi.push(danno(1 + Math.floor(caso() * 3)))],
        [1, () => !sotto, () => passi.push(cura(1 + Math.floor(caso() * 4)))],
        [2, () => sotto < 2, () => { sotto++; passi.push(livello(-1)); }],
        [2, () => sotto > 0, () => { sotto--; passi.push(livello(1)); }],
        [2, () => ricariche < 2, () => { ricariche++; passi.push(ricarica); }],
    ];
    while (passi.length < quanti) {
        const possibili = gesti.filter(([, quando]) => quando());
        let n = caso() * possibili.reduce((s, [peso]) => s + peso, 0);
        const scelto = possibili.find(([peso]) => (n -= peso) < 0) ?? possibili[0];
        scelto[2]();
    }
    for (; sotto > 0; sotto--) passi.push(livello(1));
    const spegnere = [...bonus.map(spegni), ...[...gradi.keys()].map(togli)].map(p => ({ p, n: caso() })).sort((x, y) => x.n - y.n).map(x => x.p);
    return { famiglia: 'a sorte', nome: `seme ${seme}`, torna: true, passi: [...passi, ...spegnere, curaPiena] };
}
