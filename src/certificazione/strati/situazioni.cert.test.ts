// @vitest-environment node
import { expect, it } from 'vitest';
import { Risultato } from './numeri';
import { cambi, doppioni } from './situazioni';

it('segnala una seconda riga per lo stesso effetto', () => {
    const r = new Risultato();
    doppioni(['a', 'b', 'a'], 'pannello', r);
    expect(r.rossi).toEqual(['pannello/a (1 → 2)']);
});

it('riconosce segno e statistica nelle due posizioni senza usare durata e frequenza come bonus', () => {
    expect([...cambi('AC +2, −1 status penalty to Perception')]).toEqual([['ac', 2], ['perception', -1]]);
    expect([...cambi('once per day, for 1 minute')]).toEqual([]);
});

it('propaga il bonus alle statistiche coordinate, senza estenderlo ai tiri condizionati', () => {
    expect([...cambi('+1 status bonus to attack rolls, damage rolls, and saves against fear')])
        .toEqual([['attack', 1], ['damage', 1]]);
    expect([...cambi('+1 to AC and saving throws')])
        .toEqual([['ac', 1], ['fortitude', 1], ['reflex', 1], ['will', 1]]);
});
