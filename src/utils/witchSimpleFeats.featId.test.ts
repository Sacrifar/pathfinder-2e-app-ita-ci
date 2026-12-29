import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import * as witch from './witchSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti della Strega riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Due famiglie: (1) quelli su `hasEffectiveFeat` (tabella ricavata dal SORGENTE); (2) quelli su `isFeat` (confronto con lo slug
 * senza apostrofi: «witchs-armaments» per il talento «witch's-armaments»), provati con slug e _id veri letti dai dati. Gli _id si prendono
 * dai dati (`getFeatById(slug).rawId`), mai scritti a mano. Modello: wizardSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./witchSimpleFeats.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof witch, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\')+)'\);/g)]
    .map(m => [m[1] as keyof typeof witch, m[2].replace(/\\'/g, '\'')]);

/** Rilevatori su `isFeat` (slug senza apostrofi) → slug senza apostrofi del talento. */
const PLAIN: Array<[keyof typeof witch, string]> = [
    ['hasWitchsArmaments', 'witchs-armaments'], ['hasWitchsCharge', 'witchs-charge'], ['hasWildWitchsArmaments', 'wild-witchs-armaments'],
    ['hasWitchsBottle', 'witchs-bottle'], ['hasSyuTakNwasHexedLocks', 'syu-tak-nwas-hexed-locks'], ['hasWitchsCommunion', 'witchs-communion'],
    ['hasHexFocus', 'hex-focus'], ['hasWitchsBroom', 'witchs-broom'], ['hasWitchsHut', 'witchs-hut'], ['hasPatronsTruth', 'patrons-truth'],
    ['hasSyuTakNwasDeadlyHair', 'syu-tak-nwas-deadly-hair'], ['hasSyuTakNwasSkillfulTresses', 'syu-tak-nwas-skillful-tresses'],
];
/** Altri `has*`: il talento Spirit Familiar (Witch) ha un controllo suo (slug o vecchio slug o _id) e `hasWitchsArmamentType` un parametro. */
const OTHERS = ['hasSpiritFamiliar', 'hasWitchsArmamentType', 'hasAnyLessons', 'hasHexFocusPool', 'hasAnyWitchsArmament', 'hasAnyFamiliarFeats'];

const withFeat = (featId: string, level = 1, slotType: CharacterFeat['slotType'] = 'class', charLevel = 20): Character =>
    ({ ...createEmptyCharacter(), level: charLevel, feats: [{ featId, level, source: 'class' as const, slotType }] }) as Character;

/** Talento dei dati il cui slug, senza apostrofi, e' `plain`. */
const featByPlainSlug = (plain: string) => {
    const found = getFeats().filter(f => f.id.replace(/['’]/g, '') === plain && f.traits.includes('witch'));
    if (found.length !== 1) throw new Error(`atteso un solo talento Witch per ${plain}, trovati ${found.length}`);
    return found[0];
};

describe('witchSimpleFeats: i rilevatori su hasEffectiveFeat riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente ha 22 talenti, tutti con uno slug che esiste nei dati (trait witch)', () => {
        expect(DETECTORS.length).toBe(22);
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug);
        expect(missing).toEqual([]);
        for (const [, slug] of DETECTORS) expect(getFeatById(slug)?.traits, slug).toContain('witch');
    });

    it('i rilevatori di talento sono tutti e soli gli has* esportati (famiglie: hasEffectiveFeat, isFeat, altri)', () => {
        const exported = Object.keys(witch).filter(name => name.startsWith('has')).sort();
        expect([...DETECTORS.map(([name]) => name), ...PLAIN.map(([name]) => name), ...OTHERS].sort()).toEqual(exported);
    });

    it('nessun confronto grezzo su .featId === resta nel file', () => {
        expect(SOURCE).not.toMatch(/\.featId\s*===/);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = witch[name] as (c: Character) => boolean;
        const rawId = getFeatById(slug)?.rawId;
        expect(rawId, `${slug} deve avere un _id nei dati`).toBeTruthy();
        expect(detect(withFeat(rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });
});

describe('witchSimpleFeats: i rilevatori su isFeat (slug senza apostrofi) riconoscono slug vero e _id', () => {
    it.each(PLAIN)('%s', (name, plain) => {
        const detect = witch[name] as (c: Character) => boolean;
        const feat = featByPlainSlug(plain);
        expect(feat.rawId).toBeTruthy();
        expect(detect(withFeat(feat.id)), `${name} con lo slug ${feat.id}`).toBe(true);
        expect(detect(withFeat(feat.rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });
});

describe('witchSimpleFeats: Improved Familiar, Spirit Familiar, contatori delle Lezioni e predicati', () => {
    it('Improved Familiar: lo slug del talento nei dati e\' «improved-familiar-witch» (prima il rilevatore cercava «improved-familiar», che non esiste)', () => {
        expect(getFeatById('improved-familiar')).toBeUndefined();
        expect(witch.hasImprovedFamiliar(withFeat('improved-familiar-witch'))).toBe(true);
        expect(witch.hasImprovedFamiliar(withFeat(getFeatById('improved-familiar-witch')!.rawId!))).toBe(true);
        expect(witch.hasAnyFamiliarFeats(withFeat('improved-familiar-witch'))).toBe(true);
        expect(witch.isFamiliarFeat('improved-familiar-witch')).toBe(true);
        expect(witch.isFamiliarFeat(getFeatById('improved-familiar-witch')!.rawId!)).toBe(true);
    });

    it('Spirit Familiar (Witch): _id vero, slug «spirit-familiar-witch» e vecchio slug «spirit-familiar»; non i talenti di altre classi', () => {
        const feat = getFeatById('spirit-familiar-witch')!;
        for (const featId of [feat.rawId!, 'spirit-familiar-witch', 'spirit-familiar']) expect(witch.hasSpiritFamiliar(withFeat(featId)), featId).toBe(true);
        expect(witch.hasSpiritFamiliar(withFeat('spirit-familiar-animist'))).toBe(false);
    });

    // Player Core pp. 186–189, description «Choose a basic lesson» e «Choose a greater or basic lesson».
    // Nessuna delle due consente di riprendere il talento. Lo Special accanto a Basic Lesson è di Counterspell.
    it.each([
        ['basic-lesson', 2, witch.getBasicLessonCount],
        ['greater-lesson', 6, witch.getGreaterLessonCount],
    ] as const)('%s: riconosce slug e _id separatamente e scarta il doppione', (slug, level, count) => {
        const bySlug = withFeat(slug, level);
        const byId = withFeat(getFeatById(slug)!.rawId!, level + 2);
        expect(count(bySlug)).toBe(1);
        expect(count(byId)).toBe(1);
        expect(count({ ...bySlug, feats: [...bySlug.feats, ...byId.feats] })).toBe(1);
        expect(count({ ...bySlug, feats: [] })).toBe(0);
    });

    it('Basic Lesson e Greater Lesson danno due lezioni distinte', () => {
        const feats: CharacterFeat[] = [
            { featId: 'basic-lesson', level: 2, source: 'class', choices: ['lesson-of-life'] },
            { featId: getFeatById('greater-lesson')!.rawId!, level: 6, source: 'class', choices: ['lesson-of-snow'] },
        ];
        expect(witch.getTotalLessonsLearned({ ...createEmptyCharacter(), level: 6, feats })).toBe(2);
    });

    it('Major Lesson conta le scelte diverse al 10°, 14° e 18° con slug e _id', () => {
        // Special della description: «a second time if you're 14th level or higher, and a third time
        // if you're 18th level or higher. Choose a different lesson each time.»
        const feats: CharacterFeat[] = [
            { featId: 'major-lesson', level: 10, source: 'class', choices: ['lesson-of-death'] },
            { featId: getFeatById('major-lesson')!.rawId!, level: 14, source: 'class', choices: ['lesson-of-snow'] },
            { featId: 'major-lesson', level: 18, source: 'class', choices: ['lesson-of-life'] },
        ];
        for (const [level, expected] of [[9, 0], [10, 1], [13, 1], [14, 2], [17, 2], [18, 3]]) {
            expect(witch.getMajorLessonCount({ ...createEmptyCharacter(), level, feats }), `livello ${level}`).toBe(expected);
        }
    });

    it('i predicati su featId salvato (isHexFeat, isFamiliarFeat, isCraftingFeat) riconoscono slug e _id', () => {
        for (const slug of ['cackle', 'split-hex']) for (const featId of [slug, getFeatById(slug)!.rawId!]) expect(witch.isHexFeat(featId), featId).toBe(true);
        for (const slug of ['cauldron', 'double,-double']) for (const featId of [slug, getFeatById(slug)!.rawId!]) expect(witch.isCraftingFeat(featId), featId).toBe(true);
        expect(witch.isHexFeat('altro')).toBe(false);
        expect(witch.isCraftingFeat('altro')).toBe(false);
        expect((witch as Record<string, unknown>).isLessonFeat).toBeUndefined(); // fonte unica: witchSpells.ts
    });
});
