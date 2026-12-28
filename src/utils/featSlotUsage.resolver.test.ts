/**
 * featSlotUsage no longer imports the data loader (it would close an import cycle through customPack): pf2e-loader registers the
 * slug/_id lookup when it loads. Same behaviour as before: a feat granted by a granter stored under its Foundry _id follows the
 * granter (inactive with Free Archetype off), the granter being matched by slug OR _id.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getActiveFeats, isInactiveArchetypeFeat } from './featSlotUsage';

const SLUG = 'deceptive-tactics';

describe('featSlotUsage: slug/_id lookup registered by pf2e-loader', () => {
    const rawId = getFeatById(SLUG)?.rawId as string;

    it('the test feat exists with a distinct Foundry _id', () => {
        expect(rawId).toBeTruthy();
        expect(rawId).not.toBe(SLUG);
    });

    it.each([['slug', SLUG], ['Foundry _id', rawId]])('granter stored by %s, grantedBy by slug: the granted entry is inactive with Free Archetype off', (_name, granterId) => {
        const granter: CharacterFeat = { featId: granterId, level: 2, source: 'class', slotType: 'archetype' };
        const granted: CharacterFeat = { featId: 'lengthy-diversion', level: 2, source: 'bonus', slotType: 'archetype', grantedBy: SLUG };
        const off = { ...createEmptyCharacter(), feats: [granter, granted] } as Character;
        expect(isInactiveArchetypeFeat(off, granted)).toBe(true);
        expect(getActiveFeats(off)).toEqual([]);
        const on = { ...off, variantRules: { ...off.variantRules, freeArchetype: true } } as Character;
        expect(getActiveFeats(on)).toHaveLength(2);
    });
});
