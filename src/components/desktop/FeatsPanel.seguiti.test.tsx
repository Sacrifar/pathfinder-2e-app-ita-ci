// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { FeatsPanel } from './FeatsPanel';

afterEach(() => vi.unstubAllGlobals());

it('il conteggio dei talenti segue il livello di Colpo Reattivo anche se resta salvato', () => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
    const character = createEmptyCharacter();
    character.feats = [
        { featId: 'toughness', source: 'general', level: 3 },
        { featId: 'reactive-strike', source: 'bonus', level: 9, grantedBy: 'doctrine:battle-creed:reactive-strike' },
    ];
    for (const level of [9, 8, 9]) {
        const html = renderToStaticMarkup(<LanguageProvider><FeatsPanel character={{ ...character, level }} onFeatClick={vi.fn()} hideBrowse /></LanguageProvider>);
        const doc = new DOMParser().parseFromString(html, 'text/html');
        expect(doc.querySelectorAll('[data-testid="owned-reactive-strike"]')).toHaveLength(level === 9 ? 1 : 0);
        expect(doc.querySelector('.feat-count')?.textContent).toBe(level === 9 ? '2 totali' : '1 totali');
    }
});

for (const language of ['it', 'en']) it('L5.13 Robustezza rimane visibile ma conta una volta, ' + language, () => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    const character = createEmptyCharacter();
    character.level = 3;
    character.feats = [
        { featId: 'AmP0qu7c5dlBSath', source: 'general', level: 3 },
        { featId: 'toughness', source: 'bonus', level: 2, grantedBy: 'battle-harbinger-dedication' },
    ];
    const html = renderToStaticMarkup(<LanguageProvider><FeatsPanel character={character} onFeatClick={vi.fn()} hideBrowse /></LanguageProvider>);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelectorAll('[data-testid="owned-toughness"]')).toHaveLength(2);
    expect(doc.querySelector('.feat-count')?.textContent).toBe(language === 'it' ? '1 totali' : '1 total');
    expect(doc.querySelector('[data-testid="owned-toughness"][title]')?.textContent).toContain(language === 'it' ? 'Copia senza effetto' : 'Duplicate with no effect');
    expect(character.feats).toHaveLength(2);
});
