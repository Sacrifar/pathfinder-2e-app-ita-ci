import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats, getSpells, type LoadedSpell } from '../data/pf2e-loader';
import { getClassArchetypeDedications } from './classArchetypeDedication';
import { recalculateCharacter } from './characterRecalculator';
import { migrateCharacter } from '../types/character';
import { characterHasAnySpells, initializeSpellcastingForClass } from './spellcastingInitializer';
import { startRaging } from './barbarianRage';
import { collectSituationalEffects } from './situationalEffects';
import { getConditionSlug } from './conditionModifiers';
import {
    applyBloodragerCast, applyBloodragerExtraDrain, applyHarvestBlood, canHarvestBlood, changeDrained, getBloodRageSpellDamage,
    getBloodRageSpellModifiers, getBloodragerCantripStatus, getBloodragerSpellTraits, getDrainedValue, getHarvestBloodTempHp,
    hasBloodragerRageTrait, HARVEST_BLOOD_ATOM, isBloodragerRepertoireSpell, isHarvestBloodActive, pruneHarvestBloodToggle,
} from './bloodragerSpellFeatures';

const cantrips = getSpells().filter(s => s.rank === 0 && s.traditions.includes('arcane') && !s.traits.includes('uncommon'));
const attackCantrips: LoadedSpell[] = cantrips.filter(s => s.traits.includes('attack'));
const plainCantrips: LoadedSpell[] = cantrips.filter(s => !s.traits.includes('attack') && !s.damage);

function bloodrager(level: number, knownSpells: string[] = [], feats: Array<[string, number]> = []): Character {
    const entry = getClassArchetypeDedications().find(e => e.featureName === 'Bloodrager')!;
    // I talenti Blood Magic stanno a mano nello slot archetipo: servono con Archetipo Gratuito acceso (spento non contano)
    let c = recalculateCharacter({ ...createEmptyCharacter(), classId: entry.classId, level, classSpecializationId: 'instinct_bloodrager', variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true } } as Character);
    c = {
        ...c,
        feats: [...c.feats, ...feats.map(([name, lvl]) => ({ featId: getFeats().find(f => f.name === name)!.id, level: lvl, source: 'class', slotType: 'archetype' }))],
    } as Character;
    c = recalculateCharacter(c);
    return recalculateCharacter({ ...c, spellcasting: { ...c.spellcasting!, knownSpells } } as Character);
}
/** Constitution 14 (+2) after the recalculation, which rebuilds the scores from the boosts */
const withCon14 = (c: Character): Character => ({ ...c, abilityScores: { ...c.abilityScores, con: 14 } });

describe('Bloodrager: at least one cantrip must require a spell attack roll', () => {
    it('fixtures: the dataset has attack and non-attack arcane cantrips', () => {
        expect(attackCantrips.length).toBeGreaterThan(0);
        expect(plainCantrips.length).toBeGreaterThan(1);
    });
    it('the last cantrip is forced to an attack cantrip while none is chosen', () => {
        expect(getBloodragerCantripStatus(bloodrager(4))).toMatchObject({ known: 0, nextMustAttack: false, violated: false });
        expect(getBloodragerCantripStatus(bloodrager(4, [plainCantrips[0].id]))).toMatchObject({ known: 1, hasAttackCantrip: false, nextMustAttack: true, violated: false });
        expect(getBloodragerCantripStatus(bloodrager(4, [attackCantrips[0].id]))).toMatchObject({ known: 1, hasAttackCantrip: true, nextMustAttack: false });
    });
    it('two non-attack cantrips are flagged (warning only, nothing is removed)', () => {
        const c = bloodrager(4, [plainCantrips[0].id, plainCantrips[1].id]);
        expect(getBloodragerCantripStatus(c)).toMatchObject({ violated: true });
        expect(c.spellcasting?.knownSpells).toEqual([plainCantrips[0].id, plainCantrips[1].id]);
        expect(getBloodragerCantripStatus(bloodrager(4, [plainCantrips[0].id, attackCantrips[0].id]))).toMatchObject({ violated: false, hasAttackCantrip: true });
    });
    it('is not available without the Bloodrager spellcasting', () => {
        expect(getBloodragerCantripStatus(recalculateCharacter({ ...createEmptyCharacter(), level: 4 } as Character))).toBeNull();
    });
});

describe('Bloodrager: Drained when casting a spell from the repertoire', () => {
    const c0 = bloodrager(4, [attackCantrips[0].id]);
    it('changeDrained adds the condition, raises it and removes it at 0', () => {
        expect(getDrainedValue(c0)).toBe(0);
        const one = changeDrained(c0, 1);
        expect(getDrainedValue(one)).toBe(1);
        const two = changeDrained(one, 1);
        expect(getDrainedValue(two)).toBe(2);
        expect(two.conditions.filter(c => getConditionSlug(c.id) === 'drained')).toHaveLength(1);
        const none = changeDrained(changeDrained(two, -1), -1);
        expect(getDrainedValue(none)).toBe(0);
        expect(none.conditions.some(c => getConditionSlug(c.id) === 'drained')).toBe(false);
        expect(changeDrained(none, -1)).toBe(none);
    });
    it('casting a repertoire spell (cantrips too) makes you Drained 1, then 2', () => {
        expect(isBloodragerRepertoireSpell(c0, attackCantrips[0].id)).toBe(true);
        const once = applyBloodragerCast(c0, attackCantrips[0]);
        expect(getDrainedValue(once)).toBe(1);
        expect(getDrainedValue(applyBloodragerCast(once, attackCantrips[0]))).toBe(2);
    });
    it('a spell outside the repertoire does not drain you', () => {
        expect(isBloodragerRepertoireSpell(c0, plainCantrips[0].id)).toBe(false);
        expect(applyBloodragerCast(c0, plainCantrips[0])).toBe(c0);
    });
    it('Blood Calls Blood / Siphon Magic drain 1 (or +1)', () => {
        expect(getDrainedValue(applyBloodragerExtraDrain(applyBloodragerExtraDrain(c0)))).toBe(2);
    });
    it('the drained condition survives a recalculation and reaches the HP maximum (real condition)', () => {
        const drained = recalculateCharacter(changeDrained(c0, 2));
        expect(getDrainedValue(drained)).toBe(2);
        expect(drained.hitPoints.max).toBeLessThan(c0.hitPoints.max);
    });
});

describe('Bloodrager: rage trait on the repertoire spells', () => {
    const c0 = bloodrager(4, [attackCantrips[0].id]);
    it('only while raging, only for the repertoire', () => {
        expect(hasBloodragerRageTrait(c0, attackCantrips[0].id)).toBe(false);
        const raging = startRaging(c0);
        expect(hasBloodragerRageTrait(raging, attackCantrips[0].id)).toBe(true);
        expect(hasBloodragerRageTrait(raging, plainCantrips[0].id)).toBe(false);
        expect(getBloodragerSpellTraits(raging, attackCantrips[0])).toContain('rage');
        expect(getBloodragerSpellTraits(c0, attackCantrips[0])).not.toContain('rage');
        expect(getBloodragerSpellTraits(raging, plainCantrips[0])).not.toContain('rage');
    });
});

describe('Bloodrager: Blood Rage extra damage on spell attacks (Rising / Surging / Exultant Blood Magic)', () => {
    const atk = attackCantrips[0];
    const raging = (c: Character) => startRaging(c);
    it('not raging or without a spell attack roll: nothing', () => {
        const c = bloodrager(4, [atk.id]);
        expect(getBloodRageSpellDamage(c, 0, true)).toBeNull();
        expect(getBloodRageSpellModifiers(c, atk)).toEqual([]);
        expect(getBloodRageSpellModifiers(raging(c), plainCantrips[0])).toEqual([]);
    });
    it('Blood Rage alone: the Rage damage (2, 4 from level 7, 8 from level 15), even with no Drained', () => {
        expect(getBloodRageSpellDamage(raging(bloodrager(4, [atk.id])), 0, true)).toMatchObject({ base: 2, bonus: 0, total: 2 });
        expect(getBloodRageSpellDamage(raging(bloodrager(7, [atk.id])), 0, true)?.total).toBe(4);
        expect(getBloodRageSpellDamage(raging(bloodrager(15, [atk.id])), 0, true)?.total).toBe(8);
    });
    it('is an optional spell-damage modifier (tick), not applied on its own', () => {
        const [m] = getBloodRageSpellModifiers(raging(bloodrager(4, [atk.id])), atk);
        expect(m).toMatchObject({ id: 'class:bloodrager:blood-rage-spell', bonus: 2, bonusType: 'untyped', selectors: ['spell-damage'], conditions: [] });
        expect(m.source).toMatch(/failure/);
        expect(m.sourceIt).toMatch(/fallisci/);
    });
    it('Rising Blood Magic: +1 from Drained 1', () => {
        const c = raging(bloodrager(8, [atk.id], [['Rising Blood Magic', 4]]));
        expect(getBloodRageSpellDamage(c, 0, true)?.total).toBe(4);
        expect(getBloodRageSpellDamage(c, 1, true)).toMatchObject({ base: 4, bonus: 1, total: 5 });
        expect(getBloodRageSpellDamage(c, 3, true)?.total).toBe(5);
    });
    it('Surging Blood Magic: +2 more from Drained 2 (total +3)', () => {
        const c = raging(bloodrager(12, [atk.id], [['Rising Blood Magic', 4], ['Surging Blood Magic', 12]]));
        expect(getBloodRageSpellDamage(c, 1, true)?.total).toBe(4 + 1);
        expect(getBloodRageSpellDamage(c, 2, true)).toMatchObject({ bonus: 3, total: 7 });
    });
    it('Exultant Blood Magic: from Drained 2 the Rage damage is doubled instead', () => {
        const c = raging(bloodrager(18, [atk.id], [['Rising Blood Magic', 4], ['Surging Blood Magic', 12], ['Exultant Blood Magic', 18]]));
        expect(getBloodRageSpellDamage(c, 1, true)?.total).toBe(8 + 1);
        expect(getBloodRageSpellDamage(c, 2, true)).toMatchObject({ doubled: true, total: 16 });
        expect(getBloodRageSpellModifiers(c, atk, 2)[0].bonus).toBe(16);
    });
    it('uses the Drained value passed for the cast, not the one after it', () => {
        const c = changeDrained(raging(bloodrager(8, [atk.id], [['Rising Blood Magic', 4]])), 1);
        expect(getBloodRageSpellModifiers(c, atk)[0].bonus).toBe(5);
        expect(getBloodRageSpellModifiers(c, atk, 0)[0].bonus).toBe(4);
    });
    it('the Blood Magic feats only count for spells of the repertoire', () => {
        const c = raging(bloodrager(8, [atk.id], [['Rising Blood Magic', 4]]));
        expect(getBloodRageSpellDamage(c, 2, false)?.total).toBe(4);
    });
});

describe('Bloodrager: Harvest Blood', () => {
    it('is available with the Dedication', () => {
        expect(canHarvestBlood(bloodrager(4))).toBe(true);
        expect(canHarvestBlood(recalculateCharacter({ ...createEmptyCharacter(), level: 4 } as Character))).toBe(false);
    });
    it('reduces Drained by 1, gives temp HP = Con modifier (never lowers them) and turns on the +1 save toggle', () => {
        const drained = changeDrained(withCon14(bloodrager(4)), 2);
        expect(getHarvestBloodTempHp(drained)).toBe(2);
        const after = applyHarvestBlood(drained);
        expect(getDrainedValue(after)).toBe(1);
        expect(after.hitPoints.temporary).toBe(2);
        expect(isHarvestBloodActive(after)).toBe(true);
        expect(after.activeToggles).toContain(HARVEST_BLOOD_ATOM);
        const more = applyHarvestBlood({ ...after, hitPoints: { ...after.hitPoints, temporary: 9 } } as Character);
        expect(more.hitPoints.temporary).toBe(9);
        expect(getDrainedValue(more)).toBe(0);
        expect(getDrainedValue(applyHarvestBlood(more))).toBe(0);
    });
    it('the toggle is a situational effect with a +1 circumstance bonus to saving throws', () => {
        const base = bloodrager(4);
        const group = (c: Character) => collectSituationalEffects(c).groups.find(g => g.toggle === HARVEST_BLOOD_ATOM);
        expect(group(base)).toMatchObject({ on: false });
        const toggled = group(recalculateCharacter(applyHarvestBlood(base)));
        expect(toggled).toMatchObject({ on: true });
        expect(toggled?.effects[0]).toMatchObject({ kind: 'modifier', selectors: ['saving-throw'], bonusType: 'circumstance', value: 1 });
    });
});

describe('Bloodrager: Harvest Blood toggle (L-K4)', () => {
    it('pruneHarvestBloodToggle turns the toggle off only when the Bloodrager repertoire is gone', () => {
        const ids = [attackCantrips[0].id, plainCantrips[0].id];
        const on = applyHarvestBlood(changeDrained(bloodrager(4, ids), 1));
        expect(isHarvestBloodActive(on)).toBe(true);
        expect(pruneHarvestBloodToggle(on)).toBe(on);
        const animal = recalculateCharacter({ ...on, classSpecializationId: 'instinct_animal' } as Character);
        expect(pruneHarvestBloodToggle(animal).activeToggles).not.toContain(HARVEST_BLOOD_ATOM);
    });
    it('after the instinct change the toggle is gone from the recalculated character and does not come back', () => {
        const ids = [attackCantrips[0].id, plainCantrips[0].id];
        const on = applyHarvestBlood(changeDrained(bloodrager(4, ids), 1));
        const animal = recalculateCharacter({ ...on, classSpecializationId: 'instinct_animal' } as Character);
        expect(animal.activeToggles ?? []).not.toContain(HARVEST_BLOOD_ATOM);
        const back = recalculateCharacter({ ...animal, classSpecializationId: 'instinct_bloodrager' } as Character);
        expect(isHarvestBloodActive(back)).toBe(false);
    });
});

describe('Bloodrager: Drained dei lanci al cambio istinto (F3)', () => {
    const ids = () => [attackCantrips[0].id, plainCantrips[0].id];
    it('il Drained creato dai lanci e dai talenti e\' marcato e sparisce al cambio istinto', () => {
        const c = applyBloodragerExtraDrain(applyBloodragerCast(bloodrager(4, ids()), attackCantrips[0]));
        expect(getDrainedValue(c)).toBe(2);
        expect(c.conditions.find(x => getConditionSlug(x.id) === 'drained')?.source).toBe('bloodrager');
        const animal = recalculateCharacter({ ...c, classSpecializationId: 'instinct_animal' } as Character);
        expect(getDrainedValue(animal)).toBe(0);
        const back = recalculateCharacter({ ...animal, classSpecializationId: 'instinct_bloodrager' } as Character);
        expect(getDrainedValue(back)).toBe(0);
    });
    it('con il repertorio attivo la ricalcolazione non lo tocca', () => {
        const c = changeDrained(bloodrager(4, ids()), 3);
        expect(getDrainedValue(recalculateCharacter(c))).toBe(3);
    });
    it('un Risucchiato messo a mano (senza marcatura) resta anche dopo il cambio istinto', () => {
        const base = bloodrager(4, ids());
        const drainedId = changeDrained(base, 1).conditions.find(x => getConditionSlug(x.id) === 'drained')!.id;
        const manual = { ...base, conditions: [...base.conditions, { id: drainedId, value: 2 }] } as Character;
        const animal = recalculateCharacter({ ...manual, classSpecializationId: 'instinct_animal' } as Character);
        expect(getDrainedValue(animal)).toBe(2);
        // un lancio non marca un Drained manuale gia' presente
        expect(changeDrained(manual, 1).conditions.find(x => getConditionSlug(x.id) === 'drained')?.source).toBeUndefined();
    });
    it('Harvest Blood fino a 0 toglie la condizione', () => {
        const c = applyHarvestBlood(changeDrained(bloodrager(4, ids()), 1));
        expect(getDrainedValue(c)).toBe(0);
        expect(c.conditions.some(x => getConditionSlug(x.id) === 'drained')).toBe(false);
    });
});

// QA v6 G punto 2: after the instinct change and a reload the parked cantrips were deleted (initializeSpellcastingForClass dropped the block)
describe('Bloodrager: the two cantrips come back after switching instinct away and back, also through a reload', () => {
    const reload = (c: Character) => recalculateCharacter(initializeSpellcastingForClass(migrateCharacter(JSON.parse(JSON.stringify(c)) as Character)));
    it('keeps them parked without a spell DC while the Dedication does not apply, and gives them back', () => {
        const ids = [attackCantrips[0].id, plainCantrips[0].id];
        const c = bloodrager(4, ids);
        const animal = recalculateCharacter({ ...c, classSpecializationId: 'instinct_animal' } as Character);
        expect(characterHasAnySpells(animal)).toBe(false);
        const reloaded = reload(animal);
        expect(characterHasAnySpells(reloaded)).toBe(false);
        expect(reloaded.spellcasting?.archetypeCasting).toBeUndefined();
        expect(reloaded.spellcasting?.knownSpells ?? []).toEqual([]);
        // a second reload keeps the parking
        const back = recalculateCharacter({ ...reload(reloaded), classSpecializationId: 'instinct_bloodrager' } as Character);
        expect(back.spellcasting?.archetypeCasting).toBe('Bloodrager Archetype');
        expect(back.spellcasting?.knownSpells).toEqual(ids);
        expect(back.spellcasting?.dormantArchetypeEntries).toBeUndefined();
        expect(reload(back).spellcasting?.knownSpells).toEqual(ids);
    });
});
