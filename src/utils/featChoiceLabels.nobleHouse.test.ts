import { describe, expect, it } from 'vitest';
import { localizeFoundryOptionLabel, getChoiceOptionText } from './featChoiceLabels';
import type { FeatChoice } from './featChoiceParsing';

const t = (k: string) => k;
const getName = (e: { name: string }) => e.name;
const KEY = (house: string) => `PF2E.SpecificRule.ChelaxianScion.NobleHouse.${house}.Label`;
const HOUSES = ['Charthagnion', 'Elliendo', 'Henderthane', 'Jeggare', 'Leroung', 'Narikopolus', 'Sarini', 'Thrune'];

// QA giro D (N1): la scelta della casata della Dedica Chelaxian Scion mostrava otto volte «Label» (ultimo pezzo della chiave Foundry)
describe('N1: casate di Chelaxian Scion', () => {
    it('ogni casata ha il suo nome proprio in italiano e in inglese', () => {
        for (const house of HOUSES) {
            expect(localizeFoundryOptionLabel(KEY(house), 'it', t, getName), house).toBe(house);
            expect(localizeFoundryOptionLabel(KEY(house), 'en', t, getName), house).toBe(house);
        }
    });
    it('anche il ripiego generico non restituisce mai «Label»', () => {
        const choice = { flag: 'house', prompt: 'x', type: 'string', options: HOUSES.map(h => ({ label: KEY(h), value: h.toLowerCase() })) } as unknown as FeatChoice;
        for (const house of HOUSES) {
            expect(getChoiceOptionText(house.toLowerCase(), choice, t), house).toBe(house);
        }
    });
});
