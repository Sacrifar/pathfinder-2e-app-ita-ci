import { describe, expect, it } from 'vitest';
import type { DiceRoll } from '../types/dice';
import { en } from '../i18n/en';
import { it as itStrings } from '../i18n/it';
import { sessionRollPayload } from '../services/gmSessionLogic';
import { criticalDamage, doubleRollTotal } from '../services/gmSessionMonsterRolls';
import { localizedRollLabel } from './rollLabel';
import { localizeSpellDamage } from './spellText';
import {
    ROLLS_OPEN_KEY,
    ROLLS_PAGE_SIZE,
    clampRollsLimit,
    nextRollsLimit,
    nextRollsStep,
    readRollsOpen,
    rollDiceText,
    rollsWindow,
    rollMoment,
    sortRollsByTime,
    writeRollsOpen,
} from './gmRollsLog';

describe('tiro condiviso del danno persistente «solo su colpo critico»', () => {
    const parts = [{ k: 'spell.persistentDamage' }, { s: ' (' }, { k: 'spell.persistentOnCriticalHit' }, { s: ')' }, { s: ': ' }, { en: 'Acid Splash', it: 'Spruzzo Acido' }];
    it('etichetta in italiano e in inglese', () => {
        expect(localizedRollLabel({ label: 'x', labelParts: parts }, k => itStrings[k] ?? k, 'it')).toBe('Danno persistente (solo su colpo critico): Spruzzo Acido');
        expect(localizedRollLabel({ label: 'x', labelParts: parts }, k => en[k] ?? k, 'en')).toBe('Persistent damage (only on a critical hit): Acid Splash');
    });
    it('tipo del danno localizzato nella riga del GM: «5 persistent acid» → «5 acido persistente»', () => {
        expect(localizeSpellDamage(rollDiceText({ formula: '5 persistent acid' }), 'it')).toBe('5 acido persistente');
        expect(localizeSpellDamage(rollDiceText({ formula: '5 persistent acid' }), 'en')).toBe('5 persistent acid');
    });
});

const memoryStorage = (initial: Record<string, string> = {}) => {
    const data = { ...initial };
    return { data, getItem: (key: string) => data[key] ?? null, setItem: (key: string, value: string) => { data[key] = value; } };
};
const throwingStorage = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
};
const rolls = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `r${i}` }));

describe('rollsWindow', () => {
    it('50 tiri: se ne mostrano 30, dal piu\' recente, e 20 restano nascosti', () => {
        const { shown, hidden } = rollsWindow(rolls(50));
        expect(shown).toHaveLength(ROLLS_PAGE_SIZE);
        expect(shown[0].id).toBe('r49');
        expect(shown[shown.length - 1].id).toBe('r20');
        expect(hidden).toBe(20);
    });
    it('pochi tiri: tutti, nessun «Mostra altri»', () => {
        const { shown, hidden } = rollsWindow(rolls(3));
        expect(shown.map(r => r.id)).toEqual(['r2', 'r1', 'r0']);
        expect(hidden).toBe(0);
    });
    it('nessun tiro: vuoto', () => {
        expect(rollsWindow([])).toEqual({ shown: [], hidden: 0 });
    });
    it('non modifica l\'elenco ricevuto', () => {
        const input = rolls(5);
        rollsWindow(input, 2);
        expect(input.map(r => r.id)).toEqual(['r0', 'r1', 'r2', 'r3', 'r4']);
    });
    it('un nuovo tiro compare sempre per primo, anche con la finestra piena', () => {
        const before = rollsWindow(rolls(60), 30).shown[0].id;
        const after = rollsWindow(rolls(61), 30).shown[0].id;
        expect(before).toBe('r59');
        expect(after).toBe('r60');
    });
    it('limite sporco (NaN, negativo, decimale, enorme) riportato a un intero valido', () => {
        expect(clampRollsLimit(Number.NaN, 50)).toBe(ROLLS_PAGE_SIZE);
        expect(clampRollsLimit(-4, 50)).toBe(1);
        expect(clampRollsLimit(7.9, 50)).toBe(7);
        expect(clampRollsLimit(999, 50)).toBe(50);
        expect(rollsWindow(rolls(5), 0).shown).toHaveLength(1);
    });
});

describe('sortRollsByTime', () => {
    it('tiri pubblici e segreti arrivano da due flussi: i piu\' recenti vanno in fondo, qualunque sia il flusso', () => {
        const merged = [{ id: 'p1', timestamp: 10 }, { id: 'p2', timestamp: 30 }, { id: 's1', timestamp: 20 }, { id: 's2', timestamp: 40 }];
        expect(sortRollsByTime(merged).map(r => r.id)).toEqual(['p1', 's1', 'p2', 's2']);
        expect(rollsWindow(sortRollsByTime(merged), 2).shown.map(r => r.id)).toEqual(['s2', 'p2']);
    });
    it('stabile a parita\' e senza timestamp; non modifica l\'elenco ricevuto', () => {
        const input = [{ id: 'a', timestamp: 5 }, { id: 'b' }, { id: 'c', timestamp: 5 }];
        expect(sortRollsByTime(input).map(r => r.id)).toEqual(['b', 'a', 'c']);
        expect(input.map(r => r.id)).toEqual(['a', 'b', 'c']);
    });
    it('due tiri con createdAt in ordine opposto al timestamp: vince createdAt (orologio del dispositivo sfasato)', () => {
        // «avanti» ha l'orologio avanti di un'ora (timestamp alto) ma e' arrivato per primo al server
        const input = [
            { id: 'avanti', timestamp: 9_000_000, createdAt: { toMillis: () => 1_000 } },
            { id: 'normale', timestamp: 2_000, createdAt: { toMillis: () => 2_000 } },
        ];
        expect(sortRollsByTime(input).map(r => r.id)).toEqual(['avanti', 'normale']);
        expect(rollsWindow(sortRollsByTime(input), 1).shown.map(r => r.id)).toEqual(['normale']);
    });
    it('createdAt in forma di secondi/nanosecondi o numero; assente o null: ripiego sul timestamp', () => {
        expect(rollMoment({ createdAt: { seconds: 3, nanoseconds: 500_000_000 } })).toBe(3500);
        expect(rollMoment({ createdAt: 77, timestamp: 5 })).toBe(77);
        expect(rollMoment({ createdAt: null, timestamp: 5 })).toBe(5);
        expect(rollMoment({ timestamp: 5 })).toBe(5);
        expect(rollMoment({})).toBe(0);
        // scrittura locale non ancora confermata (createdAt null) accanto a tiri confermati: finisce in fondo se il suo timestamp e' recente
        const mixed = [{ id: 'locale', createdAt: null, timestamp: 5_000 }, { id: 'vecchio', createdAt: { toMillis: () => 1_000 } }];
        expect(sortRollsByTime(mixed).map(r => r.id)).toEqual(['vecchio', 'locale']);
    });
});

describe('«Mostra altri»', () => {
    it('ogni clic aggiunge una pagina, fino al totale', () => {
        expect(nextRollsLimit(30, 100)).toBe(60);
        expect(nextRollsLimit(90, 100)).toBe(100);
        expect(nextRollsLimit(100, 100)).toBe(100);
    });
    it('il pulsante dichiara quanti tiri aggiunge', () => {
        expect(nextRollsStep(75)).toBe(ROLLS_PAGE_SIZE);
        expect(nextRollsStep(12)).toBe(12);
        expect(nextRollsStep(0)).toBe(0);
    });
});

describe('rollDiceText', () => {
    it('formula e dadi usciti, anche con molti dadi', () => {
        const roll = { formula: '6d6+4d8+12', rolls: [{ results: [1, 2, 3, 4, 5, 6] }, { results: [8, 7, 6, 5] }] };
        expect(rollDiceText(roll)).toBe('6d6+4d8+12 [1, 2, 3, 4, 5, 6, 8, 7, 6, 5]');
    });
    it('«tira due volte»: la formula è 2d20 e il testo mostra entrambi i dadi usciti (il tenuto, poi lo scartato)', () => {
        expect(rollDiceText({ formula: '2d20+5', rolls: [{ results: [17], discarded: [7] }] })).toBe('2d20+5 [17, 7]');
    });
    it('senza dadi (tiro fisico o dati mancanti): solo la formula, mai un errore', () => {
        expect(rollDiceText({ formula: '1d20+5', rolls: [] })).toBe('1d20+5');
        expect(rollDiceText({ formula: '1d20+5' })).toBe('1d20+5');
        expect(rollDiceText({ formula: '1d20', rolls: [{}] })).toBe('1d20');
    });
    it('critico ×2 con dado letale: il dettaglio del giocatore «(2d10+7) ×2 + 1d10 = 45», poi i dadi', () => {
        const roll = { formula: '2d10+7+1d10', total: 45, doubled: true, undoubledText: '+1d10', rolls: [{ results: [8, 4] }, { results: [7] }] };
        expect(rollDiceText(roll)).toBe('(2d10+7) ×2 + 1d10 = 45 [8, 4, 7]');
    });
    it('«triplo» ×3: lo stesso dettaglio con il fattore 3', () => {
        const roll = { formula: '2d10+7+1d10', total: 36, doubled: true, damageFactor: 3, undoubledText: '+1d10', rolls: [{ results: [2, 1] }, { results: [6] }] };
        expect(rollDiceText(roll)).toBe('(2d10+7) ×3 + 1d10 = 36 [2, 1, 6]');
    });
    it('percorso reale ×3: sessionRollPayload (JSON, come Firestore) e poi rollDiceText', () => {
        const published = sessionRollPayload({
            id: 'r3', formula: '2d10+7+1d10', label: 'x', total: 36, modifier: 7, doubled: true, damageFactor: 3, undoubledDice: 1, undoubledText: '+1d10',
            rolls: [{ count: 2, sides: 10, results: [2, 1], total: 3 }, { count: 1, sides: 10, results: [6], total: 6 }], isCritSuccess: false, isCritFailure: false, timestamp: 1,
        } as DiceRoll, { uid: 'u', rollerName: 'r', characterName: 'c', perception: 0, visibility: 'public' });
        expect(rollDiceText(published)).toBe('(2d10+7) ×3 + 1d10 = 36 [2, 1, 6]');
    });
    it('critico di un mostro letale: l\'extra del dado letale arriva fino al dettaglio («(1d8+4) ×2 + 1d10», non «(1d8+4+1d10) ×2»)', () => {
        const crit = criticalDamage('1d8+4', 'deadly-d10');
        const base: DiceRoll = {
            id: 'm1', formula: crit.formula, label: 'x', total: 18, modifier: 4,
            rolls: [{ count: 1, sides: 8, results: [5], total: 5 }, { count: 1, sides: 10, results: [9], total: 9 }], isCritSuccess: false, isCritFailure: false, timestamp: 1,
        };
        const doubled = doubleRollTotal(base, 1, 2, `+${crit.extra}`);
        expect(doubled.total).toBe((5 + 4) * 2 + 9);
        expect(rollDiceText(doubled)).toBe('(1d8+4) ×2 + 1d10 = 27 [5, 9]');
        expect(rollDiceText(doubleRollTotal(base, 1, 3, `+${crit.extra}`))).toBe('(1d8+4) ×3 + 1d10 = 36 [5, 9]');
    });
    it('critico senza coda non moltiplicata (mostro 1d4-3): «(1d4-3) ×2 = 2»; un tiro non moltiplicato resta com\'è', () => {
        expect(rollDiceText({ formula: '1d4-3', total: 2, doubled: true, rolls: [{ results: [2] }] })).toBe('(1d4-3) ×2 = 2 [2]');
        expect(rollDiceText({ formula: '2d10+7+1d10', total: 20, rolls: [{ results: [1, 2, 3] }] })).toBe('2d10+7+1d10 [1, 2, 3]');
    });
});

describe('registro aperto o chiuso', () => {
    it('aperto di base e con valori sconosciuti', () => {
        expect(readRollsOpen(memoryStorage())).toBe(true);
        expect(readRollsOpen(memoryStorage({ [ROLLS_OPEN_KEY]: 'boh' }))).toBe(true);
        expect(readRollsOpen(null)).toBe(true);
    });
    it('si ricorda la scelta di chiuderlo e di riaprirlo', () => {
        const storage = memoryStorage();
        writeRollsOpen(false, storage);
        expect(storage.data[ROLLS_OPEN_KEY]).toBe('0');
        expect(readRollsOpen(storage)).toBe(false);
        writeRollsOpen(true, storage);
        expect(readRollsOpen(storage)).toBe(true);
    });
    it('memoria bloccata: nessun errore, registro aperto', () => {
        expect(() => writeRollsOpen(false, throwingStorage)).not.toThrow();
        expect(readRollsOpen(throwingStorage)).toBe(true);
    });
});
