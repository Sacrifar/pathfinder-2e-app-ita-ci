// @vitest-environment happy-dom
/**
 * Vendita divisa con la sessione (copertura-test.md, §2 voce 14): dalla scheda Equipaggiamento vera, quantita' parziali, cassa comune, invio
 * che fallisce e poi riesce. Regola delle monete: quello che ricevono i compagni piu' quello che resta a me fa sempre il ricavo intero.
 * Prezzi (Player Core, «Price»: un oggetto si vende a meta' del Prezzo): spada lunga 1 mo, pugnale 2 ma, corda 5 ma, 10 frecce 1 ma.
 * Di finto c'e' solo Firestore.
 */
import { act } from 'react';
import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// characterStorage ascolta «un'altra scheda ha scritto» dalla prima pagina che lo usa, ma con isolate:false resta in cache mentre happy-dom da'
// una pagina nuova a ogni file: l'evento non arriverebbe piu'. Prima degli import se ne scarta la copia, con chi la importa (come testSetup.ts).
vi.hoisted(() => {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: { moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void } } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/src/utils/characterStorage.ts')));
});
vi.mock('firebase/firestore', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../../services/firebase', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirebase);

import { getGear, getWeapons } from '../../data/pf2e-loader';
import { rete } from '../../services/firestoreFintoTestUtils';
import { activateSession, deleteSessionGift, sendSessionCoinGiftsWithIds } from '../../services/gmSession';
import { loadCharactersFromCloud, saveCharacterToCloud } from '../../services/firebaseSync';
import { CHARACTERS_STORAGE_KEY, upsertCharacter } from '../../utils/characterStorage';
import { applyGiftToCharacter } from '../../utils/sessionGift';
import { provaSequenze } from '../../utils/__fixtures__/sequenzeCasuali';
import {
    CODICE, apriAltra, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, preparaPagina, pulsante, riapri, scheda, scrivi,
    IO, salvato, siede, tutti, uno,
} from '../../pages/schedaVeraTestUtils';
import type { EquippedItem } from '../../types/character';

const doni = (uid: string) => rete.raccolta(`gmSessions/${CODICE}/members/${uid}/gifts`).map(d => ({ id: d.id, copper: d.dati.copper as number, da: d.dati.fromName }));
const arma = (nome: string) => getWeapons().find(w => w.name === nome)!;
const oggetto = (nome: string) => getGear().find(g => g.name === nome)!;
const voce = (o: { id: string; name: string }, instanceId: string, quantity = 1) => ({ id: o.id, name: o.name, bulk: 1, quantity, instanceId }) as EquippedItem;

beforeEach(() => { preparaPagina(); vi.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(chiudiPagina);

const vendita = () => uno('.gear-sell-section');
/** Apre la scheda Equipaggiamento con 1 mp in tasca e la sezione Vendita aperta; `compagni` sono gia' seduti al tavolo. */
async function apri(equipment: EquippedItem[], compagni: [string, string][] = []) {
    const pg = guerriero({ currency: { pp: 1, gp: 0, sp: 0, cp: 0 }, equipment });
    if (compagni.length > 0) { entraInSessione(pg); compagni.forEach(([uid, nome]) => siede(uid, nome)); }
    await apriScheda(pg);
    await scheda('gear');
    await premi('.gear-sell-toggle');
}
async function metti(instanceId: string) {
    await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), instanceId);
    await premi('.gear-sell-add button');
}
const cassaComune = async () => { await premi(uno('input', conTesto('.gear-sell-radio', 'Cassa comune'))); };
const vendi = () => premi(pulsante('Vendi', vendita()));
const messaggio = () => uno('.gear-sell-message').textContent!;
/** Quanti ne restano nello zaino (0 = la riga non c'e') */
const restano = (nome: string) => {
    const riga = tutti('.gear-item:not(.gear-sell-line)').find(r => r.querySelector('.gear-name')?.textContent!.includes(nome));
    return riga ? Number(riga.querySelector('.quantity-value')?.textContent ?? 1) : 0;
};

describe('vendita da soli', () => {
    it('il fuoco passa al prezzo anche se si può aggiungere un altro oggetto', async () => {
        await apri([voce(arma('Dagger'), 'pugnale'), voce(arma('Longsword'), 'spada')]);
        await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), 'pugnale');
        const add = uno('.gear-sell-add button');
        add.focus();
        await premi(add);
        expect(tutti('.gear-sell-add button')).toHaveLength(1);
        expect(document.activeElement === uno('.gear-sell-line select')).toBe(true);
    });

    it('aggiunto l’unico oggetto vendibile, il fuoco passa al prezzo della nuova riga', async () => {
        await apri([voce(arma('Dagger'), 'pugnale')]);
        await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), 'pugnale');
        const aggiungi = uno('.gear-sell-add button');
        aggiungi.focus();
        await premi(aggiungi);
        expect(tutti('.gear-sell-add button')).toHaveLength(0);
        expect(document.activeElement === uno('.gear-sell-line select')).toBe(true);
    });

    it('3 pugnali su 5: ne restano 2 e arrivano 3 ma (meta\' di 2 ma l\'uno), anche dopo la ricarica', async () => {
        await apri([voce(arma('Dagger'), 'pugnali', 5)]);
        await metti('pugnali');
        await premi('.gear-sell-line .plus');
        await premi('.gear-sell-line .plus');
        await premi('.gear-sell-line .plus');
        await premi('.gear-sell-line .minus');
        expect(uno('.gear-sell-line .quantity-value').textContent).toBe('3/5');
        await vendi();
        expect(restano('Pugnale')).toBe(2);
        expect(monete()).toBe(1030);
        expect(messaggio()).toContain('Venduti 3 oggetti');
        await riapri();
        await scheda('gear');
        expect(restano('Pugnale')).toBe(2);
        expect(monete()).toBe(1030);
    });

    it('«Tutti» toglie la voce; «Prezzo pieno» paga il doppio della meta\'', async () => {
        await apri([voce(arma('Dagger'), 'pugnali', 5), voce(arma('Longsword'), 'spada')]);
        await metti('pugnali');
        await premi('.gear-sell-all');
        await metti('spada');
        await scrivi(uno<HTMLSelectElement>('.gear-sell-line-controls select', conTesto('.gear-sell-line', 'Spada')), 'full');
        await vendi();
        // 5 pugnali a 1 ma = 50 mr, la spada a Prezzo pieno = 100 mr
        expect(monete()).toBe(1150);
        expect(restano('Pugnale')).toBe(0);
        expect(restano('Spada')).toBe(0);
    });

    it('«Svuota» non tocca ne\' lo zaino ne\' le monete', async () => {
        await apri([voce(arma('Dagger'), 'pugnali', 5)]);
        await metti('pugnali');
        await premi(pulsante('Svuota', vendita()));
        expect(tutti('.gear-sell-line')).toHaveLength(0);
        expect(restano('Pugnale')).toBe(5);
        expect(monete()).toBe(1000);
    });
});

const COMPAGNI: [string, string][] = [['kyra', 'Kyra'], ['merisiel', 'Merisiel']];
/** 2 spade (1 mo) e 1 corda (2 ma e 5 mr) = 125 mr: in tre fa 41 a testa e 43 a me */
const BOTTINO = () => [voce(arma('Longsword'), 'spade', 4), voce(oggetto('Rope'), 'corda')];
async function preparaBottino() {
    await apri(BOTTINO(), COMPAGNI);
    await metti('spade');
    await premi('.gear-sell-line .plus');
    await metti('corda');
    await cassaComune();
}
const vendutoUnaVolta = () => {
    expect(restano('Spada')).toBe(2);
    expect(restano('Corda')).toBe(0);
    expect(monete()).toBe(1043);
};
const nonVenduto = () => {
    expect(restano('Spada')).toBe(4);
    expect(restano('Corda')).toBe(1);
    expect(monete()).toBe(1000);
};

describe('cassa comune', () => {
    for (const annulla of [false, true]) it(`51 Zaini in cassa comune, annullamento ${annulla}`, async () => {
        await apri([voce(oggetto('Backpack'), 'zaini', 51)], COMPAGNI);
        await metti('zaini');
        await premi('.gear-sell-all');
        expect(uno('.gear-sell-line .quantity-value').textContent).toBe('51/51');
        await cassaComune();
        if (annulla) rete.guasta('transazione', 'senza-rete');
        await vendi();
        if (annulla) {
            await act(async () => { activateSession(null); });
            vi.spyOn(window, 'confirm').mockReturnValue(true);
            await premi(pulsante('Non è arrivata: annulla', vendita()));
        }
        await riapri();
        await scheda('gear');
        expect(salvato().pendingSale).toBeUndefined();
        expect(salvato().equipment.map(e => e.quantity)).toEqual(annulla ? [51] : []);
        expect(monete()).toBe(annulla ? 1000 : 1085);
        expect([...doni('kyra'), ...doni('merisiel')].map(d => d.copper)).toEqual(annulla ? [] : [85, 85]);
    });

    it('125 mr in tre: 41 a ciascun compagno, 43 a me, 125 in tutto', async () => {
        await preparaBottino();
        expect(uno('.gear-sell-preview').textContent).toMatch(/\(2\): 4 \S+, 1 \S+ · Tu: 4 \S+, 3 \S+/);
        await vendi();
        vendutoUnaVolta();
        const [a, b] = [doni('kyra'), doni('merisiel')];
        expect(a).toEqual([{ id: a[0].id, copper: 41, da: 'Valeros' }]);
        expect(b).toEqual([{ id: a[0].id, copper: 41, da: 'Valeros' }]);
        expect(a[0].copper + b[0].copper + (monete() - 1000)).toBe(125);
        expect(messaggio()).toContain('Venduti 3 oggetti');
        await riapri();
        await scheda('gear');
        vendutoUnaVolta();
    });

    it('un compagno tolto dalla spunta non riceve nulla: 125 in due fa 62 e 63', async () => {
        await preparaBottino();
        await premi(uno('input', conTesto('.gear-sell-recipient', 'Merisiel')));
        await vendi();
        expect(doni('kyra').map(d => d.copper)).toEqual([62]);
        expect(doni('merisiel')).toEqual([]);
        expect(monete()).toBe(1063);
    });

    it('un compagno scollegato non compare fra chi divide', async () => {
        await apri(BOTTINO(), COMPAGNI);
        await act(async () => { rete.scrivi(`gmSessions/${CODICE}/members/merisiel`, { uid: 'merisiel', rollerName: 'M', characterId: 'm', characterName: 'Merisiel', connected: false }); });
        await metti('spade');
        await cassaComune();
        expect(tutti('.gear-sell-recipient').map(r => r.textContent!.trim())).toEqual(['Kyra']);
    });

    it('troppo poco da dividere (1 mr in tre): tutto a me e nessun invio', async () => {
        await apri([voce(oggetto('Rope'), 'corda'), voce(arma('Dagger'), 'pugnali'), { ...voce(oggetto('Arrows'), 'frecce', 10) }], COMPAGNI);
        await metti('frecce');
        await premi('.gear-sell-line .plus');
        await cassaComune();
        expect(uno('.gear-sell-preview').textContent).toBe('Troppo poco da dividere: tutto resta a te.');
        await vendi();
        expect(rete.tentativiDi('commit')).toHaveLength(0);
        expect(rete.tentativiDi('transazione')).toHaveLength(0);
        expect(monete()).toBe(1001);
        expect(restano('Frecc')).toBe(8);
    });
});

describe('cassa comune: l\'invio fallisce e poi riesce', () => {
    it('server non disponibile: esito ignoto, al secondo colpo una vendita sola con lo stesso identificativo', async () => {
        await preparaBottino();
        rete.guasta('transazione', 'senza-rete');
        await vendi();
        expect(uno('.gear-sell-message[role="alert"]').textContent).toContain('Vendita in sospeso');
        expect(vendita().textContent).not.toContain('Non è stato venduto né pagato nulla');
        nonVenduto();
        expect([...doni('kyra'), ...doni('merisiel')]).toEqual([]);

        await vendi();
        vendutoUnaVolta();
        const [primo, secondo] = rete.tentativiDi('transazione');
        expect(secondo.percorsi).toEqual(primo.percorsi);
        expect(doni('kyra').map(d => d.copper)).toEqual([41]);
        expect(doni('merisiel').map(d => d.copper)).toEqual([41]);
    });

    it('fallito a meta\' (monete arrivate, conferma persa): il secondo invio non paga di nuovo i compagni', async () => {
        await preparaBottino();
        rete.guasta('transazione', 'scrive-e-tace');
        await vendi();
        nonVenduto();
        expect(doni('kyra').map(d => d.copper)).toEqual([41]);

        await vendi();
        vendutoUnaVolta();
        // Lo stesso documento, non un secondo dono: chi l'ha gia' preso lo riconosce dall'identificativo
        expect(rete.tentativiDi('transazione')[1].percorsi).toEqual(rete.tentativiDi('transazione')[0].percorsi);
        expect(doni('kyra').map(d => d.copper)).toEqual([41]);
        expect(doni('merisiel').map(d => d.copper)).toEqual([41]);
    });

    it('mentre l\'invio e\' in corso un secondo clic su «Vendi» non fa niente', async () => {
        await preparaBottino();
        rete.guasta('transazione', 'appeso');
        await vendi();
        const bottone = uno<HTMLButtonElement>('.gear-sell-buttons .btn-primary');
        expect(bottone.disabled).toBe(true);
        await act(async () => { bottone.click(); });
        nonVenduto();
        await act(async () => { rete.sblocca(); });
        await assesta();
        expect(rete.tentativiDi('transazione')).toHaveLength(1);
        vendutoUnaVolta();
    });

    it('una vendita nuova dopo quella riuscita ha un identificativo suo: i compagni ricevono anche la seconda', async () => {
        await preparaBottino();
        await vendi();
        await metti('spade');
        await vendi();
        // 50 mr in tre: 16 a testa, 18 a me
        expect(doni('kyra').map(d => d.copper)).toEqual([41, 16]);
        expect(new Set(doni('kyra').map(d => d.id)).size).toBe(2);
        expect(restano('Spada')).toBe(1);
        expect(monete()).toBe(1061);
    });
});

const riprova = () => premi(pulsante('Riprova', vendita()));
const soloIo = () => premi(uno('input', conTesto('.gear-sell-radio', 'Solo io')));
const sblocca = async () => { await act(async () => { rete.sblocca(); }); await assesta(); };
const invia = async (esito: 'appeso' | 'scrive-e-tace' | 'negato' | 'senza-rete' ='scrive-e-tace') => {
    rete.guasta('transazione', esito);
    await vendi();
    nonVenduto();
};
const torna = async (ricarica: boolean) => {
    if (ricarica) await riapri();
    else await scheda('weapons');
    await scheda('gear');
    await premi('.gear-sell-toggle');
};
const verifica = (inizio = 1000, spade = 2) => {
    const pagate = [...doni('kyra'), ...doni('merisiel')];
    expect(monete() - inizio + pagate.reduce((s, d) => s + d.copper, 0)).toBe(125);
    expect(pagate.map(d => d.copper)).toEqual([41, 41]);
    expect(monete()).toBe(inizio + 43);
    expect(restano('Spada')).toBe(spade);
    expect(restano('Corda')).toBe(0);
    expect(salvato().pendingSale).toBeUndefined();
    const tentativi = rete.tentativiDi('transazione').filter(t => t.percorsi.length === 2);
    for (const t of tentativi) expect(t.percorsi).toEqual(tentativi[0].percorsi);
};

describe('vendita in sospeso', () => {
    it('conferma dopo una copia più recente dal cloud senza vendita: conserva le altre modifiche e chiude i 125 mr', async () => {
        await preparaBottino();
        const prima = salvato();
        const copia = { ...prima, updatedAt: new Date(Date.now() + 60000).toISOString(), currency: { ...prima.currency, gp: 5 }, receivedSessionGiftIds: ['coin_regalo-1'] };
        rete.scrivi(`users/${IO}/characters/${prima.id}`, JSON.parse(JSON.stringify(copia)));
        // Scaricata prima dell'invio (durante, l'SDK non legge) e applicata mentre il server non ha ancora risposto
        const [scaricato] = (await loadCharactersFromCloud()).alive;
        await invia('appeso');
        upsertCharacter(scaricato, { fromCloud: true, immediate: true });
        await act(async () => { window.dispatchEvent(new Event('pf2e-characters-synced')); });
        await assesta();
        expect(monete()).toBe(1500);
        expect(salvato().pendingSale).toBeUndefined();
        await sblocca();
        verifica(1500);
        expect(messaggio()).toContain('Venduti 3 oggetti');
        expect(salvato().receivedSessionGiftIds).toEqual(['coin_regalo-1', doni('kyra')[0].id]);
        await torna(true);
        verifica(1500);
    });

    it('«Riprova» mentre il primo invio aspetta: parte solo dopo la risposta al primo, e due conferme lasciano una ricevuta sola', async () => {
        await preparaBottino();
        await invia('appeso');
        await torna(false);
        await riprova();
        nonVenduto();
        expect(rete.tentativiDi('transazione')).toHaveLength(1);
        await sblocca();
        verifica();
        expect(rete.tentativiDi('transazione')).toHaveLength(2);
        expect(salvato().receivedSessionGiftIds).toEqual([doni('kyra')[0].id]);
    });

    it.each([[true, true], [false, true], [true, false], [false, false]])('conferma tardiva dopo la chiusura in un’altra scheda (conclusa: %s, evento già arrivato: %s): rispetta la ricevuta', async (conclusa, evento) => {
        await preparaBottino();
        await invia('appeso');
        const pg = salvato();
        const id = `coin_${pg.pendingSale!.saleId}`;
        const altra = { ...pg, pendingSale: undefined, receivedSessionGiftIds: [id], updatedAt: new Date(Date.now() + 1000).toISOString(),
            ...(conclusa ? { currency: { ...pg.currency, sp: 4, cp: 3 }, equipment: [voce(arma('Longsword'), 'spade', 2)] } : {}) };
        localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([altra]));
        const notifica = async () => {
            await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: CHARACTERS_STORAGE_KEY })); });
            await assesta();
        };
        if (evento) await notifica();
        const chiusa = salvato();
        const archivio = localStorage.getItem(CHARACTERS_STORAGE_KEY);
        await sblocca();
        expect(localStorage.getItem(CHARACTERS_STORAGE_KEY) === archivio).toBe(true);
        expect(salvato()).toBe(chiusa);
        if (!evento) await notifica();
        expect(salvato().receivedSessionGiftIds).toEqual([id]);
        if (conclusa) verifica();
        else nonVenduto();
        expect(vendita().textContent).not.toContain('Venduti 3 oggetti');
    });

    it.each(['Solo io', 'spunta', 'scollegamento', 'pannello', 'ricarica'])('conferma persa e %s: Vendi chiude solo i 125 mr originali', async cambio => {
        await preparaBottino();
        await invia();
        if (cambio === 'Solo io') await soloIo();
        else if (cambio === 'spunta') await premi(uno('input', conTesto('.gear-sell-recipient', 'Merisiel')));
        else if (cambio === 'scollegamento') await act(async () => { rete.scrivi(`gmSessions/${CODICE}/members/merisiel`, { uid: 'merisiel', connected: false }); });
        else {
            await torna(cambio === 'ricarica');
            await metti('spade');
            await premi('.gear-sell-line .plus');
            await metti('corda');
            await cassaComune();
        }
        await vendi();
        verifica();
        expect(tutti('.gear-sell-line')).toHaveLength(0);
    });

    it('salva la vendita in sospeso prima di spedire; il salvataggio nel cloud aspetta la risposta all\'invio e poi arriva', async () => {
        await preparaBottino();
        const nelCloud = () => rete.leggi(`users/${IO}/characters/pg-prova`);
        await invia('appeso');
        const prima = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY)!)[0].pendingSale;
        expect(prima).toMatchObject({ code: CODICE, sellerCp: 43, totalCp: 125 });
        // Una transazione senza risposta ferma ogni altra richiesta a Firestore della stessa pagina: e' l'SDK, non l'app
        const salvataggio = saveCharacterToCloud(salvato());
        await assesta();
        expect(nelCloud()).toBeUndefined();
        await sblocca();
        await salvataggio;
        expect(nelCloud()).toHaveProperty('pendingSale', prima);
        verifica();
    });

    it.each(['prima', 'dopo'])('ricarica con l\'invio in viaggio: arriva al server %s di «Riprova», e la vendita si conclude una volta sola', async quando => {
        await preparaBottino();
        await invia('appeso');
        try {
            const prima = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY)!)[0].pendingSale;
            expect(prima).toMatchObject({ code: CODICE, sellerCp: 43, totalCp: 125 });
            await premi('.topbar-right .level-btn:last-of-type');
            expect(salvato().level).toBe(2);
            expect(salvato().pendingSale).toEqual(prima);
            await premi('.topbar-right .level-btn:first-of-type');
            expect(salvato().level).toBe(1);
            expect(salvato().pendingSale).toEqual(prima);
            await torna(true);
            if (quando === 'prima') {
                // I compagni sono pagati, ma alla pagina nuova non lo dice nessuno
                await sblocca();
                expect([...doni('kyra'), ...doni('merisiel')].map(d => d.copper)).toEqual([41, 41]);
                expect([monete(), restano('Spada'), restano('Corda')]).toEqual([1000, 4, 1]);
                expect(salvato().pendingSale).toEqual(prima);
            }
            const riepilogo = uno('.gear-sell-message').textContent!;
            for (const parte of ['Spada', '×2', 'Corda', '×1', 'Kyra', 'Merisiel', '4 ma, 1 mr', '4 ma, 3 mr', '1 mo, 2 ma, 5 mr']) expect(riepilogo).toContain(parte);
            await riprova();
            verifica();
        } finally { await sblocca(); }
        verifica();
        await riapri();
        await scheda('gear');
        verifica();
    });

    it('doppia conferma persa, Kyra ha già ritirato la prima quota e il carrello è cambiato', async () => {
        await apri([...BOTTINO(), voce(arma('Dagger'), 'pugnale')], COMPAGNI);
        await metti('spade');
        await premi('.gear-sell-line .plus');
        await metti('corda');
        await cassaComune();
        await invia();
        const ritira = (pg: ReturnType<typeof guerriero>) => {
            const [d] = doni('kyra');
            return applyGiftToCharacter(pg, { id: d.id, copper: d.copper, fromName: 'Valeros' }, '', new Date().toISOString());
        };
        const kyra = ritira(guerriero({ id: 'kyra' }));
        // Il suo dono lo toglie lei: le regole non lo lasciano fare ad altri
        rete.entra('kyra');
        try { await deleteSessionGift(CODICE, 'kyra', doni('kyra')[0].id); } finally { rete.entra(IO); }
        await assesta();
        await metti('pugnale');
        await invia();
        await riprova();
        verifica();
        expect(ritira(kyra).currency).toEqual({ pp: 0, gp: 0, sp: 4, cp: 1 });
        expect(tutti('.gear-sell-line').map(r => r.querySelector('.gear-name')?.textContent)).toEqual(['Pugnale']);
    });

    it('pannello smontato: un dono di 5 mo mandato durante l\'invio arriva in Armi con la conferma e resta anche dopo la ricarica', async () => {
        await preparaBottino();
        await invia('appeso');
        await scheda('weapons');
        rete.entra('gm');
        const dono = sendSessionCoinGiftsWithIds(CODICE, 'GM', [{ uid: IO, copper: 500, saleId: 'regalo-1' }]);
        rete.entra(IO);
        await act(async () => { await dono; });
        await assesta();
        // Finche' il server non risponde alla transazione, l'SDK non consegna nemmeno i doni degli altri
        expect(salvato().currency.gp).toBe(0);
        await sblocca();
        expect(salvato().currency).toEqual({ pp: 1, gp: 5, sp: 4, cp: 3 });
        await scheda('gear');
        verifica(1500);
        await riapri();
        await scheda('gear');
        verifica(1500);
    });

    it('con un altro personaggio aperto conclude sul venditore e lascia intatto il nuovo', async () => {
        await preparaBottino();
        await invia('appeso');
        await torna(false);
        await premi('.plus', conTesto('.gear-item:not(.gear-sell-line)', 'Spada'));
        upsertCharacter(guerriero({ id: 'altro', name: 'Ezren' }), { immediate: true });
        await apriAltra('altro');
        await sblocca();
        await scheda('gear');
        expect(monete()).toBe(0);
        expect(restano('Spada')).toBe(0);
        await apriAltra('pg-prova');
        await scheda('gear');
        verifica(1000, 3);
    });

    it('corda sparita e ultima spada rimasta: ritira il residuo senza ridurre la quota', async () => {
        await preparaBottino();
        await invia();
        for (const nome of ['Corda', 'Spada', 'Spada', 'Spada']) await premi('.minus', conTesto('.gear-item:not(.gear-sell-line)', nome));
        expect(restano('Spada')).toBe(1);
        await riprova();
        verifica(1000, 0);
    });

    it('accesso negato al primo invio libera la vendita, anche per Solo io', async () => {
        await preparaBottino();
        const scritture = vi.spyOn(localStorage, 'setItem');
        await invia('negato');
        expect(scritture.mock.calls.some(([key, json]) => key === CHARACTERS_STORAGE_KEY && JSON.parse(json)[0].pendingSale)).toBe(true);
        expect(messaggio()).toContain('Non è stato venduto né pagato nulla');
        expect(salvato().pendingSale).toBeUndefined();
        await soloIo();
        await vendi();
        expect(monete()).toBe(1125);
        expect([...doni('kyra'), ...doni('merisiel')]).toEqual([]);
        expect(restano('Spada')).toBe(2);
        expect(restano('Corda')).toBe(0);
        expect(rete.tentativiDi('transazione')).toHaveLength(1);
    });

    it('senza spazio per salvare non spedisce, poi riparte senza perdita', async () => {
        await preparaBottino();
        const set = localStorage.setItem.bind(localStorage);
        const blocco = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
            if (key === CHARACTERS_STORAGE_KEY) throw new DOMException('full', 'QuotaExceededError');
            set(key, value);
        });
        await vendi();
        blocco.mockRestore();
        expect(rete.tentativiDi('commit')).toHaveLength(0);
        expect(rete.tentativiDi('transazione')).toHaveLength(0);
        nonVenduto();
        await vendi();
        verifica();
    });

    it('riapre il pannello durante l’invio: la conclusione toglie dal nuovo carrello le voci già vendute', async () => {
        await preparaBottino();
        await invia('appeso');
        await torna(false);
        await metti('spade');
        await sblocca();
        verifica();
        expect(tutti('.gear-sell-line')).toHaveLength(0);
    });

    it('rifiuto certo dopo esito ignoto: confermare «È arrivata» conclude senza inviare', async () => {
        await preparaBottino();
        await invia();
        await invia('negato');
        expect(vendita().textContent).not.toContain('Non è stato venduto né pagato nulla');
        const conferma = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
        const concludi = () => premi(pulsante('È arrivata: concludi', vendita()));
        await concludi();
        nonVenduto();
        expect(conferma).toHaveBeenCalledWith(expect.stringContaining('4 ma, 3 mr'));
        await concludi();
        verifica();
        expect(salvato().receivedSessionGiftIds).toEqual([doni('kyra')[0].id]);
        expect(rete.tentativiDi('transazione')).toHaveLength(2);
    });

    it('sessione sparita: confermare «Non è arrivata» lascia tutto com’era e sblocca Solo io', async () => {
        await preparaBottino();
        await invia('senza-rete');
        const ricevuta = `coin_${salvato().pendingSale!.saleId}`;
        await act(async () => { activateSession(null); });
        const conferma = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
        const annulla = () => premi(pulsante('Non è arrivata: annulla', vendita()));
        await annulla();
        expect(conferma).toHaveBeenCalledWith(expect.stringContaining('oggetti'));
        await annulla();
        nonVenduto();
        expect(salvato().receivedSessionGiftIds).toEqual([ricevuta]);
        expect(salvato().pendingSale).toBeUndefined();
        await vendi();
        expect(monete()).toBe(1125);
        expect(restano('Spada')).toBe(2);
        expect(restano('Corda')).toBe(0);
        expect([...doni('kyra'), ...doni('merisiel')]).toEqual([]);
        expect(rete.tentativiDi('transazione')).toHaveLength(1);
    });

    it('sequenze casuali di nuove perdite, cambi di pannello, ricariche e modifiche alla vendita', async () => {
        await provaSequenze(fc.array(fc.constantFrom('perdita', 'ricarica', 'pannello', 'solo'), { minLength: 2, maxLength: 5 }),
            { seme: 125, casi: 4 }, async (gesti, diario) => {
                await chiudiPagina();
                preparaPagina();
                await preparaBottino();
                await invia();
                for (const gesto of gesti) {
                    diario.push(gesto);
                    if (gesto === 'perdita') { rete.guasta('transazione', 'scrive-e-tace'); await riprova(); }
                    else if (gesto === 'solo') {
                        if (!tutti('.gear-sell-line').length) await metti('spade');
                        await soloIo();
                    } else await torna(gesto === 'ricarica');
                    nonVenduto();
                }
                await riprova();
                verifica();
            });
    }, 60000);
});
