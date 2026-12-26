import { describe, expect, it } from 'vitest';
import { detailModalDepth, registerDetailModal, shouldCloseOnEscape } from './detailModalEscape';

const esc = (extra: Partial<Parameters<typeof shouldCloseOnEscape>[0]> = {}) => ({ key: 'Escape', defaultPrevented: false, dialogTarget: null, ...extra });
const mine = () => true;

describe('Esc nei detail-modal', () => {
    it('chiude il modale aperto con Esc, ignora gli altri tasti', () => {
        // Il registro e' di modulo (isolate:false): un file prima puo' aver lasciato modali montati. Si misura la differenza.
        const before = detailModalDepth();
        const id = Symbol('a');
        const unregister = registerDetailModal(id);
        expect(detailModalDepth()).toBe(before + 1);
        expect(shouldCloseOnEscape(esc(), id, mine)).toBe(true);
        expect(shouldCloseOnEscape(esc({ key: 'Enter' }), id, mine)).toBe(false);
        expect(shouldCloseOnEscape(esc({ key: 'Tab' }), id, mine)).toBe(false);
        unregister();
        expect(detailModalDepth()).toBe(before);
    });

    it('con due modali impilati chiude solo quello in cima, poi quello sotto', () => {
        const bottom = Symbol('bottom'); const top = Symbol('top');
        const unBottom = registerDetailModal(bottom);
        const unTop = registerDetailModal(top);
        expect(shouldCloseOnEscape(esc(), bottom, mine)).toBe(false);
        expect(shouldCloseOnEscape(esc(), top, mine)).toBe(true);
        unTop();
        expect(shouldCloseOnEscape(esc(), bottom, mine)).toBe(true);
        unBottom();
    });

    it('un tasto già gestito altrove (defaultPrevented) non chiude', () => {
        const id = Symbol('a'); const un = registerDetailModal(id);
        expect(shouldCloseOnEscape(esc({ defaultPrevented: true }), id, mine)).toBe(false);
        un();
    });

    it('un dialog aperto sopra il modale (con la propria gestione di Esc) tiene il tasto per sé; un dialog del modale no', () => {
        const id = Symbol('a'); const un = registerDetailModal(id);
        const other = {};
        expect(shouldCloseOnEscape(esc({ dialogTarget: other }), id, dialog => dialog !== other)).toBe(false);
        expect(shouldCloseOnEscape(esc({ dialogTarget: other }), id, dialog => dialog === other)).toBe(true);
        un();
    });

    it('un modale chiuso (non registrato) non reagisce', () => {
        expect(shouldCloseOnEscape(esc(), Symbol('x'), mine)).toBe(false);
    });
});
