import { describe, expect, it, vi } from 'vitest';
import {
    combatantsOfMonster, conditionLabelPart, conditionRollNote, conditionSwitchScope, isConditionSwitchOn, monsterAttackAbility, monsterDamageAbility,
    monsterRollBonus, monsterSkillAbility, pickCombatant, readIgnoredConditionScopes, setConditionsIgnored, writeIgnoredConditionScopes,
    type ConditionRef, type IgnoredConditionScopes,
} from './monsterConditionRolls';

const frightened2 = { id: 'frightened', value: 2 };
const sickened1 = { id: 'sickened', value: 1 };

describe('monsterRollBonus (F6 L5)', () => {
    it('Spaventato 2 su un TS +8: +6 con l\'interruttore acceso, +8 spento', () => {
        expect(monsterRollBonus({ bonus: 8, kind: 'save' }, [frightened2], true)).toEqual({ bonus: 6, penalty: -2, applied: ['frightened'] });
        expect(monsterRollBonus({ bonus: 8, kind: 'save' }, [frightened2], false)).toEqual({ bonus: 8, penalty: 0, applied: [] });
    });

    it('penalità dello stesso tipo non si sommano: Spaventato 2 + Nauseato 1 = -2, e solo Spaventato è elencato', () => {
        expect(monsterRollBonus({ bonus: 8, kind: 'save' }, [frightened2, sickened1], true)).toEqual({ bonus: 6, penalty: -2, applied: ['frightened'] });
        // l'ordine in lista non conta
        expect(monsterRollBonus({ bonus: 8, kind: 'save' }, [sickened1, frightened2], true).applied).toEqual(['frightened']);
    });

    it('nessuna condizione o condizione senza effetto sul tiro: bonus stampato, nulla di applicato', () => {
        expect(monsterRollBonus({ bonus: 8, kind: 'save' }, [], true)).toEqual({ bonus: 8, penalty: 0, applied: [] });
        expect(monsterRollBonus({ bonus: 8, kind: 'save' }, undefined, true)).toEqual({ bonus: 8, penalty: 0, applied: [] });
        // Goffo colpisce Destrezza: non la Volontà né la Tempra
        expect(monsterRollBonus({ bonus: 8, kind: 'will' }, [{ id: 'clumsy', value: 2 }], true).applied).toEqual([]);
        expect(monsterRollBonus({ bonus: 8, kind: 'fortitude' }, [{ id: 'clumsy', value: 2 }], true).bonus).toBe(8);
    });

    it('Goffo (Destrezza): colpisce Riflessi, CA, attacchi a distanza e abilità di Destrezza, non gli attacchi in mischia', () => {
        const clumsy2 = [{ id: 'clumsy', value: 2 }];
        expect(monsterRollBonus({ bonus: 10, kind: 'reflex' }, clumsy2, true)).toEqual({ bonus: 8, penalty: -2, applied: ['clumsy'] });
        expect(monsterRollBonus({ bonus: 20, kind: 'ac' }, clumsy2, true).bonus).toBe(18);
        expect(monsterRollBonus({ bonus: 12, kind: 'attack', ability: 'dex' }, clumsy2, true).bonus).toBe(10);
        expect(monsterRollBonus({ bonus: 12, kind: 'attack', ability: 'str' }, clumsy2, true).bonus).toBe(12);
        expect(monsterRollBonus({ bonus: 9, kind: 'skill', ability: 'dex' }, clumsy2, true).bonus).toBe(7);
        expect(monsterRollBonus({ bonus: 9, kind: 'skill', ability: 'str' }, clumsy2, true).bonus).toBe(9);
    });

    it('Indebolito (Forza): colpisce gli attacchi in mischia e le abilità di Forza', () => {
        const enfeebled1 = [{ id: 'enfeebled', value: 1 }];
        expect(monsterRollBonus({ bonus: 15, kind: 'attack', ability: 'str' }, enfeebled1, true)).toEqual({ bonus: 14, penalty: -1, applied: ['enfeebled'] });
        expect(monsterRollBonus({ bonus: 15, kind: 'attack', ability: 'dex' }, enfeebled1, true).bonus).toBe(15);
    });

    it('Spaventato colpisce Percezione, abilità e attacchi (tutte le prove)', () => {
        expect(monsterRollBonus({ bonus: 14, kind: 'perception' }, [frightened2], true).bonus).toBe(12);
        expect(monsterRollBonus({ bonus: 11, kind: 'skill' }, [frightened2], true).bonus).toBe(9);
        expect(monsterRollBonus({ bonus: 11, kind: 'attack' }, [frightened2], true).bonus).toBe(9);
    });

    it('Sbigottito colpisce la Percezione (Saggezza) ma non un TS di Tempra', () => {
        const stupefied = [{ id: 'stupefied', value: 2 }];
        expect(monsterRollBonus({ bonus: 14, kind: 'perception' }, stupefied, true).bonus).toBe(12);
        expect(monsterRollBonus({ bonus: 14, kind: 'fortitude' }, stupefied, true).bonus).toBe(14);
        expect(monsterRollBonus({ bonus: 14, kind: 'will' }, stupefied, true).bonus).toBe(12);
    });

    it('condizioni di tipo diverso si sommano: Spaventato 2 + Prono su un attacco (stato -2, circostanza -2)', () => {
        const result = monsterRollBonus({ bonus: 12, kind: 'attack', ability: 'str' }, [frightened2, { id: 'prone' }], true);
        expect(result.bonus).toBe(8);
        expect(result.applied.sort()).toEqual(['frightened', 'prone']);
    });

    it('i dati in ingresso non sono modificati e id sconosciuti sono ignorati', () => {
        const list = [frightened2, { id: 'non-esiste', value: 3 }];
        const copy = JSON.parse(JSON.stringify(list));
        expect(monsterRollBonus({ bonus: 8, kind: 'save' }, list, true).bonus).toBe(6);
        expect(list).toEqual(copy);
    });
});

describe('abilità chiave', () => {
    it('abilità di una creatura e attacchi', () => {
        expect(monsterSkillAbility('Acrobatics')).toBe('dex');
        expect(monsterSkillAbility('Athletics')).toBe('str');
        expect(monsterSkillAbility('Arcana Lore')).toBe('int');
        expect(monsterSkillAbility('Stealth')).toBe('dex');
        expect(monsterSkillAbility('Boh')).toBeUndefined();
        expect(monsterAttackAbility('agile, reach-10')).toBe('str');
        expect(monsterAttackAbility('ranged, range-increment-60')).toBe('dex');
        expect(monsterAttackAbility(undefined)).toBe('str');
    });
});

describe('voce di registro', () => {
    it('dice perché il bonus non è quello stampato, in entrambe le lingue', () => {
        const result = monsterRollBonus({ bonus: 8, kind: 'save' }, [frightened2], true);
        expect(conditionLabelPart(frightened2)).toEqual({ en: 'Frightened 2', it: expect.stringMatching(/2$/) });
        expect(conditionRollNote(result, [frightened2])).toEqual([{ s: ' (' }, { en: 'Frightened 2', it: expect.any(String) }, { s: ': -2)' }]);
    });

    it('niente nota se non è stato applicato nulla', () => {
        expect(conditionRollNote(monsterRollBonus({ bonus: 8, kind: 'save' }, [frightened2], false), [frightened2])).toEqual([]);
    });
});

describe('legame statblock → riga', () => {
    const rows = [
        { id: 'r1', monsterId: 'goblin', conditions: [{ id: 'frightened', value: 2 }] },
        { id: 'r2', monsterId: 'ogre' },
        { id: 'r3', monsterId: 'goblin' },
    ];

    it('le righe del mostro, nell\'ordine della tabella; nessuna riga per un mostro non in tabella o id vuoto', () => {
        expect(combatantsOfMonster(rows, 'goblin').map(r => r.id)).toEqual(['r1', 'r3']);
        expect(combatantsOfMonster(rows, 'drago')).toEqual([]);
        expect(combatantsOfMonster(rows, '')).toEqual([]);
        // combattente rapido scelto dalla tabella: l'id della riga fa da id del mostro
        expect(combatantsOfMonster(rows, 'r2').map(r => r.id)).toEqual(['r2']);
    });

    it('la riga scelta se esiste, altrimenti l\'ultima aggiunta; una scelta di un altro mostro è ignorata', () => {
        expect(pickCombatant(rows, 'goblin', 'r1')?.id).toBe('r1');
        expect(pickCombatant(rows, 'goblin')?.id).toBe('r3');
        expect(pickCombatant(rows, 'goblin', 'r2')?.id).toBe('r3');
        expect(pickCombatant(rows, 'drago')).toBeUndefined();
    });
});

describe('Indebolito sul danno, incantesimi, nomi italiani, interruttore (L5, giro di correzioni)', () => {
    const enfeebled2 = [{ id: 'enfeebled', value: 2 }];

    it('Indebolito 2: danno −2 per i Colpi in mischia e da lancio (Forza), non per quelli a distanza', () => {
        expect(monsterRollBonus({ bonus: 0, kind: 'damage', ability: monsterDamageAbility('reach-10') }, enfeebled2, true))
            .toEqual({ bonus: -2, penalty: -2, applied: ['enfeebled'] });
        expect(monsterDamageAbility('thrown-20, agile')).toBe('str');
        expect(monsterDamageAbility('ranged, range-increment-60')).toBe('dex');
        expect(monsterRollBonus({ bonus: 0, kind: 'damage', ability: monsterDamageAbility('range-increment-60, ranged') }, enfeebled2, true).penalty).toBe(0);
        // spento: nessuna penalità
        expect(monsterRollBonus({ bonus: 0, kind: 'damage', ability: 'str' }, enfeebled2, false).penalty).toBe(0);
    });

    it('Spaventato non abbassa il danno (il danno non è una prova)', () => {
        expect(monsterRollBonus({ bonus: 0, kind: 'damage', ability: 'str' }, [frightened2], true).penalty).toBe(0);
    });

    it('CD e attacco degli incantesimi: Spaventato 2 e Stupidito 3 (stato: vale il peggiore)', () => {
        expect(monsterRollBonus({ bonus: 25, kind: 'spellDc' }, [frightened2], true)).toEqual({ bonus: 23, penalty: -2, applied: ['frightened'] });
        expect(monsterRollBonus({ bonus: 15, kind: 'spellAttack' }, [frightened2, { id: 'stupefied', value: 3 }], true)).toEqual({ bonus: 12, penalty: -3, applied: ['stupefied'] });
        expect(monsterRollBonus({ bonus: 25, kind: 'spellDc' }, [frightened2], false).bonus).toBe(25);
        // Goffo non tocca gli incantesimi
        expect(monsterRollBonus({ bonus: 25, kind: 'spellDc' }, [{ id: 'clumsy', value: 2 }], true).bonus).toBe(25);
    });

    it('abilità con nome italiano (dai dati delle abilità): «Acrobazia» + Goffo 2 → −2', () => {
        expect(monsterSkillAbility('Acrobazia')).toBe('dex');
        expect(monsterSkillAbility('Furtività')).toBe('dex');
        expect(monsterSkillAbility('Furtivita')).toBe('dex');
        expect(monsterSkillAbility('Atletica')).toBe('str');
        expect(monsterSkillAbility('Intimidazione')).toBe('cha');
        expect(monsterSkillAbility('Sapienza Arcana')).toBe('int');
        const ability = monsterSkillAbility('Acrobazia');
        expect(monsterRollBonus({ bonus: 9, kind: 'skill', ability }, [{ id: 'clumsy', value: 2 }], true).bonus).toBe(7);
        expect(monsterRollBonus({ bonus: 10, kind: 'skill', ability: monsterSkillAbility('Atletica') }, [{ id: 'clumsy', value: 2 }], true).bonus).toBe(10);
    });

    it('le condizioni del combattente valgono subito; «ignora» è per combattente e non si perde cambiando riga', () => {
        const frightened2: ConditionRef[] = [{ id: 'frightened', value: 2 }];
        const frightened1: ConditionRef[] = [{ id: 'frightened', value: 1 }];
        const penalty = (ignored: IgnoredConditionScopes, monsterId: string, combatantId: string | undefined, conditions: ConditionRef[]) =>
            monsterRollBonus({ bonus: 14, kind: 'perception' }, conditions, isConditionSwitchOn(ignored, monsterId, combatantId)).penalty;
        let ignored: IgnoredConditionScopes = {};
        // nessuna scelta: applicate (Spaventato 2 → -2)
        expect(penalty(ignored, 'goblin', 'riga-1', frightened2)).toBe(-2);
        // «ignora» sul primo combattente → 0
        ignored = setConditionsIgnored(ignored, 'goblin', 'riga-1', true);
        expect(penalty(ignored, 'goblin', 'riga-1', frightened2)).toBe(0);
        // un altro combattente con Spaventato 1 → applicate (-1)
        expect(penalty(ignored, 'goblin', 'riga-2', frightened1)).toBe(-1);
        expect(penalty(ignored, 'ogre', 'riga-1', frightened1)).toBe(-1);
        // ritorno al primo → ancora ignorate
        expect(penalty(ignored, 'goblin', 'riga-1', frightened2)).toBe(0);
        // rimessa la spunta → di nuovo applicate; l'oggetto di partenza non è stato modificato
        const back = setConditionsIgnored(ignored, 'goblin', 'riga-1', false);
        expect(penalty(back, 'goblin', 'riga-1', frightened2)).toBe(-2);
        expect(isConditionSwitchOn(ignored, 'goblin', 'riga-1')).toBe(false);
        // statblock senza combattente: nessuna condizione, nessuna penalità
        expect(penalty({}, 'goblin', undefined, [])).toBe(0);
        expect(conditionSwitchScope('goblin', undefined)).toBe('goblin|');
    });

    it('la scelta «ignora» resta nella sessione del browser (sessionStorage) e un contenuto illeggibile vale come nessuna scelta', () => {
        const store = new Map<string, string>();
        vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } });
        try {
            expect(readIgnoredConditionScopes()).toEqual({});
            writeIgnoredConditionScopes(setConditionsIgnored({}, 'goblin', 'riga-1', true));
            expect(isConditionSwitchOn(readIgnoredConditionScopes(), 'goblin', 'riga-1')).toBe(false);
            expect(isConditionSwitchOn(readIgnoredConditionScopes(), 'goblin', 'riga-2')).toBe(true);
            store.set('pf2e-gm-ignored-conditions', '{non json');
            expect(readIgnoredConditionScopes()).toEqual({});
            store.set('pf2e-gm-ignored-conditions', '["x"]');
            expect(readIgnoredConditionScopes()).toEqual({});
        } finally { vi.unstubAllGlobals(); }
    });
});
