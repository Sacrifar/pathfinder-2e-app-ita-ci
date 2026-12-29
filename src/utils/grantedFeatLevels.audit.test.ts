/**
 * Audit generico: livello dei talenti concessi (grantedBy) da un'altra fonte.
 *
 * Per ogni meccanismo che aggiunge voci a character.feats[] con una fonte (le funzioni ensure* chiamate dal ricalcolo
 * e il percorso applyFeatSelection → applyGrantedFeats) il test costruisce un personaggio con la sorgente presa al
 * livello N e verifica, dopo recalculateCharacter:
 *  (a) la voce concessa ha il livello in cui la regola la concede (mai 1 fisso se N > 1), sia a livello N sia a 20;
 *  (b) a livello N-1 la voce concessa NON e' attiva (non c'e', o ha un livello maggiore del personaggio, e non entra in
 *      getActiveRules); a livello N si';
 *  (c) cambiando il livello della sorgente la voce concessa si riconcilia (livello nuovo, nessun doppione); lo stesso con
 *      una voce vecchia salvata a livello 1 (salvataggi precedenti B599).
 * La tabella dei casi e' dichiarata in CASES; in fondo, UNCOVERED elenca le funzioni ensure* che NON sono coperte e perche'
 * (un ensure* nuovo, non classificato, rende rosso l'ultimo test: va aggiunto a CASES o a UNCOVERED con il motivo).
 * Un caso con KNOWN_BUG e' un difetto reale gia' individuato: il controllo relativo e' `it.fails`, cosi' resta verde finche'
 * il difetto c'e' e diventa rosso (da togliere dal marcatore) quando viene corretto.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { backgrounds } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getFeatById, getHeritages } from '../data/pf2e-loader';
import { pickHeritageFeat } from './featActions';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../data/classSpecializations';
import { getGrantedFeatsForSpecialization } from '../data/classGrantedFeats';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getActiveRules } from './activeRules';
import { applyFeatSelection } from './featSelection';
import { applyClassSpecializationSelection } from './characterSelections';
import { getClassFeatureByName } from '../data/classFeatures';
import { parseGrantedItems } from './featChoiceParsing';
import { getMysteryById } from './oracleMystery';
import { getClassArchetypeDedications } from './classArchetypeDedication';
import { IKON } from './exemplarImmanence';
import { setImbue } from './exemplarSpark';

beforeAll(async () => { await loadContentTranslations(); });

// ---------- Costruzione ----------

const cls = (name: string) => getClassIdByName(name)!;
const char = (className: string, level: number, patch: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: cls(className), level, ...patch }) as Character;
const entry = (featId: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'class', ...extra });
/** Stesso talento per slug o Foundry _id. */
const isFeat = (f: CharacterFeat, slug: string) => f.featId === slug || getFeatById(f.featId)?.id === slug;

interface Grant {
    /** slug del talento concesso */
    slug: string;
    /** livello a cui la voce concessa deve essere salvata, dato il livello in cui arriva la sorgente */
    level: (src: number) => number;
}
interface Case {
    /** meccanismo coperto (nome della funzione: ensureX, syncX, applyGrantedFeats...): serve alla verifica di copertura in fondo */
    mechanism: string;
    name: string;
    /** livelli in cui la sorgente puo' arrivare (livello del privilegio o slot del talento) */
    sources: number[];
    build: (src: number, level: number) => Character;
    grants: Grant[];
    /** true se versioni precedenti del codice salvavano la voce concessa a livello 1 (B599): si prova la riconciliazione di quei salvataggi */
    staleSaves?: boolean;
    /** true se la sorgente non puo' cambiare livello dopo che la voce concessa e' stata creata (privilegio di classe, o talento preso con applyFeatSelection che sostituisce le voci concesse) */
    fixedSource?: boolean;
    /**
     * difetti reali gia' individuati (it.fails); il testo spiega lo scenario. cOld = salvataggi vecchi a livello 1,
     * cMoved = la sorgente cambia livello. Il titolo del test riporta il marcatore da togliere quando il difetto e' corretto.
     */
    knownBug?: { a?: string; b?: string; cOld?: string; cMoved?: string };
}

const same = (src: number) => src;
const fixed = (n: number) => () => n;

// ---------- Sorgenti ----------

const HUMAN_FIGHTER = (level: number, patch: Partial<Character> = {}) => char('Fighter', level, patch);

// Esemplare: Leap the Falls con la scintilla nell'ikon impresso
const exemplarLeap = (src: number, level: number): Character => {
    const c = char('Exemplar', level, {
        feats: [entry('leap-the-falls', src)],
        exemplarIkons: { selectedIkons: [IKON.scar, IKON.sandals, IKON.blade], activeIkon: IKON.scar },
    });
    return setImbue(c, 'leap-the-falls', IKON.scar);
};

// Combattente: Combat Flexibility (slot 9 / 15 / Ultimate Flexibility 20), un talento temporaneo per slot
const FLEX_POOL = ['sudden-charge', 'vicious-swing', 'double-slice'];
const flexibility = (src: number, level: number): Character => {
    const position = src === 9 ? 0 : src === 15 ? 1 : 2;
    return HUMAN_FIGHTER(level, {
        feats: src === 20 ? [entry('ultimate-flexibility', 20)] : [],
        fighterFlexibility: {
            temporaryFeats: FLEX_POOL.slice(0, position + 1).map(featId => ({ featId, level: 1, sourceDate: '2026-01-01T00:00:00.000Z' })),
            lastUpdateDate: '2026-01-01T00:00:00.000Z',
        },
    });
};

// Cineticista: un "junction" delle competenze di Expand the Portal concede un talento di abilita' al livello del junction
const kineticistGate = () => getSpecializationsForClass(cls('Kineticist'))[0].options.find(o => getKineticistElementFromGateId(o.id) === 'air')!.id;
const kineticistJunction = (src: number, level: number): Character => char('Kineticist', level, {
    classSpecializationId: kineticistGate(),
    kineticistJunctions: { [src]: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'] } },
});

// Dedizioni delle classi archetipo: stessi campi del test classArchetypeDedication.test.ts
const archetypeFields = (featureName: string): Partial<Character> => {
    switch (featureName) {
        case 'Avenger': return { classSpecializationId: 'racket_avenger', deityId: 'deity-sarenrae' };
        case 'Battle Creed': return { classSpecializationId: 'doctrine_battle_creed' };
        case 'Bloodrager': return { classSpecializationId: 'instinct_bloodrager' };
        case 'Seneschal': return { classSpecializationId: 'seneschal' };
        case 'Palatine Detective': return { classSpecializationId: 'method_esoterica' };
        case 'Vindicator': return { classSpecializationId: 'edge_vindication' };
        case 'Way of the Spellshot': return { classSpecializationId: 'way_spellshot' };
        case 'Light Mortar Innovation': return { classSpecializationId: getClassArchetypeDedications().find(e => e.featureName === featureName)!.featureId };
        case 'Warrior of Legend': return { fighterWarriorOfLegend: 'slashing' } as Partial<Character>;
        default: return {};
    }
};
const archetypeCases = (): Case[] => getClassArchetypeDedications().filter(e => e.selectable).map(e => ({
    mechanism: 'ensureClassArchetypeDedication',
    name: `dedica di classe archetipo ${e.featureName} (${e.className})`,
    sources: [e.grantedAtLevel],
    build: (_src: number, level: number) => ({ ...createEmptyCharacter(), classId: e.classId, level, ...archetypeFields(e.featureName) }) as Character,
    grants: [{ slug: e.dedicationId, level: fixed(e.grantedAtLevel) }],
}));

// Talento sorgente con un ChoiceSet e un unico talento concesso, preso a un livello (applyFeatSelection)
const takeFeat = (character: Character, name: string, level: number): Character => {
    const f = getFeats().find(x => x.name === name)!;
    return applyFeatSelection(character, { feat: f, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(f) }, 0)!;
};

// Martial Disciple: Acrobatics → Cat Fall (il loader mappa ogni abilita' al suo talento)
const backgroundWithSkillGrant = backgrounds.find(b => b.name === 'Martial Disciple')!;
const bgSkill = 'acrobatics';
const bgFeat = 'cat-fall';

const shamanId = () => getSpecializationsForClass(cls('Animist')).flatMap(s => s.options).find(o => o.name === 'Shaman')!.id;

const oracleMystery = 'mystery_ancestors';
const oracleFeatSlug = () => getMysteryById(oracleMystery)?.oracleFeat ?? '';
const specGrants = (className: string, spec: string) => getGrantedFeatsForSpecialization(cls(className), spec).filter(g => g.grantedAtLevel <= 1);

// Cavaliere Infernale dell'Ordine della Catena: la Dedizione al 2° più il talento che concede il beneficio
const hellknight = (level: number, granter: CharacterFeat): Character => char('Fighter', level, {
    feats: [entry('hellknight-dedication', 2, { choices: ['chain'], choiceMap: { hellknightOrder: 'chain' } }), granter],
});

const CASES: Case[] = [
    { mechanism: 'ensureEpithetSpark', name: 'Esemplare: epiteto di dominio → Energized Spark', sources: [7],
        build: (_, level) => char('Exemplar', level, { exemplarEpithets: { dominion: 'restless-as-the-tide', energizedChoice: 'water' } }),
        grants: [{ slug: 'energized-spark', level: fixed(7) }], fixedSource: true },
    // ----- Privilegi di classe a livello 1 (livello salvato = 1, a qualunque livello del personaggio) -----
    { mechanism: 'ensureBackgroundSkillFeat', name: `background con talento per l'abilita' scelta (${bgSkill} → ${bgFeat})`, sources: [1],
      build: (_s, level) => ({ ...createEmptyCharacter(), level, backgroundId: backgroundWithSkillGrant!.id, backgroundSkillChoice: bgSkill }) as Character,
      grants: [{ slug: bgFeat, level: fixed(1) }] },
    { mechanism: 'ensureOracleMysteryFeat', name: 'Oracolo: talento di maledizione del mistero', sources: [1],
      build: (_s, level) => char('Oracle', level, { classSpecializationId: oracleMystery }),
      grants: [{ slug: oracleFeatSlug(), level: fixed(1) }] },
    { mechanism: 'ensureFuryBonusFeat', name: 'Barbaro Istinto della Furia: talento bonus di 1° livello', sources: [1],
      build: (_s, level) => char('Barbarian', level, { classSpecializationId: 'instinct_fury', barbarianInstinctChoice: { furyFeat: 'sudden-charge' } } as Partial<Character>),
      grants: [{ slug: 'sudden-charge', level: fixed(1) }] },
    { mechanism: 'ensureImprovedFamiliarFeat', name: 'Mago, tesi Improved Familiar Attunement: Familiar', sources: [1],
      build: (_s, level) => char('Wizard', level, { wizardArcaneThesis: 'improved-familiar-attunement' } as Partial<Character>),
      grants: [{ slug: 'familiar', level: fixed(1) }] },
    { mechanism: 'ensureEldritchTricksterDedication', name: 'Ladro, racket Eldritch Trickster: Dedica del Mago', sources: [1],
      build: (_s, level) => char('Rogue', level, { classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'wizard' } as Partial<Character>),
      grants: [{ slug: 'wizard-dedication', level: fixed(1) }] },
    { mechanism: 'ensureSpecializationGrantedFeats', name: 'Investigatore, metodo Esoterica: talenti concessi di 1° livello', sources: [1],
      build: (_s, level) => char('Investigator', level, { classSpecializationId: 'method_esoterica' }),
      grants: specGrants('Investigator', 'method_esoterica').map(g => ({ slug: getFeatById(g.featId)?.id ?? g.featId, level: fixed(1) })) },
    { mechanism: 'ensureCloisteredDomainInitiate', name: 'Chierico Cloistered: Domain Initiate', sources: [1],
      build: (_s, level) => char('Cleric', level),
      grants: [{ slug: 'domain-initiate', level: fixed(1) }] },
    { mechanism: 'ensureWarpriestFeats', name: 'Chierico Warpriest: Shield Block', sources: [1],
      build: (_s, level) => char('Cleric', level, { classSpecializationId: 'doctrine_warpriest' }),
      grants: [{ slug: 'shield-block', level: fixed(1) }] },
    { mechanism: 'ensureExemplarShieldBlock', name: 'Esemplare: Shield Block', sources: [1],
      build: (_s, level) => char('Exemplar', level),
      grants: [{ slug: 'shield-block', level: fixed(1) }] },
    { mechanism: 'ensureCommanderShieldBlock', name: 'Comandante: Shield Block', sources: [1],
      build: (_s, level) => char('Commander', level),
      grants: [{ slug: 'shield-block', level: fixed(1) }] },
    { mechanism: 'ensureDruidGrants', name: 'Druido: Shield Block', sources: [1],
      build: (_s, level) => char('Druid', level, { classSpecializationId: 'order_leaf' }),
      grants: [{ slug: 'shield-block', level: fixed(1) }] },
    { mechanism: 'ensureRunesmithGrantedFeats', name: 'Runesmith: Shield Block (1°)', sources: [1],
      build: (_s, level) => char('Runesmith', level),
      grants: [{ slug: 'shield-block', level: fixed(1) }] },

    { mechanism: 'ensureClassFeatureFeats', name: 'Campione: Shield Block', sources: [1],
      build: (_s, level) => char('Champion', level),
      grants: [{ slug: 'shield-block', level: fixed(1) }] },

    // ----- Privilegi di classe a un livello fisso > 1 -----
    { mechanism: 'ensureClassFeatureFeats', name: 'Custode: Tough To Kill (3°) → Diehard', sources: [3],
      build: (_s, level) => char('Guardian', level),
      grants: [{ slug: 'diehard', level: fixed(3) }] },
    { mechanism: 'ensureClassFeatureFeats', name: 'Animista Shaman: Enhanced Familiar (2°)', sources: [2],
      build: (_s, level) => char('Animist', level, { classSpecializationId: shamanId() }),
      grants: [{ slug: 'enhanced-familiar', level: fixed(2) }] },
    { mechanism: 'ensureClassFeatureFeats', name: 'Animista Shaman: Incredible Familiar (9°)', sources: [9],
      build: (_s, level) => char('Animist', level, { classSpecializationId: shamanId() }),
      grants: [{ slug: 'incredible-familiar-animist', level: fixed(9) }] },
    { mechanism: 'ensureRunesmithGrantedFeats', name: 'Runesmith: Runic Crafter (2°) → Magical Crafting', sources: [2],
      build: (_s, level) => char('Runesmith', level),
      grants: [{ slug: 'magical-crafting', level: fixed(2) }] },
    { mechanism: 'ensureWarpriestFeats', name: 'Chierico Credo di Battaglia: Reactive Strike dal 9°', sources: [9],
      build: (_s, level) => char('Cleric', level, { classSpecializationId: 'doctrine_battle_creed' }),
      grants: [{ slug: 'reactive-strike', level: fixed(9) }] },
    { mechanism: 'syncTemporaryFeats', name: 'Combattente: Combat Flexibility, slot 1 (9°)', sources: [9],
      build: flexibility, grants: [{ slug: FLEX_POOL[0], level: fixed(9) }] },
    { mechanism: 'syncTemporaryFeats', name: 'Combattente: Improved Flexibility, slot 2 (15°)', sources: [15],
      build: flexibility, grants: [{ slug: FLEX_POOL[1], level: fixed(15) }] },
    { mechanism: 'syncTemporaryFeats', name: 'Combattente: Ultimate Flexibility, slot 3 (20°)', sources: [20],
      build: flexibility, grants: [{ slug: FLEX_POOL[2], level: fixed(20) }] },
    { mechanism: 'ensureThaumaturgeShieldBlock', name: 'Taumaturgo: Shield Block dall\'implemento Scudo (1° / 5° / 15°)', sources: [1, 5, 15],
      build: (src, level) => char('Thaumaturge', level, { thaumaturgeImplements: { implements: src === 1 ? ['shield'] : src === 5 ? ['amulet', 'shield'] : ['amulet', 'tome', 'shield'] } } as Partial<Character>),
      grants: [{ slug: 'shield-block', level: same }], staleSaves: true },
    { mechanism: 'migrateFeatPlanChoices', name: 'Cineticista: talento di abilita\' del junction (livello del junction)', sources: [5, 9, 13],
      // fixedSource: i junction stanno a livelli fissi (5/9/13); cambiare la scelta di un livello passa da setThreshold, che sostituisce le voci di quel livello
      build: kineticistJunction, grants: [{ slug: 'experienced-smuggler', level: same }], fixedSource: true },

    // ----- Talenti concessi da un talento preso in uno slot (livello della sorgente) -----
    { mechanism: 'ensureExemplarLeapFeats', name: 'Esemplare: Leap the Falls → Powerful Leap e Quick Jump', sources: [2, 4, 6],
      build: exemplarLeap,
      grants: [{ slug: 'powerful-leap', level: same }, { slug: 'quick-jump', level: same }], staleSaves: true },
    { mechanism: 'ensureDruidGrants', name: 'Druido: Order Explorer → talento dell\'ordine scelto', sources: [2, 4, 6],
      build: (src, level) => char('Druid', level, { classSpecializationId: 'order_leaf', feats: [entry('order-explorer', src, { choiceMap: { order: 'storm-order' } })] }),
      grants: [{ slug: 'storm-born', level: same }], staleSaves: true },
    { mechanism: 'ensureCommanderShieldBlock', name: 'Comandante: Deceptive Tactics → Lengthy Diversion', sources: [4, 6],
      build: (src, level) => char('Commander', level, { feats: [entry('deceptive-tactics', src)] }),
      grants: [{ slug: 'lengthy-diversion', level: same }], staleSaves: true },
    { mechanism: 'ensureCommanderShieldBlock', name: 'Comandante: Officer\'s Medical Training → Battle Medicine', sources: [2, 4],
      build: (src, level) => char('Commander', level, { feats: [entry('officer\'s-medical-training', src)] }),
      grants: [{ slug: 'battle-medicine', level: same }], staleSaves: true },
    { mechanism: 'ensureRogueGrantedFeats', name: 'Ladro: Predictive Purchase → Prescient Planner e Prescient Consumable', sources: [8, 10],
      build: (src, level) => char('Rogue', level, { feats: [entry('predictive-purchase-rogue', src)] }),
      grants: [{ slug: 'prescient-planner', level: same }, { slug: 'prescient-consumable', level: same }], staleSaves: true },
    // Peerless Inventor (skill feat) concesso dall'innovazione al 20° da applyClassSpecializationSelection: livello fisso 20, mai 1
    { mechanism: 'applyClassSpecializationSelection', name: 'Inventore: Peerless Inventor (20°) dall\'innovazione', sources: [20],
      build: (_s, level) => recalculateCharacter({ ...applyClassSpecializationSelection(char('Inventor', MAX), getClassFeatureByName('Weapon Innovation')!.id), level }),
      grants: [{ slug: 'inventor', level: fixed(20) }], fixedSource: true },
    { mechanism: 'applyGrantedFeats', name: 'Eagle Knight Dedication → Additional Lore (Politics)', sources: [2, 4],
      build: (src, level) => recalculateCharacter({ ...takeFeat(char('Fighter', Math.max(level, src)), 'Eagle Knight Dedication', src), level }),
      grants: [{ slug: 'additional-lore', level: same }], fixedSource: true },
    { mechanism: 'pickHeritageFeat', name: 'Elfo Antico → Inventor Dedication → Inventor', sources: [1],
      build: (_src, level) => {
          const heritageId = getHeritages().find(h => h.name === 'Ancient Elf')!.id;
          const feat = getFeatById('inventor-dedication')!;
          return pickHeritageFeat(char('Fighter', level, { heritageId }), feat.id, { feat, grantedItems: parseGrantedItems(feat) })!;
      },
      grants: [{ slug: 'inventor-dedication', level: fixed(1) }, { slug: 'inventor', level: fixed(1) }], fixedSource: true },
    // ----- Cavaliere Infernale: il beneficio dell'ordine arriva al livello del talento che lo concede -----
    { mechanism: 'ensureHellknightOrderFeats', name: 'Order Training: beneficio minore del proprio ordine', sources: [8, 10],
      build: (src, level) => hellknight(level, entry('order-training', src)),
      grants: [{ slug: 'shackles-of-law', level: same }] },
    { mechanism: 'ensureHellknightOrderFeats', name: 'Advanced Order Training: beneficio maggiore del proprio ordine', sources: [12, 14],
      build: (src, level) => hellknight(level, entry('advanced-order-training', src)),
      grants: [{ slug: 'sturdy-bindings', level: same }] },
    { mechanism: 'ensureHellknightOrderFeats', name: 'Order Cross-Training: beneficio minore di un altro ordine', sources: [12, 16],
      build: (src, level) => hellknight(level, entry('order-cross-training', src, { choices: ['nail'], choiceMap: { hellknightCrossOrder: 'nail' } })),
      grants: [{ slug: 'trailblazing-stride', level: same }] },
    // ----- Talenti che concedono Iniziato al Dominio con un dominio ristretto: la voce segue il livello del talento -----
    { mechanism: 'ensureDomainInitiateGrants', name: 'Diabolic Usurpation: Iniziato al Dominio', sources: [4, 8],
      build: (src, level) => recalculateCharacter({ ...takeFeat(takeFeat(char('Fighter', Math.max(level, src)),
          'Infernal Pactbreaker Dedication', 2), 'Diabolic Usurpation', src), level }),
      grants: [{ slug: 'domain-initiate', level: same }] },
    ...archetypeCases(),
];

// ---------- Verifica ----------

const granted = (c: Character, slug: string) => (c.feats ?? []).filter(f => !!f.grantedBy && isFeat(f, slug));
const featRulesActive = (c: Character, slug: string) => {
    const name = getFeatById(slug)?.name;
    return !!name && getActiveRules(c).some(r => r.source.kind === 'feat' && r.source.name === name);
};
const recalc = (c: Character) => recalculateCharacter(c);
const MAX = 20;
/** Salvataggio vecchio: le voci concesse gia' esistenti, tutte a livello 1 */
const stale = (c: Character, slugs: string[]): CharacterFeat[] => (c.feats ?? []).filter(f => !!f.grantedBy && slugs.some(s => isFeat(f, s))).map(f => ({ ...f, level: 1 }));

const run = (kind: 'a' | 'b' | 'cOld' | 'cMoved', c: Case) => (title: string, fn: () => void) =>
    (c.knownBug?.[kind] && !process.env.GRANTED_AUDIT_SHOW_BUGS)
        ? it.fails(`[bug noto: togli knownBug.${kind} in CASES] ${title}`, fn)
        : it(title, fn);

describe('Livello dei talenti concessi: tutti i meccanismi con grantedBy', () => {
    for (const c of CASES) {
        describe(`${c.mechanism}: ${c.name}`, () => {
            // un caso senza voci attese (es. specGrants vuoto per un dato cambiato) passerebbe a vuoto
            it('il caso dichiara almeno una voce concessa attesa e almeno un livello della sorgente', () => {
                expect(c.grants.length, 'grants vuoto: i controlli (a)/(b)/(c) non verificherebbero nulla').toBeGreaterThan(0);
                expect(c.sources.length).toBeGreaterThan(0);
            });
            for (const src of c.sources) {
                const tag = `sorgente al ${src}°`;

                run('a', c)(`(a) ${tag}: la voce concessa ha il livello della regola, sia a livello ${src} sia a ${MAX}`, () => {
                    for (const level of [src, MAX]) {
                        const out = recalc(c.build(src, level));
                        for (const g of c.grants) {
                            const found = granted(out, g.slug);
                            expect(found.map(f => f.level), `${g.slug} a livello ${level}`).toEqual([g.level(src)]);
                        }
                    }
                });

                run('b', c)(`(b) ${tag}: a ${src - 1} la voce concessa non e' attiva, a ${src} si'`, () => {
                    for (const g of c.grants) {
                        const at = recalc(c.build(src, src));
                        const activeAt = granted(at, g.slug).filter(f => f.level <= at.level);
                        expect(activeAt.length, `${g.slug} deve essere attivo a livello ${src}`).toBe(1);
                        if (getFeatById(g.slug)?.rules?.length) expect(featRulesActive(at, g.slug), `${g.slug}: regole attive a ${src}`).toBe(true);
                        if (src > 1) {
                            const below = recalc(c.build(src, src - 1));
                            const activeBelow = granted(below, g.slug).filter(f => f.level <= below.level);
                            expect(activeBelow.map(f => f.level), `${g.slug} non deve essere attivo a livello ${src - 1}`).toEqual([]);
                            expect(featRulesActive(below, g.slug), `${g.slug}: nessuna regola attiva a ${src - 1}`).toBe(false);
                        }
                    }
                });

                if (c.staleSaves) {
                    run('cOld', c)(`(c) ${tag}: voci vecchie salvate a livello 1 si riconciliano, senza doppioni`, () => {
                        const base = c.build(src, MAX);
                        const slugs = c.grants.map(g => g.slug);
                        const first = recalc(base);
                        const old = recalc({ ...base, feats: [...base.feats.filter(f => !f.grantedBy || !slugs.some(s => isFeat(f, s))), ...stale(first, slugs)] });
                        for (const g of c.grants) expect(granted(old, g.slug).map(f => f.level), g.slug).toEqual([g.level(src)]);
                        const again = recalc(old);
                        for (const g of c.grants) expect(granted(again, g.slug), g.slug).toHaveLength(1);
                    });
                }
            }

            if (c.sources.length > 1 && !c.fixedSource) {
                run('cMoved', c)('(c) la sorgente cambia livello: le voci gia\' concesse si riconciliano, senza doppioni', () => {
                    for (const from of c.sources) for (const to of c.sources) {
                        if (from === to) continue;
                        const slugs = c.grants.map(g => g.slug);
                        const before = recalc(c.build(from, MAX));
                        const target = c.build(to, MAX);
                        const moved = recalc({ ...target, feats: [...target.feats.filter(f => !f.grantedBy || !slugs.some(s => isFeat(f, s))), ...granted(before, slugs[0]), ...slugs.slice(1).flatMap(s => granted(before, s))] });
                        for (const g of c.grants) {
                            expect(granted(moved, g.slug).map(f => f.level), `${g.slug}: dal ${from}° al ${to}°`).toEqual([g.level(to)]);
                        }
                        const down = recalc({ ...moved, level: to - 1 });
                        for (const g of c.grants) {
                            expect(granted(down, g.slug).filter(f => f.level <= down.level), `${g.slug} sotto il ${to}°`).toEqual([]);
                        }
                    }
                });
            }
        });
    }
});

// ---------- Percorso generico dei talenti del dataset: un talento che ne concede altri ----------

/** Soglia minima di voci concesse che lo sweep deve aver verificato (misurate: 212 su 94 talenti sorgente; vedi il log dello sweep). */
const MIN_VERIFIED_CHILDREN = 100;

describe('Talenti del dataset che concedono altri talenti (applyFeatSelection)', () => {
    const parents = getFeats().filter(f => f.category !== 'ancestry' && parseGrantedItems(f).some(g => g.type === 'feat' && g.predicate === undefined && !/^\{|\{item\|/.test(g.uuid)));
    it('il dataset ha talenti con concessione fissa di talenti', () => {
        expect(parents.length).toBeGreaterThan(5);
    });
    it('ogni voce concessa ha il livello della voce sorgente (non 1 fisso) e non e\' attiva sotto quel livello', () => {
        const wrong: string[] = [];
        let verified = 0;
        for (const f of parents) {
            // grantedBy tiene lo slug, ma un percorso che salvasse il Foundry _id non deve sfuggire al confronto
            const aliases = [f.id, f.rawId].filter((x): x is string => !!x);
            for (const level of [Math.max(f.level, 1), Math.min(Math.max(f.level, 1) + 4, MAX)]) {
                const result = applyFeatSelection(char('Fighter', MAX), { feat: f, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(f) }, 0);
                if (!result) { wrong.push(`${f.name} preso al ${level}°: applyFeatSelection ha restituito null (la prova non e' stata eseguita)`); continue; }
                const children = result.feats.filter(x => x.source === 'bonus' && !!x.grantedBy && aliases.includes(x.grantedBy));
                for (const child of children) {
                    verified++;
                    if (child.level !== level) wrong.push(`${f.name} preso al ${level}° → ${child.featId} salvato al ${child.level}°`);
                    // sotto il livello della sorgente la voce concessa non e' attiva (livello > livello del personaggio)
                    if (level > 1 && child.level <= level - 1) wrong.push(`${f.name} preso al ${level}° → ${child.featId} (livello ${child.level}) sarebbe attivo a livello ${level - 1}`);
                }
            }
        }
        console.info(`[grantedFeatLevels] talenti sorgente del dataset: ${parents.length}; voci concesse verificate: ${verified}`);
        expect(verified, 'lo sweep non ha verificato abbastanza voci concesse: i filtri non riconoscono piu\' i figli').toBeGreaterThan(MIN_VERIFIED_CHILDREN);
        expect(wrong).toEqual([]);
    });
});

// ---------- Copertura: ogni ensure* che puo' concedere talenti e' coperto o spiegato ----------

/** Funzioni ensure* / sync* di src/utils che toccano character.feats ma NON sono coperte dalla tabella, col motivo. */
const UNCOVERED: Record<string, string> = {
    ensureOriginGrantedFeats: 'talenti di retaggio/background concessi dal personaggio stesso (livello 1 per costruzione, nessuna sorgente che cambia livello); coperti da originGrants.test.ts',
    ensureBackgroundItemFeats: 'i talenti che il background dà direttamente (livello 1 per costruzione, voce senza grantedBy, nessuna sorgente che cambia livello); coperti da backgroundRepeatableFeats.test.ts',
    syncGrantedItems: 'concede oggetti d\'inventario (grantedItems.ts), non talenti; il livello degli oggetti e\' coperto da grantedItems*.test.ts',
    ensureSecondaryClassGrantedFeats: 'Classe Doppia: esegue sulla vista della seconda classe gli stessi meccanismi della prima, gia\' in tabella (ensureCloisteredDomainInitiate, ensureWarpriestFeats, la tabella di ensureSpecializationGrantedFeats), con i loro livelli; la voce prende solo il prefisso second-class:. Coperto da secondaryClassGrantedFeats.test.ts',
};
/** Rami coperti solo in parte (l'ensure* e' nella tabella, ma questo ramo no): stampati insieme a UNCOVERED. */
const PARTIAL: Record<string, string> = {
    ensureWarpriestFeats: 'Deadly Simplicity (Warpriest, Credo di Battaglia, Vindicator) richiede una divinita\' con arma favorita semplice/piccola: livello fisso 1, non provato qui',
    ensureClassArchetypeDedication: 'solo la Dedica concessa; i talenti figli concessi senza scelta (Seneschal: Witch\'s Charge, livello della Dedica) non sono provati qui',
    syncTemporaryFeats: 'solo i tre slot con un talento di combattente di livello basso',
};
/** apply* che la scansione vede (grantedBy + feats nel corpo) ma che non concedono talenti con un livello proprio: motivo. */
const APPLY_OTHER: Record<string, string> = {
    ensureWarriorOfLegendFeat: 'Diehard concesso a livello 1 fisso dalla Dedizione Warrior of Legend; non provato qui (vedi WRITER_FILES)',
    ensureGrantedFeats: 'helper condiviso (ensureGrantedFeat.ts): scrive le voci concesse per conto di Ladro, Comandante, Esemplare, Taumaturgo e dei privilegi di classe senza un modulo proprio, coperti dai loro casi in tabella (ensureRogueGrantedFeats, ensureCommanderShieldBlock, ensureExemplarShieldBlock, ensureExemplarLeapFeats, ensureThaumaturgeShieldBlock, ensureRunesmithGrantedFeats, ensureClassFeatureFeats)',
    migrateKineticistPlanChoices: 'coperta dal caso migrateFeatPlanChoices, che la chiama',
    applyKineticistJunctionSelection: 'scelta immediata del junction (kineticistJunctionSelection.ts): livello = livello del junction (fisso 5/9/13), nessuna sorgente che cambia livello; non provato qui (vedi WRITER_FILES)',
    applyFeatSelection: 'percorso generico dei talenti del dataset: coperto dallo sweep "Talenti del dataset che concedono altri talenti" e dal caso applyGrantedFeats',
    applyFeatInnateSpellSelection: 'incantesimi innati di un talento, non talenti concessi',
    applyGrantedArmorAlterations: 'altera oggetti d\'inventario (armature), non talenti',
    applyHeritageFeat: 'talento di retaggio: livello 1 per costruzione (vedi WRITER_FILES.heritageFeatChoices.ts)',
};
/** Misurato: numero di dediche di classe archetipo selezionabili (casi generati da archetypeCases). */
const MIN_ARCHETYPE_CASES = 9;
/**
 * Ogni file di src/utils che SCRIVE `grantedBy:` (anche se la funzione non si chiama ensure, sync o apply): array = i
 * meccanismi di CASES che lo coprono; stringa = perche' non e' coperto (livello 1 per costruzione, non sono talenti, ecc.).
 */
const WRITER_FILES: Record<string, string[] | string> = {
    'stanceStrikeData.ts': 'grantedBy indica quale talento offre il Colpo della posizione, senza scrivere in character.feats',
    'featChoiceMigration.ts': 'Aquatic Adaptation della stirpe concede Breath Control al 1° fisso. Conserva la copia della stirpe anche con una personale al 1°, che ensureGrantedFeats userebbe al suo posto. Prova L5.8 in featPlanChoices.seguiti.',
    'exemplarEpithets.ts': ['ensureEpithetSpark'],
    'alchemicalCraftingFormulas.ts': 'solo un commento: legge grantedBy (formule alchimiche), non scrive voci talento',
    'backgroundSkillFeat.ts': ['ensureBackgroundSkillFeat'],
    'barbarianFuryFeat.ts': ['ensureFuryBonusFeat'],
    'characterSelections.ts': ['applyClassSpecializationSelection'],
    'classArchetypeDedication.ts': ['ensureClassArchetypeDedication'],
    'classFeatureGrantedFeats.ts': ['ensureClassFeatureFeats'],
    'clericDomainSystem.ts': ['ensureCloisteredDomainInitiate', 'ensureWarpriestFeats'],
    'conditionModifiers.ts': 'condizioni concesse da altre condizioni, non talenti',
    'druidGaps.ts': ['ensureDruidGrants'],
    // Ladro, Comandante, Esemplare, Taumaturgo, Fabbro delle Rune e Eldritch Trickster non scrivono grantedBy da soli: chiamano ensureGrantedFeats
    // (un solo punto di scrittura). Ogni chiamante e' elencato qui sotto col suo meccanismo (test «ogni file che chiama ensureGrantedFeats»).
    'ensureGrantedFeat.ts': 'helper condiviso: scrive grantedBy per conto dei chiamanti, che sono elencati uno per uno in questa tabella con i loro meccanismi',
    'commanderSimpleFeats.ts': ['ensureCommanderShieldBlock'],
    'exemplarImmanence.ts': ['ensureExemplarShieldBlock', 'ensureExemplarLeapFeats'],
    'rogueGrantedFeats.ts': ['ensureRogueGrantedFeats'],
    'runesmithGrantedFeats.ts': ['ensureRunesmithGrantedFeats'],
    'thaumaturgeImplement.ts': ['ensureThaumaturgeShieldBlock'],
    'featSelection.ts': ['applyGrantedFeats'],
    'grantOwnership.ts': ['applyGrantedFeats'],
    'featurePlanChoices.ts': 'Mago, Experimental Spellshaping: talento di 1° a scelta, voce a livello 1 per costruzione (privilegio di 1°), nessuna sorgente che cambia livello; non provato qui',
    'fighterCombatFlexibility.ts': ['syncTemporaryFeats'],
    'fighterWarriorOfLegend.ts': 'Diehard a livello 1 fisso (Dedizione Warrior of Legend); non provato qui',
    'archetypeDomainFeats.ts': ['ensureDomainInitiateGrants'],
    'grantedItems.ts': 'concede oggetti d\'inventario, non talenti (coperto da grantedItems*.test.ts)',
    'grantedLore.ts': 'solo lettura (fixedGrantedLore): non scrive voci',
    'hellknightOrderBenefits.ts': ['ensureHellknightOrderFeats'],
    'grantedUnarmedStrikes.ts': 'campo grantedBy di un\'altra struttura (attacchi senz\'armi / posizioni), non character.feats',
    'heritageFeatChoices.ts': 'talento di retaggio scelto: livello 1 per costruzione (source heritage), nessuna sorgente che cambia livello; non provato qui',
    'kineticistJunctionSelection.ts': 'percorso di scelta immediata del junction: livello = livello del junction (fisso); il percorso del piano e\' coperto dal caso migrateFeatPlanChoices, questo non e\' provato qui',
    'kineticistPlanChoices.ts': 'setThreshold (scelta del junction dal piano): sostituisce le voci del livello con livello = livello del junction (fisso 5/9/13); non scrive in ricalcolo, non provato qui (il caso migrateFeatPlanChoices copre il percorso di migrazione, non questo)',
    'kineticistPlanMigration.ts': ['migrateFeatPlanChoices'],
    'oracleMysteryFeat.ts': ['ensureOracleMysteryFeat'],
    'originGrants.ts': 'vedi UNCOVERED.ensureOriginGrantedFeats (livello 1 per costruzione)',
    'rogueEldritchTrickster.ts': ['ensureEldritchTricksterDedication'],
    'specializationGrantedFeats.ts': ['ensureSpecializationGrantedFeats'],
    'secondaryClassGrantedFeats.ts': 'vedi UNCOVERED.ensureSecondaryClassGrantedFeats (gli stessi meccanismi della prima classe, sulla vista della seconda)',
    'wizardThesisTools.ts': ['ensureImprovedFamiliarFeat'],
    'wizardUnifiedTheory.ts': 'Mago, Teoria Unificata della Magia: talento della scuola di 1° a scelta, livello 1 per costruzione; non provato qui',
    // File fuori da src/utils (la scansione copre tutto src): percorso relativo a src.
    'audit/backgroundHeritageSuite.ts': 'controprova dell\'audit di background ed eredita\' (non e\' codice dell\'app): su una scheda di prova riscrive la chiave grantedBy di un oggetto d\'inventario, non di un talento, per mostrare che la sola chiave non e\' un effetto; non concede niente, nessun livello da coprire',
    'audit/sweep.known.ts': 'elenco delle differenze dichiarate del giro 20-1 (non e\' codice dell\'app): descrive due voci concesse gia\' da ensureWarpriestFeats e ensureDruidGrants, per riconoscerle; non scrive in character.feats',
    'featActions.ts': ['pickHeritageFeat'],
    'archetypeDedication.ts': 'ricollega bonus preesistenti alla fonte e trasferisce quelli condivisi secondo planGrantedFeatRemoval, senza creare talenti (rimozioneConcessi R7–R9)',
    'components/desktop/ActiveConditions.tsx': 'campo grantedBy di una condizione concessa da un\'altra (stringa per l\'etichetta), non character.feats',
    'data/allyBuffCatalog.ts': 'campo grantedBy del catalogo dei buff agli alleati ({ featSlug, featRawId }): descrive quale talento li concede, non scrive voci in character.feats',
    // Forma di battaglia (fix-forme-talenti-2): `grantedBy` della selezione e dello stato della forma = nome inglese del talento o retaggio che la dà
    'battleFormState.ts': 'campo grantedBy dello stato della forma di battaglia (character.battleForm), non character.feats: nessun talento concesso',
    'featBattleFormGrants.ts': 'campo grantedBy delle concessioni di forma lette dalla linguetta Forma (data/featBattleForms.ts), non character.feats',
    'types/character.ts': 'sanitizeBattleFormState conserva il campo grantedBy dello stato della forma di battaglia, non character.feats',
    'components/desktop/BattleFormTab.tsx': 'passa grantedBy della forma ad activateBattleForm (character.battleForm), non character.feats',
};
const COVERED_BY_TABLE = new Set(CASES.map(c => c.mechanism));

/** Scrittura di `grantedBy` come campo: `grantedBy: x`, forma abbreviata `grantedBy,` / `grantedBy }`. Una lettura (`f.grantedBy,`) non conta. */
const WRITES_GRANTED_BY = /(?<![.\w])grantedBy\s*[:,}]/;
/** Anche i comandi pick* possono delegare la scrittura passando grantedBy ad applyFeatSelection. */
const GRANTING_FN = /export (?:async )?(?:function|const) ((?:ensure|sync|apply|migrate|pick)[A-Za-z]*)\b/g;
const EXPORT_DECL = /^export /gm;
/** Chiamata all'helper condiviso ensureGrantedFeats( (ensureGrantedFeat.ts): e' una scrittura di grantedBy anche se il chiamante non contiene la parola. La definizione stessa (`function ensureGrantedFeats(`) non conta. */
const CALLS_HELPER = /(?<!function\s)\bensureGrantedFeats\s*\(/;
/** Import rinominato: `import { ensureGrantedFeats as x }`: la chiamata poi e' `x(`. */
const HELPER_ALIAS = /\bensureGrantedFeats\s+as\s+([A-Za-z_$][\w$]*)/g;
/** Regex di chiamata all'helper per QUESTO file: il nome vero piu' gli alias letti dai suoi import (senza flag g: nessuno stato tra le chiamate). */
function helperCallRegex(text: string): RegExp {
    const names = ['ensureGrantedFeats', ...[...text.matchAll(HELPER_ALIAS)].map(m => m[1].replace(/\$/g, '\\$'))];
    // confine esplicito (non \b): davanti a `$` (alias `$grant`) \b non fa confine
    return new RegExp(`(?<!function\\s)(?<![\\w$])(?:${names.join('|')})\\s*\\(`);
}
const callsHelper = (text: string): boolean => helperCallRegex(text).test(text);
/** Il file SCRIVE voci concesse: campo `grantedBy` scritto a mano oppure chiamata all'helper (anche rinominato) che lo scrive per conto del chiamante. */
const writesGrantedFeats = (text: string): boolean => WRITES_GRANTED_BY.test(text) || callsHelper(text);

/**
 * Funzioni ensure/sync/apply/migrate/pick di un file che aggiungono voci concesse a character.feats (grantedBy scritto a mano o
 * chiamata a ensureGrantedFeats). Il corpo va dalla dichiarazione alla prossima dichiarazione `export` (o a fine file):
 * nessuna finestra fissa, quindi una scrittura lontana dall'inizio della funzione (commenti, codice prima) non la fa
 * sfuggire. Include gli helper non esportati tra due export: puo' dare un falso positivo, mai un falso negativo.
 */
function findGrantingFunctions(text: string): string[] {
    const exports = [...text.matchAll(EXPORT_DECL)].map(m => m.index!);
    const calls = helperCallRegex(text); // gli alias si leggono dagli import del file intero, non dal corpo della funzione
    const found: string[] = [];
    for (const m of text.matchAll(GRANTING_FN)) {
        const next = exports.find(i => i > m.index!);
        const body = text.slice(m.index, next ?? text.length);
        const grants = m[1].startsWith('pick')
            ? WRITES_GRANTED_BY.test(body) || calls.test(body)
            : (/grantedBy/.test(body) || calls.test(body)) && /feats/.test(body);
        if (grants) found.push(m[1]);
    }
    return found;
}

describe('Copertura dei meccanismi che concedono talenti', () => {
    // Tutto src (non solo src/utils): chi scrive voci concesse da una pagina, un componente o un hook conta come uno di utils.
    // Esclusi i test, i dati Foundry e il codice legacy che tsconfig non compila (CLAUDE.md, Gotchas).
    // Escluso anche il banco di certificazione, che riproduce le concessioni per confrontarle con quelle dell'app.
    const sources = import.meta.glob(
        ['../**/*.{ts,tsx}', '!../**/*.test.*', '!../**/__fixtures__/**', '!../certificazione/**', '!../data/pf2e/**', '!../data/module/**', '!../data/scripts/**', '!../data/util/**'],
        { query: '?raw', import: 'default', eager: true },
    ) as Record<string, string>;
    /** Chiave di WRITER_FILES: nome base per i file di src/utils (come prima), percorso relativo a src per gli altri. */
    const keyOf = (globPath: string): string => globPath.replace(/^\.\.\//, '').replace(/^\.\//, '').replace(/^utils\//, '');
    const found = new Set<string>();
    /** file che SCRIVONO voci concesse (campo `grantedBy` o chiamata a ensureGrantedFeats), indipendentemente dal nome della funzione */
    const writers: string[] = [];
    /** file che scrivono il campo `grantedBy` A MANO (l'helper compreso): restano visibili, ognuno con la sua voce in WRITER_FILES */
    const manualWriters: string[] = [];
    /** file che chiamano ensureGrantedFeats(: ognuno deve avere i suoi meccanismi in tabella (il livello della concessione e' del chiamante) */
    const helperCallers: string[] = [];
    for (const [path, text] of Object.entries(sources)) {
        const key = keyOf(path);
        if (writesGrantedFeats(text)) writers.push(key);
        if (WRITES_GRANTED_BY.test(text)) manualWriters.push(key);
        if (callsHelper(text)) helperCallers.push(key);
        for (const name of findGrantingFunctions(text)) found.add(name);
    }

    it('ogni funzione ensure, sync, apply, migrate o pick che concede talenti è classificata', () => {
        const unknown = [...found].filter(n => !COVERED_BY_TABLE.has(n) && !(n in UNCOVERED) && !(n in APPLY_OTHER));
        expect(unknown, 'aggiungi un caso a CASES o una voce a UNCOVERED / APPLY_OTHER (con il motivo)').toEqual([]);
    });

    it('ogni file di src che scrive `grantedBy:` e\' classificato in WRITER_FILES (meccanismi in tabella o motivo)', () => {
        const unknown = writers.filter(p => !(p in WRITER_FILES));
        expect(unknown, 'file nuovo che scrive grantedBy: aggiungilo a WRITER_FILES (meccanismo coperto o motivo per cui non lo e\')').toEqual([]);
        const gone = Object.keys(WRITER_FILES).filter(p => !writers.includes(p));
        expect(gone, 'voci vecchie in WRITER_FILES (il file non scrive piu\' grantedBy:)').toEqual([]);
        for (const [p, v] of Object.entries(WRITER_FILES)) {
            if (typeof v === 'string') continue;
            for (const m of v) expect(COVERED_BY_TABLE.has(m), `${p}: ${m} non e' in CASES`).toBe(true);
        }
    });

    it('ogni file che chiama ensureGrantedFeats( ha i suoi meccanismi in tabella (non un motivo): il livello della concessione e\' deciso dal chiamante', () => {
        expect(helperCallers.length).toBeGreaterThanOrEqual(6);
        for (const p of helperCallers) {
            if (p === 'ensureGrantedFeat.ts') continue; // la definizione e il commento d'intestazione dell'helper
            const v = WRITER_FILES[p];
            expect(Array.isArray(v), `${p} chiama ensureGrantedFeats: elenca i meccanismi che lo coprono in WRITER_FILES (CASES), non un motivo`).toBe(true);
            expect((v as string[]).length).toBeGreaterThan(0);
        }
    });

    it('ogni scrittura a mano di grantedBy (fuori dall\'helper) e\' elencata in WRITER_FILES con meccanismi o motivo non vuoto', () => {
        for (const p of manualWriters.filter(f => f !== 'ensureGrantedFeat.ts')) {
            const v = WRITER_FILES[p];
            expect(v, `${p} scrive grantedBy a mano: elencalo in WRITER_FILES`).toBeTruthy();
            expect(String(v).trim().length).toBeGreaterThan(0);
        }
    });

    it('autocontrollo: una nuova scrittura in pickFeat nello stesso file di pickHeritageFeat va classificata a parte', () => {
        const fake = [
            'export function pickFeat(c) { return { ...c, feats: [...c.feats, { grantedBy: "x", level: 99 }] }; }',
            'export function pickHeritageFeat(c) { return applyFeatSelection(c, { grantedBy: c.heritageId, level: 1 }, 0); }',
        ].join('\n');
        expect(findGrantingFunctions(fake)).toEqual(['pickFeat', 'pickHeritageFeat']);
    });

    it('autocontrollo: un chiamante finto che usa SOLO ensureGrantedFeats( (senza la parola grantedBy) viene rilevato', () => {
        const fake = 'import { ensureGrantedFeats } from \'./ensureGrantedFeat\';\n'
            + 'export function ensureFakeGrantedFeats(c: Character): Character {\n  const next = ensureGrantedFeats(c.feats, \'fake:grant\', [{ slug: \'x\', level: 99, slotType: \'general\' }]);\n  return next === c.feats ? c : { ...c, feats: next };\n}\n';
        expect(/grantedBy/.test(fake)).toBe(false);
        expect(writesGrantedFeats(fake)).toBe(true);
        expect(findGrantingFunctions(fake)).toEqual(['ensureFakeGrantedFeats']);
        // la definizione dell'helper non conta come chiamata
        expect(CALLS_HELPER.test('export function ensureGrantedFeats(feats: CharacterFeat[]) {')).toBe(false);
        expect(writesGrantedFeats('export function ensureNothing(c: Character) { return c.feats; }')).toBe(false);
    });

    it('autocontrollo: l\'import rinominato (`ensureGrantedFeats as x`) viene rilevato, anche nel corpo di una funzione ensure*', () => {
        const fake = 'import { ensureGrantedFeats as grantFeats } from \'./ensureGrantedFeat\';\n'
            + 'export function ensureAliasedGrants(c: Character): Character {\n  const next = grantFeats(c.feats, \'fake:grant\', [{ slug: \'x\', level: 99, slotType: \'general\' }]);\n  return { ...c, feats: next };\n}\n';
        expect(CALLS_HELPER.test(fake)).toBe(false); // il nome vero non compare come chiamata: senza l'alias il file sfuggiva
        expect(callsHelper(fake)).toBe(true);
        expect(writesGrantedFeats(fake)).toBe(true);
        expect(findGrantingFunctions(fake)).toEqual(['ensureAliasedGrants']);
        // solo l'import, senza chiamata: non e' una scrittura; un'altra funzione con lo stesso nome base non confonde
        expect(callsHelper('import { ensureGrantedFeats as grantFeats } from \'./x\';\nexport const a = 1;\n')).toBe(false);
        expect(callsHelper('import { ensureGrantedFeats as g$ } from \'./x\';\nconst n = g$(feats, \'t\', []);\n')).toBe(true);
        // alias che inizia con $: \b davanti a `$` non fa confine
        expect(callsHelper('import { ensureGrantedFeats as $grant } from \'./x\';\nconst n = $grant(feats, \'t\', []);\n')).toBe(true);
        expect(callsHelper('import { ensureGrantedFeats as $grant } from \'./x\';\nconst n = my$grant(feats, \'t\', []);\n')).toBe(false);
    });

    it('autocontrollo: la scansione copre anche file fuori da src/utils (pagine, componenti) e usa percorsi relativi a src', () => {
        const keys = Object.keys(sources).map(keyOf);
        expect(keys).toContain('pages/CharacterSheetPage.tsx'); // file fuori da src/utils: percorso relativo a src
        expect(keys).toContain('ensureGrantedFeat.ts'); // src/utils: nome base
        expect(keys.some(k => k.endsWith('.test.ts') || k.endsWith('.test.tsx'))).toBe(false);
        expect(keys.some(k => k.startsWith('data/pf2e/'))).toBe(false);
    });

    it('autocontrollo: la scansione vede un writer finto in forma abbreviata o con prefisso migrate, e non scambia una lettura per una scrittura', () => {
        expect(WRITES_GRANTED_BY.test('const e = { featId, level, source: "bonus", grantedBy,\n slotType }')).toBe(true);
        expect(WRITES_GRANTED_BY.test('return { ...f, level, grantedBy }')).toBe(true);
        expect(WRITES_GRANTED_BY.test('const e = { grantedBy: `x-${level}` }')).toBe(true);
        expect(WRITES_GRANTED_BY.test('const owned = feats.filter(f => !!f.grantedBy, 1)')).toBe(false);
        expect(WRITES_GRANTED_BY.test('if (f.grantedBy === g) return')).toBe(false);
        // scansione vera (stessa funzione del test sul codice reale), con il grantedBy ben oltre i 4000 caratteri dalla dichiarazione
        const padding = '    // riga di riempimento per spingere la scrittura lontano dalla dichiarazione\n'.repeat(80);
        const fake = `export function migrateFakeGrants(c: Character) {\n${padding}  const feats = c.feats.map(f => ({ ...f, grantedBy }));\n  return { ...c, feats };\n}\n`
            + 'export function applyUnrelated(c: Character) {\n  return c;\n}\n';
        expect(fake.indexOf('grantedBy')).toBeGreaterThan(4000);
        expect(findGrantingFunctions(fake)).toEqual(['migrateFakeGrants']);
        expect(findGrantingFunctions('export function ensureNothing(c: Character) {\n  return c.feats;\n}\n')).toEqual([]);
    });

    it('i casi di dedica di classe archetipo non spariscono (almeno ' + MIN_ARCHETYPE_CASES + ')', () => {
        expect(archetypeCases().length).toBeGreaterThanOrEqual(MIN_ARCHETYPE_CASES);
    });

    it('APPLY_OTHER non ha voci vecchie: ogni nome e\' rilevato dalla scansione e non e\' anche in tabella', () => {
        const names = Object.keys(APPLY_OTHER);
        expect(names.filter(n => !found.has(n)), 'non piu\' rilevate dalla scansione: togliere da APPLY_OTHER').toEqual([]);
        expect(names.filter(n => COVERED_BY_TABLE.has(n)), 'sono in tabella: togliere da APPLY_OTHER').toEqual([]);
    });

    it('UNCOVERED non ha voci vecchie: ogni nome esiste ancora e non e\' anche in tabella', () => {
        for (const n of Object.keys(UNCOVERED)) {
            expect(found.has(n), `${n} non esiste piu' (o non concede piu' voci): togliere da UNCOVERED`).toBe(true);
            expect(COVERED_BY_TABLE.has(n), `${n} e' in tabella: togliere da UNCOVERED`).toBe(false);
        }
    });

    it('stampa i meccanismi coperti, quelli NON coperti e i rami coperti solo in parte', () => {
        const lines = (o: Record<string, string>) => Object.entries(o).map(([n, why]) => `${n}: ${why}`).join('\n  ');
        console.info(`[grantedFeatLevels] scritture a mano di grantedBy (fuori dall'helper): ${manualWriters.filter(f => f !== 'ensureGrantedFeat.ts').sort().join(', ')}\n[grantedFeatLevels] chiamanti di ensureGrantedFeats: ${helperCallers.filter(f => f !== 'ensureGrantedFeat.ts').sort().join(', ')}\n[grantedFeatLevels] meccanismi coperti: ${[...COVERED_BY_TABLE].sort().join(', ')}\n[grantedFeatLevels] NON coperti:\n  ${lines(UNCOVERED)}\n[grantedFeatLevels] coperti solo in parte:\n  ${lines(PARTIAL)}`);
        expect(Object.keys(UNCOVERED).length).toBeGreaterThan(0);
    });
});
