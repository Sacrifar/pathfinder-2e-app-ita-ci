// @vitest-environment happy-dom
/**
 * Mazzo del tavolo (con una sessione attiva i due mazzi sono unici): chi pesca da dove. Il servizio Firestore è finto (le sue prove
 * vere stanno in services/tableDeck.emulator.test.ts); qui si prova quando si usa il tavolo e quando si ripiega sul mazzo del dispositivo.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TABLE_CLOSED, monsterColumns } from './criticalDeck';
import { TABLE_ANSWER_MS, drawFromTable, setTableDeckDepsForTests, shuffleTable, watchTable, type TableDeckService, type TableView } from './criticalDeckTable';

const service = (over: Partial<TableDeckService> = {}): TableDeckService => ({
    drawTableCard: vi.fn(async () => ({ number: 7, reshuffled: false, deck: { hit: [7], fumble: [] } })),
    watchTableDeck: vi.fn(() => () => undefined),
    shuffleTableDeck: vi.fn(async () => undefined),
    ...over,
});
const use = (table: TableDeckService, over: Parameters<typeof setTableDeckDepsForTests>[0] = {}) => {
    const loadService = vi.fn(async () => table);
    setTableDeckDepsForTests({ hasSession: () => true, session: async () => ({ code: 'ABCD1234' }), service: loadService, online: () => true, ...over });
    return loadService;
};
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

afterEach(() => { setTableDeckDepsForTests(); vi.useRealTimers(); });

describe('pesca dal mazzo del tavolo', () => {
    it('senza sessione salvata non si carica niente', async () => {
        const session = vi.fn(async () => ({ code: 'X' }));
        const loadService = use(service(), { hasSession: () => false, session });
        expect(await drawFromTable('hit')).toEqual({ status: 'none' });
        expect(session).not.toHaveBeenCalled();
        expect(loadService).not.toHaveBeenCalled();
    });

    it('sessione salvata di un altro account: non c\'è tavolo', async () => {
        const loadService = use(service(), { session: async () => null });
        expect(await drawFromTable('hit')).toEqual({ status: 'none' });
        expect(loadService).not.toHaveBeenCalled();
    });

    it('con la sessione la carta esce dal mazzo del tavolo, per il codice della sessione', async () => {
        const table = service();
        use(table);
        expect(await drawFromTable('fumble')).toEqual({ status: 'drawn', number: 7, reshuffled: false, deck: { hit: [7], fumble: [] } });
        expect(table.drawTableCard).toHaveBeenCalledWith('ABCD1234', 'fumble');
    });

    it('senza rete non si prova nemmeno: il tavolo è irraggiungibile', async () => {
        const loadService = use(service(), { online: () => false });
        expect(await drawFromTable('hit')).toEqual({ status: 'unreachable' });
        expect(loadService).not.toHaveBeenCalled();
    });

    it('tavolo chiuso dal GM', async () => {
        use(service({ drawTableCard: async () => { throw new Error(TABLE_CLOSED); } }));
        expect(await drawFromTable('hit')).toEqual({ status: 'closed' });
    });

    it.each([
        ['regole non pubblicate', () => Object.assign(new Error('denied'), { code: 'permission-denied' })],
        ['attesa scaduta', () => new Error('timeout')],
    ])('%s: tavolo irraggiungibile, senza errori in vista', async (_name, error) => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        use(service({ drawTableCard: async () => { throw error(); } }));
        expect(await drawFromTable('hit')).toEqual({ status: 'unreachable' });
        vi.restoreAllMocks();
    });

    it.each(['session', 'service'] as const)('il caricamento (%s) che non risponde mai non blocca i tasti: irraggiungibile dopo l\'attesa', async stuck => {
        vi.useFakeTimers();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const never = () => new Promise<never>(() => undefined);
        use(service(), { [stuck]: never });
        const draw = drawFromTable('hit');
        const shuffled = shuffleTable().then(() => 'ok', () => 'failed');
        await vi.advanceTimersByTimeAsync(TABLE_ANSWER_MS);
        expect(await draw).toEqual({ status: 'unreachable' });
        expect(await shuffled).toBe('failed');
        vi.restoreAllMocks();
    });

    it('il pezzo della sessione che non si carica (senza rete a freddo): irraggiungibile', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        use(service(), { session: async () => { throw new Error('chunk'); } });
        expect(await drawFromTable('hit')).toEqual({ status: 'unreachable' });
        vi.restoreAllMocks();
    });
});

describe('stato del mazzo del tavolo', () => {
    it('senza sessione resta «none»; entrando in una sessione si ascolta il mazzo, uscendo si smette', async () => {
        const stop = vi.fn();
        let push: ((value: { deck: { hit?: number[] }; closed: boolean }) => void) | undefined;
        let fail: ((error: Error) => void) | undefined;
        const table = service({ watchTableDeck: vi.fn((_code, next, error) => { push = next; fail = error; return stop; }) });
        let code: string | null = null;
        use(table, { hasSession: () => !!code, session: async () => (code ? { code } : null) });
        const seen: TableView[] = [];
        const unwatch = watchTable(view => seen.push(view));
        await settle();
        expect(seen.at(-1)).toEqual({ status: 'none' });

        code = 'ABCD1234';
        window.dispatchEvent(new Event('pf2e-session'));
        await settle();
        expect(seen.at(-1)).toEqual({ status: 'loading', code: 'ABCD1234' });
        push!({ deck: { hit: [1] }, closed: false });
        expect(seen.at(-1)).toEqual({ status: 'ok', code: 'ABCD1234', deck: { hit: [1] } });
        push!({ deck: { hit: [1] }, closed: true });
        expect(seen.at(-1)).toEqual({ status: 'closed', code: 'ABCD1234' });
        fail!(Object.assign(new Error('denied'), { code: 'permission-denied' }));
        expect(seen.at(-1)).toEqual({ status: 'unreachable', code: 'ABCD1234' });

        // Same session again (auth change): no second listener
        window.dispatchEvent(new Event('pf2e-session'));
        await settle();
        expect(table.watchTableDeck).toHaveBeenCalledTimes(1);

        code = null;
        window.dispatchEvent(new Event('pf2e-session'));
        await settle();
        expect(stop).toHaveBeenCalledTimes(1);
        expect(seen.at(-1)).toEqual({ status: 'none' });
        unwatch();
    });

    it('nessuna risposta (senza rete, niente in cache): dopo l\'attesa è irraggiungibile, e una risposta tardiva vale ancora', async () => {
        vi.useFakeTimers();
        let push: ((value: { deck: { hit?: number[] }; closed: boolean }) => void) | undefined;
        use(service({ watchTableDeck: (_code, next) => { push = next; return () => undefined; } }));
        const seen: TableView[] = [];
        const unwatch = watchTable(view => seen.push(view));
        await vi.advanceTimersByTimeAsync(10);
        expect(seen.at(-1)!.status).toBe('loading');
        await vi.advanceTimersByTimeAsync(TABLE_ANSWER_MS);
        expect(seen.at(-1)).toEqual({ status: 'unreachable', code: 'ABCD1234' });
        push!({ deck: { hit: [2] }, closed: false });
        expect(seen.at(-1)).toEqual({ status: 'ok', code: 'ABCD1234', deck: { hit: [2] } });
        await vi.advanceTimersByTimeAsync(TABLE_ANSWER_MS);
        expect(seen.at(-1)!.status).toBe('ok');
        unwatch();
        vi.useRealTimers();
    });

    it.each([
        ['non risponde mai', () => new Promise<never>(() => undefined)],
        ['non si carica', () => Promise.reject(new Error('chunk'))],
    ])('la sessione che %s: il mazzo del tavolo risulta irraggiungibile, non resta in caricamento', async (_name, session) => {
        vi.useFakeTimers();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        use(service(), { session });
        const seen: TableView[] = [];
        const unwatch = watchTable(view => seen.push(view));
        await vi.advanceTimersByTimeAsync(TABLE_ANSWER_MS + 10);
        expect(seen.at(-1)).toEqual({ status: 'unreachable', code: '' });
        unwatch();
        vi.restoreAllMocks();
    });

    it('smesso di guardare, non resta nessun ascolto', async () => {
        const stop = vi.fn();
        use(service({ watchTableDeck: () => stop }));
        const unwatch = watchTable(() => undefined);
        await settle();
        unwatch();
        expect(stop).toHaveBeenCalledTimes(1);
    });

    it('il rimescolo va al mazzo del tavolo; senza sessione è un errore (non tocca niente)', async () => {
        const table = service();
        use(table);
        await shuffleTable();
        expect(table.shuffleTableDeck).toHaveBeenCalledWith('ABCD1234');
        use(table, { hasSession: () => false });
        await expect(shuffleTable()).rejects.toThrow();
    });
});

describe('riga dei mazzi per un Colpo di un mostro', () => {
    it.each([
        ['un\'arma in mischia', 'piercing', 'agile, finesse', { hit: 'piercing', fumble: 'melee' }],
        ['un morso (senz\'armi)', 'piercing', 'unarmed, reach-10', { hit: 'piercing', fumble: 'unarmed' }],
        ['un arco', 'piercing', 'deadly-d10, range-increment-100, reload-0', { hit: 'piercing', fumble: 'ranged' }],
        ['un\'arma da lancio a distanza', 'slashing', 'thrown, range-increment-20', { hit: 'slashing', fumble: 'ranged' }],
        ['la versione in mischia di un\'arma da lancio', 'piercing', 'agile, thrown-10', { hit: 'piercing', fumble: 'melee' }],
        ['una bomba', 'fire', 'bomb, thrown, range-increment-20', { hit: 'bombSpell', fumble: 'ranged' }],
        ['un Colpo senz\'armi a distanza', 'bludgeoning', 'unarmed, range-increment-30', { hit: 'bludgeoning', fumble: 'unarmed' }],
    ])('%s', (_name, damageType, traits, expected) => {
        expect(monsterColumns(damageType, traits)).toEqual(expected);
    });

    it('un danno d\'energia non ha una riga del colpo: si mostrano tutte', () => {
        expect(monsterColumns('fire', 'unarmed')).toEqual({ hit: undefined, fumble: 'unarmed' });
        expect(monsterColumns('', '')).toEqual({ hit: undefined, fumble: 'melee' });
    });
});
