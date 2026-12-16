import { expect, it } from 'vitest';
import { differenze } from './proprieta';

it('segnala una scelta scomparsa anche a numeri invariati', () => {
    const prima = { hp: 100, feats: [{ choices: ['a', 'b'] }] };
    const dopo = { feats: [{ choices: ['a'] }], hp: 100 };
    expect(differenze(prima, dopo)).toEqual(['feats.0.choices.1']);
    expect(differenze(dopo, prima)).toEqual(['feats.0.choices.1']);
});

it('distingue il riordino di una lista dal riordino delle chiavi JSON', () => {
    expect(differenze({ a: 2, b: 3 }, { b: 3, a: 2 })).toEqual([]);
    expect(differenze({ focus: ['a', 'b'] }, { focus: ['b', 'a'] })).toEqual(['focus.0', 'focus.1']);
    expect(differenze({ focus: [] }, { focus: {} })).toEqual(['focus']);
});
