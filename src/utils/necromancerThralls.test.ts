import { describe, expect, it } from 'vitest';
import { getClassProgression, getSavingThrowAtLevel, getPerceptionAtLevel, getSpellcastingProficiencyAtLevel, getWeaponProficiencyAtLevel, getArmorProficiencyAtLevel } from '../data/classProgressions';
import { NECROMANCER_PROGRESSION, calculateSpellSlots, getSpellcasterConfig } from '../data/spellSlotProgression';
import { getClassIdByName } from '../data/classMetadata';
import { FATAL_METHODS, GRIM_FASCINATIONS } from '../data/necromancerData';
import {
    getBloodThrallHealing, getThrallStrikeDice, getThrallChargeDice, getNecroticBombDice, getGraveSpellRank, getDirgeSize,
    mergeNecromancerSelection, getFatalMethod, getGrimFascination, getThrallsPerCreateThrall,
    getNecromancerFocusPoolMax, getGraveSpells, getRefocusPoints, addThralls, removeThrall, getThralls,
} from './necromancerThralls';
import type { Character } from '../types/character';
import { applySecondaryClassModalUpdate, secondaryClassModalView } from './secondaryClassView';

const N = 'necromancer';
const mk = (o: Partial<Character>): Character => ({ level: 1, feats: [], ...o } as unknown as Character);

describe('Necromancer progression', () => {
    it('resolves the class id by name and is an occult prepared Int caster', () => {
        const id = getClassIdByName('Necromancer')!;
        expect(id).toBeTruthy();
        const cfg = getSpellcasterConfig(id)!;
        expect([cfg.tradition, cfg.type, cfg.keyAbility]).toEqual(['occult', 'prepared', 'int']);
        expect(getClassProgression(id).hitPointsPerLevel).toBe(8);
    });
    it('saves, perception, spellcasting, weapons, armor', () => {
        const at = (fn: (l: number) => number) => [1, 3, 5, 7, 11, 13, 15, 17, 19].map(fn);
        expect(at(l => getSavingThrowAtLevel(N, 'will', l))).toEqual([1, 2, 2, 2, 2, 2, 2, 2, 2]);
        expect(at(l => getSavingThrowAtLevel(N, 'reflex', l))).toEqual([1, 1, 2, 2, 2, 2, 2, 2, 2]);
        expect(at(l => getSavingThrowAtLevel(N, 'fortitude', l))).toEqual([2, 2, 2, 2, 3, 3, 3, 4, 4]);
        expect(at(l => getPerceptionAtLevel(N, l))).toEqual([1, 1, 1, 2, 2, 2, 2, 2, 2]);
        expect(at(l => getSpellcastingProficiencyAtLevel(N, l) as number)).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 4]);
        expect(at(l => getWeaponProficiencyAtLevel(N, 'simple', l))).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 2]);
        expect(at(l => getArmorProficiencyAtLevel(N, 'light', l))).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2]);
    });
    it('Reaper adds martial and medium armor', () => {
        const reaper = FATAL_METHODS.find(m => m.key === 'reaper')!.id;
        const id = getClassIdByName('Necromancer')!;
        expect(getClassProgression(id).weaponProficiencies.martial[0]).toBe(0);
        const p = getClassProgression(id, [reaper, GRIM_FASCINATIONS[0].id]);
        expect(p.weaponProficiencies.martial[0]).toBe(1);
        expect(p.weaponProficiencies.martial[10]).toBe(2);
        expect(p.armorProficiencies.medium[12]).toBe(2);
    });
});

describe('Necromancer spell slots', () => {
    it('level 1: one 1st-rank slot; 10th rank only at 19+ (Epitaph)', () => {
        const id = getClassIdByName('Necromancer')!;
        expect(calculateSpellSlots(id, 1)).toEqual({ 1: { max: 1, used: 0 } });
        expect(calculateSpellSlots(id, 2)[1].max).toBe(2);
        expect(calculateSpellSlots(id, 3)[2].max).toBe(1);
        expect(calculateSpellSlots(id, 4)[2].max).toBe(2);
        expect(calculateSpellSlots(id, 17)[9].max).toBe(1);
        expect(calculateSpellSlots(id, 18)[9].max).toBe(2);
        expect(calculateSpellSlots(id, 18)[10]).toBeUndefined();
        expect(calculateSpellSlots(id, 19)[10].max).toBe(1);
        expect(NECROMANCER_PROGRESSION).toHaveLength(20);
    });
});

describe('Necromancer thralls and grave spells', () => {
    it('spell numbers scale with rank', () => {
        expect([1, 4, 5, 20].map(getGraveSpellRank)).toEqual([1, 2, 3, 10]);
        expect([1, 2, 6, 10].map(getThrallChargeDice)).toEqual([1, 2, 3, 4]);
        expect(getNecroticBombDice(3)).toBe(3);
        expect([1, 4, 5, 9, 20].map(getBloodThrallHealing)).toEqual([1, 1, 2, 3, 5]);
        expect([1, 4, 5, 9].map(getThrallStrikeDice)).toEqual([1, 1, 2, 3]);
        expect(getDirgeSize(1)).toEqual({ cantrips: 8, spells: 5 });
        expect(getDirgeSize(3).spells).toBe(9);
    });
    it('subclass selection merges one of each type', () => {
        const [puppet, reaper] = FATAL_METHODS.map(m => m.id);
        const bone = GRIM_FASCINATIONS[1].id;
        let sel = mergeNecromancerSelection(undefined, puppet);
        expect(sel).toBe(puppet);
        sel = mergeNecromancerSelection(sel, bone);
        sel = mergeNecromancerSelection(sel, reaper);
        expect(sel).toEqual([bone, reaper]);
        const c = mk({ classSpecializationId: sel });
        expect(getFatalMethod(c)).toBe('reaper');
        expect(getGrimFascination(c)).toBe('bone');
        expect(getThrallsPerCreateThrall(mk({ classSpecializationId: puppet }))).toBe(3);
    });
    it('focus pool: Necrotic Bomb + fascination + feat grave spells, capped at 3; level-gated', () => {
        expect(getNecromancerFocusPoolMax(mk({}))).toBe(1);
        const withFasc = mk({ classSpecializationId: GRIM_FASCINATIONS[0].id });
        expect(getNecromancerFocusPoolMax(withFasc)).toBe(2);
        const bonyBarrage = 'vVk7neSp6wrwyKDd';
        const c = mk({ level: 4, classSpecializationId: GRIM_FASCINATIONS[0].id, feats: [{ featId: bonyBarrage, level: 4 } as Character['feats'][number]] });
        expect(getNecromancerFocusPoolMax(c)).toBe(3);
        expect(getGraveSpells(c).focus).toHaveLength(3);
        expect(getNecromancerFocusPoolMax({ ...c, level: 2 })).toBe(2); // feat above level ignored, not removed
        expect(getRefocusPoints(withFasc, true)).toBe(2);
        expect(getRefocusPoints(withFasc, false)).toBe(1);
    });
    it('thrall tracking is immutable', () => {
        const c = mk({});
        const c2 = addThralls(c, 2);
        expect(getThralls(c)).toHaveLength(0);
        expect(getThralls(c2)).toHaveLength(2);
        expect(getThralls(removeThrall(c2, getThralls(c2)[0].id))).toHaveLength(1);
    });
});

describe('Necromancer slug-stored feats (migrateFeatIds)', () => {
    it('grants the grave spell of a feat stored by slug as well as by Foundry _id', () => {
        const bySlug = mk({ level: 4, feats: [{ featId: 'deathly-scream', level: 2 }, { featId: 'zombie-horde-necromancer', level: 2 }] as never });
        const byId = mk({ level: 4, feats: [{ featId: 'lCUHxfZsMo0z6Qn7', level: 2 }] as never });
        expect(getGraveSpells(bySlug).focus).toContain('aIPa7Yp4vGeKIKNG');
        expect(getGraveSpells(bySlug).focus).toContain('ziujByCygD3MO2CK');
        expect(getGraveSpells(byId).focus).toContain('aIPa7Yp4vGeKIKNG');
    });
    it('ignores slug feats above the character level', () => {
        expect(getGraveSpells(mk({ level: 1, feats: [{ featId: 'deathly-scream', level: 2 }] as never })).focus).not.toContain('aIPa7Yp4vGeKIKNG');
    });
});

describe('Necromancer: grave spell dei talenti dopo migrateFeatIds (percorso reale)', () => {
    it('ogni talento con grave spell resta concesso dopo la migrazione _id -> slug e dopo il ricalcolo', async () => {
        const { migrateFeatIds } = await import('./archetypeDedication');
        const { recalculateCharacter } = await import('./characterRecalculator');
        const { createEmptyCharacter } = await import('../types');
        const { FEAT_GRAVE_SPELLS } = await import('../data/necromancerData');
        const classId = getClassIdByName('Necromancer')!;
        for (const [rawId, grant] of Object.entries(FEAT_GRAVE_SPELLS)) {
            const base = { ...createEmptyCharacter(), classId, level: 20, feats: [{ featId: rawId, level: 2 }] } as unknown as Character;
            const migrated = migrateFeatIds(base);
            expect(migrated.feats[0].featId, grant.feat).not.toBe(rawId); // lo slug e' davvero diverso
            expect(getGraveSpells(migrated).focus, grant.feat).toContain(grant.spellId);
            const done = recalculateCharacter(migrated);
            const ids = JSON.stringify(done.spellcasting?.focusSpells ?? []);
            expect(ids, grant.feat).toContain(grant.spellId);
        }
    }, 120000);
});

import {
    canConsumeThrall, consumeThrall, refocusNecromancer, applyInevitableReturn,
    getInevitableReturnReactionsFor, getVampiricSpellTempHp, resetConsumeThrall,
} from './necromancerThralls';
import { buildRestrictedSlots } from './classSpellExtras';

describe('necromancer actions (Consume Thrall, Refocus, Inevitable Return, Vampiric Spell)', () => {
    const base = (level: number, focus: number, extraFeats: string[] = []): Character => ({
        level,
        feats: extraFeats.map(featId => ({ featId, level: 1 })),
        spellcasting: { focusPool: { current: focus, max: 1 }, focusSpells: [], knownSpells: [] },
        necromancerData: { thralls: [{ id: 'a', size: 'medium' }, { id: 'b', size: 'medium' }] },
    } as unknown as Character);

    it('Consume Thrall: needs 0 FP, destroys a thrall, +1 FP, once per day', () => {
        expect(canConsumeThrall(base(5, 1))).toBe(false);
        const used = consumeThrall(base(5, 0), 'a');
        expect(used.spellcasting?.focusPool?.current).toBe(1);
        expect(used.necromancerData?.thralls?.map(t => t.id)).toEqual(['b']);
        expect(canConsumeThrall({ ...used, spellcasting: { ...used.spellcasting!, focusPool: { current: 0, max: 1 } } })).toBe(false);
        expect(canConsumeThrall(resetConsumeThrall({ ...used, spellcasting: { ...used.spellcasting!, focusPool: { current: 0, max: 1 } } }))).toBe(true);
    });

    it('Refocus: +1 FP, +2 destroying a thrall (capped by the pool)', () => {
        const c = base(5, 0);
        expect(refocusNecromancer(c).spellcasting?.focusPool?.current).toBe(1);
        const d = refocusNecromancer({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current: 0, max: 3 } } }, 'a');
        expect(d.necromancerData?.thralls).toHaveLength(1);
    });

    it('Refocus in Dual Class: the pool shared with the other class decides the cap, not the grave spells alone', () => {
        // one grave spell of its own, three points in the shared pool
        const own = base(12, 0);
        const c = { ...own, spellcasting: { ...own.spellcasting!, focusPool: { current: 0, max: 3 } } };
        expect(refocusNecromancer(c, 'a').spellcasting?.focusPool?.current).toBe(2);
        const grave = { ...c, feats: [{ featId: 'grave-focus', level: 12 }] } as Character;
        expect(refocusNecromancer(grave).spellcasting?.focusPool?.current).toBe(3);
    });

    it('Refocus with an Oracle as the other class lowers the cursebound value by 1; variant off it stays', () => {
        const dual = (first: string, second: string, on = true): Character => ({
            ...base(5, 0),
            classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!, variantRules: { dualClass: on },
            oracleCurse: { curseboundValue: 2, maxCurseboundValue: 2 },
        } as Character);
        expect(refocusNecromancer(dual('Necromancer', 'Oracle')).oracleCurse?.curseboundValue).toBe(1);
        expect(refocusNecromancer(dual('Oracle', 'Necromancer')).oracleCurse?.curseboundValue).toBe(1);
        expect(refocusNecromancer(dual('Necromancer', 'Oracle', false)).oracleCurse?.curseboundValue).toBe(2);
        // as the second class modal does it: on its view, then written back
        const whole = dual('Oracle', 'Necromancer');
        const written = applySecondaryClassModalUpdate(whole, refocusNecromancer(secondaryClassModalView(whole)!));
        expect(written.oracleCurse?.curseboundValue).toBe(1);
        expect(written.classId).toBe(whole.classId);
    });

    it('Inevitable Return: level 3, one reaction per turn (two with Endless Return)', () => {
        expect(getInevitableReturnReactionsFor(base(2, 0))).toBe(0);
        const c = base(3, 0);
        const once = applyInevitableReturn(c);
        expect(once.necromancerData?.thralls).toHaveLength(3);
        expect(applyInevitableReturn(once).necromancerData?.thralls).toHaveLength(3);
        expect(getInevitableReturnReactionsFor(base(12, 0, ['GXTB1hr7fvOw7PaU']))).toBe(2);
    });

    it('Vampiric Spell: half the initial damage, rounded down', () => {
        expect(getVampiricSpellTempHp(15)).toBe(7);
        expect(getVampiricSpellTempHp(-3)).toBe(0);
    });

    it('Unholy Resurrection: extra top-rank slot that holds only raise dead', () => {
        const slots = buildRestrictedSlots('Necromancer', 7, 14, [], false, undefined, true);
        expect(slots).toEqual([expect.objectContaining({ source: 'unholy-resurrection', rank: 7, max: 1, allowed: ['raise-dead'] })]);
        expect(buildRestrictedSlots('Necromancer', 7, 14, [], false, undefined)).toEqual([]);
    });
});

import { getMasteryAlternativeDamageType } from './necromancerSimpleFeats';
describe('Mastery of Life and Death', () => {
    it('offers the other type for void/vitality only', () => {
        expect(getMasteryAlternativeDamageType('void')).toBe('vitality');
        expect(getMasteryAlternativeDamageType('Vitality')).toBe('void');
        expect(getMasteryAlternativeDamageType('piercing')).toBeUndefined();
    });
});

describe('Draining Strike', () => {
    it('destroys up to the level cap of thralls', () => {
        const c = { level: 10, feats: [{ featId: '7dRLt7NO4AxziQ8T', level: 2 }], necromancerData: { thralls: [1, 2, 3].map(i => ({ id: `t${i}`, size: 'medium' })) } } as unknown as Character;
        expect(applyDrainingStrike(c, 3).necromancerData?.thralls).toHaveLength(1);
        expect(applyDrainingStrike({ ...c, level: 2 }, 3).necromancerData?.thralls).toHaveLength(2);
        expect(applyDrainingStrike({ ...c, feats: [] }, 1).necromancerData?.thralls).toHaveLength(3);
    });
});
import { applyDrainingStrike } from './necromancerThralls';

import { createEmptyCharacter } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { getConditions, getFeats } from '../data/pf2e-loader';
import { getConditionSlug } from './conditionModifiers';
import { ancestries } from '../data';
describe('Wings of Bone and Sinew', () => {
    it.each([8, 16])('gives a fly 30 ft speed (conditional below 16) at level %i', (level) => {
        const f = getFeats().find(x => x.name === 'Wings of Bone and Sinew')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Necromancer'), ancestryId: ancestries.find(a => a.name === 'Human')!.id, level,
            feats: [{ featId: f.rawId || f.id, level: 8, source: 'class' }],
        } as Character);
        const on = recalculateCharacter({ ...c, activeToggles: ['wings-of-bone-and-sinew'] });
        const fly = (on.speed?.fly ?? 0) || (on.conditionalSpeeds || []).find(s => s.type === 'fly')?.value || 0;
        expect(fly).toBe(30);
    });
});

import { applyVampiricSpell, applyVoidSiphon, applyReclaimPower, applyInfuseVoidFocus, getBecomeAsSpiritResistance } from './necromancerThralls';
describe('necromancer HP effects', () => {
    const c = {
        level: 8, feats: [{ featId: 'IkqhUNVXUmi8ePEJ', level: 6 }],
        hitPoints: { current: 10, max: 100, temporary: 3 },
        spellcasting: { focusPool: { current: 0, max: 2 }, focusSpells: [], knownSpells: [] },
        necromancerData: { thralls: [1, 2, 3, 4].map(i => ({ id: `t${i}`, size: 'medium' })) },
    } as unknown as Character;
    it('Vampiric Spell and Void Siphon grant non-stacking temporary HP', () => {
        expect(applyVampiricSpell(c, 30).hitPoints.temporary).toBe(15);
        expect(applyVampiricSpell(c, 2).hitPoints.temporary).toBe(3);
        expect(applyVoidSiphon(c).hitPoints.temporary).toBe(8);
    });
    it('Reclaim Power: level HP per destroyed thrall, max 3, capped by max HP', () => {
        const r = applyReclaimPower(c, 5);
        expect(r.necromancerData?.thralls).toHaveLength(1);
        expect(r.hitPoints.current).toBe(34);
        expect(applyReclaimPower({ ...c, feats: [] }, 2).hitPoints.current).toBe(10);
    });
    it('Reclaim Power a 0 PF: la cura toglie Morente e Privo di sensi (Ferito +1), non quando i PF restano a 0', () => {
        const idOf = (name: string) => getConditions().find(x => x.name === name)!.id;
        const slugsOf = (list: { id: string }[]) => list.map(x => getConditionSlug(x.id)).sort();
        const dying = { ...c, hitPoints: { current: 0, max: 100, temporary: 0 }, conditions: [{ id: idOf('Dying'), value: 2 }, { id: 'frightened', value: 1 }] } as unknown as Character;
        const healed = applyReclaimPower(dying, 2);
        expect(healed.hitPoints.current).toBe(16);
        expect(slugsOf(healed.conditions)).toEqual(['frightened', 'prone', 'wounded']);
        const unconscious = { ...dying, conditions: [{ id: idOf('Unconscious') }] } as unknown as Character;
        expect(slugsOf(applyReclaimPower(unconscious, 1).conditions)).toEqual(['prone']);
        const stillZero = applyReclaimPower({ ...dying, feats: [] }, 2);
        expect(stillZero.conditions).toBe(dying.conditions);
    });
    it('Reclaim Power: la cura sveglia un Privo di sensi con PF > 0, anche a PF massimi (B320)', () => {
        const idOf = (name: string) => getConditions().find(x => x.name === name)!.id;
        const slugsOf = (list: { id: string }[]) => list.map(x => getConditionSlug(x.id)).sort();
        const asleep = { ...c, hitPoints: { current: 100, max: 100, temporary: 0 }, conditions: [{ id: idOf('Unconscious') }, { id: 'frightened', value: 1 }] } as unknown as Character;
        const healed = applyReclaimPower(asleep, 1);
        expect(healed.hitPoints.current).toBe(100);
        expect(slugsOf(healed.conditions)).toEqual(['frightened', 'prone']);
    });
    it('Infuse Void focus and Become as Spirit resistance', () => {
        expect(applyInfuseVoidFocus(c).spellcasting?.focusPool?.current).toBe(1);
        expect(getBecomeAsSpiritResistance(13)).toBe(6);
    });
});

import { processClassSpellExtras } from './classSpellExtras';
import { getSpells } from '../data/pf2e-loader';
describe('Undead Creator', () => {
    it('adds the Create Undead ritual and removes it again when the feat is gone', () => {
        const ritual = getSpells().find(sp => sp.isRitual && sp.name === 'Create Undead')?.id;
        expect(ritual).toBeTruthy();
        const base = {
            ...createEmptyCharacter(), classId: getClassIdByName('Necromancer'), level: 4,
            feats: [{ featId: 'RDVkxam8T6khP1XX', level: 2, source: 'class' }],
            spellcasting: { tradition: 'occult', ability: 'intelligence', type: 'prepared', spellSlots: {}, knownSpells: [], focusSpells: [], rituals: [] },
        } as unknown as Character;
        const withFeat = processClassSpellExtras(base);
        expect(withFeat.spellcasting?.rituals).toContain(ritual);
        const without = processClassSpellExtras({ ...withFeat, feats: [] });
        expect(without.spellcasting?.rituals).not.toContain(ritual);
    });
});

describe('Necromancer Spells per Day (Impossible Magic table)', () => {
    it('matches the book row by row (1st-rank slot at 1, then 2 each; new rank gives 1; 19-20: nine ranks of 2 + one 10th)', () => {
        const expected = (level: number): number[] => {
            if (level >= 19) return [...Array(9).fill(2), 1];
            const highest = Math.ceil(level / 2);
            return Array.from({ length: highest }, (_, r) => (r + 1 === highest && level % 2 === 1 ? 1 : 2));
        };
        for (let level = 1; level <= 20; level++) expect(NECROMANCER_PROGRESSION[level - 1]).toEqual(expected(level));
        expect(NECROMANCER_PROGRESSION[0]).toEqual([1]);
        expect(NECROMANCER_PROGRESSION[1]).toEqual([2]);
    });
});

import { getDirgeUsage } from './necromancerThralls';
describe('Dirge usage', () => {
    it('counts cantrips and spells of the book against the allowed size', () => {
        const spells = getSpells().filter(s => !s.isRitual);
        const cantrips = spells.filter(s => s.rank === 0).slice(0, 9).map(s => s.id);
        const firsts = spells.filter(s => s.rank === 1).slice(0, 5).map(s => s.id);
        const ok = getDirgeUsage({ level: 1, spellcasting: { knownSpells: [...cantrips.slice(0, 8), ...firsts] } } as unknown as Character);
        expect(ok).toEqual({ cantrips: 8, spells: 5, over: false });
        const over = getDirgeUsage({ level: 1, spellcasting: { knownSpells: [...cantrips, ...firsts] } } as unknown as Character);
        expect(over.over).toBe(true);
    });
});
