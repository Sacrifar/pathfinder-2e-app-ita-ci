import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { chooseCompanionType, resolveCompanion, getSelectableCompanionTypes } from './animalCompanion';
import { getMaxSquadmates, setSquadmates, applyPennantOfVictory, hasMilitaryExpertiseCritSpec, getPlantBannerTempHp, getPlantBannerHardness, setDrilledReactionsGiven } from './commanderSimpleFeats';

const commanderId = classes.find(c => c.name === 'Commander')!.id;
const build = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: commanderId, level, ...extra } as Character);

describe('Commander fixes', () => {
    it('Shield Block is granted once and not duplicated', () => {
        const c = build(1);
        expect(c.feats?.filter(f => f.featId === 'shield-block')).toHaveLength(1);
        expect(recalculateCharacter(c).feats?.filter(f => f.featId === 'shield-block')).toHaveLength(1);
    });
    it("Officer's Medical Training: Medicine uses the better of Intelligence and Wisdom (\"can use Intelligence in place of Wisdom\")", () => {
        const feats = [{ featId: 'officer\'s-medical-training', level: 1, source: 'class', slotType: 'class' }];
        const mod = (score: number) => Math.floor((score - 10) / 2);
        const medicine = (c: Character) => c.skills.find(s => s.name === 'Medicine')?.ability;
        // Wisdom +4, Intelligence +3: Wisdom stays
        const wisBetter = build(1, { feats, abilityBaseScores: { wis: 18, int: 16 } } as Partial<Character>);
        expect([mod(wisBetter.abilityScores.wis), mod(wisBetter.abilityScores.int)]).toEqual([4, 3]);
        expect(medicine(wisBetter)).toBe('wis');
        // Intelligence +4, Wisdom +2: Intelligence replaces it
        const intBetter = build(1, { feats, abilityBaseScores: { wis: 14, int: 18 } } as Partial<Character>);
        expect([mod(intBetter.abilityScores.int), mod(intBetter.abilityScores.wis)]).toEqual([4, 2]);
        expect(medicine(intBetter)).toBe('int');
        // without the feat Medicine stays on Wisdom even with the higher Intelligence
        expect(medicine(build(1, { abilityBaseScores: { wis: 14, int: 18 } } as Partial<Character>))).toBe('wis');
    });
    it('Military Expertise: crit spec only from level 5 with expert weapons', () => {
        const w = { category: 'martial', group: 'sword', name: 'Longsword', traits: [] } as never;
        expect(hasMilitaryExpertiseCritSpec(build(4), w)).toBe(false);
        expect(hasMilitaryExpertiseCritSpec(build(5), w)).toBe(true);
    });
    it('Plant Banner numbers and Drilled Reactions counter', () => {
        expect([1, 3, 4, 8, 20].map(getPlantBannerTempHp)).toEqual([4, 4, 8, 12, 24]);
        const c = build(10, { abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } } as Partial<Character>);
        expect(getPlantBannerHardness({ ...c, abilityScores: { ...c.abilityScores, int: 18 } })).toBe(14);
        expect(setDrilledReactionsGiven(c, 5).commanderTactics?.drilledReactionsGiven).toBe(1);
        expect(setDrilledReactionsGiven(c, -3).commanderTactics?.drilledReactionsGiven).toBe(0);
    });
    it("Commander's Companion: player picks the type, stage follows Battle-Tested", () => {
        const feat = (featId: string, level: number) => ({ featId, level, source: 'class', slotType: 'class' });
        const base = build(6, { feats: [feat('cxWEBBu8oyKTrqbi', 1), feat('x2a3Qb5pWj6Bgu6a', 6)] } as Partial<Character>);
        expect(resolveCompanion(base, 'commander')).toBeUndefined();
        const typeId = getSelectableCompanionTypes()[0].id;
        const picked = { ...base, ...chooseCompanionType(base, 'commander', typeId) };
        expect(resolveCompanion(picked, 'commander')?.stage).toBe('mature');
        expect(resolveCompanion({ ...picked, level: 5 }, 'commander')?.stage).toBe('young');
    });
    it('GrantItem feats follow their source feat', () => {
        const withFeat = (id: string) => build(1, { feats: [{ featId: id, level: 1, source: 'class', slotType: 'class' }] } as Partial<Character>);
        expect(withFeat('deceptive-tactics').feats?.some(f => f.featId === 'lengthy-diversion')).toBe(true);
        expect(withFeat("officer's-medical-training").feats?.some(f => f.featId === 'battle-medicine')).toBe(true);
        expect(build(1).feats?.some(f => f.featId === 'battle-medicine')).toBe(false);
    });
    it('Squadmates cap and Pennant of Victory temp HP', () => {
        const c = build(5, { abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } } as Partial<Character>);
        expect(getMaxSquadmates({ ...c, abilityScores: { ...c.abilityScores, int: 18 } })).toBe(6);
        const capped = setSquadmates({ ...c, abilityScores: { ...c.abilityScores, int: 10 } }, ['a', 'b', 'c', ' ']);
        expect(capped.commanderTactics?.squadmates).toEqual(['a', 'b']);
        expect(applyPennantOfVictory({ ...c, hitPoints: { ...c.hitPoints, temporary: 50 } }).hitPoints.temporary).toBe(50);
        expect(applyPennantOfVictory(c).hitPoints.temporary).toBe(40);
    });
});
