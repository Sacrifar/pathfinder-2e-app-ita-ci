import { expect, it } from 'vitest';
import { decodeFirestoreDocument, encodeFirestoreDocument } from './firestoreArrays';

it('non interpreta un vecchio campo di testo che contiene JSON', () => {
    const doc = { id: 'a', _pf2eArraysV1: '{"altro":[[1]]}' };
    expect(decodeFirestoreDocument(doc, 'customPack')).toEqual(doc);
});

it('una classe con slot porta con sé tutto il pacchetto, anche le estensioni, senza sezioni duplicate', () => {
    const customPack = {
        classes: [{ id: 'custom:tessitore', slots: [[2]] }],
        specials: [{ id: 'custom:trama', name: 'Trama' }, { id: 'custom:filo', name: 'Filo' }],
        versione: 1,
    };
    const wire = encodeFirestoreDocument({ customPack }, 'customPack');
    expect.soft(wire).not.toHaveProperty('customPack');
    const nuovo = { id: 'custom:filo', name: 'Filo d’oro' };
    const riscritto = { ...wire, customPack: { specials: [nuovo] } };
    expect(decodeFirestoreDocument(riscritto, 'customPack')).toEqual({
        customPack: { ...customPack, specials: [nuovo, customPack.specials[0]] },
    });
});

it('anche una copia esatta del campo di trasporto è un dato, comprese le chiavi ereditate', () => {
    const encoded = encodeFirestoreDocument({ righe: [[1]] }, 'customPack');
    const doc = { ...encoded, toString: [[2]], customPack: { altro: [[], [3]], leggibile: [1] } };
    const wire = encodeFirestoreDocument(doc, 'customPack');
    expect(wire.customPack).toEqual({ leggibile: [1] });
    expect(decodeFirestoreDocument(wire, 'customPack')).toEqual(doc);
});
