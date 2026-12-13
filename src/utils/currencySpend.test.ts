import { describe, expect, it } from 'vitest';
import { receiveCoins, spendCoins, type Coins } from './currencySpend';

const c = (pp: number, gp: number, sp: number, cp: number): Coins => ({ pp, gp, sp, cp });
const ok = (r: ReturnType<typeof spendCoins>) => { if (!r.ok) throw new Error('atteso ok'); return r.currency; };

describe('spendCoins / receiveCoins', () => {
    it('spende dalla moneta scelta senza toccare le altre', () => {
        expect(ok(spendCoins(c(1, 5, 7, 9), 'sp', 3))).toEqual(c(1, 5, 4, 9));
    });
    it('1 mo, spendi 5 ma: rompe la mo e rende 5 ma (non 9)', () => {
        expect(ok(spendCoins(c(0, 1, 0, 0), 'sp', 5))).toEqual(c(0, 0, 5, 0));
    });
    it('1 mo, spendi 1 mr: rende 9 ma e 9 mr', () => {
        expect(ok(spendCoins(c(0, 1, 0, 0), 'cp', 1))).toEqual(c(0, 0, 9, 9));
    });
    it('cambio di un passo: 0 ma e 1 mo, spendi 5 ma → 5 ma e 0 mo', () => {
        expect(ok(spendCoins(c(0, 1, 0, 0), 'sp', 5))).toEqual(c(0, 0, 5, 0));
    });
    it('cambio di due passi: solo 1 mp, spendi 5 ma → 9 mo e 5 ma', () => {
        expect(ok(spendCoins(c(1, 0, 0, 0), 'sp', 5))).toEqual(c(0, 9, 5, 0));
    });
    it('cambio di due passi: 1 mp e 3 mo, spendi 5 ma → rompe la mo (la più vicina), non la mp', () => {
        expect(ok(spendCoins(c(1, 3, 0, 0), 'sp', 5))).toEqual(c(1, 2, 5, 0));
    });
    it('totale insufficiente (anche con monete più grandi): blocca', () => {
        expect(spendCoins(c(0, 0, 4, 9), 'gp', 1)).toEqual({ ok: false, reason: 'insufficient' });
    });
    it('importo enorme: risultato immediato e corretto', () => {
        const r = ok(spendCoins(c(300000000, 0, 0, 0), 'cp', 123456789));
        expect(r).toEqual(c(299876543, 2, 1, 1)); // 300000000 mp − 123456789 mr
        expect(r.pp * 1000 + r.gp * 100 + r.sp * 10 + r.cp).toBe(300000000 * 1000 - 123456789);
    });
    it('usa prima la moneta scelta, poi rompe la più grande', () => {
        expect(ok(spendCoins(c(0, 2, 3, 0), 'sp', 5))).toEqual(c(0, 1, 8, 0));
    });
    it('se le più grandi non bastano usa le più piccole', () => {
        expect(ok(spendCoins(c(0, 0, 0, 120), 'sp', 12))).toEqual(c(0, 0, 0, 0));
    });
    it('importo superiore al totale: blocca e non modifica nulla', () => {
        const start = c(0, 1, 0, 0);
        expect(spendCoins(start, 'gp', 2)).toEqual({ ok: false, reason: 'insufficient' });
        expect(start).toEqual(c(0, 1, 0, 0));
    });
    it('spesa esatta del totale azzera il borsellino', () => {
        expect(ok(spendCoins(c(1, 0, 0, 0), 'gp', 10))).toEqual(c(0, 0, 0, 0));
    });
    it('ricevi somma solo alla moneta scelta', () => {
        expect(receiveCoins(c(0, 1, 2, 3), 'gp', 4)).toEqual(c(0, 5, 2, 3));
    });
});
