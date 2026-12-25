// @vitest-environment happy-dom
/**
 * Il libro del Cultore dell'Esoterismo (Bardo) dai pulsanti della scheda vera: aggiungere, togliere, preparare.
 * Player Core, «Esoteric Polymath»: il libro parte con il repertorio; ai preparativi si sceglie un incantesimo del libro, che per quel giorno
 * e' un distintivo in piu' se e' gia' nel repertorio, e altrimenti vale come se ci fosse.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { incantesimo, personaggio, talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, pulsante, riapri, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

/** Bardo di 5° (slot fino al 3° grado) con la musa poliedrica: nel repertorio Frastornare, Lenire, Paura e Invisibilita'. */
async function apriBardo() {
    await apriScheda(personaggio('Bard', { level: 5, classSpecializationId: 'muse_polymath', feats: [talento('Esoteric Polymath', 2)] },
        c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['Daze', 'Soothe', 'Fear', 'Invisibility'].map(incantesimo) } })));
    await scheda('spells');
}

const apriLibro = () => premi('.esoteric-polymath-btn');
const chiudiLibro = () => premi('.modal-actions .btn-primary');
const vai = (tab: 'Libro' | 'Preparazione') => premi(conTesto('.esoteric-tab', tab));
/** I nomi nel libro, senza le etichette accanto. */
const libro = () => tutti('.esoteric-spell-item .spell-name').map(n => n.firstChild!.textContent!.trim());
const voce = (nome: string) => conTesto('.esoteric-spell-item', nome);

/** Cerca un incantesimo nella finestra «Aggiungi»; restituisce i nomi trovati. */
async function cerca(testo: string) {
    await premi('.spellbook-header .btn-secondary');
    await scrivi(uno<HTMLInputElement>('.spell-browser-panel .search-input'), testo);
    return tutti('.browser-spell-item .spell-name').map(n => n.textContent!.trim());
}
/** Aggiunge al libro un incantesimo trovato su una pergamena: sta nel libro e non nel repertorio. */
async function aggiungiDaPergamena(inglese: string, nome: string) {
    await cerca(inglese);
    await premi('.manual-spell-checkbox input');
    await premi(tutti('.browser-spell-item').find(e => uno('.spell-name', e).textContent!.trim() === nome)!);
}

/** Gli incantesimi scritti sotto un grado della scheda; l'asterisco e' la stella dei distintivi. */
const grado = (n: number) => tutti(`#spell-rank-rows-${n} .spell-row`)
    .map(r => uno('.spell-row-name', r).textContent!.trim() + (r.querySelector('.signature-icon') ? '*' : ''))
    .filter(nome => nome !== 'Non selezionato');
const gradi = () => [1, 2, 3].map(grado);
/** Servitore Fantasma viene dalla musa. */
const REPERTORIO = [['Lenire', 'Paura', 'Servitore Fantasma'], ['Invisibilità'], []];

describe('aggiungere e togliere', () => {
    it('alla prima apertura il libro contiene il repertorio, una volta sola, e il repertorio non cambia', async () => {
        await apriBardo();
        expect(gradi()).toEqual(REPERTORIO);
        await apriLibro();
        expect(libro()).toEqual(expect.arrayContaining(['Frastornare', 'Lenire', 'Paura', 'Invisibilità']));
        expect(new Set(libro()).size).toBe(libro().length);
        const prima = libro();
        await chiudiLibro();
        await apriLibro();
        expect(libro()).toEqual(prima);
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
    });

    it('un incantesimo gia\' conosciuto non si puo\' aggiungere una seconda volta', async () => {
        await apriBardo();
        await apriLibro();
        const trovati = await cerca('invisibility');
        expect(trovati).toContain('Invisibilità Condivisa');
        expect(trovati).not.toContain('Invisibilità');
    });

    it('un incantesimo da pergamena entra nel libro e non nel repertorio; toglierlo lo toglie solo dal libro', async () => {
        await apriBardo();
        await apriLibro();
        await aggiungiDaPergamena('slow', 'Lentezza');
        expect(libro().filter(n => n === 'Lentezza')).toHaveLength(1);
        expect(voce('Lentezza').querySelector('.manual-badge')).not.toBeNull();
        expect(await cerca('slow')).not.toContain('Lentezza');
        await premi('.close-browser-btn');
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);

        await riapri();
        await scheda('spells');
        await apriLibro();
        const altri = libro().filter(n => n !== 'Lentezza');
        expect(libro()).toHaveLength(altri.length + 1);
        await premi('.remove-spell-btn', voce('Lentezza'));
        expect(libro()).toEqual(altri);
        expect(await cerca('slow')).toContain('Lentezza');
        await premi('.close-browser-btn');
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
    });
});

describe('preparare', () => {
    it('un incantesimo del repertorio diventa distintivo; cambiando scelta passa all\'altro, cancellandola torna tutto come prima', async () => {
        await apriBardo();
        await apriLibro();
        await vai('Preparazione');
        await premi(voce('Lenire'));
        expect(uno('.current-prep-spell strong').textContent).toBe('Lenire');
        expect(tutti('.esoteric-spell-item.selected')).toHaveLength(1);
        await chiudiLibro();
        expect(uno('.esoteric-polymath-btn').textContent).toContain('Lenire');
        expect(gradi()).toEqual([['Lenire*', 'Paura', 'Servitore Fantasma'], ['Invisibilità', 'Lenire*'], ['Lenire*']]);

        await riapri();
        await scheda('spells');
        await apriLibro();
        await vai('Preparazione');
        await premi(voce('Paura'));
        expect(tutti('.esoteric-spell-item.selected')).toHaveLength(1);
        await chiudiLibro();
        expect(gradi()).toEqual([['Lenire', 'Paura*', 'Servitore Fantasma'], ['Invisibilità', 'Paura*'], ['Paura*']]);

        await apriLibro();
        await vai('Preparazione');
        await premi(pulsante('Cancella selezione'));
        expect(document.querySelector('.current-prep-card')).toBeNull();
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
    });

    it('un incantesimo solo nel libro si lancia al suo grado finche\' resta preparato', async () => {
        await apriBardo();
        await apriLibro();
        await aggiungiDaPergamena('slow', 'Lentezza');
        await vai('Preparazione');
        await premi(voce('Lentezza'));
        await chiudiLibro();
        // Lentezza e' di 3° grado, il piu' alto di questo bardo
        expect(gradi()).toEqual([REPERTORIO[0], REPERTORIO[1], ['Lentezza']]);
        await apriLibro();
        await vai('Preparazione');
        await premi(pulsante('Cancella selezione'));
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
        await apriLibro();
        expect(libro()).toContain('Lentezza');
    });
});
