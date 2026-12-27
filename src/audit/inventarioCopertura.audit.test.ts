import { describe, expect, it } from 'vitest';
import { build, zonesWithoutProposal } from '../../scripts/audit/inventario-copertura.mjs';

/* L'inventario (docs/audit/INVENTARIO-COPERTURA.md) resta allineato in questo senso: niente di nuovo deve restare fuori dalle sue mappe.
 * NON si confronta il testo del file: cambierebbe a ogni test o riga del registro aggiunta da un'altra PR. */
describe('inventario della copertura', () => {
    it('lo script gira e non resta niente di non mappato', async () => {
        const result = await build();
        expect(result.problems).toEqual([]);
        expect(result.counts.data).toBeGreaterThan(80);
        expect(result.counts.rules).toBeGreaterThan(150);
        expect(result.counts.screens).toBeGreaterThan(100);
        expect(result.counts.bugs).toBeGreaterThan(700);
        expect(result.zones.length).toBeGreaterThan(10);
        expect(result.md).toContain('## (d) Registro dei bug');
    }, 120_000);

    // La classifica cambia quando un'altra PR aggiunge bug al registro: una zona che sale fra le prime non deve fare rosso
    it('una zona fra le prime senza proposta si segnala a parte; le zone con proposta no', () => {
        expect(zonesWithoutProposal([{ id: 'talenti' }, { id: 'zona-nuova' }, { id: 'equipaggiamento' }, { id: 'dati-tooling' }])).toEqual(['zona-nuova']);
        expect(zonesWithoutProposal([{ id: 'talenti' }, { id: 'zona-nuova' }], 1)).toEqual([]);
    });
});
