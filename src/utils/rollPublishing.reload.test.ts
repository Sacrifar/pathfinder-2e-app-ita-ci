import { describe, expect, it, vi } from 'vitest';
import type { DiceRoll } from '../types/dice';
import { createPendingRollTracker, PENDING_ROLL_MAX_AGE_MS, restorePendingRolls, type PendingRollStore } from './rollPublishing';

/**
 * Lotto R3a: i tiri che aspettano i dadi 3D sopravvivono a una ricarica della pagina. Il tracker salva la lista dei tiri in attesa
 * (con l'istante in cui sono entrati); la nuova istanza li rilegge (`restore`) e li invia una volta sola (`settleRestored`), se non sono scaduti.
 */
const roll = (id: string, total = 25, formula = '1d20+5'): DiceRoll => ({
    id, formula, label: 'Iniziativa', total, modifier: 5, kind: 'initiative',
    rolls: [{ count: 1, sides: 20, results: [total - 5], total: total - 5 }],
    isCritSuccess: false, isCritFailure: false, timestamp: 1,
});

/** Uno slot in memoria con la stessa forma di `sessionStorageSlot`; `raw` e' cio' che resterebbe nel browser tra due caricamenti. */
function memoryStore(initial: string | null = null): PendingRollStore & { raw: string | null } {
    const store = {
        raw: initial,
        read: () => store.raw,
        write: (value: string) => { store.raw = value; },
        remove: () => { store.raw = null; },
    };
    return store;
}
const noTimers = { set: () => 0, clear: () => undefined };
const tracker = (publish: (r: DiceRoll) => void, store: PendingRollStore, now: () => number) =>
    createPendingRollTracker(publish, noTimers, 45_000, { store, now });

describe('tiri in attesa che sopravvivono alla ricarica (R3a)', () => {
    it('un tiro in attesa viene salvato; la nuova istanza lo rilegge e lo invia una volta sola', () => {
        const store = memoryStore();
        const first = vi.fn();
        const before = tracker(first, store, () => 1_000);
        before.add(roll('r1'));
        expect(first).not.toHaveBeenCalled(); // i dadi non sono atterrati
        expect(store.raw).toContain('"r1"');

        // ricarica: istanza nuova, stesso storage
        const sent = vi.fn();
        const after = tracker(sent, store, () => 5_000);
        expect(after.restore()).toBe(1);
        expect(after.hasRestored()).toBe(true);
        expect(sent).not.toHaveBeenCalled(); // finche' la sessione non e' collegata nulla parte
        after.settleRestored();
        expect(sent).toHaveBeenCalledTimes(1);
        expect(sent).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1', total: 25 }));
        // inviato: non resta nello storage e un secondo invio non fa nulla
        expect(store.raw).toBeNull();
        after.settleRestored();
        expect(sent).toHaveBeenCalledTimes(1);
        // una terza istanza (seconda ricarica) non lo trova piu'
        expect(tracker(vi.fn(), store, () => 6_000).restore()).toBe(0);
    });

    it('un tiro piu\' vecchio della scadenza non si invia e sparisce dallo storage', () => {
        const store = memoryStore();
        tracker(vi.fn(), store, () => 0).add(roll('old'));
        const sent = vi.fn();
        const after = tracker(sent, store, () => PENDING_ROLL_MAX_AGE_MS + 1);
        expect(after.restore()).toBe(0);
        after.settleRestored();
        expect(sent).not.toHaveBeenCalled();
        expect(store.raw).toBeNull();
    });

    it('un tiro ripreso che invecchia mentre aspetta la sessione non si invia', () => {
        const store = memoryStore();
        tracker(vi.fn(), store, () => 0).add(roll('late'));
        let now = 1_000;
        const sent = vi.fn();
        const after = tracker(sent, store, () => now);
        expect(after.restore()).toBe(1);
        now = PENDING_ROLL_MAX_AGE_MS + 5_000; // la sessione si collega troppo tardi
        after.settleRestored();
        expect(sent).not.toHaveBeenCalled();
        expect(store.raw).toBeNull();
    });

    it('nessun doppione: lo stesso id salvato due volte, o gia\' in attesa, vale uno', () => {
        const entry = { roll: roll('dup'), at: 100 };
        const store = memoryStore(JSON.stringify([entry, entry, { roll: roll('other'), at: 100 }]));
        const sent = vi.fn();
        const after = tracker(sent, store, () => 200);
        expect(after.restore()).toBe(2);
        after.add(roll('dup', 30)); // il giocatore ritira lo stesso id: sostituisce, non raddoppia
        after.settleRestored();
        const ids = sent.mock.calls.map(call => (call[0] as DiceRoll).id).sort();
        expect(ids).toEqual(['other']); // 'dup' e' ancora in attesa dei suoi dadi (non e' piu' «ripreso»)
        expect(after.isPending('dup')).toBe(true);
    });

    it('un tiro che atterra (complete) o va in ripiego esce dallo storage: la ricarica successiva non lo reinvia', () => {
        const store = memoryStore();
        const published = vi.fn();
        const live = tracker(published, store, () => 1_000);
        live.add(roll('a'));
        live.add(roll('b')); // il nuovo tiro sostituisce 'a': pubblicato col pre-tirato
        expect(published).toHaveBeenCalledTimes(1);
        expect(store.raw).not.toContain('"a"');
        live.complete(roll('b', 18));
        expect(published).toHaveBeenCalledTimes(2);
        expect(store.raw).toBeNull();
        expect(tracker(vi.fn(), store, () => 2_000).restore()).toBe(0);
    });

    it('i tiri finali (senza dadi da aspettare) non si salvano', () => {
        const store = memoryStore();
        const live = tracker(vi.fn(), store, () => 1);
        live.add(roll('flat', 20, '20'));
        expect(store.raw).toBeNull();
    });

    it('storage corrotto, vuoto o con voci malformate: nessun errore e niente di inviato', () => {
        expect(restorePendingRolls(null, 0)).toEqual([]);
        expect(restorePendingRolls('{non json', 0)).toEqual([]);
        expect(restorePendingRolls('{"a":1}', 0)).toEqual([]);
        expect(restorePendingRolls(JSON.stringify([null, {}, { roll: {}, at: 1 }, { roll: { id: 'x', formula: '1d20' } }]), 0)).toEqual([]);
        // un istante nel futuro lontano (orologio cambiato) non vale
        expect(restorePendingRolls(JSON.stringify([{ roll: roll('f'), at: 10 * PENDING_ROLL_MAX_AGE_MS }]), 0)).toEqual([]);
        // un tiro manuale (gia' finale) non ha dadi da aspettare
        expect(restorePendingRolls(JSON.stringify([{ roll: { ...roll('m'), manual: true }, at: 0 }]), 0)).toEqual([]);
    });

    describe('il tiro salvato appartiene a una sessione e a un giocatore', () => {
        type Owner = { code: string; uid: string } | null;
        const withOwner = (publish: (r: DiceRoll) => void, store: PendingRollStore, getOwner: () => Owner) =>
            createPendingRollTracker(publish, noTimers, 45_000, { store, now: () => 1_000, owner: getOwner });
        const A = { code: 'AAAA1111', uid: 'u1' };

        it('stessa sessione e stesso giocatore dopo la ricarica: si pubblica', () => {
            const store = memoryStore();
            withOwner(vi.fn(), store, () => A).add(roll('r1'));
            expect(store.raw).toContain('AAAA1111');
            const sent = vi.fn();
            const after = withOwner(sent, store, () => ({ ...A }));
            after.restore();
            after.settleRestored();
            expect(sent).toHaveBeenCalledTimes(1);
        });

        it('tiro salvato per la sessione A, giocatore rientrato nella sessione B: non si pubblica e sparisce dallo store', () => {
            const store = memoryStore();
            withOwner(vi.fn(), store, () => A).add(roll('r1'));
            const sent = vi.fn();
            const after = withOwner(sent, store, () => ({ code: 'BBBB2222', uid: 'u1' }));
            expect(after.restore()).toBe(1);
            after.settleRestored();
            expect(sent).not.toHaveBeenCalled();
            expect(store.raw).toBeNull();
        });

        it('stessa sessione ma un altro giocatore (altro account): non si pubblica', () => {
            const store = memoryStore();
            withOwner(vi.fn(), store, () => A).add(roll('r1'));
            const sent = vi.fn();
            const after = withOwner(sent, store, () => ({ code: A.code, uid: 'u2' }));
            after.restore();
            after.settleRestored();
            expect(sent).not.toHaveBeenCalled();
        });

        it('senza sessione attiva (prima o dopo la ricarica) un tiro ripreso non si pubblica', () => {
            const noOwnerStore = memoryStore();
            withOwner(vi.fn(), noOwnerStore, () => null).add(roll('r1')); // nessuna sessione quando il tiro e' entrato in attesa
            const sentA = vi.fn();
            const afterA = withOwner(sentA, noOwnerStore, () => A);
            afterA.restore();
            afterA.settleRestored();
            expect(sentA).not.toHaveBeenCalled();

            const store = memoryStore();
            withOwner(vi.fn(), store, () => A).add(roll('r2'));
            const sentB = vi.fn();
            const afterB = withOwner(sentB, store, () => null); // sessione lasciata prima della ricarica
            afterB.restore();
            afterB.settleRestored();
            expect(sentB).not.toHaveBeenCalled();
        });

        it('un tiro ripreso sostituito da un tiro nuovo passa dallo stesso controllo del proprietario', () => {
            const store = memoryStore();
            withOwner(vi.fn(), store, () => A).add(roll('r1'));
            const sent = vi.fn();
            const after = withOwner(sent, store, () => ({ code: 'BBBB2222', uid: 'u1' }));
            after.restore();
            after.add(roll('r2')); // il nuovo tiro fa uscire il vecchio: non deve finire nella sessione B
            expect(sent).not.toHaveBeenCalled();
            expect(after.isPending('r2')).toBe(true);
        });
    });

    it('due schede dello stesso giocatore, con store separati, non si toccano', () => {
        const storeA = memoryStore();
        const storeB = memoryStore();
        const owner = () => ({ code: 'AAAA1111', uid: 'u1' });
        const sentA = vi.fn();
        const sentB = vi.fn();
        const tabA = createPendingRollTracker(sentA, noTimers, 45_000, { store: storeA, now: () => 1_000, owner });
        const tabB = createPendingRollTracker(sentB, noTimers, 45_000, { store: storeB, now: () => 1_000, owner });
        tabA.add(roll('a1'));
        tabB.add(roll('b1')); // il persist della scheda B non cancella il tiro della scheda A
        expect(storeA.raw).toContain('"a1"');
        expect(storeA.raw).not.toContain('"b1"');
        expect(storeB.raw).toContain('"b1"');
        expect(storeB.raw).not.toContain('"a1"');
        // la scheda B si ricarica: ripristina e pubblica solo il suo tiro, mai quello ancora in attesa nella scheda A
        const sentB2 = vi.fn();
        const tabB2 = createPendingRollTracker(sentB2, noTimers, 45_000, { store: storeB, now: () => 2_000, owner });
        expect(tabB2.restore()).toBe(1);
        tabB2.settleRestored();
        expect(sentB2.mock.calls.map(call => (call[0] as DiceRoll).id)).toEqual(['b1']);
        expect(tabA.isPending('a1')).toBe(true);
        expect(storeA.raw).toContain('"a1"');
        expect(sentA).not.toHaveBeenCalled();
    });

    it('senza storage il tracker si comporta come prima', () => {
        const published = vi.fn();
        const plain = createPendingRollTracker(published, noTimers);
        plain.add(roll('p'));
        expect(plain.restore()).toBe(0);
        plain.complete(roll('p', 12));
        expect(published).toHaveBeenCalledTimes(1);
    });
});
