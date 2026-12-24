/**
 * Fix QA giro K (robustezza): un talento salvato con `choices: {}` (oggetto invece di array: scheda importata o vecchia) mandava l'app in «Qualcosa è andato storto»
 * da `migrateFeatPlanChoices` (`(entry.choices || [])` non iterabile). `migrateCharacter` e `recalculateCharacter` normalizzano: non array → array;
 * un oggetto con chiavi numeriche conserva i valori nell'ordine delle chiavi; gli elementi non testuali diventano ''.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';

const feat = () => getFeats().find(f => f.name === 'Double Slice')!;
const withChoices = (choices: unknown): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4,
    feats: [{ featId: feat().rawId || feat().id, level: 1, source: 'class', slotType: 'class', choices }],
} as unknown as Character);

describe('talento con choices che non è un array', () => {
    it('recalculateCharacter non va in errore con choices: {} e lo rende un array vuoto', () => {
        const c = recalculateCharacter(withChoices({}));
        expect(c.feats[0].choices ?? []).toEqual([]);
    });
    it('anche con una stringa, un numero o null', () => {
        for (const bad of ['x', 7, null]) expect(() => recalculateCharacter(withChoices(bad)), String(bad)).not.toThrow();
    });
    it('migrateCharacter: oggetto con chiavi numeriche = i valori in ordine (nessuna scelta valida persa)', () => {
        const c = migrateCharacter(withChoices({ 1: 'b', 0: 'a' }));
        expect(c.feats[0].choices).toEqual(['a', 'b']);
    });
    it('migrateCharacter: oggetto senza chiavi numeriche = array vuoto; un array valido resta com\'è; elementi non testuali = \'\'', () => {
        expect(migrateCharacter(withChoices({})).feats[0].choices).toEqual([]);
        expect(migrateCharacter(withChoices({ foo: 'bar' })).feats[0].choices).toEqual([]);
        expect(migrateCharacter(withChoices(['x', 'y'])).feats[0].choices).toEqual(['x', 'y']);
        expect(migrateCharacter(withChoices(['x', null, 3])).feats[0].choices).toEqual(['x', '', '3']);
    });
});
