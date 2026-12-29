import { describe, it, expect } from 'vitest';
// @ts-expect-error modulo .mjs senza tipi
import { groupRecurringPatterns, normalizeNote, unhandledChoice } from '../../scripts/audit-class-lib.mjs';
// @ts-expect-error modulo .mjs senza tipi
import { classify } from '../../scripts/audit-class.mjs';

const row = (file: string, note: string, status = 'P', priority = 'M') => ({ file, name: 'x', status, priority, note });

describe('schemi ricorrenti', () => {
  it('stessa nota su 3 classi -> un solo schema', () => {
    const rows = [
      row('a.md', 'regole: ActiveEffectLike; scelta del talento monaco (meta\' livello) non offerta; nessun rif.'),
      row('b.md', 'scelta del talento barbaro (meta\' livello) non offerta'),
      row('c.md', 'scelta del talento chierico (meta\' livello) non offerta'),
    ];
    const r = groupRecurringPatterns(rows);
    expect(r).toHaveLength(1);
    expect(r[0].count).toBe(3);
    expect(r[0].priority).toBe('H');
  });
  it('note diverse -> nessuno schema', () => {
    expect(groupRecurringPatterns([row('a.md', 'foo bar'), row('b.md', 'altra cosa'), row('c.md', 'ancora altro')])).toHaveLength(0);
  });
  it('uno schema chiuso sparisce; le righe non aperte non contano', () => {
    const note = 'scelta del talento monaco non offerta';
    const rows = ['a', 'b', 'c'].map((f) => row(`${f}.md`, note));
    expect(groupRecurringPatterns(rows, { closed: [note] })).toHaveLength(0);
    expect(groupRecurringPatterns(rows.map((r) => ({ ...r, status: 'A' })))).toHaveLength(0);
    expect(normalizeNote('Liv 12 monaco')).toBe('liv # <classe>');
  });
});

describe('completezza delle scelte', () => {
  const refs = { live: [{ kind: 'logic', base: 'x' }], dead: [] };
  const entry = (rules: unknown[]) => ({ type: 'FEAT', name: 'Finto', slug: 'finto', level: 1, keys: ['RollOption'], rules });
  const three = { key: 'RollOption', suboptions: [{}, {}, {}] };
  it('3 suboptions senza gestione -> P/M', () => {
    const c = classify(entry([three]), refs, new Set(), new Set());
    expect([c.status, c.priority]).toEqual(['P', 'M']);
  });
  it('rulesSelections nelle regole -> A', () => {
    const c = classify(entry([three, { key: 'FlatModifier', value: '{item|flags.pf2e.rulesSelections.x}' }]), refs, new Set(), new Set());
    expect(c.status).toBe('A');
  });
  it('slug dichiarato gestito -> A; una sola suboption non conta', () => {
    expect(classify(entry([three]), refs, new Set(), new Set(['finto'])).status).toBe('A');
    expect(unhandledChoice([{ key: 'RollOption', suboptions: [{}] }], 'finto')).toBe(false);
  });
});
