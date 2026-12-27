/**
 * QA F-12: l'avviso «Formula variable not found: @actor.system.attributes.classDC.totalModifier» compare quando la scheda ha un talento
 * le cui regole (AdjustModifier sul selettore inline-dc: Dedica del Trappolaio, Esperto di Trappole, Avvelenatore Letargico) leggono la
 * CD di classe. Il contesto delle formule ora la conosce (CD - 10 e CD), quindi niente avviso e il valore è quello vero.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { GRIM_FASCINATIONS } from '../data/necromancerData';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { buildCharacterContext, evaluateFormula } from './formulaEvaluator';
import { addThralls, getThralls } from './necromancerThralls';
import { secondaryClassModalView } from './secondaryClassView';

afterEach(() => vi.restoreAllMocks());

const classDcMessages = (spies: Array<ReturnType<typeof vi.spyOn>>) =>
    spies.flatMap(s => s.mock.calls.map(call => String(call[0]))).filter(m => /classDC|Formula variable not found/.test(m));

describe('Negromante: creare schiavi', () => {
    it('il ricalcolo non scrive avvisi sul CD di classe', () => {
        const spies = [vi.spyOn(console, 'warn').mockImplementation(() => undefined), vi.spyOn(console, 'debug').mockImplementation(() => undefined)];
        const c = createEmptyCharacter();
        const base = recalculateCharacter({
            ...c, id: 'necro-wiz', level: 12, classId: getClassIdByName('Necromancer')!, classSpecializationId: GRIM_FASCINATIONS[0].id,
            secondaryClassId: getClassIdByName('Wizard')!, variantRules: { ...c.variantRules, dualClass: true },
        });
        const withThralls = recalculateCharacter(addThralls(base, 2));
        expect(getThralls(withThralls)).toHaveLength(2);
        expect(classDcMessages(spies)).toEqual([]);
    });

    it('con i talenti che leggono la CD di classe nelle regole: nessun avviso', () => {
        const spies = [vi.spyOn(console, 'warn').mockImplementation(() => undefined), vi.spyOn(console, 'debug').mockImplementation(() => undefined)];
        const feats = ['snarecrafter-dedication', 'snare-expert', 'lethargy-poisoner'].map(slug => {
            const found = getFeats().find(f => f.id === slug)!;
            return { featId: found.rawId || found.id, level: 2, source: 'class' as const, slotType: 'class' as const };
        });
        const c = createEmptyCharacter();
        recalculateCharacter({ ...c, id: 'necro-snare', level: 12, classId: getClassIdByName('Necromancer')!, classSpecializationId: GRIM_FASCINATIONS[0].id, feats });
        expect(classDcMessages(spies)).toEqual([]);
    });

    it('il contesto delle formule dà la CD di classe: modificatore (caratteristica + competenza) e valore', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const c = createEmptyCharacter();
        const built = recalculateCharacter({ ...c, id: 'necro-dc', level: 12, classId: getClassIdByName('Necromancer')!, classSpecializationId: GRIM_FASCINATIONS[0].id });
        const ability = built.classKeyAbility!;
        const mod = Math.floor((built.abilityScores[ability] - 10) / 2);
        const rankBonus: Record<string, number> = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };
        const prof = built.classDCProficiency!;
        const expected = mod + (prof === 'untrained' ? 0 : built.level + rankBonus[prof]);
        const context = buildCharacterContext(built);
        expect(evaluateFormula('@actor.system.attributes.classDC.totalModifier', context)).toBe(expected);
        expect(evaluateFormula('@actor.system.attributes.classDC.value', context)).toBe(10 + expected);
        expect(warn).not.toHaveBeenCalled();
    });

    /** Classe Doppia: `first` + Negromante seconda classe; le due CD di classe e il contesto della scheda e della vista del Negromante */
    const dual = (first: string, scores: Partial<Character['abilityScores']> = {}) => {
        const c = createEmptyCharacter();
        const recalculated = recalculateCharacter({
            ...c, id: `${first}-necro`, level: 12, classId: getClassIdByName(first)!,
            secondaryClassId: getClassIdByName('Necromancer')!, secondaryClassSpecializationId: GRIM_FASCINATIONS[0].id,
            variantRules: { ...c.variantRules, dualClass: true },
        });
        // the scores the formulas read (the CDs are compared at the same scores)
        const built = { ...recalculated, abilityScores: { ...recalculated.abilityScores, ...scores } };
        const rankBonus: Record<string, number> = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };
        const total = (ability: string, proficiency: string) =>
            Math.floor((built.abilityScores[ability as keyof typeof built.abilityScores] - 10) / 2) + (proficiency === 'untrained' ? 0 : built.level + rankBonus[proficiency]);
        const own = built.classDCs?.find(d => d.dedicated && d.classType === 'Necromancer');
        expect(own, 'CD di classe del Negromante nelle voci').toBeTruthy();
        const view = secondaryClassModalView(built)!;
        const formula = '@actor.system.attributes.classDC.totalModifier';
        return {
            necro: total(own!.ability, own!.proficiency),
            firstClass: total(built.classKeyAbility!, built.classDCProficiency!),
            sheet: Number(evaluateFormula(formula, buildCharacterContext(built))),
            necroView: Number(evaluateFormula(formula, buildCharacterContext(view))),
        };
    };

    it('Classe Doppia, Negromante seconda classe: la sua vista legge la SUA CD di classe, non quella della prima', () => {
        const r = dual('Fighter');
        expect(r.necro).not.toBe(r.firstClass);
        expect(r.necroView).toBe(r.necro);
    });

    it('Classe Doppia: sulla scheda vale la CD di classe più alta delle due (regola dei lacci)', () => {
        const r = dual('Fighter');
        expect(r.sheet).toBe(Math.max(r.necro, r.firstClass));
        const w = dual('Wizard');
        expect(w.sheet).toBe(Math.max(w.necro, w.firstClass));
        expect(w.necroView).toBe(w.necro);
        // Prima classe con la CD più bassa (caratteristica chiave non potenziata): la scheda legge quella del Negromante
        const k = dual('Barbarian', { str: 10, int: 20 });
        expect(k.necro).toBeGreaterThan(k.firstClass);
        expect(k.sheet).toBe(k.necro);
    });
});
