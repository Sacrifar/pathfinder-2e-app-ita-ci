/**
 * Fixture QA del lotto «innati, settimo giro» (docs/report/fix-innati-7.md).
 */
import { expect } from 'vitest';
import type { Character } from '../../types/character';
import type { QaSpec } from './qaFixtureBuilder';
import { calculateConditionPenalties } from '../conditionModifiers';
import { calculateSkills, getPerceptionMod } from '../sheetStats';
import { getArmorPenalties } from '../armorPenalties';
import { getInitiativeCheck } from '../initiativeSkill';
import { listOptionalRollModifiers } from '../situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from '../optionalRollStore';
import { getEffectByName } from '../../data/effectLibrary';
import { activateLibraryEffect } from '../compositionDuration';
import { createActiveEffect } from '../effectInstances';
import { recalculateCharacter } from '../characterRecalculator';

/** L'iniziativa con quella statistica; con `ticked` le spunte sul tiro di quelle fonti accese */
export const initiative = (c: Character, stat: string, ...ticked: string[]) => {
    const none = calculateConditionPenalties([]);
    const { modifier, selectors, existingBonuses } = getInitiativeCheck(c, getPerceptionMod(c, none), calculateSkills(c, none, getArmorPenalties(0, null)), stat);
    clearArmedModifiers();
    listOptionalRollModifiers(c).filter(m => ticked.includes(m.source)).forEach(m => setArmedModifier(m, true));
    const total = applyArmedModifiers(selectors, modifier, existingBonuses).modifier;
    clearArmedModifiers();
    return total;
};

export const QA_SPECS_INNATI7: QaSpec[] = [
    {
        file: 'I7a-kholo-evaso-L8', no: 946, name: 'Kholo Evaso QA L8', cls: 'Fighter', level: 8, ancestry: 'Kholo', heritage: 'Ant Kholo', background: 'Escaped from Time',
        note: 'Iniziativa: +1 sempre con Inganno (Ant Kholo), +2 sempre con Occultismo (Evaso dal Tempo); Cannocchiale della Vedetta (+1) è una spunta sulla sola Percezione, il +2 di Zerk è dello Stadio 1 tra gli effetti',
        items: [{ name: 'Zerk', kind: 'gear' }, { name: 'Lookout\'s Spyglass', kind: 'gear' }],
        check: c => {
            // Guerriero 8°: Percezione da maestro (6 + 8) + Saggezza 12 (+1) = 15; Inganno addestrato (2 + 8) + Carisma 10 = 10, +1 di Ant Kholo;
            // Occultismo addestrato 10 + Intelligenza 12 (+1) = 11, +2 di Evaso dal Tempo; Furtività senza addestramento = Destrezza 18 (+4)
            expect([initiative(c, 'perception'), initiative(c, 'deception'), initiative(c, 'occultism'), initiative(c, 'stealth')]).toEqual([15, 11, 13, 4]);
            expect([initiative(c, 'perception', 'Lookout\'s Spyglass'), initiative(c, 'occultism', 'Lookout\'s Spyglass')]).toEqual([16, 13]);
            // La dose da sola non dà niente: il +2 di oggetto è dello Stadio 1 acceso, e solo con la Percezione
            expect(listOptionalRollModifiers(c).filter(m => m.source === 'Zerk')).toEqual([]);
            const def = getEffectByName('Zerk (Stage 1)')!;
            const dosed = recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def, 'qa-zerk')));
            expect([initiative(dosed, 'perception'), initiative(dosed, 'deception')]).toEqual([17, 11]);
            // Due bonus di oggetto non si sommano: vale il maggiore
            expect(initiative(dosed, 'perception', 'Lookout\'s Spyglass')).toBe(17);
            // Di Kholo Formica resta solo la spunta su Mentire: sullo stesso tipo (circostanza) non aggiunge niente all'iniziativa con Inganno
            expect(listOptionalRollModifiers(c).filter(m => m.source === 'Ant Kholo').map(m => [m.bonus, m.selectors, m.conditions])).toEqual([[1, ['skill-deception'], ['action:lie']]]);
            expect(initiative(c, 'deception', 'Ant Kholo')).toBe(11);
        },
    },
];
