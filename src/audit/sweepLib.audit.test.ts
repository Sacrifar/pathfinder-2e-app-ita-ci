import { describe, expect, it } from 'vitest';
import { declaredDifference, featDifferences, sameContent, type DeclaredDifference, type FeatRow } from './sweepLib';

const lore: FeatRow = { featId: 'additional-lore', level: 1, source: 'background', grantedBy: 'background', choices: ['Sailing Lore'] };
const withMap = (value: string): FeatRow => ({ ...lore, choiceMap: { 'additional-lore_lore_0': value } });
const strike: FeatRow = { featId: 'reactive-strike', level: 9, source: 'class' };
const none = { lost: [], added: [] };

describe('talenti prima e dopo il cambio di livello', () => {
    it('l\'ordine dell\'elenco non conta', () => {
        expect(featDifferences([strike, lore], [lore, strike])).toEqual(none);
    });
    it('un talento perso, aggiunto o contato due volte si vede', () => {
        expect(featDifferences([strike, lore], [lore])).toEqual({ lost: [strike], added: [] });
        expect(featDifferences([lore], [lore, strike])).toEqual({ lost: [], added: [strike] });
        expect(featDifferences([strike], [strike, strike])).toEqual({ lost: [], added: [strike] });
    });
    it.each([['level', 10], ['source', 'archetype'], ['slotType', 'class'], ['grantedBy', 'x']])('cambia «%s»: si vede', (campo, valore) => {
        const after = { ...strike, [campo]: valore };
        expect(featDifferences([strike], [after])).toEqual({ lost: [strike], added: [after] });
    });
    it('scelte senza `choiceMap`: la mappa che arriva con le stesse scelte va bene', () => {
        expect(featDifferences([lore], [withMap('Sailing Lore')])).toEqual(none);
        expect(featDifferences([lore], [lore])).toEqual(none);
    });
    it('scelte senza `choiceMap`: una scelta cambiata si vede, nell\'elenco o solo nella mappa', () => {
        const other = { ...lore, choices: ['Farming Lore'] };
        expect(featDifferences([lore], [other])).toEqual({ lost: [lore], added: [other] });
        expect(featDifferences([lore], [withMap('Farming Lore')])).toEqual({ lost: [lore], added: [withMap('Farming Lore')] });
        const both = { ...other, choiceMap: { 'additional-lore_lore_0': 'Farming Lore' } };
        expect(featDifferences([lore], [both])).toEqual({ lost: [lore], added: [both] });
    });
    it('scelte senza `choiceMap`: la mappa che arriva con due scelte scambiate si vede', () => {
        const two = { ...lore, choices: ['Arcana', 'Forge Lore'] };
        const right = { ...two, choiceMap: { s_0: 'Arcana', s_1: 'Forge Lore' } };
        const swapped = { ...two, choiceMap: { s_0: 'Forge Lore', s_1: 'Arcana' } };
        expect(featDifferences([two], [right])).toEqual(none);
        expect(featDifferences([two], [swapped])).toEqual({ lost: [two], added: [swapped] });
    });
    it('una mappa che sparisce, o che cambia chiave, si vede', () => {
        expect(featDifferences([withMap('Sailing Lore')], [lore])).toEqual({ lost: [withMap('Sailing Lore')], added: [lore] });
        const moved = { ...lore, choiceMap: { other: 'Sailing Lore' } };
        expect(featDifferences([withMap('Sailing Lore')], [moved])).toEqual({ lost: [withMap('Sailing Lore')], added: [moved] });
    });
    it('due scelte scambiate di posto si vedono: ogni posto e\' una scelta diversa', () => {
        const a = { ...strike, choices: ['x', 'y'] };
        const b = { ...strike, choices: ['y', 'x'] };
        expect(featDifferences([a], [b])).toEqual({ lost: [a], added: [b] });
    });
    it('la copia senza mappa non prende il posto di quella che l\'ha gia\'', () => {
        expect(featDifferences([lore, withMap('Sailing Lore')], [withMap('Sailing Lore'), withMap('Sailing Lore')])).toEqual(none);
    });
});

describe('differenze dichiarate al 1° livello', () => {
    const known: DeclaredDifference[] = [{ case: 'a', lost: [strike], reason: 'x' }];
    const same = { ...strike, slotType: undefined, choices: undefined, choiceMap: undefined };
    it('vale per quel caso e per quel talento', () => {
        expect(declaredDifference(known, 'a', { lost: [same], added: [] })).toBe(known[0]);
    });
    it('non copre un altro caso, un altro livello, una scelta, un talento in piu\' o nessuna perdita', () => {
        expect(declaredDifference(known, 'b', { lost: [strike], added: [] })).toBeUndefined();
        for (const lost of [[{ ...strike, level: 10 }], [{ ...strike, choices: ['x'] }], [{ ...strike, choiceMap: { x: 'x' } }], [strike, lore], [strike, strike], []]) {
            expect(declaredDifference(known, 'a', { lost, added: [] })).toBeUndefined();
        }
        expect(declaredDifference(known, 'a', { lost: [strike], added: [lore] })).toBeUndefined();
    });
});

describe('valori calcolati', () => {
    it('l\'ordine di campi ed elenchi non conta', () => {
        expect(sameContent({ a: [{ id: 'x', n: 1 }, { id: 'y' }], b: 2 }, { b: 2, a: [{ id: 'y' }, { n: 1, id: 'x' }] })).toBe(true);
    });
    it.each(['preparedSlots', 'lastPreparedSlots'])('in «%s» ogni posto e\' uno slot: due posti scambiati si vedono, a ogni profondita\'', (key) => {
        const slots = (...ids: (string | null)[]) => ({ [key]: { 1: ids.map(spellId => ({ spellId })) }, knownSpells: ids });
        expect(sameContent(slots('a', 'b'), { ...slots('a', 'b'), knownSpells: ['b', 'a'] })).toBe(true);
        expect(sameContent(slots('a', 'b'), { ...slots('b', 'a'), knownSpells: ['a', 'b'] })).toBe(false);
        expect(sameContent(slots('a', null), slots(null, 'a'))).toBe(false);
        expect(sameContent({ archetypeEntries: [slots('a', 'b')] }, { archetypeEntries: [slots('b', 'a')] })).toBe(false);
        // I campi di uno slot restano senza ordine
        expect(sameContent({ [key]: { 1: [{ spellId: 'a', expended: true }] } }, { [key]: { 1: [{ expended: true, spellId: 'a' }] } })).toBe(true);
    });
    it('un valore cambiato, perso o ripetuto si vede', () => {
        expect(sameContent({ slots: { 1: { max: 3 } } }, { slots: { 1: { max: 2 } } })).toBe(false);
        expect(sameContent(['a', 'b'], ['a'])).toBe(false);
        expect(sameContent(['a', 'a', 'b'], ['a', 'b', 'b'])).toBe(false);
        expect(sameContent([['a'], ['b', 'c']], [['a', 'b'], ['c']])).toBe(false);
        expect(sameContent({ a: undefined }, {})).toBe(false);
        expect(sameContent(NaN, null)).toBe(false);
    });
});
