/**
 * QA giro H, riga 22 (Q10n): Ingrandire su un PG Minuscolo (Sprite). Descrizione: «Your reach increases by 5 feet (or by 10 feet if you started out Tiny)»;
 * Minuscolo = portata 0 (Player Core, tabella delle taglie), quindi Grande da Minuscolo = 10 ft; Enorme (4° rango) «or 15 feet if you started out Tiny» = 15 ft.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getClassIdByName } from '../data/classMetadata';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect } from './effectInstances';
import { getCharacterSize } from './recalcMovementSenses';
import { getCharacterReach } from './strikeReach';

// Come enlargeEffect.test.ts: il blocco dei dati si carica alla prima lettura di un catalogo (qui non c'è altro che lo faccia prima di `getEffectByName`)
getWeapons();
const enlarge = () => getEffectByName('Enlarge')!;
const on = (size: 'large' | 'huge'): ActiveEffect[] => [createActiveEffect(enlarge(), 'e1', { rank: size === 'huge' ? 4 : 2, choices: { enlarge: size } })];
const build = (ancestry: string, effects: ActiveEffect[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, ancestryId: ancestries.find(a => a.name === ancestry)!.id, activeEffects: effects,
} as unknown as Character);

describe('Ingrandire su un personaggio Minuscolo (Sprite)', () => {
    it('Minuscolo: taglia e portata di partenza', () => {
        const c = build('Sprite', []);
        expect(getCharacterSize(c)).toBe('tiny');
        expect(getCharacterReach(c)).toBe(0);
    });

    it('Grande: taglia Grande e portata 10 ft (5 + 5 extra «se eri Minuscolo»)', () => {
        const c = build('Sprite', on('large'));
        expect(getCharacterSize(c)).toBe('large');
        expect(getCharacterReach(c)).toBe(10);
    });

    it('Enorme: taglia Enorme e portata 15 ft (10 + 5 extra «se eri Minuscolo»)', () => {
        const c = build('Sprite', on('huge'));
        expect(getCharacterSize(c)).toBe('huge');
        expect(getCharacterReach(c)).toBe(15);
    });

    it('un PG Medio (confronto): Grande 10 ft, Enorme 15 ft, uguale al Minuscolo', () => {
        expect(getCharacterReach(build('Human', on('large')))).toBe(10);
        expect(getCharacterReach(build('Human', on('huge')))).toBe(15);
    });
});
