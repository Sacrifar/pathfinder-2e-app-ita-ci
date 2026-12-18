/** I tiri delle carte delle tattiche preparate e il salto di «Prendere l'Altura» */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getTacticRolls, getWarfareLoreModifier } from './tacticRolls';
import { getTacticLines } from './tacticDC';

const commander = (level: number, extra: Partial<Character> = {}): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName('Commander')!, ...extra }),
    abilityScores: { str: 10, dex: 16, con: 10, int: 18, wis: 10, cha: 10 },
});
const t = (key: string) => key;

describe('tiri delle tattiche', () => {
    it('Balista: Colpo con la competenza marziale, Destrezza e un bonus di oggetto pari a chi aiuta (massimo +4), 10d12 perforanti', () => {
        // Comandante 17: maestro nelle armi marziali (17 + 6) + Destrezza 3
        const rolls = getTacticRolls(commander(17), 'Insta-Ballista', 2);
        expect(rolls.map(r => r.formula)).toEqual(['1d20+28', '10d12']);
        expect(getTacticRolls(commander(17), 'Insta-Ballista', 9)[0].formula).toBe('1d20+30');
    });

    it('Balista con la progressione automatica: la potenza e il bonus di chi aiuta non si sommano', () => {
        const abp = commander(17, { variantRules: { ...createEmptyCharacter().variantRules!, automaticBonusProgression: true } });
        // potenza +3 al 17°: con 1 compagno resta +3, con 4 vale +4
        expect(getTacticRolls(abp, 'Insta-Ballista', 1)[0].formula).toBe('1d20+29');
        expect(getTacticRolls(abp, 'Insta-Ballista', 4)[0].formula).toBe('1d20+30');
    });

    it('Balista con un bonus di oggetto già attivo (mutageno): vale il più alto fra quello e chi aiuta', () => {
        const mutagen = commander(17, { buffs: [{ id: 'quicksilver', name: 'Quicksilver Mutagen', type: 'item', selector: 'ranged-attack', bonus: 3 }] });
        // senza nulla 26; il mutageno +3 vince su 1 compagno, 4 compagni vincono sul mutageno
        expect(getTacticRolls(mutagen, 'Insta-Ballista', 1)[0].formula).toBe('1d20+29');
        expect(getTacticRolls(mutagen, 'Insta-Ballista', 4)[0].formula).toBe('1d20+30');
    });

    it('Rivitalizzazione: 10d6 di cura; Per Talmandor: Conoscenza (Guerra) della scheda', () => {
        expect(getTacticRolls(commander(17), 'Sanguine Revitalization', 1)).toEqual([{ key: 'tactics.use.sanguineHeal', formula: '10d6', shown: '10d6' }]);
        // Conoscenza (Guerra) leggendaria al 17°: 17 + 8 + Intelligenza 4
        expect(getWarfareLoreModifier(commander(17))).toBe(29);
        expect(getTacticRolls(commander(17), 'For Talmandor! For Freedom!', 1)[0].formula).toBe('1d20+29');
        expect(getTacticRolls(commander(17), 'Strike Hard!', 1)).toEqual([]);
    });

    it('Prendere l’Altura: il salto si allunga con Conoscenza (Guerra) leggendaria (15°)', () => {
        expect(getTacticLines(commander(14), 'Take the High Ground', t)).toEqual(['tactics.use.leap']);
        expect(getTacticLines(commander(15), 'Take the High Ground', t)).toEqual(['tactics.use.leapLegendary']);
    });
});
