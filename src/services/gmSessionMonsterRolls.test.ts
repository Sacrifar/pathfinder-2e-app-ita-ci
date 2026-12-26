import { describe, expect, it } from 'vitest';
import { createGMMonster } from '../data/gmMonsters';
import type { DiceRoll } from '../types/dice';
import { keepMonsterRollSecret, monsterInitiativeEntry, sessionRollPayload, showMonsterRoll, visibleRolls } from './gmSessionLogic';
import {
    attackBonuses, criticalDamage, criticalRoller, doubleRollTotal, findDiceInText, flatCheckNatural, flatCheckSucceeds, isAgileAttack, monsterCheckFormula,
    parseMonsterSkills, prepareMonsterRoll, prepareOwnerRoll, rollOwnerCreature, splitTextWithDice, syncMonsterInitiative,
} from './gmSessionMonsterRolls';

const monster = { ...createGMMonster(), id: 'goblin', name: 'Goblin', perception: 11, dex: 3 };
const die: DiceRoll = {
    id: 'roll-1', formula: '1d20+11', label: 'Goblin: Initiative', total: 23, modifier: 11,
    rolls: [{ count: 1, sides: 20, results: [12], total: 12 }],
    isCritSuccess: false, isCritFailure: false, timestamp: 100,
};
const identity = { uid: 'gm', rollerName: 'GM', characterName: 'Goblin', perception: 0, visibility: 'public' as const };
const initiative = (secret = false) => sessionRollPayload(
    prepareMonsterRoll(die, monster, 'Goblin', secret ? 'gm' : 'public', { skill: 'perception', bonus: monster.perception }),
    { ...identity, visibility: secret ? 'gm' : 'public' }
);

describe('monster skill buttons', () => {
    it('reads bilingual names, Lore, negative bonuses and zero', () => {
        const skills = parseMonsterSkills('Athletics +12, Furtività +9; Sailing Lore −2\nAcrobatics +0');
        expect(skills.map(s => [s.check?.name, s.check?.bonus])).toEqual([
            ['Athletics', 12], ['Furtività', 9], ['Sailing Lore', -2], ['Acrobatics', 0],
        ]);
        expect(monsterCheckFormula(-2)).toBe('1d20-2');
        expect(monsterCheckFormula(0)).toBe('1d20+0');
    });
    it('preserves situational text without rolling its higher bonus', () => {
        const parts = parseMonsterSkills('Stealth +9 (+14 in forests, +16 at night), Athletics +12');
        expect(parts).toHaveLength(2);
        expect(parts[0].check).toEqual({ name: 'Stealth', bonus: 9, text: 'Stealth +9 (+14 in forests, +16 at night)' });
    });
    it('leaves ambiguous or descriptive entries as text', () => {
        const parts = parseMonsterSkills('athletic, Stealth, Thievery +5/+7, Survival +2d6');
        expect(parts).toHaveLength(4);
        expect(parts.every(part => !part.check)).toBe(true);
        expect(parseMonsterSkills('')).toEqual([]);
    });
});

describe('monster session roll metadata', () => {
    it('keeps a check a regular roll and persists its visibility through a 3D correction', () => {
        const result = prepareMonsterRoll(die, monster, 'Goblin', 'public');
        expect(result).toMatchObject({ kind: 'roll', visibility: 'public', monsterId: 'goblin', monsterDex: 3 });
        expect(result).not.toHaveProperty('initiativeSkill');
        const corrected = { ...result, total: 30 };
        expect(sessionRollPayload(corrected, identity)).toMatchObject({ id: die.id, total: 30, visibility: 'public', monsterName: 'Goblin' });
        expect(die).not.toHaveProperty('monsterId');
    });
    it('uses Perception or the selected skill while retaining Dexterity for existing tie rules', () => {
        const roll = initiative();
        expect(roll.modifier).toBe(11);
        expect(monsterInitiativeEntry(roll)).toMatchObject({ id: die.id, name: 'Goblin', dex: 3, initiativeSkill: 'perception', monsterId: 'goblin' });
        const stealth = prepareMonsterRoll({ ...die, modifier: 9, formula: '1d20+9' }, monster, 'Goblin', 'gm', { skill: 'Furtività', bonus: 9 });
        expect(stealth).toMatchObject({ modifier: 9, initiativeSkill: 'Furtività', visibility: 'gm' });
    });
});

describe('monster initiative and corrected dice', () => {
    it('adds public initiative and updates the same table entry after a correction, immutably', () => {
        const roll = initiative();
        const before = syncMonsterInitiative([], roll);
        const after = syncMonsterInitiative(before, { ...roll, total: 31 });
        expect(after).toHaveLength(1);
        expect(after[0]).toMatchObject({ id: die.id, total: 31, dex: 3, order: 100 });
        expect(before[0].total).toBe(23);
    });
    it('a correction of the dice keeps the public conditions of the combatant (F6 L4)', () => {
        const roll = initiative();
        const before = syncMonsterInitiative([], roll).map(entry => ({ ...entry, conditions: [{ id: 'frightened', value: 2 }] }));
        const after = syncMonsterInitiative(before, { ...roll, total: 31 });
        expect(after[0]).toMatchObject({ total: 31, conditions: [{ id: 'frightened', value: 2 }] });
    });
    it('keeps secret initiative out of the table until the GM reveals it', () => {
        const roll = initiative(true);
        const empty: ReturnType<typeof syncMonsterInitiative> = [];
        expect(syncMonsterInitiative(empty, roll)).toBe(empty);
        const shown = showMonsterRoll({ monsters: empty, secretRollIds: [roll.id] }, roll);
        expect(shown.secretRollIds).toEqual([]);
        expect(syncMonsterInitiative(shown.monsters, { ...roll, total: 29 })[0]).toMatchObject({ name: 'Goblin', total: 29, dex: 3 });
    });
    it('QA n257: un tiro «Solo GM» su Furtività non dà al giocatore nome né iniziativa, nemmeno con «Tieni segreto»', () => {
        const roll = sessionRollPayload(prepareMonsterRoll(die, monster, 'Goblin', 'gm', { skill: 'stealth', bonus: 9 }), { ...identity, visibility: 'gm' });
        const table: ReturnType<typeof syncMonsterInitiative> = [];
        expect(syncMonsterInitiative(table, roll)).toBe(table);
        expect(visibleRolls([roll], false, true, [])).toEqual([]);
        expect(keepMonsterRollSecret([], roll)).toEqual([roll.id]);
        expect(table).toEqual([]);
    });
    it('allows separate creatures of the same type and does not turn skill checks into initiative', () => {
        const roll = initiative();
        const first = syncMonsterInitiative([], roll);
        expect(syncMonsterInitiative(first, { ...roll, id: 'roll-2' })).toHaveLength(2);
        expect(syncMonsterInitiative(first, { ...roll, kind: 'roll' })).toBe(first);
    });
    it('ignores late callbacks after initiative has been cleared and unannotated legacy rolls', () => {
        const empty: ReturnType<typeof syncMonsterInitiative> = [];
        expect(syncMonsterInitiative(empty, initiative(), 100)).toBe(empty);
        expect(syncMonsterInitiative(empty, initiative(), 101)).toBe(empty);
        const legacy = sessionRollPayload(die, identity);
        expect(syncMonsterInitiative(empty, legacy)).toBe(empty);
        expect(monsterInitiativeEntry(legacy)).toMatchObject({ dex: 11, name: die.label });
    });
});

describe('tiri avanzati dello statblock (F6 L12)', () => {
    it('penalita multi-attacco: -5/-10, agile -4/-8', () => {
        expect(attackBonuses(12, { agile: false })).toEqual([12, 7, 2]);
        expect(attackBonuses(12, { agile: true })).toEqual([12, 8, 4]);
        expect(attackBonuses(-1, { agile: false })).toEqual([-1, -6, -11]);
    });

    it('agile dai tratti del Colpo: virgole, maiuscole, spazi; "agile" non e\' una sottostringa', () => {
        expect(isAgileAttack('agile, reach-10')).toBe(true);
        expect(isAgileAttack('Finesse,  Agile ')).toBe(true);
        expect(isAgileAttack('reach-10, finesse')).toBe(false);
        expect(isAgileAttack('nonagile')).toBe(false);
        expect(isAgileAttack(undefined)).toBe(false);
    });

    it('dadi nel testo: "infligge 3d6 danni e 1d4 round" -> 3d6, 1d4', () => {
        expect(findDiceInText('infligge 3d6 danni e 1d4 round')).toEqual(['3d6', '1d4']);
        expect(findDiceInText('deals 2d8+4 fire damage, then 1D6-1 more')).toEqual(['2d8+4', '1d6-1']);
        // il modificatore con spazi non fa parte del tiro; parole che contengono "d" non sono dadi
        expect(findDiceInText('deals 3d6 + 2 fire damage')).toEqual(['3d6']);
        expect(findDiceInText('a d20 or id10 or 12d')).toEqual([]);
        expect(findDiceInText('')).toEqual([]);
    });

    it('splitTextWithDice conserva tutto il testo, nell\'ordine', () => {
        const segments = splitTextWithDice('infligge 3d6 danni e 1d4');
        expect(segments).toEqual([{ text: 'infligge ' }, { dice: '3d6' }, { text: ' danni e ' }, { dice: '1d4' }]);
        expect(splitTextWithDice('senza dadi')).toEqual([{ text: 'senza dadi' }]);
    });

    it('prova semplice: riesce se il d20 uguaglia o supera la CD, senza regola del 20/1', () => {
        expect(flatCheckSucceeds(5, 5)).toBe(true);
        expect(flatCheckSucceeds(4, 5)).toBe(false);
        expect(flatCheckSucceeds(10, 11)).toBe(false);
        expect(flatCheckSucceeds(1, 11)).toBe(false);
        expect(flatCheckSucceeds(20, 25)).toBe(false);
        expect(flatCheckNatural({ total: 9, rolls: [{ count: 1, sides: 20, results: [9], total: 9 }] })).toBe(9);
    });

    it('critico: il totale tirato raddoppia, formula e dadi restano quelli originali', () => {
        const damage: DiceRoll = {
            id: 'd1', formula: '2d8+4', label: 'x', total: 13, modifier: 4,
            rolls: [{ count: 2, sides: 8, results: [4, 5], total: 9 }], isCritSuccess: false, isCritFailure: false, timestamp: 1,
        };
        const doubled = doubleRollTotal(damage);
        expect(doubled.total).toBe(26);
        expect(doubled.formula).toBe('2d8+4');
        expect(doubled.rolls).toEqual(damage.rolls);
        expect(doubled.doubled).toBe(true);
        expect(damage.total).toBe(13);
    });

    it('critico con modificatore negativo: il minimo 1 vale prima di moltiplicare (1d4-3 con un 1 → 2, triplo 3)', () => {
        const damage: DiceRoll = {
            id: 'n1', formula: '1d4-3', label: 'x', total: -2, modifier: -3,
            rolls: [{ count: 1, sides: 4, results: [1], total: 1 }], isCritSuccess: false, isCritFailure: false, timestamp: 1,
        };
        expect(doubleRollTotal(damage).total).toBe(2);
        expect(doubleRollTotal(damage, 0, 3).total).toBe(3);
    });

    it('critico letale d10 su 2d8+4: tira 2d8+4 (raddoppiato) e un d10 aggiunto DOPO il raddoppio', () => {
        const crit = criticalDamage('2d8+4', 'reach-10, deadly-d10');
        expect(crit).toEqual({ formula: '2d8+4+1d10', extra: '1d10', trait: { kind: 'deadly', die: 10, count: 1, dice: 'd10' } });
        const roll: DiceRoll = {
            id: 'c1', formula: crit.formula, label: 'x', total: 5 + 6 + 4 + 7, modifier: 4, isCritSuccess: false, isCritFailure: false, timestamp: 1,
            rolls: [{ count: 2, sides: 8, results: [5, 6], total: 11 }, { count: 1, sides: 10, results: [7], total: 7 }],
        };
        // (5+6+4) x 2 + 7 = 37, non (5+6+4+7) x 2 = 44
        expect(doubleRollTotal(roll, 1).total).toBe(37);
        expect(doubleRollTotal(roll, 1).undoubledDice).toBe(1);
    });

    it('critico fatale d12 su 2d8+4: i dadi del Colpo diventano d12, piu\' un d12 dopo il raddoppio; il secondo termine non cambia', () => {
        expect(criticalDamage('2d8+4', 'fatal-d12')).toEqual({ formula: '2d12+4+1d12', extra: '1d12', trait: { kind: 'fatal', die: 12, count: 1, dice: 'd12' } });
        expect(criticalDamage('2d8+4+1d6', 'Fatal d12').formula).toBe('2d12+4+1d6+1d12');
        const roll: DiceRoll = {
            id: 'c2', formula: '2d12+4+1d12', label: 'x', total: 3 + 9 + 4 + 11, modifier: 4, isCritSuccess: false, isCritFailure: false, timestamp: 1,
            rolls: [{ count: 2, sides: 12, results: [3, 9], total: 12 }, { count: 1, sides: 12, results: [11], total: 11 }],
        };
        expect(doubleRollTotal(roll, 1).total).toBe((12 + 4) * 2 + 11);
    });

    it('letale con piu dadi (deadly-2d8, deadly-3d10 dei dati): il critico aggiunge quei dadi; deadly-d10 resta 1d10', () => {
        expect(criticalDamage('2d8+4', 'deadly-2d8')).toMatchObject({ formula: '2d8+4+2d8', extra: '2d8', trait: { kind: 'deadly', die: 8, count: 2, dice: '2d8' } });
        expect(criticalDamage('3d6+8', 'agile, deadly-3d10').extra).toBe('3d10');
        expect(criticalDamage('2d8+4', 'deadly-d10').extra).toBe('1d10');
        expect(criticalDamage('2d8+4', 'Deadly 2d8').extra).toBe('2d8');
        // un solo gruppo di dadi in coda: il raddoppio lascia fuori tutti e 2d8
        const roll: DiceRoll = {
            id: 'c3', formula: '2d8+4+2d8', label: 'x', total: 0, modifier: 4, isCritSuccess: false, isCritFailure: false, timestamp: 1,
            rolls: [{ count: 2, sides: 8, results: [1, 2], total: 3 }, { count: 2, sides: 8, results: [4, 5], total: 9 }],
        };
        expect(doubleRollTotal({ ...roll, total: 3 + 4 + 9 }, 1).total).toBe((3 + 4) * 2 + 9);
    });

    it('senza letale ne fatale la formula e il raddoppio restano quelli semplici; fatale vince su letale', () => {
        expect(criticalDamage('2d8+4', 'reach-10, agile')).toEqual({ formula: '2d8+4', extra: '' });
        expect(criticalDamage('2d8+4', undefined)).toEqual({ formula: '2d8+4', extra: '' });
        expect(criticalDamage('2d8+4', 'deadly-d10, fatal-d12').trait?.kind).toBe('fatal');
        expect(criticalDamage('flat', 'deadly-d10').extra).toBe('');
    });

    it('criticalRoller raddoppia solo il tiro fatto con lui; il roller originale non cambia', () => {
        const base: DiceRoll = {
            id: 'd2', formula: '1d6', label: 'x', total: 5, modifier: 0,
            rolls: [{ count: 1, sides: 6, results: [5], total: 5 }], isCritSuccess: false, isCritFailure: false, timestamp: 1,
        };
        const dice = { rollDiceWithResults: (_formula: string, _label?: string) => base, addRoll: () => undefined };
        expect(criticalRoller(dice).rollDiceWithResults('1d6', 'x').total).toBe(10);
        expect(dice.rollDiceWithResults('1d6', 'x').total).toBe(5);
        // i metadati del mostro non cancellano ne' il totale doppio ne' il flag che la correzione dei dadi 3D usa
        const prepared = prepareMonsterRoll(criticalRoller(dice).rollDiceWithResults('1d6', 'x'), monster, 'Goblin', 'gm');
        expect(prepared.total).toBe(10);
        expect(prepared.doubled).toBe(true);
        expect(prepared.formula).toBe('1d6');
    });
});

describe('triplo danno (×3): come il critico, fattore 3', () => {
    const roll = (formula: string, rolls: DiceRoll['rolls'], total: number): DiceRoll => ({ id: 't', formula, label: 'x', total, modifier: 4, rolls, isCritSuccess: false, isCritFailure: false, timestamp: 1 });

    it('doubleRollTotal con fattore 3 triplica il totale e segna damageFactor; ×2 non lo segna', () => {
        const damage = roll('2d8+4', [{ count: 2, sides: 8, results: [4, 5], total: 9 }], 13);
        const tripled = doubleRollTotal(damage, 0, 3);
        expect(tripled.total).toBe(39);
        expect(tripled.doubled).toBe(true);
        expect(tripled.damageFactor).toBe(3);
        expect(tripled.formula).toBe('2d8+4');
        expect(doubleRollTotal(damage).damageFactor).toBeUndefined();
        expect(doubleRollTotal(damage).total).toBe(26);
    });

    it('letale d10: il dado extra si somma DOPO la moltiplicazione ×3', () => {
        const crit = criticalDamage('1d8+4', 'deadly-d10');
        expect(crit.formula).toBe('1d8+4+1d10');
        const r = roll(crit.formula, [{ count: 1, sides: 8, results: [5], total: 5 }, { count: 1, sides: 10, results: [7], total: 7 }], 5 + 4 + 7);
        expect(doubleRollTotal(r, 1, 3).total).toBe((5 + 4) * 3 + 7);
    });

    it('fatale d12: dadi d12 ×3 e un d12 dopo', () => {
        const crit = criticalDamage('1d8+4', 'fatal-d12');
        expect(crit.formula).toBe('1d12+4+1d12');
        const r = roll(crit.formula, [{ count: 1, sides: 12, results: [3], total: 3 }, { count: 1, sides: 12, results: [11], total: 11 }], 3 + 4 + 11);
        expect(doubleRollTotal(r, 1, 3).total).toBe((3 + 4) * 3 + 11);
    });

    it('persistente (senza dadi extra) si triplica come si raddoppia nel critico; lo schizzo non passa da qui', () => {
        const persistent = roll('1d6', [{ count: 1, sides: 6, results: [4], total: 4 }], 4);
        expect(doubleRollTotal(persistent, 0, 3).total).toBe(12);
        expect(doubleRollTotal(persistent, 0).total).toBe(8);
    });

    it('criticalRoller con fattore 3 triplica solo il tiro fatto con lui e il flag resta dopo i metadati del mostro', () => {
        const base = roll('1d6', [{ count: 1, sides: 6, results: [5], total: 5 }], 5);
        const dice = { rollDiceWithResults: (_formula: string, _label?: string) => base, addRoll: () => undefined };
        expect(criticalRoller(dice, 0, 3).rollDiceWithResults('1d6', 'x').total).toBe(15);
        expect(dice.rollDiceWithResults('1d6', 'x').total).toBe(5);
        const prepared = prepareMonsterRoll(criticalRoller(dice, 0, 3).rollDiceWithResults('1d6', 'x'), monster, 'Goblin', 'gm');
        expect(prepared.total).toBe(15);
        expect(prepared.damageFactor).toBe(3);
    });
});

describe('rollOwnerCreature (creatura evocata del giocatore)', () => {
    it('il tiro esce come tiro del giocatore: niente monsterId, nome della creatura nell\'etichetta, pubblicato una volta', () => {
        const added: DiceRoll[] = [];
        const dice = { rollDiceWithResults: (_formula: string, label?: string) => ({ ...die, label: label ?? '' }), addRoll: (roll: DiceRoll) => { added.push(roll); } };
        const result = rollOwnerCreature(dice, '1d20+5', 'Giant Rat: Perception', [{ s: 'Giant Rat: ' }, { k: 'gm.perception' }]);
        expect(added).toEqual([result]);
        expect('monsterId' in result).toBe(false);
        expect('monsterName' in result).toBe(false);
        expect(result.label).toBe('Giant Rat: Perception');
        expect(result.labelParts?.[0]).toEqual({ s: 'Giant Rat: ' });
        // senza monsterId il payload della sessione non e' un tiro di mostro: il giocatore lo vede pubblicato
        expect(sessionRollPayload(result, { ...identity, uid: 'player', characterName: 'Mago' }).monsterId).toBeUndefined();
    });

    it('senza labelParts il tiro resta com\'e\'', () => {
        expect(prepareOwnerRoll(die)).toBe(die);
    });
});
