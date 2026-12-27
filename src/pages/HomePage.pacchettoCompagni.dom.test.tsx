// @vitest-environment happy-dom
/** «Compagni» del pacchetto personalizzato: i quattro moduli compilati per intero, salvati, riletti dopo la ricarica e cambiati in un campo solo. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));

import { chiudiPagina, premi, pulsante, tutti, uno } from './schedaVeraTestUtils';
import {
    apriPacchetto, campo, compila, copia, digita, editor, elimina, letti, modifica, nomi, nuovo, preparaPacchetto, pulisciPacchetto, ricarica, ricaricaPacchetto, riga,
    salva, vaiA, type Voci,
} from './pacchettoTestUtils';

beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

const TESTI: Voci = {
    Nome: 'Ash Wolf', 'Nome italiano': 'Lupo di Cenere', 'Tratti (separati da virgola)': 'animal, fire', Fonte: 'Tavolo di casa',
    Descrizione: 'It smoulders.', 'Descrizione italiana': 'Cova sotto la cenere.',
};
const capacita = (titolo: string, tipo: string, costo?: string): Voci => ({
    [`${titolo} Nome`]: `${titolo} EN`, [`${titolo} Nome italiano`]: `${titolo} IT`, [`${titolo} Tipo di azione`]: tipo,
    ...(costo ? { [`${titolo} Azioni`]: costo } : {}), [`${titolo} Descrizione`]: `${titolo}: text`, [`${titolo} Descrizione italiana`]: `${titolo}: testo`,
});
const attacco = (n: number, nome: string, dado: string, danno: string, tratti: string): Voci => ({
    [`Attacco ${n} Nome`]: nome, [`Attacco ${n} Nome italiano`]: `${nome} IT`, [`Attacco ${n} Dado`]: dado, [`Attacco ${n} Tipo di danno`]: danno,
    [`Attacco ${n} Tratti (separati da virgola)`]: tratti,
});
const attributi = (valori: number[], n = ''): Voci => Object.fromEntries(['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((a, i) => [`Attributi (modificatori) ${a}${n}`, String(valori[i])]));
/** In metri, coi mezzi quadretti. */
const VELOCITA: Voci = { Terreno: '7,5', Nuoto: '3', Scalata: '4,5', Volo: '18', Scavo: '1,5' };

async function resta(tipo: string, attesi: Voci, cambio: Voci) {
    for (const voci of [attesi, { ...attesi, ...cambio }]) {
        await ricaricaPacchetto('Compagni', tipo);
        await modifica('Lupo di Cenere');
        expect(letti()).toEqual(voci);
        if (voci !== attesi) return;
        await compila(cambio);
        await salva();
    }
}

it('compagno animale: tutti i campi, due attacchi e tre capacità', async () => {
    const LUPO: Voci = {
        ...TESTI, 'Punti ferita (base)': '8', Taglia: 'Media', 'Può essere più grande (taglia successiva)': true, 'Abilità addestrata': 'Furtività',
        'Sensi (separati da virgola)': 'low-light vision, scent', ...attributi([3, 2, 1, -4, 1, 0]), ...VELOCITA,
        ...attacco(1, 'Jaws', 'd8', 'Perforante', 'finesse, unarmed'), ...attacco(2, 'Tail', 'd4', 'Fuoco', 'agile'),
        ...capacita('Speciale', 'Reazione'), ...capacita('Capacità di supporto', 'Azione', '2'), ...capacita('Azione avanzata', 'Azione gratuita'),
    };
    await apriPacchetto('Compagni');
    await nuovo();
    for (const nome of ['+ Aggiungi attacco', '+ Speciale', '+ Capacità di supporto', '+ Azione avanzata']) await premi(pulsante(nome, editor()));
    expect(tutti('button', editor()).some(b => b.textContent === '+ Aggiungi attacco'), 'due attacchi al massimo').toBe(false);
    await compila(LUPO);
    await digita('Attacco 1 Tratti (separati da virgola)', 'finesse, unarmed');
    await salva();
    await resta('Compagni animali', LUPO, { 'Attacco 2 Dado': 'd10' });

    // Tolto il primo attacco resta il secondo, intero; aggiunto un altro e tolto quello, resta il primo
    const togliAttacco = (n: number) => premi(tutti('button', uno('fieldset:has([aria-label="Attacco 1 Nome"])', editor())).filter(b => b.textContent === 'Elimina')[n - 1]);
    for (const tolto of [1, 2]) {
        if (tolto === 2) {
            await premi(pulsante('+ Aggiungi attacco', editor()));
            await compila(attacco(2, 'Claw', 'd6', 'Tagliente', 'unarmed'));
        }
        await togliAttacco(tolto);
        await salva();
        await ricaricaPacchetto('Compagni');
        await modifica('Lupo di Cenere');
        expect(letti(), `tolto il numero ${tolto}`).toMatchObject(attacco(1, 'Tail', 'd10', 'Fuoco', 'agile'));
        expect(letti()).not.toHaveProperty('Attacco 2 Nome');
    }
});

it('famiglio specifico: capacità richieste, due speciali e una concessa; tolta la prima, la seconda resta intera', async () => {
    await apriPacchetto('Compagni', 'Famigli specifici');
    await nuovo();
    for (const nome of ['+ Speciale del famiglio', '+ Speciale del famiglio', '+ Abilità concessa']) await premi(pulsante(nome, editor()));
    const nessuna = Object.fromEntries(Object.entries(letti()).filter(([, v]) => v === false));
    const richieste = Object.keys(nessuna).slice(1, 3);
    const FAMIGLIO: Voci = {
        ...nessuna, ...TESTI, ...Object.fromEntries(richieste.map(r => [r, true])),
        ...capacita('Speciale del famiglio 1', 'Passivo'), ...capacita('Speciale del famiglio 2', 'Azione', '3'), ...capacita('Abilità concessa 1', 'Reazione'),
    };
    expect(Object.keys(nessuna).length, 'le capacità dei famigli del manuale').toBeGreaterThan(50);
    await compila(FAMIGLIO);
    await salva();
    await resta('Famigli specifici', FAMIGLIO, { [richieste[0]]: false });

    await premi(pulsante('Elimina', uno('fieldset:has([aria-label="Speciale del famiglio 1 Nome"])', editor())));
    await salva();
    await ricaricaPacchetto('Compagni', 'Famigli specifici');
    await modifica('Lupo di Cenere');
    expect(letti()).toMatchObject({ 'Speciale del famiglio 1 Nome': 'Speciale del famiglio 2 EN', 'Speciale del famiglio 1 Azioni': '3', 'Abilità concessa 1 Nome': 'Abilità concessa 1 EN' });
    expect(letti()).not.toHaveProperty('Speciale del famiglio 2 Nome');
});

it('eidolon: due tipi, tre abilità e tutti i campi; senza un tipo con nome non si salva', async () => {
    const EIDOLON: Voci = {
        ...TESTI, Tradizione: 'Occulta', 'Può essere Piccolo': true, 'Due abilità addestrate (separate da virgola)': 'Arcana, Stealth', 'Sensi (separati da virgola)': 'darkvision',
        ...VELOCITA, ...attacco(1, 'Claw', 'd8', 'Tagliente', 'unarmed'), ...attacco(2, 'Horn', 'd6', 'Perforante', 'agile, finesse'),
        ...capacita('Abilità iniziale', 'Azione', '1'), ...capacita('Abilità di simbiosi', 'Passivo'), ...capacita('Abilità di trascendenza', 'Reazione'),
        'Tipo 1 Nome': 'Brute', 'Tipo 1 Nome italiano': 'Bruto', 'Tipo 2 Nome': 'Skulker', 'Tipo 2 Nome italiano': 'Furtivo',
        'Bonus di oggetto alla CA': '3', 'Limite di Destrezza': '2', 'Bonus di oggetto alla CA 2': '1', 'Limite di Destrezza 2': '5',
        ...attributi([4, 1, 3, -1, 0, 2]), ...attributi([1, 4, 2, 1, 2, -2], ' 2'),
    };
    await apriPacchetto('Compagni', 'Eidolon');
    await nuovo();
    await compila({ Nome: 'Ash Wolf' });
    expect(uno('.cpm-editor > .cpm-editor-actions > .cpm-error[role="alert"]').textContent).toBe('Serve almeno un tipo con nome');
    expect(pulsante('Salva', editor()).disabled).toBe(true);
    for (const nome of ['+ Aggiungi attacco', '+ Abilità iniziale', '+ Abilità di simbiosi', '+ Abilità di trascendenza', '+ Aggiungi secondo tipo']) await premi(pulsante(nome, editor()));
    await compila(EIDOLON);
    await salva();
    await resta('Eidolon', EIDOLON, { 'Tipo 2 Nome': 'Lurker' });
});

it('altro compagno: gradi, livello minimo e tutti i campi', async () => {
    const ALTRO: Voci = {
        ...TESTI, 'Livello minimo del personaggio': '4', 'Punti ferita (base)': '30', Taglia: 'Grande', 'Sensi (separati da virgola)': 'darkvision', ...attributi([4, 0, 3, -5, 1, -2]),
        ...VELOCITA, ...attacco(1, 'Slam', 'd10', 'Contundente', 'reach 10, filo-di-Luna'), ...capacita('Speciale', 'Azione', '3'),
        Tempra: 'Maestro', Riflessi: 'Senza addestramento', Volontà: 'Esperto', Percezione: 'Leggendario', 'Senza armatura': 'Esperto', "Senz'armi": 'Maestro',
    };
    await apriPacchetto('Compagni', 'Altri compagni');
    await nuovo();
    await premi(pulsante('+ Speciale', editor()));
    await compila(ALTRO);
    // «reach 10» è un tratto del gioco e torna nella sua forma; quello proprio resta com’è, con un avviso che non ferma il salvataggio
    expect(tutti('[role=status]', editor()).map(a => a.textContent)).toEqual([expect.stringMatching(/^Termini non riconosciuti «filo-di-Luna»\. /)]);
    await salva();
    expect(uno('small', riga('Lupo di Cenere')).textContent).toContain('Livello 4+');
    await resta('Altri compagni', { ...ALTRO, 'Attacco 1 Tratti (separati da virgola)': 'reach-10, filo-di-Luna' }, { Tempra: 'Addestrato' });
});

it('le Velocità si scrivono in metri, un tasto alla volta, e in inglese si leggono in piedi', async () => {
    await apriPacchetto('Compagni');
    await nuovo();
    await compila({ Nome: 'Ash Wolf' });
    expect(['Terreno', 'Volo'].map(v => campo(v).closest('label')!.textContent)).toEqual(['Terreno (m)', 'Volo (m)']);
    await digita('Terreno', '10,5');
    await digita('Volo', '1.5');
    await salva();
    await ricaricaPacchetto('Compagni');
    await modifica('Ash Wolf');
    expect(letti()).toMatchObject({ Terreno: '10,5', Volo: '1,5', Nuoto: '0' });
    localStorage.setItem('pf2e-language', 'en');
    await ricarica();
    await premi(pulsante(/^Custom pack/i));
    await vaiA('Pets');
    await premi(pulsante('Edit', riga('Ash Wolf')));
    expect(['Land', 'Fly'].map(v => campo(v).closest('label')!.textContent)).toEqual(['Land (ft)', 'Fly (ft)']);
    // 1,5 m = 5 piedi: conversione di docs/GLOSSARIO-IT.md, decisa dall'utente
    expect(letti()).toMatchObject({ Land: '35', Fly: '5', Swim: '0' });
});

it('copia, modifica della copia ed eliminazione riguardano solo la riga premuta; ogni tipo ha il suo elenco', async () => {
    await apriPacchetto('Compagni');
    await nuovo();
    await compila({ Nome: 'Ash Wolf', 'Nome italiano': 'Lupo di Cenere', 'Punti ferita (base)': '8' });
    await salva();
    await copia('Lupo di Cenere');
    expect(nomi()).toEqual(['Lupo di Cenere', 'Lupo di Cenere (Copia)']);
    await modifica('Lupo di Cenere (Copia)');
    await compila({ 'Nome italiano': 'Lupo di Brace', 'Punti ferita (base)': '10' });
    await salva();
    await vaiA('Famigli specifici');
    expect(nomi()).toEqual([]);
    await nuovo();
    await compila({ Nome: 'Ember Owl' });
    await salva();
    expect(nomi()).toEqual(['Ember Owl']);
    await ricaricaPacchetto('Compagni');
    expect(nomi()).toEqual(['Lupo di Cenere', 'Lupo di Brace']);
    await modifica('Lupo di Cenere');
    expect(letti()['Punti ferita (base)']).toBe('8');
    await premi(pulsante('Annulla', editor()));
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await elimina('Lupo di Cenere');
    expect(nomi(), 'risposto no alla domanda').toHaveLength(2);
    await elimina('Lupo di Cenere');
    expect(vi.mocked(window.confirm).mock.lastCall![0], 'il nome che si legge nell’elenco').toBe('Eliminare "Lupo di Cenere"? I personaggi che lo usano perdono i suoi effetti.');
    await ricaricaPacchetto('Compagni');
    expect(nomi()).toEqual(['Lupo di Brace']);
    await modifica('Lupo di Brace');
    expect(letti()['Punti ferita (base)']).toBe('10');
});
