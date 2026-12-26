import { describe, expect, it } from 'vitest';
import { hasAnyFamiliarFeats, hasSpiritFamiliar, isFamiliarFeat } from './witchSimpleFeats';
import type { Character } from '../types/character';

const withFeat = (featId: string) => ({ feats: [{ featId }] }) as unknown as Character;

describe('Witch Spirit Familiar detection (id o slug dopo migrateFeatIds)', () => {
    it.each([
        'FCivW0HZhm7PoxrC',
        'spirit-familiar',
        'spirit-familiar-witch',
    ])('riconosce il talento Witch con %s', featId => {
        const character = withFeat(featId);

        expect(hasSpiritFamiliar(character)).toBe(true);
        expect(hasAnyFamiliarFeats(character)).toBe(true);
        expect(isFamiliarFeat(featId)).toBe(true);
    });

    it.each([
        '8VvRnIQI2x9bmlmQ',
        'spirit-familiar-animist',
        'spirit-familiar-witch-other',
        'other',
    ])('non riconosce %s come Spirit Familiar Witch', featId => {
        const character = withFeat(featId);

        expect(hasSpiritFamiliar(character)).toBe(false);
        expect(hasAnyFamiliarFeats(character)).toBe(false);
        expect(isFamiliarFeat(featId)).toBe(false);
    });

    it('non rileva talenti del famiglio quando non ci sono talenti', () => {
        const character = { feats: [] } as unknown as Character;

        expect(hasSpiritFamiliar(character)).toBe(false);
        expect(hasAnyFamiliarFeats(character)).toBe(false);
    });
});
