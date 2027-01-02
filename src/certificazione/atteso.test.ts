/**
 * Controllo di trascrizione delle tabelle attese (fase 9, certificazione per classe).
 * Confronta src/certificazione/atteso/*.json con i dati Foundry di src/data/pf2e.
 * Non importa nulla dall'app: l'atteso deve restare indipendente dal codice.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { CLASSI_ATTESE } from './atteso.schema';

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
const prerequisites = (d: Doc): string[] => (d.system.prerequisites?.value ?? []).map((p: any) => p.value);

/** Nome dell'incantesimo nella frase «You learn the X composition spell/cantrip» di una description. */
const learned = (html: string): { name: string; kind: string }[] =>
    [...text(html).matchAll(/You learn the (.+?) (?:spellshape )?(?:composition |focus )(spell|cantrip)\b/gi)]
        .map((m) => ({ name: m[1], kind: m[2].toLowerCase() }));

let classFeatures: Doc[];
let feats: Doc[];
let spells: Doc[];
let deities: Doc[];
let everything: Map<string, Doc>;

beforeAll(() => {
    classFeatures = loadFolder('class-features');
    feats = loadFolder('feats');
    spells = loadFolder('spells');
    deities = loadFolder('deities');
    everything = new Map([...classFeatures, ...feats, ...spells, ...deities, ...loadFolder('actions')].map((d) => [`${d.slug}|${d._id}`, d]));
}, 120_000);

/** Ultima soglia raggiunta di una mappa livello → valore; undefined se nessuna. */
const reached = <T>(changes: Record<string, T> | undefined, level: number): T | undefined => Object.entries(changes ?? {})
    .filter(([from]) => Number(from) <= level)
    .sort(([a], [b]) => Number(a) - Number(b))
    .at(-1)?.[1];
/** La parola che i prerequisiti usano per la sottoclasse di ogni classe, e il suo elenco in choiceLists. */
const SUBCLASS: Record<string, { word: string; list: string } | undefined> = {
    barbarian: { word: 'instinct', list: 'instincts' },
    sorcerer: { word: 'bloodline', list: 'bloodlines' },
    rogue: { word: 'racket', list: 'rackets' },
    bard: { word: 'muse', list: 'muses' },
    cleric: { word: 'doctrine', list: 'doctrines' },
    wizard: { word: 'arcane school', list: 'arcaneSchools' },
    ranger: { word: "hunter's edge", list: 'huntersEdges' },
    swashbuckler: { word: 'style', list: 'styles' },
    gunslinger: { word: 'way', list: 'ways' },
    investigator: { word: 'methodology', list: 'methodologies' },
};
/** Il prerequisito che chiede una sottoclasse: «thief racket», ma «way of the drifter» e «empiricism methodology» hanno già la parola nel nome. */
const subclassPrerequisite = (name: string, word = '') => {
    const lower = name.toLowerCase();
    return lower.endsWith(' ' + word) || lower.startsWith(word + ' ') ? lower : `${lower} ${word}`;
};

/** Aggiustamenti del grado di successo legati a una condizione (selettore e predicato), e come la situazione la deve nominare. */
const CONDITIONAL_DEGREES: Record<string, RegExp | undefined> = {
    'reflex|damaging-effect': /Reflex save against damage/,
    'strike-attack-roll|check:roll:total:natural:19,item:proficiency:rank:3': /master .*natural 19/,
};

interface Reference { path: string; slug?: string; id?: string; name?: string }

/** Ogni riferimento scritto nelle tabelle, a qualunque profondità, anche se incompleto. */
function references(node: any, path = '', out: Reference[] = []): Reference[] {
    if (Array.isArray(node)) node.forEach((n, i) => references(n, `${path}[${i}]`, out));
    else if (node && typeof node === 'object') {
        if ('slug' in node || 'id' in node) out.push({ path, slug: node.slug, id: node.id, name: node.name });
        if ('feat' in node || 'featId' in node) out.push({ path, slug: node.feat, id: node.featId });
        for (const [key, value] of Object.entries(node)) references(value, path ? `${path}.${key}` : key, out);
    }
    return out;
}

describe.each(CLASSI_ATTESE)('atteso %s contro i dati Foundry', (key) => {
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
        // Anche gli addestramenti automatici che una sottoclasse sostituisce (Nature per Vindicator).
        const baseSkills = (sys.rules ?? []).filter((r: any) => r.key === 'ActiveEffectLike' && r.mode === 'upgrade'
            && r.value === 1 && (!r.predicate || r.predicate.every((p: any) => p.not?.startsWith('feature:'))))
            .flatMap((r: any) => /^system\.skills\.([a-z]+)\.rank$/.exec(r.path)?.[1] ?? []);
        expect(sorted(table.base.trainedSkills.fixed)).toEqual(sorted([...sys.trainedSkills.value, ...baseSkills]));
        expect(table.base.trainedSkills.additionalBeforeInt).toBe(sys.trainedSkills.additional);
        // L'abilità a scelta della classe (Guerriero) è un ChoiceSet di abilità del JSON di classe.
        const offered = (sys.rules ?? []).filter((r: any) => r.key === 'ChoiceSet' && String(r.flag).endsWith('Skill'))
            .flatMap((r: any) => r.choices.map((c: any) => c.value));
        expect(sorted(table.base.trainedSkills.chooseOne ?? [])).toEqual(sorted(offered));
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
                // Privilegi condivisi fra classi: il grado che vale per tutte tranne una sta in una regola con predicato.
                for (const rule of feature.system.rules ?? []) {
                    const defense = /^system\.proficiencies\.defenses\.([a-z]+)\.rank$/.exec(rule.path ?? '')?.[1];
                    const excluded = rule.predicate?.[0]?.not;
                    if (rule.key === 'ActiveEffectLike' && defense && excluded && excluded !== `class:${key}`) {
                        ranks[defense] = Math.max(ranks[defense], rule.value);
                    }
                    // Weapon Expertise: il grado nelle armi da guerra vale solo per le classi elencate nel predicato.
                    const attack = /^system\.proficiencies\.attacks\.([a-z]+)\.rank$/.exec(rule.path ?? '')?.[1];
                    if (rule.key === 'ActiveEffectLike' && attack && rule.predicate?.length === 1 && rule.predicate[0].or?.includes(`class:${key}`)) {
                        ranks[attack] = Math.max(ranks[attack], rule.value);
                    }
                }
            }
            expect(row.state.ranks, `livello ${row.level}`).toEqual(ranks);
        }
    });

    it('miglioramenti dei tiri salvezza e specializzazione', () => {
        // Chiave e valore dell'aggiustamento: un valore diverso resta grezzo e non combacia con la tabella.
        const upgrade: Record<string, string> = {
            'success=one-degree-better': 'successToCritical',
            'success=to-critical-success': 'successToCritical',
            'criticalFailure=one-degree-better': 'criticalFailureToFailure',
        };
        for (const row of table.levels) {
            const features = featuresUpTo(row.level);
            const saves: string[] = [];
            for (const feature of features) {
                for (const rule of feature.system.rules ?? []) {
                    if (rule.key === 'AdjustDegreeOfSuccess') {
                        // Coraggio vale solo contro la paura: sta nelle situazioni, non fra i miglioramenti del tiro salvezza.
                        if (rule.predicate?.join() === 'item:trait:fear') {
                            expect(table.situations.some((s: any) => s.source === feature.slug && /fear/.test(s.when)), feature.slug).toBe(true);
                            continue;
                        }
                        // Guardian Mastery solo contro i danni e Keen Flair sul 19 naturale del Colpo: situazioni, non tiri salvezza permanenti.
                        const situational = CONDITIONAL_DEGREES[`${rule.selector}|${rule.predicate?.join()}`];
                        if (situational) {
                            expect(table.situations.some((s: any) => s.source === feature.slug && situational.test(s.when)), feature.slug).toBe(true);
                            continue;
                        }
                        for (const [degree, value] of Object.entries(rule.adjustment)) {
                            saves.push(`${rule.selector}:${upgrade[`${degree}=${value}`] ?? `${degree}=${value}`}`);
                        }
                    }
                    if (rule.key === 'Note' && String(rule.text).includes('FailureHalfDamage')) saves.push(`${rule.selector}:halfDamageOnFailure`);
                }
            }
            expect(sorted(row.state.saveUpgrades), `livello ${row.level}`).toEqual(sorted(saves));

            // I numeri vengono dalle regole dei due privilegi: base a grado 2, poi le soglie 3 e 4, poi il moltiplicatore.
            const rules = (slug: string): any[] => features.find((f) => f.slug === slug)?.system.rules ?? [];
            const spec = rules('weapon-specialization');
            const base = spec.find((r) => r.key === 'FlatModifier')?.value;
            const atRank = (rank: number): number => spec.find((r) => r.key === 'AdjustModifier'
                && r.predicate?.[0] === `item:proficiency:rank:${rank}`)!.value;
            const factor: number = [...rules('greater-weapon-specialization'), ...rules('greater-weapon-specialization-' + key)].find((r) => r.mode === 'multiply')?.value ?? 1;
            expect(row.state.weaponSpecialization, `livello ${row.level}`).toEqual(
                base === undefined ? null : { expert: base * factor, master: atRank(3) * factor, legendary: atRank(4) * factor },
            );
        }
    });

    it('tetto degli aumenti di abilità: esperto fino al 6°, maestro dal 7°, leggendario dal 15° (Player Core)', () => {
        for (const row of table.levels) {
            expect(row.state.maxSkillRank, `livello ${row.level}`).toBe(row.level >= 15 ? 4 : row.level >= 7 ? 3 : 2);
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
        // Impossible Magic p. 108. Anche una scuola senza tag ha curriculum e due incantesimi di scuola.
        const inData = classFeatures.filter((d) => tags(d).includes(table.subclassTag)
            || (table.choiceLists.arcaneSchools && /curriculum.*school spells\s+initial:.*advanced:/i.test(text(d.system.description.value))));
        const line = (slug: string, id: string) => `${slug}|${id}`;
        expect(sorted(table.subclasses.map((s: any) => line(s.slug, s.id))))
            .toEqual(sorted(inData.map((d) => line(d.slug, d._id))));
        for (const sub of table.subclasses) {
            const doc = inData.find((d) => d.slug === sub.slug)!;
            expect(sub.name).toBe(doc.name);
            expect(`Pathfinder ${sub.source}`, sub.slug).toBe(doc.system.publication.title);
            expect(sub.remaster, sub.slug).toBe(doc.system.publication.remaster);
            expect(sorted(sub.keyAbilityOptions ?? []), sub.slug).toEqual(sorted(doc.system.subfeatures?.keyOptions ?? []));
            // Nei due versi: abilità delle regole, più quelle di classe se le sostituisce e il talento Sapienza concesso.
            const expected = new Set<string>(sub.trainedSkills?.replaceBase ? sys.trainedSkills.value : []);
            for (const rule of doc.system.rules ?? []) {
                const skill = /^system\.skills\.([a-z-]+)\.rank$/.exec(rule.path ?? '')?.[1];
                if (rule.key === 'ActiveEffectLike' && skill) expected.add(skill);
            }
            // Alcuni addestramenti sostitutivi sono solo nella descrizione.
            if (sub.trainedSkills?.replaceBase && /trained in Athletics, Medicine,/i.test(text(doc.system.description.value))) expected.add('medicine');
            if (sub.grants.some((g: any) => g.slug === 'bardic-lore')) expected.add('bardic-lore');
            expect(sorted(sub.trainedSkills?.fixed ?? []), sub.slug).toEqual(sorted([...expected]));
            if (key === 'bard') {
                const description = text(doc.system.description.value);
                const granted = sub.grants.find((g: any) => g.type === 'feat');
                const feat = feats.find((f) => f._id === granted.id)!;
                expect({ name: feat.name, slug: feat.slug }, sub.slug).toEqual({ name: granted.name, slug: granted.slug });
                expect(doc.system.rules.some((r: any) => r.key === 'GrantItem' && r.uuid.endsWith(`.${feat.name}`)), sub.slug).toBe(true);
                const spell = sub.grants.find((g: any) => g.type === 'repertoireSpell');
                expect(description.toLowerCase(), sub.slug).toContain(`muse spell ${spell.name.toLowerCase()}`);
                expect(spells.find((s) => s._id === spell.id)?.system.level.value, sub.slug).toBe(spell.rank);
            }
        }
    });

    it('talenti di classe legati alla sottoclasse (prerequisito «X racket» / «X muse»)', () => {
        const word = SUBCLASS[key]?.word;
        for (const sub of table.subclasses) {
            const gated = feats.filter((f) => f.system.category === 'class' && traits(f).includes(key)
                && (f.system.prerequisites?.value ?? []).some((p: any) => p.value.toLowerCase().split(' or ')
                    // «empiricism or interrogation methodology»: la parola vale per tutte le alternative
                    .map((x: string, _: number, all: string[]) => word && all.at(-1)!.endsWith(' ' + word) ? subclassPrerequisite(x, word) : x)
                    .includes(subclassPrerequisite(sub.name, word))));
            expect(sorted(sub.classFeats.map((f: any) => `${f.slug}|${f.level}`)), sub.slug)
                .toEqual(sorted(gated.map((f) => `${f.slug}|${f.system.level.value}`)));
            const doc = classFeatures.find((d) => d._id === sub.id)!;
            const suppressed = (doc.system.subfeatures?.suppressedFeatures ?? [])
                .map((uuid: string) => classFeatures.find((d) => d.name === uuid.split('.').pop())!.slug);
            expect(sub.suppresses ?? [], sub.slug).toEqual(suppressed);
        }
    });

    it('l\'elenco delle scelte di sottoclasse è quello delle sottoclassi', () => {
        const list: string[] = table.choiceLists[SUBCLASS[key]?.list ?? ''] ?? [];
        expect(sorted(list)).toEqual(sorted(table.subclasses.map((s: any) => s.slug)));
    });

    it('archetipi di classe senza tratto di classe: ammessi ed esclusi secondo il loro prerequisito', () => {
        const generic = classFeatures.filter((d) => tags(d).includes('class-archetype') && traits(d).length === 0);
        const hasRepertoire = classItems.some((item) => item.uuid.endsWith('.Spell Repertoire'));
        // Che cosa chiede ciascuno, e il motivo di esclusione che deve citarlo. Uno nuovo fa rosso.
        const needs: Record<string, { text: RegExp; reason: RegExp; met: boolean }> = {
            'wellspring-magic': { text: /spell repertoire/, reason: /repertoire/, met: hasRepertoire },
            'flexible-spell-preparation': { text: /prepares spells/, reason: /prepared/, met: sys.spellcasting > 0 && !hasRepertoire },
            'elemental-magic': { text: /arcane or primal/, reason: /arcane or primal/, met: sys.spellcasting > 0
                && (featuresUpTo(1).some(f => /spells of the (arcane|primal) tradition/i.test(text(f.system.description.value)))
                    || classFeatures.some(d => tags(d).includes(table.subclassTag) && /(?:Spell List|Tradition) (?:arcane|primal)/i.test(text(d.system.description.value)))) },
        };
        expect(sorted(generic.map((d) => d.slug))).toEqual(sorted(Object.keys(needs)));
        for (const doc of generic) expect(prerequisites(doc).join(' '), doc.slug).toMatch(needs[doc.slug].text);
        // Più quelli propri della classe che non sono una sottoclasse (Guerriero della Leggenda).
        const own = classFeatures.filter((d) => tags(d).includes('class-archetype') && traits(d).includes(key)
            && !tags(d).includes(table.subclassTag)).map((d) => d.slug);
        const admitted = [...Object.keys(needs).filter((slug) => needs[slug].met), ...own];
        expect(sorted(table.classArchetypes.map((a: any) => a.slug))).toEqual(sorted(admitted));
        expect(sorted(table.excludedClassArchetypes.map((a: any) => a.slug)))
            .toEqual(sorted(Object.keys(needs).filter((slug) => !needs[slug].met)));
        for (const excluded of table.excludedClassArchetypes) {
            expect(excluded.reason, excluded.slug).toMatch(needs[excluded.slug].reason);
        }
    });

    it('ogni riferimento ha slug e _id di uno stesso documento, col suo nome', () => {
        const wrong = references(table).filter((ref) => {
            if (ref.path === 'class') return ref.id !== cls._id;
            // Gli esclusi sono citati solo per slug.
            if (ref.path.startsWith('excludedClassArchetypes')) return false;
            const doc = everything.get(`${ref.slug}|${ref.id}`);
            return !doc || (ref.name !== undefined && ref.name !== doc.name);
        });
        expect(wrong).toEqual([]);
    });

    it('situazioni: elenco chiuso delle fonti, ognuna esistente e dal suo livello', () => {
        const sources: Record<string, string[]> = {
            barbarian: ['rage', 'rage', 'quick-tempered', 'furious-footfalls', 'brutality', 'juggernaut', 'raging-resistance',
                'mighty-rage', 'greater-juggernaut', 'indomitable-will', 'revitalizing-rage', 'devastator'],
            sorcerer: ['bloodline-spells', 'sorcerous-potency', 'spell-repertoire', 'signature-spells', 'majestic-will', 'bloodline-paragon',
                ...classFeatures.filter(d => tags(d).includes('sorcerer-bloodline')).map(d => d.slug)],
            wizard: ['arcane-bond', 'arcane-school', 'archwizards-spellcraft', 'prodigious-will'],
            ranger: ['hunt-prey', 'flurry', 'outwit', 'precision', 'vindicator', 'trackless-journey', 'ranger-weapon-expertise',
                'natural-reflexes', 'natures-edge', 'wardens-endurance', 'unimpeded-journey', 'greater-natural-reflexes', 'masterful-hunter', 'swift-prey'],
            rogue: ['sneak-attack', 'surprise-attack', 'deny-advantage', 'weapon-tricks', 'evasive-reflexes', 'rogue-resilience',
                'debilitating-strike', 'greater-rogue-reflexes', 'agile-mind', 'master-strike', 'thief', 'ruffian', 'ruffian',
                'scoundrel', 'scoundrel', 'mastermind', 'avenger', 'avenger', 'hunt-prey'],
            bard: ['courageous-anthem', 'counter-performance', 'bard-weapon-expertise', 'performers-heart', 'greater-performers-heart'],
            cleric: ['deity-cleric', 'divine-font', 'resolute-faith', 'miraculous-spell', 'fourth-doctrine-cloistered-cleric',
                'third-doctrine-warpriest', 'fifth-doctrine-warpriest', 'lesser-creed', 'major-creed'],
            fighter: ['reactive-strike', 'shield-block', 'bravery', 'bravery', 'fighter-weapon-mastery', 'battlefield-surveyor',
                'battle-hardened', 'combat-flexibility', 'armor-expertise', 'tempered-reflexes', 'improved-flexibility',
                'warrior-of-legend', 'warrior-of-legend'],
            guardian: ['guardians-armor', 'guardians-techniques', 'guardians-techniques', 'shield-block', 'taunt', 'tough-to-kill',
                'reaction-time', 'battle-hardened', 'unyielding-resolve', 'guardian-mastery'],
            swashbuckler: ['panache', 'precise-strike', 'stylish-combatant', 'confident-finisher', 'opportune-riposte', 'stylish-tricks',
                'vivacious-speed', 'weapon-expertise', 'confident-evasion', 'exemplary-finisher', 'swashbuckler-expertise', 'continuous-flair',
                'assured-evasion', 'keen-flair', 'reinforced-ego', 'eternal-confidence'],
            gunslinger: ['slingers-precision', 'gunslingers-way', 'stubborn', 'gunslinger-weapon-mastery', 'weapon-specialization', 'advanced-deed',
                'blast-dodger', 'gunslinging-legend', 'greater-deed', 'greater-weapon-specialization', 'lead-constitution', 'shootists-edge'],
            investigator: ['on-the-case', 'on-the-case', 'devise-a-stratagem', 'devise-a-stratagem', 'devise-a-stratagem', 'strategic-strike',
                'keen-recollection', 'skillful-lessons', 'investigator-expertise', 'deductive-improvisation', 'dogged-will', 'savvy-reflexes',
                'greater-dogged-will', 'master-detective'],
        };
        expect(sorted(table.situations.map((s: any) => s.source))).toEqual(sorted(sources[key]));
        const slugs = new Set([...everything.keys()].map((k) => k.split('|')[0]));
        for (const situation of table.situations) {
            expect(slugs.has(situation.source), situation.source).toBe(true);
            const feature = classFeatures.find((d) => d.slug === situation.source);
            const item = feature && classItems.find((i) => i.uuid.endsWith(`.${feature.name}`));
            // I privilegi di dottrina non sono fra quelli della classe: vale il livello del loro documento.
            expect(situation.from, situation.source).toBe(item?.level ?? feature?.system.level.value ?? 1);
        }
    });

    it('talenti di classe comuni al 20°, dichiarati nelle interpretazioni', () => {
        const note = table.interpretations.find((i: any) => i.path === 'levels[].gains.classFeatOptions');
        const common = feats.filter((f) => f.system.category === 'class' && traits(f).includes(key)
            && f.system.level.value <= 20 && f.system.traits.rarity === 'common');
        expect(note.commonOnlyAtLevel20).toBe(common.length);
    });
});

describe('concessioni e progressioni dei privilegi marziali', () => {
    const tables = Object.fromEntries(CLASSI_ATTESE.map((key) => [key, readJson(join(here, 'atteso', `${key}.json`))]));
    const feature = (slug: string): Doc => classFeatures.find((d) => d.slug === slug)!;
    const rule = (slug: string, test: (r: any) => boolean): any => feature(slug).system.rules.find(test);

    it('ogni concessione di classe viene da un GrantItem del suo privilegio, e nessuna manca', () => {
        for (const [key, table] of Object.entries<any>(tables)) {
            if (!table.classGrants) continue;
            const inData = table.levels.flatMap((row: any) => row.gains.features.flatMap((f: any) => (feature(f.slug).system.rules ?? [])
                .filter((r: any) => r.key === 'GrantItem' && /\.(?:actionspf2e|feats-srd)\.Item\./.test(r.uuid))
                .map((r: any) => `${row.level}|${f.slug}|${r.uuid.split('.Item.')[1]}`)));
            // Il privilegio del Tiratore elenca le imprese di tutte le vie: la tabella le tiene nella via che le dà
            const grants = [...table.classGrants, ...table.subclasses.flatMap((s: any) => s.grants.filter((g: any) => g.feature))];
            expect(sorted(grants.map((g: any) => `${g.level}|${g.feature}|${g.name}`)), key).toEqual(sorted(inData));
            for (const g of grants) {
                // L'azione e il talento possono avere lo stesso slug di un privilegio (Shield Block, Taunt): conta l'id.
                const doc = everything.get(`${g.slug}|${g.id}`)!;
                const kind = doc.system.actionType?.value;
                expect(g.type, `${key}: ${g.slug}`).toBe(doc.system.category !== undefined && feats.includes(doc) ? 'feat'
                    : kind === 'reaction' ? 'reaction' : kind === 'free' ? 'freeAction' : doc.system.actions?.value === 1 ? 'action' : 'activity');
            }
        }
    });

    it('Guardiano: resistenza dell\'armatura e reazioni come nelle regole e nei testi', () => {
        const resistance = rule('guardians-armor', (r) => r.key === 'Resistance');
        expect(resistance.value).toBe('1 + floor(@actor.level / 2)');
        const categories = resistance.predicate[0].or.map((x: string) => x.split(':').at(-1));
        const extra = tables.guardian.levels.find((l: any) => l.gains.features.some((f: any) => f.slug === 'reaction-time')).level;
        expect(text(feature('reaction-time').system.description.value)).toMatch(/start of each of your turns, you gain an additional reaction.*also gain this additional reaction when you roll initiative/);
        for (const { level, state } of tables.guardian.levels) {
            expect(state.guardianArmor.physical, `livello ${level}`).toBe(1 + Math.floor(level / 2));
            expect(sorted(state.guardianArmor.categories)).toEqual(sorted(categories));
            expect(state.guardianReactions, `livello ${level}`).toEqual({ initiative: level < extra ? 1 : 2, extraPerTurn: level < extra ? 0 : 1 });
        }
    });

    it('Rodomonte: Colpo Preciso, Spavalderia e Velocità come nelle regole', () => {
        expect(rule('precise-strike', (r) => r.path === 'flags.system.swashbuckler.preciseStrike').value).toBe('ceil(@actor.level/4) + 1');
        const speed = (panache: boolean) => rule('vivacious-speed', (r) => r.key === 'AdjustModifier'
            && (r.predicate[0] === 'self:effect:panache') === panache).value;
        expect([speed(true), speed(false)]).toEqual(['5*(floor((@actor.level + 5)/4))', '5*(floor((@actor.level + 5)/8))']);
        for (const { level, state } of tables.swashbuckler.levels) {
            const dice = Math.ceil(level / 4) + 1;
            expect(state.preciseStrike, `livello ${level}`).toEqual({ strike: dice, finisher: `${dice}d6` });
            expect(state.stylishCombatant, `livello ${level}`).toEqual({
                bravado: level < 9 ? 1 : 2, exploration: level >= 11,
                withPanache: level < 3 ? 5 : 5 * Math.floor((level + 5) / 4), withoutPanache: level < 3 ? 0 : 5 * Math.floor((level + 5) / 8),
            });
        }
        const tricks = text(feature('stylish-tricks').system.description.value);
        expect(tricks).toMatch(/At 3rd level, 7th level, and 15th level, you gain an additional skill increase .*only to Acrobatics or the skill from your/);
    });

    it('Rodomonte: l\'abilità e il talento di ogni stile vengono dal suo documento', () => {
        for (const style of tables.swashbuckler.subclasses) {
            const rules: any[] = classFeatures.find((d) => d._id === style.id)!.system.rules;
            const granted = rules.filter((r) => r.key === 'GrantItem' && r.uuid.includes('.feats-srd.')).map((r) => r.uuid.split('.Item.')[1]);
            expect(style.grants.map((g: any) => g.name), style.slug).toEqual(granted);
            expect(style.trainedSkills.fixed, style.slug).toHaveLength(1);
        }
    });

    it('Tiratore: gradi con armi da fuoco e balestre, Slinger\'s Precision e One Shot, One Kill come nelle regole e nei testi', () => {
        const levelOf = (slug: string) => tables.gunslinger.levels.find((l: any) => l.gains.features.some((f: any) => f.slug === slug)).level;
        const rank = (slug: string, group: string) => rule(slug, (r) => r.path === `system.proficiencies.attacks.${group}-firearms-crossbows.rank`).value;
        const mastery = levelOf('gunslinger-weapon-mastery'), legend = levelOf('gunslinging-legend');
        const crossbow = (mode?: string) => rule('slingers-precision', (r) => r.slug === 'slingers-precision-crossbow' && r.mode === mode).value;
        const firearm = rule('slingers-precision', (r) => r.slug === 'slingers-precision-firearm');
        expect([firearm.diceNumber, firearm.dieSize, rule('slingers-precision', (r) => r.property === 'dice-faces').mode]).toEqual([1, 'd4', 'upgrade']);
        const shot = text(everything.get([...everything.keys()].find((k) => k.startsWith('one-shot-one-kill|'))!)!.system.description.value);
        expect(shot).toMatch(/1d6 precision damage.* increases to 2d6 at 9th level and 3d6 at 15th level/);
        for (const { level, state } of tables.gunslinger.levels) {
            for (const group of ['simple', 'martial', 'advanced']) {
                const expected = level >= legend ? rank('gunslinging-legend', group) : level >= mastery ? rank('gunslinger-weapon-mastery', group) : group === 'advanced' ? 1 : 2;
                expect(state.firearmsAndCrossbows[group], `livello ${level} ${group}`).toBe(expected);
            }
            expect(state.firearmsAndCrossbows.criticalSpecialization, `livello ${level}`).toBe(level >= mastery);
            expect(state.slingersPrecision, `livello ${level}`).toEqual({
                firearm: level >= legend ? '1d6' : '1d4', crossbow: crossbow(level >= legend ? 'upgrade' : undefined), repeating: 0 });
            expect(state.oneShotOneKill, `livello ${level}`).toBe(level < 9 ? '1d6' : level < 15 ? '2d6' : '3d6');
        }
    });

    it('Investigatore: Strategic Strike e i numeri dell\'indagine come nelle regole e nei testi', () => {
        expect(rule('strategic-strike', (r) => r.key === 'DamageDice').diceNumber).toBe('floor((@actor.level+3)/4)');
        const levelOf = (slug: string) => tables.investigator.levels.find((l: any) => l.gains.features.some((f: any) => f.slug === slug)).level;
        expect(text(feature('investigator-expertise').system.description.value)).toMatch(/circumstance bonus .*increases to \+2/);
        expect(text(feature('keen-recollection').system.description.value)).toMatch(/is equal to your level instead of \+0/);
        for (const { level, state } of tables.investigator.levels) {
            expect(state.strategicStrike.withIntelligence, `livello ${level}`).toBe(`${Math.floor((level + 3) / 4)}d6`);
            expect(state.strategicStrike.withoutStratagem, `livello ${level}`).toBe(0);
            expect(state.investigation, `livello ${level}`).toMatchObject({
                bonus: level >= levelOf('investigator-expertise') ? 2 : 1,
                untrainedRecall: level >= levelOf('keen-recollection') ? level : 0,
                deductiveImprovisation: level >= levelOf('deductive-improvisation'),
            });
        }
    });
});

describe('Player Core 2, privilegi condizionati', () => {
    const stregone = readJson(join(here, 'atteso', 'sorcerer.json'));
    const barbaro = readJson(join(here, 'atteso', 'barbarian.json'));

    it('legge dalla description la tradizione e i nomi dei doni, conserva il rango concesso', () => {
        const journal = readJson(join(dataDir, 'journals', 'classes.json'));
        const draghi = journal.pages.find((p: any) => p.name === 'Draconic Sorcerer Bloodlines');
        for (const sub of stregone.subclasses) {
            const descrizione = classFeatures.find(f => f._id === sub.id)!.system.description.value;
            const html = descrizione + (descrizione.includes(draghi._id) ? draghi.text.content : '');
            const parole = text(html).toLowerCase();
            expect(parole, sub.slug).toContain(sub.tradition);
            for (const g of sub.grants) {
                const doc = spells.find(f => f._id === g.id)!;
                expect(doc.name, sub.slug).toBe(g.name);
                expect(traits(doc).includes('focus'), g.name).toBe(g.type === 'focusSpell');
                expect(html.toLowerCase(), sub.slug + ' ' + g.name).toContain(g.name.toLowerCase());
                if (g.type === 'repertoireSpell') {
                    const minimo = traits(doc).includes('cantrip') ? 0 : doc.system.level.value;
                    expect(g.rank, sub.slug + ' ' + g.name).toBe(sub.slug === 'bloodline-phoenix' && g.slug === 'cleanse-affliction' ? 4 : minimo);
                }
            }
        }
    });

    it('separa gli slot dai posti liberi e dai doni anche al 19°', () => {
        for (const { level, state } of stregone.levels) {
            const liberi = Array.from({ length: 10 }, (_, i) => level < 2 * i + 1 ? 0 : level === 2 * i + 1 || i === 9 ? 2 : 3);
            expect(state.repertoireBeforeBloodline, String(level)).toEqual(liberi);
            expect(state.slots, String(level)).toEqual(liberi.map((n, i) => n === 0 ? 0 : i === 9 ? 1 : n + 1));
            expect(state.signatureSpells).toBe(level < 3 ? 0 : Math.ceil(level / 2));
            expect(state.cantrips).toBe(5);
        }
    });

    it('il talento di Furia è di classe e libero da prerequisiti, i danni salgono con le due specializzazioni', () => {
        const furia = barbaro.subclasses.find((s: any) => s.slug === 'fury-instinct');
        const candidati = feats.filter(f => f.system.category === 'class' && traits(f).includes('barbarian')
            && f.system.level.value === 1 && prerequisites(f).length === 0);
        expect(sorted(furia.bonusClassFeat.options)).toEqual(sorted(candidati.map(f => f.slug)));
        const soglie = barbaro.levels.filter((r: any) => r.gains.features.some((f: any) => f.slug.includes('weapon-specialization')));
        for (const s of barbaro.subclasses) {
            expect(Object.keys(s.rage.damage).map(Number)).toEqual([1, ...soglie.map((r: any) => r.level)]);
            const testo = text(classFeatures.find(f => f._id === s.id)!.system.description.value);
            for (const valore of Object.values(s.rage.damage).slice(1)) expect(testo, s.name).toContain(String(valore));
        }
    });
});

describe('libro, scuole e magie senza slot', () => {
    const wizard = readJson(join(here, 'atteso', 'wizard.json'));
    const ranger = readJson(join(here, 'atteso', 'ranger.json'));

    it('PC 194–198, a ogni livello tiene separati libro, preparazioni, curriculum e ranghi richiamabili', () => {
        for (const { level, state, gains } of wizard.levels) {
            const rank = Math.ceil(level / 2);
            expect(state.slots).toEqual(levels.slice(0, 10).map(i => i > rank ? 0 : i === 10 ? 1 : 2 * i > level ? 2 : 3));
            expect(state.curriculumSlots).toEqual(levels.slice(0, 10).map(i => Number(i <= rank && i < 10)));
            expect([state.cantrips, state.cantripRank, state.focusPoints, state.drainRanks]).toEqual([5, rank, 1, Math.min(9, rank)]);
            expect(gains.spellbook.spells).toBe(level === 1 ? 5 : 2);
            expect(state.spellbook).toEqual({ cantrips: 10, spells: 5 + 2 * (level - 1), curriculumCantrips: 1, curriculumSpells: 1 + Math.min(rank, 9) });
        }
    });

    it('tutte le tesi e scuole, gradi del curriculum, incantesimi iniziali e avanzati', () => {
        expect(sorted(wizard.choiceLists.arcaneTheses.map((t: Doc) => t.slug)))
            .toEqual(sorted(classFeatures.filter(f => tags(f).includes('wizard-arcane-thesis')).map(f => f.slug)));
        for (const sub of wizard.subclasses) {
            const doc = (slug: string) => text(classFeatures.find(f => f.slug === slug)!.system.description.value).toLowerCase();
            const school = doc(sub.slug === 'runelord' ? 'school-of-thassilonian-rune-magic' : sub.slug);
            expect(school).toContain(sub.advancedSpell.name.toLowerCase());
            for (const g of sub.grants) expect(g.when ? doc(g.when) : school).toContain(g.name.toLowerCase());
            expect(sub.curriculum.length).toBe(school.includes('no curriculum') ? 0 : 10);
            for (const row of [sub, ...sub.branches ?? []]) {
                const source = row === sub ? school : doc(row.slug);
                // Anche i nomi in testo semplice fanno parte del curriculum (Corentyn).
                // L'offerta effettiva si confronta separatamente con questa lista.
                const list = source.match(/cantrips\s*:\s*(.*?)(?:\s+(?:initial |advanced )?school spells?|$)/)?.[1];
                const ranks = list?.split(/\s+\d(?:st|nd|rd|th)\s*:?\s*/).map(s => s === '—' ? []
                    : s.split(/,\s*/).map(n => n.trim().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-'))) ?? [];
                expect(row.curriculum, row.slug).toEqual(ranks);
            }
        }
    });

    it('PC 155–156, il grado degli incantesimi del custode è condizionale e non crea slot', () => {
        for (const { level, state } of ranger.levels) {
            expect([state.wardenRank, state.focusPoints, state.slots, state.ranks.spellAttack, state.ranks.spellDC])
                .toEqual([level < 9 ? 1 : level < 17 ? 2 : 3, 0, undefined, 0, 0]);
        }
    });
});

describe('atteso comune', () => {
    it('PF massimi: stirpe 8, Ladro, Costituzione +2, 5° livello = 58', () => {
        const common = readJson(join(here, 'atteso', 'comune.json'));
        const rogue = readJson(join(here, 'atteso', 'rogue.json'));
        const maxHP = new Function('ancestryHP', 'hpPerLevel', 'conMod', 'level', `return (${common.formulas.maxHP.formula});`) as
            (ancestry: number, perLevel: number, con: number, level: number) => number;
        expect(maxHP(8, rogue.base.hpPerLevel, 2, 5)).toBe(58);
    });
});

describe('atteso rogue: Attacco Furtivo, debilitazioni e Dedizioni', () => {
    const table = readJson(join(here, 'atteso', 'rogue.json'));

    it('Avenger: talenti di archetipo dai prerequisiti, aggiuntivi dal manuale', () => {
        const sub = table.subclasses.find((s: any) => s.slug === 'avenger')!;
        const archetype = feats.filter((f) => prerequisites(f).some((p) => p.includes('Avenger Dedication')));
        expect(sorted(sub.archetypeFeats.map((f: any) => `${f.slug}|${f.level}`)))
            .toEqual(sorted(archetype.map((f) => `${f.slug}|${f.system.level.value}`)));
        // War of Immortals .txt riga 2654: i dati non hanno questo elenco.
        expect(sub.additionalClassFeats.map((f: any) => [f.slug, f.takenAt])).toEqual([
            ['twin-takedown', 4], ['twin-parry', 6], ['twin-riposte', 12], ['second-sting', 14], ['improved-twin-riposte-fighter', 16],
        ]);
        expect(sub.forcedFeats.map((f: any) => f.slug)).toEqual(['avenger-dedication']);
    });

    it('dadi di Attacco Furtivo per livello', () => {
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
        // La tabella scrive solo i livelli in cui il grado cambia: vale l'ultima soglia raggiunta.
        const at = (changes: Record<string, number>, level: number): number => Object.entries(changes)
            .filter(([from]) => Number(from) <= level)
            .sort(([a], [b]) => Number(a) - Number(b))
            .at(-1)?.[1] ?? 0;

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

    it('Dedizioni valide per l\'Eldritch Trickster: multiclasse con talenti Basic, Expert e Master di incantesimi', () => {
        // Il testo del racket, non il tag del ChoiceSet, che lascia fuori il Necromante.
        const slugs = new Set(feats.map((f) => f.slug));
        const inData = feats.filter((f) => traits(f).includes('multiclass') && traits(f).includes('dedication')
            && ['basic', 'expert', 'master'].every((tier) => slugs.has(`${tier}-${f.slug.replace(/-dedication$/, '')}-spellcasting`)));
        expect(sorted(table.choiceLists.eldritchDedications.map((d: any) => `${d.slug}|${d.id}`)))
            .toEqual(sorted(inData.map((f) => `${f.slug}|${f._id}`)));
    });
});

/** Righe di una tabella «incantesimi al giorno»: livello, trucchetti e i ranghi (le note `*` e `†` si perdono con parseInt). */
const spellRows = (html: string, cells: number): number[][] => [...html.matchAll(/<tr.*?<\/tr>/gs)]
    .map((tr) => [...tr[0].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map((c) => text(c[1]).trim()))
    .filter((row) => row.length === cells && /^\d+$/.test(row[0]))
    .map((row) => row.map((c) => Number.parseInt(c, 10) || 0));

describe('atteso cleric: dottrine, fonte, divinità e domini', () => {
    const table = readJson(join(here, 'atteso', 'cleric.json'));
    const sys = readJson(join(dataDir, 'classes', 'cleric.json')).system;
    const items: { level: number; uuid: string }[] = Object.values(sys.items);
    const documentOf = (ref: { id: string }): Doc => classFeatures.find((d) => d._id === ref.id)!;

    it('slot e rango della fonte come nella tabella della pagina Cleric (journals/classes.json)', () => {
        const journal = readJson(join(dataDir, 'journals', 'classes.json'));
        const page: string = journal.pages.find((p: any) => p.name === 'Cleric').text.content;
        const rows = spellRows(page, 12);
        expect(rows).toHaveLength(20);
        // La nota: 4 slot di fonte al 1°, 5 al 5°, 6 al 15°, nel rango segnato con l'asterisco.
        const [, at1, at5, at15] = /The number is (\d) at 1st level, (\d) at 5th level, and (\d) at 15th level/.exec(text(page))!.map(Number);
        for (const [i, cells] of rows.entries()) {
            const { state, level } = table.levels[i];
            expect([state.cantrips, ...state.slots], `livello ${level}`).toEqual(cells.slice(1));
            expect(state.cantripRank, `livello ${level}`).toBe(Math.ceil(level / 2));
            expect(state.divineFont, `livello ${level}`).toEqual({
                slots: level >= 15 ? at15 : level >= 5 ? at5 : at1,
                rank: cells.slice(2).filter((n) => n > 0).length,
            });
        }
    });

    it('privilegi delle dottrine: quelli concessi dal documento, al loro livello', () => {
        for (const sub of table.subclasses) {
            const rules: any[] = documentOf(sub).system.rules;
            const names = rules.flatMap((r) => (r.key === 'GrantItem' ? [r.uuid] : Object.values<unknown>(r.value ?? {})))
                .filter((uuid): uuid is string => String(uuid).includes('.Item.'))
                .map((uuid) => uuid.split('.Item.')[1])
                .filter((name) => classFeatures.some((d) => d.name === name));
            expect(sorted(sub.features.map((f: any) => f.name)), sub.slug).toEqual(sorted(names));
            for (const f of sub.features) expect(f.level, f.slug).toBe(documentOf(f).system.level.value);
        }
    });

    it('gradi e tiri salvezza di ogni dottrina livello per livello', () => {
        // Il testo di Final Creed dice «unarmed defense» e le regole non alzano la difesa senza armatura: vedi interpretations.
        const declared: Record<string, number> = { 'battle-creed|unarmored|19': 3, 'battle-creed|unarmored|20': 3 };
        for (const sub of table.subclasses) {
            const suppressed = new Set(sub.suppresses ?? []);
            for (const row of table.levels) {
                const ranks: Record<string, number> = { ...table.levels[0].state.ranks, deityFavoredWeapon: 1 };
                const saves: string[] = [];
                const own = items.filter((i) => i.level <= row.level)
                    .map((i) => classFeatures.find((d) => d.name === i.uuid.split('.').pop())!)
                    .filter((d) => !suppressed.has(d.slug));
                const mine = sub.features.filter((f: any) => f.level <= row.level).map(documentOf);
                for (const feature of [...own, ...mine]) {
                    const raise = (name: string, rank: number) => { ranks[name] = Math.max(ranks[name], rank); };
                    for (const [name, value] of Object.entries<any>(feature.system.subfeatures?.proficiencies ?? {})) {
                        for (const n of name === 'spellcasting' ? ['spellAttack', 'spellDC'] : [name === 'cleric' ? 'classDC' : name]) raise(n, value.rank);
                    }
                    for (const rule of feature.system.rules ?? []) {
                        if (rule.key === 'AdjustDegreeOfSuccess') saves.push(`${rule.selector}:successToCritical`);
                        if (rule.path === 'flags.system.favoredWeaponRank') raise('deityFavoredWeapon', rule.value);
                        const defense = /^system\.proficiencies\.defenses\.([a-z]+)\.rank$/.exec(rule.path ?? '')?.[1];
                        // Le regole che aspettano Divine Defense (13°).
                        if (defense && rule.predicate.includes('feature:divine-defense') && own.some((d) => d.slug === 'divine-defense')) raise(defense, rule.value);
                    }
                }
                const where = `${sub.slug}, livello ${row.level}`;
                const got = Object.fromEntries(Object.keys(ranks)
                    .map((name) => [name, reached<number>(sub.rankOverlay[name], row.level) ?? row.state.ranks[name] ?? 0]));
                const expected = Object.fromEntries(Object.entries(ranks)
                    .map(([name, rank]) => [name, declared[`${sub.slug}|${name}|${row.level}`] ?? rank]));
                expect(got, where).toEqual(expected);
                expect(sorted(reached<string[]>(sub.saveUpgradesOverlay, row.level) ?? row.state.saveUpgrades), where).toEqual(sorted(saves));
            }
        }
    });

    it('Credo della Battaglia: slot della sua tabella, fonte al rango più alto, talenti di archetipo e aggiuntivi', () => {
        const sub = table.subclasses.find((s: any) => s.slug === 'battle-creed');
        const rows = spellRows(documentOf(sub).system.description.value, 11);
        expect(rows).toHaveLength(20);
        for (const [i, cells] of rows.entries()) {
            const { state, level } = table.levels[i];
            const slots = reached<number[]>(sub.slotsOverlay, level)!;
            expect([state.cantrips, ...slots], `livello ${level}`).toEqual([...cells.slice(1), 0]);
            const font = reached<any>(sub.divineFontOverlay, level) ?? state.divineFont;
            expect(font.rank, `livello ${level}`).toBe(slots.findLastIndex((n) => n > 0) + 1);
        }
        const archetype = feats.filter((f) => prerequisites(f).some((p) => ['Battle Harbinger Dedication', 'Tandem Onslaught', "Harbinger's Armament"].includes(p)));
        expect(sorted(sub.archetypeFeats.map((f: any) => `${f.slug}|${f.level}`)))
            .toEqual(sorted(archetype.map((f) => `${f.slug}|${f.system.level.value}`)));
        // Lost Omens Divine Mysteries: i dati non hanno questo elenco.
        expect(sub.additionalClassFeats.map((f: any) => [f.slug, f.takenAt]))
            .toEqual([['vicious-swing', 2], ['intimidating-strike', 4], ['bespell-strikes', 6]]);
        expect(sub.forcedFeats.map((f: any) => f.slug)).toEqual(['battle-harbinger-dedication']);
    });

    it('concessioni delle dottrine: quelle dei documenti, più Deadly Simplicity del credo (solo nel testo)', () => {
        for (const sub of table.subclasses) {
            const names = sub.features.flatMap((f: any) => documentOf(f).system.rules)
                .filter((r: any) => r.key === 'GrantItem' && r.uuid.includes('feats-srd')).map((r: any) => r.uuid.split('.Item.')[1]);
            const extra = sub.slug === 'battle-creed' ? ['Deadly Simplicity'] : [];
            expect(sorted(sub.grants.map((g: any) => g.name)), sub.slug).toEqual(sorted([...names, ...extra]));
            for (const g of sub.grants) {
                expect(text(documentOf(sub.features.find((f: any) => f.slug === g.feature)).system.description.value), g.slug).toContain(g.name);
            }
        }
    });

    it('divinità: abilità, arma, fonte, santificazione, domini e incantesimi come nei dati', () => {
        expect(table.choiceLists.deities).toHaveLength(20);
        for (const deity of table.choiceLists.deities) {
            const { system } = deities.find((d) => d._id === deity.id)!;
            expect({
                divineSkill: sorted(deity.divineSkill), favoredWeapon: [deity.favoredWeapon], font: sorted(deity.font),
                sanctification: deity.sanctification, domains: sorted(deity.domains), spells: deity.spells,
            }, deity.slug).toEqual({
                divineSkill: sorted(system.skill), favoredWeapon: system.weapons, font: sorted(system.font),
                sanctification: system.sanctification ?? null, domains: sorted(system.domains.primary),
                spells: Object.fromEntries(Object.entries<string>(system.spells).map(([rank, uuid]) => [
                    rank, spells.find((s) => s.name === uuid.split('.Item.')[1])!.slug,
                ])),
            });
        }
    });

    it('domini: incantesimo iniziale (1°) e avanzato (4°) come in journals/domains.json', () => {
        const pages: any[] = readJson(join(dataDir, 'journals', 'domains.json')).pages;
        for (const domain of table.choiceLists.domains) {
            const page = pages.find((p) => p.name.toLowerCase() === `${domain.domain} domain`)!;
            const names = /Domain Spell\s+(.+?)\s+Advanced Domain Spell\s+(.+?)\s+Deities/.exec(text(page.text.content))!;
            expect([domain.initial.name, domain.advanced.name], domain.domain).toEqual([names[1], names[2]]);
            for (const [ref, rank] of [[domain.initial, 1], [domain.advanced, 4]] as const) {
                const spell = spells.find((s) => s._id === ref.id)!;
                expect([spell.system.level.value, traits(spell).includes('focus')], spell.slug).toEqual([rank, true]);
            }
        }
        const used = new Set(table.choiceLists.deities.flatMap((d: any) => d.domains));
        expect([...used].filter((d) => !table.choiceLists.domains.some((x: any) => x.domain === d))).toEqual([]);
    });

    it('preparazione flessibile: due slot per rango, due trucchetti in meno', () => {
        const archetype = table.classArchetypes.find((a: any) => a.slug === 'flexible-spell-preparation');
        const description = text(documentOf(archetype).system.description.value);
        expect(archetype.slotCap).toBe(Number(/don't advance from (\d) to 3 spells/.exec(description)![1]));
        expect(archetype.slotModifier).toEqual({
            perRank: 0, cantrips: -Number(/number of cantrips you gain from your class by (\d)/.exec(description)![1]),
        });
        expect(description).toContain(`${archetype.forcedFeats[0].name} as your 2nd-level class feat`);
    });
});

describe('atteso fighter: gruppo d\'arma, flessibilità e Guerriero della Leggenda', () => {
    const table = readJson(join(here, 'atteso', 'fighter.json'));
    const items: { level: number; uuid: string }[] = Object.values(readJson(join(dataDir, 'classes', 'fighter.json')).system.items);
    const feature = (slug: string): Doc => classFeatures.find((d) => d.slug === slug && traits(d).includes('fighter'))!;
    const levelOf = (slug: string): number => items.find((i) => i.uuid.endsWith(`.${feature(slug).name}`))!.level;

    it('gradi del gruppo d\'arma scelto dalle regole dei due privilegi', () => {
        const ranksOf = (slug: string) => {
            const found = feature(slug).system.rules.filter((r: any) => r.key === 'MartialProficiency');
            const value = (suffix: string) => found.find((r: any) => r.slug.endsWith(suffix)).value;
            return { simpleMartialUnarmed: value('simple-martial'), advanced: value('advanced') };
        };
        for (const row of table.levels) {
            const slug = ['weapon-legend', 'fighter-weapon-mastery'].find((s) => levelOf(s) <= row.level);
            expect(row.state.weaponGroup, `livello ${row.level}`).toEqual(slug ? ranksOf(slug) : null);
        }
    });

    it('flessibilità: i livelli massimi sono quelli dei testi', () => {
        const first = Number(/one fighter feat of (\d+)(?:st|nd|rd|th) level or lower/.exec(text(feature('combat-flexibility').system.description.value))![1]);
        const second = Number(/second feat can be up to (\d+)th level/.exec(text(feature('improved-flexibility').system.description.value))![1]);
        for (const row of table.levels) {
            const expected = [...(row.level >= levelOf('combat-flexibility') ? [first] : []), ...(row.level >= levelOf('improved-flexibility') ? [second] : [])];
            expect(row.state.combatFlexibility, `livello ${row.level}`).toEqual(expected);
        }
    });

    it('gruppi d\'arma: sedici del Player Core, tutti presenti fra le armi dei dati', () => {
        const groups = new Set(loadFolder('equipment').filter((d: any) => d.type === 'weapon').map((d) => d.system.group));
        expect(table.choiceLists.weaponGroups).toHaveLength(16);
        expect(table.choiceLists.weaponGroups.filter((g: string) => !groups.has(g))).toEqual([]);
    }, 60_000);

    it('Guerriero della Leggenda: rinunce, concessioni e talenti di archetipo', () => {
        const archetype = table.classArchetypes.find((a: any) => a.slug === 'warrior-of-legend');
        const doc = classFeatures.find((d) => d._id === archetype.id)!;
        const description = text(doc.system.description.value);
        expect(archetype.suppresses).toEqual(doc.system.subfeatures.suppressedFeatures
            .map((uuid: string) => classFeatures.find((d) => d.name === uuid.split('.Item.')[1])!.slug));
        expect(description).toContain('You aren\'t trained in heavy armor');
        expect(archetype.rankOverlay).toEqual({ heavy: { 1: 0 } });
        expect(description).toContain('trained in both Acrobatics and Athletics');
        expect(archetype.trainedSkills.fixed).toEqual(['acrobatics', 'athletics']);
        const choice = doc.system.rules.find((r: any) => r.key === 'ChoiceSet');
        expect(sorted(archetype.choices[0].options)).toEqual(sorted(choice.choices.map((c: any) => c.value)));
        const granted = doc.system.rules.filter((r: any) => r.key === 'GrantItem').map((r: any) => r.uuid.split('.Item.')[1]);
        expect(sorted([...archetype.grants, ...archetype.forcedFeats].map((g: any) => g.name))).toEqual(sorted(granted));
        const feat = feats.filter((f) => prerequisites(f).some((p) => ['Warrior of Legend Dedication', 'Spear of Doom', "Hero-God's Bond"].includes(p)));
        expect(sorted(archetype.archetypeFeats.map((f: any) => `${f.slug}|${f.level}`)))
            .toEqual(sorted(feat.map((f) => `${f.slug}|${f.system.level.value}`)));
        // War of Immortals: i dati non hanno questo elenco.
        expect(archetype.additionalClassFeats.map((f: any) => [f.slug, f.takenAt])).toEqual([['clear-the-way', 6], ['unbalancing-sweep', 14]]);
    });
});

describe('atteso bard: incantesimi e focalizzazione', () => {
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

    it('Magnum Opus: tanti incantesimi di 10° quanti ne dice il privilegio, con uno slot', () => {
        const opus = classFeatures.find((d) => d.slug === 'magnum-opus')!;
        const word = /Add (\w+) common 10th-rank occult spells/.exec(text(opus.system.description.value))![1];
        const count = ['one', 'two', 'three', 'four'].indexOf(word) + 1;
        const items: { level: number; uuid: string }[] = Object.values(readJson(join(dataDir, 'classes', 'bard.json')).system.items);
        const level = items.find((i) => i.uuid.endsWith(`.${opus.name}`))!.level;
        expect(table.levels[level - 1].gains.repertoire).toEqual({ rank: 10, count });
        expect(table.levels[level - 1].gains.choices.find((c: any) => c.what === '10th-rank spells').count).toBe(count);
        for (const row of table.levels.filter((l: any) => l.level >= level)) {
            expect([row.state.repertoireBeforeMuse[9], row.state.slots[9]], `livello ${row.level}`).toEqual([count, 1]);
        }
    });

    it('scambio nel repertorio a ogni livello, dal 2°, in cui si imparano incantesimi', () => {
        for (const row of table.levels) {
            const swaps = row.gains.choices.filter((c: any) => c.what.startsWith('swap ') && c.optional === true);
            expect(swaps.length, `livello ${row.level}`).toBe(row.level > 1 && row.gains.repertoire ? 1 : 0);
        }
    });

    it('incantesimi di focalizzazione di classe: quelli che Composition Spells dice di imparare', () => {
        const feature = classFeatures.find((d) => d.slug === 'composition-spells')!;
        expect(sorted(table.base.focus.classSpells.map((s: any) => `${s.name}|${s.kind.endsWith('cantrip') ? 'cantrip' : 'spell'}`)))
            .toEqual(sorted(learned(feature.system.description.value).map((s) => `${s.name}|${s.kind}`)));
    });

    it('ogni talento da bardo che insegna un incantesimo di focalizzazione o un trucchetto di composizione è in elenco', () => {
        const teaching = feats.filter((f) => f.system.category === 'class' && traits(f).includes('bard')
            && /you learn the [^.]*?(composition|focus) (spell|cantrip)/i.test(text(f.system.description.value)));
        const lists = [...table.choiceLists.focusSpellFeats, ...table.choiceLists.compositionCantripFeats];
        expect(sorted(lists.map((e: any) => e.feat))).toEqual(sorted(teaching.map((f) => f.slug)));
        for (const entry of lists) {
            const spell = spells.find((s) => s.slug === entry.spell)!;
            const isCantrip = traits(spell).includes('cantrip');
            const expected = table.choiceLists.focusSpellFeats.includes(entry) ? false : true;
            expect(isCantrip, entry.spell).toBe(expected);
            const feat = feats.find((f) => f._id === entry.featId)!;
            expect(feat.system.level.value, entry.feat).toBe(entry.level);
            expect(learned(feat.system.description.value).map((s) => s.name.toLowerCase()), entry.feat)
                .toEqual([spell.name.toLowerCase()]);
        }
    });

    it('Riserva di Focalizzazione: incantesimi di focalizzazione noti a ogni livello, massimo 3', () => {
        const classFocus = table.base.focus.classSpells
            .filter((s: any) => !traits(spells.find((d) => d._id === s.id)!).includes('cantrip')).length;
        // Nessun privilegio di classe successivo insegna incantesimi di focalizzazione: la colonna base resta ferma.
        for (const row of table.levels) expect(row.state.focusPoints, `livello ${row.level}`).toBe(classFocus);
        for (const muse of table.subclasses) {
            const extra = muse.grants.filter((g: any) => g.type === 'focusSpell').length;
            expect(muse.focusPointsAtFirstLevel, muse.slug).toBe(Math.min(3, classFocus + extra));
        }
    });
});
