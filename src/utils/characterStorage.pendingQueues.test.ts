import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// B608: le code cloud in sospeso (cancellazioni e salvataggi da ritentare) passano da safeSetItem: con la quota piena la coda resta in
// memoria (nessuna perdita nella sessione), la chiave compare nell'avviso comune e la riprova la riscrive.

function quotaError() {
    return new DOMException('The quota has been exceeded.', 'QuotaExceededError');
}

describe('characterStorage: code cloud in sospeso con quota piena (B608)', () => {
    let data: Map<string, string>;
    let failWith: unknown;
    /** Quota simulata: somma dei caratteri conservati (null = nessun limite). */
    let quotaLimit: number | null;
    let mod: typeof import('./characterStorage');
    let safe: typeof import('./safeStorage');

    beforeEach(async () => {
        data = new Map();
        failWith = null;
        quotaLimit = null;
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
            setItem: (k: string, v: string) => {
                if (failWith) throw failWith;
                if (quotaLimit !== null) {
                    let used = v.length;
                    data.forEach((value, key) => { if (key !== k) used += value.length; });
                    if (used > quotaLimit) throw quotaError();
                }
                data.set(k, v);
            },
            removeItem: (k: string) => { data.delete(k); },
        });
        vi.stubGlobal('window', { dispatchEvent: vi.fn(), addEventListener: vi.fn() });
        vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn() });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.resetModules();
        safe = await import('./safeStorage');
        mod = await import('./characterStorage');
        mod._resetCharacterStorageForTests();
        safe._resetSafeStorageForTests();
    });

    afterEach(() => {
        mod._resetCharacterStorageForTests();
        safe._resetSafeStorageForTests();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('cancellazione cloud con setItem che lancia QuotaExceededError: resta in coda, la chiave e\' nell\'avviso comune', () => {
        failWith = quotaError();
        expect(() => mod.addPendingDelete('a')).not.toThrow();
        expect(mod.getPendingDeletes()).toEqual(['a']);
        expect(data.has(mod.PENDING_DELETES_KEY)).toBe(false);
        expect(safe.getFailedCustomKeys()).toContain(mod.PENDING_DELETES_KEY);
        expect(safe.getCustomSaveError()?.reason).toBe('quota');

        // Una seconda cancellazione si somma alla copia in memoria (non riparte dallo storage vuoto)
        mod.addPendingDelete('b');
        expect(mod.getPendingDeletes()).toEqual(['a', 'b']);
    });

    it('riprova riuscita: la coda e\' nello storage e la chiave non risulta piu\' fallita', () => {
        failWith = quotaError();
        mod.addPendingDelete('a');
        mod.addPendingDelete('b');

        failWith = null;
        safe.retryCustomSaves();
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a', 'b']);
        expect(safe.getFailedCustomKeys()).not.toContain(mod.PENDING_DELETES_KEY);
        expect(safe.hasCustomSaveError()).toBe(false);
        expect(mod.getPendingDeletes()).toEqual(['a', 'b']);
    });

    it('salvataggio cloud in sospeso: stesso comportamento (quota piena, memoria, riprova)', () => {
        failWith = quotaError();
        mod.addPendingSave('x');
        expect(mod.getPendingSaves()).toEqual(['x']);
        expect(safe.getFailedCustomKeys()).toContain(mod.PENDING_SAVES_KEY);

        failWith = null;
        safe.retryCustomSaves();
        expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY)!)).toEqual(['x']);
        expect(safe.hasCustomSaveError()).toBe(false);
    });

    it('togliere un id mentre lo storage e\' pieno non lo fa tornare da una copia vecchia nello storage', () => {
        mod.addPendingDelete('a');
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a']);

        failWith = quotaError();
        mod.addPendingDelete('b'); // scrittura fallita: nello storage c'e' ancora ['a']
        mod.removePendingDelete('a');
        expect(mod.getPendingDeletes()).toEqual(['b']);

        failWith = null;
        safe.retryCustomSaves();
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['b']);
    });

    it('coda svuotata con la chiave fallita: l\'errore si toglie e nello storage non resta una coda vecchia', () => {
        // Nello storage c'e' gia' una coda preesistente ['old']; la scrittura di 'x' fallisce
        data.set(mod.PENDING_SAVES_KEY, JSON.stringify(['old']));
        failWith = quotaError();
        mod.addPendingSave('x');
        expect(mod.getPendingSaves()).toEqual(['old', 'x']);

        failWith = null;
        mod.removePendingSave('old');
        mod.removePendingSave('x');
        expect(mod.getPendingSaves()).toEqual([]);
        expect(safe.hasCustomSaveError()).toBe(false);
        // Nello storage non resta ['old']
        expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY) ?? '[]')).toEqual([]);
    });

    it('coda svuotata mentre fallisce anche la scrittura di []: la coda risulta vuota e la riprova scrive [] (non la coda vecchia)', () => {
        data.set(mod.PENDING_SAVES_KEY, JSON.stringify(['old']));
        failWith = quotaError();
        mod.addPendingSave('x');
        mod.removePendingSave('old');
        mod.removePendingSave('x'); // [] non si scrive: lo storage ha ancora ['old']
        expect(mod.getPendingSaves()).toEqual([]);
        expect(safe.getFailedCustomKeys()).toContain(mod.PENDING_SAVES_KEY);
        expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY)!)).toEqual(['old']);

        failWith = null;
        safe.retryCustomSaves();
        expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY)!)).toEqual([]);
        expect(safe.hasCustomSaveError()).toBe(false);
        expect(mod.getPendingSaves()).toEqual([]);
    });

    it('due schede: la scrittura riuscita dell\'altra scheda non viene sovrascritta (cancellazioni)', () => {
        failWith = quotaError();
        mod.addPendingDelete('P1'); // scheda A: scrittura fallita, P1 solo in memoria
        // Scheda B libera spazio e salva la sua lapide
        failWith = null;
        data.set(mod.PENDING_DELETES_KEY, JSON.stringify(['P2']));

        mod.removePendingDelete('P1'); // A toglie P1: deve scrivere ['P2'], non []
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['P2']);
        expect(mod.getPendingDeletes()).toEqual(['P2']);
        expect(safe.hasCustomSaveError()).toBe(false);
    });

    it('due schede: «Riprova» di A fonde i suoi id con quelli scritti nel frattempo da B', () => {
        failWith = quotaError();
        mod.addPendingDelete('P1');
        failWith = null;
        data.set(mod.PENDING_DELETES_KEY, JSON.stringify(['P2']));

        safe.retryCustomSaves();
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!).sort()).toEqual(['P1', 'P2']);
        expect(safe.hasCustomSaveError()).toBe(false);
        expect(mod.getPendingDeletes().sort()).toEqual(['P1', 'P2']);
    });

    it('due schede: stessa fusione per la coda dei salvataggi (aggiunta, rimozione e riprova)', () => {
        failWith = quotaError();
        mod.addPendingSave('S1');
        failWith = null;
        data.set(mod.PENDING_SAVES_KEY, JSON.stringify(['S2']));
        mod.addPendingSave('S3'); // scrittura riuscita: unione di storage e delta
        expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY)!).sort()).toEqual(['S1', 'S2', 'S3']);

        failWith = quotaError();
        mod.removePendingSave('S1');
        failWith = null;
        data.set(mod.PENDING_SAVES_KEY, JSON.stringify(['S2', 'S3', 'S4']));
        safe.retryCustomSaves(); // rimozione mirata: S1 non c'e', S4 (di B) resta
        expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY)!).sort()).toEqual(['S2', 'S3', 'S4']);
    });

    it('senza errori la coda vuota rimuove la chiave (comportamento invariato)', () => {
        mod.addPendingSave('x');
        expect(data.has(mod.PENDING_SAVES_KEY)).toBe(true);
        mod.removePendingSave('x');
        expect(data.has(mod.PENDING_SAVES_KEY)).toBe(false);
        expect(safe.hasCustomSaveError()).toBe(false);
    });

    it('clearLocalCharacters (logout) con lo storage ancora pieno: svuotare l\'archivio libera lo spazio, le code si azzerano e il nuovo account non vede avvisi', () => {
        // Archivio grosso che riempie la quota: le code non ci stanno
        data.set(mod.CHARACTERS_STORAGE_KEY, 'x'.repeat(100));
        quotaLimit = 100;
        mod.addPendingDelete('a');
        mod.addPendingSave('x');
        expect(safe.getFailedCustomKeys().sort()).toEqual([mod.PENDING_DELETES_KEY, mod.PENDING_SAVES_KEY].sort());

        // Nessun azzeramento della quota: e' clearLocalCharacters a liberare lo spazio (rimuove l'archivio prima delle code)
        mod.clearLocalCharacters();
        expect(data.has(mod.CHARACTERS_STORAGE_KEY)).toBe(false);
        expect(mod.getPendingDeletes()).toEqual([]);
        expect(mod.getPendingSaves()).toEqual([]);
        expect(safe.hasCustomSaveError()).toBe(false);
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY) ?? '[]')).toEqual([]);
        expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY) ?? '[]')).toEqual([]);
    });

    it('clearLocalCharacters con lo storage che continua a rifiutare tutto: code vuote e chiavi tolte dalle fallite (B608 seguito: forgetFailedCustomKey)', () => {
        failWith = quotaError();
        mod.addPendingDelete('a');
        mod.addPendingSave('x');
        expect(safe.getFailedCustomKeys().sort()).toEqual([mod.PENDING_DELETES_KEY, mod.PENDING_SAVES_KEY].sort());
        mod.clearLocalCharacters();
        expect(mod.getPendingDeletes()).toEqual([]);
        expect(mod.getPendingSaves()).toEqual([]);
        // Il nuovo account non eredita ne' l'avviso ne' una riprova pendente della scrittura fallita del vecchio
        expect(safe.getFailedCustomKeys()).toEqual([]);
        expect(safe.hasCustomSaveError()).toBe(false);

        // Lo storage torna disponibile e parte la riprova: non c'e' piu' nulla da riscrivere
        failWith = null;
        safe.retryCustomSaves();
        expect(data.has(mod.PENDING_DELETES_KEY)).toBe(false);
        expect(data.has(mod.PENDING_SAVES_KEY)).toBe(false);
        expect(mod.getPendingDeletes()).toEqual([]);
        expect(mod.getPendingSaves()).toEqual([]);

        // Il nuovo account parte pulito: solo i suoi id, nessuno del vecchio
        mod.addPendingDelete('b');
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['b']);
    });

    it('clearLocalCharacters: una scrittura fallita della coda dopo il logout (nuovo account) torna normale, senza id del vecchio account', () => {
        failWith = quotaError();
        mod.addPendingDelete('old');
        mod.clearLocalCharacters();
        // Nuovo account, storage ancora pieno: la sua coda in memoria contiene solo i suoi id
        mod.addPendingDelete('new');
        expect(mod.getPendingDeletes()).toEqual(['new']);
        failWith = null;
        safe.retryCustomSaves();
        expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['new']);
        expect(safe.hasCustomSaveError()).toBe(false);
    });

    describe('ora originale della cancellazione nella coda (formato retrocompatibile)', () => {
        const T0 = '2026-05-01T10:00:00.000Z';
        const T1 = '2026-05-02T12:00:00.000Z';

        /** Il lettore della versione precedente (readStoredIds): tiene solo le stringhe e riscrive la coda da quelle. */
        const oldReaderRewrite = (key: string, drop?: string): void => {
            const parsed: unknown = JSON.parse(data.get(key) ?? '[]');
            const ids = (Array.isArray(parsed) ? parsed : []).filter((v): v is string => typeof v === 'string' && v !== drop);
            data.set(key, JSON.stringify(ids));
        };
        const storedTimes = (): Record<string, string> => JSON.parse(data.get(mod.PENDING_DELETE_TIMES_KEY) ?? '{}');

        it('con l\'ora: la coda resta un array di stringhe, l\'ora sta nella chiave separata e si recupera', () => {
            mod.addPendingDelete('a', T0);
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a']);
            expect(storedTimes()).toEqual({ a: T0 });
            expect(mod.getPendingDeletes()).toEqual(['a']);
            expect(mod.getPendingDeleteTime('a')).toBe(T0);
        });

        it('coda scritta col formato nuovo, riletta e riscritta dal lettore vecchio: l\'id resta e l\'ora si recupera ancora', () => {
            mod.addPendingDelete('a', T0);
            mod.addPendingDelete('b', T1);
            oldReaderRewrite(mod.PENDING_DELETES_KEY);
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a', 'b']);
            expect(mod.getPendingDeletes()).toEqual(['a', 'b']);
            expect(mod.getPendingDeleteTime('a')).toBe(T0);
            expect(mod.getPendingDeleteTime('b')).toBe(T1);
        });

        it('il lettore vecchio toglie un id (cancellazione confermata da lui): l\'ora rimasta non conta e non torna con un id riaggiunto senza ora', () => {
            mod.addPendingDelete('a', T0);
            mod.addPendingDelete('b', T1);
            oldReaderRewrite(mod.PENDING_DELETES_KEY, 'a');
            expect(mod.getPendingDeletes()).toEqual(['b']);
            expect(mod.getPendingDeleteTime('a')).toBeUndefined();
            mod.addPendingDelete('a'); // riaggiunto senza ora
            expect(mod.getPendingDeleteTime('a')).toBeUndefined();
            // alla prima scrittura la chiave delle ore si ripulisce degli id usciti dalla coda
            expect(storedTimes()).toEqual({ b: T1 });
        });

        it('migrazione dal formato { id, at } della versione intermedia: letto con l\'ora, riscritto come id + ora separata', () => {
            data.set(mod.PENDING_DELETES_KEY, JSON.stringify([{ id: 'a', at: T0 }, 'plain']));
            expect(mod.getPendingDeletes()).toEqual(['a', 'plain']);
            expect(mod.getPendingDeleteTime('a')).toBe(T0);
            mod.addPendingDelete('c', T1);
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a', 'plain', 'c']);
            expect(storedTimes()).toEqual({ a: T0, c: T1 });
        });

        it('senza ora: la voce resta una stringa (come prima) e l\'ora non c\'e\'', () => {
            mod.addPendingDelete('a');
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a']);
            expect(mod.getPendingDeleteTime('a')).toBeUndefined();
        });

        it('coda vecchia di soli id: letta senza errori; aggiungere una voce con ora non altera le vecchie', () => {
            data.set(mod.PENDING_DELETES_KEY, JSON.stringify(['old1', 'old2']));
            expect(mod.getPendingDeletes()).toEqual(['old1', 'old2']);
            expect(mod.getPendingDeleteTime('old1')).toBeUndefined();
            mod.addPendingDelete('new', T0);
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['old1', 'old2', 'new']);
            expect(mod.getPendingDeleteTime('new')).toBe(T0);
            expect(mod.getPendingDeleteTime('old1')).toBeUndefined();
        });

        it('voci malformate ({} senza id, numeri) ignorate, ora non testuale ignorata', () => {
            data.set(mod.PENDING_DELETES_KEY, JSON.stringify(['ok', { at: T0 }, 7, null, { id: 'b', at: 5 }, { id: 'c', at: T1 }]));
            expect(mod.getPendingDeletes()).toEqual(['ok', 'b', 'c']);
            expect(mod.getPendingDeleteTime('b')).toBeUndefined();
            expect(mod.getPendingDeleteTime('c')).toBe(T1);
        });

        it('un id gia\' in coda conserva l\'ora originale quando viene riaggiunto con un\'ora nuova', () => {
            mod.addPendingDelete('a', T0);
            mod.addPendingDelete('a', T1);
            expect(mod.getPendingDeleteTime('a')).toBe(T0);
            expect(storedTimes()).toEqual({ a: T0 });
        });

        it('togliere l\'id toglie anche l\'ora; riaggiungerlo parte dall\'ora nuova', () => {
            mod.addPendingDelete('a', T0);
            mod.removePendingDelete('a');
            expect(mod.getPendingDeleteTime('a')).toBeUndefined();
            mod.addPendingDelete('a', T1);
            expect(mod.getPendingDeleteTime('a')).toBe(T1);
        });

        it('scrittura fallita (quota): l\'ora resta in memoria e la riprova la scrive', () => {
            failWith = quotaError();
            mod.addPendingDelete('a', T0);
            expect(mod.getPendingDeleteTime('a')).toBe(T0);
            failWith = null;
            safe.retryCustomSaves();
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a']);
            expect(storedTimes()).toEqual({ a: T0 });
            expect(mod.getPendingDeleteTime('a')).toBe(T0);
        });

        it('scrittura delle sole ore fallita (quota piena sulla seconda chiave): gli id sono scritti, l\'ora resta in memoria e compare nell\'avviso', () => {
            quotaLimit = 12; // basta per ["a"], non per {"a":"<ISO>"}
            mod.addPendingDelete('a', T0);
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a']);
            expect(data.has(mod.PENDING_DELETE_TIMES_KEY)).toBe(false);
            expect(safe.getFailedCustomKeys()).toContain(mod.PENDING_DELETE_TIMES_KEY);
            expect(mod.getPendingDeleteTime('a')).toBe(T0);
            quotaLimit = null;
            safe.retryCustomSaves();
            expect(storedTimes()).toEqual({ a: T0 });
            expect(safe.hasCustomSaveError()).toBe(false);
        });

        it('due schede: le ore scritte dall\'altra scheda si conservano quando questa aggiunge o toglie un id', () => {
            data.set(mod.PENDING_DELETES_KEY, JSON.stringify(['P2']));
            data.set(mod.PENDING_DELETE_TIMES_KEY, JSON.stringify({ P2: T0 }));
            mod.addPendingDelete('P1', T1);
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['P2', 'P1']);
            expect(storedTimes()).toEqual({ P2: T0, P1: T1 });
            mod.removePendingDelete('P1');
            expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['P2']);
            expect(storedTimes()).toEqual({ P2: T0 });
        });

        it('coda svuotata: anche la chiave delle ore sparisce', () => {
            mod.addPendingDelete('a', T0);
            mod.removePendingDelete('a');
            expect(data.has(mod.PENDING_DELETES_KEY)).toBe(false);
            expect(data.has(mod.PENDING_DELETE_TIMES_KEY)).toBe(false);
        });

        describe('cancellazioni non confermate e logout (parcheggio per account)', () => {
            it('clearLocalCharacters con l\'account: la coda si svuota, le cancellazioni (con l\'ora) restano per quell\'account', () => {
                mod.addPendingDelete('a', T0);
                mod.addPendingDelete('b');
                mod.clearLocalCharacters({ ownerUid: 'u1' });
                expect(mod.getPendingDeletes()).toEqual([]);
                expect(data.has(mod.PENDING_DELETES_KEY)).toBe(false);
                expect(data.has(mod.PENDING_DELETE_TIMES_KEY)).toBe(false);
                expect(JSON.parse(data.get(mod.PARKED_DELETES_KEY)!)).toEqual({ u1: { a: T0, b: '' } });
            });

            it('senza l\'account (logout senza uid noto) le cancellazioni si scartano come prima', () => {
                mod.addPendingDelete('a', T0);
                mod.clearLocalCharacters();
                expect(data.has(mod.PARKED_DELETES_KEY)).toBe(false);
            });

            it('un altro account che accede non le vede; lo stesso account le ritrova con l\'ora originale', () => {
                mod.addPendingDelete('a', T0);
                mod.addPendingDelete('b');
                mod.clearLocalCharacters({ ownerUid: 'u1' });

                expect(mod.getParkedDeletes('u2')).toEqual([]);
                expect(mod.getPendingDeletes()).toEqual([]);

                // Leggere il parcheggio non lo svuota e non tocca la coda: serve il controllo del cloud prima
                expect(mod.getParkedDeletes('u1')).toEqual([{ id: 'a', at: T0 }, { id: 'b' }]);
                expect(mod.getPendingDeletes()).toEqual([]);
                expect(JSON.parse(data.get(mod.PARKED_DELETES_KEY)!)).toEqual({ u1: { a: T0, b: '' } });

                expect(mod.commitParkedDelete('u1', 'a')).toBe(true);
                expect(mod.commitParkedDelete('u1', 'b')).toBe(true);
                expect(mod.getPendingDeletes().sort()).toEqual(['a', 'b']);
                expect(mod.getPendingDeleteTime('a')).toBe(T0);
                expect(mod.getPendingDeleteTime('b')).toBeUndefined();
                expect(data.has(mod.PARKED_DELETES_KEY)).toBe(false);
            });

            it('dropParkedDelete toglie la voce dal parcheggio senza metterla in coda', () => {
                mod.addPendingDelete('a', T0);
                mod.addPendingDelete('b', T1);
                mod.clearLocalCharacters({ ownerUid: 'u1' });
                mod.dropParkedDelete('u1', 'a');
                expect(mod.getPendingDeletes()).toEqual([]);
                expect(JSON.parse(data.get(mod.PARKED_DELETES_KEY)!)).toEqual({ u1: { b: T1 } });
                mod.dropParkedDelete('u1', 'b');
                expect(data.has(mod.PARKED_DELETES_KEY)).toBe(false);
                expect(mod.commitParkedDelete('u1', 'a')).toBe(false); // gia' tolta: niente da mettere in coda
            });

            it('coda solo in memoria (quota piena) e poi dropParkedDelete: la lapide vecchia esce anche dalla coda, non va scritta sopra la copia piu\' recente', () => {
                data.set(mod.PARKED_DELETES_KEY, JSON.stringify({ u1: { a: T0 } }));
                quotaLimit = 5; // nemmeno ["a"] ci sta
                expect(mod.commitParkedDelete('u1', 'a')).toBe(true);
                expect(mod.getPendingDeletes()).toEqual(['a']);
                // Al giro dopo il cloud ha una copia modificata dopo T0: la voce si dimentica e la coda in memoria non la riporta
                mod.dropParkedDelete('u1', 'a');
                expect(mod.getPendingDeletes()).toEqual([]);
                expect(mod.getPendingDeleteTime('a')).toBeUndefined();
                expect(data.has(mod.PARKED_DELETES_KEY)).toBe(false);
            });

            it('dropParkedDelete non tocca una cancellazione dell\'utente con un\'altra ora (stesso id in coda)', () => {
                data.set(mod.PARKED_DELETES_KEY, JSON.stringify({ u1: { a: T0 } }));
                mod.addPendingDelete('a', T1);
                mod.dropParkedDelete('u1', 'a');
                expect(mod.getPendingDeletes()).toEqual(['a']);
                expect(mod.getPendingDeleteTime('a')).toBe(T1);
                expect(data.has(mod.PARKED_DELETES_KEY)).toBe(false);
            });

            it('le cancellazioni di due account restano separate nel parcheggio', () => {
                mod.addPendingDelete('a', T0);
                mod.clearLocalCharacters({ ownerUid: 'u1' });
                mod.addPendingDelete('z', T1);
                mod.clearLocalCharacters({ ownerUid: 'u2' });
                expect(JSON.parse(data.get(mod.PARKED_DELETES_KEY)!)).toEqual({ u1: { a: T0 }, u2: { z: T1 } });
                mod.commitParkedDelete('u2', 'z');
                expect(JSON.parse(data.get(mod.PARKED_DELETES_KEY)!)).toEqual({ u1: { a: T0 } });
            });

            it('storage pieno al logout: svuotare l\'archivio libera lo spazio e il parcheggio si scrive', () => {
                data.set(mod.CHARACTERS_STORAGE_KEY, 'x'.repeat(80));
                mod.addPendingDelete('a', T0);
                quotaLimit = 130; // pieno finche' l'archivio c'e'
                mod.clearLocalCharacters({ ownerUid: 'u1' });
                expect(JSON.parse(data.get(mod.PARKED_DELETES_KEY)!)).toEqual({ u1: { a: T0 } });
            });

            it('contenuto del parcheggio illeggibile o malformato: ignorato senza errori', () => {
                data.set(mod.PARKED_DELETES_KEY, '{oops');
                expect(mod.getParkedDeletes('u1')).toEqual([]);
                data.set(mod.PARKED_DELETES_KEY, JSON.stringify({ u1: 'no', u2: [1] }));
                expect(mod.getParkedDeletes('u1')).toEqual([]);
                expect(mod.commitParkedDelete('u1', 'a')).toBe(false);
            });

            it('quota piena al ripristino: la coda e\' solo in memoria, il parcheggio NON si svuota (una ricarica non perde la cancellazione)', () => {
                data.set(mod.PARKED_DELETES_KEY, JSON.stringify({ u1: { a: T0 } }));
                quotaLimit = 5; // nemmeno ["a"] ci sta
                expect(mod.commitParkedDelete('u1', 'a')).toBe(true); // in coda (memoria) per questo sync
                expect(mod.getPendingDeletes()).toEqual(['a']);
                expect(data.has(mod.PENDING_DELETES_KEY)).toBe(false);
                expect(JSON.parse(data.get(mod.PARKED_DELETES_KEY)!)).toEqual({ u1: { a: T0 } });

                // Ricarica prima della riprova: la coda in memoria e' persa, il parcheggio la restituisce
                mod._resetCharacterStorageForTests();
                safe._resetSafeStorageForTests();
                quotaLimit = null;
                expect(mod.commitParkedDelete('u1', 'a')).toBe(true);
                expect(JSON.parse(data.get(mod.PENDING_DELETES_KEY)!)).toEqual(['a']);
                expect(mod.getPendingDeleteTime('a')).toBe(T0);
                expect(data.has(mod.PARKED_DELETES_KEY)).toBe(false);
            });
        });

        it('la coda dei salvataggi non ha ore: resta un array di stringhe', () => {
            mod.addPendingSave('x');
            expect(JSON.parse(data.get(mod.PENDING_SAVES_KEY)!)).toEqual(['x']);
        });
    });
});
