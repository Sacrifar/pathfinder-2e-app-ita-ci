/**
 * Mazzo dei critici, decisione utente 2026-12-02: la carta si propone (pulsante evidenziato) solo sul dado naturale tenuto.
 * - Colpo critico: 20 naturale, o 19 naturale quando il tiro ha la soglia del critico a 19 (runa Affilata, Brio Acuto, Critico Selvaggio…).
 * - Fallimento critico: 1 naturale.
 * Il grado di successo resta quello delle regole: con la CA digitata deve anche essere un critico / fallimento critico (un 20 che è solo un
 * successo non propone la carta), e un critico ottenuto superando la CA di 10 senza il dado naturale non la propone.
 * Con «tira due volte» conta il dado tenuto (`results`), mai quello scartato (`discarded`).
 */
import { describe, expect, it } from 'vitest';
import type { DiceRoll } from '../types/dice';
import { deckCardForRoll } from './criticalDeck';
import { parseDiceFormula, recomputeRollFrom3DResults } from './rollFrom3DResults';

type Roll = Parameters<typeof deckCardForRoll>[0];
/** Un tiro per colpire con un d20 (`die`), i flag del dado come li mette useDiceRoller e il grado contro la CA se digitata */
const attack = (die: number, over: Partial<Roll> & { discarded?: number } = {}): Roll => {
    const { discarded, ...rest } = over;
    const critOnNatural = rest.critOnNatural;
    return {
        isCritSuccess: die >= (critOnNatural ?? 20),
        isCritFailure: die === 1,
        rolls: [{ sides: 20, count: 1, results: [die], ...(discarded !== undefined ? { discarded: [discarded] } : {}) }],
        ...rest,
    };
};

describe('mazzo dei critici: carta del colpo critico solo sul dado naturale', () => {
    it('20 naturale senza CA: carta del colpo critico', () => {
        expect(deckCardForRoll(attack(20))).toBe('hit');
    });

    it('20 naturale con la CA digitata e grado «successo critico»: carta del colpo critico', () => {
        expect(deckCardForRoll(attack(20, { outcomeDegree: 3 }))).toBe('hit');
    });

    // Decisione utente 2026-12-03 (riscrive il caso «20 che resta un successo: nessuna carta»): ogni 20 naturale tenuto fa uscire la carta del
    // colpo critico, anche quando con la CA scritta il grado finale è solo successo o peggio; il grado e il banner restano quelli veri
    it('20 naturale con la CA digitata che resta un successo, un fallimento o un fallimento critico (CA altissima): carta del colpo critico (decisione utente 2026-12-03)', () => {
        expect(deckCardForRoll(attack(20, { outcomeDegree: 2 }))).toBe('hit');
        expect(deckCardForRoll(attack(20, { outcomeDegree: 1 }))).toBe('hit');
        expect(deckCardForRoll(attack(20, { outcomeDegree: 0 }))).toBe('hit');
    });

    it('20 naturale di un mostro che resta un successo: vale ancora la regola del livello del GM', () => {
        const monster = attack(20, { outcomeDegree: 2, deckAttacker: { level: 3 } });
        expect(deckCardForRoll(monster, { pcLevels: [3] })).toBe('hit');
        expect(deckCardForRoll(monster, { pcLevels: [4] })).toBeUndefined();
    });

    it('critico per +10 con un 15 (CA digitata, grado 3): nessuna carta', () => {
        expect(deckCardForRoll(attack(15, { outcomeDegree: 3 }))).toBeUndefined();
    });

    it('critico per +10 con un 19 senza soglia allargata: nessuna carta', () => {
        expect(deckCardForRoll(attack(19, { outcomeDegree: 3 }))).toBeUndefined();
    });

    it('19 con la runa Affilata (soglia 19): carta senza CA e con la CA che colpisce', () => {
        expect(deckCardForRoll(attack(19, { critOnNatural: 19 }))).toBe('hit');
        expect(deckCardForRoll(attack(19, { critOnNatural: 19, outcomeDegree: 3 }))).toBe('hit');
    });

    it('19 con la runa Affilata che manca la CA («as long as that result is a success»): nessuna carta', () => {
        expect(deckCardForRoll(attack(19, { critOnNatural: 19, outcomeDegree: 1 }))).toBeUndefined();
    });

    it('18 con la runa Affilata e critico per +10: nessuna carta', () => {
        expect(deckCardForRoll(attack(18, { critOnNatural: 19, outcomeDegree: 3 }))).toBeUndefined();
    });
});

describe('mazzo dei critici: carta del fallimento critico solo sull\'1 naturale', () => {
    it('1 naturale senza CA e con grado «fallimento critico»: carta del fallimento critico', () => {
        expect(deckCardForRoll(attack(1))).toBe('fumble');
        expect(deckCardForRoll(attack(1, { outcomeDegree: 0 }))).toBe('fumble');
    });

    it('fallimento critico per −10 con un 5 (CA digitata, grado 0): nessuna carta', () => {
        expect(deckCardForRoll(attack(5, { outcomeDegree: 0 }))).toBeUndefined();
    });

    // Decisione utente 2026-12-03 (riscrive il caso «1 che resta un fallimento: nessuna carta»): l'1 naturale fa uscire la carta anche quando
    // contro la CA il grado è solo «fallimento»; il grado mostrato resta quello delle regole
    it('1 naturale che contro la CA resta un fallimento (non critico): carta del fallimento critico (decisione utente 2026-12-03)', () => {
        expect(deckCardForRoll(attack(1, { outcomeDegree: 1 }))).toBe('fumble');
        // anche con la Variante mortale accesa
        expect(deckCardForRoll(attack(1, { outcomeDegree: 1 }), { deadly: true })).toBe('fumble');
    });

    it('1 naturale che colpisce comunque (successo per +10 abbassato di un grado): nessuna carta, l\'attacco ha colpito', () => {
        expect(deckCardForRoll(attack(1, { outcomeDegree: 2 }))).toBeUndefined();
    });

    it('1 naturale con il fallimento semplice di un mostro: vale ancora la regola del livello del GM', () => {
        const monster = attack(1, { outcomeDegree: 1, deckAttacker: { level: 3 } });
        expect(deckCardForRoll(monster, { pcLevels: [3] })).toBe('fumble');
        expect(deckCardForRoll(monster, { pcLevels: [4] })).toBeUndefined();
    });
});

describe('mazzo dei critici: Variante mortale (Deadly Variant, opzione del tavolo)', () => {
    it('accesa: qualunque critico propone la carta, anche per +10 con un 15; qualunque fallimento critico anche senza l\'1', () => {
        expect(deckCardForRoll(attack(15, { outcomeDegree: 3 }), { deadly: true })).toBe('hit');
        expect(deckCardForRoll(attack(5, { outcomeDegree: 0 }), { deadly: true })).toBe('fumble');
    });

    it('accesa: senza CA decide il dado; il 20 naturale che è solo un successo propone la carta come senza la variante (decisione utente 2026-12-03)', () => {
        expect(deckCardForRoll(attack(20, { outcomeDegree: 2 }), { deadly: true })).toBe('hit');
        expect(deckCardForRoll(attack(14, { outcomeDegree: 2 }), { deadly: true })).toBeUndefined();
        expect(deckCardForRoll(attack(20), { deadly: true })).toBe('hit');
        expect(deckCardForRoll(attack(12), { deadly: true })).toBeUndefined();
    });

    it('spenta (default): la regola base del dado naturale', () => {
        expect(deckCardForRoll(attack(15, { outcomeDegree: 3 }), { deadly: false })).toBeUndefined();
    });
});

describe('mazzo dei critici: il GM pesca per un mostro solo se il suo livello è almeno quello del bersaglio (carta «The Rules»)', () => {
    // il bersaglio non si sceglie nell'app: i livelli dei PG del tavolo (sessione); il mostro deve essere almeno al livello di ognuno
    const monster = (level: number) => attack(20, { deckAttacker: { level, dc: 22 } } as Partial<Roll>);

    it('mostro di 5° contro PG di 3° e 5°: carta; contro un PG di 6°: niente (solo pesca a mano)', () => {
        expect(deckCardForRoll(monster(5), { pcLevels: [3, 5] })).toBe('hit');
        expect(deckCardForRoll(monster(5), { pcLevels: [3, 6] })).toBeUndefined();
    });

    it('bersaglio ignoto (nessun PG in sessione, un PG senza livello, mostro senza livello): niente', () => {
        expect(deckCardForRoll(monster(5), { pcLevels: [] })).toBeUndefined();
        expect(deckCardForRoll(monster(5), { pcLevels: [3, undefined] })).toBeUndefined();
        expect(deckCardForRoll(attack(20, { deckAttacker: {} } as Partial<Roll>), { pcLevels: [1] })).toBeUndefined();
    });

    it('Variante mortale: il GM pesca qualunque sia il livello', () => {
        expect(deckCardForRoll(monster(1), { pcLevels: [10], deadly: true })).toBe('hit');
    });

    it('anche il fallimento critico del mostro segue la regola del livello (decisione utente 2026-12-02); con la Variante mortale si pesca sempre', () => {
        const fumble = (level: number) => attack(1, { deckAttacker: { level } } as Partial<Roll>);
        expect(deckCardForRoll(fumble(1), { pcLevels: [10] })).toBeUndefined();
        expect(deckCardForRoll(fumble(5), { pcLevels: [] })).toBeUndefined();
        expect(deckCardForRoll(fumble(5), { pcLevels: [3, 5] })).toBe('fumble');
        expect(deckCardForRoll(fumble(1), { pcLevels: [10], deadly: true })).toBe('fumble');
    });

    it('sulla scheda (nessun elenco di PG: creatura evocata o compagno del giocatore) la regola del livello non vale', () => {
        expect(deckCardForRoll(monster(1))).toBe('hit');
    });
});

describe('mazzo dei critici: «tira due volte» conta il dado tenuto', () => {
    it('sfortuna: tenuto 15, scartato 20, critico per +10: nessuna carta', () => {
        expect(deckCardForRoll(attack(15, { discarded: 20, rollTwice: 'lower', outcomeDegree: 3 } as Partial<Roll>))).toBeUndefined();
    });

    it('fortuna: tenuto 20, scartato 4: carta del colpo critico; sfortuna con tenuto 1: carta del fallimento', () => {
        expect(deckCardForRoll(attack(20, { discarded: 4 }))).toBe('hit');
        expect(deckCardForRoll(attack(1, { discarded: 20, outcomeDegree: 0 }))).toBe('fumble');
    });

    it('dadi 3D (recomputeRollFrom3DResults): con la sfortuna escono 20 e 15, resta il 15: col critico per +10 nessuna carta', () => {
        const roll: DiceRoll = {
            id: 'r', formula: '2d20+30', label: 'Strike', total: 0, modifier: 30, isCritSuccess: false, isCritFailure: false, timestamp: 1, rolls: [], rollTwice: 'lower',
        };
        const landed = recomputeRollFrom3DResults(roll, [{ sides: 20, rolls: [{ value: 20 }, { value: 15 }] }], parseDiceFormula(roll.formula))!;
        expect(landed.rolls[0].results).toEqual([15]);
        expect(deckCardForRoll({ ...landed, outcomeDegree: 3 })).toBeUndefined();
        // la fortuna tiene il 20: carta
        const fortune = recomputeRollFrom3DResults({ ...roll, rollTwice: 'higher' }, [{ sides: 20, rolls: [{ value: 20 }, { value: 15 }] }], parseDiceFormula(roll.formula))!;
        expect(deckCardForRoll({ ...fortune, outcomeDegree: 3 })).toBe('hit');
    });

    it('dadi 3D con la soglia 19 (runa Affilata): il 19 atterrato propone la carta senza CA', () => {
        const roll: DiceRoll = {
            id: 'r', formula: '1d20+10', label: 'Strike', total: 0, modifier: 10, isCritSuccess: false, isCritFailure: false, timestamp: 1, rolls: [], critOnNatural: 19,
        };
        const landed = recomputeRollFrom3DResults(roll, [{ sides: 20, rolls: [{ value: 19 }] }], parseDiceFormula(roll.formula))!;
        expect(deckCardForRoll(landed)).toBe('hit');
    });

    it('nessun d20 singolo (tiro di danno): nessuna carta', () => {
        expect(deckCardForRoll({ isCritSuccess: true, isCritFailure: false, rolls: [{ sides: 8, count: 2, results: [8, 8] }] })).toBeUndefined();
    });
});
