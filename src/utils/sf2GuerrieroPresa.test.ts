/**
 * sf2 guerriero-presa: i dadi «di danno dell'arma» degli effetti di talento contano il dado dell'arma COME LA IMPUGNI (two-hand-dN a due mani, Giostra
 * a una mano, Jousting Mount), non il dado grezzo del catalogo.
 *  - Vicious Swing (Guerriero 1): «If this Strike hits, you deal an extra die of weapon damage. If you're at least 10th level, increase this to two
 *    extra dice, and if you're at least 18th level, three extra dice.» Dadi del dado dell'arma, con la presa del Colpo.
 *  - Brutal Finish (Guerriero 12): «Requirements You are wielding a melee weapon in two hands. [...] The Strike deals one additional weapon damage die,
 *    or two additional weapon damage dice if you're at least 18th level.» Il requisito «a due mani» resta al giocatore: il dado
 *    segue la presa mostrata dalla scheda (bastarda 2H d12, 1H d8), come il danno base del Colpo.
 * Il numero di dadi extra non dipende dalle rune striking: cambia solo la taglia.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeats, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getFighterStrikeModifiers } from './fighterStrikeModifiers';
import { getGripWeaponDamage } from './weaponCalculations';
import { getStrikeTraits } from './championSanctification';

const build = (cls: string, level: number, featNames: string[]): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level,
        feats: featNames.map(name => {
            const f = getFeats().find(x => x.name === name);
            if (!f) throw new Error(`feat ${name} not found`);
            return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class' as const, slotType: 'class' as const };
        }),
    } as Character);
const weapon = (name: string): LoadedWeapon => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const RUNES = { none: undefined, striking: { strikingRune: 'striking' }, greater: { strikingRune: 'greaterStriking' } } as const;
const mods = (c: Character, w: LoadedWeapon, hands?: 1 | 2, runes?: { strikingRune?: string }) =>
    getWeaponOptionalModifiers(c, w, runes as never, undefined, `test:${w.id}`, hands ? { hands } : {});
const dice = (list: ReturnType<typeof mods>, part: string) => list.find(m => m.id.endsWith(part))?.dice;

const fighter12 = build('Fighter', 12, ['Vicious Swing', 'Brutal Finish']);
const bastard = weapon('Bastard Sword');
const lance = weapon('Lance');
const longsword = weapon('Longsword');

describe('Vicious Swing: i dadi extra sono del dado dell\'arma nella presa del Colpo', () => {
    it('spada bastarda (1d8, two-hand-d12): a due mani d12, a una mano d8 (10° livello: due dadi)', () => {
        expect(dice(mods(fighter12, bastard, 2), 'fighter:vicious-swing')).toBe('2d12');
        expect(dice(mods(fighter12, bastard, 1), 'fighter:vicious-swing')).toBe('2d8');
    });
    it('Lancia (1d8, jousting-d6): a due mani d8, a una mano d6', () => {
        expect(dice(mods(fighter12, lance, 2), 'fighter:vicious-swing')).toBe('2d8');
        expect(dice(mods(fighter12, lance, 1), 'fighter:vicious-swing')).toBe('2d6');
    });
    it('arma senza tratti di presa (spada lunga): d8 con entrambe le prese, invariata', () => {
        expect(dice(mods(fighter12, longsword, 1), 'fighter:vicious-swing')).toBe('2d8');
        expect(dice(mods(fighter12, longsword, 2), 'fighter:vicious-swing')).toBe('2d8');
    });
    it('striking e greater striking non cambiano il numero di dadi extra (cambia solo la taglia con la presa)', () => {
        for (const [name, runes] of Object.entries(RUNES)) {
            expect(dice(mods(fighter12, bastard, 2, runes), 'fighter:vicious-swing'), `bastarda 2H ${name}`).toBe('2d12');
            expect(dice(mods(fighter12, bastard, 1, runes), 'fighter:vicious-swing'), `bastarda 1H ${name}`).toBe('2d8');
            expect(dice(mods(fighter12, lance, 1, runes), 'fighter:vicious-swing'), `lancia 1H ${name}`).toBe('2d6');
        }
    });
    it('1° livello: un dado; 18°: tre dadi, sempre della taglia della presa', () => {
        const l1 = build('Fighter', 1, ['Vicious Swing']);
        const l18 = build('Fighter', 18, ['Vicious Swing']);
        expect(dice(mods(l1, bastard, 2), 'fighter:vicious-swing')).toBe('1d12');
        expect(dice(mods(l18, bastard, 2), 'fighter:vicious-swing')).toBe('3d12');
        expect(dice(mods(l18, lance, 1), 'fighter:vicious-swing')).toBe('3d6');
    });
    it('senza la presa data (i chiamanti di produzione la passano sempre) resta il dado grezzo, come prima', () => {
        expect(dice(mods(fighter12, bastard), 'fighter:vicious-swing')).toBe('2d8');
        expect(dice(mods(fighter12, lance), 'fighter:vicious-swing')).toBe('2d8');
    });
    it('anche il Jousting Mount (tratto dal talento): lo spadone a una mano, con il tratto, tira il dado del tratto', () => {
        const greatsword = weapon('Greatsword');
        const mount = recalculateCharacter({ ...fighter12, activeToggles: ['jousting-mount'], feats: [...fighter12.feats, { featId: getFeats().find(f => f.name === 'Jousting Mount')!.rawId!, level: 14, source: 'class', slotType: 'class' }], level: 14 } as Character);
        expect(dice(mods(mount, greatsword, 2), 'fighter:vicious-swing')).toBe('2d12');
        expect(dice(mods(mount, greatsword, 1), 'fighter:vicious-swing')).toBe('2d10');
    });
});

describe('Brutal Finish: il dado e\' quello della presa del Colpo (il requisito «a due mani» e\' del giocatore)', () => {
    it('spada bastarda: d12 a due mani, d8 a una mano (stessa presa del danno base, nessun tiro misto)', () => {
        expect(dice(mods(fighter12, bastard, 2), 'fighter:brutal-finish')).toBe('1d12');
        expect(dice(mods(fighter12, bastard, 1), 'fighter:brutal-finish')).toBe('1d8');
    });
    it('Lancia: d8 a due mani, d6 a una mano', () => {
        expect(dice(mods(fighter12, lance, 2), 'fighter:brutal-finish')).toBe('1d8');
        expect(dice(mods(fighter12, lance, 1), 'fighter:brutal-finish')).toBe('1d6');
    });
    it('arma senza tratti di presa: invariata; due dadi dal 18°; le rune striking non cambiano il numero', () => {
        expect(dice(mods(fighter12, longsword, 1), 'fighter:brutal-finish')).toBe('1d8');
        const l18 = build('Fighter', 18, ['Brutal Finish']);
        expect(dice(mods(l18, bastard, 2), 'fighter:brutal-finish')).toBe('2d12');
        for (const runes of Object.values(RUNES)) expect(dice(mods(fighter12, bastard, 2, runes), 'fighter:brutal-finish')).toBe('1d12');
    });
    it('senza la presa data resta il dado grezzo, come prima', () => {
        expect(dice(mods(fighter12, bastard), 'fighter:brutal-finish')).toBe('1d8');
    });
});

describe('getFighterStrikeModifiers: legge il dado del danno dell\'arma che riceve (il dado della presa lo dà il chiamante)', () => {
    it('spada bastarda col danno della presa (getGripWeaponDamage) a due mani, a una mano, e col dado grezzo', () => {
        const traits = getStrikeTraits(bastard.traits, fighter12, bastard);
        const withGrip = (twoHanded: boolean) => ({ ...bastard, traits, damage: getGripWeaponDamage(fighter12, { ...bastard, traits }, twoHanded) });
        const vicious = (w: typeof bastard) => getFighterStrikeModifiers(fighter12, w).find(m => m.id === 'fighter:vicious-swing')?.dice;
        expect([vicious(withGrip(true)), vicious(withGrip(false)), vicious({ ...bastard, traits })]).toEqual(['2d12', '2d8', '2d8']);
        expect(getFighterStrikeModifiers(fighter12, withGrip(true)).find(m => m.id === 'fighter:brutal-finish')?.dice).toBe('1d12');
    });
});

describe('Stesso tipo di lettura del dado: Megaton Strike (Inventore) su un\'arma con l\'innovazione', () => {
    const inventor = build('Inventor', 10, ['Megaton Strike']);
    const innovated = { ...bastard, innovation: 'weapon' } as unknown as LoadedWeapon;
    const megaton = (hands?: 1 | 2) => mods(inventor, innovated, hands).find(m => m.id.endsWith('inventor:megaton-strike'))?.dice;
    it('spada bastarda: 2d12 a due mani, 2d8 a una mano; senza la presa il dado grezzo', () => {
        expect(megaton(2)).toBe('2d12');
        expect(megaton(1)).toBe('2d8');
        expect(megaton()).toBe('2d8');
    });
});

describe('Stesso tipo di lettura del dado: Pugno da un Pollice (Monaco) con un\'arma monaco a due mani', () => {
    const monk = build('Monk', 10, ['Monastic Weaponry', 'One-Inch Punch']);
    const staff = weapon('Staff');
    const punch = (hands?: 1 | 2) => mods(monk, staff, hands).filter(m => m.id.includes('monk-one-inch-punch')).map(m => m.dice);
    it('bastone (1d4, two-hand-d8): d8 a due mani, d4 a una mano', () => {
        expect(punch(2)).toEqual(['2d8', '4d8']);
        expect(punch(1)).toEqual(['2d4', '4d4']);
    });
    it('senza la presa resta il dado grezzo', () => {
        expect(punch()).toEqual(['2d4', '4d4']);
    });
});
