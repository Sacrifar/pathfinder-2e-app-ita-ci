/**
 * Ending a battle form, kept apart from battleFormState.ts (which re-exports it) because it needs no catalog data: barbarianRage.ts
 * ends a rage form when the rage stops, and importing the catalog there would close an import cycle
 * (data/battleForms.ts → formulaEvaluator → conditionModifiers → barbarianRage).
 */

import type { Character } from '../types/character';
import { FEAT_BATTLE_FORMS } from '../data/featBattleForms';

/**
 * The character out of the form: the field goes away. As in Foundry (the battle-form rule element removes the temporary HP
 * it granted when it is deleted), the form's temporary HP go with it: they are set to 0 when the form had raised them and
 * they are not above what it granted. A higher value means another source raised them in the meantime, so they stay; a lower
 * one (some were spent) is taken away too, because the source is the form. Same object when no form is on.
 */
export function deactivateBattleForm(character: Character): Character {
    const state = character.battleForm;
    if (state === undefined) return character;
    const { battleForm: _off, ...rest } = character;
    const granted = state.tempHpGranted ?? 0;
    const current = rest.hitPoints?.temporary ?? 0;
    // Dragon Transformation added its temporary HP to the rage's: only its part goes (the damage taken is counted on the form's part last)
    if (state.tempHpStacked && granted > 0) {
        return { ...rest, hitPoints: { ...rest.hitPoints, temporary: Math.max(0, current - granted) } } as Character;
    }
    if (granted > 0 && current > 0 && current <= granted) {
        return { ...rest, hitPoints: { ...rest.hitPoints, temporary: 0 } } as Character;
    }
    return rest as Character;
}

/**
 * The form on comes from a rage ability (Animal Rage, Dragon Transformation: data/featBattleForms.ts `requiresRage`): «You must be raging to use
 * abilities with the rage trait, and they end automatically when you stop raging» (Player Core 2). Read from the saved feat name
 * (`grantedBy`): the rage feats are newer than the field, so every state of theirs has it. Read by stopRaging (barbarianRage.ts).
 */
export function isRageBattleForm(character: Character): boolean {
    const state = character.battleForm;
    if (!state || state.source !== 'feat' || !state.grantedBy) return false;
    return (FEAT_BATTLE_FORMS[state.grantedBy] ?? []).some(g => g.requiresRage);
}
