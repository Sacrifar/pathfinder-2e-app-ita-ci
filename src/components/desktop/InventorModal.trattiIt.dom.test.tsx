// @vitest-environment happy-dom
/**
 * QA n275: nelle tendine delle modifiche dell'arma (Semplicità Complessa, Colpo Letale) i tratti restavano in inglese
 * («versatile b», «deadly d8»). Ora usano gli stessi nomi delle schede delle armi (traitLabel.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { classes, getWeapons } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { InventorModal } from './InventorModal';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => (itDict as Record<string, string>)[k] ?? k }),
}));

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

describe('Inventore: tratti delle modifiche dell’arma in italiano', () => {
    it('Semplicità Complessa e Colpo Letale elencano i tratti coi nomi italiani', async () => {
        // Semplicità Complessa vale solo su un'arma semplice
        const sword = getWeapons().find(w => w.name === 'Mace')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Inventor')!.id, level: 16,
            classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id,
            inventorModifications: [{ name: 'Complex Simplicity', level: 1 }, { name: 'Deadly Strike', level: 15 }],
            equipment: [{ id: sword.id, instanceId: 'sw', name: sword.name, bulk: 1, invested: false, worn: false, wielded: { hands: 1 }, innovation: 'weapon' }],
        } as unknown as Character);
        await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />); });
        const label = (value: string) => Array.from(document.body.querySelectorAll('option')).find(o => o.getAttribute('value') === value)?.textContent;
        expect(['razing', 'versatile-b', 'versatile-p', 'versatile-s'].map(label)).toEqual(['Demolitrice', 'Versatile C', 'Versatile P', 'Versatile T']);
        expect(['deadly-d8', 'deadly-d10', 'deadly-d12'].map(label)).toEqual(['Micidiale d8', 'Micidiale d10', 'Micidiale d12']);
    });
});
