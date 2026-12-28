import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { simplifyFoundryFormula } from './pf2e-math';
import { resolveItemRankInDice, spellDescriptionRolls } from './spellDescriptionDamage';

const at = (level: number): Character => ({ ...createEmptyCharacter(), level });
const rolls = (description: string, level = 5, rank?: number) => spellDescriptionRolls(description, at(level), { rank }).map(r => r.damage);

describe('B325: danno dalla descrizione dell\'incantesimo senza parentesi superflue', () => {
    it('«(10d4+7)» (Retreat Among the Rains) → 10d4+7', () => {
        expect(rolls('<p>@Damage[(10d4+7)[bludgeoning]]</p>')).toEqual(['10d4+7 bludgeoning']);
    });

    it('«(2)d6+4 fuoco»: parentesi attorno al numero di dadi tolte', () => {
        expect(rolls('<p>@Damage[(2)d6+4[fire]]</p>')).toEqual(['2d6+4 fire']);
    });

    it('"(2d6)+3" non perde le parentesi che non racchiudono tutta la formula; nessun danno → nessun tiro', () => {
        expect(rolls('<p>@Damage[(2d6)+3[fire]]</p>')).toEqual(['(2d6)+3 fire']);
        expect(rolls('<p>niente danni</p>')).toEqual([]);
    });
});

describe('tag diversi sono tiri diversi, mai sommati', () => {
    it('due tag separati → due tiri; legati da «damage and» → un tiro solo', () => {
        expect(rolls('<p>@Damage[(2d10+6)[fire]] damage, or @Damage[(3d6)[cold]]</p>')).toEqual(['2d10+6 fire', '3d6 cold']);
        expect(rolls('<p>@Damage[3d10[cold]] damage and @Damage[3d10[bludgeoning]] damage</p>')).toEqual(['3d10 cold + 3d10 bludgeoning']);
    });

    it('le parti di uno stesso tag si sommano, anche con lo stesso numero; i doppioni identici contano una volta', () => {
        expect(rolls('<p>@Damage[20[fire],20[acid]]</p>')).toEqual(['20 fire + 20 acid']);
        expect(rolls('<p>@Damage[6d10[mental]] oppure @Damage[6d10[mental]]</p>')).toEqual(['6d10 mental']);
    });

    it('cura e danno restano distinti', () => {
        expect(spellDescriptionRolls('<p>@Damage[5d4[void]] @Damage[5d4[vitality,healing]]</p>', at(9)))
            .toEqual([{ damage: '5d4 void' }, { damage: '5d4 vitality', healing: true }]);
    });

    it('i valori «Heightened (Nth)» sostituiscono quelli base solo dal rango N', () => {
        const text = '<p>@Damage[3d6[fire]] damage</p><p><strong>Heightened (9th)</strong> take @Damage[4d6[fire]] instead</p>';
        expect(rolls(text, 17, 7)).toEqual(['3d6 fire']);
        expect(rolls(text, 17, 9)).toEqual(['4d6 fire']);
    });
});

describe('B326: prodotti X*Y senza parentesi', () => {
    it('2*3 → 6 e @actor.level*2 → valore numerico, niente NaN', () => {
        expect(simplifyFoundryFormula('2*3', at(1))).toBe('6');
        expect(simplifyFoundryFormula('@actor.level*2', at(7))).toBe('14');
        expect(simplifyFoundryFormula('(@actor.level)d6+@actor.level*2', at(5))).toBe('5d6+10');
    });

    it('catena e divisione da sinistra; i dadi non sono moltiplicati né divisi', () => {
        expect(simplifyFoundryFormula('2*3*4', at(1))).toBe('24');
        expect(simplifyFoundryFormula('8/2*3', at(1))).toBe('12');
        expect(simplifyFoundryFormula('3d6+2*5', at(1))).toBe('3d6+10');
        expect(simplifyFoundryFormula('1d6*2', at(1))).toBe('1d6*2');
        expect(simplifyFoundryFormula('2*3d6', at(1))).toBe('2*3d6');
    });
});

describe('revisione #485 M1: floor/ceil davanti alla parentesi fanno parte del conteggio dei dadi', () => {
    const acidGrip = '<p>@Damage[floor(@item.level/2)d6[persistent,acid]]</p>';

    it('Acid Grip: rango 3 → 1d6, rango 9 → 4d6 (non «floor4.5d6» letto come 5d6)', () => {
        expect(resolveItemRankInDice(acidGrip, 3)).toContain('@Damage[1d6[persistent,acid]]');
        expect(resolveItemRankInDice(acidGrip, 9)).toContain('@Damage[4d6[persistent,acid]]');
        expect(rolls(acidGrip, 17, 9)).toEqual(['4d6 persistent acid']);
        expect(rolls(acidGrip, 5, 3)).toEqual(['1d6 persistent acid']);
    });

    it('ceil, funzioni annidate e parentesi esterne', () => {
        expect(resolveItemRankInDice('@Damage[ceil(@item.rank/2)d4[fire]]', 5)).toBe('@Damage[3d4[fire]]');
        expect(resolveItemRankInDice('@Damage[(ceil(@item.level/2)+1)d4[persistent,fire]]', 3)).toBe('@Damage[3d4[persistent,fire]]');
        // Unravel Existence e Sawtooth Terrain: sbagliati ai ranghi pari
        expect(resolveItemRankInDice('@Damage[floor((@item.rank -3)/2)d10[void]]', 10)).toBe('@Damage[3d10[void]]');
        expect(resolveItemRankInDice('@Damage[(floor((@item.level -1)/2)d6)[piercing]]', 4)).toBe('@Damage[(1d6)[piercing]]');
        // Worm's Repast e una formula già giusta prima
        expect(resolveItemRankInDice('@Damage[floor((@item.level/2)+1)d6[piercing]]', 5)).toBe('@Damage[3d6[piercing]]');
        expect(resolveItemRankInDice('@Damage[(4 + floor((@item.rank - 4)/2))d10[fire]]', 9)).toBe('@Damage[6d10[fire]]');
    });
});
