import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { tickTurnEffects } from '../utils/turnEffects';
import { createGMMonster } from '../data/gmMonsters';

vi.mock('./firebase', () => ({ auth: { currentUser: null }, db: {} }));
vi.mock('firebase/firestore', () => ({}));

// Due istanze dei soli moduli con stato per scheda, senza ricaricare il dataset di gioco.
async function scheda() {
    const { moduleCache } = (globalThis as unknown as { __vitest_worker__: {
        moduleCache: Map<string, unknown> & { invalidateDepTree(ids: string[]): void }
    } }).__vitest_worker__;
    moduleCache.invalidateDepTree([...moduleCache.keys()].filter(id => id.replace(/\\/g, '/').endsWith('/utils/safeStorage.ts')));
    return {
        ...await import('./accountArchive'), ...await import('../utils/characterStorage'),
        ...await import('../utils/archiveSession'), ...await import('../utils/safeStorage'),
        ...await import('../utils/gmMonsterStorage'), ...await import('../utils/gmEncounterLibrary'),
        ...await import('../utils/gmItemLibrary'),
        ...await import('../utils/gmArchiveRecovery'), ...await import('../utils/customPack'),
    };
}
type Scheda = Awaited<ReturnType<typeof scheda>>;
let a: Scheda, b: Scheda;
beforeAll(async () => { a = await scheda(); b = await scheda(); });

class Memoria {
    dati = new Map<string, string>();
    quota = Infinity;
    scritture = 0;
    iniziale = 0;
    esaurisciAlla = Infinity;
    get uso() { return [...this.dati].reduce((n, [k, v]) => n + k.length + v.length, 0); }
    getItem(k: string) { return this.dati.get(k) ?? null; }
    removeItem(k: string) { this.dati.delete(k); }
    setItem(k: string, v: string) {
        // La quota può impedire la crescita, ma deve sempre poter contenere gli originali.
        if (++this.scritture === this.esaurisciAlla) this.quota = Math.max(this.uso, this.iniziale);
        const prima = this.getItem(k);
        const dopo = this.uso + v.length + (prima === null ? k.length : -prima.length);
        if (dopo > this.quota) throw new DOMException('Quota', 'QuotaExceededError');
        this.dati.set(k, v);
    }
}
let memoria: Memoria;
function ricarica(t: Scheda) {
    t._resetCharacterStorageForTests();
    t._resetSafeStorageForTests();
    t.bindArchive(t.archiveOwner());
}
function prepara() {
    memoria = new Memoria();
    vi.stubGlobal('localStorage', memoria);
    ricarica(a);
    ricarica(b);
}
beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    prepara();
});
afterEach(() => {
    vi.useRealTimers();
    for (const t of [a, b]) { t._resetCharacterStorageForTests(); t._resetSafeStorageForTests(); }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const pg = (id: string) => ({ id, name: id, notes: 'à'.repeat(500), updatedAt: '2026-12-01' } as Character);
const rotto = { monsters: [null, { name: 'testo da conservare' }], tombstones: { vecchio: 3 } };
const copia = (extra = {}) => JSON.stringify({ characters: [pg('Valeros')], ...extra });
const nomi = (t: Scheda) => t.loadCharacters().map(c => c.name);

// B1049: dopo 100 letture la memoria finta cede, così anche il vecchio ciclo
// sincrono termina e la prova segnala la sovrascrittura senza bloccare Vitest.
function occupaCopie() {
    let letture = 0;
    const leggi = memoria.getItem.bind(memoria);
    return vi.spyOn(memoria, 'getItem').mockImplementation(key =>
        key.startsWith('pf2e-damaged:') && ++letture <= 100 ? 'occupato' : leggi(key));
}

it('B1049: senza nomi liberi il cambio di account lascia intatta la copia illeggibile', () => {
    const key = a.parkedKey('anna');
    memoria.setItem(key, '{rotto');
    occupaCopie();
    expect(a.switchArchive(null, 'anna')).toBe(false);
    expect([...memoria.dati]).toEqual([[key, '{rotto']]);
}, 1000);

it('B1049: senza nomi liberi il recupero GM conserva elenco e cancellazioni', async () => {
    memoria.setItem('elenco', '{rotto');
    memoria.setItem('storia', '{"orco":1}');
    const prima = new Map(memoria.dati);
    occupaCopie();
    expect(await a.recoverGMArchive({
        key: 'elenco', tombstones: 'storia', readable: () => false, event: 'recupero', download: vi.fn(),
    }, false)).toBe(false);
    expect(memoria.dati).toEqual(prima);
}, 1000);

it('B1049: senza nomi liberi il pacchetto si salva solo quando Riprova può fare la copia', () => {
    const key = a.CUSTOM_PACK_STORAGE_KEY;
    memoria.setItem(key, '{rotto');
    a.resetCustomPackCache();
    const occupate = occupaCopie();
    try {
        a.setCustomPack(a.emptyCustomPack());
        expect([...memoria.dati]).toEqual([[key, '{rotto']]);
        const inAttesa = a.getPendingCustomValue(key);
        expect(inAttesa).not.toBeNull();
        occupate.mockRestore();
        a.retryCustomSaves();
        expect(a.getPendingCustomValue(key)).toBeNull();
        expect(memoria.getItem(key)).toBe(inAttesa);
        expect([...memoria.dati.values()]).toContain('{rotto');
    } finally {
        a.resetCustomPackCache();
    }
}, 1000);

function dueSchede() {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00Z') });
    const prima = a.upsertCharacter({
        ...createEmptyCharacter(), ...pg('Valeros'), heroPoints: 1, conditions: [{ id: 'frightened', value: 3 }],
    }, { immediate: true });
    b.loadCharacters();
    return prima;
}

for (const evento of [false, true]) {
    for (const quota of [false, true]) {
        it(`timer vecchio, evento ${evento}, quota ${quota}: resta la modifica più recente anche nel cloud`, () => {
            const prima = dueSchede();
            const save = vi.fn(async () => {});
            a.setCloudSynchronizer({ save, delete: async () => {} });
            if (quota) memoria.quota = memoria.uso;
            const vecchia = a.upsertCharacter(tickTurnEffects(prima), { immediate: quota });
            expect(vecchia.conditions[0].value).toBe(2);
            if (quota) expect(a.hasStorageSaveError()).toBe(true);
            // Con immediate il primo invio avviene prima della seconda modifica.
            expect(save).toHaveBeenCalledTimes(quota ? 1 : 0);
            save.mockClear();
            memoria.quota = Infinity;
            vi.advanceTimersByTime(1);
            const ultima = b.upsertCharacter({ ...prima, heroPoints: 3 }, { immediate: true });
            expect(ultima.updatedAt > vecchia.updatedAt).toBe(true);
            if (evento) a.refreshCharacters();
            vi.advanceTimersByTime(1200);
            a.flushCharacterStorage();
            expect(a.getCharacter(prima.id)).toEqual(ultima);
            expect(save).not.toHaveBeenCalled();
            ricarica(a);
            expect(a.getCharacter(prima.id)).toEqual(ultima);
        });

        it(`eliminazione prima del timer, evento ${evento}, quota ${quota}: resta solo il PG nuovo`, () => {
            const prima = dueSchede();
            if (quota) memoria.quota = memoria.uso;
            a.upsertCharacter({ ...prima, heroPoints: 2 });
            a.upsertCharacter(pg('Kyra'), { immediate: quota });
            if (quota) expect(a.hasStorageSaveError()).toBe(true);
            memoria.quota = Infinity;
            b.deleteCharacter(prima.id);
            if (evento) a.refreshCharacters();
            vi.advanceTimersByTime(500);
            a.flushCharacterStorage();
            ricarica(a);
            expect(nomi(a)).toEqual(['Kyra']);
        });
    }
}

it('modifica successiva alla cancellazione prima della notifica, anche a orologio indietro', () => {
    const prima = dueSchede();
    const primaModifica = a.upsertCharacter({ ...prima, heroPoints: 2 });
    b.deleteCharacter(prima.id);
    vi.setSystemTime(new Date('2020-01-01'));
    const ultima = a.upsertCharacter({ ...primaModifica, heroPoints: 3 });
    expect(ultima.updatedAt > primaModifica.updatedAt).toBe(true);
    a.refreshCharacters();
    vi.advanceTimersByTime(500);
    ricarica(a);
    expect(a.getCharacter(prima.id)).toEqual(ultima);
});

it('stesso millisecondo, prevale la copia già scritta su quella ancora nel timer', () => {
    const prima = dueSchede();
    const sospesa = a.upsertCharacter({ ...prima, heroPoints: 2 });
    const altra = b.upsertCharacter({ ...prima, heroPoints: 3 }, { immediate: true });
    expect(sospesa.updatedAt).toBe(altra.updatedAt);
    vi.advanceTimersByTime(500);
    expect(a.getCharacter(prima.id)).toEqual(altra);
});

it('riprova immediata della stessa modifica restituisce la copia vincente', () => {
    const prima = dueSchede();
    memoria.quota = memoria.uso;
    const sospesa = a.upsertCharacter({ ...prima, heroPoints: 2 }, { immediate: true });
    expect(a.hasStorageSaveError()).toBe(true);
    memoria.quota = Infinity;
    vi.advanceTimersByTime(2);
    const ultima = b.upsertCharacter({ ...prima, heroPoints: 3 }, { immediate: true });
    expect(a.upsertCharacter(sospesa, { immediate: true })).toEqual(ultima);
});

it('cambio account prima della risposta di Firebase, la coda non ripristina la copia superata', () => {
    const prima = dueSchede();
    a.switchArchive(null, 'anna');
    b.switchArchive(null, 'anna');
    a.upsertCharacter(tickTurnEffects(prima), { immediate: true });
    vi.advanceTimersByTime(1);
    b.upsertCharacter({ ...prima, heroPoints: 3 }, { immediate: true });
    expect(a.switchArchive('anna', 'bruno')).toBe(true);
    expect(nomi(a)).toEqual([]);
    expect(a.switchArchive('bruno', 'anna')).toBe(true);
    expect(a.getCharacter(prima.id)?.heroPoints).toBe(3);
});

it('cancellazione dopo due modifiche con orologio indietro e notifica in ritardo', () => {
    const prima = dueSchede();
    const seconda = a.upsertCharacter({ ...prima, heroPoints: 2 }, { immediate: true });
    a.upsertCharacter({ ...seconda, heroPoints: 3 }, { immediate: true });
    vi.setSystemTime(new Date('2020-01-01'));
    b.deleteCharacter(prima.id);
    ricarica(a);
    expect(nomi(a)).toEqual([]);
});

it('data non valida o assente, la normalizzazione silenziosa non scavalca una modifica vera', () => {
    const prima = dueSchede();
    a.upsertCharacter({ ...prima, updatedAt: '???', name: 'Bozza' }, { silent: true });
    const altra = b.upsertCharacter({ ...prima, heroPoints: 3 }, { immediate: true });
    vi.advanceTimersByTime(500);
    expect(a.getCharacter(prima.id)).toEqual(altra);
    a.saveCharacters([{ ...prima, updatedAt: '' }]);
    b.upsertCharacter({ ...altra, heroPoints: 2 }, { immediate: true });
    vi.advanceTimersByTime(500);
    expect(a.getCharacter(prima.id)?.heroPoints).toBe(2);
});

it('quota stretta, copia mista, ricarica e nuovo accesso ritrovano Valeros', () => {
    const key = a.parkedKey('anna');
    const originale = copia({ monsters: rotto });
    memoria.setItem(key, originale);
    memoria.quota = memoria.uso + 75;
    expect(a.switchArchive(null, 'anna')).toBe(false);
    expect(memoria.getItem(key)).toBe(originale);
    ricarica(a);
    memoria.quota = memoria.uso + 200;
    expect(a.switchArchive(a.archiveOwner(), 'anna')).toBe(true);
    expect(nomi(a)).toEqual(['Valeros']);
    expect([...memoria.dati.values()].filter(v => v.includes('testo da conservare'))).toEqual([JSON.stringify({ monsters: rotto })]);
});

it('due schede senza account, la seconda legge prima del primo salvataggio', () => {
    expect(nomi(b)).toEqual([]);
    memoria.setItem(a.parkedKey('anna'), copia());
    expect(a.switchArchive(null, 'anna')).toBe(true);
    expect(b.archiveIsCurrent()).toBe(false);
    expect(b.switchArchive(null, 'anna')).toBe(true);
    expect(nomi(b)).toEqual(['Valeros']);
    expect(nomi(a)).toEqual(['Valeros']);
    b.upsertCharacter(pg('Kyra'), { immediate: true });
    a.upsertCharacter(pg('Merisiel'), { immediate: true });
    ricarica(a);
    expect(nomi(a).sort()).toEqual(['Kyra', 'Merisiel', 'Valeros']);
});

it('la seconda scheda conserva anche il PG scritto poco prima dell’accesso e ancora nel timer', () => {
    b.upsertCharacter(pg('Kyra'));
    memoria.setItem(a.parkedKey('anna'), copia());
    expect(a.switchArchive(null, 'anna')).toBe(true);
    expect(b.switchArchive(null, 'anna')).toBe(true);
    expect(nomi(b)).toEqual(['Valeros', 'Kyra']);
    b.flushCharacterStorage();
    ricarica(b);
    expect(b.switchArchive('anna', null)).toBe(true);
    expect(b.switchArchive(null, 'anna')).toBe(true);
    expect(nomi(b)).toEqual(['Valeros', 'Kyra']);
});

it('una riga guasta non rende irraggiungibile il PG sano della stessa lista', () => {
    memoria.setItem(a.parkedKey('anna'), copia({ characters: [pg('Valeros'), { note: 'riga guasta' }] }));
    expect(a.switchArchive(null, 'anna')).toBe(true);
    expect(nomi(a)).toEqual(['Valeros']);
    expect([...memoria.dati.values()]).toContain(JSON.stringify({ characters: [{ note: 'riga guasta' }] }));
});

it('scadenza prima dell’evento storage, conserva anche il nuovo PG offline dell’altra scheda', async () => {
    const cloud = new Map<string, Character>();
    a.switchArchive(null, 'anna');
    a.setCloudSynchronizer({
        save: async c => { cloud.set(c.id, c); },
        delete: async id => { cloud.delete(id); },
    });
    a.upsertCharacter(pg('Valeros'), { immediate: true });
    await a.waitForCloudOps();
    a.setCloudSynchronizer(null);
    expect(a.getPendingSaves()).toEqual([]);
    b.switchArchive(null, 'anna');
    b.upsertCharacter(pg('Kyra'), { immediate: true });
    expect(a.switchArchive('anna', null, { expired: a.loadCharacters() })).toBe(true);
    ricarica(a);
    expect(a.switchArchive(null, 'bruno')).toBe(true);
    expect(nomi(a)).toEqual([]);
    expect(a.switchArchive('bruno', 'anna')).toBe(true);
    expect(cloud.get('Valeros')).toEqual(pg('Valeros'));
    expect(nomi(a)).toEqual(['Valeros', 'Kyra']);
});

it('quota finita alla coda, ricarica e cambio account prima del primo invio', () => {
    memoria.setItem(a.parkedKey('anna'), copia());
    memoria.quota = memoria.uso + a.ARCHIVE_OWNER_KEY.length + 'anna'.length;
    expect(a.switchArchive(null, 'anna')).toBe(false);
    expect(memoria.getItem(a.parkedKey('anna'))).toBe(copia());
    expect(memoria.getItem(a.PENDING_SAVES_KEY)).toBeNull();
    memoria.quota = Infinity;
    ricarica(a);
    expect(a.switchArchive(a.archiveOwner(), 'bruno')).toBe(true);
    expect(nomi(a)).toEqual([]);
    expect(a.switchArchive('bruno', 'anna')).toBe(true);
    expect(nomi(a)).toEqual(['Valeros']);
    expect(a.getPendingSaves()).toEqual(['Valeros']);
});

function librerie() {
    a.saveGMMonsters([{ ...createGMMonster(), id: 'm', name: 'Orco', updatedAt: 5 }]);
    a.saveGMEncounters([{ id: 'e', name: 'Bosco', creatures: [], hazards: [], createdAt: 5, updatedAt: 5 }]);
    const custom = { description: '', level: 1, priceGp: 1, category: 'equipment', rarity: 'common', traits: [] };
    a.saveGMItemLibrary(a.sanitizeGMItemLibrary([{ id: 'i', item: { id: 'custom-item-1', name: 'Lama', custom } }]));
}

it('seme 973, una e due schede, quota a ogni scrittura, scadenze, uscite e rientri', () => {
    let seme = 973;
    const scegli = (n: number) => (seme = seme * 16807 % 2147483647) % n;
    for (const schede of [[a], [a, b]]) {
        const passi = ['anna', null, 'anna', 'bruno', ...Array.from({ length: 10 }, () => ['anna', 'bruno', null][scegli(3)]), 'anna'];
        const azioni = passi.map(uid => ({ uid, t: schede[scegli(schede.length)], scade: !scegli(2), reload: !scegli(3) }));
        let totale = 0;
        for (let stop = 0; stop <= totale; stop++) {
            prepara();
            a.switchArchive(null, 'anna');
            librerie();
            a.upsertCharacter(pg('Valeros'), { immediate: true });
            a.switchArchive('anna', null);
            memoria.setItem(a.parkedKey('bruno'), JSON.stringify({ characters: [pg('Seoni')], monsters: rotto }));
            memoria.scritture = 0;
            memoria.esaurisciAlla = stop || Infinity;
            const visto = new Map<Scheda, string | null>();
            const taglie = new Map<string, number>();
            for (const { uid, t, scade, reload } of azioni) {
                if (reload) { ricarica(t); visto.set(t, t.archiveOwner()); }
                const prima = visto.get(t) ?? null;
                const expired = !uid && prima && scade && t.archiveIsCurrent() ? t.loadCharacters() : undefined;
                const apri = () => t.switchArchive(prima, uid, { expired });
                memoria.iniziale = memoria.uso;
                if (!apri()) {
                    memoria.quota = Infinity;
                    ricarica(t);
                    expect(t.switchArchive(t.archiveOwner(), uid), 'scrittura ' + stop).toBe(true);
                }
                visto.set(t, uid);
                memoria.quota = Infinity;
                for (const [proprietario, nome] of [['anna', 'Valeros'], ['bruno', 'Seoni']]) {
                    const attivi = uid === proprietario;
                    const pgSalvati = attivi ? t.loadCharacters() : JSON.parse(memoria.getItem(t.parkedKey(proprietario)) ?? '{}').characters;
                    expect(pgSalvati, JSON.stringify({ stop, prima, uid, proprietario, keys: [...memoria.dati.keys()] })).toEqual([pg(nome)]);
                    if (attivi) expect(JSON.parse(memoria.getItem(t.PENDING_SAVES_KEY) ?? '[]')).toEqual([nome]);
                }
                if (!uid) expect(nomi(t)).toEqual([]);
                const gm = [t.loadGMMonsters().monsters[0]?.name, t.loadGMItemLibrary()[0]?.item.name, t.loadGMEncounters()[0]?.name];
                expect(gm.filter(Boolean)).toEqual(uid === 'anna' ? ['Orco', 'Lama', 'Bosco'] : []);
                expect([...memoria.dati.values()].filter(v => v.includes('testo da conservare'))).toHaveLength(1);
                const stato = uid + ':' + memoria.dati.has(t.parkedKey('bruno')) + ':' + [...memoria.dati.keys()].some(k => k.startsWith('pf2e-damaged:'));
                expect(memoria.uso).toBe(taglie.get(stato) ?? memoria.uso);
                taglie.set(stato, memoria.uso);
            }
            if (!stop) totale = memoria.scritture;
        }
    }
});
