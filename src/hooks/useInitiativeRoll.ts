import { useSyncExternalStore } from 'react';
import type { Character } from '../types/character';
import { useDiceRoller } from './useDiceRoller';
import { useLanguage } from './useLanguage';
import { getInitiativeCheck, getInitiativeReadiness, getInitiativeSkillName, createManualInitiativeRoll, type InitiativeSkillValue } from '../utils/initiativeSkill';
import { clearInitiativeSubstitution, getInitiativeSubstitution } from '../utils/initiativeSubstitution';
import type { RollLabelPart } from '../utils/rollLabel';
import { applyArmedModifiers, getArmedModifiers, subscribeArmedModifiers, sumArmedModifiers } from '../utils/optionalRollStore';

/** Shared by desktop, mobile and physical dice; reading a preview never consumes optional modifiers. */
export function useInitiativeRoll(character: Character, perception: number, skills: InitiativeSkillValue[], onCharacterUpdate?: (character: Character) => void) {
    const { t, language } = useLanguage();
    const { rollDice, addRoll } = useDiceRoller();
    useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    const check = getInitiativeCheck(character, perception, skills);
    const { prepared, canRoll } = getInitiativeReadiness(character, check.skill);
    const label = `${t('dice.initiative')} (${getInitiativeSkillName(check.skill, language)})`;
    const labelHead: RollLabelPart[] = [{ k: 'dice.initiative' }, { s: ' (' }, { skill: check.skill }, { s: ')' }];
    const modifier = check.modifier + sumArmedModifiers(check.selectors, check.existingBonuses);
    const record = (total: number, d20?: number) => {
        if (!canRoll || !Number.isInteger(total) || (d20 !== undefined && (!Number.isInteger(d20) || d20 < 1 || d20 > 20))) return;
        const armed = prepared ? { modifier: 0, labelSuffix: '' } : applyArmedModifiers(check.selectors, check.modifier, check.existingBonuses);
        const parts: RollLabelPart[] = [...labelHead, { s: ' (' }, { k: prepared ? 'initiative.useBattlePlan' : 'gm.manualDice' }, { s: `)${armed.labelSuffix}` }];
        const roll = createManualInitiativeRoll(check.skill, armed.modifier, total, `${label} (${t(prepared ? 'initiative.useBattlePlan' : 'gm.manualDice')})${armed.labelSuffix}`, { id: crypto.randomUUID(), timestamp: Date.now() }, d20, parts);
        addRoll(roll);
    };
    // Chronoskimmer Dedication & co.: a fixed result in place of the d20 (fortune); the Battle Planner result wins over it
    const substitution = prepared ? undefined : getInitiativeSubstitution(character);
    const roll = () => {
        if (!canRoll) return;
        if (prepared) return record(character.initiativePreparedTotal!);
        const armed = applyArmedModifiers(check.selectors, check.modifier, check.existingBonuses);
        if (substitution) {
            const pickLabel = t(`situational.pickOption.${substitution.pick}`);
            const parts: RollLabelPart[] = [...labelHead, { s: ' (' }, { k: `situational.pickOption.${substitution.pick}` }, { s: `)${armed.labelSuffix}` }];
            addRoll(createManualInitiativeRoll(check.skill, armed.modifier, substitution.base + armed.modifier, `${label} (${pickLabel})${armed.labelSuffix}`, { id: crypto.randomUUID(), timestamp: Date.now() }, undefined, parts));
            // The choice belongs to this initiative roll: the next one is rolled normally unless the player chooses again
            onCharacterUpdate?.(clearInitiativeSubstitution(character));
            return;
        }
        rollDice(`1d20${armed.modifier >= 0 ? '+' : ''}${armed.modifier}`, `${label}${armed.labelSuffix}`, { kind: 'initiative', initiativeSkill: check.skill, labelParts: [...labelHead, { s: armed.labelSuffix }] });
    };
    const displayValue = prepared ? character.initiativePreparedTotal ?? '—' : substitution ? String(substitution.base + modifier) : `${modifier >= 0 ? '+' : ''}${modifier}`;
    // `fixed`: the result is not a d20 roll (Battle Planner or a substitution), so a physical d20 cannot be entered
    return { skill: check.skill, modifier, canRoll, prepared, fixed: prepared || !!substitution, label, displayValue, roll, record };
}
