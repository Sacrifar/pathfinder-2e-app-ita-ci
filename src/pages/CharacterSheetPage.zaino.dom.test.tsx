// @vitest-environment happy-dom
/**
 * Lo zaino con i pulsanti della scheda Equipaggiamento (zona 4b, resto della voce 14): quantita', dentro e fuori da un contenitore, contenitore
 * eliminato con la roba dentro, oggetto addosso e tolto. A ogni passo si rileggono volume e monete, poi si ricarica la pagina.
 *
 * Gli attesi vengono dalle regole (Player Core, cap. 6). Corda: volume L, 5 ma. Attrezzatura da scalata: volume 1. Scala a pioli: volume 3.
 * Dieci L fanno 1. Lo zaino indossato non pesa, ne tiene 4 e i primi 2 dentro non contano. Con For +4 si e' ingombrati oltre 9 (Goffo 1: -1 alla
 * CA; Velocita' -3 m) e non si porta piu' di 14.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { ancestries } from '../data';
import { getGear } from '../data/pf2e-loader';
import type { EquippedItem } from '../types/character';
import { apriScheda, chiudiPagina, conTesto, guerriero, monete, premi, preparaPagina, pulsante, riapri, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

const pulito = (nodo: Element) => nodo.textContent!.replace(/\s+/g, ' ').trim();
const dati = (nome: string) => {
    const trovato = getGear().find(g => g.name === nome);
    if (!trovato) throw new Error(`Oggetto assente: ${nome}`);
    return trovato;
};
/** Il nome italiano, quello scritto nella riga. */
const nomi = {
    get zaino() { return dati('Backpack').nameIt!; },
    get corda() { return dati('Rope').nameIt!; },
    get scalata() { return dati('Climbing Kit').nameIt!; },
    get scala() { return dati('Ladder (10-foot)').nameIt!; },
};
const oggetto = (nome: string, extra: Partial<EquippedItem> = {}) => {
    const { id, name, bulk, isContainer, capacity } = dati(nome);
    return { id, name, bulk, quantity: 1, instanceId: nome, worn: false, isContainer, capacity, ...extra } as EquippedItem;
};

/** Un guerriero umano con 15 mo e questi oggetti, sulla scheda Equipaggiamento. */
async function apri(...equipment: EquippedItem[]) {
    await apriScheda(guerriero({ ancestryId: ancestries.find(a => a.name === 'Human')!.id, currency: { pp: 0, gp: 15, sp: 0, cp: 0 }, equipment }));
    await scheda('gear');
}
async function ricarica() {
    await riapri();
    await scheda('gear');
}

/** Volume portato e massimo; accanto l'app scrive quanto toglie lo zaino. */
const volume = () => pulito(uno('.bulk-value')).replace(/\(.*/, '');
const sconto = () => document.querySelector('.bulk-reduction')?.textContent ?? '';
const sezione = (titolo: string) => tutti('.inventory-section').find(s => s.querySelector('.gear-section-title')?.textContent === titolo);
/** Nome e quantita' delle righe; un contenitore non ha la quantita'. */
const elenco = (dentro: Element | undefined) => dentro
    ? tutti('.gear-item', dentro).map(r => [pulito(uno('.gear-name', r)), r.querySelector('.quantity-value')?.textContent].filter(Boolean).join(' x')) : [];
const pronti = () => elenco(sezione('Pronto'));
const indossati = () => elenco(sezione('Indossato'));
const riposti = () => tutti('.container-section').map(c => pulito(uno('.container-capacity', c)));
/** Il contenuto dello zaino, aprendolo se e' chiuso. */
async function dentroLoZaino() {
    const intestazione = uno('.container-info');
    if (intestazione.getAttribute('aria-expanded') !== 'true') await premi(intestazione);
    return elenco(uno('.container-contents'));
}
const oggettoInRiga = (nome: string) => {
    const trovata = tutti('.gear-item').find(r => pulito(uno('.gear-name', r)) === nome);
    if (!trovata) throw new Error(`Non e' nell'inventario: ${nome}`);
    return trovata;
};
const piu = (nome: string) => premi('.quantity-btn.plus', oggettoInRiga(nome));
const meno = (nome: string) => premi('.quantity-btn.minus', oggettoInRiga(nome));
/** Apre il dettaglio e cambia la posizione. */
async function sposta(nome: string, dove: string) {
    await premi(oggettoInRiga(nome));
    await scrivi(uno<HTMLSelectElement>('.item-carry-position select'), [...uno<HTMLSelectElement>('.item-carry-position select').options].find(o => o.textContent === dove)?.value ?? dove);
    if (document.querySelector('.detail-modal')) await premi('.detail-modal .modal-close');
}
async function compra(nome: string) {
    await premi(pulsante('+ Aggiungi equip.'));
    await scrivi(uno<HTMLInputElement>('.equipment-browser-modal .search-bar input'), nome);
    await premi(tutti('.equipment-list-item').find(r => pulito(uno('.equipment-item-name', r)) === nome)!);
    await premi('.buy-btn');
    if (document.querySelector('.equipment-browser-modal')) await premi('.equipment-browser-modal .modal-close');
}

describe('Quantità', () => {
    it('comprata una corda, «+» e «−» cambiano pezzi e volume ma non le monete', async () => {
        await apri();
        await compra(nomi.corda);
        const vede = () => ({ pronti: pronti(), volume: volume(), monete: monete() });
        expect(vede()).toEqual({ pronti: [`${nomi.corda} x1`], volume: 'L / 14', monete: 1450 });
        await piu(nomi.corda);
        await piu(nomi.corda);
        expect(vede()).toEqual({ pronti: [`${nomi.corda} x3`], volume: '3 L / 14', monete: 1450 });
        await meno(nomi.corda);
        const due = { pronti: [`${nomi.corda} x2`], volume: '2 L / 14', monete: 1450 };
        expect(vede()).toEqual(due);
        await ricarica();
        expect(vede()).toEqual(due);
    });

    it('dieci oggetti L pesano 1; «−» sull\'ultimo pezzo toglie la riga', async () => {
        await apri(oggetto('Rope', { quantity: 9 }), oggetto('Climbing Kit'));
        expect(volume()).toBe('1; 9 L / 14');
        await piu(nomi.corda);
        expect(volume()).toBe('2 / 14');
        await meno(nomi.scalata);
        const resta = { pronti: [`${nomi.corda} x10`], volume: '1 / 14', monete: 1500 };
        expect({ pronti: pronti(), volume: volume(), monete: monete() }).toEqual(resta);
        await ricarica();
        expect({ pronti: pronti(), volume: volume(), monete: monete() }).toEqual(resta);
    });

    it('oltre 9 si è ingombrati: CA e Velocità scendono e tornano; oltre 14 si è sovraccarichi', async () => {
        const vede = () => ({
            volume: volume(), avviso: tutti('.bulk-warning, .bulk-danger').map(pulito).join(), ca: pulito(uno('.survival-ac .ac-value')),
            velocita: pulito(uno('.physical-value', conTesto('.physical-stat', 'Velocità'))),
        });
        await apri(oggetto('Ladder (10-foot)', { quantity: 3 }));
        const leggero = { volume: '9 / 14', avviso: '', ca: '14', velocita: '7,5 m' };
        expect(vede()).toEqual(leggero);
        await piu(nomi.scala);
        const ingombrato = { volume: '12 / 14', avviso: 'Ingombrato', ca: '13', velocita: '4,5 m' };
        expect(vede()).toEqual(ingombrato);
        await ricarica();
        expect(vede()).toEqual(ingombrato);
        await piu(nomi.scala);
        expect(vede()).toMatchObject({ volume: '15 / 14', avviso: 'Sovraccarico' });
        await meno(nomi.scala);
        await meno(nomi.scala);
        expect(vede()).toEqual(leggero);
    });
});

describe('Contenitore', () => {
    const indossato = () => oggetto('Backpack', { worn: true });

    it('riposto nello zaino indossato non pesa fino a 2; tolto torna tra i pronti con tutto il suo volume', async () => {
        await apri(indossato(), oggetto('Climbing Kit'), oggetto('Ladder (10-foot)'));
        expect([volume(), riposti()]).toEqual(['4 / 14', ['0/4']]);
        await sposta(nomi.scalata, `Riponi: ${nomi.zaino}`);
        expect([volume(), riposti(), pronti(), await dentroLoZaino()]).toEqual(['3 / 14', ['1/4'], [`${nomi.scala} x1`], [`${nomi.scalata} x1`]]);
        await sposta(nomi.scala, `Riponi: ${nomi.zaino}`);
        // 1 + 3 dentro, 2 non contano
        const pieno = ['2 / 14', ['4/4'], [], [`${nomi.scalata} x1`, `${nomi.scala} x1`]];
        expect([volume(), riposti(), pronti(), await dentroLoZaino()]).toEqual(pieno);
        expect(sconto()).toBe('(-2)');
        await ricarica();
        expect([volume(), riposti(), pronti(), await dentroLoZaino()]).toEqual(pieno);
        await premi('.gear-remove-btn', oggettoInRiga(nomi.scala));
        const fuori = ['3 / 14', ['1/4'], [`${nomi.scala} x1`], [`${nomi.scalata} x1`]];
        expect([volume(), riposti(), pronti(), await dentroLoZaino()]).toEqual(fuori);
        await ricarica();
        expect([volume(), riposti(), pronti(), await dentroLoZaino()]).toEqual(fuori);
        expect(monete()).toBe(1500);
    });

    it('la quantità cambia anche dentro, e oltre la capienza il conto è segnato', async () => {
        await apri(indossato(), oggetto('Climbing Kit', { quantity: 4, containerId: 'Backpack' }));
        expect(await dentroLoZaino()).toEqual([`${nomi.scalata} x4`]);
        expect([volume(), riposti(), tutti('.over-capacity').length]).toEqual(['2 / 14', ['4/4'], 0]);
        await piu(nomi.scalata);
        expect([volume(), riposti(), tutti('.over-capacity').length]).toEqual(['3 / 14', ['5/4'], 1]);
    });

    it('eliminato con la roba dentro: chiede prima, e la roba torna tra i pronti', async () => {
        await apri(indossato(), oggetto('Climbing Kit', { quantity: 2, containerId: 'Backpack' }), oggetto('Rope', { containerId: 'Backpack' }));
        const vede = () => ({ volume: volume(), riposti: riposti(), pronti: pronti(), indossati: indossati(), monete: monete() });
        const prima = { volume: 'L / 14', riposti: ['2; 1 L/4'], pronti: [], indossati: [nomi.zaino], monete: 1500 };
        expect(vede()).toEqual(prima);
        const chiede = vi.spyOn(window, 'confirm').mockReturnValue(false);
        await premi(pulsante('Elimina contenitore'));
        expect(chiede).toHaveBeenCalledTimes(1);
        expect(vede(), 'annullato').toEqual(prima);
        chiede.mockReturnValue(true);
        await premi(pulsante('Elimina contenitore'));
        const dopo = { volume: '2; 1 L / 14', riposti: [], pronti: [`${nomi.scalata} x2`, `${nomi.corda} x1`], indossati: [], monete: 1500 };
        expect(vede()).toEqual(dopo);
        await ricarica();
        expect(vede()).toEqual(dopo);
    });

    it('con due zaini uguali si elimina solo quello premuto, e l\'altro tiene la sua roba', async () => {
        await apri(indossato(), oggetto('Backpack', { instanceId: 'secondo', worn: true }), oggetto('Rope', { containerId: 'Backpack' }),
            oggetto('Climbing Kit', { containerId: 'secondo' }));
        expect(riposti()).toEqual(['L/4', '1/4']);
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        await premi('[aria-label="Elimina contenitore"]', tutti('.container-section')[0]);
        expect([riposti(), pronti()]).toEqual([['1/4'], [`${nomi.corda} x1`]]);
        await ricarica();
        expect([riposti(), pronti()]).toEqual([['1/4'], [`${nomi.corda} x1`]]);
    });
});

describe('Addosso', () => {
    it('l\'oggetto passa da pronto a indossato e ritorno, e pesa uguale', async () => {
        await apri(oggetto('Climbing Kit'));
        await sposta(nomi.scalata, 'Indossato');
        const addosso = [[`${nomi.scalata} x1`], [], '1 / 14'];
        expect([indossati(), pronti(), volume()]).toEqual(addosso);
        await ricarica();
        expect([indossati(), pronti(), volume()]).toEqual(addosso);
        await sposta(nomi.scalata, 'Pronto');
        expect([indossati(), pronti(), volume()]).toEqual([[], [`${nomi.scalata} x1`], '1 / 14']);
        expect(monete()).toBe(1500);
    });

    it('lo zaino indossato alleggerisce la roba che ha già dentro', async () => {
        await apri(oggetto('Backpack'), oggetto('Ladder (10-foot)', { containerId: 'Backpack' }));
        await sposta(nomi.zaino, 'Indossato');
        expect([indossati(), volume(), riposti()]).toEqual([[nomi.zaino], '1 / 14', ['3/4']]);
        await ricarica();
        expect([indossati(), volume(), riposti()]).toEqual([[nomi.zaino], '1 / 14', ['3/4']]);
    });
});
