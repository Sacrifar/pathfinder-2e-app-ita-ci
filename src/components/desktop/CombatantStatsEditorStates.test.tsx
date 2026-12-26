import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatantStatsEditor } from './CombatantStatsEditor';

/* There is no DOM in this project's tests, so the states the editor reaches after a click (invalid text, failed save) are forced: the
 * mocked useState hands out the values of `forced` in call order (expression, invalid, saveFailed, version). What the user types and
 * what the fields send is covered by the pure field-operation tests in gmCombatantStats.test.ts. */
const forced = vi.hoisted(() => ({ values: [] as unknown[], calls: 0 }));
vi.mock('react', async () => {
    const actual = await vi.importActual<typeof import('react')>('react');
    const useState = (initial: unknown) => {
        const index = forced.calls++ % 4;
        return [index < forced.values.length ? forced.values[index] : initial, () => undefined];
    };
    return { ...actual, default: { ...actual, useState }, useState };
});
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'en' }) }));
vi.mock('../../styles/gm-session.css', () => ({}));

const render = (props: { localOnly?: boolean } = {}) => {
    forced.calls = 0;
    return renderToStaticMarkup(<CombatantStatsEditor name="Goblin 1" stats={{ hp: { value: 5, max: 12 }, ac: 16 }} onChange={() => undefined} {...props} />);
};
afterEach(() => { forced.values = []; forced.calls = 0; });

describe('stati dell\'editor di PF/CA (F6 L2, seguiti)', () => {
    it('di base nessun messaggio', () => {
        const html = render();
        expect(html).not.toContain('gm.statsHpInvalid');
        expect(html).not.toContain('gm.statsSaveFailed');
        expect(html).not.toContain('gm.statsCloudOff');
    });
    it('testo non capito nel campo danno/cura: compare gm.statsHpInvalid (come avviso) e il campo è marcato non valido', () => {
        forced.values = ['abc', true, false, 0];
        const html = render();
        expect(html).toContain('role="alert">gm.statsHpInvalid');
        expect(html).toContain('aria-invalid="true"');
    });
    it('salvataggio rifiutato: compare gm.statsSaveFailed e i campi si ricostruiscono dai valori a schermo (CA 16 ripristinata)', () => {
        forced.values = ['', false, true, 3];
        const html = render();
        expect(html).toContain('role="alert">gm.statsSaveFailed');
        expect(html).toContain('value="16"');
    });
    it('PF solo su questo dispositivo (permission-denied): l\'editor lo dice in un avviso', () => {
        const html = render({ localOnly: true });
        expect(html).toContain('role="status">gm.statsCloudOff');
    });
});
