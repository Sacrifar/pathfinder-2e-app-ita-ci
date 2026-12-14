/**
 * Controllo di trascrizione delle tabelle attese (fase 9, certificazione per classe).
 * Confronta src/certificazione/atteso/*.json con i dati Foundry di src/data/pf2e.
 * Non importa nulla dall'app: l'atteso deve restare indipendente dal codice.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

const here = fileURLToPath(new URL('.', import.meta.url));
const dataDir = join(here, '..', 'data', 'pf2e');
const readJson = (path: string): any => JSON.parse(readFileSync(path, 'utf8'));

interface Doc {
    _id: string;
    name: string;
    slug: string;
    system: any;
}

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

const text = (html: string): string => html
    .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
    .replace(/@UUID\[[^\]]*\.Item\.([^\]]+)\]/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

const traits = (d: Doc): string[] => d.system.traits?.value ?? [];
const tags = (d: Doc): string[] => d.system.traits?.otherTags ?? [];
const sorted = (list: string[]): string[] => [...list].sort();
const levels = Array.from({ length: 20 }, (_, i) => i + 1);

let classFeatures: Doc[];
let feats: Doc[];
let spells: Doc[];
let everything: Map<string, Doc>;

beforeAll(() => {
    classFeatures = loadFolder('class-features');
    feats = loadFolder('feats');
    spells = loadFolder('spells');
    everything = new Map([...classFeatures, ...feats, ...spells, ...loadFolder('actions')].map((d) => [`${d.slug}|${d._id}`, d]));
}, 120_000);

/** Ogni oggetto {slug, id} scritto nelle tabelle, a qualunque profondità. */
function references(node: any, out: { slug: string; id: string }[] = []): { slug: string; id: string }[] {
    if (Array.isArray(node)) node.forEach((n) => references(n, out));
    else if (node && typeof node === 'object') {
        if (typeof node.slug === 'string' && typeof node.id === 'string') out.push({ slug: node.slug, id: node.id });
        if (typeof node.feat === 'string' && typeof node.featId === 'string') out.push({ slug: node.feat, id: node.featId });
        Object.values(node).forEach((n) => references(n, out));
    }
    return out;
}

describe.each(['rogue', 'bard'])('atteso %s contro i dati Foundry', (key) => {
    const table = readJson(join(here, 'atteso', `${key}.json`));
    const cls = readJson(join(dataDir, 'classes', `${key}.json`));
    const sys = cls.system;
    const classItems: { name: string; level: number; uuid: string }[] = Object.values(sys.items);

    const featuresUpTo = (level: number): Doc[] => classItems
        .filter((item) => item.level <= level)
        .map((item) => {
            const name = item.uuid.split('.').pop()!;
            const doc = classFeatures.find((d) => d.name === name);
            if (!doc) throw new Error(`privilegio non trovato nei dati: ${name}`);
            return doc;
        });

    it('intestazione, PF, caratteristica chiave e abilità iniziali', () => {
        expect(table.class.id).toBe(cls._id);
        expect(table.class.name).toBe(cls.name);
        expect(table.base.hpPerLevel).toBe(sys.hp);
        expect(table.base.keyAbility).toEqual(sys.keyAbility.value);
        expect(sorted(table.base.trainedSkills.fixed)).toEqual(sorted(sys.trainedSkills.value));
        expect(table.base.trainedSkills.additionalBeforeInt).toBe(sys.trainedSkills.additional);
        expect(table.levels.map((l: any) => l.level)).toEqual(levels);
        for (const row of table.levels) expect(row.state.classHP).toBe(sys.hp * row.level);
    });

    it('privilegi per livello (livello dalla classe, non dal file del privilegio)', () => {
        for (const row of table.levels) {
            const expected = classItems
                .filter((item) => item.level === row.level)
                .map((item) => {
                    const doc = classFeatures.find((d) => d.name === item.uuid.split('.').pop())!;
                    return `${doc.name}|${doc.slug}|${doc._id}`;
                });
            expect(sorted(row.gains.features.map((f: any) => `${f.name}|${f.slug}|${f.id}`)), `livello ${row.level}`)
                .toEqual(sorted(expected));
        }
    });

    it('slot di talento, aumenti di abilità e di caratteristica', () => {
        for (const row of table.levels) {
            const at = (list: { value: number[] }) => (list.value.includes(row.level) ? 1 : 0);
            expect(row.gains.feats, `livello ${row.level}`).toEqual({
                class: at(sys.classFeatLevels),
                skill: at(sys.skillFeatLevels),
                general: at(sys.generalFeatLevels),
                ancestry: at(sys.ancestryFeatLevels),
            });
            expect(row.gains.skillIncreases, `livello ${row.level}`).toBe(at(sys.skillIncreaseLevels));
            // Aumenti di caratteristica: regola generale, non è nel JSON di classe.
            expect(row.gains.attributeBoosts, `livello ${row.level}`).toBe([1, 5, 10, 15, 20].includes(row.level) ? 4 : 0);
        }
    });

    it('gradi di competenza cumulati', () => {
        for (const row of table.levels) {
            const ranks: Record<string, number> = {
                perception: sys.perception,
                fortitude: sys.savingThrows.fortitude,
                reflex: sys.savingThrows.reflex,
                will: sys.savingThrows.will,
                // La CD di classe iniziale (addestrato) sta solo nel manuale.
                classDC: 1,
                spellAttack: sys.spellcasting,
                spellDC: sys.spellcasting,
                unarmed: sys.attacks.unarmed,
                simple: sys.attacks.simple,
                martial: sys.attacks.martial,
                advanced: sys.attacks.advanced,
                unarmored: sys.defenses.unarmored,
                light: sys.defenses.light,
                medium: sys.defenses.medium,
                heavy: sys.defenses.heavy,
            };
            for (const feature of featuresUpTo(row.level)) {
                for (const [name, value] of Object.entries<any>(feature.system.subfeatures?.proficiencies ?? {})) {
                    const names = name === 'spellcasting' ? ['spellAttack', 'spellDC'] : name === key ? ['classDC'] : [name];
                    for (const n of names) {
                        expect(Object.keys(ranks), `competenza sconosciuta in ${feature.name}`).toContain(n);
                        ranks[n] = Math.max(ranks[n], value.rank);
                    }
                }
            }
            expect(row.state.ranks, `livello ${row.level}`).toEqual(ranks);
        }
    });

    it('miglioramenti dei tiri salvezza e specializzazione', () => {
        const upgrade: Record<string, string> = { success: 'successToCritical', criticalFailure: 'criticalFailureToFailure' };
        for (const row of table.levels) {
            const features = featuresUpTo(row.level);
            const saves: string[] = [];
            for (const feature of features) {
                for (const rule of feature.system.rules ?? []) {
                    if (rule.key === 'AdjustDegreeOfSuccess') {
                        for (const degree of Object.keys(rule.adjustment)) saves.push(`${rule.selector}:${upgrade[degree]}`);
                    }
                    if (rule.key === 'Note' && String(rule.text).includes('FailureHalfDamage')) saves.push(`${rule.selector}:halfDamageOnFailure`);
                }
            }
            expect(sorted(row.state.saveUpgrades), `livello ${row.level}`).toEqual(sorted(saves));

            const has = (slug: string) => features.some((f) => f.slug === slug);
            const factor = has('greater-weapon-specialization') ? 2 : 1;
            expect(row.state.weaponSpecialization, `livello ${row.level}`).toEqual(
                has('weapon-specialization') ? { expert: 2 * factor, master: 3 * factor, legendary: 4 * factor } : null,
            );
        }
    });

    it('numero di talenti di classe disponibili (tutti e solo remaster)', () => {
        const pool = feats.filter((f) => f.system.category === 'class' && traits(f).includes(key));
        for (const row of table.levels.filter((l: any) => l.gains.feats.class)) {
            const available = pool.filter((f) => f.system.level.value <= row.level);
            expect(row.gains.classFeatOptions, `livello ${row.level}`).toEqual({
                all: available.length,
                remaster: available.filter((f) => f.system.publication.remaster).length,
            });
        }
    });

    it('sottoclassi: elenco completo dai dati, fonte, caratteristica e concessioni', () => {
        const inData = classFeatures.filter((d) => tags(d).includes(table.subclassTag));
        const line = (slug: string, id: string) => `${slug}|${id}`;
        expect(sorted(table.subclasses.map((s: any) => line(s.slug, s.id))))
            .toEqual(sorted(inData.map((d) => line(d.slug, d._id))));
        for (const sub of table.subclasses) {
            const doc = inData.find((d) => d.slug === sub.slug)!;
            expect(sub.name).toBe(doc.name);
            expect(`Pathfinder ${sub.source}`, sub.slug).toBe(doc.system.publication.title);
            expect(sub.remaster, sub.slug).toBe(doc.system.publication.remaster);
            if (sub.keyAbilityOptions) {
                expect(sorted(sub.keyAbilityOptions), sub.slug).toEqual(sorted(doc.system.subfeatures?.keyOptions ?? []));
            }
            const fixed: string[] = sub.trainedSkills?.fixed ?? [];
            for (const rule of doc.system.rules ?? []) {
                const skill = /^system\.skills\.([a-z-]+)\.rank$/.exec(rule.path ?? '')?.[1];
                if (rule.key === 'ActiveEffectLike' && skill) expect(fixed, sub.slug).toContain(skill);
            }
            if (key === 'bard') {
                const description = text(doc.system.description.value);
                const granted = sub.grants.find((g: any) => g.type === 'feat');
                expect(doc.system.rules.some((r: any) => r.key === 'GrantItem' && r.uuid.endsWith(`.${granted.name}`)), sub.slug).toBe(true);
                const spell = sub.grants.find((g: any) => g.type === 'repertoireSpell');
                expect(description.toLowerCase(), sub.slug).toContain(`muse spell ${spell.name.toLowerCase()}`);
                expect(spells.find((s) => s._id === spell.id)?.system.level.value, sub.slug).toBe(spell.rank);
            }
        }
    });

    it('talenti di classe legati alla sottoclasse (prerequisito «X racket» / «X muse»)', () => {
        const word = key === 'rogue' ? 'racket' : 'muse';
        for (const sub of table.subclasses) {
            const gated = feats.filter((f) => f.system.category === 'class' && traits(f).includes(key)
                && (f.system.prerequisites?.value ?? []).some((p: any) => p.value.toLowerCase() === `${sub.name.toLowerCase()} ${word}`));
            expect(sorted(sub.classFeats.map((f: any) => `${f.slug}|${f.level}`)), sub.slug)
                .toEqual(sorted(gated.map((f) => `${f.slug}|${f.system.level.value}`)));
            const doc = classFeatures.find((d) => d._id === sub.id)!;
            const suppressed = (doc.system.subfeatures?.suppressedFeatures ?? [])
                .map((uuid: string) => classFeatures.find((d) => d.name === uuid.split('.').pop())!.slug);
            expect(sub.suppresses ?? [], sub.slug).toEqual(suppressed);
        }
    });

    it('archetipi di classe senza tratto di classe: ognuno è ammesso o escluso con un motivo', () => {
        const generic = classFeatures.filter((d) => tags(d).includes('class-archetype') && traits(d).length === 0);
        const listed = [...table.classArchetypes, ...table.excludedClassArchetypes].map((a: any) => a.slug);
        expect(sorted(listed)).toEqual(sorted(generic.map((d) => d.slug)));
    });

    it('ogni coppia slug + _id esiste nei dati', () => {
        const missing = references(table).filter((ref) => ref.id !== cls._id && !everything.has(`${ref.slug}|${ref.id}`));
        expect(missing).toEqual([]);
    });

    it('talenti di classe comuni al 20°, dichiarati nelle interpretazioni', () => {
        const note = table.interpretations.find((i: any) => i.path === 'levels[].gains.classFeatOptions');
        const common = feats.filter((f) => f.system.category === 'class' && traits(f).includes(key)
            && f.system.level.value <= 20 && f.system.traits.rarity === 'common');
        expect(note.commonOnlyAtLevel20).toBe(common.length);
    });
});

describe('atteso rogue: furtivo, debilitazioni e dediche', () => {
    const table = readJson(join(here, 'atteso', 'rogue.json'));

    it('dadi di Attacco furtivo per livello', () => {
        const sneak = classFeatures.find((d) => d.slug === 'sneak-attack' && traits(d).includes('rogue'))!;
        const formula: string = sneak.system.rules.find((r: any) => r.path === 'flags.system.sneakAttackDamage.number').value;
        const steps = [...formula.matchAll(/lt\(@actor\.level, (\d+)\), (\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
        const last = Number(/(\d+)\)+$/.exec(formula)![1]);
        for (const row of table.levels) {
            const dice = steps.find(([limit]) => row.level < limit)?.[1] ?? last;
            expect(row.state.sneakAttack, `livello ${row.level}`).toBe(`${dice}d6`);
        }
    });

    it('ogni talento che aggiunge debilitazioni è in elenco, col suo livello', () => {
        const adds = feats.filter((f) => traits(f).includes('rogue')
            && /add the following debilitations?|add the following debilitation to the list|add the following .{0,40}to the list/i.test(text(f.system.description.value)));
        const listed = new Map<string, number>();
        for (const d of table.choiceLists.debilitations) {
            const requires = d.requires;
            if (!requires) continue;
            for (const slug of requires.anyOf ?? [requires.slug]) listed.set(slug, requires.level);
        }
        expect(sorted([...listed.keys()])).toEqual(sorted(adds.map((f) => f.slug)));
        for (const feat of adds) expect(listed.get(feat.slug), feat.slug).toBe(feat.system.level.value);
    });

    it('debilitazioni: stesse chiavi e stessi talenti di debilitating-strike.json', () => {
        const strike = classFeatures.find((d) => d.slug === 'debilitating-strike')!;
        const options: any[] = strike.system.rules.find((r: any) => r.option === 'debilitation').suboptions;
        const inData = options.map((o) => `${o.value}:${sorted((JSON.stringify(o.predicate ?? []).match(/feat:[a-z-]+/g) ?? []).map((f) => f.slice(5))).join(',')}`);
        const listed = table.choiceLists.debilitations.map((d: any) => `${d.key}:${sorted(d.requires ? d.requires.anyOf ?? [d.requires.slug] : []).join(',')}`);
        expect(sorted(listed)).toEqual(sorted(inData));
    });

    it('competenze delle sottoclassi (rankOverlay) livello per livello', () => {
        const items: { level: number; uuid: string }[] = Object.values(readJson(join(dataDir, 'classes', 'rogue.json')).system.items);
        const levelOf = (slug: string): number => {
            const doc = classFeatures.find((d) => d.slug === slug)!;
            return items.find((i) => i.uuid.endsWith(`.${doc.name}`))!.level;
        };
        // La tabella scrive solo i livelli in cui il grado cambia.
        const at = (changes: Record<string, number>, level: number): number =>
            Math.max(0, ...Object.entries(changes).filter(([from]) => Number(from) <= level).map(([, rank]) => rank));

        for (const sub of table.subclasses) {
            const doc = classFeatures.find((d) => d._id === sub.id)!;
            const expected: Record<string, number[]> = {};
            const raise = (name: string, level: number, rank: number) => {
                expected[name] ??= levels.map(() => 0);
                expected[name][level - 1] = Math.max(expected[name][level - 1], rank);
            };
            for (const level of levels) {
                const base = table.levels[level - 1].state.ranks;
                const flat = doc.system.subfeatures?.proficiencies?.medium?.rank;
                if (flat) raise('medium', level, flat);
                for (const rule of doc.system.rules ?? []) {
                    if (rule.key !== 'ActiveEffectLike') continue;
                    if (rule.path === 'system.proficiencies.defenses.medium.rank') {
                        if (rule.value === '@actor.system.proficiencies.defenses.light.rank') raise('medium', level, base.light);
                        else {
                            const feature = /^feature:(.+)$/.exec(rule.predicate?.[0] ?? '')![1];
                            if (level >= levelOf(feature)) raise('medium', level, rule.value);
                        }
                    }
                    if (rule.path === 'flags.system.favoredWeaponRank') raise('deityFavoredWeapon', level, base.simple);
                }
            }
            const got = Object.fromEntries(Object.entries<any>(sub.rankOverlay ?? {})
                .map(([name, changes]) => [name, levels.map((level) => at(changes, level))]));
            expect(got, sub.slug).toEqual(expected);
        }
    });

    it('abilità dell\'Avenger come nel testo di avenger.json', () => {
        const sub = table.subclasses.find((s: any) => s.slug === 'avenger')!;
        const description = text(classFeatures.find((d) => d._id === sub.id)!.system.description.value);
        const match = /You are trained in (.+?), the divine skill granted by your racket, and a number of additional skills equal to (\d+) plus your Intelligence modifier, instead of your normal/.exec(description)!;
        expect(sub.trainedSkills.fixed).toEqual(match[1].split(', ').map((s) => s.toLowerCase()));
        expect(sub.trainedSkills.additionalBeforeInt).toBe(Number(match[2]));
        expect(sub.trainedSkills.replaceBase).toBe(true);
        expect(sub.trainedSkills.deityDivineSkill).toContain('another skill');
    });

    it('le situazioni rimandano a un privilegio o a un\'azione che esiste', () => {
        const slugs = new Set([...everything.keys()].map((k) => k.split('|')[0]));
        for (const situation of table.situations) expect(slugs.has(situation.source), situation.source).toBe(true);
    });

    it('dediche valide per l\'Eldritch Trickster', () => {
        const inData = feats.filter((f) => tags(f).includes('spellcasting-multiclass-archetype'));
        expect(sorted(table.choiceLists.eldritchDedications.map((d: any) => `${d.slug}|${d.id}`)))
            .toEqual(sorted(inData.map((f) => `${f.slug}|${f._id}`)));
    });
});

describe('atteso bard: incantesimi e focus', () => {
    const table = readJson(join(here, 'atteso', 'bard.json'));

    it('slot per rango come nella tabella della pagina Bard (journals/classes.json)', () => {
        const journal = readJson(join(dataDir, 'journals', 'classes.json'));
        const page: string = journal.pages.find((p: any) => p.name === 'Bard').text.content;
        const rows = [...page.matchAll(/<tr.*?<\/tr>/gs)]
            .map((tr) => [...tr[0].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map((c) => text(c[1]).trim()))
            .filter((cells) => cells.length === 12 && /^\d+$/.test(cells[0]));
        expect(rows).toHaveLength(20);
        for (const [i, cells] of rows.entries()) {
            const state = table.levels[i].state;
            const numbers = cells.slice(1).map((c) => Number.parseInt(c, 10) || 0);
            expect([state.cantrips, ...state.slots], `livello ${i + 1}`).toEqual(numbers);
        }
    });

    it('repertorio, rango dei trucchetti e incantesimi distintivi coerenti con gli slot', () => {
        const repertoire = Array<number>(10).fill(0);
        for (const row of table.levels) {
            const gain = row.gains.repertoire;
            if (gain) repertoire[gain.rank - 1] += gain.count;
            const { state } = row;
            expect(state.repertoireBeforeMuse, `livello ${row.level}`).toEqual(repertoire);
            // Uguale agli slot, tranne il 10° rango (Magnum Opus: due incantesimi, uno slot).
            expect(state.slots.slice(0, 9), `livello ${row.level}`).toEqual(repertoire.slice(0, 9));
            expect(state.cantripRank, `livello ${row.level}`).toBe(Math.ceil(row.level / 2));
            expect(state.signatureSpells, `livello ${row.level}`)
                .toBe(row.level < 3 ? 0 : state.slots.filter((n: number) => n > 0).length);
        }
    });

    it('ogni talento da bardo che insegna un incantesimo di focus o un trucchetto di composizione è in elenco', () => {
        const teaching = feats.filter((f) => f.system.category === 'class' && traits(f).includes('bard')
            && /you learn the [^.]*?(composition|focus) (spell|cantrip)/i.test(text(f.system.description.value)));
        const lists = [...table.choiceLists.focusSpellFeats, ...table.choiceLists.compositionCantripFeats];
        expect(sorted(lists.map((e: any) => e.feat))).toEqual(sorted(teaching.map((f) => f.slug)));
        for (const entry of lists) {
            const spell = spells.find((s) => s.slug === entry.spell)!;
            const isCantrip = traits(spell).includes('cantrip');
            const expected = table.choiceLists.focusSpellFeats.includes(entry) ? false : true;
            expect(isCantrip, entry.spell).toBe(expected);
            expect(feats.find((f) => f._id === entry.featId)!.system.level.value, entry.feat).toBe(entry.level);
        }
    });

    it('riserva di focus: incantesimi di focus noti a ogni livello, massimo 3', () => {
        const classFocus = table.base.focus.classSpells
            .filter((s: any) => !traits(spells.find((d) => d._id === s.id)!).includes('cantrip')).length;
        // Nessun privilegio di classe successivo insegna incantesimi di focus: la colonna base resta ferma.
        for (const row of table.levels) expect(row.state.focusPoints, `livello ${row.level}`).toBe(classFocus);
        for (const muse of table.subclasses) {
            const extra = muse.grants.filter((g: any) => g.type === 'focusSpell').length;
            expect(muse.focusPointsAtFirstLevel, muse.slug).toBe(Math.min(3, classFocus + extra));
        }
    });
});
