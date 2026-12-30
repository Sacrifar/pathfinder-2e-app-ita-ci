// @vitest-environment happy-dom
/**
 * Il dado del Potenziamento Offensivo del costrutto si leggeva sulla scheda e sulla stampa ma il tiro del danno non lo tirava (trovato
 * dall'audit k9Minions): i pulsanti del danno ricevono la formula con quel dado, e il critico lo raddoppia come gli altri.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { classes } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { InventorModal } from './InventorModal';

const rollDice = vi.fn();
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => (itDict as Record<string, string>)[k] ?? k }),
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    rollDice.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const construct = (level: number): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level,
    classSpecializationId: getClassFeatureByName('Construct Innovation')!.id, inventorWeaponChoices: { offensiveBoost: 'fire' },
} as unknown as Character);

/** Le formule tirate dai pulsanti del danno normale e del critico del primo Colpo */
async function damageFormulas(c: Character): Promise<string[]> {
    await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />); });
    const buttons = document.body.querySelector('.inventor-construct .pet-damage-rolls')!.querySelectorAll<HTMLButtonElement>(':scope > .pet-damage-roll');
    for (const button of [buttons[0], buttons[1]]) await act(async () => { button.click(); });
    return rollDice.mock.calls.map(call => String(call[0]));
}

describe('Inventore: il Potenziamento Offensivo entra nel tiro del danno del costrutto', () => {
    it('dal 9° livello il d6 del tipo scelto si tira con il danno, anche sul critico', async () => {
        const [normal, critical] = await damageFormulas(construct(9));
        expect(normal).toMatch(/\+1d6$/);
        expect(critical).toContain('1d6');
    });

    it('sotto il 9° livello il tiro resta quello del Colpo', async () => {
        const [normal] = await damageFormulas(construct(8));
        expect(normal).not.toContain('1d6');
    });
});
