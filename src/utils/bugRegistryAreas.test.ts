/**
 * Le aree di docs/BUG-REGISTRO.md sono un elenco chiuso, scritto nella legenda del registro: una riga con un'area fuori elenco sfugge ai conteggi e
 * all'inventario della copertura (scripts/audit/inventario-copertura.mjs).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const registry = readFileSync('docs/BUG-REGISTRO.md', 'utf8');
/** Le aree elencate tra apici nella riga «Area» della legenda */
const legend = new Set([...(/^- \*\*Area\*\*[^\n]*/m.exec(registry)?.[0] ?? '').matchAll(/`([^`]+)`/g)].map(match => match[1]));
/** [ID, area] di ogni riga del registro */
const rows = [...registry.matchAll(/^\| (B\d+) \|[^|]*\|[^|]*\| *([^|]*?) *\|/gm)].map(match => [match[1], match[2]]);

describe('registro dei bug: aree', () => {
    it('la legenda e le righe si leggono', () => {
        expect(legend.size).toBeGreaterThan(10);
        expect(rows.length).toBe(registry.match(/^\| B\d+ \|/gm)!.length);
    });

    it('ogni area usata da una riga sta nella legenda', () => {
        expect(rows.filter(([, area]) => !legend.has(area)).map(([id, area]) => `${id}: ${area}`)).toEqual([]);
    });
});
