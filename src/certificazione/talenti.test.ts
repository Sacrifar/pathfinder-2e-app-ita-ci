/**
 * Copertura e forma dell'atteso per talento (fase 9): ogni talento di classe di Ladro, Bardo, Chierico e Guerriero e ogni
 * Dedizione concessa ha una voce, con identità e prerequisiti uguali ai dati. Legge solo src/data/pf2e e src/certificazione/atteso.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { abilitaDiVoceNota, CLASSI_ATTESE, statisticaNota, TIPI_RIGA } from './atteso.schema';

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

let classFeatures: Doc[];
let feats: Doc[];
let spells: Doc[];
let actions: Doc[];

beforeAll(() => {
    classFeatures = loadFolder('class-features');
    feats = loadFolder('feats');
    spells = loadFolder('spells');
    actions = loadFolder('actions');
}, 120_000);

/** Talenti che devono avere una voce: di classe (Ladro, Bardo, Chierico, Guerriero), Dedizioni concesse e talenti aperti dalle sottoclassi.
 *  L'elenco viene dai dati, non dalle tabelle che certifica. */
function inScope(): Doc[] {
    const slugs = new Set(feats.map((f) => f.slug));
    // Multiclasse con talenti Basic, Expert e Master di incantesimi (Eldritch Trickster).
    const eldritch = (f: Doc) => traits(f).includes('multiclass') && traits(f).includes('dedication')
        && ['basic', 'expert', 'master'].every((tier) => slugs.has(`${tier}-${f.slug.replace(/-dedication$/, '')}-spellcasting`));
    const forced = new Set(classFeatures
        .filter((d) => (d.system.traits?.otherTags ?? []).includes('class-archetype')
            && ['Avenger', 'Wellspring Magic', 'Battle Creed', 'Flexible Spell Preparation', 'Warrior of Legend',
                'Runelord', 'Vindicator', 'Elemental Magic'].includes(d.name))
        .map((d) => /you must select (.+? Dedication)/i.exec(d.system.description.value.replace(/@UUID\[[^\]]*\.Item\.([^\]]+)\]/g, '$1'))![1]));
    const additional = [
        // Avenger: War of Immortals .txt riga 2654.
        'twin-takedown', 'twin-parry', 'twin-riposte', 'second-sting', 'improved-twin-riposte-fighter',
        // Battle Creed (Divine Mysteries p. 274; Vicious Swing e Intimidating Strike sono già del guerriero).
        'bespell-strikes',
        // Credo, Divine Mysteries pp. 273–274. Reactive Strike è già nel perimetro del Barbaro.
        'toughness',
        // Warrior of Legend: War of Immortals p. 66.
        'clear-the-way', 'unbalancing-sweep',
        // War of Immortals (Vindicator), Rival Academies (Runelord), Rage of Elements (Elementalist).
        'instructive-strike', 'ongoing-investigation', 'thorough-research', 'tattoo-artist', 'familiar', 'enhanced-familiar',
    ];
    // Talenti di archetipo: quelli che chiedono la Dedizione, o un talento che la chiede.
    forced.add('Elementalist Dedication'); // Elemental Magic nomina la dedica con «the» prima del collegamento.
    const chain = ['Avenger Dedication', 'Battle Harbinger Dedication', 'Tandem Onslaught', "Harbinger's Armament", 'Warrior of Legend Dedication', 'Spear of Doom', "Hero-God's Bond"];
    chain.push('Runelord Dedication', 'Embed Aeon Stone', 'Rod of Rule', 'Vindicator Dedication', 'Elementalist Dedication');
    forced.add('Bloodrager Dedication');
    additional.push('surging-might');
    // Concessi dai privilegi del Guardiano, dagli stili del Rodomonte e da Plummeting Roll (Battlecry! p. 39, Player Core 2 pp. 161–162).
    additional.push('diehard', 'shield-block', 'bon-mot', 'dirty-trick', 'fascinating-performance', 'cat-fall');
    chain.push('Bloodrager Dedication', 'Rising Blood Magic', 'Surging Blood Magic', 'Wellspring Mage Dedication');
    // Tiratore e Investigatore: le Dedizioni dei due archetipi di classe e i talenti che Spellshot e Palatine Detective ammettono.
    forced.add('Spellshot Dedication').add('Palatine Detective Dedication');
    chain.push('Spellshot Dedication', 'Palatine Detective Dedication', 'Esoteric Spellcasting');
    additional.push('basic-arcana', 'advanced-arcana', 'basic-wizard-spellcasting', 'expert-wizard-spellcasting', 'arcane-breadth',
        'cast-out', 'thaumaturgic-ritualist', 'text-decoder',
        // concessi da metodologie e talenti delle due classi
        'alchemical-crafting', 'battle-medicine', 'forensic-acumen', 'no-cause-for-alarm', 'quick-identification', 'prescient-planner', 'prescient-consumable');
    return feats.filter((f) => (f.system.category === 'class' && CLASSI_ATTESE.some((c) => traits(f).includes(c)))
        || eldritch(f) || forced.has(f.name) || additional.includes(f.slug)
        || (f.system.prerequisites?.value ?? []).some((p: any) => chain.some((name) => p.value === name || p.value.split(' or ').includes(name))));
}

/** Il documento di una voce, per slug e `_id`: due cartelle hanno un keep-up-the-good-fight (Guardiano e Knight Vigilant). */
function documentOf(entry: { slug: string; id: string; file: string }): Doc {
    const doc = feats.find((f) => f.slug === entry.slug && f._id === entry.id);
    if (!doc) throw new Error(`${entry.file}: nessun documento ${entry.slug} con _id ${entry.id}`);
    return doc;
}

const ACTION_TYPES = ['action', 'reaction', 'freeAction', 'activity'];
const SPELL_TYPES = ['focusSpell', 'compositionCantrip', 'spell'];

/** Che il costo dichiarato sia quello dei dati. Un'attività è di 2 o 3 azioni, oppure un testo senza costo in azioni. */
function sameCost(type: string, doc: Doc): boolean {
    const kind: string = doc.system.actionType?.value;
    const actions: number | null = doc.system.actions?.value ?? null;
    if (type === 'reaction') return kind === 'reaction';
    if (type === 'freeAction') return kind === 'free';
    if (type === 'action') return kind === 'action' && actions === 1;
    return kind === 'passive' || (kind === 'action' && actions !== 1);
}

describe('atteso per talento', () => {
    it('una voce, e una sola, per ogni talento nel perimetro', () => {
        const wanted = sorted(inScope().map((f) => f.slug));
        const got = entries.map((e) => e.slug);
        expect(new Set(got).size, 'voci doppie').toBe(got.length);
        expect(sorted(got)).toEqual(wanted);
    });

    it('id, livello, remaster e prerequisiti uguali ai dati', () => {
        for (const entry of entries) {
            const doc = documentOf(entry);
            if (entry.rarity) expect(entry.rarity, entry.slug).toBe(doc.system.traits.rarity);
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
        for (const entry of entries) {
            const where = `${entry.file}: ${entry.slug}`;
            for (const key of ['delta', 'trainedSkills', 'added', 'choices', 'situational']) {
                expect(Array.isArray(entry[key]), `${where}.${key}`).toBe(true);
            }
            for (const d of entry.delta) {
                expect(statisticaNota(d.stat), `${where}: stat ${d.stat}`).toBe(true);
                expect(typeof d.value, `${where}: value`).toBe('string');
                if (d.stat.startsWith('proficiency:')) expect(d.value, `${where}: ${d.stat}`).toMatch(/^[1-4]$/);
            }
            for (const t of entry.trainedSkills) {
                expect(abilitaDiVoceNota(t.skill), `${where}: abilità ${t.skill}`).toBe(true);
                expect(typeof t.alreadyTrained, `${where}: alreadyTrained`).toBe('string');
                // Un talento dà «addestrato»: nessuna voce del perimetro concede di più in trainedSkills.
                expect(t.rank, `${where}: grado di ${t.skill}`).toBe(1);
            }
            for (const c of entry.choices) {
                const label = `${where}: scelta ${c.what}`;
                const counts: unknown[] = c.countByLevel ? Object.values(c.countByLevel) : c.count === undefined ? [] : [c.count];
                for (const n of counts) expect(Number.isInteger(n) && (n as number) > 0, `${label}, numero ${n}`).toBe(true);
                if (c.options) expect(c.options.length, label).toBeGreaterThanOrEqual(c.count ?? 1);
                else expect(typeof c.filter === 'string' && c.filter.length > 0, label).toBe(true);
            }
            for (const s of entry.situational) {
                expect(Boolean(s.when && s.changes), `${where}: situazione`).toBe(true);
            }
        }
    });

    it('le abilità addestrate dalle regole dei dati sono nella voce', () => {
        for (const entry of entries) {
            const doc = documentOf(entry);
            for (const rule of doc.system.rules ?? []) {
                const skill = /^system\.skills\.([a-z-]+)\.rank$/.exec(rule.path ?? '')?.[1];
                if (rule.key !== 'ActiveEffectLike' || !skill || typeof rule.value !== 'number' || rule.predicate) continue;
                // Addestramenti e aumenti hanno semantiche diverse, solo i primi possono dare una sostituzione.
                const ranks = rule.value > 1
                    ? entry.delta.filter((d: any) => d.stat.startsWith('skill:')).map((d: any) => d.stat.slice(6) + ':' + d.value)
                    : entry.trainedSkills.map((t: any) => `${t.skill}:${t.rank}`);
                expect(ranks, `${entry.file}: ${entry.slug}`)
                    .toContain(`${skill}:${rule.value}`);
            }
        }
    });

    it('righe aggiunte: tipo, slug del tipo giusto e costo dei dati', () => {
        const bySlug = (list: Doc[], slug: string) => list.find((d) => d.slug === slug);
        for (const entry of entries) {
            const own = documentOf(entry);
            for (const a of entry.added) {
                const where = `${entry.file}: ${entry.slug} → ${a.type} ${a.slug ?? a.name}`;
                expect(TIPI_RIGA, where).toContain(a.type);
                if (ACTION_TYPES.includes(a.type)) {
                    // Senza slug l'azione è quella del talento stesso; con lo slug è un'azione, o ancora il talento.
                    const target = a.slug === undefined ? (a.name === own.name ? own : undefined)
                        : bySlug(actions, a.slug) ?? (a.slug === entry.slug ? own : undefined);
                    expect(target, where).toBeDefined();
                    expect(sameCost(a.type, target!), `${where}: costo`).toBe(true);
                } else if (SPELL_TYPES.includes(a.type)) {
                    const spell = bySlug(spells, a.slug);
                    expect(spell, where).toBeDefined();
                    if (a.type !== 'spell') expect(traits(spell!).includes('cantrip'), where).toBe(a.type === 'compositionCantrip');
                } else if (a.type === 'feat') {
                    if (a.slug !== undefined) expect(bySlug(feats, a.slug), where).toBeDefined();
                } else {
                    expect(a.slug, where).toBeUndefined();
                }
            }
        }
    });

    it('talenti che insegnano un incantesimo di focalizzazione o un trucchetto di composizione', () => {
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

    it('nessuna statistica contata due volte; il repertorio ha solo incantesimi di rango', () => {
        for (const entry of entries) {
            const where = `${entry.file}: ${entry.slug}`;
            // I trucchetti stanno in `cantrips`, anche quando vanno nel repertorio: `repertoire` dichiara un rango da 1 in su.
            const stats = entry.delta.map((d: any) => d.stat).filter((stat: string) => stat !== 'other');
            expect(new Set(stats).size, where).toBe(stats.length);
            for (const d of entry.delta.filter((x: any) => x.stat === 'repertoire')) {
                expect(d.rank, where).toBeGreaterThanOrEqual(1);
            }
        }
    });

    it('il delta della Riserva di Focalizzazione ha il tetto di 3', () => {
        const feature = classFeatures.find((d) => d.slug === 'composition-spells')!;
        const cap = Number(/can never hold more than (\d+) Focus Points/.exec(feature.system.description.value)![1]);
        for (const entry of entries) {
            for (const d of entry.delta.filter((x: any) => x.stat === 'focusPoints')) {
                expect(d.cap, `${entry.file}: ${entry.slug}`).toBe(cap);
            }
        }
    });

    it('Deep Lore: un incantesimo per ogni rango di cui il bardo ha slot, dal suo livello', () => {
        const bard = readJson(join(expectedDir, 'bard.json'));
        const entry = entries.find((e) => e.slug === 'deep-lore');
        const byLevel = entry.choices[0].countByLevel;
        for (const row of bard.levels.filter((l: any) => l.level >= entry.level)) {
            const from = Object.keys(byLevel).map(Number).filter((l) => l <= row.level).sort((a, b) => a - b).at(-1)!;
            expect(byLevel[from], `livello ${row.level}`).toBe(row.state.slots.filter((n: number) => n > 0).length);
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
