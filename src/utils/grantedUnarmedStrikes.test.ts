import { recalculateCharacter } from './characterRecalculator';
import { describe, it, expect } from 'vitest';
import ertigreFixture from './__fixtures__/char-fighter-L20.json';
import { migrateCharacter } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getAC } from './sheetStats';
import { getGrantedUnarmedStrikes, getStanceAcEffects, getAvailableStrikeStances, setStrikeStance, isStrikeStanceActive } from './grantedUnarmedStrikes';
import { getFistWeapon } from './fistStrike';
import { getStrikeRows } from './printStrikes';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { calculateProficiencyBonusWithVariant, getAbilityModifier, getWeaponAttackAbility, ProficiencyRank } from './pf2e-math';
import { calculateDamageBreakdown } from './damageBreakdown';
import type { Character } from '../types/character';

const base = migrateCharacter(structuredClone(ertigreFixture) as Parameters<typeof migrateCharacter>[0]);

function attackAndDamage(ch: Character, w: ReturnType<typeof getFistWeapon>) {
    const rank = getWeaponProficiencyRankForWeapon(ch, w) as ProficiencyRank;
    const ability = getWeaponAttackAbility(ch, w, undefined);
    const attack = getAbilityModifier(ch.abilityScores[ability]) + calculateProficiencyBonusWithVariant(ch.level, rank, ch.variantRules?.proficiencyWithoutLevel);
    const bd = calculateDamageBreakdown(ch, w, false, { id: w.id, name: w.name, bulk: 0 } as never, []);
    const damage = [...bd.modifier, ...bd.buffs].reduce((n, c) => n + (parseInt(c.value, 10) || 0), 0);
    return { attack, damage };
}

describe('granted unarmed strikes (ErTigre: Clawed Catfolk, Martial Artist, Clawdancer)', () => {
    it('senza livello il Colpo concesso perde il livello solo nel tiro per colpire', () => {
        const claw = (c: Character) => getStrikeRows(c, { language: 'en' }).find(row => row.name === 'Claw')!;
        const standard = claw(base);
        const flat = claw({ ...base, variantRules: { ...base.variantRules, proficiencyWithoutLevel: true } });
        expect(flat.attackBonus).toBe(standard.attackBonus - base.level);
        expect(flat.damage).toBe(standard.damage);
    });

    it('Martial Artist Dedication makes the fist 1d6 and drops the nonlethal trait', () => {
        const fist = getFistWeapon(base);
        expect(fist.damage).toBe('1d6');
        expect(fist.traits).not.toContain('nonlethal');
        const plain = { ...base, feats: base.feats.filter(f => f.slotType !== 'archetype'), classId: base.classId };
        expect(getFistWeapon(plain).damage).toBe('1d4');
    });

    it('Clawed Catfolk gives a 1d6 slashing agile finesse unarmed claw (brawling)', () => {
        const claws = getGrantedUnarmedStrikes(base);
        expect(claws.map(w => w.name)).toEqual(['Claw']);
        expect(claws[0]).toMatchObject({ damage: '1d6', damageType: 'slashing', category: 'unarmed', group: 'brawling' });
        expect(claws[0].traits).toEqual(expect.arrayContaining(['agile', 'finesse', 'unarmed']));
    });

    it('stance Strikes appear only while the stance toggle is on, and replace the other Strikes', () => {
        expect(getAvailableStrikeStances(base).map(s => s.toggle)).toEqual(['stance:claw-stance', 'stance:talon-stance']);
        expect(isStrikeStanceActive(base)).toBe(false);
        const claw = setStrikeStance(base, 'stance:claw-stance', true);
        expect(getGrantedUnarmedStrikes(claw).map(w => [w.name, w.damage])).toEqual([['Frenzied Claw', '1d6']]);
        const talon = setStrikeStance(claw, 'stance:talon-stance', true);
        expect(getGrantedUnarmedStrikes(talon).map(w => [w.name, w.damage])).toEqual([['Spinning Talon', '1d8']]);
        expect(getGrantedUnarmedStrikes(setStrikeStance(talon, 'stance:talon-stance', false)).map(w => w.name)).toEqual(['Claw']);
    });

    it('fist, claw and stance strikes reach the Pathbuilder numbers (+34 attack, +14 damage)', () => {
        const fist = getFistWeapon(base);
        const claw = getGrantedUnarmedStrikes(base)[0];
        const stance = getGrantedUnarmedStrikes(setStrikeStance(base, 'stance:claw-stance', true))[0];
        for (const w of [fist, claw, stance]) expect(attackAndDamage(base, w)).toEqual({ attack: 34, damage: 14 });
    });

    it('a character without such feats or heritage gets nothing extra', () => {
        const none = { ...base, heritageId: undefined, feats: [] } as Character;
        expect(getGrantedUnarmedStrikes(none)).toEqual([]);
        expect(getAvailableStrikeStances(none)).toEqual([]);
    });
});

describe('Monk stances through Martial Artist (and Monk)', () => {
    const withStance = (name: string): Character => {
        const feat = getFeats().find(f => f.name === name)!;
        // ErTigre indossa il cuoio. Per entrare nelle posizioni del Monaco lo toglie prima.
        return recalculateCharacter({ ...base, equippedArmor: undefined, equippedArmorInstanceId: undefined, heritageId: undefined,
            armorClass: { ...base.armorClass, acBonus: 0, itemBonus: 0, dexCap: 99 },
            feats: [...base.feats, { featId: feat.rawId || feat.id, level: 4, slotType: 'archetype' } as never] });
    };
    const noPenalties = {} as never;

    it('each stance offers its Strike from the feat text, and only while on', () => {
        const expected: Record<string, [string, string]> = { 'Crane Stance': ['Crane Wing', '1d6'], 'Dragon Stance': ['Dragon Tail', '1d10'], 'Mountain Stance': ['Falling Stone', '1d8'], 'Stumbling Stance': ['Stumbling Swing', '1d8'], 'Tiger Stance': ['Tiger Claw', '1d8'], 'Wolf Stance': ['Wolf Jaw', '1d8'] };
        for (const [feat, [strike, die]] of Object.entries(expected)) {
            const ch = withStance(feat);
            const toggle = `stance:${feat.toLowerCase().replace(' ', '-')}`;
            expect(getAvailableStrikeStances(ch).map(s => s.toggle)).toContain(toggle);
            expect(getGrantedUnarmedStrikes(ch).map(w => w.name)).not.toContain(strike);
            expect(getGrantedUnarmedStrikes(setStrikeStance(ch, toggle, true)).map(w => [w.name, w.damage])).toEqual([[strike, die]]);
        }
    });

    it('la postura attivata dal modale del Monk (activeMonkStance) dà gli stessi bonus CA del toggle', () => {
        const crane = withStance('Crane Stance');
        const off = getAC(crane, noPenalties);
        const viaModal = { ...crane, activeMonkStance: { stanceId: 'crane-stance', stanceName: 'Crane Stance' } } as Character;
        expect(getAC(viaModal, noPenalties)).toBe(off + 1);
        expect(getAC({ ...viaModal, activeMonkStance: undefined }, noPenalties)).toBe(off);
    });

    it('Crane Stance gives +1 circumstance to AC and Mountain Stance +4 item with Dex cap 0, only while on', () => {
        const crane = withStance('Crane Stance');
        const off = getAC(crane, noPenalties);
        expect(getAC(setStrikeStance(crane, 'stance:crane-stance', true), noPenalties)).toBe(off + 1);
        expect(getStanceAcEffects(crane)).toEqual({ circumstance: 0, item: 0, status: 0, dexCap: undefined });

        const mountain = withStance('Mountain Stance');
        const dex = Math.floor((mountain.abilityScores.dex - 10) / 2);
        const on = getAC(setStrikeStance(mountain, 'stance:mountain-stance', true), noPenalties);
        expect(on).toBe(getAC(mountain, noPenalties) + 4 - Math.max(0, dex));
        expect(getGrantedUnarmedStrikes(setStrikeStance(mountain, 'stance:mountain-stance', true))[0].nameIt).toBe('Pietra Cadente');
    });

    it('Mountain Stance takes 5 feet off every Speed while on, and restores it when off', () => {
        const mountain = withStance('Mountain Stance');
        const on = recalculateCharacter(setStrikeStance(mountain, 'stance:mountain-stance', true));
        expect(mountain.speed.land - on.speed.land).toBe(5);
        expect(recalculateCharacter(setStrikeStance(on, 'stance:mountain-stance', false)).speed.land).toBe(mountain.speed.land);
        const crane = withStance('Crane Stance');
        expect(recalculateCharacter(setStrikeStance(crane, 'stance:crane-stance', true)).speed.land).toBe(crane.speed.land);
    });
});

describe('Italian names of the 8.7.0 granted unarmed strikes', () => {
    it('Horned Faun grants "Horns", shown as "Corna" in Italian', async () => {
        const { getHeritages } = await import('../data/pf2e-loader');
        const horned = getHeritages().find(h => h.name === 'Horned Faun')!;
        expect(horned).toBeDefined();
        const ch = { ...base, heritageId: horned.id, feats: [] } as Character;
        const horns = getGrantedUnarmedStrikes(ch).find(w => w.name === 'Horns');
        expect(horns).toBeDefined();
        expect(horns!.nameIt).toBe('Corna');
    });
});
