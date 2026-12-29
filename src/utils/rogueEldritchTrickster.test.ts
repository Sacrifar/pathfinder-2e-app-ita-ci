import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { ELDRITCH_TRICKSTER_GRANT, ensureEldritchTricksterDedication } from './rogueEldritchTrickster';

const trickster = (level: number): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level,
    classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'wizard', feats: [],
} as Character);

// B599: the Dedication comes from the racket, a level 1 class feature chosen at character creation ("even though you
// don't meet its level prerequisite"). The entry therefore stays at level 1, whatever the current level, so it is
// never hidden by the level filters at level 1 and its sub-choices are bounded by level 1 (the racket's level).
describe('Eldritch Trickster: level of the granted Dedication', () => {
    it.each([1, 5, 10])('character level %i: the Dedication is granted at level 1 (the racket level)', level => {
        const c = ensureEldritchTricksterDedication(trickster(level));
        const granted = c.feats.find(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT);
        expect(granted?.featId).toBe('wizard-dedication');
        expect(granted?.level).toBe(1);
    });

    it('a hand-picked copy of the Dedication taken ABOVE level 1 does not block the grant; one at level 1 does', () => {
        // active slot (class slot): an INACTIVE archetype-slot copy (Free Archetype off) does not cover the grant, see the test below
        const copy = (level: number) => ({ featId: 'wizard-dedication', level, source: 'class', slotType: 'class' }) as unknown as Character['feats'][number];
        const high = ensureEldritchTricksterDedication({ ...trickster(5), feats: [copy(4)] } as Character);
        expect(high.feats.filter(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT).map(f => [f.featId, f.level])).toEqual([['wizard-dedication', 1]]);
        expect(high.feats.filter(f => !f.grantedBy)).toHaveLength(1);
        const low = ensureEldritchTricksterDedication({ ...trickster(5), feats: [copy(1)] } as Character);
        expect(low.feats.some(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT)).toBe(false);
    });

    // B3: the stored copy may carry the Foundry _id instead of the slug (legacy sheets): same rule as the slug
    it('a hand-picked copy stored with the Foundry _id covers the grant at level 1, not above', () => {
        const rawId = getFeatById('wizard-dedication')?.rawId;
        expect(rawId).toBeTruthy();
        const copy = (level: number) => ({ featId: rawId, level, source: 'class', slotType: 'class' }) as unknown as Character['feats'][number];
        const low = ensureEldritchTricksterDedication({ ...trickster(5), feats: [copy(1)] } as Character);
        expect(low.feats.some(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT)).toBe(false);
        const high = ensureEldritchTricksterDedication({ ...trickster(5), feats: [copy(4)] } as Character);
        expect(high.feats.filter(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT)).toHaveLength(1);
    });

    // SF2 active feats: a hand-picked copy in an archetype slot is INACTIVE with Free Archetype off, so it must not cover the grant
    it('an archetype-slot copy with Free Archetype off does not cover the grant; with Free Archetype on it does', () => {
        const copy = { featId: 'wizard-dedication', level: 1, source: 'class', slotType: 'archetype' } as unknown as Character['feats'][number];
        const off = ensureEldritchTricksterDedication({ ...trickster(5), feats: [copy], variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: false } } as Character);
        expect(off.feats.filter(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT).map(f => f.featId)).toEqual(['wizard-dedication']);
        expect(off.feats.filter(f => !f.grantedBy)).toHaveLength(1); // the hand-picked copy stays (builder invariant)
        const on = ensureEldritchTricksterDedication({ ...trickster(5), feats: [copy], variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true } } as Character);
        expect(on.feats.some(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT)).toBe(false);
    });

    it('is idempotent and removed with the racket', () => {
        const c = ensureEldritchTricksterDedication(trickster(10));
        expect(ensureEldritchTricksterDedication(c)).toBe(c);
        const other = ensureEldritchTricksterDedication({ ...c, classSpecializationId: 'racket_thief' } as Character);
        expect(other.feats.some(f => f.grantedBy === ELDRITCH_TRICKSTER_GRANT)).toBe(false);
    });
});
