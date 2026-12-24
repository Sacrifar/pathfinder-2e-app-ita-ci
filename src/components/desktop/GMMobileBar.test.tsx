import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (key: string) => key }),
}));

// Import statico dopo il mock (che vitest solleva in cima): con isolate:false src/testSetup.ts rivaluta componenti e hook prima di
// ogni file con vi.mock, quindi il mock arriva anche se un file precedente ha gia' caricato il componente (niente vi.resetModules,
// che ricaricava l'intero dataset: B558).
import { GMMobileBar } from './GMMobileBar';
import { initialMobileView, shownMobileView } from '../../utils/gmMobileView';

describe('GMMobileBar', () => {
    it('mostra le 4 viste nell\'ordine Iniziativa, Mostro, Cerca, Sessione', () => {
        const html = renderToStaticMarkup(<GMMobileBar view="initiative" onChange={() => undefined} />);
        const labels = [...html.matchAll(/<span>(gm\.mobile\.[a-z]+)<\/span>/g)].map(match => match[1]);
        expect(labels).toEqual(['gm.mobile.initiative', 'gm.mobile.monster', 'gm.mobile.search', 'gm.mobile.session']);
        expect(html).toContain('aria-label="gm.mobile.label"');
    });

    it('senza sessione con vista salvata Iniziativa la barra marca Sessione (la vista mostrata)', () => {
        const shown = shownMobileView(initialMobileView('initiative'), false);
        const html = renderToStaticMarkup(<GMMobileBar view={shown} onChange={() => undefined} />);
        expect(html).toMatch(/aria-pressed="true" aria-current="true"[^>]*>(?:(?!<\/button>).)*gm\.mobile\.session/);
        expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    });

    it('solo il pulsante della vista scelta ha aria-pressed e aria-current', () => {
        const html = renderToStaticMarkup(<GMMobileBar view="search" onChange={() => undefined} />);
        expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
        expect(html.match(/aria-pressed="false"/g)).toHaveLength(3);
        expect(html.match(/aria-current="true"/g)).toHaveLength(1);
        expect(html).toMatch(/aria-pressed="true" aria-current="true"[^>]*>(?:(?!<\/button>).)*gm\.mobile\.search/);
    });
});
