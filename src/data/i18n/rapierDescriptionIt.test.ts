import { describe, it, expect } from 'vitest';
import equipmentIt from './equipment.it.json';

describe('Fioretto (Rapier): descrizione italiana', () => {
    it('usa «fioretto» come il nome (translations), senza il termine inglese nel testo', () => {
        const { names, descriptions } = equipmentIt as { names: Record<string, string>; descriptions: Record<string, string> };
        expect(names['Rapier']).toBe('Fioretto');
        const description = descriptions['tH5GirEy7YB3ZgCk'];
        expect(description).toContain('Il fioretto è una lama');
        expect(description).not.toMatch(/\brapier\b/i);
    });
});
