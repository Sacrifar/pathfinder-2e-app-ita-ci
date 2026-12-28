import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import {
    getEffectiveSanctification, canChooseSanctification, getSanctificationOptions,
    getChampionSanctificationTrait, getStrikeTraits, resolveSanctification,
} from './championSanctification';

const mk = (over: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 1, ...over });

describe('championSanctification', () => {
    it('must: default dal deity (unholy)', () => {
        const c = mk({ deityId: 'deity-abraxas' });
        expect(getEffectiveSanctification(c)).toBe('unholy');
        expect(canChooseSanctification(c)).toBe(false);
        expect(getChampionSanctificationTrait(c)).toBe('unholy');
    });

    it('must: il campo esplicito diverso viene ignorato', () => {
        expect(getEffectiveSanctification(mk({ deityId: 'deity-abraxas', sanctification: 'holy' }))).toBe('unholy');
        expect(getEffectiveSanctification(mk({ deityId: 'deity-abraxas', sanctification: 'none' }))).toBe('unholy');
    });

    it('can senza scelta: none, nessun tratto', () => {
        const c = mk({ deityId: 'deity-abadar' });
        expect(getEffectiveSanctification(c)).toBe('none');
        expect(canChooseSanctification(c)).toBe(true);
        expect(getSanctificationOptions(c)).toEqual(['holy', 'unholy', 'none']);
        expect(getChampionSanctificationTrait(c)).toBeNull();
    });

    it('can con scelta holy: holy', () => {
        const c = mk({ deityId: 'deity-abadar', sanctification: 'holy' });
        expect(getEffectiveSanctification(c)).toBe('holy');
        expect(getChampionSanctificationTrait(c)).toBe('holy');
    });

    it('can: scelta non ammessa dal deity cade su none', () => {
        expect(getEffectiveSanctification(mk({ deityId: 'deity-acavna', sanctification: 'unholy' }))).toBe('none');
    });

    it('nessun deity o nessuna sanctification: undefined', () => {
        expect(getEffectiveSanctification(mk({ sanctification: 'holy' }))).toBeUndefined();
        expect(resolveSanctification(undefined, 'holy')).toBeUndefined();
    });
});

describe('getStrikeTraits', () => {
    // B501: il tratto va ai Strike solo per il Campione (AdjustStrike di deity-champion.json); Chierico e senza classe no
    const championId = getClassIdByName('Champion')!;
    it('B501: Chierico e personaggio senza classe con divinità santificata non danno il tratto alle armi', () => {
        expect(getStrikeTraits(['agile'], mk({ deityId: 'deity-abraxas', classId: getClassIdByName('Cleric')! }))).toEqual(['agile']);
        expect(getStrikeTraits(['agile'], mk({ deityId: 'deity-abraxas', classId: getClassIdByName('Fighter')! }))).toEqual(['agile']);
        expect(getStrikeTraits(['agile'], mk({ deityId: 'deity-abraxas' }))).toEqual(['agile']);
        expect(getStrikeTraits(['agile'], mk({ deityId: 'deity-abraxas', classId: championId }))).toEqual(['agile', 'unholy']);
    });

    it('B501: la Dedizione del Campione (Deity Champion) dà il tratto ai Colpi anche a un Guerriero', () => {
        const fighter = mk({ deityId: 'deity-abraxas', level: 2, classId: getClassIdByName('Fighter')!, feats: [{ featId: 'champion-dedication', level: 2, source: 'archetype' } as never] });
        expect(getStrikeTraits(['agile'], fighter)).toEqual(['agile', 'unholy']);
    });

    it.each(['holy', 'unholy'] as const)('aggiunge %s in fondo senza modificare i tratti originali', sanctification => {
        const character = mk({ deityId: 'deity-abadar', sanctification, classId: championId });
        const weaponTraits = ['agile', 'two-hand-d8', 'thrown'];

        expect(getStrikeTraits(weaponTraits, character)).toEqual([...weaponTraits, sanctification]);
        expect(weaponTraits).toEqual(['agile', 'two-hand-d8', 'thrown']);
    });

    it('non aggiunge tratti con sanctification none', () => {
        const character = mk({ deityId: 'deity-abadar', sanctification: 'none' });
        expect(getStrikeTraits(['agile'], character)).toEqual(['agile']);
    });

    it('non aggiunge tratti senza sanctification', () => {
        expect(getStrikeTraits(['agile'], mk())).toEqual(['agile']);
    });

    it.each(['holy', 'unholy'] as const)('non duplica il tratto %s esistente', sanctification => {
        const character = mk({ deityId: 'deity-abadar', sanctification, classId: championId });
        expect(getStrikeTraits([sanctification, 'agile'], character)).toEqual([sanctification, 'agile']);
    });
});
