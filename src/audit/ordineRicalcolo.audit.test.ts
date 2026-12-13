// Audit «ordine del ricalcolo» (gruppo G7 del confronto audit-bug: A20, la sedia che leggeva il Nuoto del ricalcolo precedente). Gira con
// `npm run audit:effects`. Per OGNI oggetto con una regola che legge un'altra statistica: la scheda mai calcolata e quella ricalcolata di
// nuovo sono uguali; e cambiando la statistica letta (aggiungendo o togliendo la fonte) basta UN ricalcolo per avere la scheda costruita
// da zero. Il riepilogo va in $AUDIT_OUT/ordine-ricalcolo.json.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { getArmor, getFeats, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { setSituationToggle } from '../utils/situationalToggles';
import { diffPaths } from './visibleSheet';
import { changedCases, ratchet } from './ruleFieldsLib';
import { KNOWN_CASES, LETTURE_SENZA_VELOCITA, RICALCOLO_NOTI } from './tabelleRicalcolo.known';

const OUT = process.env.AUDIT_OUT ?? path.resolve('audit-out');

/** Campi che cambiano da soli fra due ricalcoli (il libro degli incantesimi riceve `dateAdded`) */
const TIME_FIELDS = new Set(['dateAdded', 'startedAt', 'createdAt', 'updatedAt', 'lastUpdateDate', 'lastUpdated', 'lastModified', 'sourceDate', 'summonedAt', 'timestamp']);
const snapshot = (c: Character): Record<string, unknown> => JSON.parse(JSON.stringify(c, (key, value) => {
    if (TIME_FIELDS.has(key)) return undefined;
    if (value instanceof Set) return [...value].sort();
    if (value instanceof Map) return [...value.entries()].sort();
    return value;
}));
const differences = (a: unknown, b: unknown): string[] => diffPaths(a, b);
/** Le Velocità della scheda, attive e condizionali */
const speeds = (c: Character) => ({ speed: c.speed ?? {}, conditional: c.conditionalSpeeds ?? [] });

type Loaded = { id: string; name: string; bulk?: number; rules?: Array<Record<string, unknown>> };
/** Un riferimento a una statistica dell'attore dentro una regola (il livello non cambia da solo e non conta) */
const READS = /@actor\.(?!level\b)[\w.]+|\{actor\|(?!level\})[^}]+\}/g;
const SPEED_READ = /@actor\.system\.movement\.speeds\.(land|swim)\.value/;
type Letta = 'land' | 'swim';

interface Oggetto { item: Loaded; reads: string[]; speed?: Letta }

function itemsThatRead(): Oggetto[] {
    const all = [...getGear(), ...getArmor(), ...getShields(), ...getWeapons()] as unknown as Loaded[];
    return all.flatMap(item => {
        const reads = [...new Set(JSON.stringify(item.rules ?? []).match(READS) ?? [])];
        if (!reads.length) return [];
        const speed = reads.map(r => SPEED_READ.exec(r)?.[1] as Letta | undefined).find(Boolean);
        return [{ item, reads, speed }];
    }).sort((a, b) => (a.item.name < b.item.name ? -1 : 1));
}

const named = <T extends { name: string }>(list: readonly T[], name: string): T => {
    const found = list.find(x => x.name === name);
    if (!found) throw new Error(`assente: ${name}`);
    return found;
};
const feat = (name: string): CharacterFeat => {
    const f = named(getFeats(), name);
    return { featId: f.rawId || f.id, level: 1, source: 'bonus', slotType: 'general', choices: [] } as CharacterFeat;
};

/**
 * Stirpe finta per le sedie («la minore fra 20 piedi e il Nuoto»): terra 5 e nessun Nuoto di suo. Nei dati non c'è: Merfolk ha sempre
 * Nuoto 25, oltre il tetto di 20 delle sedie, e con una stirpe a 25 di terra la sedia non cambia mai niente
 */
const SLOW_ID = 'audit-stirpe-lenta';
beforeAll(() => {
    for (const m of ['log', 'warn', 'error'] as const) vi.spyOn(console, m).mockImplementation(() => {});
    const merfolk = named(ancestries, 'Merfolk');
    ancestries.push({ ...merfolk, id: SLOW_ID, name: 'Audit Slow', speed: 5, rules: (merfolk.rules ?? []).filter(r => (r as { key?: string }).key !== 'BaseSpeed') });
});
const rows: unknown[] = [];
afterAll(() => {
    vi.restoreAllMocks();
    // la suite dell'audit gira con `isolate: false`: la stirpe finta va tolta. Senza il controllo, -1 toglierebbe l'ultima stirpe vera
    const added = ancestries.findIndex(a => a.id === SLOW_ID);
    if (added >= 0) ancestries.splice(added, 1);
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'ordine-ricalcolo.json'), JSON.stringify(rows, null, 1));
});

/** Gli stati di prova di una Velocità letta: ogni stato è l'elenco dei talenti che la danno; i cambi vanno da uno stato all'altro */
const STATES: Record<Letta, { ancestry: () => string; states: string[][] }> = {
    // l'elfo ha terra 30: con Fleet 35, oltre il minimo di 30 dei Guanti del Subacqueo (maggiori), che con un umano non si muoverebbero
    land: { ancestry: () => named(ancestries, 'Elf').id, states: [[], ['Fleet']] },
    swim: { ancestry: () => SLOW_ID, states: [[], ['Sea Legs'], ['Sea Legs', 'Trained Swimmer']] },
};

/** La scheda con l'oggetto in uso (indossato e investito; l'armatura come armatura portata) e i suoi interruttori accesi, MAI ricalcolata */
function fresh(object: Oggetto, ancestryId: string, sources: string[], wearing = true): Character {
    const worn = { id: object.item.id, instanceId: 'g7', name: object.item.name, bulk: object.item.bulk ?? 0, quantity: 1, worn: true, invested: true } as unknown as EquippedItem;
    const armor = getArmor().some(a => a.id === object.item.id);
    let c = { ...createEmptyCharacter(), level: 20, ancestryId, feats: sources.map(feat), equipment: wearing ? [worn] : [], ...(wearing && armor ? { equippedArmor: object.item.id } : {}) } as Character;
    for (const r of object.item.rules ?? []) {
        if (r.key === 'RollOption' && r.toggleable && r.value !== true && typeof r.option === 'string') c = setSituationToggle(c, r.option, true);
    }
    return c;
}

interface Esito { oggetto: string; problemi: string[]; stati: unknown[]; contaLaVelocita: boolean; contaLOggetto: boolean }

/** La scheda calcolata una volta è ferma: ricalcolarla di nuovo non cambia niente */
function secondChanges(once: Character, label: string): string[] {
    const again = differences(snapshot(once), snapshot(recalculateCharacter(once)));
    return again.length ? [`${label}: il secondo ricalcolo cambia ${again.join(', ')}`] : [];
}

function check(object: Oggetto): Esito {
    const { ancestry, states } = STATES[object.speed!];
    const ancestryId = ancestry();
    const fromZero = states.map(sources => recalculateCharacter(fresh(object, ancestryId, sources)));

    // 1) scheda mai calcolata contro ricalcolo ripetuto, in ogni stato
    const problems = fromZero.flatMap((once, i) => secondChanges(once, `stato ${i} (${states[i].join(' + ') || 'senza fonti'})`));

    // 2) scheda calcolata, si aggiunge o si toglie la fonte: un ricalcolo solo deve bastare
    states.forEach((_, from) => {
        states.forEach((to, i) => {
            if (i === from) return;
            const computed = recalculateCharacter(fromZero[from]);
            const changed = { ...computed, feats: to.map(feat) };
            const one = recalculateCharacter(changed);
            const label = `da stato ${from} a stato ${i}`;
            const again = differences(snapshot(one), snapshot(recalculateCharacter(one)));
            if (again.length) problems.push(`${label}: dopo un ricalcolo la scheda non è ferma, cambia ${again.join(', ')}`);
            const wrong = differences(speeds(one), speeds(fromZero[i]));
            if (wrong.length) problems.push(`${label}: al primo ricalcolo ${JSON.stringify(speeds(one))}, da zero ${JSON.stringify(speeds(fromZero[i]))}`);
        });
    });

    // il controllo non è vuoto: la Velocità letta cambia quello che dà l'OGGETTO, e l'oggetto cambia le Velocità
    const without = states.map(sources => recalculateCharacter(fresh(object, ancestryId, sources, false)));
    const given = states.map((_, i) => JSON.stringify(differences(speeds(without[i]), speeds(fromZero[i])).length ? [speeds(fromZero[i]), speeds(without[i])] : null));
    // quello che resta tolta la Velocità letta stessa: i movimenti derivati
    const derived = (c: Character) => ({ ...speeds(c), speed: { ...c.speed, [object.speed!]: undefined } });
    return {
        oggetto: object.item.name,
        problemi: problems,
        stati: states.map((sources, i) => ({ fonti: sources, conOggetto: speeds(fromZero[i]), senza: speeds(without[i]) })),
        contaLaVelocita: differences(derived(fromZero[0]), derived(fromZero[states.length - 1])).length > 0,
        contaLOggetto: given.some(g => g !== 'null'),
    };
}

describe('ordine del ricalcolo: oggetti che leggono un\'altra statistica (A20)', () => {
    let objects: Oggetto[];
    let results: Esito[];
    /** TUTTI gli oggetti che leggono: per chi non legge una Velocità c'è solo il confronto fra primo e secondo ricalcolo */
    let all: Array<{ oggetto: string; problemi: string[] }>;
    beforeAll(() => {
        objects = itemsThatRead();
        results = objects.filter(o => o.speed).map(check);
        const elf = named(ancestries, 'Elf').id;
        all = [...results, ...objects.filter(o => !o.speed).map(o => ({ oggetto: o.item.name, problemi: secondChanges(recalculateCharacter(fresh(o, elf, [])), 'senza fonti') }))];
        rows.push(...results, { senzaVelocita: objects.filter(o => !o.speed).map(o => ({ oggetto: o.item.name, legge: o.reads, problemi: all.find(r => r.oggetto === o.item.name)!.problemi })) });
    }, 120_000);

    it('il campione è sensato: tutti gli oggetti che leggono una Velocità, sedie comprese', () => {
        expect(results.length).toBeGreaterThanOrEqual(13);
        expect(results.map(r => r.oggetto)).toEqual(expect.arrayContaining(['Land-delver\'s Chair', 'Supramarine Chair', 'Diver\'s Gloves (Greater)', 'Ring of Swimming']));
        expect(objects.filter(o => o.speed === 'swim').map(o => o.item.name)).toEqual(['Land-delver\'s Chair', 'Supramarine Chair']);
    });

    it('chi legge un\'altra statistica che non è una Velocità è dichiarato: lì il cambio della statistica non è provato', () => {
        expect(all.length).toBe(objects.length);
        const { unregistered, stale } = ratchet(objects.filter(o => !o.speed).map(o => o.item.name), LETTURE_SENZA_VELOCITA);
        expect(unregistered, 'oggetto che legge una statistica di cui non si prova il cambio: aggiungi i suoi stati in STATES o dichiaralo').toEqual([]);
        expect(stale).toEqual([]);
    });

    it('in ogni oggetto la Velocità letta cambia davvero quello che l\'oggetto dà', () => {
        expect(results.filter(r => !r.contaLOggetto).map(r => r.oggetto), 'l\'oggetto non cambia nessuna Velocità: regola non attiva nella scheda di prova').toEqual([]);
        expect(results.filter(r => !r.contaLaVelocita).map(r => r.oggetto), 'cambiare la Velocità letta non cambia i movimenti derivati').toEqual([]);
    });

    it('un ricalcolo basta, da zero e dopo un cambio, o la riga è nota', () => {
        const broken = all.filter(r => r.problemi.length);
        const { unregistered, stale } = ratchet(broken.map(r => r.oggetto), RICALCOLO_NOTI);
        expect(unregistered.map(name => `${name}: ${broken.find(r => r.oggetto === name)!.problemi.join(' | ')}`)).toEqual([]);
        expect(stale, 'ora basta un ricalcolo: togli la riga').toEqual([]);
    });

    it('i casi noti sono quelli contati: cambi di stato che non bastano, per oggetto', () => {
        const cases = Object.fromEntries(all.filter(r => r.problemi.length).map(r => [`ricalcolo ${r.oggetto}`, r.problemi.length]));
        expect(changedCases(cases, Object.fromEntries(Object.entries(KNOWN_CASES).filter(([k]) => k.startsWith('ricalcolo '))))).toEqual([]);
        expect(Object.keys(KNOWN_CASES).filter(k => k.startsWith('ricalcolo ')).sort()).toEqual(Object.keys(RICALCOLO_NOTI).map(k => `ricalcolo ${k}`).sort());
    });
});
