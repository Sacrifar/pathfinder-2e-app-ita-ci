import { describe, it, expect } from 'vitest';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getClassIdByName } from '../data/classSpecializations';
import { getFeatById } from '../data/pf2e-loader';
import type { Character } from '../types/character';

const make = (className: string, feats: string[] = []): Character =>
    ({ level: 1, classId: getClassIdByName(className), feats: feats.map(featId => ({ featId })) } as unknown as Character);

describe('focus pool at level 1', () => {
    it.each([['Animist', 0], ['Witch', 1], ['Psychic', 2], ['Monk', 0], ['Champion', 0], ['Bard', 1]])(
        '%s starts with %i', (cls, n) => { expect(calculateMaxFocusPoints(make(cls as string))).toBe(n); });
    // Player Core «Devotion Spells»: i punti sono quanti gli incantesimi di focalizzazione, e il Campione senza divinità né scelta non ne ha
    it('Champion: the pool comes with the devotion spell (Shields of the Spirit, also without a deity)', () => {
        expect(calculateMaxFocusPoints({ ...make('Champion'), championDevotionChoice: 'shields' } as Character)).toBe(1);
    });
    it('Animist: the pool comes with the primary apparition\'s vessel spell', () => {
        // the primary among the attuned apparitions, as a real Animist saves it (the pool reads getActivePrimaryApparition)
        const animist = { ...make('Animist'), animistApparitions: { boundApparitions: ['crafter-in-the-vault', 'impostor-in-hidden-places'], primaryApparition: 'crafter-in-the-vault' } } as Character;
        expect(calculateMaxFocusPoints(animist)).toBe(1);
        // a saved primary with no attuned apparition in effect (boundApparitions is positional, #621): no vessel spell, no pool
        expect(calculateMaxFocusPoints({ ...animist, animistApparitions: { boundApparitions: [], primaryApparition: 'crafter-in-the-vault' } })).toBe(0);
    });
    it('Monk gets a point from the Qi Spells feat', () => {
        expect(calculateMaxFocusPoints(make('Monk', ['qi-spells']))).toBe(1);
    });
});

describe('focus points with Foundry _id featIds', () => {
    it('Blessed One Dedication stored as _id still grants its focus point', () => {
        const f = getFeatById('blessed-one-dedication')!;
        expect(f.rawId).toBeTruthy();
        const bySlug = calculateMaxFocusPoints(make('Fighter', ['blessed-one-dedication']));
        expect(bySlug).toBeGreaterThan(0);
        expect(calculateMaxFocusPoints(make('Fighter', [f.rawId!]))).toBe(bySlug);
    });
});

describe('Psychic Clarity of Focus', () => {
    it('pool is 2 below level 5 and 3 from level 5 (cap 3)', () => {
        expect(calculateMaxFocusPoints({ ...make('Psychic'), level: 4 } as Character)).toBe(2);
        expect(calculateMaxFocusPoints({ ...make('Psychic'), level: 5 } as Character)).toBe(3);
        expect(calculateMaxFocusPoints({ ...make('Psychic', ['additional-focus']), level: 5 } as Character)).toBe(3);
    });
});

describe('Bard: Muse Maestro', () => {
    // Player Core p. 298 (un punto per incantesimo di focalizzazione): Counter Performance di classe più Lingering Composition
    it('Lingering Composition (talento della Musa) è il secondo incantesimo di focalizzazione', () => {
        expect(calculateMaxFocusPoints(make('Bard', ['lingering-composition']))).toBe(2);
        const f = getFeatById('lingering-composition')!;
        expect(calculateMaxFocusPoints(make('Bard', [f.rawId || f.id]))).toBe(2);
    });
    it('un altro talento Focus del Bard aggiunge comunque 1 PF (max 3)', () => {
        expect(calculateMaxFocusPoints(make('Bard', ['lingering-composition', 'soothing-ballad']))).toBe(3);
        expect(calculateMaxFocusPoints(make('Bard', ['lingering-composition', 'soothing-ballad', 'fortissimo-composition']))).toBe(3);
    });
});

describe('N1: i talenti con punto focus contano solo dal proprio livello (invariante builder)', () => {
    const withFeat = (slug: string, featLevel: number, charLevel: number) =>
        ({ ...make('Fighter'), level: charLevel, feats: [{ featId: slug, level: featLevel }] } as unknown as Character);
    it.each([['advanced-devotion', 6], ['time-mage-dedication', 2], ['breath-of-the-dragon-dragon-disciple', 8], ['divine-healing', 8]])(
        '%s: 0 sotto il livello del talento, >0 a livello pari', (slug, lvl) => {
            if (lvl > 2) expect(calculateMaxFocusPoints(withFeat(slug, lvl, 2))).toBe(0);
            expect(calculateMaxFocusPoints(withFeat(slug, lvl, lvl))).toBeGreaterThan(0);
        });
});
