import { describe, expect, it } from 'vitest';
import {
    adjustedBudgets,
    creatureXp,
    creatureXpStatus,
    creaturesFromTable,
    deriveParty,
    encounterRating,
    encounterTotal,
    hazardXp,
    parseBoundedInteger,
    relativeLevelBand,
    validateBoundedInteger,
    visibleThreats,
} from './encounterBudget';

describe('creatureXp (GM Core, tabella «Creature XP and Role»)', () => {
    it('da il valore ufficiale per ogni differenza di livello da -4 a +4', () => {
        const partyLevel = 7;
        expect([-4, -3, -2, -1, 0, 1, 2, 3, 4].map(diff => creatureXp(partyLevel, partyLevel + diff)))
            .toEqual([10, 15, 20, 30, 40, 60, 80, 120, 160]);
    });
    it('(3, 3) → 40, (3, 4) → 60, (3, 7) → 160', () => {
        expect(creatureXp(3, 3)).toBe(40);
        expect(creatureXp(3, 4)).toBe(60);
        expect(creatureXp(3, 7)).toBe(160);
    });
    it('oltre +4 livelli non da 0 in silenzio: null e stato «troppo forte»', () => {
        expect(creatureXp(3, 8)).toBeNull();
        expect(creatureXpStatus(3, 8)).toBe('too-strong');
        expect(creatureXpStatus(3, 7)).toBe('ok');
    });
    it('oltre -4 livelli: null e stato «troppo debole» (non e\' un valore a 0 muto)', () => {
        expect(creatureXp(10, 5)).toBeNull();
        expect(creatureXpStatus(10, 5)).toBe('too-weak');
        expect(creatureXp(10, 6)).toBe(10);
    });
    it('un livello non intero o non numerico non lancia: null e stato «non valido»', () => {
        expect(creatureXp(3, 2.5)).toBeNull();
        expect(creatureXpStatus(3, 2.5)).toBe('invalid');
        expect(creatureXp(Number.NaN, 3)).toBeNull();
        expect(creatureXp(3, Number.POSITIVE_INFINITY)).toBeNull();
        expect(hazardXp(3, 2.5, true)).toBeNull();
    });
});

describe('hazardXp (tabella «Hazard XP»)', () => {
    it('pericolo semplice e complesso al livello del gruppo', () => {
        expect(hazardXp(5, 5, false)).toBe(8);
        expect(hazardXp(5, 5, true)).toBe(40);
    });
    it('estremi della tabella e fuori fascia', () => {
        expect(hazardXp(5, 1, false)).toBe(2);
        expect(hazardXp(5, 1, true)).toBe(10);
        expect(hazardXp(5, 9, false)).toBe(30);
        expect(hazardXp(5, 9, true)).toBe(150);
        expect(hazardXp(5, 10, true)).toBeNull();
        expect(hazardXp(5, 0, false)).toBeNull();
    });
});

describe('adjustedBudgets (aggiustamento per numero di PG)', () => {
    it('con 4 PG sono i valori del manuale', () => {
        expect(adjustedBudgets(4)).toEqual({ trivial: 40, low: 60, moderate: 80, severe: 120, extreme: 160 });
    });
    it('con 5 PG si somma l\'aggiustamento per PG di ogni fascia', () => {
        expect(adjustedBudgets(5)).toEqual({ trivial: 50, low: 80, moderate: 100, severe: 150, extreme: 200 });
    });
    it('con 3 PG si toglie', () => {
        expect(adjustedBudgets(3)).toEqual({ trivial: 30, low: 40, moderate: 60, severe: 90, extreme: 120 });
    });
    it('rifiuta numeri di PG non validi', () => {
        expect(() => adjustedBudgets(0)).toThrow(RangeError);
        expect(() => adjustedBudgets(2.5)).toThrow(RangeError);
        expect(() => adjustedBudgets(-1)).toThrow(RangeError);
    });
});

describe('encounterRating', () => {
    it('80 XP con 4 PG → moderato', () => {
        expect(encounterRating(80, 4)).toBe('moderate');
    });
    it('con 5 PG il budget si aggiusta: 80 XP diventa basso, non moderato', () => {
        expect(encounterRating(80, 5)).toBe('low');
        expect(encounterRating(100, 5)).toBe('moderate');
    });
    it('regola di Foundry: la fascia piu\' alta il cui budget e\' raggiunto', () => {
        expect(encounterRating(40, 4)).toBe('trivial');
        expect(encounterRating(59, 4)).toBe('trivial');
        expect(encounterRating(60, 4)).toBe('low');
        expect(encounterRating(61, 4)).toBe('low');
        expect(encounterRating(79, 4)).toBe('low');
        expect(encounterRating(80, 4)).toBe('moderate');
        expect(encounterRating(120, 4)).toBe('severe');
        expect(encounterRating(160, 4)).toBe('extreme');
    });
    it('oltre il budget estremo resta «estremo»', () => {
        expect(encounterRating(500, 4)).toBe('extreme');
    });
    it('XP negativi o non numerici sono rifiutati', () => {
        expect(() => encounterRating(-1, 4)).toThrow(RangeError);
        expect(() => encounterRating(Number.NaN, 4)).toThrow(RangeError);
    });
    it('0 XP e\' banale', () => {
        expect(encounterRating(0, 4)).toBe('trivial');
    });
});

describe('encounterTotal', () => {
    it('due creature di livello pari ai 4 PG: 80 XP, moderato', () => {
        const result = encounterTotal(3, 4, [{ level: 3 }, { level: 3 }]);
        expect(result.xp).toBe(80);
        expect(result.threat).toBe('moderate');
        expect(result.issues).toEqual([]);
    });
    it('una creatura di livello +5 non conta in silenzio: avviso «troppo forte»', () => {
        const result = encounterTotal(3, 4, [{ level: 3 }, { level: 8, name: 'Drago' }]);
        expect(result.xp).toBe(40);
        expect(result.issues).toEqual([{ kind: 'creature', index: 1, name: 'Drago', level: 8, status: 'too-strong' }]);
    });
    it('una creatura troppo debole e\' segnalata e vale 0', () => {
        const result = encounterTotal(10, 4, [{ level: 2 }]);
        expect(result.xp).toBe(0);
        expect(result.issues[0]).toMatchObject({ status: 'too-weak' });
    });
    it('conta anche i pericoli semplici e complessi', () => {
        const result = encounterTotal(3, 4, [{ level: 3 }], [{ level: 3, complex: false }, { level: 3, complex: true }]);
        expect(result.xp).toBe(40 + 8 + 40);
        expect(result.threat).toBe('moderate');
    });
    it('un pericolo complesso a +4 vale 150 XP e porta il gruppo a «Grave»', () => {
        const result = encounterTotal(3, 4, [], [{ level: 7, complex: true }]);
        expect(result.xp).toBe(150);
        expect(result.threat).toBe('severe');
    });
    it('un pericolo fuori fascia non si somma ed e\' segnalato', () => {
        const result = encounterTotal(3, 4, [], [{ level: 9, complex: true, name: 'Trappola' }]);
        expect(result.xp).toBe(0);
        expect(result.issues).toEqual([{ kind: 'hazard', index: 0, name: 'Trappola', level: 9, status: 'too-strong' }]);
    });
    it('un livello non intero (backup importato) non lancia: la voce non si conta ed e\' segnalata', () => {
        const result = encounterTotal(3, 4, [{ level: 3 }, { level: 2.5, name: 'Strano' }, { level: Number.NaN, name: 'Rotto' }]);
        expect(result.xp).toBe(40);
        expect(result.issues.map(issue => [issue.name, issue.status])).toEqual([['Strano', 'invalid'], ['Rotto', 'invalid']]);
        expect(Number.isFinite(result.xp)).toBe(true);
    });
});

describe('visibleThreats (fasce senza spazio con pochi PG)', () => {
    it('con 4 PG le cinque fasce', () => {
        expect(visibleThreats(4)).toEqual(['trivial', 'low', 'moderate', 'severe', 'extreme']);
    });
    it('con 1 PG «Basso» (budget 0, sotto «Banale» 10) non compare', () => {
        expect(adjustedBudgets(1).low).toBe(0);
        expect(visibleThreats(1)).toEqual(['trivial', 'moderate', 'severe', 'extreme']);
    });
    it('con 2 PG «Basso» uguaglia «Banale» (20) e si salta', () => {
        expect(visibleThreats(2)).toEqual(['trivial', 'moderate', 'severe', 'extreme']);
    });
    it('con 1 PG la fascia non e\' mai quella saltata', () => {
        for (const xp of [0, 5, 10, 15, 20, 30, 40, 100]) expect(encounterRating(xp, 1)).not.toBe('low');
        expect(encounterRating(20, 1)).toBe('moderate');
    });
});

describe('validateBoundedInteger', () => {
    it('distingue vuoto, valido e non valido', () => {
        expect(validateBoundedInteger('', 1, 20)).toEqual({ kind: 'empty' });
        expect(validateBoundedInteger('  ', 1, 20)).toEqual({ kind: 'empty' });
        expect(validateBoundedInteger('7', 1, 20)).toEqual({ kind: 'valid', value: 7 });
        expect(validateBoundedInteger('0', 1, 20)).toEqual({ kind: 'invalid' });
        expect(validateBoundedInteger('21', 1, 20)).toEqual({ kind: 'invalid' });
        expect(validateBoundedInteger('3.5', 1, 20)).toEqual({ kind: 'invalid' });
        expect(validateBoundedInteger('abc', 1, 20)).toEqual({ kind: 'invalid' });
    });
});

describe('parseBoundedInteger', () => {
    it('accetta solo interi nell\'intervallo', () => {
        expect(parseBoundedInteger('5', 1, 20)).toBe(5);
        expect(parseBoundedInteger('', 1, 20)).toBeUndefined();
        expect(parseBoundedInteger('0', 1, 20)).toBeUndefined();
        expect(parseBoundedInteger('21', 1, 20)).toBeUndefined();
        expect(parseBoundedInteger('2.5', 1, 20)).toBeUndefined();
        expect(parseBoundedInteger('abc', 1, 20)).toBeUndefined();
    });
});

describe('creaturesFromTable', () => {
    const levels: Record<string, number> = { goblin: 1, ogre: 3 };
    const levelOf = (id: string) => levels[id];
    it('usa il livello del bestiario e conta i combattenti senza livello', () => {
        const result = creaturesFromTable([
            { name: 'Goblin', isMonster: true, monsterId: 'goblin' },
            { name: 'Ogre', isMonster: true, monsterId: 'ogre' },
            { name: 'Banditi', isMonster: true },
            { name: 'Cancellato', isMonster: true, monsterId: 'sparito' },
            { name: 'Aria', isMonster: false },
        ], levelOf);
        expect(result.creatures).toEqual([{ level: 1, name: 'Goblin' }, { level: 3, name: 'Ogre' }]);
        expect(result.untracked).toBe(2);
    });
    it('una tabella vuota non ha creature ne\' senza livello', () => {
        expect(creaturesFromTable([], levelOf)).toEqual({ creatures: [], untracked: 0 });
    });
});

describe('deriveParty (livello e numero dei PG dai membri, con correzione a mano)', () => {
    it('livello medio arrotondato e numero dei PG', () => {
        expect(deriveParty([3, 3, 4, 3])).toEqual({ level: 3, size: 4 });
        expect(deriveParty([5, 6])).toEqual({ level: 6, size: 2 });
    });
    it('ignora i livelli mancanti (membri vecchi senza level) ma conta il PG', () => {
        expect(deriveParty([4, undefined, 4])).toEqual({ level: 4, size: 3 });
    });
    it('senza livelli noti il livello e\' null, non 0', () => {
        expect(deriveParty([undefined])).toEqual({ level: null, size: 1 });
        expect(deriveParty([])).toEqual({ level: null, size: 0 });
    });
    it('la correzione manuale vince sul valore derivato', () => {
        expect(deriveParty([3, 3, 3], { level: 5, size: 6 })).toEqual({ level: 5, size: 6 });
        expect(deriveParty([3, 3, 3], { level: 5 })).toEqual({ level: 5, size: 3 });
    });
    it('una correzione non valida e\' ignorata', () => {
        expect(deriveParty([3, 3], { level: 0, size: -2 })).toEqual({ level: 3, size: 2 });
        expect(deriveParty([3, 3], { level: 21 })).toEqual({ level: 3, size: 2 });
    });
});

describe('relativeLevelBand (colori dell\'archivio)', () => {
    it('fasce rispetto al livello del gruppo', () => {
        expect(relativeLevelBand(3, 3)).toBe('even');
        expect(relativeLevelBand(3, 2)).toBe('below');
        expect(relativeLevelBand(3, 1)).toBe('below');
        expect(relativeLevelBand(3, 4)).toBe('above');
        expect(relativeLevelBand(3, 7)).toBe('above');
        expect(relativeLevelBand(3, 8)).toBe('too-strong');
        expect(relativeLevelBand(10, 5)).toBe('too-weak');
        expect(relativeLevelBand(10, 6)).toBe('below');
        expect(relativeLevelBand(3, 2.5)).toBeNull();
    });
});
