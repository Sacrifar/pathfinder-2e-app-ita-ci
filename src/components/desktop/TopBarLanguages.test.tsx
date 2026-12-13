import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { TopBar } from './TopBar';

// Voce Lingue della testata desktop: tronca solo a destra con «…» (il tetto di larghezza sta sul riquadro, non come
// maxWidth inline sul valore che batteva `max-width: 100%` e faceva sbordare il testo da entrambi i lati).

const render = (props: Partial<React.ComponentProps<typeof TopBar>>) => {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider>
            <DiceRollerProvider>
                <TopBar characterName="Test" className="Investigator" level={5} speed={25} onMenuClick={() => undefined} onRestClick={() => undefined} {...props} />
            </DiceRollerProvider>
        </LanguageProvider>,
    ).replace(/<!-- -->/g, '');
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('TopBar: voce Lingue', () => {
    const langs = ['common', 'elven', 'dwarven', 'gnomish', 'halfling', 'orcish', 'draconic', 'celestial'];

    it('il riquadro ha la classe del tetto e il title col testo completo', () => {
        const html = render({ languages: langs });
        const m = html.match(/<div class="physical-stat physical-stat-optional physical-stat-languages" title="([^"]+)">/);
        expect(m).not.toBeNull();
        expect(m![1].split(', ').length).toBe(langs.length);
    });

    it('il valore non ha stili inline (niente maxWidth che sbordi) e porta la classe topbar-languages', () => {
        const html = render({ languages: langs });
        expect(html).toMatch(/<span class="physical-value topbar-languages">[^<]+<\/span>/);
        expect(html).not.toMatch(/topbar-languages"[^>]*style=/);
    });

    it('senza lingue il riquadro non compare', () => {
        expect(render({ languages: [] })).not.toContain('physical-stat-languages');
    });
});
