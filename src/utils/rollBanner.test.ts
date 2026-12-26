import { describe, it, expect } from 'vitest';
import { rollBanner, naturalWithoutDegree } from './rollBanner';
import { checkRollOutcome, buildCheckRollDegree } from './checkRollDegree';
import { resolveDegree, type DegreeAdjustmentRule } from './degreeOfSuccess';

const savage: DegreeAdjustmentRule[] = [{ label: 'Savage Critical', adjustments: { success: 'to-critical-success' }, when: { natural: 19 } }];
/** A d20 attack roll the way the dice window builds it: isCritSuccess from the die alone (critOnNatural 19), 1 = fumble */
const roll = (d20: number) => ({ isCritSuccess: d20 >= 19, isCritFailure: d20 === 1, rolls: [{ sides: 20, count: 1, results: [d20] }] });
const degreeOf = (total: number, d20: number, ac: number) => checkRollOutcome({ total, d20 }, buildCheckRollDegree([], 'ac', savage), ac)!.degree;

describe('banner critico: segue l\'esito contro la CA digitata (L-K16-3b-3)', () => {
    it('senza CA il banner segue il solo d20 come prima (19 con soglia 19 = critico, 1 = fallimento critico)', () => {
        expect(rollBanner(roll(19), null)).toMatchObject({ crit: true, fail: false, d20: 19 });
        expect(rollBanner(roll(19), undefined)).toMatchObject({ crit: true });
        expect(rollBanner(roll(1), null)).toMatchObject({ crit: false, fail: true, d20: 1 });
        expect(rollBanner(roll(12), null)).toMatchObject({ crit: false, fail: false });
    });

    it('B465: senza CA il 20 e l\'1 naturali non sono «critici»: byDie e naturalWithoutDegree', () => {
        expect(rollBanner(roll(1), null).byDie).toBe(true);
        expect(rollBanner(roll(1), 0).byDie).toBe(false);
        expect(naturalWithoutDegree(roll(1))).toBe(1);
        expect(naturalWithoutDegree(roll(20))).toBe(20);
        // 19 con Keen Flair / Savage Critical (soglia allargata, flag critico dal solo dado) senza CA: neutro come il 20
        expect(naturalWithoutDegree(roll(19))).toBe(19);
        expect(naturalWithoutDegree(roll(12))).toBeUndefined();
        expect(naturalWithoutDegree({ ...roll(19), outcomeDegree: 3 })).toBeUndefined();
        expect(naturalWithoutDegree({ ...roll(1), outcomeDegree: 0 })).toBeUndefined(); // con CD il grado decide
        expect(naturalWithoutDegree({ ...roll(20), outcomeDegree: 3 })).toBeUndefined();
        expect(naturalWithoutDegree({ ...roll(1), rolls: [{ sides: 20, count: 2, results: [1, 5] }] })).toBeUndefined();
        // 1d20 + un altro dado: il d20 resta singolo come per i flag
        expect(naturalWithoutDegree({ ...roll(1), rolls: [{ sides: 20, count: 1, results: [1] }, { sides: 4, count: 1, results: [3] }] })).toBe(1);
    });

    it('19 con Savage Critical che non raggiunge la CA: fallimento, nessun banner critico', () => {
        const degree = degreeOf(15, 19, 20);
        expect(degree).toBe(1);
        expect(rollBanner(roll(19), degree)).toMatchObject({ crit: false, fail: false, d20: 19 });
    });

    it('19 che colpisce con Savage Critical: successo critico (grado alzato) e banner critico', () => {
        const degree = degreeOf(21, 19, 20);
        expect(degree).toBe(3);
        expect(rollBanner(roll(19), degree)).toMatchObject({ crit: true, fail: false, d20: 19 });
        // senza la regola lo stesso tiro è un successo semplice: niente banner
        expect(rollBanner(roll(19), resolveDegree({ total: 21, natural: 19, dc: 20 }, []).degree)).toMatchObject({ crit: false });
    });

    it('20 naturale che non basta: con la CA il fallimento di due gradi non mostra il critico; l\'1 naturale che resta successo non mostra il fallimento critico', () => {
        // totale 5 contro CA 20: sotto di 15 = fallimento critico, il 20 naturale lo porta a fallimento
        const missed = resolveDegree({ total: 5, natural: 20, dc: 20 }, []).degree;
        expect(missed).toBe(1);
        expect(rollBanner({ ...roll(20), isCritSuccess: true }, missed)).toMatchObject({ crit: false, fail: false });
        // totale 35 contro CA 20 = critico, l'1 naturale lo porta a successo
        const lucky = resolveDegree({ total: 35, natural: 1, dc: 20 }, []).degree;
        expect(lucky).toBe(2);
        expect(rollBanner(roll(1), lucky)).toMatchObject({ crit: false, fail: false });
    });

    it('il grado 0 e 3 dell\'esito accendono i banner, anche senza 20/1 naturale (+10 / −10 sulla CA)', () => {
        expect(rollBanner(roll(12), 3)).toMatchObject({ crit: true, d20: 12 });
        expect(rollBanner(roll(12), 0)).toMatchObject({ fail: true, d20: 12 });
        expect(rollBanner({ isCritSuccess: false, isCritFailure: false, rolls: [{ sides: 20, count: 2, results: [3, 4] }] }, 2)).toMatchObject({ crit: false, fail: false, d20: undefined });
    });
});
