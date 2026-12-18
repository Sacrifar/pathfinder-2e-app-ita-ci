import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { senzaVolatili, VOLATILI } from './volatili';

function esempio(n: number) {
    const pg = createEmptyCharacter();
    pg.feats = [
        { featId: 'prima', source: 'class', level: 2, planChoiceId: 'prima:class:2:' + n },
        { featId: 'seconda', source: 'class', level: 4, planChoiceId: 'seconda:class:4:' + (n + 1) },
        { featId: 'figlia', source: 'bonus', level: 2, choiceParentId: 'prima:class:2:' + n, grantedBy: 'prima', choices: ['a','b'] },
    ];
    pg.equipment = [{ id: 'armor', instanceId: 'a' + n }, { id: 'armor', instanceId: 'b' + n }] as Character['equipment'];
    pg.equippedArmorInstanceId = 'a' + n;
    pg.grantedItemLedger = { prima: 'a' + n };
    pg.pets = [{ id: 'pet' + n, name: 'Fido' }] as Character['pets'];
    return pg;
}

it('riconosce istanze diverse senza mutare i dati o perdere i riferimenti', () => {
    const a = esempio(0), b = esempio(3);
    const prima = JSON.stringify(a);
    expect(Object.keys(VOLATILI)).toHaveLength(13);
    expect(senzaVolatili(a)).toEqual(senzaVolatili(b));
    expect(JSON.stringify(a)).toBe(prima);
    b.feats[2].choiceParentId = b.feats[1].planChoiceId;
    expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
});

it('conserva identificativi di gioco, ordine delle risposte, copie equipaggiate e campi nuovi', () => {
    const a = esempio(0);
    for (const cambia of [
        (c: Character) => c.feats[2].choices!.reverse(),
        (c: Character) => { c.equipment[0].id = 'altro'; },
        (c: Character) => { c.equippedArmorInstanceId = 'b0'; },
        (c: Character) => { c.grantedItemLedger!.prima = 'b0'; },
        (c: Character) => { c.pets![0].name = 'Altro'; },
        (c: Character) => Object.assign(c, { futuro: { id: 'presente' } }),
    ]) {
        const b = esempio(0);
        cambia(b);
        expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
    }
});

it('rifiuta due istanze con lo stesso identificativo', () => {
    const a = esempio(0);
    a.equipment[1].instanceId = a.equipment[0].instanceId;
    expect(() => senzaVolatili(a)).toThrow('duplicato');
});

it('23 collega le applicazioni e le armi designate alla copia esatta', () => {
    const conArma = (n: number) => {
        const c = esempio(n);
        c.equipment[1].affixedTo = 'a' + n;
        c.feats.push({ featId: 'signature-weapon', source: 'class', level: 2,
            choices: ['a' + n], choiceMap: { weapon: 'a' + n } });
        return c;
    };
    const a = conArma(0), b = conArma(1);
    expect(senzaVolatili(a)).toEqual(senzaVolatili(b));
    b.equipment[1].affixedTo = 'orfano';
    expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
    b.equipment[1].affixedTo = 'a1';
    b.feats[3].choiceMap!.weapon = 'b1';
    expect(senzaVolatili(a)).not.toEqual(senzaVolatili(b));
});
