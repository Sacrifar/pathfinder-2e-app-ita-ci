import { describe, it, expect } from 'vitest';
import { fatalRuleDice } from './weaponCriticalDamage';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { collectSituationalEffects, getAppliedDamageDice, getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import {
    IKON, getExemplarCritThreshold, getExemplarRollModifiers, getExemplarImmanenceBuffs, getExemplarImmanenceResistances, getExemplarStrikeEffects, getImmanentIkonId,
} from './exemplarImmanence';
import { setImbue, setIkonWeaponItem, setSparkCastOut, sparkTranscend, shiftImmanence, setEpithetUsed, clearEpithetUsed, getEnergizedSparkTraits, setEpithetEnergizedChoice, getImbueDef } from './exemplarSpark';
import { getEpithetTranscendenceEffects } from './exemplarEpithets';
import { ancestries } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { applyWeaponCustomOptions } from './weaponCustomOptions';
import { getCharacterReach, getStrikeReach } from './strikeReach';
import { localizeSourceName } from './sourceNameLabel';
import { formatRollAtoms } from './rollAtomLabel';
import { generalPanelModifiers } from './weaponOptionalModifiers';
import { getIkonById } from './exemplarIkons';
import { getEffectiveConditions } from './conditionModifiers';
import { getWeaponDamageParts } from './pf2e-math';

function exemplar(level: number, ikons: string[], active: string, feats: string[] = []): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = level;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    // livello della voce = livello in cui il talento e' stato preso (di norma quello del talento stesso)
    c.feats = feats.map(featId => ({ featId, level: getImbueDef(featId)?.level ?? 1, source: 'class' as const }));
    c.exemplarIkons = { selectedIkons: ikons, activeIkon: active };
    // Lo zaino: un legame e' l'instanceId di una voce che l'«Usage» dell'ikon ammette (qui uguale al nome corto usato nei Colpi di prova)
    c.equipment = OWNED.map(([name, instanceId]) => ({ id: getWeapons().find(w => w.name === name)!.id, instanceId, name, bulk: 0, quantity: 1 }));
    return c;
}
const OWNED = [['Longbow', 'longbow'], ['Dagger', 'dagger'], ['Longsword', 'sword'], ['Battle Axe', 'axe'], ['Light Hammer', 'hammer'], ['Spear', 'spear']];
const toggle = (c: Character, ...atoms: string[]): Character => ({ ...c, activeToggles: atoms });
const bow = { id: 'longbow', instanceId: 'longbow', name: 'Longbow', traits: [], range: 100 as number | null, damageDice: 2, damage: '1d8' };
const dagger = { id: 'dagger', instanceId: 'dagger', name: 'Dagger', traits: ['thrown-10'], range: 10, damageDice: 1, damage: '1d4' };
const sword = { ...bow, id: 'sword', instanceId: 'sword', name: 'Longsword', range: null };
const axe = { ...sword, id: 'axe', instanceId: 'axe', name: 'Battle Axe' };

describe('exemplar ikon immanence: stats', () => {
    it('Thousand-League Sandals: +10 status Speed only while the spark is in the ikon', () => {
        const base = exemplar(5, [IKON.sandals, IKON.scar, IKON.blade], IKON.sandals);
        const on = recalculateCharacter(base);
        const castOut = recalculateCharacter(setSparkCastOut(base, true));
        const other = recalculateCharacter({ ...base, exemplarIkons: { ...base.exemplarIkons!, activeIkon: IKON.scar } });
        expect(on.speed.land - castOut.speed.land).toBe(10);
        expect(other.speed.land).toBe(castOut.speed.land);
    });
    it('Scar of the Survivor: +1 status Fortitude buff, rebuilt without duplicates', () => {
        const c = recalculateCharacter(recalculateCharacter(exemplar(3, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar)));
        const buffs = (c.buffs ?? []).filter(b => b.source === 'exemplar-ikon-immanence');
        expect(buffs.map(b => [b.selector, b.bonus, b.type])).toEqual([['fortitude', 1, 'status']]);
        const moved = recalculateCharacter(shiftImmanence(c, IKON.sandals));
        expect((moved.buffs ?? []).filter(b => b.selector === 'fortitude')).toHaveLength(0);
    });
    it('Gaze Sharp as Steel: +1 Perception always, +2 AC against ranged attacks only as an optional AC modifier', () => {
        const c = recalculateCharacter(exemplar(3, [IKON.gaze, IKON.scar, IKON.blade], IKON.gaze));
        expect(getExemplarImmanenceBuffs(c).map(b => [b.selector, b.bonus, !!b.condition])).toEqual([['perception', 1, false], ['ac', 2, true]]);
        expect(getOptionalRollModifiers(c, 'ac').map(m => m.bonus)).toContain(2);
    });
    it('Mirrored Aegis +1 AC, Victor\'s Wreath +1 attack, Bands +1 Will and mental resistance (half level)', () => {
        const aegis = exemplar(6, [IKON.aegis, IKON.wreath, IKON.bands, IKON.blade], IKON.aegis);
        expect(getExemplarImmanenceBuffs(aegis).map(b => [b.selector, b.bonus])).toEqual([['ac', 1]]);
        expect(getExemplarImmanenceBuffs({ ...aegis, exemplarIkons: { ...aegis.exemplarIkons!, activeIkon: IKON.wreath } }).map(b => b.selector)).toEqual(['attack']);
        const bands = recalculateCharacter({ ...aegis, exemplarIkons: { ...aegis.exemplarIkons!, activeIkon: IKON.bands } });
        expect(getExemplarImmanenceBuffs(bands).map(b => b.selector)).toEqual(['will']);
        expect(bands.resistances?.find(r => r.type === 'mental')?.value).toBe(3);
    });
    it('Skin Hard as Horn / Pelt: resistance of half level to the daily choice, not against critical hits', () => {
        let c = exemplar(8, [IKON.skin, IKON.pelt, IKON.blade], IKON.skin);
        expect(getExemplarImmanenceResistances(c)).toEqual([]);
        c = { ...c, exemplarIkons: { ...c.exemplarIkons!, dailyChoices: { [IKON.skin]: 'slashing', [IKON.pelt]: 'fire' } } };
        const skin = recalculateCharacter(c);
        const r = skin.resistances?.find(x => x.type === 'slashing');
        expect(r?.value).toBe(4);
        expect(r?.exceptions).toEqual(['critical hits']);
        const pelt = recalculateCharacter({ ...c, exemplarIkons: { ...c.exemplarIkons!, activeIkon: IKON.pelt } });
        expect(pelt.resistances?.find(x => x.type === 'fire')?.value).toBe(4);
        expect(pelt.resistances?.find(x => x.type === 'slashing')).toBeUndefined();
    });
    it('Skybearer\'s Belt: +1 circumstance to Athletics only as an optional modifier', () => {
        const c = recalculateCharacter(exemplar(3, [IKON.belt, IKON.scar, IKON.blade], IKON.belt));
        expect(getOptionalRollModifiers(c, 'skill-athletics').map(m => m.bonus)).toContain(1);
    });
});

describe('exemplar ikon immanence: weapon ikons', () => {
    it('linked weapon: spirit damage per weapon die is applied; another weapon gets nothing', () => {
        let c = exemplar(5, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade);
        c = setIkonWeaponItem(c, IKON.blade, 'sword');
        expect(getExemplarStrikeEffects(c, sword).flat).toEqual([{ name: "Gleaming Blade", value: 4, damageType: 'spirit' }]);
        expect(getExemplarStrikeEffects(c, dagger).flat).toEqual([]);
        expect(getExemplarStrikeEffects(setSparkCastOut(c, true), sword).flat).toEqual([]);
        // reaches the Strike damage the sheet rolls
        expect(getClassFeatureStrikeDamage(c, sword).flat.some(f => f.damageType === 'spirit' && f.value === 4)).toBe(true);
    });
    it('without a linked weapon the ikon damage is an optional tick, never always on', () => {
        const c = exemplar(5, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade);
        const e = getExemplarStrikeEffects(c, bow);
        expect(e.flat).toEqual([]);
        expect(e.optional.map(o => o.bonus)).toEqual([4]);
    });
    it('FL-5: la spunta dell\'ikon d\'arma non legata ha il nome in italiano (sourceIt), non «Gleaming Blade: +4 spirit»', () => {
        const c = exemplar(5, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade);
        const [m] = getExemplarStrikeEffects(c, bow).optional;
        expect(m.source).toBe('Gleaming Blade: +4 spirit');
        expect(m.sourceIt).toBe('Lama Scintillante: +4 spirituale');
        // il registro dei tiri (optionalRollStore `baseLabel`) legge `sourceIt` solo se la spunta ha `name === source`
        expect(m.name).toBe(m.source);
        // con la «splash» (Mani ...): il tipo di danno resta quello della spunta
        const splash = exemplar(5, [IKON.hands, IKON.scar, IKON.sandals], IKON.hands);
        const [s] = getExemplarStrikeEffects(splash, bow).optional;
        expect(s.source).toMatch(/\(splash\): \+2 spirit$/);
        expect(s.sourceIt).toMatch(/ \(da spargimento\): \+2 spirituale$/);
        expect(s.sourceIt).not.toMatch(/splash|spirit$/);
    });
    it('FL-5: le spunte condizionali degli ikon d\'arma (Impreparato, sotto metà PF, critico dell\'arco) hanno il testo italiano', () => {
        const optionals = (ikon: string, weapon: Parameters<typeof getExemplarStrikeEffects>[1]) =>
            getExemplarStrikeEffects(setIkonWeaponItem(exemplar(5, [ikon, IKON.scar, IKON.sandals], ikon), ikon, weapon.instanceId), weapon).optional;
        const offguard = optionals(IKON.sheath, dagger).find(o => o.id.endsWith(':offguard'))!;
        // la condizione e il critico non stanno nell'etichetta: li aggiunge la riga della spunta (spunteCondizioneUnaVolta.test.tsx)
        expect(offguard.sourceIt).toMatch(/^.+: \+1 spirituale$/);
        const half = optionals(IKON.barrow, sword).find(o => o.id.endsWith(':half'))!;
        expect(half.sourceIt).toMatch(/^.+: \+4 spirituale$/);
        const crit = optionals(IKON.bow, bow).find(o => o.id.endsWith(':crit'))!;
        expect(crit.sourceIt).toMatch(/^.+: 2d4 invece di 2$/);
        for (const o of [offguard, half, crit]) expect(o.sourceIt).not.toMatch(/target|critical|instead|spirit\b/);
    });
    it('Mortal Harvest: the persistent spirit damage is a reminder with the number (2 dice: 2, doubled on a critical hit: 4), never in the roll total', () => {
        let c = exemplar(5, [IKON.harvest, IKON.scar, IKON.sandals], IKON.harvest);
        const check = (weapon: typeof bow) => {
            const [m, ...rest] = getExemplarStrikeEffects(c, weapon).optional;
            expect(rest).toHaveLength(0);
            // no value, no dice, no damage type: nothing for the total (a «spirit persistent» type used to be added); it applies on every Strike
            // (no `critical` flag) and the critical hit doubles it: the doubled number is in the text
            expect([m.bonus, m.dice, m.damageType, m.critical]).toEqual([0, undefined, undefined, undefined]);
            expect(m.degreeNote).toBe("+2 persistent spirit damage (4 on a critical hit), taken at the end of the target's turns: not part of this roll's total");
            expect(m.degreeNoteIt).toContain('+2 danni spirituali persistenti (4 con un colpo critico)');
        };
        check(bow);
        // linked weapon: persistent damage is still a reminder, never always on
        c = setIkonWeaponItem(c, IKON.harvest, 'axe');
        expect(getExemplarStrikeEffects(c, axe).flat).toEqual([]);
        check(axe);
    });
    it('Barrow\'s Edge and Shadow Sheath add their conditional extra as an optional modifier', () => {
        let c = exemplar(5, [IKON.barrow, IKON.sheath, IKON.scar], IKON.barrow);
        c = setIkonWeaponItem(c, IKON.barrow, 'sword');
        const e = getExemplarStrikeEffects(c, sword);
        expect(e.flat[0].value).toBe(2);
        expect(e.optional.map(o => o.bonus)).toEqual([4]);
        const s = getExemplarStrikeEffects({ ...c, exemplarIkons: { ...c.exemplarIkons!, activeIkon: IKON.sheath } }, dagger);
        expect(s.optional.length).toBeGreaterThan(0);
    });
    it('Mated Birds: the rejoin-in-flight toggle adds one weapon die to the linked thrown weapon', () => {
        let c = exemplar(10, [IKON.blade, IKON.scar, IKON.sandals], IKON.scar, ['mated-birds-in-paired-flight']);
        c = setIkonWeaponItem(setImbue(c, 'mated-birds-in-paired-flight', IKON.blade), IKON.blade, 'dagger');
        expect(getExemplarStrikeEffects(c, dagger).dice).toEqual([]);
        const linked = getExemplarStrikeEffects(toggle(c, 'rejoin-in-flight'), dagger).dice;
        expect(linked).toEqual([{ name: 'Mated Birds in Paired Flight', dice: '1d4', damageType: undefined, weaponDie: true }]);
        expect(fatalRuleDice(linked, 8).map(d => d.dice)).toEqual(['1d8']);
        // a weapon without thrown, or another weapon, gets nothing
        expect(getExemplarStrikeEffects(toggle(c, 'rejoin-in-flight'), { ...dagger, traits: [] }).dice).toEqual([]);
        expect(getExemplarStrikeEffects(toggle(c, 'rejoin-in-flight'), { ...dagger, instanceId: 'spear' }).dice).toEqual([]);
        // not owned below its level
        expect(getExemplarStrikeEffects(toggle({ ...c, level: 9 }, 'rejoin-in-flight'), dagger).dice).toEqual([]);
    });
    it('Eternity-Incinerating Blaze: burn-out-of-time adds 3d8 spirit + 3d8 void', () => {
        let c = exemplar(18, [IKON.blade, IKON.scar, IKON.sandals], IKON.scar, ['eternity-incinerating-blaze']);
        c = setIkonWeaponItem(setImbue(c, 'eternity-incinerating-blaze', IKON.blade), IKON.blade, 'sword');
        expect(getExemplarStrikeEffects(c, sword).dice).toEqual([]);
        const on = getExemplarStrikeEffects(toggle(c, 'burn-out-of-time'), sword).dice;
        expect(on.map(d => [d.dice, d.damageType])).toEqual([['3d8', 'spirit'], ['3d8', 'void']]);
    });
    it('Infinite Blades: heaven-rains-an-ending gives the -2 ranged attack modifier; the ugly generic tick is hidden', () => {
        let c = recalculateCharacter(exemplar(14, [IKON.bow, IKON.scar, IKON.sandals], IKON.scar, ['infinite-blades-celestial-arrow', 'eternity-incinerating-blaze']));
        c = setIkonWeaponItem(setImbue(c, 'infinite-blades-celestial-arrow', IKON.bow), IKON.bow, 'longbow');
        const on = toggle(c, 'heaven-rains-an-ending');
        expect(getExemplarStrikeEffects(on, bow).optional.map(o => [o.bonus, o.selectors[0]])).toContainEqual([-2, 'ranged-attack']);
        expect(getExemplarStrikeEffects(on, { ...bow, range: null }).optional.some(o => o.selectors[0] === 'ranged-attack')).toBe(false);
        expect(listOptionalRollModifiers(on).some(m => m.conditions.some(a => a.startsWith('item:tag:physical-ikon:')))).toBe(false);
    });
    it('Branched Tree of Pain: a natural 19 counts as a critical on the linked piercing/slashing weapon while the spark is in the ikon', () => {
        let c = exemplar(18, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade, ['branched-tree-of-pain']);
        c = setIkonWeaponItem(setImbue(c, 'branched-tree-of-pain', IKON.blade), IKON.blade, 'sword');
        expect(getExemplarCritThreshold(c, { instanceId: 'sword', damageType: 'piercing' })).toBe(19);
        expect(getExemplarCritThreshold(c, { instanceId: 'sword', damageType: 'bludgeoning' })).toBeUndefined();
        expect(getExemplarCritThreshold(c, { instanceId: 'dagger', damageType: 'piercing' })).toBeUndefined();
        expect(getExemplarCritThreshold(setSparkCastOut(c, true), { instanceId: 'sword', damageType: 'piercing' })).toBeUndefined();
        expect(getExemplarCritThreshold({ ...c, level: 17 }, { instanceId: 'sword', damageType: 'piercing' })).toBeUndefined();
    });
    it('Branched Tree of Pain: usa il livello della voce del talento (preso a 20, inattivo a 19)', () => {
        let c = exemplar(20, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade, ['branched-tree-of-pain']);
        c.feats = c.feats.map(f => ({ ...f, level: 20 }));
        c = setIkonWeaponItem(setImbue(c, 'branched-tree-of-pain', IKON.blade), IKON.blade, 'sword');
        const w = { instanceId: 'sword', damageType: 'piercing' };
        expect(getExemplarCritThreshold(c, w)).toBe(19);
        expect(getExemplarCritThreshold({ ...c, level: 19 }, w)).toBeUndefined();
        // la voce e le scelte restano: risalendo a 20 torna attivo
        expect(getExemplarCritThreshold({ ...c, level: 20 }, w)).toBe(19);
    });
    it('Restless as the Tide: critical splash equal to the weapon dice, as an optional critical modifier', () => {
        const c = { ...exemplar(7, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), exemplarEpithets: { dominion: 'restless-as-the-tide' } };
        const opt = getExemplarStrikeEffects(c, bow).optional.find(o => o.id.includes('restless'));
        expect(opt).toMatchObject({ bonus: 2, critical: true, damageType: 'bludgeoning' });
        expect(getExemplarStrikeEffects({ ...c, level: 6 }, bow).optional.some(o => o.id.includes('restless'))).toBe(false);
    });
});

describe('exemplar spark actions and epithets', () => {
    it('Spark Transcendence casts the spark out and readies the epithets; Shift Immanence puts it back', () => {
        let c = exemplar(3, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar);
        expect(getImmanentIkonId(c)).toBe(IKON.scar);
        c = sparkTranscend(c);
        expect(getImmanentIkonId(c)).toBeUndefined();
        expect(c.exemplarIkons).toMatchObject({ sparkCastOut: true, epithetReady: true, transcendedIkon: IKON.scar });
        expect(sparkTranscend(c)).toBe(c);
        c = shiftImmanence(c, IKON.sandals);
        expect(getImmanentIkonId(c)).toBe(IKON.sandals);
        expect(c.exemplarIkons?.epithetReady).toBe(false);
        expect(shiftImmanence(c, 'not-selected')).toBe(c);
    });
    it('epithet effects carry the character numbers', () => {
        const c = { ...exemplar(15, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), exemplarEpithets: { root: 'the-radiant', dominion: 'dancer-in-the-seasons', sovereignty: 'healer-of-the-world' } };
        const eff = getEpithetTranscendenceEffects(c);
        expect(eff.find(e => e.id === 'the-radiant')?.summary).toContain('32 HP');
        expect(eff.find(e => e.id === 'dancer-in-the-seasons')?.selfTempHp).toBe(7);
        expect(eff.find(e => e.id === 'healer-of-the-world')?.summary).toContain('10 temporary HP');
        expect(getEpithetTranscendenceEffects({ ...c, level: 2 })).toEqual([]);
        expect(setEpithetUsed(c, 'the-radiant', true).exemplarIkons?.epithetUsed).toEqual({ 'the-radiant': true });
        expect(clearEpithetUsed(setEpithetUsed(c, 'the-radiant', true)).exemplarIkons?.epithetUsed).toEqual({});
    });
    it('a dominion epithet grants Energized Spark with the chosen trait', () => {
        let c: Character = { ...exemplar(7, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), exemplarEpithets: { dominion: 'whose-cry-is-thunder' } };
        expect(getEnergizedSparkTraits(c)).toEqual([]);
        c = setEpithetEnergizedChoice(c, 'electricity');
        expect(getEnergizedSparkTraits(c)).toEqual(['electricity']);
        expect(getEnergizedSparkTraits(setEpithetEnergizedChoice(c, 'fire'))).toEqual([]);
        expect(getEnergizedSparkTraits({ ...c, level: 6 })).toEqual([]);
    });
});

describe('Warped by Rage and transcendence modifiers', () => {
    it('Distorto dalla Furia, Maldestro 1 al danno Des del Thief senza cumulo', () => {
        const base = exemplar(12, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['warped-by-rage']);
        const c = recalculateCharacter(setImbue({ ...base, variantRules: { ...base.variantRules, dualClass: true },
            secondaryClassId: getClassIdByName('Rogue')!, secondaryClassSpecializationId: 'racket_thief',
        }, 'warped-by-rage', IKON.scar));
        const pg = { ...c, abilityScores: { ...c.abilityScores, str: 10, dex: 18 } };
        const arma = getWeapons().find(w => w.name === 'Rapier')!;
        expect.soft(getEffectiveConditions(pg)).toContainEqual(expect.objectContaining({ id: 'clumsy', value: 1 }));
        expect.soft(getWeaponDamageParts(pg, arma)).toMatchObject({ abilityKind: 'dexterity', buffs: -1 });
        expect(getWeaponDamageParts({ ...pg, conditions: [{ id: 'clumsy', value: 2 }] }, arma)?.buffs).toBe(-2);
        expect(getWeaponDamageParts({ ...pg, exemplarIkons: { ...pg.exemplarIkons!, warpedForgone: true } }, arma)?.buffs).toBe(0);
    });
    it('Warped by Rage: +4 status melee damage and -1 Dex-based penalties while the spark is in the imbued ikon; forgo switches it off', () => {
        let c = exemplar(12, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['warped-by-rage']);
        c = setImbue(c, 'warped-by-rage', IKON.scar);
        const melee = { id: 'sword', name: 'Sword', traits: [], range: null, damageDice: 1, damage: '1d8' };
        expect(getExemplarStrikeEffects(c, melee).flat).toContainEqual({ name: 'Warped by Rage (Enlarge)', value: 4, bonusType: 'status' });
        expect(getExemplarStrikeEffects(c, bow).flat.some(f => f.value === 4)).toBe(false);
        const r = recalculateCharacter(c);
        expect(getEffectiveConditions(r)).toContainEqual(expect.objectContaining({ id: 'clumsy', value: 1 }));
        expect(r.buffs?.some(b => b.id.includes('warped-by-rage'))).toBeFalsy();
        const forgone = { ...c, exemplarIkons: { ...c.exemplarIkons!, warpedForgone: true } };
        expect(getExemplarStrikeEffects(forgone, melee).flat).toEqual([]);
        expect(getExemplarStrikeEffects(setSparkCastOut(c, true), melee).flat).toEqual([]);
        expect(getExemplarStrikeEffects({ ...c, level: 11 }, melee).flat).toEqual([]);
    });
    it('Warped by Rage uses the level of the feat entry: taken at 14, inactive at 13 (choice kept), active again at 14', () => {
        let c = exemplar(14, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['warped-by-rage']);
        c.feats = c.feats.map(f => ({ ...f, level: 14 }));
        c = setImbue(c, 'warped-by-rage', IKON.scar);
        const melee = { id: 'sword', name: 'Sword', traits: [], range: null, damageDice: 1, damage: '1d8' };
        expect(getExemplarStrikeEffects(c, melee).flat).toContainEqual({ name: 'Warped by Rage (Enlarge)', value: 4, bonusType: 'status' });
        const down = { ...c, level: 13 };
        expect(getExemplarStrikeEffects(down, melee).flat).toEqual([]);
        expect(getEffectiveConditions(down).some(x => x.id === 'clumsy')).toBe(false);
        expect(getEffectiveConditions(c).some(x => x.id === 'clumsy')).toBe(true);
        expect(down.exemplarIkons?.imbues?.['warped-by-rage']).toBe(IKON.scar);
        expect(getExemplarStrikeEffects({ ...down, level: 14 }, melee).flat).toContainEqual({ name: 'Warped by Rage (Enlarge)', value: 4, bonusType: 'status' });
    });
    it('after a Transcendence the Gaze (precision dice) and Bands (Break Free) give optional modifiers', () => {
        let c = exemplar(10, [IKON.gaze, IKON.bands, IKON.blade], IKON.gaze);
        expect(getExemplarStrikeEffects(c, bow).optional.some(o => o.id.includes('gaze'))).toBe(false);
        c = sparkTranscend(c);
        expect(getExemplarStrikeEffects(c, bow).optional.find(o => o.id.includes('gaze'))?.dice).toBe('2d6');
        let b = sparkTranscend(exemplar(3, [IKON.gaze, IKON.bands, IKON.blade], IKON.bands));
        expect(getExemplarRollModifiers(b)[0]).toMatchObject({ bonus: 2, selectors: ['skill-athletics', 'skill-acrobatics'] });
        expect(listOptionalRollModifiers(b).some(m => m.id === 'exemplar:transcend:break-free')).toBe(true);
        b = shiftImmanence(b, IKON.gaze);
        expect(getExemplarRollModifiers(b)).toEqual([]);
    });
});

describe('Exemplar grants and generic toggles', () => {
    it('Shield Block is granted by the class and removed when the class changes', () => {
        const c = recalculateCharacter(exemplar(1, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar));
        expect(c.feats?.some(f => f.featId === 'shield-block' && f.grantedBy === 'class:exemplar:shield-block')).toBe(true);
        expect(recalculateCharacter(c).feats?.filter(f => f.featId === 'shield-block')).toHaveLength(1);
        const other = recalculateCharacter({ ...c, classId: getClassIdByName('Fighter')! });
        expect(other.feats?.some(f => f.grantedBy === 'class:exemplar:shield-block')).toBe(false);
        const already = recalculateCharacter({ ...exemplar(1, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), feats: [{ featId: 'shield-block', level: 1, source: 'general' }] });
        expect(already.feats?.filter(f => f.featId === 'shield-block')).toHaveLength(1);
    });
    it('Mated Birds can be imbued in two separate weapon ikons: either linked weapon gets the die', () => {
        let c = exemplar(10, [IKON.blade, IKON.breaker, IKON.scar], IKON.scar, ['mated-birds-in-paired-flight']);
        c = setIkonWeaponItem(setIkonWeaponItem(setImbue(setImbue(c, 'mated-birds-in-paired-flight', IKON.blade), 'mated-birds-in-paired-flight:2', IKON.breaker), IKON.blade, 'dagger'), IKON.breaker, 'hammer');
        const on = toggle(c, 'rejoin-in-flight');
        expect(getExemplarStrikeEffects(on, dagger).dice).toHaveLength(1);
        expect(getExemplarStrikeEffects(on, { ...dagger, instanceId: 'hammer' }).dice).toHaveLength(1);
        expect(getExemplarStrikeEffects(on, { ...dagger, instanceId: 'spear' }).dice).toHaveLength(0);
    });
    it('il pannello ignora le vecchie impressioni dopo il cambio di classe e le ritrova con la seconda classe attiva', () => {
        const feat = 'mated-birds-in-paired-flight';
        const old = setIkonWeaponItem(setImbue(exemplar(20, [IKON.blade], IKON.blade, [feat]), feat, IKON.blade), IKON.blade, 'dagger');
        const changed = { ...old, classId: getClassIdByName('Fighter')!, secondaryClassId: old.classId,
            feats: [{ featId: 'exemplar-dedication', level: 2, source: 'class' as const, choices: [IKON.hands] }, ...old.feats] };
        for (const dualClass of [false, true, false]) {
            const c = recalculateCharacter({ ...changed, variantRules: { ...changed.variantRules, dualClass } });
            expect(collectSituationalEffects(c).groups.some(g => g.toggle === 'rejoin-in-flight')).toBe(dualClass);
            expect(getExemplarStrikeEffects(toggle(c, 'rejoin-in-flight'), dagger).dice).toHaveLength(dualClass ? 1 : 0);
            expect(c.exemplarIkons?.imbues?.[feat]).toBe(IKON.blade);
        }
    });

    it('ST2: Rejoin in Flight, Burn out of Time and Heaven Rains an Ending have their switch in the situational panel, and it drives the Strike dice', () => {
        let c = exemplar(18, [IKON.blade, IKON.scar, IKON.sandals], IKON.scar, ['mated-birds-in-paired-flight', 'eternity-incinerating-blaze', 'infinite-blades-celestial-arrow']);
        c = setIkonWeaponItem(setImbue(setImbue(setImbue(c, 'mated-birds-in-paired-flight', IKON.blade), 'eternity-incinerating-blaze', IKON.blade), 'infinite-blades-celestial-arrow', IKON.blade), IKON.blade, 'dagger');
        const panel = (x: Character) => collectSituationalEffects(recalculateCharacter(x)).groups;
        expect(panel(c).map(g => [g.toggle, g.on]).filter(([t]) => ['rejoin-in-flight', 'burn-out-of-time', 'heaven-rains-an-ending'].includes(String(t))).sort())
            .toEqual([['burn-out-of-time', false], ['heaven-rains-an-ending', false], ['rejoin-in-flight', false]]);
        // the panel's switch is the one exemplarImmanence reads: one row each, no duplicate
        const on = panel(toggle(c, 'rejoin-in-flight', 'burn-out-of-time'));
        expect(on.filter(g => g.toggle === 'rejoin-in-flight')).toHaveLength(1);
        expect(on.find(g => g.toggle === 'rejoin-in-flight')?.on).toBe(true);
        expect(getExemplarStrikeEffects(toggle(c, 'rejoin-in-flight', 'burn-out-of-time'), dagger).dice.map(d => d.dice)).toEqual(['1d4', '3d8', '3d8']);
        // without the feats no switch (nothing to turn on)
        const bare = exemplar(18, [IKON.blade, IKON.scar, IKON.sandals], IKON.scar);
        expect(panel(bare).some(g => ['rejoin-in-flight', 'burn-out-of-time', 'heaven-rains-an-ending'].includes(g.toggle))).toBe(false);
    });
    it('ST2: Fracture Mountains (Titan\'s Breaker) replaces the immanence number with 4/6/8 plus 1/2/3 weapon dice, with its switch in the panel', () => {
        const mk = (level: number, link = true, spark = true): Character => {
            let c = exemplar(level, [IKON.breaker, IKON.scar, IKON.sandals], IKON.breaker);
            if (link) c = setIkonWeaponItem(c, IKON.breaker, 'hammer');
            return spark ? c : sparkTranscend(c);
        };
        const sw = { ...sword, id: 'hammer', instanceId: 'hammer', name: 'Light Hammer', damageDice: 2 };
        const dice = (c: Character) => getExemplarStrikeEffects(c, sw);
        // without the switch: the plain immanence, 2 spirit per weapon die (2 dice -> 4)
        expect(dice(mk(10)).flat.map(f => f.value)).toEqual([4]);
        expect(dice(mk(10)).dice).toEqual([]);
        for (const [level, flat, n] of [[5, 4, 1], [10, 6, 2], [18, 8, 3]] as const) {
            const e = dice(toggle(mk(level), 'fracture-mountains'));
            expect(e.flat.map(f => [f.value, f.damageType]), `L${level}`).toEqual([[flat, 'spirit']]);
            expect(e.dice.map(d => [d.dice, d.damageType]), `L${level}`).toEqual([[`${n}d8`, 'spirit']]);
            expect(fatalRuleDice(e.dice, 12).map(d => [d.dice, d.damageType])).toEqual([[`${n}d12`, 'spirit']]);
        }
        // the action expels the spark: the Strike of the action still gets it
        expect(dice(toggle(mk(10, true, false), 'fracture-mountains')).flat.map(f => f.value)).toEqual([6]);
        // a ranged weapon never (melee Strike), an unlinked weapon only as ticks
        expect(getExemplarStrikeEffects(toggle(mk(10), 'fracture-mountains'), bow).dice).toEqual([]);
        expect(dice(toggle(mk(10, false), 'fracture-mountains')).optional.map(o => o.id)).toEqual(expect.arrayContaining(['exemplar:fracture-mountains:flat', 'exemplar:fracture-mountains:dice']));
        // the switch is in the panel
        const g = collectSituationalEffects(recalculateCharacter(mk(10))).groups.filter(x => x.toggle === 'fracture-mountains');
        expect(g).toHaveLength(1);
        expect(collectSituationalEffects(recalculateCharacter(exemplar(10, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar))).groups.some(x => x.toggle === 'fracture-mountains')).toBe(false);
    });
    it('ST2: Flowing Spirit Strike (Gleaming Blade): -2 on the second Strike unless agile, switch in the panel', () => {
        const c = setIkonWeaponItem(exemplar(10, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade), IKON.blade, 'sword');
        const pen = (x: Character, w: Omit<typeof sword, 'traits'> & { traits: string[] } = sword) => getExemplarStrikeEffects(x, w).optional.filter(o => o.id === 'exemplar:flowing-spirit-strike:second').map(o => [o.bonus, o.selectors[0]]);
        expect(pen(c)).toEqual([]);
        expect(pen(toggle(c, 'flowing-spirit-strike'))).toEqual([[-2, 'attack']]);
        expect(pen(toggle(c, 'flowing-spirit-strike'), { ...sword, traits: ['agile'] })).toEqual([]);
        expect(pen(toggle(c, 'flowing-spirit-strike'), { ...sword, instanceId: 'axe' })).toEqual([]);
        expect(collectSituationalEffects(recalculateCharacter(c)).groups.filter(x => x.toggle === 'flowing-spirit-strike')).toHaveLength(1);
    });
    it('QA g2 FL-2: the conditional immanence rows (Gaze, Spot, Belt) name the ikon and read in Italian, never the technical source or English conditions', () => {
        const it = (k: string) => k;
        for (const [ikon, key, conditionIt] of [
            [IKON.gaze, 'ac-ranged', 'contro gli attacchi a distanza'],
            [IKON.spot, 'ac-melee', 'contro gli attacchi in mischia (i nemici hanno −1 ai tiri per colpire in mischia contro di te)'],
            [IKON.belt, 'athletics', 'Disarmare, Lottare, Spingere o Sbilanciare (o i tiri salvezza per resistervi)'],
        ] as const) {
            const c = recalculateCharacter(exemplar(10, [ikon, IKON.scar, IKON.sandals], ikon));
            const m = listOptionalRollModifiers(c).find(o => o.id === `buff:exemplar-ikon-immanence:${ikon}:${key}`)!;
            expect(m, ikon).toBeDefined();
            const ikonDef = getIkonById(ikon)!;
            expect(m.source).toBe(`${ikonDef.name} (immanence)`);
            expect(m.sourceIt).toBe(`${ikonDef.nameIt} (immanenza)`);
            expect(formatRollAtoms(m.conditions, { t: it, language: 'it' }, m.source)).toBe(conditionIt);
        }
    });
    it('PR #447 review: an AC-only tick (Gaze immanence) is ticked under the AC, never also listed in the situational panel', () => {
        const c = recalculateCharacter(exemplar(10, [IKON.gaze, IKON.scar, IKON.sandals], IKON.gaze));
        const id = `buff:exemplar-ikon-immanence:${IKON.gaze}:ac-ranged`;
        expect(getOptionalRollModifiers(c, 'ac').map(m => m.id)).toContain(id);
        const panel = generalPanelModifiers(listOptionalRollModifiers(c));
        expect(panel.map(m => m.id)).not.toContain(id);
        expect(panel.filter(m => m.selectors.length > 0 && m.selectors.every(s => s === 'ac'))).toEqual([]);
    });
    it('QA g2 ST2: the -2 ticks of Flowing Spirit Strike and Heaven Rains an Ending say the effect, not only the source (label as OptionalModifierTicks draws it)', () => {
        const label = (m: { source: string; sourceIt?: string }, lang: 'it' | 'en') => (lang === 'it' && m.sourceIt ? m.sourceIt : localizeSourceName(m.source, lang));
        const blade = toggle(setIkonWeaponItem(exemplar(10, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade), IKON.blade, 'sword'), 'flowing-spirit-strike');
        const fl = getExemplarStrikeEffects(blade, sword).optional.find(o => o.id === 'exemplar:flowing-spirit-strike:second')!;
        expect(label(fl, 'it')).toMatch(/^Colpo dello Spirito Fluente: secondo Colpo, danno spirituale$/);
        expect(label(fl, 'en')).toBe('Flowing Spirit Strike: second Strike, spirit damage');
        let bowc = exemplar(14, [IKON.bow, IKON.scar, IKON.sandals], IKON.scar, ['infinite-blades-celestial-arrow']);
        bowc = toggle(setIkonWeaponItem(setImbue(bowc, 'infinite-blades-celestial-arrow', IKON.bow), IKON.bow, 'longbow'), 'heaven-rains-an-ending');
        const hr = getExemplarStrikeEffects(bowc, bow).optional.find(o => o.id === 'exemplar:feat:infinite-blades:attack')!;
        expect(label(hr, 'it')).toMatch(/: Colpo a distanza, danno spirituale$/);
        expect(label(hr, 'it')).not.toMatch(/Freccia Celeste/);
        expect(label(hr, 'en')).toBe('Heaven Rains an Ending: ranged Strike, spirit damage');
    });
    it('ST2: Flowing Spirit Strike and Heaven Rains an Ending turn the Strike\'s damage into spirit (War of Immortals rr. 2001, 1838), in the line and the roll data', () => {
        const strikes = (c: Character) => getEquippedStrikeItems({ ...c, equipment: c.equipment.map(e => ({ ...e, wielded: ['sword', 'longbow', 'axe'].includes(e.instanceId ?? '') ? { hands: 1 } : undefined })) } as Character, getWeapons());
        const pick = (c: Character, id: string) => strikes(c).find(i => (i as { instanceId?: string }).instanceId === id)!;
        const typeOf = (c: Character, id: string) => pick(c, id).weaponData.damageType;
        const text = (c: Character, id: string) => getStrikeLine(c, pick(c, id), { language: 'en', t: k => k }).damageText;
        let blade = setIkonWeaponItem(exemplar(10, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade), IKON.blade, 'sword');
        expect(typeOf(blade, 'sword')).toBe('slashing');
        blade = toggle(blade, 'flowing-spirit-strike');
        expect(typeOf(blade, 'sword')).toBe('spirit');
        expect(text(blade, 'sword')).toMatch(/spirit/);
        expect(text(blade, 'sword')).not.toMatch(/slashing/);
        // the other weapon (not the blade's) keeps its type
        expect(typeOf(blade, 'axe')).toBe('slashing');
        // Heaven Rains: only a ranged Strike, with the talent imbued
        let bowc = exemplar(14, [IKON.bow, IKON.scar, IKON.sandals], IKON.scar, ['infinite-blades-celestial-arrow']);
        bowc = setIkonWeaponItem(setImbue(bowc, 'infinite-blades-celestial-arrow', IKON.bow), IKON.bow, 'longbow');
        expect(typeOf(bowc, 'longbow')).toBe('piercing');
        expect(typeOf(toggle(bowc, 'heaven-rains-an-ending'), 'longbow')).toBe('spirit');
        expect(typeOf(toggle(bowc, 'heaven-rains-an-ending'), 'sword')).toBe('slashing');
        // NO weapon linked to the ikon: no Strike changes type (Foundry `item:tag:physical-ikon:<ikon>`), neither a weapon nor the Fist
        const unlinked = toggle(exemplar(10, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade), 'flowing-spirit-strike');
        expect(typeOf(unlinked, 'sword')).toBe('slashing');
        expect(typeOf(unlinked, 'axe')).toBe('slashing');
        const fist = strikes(blade).find(i => (i as { isFist?: boolean }).isFist);
        expect(fist?.weaponData.damageType).not.toBe('spirit');
        const unlinkedBow = toggle(setImbue(exemplar(14, [IKON.bow, IKON.scar, IKON.sandals], IKON.scar, ['infinite-blades-celestial-arrow']), 'infinite-blades-celestial-arrow', IKON.bow), 'heaven-rains-an-ending');
        expect(typeOf(unlinkedBow, 'longbow')).toBe('piercing');
    });
    it('ST2: the switches of Fracture Mountains and Flowing Spirit Strike need the spark in their ikon (or just cast out by that action)', () => {
        const rows = (c: Character) => collectSituationalEffects(recalculateCharacter(c)).groups.map(g => g.toggle);
        const has = (c: Character, t: string) => rows(c).includes(t);
        const spark = exemplar(10, [IKON.breaker, IKON.blade, IKON.scar], IKON.breaker);
        expect(has(spark, 'fracture-mountains')).toBe(true);
        // the spark is in another ikon: no row, and a switch left on does nothing
        expect(has(spark, 'flowing-spirit-strike')).toBe(false);
        const elsewhere = toggle(exemplar(10, [IKON.breaker, IKON.blade, IKON.scar], IKON.scar), 'fracture-mountains', 'flowing-spirit-strike');
        expect(has(elsewhere, 'fracture-mountains')).toBe(false);
        expect(getExemplarStrikeEffects(setIkonWeaponItem(elsewhere, IKON.breaker, 'hammer'), { ...sword, id: 'hammer', instanceId: 'hammer', name: 'Light Hammer' }).flat).toEqual([]);
        // just cast out by its own Transcendence: still there; moved on to another ikon (Shift Immanence): gone
        const cast = sparkTranscend(spark);
        expect(has(cast, 'fracture-mountains')).toBe(true);
        expect(has(shiftImmanence(cast, IKON.scar), 'fracture-mountains')).toBe(false);
        // cast out by the Transcendence of ANOTHER ikon (or no action): not this one
        expect(has({ ...spark, exemplarIkons: { ...spark.exemplarIkons!, sparkCastOut: true } }, 'fracture-mountains')).toBe(false);
    });
    it('ST2: Compliant Gold (passive, no switch): the Strike of the ikon weapon that already had reach gets +10 ft instead of +5, with the spark in the ikon (War of Immortals r. 1760)', () => {
        const base = exemplar(12, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade, ['compliant-gold']);
        const coil = getWeapons().find(w => w.name === 'Asp Coil')!;
        let c = { ...base, equipment: [...base.equipment, { id: coil.id, instanceId: 'coil', name: coil.name, bulk: 0, quantity: 1 }] } as Character;
        c = recalculateCharacter(setIkonWeaponItem(setImbue(c, 'compliant-gold', IKON.blade), IKON.blade, 'coil'));
        const reachOf = (x: Character, instanceId: string | undefined, traits: string[]) => getStrikeReach(x, { range: null, instanceId }, traits);
        // no switch in the panel (an always-on effect has no row there), the character's own reach is untouched
        expect(collectSituationalEffects(c).groups.map(g => g.toggle)).not.toContain('compliant-gold-extra-reach');
        expect(getCharacterReach(c)).toBe(5);
        // the Asp Coil has reach of its own: 5 + 10 = 15; an axe and the Fist stay at 5
        expect(reachOf(c, 'coil', coil.traits)).toBe(15);
        expect(reachOf(c, 'axe', [])).toBe(5);
        expect(reachOf(c, undefined, [])).toBe(5);
        // the Longsword linked to the ikon has no reach of its own: the immanence gives the trait, the usual +5 (10), not +10
        const plain = recalculateCharacter(setIkonWeaponItem(setImbue(base, 'compliant-gold', IKON.blade), IKON.blade, 'sword'));
        expect(reachOf(plain, 'sword', ['reach'])).toBe(10);
        // the spark is out of the ikon: the weapon keeps its own reach (10) with no extra
        expect(reachOf(recalculateCharacter(sparkTranscend(c)), 'coil', coil.traits)).toBe(10);
        // the talent is not imbued yet: no extra either
        expect(reachOf(recalculateCharacter(setIkonWeaponItem(setImbue(c, 'compliant-gold', undefined), IKON.blade, 'coil')), 'coil', coil.traits)).toBe(10);
    });
    it('Oro Compiacente aumenta reach-10 solo sulla spada legata, con una sola etichetta', () => {
        const base = exemplar(12, [IKON.blade, IKON.scar, IKON.sandals], IKON.blade, ['compliant-gold']);
        const c = recalculateCharacter(setIkonWeaponItem(setImbue(base, 'compliant-gold', IKON.blade), IKON.blade, 'sword'));
        const item = getEquippedStrikeItems({ ...c, equipment: c.equipment.map(e => e.instanceId === 'sword' ? { ...e, wielded: { hands: 1 } } : e) } as Character, getWeapons())
            .find(i => (i as { instanceId?: string }).instanceId === 'sword')!;
        const custom = { ...item, weaponData: { ...item.weaponData, traits: ['reach-10'] } };
        const line = (pg: Character) => getStrikeLine(pg, custom, { language: 'it', t: k => k });
        expect(line(c).traitBadges.map(b => b.key)).toEqual(['reach-15']);
        expect(line(c).reachFt).toBe(15);
        expect(line(sparkTranscend(c)).reachFt).toBe(10);
        expect(line({ ...c, level: 11 }).reachFt).toBe(10);
        expect(custom.weaponData.traits).toEqual(['reach-10']);
        const edited = { ...item, weaponData: applyWeaponCustomOptions(item.weaponData, { extraTraits: ['reach-10', 'Speciale'] }) };
        const badges = (pg: Character) => getStrikeLine(pg, edited, { language: 'it', t: k => k }).traitBadges.map(b => b.key);
        expect(badges(c)).toEqual(['custom-Speciale', 'versatile-p', 'reach-15']);
        expect(badges(sparkTranscend(c))).toEqual(['custom-reach-10', 'custom-Speciale', 'versatile-p']);
    });
    it('Vow of Mortal Defiance: the toggle adds 1d6 damage dice', () => {
        const base = recalculateCharacter(exemplar(14, [IKON.wreath, IKON.scar, IKON.blade], IKON.wreath, ['destined-victory', 'vow-of-mortal-defiance']));
        const on = recalculateCharacter(toggle(base, 'destined-victory', 'vow-of-mortal-defiance'));
        expect(getAppliedDamageDice(base).map(d => d.dice)).toEqual([]);
        expect(getAppliedDamageDice(on).map(d => d.dice)).toContain('1d6');
    });
});

describe('Leap the Falls: talenti concessi con immanenza', () => {
    it('Powerful Leap e Quick Jump solo con la scintilla nell ikon impresso, senza duplicati', async () => {
        const { ensureExemplarLeapFeats } = await import('./exemplarImmanence');
        const base = exemplar(10, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['leap-the-falls']);
        const imbued = setImbue(base, 'leap-the-falls', IKON.scar);
        const on = ensureExemplarLeapFeats(imbued);
        expect(on.feats.map(f => f.featId)).toEqual(expect.arrayContaining(['powerful-leap', 'quick-jump']));
        expect(ensureExemplarLeapFeats(on)).toBe(on);
        const off = ensureExemplarLeapFeats(setSparkCastOut(on, true));
        expect(off.feats.some(f => f.featId === 'powerful-leap')).toBe(false);
    });

    // Builder invariant: Leap the Falls taken at level 4 (a feat slot of level 4) grants nothing at level 3, and the granted skill
    // feats carry the level at which the source feat was taken, not a fixed 2.
    it('Leap the Falls preso al livello 4: a livello 3 non concede nulla, a livello 4 concede con livello 4', async () => {
        const { ensureExemplarLeapFeats } = await import('./exemplarImmanence');
        const taken = (level: number): Character => {
            const c = setImbue(exemplar(level, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['leap-the-falls']), 'leap-the-falls', IKON.scar);
            return { ...c, feats: c.feats.map(f => (f.featId === 'leap-the-falls' ? { ...f, level: 4 } : f)) };
        };
        const below = ensureExemplarLeapFeats(taken(3));
        expect(below.feats.some(f => f.featId === 'powerful-leap' || f.featId === 'quick-jump')).toBe(false);
        const at = ensureExemplarLeapFeats(taken(4));
        const granted = at.feats.filter(f => f.grantedBy === 'class:exemplar:leap-the-falls');
        expect(granted.map(f => f.featId).sort()).toEqual(['powerful-leap', 'quick-jump']);
        expect(granted.every(f => f.level === 4)).toBe(true);
        // going back down removes them again (recalculated from scratch)
        expect(ensureExemplarLeapFeats({ ...at, level: 3 }).feats.some(f => f.grantedBy === 'class:exemplar:leap-the-falls')).toBe(false);
    });

    // Reconciliation: the granted feats already exist, then the source feat changes level (moved to another slot) or the save is old.
    const LEAP = 'class:exemplar:leap-the-falls';
    const grantedLeap = (c: Character) => c.feats.filter(f => f.grantedBy === LEAP);
    const withLeapLevel = (c: Character, level: number): Character => ({ ...c, feats: c.feats.map(f => (f.featId === 'leap-the-falls' ? { ...f, level } : f)) });
    const imbuedAt = (level: number, leapLevel: number): Character =>
        withLeapLevel(setImbue(exemplar(level, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['leap-the-falls']), 'leap-the-falls', IKON.scar), leapLevel);

    it('Leap the Falls spostato dallo slot 4 allo slot 2 con personaggio a 3: i talenti concessi passano a livello 2 (attivi), senza doppioni', async () => {
        const { ensureExemplarLeapFeats } = await import('./exemplarImmanence');
        const atFour = ensureExemplarLeapFeats(imbuedAt(4, 4));
        expect(grantedLeap(atFour).map(f => f.level)).toEqual([4, 4]);
        const moved = ensureExemplarLeapFeats({ ...withLeapLevel(atFour, 2), level: 3 });
        expect(grantedLeap(moved).map(f => [f.featId, f.level]).sort()).toEqual([['powerful-leap', 2], ['quick-jump', 2]]);
        expect(moved.feats.filter(f => f.featId === 'powerful-leap' || f.featId === 'quick-jump')).toHaveLength(2);
        expect(ensureExemplarLeapFeats(moved)).toBe(moved);
    });

    it('Leap the Falls spostato piu\' in alto: a livello 3 i talenti concessi spariscono, a 4 tornano con livello 4', async () => {
        const { ensureExemplarLeapFeats } = await import('./exemplarImmanence');
        const atTwo = ensureExemplarLeapFeats(imbuedAt(3, 2));
        expect(grantedLeap(atTwo).map(f => f.level)).toEqual([2, 2]);
        const moved = ensureExemplarLeapFeats(withLeapLevel(atTwo, 4));
        expect(grantedLeap(moved)).toHaveLength(0);
        const back = ensureExemplarLeapFeats({ ...moved, level: 4 });
        expect(grantedLeap(back).map(f => f.level)).toEqual([4, 4]);
    });

    it('salvataggio vecchio con i talenti concessi a livello 1: dopo il ricalcolo il livello e\' quello del talento sorgente', async () => {
        const { ensureExemplarLeapFeats } = await import('./exemplarImmanence');
        const old = imbuedAt(5, 4);
        const stale: Character = { ...old, feats: [...old.feats, ...['powerful-leap', 'quick-jump'].map(featId => ({ featId, level: 1, source: 'bonus' as const, slotType: 'skill' as const, grantedBy: LEAP }))] };
        const out = ensureExemplarLeapFeats(stale);
        expect(grantedLeap(out).map(f => [f.featId, f.level]).sort()).toEqual([['powerful-leap', 4], ['quick-jump', 4]]);
        expect(ensureExemplarLeapFeats(out)).toBe(out);
    });
});

describe('concessioni: slug o _id Foundry, copia manuale a un livello piu\' alto (L-k)', () => {
    const SB = 'class:exemplar:shield-block';
    const leapC = (feats: Character['feats']): Character => {
        const base = setImbue(exemplar(2, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['leap-the-falls']), 'leap-the-falls', IKON.scar);
        return { ...base, feats: [...base.feats, ...feats] };
    };
    it('Shield Block salvato per _id: nessuna seconda voce concessa', async () => {
        const { ensureExemplarShieldBlock } = await import('./exemplarImmanence');
        const c = { ...exemplar(3, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), feats: [{ featId: 'jM72TjJ965jocBV8', level: 1, source: 'general' as const }] };
        const out = ensureExemplarShieldBlock(c);
        expect(out).toBe(c);
        expect(out.feats.filter(f => f.grantedBy === SB)).toHaveLength(0);
    });
    it('Shield Block preso a mano al livello 10: la concessione vale dal livello 1, la copia resta in elenco', async () => {
        const { ensureExemplarShieldBlock } = await import('./exemplarImmanence');
        const c = { ...exemplar(2, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), feats: [{ featId: 'shield-block', level: 10, source: 'general' as const }] };
        const out = ensureExemplarShieldBlock(c);
        expect(out.feats.filter(f => f.grantedBy === SB).map(f => f.level)).toEqual([1]);
        expect(out.feats.filter(f => f.featId === 'shield-block' && !f.grantedBy).map(f => f.level)).toEqual([10]);
        expect(ensureExemplarShieldBlock(out)).toBe(out);
    });
    it('Shield Block: una copia propria a livello 1 aggiunta dopo la concessione la sostituisce (nessun doppione attivo)', async () => {
        const { ensureExemplarShieldBlock } = await import('./exemplarImmanence');
        const granted = ensureExemplarShieldBlock(exemplar(2, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar));
        expect(granted.feats.some(f => f.grantedBy === SB)).toBe(true);
        const withOwn = { ...granted, feats: [...granted.feats, { featId: 'jM72TjJ965jocBV8', level: 1, source: 'general' as const }] };
        expect(ensureExemplarShieldBlock(withOwn).feats.filter(f => f.featId === 'shield-block' || f.featId === 'jM72TjJ965jocBV8')).toHaveLength(1);
    });
    it('Leap the Falls: Quick Jump gia\' preso per _id e Powerful Leap preso al 10 → concessi solo i mancanti al livello giusto', async () => {
        const { ensureExemplarLeapFeats } = await import('./exemplarImmanence');
        const onlyQuick = ensureExemplarLeapFeats(leapC([{ featId: 'ZBhvJ9O8MvBFAlhq', level: 2, source: 'skill' as const }]));
        expect(onlyQuick.feats.filter(f => f.grantedBy === 'class:exemplar:leap-the-falls').map(f => f.featId)).toEqual(['powerful-leap']);
        // copia manuale piu' in alto: la concessione vale gia' a livello 2 e la copia resta
        const high = ensureExemplarLeapFeats(leapC([{ featId: 'powerful-leap', level: 10, source: 'skill' as const }]));
        expect(high.feats.filter(f => f.grantedBy === 'class:exemplar:leap-the-falls').map(f => [f.featId, f.level]).sort()).toEqual([['powerful-leap', 2], ['quick-jump', 2]]);
        expect(high.feats.some(f => f.featId === 'powerful-leap' && !f.grantedBy && f.level === 10)).toBe(true);
        expect(ensureExemplarLeapFeats(high)).toBe(high);
    });
});

describe('4o ikon (Additional Ikon al 10) sotto il livello della voce: scintilla, Trascendenza, effetti (L-k correttivo)', () => {
    const fourth = (level: number, ikon: string): Character => {
        const c = exemplar(level, [IKON.scar, IKON.sandals, IKON.blade, ikon], ikon);
        return { ...c, feats: [{ featId: 'additional-ikon', level: 10, source: 'class' as const }] };
    };
    it('setActiveIkon e sparkTranscend rifiutano il 4o ikon a livello 9; a 10 funzionano', async () => {
        const { setActiveIkon } = await import('./exemplarIkons');
        const c9 = { ...fourth(9, IKON.gaze), exemplarIkons: { selectedIkons: [IKON.scar, IKON.sandals, IKON.blade, IKON.gaze], activeIkon: IKON.scar } };
        expect(setActiveIkon(c9, IKON.gaze)).toBe(c9);
        expect(setActiveIkon(c9, IKON.sandals).exemplarIkons?.activeIkon).toBe(IKON.sandals);
        // scintilla salvata sul 4o (presa a livello 10), poi livello 9: niente Trascendenza, immanenza spenta
        const saved = fourth(9, IKON.gaze);
        expect(sparkTranscend(saved)).toBe(saved);
        expect(getImmanentIkonId(saved)).toBeUndefined();
        const at10 = { ...saved, level: 10 };
        expect(getImmanentIkonId(at10)).toBe(IKON.gaze);
        expect(sparkTranscend(at10).exemplarIkons).toMatchObject({ sparkCastOut: true, transcendedIkon: IKON.gaze });
        expect(setActiveIkon(at10, IKON.gaze).exemplarIkons?.activeIkon).toBe(IKON.gaze);
    });
    it('Trascendenza gia\' usata sul 4o ikon: A Moment Unending e Break Free non valgono a livello 9, tornano a 10', () => {
        const withCast = (c: Character, ikon: string): Character => ({ ...c, exemplarIkons: { ...c.exemplarIkons!, sparkCastOut: true, transcendedIkon: ikon } });
        const gaze10 = withCast(fourth(10, IKON.gaze), IKON.gaze);
        expect(getExemplarStrikeEffects(gaze10, bow).optional.some(o => o.id.includes('gaze'))).toBe(true);
        expect(getExemplarStrikeEffects({ ...gaze10, level: 9 }, bow).optional.some(o => o.id.includes('gaze'))).toBe(false);
        const bands10 = withCast(fourth(10, IKON.bands), IKON.bands);
        expect(getExemplarRollModifiers(bands10)).toHaveLength(1);
        expect(getExemplarRollModifiers({ ...bands10, level: 9 })).toEqual([]);
    });
});
