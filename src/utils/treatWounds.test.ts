import { describe, expect, it } from 'vitest';
import type { Character, Proficiency } from '../types/character';
import { applyTreatWounds, getTreatWoundsDCs, getTreatWoundsRoll } from './treatWounds';
import type { TreatWoundsDC } from './treatWounds';
import { getConditions } from '../data/pf2e-loader';
import { getConditionSlug } from './conditionModifiers';

const idOf = (name: string) => getConditions().find(c => c.name === name)!.id;
const slugsOf = (list: { id: string }[]) => list.map(c => getConditionSlug(c.id)).sort();

const patient = (current = 20, proficiency: Proficiency = 'legendary') => ({
    skills: [{ name: 'Medicine', proficiency }],
    hitPoints: { current, max: 100, temporary: 5 },
    conditions: [{ id: 'wounded', value: 2 }, { id: 'frightened', value: 1 }],
} as Character);

describe('Treat Wounds: Privo di sensi (B320)', () => {
    const withUnconscious = (current: number) => ({ ...patient(current), conditions: [{ id: idOf('Unconscious') }, { id: 'frightened', value: 1 }] } as Character);

    it('a 0 PF: la cura riuscita porta PF > 0 e toglie Privo di sensi', () => {
        const healed = applyTreatWounds(withUnconscious(0), 15, 'success', 10);
        expect(healed.hitPoints.current).toBe(10);
        expect(slugsOf(healed.conditions)).toEqual(['frightened', 'prone']);
    });
    it('a PF massimi con Privo di sensi (dorme): la cura riuscita lo sveglia', () => {
        const healed = applyTreatWounds(withUnconscious(100), 15, 'success', 10);
        expect(healed.hitPoints.current).toBe(100);
        // il Prone staccato da Privo di sensi resta (come per ogni risveglio)
        expect(slugsOf(healed.conditions)).toEqual(['frightened', 'prone']);
    });
    it('fallimento critico: i danni subiti (PF > 0) svegliano; fallimento semplice no', () => {
        expect(slugsOf(applyTreatWounds(withUnconscious(50), 15, 'criticalFailure', 5).conditions)).toEqual(['frightened', 'prone']);
        const failure = withUnconscious(50);
        expect(applyTreatWounds(failure, 15, 'failure', 5).conditions).toBe(failure.conditions);
    });
});

describe('Treat Wounds', () => {
    it.each([
        ['untrained', []], ['trained', [15]], ['expert', [15, 20]],
        ['master', [15, 20, 30]], ['legendary', [15, 20, 30, 40]],
    ] as [Proficiency, number[]][])('offers DCs for %s Medicine', (rank, dcs) => {
        expect(getTreatWoundsDCs(rank)).toEqual(dcs);
    });

    it.each([[15, 0], [20, 10], [30, 30], [40, 50]] as [TreatWoundsDC, number][])('DC %i applies its bonus only on success', (dc, bonus) => {
        const original = patient();
        expect(getTreatWoundsRoll(dc, 'success').formula).toBe(`2d8${bonus ? ` + ${bonus}` : ''}`);
        expect(getTreatWoundsRoll(dc, 'criticalSuccess').formula).toBe(`4d8${bonus ? ` + ${bonus}` : ''}`);
        expect(applyTreatWounds(original, dc, 'success', 10).hitPoints.current).toBe(30 + bonus);
        expect(applyTreatWounds(original, dc, 'criticalSuccess', 20).hitPoints.current).toBe(40 + bonus);
        const failure = applyTreatWounds(original, dc, 'failure', 999);
        expect(failure.hitPoints.current).toBe(20);
        expect(failure.conditions).toEqual(original.conditions);
        // 7 damage: 5 from the temporary HP, 2 from the others
        const criticalFailure = applyTreatWounds(original, dc, 'criticalFailure', 7);
        expect(criticalFailure.hitPoints).toEqual({ current: 18, max: 100, temporary: 0 });
        expect(criticalFailure.conditions).toEqual(original.conditions);
        expect(getTreatWoundsRoll(dc, 'criticalFailure').formula).toBe('1d8');
        expect(original.hitPoints.current).toBe(20);
        expect(original.conditions).toHaveLength(2);
    });

    it('removes wounded only on success, including Foundry IDs, and preserves other conditions', () => {
        const original = patient();
        original.conditions.push({ id: 'Yl48xTdMh3aeQYL2', value: 1 });
        for (const degree of ['success', 'criticalSuccess'] as const) {
            expect(applyTreatWounds(original, 15, degree, 10).conditions).toEqual([{ id: 'frightened', value: 1 }]);
        }
    });

    // Player Core p. 410: damage is taken from temporary Hit Points first
    it.each([[10, 40, 5], [5, 40, 0], [3, 38, 0], [0, 35, 0]])('critical failure, 5 damage at 40 HP with %i temporary: %i and %i', (temporary, current, left) => {
        const base = patient(40);
        const sleeping = { ...base, hitPoints: { ...base.hitPoints, temporary }, conditions: [{ id: idOf('Unconscious') }] };
        const hurt = applyTreatWounds(sleeping, 15, 'criticalFailure', 5);
        expect(hurt.hitPoints).toEqual({ current, max: 100, temporary: left });
        // Damage wakes the patient even when the temporary HP absorb all of it
        expect(slugsOf(hurt.conditions)).toEqual(['prone']);
        expect(applyTreatWounds(sleeping, 15, 'failure', 0).hitPoints).toEqual(sleeping.hitPoints);
    });

    it('clamps HP to 0..max and preserves temporary HP', () => {
        expect(applyTreatWounds(patient(99), 40, 'success', 16).hitPoints).toEqual({ current: 100, max: 100, temporary: 5 });
        expect(applyTreatWounds(patient(1), 40, 'criticalFailure', 8).hitPoints.current).toBe(0);
    });

    it('stabilizzato a 0 PF (Ferito 1 + Privo di sensi), Curare ferite riuscito a 8 PF: niente Privo di sensi; Ferito finisce per Curare ferite', () => {
        const stable = { ...patient(0), conditions: [{ id: idOf('Unconscious') }, { id: idOf('Wounded'), value: 1 }, { id: 'frightened', value: 1 }] } as Character;
        const out = applyTreatWounds(stable, 15, 'success', 8);
        expect(out.hitPoints.current).toBe(8);
        expect(slugsOf(out.conditions)).toEqual(['frightened', 'prone']);
    });

    it('Morente a 0 PF curato con Curare ferite: perde Morente e Privo di sensi (Ferito sale e poi finisce per la cura)', () => {
        const dying = { ...patient(0), conditions: [{ id: idOf('Dying'), value: 2 }] } as Character;
        const out = applyTreatWounds(dying, 15, 'success', 6);
        expect(slugsOf(out.conditions)).toEqual(['prone']);
    });

    it('fallimento critico o PF che restano a 0: nessuna condizione cambia', () => {
        const stable = { ...patient(0), conditions: [{ id: idOf('Unconscious') }, { id: idOf('Wounded'), value: 1 }] } as Character;
        expect(applyTreatWounds(stable, 15, 'criticalFailure', 4).conditions).toEqual(stable.conditions);
        expect(applyTreatWounds(stable, 15, 'failure', 0).conditions).toEqual(stable.conditions);
    });

    it('rejects unavailable DCs and invalid dice totals', () => {
        const original = patient(20, 'trained');
        expect(applyTreatWounds(original, 20, 'success', 10)).toBe(original);
        for (const total of [NaN, Infinity, 1, 17, 2.5]) expect(applyTreatWounds(original, 15, 'success', total)).toBe(original);
    });
});

describe('Magic Hands del Chierico', () => {
    const cleric = (level: number, feats: string[]) => ({
        ...patient(10, 'trained'), level, feats: feats.map(featId => ({ featId, level: 6 })),
    }) as unknown as Character;
    it('d10 e bonus di stato pari al livello solo in caso di successo', () => {
        const c = cleric(8, ['magic-hands']);
        expect(getTreatWoundsRoll(15, 'success', c)).toMatchObject({ faces: 10, bonus: 8, formula: '2d10 + 8' });
        expect(getTreatWoundsRoll(15, 'criticalFailure', c)).toMatchObject({ faces: 10, bonus: 0, formula: '1d10' });
        expect(getTreatWoundsRoll(15, 'success', cleric(8, []))).toMatchObject({ faces: 8, bonus: 0 });
    });
    it('applyTreatWounds accetta fino a 10 per dado e somma il bonus', () => {
        const c = cleric(8, ['Su4nbNnR0mjgusTT']);
        const out = applyTreatWounds(c, 15, 'success', 20);
        expect(out.hitPoints.current).toBe(Math.min(c.hitPoints.max, 10 + 28));
        expect(applyTreatWounds(c, 15, 'success', 21)).toBe(c);
    });
});
