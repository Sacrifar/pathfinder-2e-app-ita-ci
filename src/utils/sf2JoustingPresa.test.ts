/**
 * sf2 jousting, correttivo: la presa a una mano del tratto Giostra vale solo in sella (Player Core, tratto jousting: «while mounted, you can wield
 * the weapon in one hand»). La scheda non ha uno stato «in sella»: la presa 1H resta una dichiarazione del giocatore, e per le armi con il tratto
 * il tasto e la scheda lo dicono. I dadi si provano dalla riga del Colpo con la presa vera (1H o 2H), non con dadi scritti a mano; il dado delle
 * spunte critiche del Campione e' quello della presa.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getFeats, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getStrikeTraits } from './championSanctification';
import { getGripWeaponDamage } from './weaponCalculations';
import { deadlyCriticalDice } from './diceFormula';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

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
const dict = { en: en as Record<string, string>, it: itDict as Record<string, string> };
function line(c: Character, w: LoadedWeapon, hands: 1 | 2, runes?: EquippedItem['runes'], language: 'en' | 'it' = 'en') {
    const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands }, ...(runes ? { runes } : {}) };
    const withItem = { ...c, equipment: [...c.equipment, entry] };
    const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    return getStrikeLine(withItem, item, { language, t: k => dict[language][k] ?? k });
}
const diceCount = (damageText: string) => Number(/^(\d+)d\d+/.exec(damageText)![1]);
const dieOf = (damageText: string) => Number(/^\d+d(\d+)/.exec(damageText)![1]);

const base = build('Wizard', 1, []);
const lance = weapon('Lance');

describe('Giostra: la presa a una mano si dichiara «solo in sella»', () => {
    it('Lancia: il titolo del tasto 1H/2H e\' l\'avviso, in inglese e in italiano', () => {
        expect(line(base, lance, 2).gripTitle).toBe('Grip: one hand only while mounted');
        expect(line(base, lance, 2, undefined, 'it').gripTitle).toBe('Impugnatura: a una mano solo in sella');
        expect(line(base, lance, 1).gripTitle).toBe('Grip: one hand only while mounted');
    });
    it('a una mano la scheda ricorda «solo in sella» sotto l\'arma; a due mani no', () => {
        expect(line(base, lance, 1).gripNote).toMatch(/only while mounted/i);
        expect(line(base, lance, 1, undefined, 'it').gripNote).toMatch(/solo in sella/);
        expect(line(base, lance, 2).gripNote).toBeUndefined();
    });
    it('le altre armi hanno il titolo di sempre e nessun avviso: spada bastarda (two-hand-d12), spadone, spada lunga', () => {
        const bastard = line(base, weapon('Bastard Sword'), 1);
        expect(bastard.hasTwoHand).toBe(true);
        expect(bastard.gripTitle).toBe('Two-Hand Mode');
        expect(bastard.gripNote).toBeUndefined();
        expect(line(base, weapon('Greatsword'), 1).gripNote).toBeUndefined();
        expect(line(base, weapon('Greatsword'), 1).gripTitle).toBe('Two-Hand Mode');
        expect(line(base, weapon('Longsword'), 1).gripNote).toBeUndefined();
    });
    it('anche un\'arma che ha il tratto dal Jousting Mount porta l\'avviso', () => {
        const mount = recalculateCharacter(setSituationToggle(build('Fighter', 14, ['Jousting Mount']), 'jousting-mount', true));
        expect(line(mount, weapon('Greatsword'), 1).gripTitle).toBe('Grip: one hand only while mounted');
        expect(line(mount, weapon('Greatsword'), 1).gripNote).toMatch(/only while mounted/i);
        expect(line(mount, weapon('Greatsword'), 2).gripNote).toBeUndefined();
    });
    it('i testi esistono in inglese e in italiano', () => {
        for (const lang of ['en', 'it'] as const) {
            expect(dict[lang]['weapons.joustingGrip']).toBeTruthy();
            expect(dict[lang]['weapons.joustingOneHandNote']).toBeTruthy();
        }
    });
});

describe('Giostra: dal Colpo della scheda con la presa vera', () => {
    const STRIKING = [undefined, { strikingRune: 'striking' }, { strikingRune: 'greaterStriking' }, { strikingRune: 'majorStriking' }] as const;

    it('stesso numero di dadi con le due prese, dado d6 a una mano e d8 a due, per ogni rune', () => {
        STRIKING.forEach((runes, i) => {
            const one = line(base, lance, 1, runes as EquippedItem['runes']).damageText;
            const two = line(base, lance, 2, runes as EquippedItem['runes']).damageText;
            expect(diceCount(one), `rune ${i}`).toBe(i + 1);
            expect(diceCount(two), `rune ${i}`).toBe(i + 1);
            expect([dieOf(one), dieOf(two)]).toEqual([6, 8]);
        });
    });
    it('il letale resta d8 con la presa a una mano (il tratto non lo cambia) e i suoi dadi seguono i dadi dell\'arma', () => {
        STRIKING.forEach((runes, i) => {
            const l = line(base, lance, 1, runes as EquippedItem['runes']);
            expect(l.strikeTraits).toContain('deadly-d8');
            expect(l.strikeTraits).toContain('jousting-d6');
            expect(deadlyCriticalDice(l.strikeTraits, l.damageText)).toBe(`+${Math.max(1, i)}d8`);
        });
    });
    it('la spunta del danno ha lo stesso bonus con le due prese (i dadi non cambiano)', () => {
        const tick = (hands: 1 | 2, runes?: { strikingRune?: string }) => getWeaponOptionalModifiers(base, lance, runes as never, undefined, 'test:lance', { hands }).find(m => m.id.endsWith('trait-jousting'))!.bonus;
        for (const hands of [1, 2] as const) expect([tick(hands), tick(hands, { strikingRune: 'striking' })], `${hands} mani`).toEqual([1, 2]);
        expect(diceCount(line(base, lance, 1, { strikingRune: 'striking' } as EquippedItem['runes']).damageText)).toBe(2);
        expect(diceCount(line(base, lance, 2, { strikingRune: 'striking' } as EquippedItem['runes']).damageText)).toBe(2);
    });
});

describe('Dado della presa: getGripWeaponDamage e le spunte critiche del Campione (Instrument of Zeal)', () => {
    it('getGripWeaponDamage da\' il dado della presa: valori letterali per ogni arma e presa (1H / 2H)', () => {
        const expected: Record<string, [string, string]> = {
            'Lance': ['1d6', '1d8'], 'War Lance': ['1d6', '1d8'], 'Bastard Sword': ['1d8', '1d12'],
            'Greatsword': ['1d12', '1d12'], 'Longsword': ['1d8', '1d8'], 'Shortbow': ['1d6', '1d6'],
        };
        for (const [name, [oneHand, twoHands]] of Object.entries(expected)) {
            const w = weapon(name);
            const traits = getStrikeTraits(w.traits, base, w);
            expect(getGripWeaponDamage(base, { ...w, traits }, false), `${name} 1H`).toBe(oneHand);
            expect(getGripWeaponDamage(base, { ...w, traits }, true), `${name} 2H`).toBe(twoHands);
        }
    });
    const champ = build('Champion', 20, ['Instrument of Zeal']);
    const zeal = (w: LoadedWeapon, hands: 1 | 2) => getWeaponOptionalModifiers(champ, w, undefined, undefined, 'test:w', { hands })
        .find(m => m.id.endsWith('champion:instrument-of-zeal'))?.dice;
    it('spada bastarda: d12 a due mani, d8 a una mano', () => {
        const bastard = weapon('Bastard Sword');
        expect(zeal(bastard, 2)).toBe('1d12');
        expect(zeal(bastard, 1)).toBe('1d8');
    });
    it('Lancia: d8 a due mani, d6 a una mano (dado del tratto)', () => {
        expect(zeal(lance, 2)).toBe('1d8');
        expect(zeal(lance, 1)).toBe('1d6');
    });
    it('un\'arma senza gradi di presa non cambia, e senza la presa data il dado e\' quello dell\'arma', () => {
        expect(zeal(weapon('Longsword'), 1)).toBe('1d8');
        expect(zeal(weapon('Longsword'), 2)).toBe('1d8');
        const noHands = getWeaponOptionalModifiers(champ, weapon('Bastard Sword'), undefined, undefined, 'test:w').find(m => m.id.endsWith('champion:instrument-of-zeal'))?.dice;
        expect(noHands).toBe('1d8');
    });
});
