// @vitest-environment happy-dom
/**
 * Effetti di un solo uso sul percorso reale (hook + store delle spunte): il tiro che consuma la spunta spegne l'effetto; disarmare la spunta o
 * chiudere la finestra con la spunta armata non lo spegne; un effetto che dura con spunta (Whispering Staff) resta acceso dopo il tiro; un effetto applicato
 * da solo (Outcast's Curse) non ha spunta né spegnimento.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect, defaultEffectRank } from '../utils/effectInstances';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, finishCastModifiers, getArmedModifiers, setArmedModifier } from '../utils/optionalRollStore';
import { buildCheckRollDegree, staticCheckDegreeRules } from '../utils/checkRollDegree';
import { buildSaveRollDegree } from '../utils/saveRollDegree';
import { useSpentEffects } from './useSpentEffects';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let current: Character;
const updates = vi.fn<(c: Character) => void>();
const Probe = () => { useSpentEffects(current, updates); return null; };

const withEffects = (...names: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10,
    activeEffects: names.map(n => { const def = getEffectByName(n)!; return createActiveEffect(def, `inst-${n}`, { rank: defaultEffectRank(def) }); }),
} as Character);
const tickOf = (c: Character, name: string) => listOptionalRollModifiers(c).find(m => m.rollTwice && m.source === name)!;

beforeEach(async () => {
    updates.mockClear();
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
});
const mount = async (c: Character) => { current = c; await act(async () => { root.render(<Probe />); }); };

describe('useSpentEffects', () => {
    it('Sure Strike: il tiro per colpire che consuma la spunta spegne l\'effetto (e solo quello)', async () => {
        const c = withEffects('Sure Strike', 'Bless Ally');
        await mount(c);
        setArmedModifier(tickOf(c, 'Sure Strike'), true);
        await act(async () => { applyArmedModifiers('attack', 10, []); });
        expect(updates).toHaveBeenCalledTimes(1);
        const next = updates.mock.calls[0][0];
        expect((next.activeEffects ?? []).map(e => e.id)).toEqual(['inst-Bless Ally']);
    });
    it('un tiro di un altro selettore non consuma la spunta: l\'effetto resta', async () => {
        const c = withEffects('Sure Strike');
        await mount(c);
        setArmedModifier(tickOf(c, 'Sure Strike'), true);
        await act(async () => { applyArmedModifiers('will', 10, []); });
        expect(updates).not.toHaveBeenCalled();
    });
    it('disarmare la spunta o chiudere la finestra non spende l\'effetto', async () => {
        const c = withEffects('Sure Strike');
        await mount(c);
        const tick = tickOf(c, 'Sure Strike');
        setArmedModifier(tick, true);
        setArmedModifier(tick, false);
        await act(async () => { finishCastModifiers(); applyArmedModifiers('attack', 10, []); });
        expect(updates).not.toHaveBeenCalled();
    });
    it('chiudo la finestra con la spunta ancora armata: l\'effetto non si spegne e la spunta resta armata; il tiro dopo la consuma e lo spegne', async () => {
        const c = withEffects('Sure Strike');
        await mount(c);
        setArmedModifier(tickOf(c, 'Sure Strike'), true);
        // la finestra dei dadi si chiude (finishCastModifiers) senza che nessun tiro abbia consumato la spunta
        await act(async () => { finishCastModifiers(); });
        expect(updates).not.toHaveBeenCalled();
        expect(getArmedModifiers().map(m => m.source)).toEqual(['Sure Strike']);
        await act(async () => { applyArmedModifiers('attack', 10, []); });
        expect(updates).toHaveBeenCalledTimes(1);
        expect(updates.mock.calls[0][0].activeEffects ?? []).toEqual([]);
    });
    it('un effetto applicato da solo (Outcast\'s Curse) non ha una spunta: il tiro di skill-deception lo applica (sfortuna nel tiro) e non lo spegne', async () => {
        const c = withEffects("Outcast's Curse (Success)");
        await mount(c);
        expect(tickOf(c, "Outcast's Curse (Success)")).toBeUndefined();
        // il tiro come lo costruisce la scheda: spunte armate (nessuna) + regole dello stato del personaggio
        let degree!: ReturnType<typeof buildCheckRollDegree>;
        await act(async () => {
            const armed = applyArmedModifiers('skill-deception', 10, []);
            degree = buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(c, 'skill-deception'));
        });
        expect(degree.rollTwice).toBe('lower');
        expect(degree.rollTwiceFrom).toEqual(["Outcast's Curse (Success)"]);
        // un tiro che l'effetto non copre non è toccato
        expect(buildCheckRollDegree([], 'dc', staticCheckDegreeRules(c, 'skill-athletics')).rollTwice).toBeUndefined();
        // nessuna spunta consumata, quindi nessuno spegnimento: l'effetto resta
        expect(updates).not.toHaveBeenCalled();
        expect(getArmedModifiers()).toEqual([]);
    });
    it('effetto spento a mano con la spunta armata: la spunta se ne va e il tiro dopo non è raddoppiato', async () => {
        const c = withEffects('Sure Strike');
        await mount(c);
        setArmedModifier(tickOf(c, 'Sure Strike'), true);
        expect(getArmedModifiers()).toHaveLength(1);
        // il giocatore toglie l'effetto dalla scheda: lo stesso componente riceve il personaggio senza l'effetto
        await mount({ ...c, activeEffects: [] });
        expect(getArmedModifiers()).toHaveLength(0);
        await act(async () => { applyArmedModifiers('attack', 10, []); });
        expect(updates).not.toHaveBeenCalled();
    });
    it('un altro effetto acceso non perde la spunta armata quando se ne spegne un secondo', async () => {
        const c = withEffects('Sure Strike', 'Bless Ally');
        await mount(c);
        setArmedModifier(tickOf(c, 'Sure Strike'), true);
        setArmedModifier(tickOf(c, 'Bless Ally'), true);
        await mount({ ...c, activeEffects: (c.activeEffects ?? []).filter(e => e.id !== 'inst-Bless Ally') });
        expect(getArmedModifiers().map(m => m.source)).toEqual(['Sure Strike']);
    });
    it('un effetto che dura (Whispering Staff): il tiro consuma la spunta ma l\'effetto resta acceso', async () => {
        const c = withEffects('Whispering Staff (Ally)');
        await mount(c);
        setArmedModifier(tickOf(c, 'Whispering Staff (Ally)'), true);
        await act(async () => { applyArmedModifiers('will', 10, []); });
        expect(updates).not.toHaveBeenCalled();
    });
});

// Bonus numerici di un solo tiro (`removeAfterRoll` sul FlatModifier): stessa strada di Sure Strike
describe('useSpentEffects: bonus da un tiro', () => {
    const bonusTick = (c: Character, name: string) => listOptionalRollModifiers(c).find(m => m.source === name)!;
    const left = () => (updates.mock.calls[0][0].activeEffects ?? []).map(e => e.id);

    // [effetto, selettori del tiro che lo consuma, bonus atteso nel tiro]
    it.each([
        ['Hand Chords', ['perception'], 1],
        ['Hand Chords', ['skill-athletics'], 1],
        ['Hand Chords', ['spell-attack'], 1],
        ["Vanguard's Shield", ['reflex'], 2],
        ["You're an Embarrassment", ['will'], 1],
        ['Mythic Allies (Circumstance Bonus)', ['attack'], 4],
        // iniziativa: i selettori che manda useInitiativeRoll con la Percezione
        ['Scout', ['initiative', 'perception', 'initiative-perception'], 1],
    ] as Array<[string, string[], number]>)('%s sul tiro %j: il bonus entra, e il tiro spegne l\'effetto (e solo quello)', async (name, selectors, bonus) => {
        const c = withEffects(name, 'Bless Ally');
        await mount(c);
        setArmedModifier(bonusTick(c, name), true);
        let rolled = 0;
        await act(async () => { rolled = applyArmedModifiers(selectors, 10, []).modifier; });
        expect(rolled).toBe(10 + bonus);
        expect(updates).toHaveBeenCalledTimes(1);
        expect(left()).toEqual(['inst-Bless Ally']);
    });

    it('un tiro che il bonus non riguarda non lo consuma; senza spunta armata nessun tiro spegne l\'effetto', async () => {
        const c = withEffects("Vanguard's Shield");
        await mount(c);
        await act(async () => { applyArmedModifiers('will', 10, []); });
        setArmedModifier(bonusTick(c, "Vanguard's Shield"), true);
        await act(async () => { applyArmedModifiers('attack', 10, []); });
        expect(updates).not.toHaveBeenCalled();
    });

    it('disarmare la spunta o chiudere la finestra non spende il bonus', async () => {
        const c = withEffects('Hand Chords');
        await mount(c);
        const m = bonusTick(c, 'Hand Chords');
        setArmedModifier(m, true);
        setArmedModifier(m, false);
        await act(async () => { finishCastModifiers(); applyArmedModifiers('will', 10, []); });
        expect(updates).not.toHaveBeenCalled();
    });

    it('Tempt Fate: nel tiro salvezza con la spunta entrano il +1 e la regola dei gradi, poi l\'effetto si spegne', async () => {
        const c = withEffects('Tempt Fate');
        await mount(c);
        setArmedModifier(bonusTick(c, 'Tempt Fate'), true);
        // come la scheda: le regole del personaggio si leggono PRIMA che il tiro consumi la spunta
        const statics = buildSaveRollDegree(c, 'will', []).rules.map(r => r.label);
        await act(async () => { applyArmedModifiers('will', 10, []); });
        expect(statics).toContain('Tempt Fate');
        expect(updates.mock.calls[0][0].activeEffects ?? []).toEqual([]);
    });
});
