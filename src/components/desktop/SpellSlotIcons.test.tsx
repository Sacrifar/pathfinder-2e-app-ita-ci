import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { localizeTrait } from '../../utils/traitLabel';
import { SpellSlotIcons } from './SpellSlotIcons';

const render = (node: React.ReactElement, lang: 'it' | 'en') => {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('SpellSlotIcons (S03)', () => {
    it('3 slot di cui 1 usato: mostra «2/3» e i title in italiano', () => {
        const html = render(<SpellSlotIcons max={3} isAvailable={i => i < 2} />, 'it');
        expect(html).toContain('>2/3<');
        expect(html).toContain('title="Disponibile"');
        expect(html).toContain('title="Usato"');
        expect(html).toContain('aria-label="2/3 slot disponibili"');
        expect(html.match(/slot-icon available/g)).toHaveLength(2);
        expect(html.match(/slot-icon used/g)).toHaveLength(1);
    });
    it('in inglese i title sono «Available» / «Used»', () => {
        const html = render(<SpellSlotIcons max={2} isAvailable={() => false} />, 'en');
        expect(html).toContain('>0/2<');
        expect(html).toContain('title="Used"');
        expect(html).not.toContain('title="Available"');
    });
    it('il contatore non ha stile in linea (lo stile sta in `.slot-icons .slot-count`, desktop.css)', () => {
        const html = render(<SpellSlotIcons max={3} isAvailable={() => true} />, 'it');
        const counter = html.match(/<span[^>]*data-testid="slot-count"[^>]*>/)?.[0] ?? '';
        expect(counter).toContain('class="slot-count"');
        expect(counter).not.toContain('style=');
    });
    it('nessuno slot: niente contatore', () => {
        expect(render(<SpellSlotIcons max={0} isAvailable={() => true} />, 'it')).not.toContain('slot-count');
    });
});

describe('tratto Spellshape (S26)', () => {
    it('è «Magimorfico» in italiano e «Spellshape» in inglese', () => {
        expect(localizeTrait('spellshape', 'it')).toBe('Magimorfico');
        // C2 (2I, T28): in inglese l'etichetta, mai lo slug
        expect(localizeTrait('spellshape', 'en')).toBe('Spellshape');
    });
});
