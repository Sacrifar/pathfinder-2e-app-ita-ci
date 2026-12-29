import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { GRIM_FASCINATIONS } from '../data/necromancerData';
import { formatSignedModifier, getGraveSpellEffect, getKnownGraveSpellEffects, getNecromancerSpellStats, graveSpellSupplementRules } from './graveSpellEffects';
import { THRALL_TEMPLATES, getThrallChargeAverageDamage, getThrallMaxHitPoints, getThrallStats } from './necromancerThrallModel';

const classId = getClassIdByName('Necromancer')!;
const BOMB = 'cg1l2AxBenLU6JFE';
const mk = (level: number, o: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId, level, feats: [], abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 }, ...o } as unknown as Character);
// Grave spell rank = half level rounded up: level 9 -> 5, level 11 -> 6, level 13 -> 7, level 15 -> 8, level 20 -> 10
const L = { r1: 1, r3: 5, r4: 7, r5: 9, r6: 11, r7: 13, r8: 15, r10: 20 };

describe('Necromancer grave spell effects', () => {
    it('Necrotic Bomb: 1d12 void per rank, basic Fortitude with the occult Int spell DC', () => {
        const e = getGraveSpellEffect(mk(L.r1), BOMB)!;
        expect(e.rank).toBe(1);
        expect([e.damage!.text, e.damage!.type, e.save!.stat, e.save!.basic]).toEqual(['1d12', 'void', 'fortitude', true]);
        expect(getGraveSpellEffect(mk(L.r10), BOMB)!.damage!.text).toBe('10d12');
        const c = mk(5);
        expect(getGraveSpellEffect(c, BOMB)!.save!.dc).toBe(getNecromancerSpellStats(c).spellDC);
        expect(getNecromancerSpellStats(c).spellDC).toBeGreaterThanOrEqual(10 + 4 + 5 + 2); // 10 + Int mod + level + trained
    });

    it('spell DC and attack follow conditions and buffs (same rules as the other spell DCs)', () => {
        const base = getNecromancerSpellStats(mk(5));
        const buff = (id: string, selector: string, type: string, bonus: number) => ({ id, name: id, selector, type, bonus });
        const afraid = getNecromancerSpellStats(mk(5, { conditions: [{ id: 'frightened', value: 1 }] }));
        expect([afraid.spellDC - base.spellDC, afraid.spellAttack - base.spellAttack]).toEqual([-1, -1]);
        // Frightened 1 + a -2 status buff to spell DC / attack: the worst status penalty applies (-2, not -3)
        const both = getNecromancerSpellStats(mk(5, {
            conditions: [{ id: 'frightened', value: 1 }],
            buffs: [buff('d', 'spell-dc', 'status', -2), buff('a', 'spell-attack', 'status', -2)] as never,
        }));
        expect([both.spellDC - base.spellDC, both.spellAttack - base.spellAttack]).toEqual([-2, -2]);
        // Heroism-like +1 status to attack rolls raises the attack only
        const heroism = getNecromancerSpellStats(mk(5, { buffs: [buff('h', 'attack', 'status', 1)] as never }));
        expect([heroism.spellDC - base.spellDC, heroism.spellAttack - base.spellAttack]).toEqual([0, 1]);
        // The grave spell save DC is the stat shown
        expect(getGraveSpellEffect(mk(5, { conditions: [{ id: 'frightened', value: 1 }] }), BOMB)!.save!.dc).toBe(afraid.spellDC);
    });

    it('formatSignedModifier: sign always correct, never "+-1"', () => {
        expect([formatSignedModifier(7), formatSignedModifier(0), formatSignedModifier(-1)]).toEqual(['+7', '+0', '-1']);
    });

    it('damage spells grow from their own base rank', () => {
        const at = (id: string, level: number) => getGraveSpellEffect(mk(level), id)!;
        expect(at('4JXxqBXigKECcpTm', L.r5).damage!.text).toBe('10d6'); // Bone Spear 2d6 per rank
        expect(at('yfaTZv8nCsS4GtrA', L.r5).damage!.text).toBe('5d10'); // Bony Barrage 2d10 at rank 2, +1d10
        expect(at('aIPa7Yp4vGeKIKNG', L.r5).damage!.text).toBe('5d4'); // Deathly Scream
        expect(at('ziujByCygD3MO2CK', L.r5).recurring!.text).toBe('5d4'); // Zombie Horde 3d4 at rank 3, +1d4
        expect(at('ziujByCygD3MO2CK', 5).recurring!.text).toBe('3d4'); // rank 3
    });

    it('Bloody Tendrils: +1 tendril and +1d12 every 3 ranks above 3rd', () => {
        const rank3 = getGraveSpellEffect(mk(5), 'qy5NVKy2A3LwNleW')!;
        expect([rank3.thrallsCreated!.count, rank3.recurring!.text]).toEqual([3, '1d12']);
        const rank6 = getGraveSpellEffect(mk(L.r6), 'qy5NVKy2A3LwNleW')!;
        expect([rank6.thrallsCreated!.count, rank6.recurring!.text]).toEqual([4, '2d12']);
    });

    it('healing, temporary Hit Points, persistent bleed and Bridge of Graves', () => {
        expect(getGraveSpellEffect(mk(7), 'oRKmyZPwGafCaFT2')!.healing).toMatchObject({ text: '4d8', fastHealing: 4 });
        expect(getGraveSpellEffect(mk(7), 'lbQCmM0e89Y4ou7F')!.temporaryHitPoints).toBe(40);
        expect(getGraveSpellEffect(mk(L.r7), '77Zvk75oywQ7MBVV')!.persistent!.success).toBe(14); // 10 + 2 per rank above 5
        const blood = getGraveSpellEffect(mk(5), 'tFWa3ouvMC5Zz3P0')!.persistent!;
        expect([blood.success, (blood.failure as { text: string }).text, (blood.criticalFailure as { text: string }).text]).toEqual([3, '3d6', '6d6']);
        const bridge = getGraveSpellEffect(mk(15), 'yXZMG66ROw3TjRRo')!;
        expect(bridge.notes[0].en).toContain('160 ft long');
        expect(bridge.notes[0].en).toContain('80 HP');
    });

    it('Bind Heroic Spirit gives +1 status (+2 from rank 6) to attacks and saves', () => {
        expect(getGraveSpellEffect(mk(5), 'NjSzfuDu5i4rUR3a')!.selfEffects[0]).toMatchObject({ value: 1, selectors: ['attack', 'all-saves'] });
        expect(getGraveSpellEffect(mk(L.r6), 'NjSzfuDu5i4rUR3a')!.selfEffects[0].value).toBe(2);
    });

    it('known effects follow the character feats and level', () => {
        const feats = [{ featId: 'bony-barrage', level: 4 }, { featId: 'zombie-horde-necromancer', level: 6 }] as never;
        const ids = (level: number) => getKnownGraveSpellEffects(mk(level, { feats })).map(e => e.spellId);
        expect(ids(4)).toContain('yfaTZv8nCsS4GtrA');
        expect(ids(4)).not.toContain('ziujByCygD3MO2CK');
        expect(ids(6)).toContain('ziujByCygD3MO2CK');
        expect(ids(6)).toContain(BOMB);
    });
});

describe('Necromancer thrall model', () => {
    it('standard thrall: level -1, 1 HP, Speed 15, immunities, Strike with the spell attack modifier', () => {
        const s = getThrallStats(mk(1), 'standard');
        expect([s.level, s.maxHitPoints, s.speed, s.size, s.strikeDice]).toEqual([-1, 1, 15, 'medium', 1]);
        expect(s.immunities).toEqual(['bleed', 'death effects', 'disease', 'mental', 'poison']);
        expect(s.attackModifier).toBe(getNecromancerSpellStats(mk(1)).spellAttack);
        expect(getThrallStats(mk(5), 'standard').strikeDice).toBe(2); // +1d6 at 5th
    });

    it('Bone adds 5 ft Speed; Mobile Thralls offers climb/swim, and fly from 8th', () => {
        const bone = GRIM_FASCINATIONS.find(f => f.key === 'bone')!.id;
        expect(getThrallStats(mk(1, { classSpecializationId: bone }), 'standard').speed).toBe(20);
        const mobile = (level: number) => getThrallStats(mk(level, { feats: [{ featId: 'mobile-thralls', level: 4 }] as never }), 'standard').mobileSpeedOptions;
        expect(mobile(4)).toEqual(['climb', 'swim']);
        expect(mobile(8)).toEqual(['climb', 'swim', 'fly']);
    });

    it('variants: HP and speed from the spell text', () => {
        expect(getThrallMaxHitPoints('conglomerate-of-limbs', 4)).toBe(40);
        expect(getThrallMaxHitPoints('conglomerate-of-limbs', 6)).toBe(60);
        expect(getThrallStats(mk(L.r10), 'living-graveyard')).toMatchObject({ maxHitPoints: 400, speed: 60, size: 'gargantuan', reach: 15 });
        expect(getThrallStats(mk(L.r10), 'perfected')).toMatchObject({ maxHitPoints: 200, speed: 40, hitPointLossInsteadOfDestruction: 20 });
        expect(getThrallStats(mk(13), 'recurring-nightmare')).toMatchObject({ flySpeed: 60, sharesSpace: true });
        expect(getThrallStats(mk(13), 'bloody-tendril')).toMatchObject({ speed: 0, immobile: true, reach: 10 });
        expect(THRALL_TEMPLATES['skeletal-lancer'].speed).toBe(30);
    });

    it('Thrall Charge adds the variant dice and the destroy bonus equals the rank', () => {
        const std = getThrallStats(mk(L.r8), 'standard'); // rank 8: charge 3d6, Strike 4d6 at 13th... level 15 -> 4d6
        expect(std.chargeExtraDice).toBe(3);
        expect(std.chargeDestroyBonus).toBe(8);
        const perfected = getThrallStats(mk(L.r10), 'perfected');
        expect(perfected.chargeExtraDice).toBe(4 + 6); // cantrip 4d6 (rank 10) + 6d6 of the spell
        expect(getThrallChargeAverageDamage(perfected, true)).toBeGreaterThan(getThrallChargeAverageDamage(perfected, false));
        expect(getThrallStats(mk(13), 'skeletal-lancer').chargeExtraDice).toBe(3 + 2); // rank 7: 3d6 + 2d6
        expect(getThrallStats(mk(15), 'skeletal-lancer').chargeExtraDice).toBe(3 + 3); // rank 8: +3d6
        expect(getThrallStats(mk(20), 'amalgamation').flatDamageBonus).toBe(20);
    });

    it('The Hallowed Dead: +1 spirit damage on thrall Strikes, +2 from 10th', () => {
        const feats = [{ featId: 'the-hallowed-dead', level: 1 }] as never;
        expect(getThrallStats(mk(5, { feats }), 'standard')).toMatchObject({ spiritBonusDamage: 1, holy: true });
        expect(getThrallStats(mk(10, { feats }), 'standard').spiritBonusDamage).toBe(2);
    });
});

describe('Necromancer self effects reach the sheet through the situational toggles', () => {
    const feats = [
        { featId: 'muscle-barrier', level: 2 },
        { featId: 'bind-heroic-spirit', level: 6 },
        { featId: 'bony-barrage', level: 4 },
    ] as never;

    it('supplement rules only list the self-buff spells the character knows', () => {
        const slugs = (level: number) => graveSpellSupplementRules(mk(level, { feats })).map(r => r.slug).sort();
        expect(slugs(2)).toEqual(['muscle-barrier']);
        expect(slugs(6)).toEqual(['bind-heroic-spirit', 'bony-barrage', 'muscle-barrier']);
    });

    it('toggling the effect on adds the status bonuses to the buffs, off removes them', () => {
        const base = mk(11, { feats });
        const off = recalculateCharacter(base);
        const offSel = (off.buffs || []).filter(b => b.source?.startsWith('classFeature:Grave Spells')).map(b => b.selector);
        expect(offSel).toEqual([]);

        const on = recalculateCharacter({ ...base, activeToggles: ['self:effect:bind-heroic-spirit', 'self:effect:muscle-barrier', 'self:effect:bony-barrage'] });
        const buffs = (on.buffs || []).filter(b => b.source?.startsWith('classFeature:Grave Spells'));
        const find = (sel: string) => buffs.find(b => b.selector === sel);
        expect(find('attack')).toMatchObject({ bonus: 2, type: 'status' }); // rank 6 -> +2
        expect(find('all-saves')).toMatchObject({ bonus: 2, type: 'status' });
        expect(find('ac')).toMatchObject({ bonus: 1, type: 'status' });
        expect(find('skill-athletics')).toMatchObject({ bonus: 1, type: 'status' });
    }, 60000);
});
