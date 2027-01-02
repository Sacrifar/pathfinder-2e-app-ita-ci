// @vitest-environment happy-dom
/**
 * Classi, materiali, armi, armature e scudi del pacchetto personalizzato: ogni campo compilato, salvato, riletto dopo la ricarica dell'app e
 * cambiato da solo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));

import { chiudiPagina, premi, pulsante, scrivi, tutti, uno } from './schedaVeraTestUtils';
import {
    apriPacchetto, compila, copia, digita, editor, effetto, elimina, letti, modifica, nomi, nuovo, preparaPacchetto, pulisciPacchetto, ricaricaPacchetto, riga, salva,
    vaiA, type Voci,
} from './pacchettoTestUtils';

beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

const TESTI: Voci = {
    Nome: 'Star Knight', 'Nome italiano': 'Cavaliere Stellare', 'Tratti (separati da virgola)': 'divine, focus', Descrizione: 'It shines.', 'Descrizione italiana': 'Brilla.',
};
const TESTO_EFFETTO = 'Valore (numero o formula)';

async function resta(linguette: string[], attesi: Voci, cambio: Voci) {
    for (const voci of [attesi, { ...attesi, ...cambio }]) {
        await ricaricaPacchetto(...linguette);
        await modifica('Cavaliere Stellare');
        expect(letti()).toEqual(voci);
        if (voci !== attesi) return;
        await compila(cambio);
        await salva();
    }
}

describe('Classe', () => {
    const CLASSE: Voci = {
        ...TESTI, 'Punti Ferita per livello': '10', 'Punti abilità (abilità addestrate extra)': '4', FOR: false, DES: false, COS: false, INT: false, SAG: true, CAR: true,
        Fonte: 'Tavolo di casa', 'Tratti aggiuntivi dei talenti (i talenti con questi tratti sono anche talenti di classe)': 'champion',
        'Abilità addestrate fisse (separate da virgola)': 'Religion, Athletics',
        Percezione: 'Esperto', Tempra: 'Esperto', Riflessi: 'Senza addestramento', Volontà: 'Maestro',
        'Armi semplici': 'Esperto', 'Armi marziali': 'Addestrato', 'Armi avanzate': 'Senza addestramento', "Attacchi senz'armi": 'Maestro',
        'Difesa senza armatura': 'Esperto', 'Armature leggere': 'Addestrato', 'Armature medie': 'Addestrato', 'Armature pesanti': 'Leggendario',
        'Talenti di classe': '1, 3, 7', 'Talenti di abilità': '2, 6', 'Incrementi di abilità': '4, 8', 'Talenti generici': '5', 'Talenti di stirpe': '1, 9',
    };

    /** La griglia degli slot, riga per livello, senza gli zeri. */
    function slot() {
        const pieni: Record<string, string> = {};
        const caselle = tutti<HTMLInputElement>('.cco-slots input');
        expect(caselle).toHaveLength(200);
        for (const c of caselle) if (c.value !== '0') pieni[c.getAttribute('aria-label')!] = c.value;
        return pieni;
    }

    it('ogni campo, i passi della CD, gli slot, i privilegi e gli speciali assegnati tornano dopo la ricarica', async () => {
        await apriPacchetto('Speciali');
        await nuovo();
        await compila({ Nome: 'Star Mark', 'Nome italiano': 'Marchio Stellare', 'Tipo di special': 'Non assegnato' });
        await salva();
        await vaiA('Classi');
        await nuovo();
        await compila(CLASSE);
        await compila({ 'Ha una CD di classe': true });
        for (let i = 0; i < 2; i++) await premi(pulsante('+ Aggiungi passo di grado', editor()));
        const passi = tutti('[aria-label="Progressione CD di classe"] .cpm-grid');
        await compila({ Livello: '7', Grado: 'Esperto' }, passi[0]);
        await compila({ Livello: '15', Grado: 'Maestro' }, passi[1]);
        await compila({ 'È un incantatore': true });
        const lancio = uno('.cco-caster > .cpm-grid');
        await compila({ Tradizione: 'Divina', 'Tipo di lancio': 'Spontaneo' }, lancio);
        for (const [casella, n] of [['Livello 1 / Grado 1', '2'], ['Livello 3 / Grado 2', '3'], ['Livello 20 / Grado 10', '1']]) {
            await scrivi(uno<HTMLInputElement>(`[aria-label="${casella}"]`), n);
        }
        for (let i = 1; i <= 2; i++) {
            await premi(pulsante('+ Aggiungi privilegio di classe', editor()));
            const privilegio = tutti('.cpm-effect:not([data-kind])').at(-1)!;
            await compila({ [`Nome ${i}`]: `Feature ${i}`, [`Nome italiano ${i}`]: `Privilegio ${i}`, [`Livello ${i}`]: String(i * 5), [`Descrizione ${i}`]: `Text ${i}`, [`Descrizione italiana ${i}`]: `Testo ${i}` }, privilegio);
            await effetto('Bonus', { [TESTO_EFFETTO]: String(i) }, privilegio);
        }
        const assegna = uno<HTMLSelectElement>('[aria-label="Scegli uno Speciale"]');
        await scrivi(assegna, [...assegna.options].find(o => o.textContent === 'Marchio Stellare')!.value);
        await scrivi(uno<HTMLInputElement>('input', assegna.parentElement!), '6');
        await premi(pulsante('Assegna'));
        const effettiDellaClasse = tutti('.cpm-effects').at(-1)!;
        await premi(pulsante('Aggiungi effetto', effettiDellaClasse));
        expect(uno('.cpm-preview p').textContent).toBe('10 PF per livello · Chiave SAG/CAR · 4 punti abilità');
        await salva();
        expect(riga('Cavaliere Stellare').textContent).toContain('10 PF per livello · Chiave SAG/CAR · 4 punti abilità');

        const effettoBase = { Bersaglio: 'CA', 'Tipo di bonus': 'Status', [TESTO_EFFETTO]: '1', 'Dal livello': '', 'Condizione': '' };
        const tutto: Voci = {
            ...CLASSE, 'Ha una CD di classe': true, 'È un incantatore': true, Tradizione: 'Divina', 'Tipo di lancio': 'Spontaneo',
            Livello: '7', Grado: 'Esperto', 'Livello 2': '15', 'Grado 2': 'Maestro',
            ...Object.fromEntries([1, 2].flatMap(i => Object.entries({
                [`Nome ${i}`]: `Feature ${i}`, [`Nome italiano ${i}`]: `Privilegio ${i}`, [`Livello ${i}`]: String(i * 5), [`Descrizione ${i}`]: `Text ${i}`, [`Descrizione italiana ${i}`]: `Testo ${i}`,
                ...Object.fromEntries(Object.entries({ ...effettoBase, [TESTO_EFFETTO]: String(i) }).map(([k, v]) => [`Bonus > ${k}`, v])),
            }).map(([k, v]) => [`Privilegio${i > 1 ? ` ${i}` : ''} > ${k}`, v] as const))),
            ...Object.fromEntries(Object.entries(effettoBase).map(([k, v]) => [`Bonus > ${k}`, v])),
        };
        const griglia = { 'Livello 1 / Grado 1': '2', 'Livello 3 / Grado 2': '3', 'Livello 20 / Grado 10': '1' };
        const senzaGriglia = / \/ Grado /;
        await ricaricaPacchetto('Classi');
        await modifica('Cavaliere Stellare');
        expect(letti(editor(), senzaGriglia)).toEqual(tutto);
        expect(slot()).toEqual(griglia);
        const speciali = () => tutti('.cpm-req-row').map(r => r.textContent!.replace(/\s+/g, ' '));
        expect(speciali()).toEqual(['Marchio StellareLivello 6Elimina']);

        await scrivi(uno<HTMLInputElement>('[aria-label="Livello 3 / Grado 2"]'), '4');
        await salva();
        await ricaricaPacchetto('Classi');
        await modifica('Cavaliere Stellare');
        expect(letti(editor(), senzaGriglia)).toEqual(tutto);
        expect(slot()).toEqual({ ...griglia, 'Livello 3 / Grado 2': '4' });
        expect(speciali()).toEqual(['Marchio StellareLivello 6Elimina']);
    });

    it('i livelli dei talenti si scrivono un tasto alla volta; tolti la CD e il lancio, il resto non cambia', async () => {
        await apriPacchetto('Classi');
        await nuovo();
        await compila({ Nome: 'Star Knight', 'Nome italiano': 'Cavaliere Stellare', 'È un incantatore': true });
        await digita('Talenti di classe', '2, 14, 20');
        await digita('Abilità addestrate fisse (separate da virgola)', 'Religion, Arcana');
        await salva();
        await ricaricaPacchetto('Classi');
        await modifica('Cavaliere Stellare');
        const prima = letti(editor(), /Livello|Grado|Tradizione|Tipo di lancio/);
        expect(prima).toMatchObject({ 'Talenti di classe': '2, 14, 20', 'Abilità addestrate fisse (separate da virgola)': 'Religion, Arcana', 'È un incantatore': true });
        await compila({ 'È un incantatore': false, 'Ha una CD di classe': false });
        await salva();
        await ricaricaPacchetto('Classi');
        await modifica('Cavaliere Stellare');
        expect(letti()).toEqual({ ...prima, 'È un incantatore': false, 'Ha una CD di classe': false });
    });

    it('tolto il primo passo della CD, e poi l’ultimo, restano gli altri col loro livello e il loro grado', async () => {
        const PASSI: Voci[] = [{ Livello: '7', Grado: 'Esperto' }, { Livello: '15', Grado: 'Maestro' }, { Livello: '19', Grado: 'Leggendario' }];
        const passi = () => tutti('[aria-label="Progressione CD di classe"] .cpm-grid');
        await apriPacchetto('Classi');
        await nuovo();
        await compila({ Nome: 'Star Knight' });
        for (const [i, passo] of PASSI.entries()) {
            await premi(pulsante('+ Aggiungi passo di grado', editor()));
            await compila(passo, passi()[i]);
        }
        for (const [tolto, restano] of [[0, PASSI.slice(1)], [1, [PASSI[1]]]] as const) {
            await premi(pulsante('Elimina', passi()[tolto]));
            await salva();
            await ricaricaPacchetto('Classi');
            await modifica('Star Knight');
            expect(passi().map(p => letti(p))).toEqual(restano);
        }
    });
});

describe('Materiale', () => {
    const grado = (g: string, n: number): Voci => ({
        [`${g}: Disponibile in questa qualità`]: true, [`${g}: Livello minimo`]: String(n), [`${g}: Prezzo (mo)`]: `${n}0.5`, [`${g}: Prezzo per Volume (mo)`]: String(n * 2),
        [`${g}: Durezza`]: String(n + 5), [`${g}: PF`]: String(n * 20), [`${g}: Soglia di rottura`]: String(n * 9), [`${g}: Requisito di creazione (EN)`]: `Crafting ${n}`,
        [`${g}: Requisito di creazione (IT)`]: `Creazione ${n}`,
    });
    const blocco = (titolo: string, n: number): Voci => ({
        [`${titolo}: Testo (EN)`]: `Block ${n}`, [`${titolo}: Testo (IT)`]: `Blocco ${n}`,
    });

    it('tre gradi con prezzo, durezza e blocchi di arma, armatura e scudo; tolto un grado, gli altri restano', async () => {
        const gradi = ['Qualità bassa', 'Qualità standard', 'Qualità alta'];
        const tipi = ['Armi', 'Armature', 'Scudi'];
        const MATERIALE: Voci = {
            ...TESTI, Livello: '5', Rarità: 'Raro', 'Conta come (separati da virgola, es. argento, ferro freddo)': 'silver, cold iron', 'Riduzione di Volume': '1',
            ...Object.assign({}, ...gradi.map((g, i) => grado(g, i + 1))),
            ...Object.assign({}, ...gradi.flatMap((g, i) => tipi.map((k, j) => blocco(`${g} · ${k}`, i * 3 + j)))),
        };
        await apriPacchetto('Materiali');
        await nuovo();
        await compila({ 'Qualità bassa: Disponibile in questa qualità': true, 'Qualità alta: Disponibile in questa qualità': true });
        await compila(MATERIALE);
        await digita('Conta come (separati da virgola, es. argento, ferro freddo)', 'silver, cold iron');
        const scudo = tutti('.cmat-kind').find(k => uno('legend', k).textContent === 'Qualità standard · Scudi')!;
        await premi(pulsante('Aggiungi attivazione', scudo));
        const ATTIVAZIONE: Voci = {
            'Qualità standard · Scudi: Nome dell\'attivazione': 'Flash', 'Qualità standard · Scudi: Azioni': '2 azioni', 'Qualità standard · Scudi: Usi (0 = illimitati)': '3',
            'Qualità standard · Scudi: Per': 'ora', 'Qualità standard · Scudi: Condizione di attivazione': 'you Raise a Shield', 'Qualità standard · Scudi: Effetto': 'Light.',
        };
        await compila(ATTIVAZIONE, uno('.cmat-activation', scudo));
        await effetto('Resistenza', { 'Tipo di danno': 'Freddo', [TESTO_EFFETTO]: '4' }, scudo);
        await salva();
        expect(riga('Cavaliere Stellare').textContent).toContain('Livello 5 · Qualità bassa/Qualità standard/Qualità alta');
        const nelBlocco = (prefisso: string, voci: Voci) => Object.fromEntries(Object.entries(voci).map(([k, v]) => [`Qualità standard · Scudi: ${prefisso} > ${k}`, v]));
        const TUTTO = {
            ...MATERIALE, ...nelBlocco('Attivazione', ATTIVAZIONE),
            ...nelBlocco('Resistenza', { 'Tipo di danno': 'Freddo', [TESTO_EFFETTO]: '4', 'Dal livello': '', 'Condizione': '' }),
        };
        await resta(['Materiali'], TUTTO, { 'Qualità alta: Durezza': '12' });
        await compila({ 'Qualità bassa: Disponibile in questa qualità': false });
        await salva();
        await ricaricaPacchetto('Materiali');
        await modifica('Cavaliere Stellare');
        expect(letti()).toEqual({
            ...Object.fromEntries(Object.entries(TUTTO).filter(([k]) => !k.startsWith('Qualità bassa'))), 'Qualità alta: Durezza': '12', 'Qualità bassa: Disponibile in questa qualità': false,
        });
    });

    it('senza gradi non si salva', async () => {
        await apriPacchetto('Materiali');
        await nuovo();
        await compila({ Nome: 'Star Knight', 'Qualità standard: Disponibile in questa qualità': false });
        expect(uno('.cpm-error').textContent).toBe('Abilita almeno una qualità.');
        expect(pulsante('Salva', editor()).disabled).toBe(true);
    });
});

describe('Armi, armature e scudi', () => {
    const COMUNI: Voci = { ...TESTI, Livello: '6', Prezzo: '12.5', Volume: '2', 'Attivazione (azione ed effetto)': '1 azione: brilla.' };
    const BONUS: Voci = { 'Bonus > Bersaglio': 'CA', 'Bonus > Tipo di bonus': 'Status', 'Bonus > Valore (numero o formula)': '1', 'Bonus > Dal livello': '', 'Bonus > Condizione': '' };

    async function crea(bottone: string, voci: Voci, cambio: Voci) {
        await apriPacchetto();
        await premi(pulsante(bottone));
        await compila(voci);
        await effetto('Bonus');
        await salva();
        await resta([], { ...voci, ...BONUS }, cambio);
    }

    it('arma a distanza: ogni campo, gittata in metri compresa', () => crea('+ Arma personalizzata', {
        ...COMUNI, 'Categoria di competenza': 'Avanzata', Gruppo: 'Archi', 'Numero di dadi': '2', 'Dado di danno': 'd10', 'Tipo di danno': 'Fuoco', Mani: '2',
        'Tipo di attacco': 'Distanza', 'Portata (m)': '18', Ricarica: '1',
    }, { 'Dado di danno': 'd12' }));

    it('armatura: ogni campo, penalità comprese', () => crea('+ Armatura personalizzata', {
        ...COMUNI, 'Categoria di competenza': 'Pesante', 'Bonus CA': '5', 'Limite DES': '1', 'Nessun limite di Des': false, 'Pen. prova': '-3', 'Pen. Velocità': '-3', 'Modificatore di Forza': '7',
    }, { 'Pen. prova': '-2' }));

    it('scudo: ogni campo, durezza e PF compresi', () => crea('+ Scudo personalizzato', {
        ...COMUNI, 'Bonus CA': '3', Durezza: '8', PF: '40', 'Pen. Velocità': '-1,5',
    }, { PF: '44' }));

    it('Annulla e la X non salvano; copia ed eliminazione toccano solo la riga premuta', async () => {
        await apriPacchetto();
        await premi(pulsante('+ Scudo personalizzato'));
        await compila({ Nome: 'Aegis' });
        await premi(pulsante('Annulla', editor()));
        expect(nomi()).toEqual([]);
        await premi(pulsante('+ Scudo personalizzato'));
        await compila({ Nome: 'Aegis', PF: '30' });
        await salva();
        await modifica('Aegis');
        await compila({ PF: '99' });
        await premi('[aria-label="Scudo"] .modal-close');
        await copia('Aegis');
        await modifica('Aegis (Copia)');
        await compila({ PF: '50' });
        await salva();
        await ricaricaPacchetto();
        expect(nomi()).toEqual(['Aegis', 'Aegis (Copia)']);
        await modifica('Aegis');
        expect(letti().PF).toBe('30');
        await premi(pulsante('Annulla', editor()));
        await elimina('Aegis');
        await ricaricaPacchetto();
        expect(nomi()).toEqual(['Aegis (Copia)']);
        await modifica('Aegis (Copia)');
        expect(letti().PF).toBe('50');
    });
});
