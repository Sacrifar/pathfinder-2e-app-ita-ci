import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { applyClassSpecializationSelection } from './characterSelections';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { listOptionalRollModifiers } from './situationalEffects';
import { getOneShotOneKillDice } from './gunslingerDeeds';
import { parseFeatChoices } from './featChoiceParsing';
import { calculateDedicationAdditionalChoices } from './dedicationAnalyzer';
import { getSlingerPrecision } from './gunslingerPrecision';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { GUNSLINGER_WAYS } from './gunslingerWay';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getFeats } from '../data/pf2e-loader';
import { setSituationToggle } from './situationalToggles';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const gunslinger = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Gunslinger'), level, ...extra } as Character);

describe("Slinger's Precision", () => {
    it('adds +2 precision to non-repeating crossbows and 1d4 to non-repeating firearms', () => {
        const c = gunslinger(1);
        const crossbow = weapon('Hand Crossbow');
        const pistol = weapon('Flintlock Pistol');
        expect(crossbow.group).toBe('crossbow');
        expect(pistol.group).toBe('firearm');
        expect(getSlingerPrecision(c, crossbow)).toEqual({ flat: 2 });
        expect(getSlingerPrecision(c, pistol)).toEqual({ dice: '1d4' });
        expect(getClassFeatureStrikeDamage(c, crossbow).flat).toEqual([{ name: "Slinger's Precision", value: 2, bonusType: 'precision' }]);
        expect(getClassFeatureStrikeDamage(c, pistol).dice.map(d => d.dice)).toEqual(['1d4']);
    });
    it('upgrades to +3 / 1d6 with Gunslinging Legend (level 13)', () => {
        const c = gunslinger(13);
        expect(getSlingerPrecision(c, weapon('Hand Crossbow'))).toEqual({ flat: 3 });
        expect(getSlingerPrecision(c, weapon('Flintlock Pistol'))).toEqual({ dice: '1d6' });
    });
    it('does not apply to repeating weapons, other weapons or other classes', () => {
        const c = gunslinger(5);
        const repeating = getWeapons().find(w => w.group === 'crossbow' && w.traits.includes('repeating'));
        if (repeating) expect(getSlingerPrecision(c, repeating)).toBeUndefined();
        expect(getSlingerPrecision(c, weapon('Longsword'))).toBeUndefined();
        const fighter = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter'), level: 5 } as Character;
        expect(getSlingerPrecision(fighter, weapon('Flintlock Pistol'))).toBeUndefined();
    });
});

describe('Gunslinger Ways', () => {
    it('offers all six ways (incl. the Spellshot class archetype) in the builder', () => {
        const opts = getSpecializationsForClass(getClassIdByName('Gunslinger')!)[0].options;
        expect(opts.map(o => o.id).sort()).toEqual(['way_drifter', 'way_pistolero', 'way_sniper', 'way_spellshot', 'way_triggerbrand', 'way_vanguard']);
    });
    it('trains the way skill (Pistolero chooses, so nothing automatic)', () => {
        const expected: Record<string, string[]> = {
            way_drifter: ['acrobatics'], way_sniper: ['stealth'], way_vanguard: ['athletics'], way_triggerbrand: ['thievery'], way_spellshot: ['arcana'], way_pistolero: [],
        };
        for (const [id, skills] of Object.entries(expected)) {
            expect(getSpecializationTrainedSkills(gunslinger(1, { classSpecializationId: id }))).toEqual(skills);
        }
    });
    it('Spellshot uses Intelligence for the class DC, other ways keep Dexterity', () => {
        const spell = recalculateCharacter(gunslinger(1, { classSpecializationId: 'way_spellshot' }));
        expect(spell.classKeyAbility).toBe('int');
        const sniper = recalculateCharacter(gunslinger(1, { classSpecializationId: 'way_sniper' }));
        expect(sniper.classKeyAbility).toBe('dex');
    });
    it('Pistolero trains the chosen skill (Deception or Intimidation), nothing until chosen', () => {
        expect(getSpecializationTrainedSkills(gunslinger(1, { classSpecializationId: 'way_pistolero' }))).toEqual([]);
        expect(getSpecializationTrainedSkills(gunslinger(1, { classSpecializationId: 'way_pistolero', pistoleroSkill: 'deception' }))).toEqual(['deception']);
        expect(getSpecializationTrainedSkills(gunslinger(1, { classSpecializationId: 'way_pistolero', pistoleroSkill: 'intimidation' }))).toEqual(['intimidation']);
        // ignored with another way
        expect(getSpecializationTrainedSkills(gunslinger(1, { classSpecializationId: 'way_sniper', pistoleroSkill: 'deception' }))).toEqual(['stealth']);
    });
    it('Spellshot grants Spellshot Dedication at level 2; switching way removes it', () => {
        const base = gunslinger(3);
        const spell = applyClassSpecializationSelection(base, 'way_spellshot');
        expect(spell.feats.some(f => f.featId === 'spellshot-dedication' && f.level === 2 && f.slotType === 'class')).toBe(true);
        const sniper = applyClassSpecializationSelection(spell, 'way_sniper');
        expect(sniper.feats.some(f => f.featId === 'spellshot-dedication')).toBe(false);
    });
    it('Energy Shot: optional +1 per damage die for each energy type, only for Spellshot with firearms/crossbows', () => {
        const spell = gunslinger(1, { classSpecializationId: 'way_spellshot' });
        const opt = getClassFeatureStrikeDamage(spell, weapon('Flintlock Pistol')).optional.filter(o => o.source === 'Energy Shot');
        expect(opt.map(o => o.damageType).sort()).toEqual(['acid', 'cold', 'electricity', 'fire']);
        expect(opt.every(o => o.bonus === 1)).toBe(true);
        expect(getClassFeatureStrikeDamage(spell, weapon('Longsword')).optional.some(o => o.source === 'Energy Shot')).toBe(false);
        const sniper = gunslinger(1, { classSpecializationId: 'way_sniper' });
        expect(getClassFeatureStrikeDamage(sniper, weapon('Flintlock Pistol')).optional.some(o => o.source === 'Energy Shot')).toBe(false);
    });
    it('Ten Paces: +2 circumstance initiative as an optional modifier, Pistolero only', () => {
        const mods = (way: string) => listOptionalRollModifiers(gunslinger(1, { classSpecializationId: way })).filter(m => m.source === 'Ten Paces');
        expect(mods('way_pistolero')).toHaveLength(1);
        expect(mods('way_pistolero')[0]).toMatchObject({ bonus: 2, bonusType: 'circumstance', selectors: ['initiative'] });
        expect(mods('way_sniper')).toHaveLength(0);
    });
    it('One Shot, One Kill: 1d6/2d6/3d6 precision, Sniper with firearms/crossbows only', () => {
        expect([1, 8, 9, 14, 15, 20].map(getOneShotOneKillDice)).toEqual(['1d6', '1d6', '2d6', '2d6', '3d6', '3d6']);
        const sniper = gunslinger(9, { classSpecializationId: 'way_sniper' });
        const opt = getClassFeatureStrikeDamage(sniper, weapon('Flintlock Pistol')).optional.filter(o => o.source === 'One Shot, One Kill');
        expect(opt).toHaveLength(1);
        expect(opt[0]).toMatchObject({ dice: '2d6', bonusType: 'precision' });
        expect(getClassFeatureStrikeDamage(sniper, weapon('Longsword')).optional.some(o => o.source === 'One Shot, One Kill')).toBe(false);
        expect(getClassFeatureStrikeDamage(gunslinger(9, { classSpecializationId: 'way_pistolero' }), weapon('Flintlock Pistol')).optional.some(o => o.source === 'One Shot, One Kill')).toBe(false);
    });
    it('Spellshot Dedication gives arcane prepared Int spellcasting; Arcana comes from the way so the single skill card trains another skill', () => {
        const feat = getFeats().find(f => f.id === 'spellshot-dedication')!;
        const entry = { featId: feat.rawId || feat.id, level: 2, source: 'class', slotType: 'class' } as never;
        const c = gunslinger(2, { classSpecializationId: 'way_spellshot', feats: [{ ...(entry as object), choices: ['Nature'] } as never] });
        const sp = getDedicationSpellcastingList(c);
        expect(sp).toHaveLength(1);
        expect(sp[0]).toMatchObject({ archetype: 'Spellshot', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2 });
        expect(c.skills.find(x => x.name.toLowerCase() === 'arcana')?.proficiency).toBe('trained');
        expect(c.skills.find(x => x.name.toLowerCase() === 'nature')?.proficiency).toBe('trained');
        // one skill card only (the generic dedication one), no dedicated spellshotSkill card
        expect(parseFeatChoices(feat).some(ch => ch.flag === 'spellshotSkill')).toBe(false);
        const before = gunslinger(2, { classSpecializationId: 'way_spellshot' });
        expect(calculateDedicationAdditionalChoices(feat, before)).toHaveLength(1);
        // no orphan: without the feat / with another way the pick is gone
        const removed = recalculateCharacter({ ...c, feats: [] });
        expect(removed.skills.find(x => x.name.toLowerCase() === 'nature')?.proficiency).toBe('untrained');
    });
    it('uses the real deed names', () => {
        expect(GUNSLINGER_WAYS.sniper.initialDeed).toBe('One Shot, One Kill');
        expect(GUNSLINGER_WAYS.pistolero.initialDeed).toBe('Ten Paces');
    });
});

describe('Gunslinger ranged-attack toggles', () => {
    const f = (name: string, level: number) => {
        const x = getFeats().find(y => y.name === name)!;
        return { featId: x.rawId || x.id, level, source: 'class' as const };
    };
    it.each([['Stab and Blast', 8, 'stab-and-blast'], ["Sniper's Aim", 6, 'snipers-aim']])('%s gives +2 circumstance to ranged attacks only while toggled on', (name, level, atom) => {
        const base = gunslinger(10, { feats: [f(name as string, level as number)] });
        const ranged = (c: Character) => (c.buffs || []).filter(b => b.selector === 'ranged-attack' && b.bonus === 2 && b.type === 'circumstance');
        expect(ranged(recalculateCharacter(base))).toHaveLength(0);
        expect(ranged(recalculateCharacter(setSituationToggle(base, atom as string, true)))).toHaveLength(1);
    });
});
