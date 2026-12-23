import { describe, expect, it } from 'vitest';
import { localizeFoundryOptionLabel } from './featChoiceLabels';

const t = (k: string) => k;
const getName = (e: { name: string }) => e.name;
const S = 'PF2E.SpecificRule';

// B20: Pugno da un Pollice mostrava «Two»/«Three» (chiave Foundry spezzata) anche in italiano
describe('B20: opzioni numeriche delle scelte dei talenti', () => {
    it('Pugno da un Pollice: «Due»/«Tre» in IT, «Two»/«Three» in EN', () => {
        expect(localizeFoundryOptionLabel(`${S}.Actions.TwoActions`, 'it', t, getName)).toBe('Due');
        expect(localizeFoundryOptionLabel(`${S}.Actions.ThreeActions`, 'it', t, getName)).toBe('Tre');
        expect(localizeFoundryOptionLabel(`${S}.Actions.TwoActions`, 'en', t, getName)).toBe('Two');
        expect(localizeFoundryOptionLabel(`${S}.Actions.ThreeActions`, 'en', t, getName)).toBe('Three');
    });
    it('«Rango N»: tutti e dieci i ranghi, con il numero giusto in IT («Rango 1»…«Rango 10») e in EN («1st rank»…)', () => {
        const names = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
        const en = ['1st rank', '2nd rank', '3rd rank', '4th rank', '5th rank', '6th rank', '7th rank', '8th rank', '9th rank', '10th rank'];
        names.forEach((n, i) => {
            expect(localizeFoundryOptionLabel(`${S}.SpellRank.${n}`, 'it', t, getName), n).toBe(`Rango ${i + 1}`);
            expect(localizeFoundryOptionLabel(`${S}.SpellRank.${n}`, 'en', t, getName), n).toBe(en[i]);
        });
    });
    it('numeri, bonus e ranghi degli incantesimi hanno testo in entrambe le lingue', () => {
        const keys = ['Numbers.One', 'Numbers.Two', 'Numbers.Three', 'Numbers.Four', 'BonusLabel.PlusOne', 'BonusLabel.PlusTwo', 'BonusLabel.PlusThree',
            'SpellRank.First', 'SpellRank.Fourth', 'SpellRank.Tenth', 'Exemplar.MatedBirdsInPairedFlight.Single', 'Exemplar.MatedBirdsInPairedFlight.Pair'];
        for (const k of keys) {
            expect(localizeFoundryOptionLabel(`${S}.${k}`, 'it', t, getName), k).toBeTruthy();
            expect(localizeFoundryOptionLabel(`${S}.${k}`, 'en', t, getName), k).toBeTruthy();
        }
        expect(localizeFoundryOptionLabel(`${S}.Numbers.Two`, 'it', t, getName)).toBe('Due');
    });
});
