/**
 * Ricalcolo idempotente: recalculateCharacter(recalculateCharacter(c)) deve essere uguale a recalculateCharacter(c).
 *
 * Perche': il ricalcolo e' una sequenza di passi in ordine di dipendenza. Un passo che legge un dato scritto da un passo
 * SUCCESSIVO vede il valore del ricalcolo precedente: la scheda si assesta solo al secondo ricalcolo (caso gia' trovato: il
 * limite di morte letto prima che Warrior of Legend aggiungesse il Diehard concesso, docs/report/sf2-ricalcolo-wol.md).
 *
 * Campione:
 *  - le schede JSON di scripts/qa/fixtures e src/utils/__fixtures__ (migrateCharacter come al caricamento);
 *  - le fixture «stato massimo» (src/utils/__fixtures__/maxState.ts);
 *  - una scheda generata per ogni classe a livello 1, 10 e 20, con Archetipo Gratuito spento e acceso, con una Dedizione
 *    d'archetipo (di un'altra classe) nello slot 'archetype' (a Archetipo Gratuito spento e' un talento inattivo).
 *
 * Confronto: JSON dei due risultati, simmetrico (un campo che compare solo al secondo giro e' instabilita' quanto uno che cambia).
 * Ignorati solo i campi di data/ora (IGNORED_KEY).
 *
 * KNOWN_UNSTABLE: i percorsi (indici di array sostituiti da `*`) che oggi non si assestano, ciascuno con il passo del ricalcolo
 * responsabile e il motivo. Un percorso instabile non elencato = test rosso (difetto nuovo); una riga che non si osserva piu' =
 * test rosso (corretto: togli la riga). Il rapporto per caso: `RECALC_IDEM_OUT=<file.json> npx vitest run src/utils/recalcIdempotent.test.ts`.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import type { Character, CharacterFeat } from '../types/character';
import { classes, ancestries, backgrounds, getHeritagesForAncestry } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { applyClassSpecializationSelection } from './characterSelections';
import { isArchetypeDedication, getArchetypeNameFromDedication, isFeatOfArchetype } from './archetypeDedication';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { MAX_STATE_FIXTURES } from './__fixtures__/maxState';

// ---------------------------------------------------------------- campioni

interface Sample { id: string; make: () => Character }

const ROOT = process.cwd();
const jsonSamples = (dir: string, prefix: string, filter: (name: string) => boolean = () => true): Sample[] =>
    readdirSync(join(ROOT, dir)).filter(n => n.endsWith('.json') && filter(n)).sort().map(name => ({
        id: `${prefix}/${name.replace(/\.json$/, '')}`,
        make: () => migrateCharacter(JSON.parse(readFileSync(join(ROOT, dir, name), 'utf8'))),
    }));

/** Dedizione d'archetipo di un'ALTRA classe, per ogni classe generata (una dedizione generica, senza scelte). */
const dedicationFor = (className: string): string => (className === 'Rogue' ? 'fighter-dedication' : 'rogue-dedication');

const generatedSamples = (): Sample[] => {
    const out: Sample[] = [];
    for (const cls of classes) {
        for (const level of [1, 10, 20]) {
            for (const freeArchetype of [false, true]) {
                out.push({
                    id: `gen/${cls.name}-L${level}-${freeArchetype ? 'FA' : 'noFA'}`,
                    make: () => {
                        const dedication: CharacterFeat = { featId: dedicationFor(cls.name), level: 2, source: 'class', slotType: 'archetype', choices: [] };
                        let c = {
                            ...createEmptyCharacter(),
                            classId: cls.id,
                            level,
                            feats: [dedication],
                            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
                        } as Character;
                        c = initializeSpellcastingForClass(c);
                        c = updateSpellSlotsForLevel(c);
                        return c;
                    },
                });
            }
        }
    }
    return out;
};

/**
 * Schede «ricche»: stirpe (con il primo retaggio), background e fino a 10 talenti di classe REALI (fino al livello della scheda,
 * campionati su tutto l'elenco, a turno per slug e per _id Foundry) in aggiunta alla Dedizione d'archetipo. Fanno lavorare i
 * rilevatori e le concessioni che le schede vuote non toccano. Il Guerriero ha anche Warrior of Legend.
 */
const richSamples = (): Sample[] => {
    const out: Sample[] = [];
    classes.forEach((cls, ci) => {
        // Terza riga: scheda a livello 6 che conserva i talenti presi fino a 20 (invariante builder: scendere di livello non cancella nulla)
        ([[10, 10], [20, 20], [6, 20]] as const).forEach(([level, poolLevel], li) => {
            for (const freeArchetype of [false, true]) {
                out.push({
                    id: `rich/${cls.name}-L${level}${poolLevel !== level ? `-talenti-fino-a-${poolLevel}` : ''}-${freeArchetype ? 'FA' : 'noFA'}`,
                    make: () => {
                        const ancestry = ancestries[(ci * 5 + li) % ancestries.length];
                        const heritage = getHeritagesForAncestry(ancestry.id)[0];
                        const background = backgrounds[(ci * 11 + li * 3) % backgrounds.length];
                        const pool = getFeats()
                            .filter(f => f.category === 'class' && f.traits.includes(cls.name.toLowerCase()) && f.level <= poolLevel)
                            .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
                        const step = Math.max(1, Math.floor(pool.length / 10));
                        const feats: CharacterFeat[] = pool.filter((_, i) => i % step === 0).slice(0, 10).map((f, i) => ({
                            featId: i % 2 === 0 ? f.id : (f.rawId || f.id), level: f.level, source: 'class', slotType: 'class', choices: [],
                        }));
                        feats.push({ featId: dedicationFor(cls.name), level: 2, source: 'class', slotType: 'archetype', choices: [] });
                        let c = {
                            ...createEmptyCharacter(),
                            classId: cls.id,
                            level,
                            ancestryId: ancestry.id,
                            heritageId: heritage?.id,
                            backgroundId: background.id,
                            feats,
                            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
                            ...(cls.name === 'Fighter' ? { fighterWarriorOfLegend: 'slashing' } : {}),
                        } as Character;
                        // Prima scelta di ogni tipo di specializzazione della classe (patrono, bloodline, ordine, causa...): fa partire le concessioni di classe
                        for (const type of getSpecializationsForClass(cls.id)) {
                            const option = type.options[0];
                            if (option) c = applyClassSpecializationSelection(c, option.id);
                        }
                        c = initializeSpellcastingForClass(c);
                        c = updateSpellSlotsForLevel(c);
                        return c;
                    },
                });
            }
        });
    });
    return out;
};

/**
 * Una scheda per ogni Dedizione d'archetipo (Guerriero L12): la Dedizione e fino a due talenti dello stesso archetipo nello slot
 * 'archetype', con Archetipo Gratuito spento (voci inattive) e acceso (attive). Fa lavorare le regole degli archetipi.
 */
const archetypeSamples = (): Sample[] => {
    const out: Sample[] = [];
    const fighter = getClassIdByName('Fighter')!;
    const dedications = getFeats().filter(f => isArchetypeDedication(f)).sort((a, b) => a.name.localeCompare(b.name));
    for (const dedication of dedications) {
        for (const freeArchetype of [false, true]) {
            out.push({
                id: `arch/${dedication.id}-${freeArchetype ? 'FA' : 'noFA'}`,
                make: () => {
                    const archetype = getArchetypeNameFromDedication(dedication.name);
                    const others = getFeats()
                        .filter(f => !isArchetypeDedication(f) && f.level <= 12 && isFeatOfArchetype(f, archetype))
                        .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)).slice(0, 2);
                    const feats: CharacterFeat[] = [dedication, ...others].map((f, i) => ({
                        featId: i % 2 === 0 ? f.id : (f.rawId || f.id), level: Math.max(2, f.level), source: 'class', slotType: 'archetype', choices: [],
                    }));
                    return {
                        ...createEmptyCharacter(),
                        classId: fighter,
                        level: 12,
                        feats,
                        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
                    } as Character;
                },
            });
        }
    }
    return out;
};

/**
 * Transizioni: la scheda ricca a livello 20 viene ricalcolata UNA volta, poi cambia una condizione (Archetipo Gratuito acceso/spento,
 * livello 20 → 6) e si confronta il ricalcolo seguente con quello dopo: e' il caso del Diehard di Warrior of Legend, dove un passo
 * leggeva lo stato del ricalcolo precedente.
 */
const transitionSamples = (rich: Sample[]): Sample[] => {
    const out: Sample[] = [];
    for (const base of rich.filter(s => /-L20-(FA|noFA)$/.test(s.id))) {
        const on = base.id.endsWith('-FA') && !base.id.endsWith('-noFA');
        out.push({
            id: `trans/${base.id.replace('rich/', '')}-FA-${on ? 'spento' : 'acceso'}`,
            make: () => {
                const c = recalculateCharacter(base.make());
                return { ...c, variantRules: { ...c.variantRules, freeArchetype: !on } } as Character;
            },
        });
        if (!on) {
            out.push({
                id: `trans/${base.id.replace('rich/', '')}-scende-a-L6`,
                make: () => ({ ...recalculateCharacter(base.make()), level: 6 } as Character),
            });
        }
    }
    return out;
};

const isCharacterJson = (name: string): boolean => !/pack|localstorage/i.test(name);

const RICH = richSamples();

const SAMPLES: Sample[] = [
    ...jsonSamples('scripts/qa/fixtures', 'qa', n => isCharacterJson(n)),
    ...jsonSamples('src/utils/__fixtures__', 'fix'),
    ...Object.entries(MAX_STATE_FIXTURES).map(([id, make]) => ({ id: `maxstate/${id}`, make })),
    ...generatedSamples(),
    ...RICH,
    ...archetypeSamples(),
    ...transitionSamples(RICH),
];

// ---------------------------------------------------------------- confronto

/** Campi di data/ora: cambiano a ogni ricalcolo per natura (non e' instabilita' del calcolo). */
const IGNORED_KEY = /(^|\.)(updatedAt|createdAt|lastModified|lastUpdateDate|sourceDate|timestamp)$/;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

/** Percorsi in cui i due oggetti differiscono (simmetrico: assente e valorizzato sono una differenza). */
export function instabilityPaths(a: unknown, b: unknown, path = '', out: string[] = []): string[] {
    if (IGNORED_KEY.test(path)) return out;
    if (JSON.stringify(a) === JSON.stringify(b)) return out;
    if (isObject(a) && isObject(b) && Array.isArray(a) === Array.isArray(b)) {
        const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
        for (const key of keys) instabilityPaths(a[key], b[key], `${path}.${key}`, out);
        return out;
    }
    out.push(path);
    return out;
}

/** `.skills.3.proficiency` → `.skills.*.proficiency` (la chiave dell'elenco KNOWN non dipende dalla posizione). */
export const normalizePath = (p: string): string => p.replace(/\.\d+(?=\.|$)/g, '.*');

// ---------------------------------------------------------------- elenco dei casi noti

/**
 * Percorso normalizzato → «passo del ricalcolo responsabile: motivo». Vuoto = tutte le schede del campione si assestano al primo giro.
 */
export const KNOWN_UNSTABLE: Record<string, string> = {};

const REASON = /^[^:]{4,}: .{10,}/;

// ---------------------------------------------------------------- esecuzione

interface Observed { byPath: Map<string, string[]>; errors: Array<{ id: string; error: string }>; ms: number; cases: number }

const observed: Observed = { byPath: new Map(), errors: [], ms: 0, cases: 0 };

describe('ricalcolo idempotente: recalculateCharacter(recalculateCharacter(c)) == recalculateCharacter(c)', () => {
    let spies: Array<{ mockRestore: () => void }> = [];

    beforeAll(() => {
        spies = [vi.spyOn(console, 'log').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {})];
        const start = performance.now();
        for (const sample of SAMPLES) {
            try {
                const first = recalculateCharacter(sample.make());
                const second = recalculateCharacter(first);
                for (const p of new Set(instabilityPaths(first, second).map(normalizePath))) {
                    const ids = observed.byPath.get(p) ?? [];
                    ids.push(sample.id);
                    observed.byPath.set(p, ids);
                }
            } catch (e) {
                observed.errors.push({ id: sample.id, error: String((e as Error).message ?? e) });
            }
            observed.cases++;
        }
        observed.ms = Math.round(performance.now() - start);
        if (process.env.RECALC_IDEM_OUT) {
            writeFileSync(process.env.RECALC_IDEM_OUT, JSON.stringify({
                cases: observed.cases, ms: observed.ms, errors: observed.errors,
                families: SAMPLES.reduce<Record<string, number>>((acc, s) => { const f = s.id.split('/')[0]; acc[f] = (acc[f] ?? 0) + 1; return acc; }, {}),
                unstable: Object.fromEntries([...observed.byPath].sort(([a], [b]) => a.localeCompare(b)).map(([p, ids]) => [p, ids])),
            }, null, 2));
        }
    }, 180_000);

    afterAll(() => { spies.forEach(s => s.mockRestore()); });

    it('il campione contiene le schede JSON, le fixture «stato massimo» e una scheda per classe/livello/variante', () => {
        const prefixes = (p: string) => SAMPLES.filter(s => s.id.startsWith(p)).length;
        expect(prefixes('qa/')).toBeGreaterThanOrEqual(20);
        expect(prefixes('fix/')).toBeGreaterThanOrEqual(8);
        expect(prefixes('maxstate/')).toBe(Object.keys(MAX_STATE_FIXTURES).length);
        expect(prefixes('gen/')).toBe(classes.length * 3 * 2);
        expect(prefixes('rich/')).toBe(classes.length * 3 * 2);
        expect(prefixes('arch/')).toBeGreaterThanOrEqual(100);
        expect(prefixes('trans/')).toBe(classes.length * 3);
        expect(getClassIdByName('Fighter')).toBeTruthy();
    });

    it('nessuna scheda del campione fa lanciare un errore al ricalcolo', () => {
        expect(observed.errors).toEqual([]);
    });

    it('ogni scheda si assesta al primo ricalcolo, salvo i percorsi in KNOWN_UNSTABLE (percorso nuovo = difetto nuovo)', () => {
        const unknown = [...observed.byPath].filter(([p]) => !(p in KNOWN_UNSTABLE))
            .map(([p, ids]) => `${p}  (${ids.length} schede, es. ${ids.slice(0, 3).join(', ')})`);
        expect(unknown, `Percorsi che cambiano al secondo ricalcolo e non sono in KNOWN_UNSTABLE:\n${unknown.join('\n')}`).toEqual([]);
    });

    it('KNOWN_UNSTABLE non ha righe vecchie: un percorso che non si osserva piu\' (corretto) va tolto', () => {
        const stale = Object.keys(KNOWN_UNSTABLE).filter(p => !observed.byPath.has(p));
        expect(stale, `Righe non piu' osservate (tolte dall'elenco):\n${stale.join('\n')}`).toEqual([]);
    });

    it('ogni riga di KNOWN_UNSTABLE ha il formato «passo del ricalcolo: motivo»', () => {
        const bad = Object.entries(KNOWN_UNSTABLE).filter(([, r]) => !REASON.test(r)).map(([p]) => p);
        expect(bad).toEqual([]);
    });

    it('il controllo vede davvero un\'instabilita\' (sorgenti finti)', () => {
        expect(instabilityPaths({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] })).toEqual([]);
        expect(instabilityPaths({ a: 1 }, { a: 2 })).toEqual(['.a']);
        expect(instabilityPaths({ a: 1 }, { a: 1, extra: { x: 1 } })).toEqual(['.extra']); // compare solo al secondo giro
        expect(instabilityPaths({ a: 1, extra: 2 }, { a: 1 })).toEqual(['.extra']); // sparisce al secondo giro
        expect(instabilityPaths({ list: [{ v: 1 }, { v: 2 }] }, { list: [{ v: 1 }, { v: 3 }] }).map(normalizePath)).toEqual(['.list.*.v']);
        expect(instabilityPaths({ updatedAt: 'a', n: 1 }, { updatedAt: 'b', n: 1 })).toEqual([]); // data/ora ignorate
    });

    // Da solo il campione costa 25-45 s (dipende dal carico della macchina); il tetto e' largo per non diventare un test instabile
    // quando la suite gira in parallelo con altri file. Se il campione cresce, spostarne una parte in un secondo file.
    it('il campione si ricalcola in tempi ragionevoli (< 120 s; tipico 25-45 s)', () => {
        expect(observed.ms).toBeLessThan(120_000);
    });
});
