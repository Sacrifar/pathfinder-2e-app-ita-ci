// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Copia nuova di characterStorage, che ascolta la pagina di questo file: perche', in `GearSellSection.divisa.dom.test.tsx`.
vi.hoisted(() => {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: { moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void } } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/src/utils/characterStorage.ts')));
});
vi.mock('firebase/firestore', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../../services/firebase', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirebase);

import { getGear, getWeapons } from '../../data/pf2e-loader';
import { rete } from '../../services/firestoreFintoTestUtils';
import { activateSession } from '../../services/gmSession';
import * as paginaB from '../../services/sessionSale';
import { SESSION_GIFT_APPLIED } from '../../services/sessionGiftDelivery';
import { CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import * as archivio from '../../utils/characterStorage';
import { ACTIVE_SESSION_KEY, activeSessionSlot } from '../../utils/sessionMemberStorage';
import {
    CODICE, IO, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, locks, monete,
    premi, preparaPagina, pulsante, salvato, scheda, scrivi, senzaLocks, siede, tutti, uno,
} from '../../pages/schedaVeraTestUtils';

// Vite carica un secondo sessionSale con un contatore indipendente. Stessi storage, rete e Web Locks.
// Le transazioni ferme di A sono «appeso-altrove»: ogni scheda ha la sua coda di Firestore, e quella di B va avanti.
let paginaA: typeof paginaB;
beforeEach(async () => {
    preparaPagina();
    paginaA = await vi.importActual<typeof paginaB>('../../services/sessionSale?paginaA');
    expect(paginaA.saleInFlight).not.toBe(paginaB.saleInFlight);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
});
afterEach(chiudiPagina);

const annulla = 'Non è arrivata: annulla';
const concludi = 'È arrivata: concludi';
const consiglio = 'La vendita è salvata. Se non si sblocca, ricarica la pagina.';
const consiglioAltraScheda = 'La vendita è salvata. Se non si sblocca, ricarica o chiudi l’altra scheda del browser in cui hai avviato la vendita.';
const vendita = () => uno('.gear-sell-section');
const clic = (testo: string) => premi(pulsante(testo, vendita()));
const radio = (nome: string) => uno<HTMLInputElement>('input', conTesto('.gear-sell-radio', nome));
const quote = (uid: string, codice = CODICE) => rete.raccolta(`gmSessions/${codice}/members/${uid}/gifts`).map(d => d.dati.copper);
const esci = () => act(async () => { activateSession(null); });
async function scade() { rete.rispostaPersa = true; await assesta(); }
async function prepara() {
    const spada = getWeapons().find(w => w.name === 'Longsword')!;
    const corda = getGear().find(g => g.name === 'Rope')!;
    const pg = guerriero({ equipment: [
        { id: spada.id, name: spada.name, bulk: 1, instanceId: 'spade', quantity: 4 },
        { id: corda.id, name: corda.name, bulk: 1, instanceId: 'corda', quantity: 1 },
    ] });
    entraInSessione(pg);
    siede('kyra', 'Kyra');
    siede('merisiel', 'Merisiel');
    await apriScheda(pg);
    await scheda('gear');
    await premi('.gear-sell-toggle');
    for (const id of ['spade', 'corda']) {
        await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), id);
        await premi('.gear-sell-add button');
    }
    await premi('.gear-sell-line .plus');
    await premi(radio('Cassa comune'));
}
async function inviaDaA() {
    // Il clic appartiene ad A. Rimontiamo il pannello in B senza aspettare la promessa di A.
    vi.spyOn(paginaB, 'deliverSale').mockImplementationOnce(paginaA.deliverSale);
    rete.guasta('transazione', 'appeso-altrove');
    await clic('Vendi');
    expect(paginaA.saleInFlight(salvato().pendingSale!.saleId)).toBe(true);
    await scheda('weapons');
    await scheda('gear');
    await premi('.gear-sell-toggle');
}
function inCorso() {
    expect(vendita().textContent).toContain('Vendita in corso…');
    expect(vendita().textContent).not.toContain(annulla);
    expect(vendita().textContent).not.toContain(concludi);
}
async function arrivaDaA() {
    // L'evento della pagina di origine non attraversa le schede. A B arriva solo storage.
    const ferma = (e: Event) => e.stopImmediatePropagation();
    window.addEventListener(SESSION_GIFT_APPLIED, ferma, true);
    try { await act(async () => { rete.sblocca(); }); }
    finally { window.removeEventListener(SESSION_GIFT_APPLIED, ferma, true); }
    await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: CHARACTERS_STORAGE_KEY })); });
    await assesta();
    expect(vendita().textContent).not.toContain('Vendita in sospeso');
    expect([quote('kyra'), quote('merisiel'), monete()]).toEqual([[41], [41], 43]);
    expect(salvato().equipment.map(e => [e.instanceId, e.quantity])).toEqual([['spade', 2]]);
}

describe('vendita divisa in due schede', () => {
    it('L7 correttivo: dopo il rifiuto e annulla ricorda Kyra uscita durante la vendita', async () => {
        await prepara();
        rete.guasta('transazione', 'senza-rete');
        await clic('Vendi');
        await act(async () => { rete.togli(`gmSessions/${CODICE}/members/kyra`); });
        await assesta();
        rete.guasta('transazione', 'negato');
        await clic('Riprova');
        await clic(annulla);
        vi.mocked(window.confirm).mockClear().mockReturnValueOnce(false);
        await clic('Vendi');
        expect(window.confirm).toHaveBeenCalledWith(expect.stringMatching(/Kyra.*6 ma, 3 mr/s));
        expect([quote('merisiel'), monete()]).toEqual([[], 0]);
    });

    it('L7 correttivo: B conclude con Riprova e vede chi blocca una vendita nuova', async () => {
        await prepara();
        await inviaDaA();
        await clic('Riprova');
        expect(monete()).toBe(43);
        await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), 'spade');
        await premi('.gear-sell-add button');
        await premi(radio('Cassa comune'));
        await clic('Vendi');
        expect(vendita().textContent).toContain("Un'altra vendita è ancora in corso: attendi o ricarica la pagina");
        expect(monete()).toBe(43);
        await arrivaDaA();
        await vi.waitFor(() => expect(vendita().textContent).not.toContain("Un'altra vendita"), { timeout: 2500 });
        await clic('Vendi');
        expect(monete()).toBe(61);
    });

    it('non invia quote per una copia sospesa dopo la preparazione, nemmeno al secondo tentativo', async () => {
        await prepara();
        const pg = salvato();
        const sale = {
            saleId: 'sospesa', code: CODICE, fromUid: IO, fromName: pg.name,
            lines: [{ key: 'spade', quantity: 2, label: 'Spada' }],
            shares: [{ uid: 'kyra', name: 'Kyra', copper: 50 }], sellerCp: 50, totalCp: 100,
        };
        const equipment = pg.equipment.map(e => e.instanceId === 'spade' ? { ...e, grantedInactive: true } : e);
        const leggi = vi.spyOn(archivio, 'getLatestCharacter').mockReturnValue({ ...pg, equipment });
        try {
            expect(await paginaB.deliverSale(pg.id, sale, pg)).toBe('refused');
            leggi.mockReturnValue({ ...pg, equipment, pendingSale: sale });
            expect(await paginaB.deliverSale(pg.id, sale)).toBe('refused');
            expect(await paginaB.resolveSale(pg.id, sale, true)).toBe(false);
            expect([quote('kyra'), monete()]).toEqual([[], 0]);
        } finally {
            leggi.mockRestore();
        }
    });

    it('due vendite nuove sullo stesso stack si contendono il blocco del personaggio', async () => {
        await prepara();
        const pg = salvato();
        const venditaNuova = (saleId: string) => ({
            saleId, code: CODICE, fromUid: IO, fromName: pg.name,
            lines: [{ key: 'spade', quantity: 2, label: 'Spada' }],
            shares: [{ uid: 'kyra', name: 'Kyra', copper: 50 }], sellerCp: 50, totalCp: 100,
        });
        // Entrambe le finestre leggono prima che l'altra scriva. Le due transazioni
        // restano sospese così non si simula una lettura vecchia in fase di saldo.
        const leggi = vi.spyOn(archivio, 'getLatestCharacter').mockReturnValue(pg);
        rete.guasta('transazione', 'appeso-altrove');
        rete.guasta('transazione', 'appeso-altrove');
        await act(async () => {
            const invii = [paginaA.deliverSale(pg.id, venditaNuova('vendita-A')), paginaB.deliverSale(pg.id, venditaNuova('vendita-B'))];
            await vi.waitFor(() => expect(rete.tentativiDi('transazione').length).toBeGreaterThan(0));
            leggi.mockRestore();
            rete.sblocca();
            await Promise.all(invii);
        });
        expect([quote('kyra'), monete(), salvato().equipment[0]?.quantity]).toEqual([[50], 50, 2]);
    });

    it('uscita di Kyra e Merisiel: prima del saldo di 125 mr si può annullare', async () => {
        await prepara();
        await act(async () => {
            rete.togli(`gmSessions/${CODICE}/members/kyra`);
            rete.togli(`gmSessions/${CODICE}/members/merisiel`);
        });
        await assesta();
        expect(tutti('.gear-sell-recipient')).toHaveLength(0);
        vi.mocked(window.confirm).mockReturnValueOnce(false);
        await clic('Vendi');
        expect(window.confirm).toHaveBeenCalledWith(expect.stringMatching(/Kyra.*Merisiel.*1 mo, 2 ma, 5 mr/s));
        expect(monete()).toBe(0);
        await clic('Vendi');
        expect(monete()).toBe(125);
        expect(quote('kyra')).toEqual([]);
    });

    it('una partenza cambia la quota, il rientro evita la conferma', async () => {
        await prepara();
        await act(async () => { rete.togli(`gmSessions/${CODICE}/members/kyra`); });
        await assesta();
        expect(tutti('.gear-sell-recipient')).toHaveLength(1);
        vi.mocked(window.confirm).mockReturnValueOnce(false);
        await clic('Vendi');
        expect(window.confirm).toHaveBeenCalledWith(expect.stringMatching(/Kyra.*6 ma, 3 mr/s));
        await act(async () => { siede('kyra', 'Kyra'); });
        await assesta();
        await clic('Vendi');
        expect(window.confirm).toHaveBeenCalledTimes(1);
        expect([quote('kyra'), quote('merisiel'), monete()]).toEqual([[41], [41], 43]);
    });

    it('B fuori sessione attende A anche oltre 20 s e si aggiorna a 41 + 41 + 43', async () => {
        await prepara();
        await inviaDaA();
        await esci();
        inCorso();
        expect(vendita().textContent).not.toContain(consiglio);
        expect(vendita().textContent).not.toContain(consiglioAltraScheda);
        await scade();
        inCorso();
        expect(vendita().textContent).toContain(consiglioAltraScheda);
        expect(vendita().textContent).not.toContain(consiglio);
        await arrivaDaA();
    });

    it.each([annulla, concludi])('A riprova durante la conferma in B di «%s»', async scelta => {
        await prepara();
        rete.guasta('transazione', 'senza-rete');
        await clic('Vendi');
        rete.guasta('transazione', 'negato');
        await clic('Riprova');
        const pg = salvato();
        vi.mocked(window.confirm).mockImplementationOnce(() => {
            rete.guasta('transazione', 'appeso-altrove');
            void paginaA.deliverSale(pg.id, pg.pendingSale!);
            return true;
        });
        await clic(scelta);
        expect(salvato().pendingSale?.saleId).toBe(pg.pendingSale!.saleId);
        expect(monete()).toBe(0);
        await arrivaDaA();
    });

    it('chiusa A senza risposta, B può annullare senza cambiare pannello', async () => {
        await prepara();
        await inviaDaA();
        await esci();
        inCorso();
        locks.tenuti.clear(); // Chiusura brusca: il browser libera i lock senza eseguire finally.
        await vi.waitFor(async () => {
            await assesta();
            expect(vendita().textContent).toContain(annulla);
        }, { timeout: 2000 });
        await clic(annulla);
        expect(salvato().pendingSale).toBeUndefined();
        expect([monete(), salvato().equipment.length]).toEqual([0, 2]);
    });

    it('due Riprova si sovrappongono e il rifiuto del secondo non libera il primo', async () => {
        await prepara();
        rete.guasta('transazione', 'senza-rete');
        await clic('Vendi');
        vi.spyOn(paginaB, 'deliverSale').mockImplementationOnce(paginaA.deliverSale);
        rete.guasta('transazione', 'appeso-altrove');
        await clic('Riprova');
        await scade();
        rete.guasta('transazione', 'negato');
        await clic('Riprova');
        expect(rete.tentativiDi('transazione')).toHaveLength(3);
        inCorso();
        await arrivaDaA();
    });

    it('senza Web Locks il tentativo locale protegge fino alla risposta e poi si può annullare', async () => {
        senzaLocks();
        await prepara();
        rete.guasta('transazione', 'appeso');
        await clic('Vendi');
        await esci();
        inCorso();
        expect(vendita().textContent).not.toContain(consiglio);
        await scade();
        expect(vendita().textContent).toContain(consiglio);
        rete.stacca();
        await act(async () => { rete.sblocca(); });
        await assesta();
        await clic(annulla);
        expect(salvato().pendingSale).toBeUndefined();
        expect(monete()).toBe(0);
    });

    it('dopo i 20 s il consiglio segue il tentativo locale anche cambiando pannello e uscendo', async () => {
        await prepara();
        rete.guasta('transazione', 'appeso');
        await clic('Vendi');
        await scade();
        expect(vendita().textContent).not.toContain(consiglio);
        await scheda('weapons');
        await esci();
        await scheda('gear');
        await premi('.gear-sell-toggle');
        inCorso();
        expect(vendita().textContent).toContain(consiglio);
        expect(vendita().textContent).not.toContain(consiglioAltraScheda);
        await act(async () => { rete.sblocca(); });
        await assesta();
        expect(monete()).toBe(43);
    });
});

describe('Cassa comune e sessione cambiata', () => {
    const code = 'TAVOLO02';
    function preparaTavolo() {
        rete.scrivi(`gmSessions/${code}`, { gmUid: 'gm', monsters: [] });
        rete.crea(`gmSessions/${code}/members/${IO}`, { uid: IO, characterName: 'Valeros', characterId: salvato().id, connected: true });
    }
    function arrivaEzren() {
        rete.crea(`gmSessions/${code}/members/ezren`, { uid: 'ezren', characterName: 'Ezren', characterId: 'mago', connected: true });
    }
    async function entraConEzren() {
        preparaTavolo();
        arrivaEzren();
        activeSessionSlot().write(JSON.stringify({ code, uid: IO, gm: false }));
        await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY })); });
        await assesta();
    }
    async function verificaNuovaVendita() {
        await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), 'spade');
        await premi('.gear-sell-add button');
        expect(radio('Solo io').checked).toBe(true);
    }

    it('sparito il bottino sparisce anche la richiesta di scegliere di nuovo', async () => {
        await prepara();
        await entraConEzren();
        expect(vendita().textContent).toContain('Scegli di nuovo');
        await act(async () => {
            const pg = salvato();
            window.dispatchEvent(new CustomEvent(SESSION_GIFT_APPLIED, { detail: { ...pg, equipment: [{ ...pg.equipment[0], instanceId: 'altra' }] } }));
        });
        expect(tutti('.gear-sell-line')).toHaveLength(0);
        expect(vendita().textContent).not.toContain('Scegli di nuovo');
    });

    it('dopo la vendita il cambio di sessione conserva il riepilogo senza avvisi', async () => {
        await prepara();
        await clic('Vendi');
        const riepilogo = uno('[role="status"]', vendita()).textContent;
        expect(riepilogo).toContain('Venduti 3 oggetti');
        await entraConEzren();
        expect(tutti('[role="alert"]', vendita())).toHaveLength(0);
        expect(uno('[role="status"]', vendita()).textContent).toBe(riepilogo);
        await verificaNuovaVendita();
    });

    it('dopo Svuota il cambio di sessione e l’uscita ripristinano Solo io senza avvisi', async () => {
        await prepara();
        await clic('Svuota');
        await entraConEzren();
        expect(tutti('.gear-sell-message', vendita())).toHaveLength(0);
        await verificaNuovaVendita();

        await premi(radio('Cassa comune'));
        await clic('Svuota');
        await esci();
        expect(tutti('.gear-sell-message', vendita())).toHaveLength(0);
        await entraConEzren();
        await verificaNuovaVendita();
    });

    it('senza compagni indica che il ricavato è solo tuo e aggiorna l’avviso quando arriva Ezren', async () => {
        await prepara();
        preparaTavolo();
        activeSessionSlot().write(JSON.stringify({ code, uid: IO, gm: false }));
        await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY })); });
        await assesta();
        expect(tutti('.gear-sell-radio')).toHaveLength(0);
        expect(uno('[role="alert"]', vendita()).textContent).toBe('La sessione è cambiata. Ora il ricavato va solo a te.');

        await act(async () => { arrivaEzren(); });
        await assesta();
        expect(radio('Solo io').checked).toBe(true);
        expect(uno('[role="alert"]', vendita()).textContent).toBe('La sessione è cambiata. Scegli di nuovo come dividere il ricavato.');
        await premi(radio('Cassa comune'));
        expect(vendita().textContent).toContain('Ezren');
        expect(vendita().textContent).not.toContain('La sessione è cambiata');
    });

    it.each([true, false])('torna a Solo io e conserva la lista (evento già arrivato: %s)', async evento => {
        await prepara();
        preparaTavolo();
        arrivaEzren();
        activeSessionSlot().write(JSON.stringify({ code, uid: IO, gm: false }));
        if (evento) await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY })); });
        else await clic('Vendi');
        await assesta();
        expect(radio('Solo io').checked).toBe(true);
        expect(tutti('.gear-sell-preview')).toHaveLength(0);
        expect(vendita().textContent).toContain('La sessione è cambiata. Scegli di nuovo come dividere il ricavato.');
        expect(tutti('.gear-sell-line')).toHaveLength(2);
        expect(uno('.gear-sell-line .quantity-value').textContent).toBe('2/4');
        expect(monete()).toBe(0);
        await premi(radio('Cassa comune'));
        expect(vendita().textContent).toContain('Ezren');
        expect(vendita().textContent).not.toContain('La sessione è cambiata');
        await clic('Vendi');
        expect([quote('ezren', code), monete()]).toEqual([[62], 63]);
    });

    it('uscita completa, primo clic avvisa e secondo clic vende da soli', async () => {
        await prepara();
        await esci();
        await clic('Vendi');
        expect(vendita().textContent).toContain('Non sei più nella sessione');
        expect(monete()).toBe(0);
        await clic('Vendi');
        expect(monete()).toBe(125);
        expect(rete.tentativiDi('transazione')).toHaveLength(0);
    });
});
