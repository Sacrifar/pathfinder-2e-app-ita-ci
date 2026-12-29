import { describe, expect, it } from 'vitest';
import type { Character, CharacterFeat } from '../types/character';
import { hasAlacritousAction, hasReinforceEidolon } from './summonerSimpleFeats';
import { hasFlashyDodge, hasGoadingFeint } from './swashbucklerSimpleFeats';
import {
    getBasicLessonCount,
    getTotalLessonsLearned,
    hasAnyLessons,
    hasCackle,
    hasWitchsArmamentType,
    hasWitchsArmaments,
    getWitchsArmamentsCount,
} from './witchSimpleFeats';

// Talento di classe preso come farebbe una Dedizione multiclasse: slot 'archetype' a mano.
// Con Archetipo Gratuito spento lo slot non esiste: il rilevatore non deve vederlo (la voce resta in feats).
const archetypeFeat = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level: 2, source: 'class', slotType: 'archetype', ...extra });
const make = (feats: CharacterFeat[], freeArchetype?: boolean): Character =>
    ({ level: 4, feats, ...(freeArchetype === undefined ? {} : { variantRules: { freeArchetype } }) }) as unknown as Character;

describe('Summoner: talento in slot archetype con Archetipo Gratuito spento', () => {
    const feats = [archetypeFeat('reinforce-eidolon'), archetypeFeat('alacritous-action')];

    it('spento (o variantRules assente): nessun rilevatore lo vede', () => {
        expect(hasReinforceEidolon(make(feats, false))).toBe(false);
        expect(hasAlacritousAction(make(feats))).toBe(false);
    });

    it('acceso: lo vede; la voce resta comunque in feats', () => {
        const off = make(feats, false);
        expect(off.feats).toHaveLength(2);
        expect(hasReinforceEidolon(make(feats, true))).toBe(true);
        expect(hasAlacritousAction(make(feats, true))).toBe(true);
    });

    it('un talento in slot di classe è visto anche a variante spenta', () => {
        const character = make([{ featId: 'reinforce-eidolon', level: 2, source: 'class', slotType: 'class' }], false);
        expect(hasReinforceEidolon(character)).toBe(true);
    });
});

describe('Swashbuckler: talento in slot archetype con Archetipo Gratuito spento', () => {
    const feats = [archetypeFeat('flashy-dodge', { level: 1 }), archetypeFeat('goading-feint', { level: 1 })];

    it('spento: non rilevato', () => {
        expect(hasFlashyDodge(make(feats, false))).toBe(false);
        expect(hasGoadingFeint(make(feats))).toBe(false);
    });

    it('acceso: rilevato', () => {
        expect(hasFlashyDodge(make(feats, true))).toBe(true);
        expect(hasGoadingFeint(make(feats, true))).toBe(true);
    });

    it('slot di classe: rilevato anche a variante spenta', () => {
        const character = make([{ featId: 'flashy-dodge', level: 1, source: 'class', slotType: 'class' }], false);
        expect(hasFlashyDodge(character)).toBe(true);
    });
});

describe('Witch: talento in slot archetype con Archetipo Gratuito spento', () => {
    const feats = [
        archetypeFeat('cackle'),
        archetypeFeat('witchs-armaments', { choices: ['nails'] }),
        archetypeFeat('basic-lesson'),
    ];

    it('spento: rilevatori, conteggi e tipo di armamento non lo vedono', () => {
        const character = make(feats, false);
        expect(hasCackle(character)).toBe(false);
        expect(hasWitchsArmaments(character)).toBe(false);
        expect(getWitchsArmamentsCount(character)).toBe(0);
        expect(hasWitchsArmamentType(character, 'nails')).toBe(false);
        expect(getBasicLessonCount(character)).toBe(0);
        expect(getTotalLessonsLearned(character)).toBe(0);
        expect(hasAnyLessons(character)).toBe(false);
        expect(character.feats).toHaveLength(3);
    });

    it('acceso: lo vede', () => {
        const character = make(feats, true);
        expect(hasCackle(character)).toBe(true);
        expect(hasWitchsArmaments(character)).toBe(true);
        expect(getWitchsArmamentsCount(character)).toBe(1);
        expect(hasWitchsArmamentType(character, 'nails')).toBe(true);
        expect(getBasicLessonCount(character)).toBe(1);
        expect(hasAnyLessons(character)).toBe(true);
    });

    it('slot di classe: contato anche a variante spenta', () => {
        const character = make([{ featId: 'basic-lesson', level: 2, source: 'class', slotType: 'class' }], false);
        expect(getBasicLessonCount(character)).toBe(1);
    });
});
