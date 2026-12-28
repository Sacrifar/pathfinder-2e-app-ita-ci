// @vitest-environment happy-dom
// Nella finestra dell'oggetto personalizzato «Effetti» compariva due volte: la legenda del riquadro e il titolo dell'editor.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { CustomEffectEditor } from './CustomEffectEditor';
import { CustomItemModal } from './CustomItemModal';

const titles = (element: ReactElement): string[] => {
    document.body.innerHTML = renderToStaticMarkup(<LanguageProvider>{element}</LanguageProvider>);
    return [...document.querySelectorAll('legend, h2, h3, h4')].map(e => e.textContent ?? '').filter(text => text === 'Effetti');
};

beforeEach(() => { localStorage.setItem('pf2e-language', 'it'); });
afterEach(() => { localStorage.clear(); document.body.innerHTML = ''; });

describe('titolo «Effetti»', () => {
    it('nella finestra dell\'oggetto personalizzato c\'è una volta sola', () => {
        expect(titles(<CustomItemModal onSave={() => undefined} onClose={() => undefined} />)).toHaveLength(1);
        expect(document.querySelector('[data-testid="custom-item-effects"] > legend')?.textContent).toBe('Effetti');
    });

    it('l\'editor degli effetti da solo (pacchetti, buff, equipaggiamento) lo tiene', () => {
        expect(titles(<CustomEffectEditor effects={[]} onChange={() => undefined} />)).toHaveLength(1);
    });
});
