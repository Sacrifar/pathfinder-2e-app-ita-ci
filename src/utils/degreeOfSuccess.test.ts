import { describe, expect, it } from 'vitest';
import {
    adjustDegree, applyAmount, degreeFromRoll, describeDegreeWhen, effectiveApplied, parseDegreeAdjustmentRecord, resolveDegree,
    type DegreeAdjustmentRule,
} from './degreeOfSuccess';

const rule = (label: string, adjustments: DegreeAdjustmentRule['adjustments']): DegreeAdjustmentRule => ({ label, adjustments });
const EMOTIONLESS = rule('Emotionless', { success: 'one-degree-better' });

describe('degreeFromRoll', () => {
    it('confronta il totale con la CD a passi di 10', () => {
        expect(degreeFromRoll(25, 15, 10)).toBe(3);
        expect(degreeFromRoll(24, 15, 10)).toBe(2);
        expect(degreeFromRoll(15, 15, 10)).toBe(2);
        expect(degreeFromRoll(14, 15, 10)).toBe(1);
        expect(degreeFromRoll(6, 15, 10)).toBe(1);
        expect(degreeFromRoll(5, 15, 10)).toBe(0);
    });
    it('un 20 naturale migliora di un grado, un 1 naturale peggiora (Player Core, Checks)', () => {
        expect(degreeFromRoll(18, 15, 20)).toBe(3); // successo -> critico
        expect(degreeFromRoll(12, 15, 20)).toBe(2); // fallimento -> successo
        expect(degreeFromRoll(18, 15, 1)).toBe(1); // successo -> fallimento
        expect(degreeFromRoll(30, 15, 1)).toBe(2); // critico -> successo
    });
    it('con una CD molto alta un 20 naturale può dare solo un successo o persino un fallimento', () => {
        expect(degreeFromRoll(25, 40, 20)).toBe(1); // 15 sotto la CD: fallimento critico -> fallimento
        expect(degreeFromRoll(35, 40, 20)).toBe(2); // fallimento -> successo
    });
    it('1 naturale con un modificatore enorme: critico -> successo, non fallimento', () => {
        expect(degreeFromRoll(40, 15, 1)).toBe(2);
    });
    it('il grado non esce da 0..3 con 20 e 1 naturali', () => {
        expect(degreeFromRoll(40, 15, 20)).toBe(3);
        expect(degreeFromRoll(1, 40, 1)).toBe(0);
    });
});

describe('applyAmount', () => {
    it('relativo con limiti, assoluto con to-*', () => {
        expect(applyAmount(2, 'one-degree-better')).toBe(3);
        expect(applyAmount(3, 'one-degree-better')).toBe(3);
        expect(applyAmount(1, 'two-degrees-better')).toBe(3);
        expect(applyAmount(0, 'one-degree-worse')).toBe(0);
        expect(applyAmount(2, 'two-degrees-worse')).toBe(0);
        expect(applyAmount(3, 'to-success')).toBe(2);
        expect(applyAmount(0, 'to-failure')).toBe(1);
        expect(applyAmount(2, 'to-critical-failure')).toBe(0);
    });
});

describe('adjustDegree', () => {
    it('Emotionless: successo -> successo critico, il resto invariato', () => {
        expect(adjustDegree(2, [EMOTIONLESS])).toMatchObject({ degree: 3, unadjusted: 2, applied: { label: 'Emotionless' } });
        expect(adjustDegree(1, [EMOTIONLESS])).toMatchObject({ degree: 1, applied: null });
        expect(adjustDegree(0, [EMOTIONLESS])).toMatchObject({ degree: 0, applied: null });
        expect(adjustDegree(3, [EMOTIONLESS])).toMatchObject({ degree: 3, applied: null });
    });
    it('senza regole il grado non cambia', () => {
        expect(adjustDegree(1, [])).toEqual({ degree: 1, unadjusted: 1, applied: null });
    });
    it('to-critical-success dal solo successo', () => {
        const juggernaut = rule('Juggernaut', { success: 'to-critical-success' });
        expect(adjustDegree(2, [juggernaut]).degree).toBe(3);
        expect(adjustDegree(1, [juggernaut]).degree).toBe(1);
    });
    it('fallimento critico -> fallimento (Greater Juggernaut / to-failure)', () => {
        expect(adjustDegree(0, [rule('Fortress of Will', { criticalFailure: 'to-failure' })]).degree).toBe(1);
        expect(adjustDegree(0, [rule('Greater Resolve', { criticalFailure: 'one-degree-better' })]).degree).toBe(1);
    });
    it('«un grado migliore» su un successo critico non si sceglie e lascia il posto a un\'altra regola', () => {
        const all = rule('Tutto +1', { all: 'one-degree-better' });
        const crit = rule('Crit giù', { criticalSuccess: 'to-success' });
        expect(adjustDegree(3, [all]).applied).toBeNull();
        expect(adjustDegree(3, [all, crit])).toMatchObject({ degree: 2, applied: { label: 'Crit giù' } });
    });
    it('«un grado peggiore» su un fallimento critico non si sceglie', () => {
        expect(adjustDegree(0, [rule('Maledizione', { all: 'one-degree-worse' })]).degree).toBe(0);
    });
    it('Even-Tempered Tanuki: failure -> to-critical-failure e success -> to-critical-success', () => {
        const tanuki = rule('Tanuki', { failure: 'to-critical-failure', success: 'to-critical-success' });
        expect(adjustDegree(1, [tanuki]).degree).toBe(0);
        expect(adjustDegree(2, [tanuki]).degree).toBe(3);
    });
    it('più regole: si applica un solo aggiustamento, mai due passi', () => {
        const a = rule('A', { success: 'one-degree-better' });
        const b = rule('B', { success: 'one-degree-better' });
        const r = adjustDegree(2, [a, b]);
        expect(r.degree).toBe(3);
        // la seconda regola con lo stesso esito sovrascrive la prima (Foundry): il nome è l'ultimo
        expect(r.applied?.label).toBe('B');
        // da fallimento, due «un grado migliore» sull'esito fallimento non portano a successo critico
        const f = adjustDegree(1, [rule('A', { failure: 'one-degree-better' }), rule('B', { failure: 'one-degree-better' })]);
        expect(f.degree).toBe(2);
    });
    it('`all` ha la precedenza sulle regole per esito', () => {
        const r = adjustDegree(2, [rule('Esito', { success: 'to-critical-success' }), rule('Tutto', { all: 'one-degree-worse' })]);
        expect(r.degree).toBe(1);
        expect(r.applied?.label).toBe('Tutto');
    });
    it('una regola che non cambia nulla (to-success su un successo) non risulta applicata', () => {
        const r = adjustDegree(2, [rule('X', { success: 'to-success' })]);
        expect(r.degree).toBe(2);
        expect(effectiveApplied(r)).toBeNull();
    });
});

describe('resolveDegree: il d20 naturale vale prima della regola', () => {
    it('Emotionless con un fallimento che un 20 naturale porta a successo: poi la regola lo porta a critico', () => {
        // totale 12 contro CD 15 = fallimento; il 20 naturale lo rende successo; Emotionless lo rende critico
        expect(resolveDegree({ total: 12, natural: 20, dc: 15 }, [EMOTIONLESS])).toMatchObject({ unadjusted: 2, degree: 3 });
    });
    it('1 naturale su un successo: diventa fallimento prima della regola, che non lo tocca più', () => {
        const r = resolveDegree({ total: 18, natural: 1, dc: 15 }, [EMOTIONLESS]);
        expect(r).toMatchObject({ unadjusted: 1, degree: 1, applied: null });
    });
    it('successo contro la CD senza naturale: Emotionless dà il critico', () => {
        expect(resolveDegree({ total: 17, natural: 10, dc: 15 }, [EMOTIONLESS]).degree).toBe(3);
    });
    it('20 naturale che porta già al critico: la regola «success» non si applica', () => {
        const r = resolveDegree({ total: 18, natural: 20, dc: 15 }, [EMOTIONLESS]);
        expect(r).toMatchObject({ unadjusted: 3, degree: 3, applied: null });
    });
});

describe('describeDegreeWhen: la condizione sul tiro in parole', () => {
    it('Ageless Patience: «solo con 1 naturale e totale ≥ CD−9» in italiano e inglese', () => {
        expect(describeDegreeWhen({ natural: 1, deltaGte: -9 }, 'it')).toBe('solo con 1 naturale e totale ≥ CD−9');
        expect(describeDegreeWhen({ natural: 1, deltaGte: -9 }, 'en')).toBe('only with natural 1 and total ≥ DC−9');
    });
    it('delta positivo o zero, esito, nessuna condizione', () => {
        expect(describeDegreeWhen({ deltaLte: 2 }, 'it')).toBe('solo con totale ≤ CD+2');
        // «ed» davanti a «esito», «e» davanti alle altre parole; in inglese sempre «and»
        expect(describeDegreeWhen({ deltaGte: 0, outcome: 'criticalSuccess' }, 'it')).toBe('solo con totale ≥ CD ed esito: successo critico');
        expect(describeDegreeWhen({ natural: 1, deltaGte: -9, outcome: 'failure' }, 'it')).toBe('solo con 1 naturale e totale ≥ CD−9 ed esito: fallimento');
        expect(describeDegreeWhen({ deltaGte: 0, outcome: 'criticalSuccess' }, 'en')).toBe('only with total ≥ DC and outcome: critical success');
        expect(describeDegreeWhen(undefined, 'it')).toBe('');
        expect(describeDegreeWhen({}, 'en')).toBe('');
    });
});

describe('resolveDegree: condizioni sul tiro (when: natural, deltaGte, deltaLte, outcome)', () => {
    const SAVAGE: DegreeAdjustmentRule = { label: 'Savage Critical', adjustments: { success: 'to-critical-success' }, when: { natural: 19 } };
    const PATIENCE: DegreeAdjustmentRule = { label: 'Ageless Patience', adjustments: { all: 'one-degree-better' }, when: { natural: 1, deltaGte: -9 } };

    it('natural: d20 19 e successo → critico; d20 18 con lo stesso totale → successo; d20 19 e fallimento → resta fallimento', () => {
        expect(resolveDegree({ total: 21, natural: 19, dc: 20 }, [SAVAGE])).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(resolveDegree({ total: 21, natural: 18, dc: 20 }, [SAVAGE])).toMatchObject({ degree: 2, applied: null });
        expect(resolveDegree({ total: 15, natural: 19, dc: 20 }, [SAVAGE])).toMatchObject({ degree: 1, applied: null });
        // d20 ignoto: la condizione non combacia
        expect(resolveDegree({ total: 21, dc: 20 }, [SAVAGE])).toMatchObject({ degree: 2, applied: null });
    });
    it('Ageless Patience: 1 naturale, CD−3 → fallimento; CD+2 → successo; CD−12 → fallimento critico (regola non applicata)', () => {
        expect(resolveDegree({ total: 17, natural: 1, dc: 20 }, [PATIENCE])).toMatchObject({ unadjusted: 0, degree: 1, applied: { label: 'Ageless Patience' } });
        expect(resolveDegree({ total: 22, natural: 1, dc: 20 }, [PATIENCE])).toMatchObject({ unadjusted: 1, degree: 2 });
        expect(resolveDegree({ total: 8, natural: 1, dc: 20 }, [PATIENCE])).toMatchObject({ unadjusted: 0, degree: 0, applied: null });
        // 1 naturale con totale molto alto: critico → successo → la regola lo riporta a critico
        expect(resolveDegree({ total: 35, natural: 1, dc: 20 }, [PATIENCE])).toMatchObject({ unadjusted: 2, degree: 3 });
    });
    it('deltaGte e deltaLte sono estremi inclusi', () => {
        const r: DegreeAdjustmentRule = { label: 'X', adjustments: { all: 'one-degree-better' }, when: { deltaGte: -2, deltaLte: 1 } };
        expect(resolveDegree({ total: 18, dc: 20 }, [r]).applied).not.toBeNull();   // delta −2
        expect(resolveDegree({ total: 17, dc: 20 }, [r]).applied).toBeNull();       // delta −3
        expect(resolveDegree({ total: 21, dc: 20 }, [r]).applied).not.toBeNull();   // delta +1
        expect(resolveDegree({ total: 22, dc: 20 }, [r]).applied).toBeNull();       // delta +2
    });
    it('outcome: il grado prima delle regole (con il d20 naturale già applicato)', () => {
        const r: DegreeAdjustmentRule = { label: 'X', adjustments: { all: 'one-degree-worse' }, when: { outcome: 'criticalSuccess' } };
        expect(resolveDegree({ total: 31, natural: 10, dc: 20 }, [r])).toMatchObject({ unadjusted: 3, degree: 2 });
        expect(resolveDegree({ total: 25, natural: 10, dc: 20 }, [r])).toMatchObject({ unadjusted: 2, degree: 2, applied: null });
        // 20 naturale su un successo: diventa critico prima della regola
        expect(resolveDegree({ total: 21, natural: 20, dc: 20 }, [r])).toMatchObject({ unadjusted: 3, degree: 2 });
    });
    it('una regola senza condizione e una con condizione che non vale: vince la prima', () => {
        expect(resolveDegree({ total: 21, natural: 5, dc: 20 }, [SAVAGE, EMOTIONLESS])).toMatchObject({ degree: 3, applied: { label: 'Emotionless' } });
    });
});

describe('parseDegreeAdjustmentRecord', () => {
    it('legge stringhe e { upgrade }, scarta chiavi e valori sconosciuti', () => {
        expect(parseDegreeAdjustmentRecord({ success: 'one-degree-better', criticalFailure: { upgrade: 'to-failure' }, foo: 'to-success', failure: 'boh' }))
            .toEqual({ success: 'one-degree-better', criticalFailure: 'to-failure' });
        expect(parseDegreeAdjustmentRecord(null)).toEqual({});
        expect(parseDegreeAdjustmentRecord({ all: 'two-degrees-worse' })).toEqual({ all: 'two-degrees-worse' });
    });
});
