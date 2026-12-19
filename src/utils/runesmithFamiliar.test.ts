import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { getFamiliarAbilityLimit, getFixedFamiliarAbilities } from './runesmithFamiliar';
import { computeFamiliarEffects } from './familiarEffects';

const toughHp = (c: Character) => computeFamiliarEffects({ selectedAbilities: [] }, c).hpBonus;

const mk = (featIds: string[], level = 5) => ({ level, feats: featIds.map(featId => ({ featId, level: 1 })) }) as unknown as Character;

describe('Glyph Familiar', () => {
    it('no feat: 2 abilities, nothing fixed', () => {
        const c = mk([]);
        expect(getFamiliarAbilityLimit(c)).toBe(2);
        expect(getFixedFamiliarAbilities(c)).toHaveLength(0);
        expect(toughHp(c)).toBe(0);
    });
    it('Glyph Familiar: 1 ability, construct/flier/tough, +2 HP per level', () => {
        const c = mk(['jabzOhd6ltoiQLpz'], 6);
        expect(getFamiliarAbilityLimit(c)).toBe(1);
        expect(getFixedFamiliarAbilities(c).map(a => a.name)).toEqual(['Construct', 'Flier', 'Tough']);
        expect(toughHp(c)).toBe(12);
    });
    it('Enhanced Glyph Familiar: back to 2', () => {
        expect(getFamiliarAbilityLimit(mk(['glyph-familiar', 'enhanced-glyph-familiar']))).toBe(2);
    });
});
