// @vitest-environment happy-dom
/**
 * Vendita divisa e rete che va e viene, dalla scheda Equipaggiamento vera. Nessun invio deve partire da solo al ritorno della rete.
 * Regola delle monete: quello che ricevono i compagni piu' quello che resta a me fa sempre il
 * ricavo intero. Prezzi come in `GearSellSection.divisa.dom.test.tsx`: 2 spade e 1 corda = 125 mr = 41 + 41 + 43.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../../services/firebase', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirebase);

import { getGear, getWeapons } from '../../data/pf2e-loader';
import { rete } from '../../services/firestoreFintoTestUtils';
import { activateSession } from '../../services/gmSession';
import { ACTIVE_SESSION_KEY, activeSessionSlot } from '../../utils/sessionMemberStorage';
import {
    CODICE, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, preparaPagina, pulsante, riapri, scheda, scrivi,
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
async function preparaBottino(altro: EquippedItem[] = []) {
    const pg = guerriero({ currency: { pp: 1, gp: 0, sp: 0, cp: 0 }, equipment: [voce(arma('Longsword'), 'spade', 4), voce(oggetto('Rope'), 'corda'), ...altro] });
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

describe('vendita divisa senza rete', () => {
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

    it('dopo 20 s e cambio pannello un tentativo ancora in volo impedisce entrambe le uscite anche se il secondo fallisce', async () => {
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
