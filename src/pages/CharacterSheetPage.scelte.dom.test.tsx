// @vitest-environment happy-dom
/**
 * Le scelte principali della scheda (zona 4b, voce 11): stirpe, background, classe, seconda classe, abilita' da Intelligenza, casella di talento
 * svuotata, regole varianti e tattiche del Comandante. Si preme la riga del piano, si conferma nella finestra e si rileggono i numeri in alto;
 * poi si ricarica la pagina e devono essere gli stessi.
 *
 * Gli attesi vengono dalle regole (Player Core, GM Core per le varianti, Battlecry! per il Comandante). Guerriero di 1° livello con Cos +1:
 * 10 PF di classe + 1 + quelli della stirpe (umano 8, orco 10). Barbaro 12 PF, mago 6; con la Classe Doppia vale il dado migliore.
 * Volonta' di 1° con Sag +0: addestrato +3 (guerriero, ranger), esperto +5 (barbaro, mago).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { ancestries, backgrounds, heritages } from '../data';
import { getTacticsByTier } from '../utils/commanderTactics';
import type { Character } from '../types/character';
import { upsertCharacter } from '../utils/characterStorage';
import { classe, personaggio, talento } from './personaggioTestUtils';
import {
    apriScheda, assesta, chiudiPagina, conTesto, guerriero, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, tutti, uno,
} from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

const pulito = (nodo: Element) => nodo.textContent!.replace(/\s+/g, ' ').trim();
const trova = <T extends { name: string }>(elenco: T[], nome: string): T => {
    const trovato = elenco.find(e => e.name === nome);
    if (!trovato) throw new Error(`Assente nei dati: ${nome}`);
    return trovato;
};
const stirpe = (nome: string) => trova(ancestries, nome).id;
const background = (nome: string) => trova(backgrounds, nome).id;
const lignaggio = (nome: string) => trova(heritages, nome).id;

/** Il piano si ricalcola a pezzi dopo ogni modifica: si aspetta quello nuovo. */
async function pianoPronto() {
    for (let giro = 0; giro < 200 && document.querySelector('[data-testid="plan-pending"]'); giro++) {
        await act(async () => { await new Promise(r => setTimeout(r, 5)); });
    }
    uno('[data-testid^="plan-ready-"]');
}
const riga = (id: string) => document.querySelector<HTMLElement>(`[data-testid="plan-${id}"]`);
/** Quello che c'e' scritto nella riga del piano; `null` se la riga non c'e'. */
async function piano(id: string) {
    await pianoPronto();
    const trovata = riga(id);
    return trovata && pulito(trovata.querySelector('.choice-value') ?? trovata);
}
/** Gli id delle righe del piano che cominciano cosi'. */
async function righe(inizio: string) {
    await pianoPronto();
    return tutti(`[data-choice-id^="${inizio}"]`).map(n => n.dataset.choiceId!);
}
async function apreRiga(id: string) {
    await pianoPronto();
    await premi(`[data-testid="plan-${id}"]`);
}
const seleziona = () => premi('.modal-footer .modal-btn-primary');
/** Apre la riga, prende la voce della finestra e preme «Seleziona». */
async function sceglie(rigaPiano: string, voce: string) {
    await apreRiga(rigaPiano);
    await premi(`[data-testid="${voce}"]`);
    await seleziona();
}
/** Nella finestra dei talenti scrive il nome nella ricerca e preme la voce. */
async function cercaTalento(nome: string) {
    await scrivi(uno<HTMLInputElement>('[data-testid="feat-search"]'), nome);
    await assesta();
    const voce = tutti('[data-testid^="feat-"]:not(input)').find(n => tutti('*', n).some(p => pulito(p) === nome));
    if (!voce) throw new Error(`Talento non in elenco: ${nome}`);
    await premi(voce);
}

const ca = () => pulito(uno('.survival-ac .ac-value'));
/** Forza, Destrezza, Costituzione, Intelligenza, Saggezza, Carisma. */
const punteggi = () => tutti('.ability-scores-bar .ability-value').map(pulito).join(' ');
const pf = () =>Number(pulito(uno('.survival-hp .hp-max')));
/** Tempra, Riflessi, Volonta'. */
const tiri = () => tutti('.survival-saves .save-value').map(pulito).slice(0, 3).join(' ');
/** Taglia e Velocita'. */
const fisico = () => ['Taglia', 'Velocità'].map(nome => pulito(uno('.physical-value', conTesto('.physical-stat', nome)))).join(' · ');
const abilita = (nome: string) => {
    const trovata = tutti('.skill-item').find(n => pulito(uno('.skill-name', n)) === nome);
    if (!trovata) throw new Error(`Abilita' assente: ${nome}`);
    return pulito(uno('.skill-modifier', trovata));
};
const VUOTO = 'Non selezionato';
const umano = (extra: Partial<Character> = {}) => guerriero({ ancestryId: stirpe('Human'), ...extra });
/** Tutti a 10 di base e ogni aumento del 1° livello gia' scelto: stirpe For e Cos, background For e Des, classe For, liberi For, Des, Cos e Sag. */
const conOgniAumento = () => umano({
    backgroundId: background('Warrior'), abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    abilityBoosts: { ancestry: ['str', 'con'], background: ['str', 'dex'], class: 'str', free: ['str', 'dex', 'con', 'wis'], levelUp: {} },
});

describe('Stirpe', () => {
    const vede = async () => ({ stirpe: await piano('ancestry'), lignaggio: await piano('heritage'), pf: pf(), fisico: fisico() });

    it('la prima scelta porta PF, taglia e Velocità, e resta dopo la ricarica', async () => {
        await apriScheda(guerriero());
        expect(await vede()).toMatchObject({ stirpe: VUOTO, pf: 11 });
        await sceglie('ancestry', `ancestry-${stirpe('Human')}`);
        const dopo = { stirpe: 'Umano', lignaggio: VUOTO, pf: 19, fisico: 'Medio · 7,5 m' };
        expect(await vede()).toEqual(dopo);
        await riapri();
        expect(await vede()).toEqual(dopo);
    });

    it('cambiata, il lignaggio di prima se ne va con i suoi effetti', async () => {
        await apriScheda(umano({ heritageId: lignaggio('Skilled Human') }));
        expect((await vede()).lignaggio).not.toBe(VUOTO);
        await sceglie('ancestry', `ancestry-${stirpe('Orc')}`);
        const dopo = { stirpe: 'Orco', lignaggio: VUOTO, pf: 21, fisico: 'Medio · 7,5 m' };
        expect(await vede()).toEqual(dopo);
        await riapri();
        expect(await vede()).toEqual(dopo);
    });

    it('cambiata, Velocità, taglia e attributi sono quelli della nuova, senza gli aumenti scelti con quella di prima', async () => {
        const vedeTutto = async () => ({ stirpe: await piano('ancestry'), pf: pf(), fisico: fisico(), punteggi: punteggi() });
        const con = umano();
        await apriScheda({ ...con, abilityBoosts: { ...con.abilityBoosts, ancestry: ['str', 'con'] } });
        // Forza 18 di base, 19 con la classe e 20 con l'aumento libero dell'umano
        expect(await vedeTutto()).toEqual({ stirpe: 'Umano', pf: 20, fisico: 'Medio · 7,5 m', punteggi: '20 12 14 10 10 10' });
        await sceglie('ancestry', `ancestry-${stirpe('Dwarf')}`);
        // Nano: +Cos, +Sag, -Car, 10 PF, 6 m
        const nano = { stirpe: 'Nano', pf: 22, fisico: 'Medio · 6 m', punteggi: '19 12 14 10 12 8' };
        expect(await vedeTutto()).toEqual(nano);
        await riapri();
        expect(await vedeTutto()).toEqual(nano);
        await sceglie('ancestry', `ancestry-${stirpe('Halfling')}`);
        // Halfling: +Des, +Sag, -For (18 - 2, poi +2 della classe), 6 PF, Piccolo
        const halfling = { stirpe: 'Halfling', pf: 17, fisico: 'Piccolo · 7,5 m', punteggi: '18 14 12 10 12 10' };
        expect(await vedeTutto()).toEqual(halfling);
        await riapri();
        expect(await vedeTutto()).toEqual(halfling);
    });

    it('cambiata, restano gli aumenti del background, della classe e quelli liberi', async () => {
        const vedeNumeri = async () => ({ stirpe: await piano('ancestry'), background: await piano('background'), punteggi: punteggi(), pf: pf() });
        await apriScheda(conOgniAumento());
        expect(await vedeNumeri()).toEqual({ stirpe: 'Umano', background: 'Combattente', punteggi: '18 14 14 10 12 10', pf: 20 });
        await sceglie('ancestry', `ancestry-${stirpe('Dwarf')}`);
        // For: background, classe e libero. Des: background e libero. Cos e Sag: nano e libero. Car: difetto del nano
        const nano = { stirpe: 'Nano', background: 'Combattente', punteggi: '16 14 14 10 14 8', pf: 22 };
        expect(await vedeNumeri()).toEqual(nano);
        await riapri();
        expect(await vedeNumeri()).toEqual(nano);
    });

    it('chiusa con «Annulla» non cambia niente', async () => {
        await apriScheda(umano());
        const prima = await vede();
        await apreRiga('ancestry');
        await premi(`[data-testid="ancestry-${stirpe('Orc')}"]`);
        await premi(pulsante('Annulla'));
        expect(await vede()).toEqual(prima);
    });
});

describe('Background', () => {
    /** Quali dei due talenti si leggono nel piano, in qualunque riga: quello del background di prima non deve restare altrove. */
    const talenti = async () => {
        await pianoPronto();
        return ['Studente del Canone', 'Sguardo Intimidatorio'].filter(nome => tutti('[data-choice-id] .choice-value').some(n => pulito(n) === nome));
    };
    const vede = async () => ({
        background: await piano('background'), talenti: await talenti(), religione: abilita('Religione'), intimidire: abilita('Intimidazione'),
    });

    it('porta abilità e talento; cambiato, quelli di prima lasciano il posto ai nuovi', async () => {
        await apriScheda(umano());
        await sceglie('background', `background-${background('Acolyte')}`);
        // Sag +0 e Car +0: addestrato al 1° livello e' +3
        const accolito = { background: 'Accolito', talenti: ['Studente del Canone'], religione: '+3', intimidire: '+0' };
        expect(await vede()).toEqual(accolito);
        await riapri();
        expect(await vede()).toEqual(accolito);
        await sceglie('background', `background-${background('Warrior')}`);
        const combattente = { background: 'Combattente', talenti: ['Sguardo Intimidatorio'], religione: '+0', intimidire: '+3' };
        expect(await vede()).toEqual(combattente);
        await riapri();
        expect(await vede()).toEqual(combattente);
    });

    it('cambiato, porta la sua Sapienza e toglie gli aumenti scelti con quello di prima', async () => {
        const sapienze = () => tutti('.skill-item').map(n => `${pulito(uno('.skill-name', n))} ${pulito(uno('.skill-modifier', n))}`).filter(t => t.startsWith('Sapienza'));
        const vedeNumeri = () => ({ sapienze: sapienze(), punteggi: punteggi(), pf: pf() });
        const con = umano({ backgroundId: background('Warrior') });
        await apriScheda({ ...con, abilityBoosts: { ...con.abilityBoosts, background: ['str', 'con'] } });
        expect(vedeNumeri()).toEqual({ sapienze: ['Sapienza (Guerra) +3'], punteggi: '20 12 14 10 10 10', pf: 20 });
        await sceglie('background', `background-${background('Acolyte')}`);
        const accolito = { sapienze: ['Sapienza (Scrittura) +3'], punteggi: '19 12 12 10 10 10', pf: 19 };
        expect(vedeNumeri()).toEqual(accolito);
        await riapri();
        expect(vedeNumeri()).toEqual(accolito);
    });

    it('cambiato, restano gli aumenti della stirpe, della classe e quelli liberi', async () => {
        const vedeNumeri = async () => ({ stirpe: await piano('ancestry'), background: await piano('background'), punteggi: punteggi(), pf: pf() });
        await apriScheda(conOgniAumento());
        expect(await vedeNumeri()).toEqual({ stirpe: 'Umano', background: 'Combattente', punteggi: '18 14 14 10 12 10', pf: 20 });
        await sceglie('background', `background-${background('Acolyte')}`);
        // For: stirpe, classe e libero. Cos: stirpe e libero. Des e Sag: solo il libero
        const accolito = { stirpe: 'Umano', background: 'Accolito', punteggi: '16 12 14 10 12 10', pf: 20 };
        expect(await vedeNumeri()).toEqual(accolito);
        await riapri();
        expect(await vedeNumeri()).toEqual(accolito);
    });

    it('riconfermato lo stesso, gli aumenti già scelti restano', async () => {
        const con = umano({ backgroundId: background('Warrior') });
        await apriScheda({ ...con, abilityBoosts: { ...con.abilityBoosts, background: ['str', 'con'] } });
        const prima = { pf: pf(), aumenti: salvato().abilityBoosts.background };
        await apreRiga('background');
        await seleziona();
        expect({ pf: pf(), aumenti: salvato().abilityBoosts.background }).toEqual(prima);
        expect(prima.aumenti).toEqual(['str', 'con']);
    });
});

describe('Classe e seconda classe', () => {
    const vede = async () => ({ classe: await piano('class'), pf: pf(), tiri: tiri() });

    it('la classe nuova porta i suoi PF e i suoi tiri salvezza', async () => {
        await apriScheda(umano());
        // Des +1, Cos +1, Sag +0: guerriero esperto in Tempra e Riflessi, mago solo in Volonta'
        expect(await vede()).toEqual({ classe: 'Guerriero', pf: 19, tiri: '+6 +6 +3' });
        await sceglie('class', `class-${classe('Wizard')}`);
        const mago = { classe: 'Mago', pf: 15, tiri: '+4 +4 +5' };
        expect(await vede()).toEqual(mago);
        await riapri();
        expect(await vede()).toEqual(mago);
    });

    it('riconfermata la stessa, i talenti scelti restano', async () => {
        await apriScheda(umano({ feats: [talento('Sudden Charge', 1)] }));
        expect(await piano('classFeat1-1') ?? await piano('classFeat1-0')).toBe('Carica Improvvisa');
        await apreRiga('class');
        await seleziona();
        expect(await piano('classFeat1-1') ?? await piano('classFeat1-0')).toBe('Carica Improvvisa');
    });

    const doppia = (extra: Partial<Character> = {}) => umano({ variantRules: { ...guerriero().variantRules, dualClass: true }, ...extra });
    const vedeDoppia = async () => ({ seconda: await piano('secondaryClass'), pf: pf(), tiri: tiri(), inAlto: pulito(uno('[data-testid="open-class"]')) });

    it('la seconda classe dà il dado e i tiri migliori delle due, e la prima non è tra le voci', async () => {
        await apriScheda(doppia());
        expect(await vedeDoppia()).toEqual({ seconda: VUOTO, pf: 19, tiri: '+6 +6 +3', inAlto: 'Guerriero' });
        await apreRiga('secondaryClass');
        expect(document.querySelector(`[data-testid="class-${classe('Fighter')}"]`)).toBeNull();
        await premi(`[data-testid="class-${classe('Barbarian')}"]`);
        await seleziona();
        const barbaro = { seconda: 'Barbaro', pf: 21, tiri: '+6 +6 +5', inAlto: 'Guerriero / Barbaro' };
        expect(await vedeDoppia()).toEqual(barbaro);
        await riapri();
        expect(await vedeDoppia()).toEqual(barbaro);
    });

    it('cambiata la seconda classe, quella di prima non lascia PF né competenze', async () => {
        await apriScheda(doppia({ secondaryClassId: classe('Barbarian') }));
        await sceglie('secondaryClass', `class-${classe('Ranger')}`);
        const ranger = { seconda: 'Ranger', pf: 19, tiri: '+6 +6 +3', inAlto: 'Guerriero / Ranger' };
        expect(await vedeDoppia()).toEqual(ranger);
        await riapri();
        expect(await vedeDoppia()).toEqual(ranger);
    });
});

describe('Abilità da Intelligenza', () => {
    const quinto = () => umano({ level: 5 });
    const aumenta = async (...quali: string[]) => {
        await apreRiga('boosts5');
        for (const nome of quali) await premi(tutti('.level-up-boost').find(n => pulito(uno('.boost-ability-name', n)) === nome)!);
        await seleziona();
    };
    const voce = (nome: string) => tutti('.selection-modal .selection-list-item').find(n => pulito(uno('.item-name', n)) === nome)!;
    /** La riga del piano: assente, da fare o fatta. */
    const casella = async () => {
        await pianoPronto();
        const trovata = riga('intBonusSkills5');
        return trovata ? trovata.dataset.pending === 'true' ? 'da fare' : 'fatta' : 'assente';
    };

    it('l\'aumento di Intelligenza al 5° apre una casella: l\'abilità scelta diventa addestrata e resta', async () => {
        await apriScheda(quinto());
        expect([await casella(), abilita('Arcano')]).toEqual(['assente', '+0']);
        await aumenta('Intelligenza', 'Forza', 'Destrezza', 'Costituzione');
        expect([await casella(), abilita('Arcano')]).toEqual(['da fare', '+1']);
        await apreRiga('intBonusSkills5');
        expect(pulsante('Applica').disabled, 'senza scelta').toBe(true);
        await premi(voce('Arcano'));
        await premi(pulsante('Applica'));
        // Int +1, 5° livello, addestrato: 1 + 5 + 2
        expect([await casella(), abilita('Arcano')]).toEqual(['fatta', '+8']);
        await riapri();
        expect([await casella(), abilita('Arcano')]).toEqual(['fatta', '+8']);
    });

    it('cambiata l\'abilità, quella di prima torna non addestrata', async () => {
        await apriScheda(quinto());
        await aumenta('Intelligenza', 'Forza', 'Destrezza', 'Costituzione');
        await apreRiga('intBonusSkills5');
        await premi(voce('Arcano'));
        await premi(pulsante('Applica'));
        await apreRiga('intBonusSkills5');
        await premi(voce('Arcano'));
        await premi(voce('Occultismo'));
        await premi(pulsante('Applica'));
        // Senza addestramento resta il solo Int +1
        const attesa = ['fatta', '+1', '+8'];
        expect([await casella(), abilita('Arcano'), abilita('Occultismo')]).toEqual(attesa);
        await riapri();
        expect([await casella(), abilita('Arcano'), abilita('Occultismo')]).toEqual(attesa);
    });
});

describe('Casella di talento', () => {
    const conTalenti = () => umano({
        level: 4, feats: [talento('Sudden Charge', 1), talento('Intimidating Strike', 2), talento('Cat Fall', 2, 'skill')],
    });
    const casella = async (livello: number, tipo = 'classFeat') => piano((await righe(`${tipo}${livello}-`))[0]);
    const vede = async () => [await casella(1), await casella(2), await casella(2, 'skillFeat')];
    const PIENE = ['Carica Improvvisa', 'Colpo Intimidatorio', 'Caduta Felina'];

    it('«Svuota» avverte che toglie i talenti di quel tipo a ogni livello: annullato non cambia niente, confermato li toglie', async () => {
        await apriScheda(conTalenti());
        expect(await vede()).toEqual(PIENE);
        await apreRiga((await righe('classFeat2-'))[0]);
        const chiede = vi.spyOn(window, 'confirm').mockReturnValue(false);
        await premi(pulsante('Svuota'));
        expect(chiede.mock.calls[0][0]).toContain('tutti i 2 talenti');
        expect(chiede.mock.calls[0][0]).toContain('Carica Improvvisa');
        expect(chiede.mock.calls[0][0]).toContain('Colpo Intimidatorio');
        expect(await vede()).toEqual(PIENE);
        chiede.mockReturnValue(true);
        await premi(pulsante('Svuota'));
        const svuotate = [VUOTO, VUOTO, 'Caduta Felina'];
        expect(await vede()).toEqual(svuotate);
        await riapri();
        expect(await vede()).toEqual(svuotate);
    });

    it('«Rimuovi» toglie solo il talento di quella casella', async () => {
        await apriScheda(conTalenti());
        await apreRiga((await righe('classFeat2-'))[0]);
        await cercaTalento('Colpo Intimidatorio');
        await premi(pulsante('Rimuovi'));
        const tolto = ['Carica Improvvisa', VUOTO, 'Caduta Felina'];
        expect(await vede()).toEqual(tolto);
        await riapri();
        expect(await vede()).toEqual(tolto);
    });
});

describe('Regole varianti', () => {
    /** Accende o spegne una regola dal menu, poi chiude il pannello. */
    async function regola(nome: string) {
        await premi('.topbar-menu-btn');
        await premi(conTesto('button', 'Configura regole varianti'));
        await premi(conTesto<HTMLElement>('h4', nome));
        await premi(pulsante('Chiudi'));
    }

    it('Archetipo Gratuito: caselle ai livelli pari; spento e riacceso, il talento scelto c\'è ancora', async () => {
        await apriScheda(umano({ level: 4 }));
        expect(await righe('archetypeFeat')).toEqual([]);
        await regola('Archetipo Gratuito');
        const caselle = await righe('archetypeFeat');
        expect(caselle.map(id => Number(/\d+/.exec(id)![0]))).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
        await apreRiga(caselle[0]);
        // La Dedizione dell'Arciere non ha prerequisiti
        await cercaTalento('Dedizione dell\'Arciere');
        await seleziona();
        expect(await piano(caselle[0])).toBe('Dedizione dell\'Arciere');
        await regola('Archetipo Gratuito');
        expect(await righe('archetypeFeat')).toEqual([]);
        await riapri();
        await regola('Archetipo Gratuito');
        expect(await piano(caselle[0])).toBe('Dedizione dell\'Arciere');
    });

    it('Competenza Senza Livello toglie il livello dai bonus, e spenta lo rimette', async () => {
        await apriScheda(umano({ level: 5 }));
        // Tempra e Riflessi da esperto (+4), Volonta' da esperto dal 3° (Bravery); CA 10 + Des 1 + addestrato 2 + livello 5
        expect([tiri(), ca()]).toEqual(['+10 +10 +9', '18']);
        await regola('Competenza Senza Livello');
        expect([tiri(), ca()]).toEqual(['+5 +5 +4', '13']);
        await riapri();
        expect([tiri(), ca()]).toEqual(['+5 +5 +4', '13']);
        await regola('Competenza Senza Livello');
        expect([tiri(), ca()]).toEqual(['+10 +10 +9', '18']);
    });

    it('più regole insieme: accenderne o spegnerne una lascia le altre come sono', async () => {
        const vede = async () => ({ archetipo: (await righe('archetypeFeat')).length, ca: ca(), tiri: tiri() });
        await apriScheda(umano({ level: 5 }));
        await regola('Archetipo Gratuito');
        await regola('Progressione Automatica dei Bonus');
        expect(await vede()).toEqual({ archetipo: 10, ca: '19', tiri: '+10 +10 +9' });
        await regola('Competenza Senza Livello');
        const tutte = { archetipo: 10, ca: '14', tiri: '+5 +5 +4' };
        expect(await vede()).toEqual(tutte);
        await riapri();
        expect(await vede()).toEqual(tutte);
        await regola('Progressione Automatica dei Bonus');
        expect(await vede()).toEqual({ archetipo: 10, ca: '13', tiri: '+5 +5 +4' });
    });

    it('Progressione Automatica dei Bonus: al 5° +1 alla CA senza oggetti', async () => {
        await apriScheda(umano({ level: 5 }));
        // 10 + Des 1 + addestrato 2 + livello 5
        expect(ca()).toBe('18');
        await regola('Progressione Automatica dei Bonus');
        expect(ca()).toBe('19');
        await riapri();
        expect(ca()).toBe('19');
    });

    it('Eroe della Stirpe raddoppia le caselle di stirpe: 1°, 3°, 7°, 11°, 15° e 19° in più', async () => {
        const livelli = async () => (await righe('ancestryFeat')).filter(id => /^ancestryFeat\d/.test(id)).map(id => Number(/\d+/.exec(id)![0]));
        await apriScheda(umano());
        expect(await livelli()).toEqual([1, 5, 9, 13, 17]);
        await regola('Eroe della Stirpe');
        const tutte = [1, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
        expect(await livelli()).toEqual(tutte);
        await riapri();
        expect(await livelli()).toEqual(tutte);
    });

    it('Aumenti Graduali: un aumento per livello al posto dei quattro del 5°', async () => {
        const livelli = async () => (await righe('boosts')).filter(id => id !== 'boosts').map(id => Number(/\d+/.exec(id)![0]));
        await apriScheda(umano({ level: 5 }));
        expect(await livelli()).toEqual([5, 10, 15, 20]);
        await regola('Aumenti Graduali degli Attributi');
        const graduali = [2, 3, 4, 5, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 20];
        expect(await livelli()).toEqual(graduali);
        await riapri();
        expect(await livelli()).toEqual(graduali);
    });

    it('Classe Doppia: spenta toglie PF e tiri della seconda classe, riaccesa li ridà', async () => {
        const vede = async () => ({ seconda: await piano('secondaryClass'), pf: pf(), tiri: tiri() });
        await apriScheda(umano());
        await regola('Classe Doppia');
        await sceglie('secondaryClass', `class-${classe('Barbarian')}`);
        const barbaro = { seconda: 'Barbaro', pf: 21, tiri: '+6 +6 +5' };
        expect(await vede()).toEqual(barbaro);
        await regola('Classe Doppia');
        const solo = { seconda: null, pf: 19, tiri: '+6 +6 +3' };
        expect(await vede()).toEqual(solo);
        await riapri();
        expect(await vede()).toEqual(solo);
        await regola('Classe Doppia');
        expect(await vede()).toEqual(barbaro);
    });
});

describe('Tattiche del Comandante', () => {
    const comandante = (level = 1) => personaggio('Commander', { level });
    const voci = () => tutti('.browser-item');
    const pronte = () => tutti('.tactic-slot.prepared .tactic-slot-name').map(pulito);
    const note = () => tutti('.tactic-slot .tactic-slot-name').map(pulito);
    const conto = () => pulito(uno('.tactics-count')).replace(/\s/g, '');
    async function impara(quante: number) {
        await apreRiga('tactics1');
        for (let i = 0; i < quante; i++) {
            await premi(voci()[i]);
            await seleziona();
        }
    }
    const chiude = () => premi('.modal-close');

    it.each([[1, 7, 7], [1, 15, 9], [1, 19, 11], [20, 1, 11]])(
        'solo base al %i° dalla riga del %i°: contatore, pulsante e salvataggio fino a %i',
        async (level, row, size) => {
            const base = getTacticsByTier('basic').map(t => t.id);
            const known = base.slice(0, size - 2);
            await apriScheda({ ...comandante(level), tactics: { known, prepared: [] } });
            await apreRiga(`tactics${row}`);
            for (let count = size - 2; count <= size; count++) {
                expect(pulito(uno('.selection-info'))).toContain(`${count} / ${size}`);
                await premi(uno('.browser-item:not(.already-owned)'));
                expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(count === size);
                if (count < size) await seleziona();
            }
            await chiude();
            await riapri();
            expect(salvato().tactics?.known).toEqual(base.slice(0, size));
        });

    it('tre esperte e una leggendaria: la quinta base è bloccata al 1° e al 7°, ma entra dal 19°', async () => {
        const base = getTacticsByTier('basic').map(t => t.id);
        const known = [...base.slice(0, 4), ...getTacticsByTier('expert').slice(0, 3).map(t => t.id),
            getTacticsByTier('legendary')[0].id];
        await apriScheda({ ...comandante(), tactics: { known, prepared: [] } });
        for (const [row, count, size] of [[1, 5, 5], [7, 7, 7], [19, 8, 11]]) {
            await apreRiga(`tactics${row}`);
            expect(pulito(uno('.selection-info'))).toContain(`${count} / ${size}`);
            await premi(uno('.browser-item:not(.already-owned)'));
            expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(count === size);
            if (row === 19) {
                await seleziona();
                expect(pulito(uno('.selection-info'))).toContain('9 / 11');
            }
            await chiude();
        }
        await riapri();
        expect(salvato().tactics?.known).toEqual([...known, base[4]]);
    });

    it('sette base al 1°: 7/5, aggiunta bloccata fino a 4/5, nessuna cancellazione automatica', async () => {
        const known = getTacticsByTier('basic').slice(0, 7).map(t => t.id);
        await apriScheda({ ...comandante(), tactics: { known, prepared: known.slice(-3) } });
        expect.soft(await piano('tactics1')).toBe('7/5');
        await apreRiga('tactics1');
        for (let count = 7; count >= 4; count--) {
            expect.soft(pulito(uno('.selection-info'))).toContain(`${count} / 5`);
            expect(tutti('.browser-item.already-owned')).toHaveLength(count);
            await premi(uno('.browser-item:not(.already-owned)'));
            expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(count >= 5);
            if (count > 4) {
                await premi(uno('.browser-item.already-owned'));
                await premi(pulsante('Rimuovi'));
            }
        }
        await seleziona();
        await chiude();
        expect(await piano('tactics1')).toBe('5/5');
        expect(salvato().tactics?.prepared).toEqual(known.slice(-3));
    });

    it('folio al 1°: due esperte pianificate lasciano scegliere tutte e cinque le base', async () => {
        const esperte = getTacticsByTier('expert').slice(0, 2).map(t => t.id);
        await apriScheda({ ...comandante(), tactics: { known: esperte, prepared: [] } });
        expect.soft(await piano('tactics1')).toBe('0/5');
        await apreRiga('tactics1');
        for (let i = 0; i < 5; i++) {
            expect.soft(pulito(uno('.selection-info'))).toContain(`${i} / 5`);
            await premi(voci()[i]);
            expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(false);
            await seleziona();
        }
        await premi(voci()[5]);
        expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(true);
        await chiude();
        expect(await piano('tactics1')).toBe('5/5');
        expect(await piano('tactics7')).toBe('7/7');
        expect(salvato().tactics?.known).toEqual(expect.arrayContaining(esperte));
    });

    it('folio al 5°: rimossa una base si riapre il quinto posto senza perdere le sei future', async () => {
        const future = (['expert', 'master', 'legendary'] as const).flatMap(tier => getTacticsByTier(tier).slice(0, 2).map(t => t.id));
        const known = [...getTacticsByTier('basic').slice(0, 5).map(t => t.id), ...future];
        await apriScheda({ ...comandante(5), tactics: { known, prepared: future.slice(-2) } });
        await apreRiga('tactics1');
        const nuova = voci().find(n => !n.classList.contains('already-owned'))!;
        await premi(uno('.browser-item.already-owned'));
        await premi(pulsante('Rimuovi'));
        expect.soft(pulito(uno('.selection-info'))).toContain('4 / 5');
        await premi(nuova);
        expect.soft(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(false);
        await chiude();
        expect.soft(await piano('tactics1')).toBe('4/5');
        await apreRiga('tactics1');
        await premi(voci().find(n => pulito(n) === pulito(nuova))!);
        await seleziona();
        await chiude();
        await riapri();
        expect(await piano('tactics1')).toBe('5/5');
        expect(salvato().tactics?.known).toHaveLength(11);
        expect(salvato().tactics?.known).toEqual(expect.arrayContaining(future));
        expect(salvato().tactics?.prepared).toEqual(expect.arrayContaining(future.slice(-2)));
    });

    it('folio riaddestrato al 5°: un solo posto libero anche con tre base e tre leggendarie', async () => {
        const known = [...getTacticsByTier('basic').slice(0, 3), ...getTacticsByTier('expert').slice(0, 2),
            ...getTacticsByTier('master').slice(0, 2), ...getTacticsByTier('legendary').slice(0, 3)].map(t => t.id);
        await apriScheda({ ...comandante(5), tactics: { known, prepared: [] } });
        expect(await piano('tactics1')).toBe('4/5');
        await apreRiga('tactics1');
        expect(tutti('.browser-item.already-owned')).toHaveLength(3);
        expect(pulito(uno('.selection-info'))).toContain('4 / 5');
        const libera = () => voci().find(n => !n.classList.contains('already-owned'))!;
        await premi(libera());
        await seleziona();
        expect(pulito(uno('.selection-info'))).toContain('5 / 5');
        await premi(libera());
        expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(true);
        await chiude();
        expect(await piano('tactics1')).toBe('5/5');
        expect(salvato().tactics?.known).toHaveLength(11);
        expect(salvato().tactics?.known).toEqual(expect.arrayContaining(known));
    });

    it('folio riaddestrato al 19°: dalla prima riga si vedono tutte e 11 le scelte e la dodicesima è bloccata', async () => {
        const known = [...getTacticsByTier('basic').slice(0, 4), ...getTacticsByTier('expert').slice(0, 2),
            ...getTacticsByTier('master').slice(0, 2), ...getTacticsByTier('legendary').slice(0, 3)].map(t => t.id);
        await apriScheda({ ...comandante(19), tactics: { known, prepared: known.slice(-3) } });
        await apreRiga('tactics1');
        expect.soft(pulito(uno('.selection-info'))).toContain('11 / 11');
        expect.soft(tutti('.browser-item.already-owned')).toHaveLength(11);
        await premi(voci().find(n => !n.classList.contains('already-owned'))!);
        expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled).toBe(true);
    });

    it('cinque nel folio e non una di più, tre già preparate; restano dopo la ricarica', async () => {
        await apriScheda(comandante());
        expect(await piano('tactics1')).toBe('0/5');
        await impara(5);
        await premi(voci()[5]);
        expect(uno<HTMLButtonElement>('.modal-footer .modal-btn-primary').disabled, 'la sesta').toBe(true);
        await chiude();
        const vede = async () => ({ piano: await piano('tactics1'), note: note().length, conto: conto(), pronte: pronte().length });
        await scheda('weapons');
        expect(await vede()).toEqual({ piano: '5/5', note: 5, conto: '3/3', pronte: 3 });
        const prima = [note(), pronte()];
        await riapri();
        await scheda('weapons');
        expect([note(), pronte()]).toEqual(prima);
    });

    it('a tre preparate la quarta non entra; tolta una, il posto va a quella nuova', async () => {
        await apriScheda(comandante());
        await impara(5);
        await chiude();
        await scheda('weapons');
        const tattica = (nome: string) => tutti('.tactic-slot').find(n => pulito(uno('.tactic-slot-name', n)) === nome)!;
        const [prima, seconda, terza] = pronte();
        const fuori = note().find(n => !pronte().includes(n))!;
        await premi(tattica(fuori));
        expect(pronte()).toEqual([prima, seconda, terza]);
        await premi(tattica(prima));
        expect(conto()).toBe('2/3');
        await premi(tattica(fuori));
        expect(pronte().sort()).toEqual([fuori, seconda, terza].sort());
        await riapri();
        await scheda('weapons');
        expect(pronte().sort()).toEqual([fuori, seconda, terza].sort());
    });

    it('tolta dal folio esce anche dalle preparate', async () => {
        await apriScheda(comandante());
        await impara(5);
        await chiude();
        await scheda('weapons');
        const via = pronte()[0];
        await apreRiga('tactics1');
        await premi(voci().find(n => pulito(n).includes(via))!);
        await premi(pulsante('Rimuovi'));
        await chiude();
        expect([await piano('tactics1'), conto(), note().includes(via)]).toEqual(['4/5', '2/3', false]);
        await riapri();
        await scheda('weapons');
        expect([await piano('tactics1'), conto(), note().includes(via)]).toEqual(['4/5', '2/3', false]);
    });
});

describe('La copia arrivata dalla sincronizzazione con una finestra aperta', () => {
    it('la scelta confermata dopo si aggiunge alla copia nuova invece di coprirla', async () => {
        await apriScheda(umano({ currency: { pp: 0, gp: 15, sp: 0, cp: 0 } }));
        await apreRiga('ancestry');
        await premi(`[data-testid="ancestry-${stirpe('Orc')}"]`);
        // Dall'altro dispositivo arrivano 25 mo in piu'
        const altrove = { ...salvato(), currency: { pp: 0, gp: 40, sp: 0, cp: 0 }, updatedAt: new Date(Date.now() + 60_000).toISOString() };
        await act(async () => {
            upsertCharacter(altrove, { fromCloud: true, immediate: true });
            window.dispatchEvent(new Event('pf2e-characters-synced'));
            await new Promise(r => setTimeout(r, 5));
        });
        await seleziona();
        const vede = async () => [await piano('ancestry'), pf(), salvato().currency.gp];
        expect(await vede()).toEqual(['Orco', 21, 40]);
        await riapri();
        expect(await vede()).toEqual(['Orco', 21, 40]);
    });
});
