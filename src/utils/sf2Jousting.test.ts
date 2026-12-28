/**
 * sf2 jousting: il tratto Giostra (jousting-dN) nel calcolo dell'arma e il talento Jousting Mount (Cavaliere dell'Apocalisse 14).
 *
 * Regola (Player Core, tratto jousting): in sella, se ti sei mosso di almeno 3 m (10 ft) con l'azione prima del Colpo, bonus di circostanza ai danni
 * pari al numero di dadi di danno dell'arma; inoltre in sella puoi impugnare l'arma a una mano e il dado di danno diventa quello del tratto.
 * La scheda non sa se sei in sella ne' se ti sei mosso: l'impugnatura a una mano (1H) e' la scelta del giocatore, il bonus e' una spunta sul tiro di danno.
 * Jousting Mount (War of Immortals): in sella alla cavalcatura apocalittica un'arma a due mani prende il tratto jousting con il dado di un passo inferiore.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getWeaponTraitTicks } from './weaponTraitTicks';
import { calculateWeaponDamage, getABPBonuses } from './pf2e-math';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { getStrikeTraits } from './championSanctification';
import { applyWeaponCustomOptions } from './weaponCustomOptions';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { weaponCriticalDamage } from './weaponCriticalDamage';
import { deadlyCriticalDice } from './diceFormula';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (cls: string, level: number, featNames: string[], over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry), ...over } as Character);
const weapon = (name: string): LoadedWeapon => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};

const STRIKING = { strikingRune: 'striking' } as const;
const GREATER = { strikingRune: 'greaterStriking' } as const;
const MAJOR = { strikingRune: 'majorStriking' } as const;

/** La riga del Colpo come la mostra la scheda: l'arma e' impugnata con `hands` mani, con le rune date. */
function line(c: Character, w: LoadedWeapon, hands: 1 | 2, runes?: EquippedItem['runes']) {
    const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands }, ...(runes ? { runes } : {}) };
    const withItem = { ...c, equipment: [...c.equipment, entry] };
    const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    expect(item).toBeDefined();
    return getStrikeLine(withItem, item, { language: 'en', t: k => k });
}
/** Solo i dadi del danno ("2d6 + 1" -> "2d6"): la specializzazione nelle armi e la Forza non c'entrano con la regola */
const dice = (damage: string) => damage.replace(/\s*[+-].*$/, '');
const calc = (...args: Parameters<typeof calculateWeaponDamage>) => dice(calculateWeaponDamage(...args));
const base = build('Fighter', 5, []);
const lance = weapon('Lance');

describe('Giostra: il dado a una mano', () => {
    it('Lancia (1d8, jousting-d6): a due mani d8, a una mano d6', () => {
        expect(calc(base, lance, true)).toBe('1d8');
        expect(calc(base, lance, false)).toBe('1d6');
    });
    it('con le rune striking il numero di dadi sale e il dado resta quello dell\'impugnatura', () => {
        for (const [runes, n] of [[STRIKING, 2], [GREATER, 3], [MAJOR, 4]] as const) {
            expect(calc(base, lance, false, { runes })).toBe(`${n}d6`);
            expect(calc(base, lance, true, { runes })).toBe(`${n}d8`);
        }
    });
    it('con la progressione automatica dei bonus il numero di dadi segue il livello', () => {
        const abp = { ...build('Fighter', 12, []), variantRules: { automaticBonusProgression: true } } as Character;
        const n = 1 + getABPBonuses(12).striking;
        expect(n).toBeGreaterThan(1);
        expect(calc(abp, lance, false)).toBe(`${n}d6`);
        expect(calc(abp, lance, true)).toBe(`${n}d8`);
    });
    it('la scomposizione del danno e la riga sulla scheda dicono la stessa cosa', () => {
        const item: EquippedItem = { id: lance.id, name: lance.name, bulk: 0, wielded: { hands: 1 }, runes: STRIKING };
        const one = calculateDamageBreakdown(base, lance, false, item);
        expect(one.base[0].value).toBe('1d6');
        expect(one.runes.find(r => r.type === 'rune-striking')!.value).toBe('+1d6');
        expect(dice(one.total)).toBe('2d6');
        expect(formatDamageInline(one)).toMatch(/^2d6(\+\d+)? piercing/);
        const two = calculateDamageBreakdown(base, lance, true, item);
        expect(two.base[0].value).toBe('1d8');
        expect(formatDamageInline(two)).toMatch(/^2d8(\+\d+)? piercing/);
        expect(line(base, lance, 1, STRIKING).damageText).toMatch(/^2d6(\+\d+)? piercing/);
        expect(line(base, lance, 2, STRIKING).damageText).toMatch(/^2d8(\+\d+)? piercing/);
    });
    it('il tasto 1H/2H c\'e\' per ogni arma con il tratto (Lancia, Lancia da Guerra) e non per le altre', () => {
        expect(line(base, lance, 2).hasTwoHand).toBe(true);
        expect(line(base, weapon('War Lance'), 2).hasTwoHand).toBe(true);
        expect(line(base, weapon('Longsword'), 1).hasTwoHand).toBe(false);
        expect(line(base, weapon('Greatsword'), 2).hasTwoHand).toBe(false);
    });
    it('le altre armi non cambiano: spada lunga, spadone, spada bastarda (two-hand-d12) a una e a due mani', () => {
        expect(calc(base, weapon('Longsword'), false)).toBe('1d8');
        expect(calc(base, weapon('Greatsword'), true)).toBe('1d12');
        const bastard = weapon('Bastard Sword');
        expect(calc(base, { ...bastard, traits: getStrikeTraits(bastard.traits, base, bastard) }, false)).toBe('1d8');
        expect(calc(base, { ...bastard, traits: getStrikeTraits(bastard.traits, base, bastard) }, true)).toBe('1d12');
    });
    it('la Lancia da Guerra (jousting-d6, parry, shove) segue la stessa regola', () => {
        const war = weapon('War Lance');
        expect(calc(base, war, false)).toBe('1d6');
        expect(calc(base, war, true)).toBe('1d8');
    });
    it('il dado letale resta d8 anche a una mano: il critico aggiunge dadi d8, non d6', () => {
        const traits = getStrikeTraits(lance.traits, base, lance);
        expect(deadlyCriticalDice(traits, '1d6')).toBe('+1d8');
        expect(deadlyCriticalDice(traits, '3d6')).toBe('+2d8');
        expect(deadlyCriticalDice(traits, '4d6')).toBe('+3d8');
    });
    it('opzioni personalizzate: il passo di dado alza anche il dado a una mano (come il dado a due mani)', () => {
        const stepped = applyWeaponCustomOptions(lance, { increaseDiceSteps: 1 });
        expect(stepped.damage).toBe('1d10');
        expect(stepped.traits).toContain('jousting-d8');
        expect(stepped.traits).not.toContain('jousting-d6');
        expect(calc(base, stepped, false)).toBe('1d8');
        expect(calc(base, stepped, true)).toBe('1d10');
    });
});

describe('Giostra: la spunta del danno (in sella, mosso di almeno 3 m)', () => {
    const mods = (c: Character, w: LoadedWeapon, runes?: { strikingRune?: string }) => getWeaponOptionalModifiers(c, w, runes as never, undefined, `test:${w.id}`);
    const jousting = (m: ReturnType<typeof mods>) => m.find(x => x.id.endsWith('trait-jousting'));

    it('la Lancia ha la spunta: bonus di circostanza ai danni pari ai dadi dell\'arma (con striking, ABP), mai armata da sola', () => {
        for (const [runes, n] of [[undefined, 1], [STRIKING, 2], [GREATER, 3], [MAJOR, 4]] as const) {
            const t = jousting(mods(base, lance, runes))!;
            expect(t, `dadi ${n}`).toBeDefined();
            expect([t.bonus, t.bonusType, t.selectors]).toEqual([n, 'circumstance', ['damage']]);
            expect(t.armOnAttack).toBeFalsy();
        }
        const abp = { ...build('Fighter', 12, []), variantRules: { automaticBonusProgression: true } } as Character;
        expect(jousting(mods(abp, lance))!.bonus).toBe(1 + getABPBonuses(12).striking);
    });
    it('il numero di dadi non dipende dall\'impugnatura (a una mano d6, a due d8: stessi dadi)', () => {
        expect(getWeaponTraitTicks(base, ['jousting-d6'], 2).find(t => t.id === 'trait-jousting')!.bonus).toBe(2);
    });
    it('e\' una spunta con promemoria (sella, movimento), non scritta nel danno fisso', () => {
        const t = jousting(mods(base, lance))!;
        expect(t.reminderText).toMatch(/mounted/i);
        expect(t.reminderTextIt).toMatch(/in sella/i);
        expect(t.reminderTextIt).toMatch(/3 m/);
        expect(t.reminderTextIt).not.toMatch(/ft|piedi/);
        expect(calc(base, lance, false)).toBe('1d6');
    });
    it('le armi senza il tratto non ce l\'hanno', () => {
        expect(jousting(mods(base, weapon('Longsword')))).toBeUndefined();
        expect(jousting(mods(base, weapon('Greatsword')))).toBeUndefined();
        expect(jousting(mods(base, weapon('Shortbow')))).toBeUndefined();
    });
    it('il bonus e\' un bonus di circostanza sul danno: sul critico si raddoppia con il resto, il letale no', () => {
        clearArmedModifiers();
        try {
            const t = jousting(mods(base, lance))!;
            setArmedModifier(t, true);
            const armed = applyArmedToFormula('damage', '1d6', [], `test:${lance.id}`, true);
            expect(armed.formula).toBe('1d6+1');
            const crit = weaponCriticalDamage({ formula: armed.formula, criticalExtra: armed.criticalExtra, criticalDice: deadlyCriticalDice(getStrikeTraits(lance.traits, base, lance), '1d6') });
            // si tira 1d6+1 una volta (×2 sul totale), il letale 1d8 dopo
            expect(crit.rollFormula).toBe('1d6+1+1d8');
        } finally {
            clearArmedModifiers();
        }
    });
    it('con il critico a tre dadi (greater striking) il bonus e\' 3 e raddoppia a 6', () => {
        clearArmedModifiers();
        try {
            const t = jousting(mods(base, lance, GREATER))!;
            setArmedModifier(t, true);
            const armed = applyArmedToFormula('damage', '3d6', [], `test:${lance.id}`, true);
            expect(armed.formula).toBe('3d6+3');
            expect(weaponCriticalDamage({ formula: armed.formula, criticalExtra: armed.criticalExtra }).rollFormula).toBe('3d6+3');
        } finally {
            clearArmedModifiers();
        }
    });
});

