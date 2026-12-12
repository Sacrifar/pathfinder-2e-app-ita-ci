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
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from '../optionalRollStore';
import { setSituationToggle } from '../situationalToggles';
import { recalculateCharacter } from '../characterRecalculator';

/** Il numero dell'iniziativa con quella statistica e le spunte con quel nome accese */
const initiative = (c: Character, skill: string, ticked?: string) => {
    const none = calculateConditionPenalties([]);
    clearArmedModifiers();
    listOptionalRollModifiers(c).filter(m => m.name === ticked).forEach(m => setArmedModifier(m, true));
    const { modifier, selectors, existingBonuses } = getInitiativeCheck(c, getPerceptionMod(c, none), calculateSkills(c, none, getArmorPenalties(0, null)), skill);
    const total = applyArmedModifiers(selectors, modifier, existingBonuses).modifier;
    clearArmedModifiers();
    return total;
};

export const QA_SPECS_INNATI6: QaSpec[] = [
    {
        file: 'I6a-goloma-sorveglianza-L8', no: 945, name: 'Goloma Sorveglianza QA L8', cls: 'Fighter', level: 8, ancestry: 'Goloma',
        note: 'Ambush Awareness (spunta sul tiro) e Overwatch Dedication (interruttore del campo di sorveglianza): +2 all\'iniziativa solo con la Percezione, niente con Furtività',
        feats: [
            { feat: 'Ambush Awareness', slot: 'ancestry', level: 5 },
            { feat: 'Overwatch Dedication', level: 2 },
        ],
        effective: ['Ambush Awareness', 'Overwatch Dedication'],
        check: c => {
            const field = recalculateCharacter(setSituationToggle(c, 'self:effect:overwatch-field', true));
            const perception = initiative(c, 'perception');
            const stealth = initiative(c, 'stealth');
            // i numeri delle ricette «Da ricontrollare nel browser»: Percezione liscia, con la spunta, con il campo, con entrambi (due bonus di circostanza: uno solo)
            expect([perception, initiative(c, 'perception', 'Ambush Awareness'), initiative(field, 'perception'), initiative(field, 'perception', 'Ambush Awareness')])
                .toEqual([perception, perception + 2, perception + 2, perception + 2]);
            expect([initiative(c, 'stealth', 'Ambush Awareness'), initiative(field, 'stealth'), initiative(field, 'stealth', 'Ambush Awareness')]).toEqual([stealth, stealth, stealth]);
            // Guerriero 8°: Percezione da maestro (6 + 8) + Saggezza 16 (+3) = 17; Furtività senza addestramento = Destrezza 14 (+2)
            expect([perception, stealth]).toEqual([17, 2]);
            // la spunta sta nel pannello «Effetti situazionali», tra i modificatori opzionali per un tiro (ricetta 1)
            expect(generalPanelModifiers(listOptionalRollModifiers(c)).map(m => m.name)).toContain('Ambush Awareness');
        },
    },
];
