/**
 * Il Firestore finto si comporta come l'SDK e come firestore.rules nei casi da cui dipendono le prove della sessione. Senza queste, una prova
 * verde sulla vendita divisa potrebbe dare per buona un'app che col server vero si blocca.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { moduloAuth, moduloFirestore as fs, rete } from './firestoreFintoTestUtils';

const TAVOLO = 'gmSessions/TAVOLO01';
const dono = (uid: string, id = 'coin_vendita-1') => fs.doc({}, 'gmSessions', 'TAVOLO01', 'members', uid, 'gifts', id);
const monete = (copper: number, da = 'io', id = 'coin_vendita-1') =>
    ({ id, copper, fromUid: da, fromName: 'Valeros', createdAt: fs.serverTimestamp(), updatedAt: fs.serverTimestamp() });
const oggetto = (id = 'tesoro-1') => ({ id, item: { name: 'Dagger' }, fromName: 'GM', createdAt: fs.serverTimestamp(), updatedAt: fs.serverTimestamp() });
const rame = (uid: string) => rete.raccolta(`${TAVOLO}/members/${uid}/gifts`).map(d => d.dati.copper);
/** Il documento del giocatore collegato, che puo' scrivere e leggere. */
const mio = () => fs.doc({}, TAVOLO, 'members', 'io');
const segna = (hp: number) => fs.updateDoc(mio(), { hp, updatedAt: fs.serverTimestamp() });
const giro = async () => { for (let i = 0; i < 3; i++) await new Promise(r => setTimeout(r, 0)); };
/** Com'e' finita una scrittura: 'attesa' se nessuno ha risposto. */
function esito(promessa: Promise<unknown>) {
    const e = { stato: 'attesa' };
    promessa.then(() => { e.stato = 'riuscita'; }, (err: { code: string }) => { e.stato = err.code; });
    return e;
}
function gruppo(...quote: [string, number][]) {
    const batch = fs.writeBatch();
    quote.forEach(([uid, copper]) => batch.set(dono(uid), monete(copper)));
    return batch.commit();
}

beforeEach(() => {
    rete.azzera();
    rete.scrivi(TAVOLO, { gmUid: 'gm' });
    for (const uid of ['io', 'kyra', 'merisiel']) rete.scrivi(`${TAVOLO}/members/${uid}`, { uid });
    rete.entra('io');
});

describe('validazione locale prima della coda', () => {
    it.each([[[[1], []]], [[{ valore: undefined }]], [[undefined]]])('rifiuta %j anche negli aggiornamenti e nei gruppi', async valore => {
        const errore = { name: 'FirebaseError', code: 'invalid-argument' };
        const dati = { interno: { valore } };
        const campo = new fs.FieldPath('a', 'b');
        expect(() => fs.setDoc(mio(), dati)).toThrowError(expect.objectContaining(errore));
        expect(() => fs.updateDoc(mio(), dati)).toThrowError(expect.objectContaining(errore));
        expect(() => fs.updateDoc(mio(), campo, valore)).toThrowError(expect.objectContaining(errore));
        expect(() => fs.updateDoc(mio(), 'a', fs.arrayUnion(...valore))).toThrowError(expect.objectContaining(errore));
        expect(() => fs.writeBatch().set(mio(), dati)).toThrowError(expect.objectContaining(errore));
        expect(() => fs.writeBatch().update(mio(), dati)).toThrowError(expect.objectContaining(errore));
        for (const metodo of ['set', 'update'] as const) {
            await expect(fs.runTransaction({}, async tx => {
                (tx as Record<typeof metodo, (r: unknown, d: unknown) => void>)[metodo](mio(), dati);
            })).rejects.toMatchObject(errore);
        }
        expect(rete.tentativi).toHaveLength(0);
    });

    it('una mappa tra due elenchi è valida', async () => {
        await fs.updateDoc(mio(), { righe: [{ valori: [null, 1] }], updatedAt: fs.serverTimestamp() });
    });
});

describe('senza rete', () => {
    it('un gruppo non fallisce: aspetta, e parte quando la rete torna', async () => {
        rete.stacca();
        const e = esito(gruppo(['kyra', 41], ['merisiel', 41]));
        await giro();
        expect([e.stato, rame('kyra'), rame('merisiel')]).toEqual(['attesa', [], []]);
        rete.riattacca();
        await giro();
        expect([e.stato, rame('kyra'), rame('merisiel')]).toEqual(['riuscita', [41], [41]]);
    });

    it('dopo una ricarica la coda c\'e\' ancora e viene scritta, ma chi aspettava la risposta non la riceve', async () => {
        rete.stacca();
        const e = esito(gruppo(['kyra', 41]));
        rete.ricarica();
        await giro();
        expect(rame('kyra')).toEqual([]);
        rete.riattacca();
        await giro();
        expect([e.stato, rame('kyra')]).toEqual(['attesa', [41]]);
    });

    it.each([['setDoc', () => fs.setDoc(dono('kyra'), monete(5))], ['deleteDoc', () => fs.deleteDoc(dono('io'))], ['updateDoc', () => segna(2)]])(
        'anche %s aspetta', async (_nome, scrivi) => {
            rete.stacca();
            const e = esito(scrivi());
            await giro();
            expect(e.stato).toBe('attesa');
            rete.riattacca();
            await giro();
            expect(e.stato).toBe('riuscita');
        });

    it('la coda va in ordine: una scrittura ferma trattiene quelle dopo, ma non quelle degli altri', async () => {
        rete.guasta('commit', 'appeso');
        const primo = esito(gruppo(['kyra', 41]));
        const secondo = esito(segna(2));
        rete.entra('gm');
        const delGm = esito(fs.setDoc(dono('io', 'tesoro-1'), oggetto()));
        rete.entra('io');
        await giro();
        expect([primo.stato, secondo.stato, delGm.stato]).toEqual(['attesa', 'attesa', 'riuscita']);
        rete.sblocca();
        await giro();
        expect([primo.stato, secondo.stato]).toEqual(['riuscita', 'riuscita']);
    });

    it('una transazione fallisce subito e non resta in coda', async () => {
        rete.stacca();
        const e = esito(fs.runTransaction({}, async t => { (t as { set: typeof fs.setDoc }).set(dono('kyra'), monete(5)); }));
        await giro();
        expect(e.stato).toBe('unavailable');
        rete.riattacca();
        await giro();
        expect(rame('kyra')).toEqual([]);
    });
});

describe('transazioni', () => {
    it('il salvataggio della scheda termina anche a orologio del turno fermo', async () => {
        const pg = fs.doc({}, 'users', 'io', 'characters', 'valeros');
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        try {
            const invio = esito(fs.runTransaction({}, async t => {
                const tx = t as { get: typeof fs.getDoc; set: typeof fs.setDoc };
                await tx.get(pg);
                tx.set(pg, { name: 'Valeros' });
            }));
            expect(invio.stato).toBe('attesa');
            // Lascia terminare le promesse senza far avanzare gli orologi del client.
            await new Promise<void>(resolve => setImmediate(resolve));
            expect(rete.tentativi.map(t => t.op)).toEqual(['transazione-scheda']);
            expect(invio.stato).toBe('riuscita');
            expect(rete.leggi('users/io/characters/valeros')).toEqual({ name: 'Valeros' });
        } finally { vi.useRealTimers(); }
    });

    const con = (lavoro: (t: { set: (r: unknown, d: unknown) => void }) => void) => fs.runTransaction({}, async t => { lavoro(t as never); });
    it('se il lavoro lancia un errore non resta scritto nulla', async () => {
        await expect(con(t => { t.set(dono('kyra'), monete(5)); throw new Error('ripensamento'); })).rejects.toThrow('ripensamento');
        expect(rame('kyra')).toEqual([]);
    });
    it('se le regole rifiutano una scrittura non resta scritta nemmeno l\'altra', async () => {
        await expect(con(t => { t.set(dono('kyra'), monete(5)); t.set(dono('io'), monete(5)); })).rejects.toMatchObject({ code: 'permission-denied' });
        expect(rame('kyra')).toEqual([]);
    });
    it('puo\' scrivere e perdere la risposta', async () => {
        rete.guasta('transazione', 'scrive-e-tace');
        const unica = fs.runTransaction({}, async t => { (t as { set: typeof fs.setDoc }).set(dono('kyra'), monete(5)); }, { maxAttempts: 1 });
        await expect(unica).rejects.toMatchObject({ code: 'unavailable' });
        expect(rame('kyra')).toEqual([5]);
    });
    describe('tentativi (`maxAttempts`, 5 se non si dice niente)', () => {
        const manda = (opzioni?: { maxAttempts: number }) => esito(fs.runTransaction({}, async t => { (t as { set: typeof fs.setDoc }).set(dono('kyra'), monete(5)); }, opzioni));
        it('persa la risposta la ripete da sola, e chi l\'ha mandata la crede riuscita; con un solo tentativo resta il dubbio', async () => {
            rete.guasta('transazione', 'scrive-e-tace');
            const normale = manda();
            await giro();
            expect([normale.stato, rete.tentativiDi('transazione').length]).toEqual(['riuscita', 2]);
            rete.guasta('transazione', 'scrive-e-tace');
            const unica = manda({ maxAttempts: 1 });
            await giro();
            expect([unica.stato, rete.tentativiDi('transazione').length, rame('kyra')]).toEqual(['unavailable', 3, [5]]);
        });
        it.each([[undefined, 'permission-denied'], [{ maxAttempts: 1 }, 'unavailable']])(
            'il secondo tentativo rifiutato nasconde che il primo aveva scritto (%j)', async (opzioni, codice) => {
                let volte = 0;
                rete.guasta('transazione', 'scrive-e-tace');
                await expect(fs.runTransaction({}, async t => {
                    if (++volte === 2) rete.rifiuta('transazione');
                    (t as { set: typeof fs.setDoc }).set(dono('kyra'), monete(5));
                }, opzioni)).rejects.toMatchObject({ code: codice });
                expect(rame('kyra')).toEqual([5]);
            });
        it('un rifiuto o un errore del lavoro non si ripetono; senza rete finisce i tentativi e fallisce', async () => {
            rete.guasta('transazione', 'negato');
            const negata = manda();
            await giro();
            expect([negata.stato, rete.tentativiDi('transazione').length]).toEqual(['permission-denied', 1]);
            let volte = 0;
            await expect(fs.runTransaction({}, async () => { volte++; throw new Error('ripensamento'); })).rejects.toThrow('ripensamento');
            expect(volte).toBe(1);
            const conta = async () => { volte++; };
            volte = 0;
            rete.guasta('transazione', 'senza-rete');
            await expect(fs.runTransaction({}, conta)).rejects.toMatchObject({ code: 'unavailable' });
            expect(volte).toBe(5);
            rete.stacca();
            await expect(fs.runTransaction({}, conta, { maxAttempts: 2 })).rejects.toMatchObject({ code: 'unavailable' });
            expect(volte).toBe(7);
        });
        it('persa la risposta insieme alla rete, i tentativi finiscono e resta il dubbio anche a chi ne ha cinque', async () => {
            rete.guasta('transazione', 'scrive-e-cade');
            let volte = 0;
            await expect(fs.runTransaction({}, async t => {
                volte++;
                (t as { set: typeof fs.setDoc }).set(dono('kyra'), monete(5));
            })).rejects.toMatchObject({ code: 'unavailable' });
            expect([volte, rame('kyra')]).toEqual([5, [5]]);
            // Il guasto finisce con la transazione
            const dopo = manda();
            await giro();
            expect(dopo.stato).toBe('riuscita');
        });
        it.each(['set', 'update', 'delete', 'commit'] as const)('i guasti delle sole transazioni, chiesti per «%s», fermano la prova invece di non fare niente', op => {
            for (const guasto of ['scrive-e-cade', 'appeso-altrove'] as const) expect(() => rete.guasta(op, guasto)).toThrow(`«${guasto}» vale solo per le transazioni, non per «${op}»`);
        });
        it('meno di un tentativo e\' un errore dell\'app', async () => {
            await expect(fs.runTransaction({}, async () => undefined, { maxAttempts: 0 })).rejects.toMatchObject({ code: 'invalid-argument' });
        });
    });
    it('appesa: scrive e risponde allo sblocco, fallisce se intanto la rete e\' caduta', async () => {
        rete.guasta('transazione', 'appeso');
        const prima = esito(con(t => t.set(dono('kyra'), monete(5))));
        await giro();
        expect([prima.stato, rame('kyra')]).toEqual(['attesa', []]);
        rete.sblocca();
        await giro();
        expect([prima.stato, rame('kyra')]).toEqual(['riuscita', [5]]);

        rete.guasta('transazione', 'appeso');
        const seconda = esito(con(t => t.set(dono('merisiel'), monete(5))));
        await giro();
        rete.stacca();
        rete.sblocca();
        await giro();
        expect([seconda.stato, rame('merisiel')]).toEqual(['unavailable', []]);
    });
    it('appesa: la pagina di chi l\'ha mandata non scrive, non legge e non ascolta finche\' il server non risponde; gli altri si\'', async () => {
        const hp = () => rete.leggi(`${TAVOLO}/members/io`)!.hp;
        const visti: unknown[] = [];
        fs.onSnapshot(mio(), (foto: unknown) => { visti.push((foto as { data: () => { hp?: number } }).data().hp); });
        await giro();
        rete.guasta('transazione', 'appeso');
        const prima = esito(con(t => t.set(dono('kyra'), monete(5))));
        await giro();
        const dopo = [segna(2), gruppo(['merisiel', 5]), fs.getDoc(mio()), con(t => t.set(dono('kyra', 'coin_vendita-2'), monete(7, 'io', 'coin_vendita-2')))].map(esito);
        let nuovo = 'niente';
        fs.onSnapshot(mio(), () => { nuovo = 'visto'; });
        rete.entra('gm');
        await fs.setDoc(dono('io', 'tesoro-1'), oggetto());
        rete.scrivi(`${TAVOLO}/members/nuovo`, { uid: 'nuovo' });
        await giro();
        expect([prima, ...dopo].map(e => e.stato)).toEqual(Array(5).fill('attesa'));
        expect([hp(), rame('merisiel'), nuovo, visti]).toEqual([undefined, [], 'niente', [undefined]]);
        rete.sblocca();
        await giro();
        expect([prima, ...dopo].map(e => e.stato)).toEqual(Array(5).fill('riuscita'));
        // Due volte: prima la scrittura in coda, poi la stessa con l'ora del server
        expect([hp(), rame('kyra'), rame('merisiel'), nuovo, visti]).toEqual([2, [5, 7], [5], 'visto', [undefined, 2, 2]]);
    });
    it('appesa e pagina ricaricata: puo\' ancora arrivare al server, ma nessuno riceve la conferma; quello che aspettava e\' perso', async () => {
        rete.guasta('transazione', 'appeso');
        const e = esito(con(t => t.set(dono('kyra'), monete(5))));
        await giro();
        const persa = esito(segna(2));
        let avvisi = 0;
        fs.onSnapshot(mio(), () => { avvisi++; });
        rete.ricarica();
        // La pagina nuova non aspetta la transazione di quella vecchia
        await fs.setDoc(dono('merisiel'), monete(5));
        expect([e.stato, rame('kyra')]).toEqual(['attesa', []]);
        rete.guasta('transazione', 'appeso');
        const nuova = esito(con(t => t.set(dono('merisiel', 'coin_vendita-2'), monete(7, 'io', 'coin_vendita-2'))));
        await giro();
        rete.sblocca();
        await giro();
        expect([e.stato, persa.stato, nuova.stato]).toEqual(['attesa', 'attesa', 'riuscita']);
        expect([rame('kyra'), rame('merisiel'), rete.leggi(`${TAVOLO}/members/io`)!.hp, avvisi]).toEqual([[5], [5, 7], undefined, 0]);
    });
    it('appesa in un\'altra scheda: questa va avanti e, anche ricaricata, non toglie la risposta all\'altra', async () => {
        rete.guasta('transazione', 'appeso-altrove');
        const e = esito(con(t => t.set(dono('kyra'), monete(5))));
        await giro();
        await con(t => t.set(dono('merisiel'), monete(5)));
        rete.ricarica();
        await giro();
        expect([e.stato, rame('kyra'), rame('merisiel')]).toEqual(['attesa', [], [5]]);
        rete.sblocca();
        await giro();
        expect([e.stato, rame('kyra')]).toEqual(['riuscita', [5]]);
    });
    it.each([false, true])('`rifiuta` vale anche per le transazioni, finche\' la prova non accetta (appesa: %s)', async appesa => {
        const manda = async () => {
            if (appesa) rete.guasta('transazione', 'appeso');
            const e = esito(con(t => t.set(dono('kyra'), monete(5))));
            await giro();
            rete.sblocca();
            await giro();
            return e.stato;
        };
        rete.rifiuta('transazione', 'coin_altra-9');
        expect(await manda()).toBe('riuscita');
        rete.rifiuta('transazione', 'coin_vendita-1');
        expect([await manda(), await manda()]).toEqual(['permission-denied', 'permission-denied']);
        rete.accetta();
        expect(await manda()).toBe('riuscita');
    });
});

describe('regole dei doni, uguali per scrittura singola, gruppo e transazione', () => {
    const modi: [string, (uid: string, dati: ReturnType<typeof monete>) => Promise<unknown>][] = [
        ['singola', (uid, dati) => fs.setDoc(dono(uid), dati)],
        ['gruppo', (uid, dati) => { const b = fs.writeBatch(); b.set(dono(uid), dati); return b.commit(); }],
        ['transazione', (uid, dati) => fs.runTransaction({}, async t => { (t as { set: typeof fs.setDoc }).set(dono(uid), dati); })],
    ];
    it.each(modi)('%s: un dono di monete si rimanda uguale, non con un altro importo ne\' da un altro', async (_nome, scrivi) => {
        await scrivi('kyra', monete(41));
        await scrivi('kyra', monete(41));
        await expect(scrivi('kyra', monete(83))).rejects.toMatchObject({ code: 'permission-denied' });
        rete.entra('merisiel');
        await expect(scrivi('kyra', monete(41, 'merisiel'))).rejects.toMatchObject({ code: 'permission-denied' });
        expect(rame('kyra')).toEqual([41]);
    });
    it.each(modi)('%s: niente monete a se stessi, a chi non e\' al tavolo, a nome d\'altri o a sessione in chiusura', async (_nome, scrivi) => {
        await expect(scrivi('io', monete(5))).rejects.toMatchObject({ code: 'permission-denied' });
        await expect(scrivi('nessuno', monete(5))).rejects.toMatchObject({ code: 'permission-denied' });
        await expect(scrivi('kyra', monete(5, 'gm'))).rejects.toMatchObject({ code: 'permission-denied' });
        rete.scrivi(TAVOLO, { gmUid: 'gm', deleting: true });
        await expect(scrivi('kyra', monete(5))).rejects.toMatchObject({ code: 'permission-denied' });
    });
    // firestore.rules, `gifts/{id}`: `item is map`, e di `effect` solo effectId, rank e choices con i loro limiti
    it('il dono del GM: l\'oggetto e\' una mappa, l\'effetto ha solo id, rango e scelte', async () => {
        rete.entra('gm');
        let n = 0;
        const manda = (contenuto: Record<string, unknown>) => {
            const id = `tesoro-${++n}`;
            return esito(fs.setDoc(dono('kyra', id), { id, ...contenuto, fromName: 'GM', createdAt: fs.serverTimestamp(), updatedAt: fs.serverTimestamp() }));
        };
        const venti = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`s${i}`, i]));
        const buoni = [
            { item: { name: 'Dagger' } }, { effect: { effectId: 'x' } }, { effect: { effectId: 'x'.repeat(64), rank: 0, choices: {} } },
            { effect: { effectId: 'bless', rank: 30, choices: venti } },
        ];
        const cattivi = [
            {}, { item: { name: 'Dagger' }, effect: { effectId: 'bless' } }, { item: 'Dagger' }, { item: ['Dagger'] }, { item: null },
            { effect: 'bless' }, { effect: null }, { effect: {} }, { effect: { effectId: '' } }, { effect: { effectId: 'x'.repeat(65) } }, { effect: { effectId: 7 } },
            { effect: { effectId: 'bless', rules: [] } }, { effect: { effectId: 'bless', rank: 1.5 } }, { effect: { effectId: 'bless', rank: -1 } },
            { effect: { effectId: 'bless', rank: 31 } }, { effect: { effectId: 'bless', rank: '3' } }, { effect: { effectId: 'bless', choices: [] } },
            { effect: { effectId: 'bless', choices: { ...venti, s20: 20 } } },
        ];
        const esiti = [...buoni, ...cattivi].map(manda);
        await giro();
        expect(esiti.slice(0, buoni.length).map(e => e.stato)).toEqual(buoni.map(() => 'riuscita'));
        expect(esiti.slice(buoni.length).map((e, i) => [cattivi[i], e.stato])).toEqual(cattivi.map(c => [c, 'permission-denied']));
    });
    it('nel gruppo un solo importo cambiato annulla tutto', async () => {
        await gruppo(['kyra', 41]);
        await expect(gruppo(['merisiel', 83], ['kyra', 83])).rejects.toMatchObject({ code: 'permission-denied' });
        expect([rame('kyra'), rame('merisiel')]).toEqual([[41], []]);
    });
    it('un oggetto lo manda solo il GM e non si riscrive nemmeno uguale; lo toglie solo chi lo riceve', async () => {
        await expect(fs.setDoc(dono('kyra', 'tesoro-1'), oggetto())).rejects.toMatchObject({ code: 'permission-denied' });
        rete.entra('gm');
        await fs.setDoc(dono('kyra', 'tesoro-1'), oggetto());
        await expect(fs.setDoc(dono('kyra', 'tesoro-1'), oggetto())).rejects.toMatchObject({ code: 'permission-denied' });
        await expect(fs.deleteDoc(dono('kyra', 'tesoro-1'))).rejects.toMatchObject({ code: 'permission-denied' });
        rete.entra('kyra');
        await fs.deleteDoc(dono('kyra', 'tesoro-1'));
        expect(rete.raccolta(`${TAVOLO}/members/kyra/gifts`)).toEqual([]);
    });
});

describe('regole degli altri documenti', () => {
    const adesso = () => ({ createdAt: fs.serverTimestamp(), updatedAt: fs.serverTimestamp() });
    const tocca = () => ({ updatedAt: fs.serverTimestamp() });
    const sotto = (...parti: string[]) => fs.doc({}, TAVOLO, ...parti);
    const tiro = (id: string, uid: string, visibility: string) => ({ id, uid, visibility, kind: 'initiative', total: 12, ...adesso() });
    const come = async (uid: string, lavoro: () => Promise<unknown>) => {
        if (uid) rete.entra(uid); else rete.esce();
        return lavoro().then(() => 'passa', (e: { code: string }) => e.code);
    };
    const NO = 'permission-denied';

    it('i dati di un account li legge e li scrive solo lui', async () => {
        const pg = () => fs.doc({}, 'users', 'io', 'characters', 'pg');
        const elenco = () => fs.getDocsFromServer(fs.collection({}, 'users', 'io', 'characters'));
        expect([await come('io', () => fs.setDoc(pg(), { id: 'pg' })), await come('io', elenco)]).toEqual(['passa', 'passa']);
        expect([await come('kyra', () => fs.setDoc(pg(), { id: 'pg' })), await come('kyra', elenco), await come('', elenco)]).toEqual([NO, NO, NO]);
    });

    it('il tavolo lo cambia solo il suo GM; senza GM ogni membro cambia solo l\'iniziativa', async () => {
        const cambia = (campi: object) => () => fs.updateDoc(fs.doc({}, TAVOLO), { ...campi, ...tocca() });
        expect([await come('gm', cambia({ round: 2 })), await come('io', cambia({ round: 3 })), await come('gm', cambia({ gmUid: 'io' }))]).toEqual(['passa', NO, NO]);
        rete.scrivi(TAVOLO, { gmUid: '', gmless: true });
        expect([await come('io', cambia({ round: 3 })), await come('io', cambia({ showRolls: false })), await come('estraneo', cambia({ round: 4 }))]).toEqual(['passa', NO, NO]);
        rete.scrivi(TAVOLO, { gmUid: 'gm', deleting: true });
        expect(await come('gm', cambia({ round: 2 }))).toBe(NO);
    });

    it('al tavolo ci si siede da soli, e solo il GM fa alzare qualcuno', async () => {
        const siedi = (uid: string) => () => fs.setDoc(sotto('members', uid), { uid, ...adesso() });
        expect([await come('nuovo', siedi('nuovo')), await come('nuovo', siedi('altro')), await come('gm', siedi('gm'))]).toEqual(['passa', NO, NO]);
        const alza = (uid: string) => () => fs.deleteDoc(sotto('members', uid));
        expect([await come('io', alza('io')), await come('io', alza('kyra')), await come('gm', alza('kyra'))]).toEqual([NO, NO, 'passa']);
    });

    it.each([['gmRolls', tiro('t1', 'gm', 'gm')], ['rollSecrets', { ...tiro('t1', 'gm', 'public'), initiativeSkill: 'stealth' }]])(
        '%s: un giocatore non lo legge, nemmeno in ascolto', async (raccolta, dati) => {
            expect(await come('gm', () => fs.setDoc(sotto(raccolta, 't1'), dati))).toBe('passa');
            const leggi = () => fs.getDocs(fs.collection({}, TAVOLO, raccolta));
            expect([await come('io', leggi), await come('gm', leggi)]).toEqual([NO, 'passa']);
            const visto: unknown[] = [];
            rete.entra('io');
            fs.onSnapshot(fs.collection({}, TAVOLO, raccolta), () => { visto.push('dati'); }, (e: { code: string }) => { visto.push(e.code); });
            await giro();
            expect(visto).toEqual([NO]);
        });

    it('un tiro segreto o a nome d\'altri non entra fra quelli pubblici, e un giocatore non ne cancella', async () => {
        const manda = (dati: { id: string }) => () => fs.setDoc(sotto('rolls', dati.id), dati);
        expect([await come('io', manda(tiro('a', 'io', 'public'))), await come('io', manda(tiro('b', 'io', 'gm'))), await come('io', manda(tiro('c', 'kyra', 'public'))), await come('kyra', manda(tiro('a', 'kyra', 'public')))])
            .toEqual(['passa', NO, NO, NO]);
        const togli = () => fs.deleteDoc(sotto('rolls', 'a'));
        expect([await come('io', togli), await come('gm', togli)]).toEqual([NO, 'passa']);
    });

    it('chi perde il posto perde l\'ascolto del tavolo e l\'errore arriva una volta sola', async () => {
        const visto: string[] = [];
        fs.onSnapshot(fs.collection({}, TAVOLO, 'rolls'), () => { visto.push('dati'); }, (e: { code: string }) => { visto.push(e.code); });
        await giro();
        rete.entra('gm');
        await fs.deleteDoc(sotto('members', 'io'));
        await fs.setDoc(sotto('rolls', 'a'), tiro('a', 'gm', 'public'));
        await giro();
        expect(visto).toEqual(['dati', NO]);
    });

    it('un campo dentro una mappa cambia da solo; un elenco cresce senza doppioni; un documento che manca non si aggiorna', async () => {
        rete.entra('gm');
        const pf = sotto('gmState', 'monsterStats');
        const segnaPf = (id: string, hp: number) => () => fs.updateDoc(pf, new fs.FieldPath('stats', id), { hp }, 'updatedAt', fs.serverTimestamp());
        expect(await come('gm', segnaPf('orco', 5))).toBe('not-found');
        await fs.setDoc(pf, { stats: { orco: { hp: 9 }, lupo: { hp: 4 } }, ...tocca() });
        expect(await come('gm', segnaPf('orco', 5))).toBe('passa');
        expect(rete.leggi(`${TAVOLO}/gmState/monsterStats`)!.stats).toEqual({ orco: { hp: 5 }, lupo: { hp: 4 } });
        for (const uid of ['kyra', 'io', 'kyra']) await fs.updateDoc(fs.doc({}, TAVOLO), { removedUids: fs.arrayUnion(uid), ...tocca() });
        expect(rete.leggi(TAVOLO)!.removedUids).toEqual(['kyra', 'io']);
        await fs.updateDoc(fs.doc({}, TAVOLO), { removedUids: fs.arrayRemove('kyra'), ...tocca() });
        expect(rete.leggi(TAVOLO)!.removedUids).toEqual(['io']);
    });
});

describe('accesso', () => {
    it('l\'app sa dell\'utente dopo l\'abbonamento e a ogni cambio, anche diretto; non quando resta lo stesso', async () => {
        const visti: (string | null)[] = [];
        const smetti = moduloAuth.onAuthStateChanged(null, u => { visti.push(u?.uid ?? null); });
        expect(visti).toEqual([]);
        await giro();
        for (const cambia of [() => rete.accede('kyra'), () => rete.accede('kyra'), () => rete.esce()]) { cambia(); await giro(); }
        smetti();
        rete.accede('io');
        await giro();
        expect(visti).toEqual(['io', 'kyra', null]);
    });
    it('la finestra di Google: l\'account scelto entra, chiusa lascia tutto com\'era', async () => {
        await expect(moduloAuth.signInWithPopup()).rejects.toMatchObject({ code: 'auth/popup-closed-by-user' });
        expect(rete.auth.currentUser!.uid).toBe('io');
        rete.sceltaGoogle = 'kyra';
        expect((await moduloAuth.signInWithPopup()).user.uid).toBe('kyra');
        await moduloAuth.signOut();
        expect(rete.auth.currentUser).toBeNull();
    });
    it('l\'attesa delle scritture finisce quando il server ha risposto a quelle gia\' in coda', async () => {
        rete.stacca();
        void segna(3);
        const e = esito(fs.waitForPendingWrites());
        await giro();
        expect(e.stato).toBe('attesa');
        rete.riattacca();
        await giro();
        expect(e.stato).toBe('riuscita');
    });
});

describe('ordine di una raccolta', () => {
    const tavoli = () => fs.collection({}, 'users', 'io', 'prove');
    const ids = (foto: unknown) => (foto as { docs: { id: string }[] }).docs.map(d => d.id).join();
    const metti = (id: string, dati: Record<string, unknown>) => rete.scrivi(`users/io/prove/${id}`, dati);
    beforeEach(() => {
        metti('b', { createdAt: fs.serverTimestamp(), voto: 1 });
        metti('c', { createdAt: fs.serverTimestamp(), voto: 3 });
        metti('a', { createdAt: fs.serverTimestamp(), voto: 2 });
        metti('0', { voto: 2 });
    });
    it('senza `orderBy` e\' quello degli id, e i documenti ci sono tutti', async () => {
        expect(ids(await fs.getDocs(tavoli()))).toBe('0,a,b,c');
    });
    it('`orderBy` ordina per quel campo e lascia fuori chi non ce l\'ha; a parita\' decide l\'id', async () => {
        expect(ids(await fs.getDocs(fs.query(tavoli(), fs.orderBy('createdAt'))))).toBe('b,c,a');
        expect(ids(await fs.getDocs(fs.query(tavoli(), fs.orderBy('voto'))))).toBe('b,0,a,c');
        expect(ids(await fs.getDocs(fs.query(tavoli(), fs.orderBy('voto', 'desc'))))).toBe('c,a,0,b');
    });
    it('un ascolto ordinato vede in fondo la scrittura che il server non ha ancora confermato, e non si sveglia per chi resta fuori', async () => {
        const visti: string[] = [];
        fs.onSnapshot(fs.query(tavoli(), fs.orderBy('createdAt')), (foto: unknown) => { visti.push(ids(foto)); });
        await giro();
        metti('d', { voto: 9 });
        await giro();
        rete.guasta('set', 'appeso');
        void fs.setDoc(fs.doc({}, 'users/io/prove/A'), { createdAt: fs.serverTimestamp() });
        await giro();
        expect(visti).toEqual(['b,c,a', 'b,c,a,A']);
    });
    it('un vincolo che il finto non conosce ferma la prova', () => {
        expect(() => fs.query(tavoli(), {} as never)).toThrow('non conosce');
    });
});

describe('ascolti', () => {
    const doniMiei = () => fs.collection({}, 'gmSessions', 'TAVOLO01', 'members', 'io', 'gifts');
    const ids = (foto: unknown) => (foto as { docs: { id: string }[] }).docs.map(d => d.id).join();
    beforeEach(() => rete.scrivi(`${TAVOLO}/members/io/gifts/coin_regalo-1`, { copper: 5 }));

    it('si svegliano solo se cambia quello che vedono', async () => {
        const visti: string[] = [];
        fs.onSnapshot(doniMiei(), (foto: unknown) => { visti.push(ids(foto)); });
        await giro();
        await segna(7);
        await giro();
        expect(visti).toEqual(['coin_regalo-1']);
        // Sparisce subito dalla vista; la conferma del server non e' un altro cambiamento
        await fs.deleteDoc(dono('io', 'coin_regalo-1'));
        await giro();
        expect(visti).toEqual(['coin_regalo-1', '']);
    });

    it('una cancellazione rifiutata: prima l\'errore a chi l\'ha chiesta, poi il documento ricompare', async () => {
        const diario: string[] = [];
        fs.onSnapshot(doniMiei(), (foto: unknown) => { diario.push(`vede ${ids(foto) || 'niente'}`); });
        await giro();
        rete.rifiuta('delete', 'coin_regalo-1');
        fs.deleteDoc(dono('io', 'coin_regalo-1')).catch(() => { diario.push('errore'); });
        await giro();
        expect(diario.indexOf('errore')).toBeLessThan(diario.lastIndexOf('vede coin_regalo-1'));
        expect(diario.at(-1)).toBe('vede coin_regalo-1');
    });

    it('senza rete non si vedono le scritture degli altri, le proprie si\'', async () => {
        let visto = '';
        fs.onSnapshot(doniMiei(), (foto: unknown) => { visto =ids(foto); });
        await giro();
        rete.stacca();
        rete.scrivi(`${TAVOLO}/members/io/gifts/coin_regalo-2`, { copper: 5 });
        await giro();
        expect(visto).toBe('coin_regalo-1');
        void fs.deleteDoc(dono('io', 'coin_regalo-1'));
        await giro();
        expect(visto).toBe('');
        rete.riattacca();
        await giro();
        expect(visto).toBe('coin_regalo-2');
    });
});
