// @vitest-environment happy-dom
/**
 * QA giro D (N8): il Potenziamento dello Scudo conta solo se l'oggetto è «Indossato» (come ogni oggetto senza il tratto investito: `isItemActive`).
 * Il select dello scudo mostra un avviso quando l'oggetto non è indossato, e non lo mostra quando lo è.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../../../types';
import type { Character, EquippedItem } from '../../../types';
import { getGear, getShields } from '../../../data/pf2e-loader';
import { getClassIdByName } from '../../../data/classMetadata';
import { recalculateCharacter } from '../../../utils/characterRecalculator';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const T: Record<string, string> = {
    'gear.itemChoices': 'Scelte', 'gear.itemChoice.designatedShield': 'Scudo con questo potenziamento',
    'gear.itemChoice.augmentationNotWorn': 'AVVISO-NON-INDOSSATO', 'ui.selectPlaceholder': 'Seleziona',
};
import { vi } from 'vitest';
vi.mock('../../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => T[key] ?? key, language: 'it' }),
}));

import { ItemRuleChoices } from './ItemRuleChoices';

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => { root.unmount(); }); container.remove(); });

function sheet(worn: boolean, invested = false): { c: Character; rules: unknown } {
    const g = getGear().find(x => x.name === 'Shield Augmentation')!;
    const s = getShields().find(x => x.name === 'Buckler')!;
    const equipment: EquippedItem[] = [
        { id: s.id, instanceId: 's-1', name: s.name, bulk: 1, quantity: 1 } as EquippedItem,
        { id: g.id, instanceId: 'aug-1', name: g.name, bulk: 0, quantity: 1, ...(worn ? { worn: true } : {}), ...(invested ? { invested: true } : {}) } as EquippedItem,
    ];
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3, equipment, equippedShield: s.id, equippedShieldInstanceId: 's-1' } as unknown as Character);
    return { c, rules: g.rules };
}
const render = (worn: boolean, invested = false) => {
    const { c, rules } = sheet(worn, invested);
    act(() => { root.render(<ItemRuleChoices character={c} rules={rules} instanceKey="aug-1" onCharacterUpdate={() => {}} />); });
    return container.textContent ?? '';
};

describe('N8: avviso del potenziamento non indossato', () => {
    it('non indossato: compare l\'avviso accanto al select dello scudo', () => {
        const text = render(false);
        expect(text).toContain('Scudo con questo potenziamento');
        expect(text).toContain('AVVISO-NON-INDOSSATO');
    });
    it('investito ma non indossato (stesso criterio di isItemActive): nessun avviso', () => {
        const text = render(false, true);
        expect(text).not.toContain('AVVISO-NON-INDOSSATO');
    });
    it('indossato: nessun avviso', () => {
        const text = render(true);
        expect(text).toContain('Scudo con questo potenziamento');
        expect(text).not.toContain('AVVISO-NON-INDOSSATO');
    });
});
