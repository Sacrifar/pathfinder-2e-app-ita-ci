/**
 * K8 / lotto L9 (docs/audit/ANALISI-BUCHI-AUDIT-2.md): lo stato consumato/attivo deve sopravvivere al ricaricamento.
 *
 * Per ogni fixture "stato massimo" (src/utils/__fixtures__/maxState.ts) si simula quello che fa la scheda:
 * salvataggio in localStorage (JSON) + `prepareStoredCharacter` (migrateCharacter, migrateFeatIds, initializer,
 * ricalcolo), poi la scesa di livello e la risalita (invariante del builder-mode, AGENTS.md). Ogni campo di stato
 * deve restare uguale; i soli cambiamenti ammessi sono in `RESET_BY_RULE` (con il motivo).
 *
 * Bug noti: nessuno aperto. `KNOWN_BUGS` è vuoto (gli slot incantesimo spesi, `spellcasting.spellSlots[n].used`, azzerati al
 * caricamento, erano il caso trovato da questo controllo: corretto, l'`it.fails` è stato tolto). Un bug nuovo si registra in `KNOWN_BUGS`
 * (percorso escluso dai test «verdi») e si prova con un `it.fails` finché non è corretto.
 */
import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { recalculateCharacter } from './characterRecalculator';
import {
    FULL_FIXTURES, MAX_STATE_FIXTURES, RESET_BY_RULE, SECTION3_FIELD_NAMES, STATE_FIELDS, diffPaths,
    type MaxStateFixtureId, type StateField,
} from './__fixtures__/maxState';

/** Ricarica della scheda: salvataggio in localStorage (JSON) + prepareStoredCharacter, lo stesso della pagina. */
const loadLikeSheet = (stored: Character): Character => prepareStoredCharacter(JSON.parse(JSON.stringify(stored)));
/** Scende di `by` livelli e risale, con un salvataggio JSON in mezzo (come chiudere e riaprire la scheda sotto livello). */
const levelTrip = (c: Character, by: number): Character => {
    const down = recalculateCharacter({ ...c, level: c.level - by });
    return recalculateCharacter({ ...JSON.parse(JSON.stringify(down)), level: c.level });
};

/** Bug noti che questo controllo ha trovato: il percorso e il campo di stato sono esclusi dai test "verdi" e provati da un `it.fails`. */
const KNOWN_BUGS: Array<{ field: string; path: RegExp; note: string }> = [];
type Scope = 'always' | 'deep-descent';
const inScope = (rule: { scope?: Scope }, scope: Scope) => (rule.scope ?? 'always') === 'always' || rule.scope === scope;
const isKnownBugPath = (p: string) => KNOWN_BUGS.some(b => b.path.test(p));
const isKnownBugField = (f: StateField) => KNOWN_BUGS.some(b => b.field === f.id);
const isAllowed = (p: string, scope: Scope = 'always') => RESET_BY_RULE.some(r => inScope(r, scope) && r.path.test(p));
const isRuleField = (f: StateField, scope: Scope) => RESET_BY_RULE.some(r => inScope(r, scope) && r.fieldId === f.id);

const fixtureIds = Object.keys(MAX_STATE_FIXTURES) as MaxStateFixtureId[];
const fieldsFor = (id: MaxStateFixtureId) => STATE_FIELDS.filter(f => !f.appliesTo || f.appliesTo.includes(id));
const hasKey = (value: unknown, key: string): boolean =>
    !!value && typeof value === 'object' && (key in (value as object) || Object.values(value as object).some(v => hasKey(v, key)));
const isEmptyValue = (v: unknown) => v === undefined || v === null || (Array.isArray(v) && v.length === 0)
    || (typeof v === 'object' && !Array.isArray(v) && v !== null && Object.keys(v).length === 0);
const expectNoUnexpectedChanges = (before: Character, after: Character, scope: Scope = 'always') => {
    const changed = diffPaths(before, after).filter(p => !isKnownBugPath(p) && !isAllowed(p, scope));
    expect(changed).toEqual([]);
};
const expectStateFieldsEqual = (id: MaxStateFixtureId, before: Character, after: Character, scope: Scope = 'always') => {
    for (const field of fieldsFor(id).filter(f => !isKnownBugField(f) && !isRuleField(f, scope))) {
        expect({ field: field.id, value: field.get(after) }).toEqual({ field: field.id, value: field.get(before) });
    }
};

describe('K8: fixture "stato massimo" (contenuto)', () => {
    for (const id of fixtureIds) {
        it(`${id}: ogni campo di stato richiesto e` + '` valorizzato (non vuoto)', () => {
            const c = MAX_STATE_FIXTURES[id]();
            for (const field of fieldsFor(id)) {
                const value = field.get(c);
                const set = field.zeroIsState ? value !== undefined && value !== null : !isEmptyValue(value) && value !== 0 && value !== false;
                expect({ field: field.id, set }).toEqual({ field: field.id, set: true });
            }
        });

    }

    // La variante 'champion-no-deity' (caso B002) non ha l'anello, quindi non ha `spellUses`: le altre tre li hanno tutti.
    for (const id of FULL_FIXTURES) {
        it(`${id}: contiene tutti i campi dell'elenco di ANALISI-BUCHI-AUDIT-2 §3`, () => {
            const c = MAX_STATE_FIXTURES[id]();
            for (const name of SECTION3_FIELD_NAMES) {
                expect({ name, present: hasKey(c, name) }).toEqual({ name, present: true });
            }
        });
    }

    it('l\'elenco "azzerato per regola" ha un motivo per ogni voce', () => {
        for (const rule of RESET_BY_RULE) expect(rule.reason.length).toBeGreaterThan(10);
    });
});

describe('K8: round trip JSON + migrateCharacter + ricalcolo (ricarica della scheda)', () => {
    for (const id of fixtureIds) {
        it(`${id}: dopo la ricarica nessun campo di stato cambia (salvo "azzerato per regola")`, () => {
            const fixture = MAX_STATE_FIXTURES[id]();
            const reloaded = loadLikeSheet(fixture);
            expectStateFieldsEqual(id, fixture, reloaded);
            expectNoUnexpectedChanges(fixture, reloaded);
        });

        it(`${id}: ricaricare di nuovo dà lo stesso risultato (idempotente)`, () => {
            const once = loadLikeSheet(MAX_STATE_FIXTURES[id]());
            const twice = loadLikeSheet(once);
            expect(diffPaths(once, twice)).toEqual([]);
        });

        it(`${id}: ricalcolare senza ricaricare non tocca lo stato`, () => {
            const fixture = MAX_STATE_FIXTURES[id]();
            const recalculated = recalculateCharacter(fixture);
            expectStateFieldsEqual(id, fixture, recalculated);
            expectNoUnexpectedChanges(fixture, recalculated);
        });
    }

    it('wizard — gli slot incantesimo spesi sopravvivono alla ricarica (initializeSpellcastingForClass conserva used)', () => {
        const fixture = MAX_STATE_FIXTURES.wizard();
        const reloaded = loadLikeSheet(fixture);
        const used = (c: Character) => Object.fromEntries(Object.entries(c.spellcasting?.spellSlots ?? {}).map(([rank, s]) => [rank, s.used]));
        expect(used(reloaded)).toEqual(used(fixture));
    });
});

describe('K8: scesa di livello e risalita (builder-mode: nulla si perde)', () => {
    for (const id of fixtureIds) {
        it(`${id}: scendi di 3 livelli, salva, risali: lo stato e` + '` uguale a prima', () => {
            const reloaded = loadLikeSheet(MAX_STATE_FIXTURES[id]());
            const up = levelTrip(reloaded, 3);
            expectStateFieldsEqual(id, reloaded, up);
            expectNoUnexpectedChanges(reloaded, up);
        });

        it(`${id}: scesa fino al livello 1 e risalita con ricarica in mezzo`, () => {
            const reloaded = loadLikeSheet(MAX_STATE_FIXTURES[id]());
            const down = recalculateCharacter({ ...reloaded, level: 1 });
            const reloadedDown = loadLikeSheet(down);
            const up = recalculateCharacter({ ...reloadedDown, level: reloaded.level });
            expectStateFieldsEqual(id, reloaded, up, 'deep-descent');
            expectNoUnexpectedChanges(reloaded, up, 'deep-descent');
        });
    }

    it('wizard — scendendo e risalendo senza ricarica gli slot spesi restano (i ranghi assenti a livello 3)', () => {
        // Decisione utente 2026-11-13: cambiare livello nel builder non ridà slot spesi (dormantSlotsUsed).
        const fixture = MAX_STATE_FIXTURES.wizard();
        const up = levelTrip(fixture, 3);
        const used = (c: Character) => Object.fromEntries(Object.entries(c.spellcasting?.spellSlots ?? {}).map(([rank, s]) => [rank, s.used]));
        expect(used(up)).toEqual(used(fixture));
    });
});

describe('PF: cambiare livello non cura', () => {
    it('23/68 -> livello 1 (limitati dal massimo) -> risalita = 23/68; PF modificati sotto livello 1 = niente ritorno al vecchio valore', () => {
        const fixture = MAX_STATE_FIXTURES.champion();
        const max = fixture.hitPoints.max;
        expect(fixture.hitPoints).toMatchObject({ current: 23 });
        const down = recalculateCharacter({ ...loadLikeSheet(fixture), level: 1 });
        expect(down.hitPoints.current).toBe(down.hitPoints.max);
        expect(down.hitPoints.current).toBeLessThan(23);
        const up = recalculateCharacter({ ...loadLikeSheet(down), level: fixture.level });
        expect(up.hitPoints).toMatchObject({ current: 23, max });
        expect(up.hitPoints.dormantCurrent).toBeUndefined();
        // l'utente si cura a livello 1 (PF diversi dal valore limitato): al ritorno vale la sua scelta, non il vecchio valore
        const healed = recalculateCharacter({ ...down, hitPoints: { ...down.hitPoints, current: 3 } });
        expect(recalculateCharacter({ ...healed, level: fixture.level }).hitPoints.current).toBe(3);
    });
    it('un PG a PF pieni segue il massimo salendo di livello', () => {
        const fixture = MAX_STATE_FIXTURES.champion();
        const low = recalculateCharacter({ ...fixture, level: 1, hitPoints: { ...fixture.hitPoints, current: 1, max: 1, dormantCurrent: undefined } });
        const up = recalculateCharacter({ ...low, level: fixture.level });
        expect(up.hitPoints.current).toBe(up.hitPoints.max);
    });
});

describe('B001/B002: la riserva focus spesa non si riempie', () => {
    const focus = (c: Character) => c.spellcasting?.focusPool;

    it('B001 — Guerriero con focus da talento di livello 4: spendi, scendi sotto il talento, ricarica, risali = 0/1', () => {
        const fixture = MAX_STATE_FIXTURES['fighter-shield']();
        expect(focus(fixture)).toMatchObject({ current: 0, max: 1 });
        const down = recalculateCharacter({ ...loadLikeSheet(fixture), level: 3 });
        expect(focus(down)).toMatchObject({ current: 0, max: 0, dormantCurrent: 0 });
        const up = recalculateCharacter({ ...loadLikeSheet(down), level: 6 });
        expect(focus(up)).toEqual({ current: 0, max: 1 });
    });

    it('B002 — Campione senza divinità: la riserva 0/1 resta 0/1 al primo caricamento e a quelli successivi', () => {
        const fixture = MAX_STATE_FIXTURES['champion-no-deity']();
        expect(fixture.spellcasting?.focusSpells ?? []).toHaveLength(1); // Scudi dello Spirito
        expect(focus(fixture)).toMatchObject({ current: 0, max: 1 });
        const once = loadLikeSheet(fixture);
        expect(focus(once)).toMatchObject({ current: 0, max: 1 });
        expect(focus(loadLikeSheet(once))).toMatchObject({ current: 0, max: 1 });
    });

    // Scheda salvata quando il Campione aveva il punto anche senza incantesimo: la riserva va a 0 finché non si sceglie, e non si ricarica
    it('B002 — Campione senza divinità né scelta salvato a 0/1: niente riserva, e scegliendo Scudi dello Spirito torna 0/1', () => {
        const saved = { ...MAX_STATE_FIXTURES['champion-no-deity'](), championDevotionChoice: undefined };
        const loaded = loadLikeSheet(saved);
        expect(focus(loaded)).toMatchObject({ current: 0, max: 0 });
        const chosen = recalculateCharacter({ ...loadLikeSheet(loaded), championDevotionChoice: 'shields' });
        expect(focus(chosen)).toEqual({ current: 0, max: 1 });
    });
});
