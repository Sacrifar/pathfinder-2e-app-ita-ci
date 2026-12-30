/**
 * Casi mai coperti (2026-12-03), caso 1: la regola del livello del mazzo dei critici lato GM («The GM draws for a monster… only if the creature's
 * level is equal to or greater than the target's level», carta «The Rules»; deckCardForRoll in criticalDeck.ts).
 * - Élite e Debole: il livello della creatura è quello aggiustato (Monster Core, «Increase the creature's level by 1; if the creature is level –1
 *   or 0, instead increase its level by 2»), e con lui la CD difficile delle carte.
 * - PG disconnesso: resta al tavolo e conta; chi ha lasciato la sessione no.
 */
import { describe, expect, it } from 'vitest';
import { createGMMonster } from '../data/gmMonsters';
import { applyAdjustment } from './monsterAdjustments';
import { creatureDeckAttacker } from './creatureDeckAttacker';
import { deckCardForRoll } from './criticalDeck';
import { tablePcLevels } from './gmCriticalDeck';

type Roll = Parameters<typeof deckCardForRoll>[0];
const natural20 = (deckAttacker: Roll['deckAttacker']): Roll => ({ isCritSuccess: true, isCritFailure: false, rolls: [{ sides: 20, count: 1, results: [20] }], deckAttacker });

const adjusted = (level: number, kind: 'elite' | 'weak') => {
    const result = applyAdjustment({ ...createGMMonster(), name: 'Goblin Warrior', level }, kind);
    if (!result.ok) throw new Error('aggiustamento rifiutato');
    return result.monster;
};

describe('mazzo del GM: mostro Élite e Debole', () => {
    it('Élite: il livello sale di 1 (di 2 dal −1 e dallo 0) e la carta segue il livello aggiustato', () => {
        expect(adjusted(4, 'elite').level).toBe(5);
        expect(adjusted(0, 'elite').level).toBe(2);
        // un mostro di 4° Élite (5°) contro PG di 5°: la carta si propone; lo stesso mostro normale no
        expect(deckCardForRoll(natural20(creatureDeckAttacker(adjusted(4, 'elite').level)), { pcLevels: [5, 5] })).toBe('hit');
        expect(deckCardForRoll(natural20(creatureDeckAttacker(4)), { pcLevels: [5, 5] })).toBeUndefined();
    });

    it('Debole: il livello scende di 1 (dal 1° al −1) e la carta segue il livello aggiustato', () => {
        expect(adjusted(6, 'weak').level).toBe(5);
        expect(adjusted(1, 'weak').level).toBe(-1);
        expect(deckCardForRoll(natural20(creatureDeckAttacker(adjusted(6, 'weak').level)), { pcLevels: [6] })).toBeUndefined();
        expect(deckCardForRoll(natural20(creatureDeckAttacker(6)), { pcLevels: [6] })).toBe('hit');
    });

    it('la CD difficile delle carte è quella del livello aggiustato (GM Core, CD per livello + 2): Élite 4° → 5° → 22, Debole 6° → 5° → 22', () => {
        expect(creatureDeckAttacker(adjusted(4, 'elite').level)).toEqual({ level: 5, dc: 22 });
        expect(creatureDeckAttacker(adjusted(6, 'weak').level)).toEqual({ level: 5, dc: 22 });
        expect(creatureDeckAttacker(adjusted(1, 'weak').level)).toEqual({ level: -1, dc: 16 });
    });
});

describe('mazzo del GM: chi conta tra i PG del tavolo', () => {
    it('un PG disconnesso resta al tavolo e conta; chi ha lasciato la sessione no', () => {
        const members = [
            { uid: 'a', level: 5, connected: true },
            { uid: 'b', level: 7, connected: false },
            { uid: 'c', level: 9, connected: false, left: true },
        ];
        expect(tablePcLevels(members)).toEqual([5, 7]);
        // il mostro di 6° non supera il PG disconnesso di 7°: solo pesca a mano
        expect(deckCardForRoll(natural20({ level: 6 }), { pcLevels: tablePcLevels(members) })).toBeUndefined();
    });

    it('un membro senza livello (versione vecchia) o con un livello non numerico: livello ignoto, la carta del mostro si pesca a mano', () => {
        expect(tablePcLevels([{ level: 3 }, {}, { level: Number.NaN }, { level: '4' }])).toEqual([3, undefined, undefined, undefined]);
        expect(deckCardForRoll(natural20({ level: 10 }), { pcLevels: tablePcLevels([{ level: 3 }, {}]) })).toBeUndefined();
    });
});
