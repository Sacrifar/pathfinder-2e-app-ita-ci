import { expect, it } from 'vitest';
import { getEffectByName } from '../data/effectLibrary';
import { ancestries } from '../data';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { personaggio, talento } from '../pages/personaggioTestUtils';
import { recalculateCharacter } from './characterRecalculator';
import { activateLibraryEffect } from './compositionDuration';
import { createActiveEffect } from './effectInstances';
import { getStrikeRows } from './printStrikes';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { getOptionalRollModifiers } from './situationalEffects';
import { getAC } from './sheetStats';
import { getCharacterReach } from './strikeReach';
import { getCharacterSize } from './recalcMovementSenses';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getEquippedStrikeItems } from './strikeData';
import type { Character } from '../types';

const on = (c: Character, name: string) => {
    const def = getEffectByName(name);
    if (!def) throw Error(name);
    return recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def, name)));
};
const ac = (c: Character) => getAC(c, calculateConditionPenalties(getEffectiveConditions(c)));
const monk = () => personaggio('Monk', { ancestryId: ancestries.find(a => a.name === 'Human')!.id, level: 20, feats: [talento('Vitality-Manipulating Stance', 20), talento('Crane Stance', 1)] });

it('Vitality Blast è un Colpo aggiuntivo, senza gruppo, massimo 30 piedi, anche in stampa', () => {
    const c = setStrikeStance(monk(), 'stance:vitality-manipulating-stance', true);
    expect(getEquippedStrikeItems(c, getWeapons()).map(i => i.weaponData)).toContainEqual(expect.objectContaining({
        damage: '1d4', damageType: 'void', range: 30, rangeIsMax: true, group: '', traits: ['unarmed', 'versatile-vitality', 'magical'],
    }));
    expect(getStrikeRows(c, { language: 'en' }).map(r => r.name)).toEqual(expect.arrayContaining(['Vitality Blast', 'Fist']));
    expect(getStrikeRows({ ...c, level: 19 }, { language: 'en' }).some(r => r.name === 'Vitality Blast')).toBe(false);
});

it('Sky and Heaven sostituisce Gru e tutti i Colpi, resistenze 2/5/8, Gru spegne la carta', () => {
    for (const [level, value] of [[11, 2], [12, 5], [18, 8]]) {
        const c = prepareStoredCharacter(on(setStrikeStance({ ...monk(), level }, 'stance:crane-stance', true), 'Sky and Heaven Stance'));
        expect(getStrikeRows(c, { language: 'en' })).toMatchObject([{ name: 'Skyward Slash', damage: expect.stringMatching(/1d10.*slashing/) }]);
        for (const type of ['electricity', 'sonic']) expect(c.resistances.find(r => r.type === type)?.value).toBe(value);
        expect(setStrikeStance(c, 'stance:crane-stance', true).activeEffects).toHaveLength(0);
    }
});

it('Stunt Performer dà +2 Riflessi e Fuga, resistenza fisica 2', () => {
    const c = on(monk(), 'Stunt Performer Stance');
    expect(c.resistances).toContainEqual(expect.objectContaining({ type: 'physical', value: 2 }));
    expect(c.buffs.some(b => b.selector === 'reflex' && b.bonus === 2)).toBe(true);
    expect(getOptionalRollModifiers(c, 'skill-athletics').some(m => m.bonus === 2 && m.conditions.includes('action:escape'))).toBe(true);
});

it('Six Pillars: +4 CA solo contro la reazione, +1 solo al danno senz’armi', () => {
    const c = on(monk(), 'Six Pillars Stance');
    expect(getOptionalRollModifiers(c, 'ac').some(m => m.bonus === 4)).toBe(true);
    const fist = getEquippedStrikeItems(c, getWeapons()).find(i => i.id === 'fist')!.weaponData;
    const bonus = (w: typeof fist) => getWeaponOptionalModifiers(c, w, undefined, undefined, w.id).filter(m => m.source === 'Six Pillars Stance' && m.bonus === 1);
    expect(bonus(fist)).toHaveLength(1);
    expect(bonus(getWeapons().find(w => w.name === 'Club')!)).toHaveLength(0);
});

it('Whirlwind con bastone da parata dà +2 CA', () => {
    const staff = getWeapons().find(w => w.name === 'Bo Staff')!;
    const c = recalculateCharacter({ ...monk(), equipment: [{ id: staff.id, name: staff.name, quantity: 1, bulk: 2, wielded: { hands: 2 } }] });
    expect(ac(on(c, 'Whirlwind Stance'))).toBe(ac(c) + 2);
    expect(recalculateCharacter({ ...on(c, 'Whirlwind Stance'), equipment: [] }).activeEffects).toHaveLength(0);
});

it('Cenotaph alza lo scudo e rinnova 10 PF temporanei a inizio turno', () => {
    const base = recalculateCharacter({ ...monk(), equippedShield: getShields().find(s => s.name === 'Steel Shield')!.id });
    const c = on(base, 'Cenotaph Stance');
    expect(ac(c)).toBe(ac(base) + 2);
    expect(c.hitPoints.temporary).toBe(10);
    expect(applyTurnStartEffects({ ...c, hitPoints: { ...c.hitPoints, temporary: 2 } }).hitPoints.temporary).toBe(10);
});

it('Assume Earth’s Mantle: Forza almeno +4 senza cumulo e scalare come terra', () => {
    const c = on(monk(), "Assume Earth's Mantle");
    expect(c.speed.climb).toBe(c.speed.land);
    expect(getCharacterSize(c)).toBe('large');
    expect(getCharacterReach(c)).toBe(10);
    const large = recalculateCharacter({ ...monk(), ancestryId: ancestries.find(a => a.name === 'Centaur')!.id });
    expect(getCharacterSize(large)).toBe('large');
    expect(getCharacterReach(on(large, "Assume Earth's Mantle"))).toBe(getCharacterReach(large));
    expect(c.buffs.some(b => b.selector === 'fortitude' && b.bonus === 1)).toBe(true);
    expect(c.abilityScores.str).toBeGreaterThanOrEqual(18);
    expect(recalculateCharacter(c).abilityScores.str).toBe(c.abilityScores.str);
});

it('Root in Place del leshy: anche sopra 25 piedi terra zero per un round, CA +1 e 2 PF temporanei', () => {
    const base = on(monk(), 'Steam Knight');
    const c = on(base, 'Root in Place');
    expect(base.speed.land).toBeGreaterThan(25);
    expect(c.speed.land).toBe(0);
    expect(ac(c)).toBe(ac(base) + 1);
    expect(c.hitPoints.temporary).toBe(2);
    expect(recalculateCharacter(applyTurnStartEffects(tickTurnEffects(c))).speed.land).toBe(base.speed.land);
});
