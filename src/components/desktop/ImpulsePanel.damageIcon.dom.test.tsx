// @vitest-environment happy-dom
/**
 * Il tipo di danno dell'Elemental Blast con infusione è un'icona (DamageTypeIcon) con title e aria-label = parola del dizionario `damage.*`:
 * nel bottone dei danni e nel badge del tipo. La stringa del title del bottone resta testuale.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { migrateCharacter } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import type { Character } from '../../types';
import fixture from '../../utils/__fixtures__/char-kineticist-L5.json';
import { ImpulsePanel } from './ImpulsePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('ImpulsePanel: tipo di danno infuso come icona', () => {
    it('scegliendo «bludgeoning» come tipo infuso: icona nel bottone e nel badge, title e aria-label «Bludgeoning»', async () => {
        const base = migrateCharacter(fixture as unknown as Character);
        const c = recalculateCharacter({
            ...base,
            feats: [...base.feats, { featId: 'weapon-infusion', level: 1, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number]],
        } as Character);
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><ImpulsePanel character={c} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
        const sel = Array.from(container.querySelectorAll('select')).find(s => Array.from(s.options).some(o => o.value === 'bludgeoning')); // select «Tipo di danno» (Aria + Weapon Infusion): il contundente c'è solo grazie all'infusione
        expect(sel, 'select del tipo di danno').toBeTruthy();
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!;
            setter.call(sel, 'bludgeoning');
            sel!.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const icons = Array.from(container.querySelectorAll('.damage-type-icon'));
        expect(icons.length).toBeGreaterThanOrEqual(2); // badge + bottone
        for (const i of icons) {
            expect(i.getAttribute('title')).toBe('Bludgeoning');
            expect(i.querySelector('svg')?.getAttribute('aria-label')).toBe('Bludgeoning');
            expect(i.querySelector('svg')?.getAttribute('data-icon')).toBe('hammer');
        }
        expect(container.querySelector('.blast-dice-btn.attack .damage-type-icon')).toBeTruthy();
    });
});
