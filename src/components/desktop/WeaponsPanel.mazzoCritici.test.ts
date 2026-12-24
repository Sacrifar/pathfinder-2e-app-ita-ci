/** Quale riga del mazzo spetta a un'arma vera del catalogo: bombe e attacchi senz'armi si riconoscono dai dati (pannello Armi) */
import { describe, expect, it } from 'vitest';
import { getWeapons } from '../../data/pf2e-loader';
import { deckWeaponKind } from '../../utils/criticalDeck';

const byName = (name: string) => {
    const weapon = getWeapons().find(w => w.name === name);
    expect(weapon, name).toBeDefined();
    return weapon!;
};

describe('mazzo dei critici: bombe e attacchi senz\'armi del catalogo', () => {
    it('una bomba alchemica è una bomba', () => {
        expect(deckWeaponKind(byName('Alchemist\'s Fire (Lesser)'))).toEqual({ bomb: true });
    });

    it('il pugno e le fauci concesse da una regola sono attacchi senz\'armi', () => {
        expect(deckWeaponKind({ category: 'unarmed', group: 'brawling', traits: ['agile', 'unarmed'] })).toEqual({ unarmed: true });
        expect(deckWeaponKind({ category: 'simple', group: 'brawling', traits: ['unarmed'] })).toEqual({ unarmed: true });
    });

    it('una spada e un\'arma da lancio non sono né bombe né attacchi senz\'armi', () => {
        expect(deckWeaponKind(byName('Longsword'))).toEqual({});
        expect(deckWeaponKind(byName('Javelin'))).toEqual({});
    });
});
