import { describe, it, expect, afterEach, vi } from 'vitest';
import { applyArmedModifiers, applyArmedToFormula, clearArmedModifiers, finishCastModifiers, getArmedModifiers, previewArmedToFormula, scopedModifierId, setArmedModifier, stackOptionalBonus, subscribeArmedModifiers, subscribeConsumedModifiers, sumArmedModifiers, takeHalfOnMissModifier } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';

const mod = (id: string, bonus: number, bonusType: string, selectors = ['perception']): OptionalRollModifier =>
    ({ id, name: id, bonus, bonusType, selectors, conditions: [], source: id });

describe('optional roll modifiers: typed stacking', () => {
    afterEach(() => clearArmedModifiers());

    it('a typed optional bonus does not stack with an existing bonus of the same type', () => {
        // Amulet of the Third Eye (+2 item Perception) + Eyes of the Cat (+2 item, visual)
        const existing = [{ type: 'item' as const, bonus: 2, selector: 'perception' as const }];
        setArmedModifier(mod('eyes-of-the-cat', 2, 'item'), true);
        expect(sumArmedModifiers('perception', existing)).toBe(0);
        expect(applyArmedModifiers('perception', 20, existing).modifier).toBe(20);
    });

    it('only the higher of a type applies; other types and untyped add up', () => {
        const used = [mod('a', 1, 'circumstance'), mod('b', 2, 'circumstance'), mod('c', 1, 'status'), mod('d', 1, 'untyped')];
        expect(stackOptionalBonus(used, 'perception')).toBe(4);
        // An existing +1 status bonus absorbs the optional +1 status
        expect(stackOptionalBonus(used, 'perception', [{ type: 'status', bonus: 1, selector: 'perception' }])).toBe(3);
        // An existing bonus on another selector does not count
        expect(stackOptionalBonus(used, 'perception', [{ type: 'status', bonus: 1, selector: 'will' }])).toBe(4);
    });

    it('a higher optional bonus adds only the difference', () => {
        const existing = [{ type: 'item' as const, bonus: 1, selector: 'perception' as const }];
        expect(stackOptionalBonus([mod('x', 3, 'item')], 'perception', existing)).toBe(2);
    });
    it('a conditional buff (the optional modifier itself) never absorbs its own tick', () => {
        // Custom material "+1 status AC only against magical creatures": buff with `condition` + its optional tick
        const conditionalBuff = { type: 'status' as const, bonus: 1, selector: 'ac' as const, condition: 'against magical creatures' };
        setArmedModifier(mod('buff:x', 1, 'status', ['ac']), true);
        expect(sumArmedModifiers('ac', [conditionalBuff])).toBe(1);
        // An always-on status bonus still absorbs it
        expect(sumArmedModifiers('ac', [conditionalBuff, { type: 'status', bonus: 1, selector: 'ac' }])).toBe(0);
        clearArmedModifiers();
        expect(sumArmedModifiers('ac', [conditionalBuff])).toBe(0);
    });
    it('uses only the worst typed penalty across initiative and its skill, counting existing penalties', () => {
        const used = [mod('init', -1, 'status', ['initiative']), mod('skill', -2, 'status', ['skill-stealth'])];
        expect(stackOptionalBonus(used, ['initiative', 'skill-stealth'])).toBe(-2);
        expect(stackOptionalBonus(used, ['initiative', 'skill-stealth'], [{ type: 'status', bonus: -3, selector: 'initiative' }])).toBe(0);
    });
});

describe('spunta condivisa tra più tiri dello stesso lancio (Potenza stregonesca su Guarigione)', () => {
    afterEach(() => clearArmedModifiers());
    const potency: OptionalRollModifier = { id: 'class:sorcerous-potency', name: 'Sorcerous Potency', bonus: 2, bonusType: 'status', selectors: ['spell-damage', 'spell-healing'], sharedAcross: ['spell-damage', 'spell-healing'], conditions: [], source: 'Sorcerous Potency' };

    it('il primo tiro non la consuma: vale anche per il secondo, poi sparisce', () => {
        setArmedModifier(potency, true);
        expect(applyArmedToFormula('spell-healing', '2d8').formula).toBe('2d8+2');
        expect(getArmedModifiers()).toHaveLength(1);
        expect(applyArmedToFormula('spell-damage', '2d8').formula).toBe('2d8+2');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('lo stesso ramo non la riceve due volte nello stesso lancio', () => {
        setArmedModifier(potency, true);
        expect(applyArmedToFormula('spell-damage', '2d8').formula).toBe('2d8+2');
        expect(applyArmedToFormula('spell-damage', '2d8').formula).toBe('2d8');
        expect(getArmedModifiers()).toHaveLength(1);
        expect(applyArmedToFormula('spell-healing', '2d8').formula).toBe('2d8+2');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('a fine lancio (finestra chiusa) la parte avanzata non passa al lancio dopo', () => {
        setArmedModifier(potency, true);
        applyArmedToFormula('spell-healing', '2d8');
        finishCastModifiers();
        expect(getArmedModifiers()).toHaveLength(0);
        expect(applyArmedToFormula('spell-damage', '2d8').formula).toBe('2d8');
    });

    it('una spunta ordinaria non usata resta armata anche a fine lancio (nessun tiro fatto)', () => {
        setArmedModifier(potency, true);
        finishCastModifiers();
        expect(getArmedModifiers()).toHaveLength(1);
    });

    it('togliere e rimettere la spunta a metà lancio non azzera i tiri già serviti: cura, toggle, cura → bonus una volta sola', () => {
        setArmedModifier(potency, true);
        expect(applyArmedToFormula('spell-healing', '2d8').formula).toBe('2d8+2');
        setArmedModifier(potency, false);
        setArmedModifier(potency, true);
        expect(applyArmedToFormula('spell-healing', '2d8').formula).toBe('2d8');
        expect(applyArmedToFormula('spell-damage', '2d8').formula).toBe('2d8+2');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('i dadi di una spunta condivisa già servita su quel tiro non rientrano nel calcolo (nemmeno nella formula)', () => {
        setArmedModifier({ ...potency, bonus: 0, dice: '1d6' }, true);
        const first = applyArmedToFormula('spell-healing', '2d8');
        expect(first.formula).toBe('2d8+1d6');
        const again = applyArmedToFormula('spell-healing', '2d8');
        expect(again.formula).toBe('2d8');
        expect(again.labelSuffix).toBe('');
    });

    it('una spunta legata al lancio (`castBound`, bonus pari al rango) non passa al lancio dopo, anche se mai usata', () => {
        setArmedModifier({ ...potency, castBound: true }, true);
        finishCastModifiers();
        expect(getArmedModifiers()).toHaveLength(0);
        // le altre spunte restano
        setArmedModifier(mod('other', 1, 'status', ['spell-damage']), true);
        finishCastModifiers();
        expect(getArmedModifiers()).toHaveLength(1);
    });

    it('una spunta senza `sharedAcross` si consuma al primo tiro come prima', () => {
        setArmedModifier({ ...potency, sharedAcross: undefined }, true);
        expect(applyArmedToFormula('spell-healing', '2d8').formula).toBe('2d8+2');
        expect(getArmedModifiers()).toHaveLength(0);
    });
});

describe('anteprima non consumante (title dei bottoni di danno delle armi)', () => {
    afterEach(() => clearArmedModifiers());
    const anthem = (scope: string): OptionalRollModifier => ({ id: scopedModifierId(scope, 'courageous-anthem'), name: 'Courageous Anthem', bonus: 1, bonusType: 'status', selectors: ['damage'], conditions: [], source: 'Courageous Anthem' });

    it('una spunta Inno +1 armata per lo scope arma compare nella formula e resta armata', () => {
        setArmedModifier(anthem('sword'), true);
        expect(previewArmedToFormula('damage', '1d8+4', [], 'sword').formula).toBe('1d8+4+1');
        expect(previewArmedToFormula('damage', '1d8+4', [], 'sword').formula).toBe('1d8+4+1');
        expect(getArmedModifiers()).toHaveLength(1);
        // il tiro vero la consuma
        expect(applyArmedToFormula('damage', '1d8+4', [], 'sword').formula).toBe('1d8+4+1');
        expect(getArmedModifiers()).toHaveLength(0);
        expect(previewArmedToFormula('damage', '1d8+4', [], 'sword').formula).toBe('1d8+4');
    });

    it('l\'anteprima non notifica nessun ascoltatore; il tiro vero sì', () => {
        const consumed = vi.fn();
        const armedChanged = vi.fn();
        const unsubscribeConsumed = subscribeConsumedModifiers(consumed);
        const unsubscribeArmed = subscribeArmedModifiers(armedChanged);
        try {
            setArmedModifier(anthem('sword'), true);
            armedChanged.mockClear(); // la spunta stessa notifica gli abbonati: conta solo ciò che segue
            previewArmedToFormula('damage', '1d8+4', [], 'sword');
            previewArmedToFormula('damage', '1d8+4', [], 'sword', true);
            expect(consumed).not.toHaveBeenCalled();
            expect(armedChanged).not.toHaveBeenCalled();
            expect(getArmedModifiers()).toHaveLength(1);
            applyArmedToFormula('damage', '1d8+4', [], 'sword');
            expect(consumed).toHaveBeenCalledTimes(1);
            expect(consumed.mock.calls[0][0].map((m: OptionalRollModifier) => m.name)).toEqual(['Courageous Anthem']);
            expect(armedChanged).toHaveBeenCalled();
            expect(getArmedModifiers()).toHaveLength(0);
        } finally {
            unsubscribeConsumed();
            unsubscribeArmed();
        }
    });

    it('una spunta di un\'altra arma non compare nell\'anteprima', () => {
        setArmedModifier(anthem('bow'), true);
        expect(previewArmedToFormula('damage', '1d8+4', [], 'sword').formula).toBe('1d8+4');
    });

    it('coincide con applyArmedToFormula con sharedAcross, extraAccept e critico (extra del critico a parte)', () => {
        const shared: OptionalRollModifier = { id: 'shared', name: 'Shared', bonus: 2, bonusType: 'status', selectors: ['damage', 'spell-healing'], sharedAcross: ['damage', 'spell-healing'], conditions: [], source: 'Shared' };
        const crit: OptionalRollModifier = { id: 'crit-only', name: 'Crit', bonus: 0, dice: '1d6', bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Crit', critical: true };
        const blocked = mod('blocked', 5, 'circumstance', ['damage']);
        const extraAccept = (m: OptionalRollModifier) => m.id !== 'blocked';
        for (const critical of [false, true]) {
            clearArmedModifiers();
            [shared, crit, blocked].forEach(m => setArmedModifier(m, true));
            const preview = previewArmedToFormula('damage', '1d8+4', [], undefined, critical, extraAccept);
            // l'anteprima non consuma: le tre spunte restano armate; il tiro vero (che poi le consuma) dà lo stesso risultato
            expect(getArmedModifiers()).toHaveLength(3);
            const real = applyArmedToFormula('damage', '1d8+4', [], undefined, critical, extraAccept);
            expect(preview).toEqual(real);
        }
        // spunte rimesse in gioco (il ciclo sopra le ha consumate): sul critico il dado del critico va a parte e la spunta
        // bloccata da extraAccept resta fuori
        clearArmedModifiers();
        [shared, crit, blocked].forEach(m => setArmedModifier(m, true));
        const critPreview = previewArmedToFormula('damage', '1d8+4', [], undefined, true, extraAccept);
        expect(critPreview.formula).toBe('1d8+4+2');
        expect(critPreview.criticalExtra).toBe('+1d6');
        clearArmedModifiers();
        [shared, crit].forEach(m => setArmedModifier(m, true));
        applyArmedToFormula('damage', '1d8', [], undefined, false);
        expect(previewArmedToFormula('damage', '1d8', [], undefined, false).formula).toBe('1d8');
        expect(previewArmedToFormula('spell-healing', '1d8', [], undefined, false).formula).toBe('1d8+2');
    });
});

describe('halfOnMiss modifier (Certain Stratagem)', () => {
    afterEach(() => clearArmedModifiers());
    const miss: OptionalRollModifier = { id: 'cs', name: 'Certain Stratagem', bonus: 0, dice: '2d6', bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Certain Stratagem', halfOnMiss: true };
    it('stays out of the normal damage formula and is taken once', () => {
        setArmedModifier(miss, true);
        expect(applyArmedToFormula('damage', '1d8+3', []).formula).toBe('1d8+3');
        expect(takeHalfOnMissModifier('damage')?.dice).toBe('2d6');
        expect(takeHalfOnMissModifier('damage')).toBeUndefined();
    });
});
