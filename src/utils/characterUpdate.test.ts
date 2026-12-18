// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { _resetCharacterStorageForTests, getCharacter } from './characterStorage';
import { commitCharacterUpdate, prepareCharacterUpdate } from './characterUpdate';

const wizard = (): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/DC1-mago-chierico-L5.json'), 'utf8'));

describe('sequenza di salvataggio della scheda', () => {
    beforeEach(() => {
        localStorage.clear();
        _resetCharacterStorageForTests();
    });
    afterEach(() => {
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it('un personaggio nuovo ancora vuoto si vede ma non si salva', () => {
        const blank = createEmptyCharacter();
        const shown = commitCharacterUpdate(blank);
        expect(shown.id).toBe(blank.id);
        expect(getCharacter(blank.id)).toBeFalsy();
    });

    it('con la prima scelta si salva, e da lì anche se torna vuoto', () => {
        const chosen = commitCharacterUpdate({ ...createEmptyCharacter(), classId: wizard().classId });
        expect(getCharacter(chosen.id)?.classId).toBe(wizard().classId);
        const emptied = commitCharacterUpdate({ ...chosen, classId: '' });
        expect(getCharacter(emptied.id)?.classId).toBe('');
    });

    it('la scheda mostrata porta la stessa data di quella salvata', () => {
        const first = commitCharacterUpdate(wizard());
        const second = commitCharacterUpdate({ ...first, name: 'Altro nome' });
        expect(second.updatedAt).toBe(getCharacter(second.id)!.updatedAt);
        expect(second.updatedAt).not.toBe(first.updatedAt);
    });

    it('salendo di livello gli slot si aggiornano, e non tocca la scheda ricevuta', () => {
        const before = wizard();
        expect(before.spellcasting?.spellSlots[4]).toBeUndefined();
        expect(before.secondarySpellcasting?.spellSlots[4]).toBeUndefined();
        const input = { ...before, level: 7 };
        const copy = structuredClone(input);
        const after = prepareCharacterUpdate(input);
        expect(after.spellcasting?.spellSlots[4]).toEqual({ max: 2, used: 0 });
        expect(after.secondarySpellcasting?.spellSlots[4]).toEqual({ max: 2, used: 0 });
        expect(input).toEqual(copy);
    });
});
