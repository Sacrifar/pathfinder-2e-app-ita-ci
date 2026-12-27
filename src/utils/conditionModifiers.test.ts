import { describe, it, expect } from 'vitest';
import type { BonusSelector, BonusType } from '../types';
import { getConditions } from '../data/pf2e-loader';
import {
    aggregateTypedModifiers,
    calculateActiveModifiers,
    combineItemBonus,
    combineSelectedBuffs,
    getAttackPenaltyParts,
    getACPenaltyParts,
    getPerceptionPenaltyParts,
    getSavePenaltyParts,
    getAttackPenalty,
    hasAnyPenalty,
    getBuffBonus,
    calculateConditionPenalties,
    getSkillPenalty,
    getACPenalty,
    getSavePenalty,
    getPerceptionPenalty,
    getDCPenalty,
    getDrainedMaxHpReduction,
    applyLongRestToConditions,
    getConditionSlug,
    getGrantedConditions,
    removeConditionWithGrants,
    loseDyingCondition,
    gainedConditionValue,
    restoreHitPoints,
    getDyingMax,
    effectiveDyingMax,
    updateConditionValue,
} from './conditionModifiers';

describe('typed modifier aggregation', () => {
    it('only the worst status penalty applies', () => {
        expect(aggregateTypedModifiers([{ type: 'status', value: -2 }, { type: 'status', value: -1 }])).toBe(-2);
    });
    it('only the best bonus per type applies, different types stack', () => {
        expect(aggregateTypedModifiers([
            { type: 'item', value: 1 }, { type: 'item', value: 2 }, { type: 'circumstance', value: 1 },
        ])).toBe(3);
    });
    it('untyped penalties stack', () => {
        expect(aggregateTypedModifiers([{ type: 'untyped', value: -1 }, { type: 'untyped', value: -2 }])).toBe(-3);
    });
});

describe('condition penalties vs buffs: status penalties never stack (worst applies)', () => {
    type B = { type: BonusType; selector: BonusSelector; bonus: number };
    const buff = (type: BonusType, selector: BonusSelector, bonus: number): B => ({ type, selector, bonus });
    const pen = (id: string, value: number) => calculateConditionPenalties([{ id, value }]);

    it('Frightened 2 + status -1 attack buff = -2 (not -3)', () => {
        const parts = getAttackPenaltyParts(pen('frightened', 2));
        expect(combineItemBonus(0, [buff('status', 'attack', -1)], 'attack', undefined, parts)).toBe(-2);
        expect(getBuffBonus([buff('status', 'attack', -1)], 'attack', undefined, parts)).toBe(-2);
    });
    it('Frightened 1 + status -2 buff = -2', () => {
        const parts = getAttackPenaltyParts(pen('frightened', 1));
        expect(combineItemBonus(0, [buff('status', 'attack', -2)], 'attack', undefined, parts)).toBe(-2);
    });
    it('Frightened 1 + circumstance -1 buff = -2 (different types stack)', () => {
        const parts = getAttackPenaltyParts(pen('frightened', 1));
        expect(combineItemBonus(0, [buff('circumstance', 'attack', -1)], 'attack', undefined, parts)).toBe(-2);
    });
    it('Heroism +1 status + Frightened 1 = 0', () => {
        const parts = getAttackPenaltyParts(pen('frightened', 1));
        expect(combineItemBonus(0, [buff('status', 'attack', 1)], 'attack', undefined, parts)).toBe(0);
    });
    it('untyped buff penalty still stacks with the status condition penalty', () => {
        const parts = getAttackPenaltyParts(pen('frightened', 1));
        expect(combineItemBonus(0, [buff('penalty', 'attack', -2)], 'attack', undefined, parts)).toBe(-3);
    });
    it('AC: Frightened 2 + status -1 AC buff = -2; Clumsy only counts on Dex-based stats', () => {
        expect(combineItemBonus(0, [buff('status', 'ac', -1)], 'ac', undefined, getACPenaltyParts(pen('frightened', 2)))).toBe(-2);
        expect(getAttackPenaltyParts(pen('clumsy', 2), 'str').status).toBe(0);
        expect(getAttackPenaltyParts(pen('clumsy', 2), 'dex').status).toBe(-2);
    });
    it('non-status condition penalties (Prone -2 circumstance) compete with circumstance buff penalties', () => {
        const parts = { status: 0, other: -2 };
        expect(combineItemBonus(0, [buff('circumstance', 'attack', -1)], 'attack', undefined, parts)).toBe(-2);
        expect(combineItemBonus(0, [buff('circumstance', 'attack', -3)], 'attack', undefined, parts)).toBe(-3);
    });
    it('rules read from the condition data are routed by their type (Blinded: perception -4 STATUS)', () => {
        const id = (name: string) => getConditions().find(c => c.name === name)!.id;
        const blind = calculateConditionPenalties([{ id: id('Blinded') }, { id: 'frightened', value: 2 }]);
        // Blinded -4 status + Frightened 2 status: worst status (-4), not -6
        expect(combineItemBonus(0, [], 'perception', undefined, getPerceptionPenaltyParts(blind))).toBe(-4);
        // Blinded -4 status + a -1 circumstance buff to Perception: different types stack (-5)
        expect(combineItemBonus(0, [buff('circumstance', 'perception', -1)], 'perception', undefined, getPerceptionPenaltyParts(calculateConditionPenalties([{ id: id('Blinded') }])))).toBe(-5);
    });
    it('Off-guard (AC -2 circumstance) + a -1 circumstance AC buff = -2, not -3; with a status buff they stack', () => {
        const id = getConditions().find(c => c.name === 'Off-Guard')!.id;
        const parts = getACPenaltyParts(calculateConditionPenalties([{ id }]));
        expect(combineItemBonus(0, [buff('circumstance', 'ac', -1)], 'ac', undefined, parts)).toBe(-2);
        expect(combineItemBonus(0, [buff('status', 'ac', -1)], 'ac', undefined, parts)).toBe(-3);
    });
    it('Prone (attack -2 circumstance) + a -1 circumstance attack buff = -2', () => {
        const id = getConditions().find(c => c.name === 'Prone')!.id;
        const parts = getAttackPenaltyParts(calculateConditionPenalties([{ id }]));
        expect(combineItemBonus(0, [buff('circumstance', 'attack', -1)], 'attack', undefined, parts)).toBe(-2);
    });
    it('untyped condition penalties stack with everything (no data rule uses them today: built by hand)', () => {
        const parts = getAttackPenaltyParts({ ...calculateConditionPenalties([]), untypedAttack: -2 });
        expect(parts.untyped).toBe(-2);
        expect(combineItemBonus(0, [buff('status', 'attack', -1), buff('penalty', 'attack', -1)], 'attack', undefined, parts)).toBe(-4);
    });
    it('combineSelectedBuffs applies the same rules to an already filtered list', () => {
        expect(combineSelectedBuffs([{ type: 'status', bonus: -1 }, { type: 'item', bonus: 2 }], 0, { status: -2, other: 0 })).toBe(0);
    });
    it('calculateActiveModifiers: total uses the worst status penalty, breakdown keeps both parts', () => {
        const m = calculateActiveModifiers([{ id: 'frightened', value: 2 }], [buff('status', 'attack', -1)], []);
        expect(m.attack.total).toBe(-2);
        expect(m.attack.condition).toBe(-2);
        const heroism = calculateActiveModifiers([{ id: 'frightened', value: 1 }], [buff('status', 'ac', 1)], []);
        expect(heroism.ac.total).toBe(0);
    });
});

describe('conditions', () => {
    const p = calculateConditionPenalties([{ id: 'frightened', value: 2 }, { id: 'clumsy', value: 1 }]);
    it('frightened 2 + clumsy 1 does not stack on Dex skills', () => {
        expect(getSkillPenalty('dex', p)).toBe(-2);
        expect(getSkillPenalty('str', p)).toBe(-2);
    });
    it('frightened applies to AC, saves, perception and DCs', () => {
        expect(getACPenalty(p)).toBe(-2);
        expect(getSavePenalty('con', p)).toBe(-2);
        expect(getSavePenalty('wis', p)).toBe(-2);
        expect(getPerceptionPenalty(p)).toBe(-2);
        expect(getDCPenalty('int', p)).toBe(-2);
    });
    it('clumsy 3 beats frightened 1 on Dex only', () => {
        const q = calculateConditionPenalties([{ id: 'frightened', value: 1 }, { id: 'clumsy', value: 3 }]);
        expect(getSkillPenalty('dex', q)).toBe(-3);
        expect(getACPenalty(q)).toBe(-3);
        expect(getSavePenalty('dex', q)).toBe(-3);
        expect(getSkillPenalty('wis', q)).toBe(-1);
    });
    it('stupefied hits Int/Wis/Cha and Will, drained hits Con/Fortitude', () => {
        const q = calculateConditionPenalties([{ id: 'stupefied', value: 2 }, { id: 'drained', value: 1 }]);
        expect(getSavePenalty('wis', q)).toBe(-2);
        expect(getDCPenalty('cha', q)).toBe(-2);
        expect(getSavePenalty('con', q)).toBe(-1);
        expect(getSkillPenalty('dex', q)).toBe(0);
    });
    it('drained reduces max HP by level x value', () => {
        expect(getDrainedMaxHpReduction([{ id: 'drained', value: 2 }], 5)).toBe(10);
        expect(getDrainedMaxHpReduction([], 5)).toBe(0);
    });
    it('long rest: drained -1, doomed -1, fatigued removed, others kept', () => {
        const out = applyLongRestToConditions([
            { id: 'drained', value: 2 }, { id: 'doomed', value: 1 }, { id: 'fatigued' }, { id: 'clumsy', value: 1 },
        ]);
        expect(out).toEqual([{ id: 'drained', value: 1 }, { id: 'clumsy', value: 1 }]);
    });
    it('distingue Stordito con valore da una durata esplicita e scala solo le otto ore trascorse', () => {
        const kept = [{ id: 'fleeing' }, { id: 'sickened', value: 2 }, { id: 'grabbed' }];
        expect(applyLongRestToConditions([...kept, { id: 'frightened', value: 4 }, { id: 'stunned', value: 2 },
            { id: 'stunned', duration: 4801 }, { id: 'slowed', duration: 4800 }, { id: 'clumsy', duration: 0 },
            { id: 'persistent-damage' }, { id: 'persistent-damage', duration: 4800 }, { id: 'persistent-damage', duration: 4801 },
        ])).toEqual([...kept, { id: 'stunned', duration: 1 }, { id: 'persistent-damage', duration: 1 }]);
    });
});

describe('condizioni dai dati con selettore ad array (Affascinato, Assordato, Privo di sensi)', () => {
    const pen = (name: string) => calculateConditionPenalties([{ id: getConditions().find(c => c.name === name)!.id }]);

    it('Affascinato: Percezione -2 e abilità -2; attacco, CA, TS e CD invariati', () => {
        const p = pen('Fascinated');
        expect(getPerceptionPenalty(p)).toBe(-2);
        expect(getSkillPenalty('str', p)).toBe(-2);
        expect(getSkillPenalty('cha', p)).toBe(-2);
        expect(getAttackPenaltyParts(p).status).toBe(0);
        expect(getAttackPenaltyParts(p, 'dex').status).toBe(0);
        expect(getACPenalty(p)).toBe(0);
        expect(getSavePenalty('con', p)).toBe(0);
        expect(getSavePenalty('dex', p)).toBe(0);
        expect(getSavePenalty('wis', p)).toBe(0);
        expect(getDCPenalty('int', p)).toBe(0);
        expect(p.all).toBe(0);
    });

    it('Affascinato + Spaventato 2: abilità e Percezione prendono la peggiore di stato (-2), non -4', () => {
        const fascinated = getConditions().find(c => c.name === 'Fascinated')!.id;
        const p = calculateConditionPenalties([{ id: fascinated }, { id: 'frightened', value: 2 }]);
        expect(getSkillPenalty('dex', p)).toBe(-2);
        expect(getPerceptionPenalty(p)).toBe(-2);
        const p3 = calculateConditionPenalties([{ id: fascinated }, { id: 'frightened', value: 3 }]);
        expect(getSkillPenalty('dex', p3)).toBe(-3);
    });

    it('Assordato: nessuna penalità sempre attiva (la regola ha un predicato, è situazionale)', () => {
        const p = pen('Deafened');
        expect(hasAnyPenalty(p)).toBe(false);
        expect(getPerceptionPenalty(p)).toBe(0);
        expect(getSkillPenalty('wis', p)).toBe(0);
        expect(getACPenalty(p)).toBe(0);
        expect(getSavePenalty('wis', p)).toBe(0);
    });

    it('Privo di sensi: CA -6 (stato -4 + circostanza -2 di Impreparato concesso), Percezione e Riflessi -4; Volontà, Tempra e abilità invariati', () => {
        const p = pen('Unconscious');
        expect(getACPenalty(p)).toBe(-6);
        expect(getPerceptionPenalty(p)).toBe(-4);
        expect(getSavePenalty('dex', p)).toBe(-4);
        expect(getSavePenalty('wis', p)).toBe(0);
        expect(getSavePenalty('con', p)).toBe(0);
        expect(getSkillPenalty('dex', p)).toBe(0);
        expect(p.all).toBe(0);
    });

    it('Privo di sensi concede Prono: attacco -2 di circostanza', () => {
        expect(getAttackPenalty(pen('Unconscious'))).toBe(-2);
    });

    it('Privo di sensi + Spaventato 2: Riflessi restano -4 (stato, non si sommano), CA -6, Volontà -2', () => {
        const unconscious = getConditions().find(c => c.name === 'Unconscious')!.id;
        const p = calculateConditionPenalties([{ id: unconscious }, { id: 'frightened', value: 2 }]);
        expect(getSavePenalty('dex', p)).toBe(-4);
        expect(getACPenalty(p)).toBe(-6);
        expect(getSavePenalty('wis', p)).toBe(-2);
    });

    it('Prono: CA -2 (Impreparato concesso) e attacco -2', () => {
        const p = pen('Prone');
        expect(getACPenalty(p)).toBe(-2);
        expect(getAttackPenalty(p)).toBe(-2);
        expect(getPerceptionPenalty(p)).toBe(0);
    });

    it('Privo di sensi + Prono + Impreparato già presenti: CA -6 (non -8/-10), attacco -2', () => {
        const id = (name: string) => getConditions().find(c => c.name === name)!.id;
        const p = calculateConditionPenalties([{ id: id('Unconscious') }, { id: id('Prone') }, { id: id('Off-Guard') }]);
        expect(getACPenalty(p)).toBe(-6);
        expect(getAttackPenalty(p)).toBe(-2);
        expect(getPerceptionPenalty(p)).toBe(-4);
    });

    it('Accecato + Privo di sensi: la Percezione resta -4 (stato, non -8)', () => {
        const id = (name: string) => getConditions().find(c => c.name === name)!.id;
        const p = calculateConditionPenalties([{ id: id('Blinded') }, { id: id('Unconscious') }]);
        expect(getPerceptionPenalty(p)).toBe(-4);
    });

    it('Agonizzante (Dying) concede Privo di sensi: CA -6, Percezione e Riflessi -4', () => {
        const p = pen('Dying');
        expect(getACPenalty(p)).toBe(-6);
        expect(getPerceptionPenalty(p)).toBe(-4);
        expect(getSavePenalty('dex', p)).toBe(-4);
    });

    it('Afferrato e Trattenuto concedono Impreparato (CA -2); Paralizzato e Confuso pure', () => {
        for (const name of ['Grabbed', 'Restrained', 'Paralyzed', 'Confused']) {
            expect(getACPenalty(pen(name)), name).toBe(-2);
        }
    });

    it('una condizione concessa non finisce nella lista delle condizioni del personaggio', () => {
        const conditions = [{ id: getConditions().find(c => c.name === 'Unconscious')!.id }];
        calculateConditionPenalties(conditions);
        expect(conditions).toHaveLength(1);
    });

    it('Riflessi: penalità di stato di Privo di sensi + buff di circostanza -1 sui Riflessi si sommano (tipi diversi)', () => {
        const p = pen('Unconscious');
        expect(combineItemBonus(0, [{ type: 'circumstance', selector: 'reflex', bonus: -1 }], 'reflex', undefined, getSavePenaltyParts('dex', p))).toBe(-5);
    });

    it('Encumbered (dati): la velocità non diventa una penalità a tutti i tiri', () => {
        const p = pen('Encumbered');
        expect(p.all).toBe(0);
        expect(getAttackPenalty(p)).toBe(0);
    });
});

describe('condizioni concesse e rimozione (Privo di sensi → Prono)', () => {
    const idOf = (name: string) => getConditions().find(c => c.name === name)!.id;
    const slugs = (list: { id: string }[]) => list.map(c => getConditionSlug(c.id)).sort();

    it('dati: solo il Prono concesso da Privo di sensi è "detach"', () => {
        const unconscious = getConditions().find(c => c.name === 'Unconscious')!;
        expect(unconscious.grants.sort()).toEqual(['blinded', 'off-guard', 'prone']);
        expect(unconscious.grantsDetached).toEqual(['prone']);
        expect(getConditions().filter(c => c.name !== 'Unconscious').every(c => c.grantsDetached.length === 0)).toBe(true);
    });

    it('getGrantedConditions: Privo di sensi concede Accecato, Impreparato e Prono, ciascuno con il suo concedente', () => {
        const granted = getGrantedConditions([{ id: idOf('Unconscious') }]);
        expect(granted.map(g => g.slug).sort()).toEqual(['blinded', 'off-guard', 'prone']);
        expect(granted.every(g => g.grantedBy === 'unconscious')).toBe(true);
        // una condizione già presente non è riportata come concessa
        expect(getGrantedConditions([{ id: idOf('Unconscious') }, { id: idOf('Prone') }]).map(g => g.slug)).not.toContain('prone');
    });

    it('Privo di sensi tolto: resta Prono (CA -2, attacco -2); Impreparato e Accecato spariscono', () => {
        const before = [{ id: idOf('Unconscious') }];
        const after = removeConditionWithGrants(before, idOf('Unconscious'));
        expect(slugs(after)).toEqual(['prone']);
        const p = calculateConditionPenalties(after);
        expect(getACPenalty(p)).toBe(-2); // Prono -2 circostanza, non il -4 di stato di Privo di sensi
        expect(getAttackPenalty(p)).toBe(-2);
        expect(getPerceptionPenalty(p)).toBe(0); // niente Accecato né Privo di sensi
    });

    it('Prono già presente: togliere Privo di sensi non lo duplica', () => {
        const after = removeConditionWithGrants([{ id: idOf('Unconscious') }, { id: idOf('Prone') }], idOf('Unconscious'));
        expect(slugs(after)).toEqual(['prone']);
    });

    it('Morente tolto (concede Privo di sensi, che concede Prono): resta Prono', () => {
        const after = removeConditionWithGrants([{ id: idOf('Dying'), value: 1 }], idOf('Dying'));
        expect(slugs(after)).toEqual(['prone']);
    });

    it('Morente tolto ma Privo di sensi esplicito ancora presente: Prono resta solo come concesso, niente voce in più', () => {
        const after = removeConditionWithGrants([{ id: idOf('Dying'), value: 1 }, { id: idOf('Unconscious') }], idOf('Dying'));
        expect(slugs(after)).toEqual(['unconscious']);
    });

    describe('perdere Morente (Ferito e Privo di sensi)', () => {
        const dying = (value = 2) => ({ id: idOf('Dying'), value });
        const woundedOf = (list: { id: string; value?: number }[]) => list.find(c => getConditionSlug(c.id) === 'wounded');

        it('Morente 2 a 0 PF → tolto: Ferito 1 + Privo di sensi (Prono concesso, Morente sparito)', () => {
            const after = loseDyingCondition([dying(2)], idOf('Dying'), 0);
            expect(slugs(after)).toEqual(['unconscious', 'wounded']);
            expect(woundedOf(after)?.value).toBe(1);
            expect(getGrantedConditions(after).map(g => g.slug).sort()).toEqual(['blinded', 'off-guard', 'prone']);
            expect(getACPenalty(calculateConditionPenalties(after))).toBe(-6); // Privo di sensi: -4 di stato, più -2 di circostanza (Impreparato/Prono non si cumulano)
        });

        it('già Ferito 1 → Ferito 2', () => {
            const after = loseDyingCondition([dying(1), { id: idOf('Wounded'), value: 1 }], idOf('Dying'), 0);
            expect(woundedOf(after)?.value).toBe(2);
            expect(after.filter(c => getConditionSlug(c.id) === 'wounded')).toHaveLength(1);
            expect(slugs(after)).toEqual(['unconscious', 'wounded']);
        });

        it('PF > 0: Ferito, ma niente Privo di sensi (resta Prono come nel lotto T)', () => {
            const after = loseDyingCondition([dying(1)], idOf('Dying'), 5);
            expect(slugs(after)).toEqual(['prone', 'wounded']);
            expect(woundedOf(after)?.value).toBe(1);
        });

        it('PF > 0 con Privo di sensi esplicito già presente: resta, Ferito sale', () => {
            const after = loseDyingCondition([dying(1), { id: idOf('Unconscious') }, { id: idOf('Wounded'), value: 2 }], idOf('Dying'), 3);
            expect(slugs(after)).toEqual(['unconscious', 'wounded']);
            expect(woundedOf(after)?.value).toBe(3);
        });

        it('a 0 PF con Privo di sensi esplicito già presente: non si duplica', () => {
            const after = loseDyingCondition([dying(1), { id: idOf('Unconscious') }], idOf('Dying'), 0);
            expect(slugs(after)).toEqual(['unconscious', 'wounded']);
        });

        it('un id assente non cambia la lista; altre condizioni restano', () => {
            const list = [{ id: 'frightened', value: 1 }];
            expect(loseDyingCondition(list, idOf('Dying'), 0)).toBe(list);
            const after = loseDyingCondition([{ id: 'frightened', value: 1 }, dying(1)], idOf('Dying'), 0);
            expect(slugs(after)).toEqual(['frightened', 'unconscious', 'wounded']);
        });

        it('immutabile: la lista di partenza non cambia', () => {
            const before = [dying(2)];
            const snapshot = JSON.stringify(before);
            loseDyingCondition(before, idOf('Dying'), 0);
            expect(JSON.stringify(before)).toBe(snapshot);
        });

        it('Ferito non supera dyingMax - 1 quando si perde Morente (4 → 3, Diehard 5 → 4)', () => {
            const at3 = loseDyingCondition([dying(1), { id: idOf('Wounded'), value: 3 }], idOf('Dying'), 0);
            expect(woundedOf(at3)?.value).toBe(3);
            const diehard = loseDyingCondition([dying(1), { id: idOf('Wounded'), value: 3 }], idOf('Dying'), 0, 5);
            expect(woundedOf(diehard)?.value).toBe(4);
        });

        it('Ferito esiste tra le condizioni a valore dei dati (aggiungibile dal browser)', () => {
            const w = getConditions().find(c => c.name === 'Wounded');
            expect(w).toBeDefined();
            expect(w!.isValued).toBe(true);
        });
    });

    describe('ottenere Morente o Ferito (valore iniziale e massimo)', () => {
        const dyingId = () => idOf('Dying');
        const woundedId = () => idOf('Wounded');

        it('Ferito 1 + si aggiunge Morente 1 → Morente 2 (il valore di Ferito si somma)', () => {
            expect(gainedConditionValue([{ id: woundedId(), value: 1 }], dyingId(), 1, 4)).toBe(2);
        });
        it('Ferito 2 + Morente 2 → 4 ma al massimo dyingMax (4 = morto, Diehard 5)', () => {
            expect(gainedConditionValue([{ id: woundedId(), value: 2 }], dyingId(), 2, 4)).toBe(4);
            expect(gainedConditionValue([{ id: woundedId(), value: 3 }], dyingId(), 2, 4)).toBe(4);
            expect(gainedConditionValue([{ id: woundedId(), value: 3 }], dyingId(), 2, 5)).toBe(5);
        });
        it('senza Ferito il valore scelto resta', () => {
            expect(gainedConditionValue([], dyingId(), 2, 4)).toBe(2);
        });
        it('Ferito si limita a dyingMax - 1', () => {
            expect(gainedConditionValue([], woundedId(), 9, 4)).toBe(3);
            expect(gainedConditionValue([], woundedId(), 9, 5)).toBe(4);
            expect(gainedConditionValue([], woundedId(), 2, 4)).toBe(2);
        });
        it('altre condizioni: valore invariato', () => {
            expect(gainedConditionValue([{ id: woundedId(), value: 2 }], 'frightened', 2, 4)).toBe(2);
            expect(gainedConditionValue([], 'clumsy', undefined, 4)).toBeUndefined();
        });
    });

    describe('Condannato (Doomed) riduce il valore a cui si muore (doomed.json: "The dying value at which you die is reduced by your doomed value")', () => {
        const doomedId = () => idOf('Doomed');
        const dyingId = () => idOf('Dying');
        const woundedId = () => idOf('Wounded');
        const doomed = (value: number) => ({ id: doomedId(), value });

        it('effectiveDyingMax: base 4 con Condannato 1 → 3; Robusto (5) con Condannato 2 → 3; senza Condannato invariato', () => {
            expect(effectiveDyingMax([doomed(1)], 4)).toBe(3);
            expect(effectiveDyingMax([doomed(2)], 5)).toBe(3);
            expect(effectiveDyingMax([], 4)).toBe(4);
            expect(effectiveDyingMax([{ id: 'frightened', value: 2 }], 5)).toBe(5);
        });
        it('effectiveDyingMax non scende sotto 1 (Condannato 4 su base 4)', () => {
            expect(effectiveDyingMax([doomed(4)], 4)).toBe(1);
            expect(effectiveDyingMax([doomed(9)], 5)).toBe(1);
        });
        it('Condannato riconosciuto anche con lo slug come id', () => {
            expect(effectiveDyingMax([{ id: 'doomed', value: 2 }], 4)).toBe(2);
        });
        it('gainedConditionValue: Ferito 2 + Condannato 1, si ottiene Morente 2 → Morente 3 (non 4)', () => {
            expect(gainedConditionValue([{ id: woundedId(), value: 2 }, doomed(1)], dyingId(), 2, 4)).toBe(3);
        });
        it('gainedConditionValue: Morente scelto oltre il massimo con Condannato si ferma a dyingMax - Condannato', () => {
            expect(gainedConditionValue([doomed(1)], dyingId(), 4, 4)).toBe(3);
            expect(gainedConditionValue([doomed(2)], dyingId(), 4, 5)).toBe(3);
        });
        it('gainedConditionValue: Ferito resta limitato a dyingMax BASE - 1 (Condannato, temporaneo, non lo abbassa)', () => {
            expect(gainedConditionValue([doomed(1)], woundedId(), 9, 4)).toBe(3);
            expect(gainedConditionValue([doomed(2)], woundedId(), 9, 5)).toBe(4);
        });
        it('perdere Morente con Condannato 1: Ferito 2 → 3 (il tetto di Ferito è baseMax - 1, non si perdono punti di Ferito)', () => {
            const after = loseDyingCondition([{ id: dyingId(), value: 1 }, { id: woundedId(), value: 2 }, doomed(1)], dyingId(), 0, 4);
            expect(after.find(c => getConditionSlug(c.id) === 'wounded')?.value).toBe(3);
        });
        it('restoreHitPoints con Condannato: Ferito 2 → 3', () => {
            const after = restoreHitPoints([{ id: dyingId(), value: 1 }, { id: woundedId(), value: 2 }, doomed(1)], 0, 5, 4);
            expect(after.find(c => getConditionSlug(c.id) === 'wounded')?.value).toBe(3);
        });
        it('Ferito presente due volte (slug e id Foundry), si perde Morente: una sola voce Ferito 2', () => {
            const after = loseDyingCondition([{ id: dyingId(), value: 1 }, { id: 'wounded', value: 1 }, { id: woundedId(), value: 1 }], dyingId(), 0, 4);
            const wounded = after.filter(c => getConditionSlug(c.id) === 'wounded');
            expect(wounded).toHaveLength(1);
            expect(wounded[0].value).toBe(2);
        });
        it('getDyingMax del personaggio resta la base (Robusto 5); il Condannato si applica dentro le funzioni', () => {
            expect(getDyingMax({ generalStats: { dyingMax: 5 } })).toBe(5);
            // la stessa base 5 con Condannato 2 dà 3 dentro le funzioni, non in getDyingMax
            expect(gainedConditionValue([doomed(2)], dyingId(), 5, getDyingMax({ generalStats: { dyingMax: 5 } }))).toBe(3);
        });
    });

    describe('aumentare Morente a mano ("+"): non somma Ferito (Ferito si somma solo quando si ottiene Morente)', () => {
        const dyingId = () => idOf('Dying');
        const woundedId = () => idOf('Wounded');

        it('Morente 1 + Ferito 1, "+" → Morente 2 (non 3); Ferito invariato', () => {
            const after = updateConditionValue([{ id: dyingId(), value: 1 }, { id: woundedId(), value: 1 }], dyingId(), 2, 4);
            expect(after.find(c => c.id === dyingId())?.value).toBe(2);
            expect(after.find(c => c.id === woundedId())?.value).toBe(1);
        });
        it('il valore non supera il massimo di Morente (Condannato 1: 3); Ferito si ferma a baseMax - 1 (3) anche con Condannato', () => {
            const list = [{ id: dyingId(), value: 3 }, { id: woundedId(), value: 2 }, { id: idOf('Doomed'), value: 1 }];
            expect(updateConditionValue(list, dyingId(), 4, 4).find(c => c.id === dyingId())?.value).toBe(3);
            expect(updateConditionValue(list, woundedId(), 3, 4).find(c => c.id === woundedId())?.value).toBe(3);
            expect(updateConditionValue(list, woundedId(), 4, 4).find(c => c.id === woundedId())?.value).toBe(3);
        });
        it('Ferito 3 + Condannato 2, "-" su Ferito → 2 (non resta schiacciato dal Condannato)', () => {
            const list = [{ id: woundedId(), value: 3 }, { id: idOf('Doomed'), value: 2 }];
            expect(updateConditionValue(list, woundedId(), 2, 4).find(c => c.id === woundedId())?.value).toBe(2);
        });
        it('altre condizioni: il valore passa invariato e le altre voci restano', () => {
            const after = updateConditionValue([{ id: 'frightened', value: 1 }, { id: dyingId(), value: 1 }], 'frightened', 3, 4);
            expect(after).toEqual([{ id: 'frightened', value: 3 }, { id: dyingId(), value: 1 }]);
        });
    });

    describe('guarigione a 1 PF o più (perde Morente e Privo di sensi)', () => {
        const dyingId = () => idOf('Dying');
        const woundedOf = (list: { id: string; value?: number }[]) => list.find(c => getConditionSlug(c.id) === 'wounded');

        it('Morente 2 a 0 PF, PF a 5 → niente Morente né Privo di sensi, Ferito 1', () => {
            const after = restoreHitPoints([{ id: dyingId(), value: 2 }], 0, 5);
            expect(slugs(after)).toEqual(['prone', 'wounded']);
            expect(woundedOf(after)?.value).toBe(1);
            expect(getGrantedConditions(after).map(g => g.slug)).not.toContain('unconscious');
        });
        it('stabilizzato a 0 PF (Morente già perso: Ferito 1 + Privo di sensi) → cura a 8 PF: Privo di sensi sparisce, Ferito non cambia', () => {
            const after = restoreHitPoints([{ id: idOf('Unconscious') }, { id: idOf('Wounded'), value: 1 }], 0, 8);
            expect(slugs(after)).toEqual(['prone', 'wounded']);
            expect(woundedOf(after)?.value).toBe(1);
        });
        it('Privo di sensi messo a mano a 0 PF (non Morente) → cura a 5 PF: tolto (unconscious.json: "If you are healed, you lose the unconscious condition")', () => {
            const after = restoreHitPoints([{ id: idOf('Unconscious') }], 0, 5);
            expect(slugs(after)).toEqual(['prone']);
        });
        it('Morente con Privo di sensi esplicito, guarito a 0 → 3 PF: perde tutti e due, Ferito 1', () => {
            const after = restoreHitPoints([{ id: dyingId(), value: 1 }, { id: idOf('Unconscious') }], 0, 3);
            expect(slugs(after)).toEqual(['prone', 'wounded']);
        });
        // Il test precedente fissava il contrario di Player Core p. 412 ("If you're unconscious and have more than 1 Hit Point… you wake up:
        // you take damage, provided it doesn't reduce you to 0 Hit Points; you receive healing other than the natural healing from resting").
        it('Privo di sensi a PF > 0 (sonno): si sveglia con una cura (12 → 20) o con un danno che non porta a 0 (12 → 5); a PF invariati resta', () => {
            const list = [{ id: idOf('Unconscious') }];
            expect(slugs(restoreHitPoints(list, 12, 20))).not.toContain('unconscious');
            expect(slugs(restoreHitPoints(list, 12, 5))).not.toContain('unconscious');
            expect(restoreHitPoints(list, 12, 12)).toBe(list);
        });
        it('senza passaggio da ≤0 a ≥1 PF non cambia nulla (la stessa lista torna)', () => {
            const list = [{ id: dyingId(), value: 2 }];
            expect(restoreHitPoints(list, 0, 0)).toBe(list); // ancora a 0
            expect(restoreHitPoints(list, 3, 8)).toBe(list); // già sopra 0
            expect(restoreHitPoints(list, 3, 0)).toBe(list); // danno
        });
        it('Ferito 3 con Diehard (dyingMax 5): Morente tolto con la guarigione → Ferito 4', () => {
            const after = restoreHitPoints([{ id: dyingId(), value: 1 }, { id: idOf('Wounded'), value: 3 }], 0, 4, 5);
            expect(woundedOf(after)?.value).toBe(4);
        });
        it('Morente presente due volte (slug e id Foundry): le toglie tutte, Ferito +1 una sola volta', () => {
            const after = restoreHitPoints([{ id: 'dying', value: 2 }, { id: dyingId(), value: 2 }], 0, 5);
            expect(slugs(after)).not.toContain('dying');
            expect(slugs(after)).not.toContain('unconscious');
            expect(after.filter(c => getConditionSlug(c.id) === 'wounded')).toHaveLength(1);
            expect(woundedOf(after)?.value).toBe(1);
        });
        it('Morente doppio con Ferito 1 già presente: Ferito 2 (non 3)', () => {
            const after = restoreHitPoints([{ id: 'dying', value: 1 }, { id: dyingId(), value: 1 }, { id: idOf('Wounded'), value: 1 }], 0, 5);
            expect(woundedOf(after)?.value).toBe(2);
        });
        it('Privo di sensi presente due volte (slug e id): le toglie tutte', () => {
            const after = restoreHitPoints([{ id: 'unconscious' }, { id: idOf('Unconscious') }], 0, 5);
            expect(slugs(after)).toEqual(['prone']);
        });
        it('senza Morente né Privo di sensi nulla cambia', () => {
            const list = [{ id: 'frightened', value: 1 }];
            expect(restoreHitPoints(list, 0, 10)).toBe(list);
        });
        it('riposo lungo da 0 PF con Morente: niente Morente né Privo di sensi (Ferito +1)', () => {
            const rested = applyLongRestToConditions([{ id: dyingId(), value: 2 }]);
            const after = restoreHitPoints(rested, 0, 12);
            expect(slugs(after)).toEqual(['prone', 'wounded']);
            expect(getDyingMax({ generalStats: { dyingMax: 5 } })).toBe(5);
            expect(getDyingMax({})).toBe(4);
        });
    });

    it('altre condizioni: la rimozione toglie solo quella (Prono → Impreparato concesso sparisce, nulla si aggiunge)', () => {
        const after = removeConditionWithGrants([{ id: idOf('Prone') }, { id: 'frightened', value: 2 }], idOf('Prone'));
        expect(slugs(after)).toEqual(['frightened']);
        expect(calculateConditionPenalties(after).statusAC).toBe(0);
    });

    it('un id assente non cambia la lista', () => {
        const list = [{ id: 'frightened', value: 1 }];
        expect(removeConditionWithGrants(list, idOf('Unconscious'))).toBe(list);
    });
});
