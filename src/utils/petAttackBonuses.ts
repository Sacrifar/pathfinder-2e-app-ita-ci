/** Bonuses of the first, second and third attack of a pet's Strike, from its traits (multiple attack penalty, `agile` lowers it) */
import { attackBonuses } from '../services/gmSessionMonsterRolls';

export const petAttackBonuses = (bonus: number, traits: readonly string[] | undefined): number[] =>
    attackBonuses(bonus, { agile: (traits ?? []).includes('agile') });
