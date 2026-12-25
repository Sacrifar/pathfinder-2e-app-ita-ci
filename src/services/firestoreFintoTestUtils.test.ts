/**
 * Il Firestore finto si comporta come l'SDK e come firestore.rules nei casi da cui dipendono le prove della sessione. Senza queste, una prova
 * verde sulla vendita divisa potrebbe dare per buona un'app che col server vero si blocca.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { moduloFirestore as fs, rete } from './firestoreFintoTestUtils';

const TAVOLO = 'gmSessions/TAVOLO01';
const dono = (uid: string, id = 'coin_vendita-1') => fs.doc({}, 'gmSessions', 'TAVOLO01', 'members', uid, 'gifts', id);
const monete = (copper: number, da = 'io', id = 'coin_vendita-1') =>
    ({ id, copper, fromUid: da, fromName: 'Valeros', createdAt: fs.serverTimestamp(), updatedAt: fs.serverTimestamp() });
const oggetto = (id = 'tesoro-1') => ({ id, item: { name: 'Dagger' }, fromName: 'GM', createdAt: fs.serverTimestamp(), updatedAt: fs.serverTimestamp() });
const rame = (uid: string) => rete.raccolta(`${TAVOLO}/members/${uid}/gifts`).map(d => d.dati.copper);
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

    it.each([['setDoc', () => fs.setDoc(dono('kyra'), monete(5))], ['deleteDoc', () => fs.deleteDoc(dono('io'))], ['updateDoc', () => fs.updateDoc(fs.doc({}, TAVOLO), { round: 2 })]])(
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
        const secondo = esito(fs.updateDoc(fs.doc({}, TAVOLO), { round: 2 }));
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
        await expect(con(t => t.set(dono('kyra'), monete(5)))).rejects.toMatchObject({ code: 'unavailable' });
        expect(rame('kyra')).toEqual([5]);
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
        const round = () => rete.leggi(TAVOLO)!.round;
        const visti: unknown[] = [];
        fs.onSnapshot(fs.doc({}, TAVOLO), (foto: unknown) => { visti.push((foto as { data: () => { round?: number } }).data().round); });
        await giro();
        rete.guasta('transazione', 'appeso');
        const prima = esito(con(t => t.set(dono('kyra'), monete(5))));
        await giro();
        const dopo = [fs.updateDoc(fs.doc({}, TAVOLO), { round: 2 }), gruppo(['merisiel', 5]), fs.getDoc(fs.doc({}, TAVOLO)), con(t => t.set(dono('kyra', 'coin_vendita-2'), monete(7, 'io', 'coin_vendita-2')))].map(esito);
        let nuovo = 'niente';
        fs.onSnapshot(fs.doc({}, TAVOLO), () => { nuovo = 'visto'; });
        rete.entra('gm');
        await fs.setDoc(dono('io', 'tesoro-1'), oggetto());
        rete.scrivi(`${TAVOLO}/members/nuovo`, { uid: 'nuovo' });
        await giro();
        expect([prima, ...dopo].map(e => e.stato)).toEqual(Array(5).fill('attesa'));
        expect([round(), rame('merisiel'), nuovo, visti]).toEqual([undefined, [], 'niente', [undefined]]);
        rete.sblocca();
        await giro();
        expect([prima, ...dopo].map(e => e.stato)).toEqual(Array(5).fill('riuscita'));
        expect([round(), rame('kyra'), rame('merisiel'), nuovo, visti]).toEqual([2, [5, 7], [5], 'visto', [undefined, 2]]);
    });
    it('appesa e pagina ricaricata: puo\' ancora arrivare al server, ma nessuno riceve la conferma; quello che aspettava e\' perso', async () => {
        rete.guasta('transazione', 'appeso');
        const e = esito(con(t => t.set(dono('kyra'), monete(5))));
        await giro();
        const persa = esito(fs.updateDoc(fs.doc({}, TAVOLO), { round: 2 }));
        let avvisi = 0;
        fs.onSnapshot(fs.doc({}, TAVOLO), () => { avvisi++; });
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
        expect([rame('kyra'), rame('merisiel'), rete.leggi(TAVOLO)!.round, avvisi]).toEqual([[5], [5, 7], undefined, 0]);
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

describe('ascolti', () => {
    const doniMiei = () => fs.collection({}, 'gmSessions', 'TAVOLO01', 'members', 'io', 'gifts');
    const ids = (foto: unknown) => (foto as { docs: { id: string }[] }).docs.map(d => d.id).join();
    beforeEach(() => rete.scrivi(`${TAVOLO}/members/io/gifts/coin_regalo-1`, { copper: 5 }));

    it('si svegliano solo se cambia quello che vedono', async () => {
        const visti: string[] = [];
        fs.onSnapshot(doniMiei(), (foto: unknown) => { visti.push(ids(foto)); });
        await giro();
        await fs.updateDoc(fs.doc({}, TAVOLO, 'members', 'io'), { hp: 7 });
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
