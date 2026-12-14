// @vitest-environment happy-dom
/**
 * Causa T07 (lotto 2C): la carta di un rituale conosciuto mostra nome, prove e costo in italiano; in inglese i testi dei dati.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { getSpells } from '../../data/pf2e-loader';
import { getContentNameIt } from '../../data/translations';
import { RitualsPanel } from './RitualsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); });
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const card = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    const id = getSpells().find(s => s.name === 'Confound the Eye and Confuse the Mind')!.id;
    await act(async () => { root.render(<LanguageProvider><RitualsPanel rituals={[id]} onAddRitual={() => undefined} onRemoveRitual={() => undefined} /></LanguageProvider>); });
    return container.querySelector('.ritual-card')!.textContent ?? '';
};

describe('RitualsPanel', () => {
    it('in italiano mostra prove e costo tradotti', async () => {
        const text = await card('it');
        expect(text).toContain('Occultismo (addestrato)');
        expect(text).toContain('Inganno, Intrattenere, Occultismo o Furto');
        expect(text).toContain('costumi, oggetti di scena e reagenti');
        expect(text).not.toContain('Thievery');
        expect(getContentNameIt('spell', 'Confound the Eye and Confuse the Mind')).toBe('Confondere l\'Occhio e Confondere la Mente');
    });

    it('in inglese lascia i testi dei dati', async () => {
        const text = await card('en');
        expect(text).toContain('Deception, Performance, Occultism, or Thievery');
        expect(text).toContain('costumes, props, and reagents');
    });
});
