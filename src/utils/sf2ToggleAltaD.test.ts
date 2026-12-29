/**
 * sf2 toggle alte, lotto D: Cutthroat Grapple e Aerial Piledriver (spunte sul tiro dell'arma: il Colpo che la reazione/azione fa).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getFistWeapon } from './fistStrike';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (cls: string, level: number, featNames: string[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry) } as Character);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const ticks = (c: Character, w: ReturnType<typeof weapon>, runes?: { strikingRune?: string }) =>
    getWeaponOptionalModifiers(c, w, runes as never, undefined, `test:${w.id}`);
const find = (mods: ReturnType<typeof ticks>, part: string) => mods.find(m => m.id.includes(part));

describe('Cutthroat Grapple (Ladro 16, reazione): Colpo in mischia con 1d6 sanguinamento persistente e -4 alla fuga', () => {
    const c = build('Rogue', 16, ['Cutthroat Grapple']);
    it('Colpo in mischia: tick con promemoria (sanguinamento persistente non nel totale, -4 circostanza alla fuga)', () => {
        const m = find(ticks(c, weapon('Shortsword')), 'cutthroat-grapple')!;
        expect(m).toBeDefined();
        expect(m.bonus).toBe(0);
        expect(m.dice).toBeUndefined();
        expect(m.degreeNote).toMatch(/1d6 persistent bleed/);
        expect(m.degreeNote).toMatch(/-4/);
        expect(m.degreeNoteIt).toMatch(/1d6 danni persistenti da sanguinamento/);
        expect(m.selectors).toEqual(['damage']);
    });
    it('non su un\'arma a distanza, non a mani nude senza arma di mischia ne\' senza il talento', () => {
        expect(find(ticks(c, weapon('Shortbow')), 'cutthroat-grapple')).toBeUndefined();
        expect(find(ticks(build('Rogue', 16, []), weapon('Shortsword')), 'cutthroat-grapple')).toBeUndefined();
    });
    it('il pugno e\' un Colpo in mischia: c\'e\' anche li\'', () => {
        expect(find(ticks(c, getFistWeapon(c)), 'cutthroat-grapple')).toBeDefined();
    });
});

describe('Aerial Piledriver (Lottatore): +1d6 per dado di danno dell\'arma sul Colpo a mani nude contro afferrato/immobilizzato', () => {
    const c = build('Fighter', 10, ['Wrestler Dedication', 'Aerial Piledriver']);
    it('pugno senza rune: 1d6 extra (un dado dell\'arma); con striking 2d6, greater 3d6', () => {
        const fist = getFistWeapon(c);
        expect(find(ticks(c, fist), 'aerial-piledriver')!.dice).toBe('1d6');
        expect(find(ticks(c, fist, { strikingRune: 'striking' }), 'aerial-piledriver')!.dice).toBe('2d6');
        expect(find(ticks(c, fist, { strikingRune: 'greaterStriking' }), 'aerial-piledriver')!.dice).toBe('3d6');
    });
    it('promemoria: bersaglio afferrato/immobilizzato, successo prono, fallimento perdi la presa', () => {
        const m = find(ticks(c, getFistWeapon(c)), 'aerial-piledriver')!;
        expect(m.reminderText).toMatch(/grabbed or restrained/);
        expect(m.reminderText).toMatch(/prone/);
        expect(m.reminderTextIt).toMatch(/Afferrato o Trattenuto/);
        expect(m.selectors).toEqual(['damage']);
    });
    it('solo a mani nude in mischia: non su una spada lunga, non senza il talento', () => {
        expect(find(ticks(c, weapon('Longsword')), 'aerial-piledriver')).toBeUndefined();
        expect(find(ticks(build('Fighter', 10, ['Wrestler Dedication']), getFistWeapon(c)), 'aerial-piledriver')).toBeUndefined();
    });
});
