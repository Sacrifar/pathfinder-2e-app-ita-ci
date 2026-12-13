import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types/character';
import { getWeapons } from '../data/pf2e-loader';
import { calculateWeaponAttack, getWeaponAttackBonus } from './pf2e-math';

/**
 * Colpire della riga arma (WeaponsPanel) e Colpo dei tiri/calcoli (calculateWeaponAttack): UN solo calcolo,
 * `getWeaponAttackBonus`. Valori calcolati a mano: caratteristica + competenza (livello + 2/4) + rune/bonus manuale.
 * La riga della scheda chiama la stessa funzione con la voce dell'inventario e l'eventuale override delle rune.
 */
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const longsword = weapon('Longsword'); // mischia, Forza
const rapier = weapon('Rapier');       // mischia, finesse
const shortbow = weapon('Shortbow');   // a distanza, Destrezza

const mk = (scores: Partial<Character['abilityScores']>, martial: 'trained' | 'expert' = 'trained', over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    level: 5,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...scores },
    weaponProficiencies: [
        { category: 'simple', proficiency: 'trained' },
        { category: 'martial', proficiency: martial },
    ],
    ...over,
} as Character);

/** Come la riga: voce dell'inventario trovata per id del personaggio. */
const equipped = (w: { id: string }, extra: Partial<EquippedItem> = {}) => ({ id: w.id, ...extra }) as unknown as EquippedItem;

describe('colpire della riga arma = funzione condivisa', () => {
    it('mischia Forza: Longsword, Str 16 (+3), addestrato L5 (5+2=7): +10', () => {
        const c = mk({ str: 16 });
        expect(getWeaponAttackBonus(c, longsword)).toBe(10);
        expect(calculateWeaponAttack(c, longsword)[0]).toBe(10);
    });

    it('finesse Destrezza: Rapier, Str 10, Des 16 (+3), addestrato L5: +10; Str 18 (+4) con Des 14 (+2): vince Forza (+11)', () => {
        expect(getWeaponAttackBonus(mk({ dex: 16 }), rapier)).toBe(10);
        expect(calculateWeaponAttack(mk({ dex: 16 }), rapier)[0]).toBe(10);
        expect(getWeaponAttackBonus(mk({ str: 18, dex: 14 }), rapier)).toBe(11);
    });

    it('a distanza: Shortbow, Des 14 (+2), esperto L5 (5+4=9): +11, con Forza alta che non conta', () => {
        const c = mk({ str: 20, dex: 14 }, 'expert');
        expect(getWeaponAttackBonus(c, shortbow)).toBe(11);
        expect(calculateWeaponAttack(c, shortbow)[0]).toBe(11);
    });

    it('runa di potenza +2 e bonus manuale +1 sulla voce dell\'inventario: Longsword Str 16 L5 addestrato = 10 + 2 + 1 = 13', () => {
        const entry = equipped(longsword, { runes: { potencyRune: 2 }, customization: { bonusAttack: 1 } } as Partial<EquippedItem>);
        const c = mk({ str: 16 }, 'trained', { equipment: [entry] });
        const fromRow = getWeaponAttackBonus(c, longsword, { runes: entry.runes as { potencyRune?: number }, customization: entry.customization as { bonusAttack?: number } });
        expect(fromRow).toBe(13);
        expect(calculateWeaponAttack(c, longsword, { runes: entry.runes as { potencyRune?: number }, customization: entry.customization as { bonusAttack?: number } })[0]).toBe(13);
    });

    it('override della caratteristica d\'attacco (Des al posto di Forza): Longsword, Str 10, Des 16 → +3 invece di 0', () => {
        const c = mk({ str: 10, dex: 16 });
        expect(getWeaponAttackBonus(c, longsword)).toBe(7);
        expect(getWeaponAttackBonus(c, longsword, { customization: { attackAbilityOverride: 'dex' } })).toBe(10);
    });

    it('condizione e buff: Spaventato 2 toglie 2 dal colpire (Longsword Str 16 L5 addestrato: 10 → 8)', () => {
        const c = mk({ str: 16 }, 'trained', { conditions: [{ id: 'frightened', value: 2 }] });
        expect(getWeaponAttackBonus(c, longsword)).toBe(8);
        expect(calculateWeaponAttack(c, longsword)[0]).toBe(8);
    });

    it('la prima voce di calculateWeaponAttack coincide con la funzione condivisa; seconda e terza con la penalità MAP (−5/−10, −4/−8 se agile)', () => {
        const c = mk({ str: 16, dex: 16 });
        const [a1, a2, a3] = calculateWeaponAttack(c, longsword);
        expect(a1).toBe(getWeaponAttackBonus(c, longsword));
        expect([a2 - a1, a3 - a1]).toEqual([-5, -10]);
        const [b1, b2, b3] = calculateWeaponAttack(c, rapier);
        expect(b1).toBe(getWeaponAttackBonus(c, rapier));
        // il Rapier non è agile: stessa penalità; un'arma agile ha −4/−8
        expect([b2 - b1, b3 - b1]).toEqual([-5, -10]);
        const dagger = weapon('Dagger');
        const [d1, d2, d3] = calculateWeaponAttack(c, dagger);
        expect(d1).toBe(getWeaponAttackBonus(c, dagger));
        expect([d2 - d1, d3 - d1]).toEqual([-4, -8]);
    });

    // Bombe alchemiche dal tipo moderate in su (B400): bonus oggetto al colpire nel dato dell'oggetto (Foundry system.bonus)
    it('il loader espone il bonus oggetto delle bombe: Lesser nessuno, Moderate +1, Greater +2, Major +3', () => {
        expect(weapon('Acid Flask (Lesser)').attackBonus).toBeUndefined();
        expect(weapon('Acid Flask (Moderate)').attackBonus).toBe(1);
        expect(weapon('Acid Flask (Greater)').attackBonus).toBe(2);
        expect(weapon('Acid Flask (Major)').attackBonus).toBe(3);
        expect(longsword.attackBonus).toBeUndefined();
    });

    it('Acid Flask (Major) a L20: Des 20 (+5) + livello 20 + addestrato 2 + oggetto +3 = 30; (Moderate) a L5 Des 16 addestrato: 3+5+2+1 = 11; (Lesser) senza bonus', () => {
        const c20 = { ...mk({ dex: 20 }), level: 20 } as Character;
        expect(getWeaponAttackBonus(c20, weapon('Acid Flask (Major)'), { runes: {} })).toBe(5 + 20 + 2 + 3);
        expect(calculateWeaponAttack(c20, weapon('Acid Flask (Major)'), { runes: {} })[0]).toBe(30);
        const c5 = mk({ dex: 16 });
        expect(getWeaponAttackBonus(c5, weapon('Acid Flask (Moderate)'), { runes: {} })).toBe(11);
        expect(getWeaponAttackBonus(c5, weapon('Acid Flask (Lesser)'), { runes: {} })).toBe(10);
    });

    // Player Core / GM Core: «As consumables, bombs can't have runes etched onto them […] or benefit from runes granted in other ways»: una runa di
    // potenza salvata su una bomba non conta; resta solo il bonus oggetto proprio della bomba (prima: il massimo tra runa e bonus proprio)
    it('una bomba ignora la runa di potenza salvata: conta solo il suo bonus oggetto (+1 moderata, +3 maggiore, 0 inferiore); un\'arma senza bonus con runa +2 invariata', () => {
        const c = mk({ dex: 16 });
        expect(getWeaponAttackBonus(c, weapon('Acid Flask (Moderate)'), { runes: { potencyRune: 2 } })).toBe(10 + 1);
        expect(getWeaponAttackBonus(c, weapon('Acid Flask (Major)'), { runes: { potencyRune: 1 } })).toBe(10 + 3);
        expect(getWeaponAttackBonus(c, weapon('Acid Flask (Lesser)'), { runes: { potencyRune: 3 } })).toBe(10);
        expect(getWeaponAttackBonus(mk({ str: 16 }), longsword, { runes: { potencyRune: 2 } })).toBe(12);
    });

    // B401: system.bonus conta come bonus oggetto solo per il gruppo `bomb` (Foundry character/document.ts)
    it('un\'arma non-bomba con system.bonus (Nyctessa\'s Staff, bonus 2, runa 0) non riceve bonus oggetto al colpire', () => {
        const staff = weapon('Nyctessa\'s Staff');
        expect(staff.group).not.toBe('bomb');
        expect(staff.attackBonus).toBeUndefined();
        const base = getWeaponAttackBonus(mk({ str: 16 }), staff, { runes: {} });
        const withoutBonus = getWeaponAttackBonus(mk({ str: 16 }), { ...staff, attackBonus: undefined }, { runes: {} });
        expect(base).toBe(withoutBonus);
        expect(weapon('Acid Flask (Major)').attackBonus).toBe(3);
    });

    it('Bonus Progressivo Automatico: la bomba usa il potenziamento di livello, non il bonus oggetto del tipo (L5: +1)', () => {
        const c = mk({ dex: 16 }, 'trained', { variantRules: { automaticBonusProgression: true } } as Partial<Character>);
        expect(getWeaponAttackBonus(c, weapon('Acid Flask (Major)'), { runes: {} })).toBe(11);
    });

    it('Bonus Progressivo Automatico: il potenziamento d\'attacco viene dal livello (L5: +1), non dalla runa della voce', () => {
        const c = mk({ str: 16 }, 'trained', { variantRules: { automaticBonusProgression: true } } as Partial<Character>);
        expect(getWeaponAttackBonus(c, longsword)).toBe(11);
    });
});
