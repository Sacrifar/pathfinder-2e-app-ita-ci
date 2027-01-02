// @vitest-environment happy-dom
/**
 * Doni della sessione (copertura-test.md, §2 voce 4): il GM o un compagno manda oggetti, monete ed effetti con le funzioni vere di `gmSession.ts`,
 * la coda vera li consegna alla scheda aperta e poi li toglie dal server. Un dono arriva una volta sola, anche se la conferma fallisce.
 * Di finto c'e' solo Firestore.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../../services/firebase', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirebase);

import { getGear, getWeapons } from '../../data/pf2e-loader';
import { OUTBOX, activateSession, sendSessionCoinGifts, sendSessionEffectGift, sendSessionGift, shareSessionRoll } from '../../services/gmSession';
import { rete } from '../../services/firestoreFintoTestUtils';
import {
    CODICE, IO, apriAltra, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, preparaPagina, riapri, scheda, siede, testoPagina, tutti, uno,
} from '../../pages/schedaVeraTestUtils';
import type { EquippedItem } from '../../types/character';
import { CHARACTERS_STORAGE_KEY, upsertCharacter } from '../../utils/characterStorage';
import { catalogEntryToEquipped, treasureCatalog } from '../../utils/treasureItems';

const DONI = `gmSessions/${CODICE}/members/${IO}/gifts`;
/** spell-effects/... «The target takes a -1 status penalty to Perception checks and attack rolls» */
const BOMBA_DI_ZOLFO = 'fuQVJiPPUsvL6fi5';
const spada = () => getWeapons().find(w => w.name === 'Longsword')!;
const pugnale = () => getWeapons().find(w => w.name === 'Dagger')!;
const voce = (arma: { id: string; name: string }, extra: Partial<EquippedItem> = {}) => ({ id: arma.id, name: arma.name, bulk: 0.1, quantity: 1, ...extra }) as EquippedItem;

const inviaCome = async (uid: string, invio: () => Promise<void>) => {
    // Le regole guardano chi scrive: un compagno e' seduto al tavolo, e chi manda resta collegato fino alla risposta
    if (uid !== 'gm') siede(uid, 'Kyra');
    rete.entra(uid);
    try { await invio(); } finally { rete.entra(IO); }
    await assesta();
};
const dalGm = (invio: () => Promise<void>) => inviaCome('gm', invio);
const tornaLaRete = async () => { await act(async () => { window.dispatchEvent(new Event('online')); }); await assesta(); };

/** Righe dello zaino con questo nome */
const righe = (nome: string) => tutti('.gear-item .gear-name').filter(n => n.textContent!.includes(nome));
/** L'avviso della coda dei doni */
const avviso = () => tutti('[role="status"], [role="alert"]').filter(n => /ricevut|applicato dal GM|consegna/.test(n.textContent!)).map(n => n.textContent!).join('|');
const conta = (testo: string, parte: string) => testo.split(parte).length - 1;

beforeEach(() => { preparaPagina(); vi.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(chiudiPagina);

const apri = async (extra: Parameters<typeof guerriero>[0] = {}) => {
    const pg = guerriero({ currency: { pp: 0, gp: 5, sp: 0, cp: 0 }, ...extra });
    entraInSessione(pg);
    await apriScheda(pg);
    await scheda('gear');
};

describe('doni della sessione: consegna e avviso', () => {
    it('B2007: mostra il venditore K@ra e nasconde la vecchia email del GM', async () => {
        await apri();
        await act(async () => {
            rete.crea(`${DONI}/coin_prova`, { id: 'coin_prova', fromName: 'K@ra', copper: 600 });
            rete.crea(`${DONI}/vecchio`, { id: 'vecchio', fromName: 'old@example.test', item: voce(pugnale()) });
        });
        await assesta();
        expect(avviso()).toContain('K@ra → Valeros');
        expect(avviso()).toContain('GM → Valeros');
        expect(avviso()).not.toContain('old@example.test');
    });

    it('un lotto di Frecce dal Tesoro arriva una volta sola anche dopo la riapertura', async () => {
        await apri();
        const arrows = treasureCatalog().find(g => g.name === 'Arrows')!;
        await dalGm(() => sendSessionGift(CODICE, IO, catalogEntryToEquipped(arrows, 1)));
        expect(avviso()).toContain('Frecce ×10');
        expect(rete.raccolta(DONI)).toEqual([]);
        await riapri();
        await scheda('gear');
        expect(tutti('.quantity-value').map(e => e.textContent)).toEqual(['10']);
        expect(uno('.bulk-value').textContent).toMatch(/^L /);
    });

    it('un solo dono per cinque Zaini distinti e uno per la pila da 51', async () => {
        await apri();
        const pack = getGear().find(g => g.name === 'Backpack')!;
        for (const quantity of [5, 51]) {
            await dalGm(() => sendSessionGift(CODICE, IO, voce(pack, { quantity, isContainer: true, capacity: 4 })));
            expect(avviso()).toContain(`Zaino ×${quantity}`);
            expect(rete.raccolta(DONI)).toEqual([]);
        }
        await riapri();
        await scheda('gear');
        expect(righe('Zaino')).toHaveLength(6);
        expect(righe('Zaino').filter(row => row.textContent?.includes('×51'))).toHaveLength(1);
        expect(monete()).toBe(500);
    });

    it('un oggetto del GM entra nello zaino, non impugnato, con la sua quantita\' e l\'avviso; il server resta vuoto', async () => {
        await apri();
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale(), { quantity: 3, wielded: { hands: 1 }, instanceId: 'copia-del-gm' })));
        expect(righe('Pugnale')).toHaveLength(1);
        expect(uno('.quantity-value', righe('Pugnale')[0].closest('.gear-item')!).textContent).toBe('3');
        expect(avviso()).toContain('Oggetto ricevuto: Pugnale (GM → Valeros)');
        expect(rete.raccolta(DONI)).toEqual([]);
        // Il GM lo teneva in mano: chi lo riceve no
        await scheda('weapons');
        expect(tutti('.weapon-name').some(n => n.textContent!.includes('Pugnale'))).toBe(false);
        await riapri();
        await scheda('gear');
        expect(righe('Pugnale')).toHaveLength(1);
    });

    it('le monete di un compagno si sommano alle mie: 5 mo + 1234 mr = 1734 mr', async () => {
        await apri();
        await inviaCome('kyra', () => sendSessionCoinGifts(CODICE, 'vendita-1', 'Kyra', [{ uid: IO, copper: 1234 }]));
        expect(monete()).toBe(1734);
        // 1234 mr = 1 mp, 2 mo, 3 ma, 4 mr
        expect(avviso()).toMatch(/Monete ricevute: 1 \S+, 2 \S+, 3 \S+, 4 \S+ \(Kyra → Valeros\)/);
        expect(rete.raccolta(DONI)).toEqual([]);
        await riapri();
        await scheda('gear');
        expect(monete()).toBe(1734);
    });

    it('un effetto del GM cambia il Colpo: Bomba di Zolfo, -1 di status ai tiri per colpire', async () => {
        await apri({ equipment: [voce(spada(), { wielded: { hands: 1 }, instanceId: 'spada' })] });
        await scheda('weapons');
        const attacco = () => uno('.attack-bonus-value', conTesto('.weapon-card', "Spada d'Arme")).textContent!;
        // Forza +4, esperto +4, livello 1
        expect(attacco()).toMatch(/^\+9/);
        await dalGm(() => sendSessionEffectGift(CODICE, IO, { effectId: BOMBA_DI_ZOLFO }));
        expect(attacco()).toMatch(/^\+8/);
        expect(avviso()).toMatch(/Effetto applicato dal GM: .+ \(GM → Valeros\)/);
        expect(rete.raccolta(DONI)).toEqual([]);
        await riapri();
        expect(attacco()).toMatch(/^\+8/);
    });

    it('l\'avviso si chiude con la X e non torna', async () => {
        await apri();
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale())));
        await premi('button', conTesto('[role="status"]', 'Oggetto ricevuto'));
        expect(avviso()).toBe('');
        await tornaLaRete();
        expect(avviso()).toBe('');
        expect(righe('Pugnale')).toHaveLength(1);
    });
});

describe('doni della sessione: e\' aperto un altro personaggio', () => {
    it('Usa questa scheda conserva gli avvisi per gli 8 secondi originali', async () => {
        await apri();
        upsertCharacter(guerriero({ id: 'altro', name: 'Ezren' }), { immediate: true });
        await apriAltra('altro');
        await premi('.topbar-menu-btn');
        const cambia = conTesto('button', 'Usa questa scheda in sessione');
        vi.useFakeTimers();
        try {
            rete.crea(`${DONI}/coin_prova`, { id: 'coin_prova', copper: 600, fromName: 'GM' });
            rete.crea(`${DONI}/oggetto`, { id: 'oggetto', item: voce(pugnale()), fromName: 'GM' });
            await act(() => vi.advanceTimersByTimeAsync(0));
            const prima = avviso();
            expect(prima).toContain('Monete ricevute: 6 mo (GM → Valeros)');
            expect(prima).toContain('Oggetto ricevuto: Pugnale (GM → Valeros)');
            await act(() => vi.advanceTimersByTimeAsync(500));
            await act(async () => { cambia.click(); });
            await act(() => vi.advanceTimersByTimeAsync(7499));
            expect(rete.leggi(`gmSessions/${CODICE}/members/${IO}`)?.characterName).toBe('Ezren');
            expect(avviso()).toBe(prima);
            await act(() => vi.advanceTimersByTimeAsync(1));
            expect(avviso()).toBe('');
        } finally { vi.useRealTimers(); }
    });

    it.each(['tavolo', 'account', 'uscita'])('toglie subito gli avvisi al cambio di contesto: %s', async cambio => {
        await apri();
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale())));
        expect(avviso()).toContain('Pugnale');
        await act(async () => {
            if (cambio === 'account') rete.entra('kyra');
            activateSession(cambio === 'uscita' ? null : {
                code: cambio === 'tavolo' ? 'FFFF0000' : CODICE, uid: cambio === 'account' ? 'kyra' : IO, gm: false,
            });
        });
        expect(avviso()).toBe('');
    });

    it('oggetto e monete vanno al personaggio seduto al tavolo, quello aperto non cambia', async () => {
        const valeros = guerriero({ currency: { pp: 0, gp: 5, sp: 0, cp: 0 } });
        const ezren = guerriero({ id: 'altro', name: 'Ezren', currency: { pp: 0, gp: 7, sp: 0, cp: 0 } });
        entraInSessione(valeros);
        upsertCharacter(ezren, { immediate: true });
        await apriScheda(valeros);
        await apriAltra('altro');
        await scheda('gear');
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale())));
        await inviaCome('kyra', () => sendSessionCoinGifts(CODICE, 'vendita-5', 'Kyra', [{ uid: IO, copper: 250 }]));
        expect(avviso()).toContain('Oggetto ricevuto: Pugnale (GM → Valeros)');
        expect(avviso()).toMatch(/Monete ricevute: .+ \(Kyra → Valeros\)/);
        expect([righe('Pugnale').length, monete()]).toEqual([0, 700]);
        expect(rete.raccolta(DONI)).toEqual([]);

        await apriAltra('pg-prova');
        await scheda('gear');
        expect([righe('Pugnale').length, monete()]).toEqual([1, 750]);
        await riapri();
        await scheda('gear');
        expect([righe('Pugnale').length, monete()]).toEqual([1, 750]);
    });
});

describe('doni della sessione: la conferma al server fallisce', () => {
    it('L7 correttivo: la conferma in un’altra finestra spegne l’errore anche al dono successivo', async () => {
        await apri();
        const invia = (id: string) => inviaCome('kyra', () => sendSessionCoinGifts(CODICE, id, 'Kyra', [{ uid: IO, copper: 41 }]));
        rete.rifiuta('delete');
        await invia('vendita-1');
        expect(avviso()).toContain('Impossibile completare la consegna');
        rete.accetta();
        await act(async () => { rete.togli(`${DONI}/coin_vendita-1`); });
        await assesta();
        expect.soft(avviso()).not.toContain('Impossibile completare la consegna');
        await invia('vendita-2');
        expect(rete.raccolta(DONI)).toEqual([]);
        expect(monete()).toBe(582);
        expect(avviso()).not.toContain('Impossibile completare la consegna');
    });

    it('L7 attende fra i rifiuti fino a 60 s senza fermare il dono successivo', async () => {
        await apri();
        const timer = globalThis.setTimeout;
        const pause: { ms: number; scade: () => void }[] = [];
        vi.stubGlobal('setTimeout', (fn: () => void, ms: number, ...args: unknown[]) => {
            if (![1000, 2000, 4000, 8000, 16000, 32000, 60000].includes(ms)) return timer(fn, ms, ...args);
            pause.push({ ms, scade: fn });
            return timer(() => undefined, 0);
        });
        rete.rifiuta('delete', 'dono-1');
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale()), 'dono-1'));
        const tentativi = () => rete.tentativiDi('delete').filter(t => t.percorsi.includes(`${DONI}/dono-1`)).length;
        expect(tentativi()).toBe(1);
        await dalGm(() => sendSessionGift(CODICE, IO, voce(spada()), 'dono-2'));
        expect(rete.raccolta(DONI).map(d => d.id)).toEqual(['dono-1']);
        expect(righe('Spada')).toHaveLength(1);
        for (const [i, ms] of [1000, 2000, 4000, 8000, 16000, 32000, 60000, 60000].entries()) {
            expect(tentativi()).toBe(i + 1);
            const pausa = [...pause].reverse().find(p => p.ms === ms);
            expect(pausa).toBeDefined();
            if (i === 7) rete.accetta();
            await act(async () => { pausa!.scade(); });
            await assesta();
        }
        expect(rete.raccolta(DONI)).toEqual([]);
        expect(righe('Pugnale')).toHaveLength(1);
        expect(testoPagina()).not.toContain('Impossibile completare la consegna');
    });

    it('due doni in coda e la prima conferma rifiutata: ognuno arriva una volta sola, l\'errore si vede e poi sparisce', async () => {
        const pg = guerriero({ currency: { pp: 0, gp: 5, sp: 0, cp: 0 } });
        entraInSessione(pg);
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale()), 'dono-1'));
        await inviaCome('kyra', () => sendSessionCoinGifts(CODICE, 'vendita-2', 'Kyra', [{ uid: IO, copper: 250 }]));
        rete.rifiuta('delete', 'dono-1');
        await apriScheda(pg);
        await scheda('gear');
        expect(righe('Pugnale')).toHaveLength(1);
        expect(monete()).toBe(750);
        expect(uno('[role="alert"]').textContent).toContain('Impossibile completare la consegna');
        // Quello rifiutato aspetta ancora sul server, l'altro no
        expect(rete.raccolta(DONI).map(d => d.id)).toEqual(['dono-1']);

        rete.accetta();
        await tornaLaRete();
        expect(rete.raccolta(DONI)).toEqual([]);
        expect(righe('Pugnale')).toHaveLength(1);
        expect(monete()).toBe(750);
        expect(testoPagina()).not.toContain('Impossibile completare la consegna');
        // Un avviso per dono: il secondo tentativo non ne aggiunge
        expect(conta(avviso(), 'Oggetto ricevuto')).toBe(1);
        expect(conta(avviso(), 'Monete ricevute')).toBe(1);
    });

    it.each([
        ['oggetto', () => sendSessionGift(CODICE, IO, voce(pugnale()))],
        ['monete', () => sendSessionCoinGifts(CODICE, 'vendita-3', 'Kyra', [{ uid: IO, copper: 250 }])],
        ['effetto', () => sendSessionEffectGift(CODICE, IO, { effectId: BOMBA_DI_ZOLFO })],
    ])('%s: conferma rifiutata prima e dopo una ricarica, il dono resta uno', async (tipo, invio) => {
        await apri();
        rete.rifiuta('delete');
        // Oggetti ed effetti li manda solo il GM
        await inviaCome(tipo === 'monete' ? 'kyra' : 'gm', invio);
        const prima = rete.tentativiDi('delete').length;
        expect(prima).toBeGreaterThan(0);
        expect(uno('[role="alert"]').textContent).toContain('Impossibile completare la consegna');
        await riapri();
        await scheda('gear');
        expect(rete.tentativiDi('delete').length).toBeGreaterThan(prima);
        expect(rete.raccolta(DONI)).toHaveLength(1);
        rete.accetta();
        await tornaLaRete();
        expect(rete.raccolta(DONI)).toEqual([]);
        expect(righe('Pugnale')).toHaveLength(tipo === 'oggetto' ? 1 : 0);
        expect(monete()).toBe(tipo === 'monete' ? 750 : 500);
        const pg = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY)!)[0];
        expect((pg.activeEffects ?? []).filter((e: { effectId: string }) => e.effectId === BOMBA_DI_ZOLFO)).toHaveLength(tipo === 'effetto' ? 1 : 0);
    });

    it('il GM rimanda lo stesso dono (stesso id) dopo una risposta persa: non si riceve due volte', async () => {
        await apri();
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale()), 'tesoro-1'));
        await dalGm(() => sendSessionGift(CODICE, IO, voce(pugnale()), 'tesoro-1'));
        expect(righe('Pugnale')).toHaveLength(1);
        expect(conta(avviso(), 'Oggetto ricevuto')).toBe(1);
        expect(rete.raccolta(DONI)).toEqual([]);
    });
});

describe('la coda dei tiri dopo una ricarica', () => {
    it('un tiro senza risposta parte di nuovo e la coda si svuota: il registro ne ha uno solo', async () => {
        const inviati = () => rete.tentativi.filter(t => t.percorsi.includes(`gmSessions/${CODICE}/rolls/tiro-1`)).length;
        const inCoda = () => (JSON.parse(localStorage.getItem(OUTBOX) ?? '[]') as unknown[]).length;
        await apri();
        rete.guasta('set', 'scrive-e-tace');
        await act(async () => { shareSessionRoll({ id: 'tiro-1', formula: '1d20+9', label: 'Atletica', total: 19, modifier: 9, rolls: [{ count: 1, sides: 20, results: [10], total: 10 }], isCritSuccess: false, isCritFailure: false, timestamp: Date.now() }); });
        await assesta();
        expect([inviati(), inCoda()]).toEqual([1, 1]);
        await riapri();
        expect([inviati(), inCoda()]).toEqual([2, 0]);
        expect(rete.raccolta(`gmSessions/${CODICE}/rolls`).map(t => t.id)).toEqual(['tiro-1']);
        expect(rete.leggi(`gmSessions/${CODICE}/rolls/tiro-1`)?.total).toBe(19);
    });
});

describe('doni della sessione: la scheda non riesce a salvare', () => {
    it('con l\'archivio pieno il dono resta sul server; liberato lo spazio arriva una volta sola, con l\'avviso', async () => {
        await apri();
        const vero = localStorage.setItem.bind(localStorage);
        const pieno = vi.spyOn(localStorage, 'setItem').mockImplementation((chiave, valore) => {
            if (chiave === CHARACTERS_STORAGE_KEY) throw new DOMException('pieno', 'QuotaExceededError');
            vero(chiave, valore);
        });
        await inviaCome('kyra', () => sendSessionCoinGifts(CODICE, 'vendita-4', 'Kyra', [{ uid: IO, copper: 250 }]));
        expect(rete.raccolta(DONI)).toHaveLength(1);
        expect(rete.tentativiDi('delete')).toHaveLength(0);
        expect(uno('[role="alert"]').textContent).toContain('Impossibile completare la consegna');
        pieno.mockRestore();
        await tornaLaRete();
        expect(monete()).toBe(750);
        expect(rete.raccolta(DONI)).toEqual([]);
        expect(conta(avviso(), 'Monete ricevute')).toBe(1);
        await riapri();
        await scheda('gear');
        expect(monete()).toBe(750);
    });
});
