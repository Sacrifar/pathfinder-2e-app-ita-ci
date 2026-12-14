import { describe, expect, it } from 'vitest';
import { getShieldStatsWithReinforcing, SHIELD_FUNDAMENTAL_RUNES } from './shieldRunes';

describe('reinforcing rune increments and maximums', () => {
    it.each([
        [1, 3, 44, 8, 64], [2, 3, 52, 10, 80], [3, 3, 64, 13, 104],
        [4, 5, 80, 15, 120], [5, 5, 84, 17, 136], [6, 7, 108, 20, 160],
    ])('tier %i keeps its increments separate from its caps', (tier, hardnessIncrease, maxHPIncrease, maxHardness, maxHP) => {
        expect(SHIELD_FUNDAMENTAL_RUNES.reinforcing.find(r => r.value === tier)).toMatchObject({ hardnessIncrease, maxHPIncrease, maxHardness, maxHP });
        expect(getShieldStatsWithReinforcing(maxHardness - 1, maxHP - 1, tier)).toEqual({ hardness: maxHardness, maxHP });
    });

    it('gives a steel shield with Minor Reinforcing hardness 8 and 64 HP', () => {
        expect(getShieldStatsWithReinforcing(5, 20, 1)).toEqual({ hardness: 8, maxHP: 64 });
    });

    it('adds only the increment when the result is below the cap', () => {
        expect(getShieldStatsWithReinforcing(3, 12, 1)).toEqual({ hardness: 6, maxHP: 56 });
        expect(getShieldStatsWithReinforcing(5, 20, 6)).toEqual({ hardness: 12, maxHP: 128 });
    });

    it('never weakens an already more durable shield, and ignores invalid tiers', () => {
        expect(getShieldStatsWithReinforcing(22, 200, 1)).toEqual({ hardness: 22, maxHP: 200 });
        expect(getShieldStatsWithReinforcing(5, 20, 0)).toEqual({ hardness: 5, maxHP: 20 });
    });
});
