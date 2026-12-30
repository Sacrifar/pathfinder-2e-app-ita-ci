import { expect, it, vi } from 'vitest';
import { getEffectByName } from '../data/effectLibrary';
import { ancestries } from '../data';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { personaggio, talento } from '../pages/personaggioTestUtils';
import { recalculateCharacter } from './characterRecalculator';
import { CUSTOM_GEAR_STORAGE_KEY, resetCustomGearCache } from './customGear';
import { activateLibraryEffect, endTimedEffectsOnRest } from './compositionDuration';
import { createActiveEffect } from './effectInstances';
import { getStrikeRows } from './printStrikes';
import { applyEncounterEndEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { collectSituationalEffects, getOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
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
    const active = on(c, 'Whirlwind Stance');
    expect(ac(active)).toBe(ac(c) + 2);
    for (const end of [applyEncounterEndEffects, endTimedEffectsOnRest]) {
        const ended = recalculateCharacter(end(active));
        expect.soft(ended.activeEffects).toHaveLength(0);
        expect.soft(ac(ended)).toBe(ac(c));
    }
    expect(recalculateCharacter({ ...on(c, 'Whirlwind Stance'), equipment: [] }).activeEffects).toHaveLength(0);
});

it('Cenotaph alza lo scudo e rinnova 10 PF temporanei a inizio turno', () => {
    const base = recalculateCharacter({ ...monk(), equippedShield: getShields().find(s => s.name === 'Steel Shield')!.id });
    const c = on(base, 'Cenotaph Stance');
    expect(ac(c)).toBe(ac(base) + 2);
    expect(c.hitPoints.temporary).toBe(10);
    expect(applyTurnStartEffects({ ...c, hitPoints: { ...c.hitPoints, temporary: 2 } }).hitPoints.temporary).toBe(10);
});

it('Cenotaph resta con scudo rotto, rinnova i PF e riprende la CA solo dopo la riparazione', () => {
    for (const name of ['Steel Shield', 'Buckler', 'Wooden Shield']) {
        const shield = getShields().find(s => s.name === name)!;
        const threshold = shield.maxHp / 2;
        const base = recalculateCharacter({ ...monk(), equippedShield: shield.id, shieldState: { raised: false, currentHp: threshold + 1 } });
        const active = on(base, 'Cenotaph Stance');
        const broken = recalculateCharacter({ ...active, shieldState: { raised: false, currentHp: threshold } });
        expect.soft(broken.activeEffects, name).toHaveLength(1);
        expect(ac(broken)).toBe(ac(base));
        const next = applyTurnStartEffects({ ...broken, hitPoints: { ...broken.hitPoints, temporary: 0 } });
        expect.soft(next.hitPoints.temporary).toBe(10);
        expect.soft(ac(recalculateCharacter({ ...next, shieldState: base.shieldState }))).toBe(ac(active));
        expect(recalculateCharacter({ ...active, equippedShield: undefined }).activeEffects).toHaveLength(0);
    }
});

it('Cenotaph con Scudo d’Acciaio rotto dà +1 come l’alzata manuale solo se è un implemento', () => {
    const steel = getShields().find(s => s.name === 'Steel Shield')!;
    const base = personaggio('Thaumaturge', {
        level: 20, thaumaturgeImplements: { implements: ['shield'] },
        equippedShield: steel.id, shieldState: { raised: false, currentHp: 5 },
    });
    expect(ac(base)).toBe(37);
    expect(ac(recalculateCharacter({ ...base, shieldState: { raised: true, currentHp: 5 } }))).toBe(38);
    const active = on(base, 'Cenotaph Stance');
    expect.soft(ac(active)).toBe(38);
    expect(active.shieldState?.raised).toBe(false);
    expect(collectSituationalEffects(active).groups.some(g => g.toggle === 'take-cover')).toBe(false);
    const ordinary = recalculateCharacter({ ...active, thaumaturgeImplements: { implements: ['amulet'] } });
    expect(ac(ordinary)).toBe(37);
});

it('Cenotaph con implemento rotto conserva Andare in Copertura e riduce il bonus da +4 a +3', () => {
    // Gli scudi del catalogo con copertura superano l’Ingombro 1 consentito all’implemento.
    const shield = { id: 'custom:light-cover', name: 'Light Cover', bulk: 1, hp: 20, acBonus: 2, description: 'AC increases to +4 with Take Cover.' };
    vi.stubGlobal('localStorage', { getItem: (key: string) => key === CUSTOM_GEAR_STORAGE_KEY ? JSON.stringify({ shields: [shield] }) : null });
    resetCustomGearCache();
    try {
        const base = personaggio('Thaumaturge', {
            level: 20, thaumaturgeImplements: { implements: ['shield'] },
            equippedShield: shield.id, shieldState: { raised: false, currentHp: 5 },
        });
        const active = on(base, 'Cenotaph Stance');
        const row = (pg: Character) => collectSituationalEffects(pg).groups.find(g => g.toggle === 'take-cover');
        expect.soft(row(active)?.on).toBe(false);
        const covered = recalculateCharacter(setSituationToggle(active, 'take-cover', true));
        expect.soft(row(covered)?.on).toBe(true);
        expect.soft(ac(covered)).toBe(ac(base) + 3);
        const ended = recalculateCharacter({ ...covered, activeEffects: [] });
        expect(ended.activeToggles ?? []).not.toContain('take-cover');
        expect(ac(ended)).toBe(ac(base));
    } finally {
        vi.unstubAllGlobals();
        resetCustomGearCache();
    }
});

it('Alzare lo Scudo scade a inizio turno o fine incontro, senza riattivare la copertura', () => {
    const tower = getShields().find(s => s.name === 'Tower Shield')!;
    const c = recalculateCharacter({ ...personaggio('Guardian', { level: 20 }), equippedShield: tower.id,
        shieldState: { raised: true, currentHp: tower.maxHp - 1 }, activeToggles: ['take-cover'] });
    expect(ac(tickTurnEffects(c))).toBe(ac(c));
    for (const end of [applyTurnStartEffects, applyEncounterEndEffects]) {
        const next = recalculateCharacter(end(c));
        expect.soft(ac(next)).toBe(ac(c) - 4);
        expect.soft(next.activeToggles ?? []).not.toContain('take-cover');
        expect.soft(next.shieldState).toEqual({ ...c.shieldState, raised: false });
    }
    expect(c.shieldState?.raised).toBe(true);
    const stance = recalculateCharacter(applyTurnStartEffects(on(c, 'Cenotaph Stance')));
    expect(stance.shieldState?.raised).toBe(false);
    expect(ac(stance)).toBe(ac(c));
});

it.each([["Paragon's Guard", 'Steel Shield'], ['Buckler Dance', 'Buckler']])('%s mantiene lo scudo alzato solo durante la posizione', (name, shield) => {
    const held = getShields().find(s => s.name === shield)!;
    const base = recalculateCharacter({ ...personaggio('Fighter', { level: 20 }), equippedShield: held.id, shieldState: { raised: false, currentHp: held.maxHp } });
    const c = recalculateCharacter(applyTurnStartEffects(on(base, name)));
    expect(ac(c)).toBe(ac(base) + held.acBonus);
    expect(c.shieldState?.raised).toBe(false);
    expect(ac(recalculateCharacter(applyEncounterEndEffects(c)))).toBe(ac(base));
});

it('lo scudo in mano si abbassa senza cancellare gli incantesimi con una durata propria', () => {
    const held = getShields().find(s => s.name === 'Steel Shield')!;
    const magical = createActiveEffect(getEffectByName('Shield')!, 'shield');
    const dancing = createActiveEffect(getEffectByName('Dancing Shield')!, 'dancing');
    const c = personaggio('Bard', { level: 8, equippedShield: held.id, shieldState: { raised: true, currentHp: held.maxHp },
        activeEffects: [{ ...magical, roundsRemaining: 1 }, { ...dancing, roundsRemaining: 3 }] });
    const next = applyTurnStartEffects(c);
    expect(next.shieldState?.raised).toBe(false);
    expect(next.activeEffects).toEqual(c.activeEffects?.map(e => ({ ...e, seenTurn: true })));
    expect(applyTurnStartEffects(tickTurnEffects(next)).activeEffects).toEqual([
        { ...dancing, roundsRemaining: 2, seenTurn: true, ownTurnEnded: true },
    ]);
});

it('Shield Paragon mantiene alzato lo scudo benedetto solo al livello del talento', () => {
    const held = getShields().find(s => s.name === 'Steel Shield')!;
    const base = personaggio('Champion', { level: 20, equippedShield: held.id, shieldState: { raised: false, currentHp: 100 },
        championData: { blessingSelections: ['blessed-shield'] } as Character['championData'] });
    const c = { ...base, feats: [talento('Shield Paragon', 20)] };
    for (const level of [20, 19, 20]) {
        const next = recalculateCharacter(applyTurnStartEffects({ ...c, level }));
        expect.soft(ac(next)).toBe(ac(recalculateCharacter({ ...base, level })) + (level === 20 ? 2 : 0));
    }
});

it('Cenotaph con scudo torre offre Andare in Copertura e conserva il +4 fino a fine posizione', () => {
    const tower = getShields().find(s => s.name === 'Tower Shield')!;
    const base = recalculateCharacter({ ...personaggio('Guardian', { level: 20 }), equippedShield: tower.id, shieldState: { raised: false, currentHp: tower.maxHp } });
    const c = on(base, 'Cenotaph Stance');
    const row = (pg: Character) => collectSituationalEffects(pg).groups.find(g => g.toggle === 'take-cover');
    expect.soft(row(c)?.on).toBe(false);
    const covered = prepareStoredCharacter(recalculateCharacter(setSituationToggle(c, 'take-cover', true)));
    expect.soft(row(covered)?.on).toBe(true);
    expect.soft(ac(covered)).toBe(ac(base) + 4);
    expect(covered.shieldState?.raised).toBe(false);
    const ended = recalculateCharacter({ ...covered, activeEffects: [] });
    expect(row(ended)).toBeUndefined();
    expect(ended.activeToggles ?? []).not.toContain('take-cover');
    expect(ac(ended)).toBe(ac(base));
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
