/**
 * The bonuses to the saving throws of the active battle form (Devil Form against forced movement, Daemon Form against death...): they hold only
 * against something, so they are ticks on the character's own save rolls. Computed on read from `character.battleForm`: nothing is written on the
 * character. The bonuses to the AC are switches of the Form tab instead (the form's AC lives there).
 */
import type { Character } from '../types/character';
import { getBattleFormAtRank, getBattleFormNameIt } from '../data/battleForms';
import { getActiveBattleForm } from './battleFormState';
import type { OptionalRollModifier } from './situationalEffects';

export function getBattleFormSaveModifiers(character: Character): OptionalRollModifier[] {
    const active = getActiveBattleForm(character);
    if (!active) return [];
    const { def, state } = active;
    return getBattleFormAtRank(def, state.rank, state.choices ?? {}).rollModifiers
        .filter(m => m.selectors.includes('saving-throw'))
        .map((m, i) => ({
            id: `battle-form:${def.id}:${i}`,
            name: def.name,
            nameIt: getBattleFormNameIt(def),
            bonus: m.bonus,
            bonusType: m.bonusType,
            selectors: ['all-saves'],
            conditions: m.conditions,
            ...(m.join ? { conditionsJoin: m.join } : {}),
            source: def.name,
            sourceIt: getBattleFormNameIt(def),
        }));
}
