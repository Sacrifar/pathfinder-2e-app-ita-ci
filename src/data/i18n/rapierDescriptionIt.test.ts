import { describe, it, expect } from 'vitest';
import equipmentIt from './equipment.it.json';

describe('Spada da Lato (Rapier): descrizione italiana', () => {
    it('usa «spada da lato» come il nome (lotto 5), senza il termine inglese nel testo', () => {
        const { names, descriptions } = equipmentIt as { names: Record<string, string>; descriptions: Record<string, string> };
        expect(names['Rapier']).toBe('Spada da Lato');
        const description = descriptions['tH5GirEy7YB3ZgCk'];
        expect(description).toContain('La spada da lato è una lama');
        expect(description).not.toMatch(/\brapier\b/i);
    });
});
