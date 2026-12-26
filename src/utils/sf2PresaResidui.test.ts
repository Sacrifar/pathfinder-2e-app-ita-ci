/**
 * sf2 presa-residui: il dado che i talenti leggono come «dado dell'arma» e' il dado MOSTRATO dalla scheda nella presa del Colpo, con tutti i passi
 * che il danno base applica (calculateWeaponDamage: tratto two-hand / Giostra, Humble Strikes, Studio del Magus, Shield Warfare, Everstand Stance).
 *  1) getGripWeaponDamage: il danno dell'arma con il dado della presa, ricavato dalla STESSA funzione del danno base; i dadi sono quelli dell'arma.
 *  2) Rissoso (Ladro): «doesn't apply to a simple weapon with a damage die greater than d8 or a martial or advanced weapon with a damage die
 *     greater than d6. (Apply any abilities that alter the damage die size first.)»: il dado e' quello con cui impugni l'arma, non quello di catalogo.
 *  3) Mated Birds con arma legata: il dado sempre attivo del pannello arriva con il dado della presa (qui sotto il pannello: helper + dadi di classe).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getShields, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getClassIdByName as getClassIdBySpecName } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { calculateWeaponDamage } from './pf2e-math';
import { getGripStrikeWeapon, getGripWeaponDamage } from './weaponCalculations';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { IKON } from './exemplarImmanence';
import { setImbue, setIkonWeaponItem, getImbueDef } from './exemplarSpark';

const weapon = (name: string): LoadedWeapon => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (cls: string, level: number, featNames: string[] = [], over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry), ...over } as Character);
const mods = (c: Character, w: LoadedWeapon, hands?: 1 | 2) =>
    getWeaponOptionalModifiers(c, w, undefined, undefined, `test:${w.id}`, hands ? { hands } : {});
const modDice = (list: ReturnType<typeof mods>, part: string) => list.find(m => m.id.endsWith(part))?.dice;

describe('1) getGripWeaponDamage: il dado del danno base nella presa, con tutti i passi', () => {
    const fighter = build('Fighter', 1);
    it('solo il tratto di presa: spada lunga invariata, Lancia d8 a due mani e d6 a una, spada bastarda d12 a due e d8 a una', () => {
        expect(getGripWeaponDamage(fighter, weapon('Longsword'), false)).toBe('1d8');
        expect(getGripWeaponDamage(fighter, weapon('Longsword'), true)).toBe('1d8');
        expect(getGripWeaponDamage(fighter, weapon('Lance'), true)).toBe('1d8');
        expect(getGripWeaponDamage(fighter, weapon('Lance'), false)).toBe('1d6');
        expect(getGripWeaponDamage(fighter, weapon('Bastard Sword'), true)).toBe('1d12');
        expect(getGripWeaponDamage(fighter, weapon('Bastard Sword'), false)).toBe('1d8');
    });
    it('i dadi sono quelli dell\'arma: le rune striking e un danno senza dado non li toccano', () => {
        expect(getGripWeaponDamage(fighter, weapon('Bastard Sword'), true, { runes: { strikingRune: 'greaterStriking' } })).toBe('1d12');
        expect(getGripWeaponDamage(fighter, { ...weapon('Longsword'), damage: '3' }, true)).toBe('3');
    });
    it('Humble Strikes (Esemplare): un passo in piu\' sulle armi semplici, anche nella presa (bastone d4 / two-hand d8 -> d6 / d10)', () => {
        const exemplar = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdBySpecName('Exemplar')!, level: 1 } as Character);
        const staff = weapon('Staff');
        expect(getGripWeaponDamage(exemplar, staff, false)).toBe('1d6');
        expect(getGripWeaponDamage(exemplar, staff, true)).toBe('1d10');
        expect(getGripWeaponDamage(fighter, staff, false)).toBe('1d4');
        expect(getGripWeaponDamage(fighter, staff, true)).toBe('1d8');
        // arma marziale: nessun passo
        expect(getGripWeaponDamage(exemplar, weapon('Longsword'), false)).toBe('1d8');
    });
    it('Studio del Magus, Albero Contorto: bastone d6 a una mano (d4 + passo), d8 a due', () => {
        const magus = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Magus')!.id, level: 5, classSpecializationId: 'study_twisting-tree' } as Character);
        expect(getGripWeaponDamage(magus, weapon('Staff'), false)).toBe('1d6');
        expect(getGripWeaponDamage(magus, weapon('Staff'), true)).toBe('1d8');
    });
    // Player Core, Increasing Die Size: «You can't increase your weapon damage die size more than once» (prima d10 con entrambi)
    it('Shield Warfare e Everstand Stance sul Boss dello scudo: d6, d8 con la posizione, d8 anche con entrambi', () => {
        const boss = weapon('Shield Boss');
        const shieldId = getShields()[0].id;
        const plain = build('Fighter', 1, [], { equippedShield: shieldId });
        const stance = build('Fighter', 1, ['Everstand Stance'], { equippedShield: shieldId, activeFighterStance: 'everstand-stance' });
        const both = build('Fighter', 1, ['Shield Warfare', 'Everstand Stance'], { equippedShield: shieldId, activeFighterStance: 'everstand-stance' });
        expect([plain, stance, both].map(c => getGripWeaponDamage(c, boss, false))).toEqual(['1d6', '1d8', '1d8']);
    });
    it('end to end: Vicious Swing con il Boss dello scudo in Everstand Stance tira dadi d8 (il dado mostrato), non d6', () => {
        const boss = weapon('Shield Boss');
        const c = build('Fighter', 1, ['Vicious Swing', 'Everstand Stance'], { equippedShield: getShields()[0].id, activeFighterStance: 'everstand-stance' });
        expect(calculateWeaponDamage(c, boss, false)).toMatch(/^1d8/);
        expect(modDice(mods(c, boss, 1), 'fighter:vicious-swing')).toBe('1d8');
    });
    it('end to end: senza passi di dado extra Vicious Swing resta quello della sola presa (come prima della modifica)', () => {
        const c = build('Fighter', 12, ['Vicious Swing']);
        expect(modDice(mods(c, weapon('Bastard Sword'), 2), 'fighter:vicious-swing')).toBe('2d12');
        expect(modDice(mods(c, weapon('Bastard Sword'), 1), 'fighter:vicious-swing')).toBe('2d8');
    });
});

describe('2) Rissoso (Ladro): il requisito sul dado guarda il dado con cui impugni l\'arma', () => {
    const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 5, classSpecializationId: 'racket_ruffian' } as Character);
    const sneak = (w: LoadedWeapon, hands?: 1 | 2) => modDice(mods(rogue, w, hands), 'rogue:sneak-attack:damage');
    it('Lancia (marziale, d8 di catalogo, d6 a una mano): attacco furtivo a una mano, non a due', () => {
        expect(sneak(weapon('Lance'), 1)).toBeDefined();
        expect(sneak(weapon('Lance'), 2)).toBeUndefined();
    });
    it('Katana (marziale, d6 di catalogo, two-hand d10): attacco furtivo a una mano, non a due', () => {
        expect(sneak(weapon('Katana'), 1)).toBeDefined();
        expect(sneak(weapon('Katana'), 2)).toBeUndefined();
    });
    it('arma semplice (limite d8) e arma senza tratti di presa: invariate con entrambe le prese', () => {
        for (const hands of [1, 2] as const) {
            expect(sneak(weapon('Club'), hands)).toBeDefined();
            expect(sneak(weapon('Longsword'), hands)).toBeUndefined();
        }
    });
    it('senza la presa data resta il dado di catalogo, come prima', () => {
        expect(sneak(weapon('Katana'))).toBeDefined();
        expect(sneak(weapon('Lance'))).toBeUndefined();
    });
    it('un\'arma finesse con un dado oltre il limite del Rissoso resta valida (regola standard): Elven Curve Blade, marziale d8', () => {
        const blade = weapon('Elven Curve Blade');
        expect(blade.traits).toContain('finesse');
        expect(blade.category).toBe('martial');
        expect(blade.damage).toBe('1d8'); // oltre il limite d6 delle marziali: senza la regola standard non potrebbe
        for (const hands of [1, 2] as const) expect(sneak(blade, hands), `${hands} mani`).toBeDefined();
        expect(sneak(blade)).toBeDefined();
    });
});

describe('3) Mated Birds con arma legata: il dado sempre attivo e\' quello della presa e dei passi', () => {
    const dagger = weapon('Dagger');
    const exemplarWith = (level: number) => {
        const c = createEmptyCharacter();
        c.classId = getClassIdBySpecName('Exemplar')!;
        c.level = level;
        c.feats = [{ featId: 'mated-birds-in-paired-flight', level: getImbueDef('mated-birds-in-paired-flight')?.level ?? 1, source: 'class' as const }];
        c.exemplarIkons = { selectedIkons: [IKON.blade, IKON.scar, IKON.sandals], activeIkon: IKON.scar };
        c.equipment = [{ id: dagger.id, instanceId: 'dag', name: dagger.name, bulk: 0, quantity: 1 }];
        const linked = setIkonWeaponItem(setImbue(c, 'mated-birds-in-paired-flight', IKON.blade), IKON.blade, 'dag');
        return { ...linked, activeToggles: ['rejoin-in-flight'] } as Character;
    };
    it('Pugnale (semplice, d4) con Humble Strikes: il dado extra e\' d6 con il dado della presa, d4 con quello grezzo', () => {
        const c = exemplarWith(10);
        const inHand = { ...dagger, instanceId: 'dag' };
        const raw = getClassFeatureStrikeDamage(c, { ...inHand, damageDice: 1 }).dice;
        // the very function the Weapons panel builds its strike weapon with (WeaponsPanel.handleOpenWeaponDiceBox)
        const strikeWeapon = getGripStrikeWeapon(c, inHand, false, { damageDice: 1, strikingBonus: 0 });
        expect(strikeWeapon.damage).toBe('1d6');
        const gripped = getClassFeatureStrikeDamage(c, strikeWeapon).dice;
        expect(raw.map(d => d.dice)).toEqual(['1d4']);
        expect(gripped.map(d => d.dice)).toEqual(['1d6']);
    });
});
