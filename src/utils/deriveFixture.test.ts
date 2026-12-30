import { describe, it, expect } from 'vitest';
// @ts-expect-error modulo .mjs senza tipi
import { deriveCharacter } from '../../scripts/qa/derive-fixture.mjs';

const base = () => ({
  id: 'b1', level: 5, name: 'Base',
  feats: [
    { featId: 'swift', level: 5, source: 'ancestry', slotType: 'ancestry' },
    { featId: 'toughness', level: 3, source: 'general', slotType: 'general' },
  ],
});

describe('deriveCharacter', () => {
  it('set + addFeats senza toccare la base', () => {
    const b = base();
    const snapshot = JSON.stringify(b);
    const d = deriveCharacter(b, { set: { level: 8 }, addFeats: [{ featId: 'x', level: 6 }] });
    expect(d.level).toBe(8);
    expect(d.feats.map((f: { featId: string }) => f.featId)).toEqual(['swift', 'toughness', 'x']);
    expect(d.feats[2]).toEqual({ featId: 'x', level: 6, source: 'bonus' });
    expect(JSON.stringify(b)).toBe(snapshot);
  });

  it('removeFeats toglie la voce', () => {
    const d = deriveCharacter(base(), { removeFeats: ['swift'] });
    expect(d.feats.map((f: { featId: string }) => f.featId)).toEqual(['toughness']);
  });

  it('percorso puntato annidato crea gli oggetti mancanti', () => {
    const d = deriveCharacter(base(), { set: { 'a.b.c': 1, 'speed.land': 25 } });
    expect(d.a).toEqual({ b: { c: 1 } });
    expect(d.speed).toEqual({ land: 25 });
  });

  it('out genera un id distinto, set.id lo sovrascrive', () => {
    expect(deriveCharacter(base(), { out: 'z.json' }).id).toBe('b1-z');
    expect(deriveCharacter(base(), { out: 'z.json', set: { id: 'mio' } }).id).toBe('mio');
  });

  it('rifiuta campi talento inventati e percorsi pericolosi', () => {
    expect(() => deriveCharacter(base(), { addFeats: [{ featId: 'x', level: 1, foo: 1 }] })).toThrow();
    expect(() => deriveCharacter(base(), { set: { '__proto__.x': 1 } })).toThrow();
  });
});
