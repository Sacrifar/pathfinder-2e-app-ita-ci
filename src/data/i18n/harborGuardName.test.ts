import { describe, expect, it } from 'vitest';
import backgrounds from './backgrounds.it.json';

describe('Harbor Guard Moonlighter in italiano', () => {
    it('la descrizione chiama il corpo come il nome del background («Guardia del Porto», nome dell\'editore: utente 2026-12-23)', () => {
        const text = JSON.stringify(backgrounds);
        expect(text).toContain('La Guardia del Porto non è nota');
        expect(text).not.toMatch(/Guardi[ae] Portual[ei]/);
    });
});
