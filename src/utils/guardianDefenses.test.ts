import { afterEach, expect, it } from 'vitest';
import { ancestries, getArmor, getShields } from '../data';
import { activateArmorBreak, deactivateArmorBreak, hasArmorBreakActive, shieldSalvationSpent, useShieldSalvation as saveShield } from './guardianTaunt';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { buildPrintPage1 } from './printSheet';
import { getAC, getSheetDefenses } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { equipArmorFromInventory, equipShieldFromInventory } from './defenseEquip';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { calculateSavingThrow } from './pf2e-math';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { listOptionalRollModifiers } from './situationalEffects';
import { buildSaveRollDegree, saveRollOutcome } from './saveRollDegree';
import { getSaveDegreeAdjustments } from './saveDegreeUpgrades';

const armor = (name: string) => getArmor().find(a => a.name === name)!.id;
function hero(level: number, patch: Partial<Character> = {}, name = 'Guardian') {
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(name)!, level,
        equippedArmor: armor('Full Plate'), ...patch,
    });
}
const tick = (c: Character, name = 'Bulwark') => listOptionalRollModifiers(c).find(m => m.source === name);
const roll = (c: Character) => applyArmedModifiers('reflex', calculateSavingThrow(c, 'reflex'), c.buffs);
afterEach(clearArmedModifiers);

function guardianWithCopies() {
    const shield = getShields().find(s => s.name === 'Steel Shield')!;
    const plate = getArmor().find(a => a.name === 'Full Plate')!;
    const c = prepareStoredCharacter(hero(12, {
        feats: [
            { featId: 'shield-salvation', level: 10, source: 'class' },
            { featId: 'armor-break', level: 12, source: 'class' },
        ],
        equipment: [shield, plate].flatMap(item => ['a', 'b'].map(key => ({
            id: item.id, name: item.name, bulk: item.bulk, instanceId: (item === shield ? 'shield-' : 'armor-') + key,
        }))),
        equippedShield: shield.id, equippedShieldInstanceId: 'shield-a', shieldState: { raised: true, currentHp: 20 },
        equippedArmor: plate.id, equippedArmorInstanceId: 'armor-a',
    }));
    return { ...c, hitPoints: { ...c.hitPoints, current: 20 } };
}

it('Egida conserva entrambe le liste dopo riapertura e 12→9→12', () => {
    const spent = activateArmorBreak(saveShield(guardianWithCopies()));
    const down = prepareStoredCharacter({ ...spent, level: 9 });
    expect(down.guardianTaunt).toMatchObject({ brokenArmorKeys: ['armor-a'], savedShieldKeys: ['shield-a'] });
    expect(hasArmorBreakActive(down)).toBe(false);
    const back = prepareStoredCharacter({ ...down, level: 12 });
    expect(back.guardianTaunt).toEqual(down.guardianTaunt);
    expect(hasArmorBreakActive(back)).toBe(true);
    expect(back.equippedShieldInstanceId).toBe('shield-a');
    expect(back.shieldState?.currentHp).toBe(1);
    expect(shieldSalvationSpent({ ...back, shieldState: { currentHp: 20, raised: true } })).toBe(true);
});

it('vecchi booleani di Egida si riferiscono alle sole copie equipaggiate all’importazione', () => {
    const c = guardianWithCopies();
    const first = prepareStoredCharacter({ ...c, guardianTaunt: { shieldSalvationUsed: true, armorBreakActive: true } });
    expect(shieldSalvationSpent(first)).toBe(true);
    expect(hasArmorBreakActive(first)).toBe(true);
    const shield = getShields().find(s => s.id === first.equippedShield)!;
    const second = prepareStoredCharacter({ ...equipShieldFromInventory(first, shield, 'shield-b'), equippedArmorInstanceId: 'armor-b' });
    expect(shieldSalvationSpent(second)).toBe(false);
    expect(hasArmorBreakActive(second)).toBe(false);
});

it.each([['Full Plate', 34, 31, 15], ['Breastplate', 32, 30, 20]] as const)('Armor Break con %s sulla scheda e in stampa', (name, before, after, speed) => {
    const id = armor(name);
    const base = hero(12, {
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        feats: [{ featId: name === 'Full Plate' ? 'armor-break' : 'SqITElkyOMAvYVhh', level: 12, source: 'class' }],
        equippedArmor: undefined,
        equipment: ['a', 'b'].map(instanceId => ({ id, instanceId, name, bulk: 2 })),
    });
    const c = recalculateCharacter(equipArmorFromInventory(base, getArmor().find(a => a.id === id)!, 'a'));
    const ac = (ch: Character, fear = 0) => getAC(ch, calculateConditionPenalties(fear ? [{ id: 'frightened', value: fear }] : []));
    expect([ac(c), c.speed.land]).toEqual([before, speed]);
    const hurt = { ...c, hitPoints: { ...c.hitPoints, current: 30 } };
    const broken = recalculateCharacter(activateArmorBreak(hurt));
    expect.soft([ac(broken), broken.speed.land, buildPrintPage1(broken, 'it').ac.total]).toEqual([after, 25, after]);
    expect.soft(ac(broken, 1)).toBe(after);
    expect.soft(ac(broken, 4)).toBe(before - 4);
    const down = recalculateCharacter({ ...broken, level: 11 });
    expect(down.speed.land).toBe(speed);
    const back = recalculateCharacter({ ...down, level: 12 });
    expect([ac(back), back.speed.land]).toEqual([after, 25]);
    const changed = recalculateCharacter({ ...broken, equippedArmorInstanceId: 'b' });
    expect(ac(changed)).toBe(before);
    expect.soft(ac(recalculateCharacter({ ...changed, equippedArmorInstanceId: 'a' }))).toBe(after);
    expect(ac(recalculateCharacter(deactivateArmorBreak(broken)))).toBe(before);
    expect.soft(activateArmorBreak({ ...hurt, hitPoints: { ...c.hitPoints, current: c.hitPoints.max } }).guardianTaunt?.armorBreakActive).not.toBe(true);
    if (name === 'Full Plate') {
        expect.soft(tick(broken)?.bonus).toBe(2);
        const mighty = recalculateCharacter({ ...broken, feats: [...broken.feats, { featId: 'mighty-bulwark', level: 8, source: 'class' }] });
        expect.soft(roll(mighty).modifier).toBe(19);
        expect(tick(mighty)).toBeUndefined();
    }
});

it('Guardian Mastery lega numero e grado alla stessa scelta, alternativa a Baluardo', () => {
    const c = hero(19);
    const mastery = tick(c, 'Guardian Mastery')!;
    expect(listOptionalRollModifiers(c).filter(m => m.source === 'Guardian Mastery')).toHaveLength(1);
    expect(mastery.conditions).toEqual(['damaging-effect']);
    const outcome = (save: ReturnType<typeof roll>) => saveRollOutcome({
        total: save.modifier + 10, d20: 10, saveRoll: buildSaveRollDegree(c, 'reflex', save.used),
    }, save.modifier + 10)!.degree;
    expect(roll(c).modifier).toBe(23);
    setArmedModifier(tick(c)!, true);
    setArmedModifier(mastery, true);
    const result = roll(c);
    expect.soft(result.modifier).toBe(30);
    expect.soft(result.used).toEqual([mastery]);
    expect(outcome(result)).toBe(3);
    setArmedModifier(mastery, true);
    setArmedModifier(tick(c)!, true);
    const ordinary = roll(c);
    expect(ordinary.modifier).toBe(26);
    expect.soft(outcome(ordinary)).toBe(2);
    expect(outcome(roll(c))).toBe(2);
    expect(tick(hero(18), 'Guardian Mastery')).toBeUndefined();
    const bare = hero(19, { equippedArmor: undefined });
    expect.soft(tick(bare, 'Guardian Mastery')).toBeUndefined();
    expect.soft(getSaveDegreeAdjustments(bare).reflex.conditional).toEqual([]);
});

it.each([
    ['Full Plate', 2, 2, false, 25, 32],
    ['Full Plate', 2, undefined, false, 23, 32],
    ['Breastplate', 2, 2, false, 25, 29],
    ['Leather Armor', 3, 3, false, 26, 27],
    ['Full Plate', undefined, undefined, true, 25, 32],
    ['Leather Armor', undefined, undefined, true, 25, 26],
] as const)('Guardian Mastery con %s +%s Resiliente %s e Progressione Automatica %s', (name, potencyRune, resilientRune, automaticBonusProgression, ordinary, total) => {
    const id = armor(name);
    const c = hero(19, { equippedArmor: id, variantRules: { ...createEmptyCharacter().variantRules, automaticBonusProgression },
        equipment: [{ id, name, bulk: 1, runes: { potencyRune, resilientRune } }] });
    const mastery = tick(c, 'Guardian Mastery')!;
    const { defenseBonuses } = getSheetDefenses(c, calculateConditionPenalties([]));
    expect(calculateSavingThrow(c, 'reflex')).toBe(ordinary);
    expect.soft(mastery.bonusType).toBe('item');
    setArmedModifier(mastery, true);
    expect.soft(applyArmedModifiers('reflex', ordinary, defenseBonuses).modifier).toBe(total);
    setArmedModifier(mastery, true);
    expect.soft(roll(c).modifier).toBe(total);
    expect.soft(mastery.degreeNoteIt).toContain('+' + (total - ordinary));
});

it('Guardian Mastery sostituisce anche Baluardo Possente e usa la potenza della corazza', () => {
    const c = hero(19, { feats: [{ featId: 'mighty-bulwark', level: 8, source: 'class' }] });
    expect(roll(c).modifier).toBe(27);
    setArmedModifier(tick(c, 'Guardian Mastery')!, true);
    expect.soft(roll(c).modifier).toBe(30);
    const id = armor('Breastplate');
    const other = hero(19, { equippedArmor: id, equipment: [{ id, name: 'Breastplate', bulk: 2, runes: { potencyRune: 2 } }] });
    setArmedModifier(tick(other, 'Guardian Mastery')!, true);
    expect.soft(roll(other).modifier).toBe(29);
});

it('Repositioning Block usa il livello più alto fra scudo e runa della sola copia in mano', () => {
    const check = (name: string, rune: 1 | 2 | 3 | 4 | 5 | 6, expected: number) => {
        const id = getShields().find(s => s.name === name)!.id;
        const c = hero(20, { equippedShield: id, equippedShieldInstanceId: 'held',
            equipment: [{ id, name, bulk: 1, instanceId: 'other', runes: { reinforcingRune: 6 } },
                { id, name, bulk: 1, instanceId: 'held', runes: { reinforcingRune: rune }, baseRunesApplied: true }],
            feats: [{ featId: 'repositioning-block', level: 8, source: 'class' }] });
        const option = tick(c, 'Repositioning Block');
        if (option) setArmedModifier(option, true);
        expect.soft(applyArmedModifiers('skill-athletics', 12).modifier, name + ' ' + rune).toBe(expected);
    };
    for (const [grade, total] of [[1, 13], [2, 13], [3, 14], [4, 14], [5, 15], [6, 15]] as const) {
        check('Steel Shield', grade, total);
    }
    check('Broadleaf Shield (True)', 1, 15);
});

it('Repositioning Block sul tiro di Atletica segue il livello dello scudo, con tetto e senza frazioni', () => {
    for (const [level, bonus] of [[0, 0], [4, 1], [7, 1], [9, 1], [10, 2], [16, 3], [17, 3]]) {
        const equippedShield = getShields().find(s => s.level === level)!.id;
        const c = hero(8, { equippedShield, feats: [{ featId: level === 7 ? 'vw93yCHEmxutFO8h' : 'repositioning-block', level: 8, source: 'class' }] });
        const option = tick(c, 'Repositioning Block');
        if (option) setArmedModifier(option, true);
        expect.soft(applyArmedModifiers('skill-athletics', 12).modifier, String(level)).toBe(12 + bonus);
        expect.soft(option?.conditions).toEqual(bonus ? ['action:reposition'] : undefined);
        if (bonus && option) {
            setArmedModifier(option, true);
            expect.soft(applyArmedModifiers('skill-athletics', 12, [{ selector: 'skill-athletics', type: 'item', bonus: 2 }]).modifier).toBe(12 + Math.max(0, bonus - 2));
        }
        expect.soft(tick({ ...c, equippedShield: undefined }, 'Repositioning Block')).toBeUndefined();
    }
});

it.each([['Guardian', 4], ['Fighter', 6]] as const)('Baluardo su Riflessi di %s sostituisce Des solo sul tiro contro danni', (name, base) => {
    const c = hero(2, {}, name);
    expect(roll(c).modifier).toBe(base);
    const option = tick(c);
    expect(option).toMatchObject({ nameIt: 'Baluardo', conditions: ['damaging-effect'], selectors: ['reflex'] });
    setArmedModifier(option!, true);
    expect(roll(c).modifier).toBe(base + 3);
    expect(roll(c).modifier).toBe(base);
    const agile = { ...c, abilityScores: { ...c.abilityScores, dex: 18 } };
    setArmedModifier(tick(agile)!, true);
    expect(roll(agile).modifier).toBe(base + 3);
    expect(tick(hero(2, { equippedArmor: armor('Breastplate') }, name))).toBeUndefined();
});

it('Baluardo Possente sostituisce Baluardo solo al livello della presa', () => {
    for (const featId of ['mighty-bulwark', '5TPKikTyN7lrCvzY']) {
        const c = hero(8, { feats: [{ featId, level: 8, source: 'class' }] });
        expect(tick(c)).toBeUndefined();
        expect(roll(c).modifier).toBe(16); // expert from level 7
        const down = recalculateCharacter({ ...c, level: 7 });
        expect(tick(down)).toBeDefined();
        expect(tick(recalculateCharacter({ ...down, level: 8 }))).toBeUndefined();
    }
});
