import { describe, expect, it } from 'vitest';
import { applyStatsOp } from '../services/gmCombatantStats';
import { hpBarBand, hpBarPercent, hpQuickOperation, isHpStep, signedHpText } from './gmTrackerRow';

const stats = { hp: { value: 20, max: 30, temp: 0 }, ac: 16 };

describe('signedHpText', () => {
    it('un numero semplice prende il segno del pulsante', () => {
        expect(signedHpText('7', '-')).toBe('-7');
        expect(signedHpText(' 12 ', '+')).toBe('+12');
    });
    it('testo gia\' con segno, «=», espressione o vuoto: i pulsanti non indovinano', () => {
        for (const text of ['', '-7', '+4', '=12', '30-4', 'abc', '3.5']) expect(signedHpText(text, '-')).toBeNull();
    });
});

describe('hpQuickOperation', () => {
    it('«7» + «−» toglie 7 PF, «5» + «+» ne cura 5', () => {
        const damage = hpQuickOperation(stats, '7', '-');
        expect(damage).not.toBeNull();
        expect(applyStatsOp(stats, damage!)?.hp?.value).toBe(13);
        const heal = hpQuickOperation(stats, '5', '+');
        expect(applyStatsOp(stats, heal!)?.hp?.value).toBe(25);
    });
    it('la cura non supera il massimo, il danno non scende sotto 0', () => {
        expect(applyStatsOp(stats, hpQuickOperation(stats, '99', '+')!)?.hp?.value).toBe(30);
        expect(applyStatsOp(stats, hpQuickOperation(stats, '99', '-')!)?.hp?.value).toBe(0);
    });
    it('il danno si scarica prima sui PF temporanei', () => {
        const withTemp = { hp: { value: 20, max: 30, temp: 5 } };
        const after = applyStatsOp(withTemp, hpQuickOperation(withTemp, '8', '-')!);
        expect(after?.hp).toEqual({ value: 17, max: 30, temp: 0 });
    });
    it('campo vuoto: «−» toglie 1 PF, «+» ne cura 1 (passo singolo)', () => {
        const small = { hp: { value: 5, max: 6, temp: 0 } };
        expect(applyStatsOp(small, hpQuickOperation(small, '', '-')!)?.hp?.value).toBe(4);
        expect(applyStatsOp(small, hpQuickOperation(small, '  ', '+')!)?.hp?.value).toBe(6);
    });
    it('campo vuoto: la cura non supera il massimo e il danno scala prima i PF temporanei', () => {
        const full = { hp: { value: 6, max: 6, temp: 0 } };
        const op = hpQuickOperation(full, '', '+');
        expect(op === null || applyStatsOp(full, op)?.hp?.value === 6).toBe(true);
        const withTemp = { hp: { value: 5, max: 6, temp: 2 } };
        expect(applyStatsOp(withTemp, hpQuickOperation(withTemp, '', '-')!)?.hp).toEqual({ value: 5, max: 6, temp: 1 });
    });
    it('campo con «3»: «−» toglie 3 PF (comportamento invariato)', () => {
        const small = { hp: { value: 5, max: 6, temp: 0 } };
        expect(applyStatsOp(small, hpQuickOperation(small, '3', '-')!)?.hp?.value).toBe(2);
    });
    it('senza PF nessuna operazione, nemmeno a campo vuoto', () => {
        expect(hpQuickOperation({ ac: 14 }, '', '-')).toBeNull();
        expect(hpQuickOperation({ ac: 14 }, '', '+')).toBeNull();
    });
    it('isHpStep: solo il campo vuoto o di soli spazi', () => {
        expect(isHpStep('')).toBe(true);
        expect(isHpStep('   ')).toBe(true);
        expect(isHpStep('0')).toBe(false);
    });
    it('nessuna operazione: testo non numerico o 0, oppure danno a chi non ha PF', () => {
        expect(hpQuickOperation(stats, 'abc', '+')).toBeNull();
        expect(hpQuickOperation(stats, '0', '-')).toBeNull();
        expect(hpQuickOperation({ ac: 14 }, '4', '-')).toBeNull();
    });
});

describe('barra dei PF', () => {
    it('percentuale dai PF correnti sul massimo, PF temporanei esclusi', () => {
        expect(hpBarPercent({ value: 6, max: 6, temp: 4 })).toBe(100);
        expect(hpBarPercent({ value: 15, max: 30 })).toBe(50);
        expect(hpBarPercent({ value: 1, max: 30 })).toBe(3);
        expect(hpBarPercent({ value: 99, max: 30 })).toBe(100);
    });
    it('senza PF o con massimo non valido: 0, mai NaN', () => {
        expect(hpBarPercent(undefined)).toBe(0);
        expect(hpBarPercent({ value: 0, max: 30 })).toBe(0);
        expect(hpBarPercent({ value: 5, max: 0 })).toBe(0);
        expect(hpBarPercent({ value: Number.NaN, max: 30 })).toBe(0);
    });
    it('la fascia segue la regola della salute mostrata ai giocatori', () => {
        expect(hpBarBand({ value: 30, max: 30 })).toBe('unhurt');
        expect(hpBarBand({ value: 20, max: 30 })).toBe('wounded');
        expect(hpBarBand({ value: 10, max: 30 })).toBe('badly');
        expect(hpBarBand({ value: 5, max: 30 })).toBe('critical');
        expect(hpBarBand({ value: 0, max: 30 })).toBe('downed');
        expect(hpBarBand(undefined)).toBeUndefined();
    });
});
