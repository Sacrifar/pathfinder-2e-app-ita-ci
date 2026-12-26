// @vitest-environment happy-dom
/**
 * Lotto H7 (revisione di #178): la riga del pannello di Bolt of War (Jistkan War Crossbow) non dice «+10 al danno»: i 10 sono danno da spargimento, si tirano a parte
 * (pulsante «Danno da spargimento» del Colpo) e non entrano nel totale. Testo in italiano e in inglese.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getWeapons } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const fighter = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
    equipment: [{ id: getWeapons().find(w => w.name === 'Jistkan War Crossbow')!.id, name: 'Jistkan War Crossbow', quantity: 1, bulk: 1, wielded: { hands: 2 } } as never],
} as Character);
const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><SituationalEffectsPanel character={fighter()} onCharacterUpdate={() => undefined} /></LanguageProvider>); });
};

beforeEach(() => {
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
});

describe('Bolt of War nel pannello situazionale: 10 danni da spargimento a parte', () => {
    it('italiano: «+10 danni da spargimento di tipo perforante, a parte»', async () => {
        await mount('it');
        expect(container.textContent).toContain('+10 danni da spargimento di tipo perforante, a parte');
        expect(container.textContent).toContain('spargimento');
    });
    it('inglese: «+10 piercing splash damage, rolled apart»', async () => {
        await mount('en');
        expect(container.textContent).toContain('+10 piercing splash damage, rolled apart');
    });
});
