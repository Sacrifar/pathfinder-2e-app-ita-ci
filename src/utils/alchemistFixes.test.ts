import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getDebilitatingBombConditions } from './alchemistBombs';
import { getAvailableElixirs, getElixirHealingBonus, getInvigoratingCounteract } from './alchemistElixirs';
import { getPoisonDC, getPoisonDamage, getPoisonKeyAbility } from './alchemistPoisons';
import { getResourceTemplatesForClass } from '../data/classResourceTemplates';

const ch = (level: number, int = 18): Character => ({ ...createEmptyCharacter(), level, abilityScores: { ...createEmptyCharacter().abilityScores, int } });

describe('Alchemist: no invented rules', () => {
    it('Bottled Optimism distinguishes attribute checks from skill checks', () => {
        const elixir = getAvailableElixirs(ch(1)).find(e => e.id === 'bottled-optimism');
        expect(elixir?.description).toContain('attack roll, attribute check, or skill check');
    });
    it('Debilitating Bomb base list matches Player Core', () => {
        expect(getDebilitatingBombConditions(ch(6))).toEqual(['dazzled', 'deafened', 'off-guard', 'speed-5']);
    });
    it('Soothing Vials gives no HP bonus; poisons use unmodified DC/dice and Int', () => {
        expect(getElixirHealingBonus(ch(1))).toBe(0);
        expect(getPoisonDC(ch(10), 25)).toBe(25);
        expect(getPoisonDamage('2d6', ch(14))).toBe('2d6');
        expect(getPoisonKeyAbility(ch(8))).toBe('int');
    });
    it('Invigorating counteract rank is half level rounded up', () => {
        expect(getInvigoratingCounteract(ch(5)).rank).toBe(3);
    });
    it('Versatile Vials resource is 2 + Int', () => {
        const t = getResourceTemplatesForClass('XwfcJuskrhI9GIjX').find(r => r.name === 'Versatile Vials')!;
        expect((t.maxUses as (l: number, c: Character) => number)(1, ch(1, 18))).toBe(6);
    });
});

import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getSaveDegreeAdjustments } from './saveDegreeUpgrades';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';

describe('Alchemist: recalculated features', () => {
    const build = (level: number): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Alchemist')!.id, level,
        classSpecializationId: 'P9quO9XZi3OWFe1k',
    } as Character);
    it('Toxicologist Field Discovery: poison resistance = half level from level 5', () => {
        expect(build(4).resistances?.some(r => r.type === 'poison')).toBeFalsy();
        expect(build(8).resistances?.find(r => r.type === 'poison')?.value).toBe(4);
    });
    it('la fonte di quella resistenza si chiama come il privilegio sulla scheda', () => {
        expect(build(8).resistances?.find(r => r.type === 'poison')?.source?.nameIt)
            .toBe(getClassFeatureNameIt('Field Discovery (Toxicologist)'));
    });
    it('Chemical Hardiness (11) and Explosion Dodger (15) upgrade successes', () => {
        expect(getSaveDegreeAdjustments(build(10)).fortitude.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(build(11)).fortitude.successToCriticalSuccess).toBe(true);
        expect(getSaveDegreeAdjustments(build(14)).reflex.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(build(15)).reflex.successToCriticalSuccess).toBe(true);
    });
});

import { getBombSplashDamage, getBombSplashRadius, getBombDamageDice, getBombDamageTotal, EXPANDED_SPLASH_TOGGLE } from './alchemistBombs';
describe('Bomb damage by versatile vial type (B397, B398, B399)', () => {
    // lesser 1st, moderate 4th, greater 12th, major 18th (Player Core 2)
    it.each([[1, 1], [3, 1], [4, 2], [11, 2], [12, 3], [17, 3], [18, 4], [20, 4]])('level %i: %id6, splash %i, no Int on damage', (level, tier) => {
        const c = ch(level, 18); // Int +4
        expect(getBombDamageDice(c)).toBe(`${tier}d6`);
        expect(getBombDamageTotal(c)).toBe(`${tier}d6`);
        expect(getBombSplashDamage(c)).toBe(tier);
    });
});
describe('Expanded Splash toggle', () => {
    it('radius 10 and +Int splash only while the toggle is on', () => {
        const base = { ...ch(10, 18), feats: [{ featId: 'expanded-splash', level: 10, source: 'class' }] } as Character;
        expect(getBombSplashRadius(base)).toBe(5);
        expect(getBombSplashDamage(base)).toBe(2); // moderate vial at level 10
        const on = { ...base, activeToggles: [EXPANDED_SPLASH_TOGGLE] };
        expect(getBombSplashRadius(on)).toBe(10);
        expect(getBombSplashDamage(on)).toBe(6); // 2 + Int 4
        expect(getBombSplashRadius({ ...ch(10), activeToggles: [EXPANDED_SPLASH_TOGGLE] })).toBe(5);
    });
});

describe('Splash equal to Int is a choice (B402) and Expanded Splash stacking (B403)', () => {
    const alchemist = (level: number, int: number, field: 'bomber' | 'toxicologist', featIds: string[] = [], toggled = false): Character => ({
        ...ch(level, int),
        classId: classes.find(c => c.name === 'Alchemist')!.id,
        classSpecializationId: field === 'bomber' ? '7JbiaZ8bxODM5mzS' : 'P9quO9XZi3OWFe1k',
        feats: featIds.map(featId => ({ featId, level, source: 'class' })),
        ...(toggled ? { activeToggles: [EXPANDED_SPLASH_TOGGLE] } : {}),
    } as unknown as Character);

    it('Bomber Int +3 at level 18: major vial splash 4 beats Int 3 (was 3)', () => {
        expect(getBombSplashDamage(alchemist(18, 16, 'bomber'))).toBe(4);
    });
    it('Bomber Int +4: level 1 splash 1 (Field Discovery needs level 5); level 5 → 4 (Int beats moderate 2); level 18 → 4 (Int = major vial)', () => {
        expect(getBombSplashDamage(alchemist(1, 18, 'bomber'))).toBe(1);
        expect(getBombSplashDamage(alchemist(5, 18, 'bomber'))).toBe(4);
        expect(getBombSplashDamage(alchemist(18, 18, 'bomber'))).toBe(4);
    });
    it('Calculated Splash (no Bomber): Int +4 at level 4 → 4 (moderate vial 2); Int +1 at level 18 → vial 4', () => {
        expect(getBombSplashDamage(alchemist(4, 18, 'toxicologist', ['calculated-splash']))).toBe(4);
        expect(getBombSplashDamage(alchemist(18, 12, 'toxicologist', ['calculated-splash']))).toBe(4);
    });
    it('Expanded Splash without Bomber and without Calculated Splash: vial + Int (2 + 4 at level 10)', () => {
        expect(getBombSplashDamage(alchemist(10, 18, 'toxicologist', ['expanded-splash'], true))).toBe(6);
    });
    it('Expanded Splash + Calculated Splash, no Bomber, Int +4: the Int-equal splash does not get the bonus (4), but the normal splash does (2 + 4 = 6 is better at level 10)', () => {
        // level 10: normal 2 + 4 = 6 beats Int-instead 4 (no Expanded bonus)
        expect(getBombSplashDamage(alchemist(10, 18, 'toxicologist', ['calculated-splash', 'expanded-splash'], true))).toBe(6);
        // never the Int splash plus the bonus (8): level 10 would show 8 if the bonus stacked on Int
        expect(getBombSplashDamage(alchemist(10, 18, 'toxicologist', ['calculated-splash', 'expanded-splash'], true))).not.toBe(8);
    });
    it('Expanded Splash + Bomber: the bonus stacks on the Int-equal splash (double Int, feat text)', () => {
        expect(getBombSplashDamage(alchemist(10, 18, 'bomber', ['expanded-splash'], true))).toBe(8);
    });
});

describe('Generic bomb description (B404)', () => {
    it('describes the versatile vial as acid, not fire', async () => {
        const { getAvailableBombTypes } = await import('./alchemistBombs');
        const bomb = getAvailableBombTypes(alchemist0())[0];
        expect(bomb.description).toMatch(/acid/);
        expect(bomb.description).not.toMatch(/deals fire/);
        expect(bomb.descriptionIt).toMatch(/acido/);
        expect(bomb.descriptionIt).not.toMatch(/infligge danni da fuoco/);
    });
});
function alchemist0(): Character {
    return { ...ch(5, 16), classId: classes.find(c => c.name === 'Alchemist')!.id } as unknown as Character;
}

describe('Alchemist: Uncanny Bombs, Mutant Physique', () => {
    it('Uncanny Bombs raises range to 60 ft from level 12', async () => {
        const { getBombRangeIncrement } = await import('./alchemistBombs');
        const c = { ...ch(12), feats: [{ featId: 'uncanny-bombs' }] } as unknown as Character;
        expect(getBombRangeIncrement(c)).toBe(60);
        expect(getBombRangeIncrement({ ...c, level: 11 })).toBe(20);
    });
    it('Juggernaut toggle gives half-level physical resistance only when active', async () => {
        const { getMutantPhysiqueResistance, JUGGERNAUT_PHYSIQUE_TOGGLE } = await import('./alchemistMutagens');
        const c = { ...ch(10), feats: [{ featId: 'mutant-physique' }] } as unknown as Character;
        expect(getMutantPhysiqueResistance(c)).toBe(0);
        expect(getMutantPhysiqueResistance({ ...c, activeToggles: [JUGGERNAUT_PHYSIQUE_TOGGLE] })).toBe(5);
    });
});

describe('Alchemist: Alchemical Familiar', () => {
    it('only grants Construct and uses the Int modifier', async () => {
        const { getAlchemicalFamiliarAbilities, getFamiliarIntelligenceBonus } = await import('./alchemicalFamiliar');
        const c = { ...ch(8, 18), feats: [{ featId: 'alchemical-familiar' }] } as unknown as Character;
        expect(getAlchemicalFamiliarAbilities(c).map(a => a.id)).toEqual(['construct']);
        expect(getFamiliarIntelligenceBonus(c)).toBe(4);
    });
});

describe('Alchemist: Versatile Vials counter', () => {
    it('spends and recovers vials on the class resource', async () => {
        const { spendVersatileVials, recoverVersatileVials } = await import('./alchemistVials');
        const base = { ...ch(9), customResources: [{ id: 'r', name: 'Fiale Versatili', max: 6, current: 6, frequency: 'daily' }] } as unknown as Character;
        const spent = spendVersatileVials(base, 2);
        expect(spent.customResources[0].current).toBe(4);
        expect(recoverVersatileVials(spent).customResources[0].current).toBe(6);
        expect(spendVersatileVials({ ...base, customResources: [{ ...base.customResources[0], current: 1 }] }, 2).customResources[0].current).toBe(1);
    });
});

describe('Alchemist: Advanced Alchemy eligibility', () => {
    it('requires formula, level and consumable alchemical item', async () => {
        const { isEligibleAdvancedAlchemyItem } = await import('./alchemistQuickAlchemy');
        const c = { ...ch(5), formulas: ['a', 'b', 'c'] } as unknown as Character;
        const ok = { id: 'a', level: 3, traits: ['alchemical', 'consumable'] };
        expect(isEligibleAdvancedAlchemyItem(c, ok)).toBe(true);
        expect(isEligibleAdvancedAlchemyItem(c, { ...ok, id: 'z' })).toBe(false);
        expect(isEligibleAdvancedAlchemyItem(c, { ...ok, level: 6 })).toBe(false);
        expect(isEligibleAdvancedAlchemyItem(c, { ...ok, traits: ['alchemical'] })).toBe(false);
    });
});

describe('Alchemist: Formula Book allowance', () => {
    it('2 at level 1, +2 per level', async () => {
        const { getFormulaBookClassAllowance } = await import('./alchemistQuickAlchemy');
        expect(getFormulaBookClassAllowance(ch(1))).toBe(2);
        expect(getFormulaBookClassAllowance(ch(5))).toBe(10);
    });
});

import { getAlchemistFieldFormulaOptions, toggleAlchemistFieldFormula } from './alchemistFieldFormulas';

describe('Alchemist: research field formulas', () => {
    const base = (): Character => ({ ...ch(1), classId: 'XwfcJuskrhI9GIjX', classSpecializationId: '7JbiaZ8bxODM5mzS' });
    it('bomber offers only common 1st-level bombs; max 2, removable', () => {
        const c = base();
        const opts = getAlchemistFieldFormulaOptions(c);
        expect(opts.length).toBeGreaterThanOrEqual(3);
        expect(opts.every(i => i.traits.includes('bomb') && i.level === 1 && i.rarity === 'common')).toBe(true);
        let r = toggleAlchemistFieldFormula(c, opts[0].id);
        r = toggleAlchemistFieldFormula(r, opts[1].id);
        r = toggleAlchemistFieldFormula(r, opts[2].id);
        expect(r.alchemistFieldFormulas).toEqual([opts[0].id, opts[1].id]);
        expect(r.formulas).toEqual([opts[0].id, opts[1].id]);
        r = toggleAlchemistFieldFormula(r, opts[0].id);
        expect(r.formulas).toEqual([opts[1].id]);
    });
    it('chirurgeon options are healing elixirs; non-alchemist gets none', () => {
        const c = { ...base(), classSpecializationId: 'eNZnx4LISDNftbx2' };
        const opts = getAlchemistFieldFormulaOptions(c);
        expect(opts.length).toBeGreaterThan(0);
        expect(opts.every(i => i.traits.includes('elixir') && i.traits.includes('healing'))).toBe(true);
        expect(getAlchemistFieldFormulaOptions(ch(1))).toEqual([]);
    });
});

describe('Alchemist: Mutant Physique, Bestial Mutagen', () => {
    it('toggle gives Intimidation item bonus by tier and claws/jaws one step up with deadly d10', async () => {
        const { BESTIAL_PHYSIQUE_TOGGLE, getMutantPhysiqueIntimidationBonus, getBestialPhysiqueStrikes } = await import('./alchemistPhysicalMutagens');
        const c = { ...ch(8), feats: [{ featId: 'mutant-physique' }] } as unknown as Character;
        expect(getMutantPhysiqueIntimidationBonus(c)).toBe(0);
        expect(getBestialPhysiqueStrikes(c)).toEqual([]);
        const on = { ...c, activeToggles: [BESTIAL_PHYSIQUE_TOGGLE] };
        expect(getMutantPhysiqueIntimidationBonus(on)).toBe(2);
        const [claw, jaws] = getBestialPhysiqueStrikes(on);
        expect([claw.damage, jaws.damage]).toEqual(['2d8', '2d10']);
        expect(claw.traits).toEqual(expect.arrayContaining(['agile', 'deadly-d10']));
        expect(getMutantPhysiqueIntimidationBonus({ ...on, level: 17 })).toBe(4);
        expect(getBestialPhysiqueStrikes({ ...on, level: 11 })[0].damage).toBe('3d10');
    });
    it('recalculation adds and removes the Intimidation buff; the strikes join the unarmed list', async () => {
        const { BESTIAL_PHYSIQUE_TOGGLE } = await import('./alchemistPhysicalMutagens');
        const { recalculateCharacter } = await import('./characterRecalculator');
        const { getGrantedUnarmedStrikes } = await import('./grantedUnarmedStrikes');
        const { getFeatById } = await import('../data');
        const feat = getFeatById('mutant-physique')!;
        const c = { ...ch(8), classId: 'XwfcJuskrhI9GIjX', feats: [{ featId: feat.rawId || feat.id, level: 8, source: 'class' }] } as unknown as Character;
        const on = recalculateCharacter({ ...c, activeToggles: [BESTIAL_PHYSIQUE_TOGGLE] });
        expect(on.buffs?.find(b => b.selector === 'skill-intimidation')?.bonus).toBe(2);
        expect(getGrantedUnarmedStrikes(on).map(w => w.id)).toContain('bestial-mutagen-claw');
        const off = recalculateCharacter({ ...on, activeToggles: [] });
        expect(off.buffs?.some(b => b.selector === 'skill-intimidation')).toBe(false);
    });
});

describe('Alchemist: feat detectors accept the Foundry _id', () => {
    it('every slug/_id pair in alchemistSimpleFeats.ts matches the game data', async () => {
        const { readFileSync } = await import('fs');
        const { getFeatById } = await import('../data');
        const src = readFileSync('src/utils/alchemistSimpleFeats.ts', 'utf8');
        const bad: string[] = [];
        for (const m of src.matchAll(/feat\.featId === '([a-z-]+)' \|\| feat\.featId === '([A-Za-z0-9]{16})'/g)) {
            const f = getFeatById(m[1]);
            if (f && f.rawId !== m[2]) bad.push(m[1]);
        }
        expect(bad).toEqual([]);
    });
});

describe('Alchemist: Quick Alchemy creates the item', () => {
    it('spends vials, stacks a flagged inventory entry, respects eligibility and Double Brew; clear removes it', async () => {
        const { createQuickAlchemyItem, countQuickAlchemyItems, clearQuickAlchemyItems } = await import('./alchemistQuickAlchemy');
        const { findVersatileVialsResource } = await import('./alchemistVials');
        const item = { id: 'x1', name: 'Elixir', level: 1, traits: ['consumable', 'alchemical'], bulk: 0.1 };
        const base = { ...ch(9), formulas: ['x1'], customResources: [{ id: 'r', name: 'Versatile Vials', max: 6, current: 6, frequency: 'daily' }] } as unknown as Character;
        const vials = findVersatileVialsResource(base)!.current;
        const a = createQuickAlchemyItem(base, item, 2);
        expect(findVersatileVialsResource(a)!.current).toBe(vials - 2);
        const b = createQuickAlchemyItem(a, item, 1);
        expect(b.equipment).toHaveLength(1);
        expect(countQuickAlchemyItems(b)).toBe(3);
        expect(createQuickAlchemyItem(base, { ...item, id: 'unknown' }, 1)).toBe(base);
        expect(createQuickAlchemyItem({ ...base, level: 5 }, item, 2)).toEqual({ ...base, level: 5 });
        expect(clearQuickAlchemyItems(b).equipment).toEqual([]);
    });
});

describe('Alchemist: Formula Book item', () => {
    it('is added once on explicit request, never twice', async () => {
        const { addFormulaBookItem, hasFormulaBookItem, getFormulaBookGear } = await import('./alchemistQuickAlchemy');
        expect(getFormulaBookGear()).not.toBeNull();
        const c = ch(1);
        expect(hasFormulaBookItem(c)).toBe(false);
        const a = addFormulaBookItem(c);
        expect(a.equipment).toHaveLength(1);
        expect(hasFormulaBookItem(a)).toBe(true);
        expect(addFormulaBookItem(a)).toBe(a);
    });
});

describe('Alchemist: physical mutagens (full effects)', () => {
    const buffOf = (c: Character, selector: string) => c.buffs?.find(b => b.selector === selector && b.source === 'alchemist:physical-mutagen');
    it('Bestial without the feat: Athletics/unarmed bonus and -2 drawbacks, plain claws (no deadly), no Intimidation', async () => {
        const m = await import('./alchemistPhysicalMutagens');
        const { recalculateCharacter } = await import('./characterRecalculator');
        const c = recalculateCharacter(m.setPhysicalMutagen({ ...ch(5), classId: 'XwfcJuskrhI9GIjX' } as Character, 'bestial', true));
        expect(buffOf(c, 'skill-athletics')?.bonus).toBe(2);
        expect(buffOf(c, 'unarmed-attack')?.bonus).toBe(2);
        for (const s of ['reflex', 'skill-acrobatics', 'skill-stealth']) expect(buffOf(c, s)).toMatchObject({ bonus: -2, type: 'penalty' });
        expect(buffOf(c, 'skill-intimidation')).toBeUndefined();
        const [claw] = m.getBestialPhysiqueStrikes(c);
        expect(claw.damage).toBe('2d6');
        expect(claw.traits).not.toContain('deadly-d10');
    });
    it('quality pick is capped by level and falls back to the best one', async () => {
        const m = await import('./alchemistPhysicalMutagens');
        const c = ch(12);
        expect(m.getMutagenTier(c).tier).toBe('greater');
        expect(m.getMutagenTier(m.setMutagenTier(c, 'lesser')).bonus).toBe(1);
        expect(m.getMutagenTier(m.setMutagenTier(c, 'major')).tier).toBe('greater');
        expect(m.getAvailableMutagenTiers(ch(2))).toEqual(['lesser']);
    });
    it('Juggernaut and Quicksilver: item bonuses, penalties and Speed bonus; toggles off remove everything', async () => {
        const m = await import('./alchemistPhysicalMutagens');
        const { recalculateCharacter } = await import('./characterRecalculator');
        const { getAncestries } = await import('../data');
        const human = getAncestries().find(x => x.name === 'Human')!;
        const base = { ...ch(11), classId: 'XwfcJuskrhI9GIjX', ancestryId: human.id } as Character;
        const c = recalculateCharacter(m.setPhysicalMutagen(m.setPhysicalMutagen(base, 'juggernaut', true), 'quicksilver', true));
        expect(buffOf(c, 'fortitude')).toMatchObject({ bonus: 3, type: 'item' });
        expect(buffOf(c, 'will')?.bonus).toBe(-2);
        expect(buffOf(c, 'skill-thievery')?.bonus).toBe(3);
        expect(buffOf(c, 'speed')).toMatchObject({ bonus: 15, type: 'status' });
        const off = recalculateCharacter({ ...c, activeToggles: [] });
        expect(c.speed.land - off.speed.land).toBe(15);
        const noMutagens = recalculateCharacter({ ...c, activeToggles: [] });
        expect(noMutagens.buffs?.some(b => b.source === 'alchemist:physical-mutagen')).toBe(false);
    });
    it('Bestial item bonus reaches the unarmed attack roll but not a weapon', async () => {
        const { combineItemBonus } = await import('./conditionModifiers');
        const buffs = [{ type: 'item', selector: 'unarmed-attack', bonus: 2 }] as never;
        expect(combineItemBonus(0, buffs, ['attack', 'unarmed-attack'])).toBe(2);
        expect(combineItemBonus(0, buffs, ['attack'])).toBe(0);
    });
});

describe('Alchemist: mutagen activation effects, save degrees and Dex attacks', () => {
    const withHp = (level: number): Character => ({ ...ch(level), classId: 'XwfcJuskrhI9GIjX', hitPoints: { current: 40, max: 60, temporary: 0 } } as Character);
    it('Juggernaut gives the temporary HP of the quality (no stacking); Quicksilver costs twice the level, temp HP first', async () => {
        const m = await import('./alchemistPhysicalMutagens');
        expect(m.setPhysicalMutagen(withHp(5), 'juggernaut', true).hitPoints.temporary).toBe(10);
        expect(m.setPhysicalMutagen(m.setMutagenTier(withHp(12), 'lesser'), 'juggernaut', true).hitPoints.temporary).toBe(5);
        const high = { ...withHp(5), hitPoints: { current: 40, max: 60, temporary: 20 } } as Character;
        expect(m.setPhysicalMutagen(high, 'juggernaut', true).hitPoints.temporary).toBe(20);
        const q = m.setPhysicalMutagen(withHp(5), 'quicksilver', true);
        expect(q.hitPoints.current).toBe(30);
        const qTemp = m.setPhysicalMutagen({ ...withHp(5), hitPoints: { current: 40, max: 60, temporary: 4 } } as Character, 'quicksilver', true);
        expect(qTemp.hitPoints).toMatchObject({ current: 34, temporary: 0 });
        // already on: no second loss
        expect(m.setPhysicalMutagen(q, 'quicksilver', true).hitPoints.current).toBe(30);
    });
    it('Juggernaut greater/major upgrade Fortitude degrees', async () => {
        const m = await import('./alchemistPhysicalMutagens');
        const lvl = (l: number, tier?: 'lesser' | 'greater' | 'major') => m.setMutagenTier(m.setPhysicalMutagen({ ...ch(l), classId: 'XwfcJuskrhI9GIjX' } as Character, 'juggernaut', true), tier ?? null);
        expect(getSaveDegreeAdjustments(lvl(12, 'lesser')).fortitude.criticalFailureToFailure).toBe(false);
        expect(getSaveDegreeAdjustments(lvl(9)).fortitude.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(lvl(12, 'greater')).fortitude.successToCriticalSuccess).toBe(true);
        expect(getSaveDegreeAdjustments(lvl(12, 'greater')).fortitude.criticalFailureToFailure).toBe(false);
        expect(getSaveDegreeAdjustments(lvl(17, 'major')).fortitude.criticalFailureToFailure).toBe(true);
    });
    it('Quicksilver gives an item bonus to Dexterity-based attacks only', async () => {
        const m = await import('./alchemistPhysicalMutagens');
        const { recalculateCharacter } = await import('./characterRecalculator');
        const c = recalculateCharacter(m.setPhysicalMutagen({ ...ch(11), classId: 'XwfcJuskrhI9GIjX' } as Character, 'quicksilver', true));
        expect(c.buffs?.find(b => b.selector === 'dex-attack')).toMatchObject({ bonus: 3, type: 'item' });
    });
});

describe('Alchemist: Quick Vial', () => {
    it('creates a flagged vial for free, stacks, and is discarded with the other Quick Alchemy items', async () => {
        const { createQuickVial, countQuickAlchemyItems, clearQuickAlchemyItems } = await import('./alchemistQuickAlchemy');
        const c = createQuickVial(createQuickVial({ ...ch(5), classId: 'XwfcJuskrhI9GIjX' } as Character));
        expect(c.equipment).toHaveLength(1);
        expect(c.equipment?.[0]).toMatchObject({ name: 'Quick Vial', quantity: 2, quickAlchemy: true });
        expect(countQuickAlchemyItems(c)).toBe(2);
        expect(clearQuickAlchemyItems(c).equipment).toHaveLength(0);
    });
});

describe('Quick Alchemy: etichetta del pulsante Crea', () => {
    it('ogni segnaposto {n} viene sostituito (EN e IT)', async () => {
        const { en } = await import('../i18n/en');
        const { it: itDict } = await import('../i18n/it');
        for (const dict of [en, itDict] as Array<Record<string, string>>) {
            const label = dict['alchemist.quickAlchemyCreate'].replace(/\{n\}/g, '2');
            expect(label).not.toContain('{n}');
            expect(label.match(/2/g)?.length).toBe(2);
        }
    });
    it('singolare/plurale corretti: 1 fiala, 2 fiale / 1 vial, 2 vials', async () => {
        const { en } = await import('../i18n/en');
        const { it: itDict } = await import('../i18n/it');
        const pick = (d: Record<string, string>, n: number) => d[n === 1 ? 'alchemist.quickAlchemyCreate' : 'alchemist.quickAlchemyCreatePlural'].replace(/\{n\}/g, String(n));
        expect(pick(en as Record<string, string>, 1)).toMatch(/1 vial\)/);
        expect(pick(en as Record<string, string>, 2)).toMatch(/2 vials\)/);
        expect(pick(itDict as Record<string, string>, 1)).toMatch(/1 fiala\)/);
        expect(pick(itDict as Record<string, string>, 2)).toMatch(/2 fiale\)/);
    });
});
