// @vitest-environment node
import { expect, it } from 'vitest';
import { Risultato } from './numeri';
import {
    cambi, controllaEffetto, doppioni, elencoAtteso, verificaBase, verificaComposizioni, verificaDebilitazione, verificaPenalita,
} from './situazioni';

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

it('13 riconosce la CA contro il singolo attacco', () => {
    expect(cambi('+2 circumstance to AC against that attack').get('ac')).toBe(2);
});

function guasto(n: number, prova: (r: Risultato) => void) {
    const r = new Risultato();
    prova(r);
    expect(r.scarti()).toHaveLength(n);
}

it('12 Spaventato 2 non cambia né CA né prove', () => guasto(3, r => {
    const valori = { ac: 18, fortitude: 7, 'attack:pugno': 6 };
    verificaPenalita('frightened', valori, valori, r);
}));

it('12b Spaventato 2 applica solo meno uno e Affaticato resta inerte', () => guasto(5, r => {
    const base = { ac: 18, fortitude: 7, perception: 6 };
    verificaPenalita('frightened', base, { ac: 17, fortitude: 6, perception: 5 }, r);
    verificaPenalita('fatigued', base, base, r);
    expect(r.rossi).toContain('frightened/penalità/ac (-2 → -1)');
}));

it('13 Schivata Agile lascia invariata la CA', () => guasto(1, r => {
    controllaEffetto('schivata', '+2 circumstance to AC against that attack', { ac: 19 }, { ac: 19 }, r);
}));

it('Pietrificato richiede CA nove anche con basi diverse', () => guasto(1, r => {
    verificaPenalita('petrified', { ac: 41 }, { ac: 9 }, r);
    verificaPenalita('petrified', { ac: 38 }, { ac: 38 }, r);
    expect(r.rossi).toEqual(['petrified/penalità/ac (-29 → 0)']);
}));

it('14 Inno di Coraggio aumenta solo il Colpo', () => guasto(1, r => {
    controllaEffetto('inno', '+1 status bonus to attack rolls', { 'attack:pugno': 7, spellAttack: 9 },
        { 'attack:pugno': 8, spellAttack: 9 }, r);
}));

it('15 manca la debilitazione di precisione', () => guasto(1, r => {
    elencoAtteso('debilitazioni', ['precision-damage'], [], r);
}));

type Tick = NonNullable<Parameters<typeof verificaDebilitazione>[1]>;

it('16 sanguinamento nel danno ordinario del Colpo', () => guasto(2, r => {
    verificaDebilitazione({ key: 'bloody', effect: '3d6 persistent bleed', requires: null }, { dice: '3d6' } as Tick, 32, r);
}));

it('17 Furtività con un +2 costante indesiderato', () => guasto(1, r => {
    verificaBase('stealth', 10, 12, r);
}));

it('17b Incredible Initiative dà quattro invece di due con Furtività', () => guasto(1, r => {
    verificaBase('stealth', 10, 10, r, 14, [{ featId: 'incredible-initiative', level: 1, source: 'general' }]);
    verificaBase('stealth', 10, 10, r, 12, [{ featId: '2kwXTUjYYhoAGySr', level: 1, source: 'general' }]);
    expect(r.rossi).toEqual(['stealth/totale (12 → 14)']);
}));

it('18 un parser che perde il bonus deve far scattare il cricchetto', () => guasto(2, r => {
    const v = { 'attack:pugno': 8, spellAttack: 9 };
    controllaEffetto('inno', '+1 status bonus to attack rolls (sintassi sconosciuta)', v, v, r);
    expect(r.rossi).toEqual([]);
}));

it('26 Bardo senza spunta né offerte', () => guasto(2, r => {
    verificaComposizioni(true, false, 0, r);
}));

it('27 la debolezza vale quattro', () => guasto(1, r => {
    verificaDebilitazione({ key: 'weakness', effect: 'weakness 5', requires: null }, { source: 'Weakness 4' } as Tick, 32, r);
}));

it('28 il critico diventa facoltativo e la CD cambia', () => guasto(2, r => {
    verificaDebilitazione({ key: 'critical', effect: 'Fortitude', requires: null }, { source: 'Fortitude (DC 30)' } as Tick, 32, r);
}));

it('29 Furtività offerta solo in modalità GM', () => guasto(1, r => {
    elencoAtteso('iniziativa/ordinaria', ['stealth'], ['perception'], r);
    elencoAtteso('iniziativa/GM', ['stealth'], ['stealth'], r);
}));
