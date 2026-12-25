// @vitest-environment happy-dom
/**
 * Accesso, uscita e sincronizzazione nell'app intera: si premono i pulsanti veri e si guarda che cosa vede chi gioca, che cosa resta in questo
 * browser e che cosa arriva nel cloud di quale account. Di finto c'e' solo la rete (`services/firestoreFintoTestUtils.ts`).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apriApp, assesta, chiudiPagina, preparaPagina, premi, pulsante, riapri, testoPagina, tutti, uno } from '../pages/schedaVeraTestUtils';
import { writeAuthHint } from '../services/authHint';
import { rete } from '../services/firestoreFintoTestUtils';
import { CHARACTERS_STORAGE_KEY, getPendingSaves, loadCharacters, upsertCharacter } from '../utils/characterStorage';
import {
    accedi, altraSchedaAccede, altraSchedaEsce, altraSchedaScrive, avvisoUscita, chiediUscita, collegato, confermaUscita, DOPO, inElenco, libreriaNelBrowser,
    libreriaNelCloud, metteNelCloud, nelBrowser, nelCloud, pg, puntiNelCloud, reteCade, reteTorna, riempieLibrerie,
} from './accessoVeroTestUtils';

// L'ascolto di `storage` si registra una volta sola, sulla pagina del primo file che carica il modulo: qui serve una copia legata a questa
vi.hoisted(() => {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: { moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void } } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/src/utils/characterStorage.ts')));
});
vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));

const salva = (...personaggi: ReturnType<typeof pg>[]) => { for (const c of personaggi) upsertCharacter(c, { immediate: true }); };
const terzoPunto = () => premi(pulsante('Punto eroe 3 di 3'));
/** Il menu della scheda, dove sta «Esci». */
const apreMenu = () => premi('.topbar-menu-btn');

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

describe('accesso', () => {
    it('i personaggi fatti senza account salgono nel mio cloud e quelli che avevo gia\' scendono nell\'elenco', async () => {
        writeAuthHint(false);
        salva(pg('locale', 'Valeros'));
        metteNelCloud('anna', pg('vecchio', 'Merisiel'));
        metteNelCloud('bruno', pg('altrui', 'Seoni'));
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros']);
        await accedi('anna');
        expect(inElenco()).toEqual(['Valeros', 'Merisiel']);
        expect(nelCloud('anna').sort()).toEqual(['Merisiel', 'Valeros']);
        expect(nelCloud('bruno')).toEqual(['Seoni']);
        expect(testoPagina()).toContain('anna');
    });

    it('chiudere la finestra di Google non cambia nulla e si puo\' riprovare', async () => {
        writeAuthHint(false);
        salva(pg('locale', 'Valeros'));
        await apriApp('/characters');
        await premi(pulsante('Accedi con Google'));
        expect([inElenco(), nelBrowser()]).toEqual([['Valeros'], ['Valeros']]);
        await accedi('anna');
        expect(nelCloud('anna')).toEqual(['Valeros']);
    });

    it('se accede un\'altra scheda, anche questa si collega e mostra i personaggi', async () => {
        writeAuthHint(false);
        metteNelCloud('anna', pg('vecchio', 'Merisiel'));
        await apriApp('/characters');
        expect(testoPagina()).toContain('Nessun personaggio');
        await altraSchedaAccede('anna');
        expect(inElenco()).toEqual(['Merisiel']);
        expect(pulsante('Esci').disabled).toBe(false);
    });

    it('di una copia nel cloud e una qui resta la piu\' recente, da entrambe le parti', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros nuovo', { updatedAt: DOPO }), pg('b', 'Kyra vecchia'));
        metteNelCloud('anna', pg('a', 'Valeros vecchio'));
        metteNelCloud('anna', pg('b', 'Kyra nuova', { updatedAt: DOPO }));
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros nuovo', 'Kyra nuova']);
        expect(nelCloud('anna')).toEqual(['Valeros nuovo', 'Kyra nuova']);
    });
});

describe('uscita', () => {
    it('l\'ultima modifica arriva nel cloud prima che il browser si svuoti, con le raccolte del GM', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        await terzoPunto();
        riempieLibrerie();
        await apreMenu();
        await chiediUscita();
        expect([nelBrowser(), puntiNelCloud('anna'), libreriaNelCloud('anna')]).toEqual([['Valeros'], [1], [0, 0, 0]]);
        await confermaUscita();
        expect([puntiNelCloud('anna'), libreriaNelCloud('anna')]).toEqual([[3], [1, 1, 1]]);
        expect([nelBrowser(), libreriaNelBrowser(), rete.auth.currentUser]).toEqual([[], [null, null, null], null]);
    });

    it('chi entra dopo trova solo le cose sue, e ad Anna non manca nulla', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        riempieLibrerie();
        metteNelCloud('bruno', pg('b', 'Seoni'));
        await apriApp('/characters');
        await chiediUscita();
        await confermaUscita();
        expect(testoPagina()).toContain('Nessun personaggio');
        await accedi('bruno');
        expect([inElenco(), nelCloud('anna'), nelCloud('bruno')]).toEqual([['Seoni'], ['Valeros'], ['Seoni']]);
        await chiediUscita();
        await confermaUscita();
        expect([libreriaNelCloud('bruno'), libreriaNelCloud('anna')]).toEqual([[0, 0, 0], [1, 1, 1]]);
        await accedi('anna');
        expect(inElenco()).toEqual(['Valeros']);
    });

    it('«Annulla» lascia tutto com\'era', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        await chiediUscita();
        await premi(pulsante('Annulla'));
        expect(tutti('[role=dialog]')).toEqual([]);
        expect([inElenco(), rete.auth.currentUser?.uid]).toEqual([['Valeros'], 'anna']);
    });

    it('senza rete non si esce: l\'avviso lo dice, il personaggio resta; quando la rete torna si esce', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        await reteCade();
        await terzoPunto();
        await apreMenu();
        await chiediUscita();
        await confermaUscita();
        expect(avvisoUscita()).toBe('Salvataggio nel cloud non riuscito: logout annullato, i dati locali sono intatti. Riprova.');
        expect([loadCharacters()[0].heroPoints, rete.auth.currentUser?.uid]).toEqual([3, 'anna']);
        await reteTorna();
        await confermaUscita();
        expect([puntiNelCloud('anna'), nelBrowser(), rete.auth.currentUser]).toEqual([[3], [], null]);
    });

    it('se il cloud rifiuta una raccolta del GM non si esce e non si cancella nulla', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        riempieLibrerie();
        rete.rifiuta('set', 'mostro-1');
        // I nuovi tentativi partono dopo 2, 8 e 30 secondi
        const parti = globalThis.setTimeout;
        vi.stubGlobal('setTimeout', (fn: () => void, ms?: number, ...resto: unknown[]) => parti(fn, [2000, 8000, 30000].includes(ms ?? 0) ? 0 : ms, ...resto));
        await chiediUscita();
        await confermaUscita();
        expect(avvisoUscita()).toContain('i dati locali sono intatti');
        expect([nelBrowser(), libreriaNelBrowser().map(v => /di Anna/.test(v ?? '')), rete.auth.currentUser?.uid]).toEqual([['Valeros'], [true, true, true], 'anna']);
    });
});

describe('un\'altra scheda esce', () => {
    it('anche questa si svuota, e nel cloud di Anna non si cancella nulla', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        riempieLibrerie();
        await apriApp('/characters');
        await altraSchedaEsce();
        expect(testoPagina()).toContain('Nessun personaggio');
        expect([nelBrowser(), libreriaNelBrowser(), nelCloud('anna')]).toEqual([[], [null, null, null], ['Valeros']]);
        await accedi('bruno');
        expect([inElenco(), nelCloud('bruno'), nelCloud('anna')]).toEqual([[], [], ['Valeros']]);
    });
});

describe('la pagina torna in primo piano o la rete torna', () => {
    /** Passano `ms` per l'orologio dell'app (il limite di 30 secondi fra due sincronizzazioni). */
    const passano = (ms: number) => { const adesso = Date.now(); vi.spyOn(Date, 'now').mockReturnValue(adesso + ms); };
    const tornaInPrimoPiano = async () => {
        await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
        await assesta();
    };

    it('la modifica fatta su un altro dispositivo compare nella scheda aperta, e la prossima modifica parte da quella', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        metteNelCloud('anna', { ...loadCharacters()[0], name: 'Valeros il Rosso', updatedAt: DOPO });
        passano(31000);
        await tornaInPrimoPiano();
        expect(testoPagina()).toContain('Valeros il Rosso');
        await terzoPunto();
        expect([loadCharacters()[0].name, loadCharacters()[0].heroPoints]).toEqual(['Valeros il Rosso', 3]);
    });

    it('una modifica fatta qui non la cancella una copia piu\' vecchia del cloud', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        await terzoPunto();
        expect(puntiNelCloud('anna')).toEqual([1]);
        passano(31000);
        await tornaInPrimoPiano();
        expect([loadCharacters()[0].heroPoints, puntiNelCloud('anna')]).toEqual([3, [3]]);
    });

    it('la modifica fatta senza rete sale quando la rete torna', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        await reteCade();
        await terzoPunto();
        await act(async () => { window.dispatchEvent(new Event('pagehide')); });
        expect(puntiNelCloud('anna')).toEqual([1]);
        await reteTorna();
        expect(puntiNelCloud('anna')).toEqual([3]);
    });

    it('il personaggio cancellato senza rete sparisce dal cloud quando la rete torna, e non ricompare', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'), pg('b', 'Kyra'));
        await apriApp('/characters');
        await reteCade();
        await act(async () => { tutti('.card')[0].dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); });
        await premi(pulsante('Elimina'));
        await premi(pulsante('Elimina', tutti('.modal-content')[0]));
        expect([inElenco(), nelCloud('anna')]).toEqual([['Kyra'], ['Valeros', 'Kyra']]);
        await reteTorna();
        expect([inElenco(), nelBrowser(), nelCloud('anna')]).toEqual([['Kyra'], ['Kyra'], ['Kyra']]);
    });
});

describe('isolamento degli archivi', () => {
    for (const dove of ['qui', 'altrove']) {
        it(`uscita ${dove} con la scheda aperta: torna in elenco e non riscrive Valeros`, async () => {
            collegato('anna');
            salva(pg('a', 'Valeros'));
            await apriApp('/sheet/a');
            if (dove === 'qui') {
                await apreMenu();
                await chiediUscita();
                await confermaUscita();
            } else await altraSchedaEsce();
            if (tutti('.topbar-menu-btn').length) await terzoPunto();
            expect(nelBrowser()).toEqual([]);
            expect(testoPagina()).toContain('Nessun personaggio');
            await accedi('bruno');
            expect([inElenco(), nelCloud('bruno')]).toEqual([[], []]);
        });
    }

    it('un file di Anna letto dopo il cambio di account non viene importato da Bruno', async () => {
        collegato('anna');
        await apriApp('/characters');
        let termina!: () => void;
        vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) {
            termina = () => this.onload?.({ target: { result: JSON.stringify(pg('a', 'Valeros')) } } as ProgressEvent<FileReader>);
        });
        const input = uno<HTMLInputElement>('[data-testid="character-import-input"]');
        Object.defineProperty(input, 'files', { value: [new File([''], 'anna.json')] });
        await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
        await altraSchedaAccede('bruno');
        await act(async () => termina());
        await assesta();
        expect([inElenco(), nelBrowser(), nelCloud('bruno')]).toEqual([[], [], []]);
    });

    it('salvataggio rifiutato: uscita annullata, nome ed esportazione, nuovo tentativo', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        rete.rifiuta('set', 'a');
        await terzoPunto();
        await apreMenu();
        await chiediUscita();
        await confermaUscita();
        expect([rete.auth.currentUser?.uid, loadCharacters()[0]?.heroPoints, puntiNelCloud('anna')]).toEqual(['anna', 3, [1]]);
        expect(avvisoUscita()).toContain('Valeros');
        expect(avvisoUscita()).toContain('Esporta');
        expect(pulsante('Esporta i personaggi').disabled).toBe(false);
        rete.accetta();
        await confermaUscita();
        expect([puntiNelCloud('anna'), nelBrowser(), rete.auth.currentUser]).toEqual([[3], [], null]);
    });

    it('accesso scaduto alla riapertura: personaggi e raccolte non passano a Bruno', async () => {
        collegato('anna');
        metteNelCloud('bruno', pg('b', 'Seoni'));
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        riempieLibrerie();
        rete.auth.currentUser = null;
        await riapri();
        expect(inElenco()).toEqual([]);
        await accedi('bruno');
        expect([nelCloud('bruno'), inElenco(), libreriaNelBrowser()]).toEqual([['Seoni'], ['Seoni'], [null, null, null]]);
        await chiediUscita();
        await confermaUscita();
        expect(libreriaNelCloud('bruno')).toEqual([0, 0, 0]);
        await accedi('anna');
        expect(inElenco()).toEqual(['Valeros']);
        expect(libreriaNelBrowser().every(v => v?.includes('di Anna'))).toBe(true);
    });

    it('accesso senza rete e cambio diretto: le modifiche locali tornano solo ad Anna', async () => {
        collegato('anna');
        await reteCade();
        salva(pg('a', 'Valeros'), pg('b', 'Kyra'));
        metteNelCloud('anna', pg('b', 'Kyra nuova', { updatedAt: DOPO }));
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros', 'Kyra']);
        await altraSchedaAccede('bruno');
        expect([inElenco(), nelCloud('bruno')]).toEqual([[], []]);
        await altraSchedaAccede('anna');
        expect(inElenco()).toEqual(['Valeros', 'Kyra']);
        await reteTorna();
        expect(inElenco()).toEqual(['Valeros', 'Kyra nuova']);
        expect(nelCloud('anna').sort()).toEqual(['Kyra nuova', 'Valeros']);
    });

    it('un invio di Anna appeso non ferma Bruno né modifica la sua coda alla risposta', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        rete.guasta('set', 'appeso');
        metteNelCloud('bruno', pg('a', 'Seoni'));
        await apriApp('/characters');
        await altraSchedaAccede('bruno');
        expect(inElenco()).toEqual(['Seoni']);
        rete.rifiuta('set', 'a');
        salva(pg('a', 'Seoni nuova'));
        await assesta();
        expect(getPendingSaves()).toEqual(['a']);
        rete.accetta();
        await act(async () => rete.sblocca());
        await assesta();
        expect([nelBrowser(), getPendingSaves()]).toEqual([['Seoni nuova'], ['a']]);
    });

    it('cambio diretto in un’altra scheda: aggiorna la pagina anche senza trasferimenti', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        altraSchedaScrive(CHARACTERS_STORAGE_KEY, null);
        await altraSchedaAccede('bruno');
        expect(inElenco()).toEqual([]);
        expect(testoPagina()).toContain('Nessun personaggio');
    });

    it('accesso scaduto dopo un rifiuto: Anna recupera i tre punti anche dopo il passaggio di Bruno', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        rete.rifiuta('set', 'a');
        await terzoPunto();
        await act(async () => { window.dispatchEvent(new Event('pagehide')); });
        await assesta();
        expect(getPendingSaves()).toEqual(['a']);
        rete.auth.currentUser = null;
        await riapri();
        rete.accetta();
        await altraSchedaAccede('bruno');
        expect([nelBrowser(), nelCloud('bruno')]).toEqual([[], []]);
        await altraSchedaAccede('anna');
        expect([inElenco(), puntiNelCloud('anna')]).toEqual([['Valeros'], [3]]);
    });

    it('il salvataggio ritardato resta di Anna anche se il browser ha già aperto l’archivio di Bruno', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        await terzoPunto();
        const seoni = pg('a', 'Seoni');
        metteNelCloud('bruno', seoni);
        await act(async () => {
            altraSchedaScrive('pf2e-archive-owner', 'bruno');
            altraSchedaScrive(CHARACTERS_STORAGE_KEY, JSON.stringify([seoni]));
            window.dispatchEvent(new Event('pagehide'));
        });
        await altraSchedaAccede('bruno');
        expect([inElenco(), nelBrowser(), nelCloud('bruno')]).toEqual([['Seoni'], ['Seoni'], ['Seoni']]);
        await altraSchedaAccede('anna');
        expect([inElenco(), puntiNelCloud('anna')]).toEqual([['Valeros'], [3]]);
    });

    it('modifiche senza account dalla scheda e primo accesso: restano salvate', async () => {
        writeAuthHint(false);
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        await terzoPunto();
        await riapri();
        expect(loadCharacters()[0].heroPoints).toBe(3);
        await altraSchedaAccede('anna');
        expect(puntiNelCloud('anna')).toEqual([3]);
    });

    it('al ritorno della rete una copia più recente annulla anche il vecchio invio temporizzato', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        upsertCharacter({ ...loadCharacters()[0], name: 'Valeros locale' });
        metteNelCloud('anna', pg('a', 'Valeros nuovo', { updatedAt: DOPO }));
        await reteTorna();
        await act(async () => { window.dispatchEvent(new Event('pagehide')); });
        expect([inElenco(), nelCloud('anna')]).toEqual([['Valeros nuovo'], ['Valeros nuovo']]);
    });

    it('quota esaurita: non cancella la sola copia e non la mostra all’altro account', async () => {
        collegato('anna');
        await reteCade();
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        const set = localStorage.setItem.bind(localStorage);
        const mock = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
            if (key.startsWith('pf2e-parked-archive:')) throw new DOMException('Quota', 'QuotaExceededError');
            set(key, value);
        });
        await altraSchedaAccede('bruno');
        expect(testoPagina()).toContain('Libera spazio');
        expect([inElenco(), nelCloud('bruno')]).toEqual([[], []]);
        mock.mockRestore();
        await riapri();
        expect(inElenco()).toEqual([]);
        await altraSchedaAccede('anna');
        expect(inElenco()).toEqual(['Valeros']);
    });

    it('rifiuto persistente: si può esportare e uscire senza bloccare il prossimo utente', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        rete.rifiuta('set', 'a');
        await terzoPunto();
        await apreMenu();
        await chiediUscita();
        await confermaUscita();
        await confermaUscita();
        const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        await premi(pulsante('Esporta i personaggi'));
        expect(download).toHaveBeenCalledOnce();
        await premi(pulsante('Esci senza salvare'));
        expect([rete.auth.currentUser, nelBrowser()]).toEqual([null, []]);
        await accedi('bruno');
        expect([nelCloud('bruno'), inElenco()]).toEqual([[], []]);
        rete.accetta();
        await altraSchedaAccede('anna');
        expect(puntiNelCloud('anna')).toEqual([3]);
    });
});
