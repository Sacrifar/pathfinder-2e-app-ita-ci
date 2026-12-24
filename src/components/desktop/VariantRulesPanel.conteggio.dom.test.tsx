// @vitest-environment happy-dom
/**
 * Conteggio «Attive: N/M» del pannello delle regole varianti: lo stesso totale in italiano e in inglese
 * (QA ondata 3 giro 2: «N/6» contro «N/7»). La sotto-opzione dell'Archetipo Gratuito conta solo con l'Archetipo acceso.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { VariantRulesPanel } from './VariantRulesPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const mount = async (character: Character, language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider><VariantRulesPanel character={character} onCharacterUpdate={() => undefined} onClose={() => undefined} /></LanguageProvider>);
    });
};
afterEach(async () => {
    if (container?.isConnected) {
        await act(async () => { root.unmount(); });
        container.remove();
    }
    localStorage.clear();
});

const withRules = (rules: Partial<Character['variantRules']>): Character => {
    const c = createEmptyCharacter();
    return { ...c, variantRules: { ...c.variantRules, ...rules } };
};

describe('conteggio delle regole varianti', () => {
    it('nessuna regola: 0/6 in italiano e in inglese', async () => {
        await mount(withRules({}), 'it');
        expect(container.textContent).toContain('Attive: 0/6');
        await act(async () => { root.unmount(); });
        container.remove();
        await mount(withRules({}), 'en');
        expect(container.textContent).toContain('Active: 0/6');
    });

    it('Archetipo Gratuito acceso con la sotto-opzione: 2/7 in entrambe le lingue', async () => {
        const c = withRules({ freeArchetype: true, freeArchetypeIgnoreDedicationRestriction: true });
        await mount(c, 'it');
        expect(container.textContent).toContain('Attive: 2/7');
        await act(async () => { root.unmount(); });
        container.remove();
        await mount(c, 'en');
        expect(container.textContent).toContain('Active: 2/7');
    });

    it('il mazzo dei critici non entra nel conteggio', async () => {
        await mount(withRules({ criticalDeck: true, dualClass: true }), 'it');
        expect(container.textContent).toContain('Attive: 1/6');
    });
});
