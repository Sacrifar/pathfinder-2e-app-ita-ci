/**
 * «Elimina sessione»: il documento della sessione e tutte le sue sottoraccolte, con un Firestore finto che si comporta come le regole
 * (le cancellazioni delle sottoraccolte passano da `gm(code)`, che richiede il documento della sessione: tolto lui, il resto è orfano).
 */
import { describe, expect, it } from 'vitest';
import { deleteSessionData, DELETE_BATCH_SIZE, SESSION_NOT_GM, type SessionDeletionStore } from './gmSessionDelete';
import { SESSION_MISSING } from './gmSessionBatch';

type Data = Record<string, unknown>;

/** Documenti per percorso relativo alla sessione; `''` è il documento della sessione. */
function fakeStore(docs: Record<string, Data>, options: { deny?: RegExp; failAt?: number; offline?: boolean } = {}) {
    const state = new Map(Object.entries(docs));
    const log: string[] = [];
    let operations = 0;
    const step = () => {
        operations++;
        if (options.failAt === operations) throw Object.assign(new Error('rete'), { code: 'unavailable' });
    };
    const store: SessionDeletionStore = {
        async read() {
            if (options.offline) throw Object.assign(new Error('offline'), { code: 'unavailable' });
            step();
            return state.get('') ?? null;
        },
        async close() {
            step();
            state.set('', { ...state.get(''), closed: true });
            log.push('close');
        },
        async list(path) {
            step();
            return [...state.entries()]
                .filter(([key]) => key.startsWith(`${path}/`) && !key.slice(path.length + 1).includes('/'))
                .map(([key, data]) => ({ id: key.slice(path.length + 1), data }));
        },
        async remove(paths) {
            step();
            expect(paths.length).toBeLessThanOrEqual(DELETE_BATCH_SIZE);
            // Come le regole: il lotto è atomico e vale lo stato di PRIMA della scrittura
            const session = state.get('');
            if (!session) throw Object.assign(new Error('denied'), { code: 'permission-denied' });
            if (options.deny && paths.some(p => options.deny!.test(p))) throw Object.assign(new Error('denied'), { code: 'permission-denied' });
            paths.forEach(p => state.delete(p));
            log.push(`remove ${paths.join(',')}`);
        },
    };
    return { store, state, log };
}

const table = (): Record<string, Data> => ({
    '': { gmUid: 'gm', hiddenPlayers: ['gone'], playerConditions: { ghost: [] }, manualPlayerInitiatives: { typed: 12 } },
    'members/anna': { uid: 'anna' },
    'members/left': { uid: 'left', left: true },
    'members/anna/gifts/coin_1': { copper: 5 },
    'members/gone/gifts/g1': {},
    'members/ghost/gifts/g2': {},
    'members/typed/gifts/g3': {},
    'members/roller/gifts/g4': {},
    'rolls/r1': { uid: 'roller' },
    'rolls/r2': { uid: 'anna' },
    'rolls/r3': { uid: 'gm' },
    'rollSecrets/r1': {},
    'gmRolls/s1': { uid: 'gm' },
    'gmState/monsterSkills': {},
    'gmState/monsterStats': {},
    'gmState/notes': {},
    'order/manual': {},
    'decks/critical': {},
});

describe('deleteSessionData', () => {
    it('cancella il documento e tutte le sottoraccolte, doni dei giocatori usciti o tolti compresi', async () => {
        const fake = fakeStore(table());
        await deleteSessionData('gm', fake.store);
        expect([...fake.state.keys()]).toEqual([]);
    });

    it('segna il tavolo chiuso prima di cancellare qualsiasi cosa e toglie il documento della sessione per ultimo, insieme ai membri', async () => {
        const fake = fakeStore(table());
        await deleteSessionData('gm', fake.store);
        expect(fake.log[0]).toBe('close');
        expect(fake.log.at(-1)).toBe('remove members/anna,members/left,');
        // nessun membro sparisce finché la sessione c'è: altrimenti il giocatore leggerebbe «ti ha rimosso»
        expect(fake.log.slice(0, -1).some(line => /members\/(anna|left)(,|$)/.test(line))).toBe(false);
    });

    it('una sessione già chiusa si elimina senza riscriverla', async () => {
        const docs = table();
        docs[''] = { ...docs[''], closed: true };
        const fake = fakeStore(docs);
        await deleteSessionData('gm', fake.store);
        expect(fake.log).not.toContain('close');
        expect(fake.state.size).toBe(0);
    });

    it.each([
        ['un giocatore', 'anna', { gmUid: 'gm' }],
        ['un altro GM', 'altro', { gmUid: 'gm' }],
        ['chiunque in una sessione senza GM', 'anna', { gmUid: '', gmless: true }],
    ])('solo il GM proprietario: rifiuta %s senza scrivere nulla', async (_who, uid, session) => {
        const fake = fakeStore({ ...table(), '': session });
        await expect(deleteSessionData(uid, fake.store)).rejects.toThrow(SESSION_NOT_GM);
        expect(fake.log).toEqual([]);
        expect(fake.state.size).toBe(Object.keys(table()).length);
    });

    it('sessione inesistente: errore riconoscibile, nessuna scrittura', async () => {
        const fake = fakeStore({});
        await expect(deleteSessionData('gm', fake.store)).rejects.toThrow(SESSION_MISSING);
        expect(fake.log).toEqual([]);
    });

    it('senza rete non parte nulla', async () => {
        const fake = fakeStore(table(), { offline: true });
        await expect(deleteSessionData('gm', fake.store)).rejects.toMatchObject({ code: 'unavailable' });
        expect(fake.log).toEqual([]);
    });

    it('rete caduta a metà, a qualunque passo: la sessione resta, e il secondo tentativo finisce il lavoro', async () => {
        const full = fakeStore(table());
        let steps = 0;
        const counting: SessionDeletionStore = {
            read: () => { steps++; return full.store.read(); },
            close: () => { steps++; return full.store.close(); },
            list: path => { steps++; return full.store.list(path); },
            remove: paths => { steps++; return full.store.remove(paths); },
        };
        await deleteSessionData('gm', counting);
        expect(steps).toBeGreaterThan(10);
        for (let failAt = 1; failAt <= steps; failAt++) {
            const fake = fakeStore(table(), { failAt });
            await expect(deleteSessionData('gm', fake.store), `passo ${failAt}`).rejects.toThrow('rete');
            expect(fake.state.has(''), `passo ${failAt}: la sessione c'è ancora`).toBe(true);
            await deleteSessionData('gm', fake.store);
            expect([...fake.state.keys()], `passo ${failAt}: riprovando`).toEqual([]);
        }
    });

    it.each([
        ['order', /^order\//],
        ['decks', /^decks\//],
        ['gifts', /\/gifts\//],
    ])('regole non ancora pubblicate su %s: resta solo quello, il resto sparisce e la sessione viene eliminata', async (_name, deny) => {
        const fake = fakeStore(table(), { deny });
        await deleteSessionData('gm', fake.store);
        const left = [...fake.state.keys()];
        expect(left.length).toBeGreaterThan(0);
        expect(left.every(key => deny.test(key))).toBe(true);
    });

    it('un rifiuto su una sottoraccolta che le regole già permettono ferma tutto: la sessione resta', async () => {
        const fake = fakeStore(table(), { deny: /^rolls\// });
        await expect(deleteSessionData('gm', fake.store)).rejects.toMatchObject({ code: 'permission-denied' });
        expect(fake.state.has('')).toBe(true);
    });

    it('registro lungo: lotti entro il limite', async () => {
        const docs = table();
        for (let i = 0; i < DELETE_BATCH_SIZE * 2 + 5; i++) docs[`rolls/x${i}`] = { uid: 'anna' };
        const fake = fakeStore(docs);
        await deleteSessionData('gm', fake.store);
        expect(fake.state.size).toBe(0);
    });
});
