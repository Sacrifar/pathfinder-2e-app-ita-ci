import { describe, it, expect } from 'vitest';
import { getWeaponAttackAbility, getWeaponAbilityDamage, simplifyFoundryFormula, extractDamageFromDescription } from './pf2e-math';
import type { Character } from '../types';

const ch = (str: number, dex: number) =>
    ({ abilityScores: { str, dex, con: 10, int: 10, wis: 10, cha: 10 } }) as unknown as Character;

describe('weapon attack ability', () => {
    const shortbow = { traits: ['deadly-d10'], range: 60 };
    const longsword = { traits: [] as string[], range: null };
    const rapier = { traits: ['finesse'], range: null };
    const dagger = { traits: ['agile', 'finesse', 'thrown-10'], range: null };
    const javelin = { traits: ['thrown'], range: 30 };
    const sling = { traits: ['propulsive'], range: 50 };

    it('ranged uses Dex even with higher Str', () => {
        expect(getWeaponAttackAbility(ch(16, 12), shortbow)).toBe('dex');
    });
    it('melee uses Str, finesse uses the better', () => {
        expect(getWeaponAttackAbility(ch(16, 12), longsword)).toBe('str');
        expect(getWeaponAttackAbility(ch(12, 16), rapier)).toBe('dex');
        expect(getWeaponAttackAbility(ch(16, 12), rapier)).toBe('str');
        expect(getWeaponAttackAbility(ch(10, 18), dagger)).toBe('dex');
    });
    it('override wins', () => {
        expect(getWeaponAttackAbility(ch(10, 18), longsword, 'dex')).toBe('dex');
    });
    it('damage: Str for melee/thrown, none for ranged, propulsive half Str', () => {
        expect(getWeaponAbilityDamage(ch(16, 12), longsword)).toBe(3);
        expect(getWeaponAbilityDamage(ch(16, 12), shortbow)).toBe(0);
        expect(getWeaponAbilityDamage(ch(16, 12), javelin)).toBe(3);
        expect(getWeaponAbilityDamage(ch(16, 12), sling)).toBe(1);
        expect(getWeaponAbilityDamage(ch(8, 12), sling)).toBe(-1);
    });
});

describe('simplifyFoundryFormula ceil/floor', () => {
    const c = { level: 10, abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } } as unknown as Character;
    it('evaluates ceil over the level', () => {
        expect(simplifyFoundryFormula('(ceil(@actor.level/2))d4', c)).toBe('5d4');
    });
});

describe('simplifyFoundryFormula: divisioni con decimali, livelli pari/dispari, valori negativi', () => {
    const at = (level: number) => ({ level, abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } } as unknown as Character);

    it('Burning Demand ((livello/2)+2)d6: livello dispari arrotonda per difetto (mai "8.5d6")', () => {
        const f = '((@actor.level/2)+2)d6';
        expect(simplifyFoundryFormula(f, at(12))).toBe('8d6');
        expect(simplifyFoundryFormula(f, at(13))).toBe('8d6');
        expect(simplifyFoundryFormula(f, at(14))).toBe('9d6');
        expect(simplifyFoundryFormula(f, at(15))).toBe('9d6');
    });

    it('Burning Demand persistente (floor((livello-12)/2)+2)d6: pari, dispari e sotto il livello 12', () => {
        const f = '(floor((@actor.level -12)/2)+2)d6';
        expect(simplifyFoundryFormula(f, at(12))).toBe('2d6');
        expect(simplifyFoundryFormula(f, at(13))).toBe('2d6');
        expect(simplifyFoundryFormula(f, at(14))).toBe('3d6');
        expect(simplifyFoundryFormula(f, at(15))).toBe('3d6');
        // livello 11: floor(-1/2) = -1, quindi 1d6 (il talento non c'è ancora, ma la formula non deve rompersi)
        expect(simplifyFoundryFormula(f, at(11))).toBe('1d6');
    });

    it('numero di dadi negativo: 0 dadi, non "-2d6"', () => {
        expect(simplifyFoundryFormula('(floor((@actor.level -12)/2)-1)d6', at(8))).toBe('0d6');
        expect(simplifyFoundryFormula('(@actor.level - 12)d6', at(8))).toBe('0d6');
    });

    it('divisione che dà decimali in un valore piatto: arrotondata per difetto', () => {
        expect(simplifyFoundryFormula('(@actor.level/2)', at(13))).toBe('6');
        expect(simplifyFoundryFormula('2d6+(@actor.level/2)', at(13))).toBe('2d6+6');
        // gli intermedi non si arrotondano: (13/2)+(13/2) = 13, non 12
        expect(simplifyFoundryFormula('((@actor.level/2)+(@actor.level/2))d6', at(13))).toBe('13d6');
    });

    it('valore piatto negativo: niente doppi segni', () => {
        expect(simplifyFoundryFormula('2d6+(@actor.level-12)', at(8))).toBe('2d6-4');
        expect(simplifyFoundryFormula('2d6-(@actor.level-12)', at(8))).toBe('2d6+4');
    });

    it('floor su livello pari/dispari e nei casi semplici', () => {
        expect(simplifyFoundryFormula('floor(@actor.level/2)d6', at(13))).toBe('6d6');
        expect(simplifyFoundryFormula('floor(@actor.level/2)d6', at(1))).toBe('0d6');
        expect(simplifyFoundryFormula('(floor((@actor.level -1)/2)+1)d4', at(1))).toBe('1d4');
        expect(simplifyFoundryFormula('(floor((@actor.level -1)/2)+1)d4', at(4))).toBe('2d4');
    });

    it('parentesi con valore intermedio negativo e risultato non negativo: (-4+5)d6 = 1d6', () => {
        expect(simplifyFoundryFormula('(-4+5)d6', at(10))).toBe('1d6');
        expect(simplifyFoundryFormula('(-4+3)d6', at(10))).toBe('0d6'); // risultato negativo: 0 dadi
        expect(simplifyFoundryFormula('(@actor.level-12+5)d6', at(8))).toBe('1d6'); // (8-12+5): intermedio -4
        expect(simplifyFoundryFormula('2d6+(-4+5)', at(10))).toBe('2d6+1');
        expect(simplifyFoundryFormula('(-1.5*2+6)d4', at(10))).toBe('3d4');
    });
});

describe('simplifyFoundryFormula: ternary annidati, max/min con aritmetica, prodotti con parentesi', () => {
    const at = (level: number): Character => ({ level, abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 } } as unknown as Character);

    it('ternary annidato nel ramo "falso" (Invoke the Elements): un livello di annidamento per passata', () => {
        const f = '(ternary(gte(@actor.level,17),3,ternary(gte(@actor.level,13),2,1)))d6';
        expect(simplifyFoundryFormula(f, at(10))).toBe('1d6');
        expect(simplifyFoundryFormula(f, at(14))).toBe('2d6');
        expect(simplifyFoundryFormula(f, at(18))).toBe('3d6');
    });

    it('ternary a tre livelli e ternary annidato nel ramo "vero"', () => {
        const f = 'ternary(gte(@actor.level,5),ternary(gte(@actor.level,10),30,20),ternary(gte(@actor.level,3),10,5))';
        expect(simplifyFoundryFormula(f, at(1))).toBe('5');
        expect(simplifyFoundryFormula(f, at(3))).toBe('10');
        expect(simplifyFoundryFormula(f, at(7))).toBe('20');
        expect(simplifyFoundryFormula(f, at(12))).toBe('30');
    });

    it('max(a, floor(...)): il floor si risolve prima del max (Thunder Clap)', () => {
        const f = '(max(3,floor(@actor.level/2)))d6';
        expect(simplifyFoundryFormula(f, at(4))).toBe('3d6');
        expect(simplifyFoundryFormula(f, at(10))).toBe('5d6');
        expect(simplifyFoundryFormula(f, at(11))).toBe('5d6'); // 11/2 = 5,5: arrotondato per difetto
    });

    it('max con un lato negativo o con aritmetica nell\'argomento (Spike Skin, Roar Mimicry)', () => {
        expect(simplifyFoundryFormula('max(1,-1)', at(1))).toBe('1');
        expect(simplifyFoundryFormula('(max(1,(floor((@actor.level - 2)/2))))d4', at(1))).toBe('1d4');
        // (le parentesi esterne le toglie poi cleanImpulseFormula)
        expect(simplifyFoundryFormula('(max(2,floor((@actor.level -8)/2)*2+2))', at(1))).toBe('(2)');
        expect(simplifyFoundryFormula('(max(2,floor((@actor.level -8)/2)*2+2))', at(20))).toBe('(14)');
        expect(simplifyFoundryFormula('(max(8,(floor(@actor.level/2)*2)-4))d6', at(1))).toBe('8d6');
        expect(simplifyFoundryFormula('(max(8,(floor(@actor.level/2)*2)-4))d6', at(20))).toBe('16d6');
        expect(simplifyFoundryFormula('min(5,@actor.level)', at(3))).toBe('3');
    });

    it('prodotto con un fattore tra parentesi: 2*(For) con For 14 vale 4 (Momentum Strike)', () => {
        expect(simplifyFoundryFormula('(2*(@actor.abilities.str.mod))', at(10))).toBe('4');
        expect(simplifyFoundryFormula('2d6+(2*(@actor.system.abilities.str.mod))', at(10))).toBe('2d6+4');
        expect(simplifyFoundryFormula('(5)d4', at(10))).toBe('5d4');
    });

    it('sottrazione di un negativo tra parentesi: niente "5--1" (SyntaxError)', () => {
        const withStr = (level: number, str: number): Character => ({ level, abilityScores: { str, dex: 14, con: 14, int: 14, wis: 14, cha: 14 } } as unknown as Character);
        // For 8 = modificatore -1: 5 - (-1) = 6
        expect(simplifyFoundryFormula('(@actor.level-(@actor.abilities.str.mod))d6', withStr(5, 8))).toBe('6d6');
        expect(simplifyFoundryFormula('(@actor.level+(@actor.abilities.str.mod))d6', withStr(5, 8))).toBe('4d6');
        expect(simplifyFoundryFormula('(max(1,3-(-2)))d6', withStr(5, 8))).toBe('5d6');
    });
});

describe('extractDamageFromDescription: parentesi quadre annidate', () => {
    it('@Damage[(1[splash])[cold]] si estrae come "1" e più tipi restano separati', () => {
        expect(extractDamageFromDescription('<p>@Damage[(1[splash])[cold]] splash</p>')).toEqual(['1']);
        expect(extractDamageFromDescription('@Damage[2d4[slashing],2d4[piercing]]')).toEqual(['2d4']);
        expect(extractDamageFromDescription('@Damage[(2d6+3)[fire]|options:area-damage] e @Damage[1d8[bludgeoning]]')).toEqual(['(2d6+3)', '1d8']);
        expect(extractDamageFromDescription('nessun danno')).toBeNull();
    });

    it('una "]" mancante non ingloba il resto della descrizione: due formule, mai HTML', () => {
        const found = extractDamageFromDescription('<p>@Damage[1d6[fire] testo @Damage[2d6[cold]] e altro</p>');
        expect(found).toEqual(['1d6', '2d6']);
        expect(extractDamageFromDescription('@Damage[1d6[fire <em>corsivo</em> @UUID[Compendium.x]{y}')).toBeNull(); // nessuna "]" prima del tag HTML
        expect(extractDamageFromDescription('@Damage[2d6[fire]]')).toEqual(['2d6']);
    });
});
