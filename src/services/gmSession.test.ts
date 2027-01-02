import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from './gmSession';
import type { DiceRoll } from '../types/dice';
import { createGMMonster } from '../data/gmMonsters';
import { setSessionTurn } from '../utils/sessionTurnStore';
import type { StatsOp } from './gmCombatantStats';

const firebase = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'gm', displayName: 'Game Master' } },
    setDoc: vi.fn<(...args: unknown[]) => Promise<void>>(),
    txSet: vi.fn(), txUpdate: vi.fn(), writeBatch: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(), updateDoc: vi.fn(), onSnapshot: vi.fn(),
    state: { monsters: [], gmUid: 'gm' } as unknown as Session,
    /** gmState/monsterSkills (BF5b): null = the document does not exist. */
    skills: null as Record<string, string> | null,
    /** gmState/monsterStats (F6 L2): null = the document does not exist. */
    stats: null as Record<string, Record<string, unknown>> | null,
    /** Error thrown by a transaction write of gmState/monsterStats (the rules refusing it). */
    statsWriteError: null as unknown,
    /** true = the error above is thrown once and then cleared. */
    statsWriteErrorOnce: false,
    /** Test hook: runs after a transaction work has read the stats document and before it commits (a second GM device writing in between). */
    beforeStatsCommit: null as (() => void) | null,
    /** How many times a transaction work was (re)run because the stats document changed between its read and its commit. */
    statsRetries: 0,
}));
vi.mock('./firebase', () => ({ auth: firebase.auth, db: {} }));
// gmSession registra onAuthStateChanged all'import se `window` esiste: con isolate:false un file precedente puo' lasciare
// `window` definito, e con l'auth finto il vero onAuthStateChanged lancia. Il test non deve dipendere dal worker.
vi.mock('firebase/auth', () => ({ onAuthStateChanged: vi.fn(() => () => {}) }));
vi.mock('firebase/firestore', () => ({
    FieldPath: class { parts: string[]; constructor(...parts: string[]) { this.parts = parts; } },
    collection: vi.fn(), getDoc: firebase.getDoc, getDocs: firebase.getDocs, onSnapshot: firebase.onSnapshot, query: vi.fn(), orderBy: vi.fn(),
    serverTimestamp: () => 'server-time', updateDoc: firebase.updateDoc, writeBatch: firebase.writeBatch,
    arrayUnion: (...items: unknown[]) => ({ union: items }), arrayRemove: (...items: unknown[]) => ({ remove: items }),
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
    setDoc: firebase.setDoc,
    // Like the real SDK for the stats document: the stats write is held until the work ends and is applied only if the document is the one the work read
    // (otherwise the work runs again on the new content).
    runTransaction: async (_db: unknown, work: (tx: unknown) => Promise<void>) => {
        for (let attempt = 0; attempt < 5; attempt++) {
            let readStats = false, seen: typeof firebase.stats = null, held: Record<string, Record<string, unknown>> | undefined;
            await work({
                get: async (ref: string) => {
                    if (!String(ref).endsWith('/gmState/monsterStats')) {
                        return String(ref).includes('/gmState/')
                            ? { exists: () => firebase.skills !== null, data: () => ({ skills: firebase.skills }) }
                            : { exists: () => true, data: () => firebase.state };
                    }
                    readStats = true; seen = firebase.stats;
                    return { exists: () => seen !== null, data: () => ({ stats: seen }) };
                },
                set: (ref: string, data: { skills?: Record<string, string>; stats?: Record<string, Record<string, unknown>> }) => {
                    if (String(ref).endsWith('/gmState/monsterStats')) {
                        if (firebase.statsWriteError) {
                            const failure = firebase.statsWriteError;
                            if (firebase.statsWriteErrorOnce) firebase.statsWriteError = null;
                            throw failure;
                        }
                        held = data.stats ?? {};
                    } else if (String(ref).includes('/gmState/')) firebase.skills = data.skills ?? {}; else firebase.txSet(ref, data);
                },
                update: (ref: string, patch: Partial<Session>) => {
                    firebase.txUpdate(ref, patch);
                    firebase.state = { ...firebase.state, ...patch };
                },
            });
            if (!readStats || held === undefined) return;
            firebase.beforeStatsCommit?.();
            if (firebase.stats === seen) { firebase.stats = held; return; }
            firebase.statsRetries++;
        }
        throw new Error('transaction aborted');
    },
}));

// Import statici dopo i vi.mock (sollevati da vitest): con isolate:false src/testSetup.ts rivaluta gmSession e i servizi prima di un file con
// mock, quindi vedono il finto firebase senza vi.resetModules() (che svuoterebbe anche il dataset di gioco: B558). Lo stato del modulo
// (coda dei tiri, sessione attiva) si azzera in beforeEach con activateSession(...) e il localStorage finto.
import {
    activateSession, rollSessionMonster, shareSessionRoll, addSessionMonsterCopies, addSessionMonsterBatch, renameSessionMonster,
    updateSessionMonsterInitiative, updateSessionMonsterStats, tickCooldownsOnTurn, updateSessionMonsterConditions, updateSessionPlayerConditions,
    setSessionMonsterHealthVisibility, setSessionCombatantHealthHidden, seedStatblockHealthBands, addSessionMonster, removeSessionMonster,
    changeSession, watchSession, clearSessionInitiative, setSessionMinionsHidden,withoutTurnEndMarks, flushSessionRolls, monsterStatsLocalOnly,
    sendTacticSignal,
} from './gmSession';
import { applyPlayerConditionOp } from './gmCombatantConditions';
import { prepareMonsterRoll } from './gmSessionMonsterRolls';

const monster = { ...createGMMonster(), id: 'goblin', name: 'Goblin', perception: 11, dex: 3 };
const die: DiceRoll = {
    id: 'roll-1', formula: '1d20+11', label: 'Goblin: Perception', total: 23, modifier: 11,
    rolls: [{ count: 1, sides: 20, results: [12], total: 12 }],
    timestamp: 100, isCritSuccess: false, isCritFailure: false,
};
const outbox = () => JSON.parse(localStorage.getItem('pf2e-session-roll-outbox') || '[]');
const drained = () => vi.waitFor(() => expect(outbox()).toEqual([]));

describe('GM monster dice and session publishing', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        firebase.setDoc.mockReset().mockResolvedValue(undefined);
        firebase.writeBatch.mockReset();
        firebase.txUpdate.mockReset();
        firebase.state = { gmUid: 'gm', monsters: [] } as unknown as Session;
        firebase.skills = null;
        firebase.stats = null;
        const storage = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => storage.set(key, value),
            removeItem: (key: string) => storage.delete(key),
        });
        vi.stubGlobal('window', { dispatchEvent: vi.fn() });
        activateSession({ code: '1234ABCD', uid: 'gm', gm: true });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('adds dice to the provider once and writes a public check only to the public log', async () => {
        const dice = { rollDiceWithResults: vi.fn(() => die), addRoll: vi.fn(roll => shareSessionRoll(roll)) };
        const roll = rollSessionMonster(dice, monster, 'Goblin', die.formula, die.label, false);
        await drained();
        expect(dice.rollDiceWithResults).toHaveBeenCalledWith(die.formula, die.label);
        expect(dice.addRoll).toHaveBeenCalledTimes(1);
        expect(dice.addRoll).toHaveBeenCalledWith(roll);
        expect(firebase.setDoc).toHaveBeenCalledTimes(1);
        expect(firebase.setDoc).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/roll-1', expect.objectContaining({ kind: 'roll', monsterId: 'goblin', visibility: 'public' }));
        expect(firebase.txUpdate).not.toHaveBeenCalled();
    });
    it('publishes the roll label as parts so each viewer reads it in their language, keeping the text as fallback', async () => {
        const parts = [{ s: 'Goblin: ' }, { k: 'gm.sessionInitiative' }];
        const dice = { rollDiceWithResults: () => die, addRoll: (roll: DiceRoll) => shareSessionRoll(roll) };
        rollSessionMonster(dice, monster, 'Goblin', die.formula, die.label, false, { skill: 'perception', bonus: 11 }, parts);
        await drained();
        expect(firebase.txSet).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/roll-1', expect.objectContaining({ label: die.label, labelParts: parts }));
    });
    it('writes public initiative and its table entry with the same total; corrections retain visibility and ID', async () => {
        const dice = { rollDiceWithResults: () => die, addRoll: (roll: DiceRoll) => shareSessionRoll(roll) };
        const roll = rollSessionMonster(dice, monster, 'Goblin', die.formula, die.label, false, { skill: 'perception', bonus: 11 });
        await drained();
        expect(firebase.txSet).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/roll-1', expect.objectContaining({ total: 23, visibility: 'public' }));
        expect(firebase.state.monsters).toEqual([expect.objectContaining({ id: 'roll-1', total: 23, dex: 3 })]);
        shareSessionRoll({ ...roll, total: 30 });
        await drained();
        expect(firebase.state.monsters).toEqual([expect.objectContaining({ id: 'roll-1', total: 30 })]);
        expect(firebase.txSet).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/roll-1', expect.objectContaining({ total: 30, visibility: 'public' }));
    });
    it('F6 L1: two public rolls of the same monster read "Goblin 1/2", and a late dice correction keeps the name', async () => {
        const dice = { rollDiceWithResults: () => die, addRoll: (roll: DiceRoll) => shareSessionRoll(roll) };
        rollSessionMonster(dice, monster, 'Goblin', die.formula, die.label, false, { skill: 'perception', bonus: 11 });
        await drained();
        const second = rollSessionMonster({ ...dice, rollDiceWithResults: () => ({ ...die, id: 'roll-2', timestamp: 101 }) }, monster, 'Goblin', die.formula, die.label, false, { skill: 'perception', bonus: 11 });
        await drained();
        expect(firebase.state.monsters.map(m => m.name)).toEqual(['Goblin 1', 'Goblin 2']);
        shareSessionRoll({ ...second, total: 30 });
        await drained();
        expect(firebase.state.monsters.map(m => [m.name, m.total])).toEqual([['Goblin 1', 23], ['Goblin 2', 30]]);
    });
    describe('F6 L1: copies, rename, table initiative keeps the name', () => {
        const row = (id: string, name: string, extra: Record<string, unknown> = {}) => ({ id, name, total: 5, isMonster: true, dex: 0, order: 1, ...extra });
        const written: Array<Record<string, unknown>> = [];
        beforeEach(() => {
            written.length = 0;
            firebase.txUpdate.mockImplementation((_ref, data) => written.push(data));
            firebase.writeBatch.mockReturnValue({ update: (_ref: string, data: Record<string, unknown>) => { written.push(data); }, set: vi.fn(), commit: vi.fn(async () => {}) } as never);
            firebase.getDoc.mockImplementation(async (ref: string) => String(ref).includes('/gmState/')
                ? { exists: () => false }
                : { exists: () => true, data: () => firebase.state });
        });
        it('adds N numbered copies after the ones already in the table', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { monsterId: 'goblin' }), row('b', 'Orco')] } as unknown as Session;
            await addSessionMonsterCopies('1234ABCD', { name: 'Goblin', monsterId: 'goblin', dex: 3 }, 2);
            const names = (written[0].monsters as Array<{ name: string }>).map(m => m.name);
            expect(names).toEqual(['Goblin 1', 'Orco', 'Goblin 2', 'Goblin 3']);
        });
        it('F6 L11: a prepared encounter\'s creatures arrive in ONE write, numbered across the groups', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { monsterId: 'goblin' })] } as unknown as Session;
            await addSessionMonsterBatch('1234ABCD', [
                { monster: { name: 'Goblin', monsterId: 'goblin', dex: 3 }, count: 2 },
                { monster: { name: 'Orco', monsterId: 'orco', dex: 1 }, count: 1 },
                { monster: { name: 'Goblin', monsterId: 'goblin', dex: 3 }, count: 1 },
            ]);
            expect(written).toHaveLength(1);
            const table = written[0].monsters as Array<{ name: string; order: number }>;
            expect(table.map(m => m.name)).toEqual(['Goblin 1', 'Goblin 2', 'Goblin 3', 'Orco', 'Goblin 4']);
            const orders = table.slice(1).map(m => m.order);
            expect([...orders].sort((x, y) => x - y)).toEqual(orders);
        });
        it('F6 L11: when the session document does not exist the batch rejects and writes nothing', async () => {
            firebase.getDoc.mockImplementation(async () => ({ exists: () => false }));
            await expect(addSessionMonsterBatch('1234ABCD', [{ monster: { name: 'Goblin', dex: 3 }, count: 2 }])).rejects.toThrow('session-missing');
            expect(written).toEqual([]);
            expect(firebase.writeBatch).not.toHaveBeenCalled();
        });
        it('renames one combatant; an empty name writes nothing', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2')] } as unknown as Session;
            await renameSessionMonster('1234ABCD', 'b', ' Capo ');
            expect((written[0].monsters as Array<{ name: string }>).map(m => m.name)).toEqual(['Goblin 1', 'Capo']);
            written.length = 0;
            firebase.writeBatch.mockClear();
            firebase.updateDoc.mockClear();
            await renameSessionMonster('1234ABCD', 'b', '   ');
            await renameSessionMonster('1234ABCD', 'b', '');
            expect(written).toEqual([]);
            expect(firebase.writeBatch).not.toHaveBeenCalled();
            expect(firebase.updateDoc).not.toHaveBeenCalled();
        });
        it('editing the initiative from the bestiary row keeps the name already shown in the table', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 2', { monsterId: 'goblin' })] } as unknown as Session;
            await updateSessionMonsterInitiative('1234ABCD', { id: 'a', name: 'Goblin', dex: 3 }, 17);
            expect(written[0].monsters).toEqual([expect.objectContaining({ id: 'a', name: 'Goblin 2', total: 17 })]);
        });
    });
    describe('F6 L4: condizioni pubbliche sui combattenti', () => {
        const row = (id: string, name: string, extra: Record<string, unknown> = {}) => ({ id, name, total: 5, isMonster: true, dex: 0, order: 1, ...extra });
        const written: Array<Record<string, unknown>> = [];
        const tableOf = (data: Record<string, unknown>) => data.monsters as Array<{ id: string; conditions?: Array<{ id: string; value?: number }>; hp?: unknown }>;
        beforeEach(() => {
            written.length = 0;
            firebase.txUpdate.mockImplementation((_ref, data) => written.push(data));
            firebase.writeBatch.mockReturnValue({ update: (_ref: string, data: Record<string, unknown>) => { written.push(data); }, set: vi.fn(), commit: vi.fn(async () => {}) } as never);
            firebase.getDoc.mockImplementation(async (ref: string) => String(ref).includes('/gmState/')
                ? { exists: () => false }
                : { exists: () => true, data: () => firebase.state });
        });
        it('«Spaventato 2» entra nel documento pubblico; riaggiungerla con 3 aggiorna invece di duplicare', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2')] } as unknown as Session;
            await updateSessionMonsterConditions('1234ABCD', 'b', { type: 'add', id: 'frightened', value: 2 });
            expect(tableOf(written[0]).find(m => m.id === 'b')?.conditions).toEqual([{ id: 'frightened', value: 2 }]);
            expect(tableOf(written[0]).find(m => m.id === 'a')?.conditions).toBeUndefined();
            firebase.state = { gmUid: 'gm', monsters: tableOf(written[0]) } as unknown as Session;
            await updateSessionMonsterConditions('1234ABCD', 'b', { type: 'add', id: 'frightened', value: 3 });
            expect(tableOf(written[1]).find(m => m.id === 'b')?.conditions).toEqual([{ id: 'frightened', value: 3 }]);
        });
        it('le condizioni restano nel documento pubblico anche quando PF e CA ne vengono separati', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { hp: { value: 5, max: 12, temp: 0 } })] } as unknown as Session;
            await updateSessionMonsterConditions('1234ABCD', 'a', { type: 'add', id: 'prone' });
            const entry = tableOf(written[0])[0];
            expect(entry.conditions).toEqual([{ id: 'prone' }]);
            expect(entry.hp).toBeUndefined();
        });
        it('rimuove la condizione (e il campo se la lista resta vuota)', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { conditions: [{ id: 'prone' }] })] } as unknown as Session;
            await updateSessionMonsterConditions('1234ABCD', 'a', { type: 'remove', id: 'prone' });
            expect('conditions' in tableOf(written[0])[0]).toBe(false);
        });
        it('due operazioni lanciate insieme sullo stesso mostro sono applicate entrambe, in ordine', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { conditions: [{ id: 'frightened', value: 2 }] })] } as unknown as Session;
            // La scrittura arriva dopo un po' e aggiorna la tabella letta dopo: senza coda la seconda operazione leggerebbe ancora lo stato vecchio
            firebase.writeBatch.mockReturnValue({
                update: (_ref: string, data: Record<string, unknown>) => { written.push(data); },
                set: vi.fn(),
                commit: vi.fn(async () => {
                    await new Promise(resolve => setTimeout(resolve, 5));
                    firebase.state = { ...firebase.state, monsters: written[written.length - 1].monsters } as unknown as Session;
                }),
            } as never);
            await Promise.all([
                updateSessionMonsterConditions('QUEUE001', 'a', { type: 'remove', id: 'frightened' }),
                updateSessionMonsterConditions('QUEUE001', 'a', { type: 'add', id: 'prone' }),
            ]);
            expect(written).toHaveLength(2);
            expect(tableOf(written[1])[0].conditions).toEqual([{ id: 'prone' }]);
        });
        it('una operazione che fallisce non blocca quelle dopo', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.getDoc.mockRejectedValueOnce(new Error('offline'));
            const first = updateSessionMonsterConditions('QUEUE002', 'a', { type: 'add', id: 'prone' });
            const second = updateSessionMonsterConditions('QUEUE002', 'a', { type: 'add', id: 'blinded' });
            await expect(first).rejects.toThrow('offline');
            await second;
            expect(tableOf(written[0])[0].conditions).toEqual([{ id: 'blinded' }]);
        });
        it('un campo `conditions` rovinato nel documento non impedisce di aggiungere una condizione', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { conditions: 'x' })] } as unknown as Session;
            await updateSessionMonsterConditions('1234ABCD', 'a', { type: 'add', id: 'prone' });
            expect(tableOf(written[0])[0].conditions).toEqual([{ id: 'prone' }]);
        });
        it('un valore non valido, un combattente sconosciuto o nessun cambiamento non scrivono nulla', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { conditions: [{ id: 'prone' }] })] } as unknown as Session;
            await updateSessionMonsterConditions('1234ABCD', 'a', { type: 'add', id: 'frightened', value: 'abc' as unknown as number });
            // F6 L17-9: la risposta dice se il combattente c'era (false = non più nel tracker, nulla scritto); «già presente» è true
            expect(await updateSessionMonsterConditions('1234ABCD', 'zzz', { type: 'add', id: 'prone' })).toBe(false);
            expect(await updateSessionMonsterConditions('1234ABCD', 'a', { type: 'add', id: 'prone' })).toBe(true);
            expect(await updateSessionMonsterConditions('1234ABCD', 'a', { type: 'remove', id: 'blinded' })).toBe(true);
            expect(written).toEqual([]);
        });
    });
    describe('F6 L17-10: condizioni informative sui PG (campo pubblico playerConditions)', () => {
        const updates: Array<Record<string, unknown>> = [];
        let batchWrites = 0;
        let members: Record<string, { left?: boolean }>;
        beforeEach(() => {
            updates.length = 0; batchWrites = 0;
            members = { u1: {}, u2: {}, gone: { left: true } };
            firebase.updateDoc.mockImplementation(async (_ref: string, data: Record<string, unknown>) => { updates.push(data); });
            firebase.writeBatch.mockImplementation((() => { batchWrites++; return { update: vi.fn(), set: vi.fn(), commit: vi.fn(async () => {}) }; }) as never);
            firebase.getDocs.mockImplementation(async () => ({ docs: Object.entries(members).map(([id, data]) => ({ id, data: () => data })) }));
            firebase.getDoc.mockImplementation(async (ref: string) => String(ref).includes('/gmState/') ? { exists: () => false } : { exists: () => true, data: () => firebase.state });
        });
        const playerMap = () => updates[0].playerConditions as Record<string, unknown>;
        /** The writes of the GM go through a batch (monsters in the field): what `batch.update` receives, in order. */
        const recordBatchUpdates = () => {
            const written: Array<Record<string, unknown>> = [];
            firebase.writeBatch.mockImplementation((() => ({ update: (_ref: string, data: Record<string, unknown>) => { written.push(data); }, set: vi.fn(), commit: vi.fn(async () => {}) })) as never);
            return written;
        };
        it('«Afferrato» sul PG entra nel documento pubblico di sessione, senza toccare gmState né la tabella dei mostri', async () => {
            firebase.state = { gmUid: 'gm', monsters: [] } as unknown as Session;
            await updateSessionPlayerConditions('1234ABCD', 'u1', { type: 'add', id: 'grabbed' });
            expect(updates).toHaveLength(1);
            expect(playerMap()).toEqual({ u1: [{ id: 'grabbed' }] });
            expect('monsters' in updates[0]).toBe(false);
            expect(batchWrites).toBe(0); // niente batch: gmState/monsterSkills e monsterStats non vengono scritti
            expect(firebase.setDoc).not.toHaveBeenCalledWith(expect.stringContaining('/gmState/'), expect.anything(), expect.anything());
        });
        it('aggiungere e togliere: le altre voci restano, la lista vuota toglie la chiave', async () => {
            firebase.state = { gmUid: 'gm', monsters: [], playerConditions: { u1: [{ id: 'grabbed' }], u2: [{ id: 'prone' }] } } as unknown as Session;
            await updateSessionPlayerConditions('1234ABCD', 'u1', { type: 'remove', id: 'grabbed' });
            expect(playerMap()).toEqual({ u2: [{ id: 'prone' }] });
            await updateSessionPlayerConditions('1234ABCD', 'u2', { type: 'add', id: 'dying', value: 4 });
            expect((updates[1].playerConditions as Record<string, unknown>).u2).toEqual([{ id: 'prone' }, { id: 'dying', value: 4 }]);
        });
        it('a ogni scrittura scarta le voci degli uid che non sono più membri (rimosso, uscito col vecchio flag left)', async () => {
            firebase.state = { gmUid: 'gm', monsters: [], playerConditions: { u1: [{ id: 'grabbed' }], ghost: [{ id: 'prone' }], gone: [{ id: 'prone' }] } } as unknown as Session;
            await updateSessionPlayerConditions('1234ABCD', 'u2', { type: 'add', id: 'blinded' });
            expect(playerMap()).toEqual({ u1: [{ id: 'grabbed' }], u2: [{ id: 'blinded' }] });
        });
        it('non scrive per un uid non più tra i membri, per Morente 5, per nessun cambiamento', async () => {
            firebase.state = { gmUid: 'gm', monsters: [], playerConditions: { u1: [{ id: 'dying', value: 4 }] } } as unknown as Session;
            // F6 L17-9: false solo quando il giocatore non può averla (uscito, mai stato membro); «nessun cambiamento» o rifiuto del valore restano true
            expect(await updateSessionPlayerConditions('1234ABCD', 'gone', { type: 'add', id: 'prone' })).toBe(false);
            expect(await updateSessionPlayerConditions('1234ABCD', 'nobody', { type: 'add', id: 'prone' })).toBe(false);
            expect(await updateSessionPlayerConditions('1234ABCD', 'u1', { type: 'add', id: 'dying', value: 5 })).toBe(true);
            expect(await updateSessionPlayerConditions('1234ABCD', 'u1', { type: 'add', id: 'dying', value: 4 })).toBe(true);
            expect(await updateSessionPlayerConditions('1234ABCD', 'u2', { type: 'remove', id: 'prone' })).toBe(true);
            expect(updates).toEqual([]);
        });
        it('B475: «Azzera iniziativa» toglie i marcatori del calo di Spaventato nella stessa scrittura, e il fine turno del nuovo scontro cala di nuovo (scenario A)', async () => {
            // fine turno nel round 1 dello scontro precedente: Spaventato 3 → 2 col marcatore «1:u1»
            firebase.state = { gmUid: 'gm', monsters: [], playerConditions: { u1: [{ id: 'frightened', value: 2, droppedAt: '1:u1' }, { id: 'prone' }], u2: [{ id: 'blinded' }] } } as unknown as Session;
            const written = recordBatchUpdates();
            await clearSessionInitiative('1234ABCD');
            expect(written).toHaveLength(1);
            expect(written[0]).toMatchObject({ monsters: [], currentTurn: '', round: 1, secretRollIds: [], manualPlayerInitiatives: {} });
            const playerMap = () => written[0].playerConditions as Record<string, unknown>;
            expect(playerMap()).toEqual({ u1: [{ id: 'frightened', value: 2 }, { id: 'prone' }], u2: [{ id: 'blinded' }] });
            // nuovo scontro, round 1: il fine turno dello stesso uid ora cala (prima restava a 2 per il marcatore vecchio)
            const next = applyPlayerConditionOp(playerMap(), 'u1', { type: 'turnEnd', id: 'frightened', turn: '1:u1' });
            expect(next.u1).toEqual([{ id: 'frightened', value: 1, droppedAt: '1:u1' }, { id: 'prone' }]);
        });
        it('B475: senza marcatori «Azzera iniziativa» non scrive il campo playerConditions; in gmless nemmeno', async () => {
            firebase.state = { gmUid: 'gm', monsters: [], playerConditions: { u1: [{ id: 'frightened', value: 2 }] } } as unknown as Session;
            const written = recordBatchUpdates();
            await clearSessionInitiative('1234ABCD');
            expect('playerConditions' in written[0]).toBe(false);
            firebase.state = { gmUid: '', gmless: true, monsters: [], playerConditions: { u1: [{ id: 'frightened', value: 2, droppedAt: '1:u1' }] } } as unknown as Session;
            await clearSessionInitiative('1234ABCD');
            expect('playerConditions' in written[1]).toBe(false);
        });
        it('«Svuota iniziativa» rimostra le righe nascoste (i mostri che le doppiavano spariscono); in gmless il campo non si scrive', async () => {
            firebase.state = { gmUid: 'gm', monsters: [], hiddenMinions: ['u1:summon:a'] } as unknown as Session;
            const written = recordBatchUpdates();
            await clearSessionInitiative('1234ABCD');
            expect(written[0].hiddenMinions).toEqual([]);
            // le regole delle sessioni senza GM non ammettono il campo: scriverlo farebbe rifiutare tutto lo svuotamento
            firebase.state = { gmUid: '', gmless: true, monsters: [], hiddenMinions: ['u1:summon:a'] } as unknown as Session;
            await clearSessionInitiative('1234ABCD');
            expect('hiddenMinions' in written[1]).toBe(false);
        });
        it('«Nascondi» e «Mostra nascosti»: aggiunge e toglie le chiavi in un colpo solo, con updatedAt (le regole lo pretendono)', async () => {
            firebase.updateDoc.mockClear();
            await setSessionMinionsHidden('1234ABCD', ['u1:summon:a'], true);
            await setSessionMinionsHidden('1234ABCD', ['u1:summon:a', 'u1:companion:b'], false);
            expect(firebase.updateDoc.mock.calls.map(call => call[1])).toEqual([
                { hiddenMinions: { union: ['u1:summon:a'] }, updatedAt: 'server-time' },
                { hiddenMinions: { remove: ['u1:summon:a', 'u1:companion:b'] }, updatedAt: 'server-time' },
            ]);
        });
        it('B475: withoutTurnEndMarks — null senza marcatori, altrimenti la mappa ripulita', () => {
            expect(withoutTurnEndMarks(undefined)).toBeNull();
            expect(withoutTurnEndMarks({ u1: [{ id: 'frightened', value: 1 }] })).toBeNull();
            expect(withoutTurnEndMarks({ u1: [{ id: 'frightened', value: 1, droppedAt: '2:u1' }] })).toEqual({ u1: [{ id: 'frightened', value: 1 }] });
        });
        it('in una sessione senza GM (gmless) non scrive niente e risponde false', async () => {
            firebase.state = { gmUid: '', gmless: true, monsters: [] } as unknown as Session;
            expect(await updateSessionPlayerConditions('1234ABCD', 'u1', { type: 'add', id: 'prone' })).toBe(false);
            expect(updates).toEqual([]);
        });
        it('un giocatore (non GM) non scrive niente e risponde false', async () => {
            activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
            firebase.state = { gmUid: 'gm', monsters: [] } as unknown as Session;
            expect(await updateSessionPlayerConditions('1234ABCD', 'u1', { type: 'add', id: 'prone' })).toBe(false);
            expect(updates).toEqual([]);
        });
    });
    describe('F6 L2: PF, CA e commento solo GM (gmState/monsterStats)', () => {
        const row = (id: string, name: string, extra: Record<string, unknown> = {}) => ({ id, name, total: 5, isMonster: true, dex: 0, order: 1, ...extra });
        const written: Array<Record<string, unknown>> = [];
        const hp = (value: number, max = 12) => ({ value, max, temp: 0 });
        const damage = (amount: number): StatsOp => ({ kind: 'hp', expression: { kind: 'damage', amount } });
        /** Each test uses its own session code: the stats memory of gmSession.ts is per code and per module. */
        let n = 0;
        const nextCode = () => `STATS${++n}`;
        beforeEach(() => {
            written.length = 0;
            firebase.txUpdate.mockImplementation((_ref, data) => written.push(data));
            firebase.statsWriteError = null; firebase.statsWriteErrorOnce = false; firebase.beforeStatsCommit = null; firebase.statsRetries = 0;
            firebase.onSnapshot.mockReset();
            firebase.writeBatch.mockReturnValue({ update: (_ref: string, data: Record<string, unknown>) => { written.push(data); }, set: vi.fn(), commit: vi.fn(async () => {}) } as never);
            firebase.getDoc.mockImplementation(async (ref: string) => String(ref).endsWith('/gmState/monsterStats')
                ? { exists: () => firebase.stats !== null, data: () => ({ stats: firebase.stats }) }
                : String(ref).includes('/gmState/') ? { exists: () => false } : { exists: () => true, data: () => firebase.state });
            // updateDoc on the stats document: field `stats.<id>` replaced, whole document created by setDoc when missing (not-found)
            firebase.updateDoc.mockReset().mockImplementation(async (ref: unknown, field: { parts: string[] }, value: Record<string, unknown>) => {
                if (!String(ref).endsWith('/gmState/monsterStats')) return;
                if (firebase.stats === null) throw Object.assign(new Error('nf'), { code: 'not-found' });
                firebase.stats = { ...firebase.stats, [field.parts[1]]: value };
            });
            firebase.setDoc.mockReset().mockImplementation(async (...args: unknown[]) => {
                const merge = (args[2] as { merge?: boolean } | undefined)?.merge === true;
                if (!String(args[0]).endsWith('/gmState/monsterStats')) return;
                const data = args[1] as { stats?: Record<string, Record<string, unknown>> };
                // come firestore.rules (verificato sull'emulatore): creare il documento senza la mappa `stats` è rifiutato
                if (firebase.stats === null && data.stats === undefined) throw Object.assign(new Error('rules'), { code: 'permission-denied' });
                firebase.stats = { ...(merge ? firebase.stats ?? {} : {}), ...(data.stats ?? {}) };
            });
        });
        it('«-7» su un mostro con 12 PF scrive 5/12 nel solo documento GM, non nella tabella condivisa', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12), ac: 16, note: 'ferito' } };
            await updateSessionMonsterStats(code, 'a', damage(7));
            expect(firebase.stats).toEqual({ a: { hp: hp(5), ac: 16, note: 'ferito' } });
            expect(written).toEqual([]);
            expect(firebase.state.monsters).toEqual([row('a', 'Goblin 1')]);
        });
        it('due danni lanciati senza attendere il ritorno si sommano: 12 -4 -3 = 5, non 9', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            await Promise.all([updateSessionMonsterStats(code, 'a', damage(4)), updateSessionMonsterStats(code, 'a', damage(3))]);
            expect(firebase.stats.a.hp).toEqual(hp(5));
        });
        it('la CA di Goblin 1 e -7 su Goblin 2 in parallelo: restano entrambe', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12), ac: 14 }, b: { hp: hp(12), ac: 14 } };
            await Promise.all([updateSessionMonsterStats(code, 'a', { kind: 'ac', value: 18 }), updateSessionMonsterStats(code, 'b', damage(7))]);
            expect(firebase.stats).toEqual({ a: { hp: hp(12), ac: 18 }, b: { hp: hp(5), ac: 14 } });
        });
        it('senza valori memorizzati parte dallo statblock e il documento viene creato', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { monsterId: 'goblin' })] } as unknown as Session;
            await updateSessionMonsterStats(code, 'a', damage(7), { hp: hp(12), ac: 16 });
            expect(firebase.stats).toEqual({ a: { hp: hp(5), ac: 16 } });
        });
        it('L-E5b-2: la riga di un effetto applicato si aggiunge al commento letto ora, anche con due applicazioni in parallelo', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12), note: 'ferito' } };
            await Promise.all([
                updateSessionMonsterStats(code, 'a', { kind: 'note-append', value: 'Effetto: Maledizione' }),
                updateSessionMonsterStats(code, 'a', { kind: 'note-append', value: 'Effetto: Rete' }),
            ]);
            expect(firebase.stats.a).toEqual({ hp: hp(12), note: 'ferito · Effetto: Maledizione · Effetto: Rete' });
            expect(written).toEqual([]);
        });
        it('un id sconosciuto non scrive nulla', async () => {
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            await updateSessionMonsterStats(nextCode(), 'zzz', { kind: 'ac', value: 10 });
            expect(firebase.updateDoc).not.toHaveBeenCalled();
            expect(firebase.setDoc).not.toHaveBeenCalled();
            expect(firebase.stats).toBeNull();
        });
        it('le copie di un mostro del bestiario nascono con PF e CA dello statblock (nel documento solo GM)', async () => {
            firebase.state = { gmUid: 'gm', monsters: [] } as unknown as Session;
            await addSessionMonsterCopies(nextCode(), { name: 'Goblin', monsterId: 'goblin', dex: 3, stats: { hp: hp(12), ac: 16 } }, 2);
            expect(JSON.stringify(written)).not.toMatch(/"hp"|"ac"/);
            const ids = (written[0].monsters as Array<{ id: string }>).map(m => m.id);
            await vi.waitFor(() => expect(Object.keys(firebase.stats ?? {}).sort()).toEqual([...ids].sort()));
            expect(Object.values(firebase.stats!)).toEqual([{ hp: hp(12), ac: 16 }, { hp: hp(12), ac: 16 }]);
        });
        it('una scrittura della tabella toglie le voci dei combattenti usciti e non sovrascrive i valori già memorizzati', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(5), ac: 16 }, b: { hp: hp(12) } };
            // la riga di 'a' arriva nella scrittura con PF vecchi (stato dello schermo in ritardo): non deve vincere
            await changeSession(code, { monsters: [row('a', 'Goblin 1', { hp: hp(12) })] as never });
            await vi.waitFor(() => expect(firebase.stats).toEqual({ a: { hp: hp(5), ac: 16 } }));
        });
        it('se le regole rifiutano il documento la tabella viene scritta lo stesso e i valori restano sul dispositivo', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const code = nextCode();
            firebase.updateDoc.mockRejectedValue(Object.assign(new Error('denied'), { code: 'permission-denied' }));
            // regole vere: rifiutano anche la transazione del tentativo di recupero
            firebase.statsWriteError = Object.assign(new Error('denied'), { code: 'permission-denied' });
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            await expect(updateSessionMonsterStats(code, 'a', damage(4))).resolves.toBeUndefined();
            await changeSession(code, { monsters: [row('a', 'Goblin 1')] as never });
            expect(written).toHaveLength(1);
            expect(warn).toHaveBeenCalled();
            // dal secondo giro il documento non viene piu' toccato e il valore locale si somma
            firebase.updateDoc.mockClear();
            firebase.getDoc.mockClear();
            await updateSessionMonsterStats(code, 'a', damage(3));
            expect(firebase.updateDoc).not.toHaveBeenCalled();
            expect(firebase.getDoc.mock.calls.some(call => String(call[0]).endsWith('/monsterStats'))).toBe(false);
            // the GM's view of the table (watchSession) shows the sum: 12 - 4 - 3 = 5
            firebase.onSnapshot.mockImplementation((ref: string, ...args: unknown[]) => {
                // the listeners of the session document pass their options before the callbacks
                const [ok, fail] = args.filter(a => typeof a === 'function') as [(s: unknown) => void, (e: unknown) => void];
                if (ref.endsWith('/gmState/monsterStats')) fail(Object.assign(new Error('denied'), { code: 'permission-denied' }));
                else if (ref.includes('/gmState/')) ok({ exists: () => false });
                else ok({ exists: () => true, data: () => firebase.state });
                return () => {};
            });
            const seen: Session[] = [];
            watchSession(code, s => seen.push(s), () => {})();
            expect(seen[seen.length - 1].monsters[0]).toMatchObject({ id: 'a', hp: hp(5) });
            warn.mockRestore();
        });
        it('recupero: alla prima scrittura riuscita dopo la modalità locale, PF e CA scritti durante l\'avviso finiscono nel documento', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const code = nextCode();
            const denied = () => Object.assign(new Error('denied'), { code: 'permission-denied' });
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2'), row('c', 'Goblin 3')] } as unknown as Session;
            firebase.stats = { c: { hp: hp(9) } }; // valore già nel cloud, mai toccato qui: resta
            const real = firebase.updateDoc.getMockImplementation()!;
            // le regole rifiutano tutto: la scrittura e anche la transazione di recupero
            firebase.updateDoc.mockRejectedValue(denied());
            firebase.statsWriteError = denied();
            await updateSessionMonsterStats(code, 'a', damage(4), { hp: hp(12) });
            await updateSessionMonsterStats(code, 'b', { kind: 'ac', value: 18 });
            await updateSessionMonsterStats(code, 'a', damage(3));
            expect(monsterStatsLocalOnly(code)).toBe(true);
            expect(firebase.stats).toEqual({ c: { hp: hp(9) } });
            // le regole tornano a posto: passata l'attesa dopo il tentativo fallito, la scrittura successiva ricarica la copia del dispositivo e poi salva
            firebase.statsWriteError = null;
            firebase.updateDoc.mockImplementation(real);
            const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 31000);
            await updateSessionMonsterStats(code, 'b', damage(2), { hp: hp(10) });
            now.mockRestore();
            expect(monsterStatsLocalOnly(code)).toBe(false);
            expect(firebase.stats).toMatchObject({ a: { hp: hp(5) }, b: { ac: 18, hp: { value: 8 } }, c: { hp: hp(9) } });
            warn.mockRestore();
        });
        it('recupero con due dispositivi GM: X cambiato da B dopo la base resta quello di B, Y invariato nel cloud prende il valore di A', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const code = nextCode();
            const denied = () => Object.assign(new Error('denied'), { code: 'permission-denied' });
            firebase.state = { gmUid: 'gm', monsters: [row('x', 'Drago'), row('y', 'Goblin')] } as unknown as Session;
            firebase.stats = { x: { hp: hp(12) }, y: { hp: hp(12) } };
            const real = firebase.updateDoc.getMockImplementation()!;
            firebase.updateDoc.mockRejectedValue(denied());
            firebase.statsWriteError = denied();
            await updateSessionMonsterStats(code, 'x', damage(4)); // A, in locale: X 8 (base 12)
            await updateSessionMonsterStats(code, 'y', damage(2)); // A: Y 10 (base 12)
            firebase.stats = { x: { hp: hp(3) }, y: { hp: hp(12) } }; // B ha poi portato X a 3 nel cloud
            firebase.statsWriteError = null;
            firebase.updateDoc.mockImplementation(real);
            const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 31000);
            await updateSessionMonsterStats(code, 'y', { kind: 'ac', value: 15 });
            now.mockRestore();
            expect(monsterStatsLocalOnly(code)).toBe(false);
            expect(firebase.stats.x.hp).toEqual(hp(3));
            expect(firebase.stats.y).toEqual({ hp: hp(10), ac: 15 });
            warn.mockRestore();
        });
        it('dopo un recupero fallito non si ritenta per 30 s: l\'operazione in locale si applica subito, senza un altro tentativo', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const code = nextCode();
            const denied = () => Object.assign(new Error('denied'), { code: 'permission-denied' });
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            firebase.updateDoc.mockRejectedValue(denied());
            firebase.statsWriteError = denied();
            await updateSessionMonsterStats(code, 'a', damage(1)); // va in locale
            await updateSessionMonsterStats(code, 'a', damage(1)); // primo tentativo di recupero, fallito
            firebase.statsWriteError = null; // anche se ora riuscirebbe, entro 30 s non si ritenta
            await updateSessionMonsterStats(code, 'a', damage(1));
            expect(monsterStatsLocalOnly(code)).toBe(true);
            expect(firebase.stats.a.hp).toEqual(hp(12));
            warn.mockRestore();
        });
        it('legge dal cloud, non dalla copia di questo dispositivo: il danno di un\'altra scheda non si perde (cloud 8, memoria 12, -3 = 5)', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            await updateSessionMonsterStats(code, 'a', { kind: 'ac', value: 10 }); // this device now knows 12
            firebase.stats = { a: { hp: hp(8), ac: 10 } }; // the other tab hit it for 4
            await updateSessionMonsterStats(code, 'a', damage(3));
            expect(firebase.stats.a.hp).toEqual(hp(5));
        });
        it('un errore che non è dei permessi: l\'errore arriva al chiamante, la copia locale non va avanti e la coda prosegue', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            firebase.updateDoc.mockRejectedValueOnce(Object.assign(new Error('offline'), { code: 'unavailable' }));
            const failed = updateSessionMonsterStats(code, 'a', damage(4));
            const next = updateSessionMonsterStats(code, 'a', damage(3));
            await expect(failed).rejects.toMatchObject({ code: 'unavailable' });
            await expect(next).resolves.toBeUndefined();
            // the first -4 was not saved: the second one starts from 12
            expect(firebase.stats.a.hp).toEqual(hp(9));
            warn.mockRestore();
        });
        it('documento mancante: viene creato con la mappa `stats` (le regole rifiutano il solo `updatedAt`) e PF e CA restano nel cloud', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = null;
            await updateSessionMonsterStats(code, 'a', { kind: 'ac', value: 12 });
            expect(firebase.stats).toEqual({ a: { ac: 12 } });
            expect(monsterStatsLocalOnly(code)).toBe(false);
        });
        it('se il documento compare mentre si crea (not-found), la creazione non cancella gli altri combattenti', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2')] } as unknown as Session;
            firebase.stats = null;
            firebase.updateDoc.mockImplementationOnce(async () => {
                firebase.stats = { b: { hp: hp(7) } }; // the other tab created it meanwhile
                throw Object.assign(new Error('nf'), { code: 'not-found' });
            });
            await updateSessionMonsterStats(code, 'a', { kind: 'ac', value: 12 });
            expect(firebase.setDoc).not.toHaveBeenCalled();
            expect(firebase.stats).toEqual({ a: { ac: 12 }, b: { hp: hp(7) } });
        });
        it('se l\'altra scheda ha già salvato lo stesso combattente, il ripiego lo sostituisce intero (nessun campo vecchio sopravvive)', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = null;
            firebase.updateDoc.mockImplementationOnce(async () => {
                firebase.stats = { a: { hp: hp(7), note: 'commento vecchio' } };
                throw Object.assign(new Error('nf'), { code: 'not-found' });
            });
            await updateSessionMonsterStats(code, 'a', { kind: 'ac', value: 12 }, { hp: hp(12) });
            expect((firebase.stats as unknown as Record<string, Record<string, unknown>>).a).not.toHaveProperty('note');
        });
        it('F6 L17-5: PF, CA e commento non usano la transazione (offline restano in coda come prima), i contatori sì', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            firebase.statsWriteError = new Error('the transaction must not be used for hit points');
            await updateSessionMonsterStats(code, 'a', damage(4));
            await updateSessionMonsterStats(code, 'a', { kind: 'ac', value: 15 });
            await updateSessionMonsterStats(code, 'a', { kind: 'note', value: 'x' });
            expect(firebase.stats.a).toEqual({ hp: hp(8), ac: 15, note: 'x' });
            expect(firebase.updateDoc).toHaveBeenCalledTimes(3);
            firebase.statsWriteError = null;
            firebase.updateDoc.mockClear();
            await updateSessionMonsterStats(code, 'a', { kind: 'cooldown-use', action: 'Breath Weapon', rounds: 2, round: 1 });
            expect(firebase.updateDoc).not.toHaveBeenCalled();
            expect(firebase.stats.a.cooldowns).toEqual({ 'Breath Weapon': { left: 2, tickedRound: 1, used: 1 } });
        });
        it('F6 L17-5: un danno da offline (scrittura mai confermata) resta in coda nell\'SDK: dopo 5 s l\'operazione si considera fatta e la coda prosegue', async () => {
            vi.useFakeTimers();
            try {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
                firebase.stats = { a: { hp: hp(12) } };
                firebase.updateDoc.mockImplementationOnce(() => new Promise<void>(() => {})); // never acknowledged: offline
                let done = false;
                const pending = updateSessionMonsterStats(code, 'a', damage(4)).then(() => { done = true; });
                await vi.advanceTimersByTimeAsync(4000);
                expect(done).toBe(false);
                await vi.advanceTimersByTimeAsync(1500);
                await pending;
                expect(done).toBe(true);
            } finally { vi.useRealTimers(); }
        });
        it('F6 L17-5: un contatore offline (transazione fallita) porta l\'errore al chiamante e la coda prosegue', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Drago')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            firebase.statsWriteError = Object.assign(new Error('offline'), { code: 'unavailable' });
            firebase.statsWriteErrorOnce = true;
            const failed = updateSessionMonsterStats(code, 'a', { kind: 'cooldown-use', action: 'Breath Weapon', rounds: 2, round: 1 });
            const next = updateSessionMonsterStats(code, 'a', damage(4));
            await expect(failed).rejects.toMatchObject({ code: 'unavailable' });
            await expect(next).resolves.toBeUndefined();
            expect(firebase.stats.a).toEqual({ hp: hp(8) });
            warn.mockRestore();
        });
        it('F6 L17-5: se le regole rifiutano il documento, il contatore resta su questo dispositivo', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Drago')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12) } };
            firebase.statsWriteError = Object.assign(new Error('denied'), { code: 'permission-denied' });
            await expect(updateSessionMonsterStats(code, 'a', { kind: 'cooldown-use', action: 'Breath Weapon', rounds: 2, round: 1 })).resolves.toBeUndefined();
            firebase.statsWriteError = null;
            await updateSessionMonsterStats(code, 'a', { kind: 'cooldown-tick', round: 2 });
            firebase.onSnapshot.mockImplementation((ref: string, ...args: unknown[]) => {
                const [ok, fail] = args.filter(a => typeof a === 'function') as [(s: unknown) => void, (e: unknown) => void];
                if (ref.endsWith('/gmState/monsterStats')) fail(Object.assign(new Error('denied'), { code: 'permission-denied' }));
                else if (ref.includes('/gmState/')) ok({ exists: () => false });
                else ok({ exists: () => true, data: () => firebase.state });
                return () => {};
            });
            const seen: Session[] = [];
            watchSession(code, s => seen.push(s), () => {})();
            expect(seen[seen.length - 1].monsters[0]).toMatchObject({ id: 'a', hp: hp(12), cooldowns: { 'Breath Weapon': { left: 1, tickedRound: 2, used: 1 } } });
            warn.mockRestore();
        });
        it('F6 L17-5: se un altro dispositivo crea il documento tra la lettura e la scrittura, la transazione riparte e non cancella gli altri combattenti', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Drago'), row('b', 'Goblin 2')] } as unknown as Session;
            firebase.stats = null;
            firebase.beforeStatsCommit = () => { firebase.beforeStatsCommit = null; firebase.stats = { b: { hp: hp(7) } }; }; // the other device created it meanwhile
            await updateSessionMonsterStats(code, 'a', { kind: 'cooldown-ready', action: 'Breath Weapon' });
            expect(firebase.statsRetries).toBe(1);
            expect(firebase.stats).toEqual({ a: { cooldowns: { 'Breath Weapon': { left: 0, ready: true } } }, b: { hp: hp(7) } });
        });
        it('F6 L17-5: se l\'altro dispositivo ha cambiato lo stesso combattente, vince il contenuto riletto: nessun campo vecchio viene riscritto', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Drago')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(12), note: 'vecchio' } };
            firebase.beforeStatsCommit = () => { firebase.beforeStatsCommit = null; firebase.stats = { a: { hp: hp(7) } }; }; // note removed, hp lowered elsewhere
            await updateSessionMonsterStats(code, 'a', { kind: 'cooldown-ready', action: 'Rage' });
            expect(firebase.stats).toEqual({ a: { hp: hp(7), cooldowns: { Rage: { left: 0, ready: true } } } });
        });
        it('F6 L17-5: un «Usa» e un tick da due dispositivi non si sovrascrivono (la transazione riparte sul contenuto nuovo)', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Drago')] } as unknown as Session;
            firebase.stats = { a: { cooldowns: { 'Breath Weapon': { left: 3, tickedRound: 1, used: 1 } } } };
            // this device ticks at round 2 while the other one has just used Rage
            firebase.beforeStatsCommit = () => {
                firebase.beforeStatsCommit = null;
                firebase.stats = { a: { cooldowns: { 'Breath Weapon': { left: 3, tickedRound: 1, used: 1 }, Rage: { left: 2, tickedRound: 1, used: 1 } } } };
            };
            await updateSessionMonsterStats(code, 'a', { kind: 'cooldown-tick', round: 2 });
            expect(firebase.statsRetries).toBe(1);
            expect(firebase.stats.a.cooldowns).toEqual({ 'Breath Weapon': { left: 2, tickedRound: 2, used: 1 }, Rage: { left: 1, tickedRound: 2, used: 1 } });
        });
        it('F6 L17-5: «Usa» poi tick in coda, dallo stesso dispositivo, e un tick già contato non scrive nulla', async () => {
            const code = nextCode();
            firebase.state = { gmUid: 'gm', monsters: [row('a', 'Drago')] } as unknown as Session;
            firebase.stats = { a: { hp: hp(30, 30) } };
            await Promise.all([
                updateSessionMonsterStats(code, 'a', { kind: 'cooldown-use', action: 'Breath Weapon', rounds: 2, round: 1 }),
                updateSessionMonsterStats(code, 'a', { kind: 'cooldown-tick', round: 2 }),
            ]);
            expect(firebase.stats.a).toEqual({ hp: hp(30, 30), cooldowns: { 'Breath Weapon': { left: 1, tickedRound: 2, used: 1 } } });
            const before = firebase.stats;
            await updateSessionMonsterStats(code, 'a', { kind: 'cooldown-tick', round: 2 });
            expect(firebase.stats).toBe(before);
        });
        describe('F6 L17-6a: tick delle ricariche al cambio di turno (tickCooldownsOnTurn)', () => {
            const counters = { 'Breath Weapon': { left: 3, tickedRound: 1, used: 1 } };
            /** The GM view of the table: the public row plus the counters read from gmState/monsterStats. */
            const view = (extra: Record<string, unknown> = {}) => ({ monsters: [row('a', 'Drago', { cooldowns: counters }), row('pc', 'Aelfric', { isMonster: false })], ...extra });
            const setup = (code: string) => {
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Drago'), row('pc', 'Aelfric', { isMonster: false })] } as unknown as Session;
                firebase.stats = { a: { cooldowns: counters } };
                return code;
            };
            it('il turno passa a un mostro con un contatore: una sola operazione, col round appena scritto', async () => {
                const code = setup(nextCode());
                await tickCooldownsOnTurn(code, view(), 'a', 2);
                expect(firebase.stats?.a.cooldowns).toEqual({ 'Breath Weapon': { left: 2, tickedRound: 2, used: 1 } });
                expect(firebase.updateDoc).not.toHaveBeenCalled(); // il contatore passa dalla transazione, non dalla scrittura di un campo
            });
            it('il turno passa a una riga PG: nessuna operazione, nessuna scrittura', async () => {
                const code = setup(nextCode());
                const before = firebase.stats;
                await tickCooldownsOnTurn(code, view(), 'pc', 2);
                expect(firebase.stats).toBe(before);
            });
            it('un mostro senza contatori (o con il contatore già al round) non scrive nulla', async () => {
                const code = setup(nextCode());
                const before = firebase.stats;
                await tickCooldownsOnTurn(code, { monsters: [row('a', 'Drago')] }, 'a', 2);
                await tickCooldownsOnTurn(code, { monsters: [row('a', 'Drago', { cooldowns: { 'Breath Weapon': { left: 3, tickedRound: 2, used: 1 } } })] }, 'a', 2);
                expect(firebase.stats).toBe(before);
            });
            it('sessione senza GM: nessuna operazione', async () => {
                const code = setup(nextCode());
                const before = firebase.stats;
                await tickCooldownsOnTurn(code, view({ gmless: true }), 'a', 2);
                expect(firebase.stats).toBe(before);
            });
            it('dispositivo che non è del GM: nessuna operazione', async () => {
                const code = setup(nextCode());
                const before = firebase.stats;
                activateSession({ code: '1234ABCD', uid: 'player', gm: false });
                await tickCooldownsOnTurn(code, view(), 'a', 2);
                expect(firebase.stats).toBe(before);
            });
            it('indietro e di nuovo avanti allo stesso round: la seconda operazione parte ma il contatore non scala due volte', async () => {
                const code = setup(nextCode());
                await tickCooldownsOnTurn(code, view(), 'a', 2);
                const afterFirst = firebase.stats;
                await tickCooldownsOnTurn(code, view(), 'a', 2); // la vista GM era ancora quella vecchia: l'operazione parte, il servizio la riconosce già contata
                expect(firebase.stats).toBe(afterFirst);
                expect(firebase.stats?.a.cooldowns).toEqual({ 'Breath Weapon': { left: 2, tickedRound: 2, used: 1 } });
                await tickCooldownsOnTurn(code, view({ monsters: [row('a', 'Drago', { cooldowns: { 'Breath Weapon': { left: 2, tickedRound: 2, used: 1 } } })] }), 'a', 3);
                expect(firebase.stats?.a.cooldowns).toEqual({ 'Breath Weapon': { left: 1, tickedRound: 3, used: 1 } });
            });
            it('un errore del servizio (offline, regole) non si propaga: solo un avviso, il cambio di turno non si blocca', async () => {
                const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
                const code = setup(nextCode());
                firebase.statsWriteError = Object.assign(new Error('offline'), { code: 'unavailable' });
                await expect(tickCooldownsOnTurn(code, view(), 'a', 2)).resolves.toBeUndefined();
                expect(warn).toHaveBeenCalled();
                warn.mockRestore();
            });
        });
        describe('F6 L3: salute dei mostri ai giocatori (solo la banda nel documento pubblico)', () => {
            type Row = { id: string; healthBand?: string; healthHidden?: boolean };
            const lastTable = () => (written[written.length - 1].monsters as Row[]);
            beforeEach(() => {
                // the table written by the batch becomes the session document the next read finds
                firebase.writeBatch.mockReturnValue({ update: (_ref: string, data: Record<string, unknown>) => { written.push(data); firebase.state = { ...firebase.state, ...data } as unknown as Session; }, set: vi.fn(), commit: vi.fn(async () => {}) } as never);
            });
            it('con l\'interruttore acceso il documento pubblico ha healthBand e non hp/ac/note', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
                await changeSession(code, { showMonsterHealth: true, monsters: [row('a', 'Goblin 1', { hp: hp(6), ac: 16, note: 'segreto' })] as never });
                expect(written[0].monsters).toEqual([row('a', 'Goblin 1', { healthBand: 'wounded' })]);
                expect(written[0].showMonsterHealth).toBe(true);
                expect(JSON.stringify(written)).not.toMatch(/"hp"|"ac"|"note"|segreto/);
            });
            it('spento (o mai acceso) nessuna banda', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
                await changeSession(code, { monsters: [row('a', 'Goblin 1', { hp: hp(6) })] as never });
                await changeSession(code, { showMonsterHealth: false, monsters: [row('a', 'Goblin 1', { hp: hp(6) })] as never });
                expect(JSON.stringify(written)).not.toContain('healthBand');
            });
            it('interruttore globale: scrive il flag e le bande di tutta la tabella; spegnendo le toglie', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2')] } as unknown as Session;
                firebase.stats = { a: { hp: hp(6) }, b: { hp: hp(12) } };
                await setSessionMonsterHealthVisibility(code, true);
                expect(written[0].showMonsterHealth).toBe(true);
                expect(lastTable().map(m => m.healthBand)).toEqual(['wounded', 'unhurt']);
                expect(JSON.stringify(written[0])).not.toMatch(/"hp"/);
                await setSessionMonsterHealthVisibility(code, false);
                expect(written[1].showMonsterHealth).toBe(false);
                expect(lastTable().some(m => 'healthBand' in m)).toBe(false);
            });
            it('un combattente nascosto non riceve la banda; rimostrarlo la rimette', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', showMonsterHealth: true, monsters: [row('a', 'Goblin 1', { healthBand: 'wounded' }), row('b', 'Goblin 2', { healthBand: 'unhurt' })] } as unknown as Session;
                firebase.stats = { a: { hp: hp(6) }, b: { hp: hp(12) } };
                await setSessionCombatantHealthHidden(code, 'a', true);
                expect(lastTable()).toMatchObject([{ id: 'a', healthHidden: true }, { id: 'b', healthBand: 'unhurt' }]);
                expect('healthBand' in lastTable()[0]).toBe(false);
                await setSessionCombatantHealthHidden(code, 'a', false);
                expect(lastTable()[0]).toMatchObject({ id: 'a', healthBand: 'wounded' });
                expect('healthHidden' in lastTable()[0]).toBe(false);
            });
            it('quando cambiano i PF la banda pubblica segue, e la tabella si riscrive solo se la banda cambia davvero', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', showMonsterHealth: true, monsters: [row('a', 'Goblin 1', { healthBand: 'unhurt' })] } as unknown as Session;
                firebase.stats = { a: { hp: hp(12) } };
                await updateSessionMonsterStats(code, 'a', damage(1)); // 11/12: ferito
                expect(written).toHaveLength(1);
                expect(lastTable()[0].healthBand).toBe('wounded');
                await updateSessionMonsterStats(code, 'a', damage(1)); // 10/12: ancora ferito, niente scrittura
                expect(written).toHaveLength(1);
                await updateSessionMonsterStats(code, 'a', damage(5)); // 5/12: grave
                expect(written).toHaveLength(2);
                expect(lastTable()[0].healthBand).toBe('badly');
                expect(JSON.stringify(written)).not.toMatch(/"hp"/);
                await updateSessionMonsterStats(code, 'a', damage(99)); // a terra
                expect(lastTable()[0].healthBand).toBe('downed');
            });
            it('con la salute spenta i PF cambiano ma la tabella pubblica non viene toccata', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1')] } as unknown as Session;
                firebase.stats = { a: { hp: hp(12) } };
                await updateSessionMonsterStats(code, 'a', damage(7));
                expect(firebase.stats.a.hp).toEqual(hp(5));
                expect(written).toEqual([]);
            });
            it('un mostro del bestiario senza PF salvati riceve la banda dallo statblock (e i PF restano nel documento GM)', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', showMonsterHealth: true, monsters: [row('a', 'Goblin 1', { monsterId: 'goblin' }), row('b', 'Boss')] } as unknown as Session;
                await seedStatblockHealthBands(code, e => e.monsterId ? { hp: hp(12), ac: 16 } : undefined);
                expect(lastTable()).toMatchObject([{ id: 'a', healthBand: 'unhurt' }, { id: 'b' }]);
                expect('healthBand' in lastTable()[1]).toBe(false);
                expect(JSON.stringify(written)).not.toMatch(/"hp"|"ac"/);
                await vi.waitFor(() => expect(firebase.stats).toEqual({ a: { hp: hp(12), ac: 16 } }));
            });
            it('il seme dallo statblock non scrive con l\'interruttore spento, per un combattente nascosto o con PF già salvati', async () => {
                const defaults = () => ({ hp: hp(12) });
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1', { monsterId: 'goblin' })] } as unknown as Session;
                await seedStatblockHealthBands(nextCode(), defaults);
                firebase.state = { gmUid: 'gm', showMonsterHealth: true, monsters: [row('a', 'Goblin 1', { monsterId: 'goblin', healthHidden: true })] } as unknown as Session;
                await seedStatblockHealthBands(nextCode(), defaults);
                firebase.state = { gmUid: 'gm', showMonsterHealth: true, monsters: [row('a', 'Goblin 1', { monsterId: 'goblin', healthBand: 'wounded' })] } as unknown as Session;
                firebase.stats = { a: { hp: hp(6) } };
                await seedStatblockHealthBands(nextCode(), defaults);
                expect(written).toEqual([]);
            });
            it('scritture rapide della tabella (rinomina + nuovo mostro + rimozione) partono ciascuna da quella lasciata dalla precedente', async () => {
                const code = nextCode();
                firebase.state = { gmUid: 'gm', monsters: [row('a', 'Goblin 1'), row('b', 'Goblin 2')] } as unknown as Session;
                await Promise.all([renameSessionMonster(code, 'a', 'Orco'), addSessionMonster(code, 'Boss', 9), removeSessionMonster(code, 'b')]);
                const names = (firebase.state.monsters as unknown as Array<{ name: string }>).map(m => m.name).sort();
                expect(names).toEqual(['Boss', 'Orco']);
            });
            it('un errore nel rinfresco della banda non fa fallire l\'operazione sui PF', async () => {
                const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
                const code = nextCode();
                firebase.state = { gmUid: 'gm', showMonsterHealth: true, monsters: [row('a', 'Goblin 1', { healthBand: 'unhurt' })] } as unknown as Session;
                firebase.stats = { a: { hp: hp(12) } };
                firebase.txUpdate.mockImplementationOnce(() => { throw new Error('offline'); });
                await expect(updateSessionMonsterStats(code, 'a', damage(7))).resolves.toBeUndefined();
                expect(firebase.stats.a.hp).toEqual(hp(5));
                warn.mockRestore();
            });
        });
    });
    it('BF5b: a public monster initiative keeps its skill out of the shared roll and the session table, and in GM-only documents', async () => {
        const dice = { rollDiceWithResults: () => die, addRoll: (roll: DiceRoll) => shareSessionRoll(roll) };
        rollSessionMonster(dice, monster, 'Goblin', die.formula, die.label, false, { skill: 'stealth', bonus: 11 });
        await drained();
        const [, publicDoc] = firebase.txSet.mock.calls.find(call => call[0] === 'gmSessions/1234ABCD/rolls/roll-1')!;
        expect(publicDoc).not.toHaveProperty('initiativeSkill');
        expect(firebase.txSet).toHaveBeenCalledWith('gmSessions/1234ABCD/rollSecrets/roll-1', expect.objectContaining({ initiativeSkill: 'stealth', uid: 'gm' }));
        expect(JSON.stringify(firebase.state.monsters)).not.toMatch(/stealth|initiativeSkill/);
        expect(firebase.state.monsters).toEqual([expect.objectContaining({ id: 'roll-1', total: 23 })]);
        expect(firebase.skills).toEqual({ 'roll-1': 'stealth' });
    });
    it('BF5b: an older session (skills still on the entries) is read, and the next write moves them to the GM-only document', async () => {
        firebase.state = { gmUid: 'gm', monsters: [{ id: 'roll-1', name: 'Goblin', total: 10, isMonster: true, dex: 3, order: 1, monsterId: 'goblin', initiativeSkill: 'stealth' }, { id: 'other', name: 'Orc', total: 5, isMonster: true, dex: 0, order: 2 }] } as unknown as Session;
        firebase.skills = { other: 'perception' };
        const dice = { rollDiceWithResults: () => die, addRoll: (roll: DiceRoll) => shareSessionRoll(roll) };
        rollSessionMonster(dice, monster, 'Goblin', die.formula, die.label, false, { skill: 'perception', bonus: 11 });
        await drained();
        // 'roll-1' keeps being recomputed from the new roll; 'other' (skill only in the map) is not lost
        expect(firebase.skills).toEqual({ 'roll-1': 'perception', other: 'perception' });
        expect(JSON.stringify(firebase.state.monsters)).not.toMatch(/initiativeSkill/);
    });
    it('keeps secret initiative exclusively in the GM log and out of the table', async () => {
        const dice = { rollDiceWithResults: () => die, addRoll: (roll: DiceRoll) => shareSessionRoll(roll) };
        rollSessionMonster(dice, monster, 'Goblin', die.formula, die.label, true, { skill: 'perception', bonus: 11 });
        await drained();
        expect(firebase.txSet).toHaveBeenLastCalledWith('gmSessions/1234ABCD/gmRolls/roll-1', expect.objectContaining({ visibility: 'gm' }));
        expect(firebase.txUpdate).not.toHaveBeenCalled();
        expect(firebase.state.monsters).toEqual([]);
    });
    it('preserves a correction queued while the first write is still in flight', async () => {
        let finish!: () => void;
        firebase.setDoc.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
        const roll = prepareMonsterRoll(die, monster, 'Goblin', 'public');
        shareSessionRoll(roll);
        shareSessionRoll({ ...roll, total: 30 });
        expect(outbox()[0].roll.total).toBe(30);
        finish();
        await drained();
        expect(firebase.setDoc).toHaveBeenCalledTimes(2);
        expect(firebase.setDoc).toHaveBeenLastCalledWith('gmSessions/1234ABCD/rolls/roll-1', expect.objectContaining({ total: 30 }));
    });
    it('B296: a player initiative roll leaves its skill out of the shared roll and writes it to the GM-only secret document', async () => {
        const writes: Array<[string, Record<string, unknown>]> = [];
        const commit = vi.fn(async () => {});
        firebase.writeBatch.mockReturnValue({ set: (ref: string, data: Record<string, unknown>) => { writes.push([ref, data]); }, commit } as never);
        activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
        shareSessionRoll({
            ...die, id: 'init-1', kind: 'initiative', initiativeSkill: 'stealth', label: 'Initiative (Stealth)',
            labelParts: [{ k: 'gm.sessionInitiative' }, { s: ' (' }, { skill: 'stealth' }, { s: ')' }],
        } as DiceRoll);
        await drained();
        expect(firebase.setDoc).not.toHaveBeenCalled();
        const [pub, secret] = writes;
        expect(pub[0]).toBe('gmSessions/1234ABCD/rolls/init-1');
        expect(pub[1]).not.toHaveProperty('initiativeSkill');
        expect(JSON.stringify(pub[1])).not.toMatch(/stealth|Stealth/);
        expect(pub[1]).toMatchObject({ total: 23, kind: 'initiative', visibility: 'public', label: 'Initiative' });
        expect(secret[0]).toBe('gmSessions/1234ABCD/rollSecrets/init-1');
        expect(secret[1]).toMatchObject({ id: 'init-1', uid: 'gm', initiativeSkill: 'stealth', label: 'Initiative (Stealth)' });
        expect(commit).toHaveBeenCalledTimes(1);
    });
    it('B296: a player roll without an initiative skill is written as before, with no secret document', async () => {
        activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
        shareSessionRoll({ ...die, id: 'plain-1', kind: 'initiative' } as DiceRoll);
        await drained();
        expect(firebase.setDoc).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/plain-1', expect.objectContaining({ kind: 'initiative' }));
        expect(firebase.writeBatch).not.toHaveBeenCalled();
    });
    it('does not publish monster dice from a player session', () => {
        activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
        shareSessionRoll(prepareMonsterRoll(die, monster, 'Goblin', 'public'));
        expect(outbox()).toEqual([]);
        expect(firebase.setDoc).not.toHaveBeenCalled();
        expect(firebase.txSet).not.toHaveBeenCalled();
    });
    // Lotto G0, B6: in a session with no GM nobody passes `gm(code)`, so `gmRolls` is refused by firestore.rules for everyone: the roll must land in `rolls`
    it('B6: a member of a session with no GM who sends a GM-only roll (persistent damage of a monster) writes it to rolls, never to gmRolls', async () => {
        activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
        shareSessionRoll({ ...die, id: 'pers-1', label: 'Goblin: persistent damage', visibility: 'gm' } as DiceRoll);
        await drained();
        expect(firebase.setDoc).toHaveBeenCalledTimes(1);
        expect(firebase.setDoc).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/pers-1', expect.objectContaining({ visibility: 'public', total: 23 }));
        expect(firebase.setDoc).not.toHaveBeenCalledWith(expect.stringContaining('/gmRolls/'), expect.anything());
    });
    it('a tactic signal is written on the player\'s own member document, with a new number at every send; the GM writes nothing', () => {
        firebase.updateDoc.mockResolvedValue(undefined);
        sendTacticSignal('tattica');
        expect(firebase.updateDoc).not.toHaveBeenCalled();
        activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
        sendTacticSignal('tattica');
        sendTacticSignal('tattica');
        const [first, second] = firebase.updateDoc.mock.calls as [string, { tacticSignal: { tactic: string; n: string } }][];
        expect(first[0]).toBe('gmSessions/1234ABCD/members/gm');
        expect(first[1]).toMatchObject({ tacticSignal: { tactic: 'tattica' }, updatedAt: 'server-time' });
        expect(second[1].tacticSignal.n).not.toBe(first[1].tacticSignal.n);
        // Il turno in cui parte, letto da quello che la scheda sta seguendo (useTurnEffects); solo per la stessa sessione
        expect(first[1].tacticSignal).not.toHaveProperty('turn');
        for (const code of ['1234ABCD', 'ALTRA']) {
            setSessionTurn({ code, uid: 'gm', characterId: 'c', round: 3, currentTurn: 'gm', running: true });
            sendTacticSignal('tattica');
        }
        // Nessun turno in corso, o ascolto caduto (useTurnEffects pubblica 1, '', false): il turno non si sa e non si manda
        setSessionTurn({ code: '1234ABCD', uid: 'gm', characterId: 'c', round: 1, currentTurn: '', running: false });
        sendTacticSignal('tattica');
        setSessionTurn(null);
        const [, , third, fourth, fifth] = firebase.updateDoc.mock.calls as [string, { tacticSignal: { turn?: string } }][];
        expect(third[1].tacticSignal.turn).toBe('3|gm');
        expect(fourth[1].tacticSignal).not.toHaveProperty('turn');
        expect(fifth[1].tacticSignal).not.toHaveProperty('turn');
    });
    it('B2003: il GM con una scheda salvata firma da GM e da giocatore usa il PG', async () => {
        const original = firebase.auth.currentUser;
        firebase.auth.currentUser = { uid: 'gm', displayName: 'gm@example.test' };
        try {
            localStorage.setItem('pf2e-session-member', JSON.stringify({ uid: 'gm', characterName: 'Kyra', rollerName: 'gm@example.test' }));
            shareSessionRoll({ ...die, visibility: 'gm', monsterName: 'Goblin' });
            await drained();
            expect(firebase.setDoc.mock.calls[0][1]).toMatchObject({ rollerName: 'GM', characterName: 'Goblin' });
            activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
            shareSessionRoll({ ...die, id: 'player-roll' });
            expect(outbox()[0].roll.rollerName).toBe('Kyra');
            await drained();
            expect(firebase.setDoc.mock.calls[1][1]).toMatchObject({ rollerName: 'Kyra', characterName: 'Kyra' });
        } finally { firebase.auth.currentUser = original; }
    });
    it.each(['old@example.test', 'Nome Google'])('B2008: la coda vecchia sostituisce %s col personaggio del tiro', async rollerName => {
        const roll = { ...die, uid: 'gm', rollerName, characterName: 'Seelah', perception: 0, kind: 'roll', visibility: 'public' };
        localStorage.setItem('pf2e-session-roll-outbox', JSON.stringify([{ code: 'ALTRO', roll }]));
        flushSessionRolls();
        await drained();
        expect(firebase.setDoc.mock.calls[0][1]).toMatchObject({ rollerName: 'Seelah', characterName: 'Seelah' });
    });
    it.each([undefined, '', 'old@example.test'])('B2008: senza PG il reinvio omette il nome invece di inviare %s', async rollerName => {
        const roll = { ...die, uid: 'gm', rollerName, kind: 'roll', visibility: 'public' };
        localStorage.setItem('pf2e-session-roll-outbox', JSON.stringify([{ code: 'ALTRO', roll }]));
        flushSessionRolls();
        await drained();
        expect(firebase.setDoc.mock.calls[0][1]).toMatchObject({ id: die.id, uid: 'gm' });
        expect(firebase.setDoc.mock.calls[0][1]).not.toHaveProperty('rollerName');
    });
    it('B2008: un tiro nuovo senza scheda non mette un nome vuoto in coda o sul server', async () => {
        activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
        shareSessionRoll(die);
        expect(outbox()[0].roll).not.toHaveProperty('rollerName');
        await drained();
        expect(firebase.setDoc.mock.calls[0][1]).not.toHaveProperty('rollerName');
    });
    it('B6: the GM keeps the secret roll: the same GM-only roll goes to gmRolls', async () => {
        shareSessionRoll({ ...die, id: 'pers-2', visibility: 'gm' } as DiceRoll);
        await drained();
        expect(firebase.setDoc).toHaveBeenCalledWith('gmSessions/1234ABCD/gmRolls/pers-2', expect.objectContaining({ visibility: 'gm' }));
    });
    it('B6: a GM-only roll already stuck in the outbox of someone who is not the GM is sent to rolls by flushSessionRolls and the outbox empties', async () => {
        activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
        const stuck = { ...die, id: 'stuck-1', uid: 'gm', rollerName: 'P', characterName: 'P', perception: 0, kind: 'roll', visibility: 'gm' };
        localStorage.setItem('pf2e-session-roll-outbox', JSON.stringify([{ code: '1234ABCD', roll: stuck }]));
        flushSessionRolls();
        await drained();
        expect(firebase.setDoc).toHaveBeenCalledTimes(1);
        expect(firebase.setDoc).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/stuck-1', expect.objectContaining({ visibility: 'public' }));
    });
    describe('group initiative (one 3D throw of N d20)', () => {
        const entry = (id: string, name: string, monsterId: string, total = 0) => ({ id, name, total, isMonster: true, dex: 0, order: 1, monsterId });
        const groupRoll = (visibility: 'public' | 'gm'): DiceRoll & { visibility: 'public' | 'gm' } => ({
            id: 'g1', formula: '2d20', label: 'Group initiative', total: 17, modifier: 0, timestamp: 1000, isCritSuccess: false, isCritFailure: false,
            rolls: [{ count: 2, sides: 20, results: [14, 3], total: 17 }], kind: 'initiative', visibility,
            groupInitiative: { groups: [
                { name: 'Wolf', memberIds: ['w0', 'w1'], modifier: 5, skill: 'perception' },
                { name: 'Owl', memberIds: ['o0'], modifier: 2, skill: 'perception' },
            ] },
        });
        beforeEach(() => {
            firebase.state = { gmUid: 'gm', monsters: [entry('w0', 'Wolf', 'wolf'), entry('w1', 'Wolf', 'wolf'), entry('o0', 'Owl', 'owl')] } as unknown as Session;
        });

        it('publishes one log roll per type with the physical die of each, and sets the combatants of a public throw', async () => {
            shareSessionRoll(groupRoll('public'));
            await drained();
            expect(firebase.txSet).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/g1-g1', expect.objectContaining({ total: 19, formula: '1d20+5', visibility: 'public', kind: 'initiative', monsterName: 'Wolf', rolls: [expect.objectContaining({ results: [14] })] }));
            expect(firebase.txSet).toHaveBeenCalledWith('gmSessions/1234ABCD/rolls/g1-g2', expect.objectContaining({ total: 5, formula: '1d20+2', monsterName: 'Owl', rolls: [expect.objectContaining({ results: [3] })] }));
            const rollDocs = firebase.txSet.mock.calls.filter(call => String(call[0]).includes('/rolls/'));
            expect(rollDocs).toHaveLength(2);
            rollDocs.forEach(call => expect(call[1]).not.toHaveProperty('initiativeSkill'));
            expect(firebase.txSet).toHaveBeenCalledWith('gmSessions/1234ABCD/rollSecrets/g1-g1', expect.objectContaining({ initiativeSkill: 'perception' }));
            expect(firebase.state.monsters.map(m => [m.id, m.total])).toEqual([['w0', 19], ['w1', 19], ['o0', 5]]);
            expect(firebase.state.monsters).toHaveLength(3);
            expect(JSON.stringify(firebase.state.monsters)).not.toMatch(/initiativeSkill/);
            expect(firebase.skills).toEqual({ w0: 'perception', w1: 'perception', o0: 'perception' });
        });
        it('keeps a secret throw in the GM log only: the table is untouched until the GM adds it', async () => {
            shareSessionRoll(groupRoll('gm'));
            await drained();
            // A 3D correction writes the same id again. Keep the GM's private keptSecret decision.
            expect(firebase.setDoc).toHaveBeenCalledWith('gmSessions/1234ABCD/gmRolls/g1-g1', expect.objectContaining({ visibility: 'gm', total: 19, groupResult: expect.objectContaining({ memberIds: ['w0', 'w1'] }) }), { merge: true });
            expect(firebase.setDoc).toHaveBeenCalledTimes(2);
            expect(firebase.txUpdate).not.toHaveBeenCalled();
            expect(firebase.state.monsters.every(m => m.total === 0)).toBe(true);
        });
        it('never publishes the aggregate N-dice roll itself', async () => {
            shareSessionRoll(groupRoll('public'));
            await drained();
            const ids = [...firebase.txSet.mock.calls, ...firebase.setDoc.mock.calls].map(call => String(call[0]));
            expect(ids.some(id => id.endsWith('/g1'))).toBe(false);
        });
        it('does not publish a group throw from a player session', () => {
            activateSession({ code: '1234ABCD', uid: 'gm', gm: false });
            shareSessionRoll(groupRoll('public'));
            expect(outbox()).toEqual([]);
        });
    });

    it('omette i campi facoltativi assenti e rifiuta elenchi annidati prima della scrittura', async () => {
        firebase.updateDoc.mockResolvedValue(undefined);
        await changeSession('1234ABCD', { round: 3, currentTurn: undefined });
        expect.soft(firebase.updateDoc.mock.calls[0][1]).toStrictEqual({ round: 3, updatedAt: 'server-time' });
        await expect(changeSession('1234ABCD', { hiddenPlayers: [['io']] as never })).rejects.toThrow('nested-array');
        expect(firebase.updateDoc).toHaveBeenCalledTimes(1);
    });
});
