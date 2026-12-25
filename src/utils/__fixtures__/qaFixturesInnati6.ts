/**
 * Fixture QA del lotto «innati, sesto giro» (docs/report/fix-innati-6.md).
 */
import { expect } from 'vitest';
import type { Character } from '../../types/character';
import type { QaSpec } from './qaFixtureBuilder';
import { calculateConditionPenalties } from '../conditionModifiers';
import { calculateSkills, getPerceptionMod } from '../sheetStats';
import { getArmorPenalties } from '../armorPenalties';
import { getInitiativeCheck } from '../initiativeSkill';
import { listOptionalRollModifiers } from '../situationalEffects';
import { generalPanelModifiers } from '../weaponOptionalModifiers';
import { setSituationToggle } from '../situationalToggles';
import { recalculateCharacter } from '../characterRecalculator';

/** Il numero dell'iniziativa con quella statistica, senza spunte */
const initiative = (c: Character, skill: string) => {
    const none = calculateConditionPenalties([]);
    return getInitiativeCheck(c, getPerceptionMod(c, none), calculateSkills(c, none, getArmorPenalties(0, null)), skill).modifier;
};

export const QA_SPECS_INNATI6: QaSpec[] = [
    {
        file: 'I6a-goloma-sorveglianza-L8', no: 945, name: 'Goloma Sorveglianza QA L8', cls: 'Fighter', level: 8, ancestry: 'Goloma',
        note: 'Ambush Awareness (sempre applicato con la Percezione) e Overwatch Dedication (interruttore del campo di sorveglianza): +2 all\'iniziativa solo con la Percezione, niente con Furtività',
        feats: [
            { feat: 'Ambush Awareness', slot: 'ancestry', level: 5 },
            { feat: 'Overwatch Dedication', level: 2 },
        ],
        effective: ['Ambush Awareness', 'Overwatch Dedication'],
        check: c => {
            const field = recalculateCharacter(setSituationToggle(c, 'self:effect:overwatch-field', true));
            // Guerriero 8°: Percezione da maestro (6 + 8) + Saggezza 16 (+3) = 17, +2 di Ambush Awareness = 19; Furtività senza addestramento = Destrezza 14 (+2)
            // Con il campo di sorveglianza resta 19: due bonus di circostanza non si sommano
            expect([initiative(c, 'perception'), initiative(field, 'perception')]).toEqual([19, 19]);
            expect([initiative(c, 'stealth'), initiative(field, 'stealth')]).toEqual([2, 2]);
            // Nessuna spunta del talento tra i modificatori opzionali: il bonus è già nel numero
            expect(generalPanelModifiers(listOptionalRollModifiers(c)).map(m => m.name)).not.toContain('Ambush Awareness');
        },
    },
];
