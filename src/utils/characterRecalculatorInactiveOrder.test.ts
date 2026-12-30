/**
 * Voci concesse inattive (`grantedInactive`): il ricalcolo le toglie dalla vista e poi le rimette. Devono tornare dove
 * erano nell'inventario (indice originale), non in coda: l'ordine dell'inventario e' quello scelto dal giocatore.
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';

const own = (id: string, name: string): EquippedItem => ({ id, instanceId: `i-${id}`, name, bulk: 0 });

describe('restoreInactive: la voce inattiva conserva la posizione nell\'inventario', () => {
    it('voce inattiva in mezzo: ordine invariato dopo due ricalcoli', () => {
        const feat = getFeats().find(f => f.name === 'Tengu Feather Fan')!;
        const anc = ancestries.find(a => a.name === 'Tengu')!.id;
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5, ancestryId: anc,
            feats: [{ featId: feat.id, level: 5, source: 'ancestry', slotType: 'ancestry' }],
        } as Character);
        const fan = base.equipment.find(e => e.name === 'Tengu Feather Fan')!;
        // inventario: A, fan (concesso), B, C: la voce concessa sta in mezzo
        const middle: Character = { ...base, equipment: [own('a', 'A'), fan, own('b', 'B'), own('c', 'C')] };
        const names = (c: Character) => c.equipment.map(e => e.name);

        const low = recalculateCharacter({ ...middle, level: 3 });
        expect(low.equipment.find(e => e.name === 'Tengu Feather Fan')?.grantedInactive).toBe(true);
        expect(names(low)).toEqual(['A', 'Tengu Feather Fan', 'B', 'C']);
        expect(names(recalculateCharacter(low))).toEqual(['A', 'Tengu Feather Fan', 'B', 'C']);
        expect(names(recalculateCharacter(recalculateCharacter(low)))).toEqual(['A', 'Tengu Feather Fan', 'B', 'C']);
    });
});
