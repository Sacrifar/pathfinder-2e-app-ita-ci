import { describe, it, expect } from 'vitest';
// @ts-expect-error script .mjs senza tipi
import * as script from '../../scripts/audit-class.mjs';

const classify = (script as any).classify as (...a: any[]) => { status: string };
const SUPPORTED_KEYS = (script as any).SUPPORTED_KEYS as Set<string>;
const none = { live: [], dead: [] };
const entry = (o: object = {}) => ({ type: 'FEAT', name: 'X', slug: 'x', level: 1, keys: [], ...o });

describe('scripts/audit-class.mjs classify', () => {
  it('solo chiavi supportate -> A', () => {
    expect(classify(entry({ keys: ['FlatModifier'] }), none, new Set()).status).toBe('A');
  });
  it('chiavi non lette e nessun riferimento -> D', () => {
    expect(classify(entry({ keys: ['ItemAlteration'] }), none, new Set()).status).toBe('D');
  });
  it('nessuna regola e nessun riferimento -> B; con riferimento solo UI -> C', () => {
    expect(classify(entry(), none, new Set()).status).toBe('B');
    expect(classify(entry(), { live: [{ kind: 'ui', base: 'P' }], dead: [] }, new Set()).status).toBe('C');
  });
  it('class feature con regole supportate ma slug non applicato -> non A', () => {
    expect(classify(entry({ type: 'CF', keys: ['FlatModifier'] }), none, new Set()).status).toBe('D');
    expect(classify(entry({ type: 'CF', keys: ['FlatModifier'] }), none, new Set(['x'])).status).toBe('A');
  });
  it('espone le chiavi supportate', () => {
    expect(SUPPORTED_KEYS.has('Resistance')).toBe(true);
  });
});
