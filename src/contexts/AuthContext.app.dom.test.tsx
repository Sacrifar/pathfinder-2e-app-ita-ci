// @vitest-environment happy-dom
/**
 * Accesso, uscita e sincronizzazione nell'app intera: si premono i pulsanti veri e si guarda che cosa vede chi gioca, che cosa resta in questo
 * browser e che cosa arriva nel cloud di quale account. Di finto c'e' solo la rete (`services/firestoreFintoTestUtils.ts`).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { altroBrowser, apriApp, assesta, chiudiPagina, preparaPagina, premi, pulsante, riapri, scheda, testoPagina, tutti, uno } from '../pages/schedaVeraTestUtils';
import { AUTH_HINT_KEY, AUTH_UID_KEY, writeAuthHint } from '../services/authHint';
import { CODICE, entraInSessione, IO, siede } from '../pages/schedaVeraTestUtils';
import { ARCHIVE_OWNER_KEY } from '../utils/archiveSession';
import { getPendingDeletes } from '../utils/characterStorage';
import { _resetSafeStorageForTests } from '../utils/safeStorage';
import { moduloFirestore, rete } from '../services/firestoreFintoTestUtils';
import { migrateCharacter } from '../types/character';
import { emptyCustomClass } from '../utils/customClass';
import { absorbBundledCustomDefinitions, CUSTOM_PACK_STORAGE_KEY, getCustomClassById, resetCustomPackCache, upsertCustomClass, withUsedCustomDefinitions } from '../utils/customPack';
import { CHARACTERS_STORAGE_KEY, getPendingSaves, loadCharacters, upsertCharacter } from '../utils/characterStorage';
import {
    accedi, altraSchedaAccede, altraSchedaEsce, altraSchedaScrive, avvisoUscita, chiediUscita, collegato, confermaUscita, DOPO, inElenco, libreriaNelBrowser,
    LIBRERIE, libreriaNelCloud, metteNelCloud, nelBrowser, nelCloud, pg, puntiNelCloud, reteCade, reteTorna, riempieLibrerie,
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
    _resetSafeStorageForTests();
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(async () => {
    await chiudiPagina();
    _resetSafeStorageForTests();
});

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

describe('personaggi e classi personalizzate nel cloud', () => {
    const classId = 'custom:incantatore';
    const crea = (slots?: number[][]) => {
        const classe = emptyCustomClass(classId, 'Custode');
        if (slots) classe.spellcasting = { tradition: 'arcane', type: 'spontaneous', slots };
        upsertCustomClass(classe);
        salva(pg('a', 'Valeros', { classId, level: 3 }));
    };
    const contatori = () => tutti('[data-testid="slot-count"]').map(n => n.textContent);
    const scritture = () => rete.tentativiDi('set').flatMap(t => t.percorsi).filter(p => p === 'users/anna/characters/a');
    const secondo = async () => {
        await altroBrowser();
        resetCustomPackCache();
        expect(getCustomClassById(classId)).toBeUndefined();
        collegato('anna');
        await apriApp('/characters');
    };
    beforeEach(resetCustomPackCache);
    afterEach(resetCustomPackCache);

    it('Valeros sale, Seoni scende e dopo l’uscita su un altro browser gli slot sono identici a schermo', async () => {
        collegato('anna');
        crea([[2], [], [4, 2]]);
        const classe = getCustomClassById(classId)!;
        metteNelCloud('anna', pg('b', 'Seoni'));
        await apriApp('/characters');
        expect.soft(nelCloud('anna').sort()).toEqual(['Seoni', 'Valeros']);
        expect.soft(inElenco()).toEqual(['Valeros', 'Seoni']);
        await premi(tutti('h3.card-title')[0]);
        await scheda('spells');
        const prima = contatori();
        expect(prima).toEqual(expect.arrayContaining(['4/4', '2/2']));
        await apreMenu();
        await chiediUscita();
        await confermaUscita();
        expect(rete.auth.currentUser).toBeNull();
        await secondo();
        expect(getCustomClassById(classId)).toEqual(classe);
        expect(JSON.parse(localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!).classes[0]).toEqual(classe);
        const valeros = loadCharacters().find(c => c.id === 'a')!;
        expect(withUsedCustomDefinitions(valeros).customPack?.classes).toEqual([classe]);
        await premi(tutti('h3.card-title').find(n => n.textContent === 'Valeros')!);
        await scheda('spells');
        expect(contatori()).toEqual(prima);
    });

    it.each([
        { tipo: 'senza incantesimi', slots: undefined },
        { tipo: 'elenco vuoto', slots: [] },
        { tipo: 'righe vuote', slots: [[], []] },
        { tipo: 'righe valorizzate', slots: [[], [3], [4, 2]] },
    ])('$tipo, la copia identica non viene riscritta', async ({ slots }) => {
        collegato('anna');
        crea(slots);
        const classe = getCustomClassById(classId);
        await apriApp('/characters');
        expect(scritture()).toHaveLength(1);
        await secondo();
        expect(inElenco()).toEqual(['Valeros']);
        expect(getCustomClassById(classId)).toEqual(classe);
        await riapri();
        expect([scritture().length, getPendingSaves()]).toEqual([1, []]);
    });

    it('la lettura e riscrittura precedente non importa una classe con slot azzerati', async () => {
        collegato('anna');
        crea([[2], [], [4, 2]]);
        const originale = getCustomClassById(classId);
        await apriApp('/characters');
        const path = 'users/anna/characters/a';
        await altroBrowser();
        resetCustomPackCache();
        writeAuthHint(false);
        // Il vecchio client toglie i campi del server e assorbe solo customPack.
        const { updatedAtServer: _, _cloudUpdatedAt: __, ...resto } = rete.leggi(path)!;
        const letto = migrateCharacter(absorbBundledCustomDefinitions(resto));
        expect(getCustomClassById(classId)).toBeUndefined();
        salva(letto);
        await apriApp('/sheet/a');
        await terzoPunto();
        expect(loadCharacters()[0].heroPoints).toBe(3);
        // Riscrittura integrale come prima della conversione al confine Firestore.
        rete.entra('anna');
        await moduloFirestore.setDoc(moduloFirestore.doc({}, path), JSON.parse(JSON.stringify({
            ...withUsedCustomDefinitions(loadCharacters()[0]), _cloudUpdatedAt: new Date().toISOString(),
        })));
        await secondo();
        expect(loadCharacters()[0].heroPoints).toBe(3);
        expect(getCustomClassById(classId)).toEqual(originale);
        await premi(uno('h3.card-title'));
        await scheda('spells');
        expect(contatori()).toEqual(expect.arrayContaining(['4/4', '2/2']));
    });

    it('elenchi arbitrari, chiavi simili alla codifica e undefined mantengono il significato JSON', async () => {
        collegato('anna');
        const extra = {
            _pf2eArraysV1: '{"altro":[[1]]}',
            varie: [[], [undefined, [[1], []]], { _pf2eArraysV1: '[]', dati: [[null]], assente: undefined }],
            normale: [{ _pf2eArraysV1: '[[2]]' }],
        };
        const c = { ...pg('a', 'Valeros'), ...extra };
        salva(c);
        await apriApp('/characters');
        expect(nelCloud('anna')).toEqual(['Valeros']);
        await secondo();
        expect(loadCharacters()[0]).toMatchObject(JSON.parse(JSON.stringify(extra)));
        expect(c.varie[1]).toStrictEqual([undefined, [[1], []]]);
    });

    it('un rifiuto isolato lascia Valeros in attesa, avvisa per nome e non blocca Kyra o Seoni', async () => {
        collegato('anna');
        crea([[2], [], [4, 2]]);
        salva(pg('c', 'Kyra'));
        metteNelCloud('anna', pg('b', 'Seoni'));
        rete.rifiuta('set', 'a');
        await apriApp('/characters');
        expect(nelCloud('anna').sort()).toEqual(['Kyra', 'Seoni']);
        expect(inElenco()).toEqual(['Valeros', 'Kyra', 'Seoni']);
        expect(getPendingSaves()).toEqual(['a']);
        expect(scritture()).toHaveLength(1);
        expect(testoPagina()).toContain('Salvataggio nel cloud in attesa per Valeros');
        await chiediUscita();
        await confermaUscita();
        expect(avvisoUscita()).toContain('Valeros');
        expect(rete.auth.currentUser?.uid).toBe('anna');
        expect(nelBrowser()).toContain('Valeros');
        rete.accetta();
        await confermaUscita();
        expect(nelCloud('anna')).toContain('Valeros');
        expect(nelBrowser()).toEqual([]);
    });

    it('il rifiuto locale di un ripristino non lo toglie dalla coda nel secondo passaggio', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { updatedAt: DOPO }));
        metteNelCloud('anna', pg('b', 'Seoni'));
        rete.scrivi('users/anna/characters/a', { id: 'a', deleted: true, deletedAt: '2020-01-01' });
        vi.spyOn(moduloFirestore, 'setDoc').mockImplementationOnce(() => {
            throw Object.assign(new Error('Invalid data'), { code: 'invalid-argument' });
        });
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros', 'Seoni']);
        expect(getPendingSaves()).toEqual(['a']);
        expect(testoPagina()).toContain('Salvataggio nel cloud in attesa per Valeros');
        await reteTorna();
        expect(getPendingSaves()).toEqual([]);
        expect(nelCloud('anna')).toContain('Valeros');
    });

    it('la sincronizzazione manuale e il salvataggio automatico avvisano del dato non valido', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        const avviso = vi.fn();
        vi.stubGlobal('alert', avviso);
        const rifiuto = vi.spyOn(moduloFirestore, 'setDoc').mockImplementation(() => {
            throw Object.assign(new Error('Invalid data'), { code: 'invalid-argument' });
        });
        await act(async () => { salva({ ...loadCharacters()[0], name: 'Valeros II' }); });
        await assesta();
        expect.soft(testoPagina()).toContain('Salvataggio nel cloud in attesa per Valeros II');
        await premi(pulsante('Sincronizza'));
        expect(avviso).toHaveBeenCalledWith(expect.stringContaining('Salvataggio nel cloud in attesa per Valeros II'));
        expect(getPendingSaves()).toEqual(['a']);
        rifiuto.mockRestore();
        await premi(pulsante('Sincronizza'));
        expect(getPendingSaves()).toEqual([]);
        expect(testoPagina()).not.toContain('Salvataggio nel cloud in attesa');
    });

    it('un divieto generale non produce avvisi individuali', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'), pg('b', 'Kyra'));
        rete.rifiuta('set');
        await apriApp('/characters');
        expect(testoPagina()).not.toContain('Salvataggio nel cloud in attesa');
        expect(getPendingSaves().sort()).toEqual(['a', 'b']);
    });
});

describe('uscita', () => {
    it('l\'ultima modifica arriva nel cloud prima che il browser si svuoti, con le raccolte del GM', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros', { heroPoints: 1 }));
        await apriApp('/sheet/a');
        sospendiSalvataggioAutomatico();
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
        sospendiSalvataggioAutomatico();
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
        expect(testoPagina()).toContain('spazio del sito');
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

// Anche lo scarico locale a 400 ms invia al cloud. Lasciamo partire solo lo scarico
// esplicito di uscita o la sincronizzazione al ritorno in primo piano.
function sospendiSalvataggioAutomatico() {
    const parti = globalThis.setTimeout;
    vi.stubGlobal('setTimeout', (fn: () => void, ms?: number, ...args: unknown[]) =>
        parti(ms === 400 || ms === 1000 ? () => undefined : fn, ms, ...args));
}

async function ritardaAccesso() {
    const sync = await import('../services/firebaseSync');
    let rispondi!: Parameters<typeof sync.subscribeToAuth>[0];
    const spy = vi.spyOn(sync, 'subscribeToAuth').mockImplementation(cb => { rispondi = cb; return () => undefined; });
    return async () => {
        spy.mockRestore();
        await act(async () => { rispondi(sync.getCurrentFirebaseUser()); });
        await assesta();
    };
}

function limitaSpazio(limite: number) {
    const set = localStorage.setItem.bind(localStorage);
    return vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
        let n = value.length;
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i)!;
            if (k !== key) n += localStorage.getItem(k)!.length;
        }
        if (n > limite) throw new DOMException('Quota', 'QuotaExceededError');
        set(key, value);
    });
}

describe('secondo giro', () => {
    it('apre subito l’archivio e conserva modifiche e cancellazioni anche se la risposta è accesso scaduto', async () => {
        writeAuthHint(true, 'anna');
        localStorage.setItem(ARCHIVE_OWNER_KEY, 'anna');
        const a = pg('a', 'Valeros');
        const b = pg('b', 'Kyra');
        salva(a, b);
        metteNelCloud('anna', a);
        metteNelCloud('anna', b);
        const scade = await ritardaAccesso();
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros', 'Kyra']);
        await act(async () => { tutti('.card')[1].dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); });
        await premi(pulsante('Elimina'));
        await premi(pulsante('Elimina', tutti('.modal-content')[0]));
        salva({ ...a, name: 'Valeros nuovo' });
        expect([getPendingSaves(), getPendingDeletes()]).toEqual([['a'], ['b']]);
        await scade();
        expect(inElenco()).toEqual([]);
        rete.entra('anna');
        await riapri();
        await altraSchedaAccede('bruno');
        expect(nelCloud('bruno')).toEqual([]);
        await altraSchedaAccede('anna');
        expect([inElenco(), nelCloud('anna')]).toEqual([['Valeros nuovo'], ['Valeros nuovo']]);
    });

    it('se il modulo di accesso non parte il proprietario usa ancora l’elenco', async () => {
        writeAuthHint(true, 'anna');
        localStorage.setItem(ARCHIVE_OWNER_KEY, 'anna');
        salva(pg('a', 'Valeros'));
        vi.spyOn(await import('../services/firebaseSync'), 'subscribeToAuth').mockImplementation(() => { throw new Error('offline'); });
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros']);
    });

    for (const owner of [null, 'bruno']) {
        it('promemoria di Anna con proprietario ' + owner + ' protegge tutto prima della scadenza', async () => {
            if (owner) localStorage.setItem(ARCHIVE_OWNER_KEY, owner);
            writeAuthHint(true, 'anna');
            salva(pg('a', 'Valeros nuovo', { updatedAt: DOPO }), pg('b', 'Kyra'), pg('c', 'Seoni'));
            metteNelCloud('anna', pg('a', 'Valeros'));
            metteNelCloud('anna', pg('c', 'Seoni nuova', { updatedAt: DOPO }));
            riempieLibrerie();
            for (const k of Object.keys(LIBRERIE)) localStorage.setItem(k + '-confirmed', 'anna');
            const scade = await ritardaAccesso();
            await apriApp('/characters');
            expect(localStorage.getItem(ARCHIVE_OWNER_KEY)).toBe('anna');
            expect(getPendingSaves()).toEqual(['a', 'b', 'c']);
            await scade();
            await riapri();
            await accedi('bruno');
            expect([inElenco(), nelCloud('bruno'), libreriaNelBrowser()]).toEqual([[], [], [null, null, null]]);
            await altraSchedaAccede('anna');
            expect(inElenco()).toEqual(['Valeros nuovo', 'Kyra', 'Seoni nuova']);
            expect(nelCloud('anna').sort()).toEqual(['Kyra', 'Seoni nuova', 'Valeros nuovo']);
            expect(libreriaNelBrowser().every(v => v?.includes('di Anna'))).toBe(true);
        });
    }

    it('uscita nella vecchia app e nuovo personaggio senza account', async () => {
        localStorage.setItem(ARCHIVE_OWNER_KEY, 'anna');
        writeAuthHint(false);
        salva(pg('k', 'Kyra'));
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Kyra']);
        expect(localStorage.getItem(ARCHIVE_OWNER_KEY)).toBeNull();
        await accedi('bruno');
        expect(nelCloud('bruno')).toEqual(['Kyra']);
    });

    for (const hint of [null, 'rotto']) {
        it('con promemoria ' + hint + ' ignora l’uid rimasto e mostra l’attesa', async () => {
            if (hint) localStorage.setItem(AUTH_HINT_KEY, hint);
            localStorage.setItem(AUTH_UID_KEY, 'anna');
            localStorage.setItem(ARCHIVE_OWNER_KEY, 'bruno');
            salva(pg('b', 'Seoni'));
            await ritardaAccesso();
            await apriApp('/characters');
            expect(testoPagina()).toContain('Verifica dell’account');
            expect(inElenco()).toEqual([]);
            expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toContain('Seoni');
            expect(localStorage.getItem(ARCHIVE_OWNER_KEY)).toBe('bruno');
        });
    }

    for (const raccolta of ['personaggi', 'mostri']) {
        it('sposta e ripristina senza duplicare 2,8 milioni di caratteri di ' + raccolta, async () => {
            collegato('anna');
            await reteCade();
            if (raccolta === 'personaggi') {
                salva(...Array.from({ length: 28 }, (_, i) => pg(String(i), 'Anna ' + i, { player: 'x'.repeat(100000) })));
            } else {
                riempieLibrerie();
                const key = Object.keys(LIBRERIE)[0];
                const [mostro] = JSON.parse(localStorage.getItem(key)!);
                localStorage.setItem(key, JSON.stringify([{ ...mostro, name: 'Orco' + 'x'.repeat(2800000) }]));
            }
            limitaSpazio(5000000);
            await apriApp('/characters');
            await altraSchedaAccede('bruno');
            expect(testoPagina().includes('Nessun personaggio')).toBe(true);
            expect(libreriaNelBrowser()).toEqual([null, null, null]);
            await altraSchedaAccede('anna');
            if (raccolta === 'personaggi') expect(inElenco()).toHaveLength(28);
            else expect(libreriaNelBrowser()[0]?.length).toBeGreaterThan(2800000);
        });
    }

    for (const azione of ['rientro', 'conferma']) {
        it('quota insufficiente, esportazione e ' + azione, async () => {
            collegato('anna');
            await reteCade();
            salva(pg('a', 'Valeros'));
            riempieLibrerie();
            await apriApp('/characters');
            const set = localStorage.setItem.bind(localStorage);
            vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
                if (key.startsWith('pf2e-parked-archive:')) throw new DOMException('Quota', 'QuotaExceededError');
                set(key, value);
            });
            await altraSchedaAccede('bruno');
            expect(testoPagina()).toContain('spazio del sito');
            expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toContain('Valeros');
            const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
            await premi(pulsante('Esporta i personaggi'));
            expect(download).toHaveBeenCalledOnce();
            if (azione === 'rientro') {
                await accedi('anna');
                expect(inElenco()).toEqual(['Valeros']);
                expect(libreriaNelBrowser().every(v => v?.includes('di Anna'))).toBe(true);
            } else {
                const conferma = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
                await premi(pulsante('Rimuovi i dati locali e continua'));
                expect(conferma.mock.calls[0][0]).toMatch(/personaggi.*raccolte del GM/);
                expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toContain('Valeros');
                await premi(pulsante('Rimuovi i dati locali e continua'));
                expect(testoPagina()).toContain('Nessun personaggio');
                expect([nelBrowser(), libreriaNelBrowser(), nelCloud('bruno')]).toEqual([[], [null, null, null], []]);
            }
        });
    }

    it('riapre dopo uscita e rientro di Anna altrove senza un altro avviso di Firebase', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        await act(async () => { altraSchedaScrive(ARCHIVE_OWNER_KEY, null); });
        expect(inElenco()).toEqual([]);
        await act(async () => {
            altraSchedaScrive(CHARACTERS_STORAGE_KEY, JSON.stringify([pg('b', 'Kyra')]));
            altraSchedaScrive(ARCHIVE_OWNER_KEY, 'anna');
        });
        await assesta();
        expect(inElenco()).toContain('Kyra');
        expect(pulsante('Esci').disabled).toBe(false);
    });

    it('conserva a parte una copia troncata e apre il cloud', async () => {
        collegato('anna');
        metteNelCloud('anna', pg('a', 'Valeros'));
        localStorage.setItem('pf2e-parked-archive:anna', '{"characters":[');
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros']);
        expect(localStorage.getItem('pf2e-parked-archive:anna')).toBeNull();
        expect(Array.from({ length: localStorage.length }, (_, i) => localStorage.getItem(localStorage.key(i)!))).toContain('{"characters":[');
    });

    it('se ogni scrittura nel browser è negata vede comunque i personaggi del cloud', async () => {
        collegato('anna');
        metteNelCloud('anna', pg('a', 'Valeros'));
        vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('Denied', 'SecurityError'); });
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros']);
    });

    it('accesso scaduto senza rete: spiega come rientrare ed esporta anche una copia già confermata', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        await reteCade();
        rete.auth.currentUser = null;
        await riapri();
        expect(testoPagina()).toContain('Accesso scaduto: accedi per ritrovare i tuoi personaggi');
        expect(testoPagina()).not.toContain('Non hai ancora creato');
        const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        await premi(pulsante('Esporta i personaggi'));
        expect(download).toHaveBeenCalledOnce();
        expect(inElenco()).toEqual([]);
    });

    it('copie divergenti: spiega il rientro e non offre un tentativo inutile', async () => {
        collegato('anna');
        salva(pg('a', 'Valeros'));
        metteNelCloud('anna', pg('a', 'Altro'));
        await apriApp('/characters');
        await chiediUscita();
        await confermaUscita();
        expect(avvisoUscita()).toContain('Al rientro');
        expect(avvisoUscita()).not.toContain('Riprova');
        await premi(pulsante('Esci senza salvare'));
        await accedi('anna');
        expect([inElenco(), nelCloud('anna')]).toEqual([['Valeros'], ['Altro']]);
    });

    it('al primo avvio conferma senza riscrivere il personaggio identico', async () => {
        collegato('anna');
        const a = pg('a', 'Valeros');
        salva(a);
        metteNelCloud('anna', a);
        await apriApp('/characters');
        expect(inElenco()).toEqual(['Valeros']);
        expect(getPendingSaves()).toEqual([]);
        expect(rete.tentativi.flatMap(t => t.percorsi)).not.toContain('users/anna/characters/a');
    });
});

describe('operazioni al tavolo già partite prima del cambio di account', () => {
    it('un dono e una pubblicazione in ritardo non usano il personaggio omonimo di Bruno', async () => {
        const sessione = await import('../services/gmSession');
        const ascolta = vi.spyOn(sessione, 'watchSessionGifts');
        const pubblica = vi.spyOn(sessione, 'publishSessionCharacter');
        const a = pg('a', 'Valeros');
        entraInSessione(a);
        writeAuthHint(true, IO);
        salva(a);
        metteNelCloud('bruno', pg('a', 'Seoni'));
        await apriApp('/characters');
        expect(pubblica).toHaveBeenCalledWith(expect.objectContaining({ characterName: 'Valeros' }));
        const consegna = ascolta.mock.calls.at(-1)![2];
        const parti = globalThis.setTimeout;
        let invia!: () => void;
        vi.stubGlobal('setTimeout', (fn: () => void, ms?: number, ...args: unknown[]) => {
            if (ms === 200) { invia = fn; return parti(() => undefined, 0); }
            return parti(fn, ms, ...args);
        });
        await act(async () => { window.dispatchEvent(new Event('pf2e-characters-changed')); });
        await altraSchedaAccede('bruno');
        pubblica.mockClear();
        await act(async () => {
            consegna([{ id: 'coin_12345678', copper: 100, fromName: 'GM' }]);
            invia();
        });
        await assesta();
        expect(pubblica).not.toHaveBeenCalled();
        expect(inElenco()).toEqual(['Seoni']);
        expect(loadCharacters()[0].currency.gp).toBe(0);
        expect(rete.tentativi.flatMap(t => t.percorsi)).not.toContain('gmSessions/' + CODICE + '/members/' + IO + '/gifts/coin_12345678');
    });

    it('la conferma tardiva della vendita di Anna non accredita Bruno a parità di id', async () => {
        const a = pg('a', 'Valeros');
        entraInSessione(a);
        siede('altra', 'Kyra');
        writeAuthHint(true, IO);
        salva(a);
        metteNelCloud('bruno', pg('a', 'Seoni'));
        await apriApp('/characters');
        const { deliverSale } = await import('../services/sessionSale');
        rete.guasta('transazione', 'appeso-altrove');
        const vendita = deliverSale('a', {
            saleId: 'vendita-1234', fromUid: IO, fromName: 'Valeros', code: CODICE,
            totalCp: 200, sellerCp: 100, shares: [{ uid: 'altra', name: 'Kyra', copper: 100 }], lines: [],
        });
        await assesta();
        expect(loadCharacters()[0].pendingSale?.saleId).toBe('vendita-1234');
        await altraSchedaAccede('bruno');
        await act(async () => { rete.sblocca(); expect(await vendita).toBe('pending'); });
        await assesta();
        expect(rete.leggi('gmSessions/' + CODICE + '/members/altra/gifts/coin_vendita-1234')?.copper).toBe(100);
        expect(inElenco()).toEqual(['Seoni']);
        expect(loadCharacters()[0].currency.gp).toBe(0);
        expect(loadCharacters()[0].receivedSessionGiftIds ?? []).toEqual([]);
    });
});

describe('recupero dopo un secondo errore', () => {
    it('quota finita alla seconda raccolta: ripristina anche la prima e consente il rientro', async () => {
        collegato('anna');
        await reteCade();
        salva(pg('a', 'Valeros'));
        riempieLibrerie();
        await apriApp('/characters');
        const originali = libreriaNelBrowser();
        const set = localStorage.setItem.bind(localStorage);
        vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
            if (key === 'pf2e-parked-archive:anna' && value.includes('Orco di Anna')) throw new DOMException('Quota', 'QuotaExceededError');
            set(key, value);
        });
        await altraSchedaAccede('bruno');
        expect(libreriaNelBrowser()).toEqual(originali);
        expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toContain('Valeros');
        await accedi('anna');
        expect(inElenco()).toEqual(['Valeros']);
    });

    it('se il browser rifiuta tutte le scritture al cambio account resta la copia originale', async () => {
        collegato('anna');
        await reteCade();
        salva(pg('a', 'Valeros'));
        await apriApp('/characters');
        vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('Denied', 'SecurityError'); });
        await altraSchedaAccede('bruno');
        expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toContain('Valeros');
        expect(inElenco()).toEqual([]);
        await accedi('anna');
        expect(inElenco()).toEqual(['Valeros']);
    });

    it('con accesso scaduto una seconda ricarica offline lascia disponibile l’esportazione', async () => {
        writeAuthHint(true, 'anna');
        salva(pg('a', 'Valeros'));
        await reteCade();
        await apriApp('/characters');
        await riapri();
        expect(testoPagina()).toContain('Accesso scaduto');
        const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        await premi(pulsante('Esporta i personaggi'));
        expect(download).toHaveBeenCalledOnce();
        await accedi('bruno');
        expect([inElenco(), nelCloud('bruno')]).toEqual([[], []]);
        expect(testoPagina()).not.toContain('Accesso scaduto');
    });
});

it('con le scritture negate riapre il cloud senza perdere la copia messa da parte', async () => {
    collegato('anna');
    metteNelCloud('anna', pg('a', 'Valeros'));
    const originale = JSON.stringify({ characters: [pg('b', 'Kyra')] });
    localStorage.setItem('pf2e-parked-archive:anna', originale);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('Denied', 'SecurityError'); });
    await apriApp('/characters');
    expect(localStorage.getItem('pf2e-parked-archive:anna')).toBe(originale);
    expect(inElenco().sort()).toEqual(['Kyra', 'Valeros']);
});

it('cambio dalla versione vecchia: il salvataggio rifiutato di Bruno non sale mai nel cloud di Anna', async () => {
    localStorage.setItem(ARCHIVE_OWNER_KEY, 'anna');
    writeAuthHint(true, 'bruno');
    salva(pg('s', 'Seoni'));
    rete.entra('anna');
    await apriApp('/characters');
    expect([inElenco(), nelCloud('anna')]).toEqual([[], []]);
    await altraSchedaAccede('bruno');
    expect([inElenco(), nelCloud('bruno')]).toEqual([['Seoni'], ['Seoni']]);
});

for (const [url, pagina] of [['/', '.home-page'], ['/browse', '.browse-page']]) {
    it('apre anche ' + url + ' mentre Firebase non risponde', async () => {
        writeAuthHint(true, 'anna');
        localStorage.setItem(ARCHIVE_OWNER_KEY, 'anna');
        await ritardaAccesso();
        await apriApp(url);
        expect(tutti(pagina)).toHaveLength(1);
    });
}

it('cambio altrove prima della prima risposta di Firebase: la cache e la modifica restano di Anna', async () => {
    writeAuthHint(true, 'anna');
    localStorage.setItem(ARCHIVE_OWNER_KEY, 'anna');
    const a = pg('a', 'Valeros');
    salva(a);
    const rispondi = await ritardaAccesso();
    await apriApp('/characters');
    expect(inElenco()).toEqual(['Valeros']);
    upsertCharacter({ ...a, name: 'Valeros nuovo' });
    const b = pg('a', 'Seoni');
    metteNelCloud('bruno', b);
    await act(async () => {
        altraSchedaScrive(ARCHIVE_OWNER_KEY, 'bruno');
        altraSchedaScrive(CHARACTERS_STORAGE_KEY, JSON.stringify([b]));
        rete.entra('bruno');
    });
    await rispondi();
    expect([inElenco(), nelCloud('bruno')]).toEqual([['Seoni'], ['Seoni']]);
    await riapri();
    await altraSchedaAccede('anna');
    expect(inElenco()).toEqual(['Valeros nuovo']);
});
