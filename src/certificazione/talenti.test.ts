/**
 * Copertura e forma dell'atteso per talento (fase 9): ogni talento di classe di Ladro e Bardo e ogni dedica concessa ha
 * una voce, con identità e prerequisiti uguali ai dati. Legge solo src/data/pf2e e src/certificazione/atteso.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

const here = fileURLToPath(new URL('.', import.meta.url));
const dataDir = join(here, '..', 'data', 'pf2e');
const expectedDir = join(here, 'atteso');
const readJson = (path: string): any => JSON.parse(readFileSync(path, 'utf8'));

interface Doc { _id: string; name: string; slug: string; system: any }

function loadFolder(folder: string): Doc[] {
    const out: Doc[] = [];
    const walk = (dir: string) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const path = join(dir, entry.name);
            if (entry.isDirectory()) walk(path);
            else if (entry.name.endsWith('.json') && !entry.name.startsWith('_')) {
                const doc = readJson(path);
                if (doc.system) out.push({ ...doc, slug: entry.name.slice(0, -5) });
            }
        }
    };
    walk(join(dataDir, folder));
    return out;
}

const traits = (d: Doc): string[] => d.system.traits?.value ?? [];
const sorted = (list: string[]): string[] => [...list].sort();

const common = readJson(join(expectedDir, 'comune.json'));
const entries: any[] = readdirSync(join(expectedDir, 'talenti'))
    .filter((name) => name.endsWith('.json'))
    .flatMap((name) => readJson(join(expectedDir, 'talenti', name)).feats.map((f: any) => ({ ...f, file: name })));

let feats: Doc[];
let spells: Doc[];
let actions: Doc[];

beforeAll(() => {
    feats = loadFolder('feats');
    spells = loadFolder('spells');
    actions = loadFolder('actions');
}, 120_000);

/** Talenti che devono avere una voce: di classe (Ladro, Bardo), dediche concesse e talenti aperti dalle sottoclassi. */
function inScope(): Doc[] {
    const rogue = readJson(join(expectedDir, 'rogue.json'));
    const bard = readJson(join(expectedDir, 'bard.json'));
    const extra = new Set<string>();
    for (const d of rogue.choiceLists.eldritchDedications) extra.add(d.slug);
    for (const sub of [...rogue.subclasses, ...bard.classArchetypes]) {
        for (const list of [sub.forcedFeats, sub.additionalClassFeats, sub.archetypeFeats]) {
            for (const f of list ?? []) extra.add(f.slug);
        }
    }
    return feats.filter((f) => (f.system.category === 'class' && (traits(f).includes('rogue') || traits(f).includes('bard'))) || extra.has(f.slug));
}

const SIMPLE_STATS = ['maxHP', 'ac', 'speed', 'perception', 'fortitude', 'reflex', 'will', 'initiative', 'classDC', 'spellSlots',
    'cantrips', 'repertoire', 'focusPoints', 'attack', 'damage', 'bulk', 'resistance', 'sense', 'language',
    'skillFeatPrerequisite', 'maxBoundItems', 'other'];
const ACTION_TYPES = ['action', 'reaction', 'freeAction', 'activity'];
const ADDED_TYPES = [...ACTION_TYPES, 'focusSpell', 'compositionCantrip', 'spell', 'feat', 'note', 'companion', 'familiar', 'item'];

describe('atteso per talento', () => {
    it('una voce, e una sola, per ogni talento nel perimetro', () => {
        const wanted = sorted(inScope().map((f) => f.slug));
        const got = entries.map((e) => e.slug);
        expect(new Set(got).size, 'voci doppie').toBe(got.length);
        expect(sorted(got)).toEqual(wanted);
    });

    it('id, livello, remaster e prerequisiti uguali ai dati', () => {
        for (const entry of entries) {
            const doc = feats.find((f) => f.slug === entry.slug)!;
            expect(
                { id: entry.id, level: entry.level, remaster: entry.remaster, prerequisites: entry.prerequisites },
                `${entry.file}: ${entry.slug}`,
            ).toEqual({
                id: doc._id,
                level: doc.system.level.value,
                remaster: doc.system.publication.remaster,
                prerequisites: (doc.system.prerequisites?.value ?? []).map((p: any) => p.value),
            });
        }
    });

    it('forma delle voci: chiavi, statistiche, abilità e riferimenti esistenti', () => {
        const known = new Set([...spells, ...actions, ...feats].map((d) => d.slug));
        const skills = new Set<string>([...common.skills, 'choice', 'deity', 'order', 'mystery', 'bloodline', 'patron', 'apparition', 'eidolon']);
        for (const entry of entries) {
            const where = `${entry.file}: ${entry.slug}`;
            for (const key of ['delta', 'trainedSkills', 'added', 'choices', 'situational']) {
                expect(Array.isArray(entry[key]), `${where}.${key}`).toBe(true);
            }
            for (const d of entry.delta) {
                expect(SIMPLE_STATS.includes(d.stat) || /^(skill|proficiency):./.test(d.stat), `${where}: stat ${d.stat}`).toBe(true);
                expect(typeof d.value, `${where}: value`).toBe('string');
            }
            for (const t of entry.trainedSkills) {
                expect(skills.has(t.skill) || /^lore:./.test(t.skill), `${where}: abilità ${t.skill}`).toBe(true);
                expect(typeof t.alreadyTrained, `${where}: alreadyTrained`).toBe('string');
            }
            for (const a of entry.added) {
                expect(ADDED_TYPES, `${where}: tipo ${a.type}`).toContain(a.type);
                if (a.slug) expect(known.has(a.slug), `${where}: slug ${a.slug}`).toBe(true);
                // Senza slug, un'azione è quella del talento stesso.
                else if (ACTION_TYPES.includes(a.type)) expect(a.name, `${where}: azione senza slug`).toBe(feats.find((f) => f.slug === entry.slug)!.name);
            }
            for (const c of entry.choices) {
                expect(Array.isArray(c.options) || typeof c.filter === 'string', `${where}: scelta ${c.what}`).toBe(true);
            }
            for (const s of entry.situational) {
                expect(Boolean(s.when && s.changes), `${where}: situazione`).toBe(true);
            }
        }
    });

    it('talenti che insegnano un incantesimo di focus o un trucchetto di composizione', () => {
        const bard = readJson(join(expectedDir, 'bard.json'));
        const added = (slug: string) => entries.find((e) => e.slug === slug).added.map((a: any) => `${a.type}:${a.slug}`);
        for (const item of bard.choiceLists.focusSpellFeats) {
            expect(added(item.feat), item.feat).toContain(`focusSpell:${item.spell}`);
            expect(entries.find((e) => e.slug === item.feat).delta.map((d: any) => d.stat), item.feat).toContain('focusPoints');
        }
        for (const item of bard.choiceLists.compositionCantripFeats) {
            expect(added(item.feat), item.feat).toContain(`compositionCantrip:${item.spell}`);
        }
    });

    it('trucchetti di repertorio contati una volta sola', () => {
        for (const entry of entries) {
            const stats = entry.delta.map((d: any) => d.stat);
            expect(stats.includes('cantrips') && stats.includes('repertoire'), `${entry.file}: ${entry.slug}`).toBe(false);
        }
    });

    it('prerequisiti che la regola richiede e i dati non hanno', () => {
        // Buchi noti (Player Core e AoN contro i JSON): l'elenco è chiuso, così una voce non sparisce in silenzio.
        const gaps = Object.fromEntries(entries.filter((e) => e.expectedPrerequisites)
            .map((e) => [e.slug, e.expectedPrerequisites]));
        expect(gaps).toEqual({ 'nimble-strike': ['Nimble Roll'] });
        const names = new Set(feats.map((f) => f.name));
        for (const [slug, needed] of Object.entries<string[]>(gaps)) {
            expect(entries.find((e) => e.slug === slug).divergence, slug).toBeTruthy();
            for (const name of needed) expect(names.has(name), name).toBe(true);
        }
    });

    it('bonus di competenza di comune.json: valori noti (Player Core .txt 30766-30772)', () => {
        const bonus = new Function('rank', 'level', `return (${common.proficiencyBonus.formula});`) as (r: number, l: number) => number;
        expect([bonus(0, 5), bonus(1, 1), bonus(2, 5), bonus(3, 7), bonus(4, 20)]).toEqual([0, 3, 9, 13, 28]);
    });

    it('elenchi di incantesimi occulti: conteggio per rango', () => {
        const count: Record<string, { all: number; remaster: number }> = {};
        for (const spell of spells) {
            const s = spell.system;
            if (!s.traits.traditions?.includes('occult') || s.traits.rarity !== 'common' || traits(spell).includes('focus') || s.ritual) continue;
            const key = traits(spell).includes('cantrip') ? 'cantrip' : String(s.level.value);
            count[key] ??= { all: 0, remaster: 0 };
            count[key].all += 1;
            if (s.publication.remaster) count[key].remaster += 1;
        }
        expect(common.occultSpellLists.countByRank).toEqual(count);
    });
});
