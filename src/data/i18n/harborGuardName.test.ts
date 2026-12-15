import { describe, expect, it } from 'vitest';
import backgrounds from './backgrounds.it.json';

describe('Harbor Guard Moonlighter in italiano', () => {
    it('la descrizione chiama il corpo come il nome del background («Guardia Portuale»)', () => {
        const text = JSON.stringify(backgrounds);
        expect(text).toContain('La Guardia Portuale non è nota');
        expect(text).not.toMatch(/Guardi[ae] del Porto/);
    });
});
