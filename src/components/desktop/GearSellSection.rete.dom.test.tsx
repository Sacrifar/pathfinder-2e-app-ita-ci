// @vitest-environment happy-dom
/**
 * Vendita divisa e rete che va e viene, dalla scheda Equipaggiamento vera. Nessun invio deve partire da solo al ritorno della rete.
 * Regola delle monete: quello che ricevono i compagni piu' quello che resta a me fa sempre il ricavo intero.
 * In fondo, la vendita di oggetti in uso (senza sessione).
 * Prezzi come in `GearSellSection.divisa.dom.test.tsx`: 2 spade e 1 corda = 125 mr = 41 + 41 + 43.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../../services/firebase', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirebase);

import { applyGiftToCharacter } from '../../utils/sessionGift';
import { getGear, getWeapons } from '../../data/pf2e-loader';
import { rete } from '../../services/firestoreFintoTestUtils';
import { activateSession, sendSessionCoinGiftsWithIds } from '../../services/gmSession';
import { ACTIVE_SESSION_KEY, activeSessionSlot } from '../../utils/sessionMemberStorage';
import {
    CODICE, IO, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, preparaPagina, pulsante, riapri, scheda, scrivi,
    salvato, siede, tutti, uno,
} from '../../pages/schedaVeraTestUtils';
import type { EquippedItem } from '../../types/character';

const arma = (nome: string) => getWeapons().find(w => w.name === nome)!;
const oggetto = (nome: string) => getGear().find(g => g.name === nome)!;
const voce = (o: { id: string; name: string }, instanceId: string, quantity = 1, extra: Partial<EquippedItem> = {}) =>
    ({ id: o.id, name: o.name, bulk: 1, quantity, instanceId, ...extra }) as EquippedItem;

beforeEach(() => { preparaPagina(); vi.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(chiudiPagina);

const vendita = () => uno('.gear-sell-section');
const vendi = () => premi(pulsante('Vendi', vendita()));
const quote = (uid: string) => rete.raccolta(`gmSessions/${CODICE}/members/${uid}/gifts`).map(d => d.dati.copper as number);
const mie = () => monete() - 1000;
const restano = (nome: string) => {
    const riga = tutti('.gear-item:not(.gear-sell-line)').find(r => r.querySelector('.gear-name')?.textContent!.includes(nome));
    return riga ? Number(riga.querySelector('.quantity-value')?.textContent ?? 1) : 0;
};
async function metti(instanceId: string) {
    await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), instanceId);
    await premi('.gear-sell-add button');
}
/** 1 mp in tasca, Kyra e Merisiel al tavolo; nella vendita 2 spade su 4 e la corda, cassa comune. */
async function preparaBottino(altro: EquippedItem[] = [], name = 'Valeros') {
    const pg = guerriero({ name, currency: { pp: 1, gp: 0, sp: 0, cp: 0 }, equipment: [voce(arma('Longsword'), 'spade', 4), voce(oggetto('Rope'), 'corda'), ...altro] });
    entraInSessione(pg);
    siede('kyra', 'Kyra');
    siede('merisiel', 'Merisiel');
    await apriScheda(pg);
    await scheda('gear');
    await premi('.gear-sell-toggle');
    await componi();
    await premi(uno('input', conTesto('.gear-sell-radio', 'Cassa comune')));
}
async function componi() {
    await metti('spade');
    await premi('.gear-sell-line .plus');
    await metti('corda');
}
const tornaLaRete = async () => { await act(async () => { rete.riattacca(); }); await assesta(); };
const vendutoUnaVolta = () => {
    expect([quote('kyra'), quote('merisiel'), mie()]).toEqual([[41], [41], 43]);
    expect([restano('Spada'), restano('Corda')]).toEqual([2, 0]);
};
const nonVenduto = () => {
    expect([quote('kyra'), quote('merisiel'), mie()]).toEqual([[], [], 0]);
    expect([restano('Spada'), restano('Corda')]).toEqual([4, 1]);
};

const annulla = 'Non è arrivata: annulla';
const concludi = 'È arrivata: concludi';
const esci = () => act(async () => { activateSession(null); });
const scade = async () => { rete.rispostaPersa = true; await assesta(); };
const invio = 'transazione';

it.each(['online', 'senza-rete', 'scrive-e-tace'] as const)('QA28: una spada, 50 mr in tre, una quota sola (%s)', async reteCaso => {
    const pg = guerriero({ currency: { pp: 1, gp: 0, sp: 0, cp: 0 }, equipment: [voce(arma('Longsword'), 'spade', 2)] });
    entraInSessione(pg);
    siede('p1', 'PG1');
    siede('p2', 'PG2');
    await apriScheda(pg);
    await scheda('gear');
    await premi('.gear-sell-toggle');
    await metti('spade');
    await premi(uno('input', conTesto('.gear-sell-radio', 'Cassa comune')));
    if (reteCaso === 'senza-rete') rete.stacca();
    if (reteCaso === 'scrive-e-tace') rete.guasta('transazione', reteCaso);
    await vendi();
    if (reteCaso !== 'online') {
        expect(vendita().textContent).toContain('Vendita in sospeso');
        expect([restano('Spada'), monete()]).toEqual([2, 1000]);
        if (reteCaso === 'senza-rete') {
            await act(async () => { rete.riattacca(); });
            await assesta();
        }
        await premi(pulsante('Riprova', vendita()));
    }
    expect([restano('Spada'), monete()]).toEqual([1, 1018]);
    expect(salvato().pendingSale).toBeUndefined();
    for (const uid of ['p1', 'p2']) {
        expect(quote(uid)).toEqual([16]);
        const [gift] = rete.raccolta(`gmSessions/${CODICE}/members/${uid}/gifts`);
        const receive = (pg: ReturnType<typeof guerriero>) => applyGiftToCharacter(pg, { id: gift.id, copper: gift.dati.copper as number, fromName: 'PG' }, '', new Date().toISOString());
        expect(receive(receive(guerriero({ id: uid }))).currency).toEqual({ pp: 0, gp: 0, sp: 1, cp: 6 });
    }
});

describe('vendita divisa senza rete', () => {
    it('B2007: riprova la vendita di K@ra già consegnata dalla versione precedente con gli stessi id', async () => {
        await preparaBottino([], 'K@ra');
        rete.guasta('transazione', 'scrive-e-tace');
        await vendi();
        const path = `gmSessions/${CODICE}/members/kyra/gifts`;
        const [quota] = rete.raccolta(path);
        // Il vecchio client ha scritto il nome originale e ha perso la risposta.
        rete.scrivi(`${path}/${quota.id}`, { ...quota.dati, fromName: 'K@ra' });
        await premi(pulsante('Riprova', vendita()));
        expect(salvato().pendingSale).toBeUndefined();
        expect(rete.raccolta(path)[0].id).toBe(quota.id);
        vendutoUnaVolta();
    });

    it.each([false, true])('al ritorno della rete parte solo con «Riprova» (ricarica in mezzo: %s)', async ricarica => {
        await preparaBottino();
        rete.stacca();
        await vendi();
        nonVenduto();
        expect(uno('.gear-sell-message[role="alert"]').textContent).toContain('Vendita in sospeso');
        if (ricarica) { await riapri(); await scheda('gear'); await premi('.gear-sell-toggle'); }
        await tornaLaRete();
        nonVenduto();
        await premi(pulsante('Riprova', vendita()));
        vendutoUnaVolta();
    });

    it.each([false, true])('annullo offline e rivendo da solo dopo il ritorno della rete (ricarica: %s)', async ricarica => {
        await preparaBottino();
        rete.stacca();
        await vendi();
        await scade();
        expect(uno('.gear-sell-message[role="alert"]').textContent).toContain('Vendita in sospeso');
        if (ricarica) { await riapri(); await scheda('gear'); await premi('.gear-sell-toggle'); }
        await esci();
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        await premi(pulsante(annulla, vendita()));
        nonVenduto();
        await tornaLaRete();
        if (ricarica) await componi();
        await vendi();
        expect(mie() + [...quote('kyra'), ...quote('merisiel')].reduce((a, b) => a + b, 0)).toBe(125);
        expect([quote('kyra'), quote('merisiel'), mie()]).toEqual([[], [], 125]);
        expect([restano('Spada'), restano('Corda')]).toEqual([2, 0]);
    });

    it('dopo 20 s e cambio pannello un tentativo ancora in volo, con un secondo in fila, impedisce entrambe le uscite finche\' non falliscono', async () => {
        await preparaBottino();
        rete.guasta(invio, 'appeso');
        await vendi();
        await scade();
        expect(pulsante('Riprova', vendita()).disabled).toBe(false);
        await scheda('weapons');
        await scheda('gear');
        await premi('.gear-sell-toggle');
        rete.stacca();
        await premi(pulsante('Riprova', vendita()));
        await scade();
        await esci();
        expect(vendita().textContent).not.toContain(annulla);
        expect(vendita().textContent).not.toContain(concludi);
        expect(vendita().textContent).not.toContain('Riprova o premi Vendi');
        await act(async () => { rete.sblocca(); });
        await assesta();
        expect(pulsante(concludi, vendita()).disabled).toBe(false);
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        await premi(pulsante(annulla, vendita()));
        await tornaLaRete();
        nonVenduto();
    });

    it('ricarica con l\'invio in viaggio, esci: la pagina nuova non aspetta quella vecchia e le due uscite si vedono', async () => {
        await preparaBottino();
        rete.guasta(invio, 'appeso');
        await vendi();
        expect(vendita().textContent).toContain('Vendita in corso');
        await riapri();
        await scheda('gear');
        await premi('.gear-sell-toggle');
        await esci();
        expect(vendita().textContent).not.toContain('Vendita in corso');
        expect(pulsante(annulla, vendita()).disabled).toBe(false);
        expect(pulsante(concludi, vendita()).disabled).toBe(false);
        nonVenduto();
        // La vecchia richiesta arriva: paga i compagni, ma la vecchia pagina non c'e' piu' e non conclude niente
        await act(async () => { rete.sblocca(); });
        await assesta();
        expect([quote('kyra'), quote('merisiel'), mie()]).toEqual([[41], [41], 0]);
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        await premi(pulsante(concludi, vendita()));
        vendutoUnaVolta();
    });

    it('la conferma oltre i 20 s conclude anche dopo l’uscita dalla sessione', async () => {
        await preparaBottino();
        rete.guasta(invio, 'appeso');
        await vendi();
        await scade();
        await esci();
        await act(async () => { rete.sblocca(); });
        await assesta();
        vendutoUnaVolta();
        expect(salvato().pendingSale).toBeUndefined();
    });
});

describe('uscita dalla sessione in un’altra scheda', () => {
    it.each([false, true])('Cassa comune resta invenduta e il carrello resta pronto (evento già arrivato: %s)', async evento => {
        await preparaBottino();
        activeSessionSlot().remove();
        if (evento) await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY })); });
        await vendi();
        nonVenduto();
        expect(uno('.gear-sell-message[role="alert"]').textContent).toContain('Non sei più nella sessione');
        expect(tutti('.gear-sell-recipient')).toHaveLength(0);
        expect(tutti('.gear-sell-line')).toHaveLength(2);
        expect(uno('.gear-sell-line .quantity-value').textContent).toBe('2/4');
        await vendi();
        expect(mie()).toBe(125);
    });

    it.each([false, true])('le uscite sostituiscono il consiglio di riprovare (evento già arrivato: %s)', async evento => {
        await preparaBottino();
        rete.guasta(invio, 'senza-rete');
        await vendi();
        activeSessionSlot().remove();
        if (evento) await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_SESSION_KEY })); });
        else await premi(pulsante('Riprova', vendita()));
        expect(pulsante('Riprova', vendita()).disabled).toBe(true);
        expect(vendita().textContent).not.toContain('Riprova o premi Vendi');
        expect(pulsante(annulla, vendita()).disabled).toBe(false);
        expect(pulsante(concludi, vendita()).disabled).toBe(false);
        nonVenduto();
    });
});

describe('vendita divisa: quello che cambia fra l\'invio e la risposta', () => {
    it('conferma persa, poi «Prezzo pieno»: si chiude con le quote gia\' spedite, le uniche che il server accetta', async () => {
        await preparaBottino();
        rete.guasta(invio, 'scrive-e-tace');
        await vendi();
        for (const prezzo of tutti<HTMLSelectElement>('.gear-sell-line-controls select')) await scrivi(prezzo, 'full');
        await vendi();
        vendutoUnaVolta();
    });

    it('5 mo mandate dal GM durante l\'invio, restando in Equipaggiamento, arrivano con la risposta e si sommano alla mia parte', async () => {
        await preparaBottino();
        rete.guasta(invio, 'appeso');
        await vendi();
        rete.entra('gm');
        try { await sendSessionCoinGiftsWithIds(CODICE, 'GM', [{ uid: IO, copper: 500, saleId: 'dono-del-gm' }]); } finally { rete.entra(IO); }
        await assesta();
        // Finche' il server non risponde alla transazione, l'SDK non consegna nemmeno i doni degli altri
        expect(mie()).toBe(0);
        await act(async () => { rete.sblocca(); });
        await assesta();
        expect(mie()).toBe(543);
        await riapri();
        await scheda('gear');
        expect(mie()).toBe(543);
    });

    it('un\'arma eliminata durante l\'invio non ritorna', async () => {
        await preparaBottino([voce(arma('Dagger'), 'pugnale', 1, { wielded: { hands: 1 } })]);
        rete.guasta(invio, 'appeso');
        await vendi();
        await scheda('weapons');
        await premi('.remove-weapon-btn');
        await act(async () => { rete.sblocca(); });
        await assesta();
        expect(tutti('.remove-weapon-btn')).toHaveLength(0);
        await scheda('gear');
        expect(restano('Pugnale')).toBe(0);
        vendutoUnaVolta();
    });
});

describe('vendita divisa: chi divide e che cosa si legge', () => {
    it('chi non da\' segni da piu\' di 90 secondi non divide, chi si e\' visto da 80 si\'', async () => {
        await preparaBottino();
        const visto = (uid: string, secondi: number) => {
            const quando = Date.now() - secondi * 1000;
            rete.scrivi(`gmSessions/${CODICE}/members/${uid}`, { ...rete.leggi(`gmSessions/${CODICE}/members/${uid}`), updatedAt: { toMillis: () => quando } });
        };
        await act(async () => { visto('kyra', 80); visto('merisiel', 100); });
        await assesta();
        expect(tutti('.gear-sell-recipient').map(r => r.textContent!.trim())).toEqual(['Kyra']);
        const conferma = vi.spyOn(window, 'confirm').mockReturnValue(true);
        await vendi();
        expect(conferma).toHaveBeenCalledWith(expect.stringMatching(/Merisiel.*6 ma, 3 mr/s));
        // 125 in due: 62 a Kyra, 63 a me
        expect([quote('kyra'), quote('merisiel'), mie()]).toEqual([[62], [], 63]);
    });

    it('il messaggio finale dice il ricavo, la quota di ciascuno e la mia', async () => {
        await preparaBottino();
        await vendi();
        expect(uno('.gear-sell-message').textContent)
            .toBe('Venduti 3 oggetti per 1 mo, 2 ma, 5 mr: 4 ma, 1 mr inviati a ciascuno degli altri personaggi (2), 4 ma, 3 mr a te.');
    });
});

describe('vendere quello che si sta usando', () => {
    async function apri(equipment: EquippedItem[]) {
        await apriScheda(guerriero({ currency: { pp: 1, gp: 0, sp: 0, cp: 0 }, equipment }));
        await scheda('gear');
    }
    const armi = () => tutti('.weapon-card').filter(c => c.querySelector('.stow-weapon-btn')).map(c => uno('.weapon-name', c).textContent!.trim());

    it('una spada impugnata: l\'avviso «in uso», meta\' di 1 mo, e sparisce dalle armi; il pugnale resta in mano', async () => {
        await apri([voce(arma('Longsword'), 'spada', 1, { wielded: { hands: 1 } }), voce(arma('Dagger'), 'pugnale', 1, { wielded: { hands: 1 } })]);
        await scheda('weapons');
        expect(armi()).toHaveLength(2);
        await scheda('gear');
        await premi('.gear-sell-toggle');
        await metti('spada');
        expect(uno('.gear-sell-line').textContent).toContain('In uso: sarà tolto dall\'equipaggiamento se venduto');
        await vendi();
        expect(mie()).toBe(50);
        await scheda('weapons');
        expect(armi()).toEqual([expect.stringContaining('Pugnale')]);
        await riapri();
        await scheda('weapons');
        expect(armi()).toEqual([expect.stringContaining('Pugnale')]);
    });

    it('uno zaino pieno: si vende solo lo zaino (meta\' di 1 ma), quello che c\'era dentro torna fuori con le sue quantita\'', async () => {
        await apri([
            voce(oggetto('Backpack'), 'zaino', 1, { isContainer: true, capacity: 4 }),
            voce(oggetto('Rope'), 'corda', 1, { containerId: 'zaino' }), voce(arma('Dagger'), 'pugnali', 3, { containerId: 'zaino' }),
        ]);
        expect(tutti('.container-section')).toHaveLength(1);
        expect([restano('Corda'), restano('Pugnale')]).toEqual([0, 0]);
        await premi('.gear-sell-toggle');
        await metti('zaino');
        expect(uno('.gear-sell-line').textContent).toContain('Gli oggetti al suo interno tornano nel tuo inventario');
        await vendi();
        const dopo = () => {
            expect(tutti('.container-section')).toHaveLength(0);
            expect([restano('Corda'), restano('Pugnale'), mie()]).toEqual([1, 3, 5]);
        };
        dopo();
        await riapri();
        await scheda('gear');
        dopo();
    });
});
