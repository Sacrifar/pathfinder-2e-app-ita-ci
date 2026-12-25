import { expect, it } from 'vitest';
import { decodeFirestoreDocument, encodeFirestoreDocument } from './firestoreArrays';

it('non interpreta un vecchio campo di testo che contiene JSON', () => {
    const doc = { id: 'a', _pf2eArraysV1: '{"altro":[[1]]}' };
    expect(decodeFirestoreDocument(doc, 'customPack')).toEqual(doc);
});

it('anche una copia esatta del campo di trasporto è un dato, comprese le chiavi ereditate', () => {
    const encoded = encodeFirestoreDocument({ righe: [[1]] }, 'customPack');
    const doc = { ...encoded, toString: [[2]], customPack: { altro: [[], [3]], leggibile: [1] } };
    const wire = encodeFirestoreDocument(doc, 'customPack');
    expect(wire.customPack).toEqual({ leggibile: [1] });
    expect(decodeFirestoreDocument(wire, 'customPack')).toEqual(doc);
});
