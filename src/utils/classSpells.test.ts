import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import {
    buildRestrictedSlots,
    canHoldInRestrictedSlot,
    getFontAllowedSpells,
    processClassSpellExtras,
} from './classSpellExtras';
import { processDedicationSpellcasting } from './characterRecalculator';
import { ensureCloisteredDomainInitiate, ensureWarpriestFeats } from './clericDomainSystem';
import { getInnateBaseProficiency, getInnateSpellProficiency, getInnateSpellStats } from './innateSpellStats';
import { getConfluxSpellNames, getMagusFocusPoolMax, getStudiousSpellNames, getSpellIdByName } from './magusSpellcasting';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getGraveSpells, getNecromancerFocusPoolMax } from './necromancerThralls';
import { GRIM_FASCINATIONS, NECROMANCER_FEAT_IDS } from '../data/necromancerData';
import { getRituals, searchRituals } from './rituals';

const feat = (featId: string, level = 1, extra: object = {}) => ({ featId, level, source: 'class' as const, ...extra });
type Feats = Character['feats'];

function base(className: string, level: number, extra: Partial<Character> = {}): Character {
    return {
        classId: getClassIdByName(className) ?? '',
        level,
        feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 18, cha: 14 },
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        },
        ...extra,
    } as unknown as Character;
}

describe('cleric divine font (restricted slots)', () => {
    it('allows only the deity font spell, both with Versatile Font', () => {
        expect(getFontAllowedSpells('heal', undefined, false)).toEqual(['heal']);
        expect(getFontAllowedSpells('harm', 'heal', false)).toEqual(['harm']);
        expect(getFontAllowedSpells('both', 'harm', false)).toEqual(['harm']);
        expect(getFontAllowedSpells('both', undefined, false)).toEqual(['heal']);
        expect(getFontAllowedSpells('heal', undefined, true)).toEqual(['heal', 'harm']);
    });
    it('builds a dedicated slot group at the highest rank (4/5/6) and keeps used', () => {
        const prev = [{ source: 'divine-font' as const, rank: 3, max: 4, used: 3, allowed: ['heal'] }];
        const [slot] = buildRestrictedSlots('Cleric', 3, 5, ['heal'], false, prev);
        expect(slot).toMatchObject({ rank: 3, max: 5, used: 3, allowed: ['heal'] });
        expect(buildRestrictedSlots('Cleric', 8, 15, ['harm'], false, undefined)[0].max).toBe(6);
        expect(buildRestrictedSlots('Wizard', 3, 5, ['heal'], false, undefined)).toEqual([]);
    });
    it('only the font spell fits', () => {
        const slot = { allowed: ['heal'] };
        expect(canHoldInRestrictedSlot(slot, 'Heal')).toBe(true);
        expect(canHoldInRestrictedSlot(slot, 'harm')).toBe(false);
        expect(canHoldInRestrictedSlot(slot, 'fireball')).toBe(false);
    });
    it('processClassSpellExtras adds restricted slots and leaves base slots without the font', () => {
        const c = base('Cleric', 5, { divineFontChoice: 'harm' });
        c.spellcasting!.spellSlots = { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } };
        const out = processClassSpellExtras(c);
        const font = out.spellcasting!.restrictedSlots!.find(s => s.source === 'divine-font')!;
        expect(font.max).toBe(5);
        expect(font.allowed).toEqual(['harm']);
        const top = Math.max(...Object.keys(out.spellcasting!.spellSlots).map(Number));
        expect(font.rank).toBe(top);
        expect(out.spellcasting!.spellSlots[top].max).toBeLessThanOrEqual(3);
    });
});

describe('Cloistered Cleric free Domain Initiate', () => {
    it('is granted by default, removed for Warpriest, idempotent', () => {
        const c = base('Cleric', 1);
        const a = ensureCloisteredDomainInitiate(c, true);
        expect(a.feats.filter(f => f.featId === 'domain-initiate')).toHaveLength(1);
        expect(ensureCloisteredDomainInitiate(a, true)).toBe(a);
        const w = ensureCloisteredDomainInitiate({ ...a, classSpecializationId: 'doctrine_warpriest' } as Character, true);
        expect(w.feats.some(f => f.featId === 'domain-initiate')).toBe(false);
        expect(ensureCloisteredDomainInitiate(base('Wizard', 1), false).feats).toHaveLength(0);
    });
});

describe('caster class + caster dedication', () => {
    it('adds a separate archetype entry without touching the class entry', () => {
        const c = base('Wizard', 8, {
            feats: [feat('cleric-dedication', 2), feat('basic-cleric-spellcasting', 4), feat('expert-cleric-spellcasting', 8)] as Feats,
        });
        const out = processDedicationSpellcasting(c);
        const entry = out.spellcasting!.archetypeEntry!;
        expect(entry.tradition).toBe('divine');
        expect(entry.keyAbility).toBe('wis');
        expect(entry.proficiency).toBe('expert');
        expect(Object.keys(entry.spellSlots).map(Number).sort()).toEqual([1, 2, 3]);
        expect(out.spellcasting!.tradition).toBe('arcane');
        expect(out.spellcasting!.spellSlots).toEqual(c.spellcasting!.spellSlots);
        expect(out.spellcasting!.archetypeCasting).toBeUndefined();
    });
    it('preserves chosen spells and used slots, and drops the entry when the dedication goes away', () => {
        const c = base('Wizard', 6, { feats: [feat('cleric-dedication', 2), feat('basic-cleric-spellcasting', 4)] as Feats });
        const first = processDedicationSpellcasting(c);
        const edited: Character = {
            ...first,
            spellcasting: {
                ...first.spellcasting!,
                archetypeEntry: { ...first.spellcasting!.archetypeEntry!, knownSpells: ['x'], spellSlots: { 1: { max: 1, used: 1 }, 2: { max: 1, used: 0 } } },
            },
        };
        const again = processDedicationSpellcasting(edited).spellcasting!.archetypeEntry!;
        expect(again.knownSpells).toEqual(['x']);
        expect(again.spellSlots[1].used).toBe(1);
        const gone = processDedicationSpellcasting({ ...edited, feats: [] });
        expect(gone.spellcasting!.archetypeEntry).toBeUndefined();
    });
    it('does not use the character own class as the dedication', () => {
        const c = base('Wizard', 6, { feats: [feat('wizard-dedication', 2), feat('basic-wizard-spellcasting', 4)] as Feats });
        expect(processDedicationSpellcasting(c).spellcasting!.archetypeEntry).toBeUndefined();
    });
});

describe('innate spell proficiency', () => {
    it('is trained, expert from level 12, Charisma', () => {
        expect(getInnateBaseProficiency(1)).toBe('trained');
        expect(getInnateBaseProficiency(11)).toBe('trained');
        expect(getInnateBaseProficiency(12)).toBe('expert');
        const c = base('Fighter', 12, { spellcasting: undefined });
        const st = getInnateSpellStats(c, 'primal');
        expect(st.keyAbility).toBe('cha');
        expect(st.spellDC).toBe(10 + 2 + 12 + 4);
    });
    it('uses the higher rank of the character spellcasting, whatever the tradition (Player Core: one proficiency)', () => {
        const c = base('Wizard', 12);
        c.spellcasting!.proficiency = 'master';
        expect(getInnateSpellProficiency(c, 'arcane')).toBe('master');
        expect(getInnateSpellProficiency(c, 'primal')).toBe('master');
    });
});

describe('Magus studious spells and conflux focus', () => {
    const magus = (level: number, study: string, feats: Feats = []) =>
        base('Magus', level, { classSpecializationId: study, feats } as Partial<Character>);
    it('studious spells appear at 7 / 11 / 13 (not slots)', () => {
        expect(getStudiousSpellNames(magus(6, 'study_twisting_tree'))).toEqual([]);
        expect(getStudiousSpellNames(magus(7, 'study_twisting_tree'))).toEqual(['Gecko Grip', 'Oaken Resilience']);
        expect(getStudiousSpellNames(magus(13, 'study_twisting_tree'))).toEqual(
            ['Gecko Grip', 'Oaken Resilience', 'Haste', 'Slow', 'Fly', 'Flicker']);
    });
    it('conflux focus pool grows with conflux feats, capped at 3', () => {
        expect(getMagusFocusPoolMax(magus(1, 'study_twisting_tree'))).toBe(1);
        const f2 = [feat('mzpLIuRQ81DCYdKU', 2)] as Feats;
        expect(getConfluxSpellNames(magus(2, 'study_twisting_tree', f2))).toEqual(['Spinning Staff', 'Force Fang']);
        expect(calculateMaxFocusPoints(magus(2, 'study_twisting_tree', f2))).toBe(2);
        const many = [feat('mzpLIuRQ81DCYdKU', 2), feat('hJlLmjW0NNeV1Ous', 6), feat('ZlL18xGsa76isqkX', 8), feat('l5nqNPmZPG6lYFnZ', 14)] as Feats;
        expect(getMagusFocusPoolMax(magus(14, 'study_twisting_tree', many))).toBe(3);
    });
    it('feats above the character level are ignored', () => {
        expect(getMagusFocusPoolMax(magus(1, 'study_twisting_tree', [feat('mzpLIuRQ81DCYdKU', 2)] as Feats))).toBe(1);
    });
    it('adds studious spells to the spellbook and conflux spells to focus spells', () => {
        const out = processClassSpellExtras(magus(7, 'study_twisting_tree'));
        const sc = out.spellcasting!;
        expect(sc.knownSpells).toContain(getSpellIdByName('Gecko Grip'));
        expect(sc.focusSpells).toContain(getSpellIdByName('Spinning Staff'));
    });
});

describe('Necromancer feats', () => {
    const necro = (level: number, feats: Feats, spec: string[] = []) =>
        base('Necromancer', level, { feats, classSpecializationId: spec } as Partial<Character>);
    const blood = GRIM_FASCINATIONS.find(f => f.key === 'blood')!;
    const bone = GRIM_FASCINATIONS.find(f => f.key === 'bone')!;
    it('Widespread Fascination adds another fascination grave spell and a focus point', () => {
        const noFeat = necro(1, [], [blood.id]);
        const withFeat = necro(1, [feat(NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION, 1, { choices: ['bone'] })] as Feats, [blood.id]);
        expect(getGraveSpells(withFeat).focus).toContain(bone.graveSpellId);
        expect(getGraveSpells(noFeat).focus).not.toContain(bone.graveSpellId);
        expect(getNecromancerFocusPoolMax(withFeat)).toBe(getNecromancerFocusPoolMax(noFeat) + 1);
    });
    it('Widespread Fascination cannot duplicate the own fascination', () => {
        const c = necro(1, [feat(NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION, 1, { choices: ['blood'] })] as Feats, [blood.id]);
        expect(getGraveSpells(c).focus.filter(id => id === blood.graveSpellId)).toHaveLength(1);
    });
    it('Conjurer of Corpses gives a summon-undead-only slot and learns the spell', () => {
        const c = necro(6, [feat(NECROMANCER_FEAT_IDS.CONJURER_OF_CORPSES, 6)] as Feats);
        const out = processClassSpellExtras(c);
        const slot = out.spellcasting!.restrictedSlots!.find(s => s.source === 'conjurer-of-corpses')!;
        expect(slot.max).toBe(1);
        expect(slot.allowed).toEqual(['summon-undead']);
        expect(out.spellcasting!.knownSpells).toContain(getSpellIdByName('Summon Undead'));
        const low = processClassSpellExtras(necro(5, [feat(NECROMANCER_FEAT_IDS.CONJURER_OF_CORPSES, 6)] as Feats));
        expect(low.spellcasting!.restrictedSlots).toBeUndefined();
    });
});

describe('rituals from spell data', () => {
    it('loads real rituals and searches them', () => {
        const all = getRituals();
        expect(all.length).toBeGreaterThan(50);
        expect(all.every(r => r.level >= 1)).toBe(true);
        const found = searchRituals(all, 'animate object', 'all');
        expect(found.some(r => r.name === 'Animate Object')).toBe(true);
        expect(found[0].primaryCheck.skill).toContain('Arcana');
        expect(searchRituals(all, '', 2).every(r => r.level === 2)).toBe(true);
    });
});

describe('Cleric Divine Font rank cap', () => {
    it('slot del font a rango 9 anche con slot di 10o rango (liv 19)', () => {
        const slots = buildRestrictedSlots('Cleric', 10, 19, ['heal'], false, undefined);
        expect(slots.find(s => s.source === 'divine-font')?.rank).toBe(9);
    });
});

describe('Warpriest First Doctrine feats', () => {
    const wp = (deityId: string) => base('Cleric', 1, { classSpecializationId: 'doctrine_warpriest', deityId } as Partial<Character>);
    it('concede Shield Block e, con arma preferita semplice, Deadly Simplicity; li rimuove cambiando dottrina', () => {
        const pharasma = ensureWarpriestFeats(wp('deity-pharasma'), true);
        expect(pharasma.feats.some(f => f.featId === 'shield-block')).toBe(true);
        expect(pharasma.feats.some(f => f.featId === 'deadly-simplicity')).toBe(true);
        expect(ensureWarpriestFeats(pharasma, true)).toBe(pharasma);
        const erastil = ensureWarpriestFeats(wp('deity-erastil'), true);
        expect(erastil.feats.some(f => f.featId === 'shield-block')).toBe(true);
        expect(erastil.feats.some(f => f.featId === 'deadly-simplicity')).toBe(false);
        const cloistered = ensureWarpriestFeats({ ...pharasma, classSpecializationId: 'doctrine_cloistered' } as Character, true);
        expect(cloistered.feats.some(f => f.grantedBy?.startsWith('doctrine:warpriest'))).toBe(false);
    });
});
