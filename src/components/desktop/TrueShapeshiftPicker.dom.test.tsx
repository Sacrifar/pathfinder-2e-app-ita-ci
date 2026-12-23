// @vitest-environment happy-dom
/**
 * Vera Metamorfosi nella linguetta Forma (testi italiani veri): si sceglie la nuova forma e si cambia. La regola è in utils/trueShapeshift.test.ts.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as italian } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { takeUntamedForm } from '../../utils/druidWildShapeBattleForm';
import { applyTurnStartEffects, tickTurnEffects } from '../../utils/turnEffects';
import { TrueShapeshiftPicker } from './TrueShapeshiftPicker';
import { BattleFormTab } from './BattleFormTab';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => italian[k] ?? k, language: 'it' }),
    useLocalizedName: () => (x: { name: string; nameIt?: string }) => x.nameIt ?? x.name,
    useLocalizedDescription: () => (x: { description?: string }) => x.description ?? '',
}));

vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: () => {} }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let sheet: Character;

function Sheet({ start }: { start: Character }) {
    const [character, setCharacter] = useState(start);
    sheet = character;
    return <TrueShapeshiftPicker character={character} onCharacterUpdate={setCharacter} />;
}

const shaped = (family: string, turns = 0) => Array.from({ length: turns }).reduce<Character>(
    c => recalculateCharacter(applyTurnStartEffects(tickTurnEffects(c))),
    recalculateCharacter(takeUntamedForm(recalculateCharacter({
        ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Druid')!,
        feats: ['untamed-form', 'true-shapeshifter'].map(featId => ({ featId, level: featId === 'untamed-form' ? 1 : 20, source: 'class' as const })),
    }), family)),
);
const shapeSelect = () => container.querySelector('select')!;
const optionByText = (text: RegExp) => Array.from(shapeSelect().options).find(o => text.test(o.textContent ?? ''))!;
const choose = (value: string) => act(async () => {
    shapeSelect().value = value;
    shapeSelect().dispatchEvent(new Event('change', { bubbles: true }));
});
const button = () => container.querySelector<HTMLButtonElement>('button')!;

describe('TrueShapeshiftPicker', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('testi italiani, i round che resteranno, e «Cambia forma» cambia', async () => {
        await act(async () => { root.render(<Sheet start={shaped('animal-form', 3)} />); });
        expect(container.textContent).toContain('Vera Metamorfosi (2 azioni)');
        expect(container.textContent).toContain('Round rimasti dopo il cambio: 7');
        const before = sheet.battleForm!.formId;
        const target = Array.from(shapeSelect().options).find(o => o.value !== before)!;
        await choose(target.value);
        expect(button().textContent).toBe('Cambia forma');
        await act(async () => { button().click(); });
        expect(sheet.battleForm!.formId).toBe(target.value);
        expect(sheet.battleForm!.roundsRemaining).toBe(7);
    });

    it('linguetta Forma dopo il cambio: la riga dei PF temporanei mostra i rimasti, non quelli della forma', async () => {
        const row = () => container.querySelector('[data-stat="temp-hp"]')?.textContent ?? '';
        function Tab({ start }: { start: Character }) {
            const [character, setCharacter] = useState(start);
            sheet = character;
            return <BattleFormTab character={character} onCharacterUpdate={setCharacter} />;
        }
        const start = shaped('animal-form');
        const hurt = recalculateCharacter({ ...start, hitPoints: { ...start.hitPoints, temporary: 3 } });
        await act(async () => { root.render(<Tab start={hurt} />); });
        expect(row()).toContain(`${italian['battleForm.tempHpGranted']} · ${italian['battleForm.tempHpNow']} 3`);
        await choose(Array.from(shapeSelect().options).find(o => o.value !== hurt.battleForm!.formId && /animale/i.test(o.textContent ?? ''))!.value);
        await act(async () => { Array.from(container.querySelectorAll('button')).find(b => b.textContent === 'Cambia forma')!.click(); });
        expect(row()).toBe(`${italian['battleForm.tempHp']}3${italian['battleForm.tempHpKept']}`);
        // Dalla forma di parassita, che non ne dà: la riga dice 0, non i PF della nuova forma
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await act(async () => { root.render(<Tab start={shaped('pest-form')} />); });
        expect(row()).toBe('');
        await choose(optionByText(/animale/i).value);
        await act(async () => { Array.from(container.querySelectorAll('button')).find(b => b.textContent === 'Cambia forma')!.click(); });
        expect(row()).toBe(`${italian['battleForm.tempHp']}0${italian['battleForm.tempHpKept']}`);
    });

    it('forma che non ha più tempo: pulsante spento e perché', async () => {
        await act(async () => { root.render(<Sheet start={shaped('pest-form', 12)} />); });
        await choose(optionByText(/animale/i).value);
        expect(button().disabled).toBe(true);
        expect(container.textContent).toContain(italian['battleForm.trueShapeshiftNoTime']);
    });
});
