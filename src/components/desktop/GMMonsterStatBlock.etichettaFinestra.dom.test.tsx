// @vitest-environment happy-dom
/**
 * QA ondata 3, DIF-1. La finestra dei dadi del GM scrive l'etichetta di un tiro del mostro nella lingua del GM («Anguilla Elettrica: Fauci»),
 * mentre alla sessione va sempre il nome salvato (inglese) con le sue parti: è il registro a tradurre per chi legge.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import type { GMMonster } from '../../data/gmMonsters';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { localizeSavedMonster } from '../../utils/summonLocalization';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ui = vi.hoisted(() => ({ language: 'it' }));
const session = vi.hoisted(() => ({ calls: [] as Array<{ rolled: Record<string, unknown>; label: string; parts: unknown }> }));

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        t: (key: string) => ((ui.language === 'it' ? itDict : enDict) as Record<string, string>)[key] ?? key,
        language: ui.language,
    }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));
vi.mock('../../hooks/useDiceRoller', () => ({
    useDiceRoller: () => ({
        rolls: [],
        rollDiceWithResults: (formula: string, label?: string) => ({ formula, label: label ?? '', total: 10, rolls: [], timestamp: 0 }),
    }),
}));
vi.mock('../../services/gmSession', () => ({
    rollSessionMonster: vi.fn((dice: { rollDiceWithResults: (formula: string, label?: string) => Record<string, unknown> }, _monster: unknown, _name: string, formula: string, label: string, _secret: boolean, _initiative: unknown, parts: unknown) => {
        session.calls.push({ rolled: dice.rollDiceWithResults(formula, label), label, parts });
        return { id: `r${session.calls.length}`, total: 10, rolls: [], timestamp: 0 };
    }),
}));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    ui.language = 'it';
    session.calls.length = 0;
    localStorage.clear();
    sessionStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

const monsterOf = async (id: string): Promise<GMMonster> => foundryCreatureToGMMonster((await loadCreature(id))!, { id: `db:${id}` });
const press = async (button: Element) => { await act(async () => { (button as HTMLButtonElement).click(); }); };

const attackRollLabel = async (props: { monster: GMMonster; logMonster: GMMonster }) => {
    await act(async () => { root.render(<GMMonsterStatBlock {...props} />); });
    const button = container.querySelector('.gm-attack-roll button');
    expect(button).not.toBeNull();
    await press(button!);
    expect(session.calls.length).toBe(1);
    return session.calls[0];
};

describe('etichetta del tiro nella finestra dei dadi del GM', () => {
    it('copia dell\'archivio in italiano: la finestra dice «Anguilla Elettrica: Fauci», la sessione riceve il nome inglese', async () => {
        const saved: GMMonster = { ...(await monsterOf('electric-eel')), id: 'copia-1' };
        const call = await attackRollLabel({ monster: localizeSavedMonster(saved, 'it'), logMonster: saved });
        // Alla sessione: invariato (nome salvato e parti, tradotte da chi legge)
        expect(call.label).toMatch(/^Electric Eel: Jaws - /);
        expect((call.parts as Array<{ s?: string }>)[0]).toEqual({ s: 'Electric Eel' });
        // Alla finestra dei dadi del GM: nella sua lingua
        const window = call.rolled.displayLabel as string;
        expect(window).toMatch(/^Anguilla Elettrica: Fauci - /);
        expect(window).not.toContain('Electric Eel');
        expect(window).not.toContain('Jaws');
    });

    it('in inglese e per un mostro creato a mano la finestra non cambia l\'etichetta', async () => {
        const saved: GMMonster = { ...(await monsterOf('electric-eel')), id: 'copia-1' };
        ui.language = 'en';
        const english = await attackRollLabel({ monster: saved, logMonster: saved });
        expect(english.rolled.displayLabel).toBeUndefined();
        session.calls.length = 0;
        act(() => { root.unmount(); });
        root = createRoot(container);
        ui.language = 'it';
        const handMade: GMMonster = { ...saved, source: '' };
        const hand = await attackRollLabel({ monster: handMade, logMonster: handMade });
        expect(hand.rolled.displayLabel).toBeUndefined();
        expect(hand.label).toMatch(/^Electric Eel: Jaws - /);
    });
});
