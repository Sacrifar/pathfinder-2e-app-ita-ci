import { describe, expect, it } from 'vitest';
import type { DiceRoll } from '../types/dice';
import { isDamageRoll } from '../components/common/DamageFormula';
import { naturalWithoutDegree } from '../utils/rollBanner';
import { rollDiceText } from '../utils/gmRollsLog';
import { localizedRollLabel } from '../utils/rollLabel';
import { SESSION_ROLL_DICE_FIELDS, SESSION_ROLL_FIELDS, sessionRollPayload } from './gmSessionLogic';

// D7: il payload di `rolls` porta solo i campi che i lettori usano (SESSION_ROLL_FIELDS); il resto resta sul dispositivo di chi tira.
const identity = { uid: 'u', rollerName: 'Anna', characterName: 'Seelah', perception: 5, visibility: 'public' as const };
const IDENTITY_KEYS = ['uid', 'rollerName', 'characterName', 'perception', 'visibility'];
const allowed = new Set<string>([...SESSION_ROLL_FIELDS, ...IDENTITY_KEYS]);
const base: DiceRoll = { id: 'r', formula: '1d20+9', label: 'Spada lunga', total: 20, modifier: 9, rolls: [{ count: 1, sides: 20, results: [11], total: 11 }], isCritSuccess: false, isCritFailure: false, timestamp: 1 };
const weaponData = { weaponId: 'w', weaponName: 'Spada', attackBonus: 9, ticks: ['a', 'b'], grades: [1, 2], bonuses: { x: 1 } } as never;
const published = (roll: Partial<DiceRoll>, id = identity) => sessionRollPayload({ ...base, ...roll } as DiceRoll, id);
const keysOk = (payload: object) => Object.keys(payload).filter(k => !allowed.has(k));

describe('sessionRollPayload (D7): solo i campi letti', () => {
    it('ottavo giro, conserva i due svuotamenti anche quando uno vale zero', () => {
        const seen = { initiativeClearedAt: 0, rollsClearedAt: 42 };
        expect(published({ ...seen })).toMatchObject(seen);
    });
    const heavy: Partial<DiceRoll> = {
        weaponData, spellData: { spellId: 's' } as never, impulseData: { x: 1 } as never, saveRoll: { dc: 1 } as never, degreeRoll: { a: 1 } as never,
        rollTwice: 'higher' as never, rollTwiceCancelled: true, halved: true, undoubledDice: 1, undoubledFlat: 2, critOnNatural: 19, manual: true, landed: true, element: 'fire',
    };
    it('nessun campo fuori dalla lista ammessa, nemmeno con un tiro carico di dati di scheda', () => {
        const payload = published({ ...heavy, formula: '1d20+9' });
        expect(keysOk(payload)).toEqual([]);
        for (const dropped of ['weaponData', 'spellData', 'impulseData', 'saveRoll', 'degreeRoll', 'rollTwice', 'halved', 'undoubledDice', 'undoubledFlat', 'critOnNatural', 'element', 'landed', 'manual']) expect(payload).not.toHaveProperty(dropped);
    });
    it('i gruppi di dadi portano solo i campi ammessi', () => {
        const payload = published({ rolls: [{ count: 2, sides: 20, results: [5], total: 5, discarded: [3], extra: 1 } as never] });
        expect(Object.keys(payload.rolls[0]).filter(k => !(SESSION_ROLL_DICE_FIELDS as readonly string[]).includes(k))).toEqual([]);
        expect(payload.rolls[0].discarded).toEqual([3]);
    });
    it('un tiro con i dati del tiro persistente e dell\'incantesimo non porta campi sconosciuti', () => {
        const payload = published({ formula: '5 persistent acid', total: 5, rolls: [], spellData: { a: 1 } as never, typedExtras: [{ damageType: 'spirit', value: 3 }] });
        expect(keysOk(payload)).toEqual([]);
    });
    // Casi mai coperti (2026-12-03), caso 3: i campi del mazzo dei critici restano sul dispositivo; un `undefined` dentro (arma a energia:
    // `deckAttack.hit` assente) non arriva mai a Firestore, che rifiuterebbe la scrittura intera
    it('campi del mazzo (deckAttack con hit undefined, deckAttacker vuoto, critOnNatural): fuori dal documento, nessun undefined', () => {
        const payload = published({ deckAttack: { hit: undefined, fumble: 'melee' }, deckAttacker: {}, critOnNatural: 19, outcomeDegree: undefined });
        for (const dropped of ['deckAttack', 'deckAttacker', 'critOnNatural', 'outcomeDegree']) expect(payload).not.toHaveProperty(dropped);
        const paths: string[] = [];
        const scan = (value: unknown, path: string) => {
            if (value === undefined) paths.push(path);
            else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) scan(inner, `${path}.${key}`);
        };
        scan(payload, 'roll');
        expect(paths).toEqual([]);
    });
    it('un campo nuovo di DiceRoll non arriva nel documento finché non entra nella lista', () => {
        const payload = published({ futureField: 'x' } as never);
        expect(payload).not.toHaveProperty('futureField');
    });
});

describe('SessionRoll (D7): il tipo dei documenti non ha i campi tolti', () => {
    it('leggere un campo non pubblicato è un errore di tsc', () => {
        const doc = published({});
        // @ts-expect-error weaponData non è nel documento
        void doc.weaponData;
        // @ts-expect-error saveRoll non è nel documento
        void doc.saveRoll;
        expect(doc.total).toBe(20);
    });
});

describe('sessionRollPayload (D7): il registro del GM legge come prima', () => {
    const asGm = (p: object) => p as DiceRoll & { damage?: boolean };
    it('Colpo (d20 con weaponData): non è danno, pillole del critico e label invariati', () => {
        const roll = { ...base, weaponData, isCritSuccess: true, rolls: [{ count: 1, sides: 20, results: [20], total: 20 }] } as DiceRoll;
        const payload = sessionRollPayload(roll, identity);
        expect(isDamageRoll(payload)).toBe(isDamageRoll(roll));
        expect(isDamageRoll(payload)).toBe(false);
        expect(naturalWithoutDegree(payload)).toBe(naturalWithoutDegree(roll));
        expect(naturalWithoutDegree(payload)).toBe(20);
        expect(rollDiceText(payload)).toBe(rollDiceText(roll));
        expect(localizedRollLabel(payload, k => k, 'it')).toBe('Spada lunga');
    });
    it('Colpo con grado noto: niente «naturale» senza grado', () => {
        const payload = published({ weaponData, isCritSuccess: true, outcomeDegree: 3, rolls: [{ count: 1, sides: 20, results: [20], total: 20 }] });
        expect(naturalWithoutDegree(payload)).toBeUndefined();
    });
    it('danno dell\'arma (weaponData senza d20): riconosciuto come danno', () => {
        const roll = { ...base, formula: '1d8+4', weaponData } as DiceRoll;
        expect(isDamageRoll(roll)).toBe(true);
        expect(isDamageRoll(published(roll))).toBe(true);
    });
    it('critico ×2 e ×3: dettaglio identico', () => {
        for (const factor of [undefined, 3] as const) {
            const roll = { ...base, formula: '2d10+7+1d10', total: factor ? 36 : 45, weaponData, doubled: true, ...(factor ? { damageFactor: factor } : {}), undoubledDice: 1, undoubledText: '+1d10', rolls: [{ count: 2, sides: 10, results: [2, 1], total: 3 }, { count: 1, sides: 10, results: [6], total: 6 }] } as DiceRoll;
            expect(rollDiceText(published(roll))).toBe(rollDiceText(roll));
            expect(isDamageRoll(published(roll))).toBe(true);
        }
    });
    it('persistente con tipo (tiro di danno testuale) e extra di altro tipo', () => {
        const roll = { ...base, formula: '7d6 vitality', total: 20, spellData: { s: 1 }, typedExtras: [{ damageType: 'spirit', value: 3 }], rolls: [{ count: 7, sides: 6, results: [3, 3, 3, 3, 3, 3, 2], total: 20 }] } as unknown as DiceRoll;
        const payload = published(roll);
        expect(rollDiceText(payload)).toBe(rollDiceText(roll));
        expect(rollDiceText(payload)).toContain('+ 3 spirit');
        expect(isDamageRoll(payload)).toBe(true);
    });
    it('incantesimo e bacchetta (spellData): danno sì, tiro per colpire no', () => {
        expect(isDamageRoll(published({ formula: '4d6', spellData: { id: 'fireball' } as never }))).toBe(true);
        expect(isDamageRoll(published({ formula: '1d20+7', spellData: { id: 'wand' } as never }))).toBe(false);
    });
    it('prova semplice (flat check, visibilità GM) e iniziativa: campi di lettura intatti', () => {
        const flat = published({ formula: '1d20', label: 'Prova semplice', total: 8, modifier: 0, degreeRoll: { a: 1 } as never }, { ...identity, visibility: 'gm' as never });
        expect(flat).toMatchObject({ formula: '1d20', total: 8, modifier: 0, visibility: 'gm', kind: 'roll' });
        expect(keysOk(flat)).toEqual([]);
        const init = published({ kind: 'initiative', initiativeSkill: 'stealth', labelParts: [{ s: 'x' }] as never, groupResult: { memberIds: ['a'], order: 1 } });
        expect(init).toMatchObject({ kind: 'initiative', initiativeSkill: 'stealth', groupResult: { memberIds: ['a'], order: 1 } });
    });
    it('tiro di un mostro: id, nome e Destrezza arrivano; il danno marcato resta marcato', () => {
        const payload = sessionRollPayload({ ...base, monsterId: 'g', monsterName: 'Goblin', monsterDex: 2, damage: true } as DiceRoll, identity);
        expect(payload).toMatchObject({ monsterId: 'g', monsterName: 'Goblin', monsterDex: 2, damage: true });
    });
    it('un documento vecchio (payload intero, con weaponData) si legge ancora', () => {
        const legacy = asGm({ ...base, formula: '1d8+4', weaponData, ...identity, kind: 'roll' });
        expect(isDamageRoll(legacy)).toBe(true);
        expect(rollDiceText(legacy)).toBe('1d8+4 [11]');
    });
});
