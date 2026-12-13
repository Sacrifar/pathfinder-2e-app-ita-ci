// @vitest-environment happy-dom
/** `item:magical` su difese (CA, tiri salvezza) si legge «Contro effetti magici»; sui Colpi resta «Oggetto magico». */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { OptionalModifierTicks } from './OptionalModifierTicks';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
afterEach(() => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    localStorage.clear();
});

const label = (selectors: string[], language: 'it' | 'en'): string => {
    localStorage.setItem('pf2e-language', language);
    const mod: OptionalRollModifier = { id: 'x', name: 'Antimagic', source: 'Antimagic', bonus: 1, bonusType: 'status', selectors, conditions: ['item:magical'] };
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><OptionalModifierTicks mods={[mod]} /></LanguageProvider>); });
    return container.textContent ?? '';
};

describe('etichetta di item:magical', () => {
    it.each([[['all-saves']], [['fortitude']], [['reflex', 'will']], [['ac', 'all-saves']], [['ac']]])('difese %j: effetti magici', selectors => {
        expect(label(selectors, 'it')).toContain('Contro effetti magici');
    });

    it('in inglese', () => {
        expect(label(['all-saves'], 'en')).toContain('Against magical effects');
    });

    it.each([[['strike-damage']], [['attack']]])('Colpi %j: oggetto magico', selectors => {
        const text = label(selectors, 'it');
        expect(text).toContain('Oggetto magico');
        expect(text).not.toContain('effetti magici');
    });
});
