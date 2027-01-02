import { describe, it, expect } from 'vitest';
import { ancestries, classes, getArmor, getWeapons } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { tickTurnEffects } from './turnEffects';
import { getSaveDegreeAdjustments } from './saveDegreeUpgrades';
import { calculateSkills, getAC } from './sheetStats';
import { buildPrintPage1, getSheetContext } from './printSheet';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { prepareCharacterUpdate } from './characterUpdate';
import { getEffectiveConditions } from './conditionModifiers';
import { calculateSavingThrow, getWeaponAttackBonus, getWeaponDamageParts } from './pf2e-math';
import { getClassIdByName } from '../data/classMetadata';
import { getCharacterSize } from './recalcMovementSenses';
import {
    applyFuriousFinish, applyRenewedVigor, getAnimalSkinAc, getBloodragerBleed, getFuriousFinishBonus, hasBrutalityCritSpec,
} from './barbarianFeatEffects';
import { getElementalEvolutionOptions, getRageDamageType, startRaging, stopRaging } from './barbarianRage';
import { hasAutoCriticalSpecialization } from './monkStrikeAlterations';

const classId = classes.find(c => c.name === 'Barbarian')!.id;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (extra: Partial<Character> = {}, raging = true): Character => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId, ancestryId: ancestries.find(a => a.name === 'Human')!.id, level: 8, classSpecializationId: 'instinct_fury', ...extra } as Character);
    return raging ? startRaging(c) : c;
};
const sword = getWeapons().find(w => w.name === 'Longsword')!;
const bow = getWeapons().find(w => w.name === 'Shortbow')!;

describe('Brutality', () => {
    it('critical specialization only while raging, melee only, level 5+', () => {
        expect(hasBrutalityCritSpec(build({ level: 5 }), sword)).toBe(true);
        expect(hasAutoCriticalSpecialization(build({ level: 5 }), sword as never)).toBe(true);
        expect(hasBrutalityCritSpec(build({ level: 5 }, false), sword)).toBe(false);
        expect(hasBrutalityCritSpec(build({ level: 5 }), bow)).toBe(false);
        expect(hasBrutalityCritSpec(build({ level: 4 }), sword)).toBe(false);
    });
});

describe('Animal Skin', () => {
    it('in Ira i limiti di Des della Montagna e della pelle valgono una volta, anche con gli abiti', () => {
        for (const equippedArmor of [undefined, getArmor().find(a => a.name === "Explorer's Clothing")!.id]) {
            const base = build({
                level: 16, classSpecializationId: 'instinct_animal', equippedArmor,
                feats: [feat('Monk Dedication', 2), feat('Mountain Stance', 4), feat('Animal Skin', 6), feat('Crane Stance', 8)],
            }, false);
            const defense = (c: Character, dex = 20) => {
                const updated = prepareCharacterUpdate(c);
                return { ...updated, abilityScores: { ...updated.abilityScores, dex } };
            };
            expect(ac(defense(startRaging(base)), 20)).toBe(36);
            expect(ac(defense(startRaging(setStrikeStance(base, 'stance:crane-stance', true))), 20)).toBe(37);
            const mountain = setStrikeStance(base, 'stance:mountain-stance', true);
            expect(ac(defense(mountain), 20)).toBe(34);
            const upgrades = [feat('Mountain Stronghold', 10), feat('Mountain Quake', 14)];
            for (const cap of [0, 1, 2]) {
                const both = defense(startRaging({ ...mountain, feats: [...mountain.feats, ...upgrades.slice(0, cap)] }));
                for (const dex of [8, 16, 18, 20]) {
                    expect.soft(ac(both, dex)).toBe(34 + Math.min(cap, dex / 2 - 5));
                }
                expect.soft(buildPrintPage1(both, 'it').ac).toMatchObject({ ability: cap, total: 34 + cap });
                const tighter = { ...both, armorClass: { ...both.armorClass, dexCap: 1 } };
                expect.soft(ac(tighter, 20)).toBe(34 + Math.min(1, cap));
            }
        }
    });
    const ac = (c: Character, dex = 16) => getAC({ ...c, abilityScores: { ...c.abilityScores, dex } }, getSheetContext(c).conditionPenalties);
    it('al 6° esperto anche senza Ira, senza CD di classe spuria né riduzione di gradi superiori', () => {
        for (const featId of ['animal-skin', feat('Animal Skin').featId]) {
            const c = build({ level: 6, classSpecializationId: 'instinct_animal', feats: [{ featId, level: 6, source: 'class' }] }, false);
            expect.soft(c.armorClass.proficiency).toBe('expert');
            expect.soft(c.classDCs?.map(d => d.classType) ?? []).not.toContain('unarmored');
            expect.soft(ac(c)).toBe(23);
            expect.soft(ac(c, 18)).toBe(24);
            expect.soft(ac(startRaging(c), 18)).toBe(25);
            const low = recalculateCharacter({ ...c, level: 5 });
            expect(low.armorClass.proficiency).toBe('trained');
            expect.soft(ac(recalculateCharacter({ ...low, level: 6 }))).toBe(23);
            expect(recalculateCharacter({ ...c, level: 20 }).armorClass.proficiency).toBe('master');
            expect(recalculateCharacter({ ...c, feats: [] }).armorClass.proficiency).toBe('trained');
        }
    });
    it('in Ira il bonus vale con gli abiti da esploratore e non con una corazza di cuoio', () => {
        const wear = (name: string) => build({ level: 6, feats: [feat('Animal Skin', 6)], equippedArmor: getArmor().find(a => a.name === name)!.id }, false);
        const clothing = wear("Explorer's Clothing");
        expect.soft(ac(startRaging(clothing)) - ac(clothing)).toBe(2);
        expect(getAnimalSkinAc(startRaging(wear('Leather Armor')))).toBeNull();
    });
    it('raging and unarmored: +2 item (+3 from 13th) and Dex cap 3', () => {
        const c = build({ feats: [feat('Animal Skin', 6)] });
        expect(getAnimalSkinAc(c)).toEqual({ bonus: 2, dexCap: 3 });
        expect(getAnimalSkinAc(build({ feats: [feat('Animal Skin', 6)], level: 13 }))).toEqual({ bonus: 3, dexCap: 3 });
        expect(getAnimalSkinAc(build({ feats: [feat('Animal Skin', 6)] }, false))).toBeNull();
        expect(getAnimalSkinAc(build())).toBeNull();
    });
    it('raises AC while raging', () => {
        const withFeat = build({ feats: [feat('Animal Skin', 6)] });
        const off = { ...withFeat, activeRage: undefined } as Character;
        expect(getAC(withFeat, {} as never)).toBe(getAC(off, {} as never) + 2);
    });
});

describe('Rage actions', () => {
    it('Renewed Vigor: half level + Con, or level + Con after attacking, higher temp HP only', () => {
        const c = build();
        const con = Math.floor((c.abilityScores.con - 10) / 2);
        expect(c.hitPoints.temporary).toBe(8 + con);
        expect(applyRenewedVigor(c, false).hitPoints.temporary).toBe(8 + con);
        const low = { ...c, hitPoints: { ...c.hitPoints, temporary: 0 } } as Character;
        expect(applyRenewedVigor(low, false).hitPoints.temporary).toBe(4 + con);
        expect(applyRenewedVigor(low, true).hitPoints.temporary).toBe(8 + con);
    });
    it('Furious Finish: rounds left on the Strike, then Fatigued without a lingering damage buff', () => {
        const c = build();
        const r = { ...c, activeRage: { ...c.activeRage!, roundsRemaining: 7 } } as Character;
        const done = applyFuriousFinish(r);
        expect(done.activeRage).toBeUndefined();
        expect(getFuriousFinishBonus(r)).toBe(7);
        expect(getFuriousFinishBonus({ ...r, activeRage: { ...r.activeRage!, roundsRemaining: 12 } })).toBe(10);
        expect(done.conditions.length).toBe(r.conditions.length + 1);
        expect(done.buffs.some(b => b.id === 'furious-finish')).toBe(false);
        expect(tickTurnEffects(done).buffs.some(b => b.id === 'furious-finish')).toBe(false);
    });
});

describe('Instinct details', () => {
    it('Ligneous wooden rage: land Speed -10 only with the option on', () => {
        const c = build({ classSpecializationId: 'instinct_ligneous' });
        const on = recalculateCharacter({ ...c, activeRage: { ...c.activeRage!, instinctEmpowered: true } } as Character);
        const off = recalculateCharacter(c);
        expect(off.speed.land - on.speed.land).toBe(10);
    });
    it('Decay rotting rage: damage at the end of the turn (temp HP first), only with the option on', () => {
        const c = build({ classSpecializationId: 'instinct_decay', level: 7 });
        const on = { ...c, activeRage: { ...c.activeRage!, instinctEmpowered: true }, hitPoints: { ...c.hitPoints, temporary: 3, current: 20 } } as Character;
        const after = tickTurnEffects(on);
        expect(after.hitPoints).toMatchObject({ temporary: 0, current: 18 });
        expect(tickTurnEffects({ ...on, activeRage: { ...on.activeRage!, instinctEmpowered: false } }).hitPoints.current).toBe(20);
    });
    it('Bloodrager bleed: 1/2/4 while raging', () => {
        const bl = (level: number) => build({ classSpecializationId: 'instinct_bloodrager', level });
        expect([1, 7, 15].map(l => getBloodragerBleed(bl(l)))).toEqual([1, 2, 4]);
        expect(getBloodragerBleed(build({ classSpecializationId: 'instinct_bloodrager' }, false))).toBe(0);
    });
    it('Elemental Evolution: second damage type used when the instinct option is on', () => {
        const c = build({
            classSpecializationId: 'instinct_elemental', level: 4, feats: [feat('Elemental Evolution', 2)],
            barbarianInstinctChoice: { elementalElement: 'air', elementalDamageType: 'electricity', elementalEvolution: 'cold' },
        });
        expect(getElementalEvolutionOptions(c)).toEqual(['cold', 'slashing']);
        expect(getRageDamageType(c, 'slashing')).toBe('electricity');
        const on = { ...c, activeRage: { ...c.activeRage!, instinctEmpowered: true } } as Character;
        expect(getRageDamageType(on, 'slashing')).toBe('cold');
    });
});

describe('Barbarian feat toggles', () => {
    it('Desperate Wrath: +2 attack, -1 AC and saves with the toggle', () => {
        const off = build({ feats: [feat('Desperate Wrath', 16)], level: 16 }, false);
        const on = recalculateCharacter(setSituationToggle(off, 'self:effect:desperate-wrath', true));
        expect(on.buffs.find(b => b.selector === 'attack' && b.source?.includes('Desperate Wrath'))?.bonus).toBe(2);
        expect(on.buffs.find(b => b.selector === 'ac' && b.source?.includes('Desperate Wrath'))?.bonus).toBe(-1);
        expect(off.buffs.some(b => b.source?.includes('Desperate Wrath'))).toBe(false);
    });
    it('Come and Get Me: off-guard -2 AC with the toggle', () => {
        const off = build({ feats: [feat('Come and Get Me', 10)], level: 10 }, false);
        const on = recalculateCharacter(setSituationToggle(off, 'self:effect:come-and-get-me', true));
        expect(on.buffs.find(b => b.selector === 'ac' && b.source?.includes('Come and Get Me'))?.bonus).toBe(-2);
    });
    it("Giant's Stature concede Maldestro 1 una volta sola fino alla fine della Furia", () => {
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        const valori = (c: Character) => {
            const pg = { ...c, abilityScores: { ...c.abilityScores, str: 10, dex: 18 } };
            const { conditionPenalties, armorPenaltyInfo } = getSheetContext(pg);
            return [getWeaponAttackBonus(pg, rapier), getWeaponDamageParts(pg, rapier)!.fixed,
                getAC(pg, conditionPenalties), calculateSavingThrow(pg, 'reflex'),
                ...calculateSkills(pg, conditionPenalties, armorPenaltyInfo).filter(s => s.ability === 'dex').map(s => s.modifier)];
        };
        for (const featId of [feat("Giant's Stature").featId, "giant's-stature"]) {
            const base = build({ feats: [{ featId, level: 6, source: 'class' }], level: 6,
                variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
                secondaryClassId: getClassIdByName('Rogue')!, secondaryClassSpecializationId: 'racket_thief' });
            const on = recalculateCharacter(setSituationToggle(base, 'self:effect:giants-stature', true));
            const clumsy = (pg: Character) => getEffectiveConditions(pg).filter(c => c.id === 'clumsy').map(c => c.value);
            expect.soft(clumsy(on)).toEqual([1]);
            expect.soft(on.conditions.some(c => c.id === 'clumsy')).toBe(false);
            expect.soft(on.buffs.some(b => b.source?.includes("Giant's Stature"))).toBe(false);
            expect.soft(valori(on)).toEqual(valori(base).map(n => n - 1));
            expect.soft(clumsy({ ...on, conditions: [{ id: 'clumsy', value: 2 }] })).toEqual([2]);
            expect.soft(clumsy(stopRaging(on))).toEqual([]);
            const lower = recalculateCharacter({ ...on, level: 5 });
            expect.soft(clumsy(lower)).toEqual([]);
            expect.soft(clumsy(recalculateCharacter({ ...lower, level: 6 }))).toEqual([1]);
        }
    });
    it('Giant Stature makes you Large; Titan Stature Huge', () => {
        const f = build({ feats: [feat("Giant's Stature", 6), feat("Titan's Stature", 12)], level: 12 }, false);
        const g = recalculateCharacter(setSituationToggle(f, 'self:effect:giants-stature', true));
        expect(getCharacterSize(g)).toBe('large');
        const t = recalculateCharacter(setSituationToggle(g, 'self:effect:titans-stature', true));
        expect(getCharacterSize(t)).toBe('huge');
    });
    it('Dragon Rage Wings: fly Speed = land Speed while raging with the toggle', () => {
        const f = build({ feats: [feat("Dragon's Rage Wings", 12)], level: 12 }, false);
        const on = recalculateCharacter(setSituationToggle(startRaging(f), 'self:effect:dragons-rage-wings', true));
        expect(on.speed.fly).toBe(on.speed.land);
        expect(recalculateCharacter(f).speed.fly).toBeUndefined();
    });
});

describe('Class features checked against the code', () => {
    it('Juggernaut / Greater Juggernaut / Indomitable Will come from the saving throw ranks', () => {
        const adj = (level: number) => getSaveDegreeAdjustments(build({ level }, false));
        expect(adj(6).fortitude.successToCriticalSuccess).toBe(false);
        expect(adj(7).fortitude.successToCriticalSuccess).toBe(true);
        expect(adj(13).fortitude.criticalFailureToFailure).toBe(true);
        expect(adj(14).will.successToCriticalSuccess).toBe(false);
        expect(adj(15).will.successToCriticalSuccess).toBe(true);
    });
    it('Invulnerable Rager: heavy armor trained, expert at 13', () => {
        const heavy = (level: number) => build({ level, feats: [feat('Invulnerable Rager', 8)] }, false).armorProficiencies.find(p => p.category === 'heavy')?.proficiency;
        expect(heavy(8)).toBe('trained');
        expect(heavy(13)).toBe('expert');
    });
});
