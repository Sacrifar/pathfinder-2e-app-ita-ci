import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getArmor, getWeapons } from '../data/pf2e-loader';
import { calculateWeaponDamage, calculateSavingThrow } from './pf2e-math';
import { setSituationToggle } from './situationalToggles';
import { applyEncounterEndEffects, applyTurnStartEffects } from './turnEffects';
import { recalculateCharacter } from './characterRecalculator';
import { getTauntPenalty } from './guardianTaunt';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAppliedDamageDice, collectSituationalEffects } from './situationalEffects';
import { getFeats, getShields } from '../data/pf2e-loader';
import { hasToughToKill, setToughToKillUsed, resetToughToKill } from './guardianToughToKill';
import { getSaveDegreeAdjustments } from './saveDegreeUpgrades';
import { evaluateFormulaWithCharacter } from './formulaEvaluator';

const guardian = classes.find(c => c.name === 'Guardian')!;
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: guardian.id, level: 4, ...extra } as Character);
const armorId = (cat: string) => getArmor().filter(a => a.category === cat && !a.name.includes('(')).sort((a, b) => (a.level ?? 0) - (b.level ?? 0))[0].id;

describe('Guardian fixes', () => {
    it("Guardian's Armor: physical resistance 1 + half level with medium/heavy armor only", () => {
        const heavy = build({ equippedArmor: armorId('heavy') });
        expect(heavy.resistances.find(r => r.type === 'physical')?.value).toBe(3);
        expect(build({ equippedArmor: armorId('light') }).resistances.some(r => r.type === 'physical' && !r.conditional)).toBe(false);
    });

    it('Tough to Kill: dying limit 5 (Diehard)', () => {
        expect(build({}).generalStats?.dyingMax).toBe(5);
    });

    it('Sure-Footed: no clumsy AC penalty with medium armor only', () => {
        const penalties = calculateConditionPenalties([{ id: 'clumsy', value: 2 }]);
        const feats = [{ featId: 'sure-footed', level: 10, source: 'class' as const }];
        const withFeat = (id: string) => build({ level: 10, equippedArmor: id, feats });
        const medium = armorId('medium');
        const noFeat = build({ level: 10, equippedArmor: medium });
        expect(getAC(withFeat(medium), penalties) - getAC(noFeat, penalties)).toBe(2);
        const light = armorId('light');
        expect(getAC(withFeat(light), penalties)).toBe(getAC(build({ level: 10, equippedArmor: light }), penalties));
    });

    it('Bodyguard: taunt penalty -2 only against the charge', () => {
        const ch = build({
            feats: [{ featId: 'bodyguard', level: 1, source: 'class' as const }],
            guardianTaunt: { activeTaunts: [{ targetId: 'orc', penalty: -1, startedAt: '' }], maxTaunts: 1, bodyguardChargeId: 'Ally', shieldBonusActive: false, shieldBonusValue: 0, shieldSalvationUsed: false, armorBreakActive: false },
        });
        expect(getTauntPenalty(ch, 'orc')).toBe(-1);
        expect(getTauntPenalty(ch, 'orc', true)).toBe(-2);
    });

    it('Proud Nail / Clobber: extra weapon dice only with the toggle on', () => {
        const proud = getFeats().find(f => f.name === 'Proud Nail')!;
        const feats = [{ featId: proud.rawId || proud.id, level: 4, source: 'class' as const }];
        const off = build({ level: 10, feats });
        expect(getAppliedDamageDice(off, { weaponDie: 'd8' })).toEqual([]);
        const on = { ...off, activeToggles: ['proud-nail'] } as Character;
        expect(getAppliedDamageDice(on, { weaponDie: 'd8' }).map(d => d.dice)).toEqual(['2d8']);
    });

    it('Demolish Defenses: 1 weapon die, 2 when the player confirms the target is the taunted enemy', () => {
        const feat = getFeats().find(f => f.name === 'Demolish Defenses')!;
        const feats = [{ featId: feat.rawId || feat.id, level: 18, source: 'class' as const }];
        const base = build({ level: 18, feats });
        expect(getAppliedDamageDice(base, { weaponDie: 'd8' })).toEqual([]);
        const on = { ...base, activeToggles: ['demolish-defenses'] } as Character;
        expect(getAppliedDamageDice(on, { weaponDie: 'd8' }).map(d => d.dice)).toEqual(['1d8']);
        const taunted = { ...base, activeToggles: ['demolish-defenses', 'target:effect:taunt:{actor|signature}'] } as Character;
        expect(getAppliedDamageDice(taunted, { weaponDie: 'd8' }).map(d => d.dice)).toEqual(['2d8']);
    });

    it('Formulas read @actor.wornArmor potency and @actor.heldShield level', () => {
        const armor = armorId('heavy');
        const ch = build({ equippedArmor: armor, equipment: [{ id: armor, runes: { potencyRune: 2 } }] as unknown as Character['equipment'] });
        expect(evaluateFormulaWithCharacter('@actor.wornArmor.system.runes.potency', ch)).toBe(2);
        const shield = getShields().find(sh => sh.level >= 6)!;
        const withShield = build({ equippedShield: shield.id });
        expect(evaluateFormulaWithCharacter('@actor.heldShield.system.level.value', withShield)).toBe(shield.level);
    });

    it('Repositioning Block / Disarming Intercept now yield a numeric Athletics modifier', () => {
        const shield = getShields().find(sh => sh.level >= 4)!;
        const armor = armorId('heavy');
        const feats = ['Repositioning Block', 'Disarming Intercept'].map(n => { const f = getFeats().find(x => x.name === n)!; return { featId: f.rawId || f.id, level: 8, source: 'class' as const }; });
        const ch = build({ level: 8, feats, equippedShield: shield.id, equippedArmor: armor, equipment: [{ id: armor, runes: { potencyRune: 2 } }] as unknown as Character['equipment'] });
        const all = collectSituationalEffects(ch);
        const values = [...all.rollModifiers, ...all.unresolved, ...all.groups.flatMap(g => g.effects)].filter(e => e.kind === 'modifier').map(e => `${e.source.name}:${e.value}`);
        expect(values.some(v => v.startsWith('Repositioning Block:') && !v.endsWith('undefined'))).toBe(true);
        expect(values.some(v => v.startsWith('Disarming Intercept:') && !v.endsWith('undefined'))).toBe(true);
    });

    const featEntry = (name: string, level: number) => {
        const f = getFeats().find(x => x.name === name)!;
        return { featId: f.rawId || f.id, level, source: 'class' as const };
    };

    it.each([['Greatsword', 18], ['Bo Staff', 19], ['Bastard Sword', 18]] as const)('Raise Haft con %s scade a inizio turno e a fine incontro', (name, expected) => {
        const id = getWeapons().find(w => w.name === name)!.id;
        const c = build({ level: 5, feats: [featEntry('Raise Haft', 2)], activeToggles: ['raise-haft'],
            equipment: [{ id, name, bulk: 1, wielded: { hands: 2 } }] });
        const ac = (ch: Character) => getAC(recalculateCharacter(ch), calculateConditionPenalties([]));
        expect(ac(c)).toBe(expected);
        expect.soft(ac(applyTurnStartEffects(c))).toBe(17);
        expect.soft(ac(applyEncounterEndEffects(c))).toBe(17);
    });

    it('Raise Haft: grip, native parry and switching weapons with the toggle on', () => {
        const base = build({ level: 2, feats: [featEntry('Raise Haft', 2)] });
        const off = getAC(base, calculateConditionPenalties([]));
        const on = recalculateCharacter(setSituationToggle(base, 'raise-haft', true));
        const equipped = (name: string, hands: 1 | 2) => {
            const id = getWeapons().find(w => w.name === name)!.id;
            return recalculateCharacter({ ...on, equipment: [{ id, name, bulk: 1, wielded: { hands } }] });
        };
        expect.soft(getAC(on, calculateConditionPenalties([]))).toBe(off);
        expect.soft(getAC(equipped('Greatsword', 2), calculateConditionPenalties([]))).toBe(off + 1);
        expect.soft(getAC(equipped('Longsword', 1), calculateConditionPenalties([]))).toBe(off);
        expect.soft(getAC(equipped('Bo Staff', 2), calculateConditionPenalties([]))).toBe(off + 2);
        const noFeat = recalculateCharacter(setSituationToggle(build({ level: 2 }), 'raise-haft', true));
        expect(getAC(noFeat, calculateConditionPenalties([]))).toBe(getAC(build({ level: 2 }), calculateConditionPenalties([])));
    });

    it('Everstand Stance: boss/spikes die +1 step (one step also together with Shield Warfare), only with a shield', () => {
        const boss = getWeapons().find(w => w.name === 'Shield Boss')!;
        const shieldId = getShields()[0].id;
        const dieOf = (c: Character) => calculateWeaponDamage(c, boss);
        const stance = build({ level: 1, equippedShield: shieldId, activeFighterStance: 'everstand-stance', feats: [featEntry('Everstand Stance', 1)] });
        const plain = build({ level: 1, equippedShield: shieldId });
        expect(JSON.stringify(dieOf(plain))).toContain('d6');
        expect(JSON.stringify(dieOf(stance))).toContain('d8');
        expect(JSON.stringify(dieOf(build({ level: 1, activeFighterStance: 'everstand-stance', feats: [featEntry('Everstand Stance', 1)] })))).toContain('d6');
        // la posizione salvata senza il talento non conta (01-07)
        expect(JSON.stringify(dieOf(build({ level: 1, equippedShield: shieldId, activeFighterStance: 'everstand-stance' })))).toContain('d6');
        const both = build({ level: 1, equippedShield: shieldId, activeFighterStance: 'everstand-stance', feats: [featEntry('Everstand Stance', 1), featEntry('Shield Warfare', 1)] });
        // Player Core, Increasing Die Size: «You can't increase your weapon damage die size more than once»
        expect(JSON.stringify(dieOf(both))).toContain('d8');
    });

    it('Shield Warfare: shield boss / shield spikes die goes up one step', () => {
        const boss = getWeapons().find(w => w.name === 'Shield Boss')!;
        const plain = build({ level: 1 });
        const sw = build({ level: 1, feats: [featEntry('Shield Warfare', 1)] });
        const die = (c: Character) => Number(calculateWeaponDamage(c, boss).match(/d(\d+)/)![1]);
        expect(die(sw)).toBeGreaterThan(die(plain));
        const bash = getWeapons().find(w => w.name === 'Shield Bash')!;
        expect(calculateWeaponDamage(plain, bash)).toMatch(/^1d4/);
        expect(calculateWeaponDamage(sw, bash)).toMatch(/^1d6/);
        const dagger = getWeapons().find(w => w.name === 'Dagger')!;
        expect(calculateWeaponDamage(sw, dagger)).toBe(calculateWeaponDamage(plain, dagger));
    });

    it('Mighty Bulwark: +4 Reflex and no Dexterity with bulwark armor', () => {
        const bulwark = getArmor().find(a => (a.traits || []).some(t => t.toLowerCase() === 'bulwark') && a.category !== 'light')!;
        const dex18 = (c: Character): Character => ({ ...c, abilityScores: { ...c.abilityScores, dex: 18 } });
        const withFeat = dex18(build({ level: 8, equippedArmor: bulwark.id, feats: [featEntry('Mighty Bulwark', 8)] }));
        const without = dex18(build({ level: 8, equippedArmor: bulwark.id }));
        expect(calculateSavingThrow(withFeat, 'reflex') - calculateSavingThrow(without, 'reflex')).toBe(4 - 4);
        expect(withFeat.buffs?.some(b => b.selector === 'reflex' && b.bonus === 4)).toBe(true);
        expect(calculateSavingThrow(withFeat, 'fortitude')).toBe(calculateSavingThrow(without, 'fortitude'));
    });
});

describe('Guardian fixes (daily use and degree reminders)', () => {
    const feat = (name: string, level: number) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level, source: 'class' as const }; };

    it('Tough to Kill: manual daily flag resets on rest helper', () => {
        const ch = build({ level: 9 });
        expect(hasToughToKill(ch)).toBe(true);
        const used = setToughToKillUsed(ch, true);
        expect(used.toughToKillUsed).toBe(true);
        expect(resetToughToKill(used).toughToKillUsed).toBe(false);
    });

    it('Battle Hardened (Fort) and Unyielding Resolve (Will): success becomes critical success from the class progression', () => {
        const adj9 = getSaveDegreeAdjustments(build({ level: 9 }));
        expect(adj9.fortitude.successToCriticalSuccess).toBe(true);
        expect(adj9.fortitude.sources).toEqual(['Battle Hardened']);
        expect(adj9.will.successToCriticalSuccess).toBe(false);
        const adj17 = getSaveDegreeAdjustments(build({ level: 17 }));
        expect(adj17.will.sources).toEqual(['Unyielding Resolve']);
    });

    it('Shield Your Eyes / Flying Tackle: degree adjustments are listed as reminders', () => {
        const shield = getShields()[0];
        const ch = build({ level: 4, feats: [feat('Shield Your Eyes', 2), feat('Flying Tackle', 4)], equippedShield: shield.id, shieldState: { raised: true, currentHp: shield.maxHp } as Character['shieldState'] });
        const all = collectSituationalEffects(ch);
        const degree = [...all.rollModifiers, ...all.unresolved, ...all.groups.flatMap(g => g.effects)].filter(e => e.kind === 'degree');
        const sye = degree.find(e => e.source.name === 'Shield Your Eyes');
        expect(sye?.degreeAdjustments).toEqual([['criticalFailure', 'to-failure']]);
        const ft = degree.find(e => e.source.name === 'Flying Tackle');
        expect(ft?.degreeAdjustments).toEqual([['success', 'to-critical-success']]);
        expect(ft?.selectors).toEqual(['athletics']);
    });

    it('Great Shield Mastery: raised tower shield gives its Take Cover AC bonus (+4)', () => {
        const tower = getShields().find(sh => sh.name === 'Tower Shield')!;
        const mk = (feats: Character['feats']) => build({ level: 20, equippedShield: tower.id, shieldState: { raised: true, currentHp: tower.maxHp } as Character['shieldState'], feats });
        const without = getAC(mk([]), calculateConditionPenalties([]));
        const withFeat = getAC(mk([feat('Great Shield Mastery', 20)]), calculateConditionPenalties([]));
        expect(withFeat - without).toBe(2);
        const fortress = getShields().find(sh => sh.name === 'Fortress Shield')!;
        const fmk = (feats: Character['feats']) => build({ level: 20, equippedShield: fortress.id, shieldState: { raised: true, currentHp: fortress.maxHp } as Character['shieldState'], feats });
        expect(getAC(fmk([feat('Great Shield Mastery', 20)]), calculateConditionPenalties([])) - getAC(fmk([]), calculateConditionPenalties([]))).toBe(1);
    });
});
