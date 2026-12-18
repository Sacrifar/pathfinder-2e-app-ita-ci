import { beforeAll, describe, expect, it } from 'vitest';
import { getCreatureIndex, type CreatureIndexEntry } from '../../data/creatureIndex';
import { filterSummonCandidates, hideBeginnerBoxTwins, maxSummonLevel } from '../../utils/summonRules';
import { lockedSummonReasons, MAX_LOCKED_SUMMON_ROWS } from './summonPickerLogic';

const byName = (rows: readonly CreatureIndexEntry[]) => [...rows].sort((a, b) => a.name.localeCompare(b.name));
const SERVITOR_TOO_HIGH = 176; // sui dati attuali
let index: readonly CreatureIndexEntry[];
beforeAll(async () => { index = await getCreatureIndex(); });

describe('motivo per cui una creatura non si evoca (lockedSummonReasons)', () => {
    it('Summon Animal rango 1: righe grigie con il rango minimo che serve (il livello supera il massimo del rango)', () => {
        const available = filterSummonCandidates(index, 'summon-animal', 1);
        const r = lockedSummonReasons(index, 'summon-animal', available, 1, {}, byName);
        expect(r.rows.length).toBeGreaterThan(0);
        for (const { entry, needed } of r.rows) {
            expect(needed).toBeGreaterThan(1);
            expect(maxSummonLevel(needed - 1)).toBeLessThan(entry.level);
            expect(needed).toBeLessThanOrEqual(3);
            expect(available.some(a => a.id === entry.id)).toBe(false);
        }
    });
    it('al massimo MAX_LOCKED_SUMMON_ROWS righe: il resto va in `hidden`', () => {
        const available = filterSummonCandidates(index, 'summon-animal', 1);
        const r = lockedSummonReasons(index, 'summon-animal', available, 1, {}, byName);
        expect(r.rows.length).toBeLessThanOrEqual(MAX_LOCKED_SUMMON_ROWS);
        expect(r.rows).toHaveLength(MAX_LOCKED_SUMMON_ROWS);
        expect(r.hidden).toBeGreaterThan(0);
    });
    it('`rows + hidden` = tutte le creature evocabili da un rango piu\' alto (fino al 10), oggi non disponibili', () => {
        const available = filterSummonCandidates(index, 'summon-animal', 1);
        const r = lockedSummonReasons(index, 'summon-animal', available, 1, {}, byName);
        const ids = new Set(available.map(a => a.id));
        const expected = hideBeginnerBoxTwins(filterSummonCandidates(index, 'summon-animal', 10)).filter(c => !ids.has(c.id)).length;
        expect(r.rows.length + r.hidden).toBe(expected);
    });
    it('`tooHigh` = creature con i tratti giusti e livello sopra il massimo del rango 10 (valore preciso)', () => {
        const available = filterSummonCandidates(index, 'summon-animal', 1);
        const r = lockedSummonReasons(index, 'summon-animal', available, 1, {}, byName);
        // calcolo indipendente: tratti dell'incantesimo (animal), comuni e di base, livello > 9 (massimo del rango 10)
        const animals = index.filter(e => e.level > maxSummonLevel(10) && e.traits.includes('animal') && !e.traits.some(t => ['uncommon', 'rare', 'unique'].includes(t)));
        const names = new Set(animals.map(e => e.name));
        // valore pinnato sui dati attuali (4 animali oltre il livello 9); non dipende dal rango dell'incantesimo
        expect(r.tooHigh).toBe(4);
        expect(r.tooHigh).toBeLessThanOrEqual(names.size);
        // la ricerca restringe anche questo conteggio
        const none = lockedSummonReasons(index, 'summon-animal', available, 1, {}, byName, () => false);
        expect(none).toEqual({ rows: [], hidden: 0, tooHigh: 0 });
    });
    it('Summon Lesser Servitor (levelRankCap 4): `tooHigh` usa il tetto del rango 4, non quello del rango 10', () => {
        const cap = maxSummonLevel(4);
        const available = filterSummonCandidates(index, 'summon-lesser-servitor', 4);
        const r = lockedSummonReasons(index, 'summon-lesser-servitor', available, 4, {}, byName);
        // nessuna creatura evocabile oltre il tetto: al rango 10 l'elenco e' quello del rango 4, quindi nessuna riga grigia «rango piu' alto»
        expect(filterSummonCandidates(index, 'summon-lesser-servitor', 10).length).toBe(available.length);
        expect(r.rows).toEqual([]);
        expect(r.hidden).toBe(0);
        // tratti celestial/fiend/monitor, comuni, di base, con livello sopra il tetto (valore pinnato sui dati attuali)
        const above = index.filter(e => e.level > cap && ['celestial', 'fiend', 'monitor'].some(t => e.traits.includes(t)));
        expect(above.length).toBeGreaterThan(0);
        expect(r.tooHigh).toBe(SERVITOR_TOO_HIGH);
        expect(r.tooHigh).toBeLessThanOrEqual(above.length);
    });
    it('la ricerca per nome vale PRIMA del taglio: una creatura oltre la dodicesima riga si trova cercandola', () => {
        const available = filterSummonCandidates(index, 'summon-animal', 1);
        const full = lockedSummonReasons(index, 'summon-animal', available, 1, {}, byName);
        expect(full.hidden).toBeGreaterThan(0);
        // le creature grigie oltre il taglio: tutte quelle entro il tetto dei ranghi, ordinate per nome
        const ids = new Set(available.map(a => a.id));
        const within = byName(hideBeginnerBoxTwins(filterSummonCandidates(index, 'summon-animal', 3)).filter(c => !ids.has(c.id)));
        const shownIds = new Set(full.rows.map(r => r.entry.id));
        const cut = within.find(c => !shownIds.has(c.id));
        expect(cut).toBeDefined();
        const found = lockedSummonReasons(index, 'summon-animal', available, 1, {}, byName, e => e.id === cut!.id);
        expect(found.rows.map(r => r.entry.id)).toEqual([cut!.id]);
    });
    it('rango 10 (nessun rango sopra): nessuna riga grigia né «rango più alto»; restano solo quelle di livello troppo alto', () => {
        const available = filterSummonCandidates(index, 'summon-animal', 10);
        const r = lockedSummonReasons(index, 'summon-animal', available, 10, {}, byName);
        expect(r).toEqual({ rows: [], hidden: 0, tooHigh: 4 });
    });
    it('incantesimo sconosciuto: nulla', () => {
        expect(lockedSummonReasons(index, 'non-esiste', [], 1, {}, byName)).toEqual({ rows: [], hidden: 0, tooHigh: 0 });
    });
});
