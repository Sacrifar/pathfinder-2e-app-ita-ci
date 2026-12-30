// @vitest-environment happy-dom
/** Una modifica salvata che l'arma o l'innovazione attuale non ammette resta, e la finestra lo dice sotto lo slot */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { classes } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getWeapons } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { InventorModal } from './InventorModal';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => (itDict as Record<string, string>)[k] ?? k }),
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const inventor = (weapon: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 1,
    classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id,
    equipment: [{ id: getWeapons().find(w => w.name === weapon)!.id, name: weapon, quantity: 1, bulk: 1, innovation: 'weapon' }],
    inventorModifications: [{ name: 'Razor Prongs', level: 1 }],
} as unknown as Character);

async function shown(c: Character): Promise<string> {
    await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />); });
    return document.body.querySelector('.inventor-mod-slots')!.textContent ?? '';
}

describe('Inventore: modifica salvata che non vale più', () => {
    it('cambiata l’arma (da spada lunga a balestra) la finestra lo scrive', async () => {
        expect(await shown(inventor('Crossbow'))).toContain('Salvato: Rebbi Affilati, non valido in questo slot con le scelte attuali');
    });

    it('con un’arma adatta nessuna nota', async () => {
        expect(await shown(inventor('Longsword'))).not.toContain('Salvato:');
    });
});
