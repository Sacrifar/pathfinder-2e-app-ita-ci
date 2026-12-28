import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import * as animist from './animistSimpleFeats';
import { getAnimistFeatCount } from './animistSimpleFeats';

/**
 * Talenti dell'Animista: ogni rilevatore riconosce il talento salvato per slug e per _id Foundry LETTI DAI DATI (mai scritti a mano); un altro
 * talento, nessun talento, un talento sopra il livello della scheda e uno in uno slot di archetipo con Archetipo Gratuito spento non contano.
 * Prima: 29 segnaposto «unknown» al posto degli _id, il rilevatore confrontava solo lo slug ricavato dal NOME della chiave (channelers-stance):
 * 8 talenti il cui slug ha l'apostrofo non scattavano mai, e Incredible Familiar riconosceva il talento di Thaumaturge/Witch.
 */
type Detector = (c: Character) => boolean;
const fn = (name: string): Detector => (animist as unknown as Record<string, Detector>)[name];

/** [rilevatore, slug vero del talento]: i 36 rilevatori dei talenti di classe dell'Animista. */
const ROWS: Array<[string, string]> = [
    ['hasApparitionSense', 'apparition-sense'], ['hasChannelersStance', 'channeler\'s-stance'], ['hasCircleOfSpirits', 'circle-of-spirits'],
    ['hasRelinquishControl', 'relinquish-control'], ['hasSpiritFamiliar', 'spirit-familiar-animist'],
    ['hasEmbodimentOfTheBalance', 'embodiment-of-the-balance'], ['hasGraspingSpiritsSpell', 'grasping-spirits-spell'], ['hasSpiritualExpansionSpell', 'spiritual-expansion-spell'],
    ['hasApparitionsEnhancement', 'apparition\'s-enhancement'], ['hasChanneledProtection', 'channeled-protection'], ['hasWalkTheWilds', 'walk-the-wilds'],
    ['hasApparitionStabilization', 'apparition-stabilization'], ['hasBlazingSpirit', 'blazing-spirit'], ['hasGrudgeStrike', 'grudge-strike'],
    ['hasMediumsAwareness', 'medium\'s-awareness'], ['hasRoaringHeart', 'roaring-heart'],
    ['hasApparitionsReflection', 'apparition\'s-reflection'], ['hasInstinctiveManeuvers', 'instinctive-maneuvers'], ['hasSpiritWalk', 'spirit-walk'], ['hasWindSeeker', 'wind-seeker'],
    ['hasApparitionsQuickening', 'apparition\'s-quickening'], ['hasFlyOnShadowedWings', 'fly-on-shadowed-wings'], ['hasIncredibleFamiliar', 'incredible-familiar-animist'],
    ['hasApparitionCloud', 'apparition-cloud'], ['hasShadowsWithinShadows', 'shadows-within-shadows'], ['hasWhispersOfWarning', 'whispers-of-warning'],
    ['hasBanishFalsehoodsOfFlesh', 'banish-falsehoods-of-flesh'], ['hasCardinalGuardians', 'cardinal-guardians'],
    ['hasForestsHeart', 'forest\'s-heart'], ['hasJestersGambol', 'jester\'s-gambol'], ['hasMonstrousInclinations', 'monstrous-inclinations'], ['hasSpiritualSpellshapeStance', 'spiritual-spellshape-stance'],
    ['hasCycleOfSouls', 'cycle-of-souls'], ['hasSpiritsSacrifice', 'spirit\'s-sacrifice'],
    ['hasEternalGuide', 'eternal-guide'], ['hasTrueChannelSpell', 'true-channel-spell'],
];
/** Gli 8 che prima non scattavano mai (slug con apostrofo). */
const WERE_DEAD = ['hasChannelersStance', 'hasApparitionsEnhancement', 'hasMediumsAwareness', 'hasApparitionsReflection', 'hasApparitionsQuickening', 'hasForestsHeart', 'hasJestersGambol', 'hasSpiritsSacrifice'];

const rawIdOf = (slug: string): string => {
    const raw = getFeatById(slug)?.rawId;
    if (!raw) throw new Error(`talento «${slug}» assente dai dati`);
    return raw;
};
const entry = (featId: string, level: number, slotType: 'class' | 'archetype' = 'class') => ({ featId, level, source: 'class', slotType }) as Character['feats'][number];
const sheet = (feats: Character['feats'], level = 20, freeArchetype = false): Character =>
    ({ ...createEmptyCharacter(), level, feats, variantRules: { ...createEmptyCharacter().variantRules!, freeArchetype } }) as unknown as Character;

describe('Animista: la tabella e i dati', () => {
    it('36 rilevatori (uno per chiave di ANIMIST_FEAT_IDS), ognuno esiste, il suo slug e il suo _id sono nei dati e l\'_id risolve allo stesso talento', () => {
        expect(ROWS).toHaveLength(36);
        expect(ROWS).toHaveLength(Object.keys(animist.ANIMIST_FEAT_IDS).length);
        expect(new Set(Object.values(animist.ANIMIST_FEAT_IDS)).size).toBe(36); // nessun segnaposto ripetuto
        expect(Object.values(animist.ANIMIST_FEAT_IDS)).not.toContain('unknown');
        expect([...Object.values(animist.ANIMIST_FEAT_IDS)].sort()).toEqual(ROWS.map(([, slug]) => rawIdOf(slug)).sort());
        for (const [name, slug] of ROWS) {
            expect(typeof fn(name), name).toBe('function');
            const feat = getFeatById(slug);
            expect(feat, `${name}: ${slug}`).toBeDefined();
            expect(getFeatById(feat!.rawId!)?.id, name).toBe(slug);
        }
    });
});

describe.each(ROWS)('%s (%s)', (name, slug) => {
    const detect = fn(name);
    const level = getFeatById(slug)!.level;
    it('riconosce il talento salvato per slug e per _id dai dati', () => {
        for (const featId of [slug, rawIdOf(slug)]) expect(detect(sheet([entry(featId, level)])), featId).toBe(true);
    });
    it('nessun talento, o un altro talento, non basta', () => {
        expect(detect(sheet([]))).toBe(false);
        const other = ROWS.find(([n]) => n !== name && n !== 'hasSpiritFamiliar' && n !== 'hasIncredibleFamiliar')![1];
        expect(detect(sheet([entry(other, 1)]))).toBe(false);
        expect(detect(sheet([entry('unknown', 1)]))).toBe(false);
    });
    it('sopra il livello della scheda: non conta; in uno slot di archetipo con Archetipo Gratuito spento: non conta (acceso: conta)', () => {
        expect(detect(sheet([entry(slug, 20)], 1))).toBe(false);
        expect(detect(sheet([entry(slug, level, 'archetype')], 20, false))).toBe(false);
        expect(detect(sheet([entry(slug, level, 'archetype')], 20, true))).toBe(true);
    });
});

describe('Animista: gli 8 che prima non scattavano mai', () => {
    it('ora scattano, con lo slug (apostrofo) e con l\'_id', () => {
        for (const name of WERE_DEAD) {
            const slug = ROWS.find(([n]) => n === name)![1];
            expect(slug, name).toContain('\'');
            expect(fn(name)(sheet([entry(slug, 20)])), `${name} per slug`).toBe(true);
            expect(fn(name)(sheet([entry(rawIdOf(slug), 20)])), `${name} per _id`).toBe(true);
        }
    });
});

describe('Incredible Familiar: il talento dell\'Animista, non quello di Witch e Thaumaturge', () => {
    it('slug e _id dell\'Animista (OnlmhRfHvtwgY2Z4) sì', () => {
        expect(rawIdOf('incredible-familiar-animist')).toBe('OnlmhRfHvtwgY2Z4');
        for (const featId of ['incredible-familiar-animist', 'OnlmhRfHvtwgY2Z4']) expect(animist.hasIncredibleFamiliar(sheet([entry(featId, 10)])), featId).toBe(true);
    });
    it('quello condiviso di Witch e Thaumaturge (slug e _id dai dati) non vale piu\' come Incredible Familiar dell\'Animista, con la classe Strega e con la classe Taumaturgo', () => {
        const shared = getFeatById('incredible-familiar')!;
        expect(shared.id).not.toBe('incredible-familiar-animist');
        for (const className of ['Witch', 'Thaumaturge']) {
            for (const featId of ['incredible-familiar', shared.rawId!]) {
                const c = { ...sheet([entry(featId, 8)]), classId: getClassIdByName(className)! } as Character;
                expect(animist.hasIncredibleFamiliar(c), `${className} ${featId}`).toBe(false);
                expect(getAnimistFeatCount(c), `${className} ${featId}`).toBe(0);
            }
        }
    });
});

describe('Spirit Familiar: lo slug vero e\' spirit-familiar-animist', () => {
    it('slug e _id dai dati; il talento della Strega (spirit-familiar-witch) no; «spirit-familiar» non e\' un talento dei dati ma resta accettato come forma storica (test esistente)', () => {
        expect(getFeatById('spirit-familiar')).toBeUndefined();
        expect(animist.hasSpiritFamiliar(sheet([entry('spirit-familiar', 1)]))).toBe(true);
        // il conteggio passa dallo stesso rilevatore: la forma storica che fa comparire la riga deve contare (badge del modale), una volta sola
        expect(getAnimistFeatCount(sheet([entry('spirit-familiar', 1)]))).toBe(1);
        expect(getAnimistFeatCount(sheet([entry('spirit-familiar', 1), entry('spirit-familiar-animist', 1)]))).toBe(1);
        expect(getAnimistFeatCount(sheet([entry('spirit-familiar-witch', 8)]))).toBe(0);
        for (const featId of ['spirit-familiar-animist', rawIdOf('spirit-familiar-animist')]) expect(animist.hasSpiritFamiliar(sheet([entry(featId, 1)])), featId).toBe(true);
        for (const featId of ['spirit-familiar-witch', rawIdOf('spirit-familiar-witch')]) expect(animist.hasSpiritFamiliar(sheet([entry(featId, 8)])), featId).toBe(false);
    });
});

describe('getAnimistFeatCount', () => {
    it('conta ogni talento una volta sola, per slug e per _id: 0 senza talenti, 36 con tutti', () => {
        expect(getAnimistFeatCount(sheet([]))).toBe(0);
        expect(getAnimistFeatCount(sheet(ROWS.map(([, slug]) => entry(slug, getFeatById(slug)!.level))))).toBe(36);
        expect(getAnimistFeatCount(sheet(ROWS.map(([, slug]) => entry(rawIdOf(slug), getFeatById(slug)!.level))))).toBe(36);
        // meta' per slug e meta' per _id, e un duplicato non si conta due volte
        const mixed = ROWS.slice(0, 10).map(([, slug], i) => entry(i % 2 ? rawIdOf(slug) : slug, getFeatById(slug)!.level));
        expect(getAnimistFeatCount(sheet([...mixed, mixed[0]]))).toBe(10);
    });
    it('un talento di Witch/Thaumaturge o di un\'altra classe non entra nel conteggio', () => {
        expect(getAnimistFeatCount(sheet([entry('incredible-familiar', 8), entry('spirit-familiar-witch', 8), entry('double-slice', 1)]))).toBe(0);
    });
});
