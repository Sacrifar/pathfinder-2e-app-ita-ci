import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { canAfford, currencyToGold, deductCurrency } from './currency';

const who = (currency: { pp: number; gp: number; sp: number; cp: number }) => ({ currency }) as unknown as Character;

describe('currencyToGold / canAfford (1 mp = 10 mo)', () => {
    // QA E1-6: pagando 0,2 mo con 15 mo il resto tornava come 1 mp, 4 mo e 8 ma. Un acquisto segue la regola della spesa rapida
    // (currencySpend.ts, decisione dell'utente 2026-11-20): si paga con le monete del prezzo, si cambia la più vicina tra le più grandi
    // e il resto resta nelle monete piccole; le altre non si toccano
    it.each([
        ['0,2 mo con 15 mo: una sola mo cambiata', { pp: 0, gp: 15, sp: 0, cp: 0 }, 0.2, { pp: 0, gp: 14, sp: 8, cp: 0 }],
        ['1 mo con 5 mp e 10 mo: le mp restano', { pp: 5, gp: 10, sp: 0, cp: 0 }, 1, { pp: 5, gp: 9, sp: 0, cp: 0 }],
        ['0,5 mo con 1 mp: cambio in due passi, il resto in mo e ma', { pp: 1, gp: 0, sp: 0, cp: 0 }, 0.5, { pp: 0, gp: 9, sp: 5, cp: 0 }],
        ['1,25 mo con 15 mo', { pp: 0, gp: 15, sp: 0, cp: 0 }, 1.25, { pp: 0, gp: 13, sp: 7, cp: 5 }],
        ['15 mo con 2 mp: il resto in mo', { pp: 2, gp: 0, sp: 0, cp: 0 }, 15, { pp: 0, gp: 5, sp: 0, cp: 0 }],
        ['250 mo con 30 mp e 3 mo', { pp: 30, gp: 3, sp: 0, cp: 0 }, 250, { pp: 5, gp: 3, sp: 0, cp: 0 }],
        ['1 mo con sole mr: si usano le più piccole', { pp: 0, gp: 0, sp: 0, cp: 120 }, 1, { pp: 0, gp: 0, sp: 0, cp: 20 }],
        ['le monete d’argento in più non diventano d’oro', { pp: 0, gp: 3, sp: 25, cp: 0 }, 1, { pp: 0, gp: 2, sp: 25, cp: 0 }],
    ])('%s', (_name, purse, cost, left) => {
        expect(deductCurrency(who(purse), cost)).toEqual(left);
    });

    // Un acquisto non dà soldi: scendere di runa costa 0 (RuneDowngradeCost.test.tsx), e un costo di zero o meno non tocca il borsellino
    it.each([0, -14.5, -3100])('zero o meno (%s): borsellino invariato', cost => {
        expect(deductCurrency(who({ pp: 0, gp: 30, sp: 12, cp: 0 }), cost)).toEqual({ pp: 0, gp: 30, sp: 12, cp: 0 });
    });

    it('un acquisto che il totale non copre è rifiutato', () => {
        expect(deductCurrency(who({ pp: 0, gp: 1, sp: 0, cp: 0 }), 1.01)).toBeNull();
    });

    it('1 mp vale 10 mo', () => {
        expect(currencyToGold({ pp: 1, gp: 0, sp: 0, cp: 0 })).toBe(10);
        expect(currencyToGold({ pp: 0, gp: 1, sp: 10, cp: 100 })).toBe(3);
    });
    it('1 mp contro un oggetto da 50 mo: non acquistabile', () => {
        expect(canAfford(who({ pp: 1, gp: 0, sp: 0, cp: 0 }), 50)).toBe(false);
    });
    it('5 mp + 1 mo contro 51 mo: acquistabile', () => {
        expect(canAfford(who({ pp: 5, gp: 1, sp: 0, cp: 0 }), 51)).toBe(true);
    });
});
