import { describe, it, expect } from 'vitest';
import { getArmorPenalties, armorCheckPenaltyForSkill, isShieldBroken, remainingStealthPenalty, isEasyToWearMaterial } from './armorPenalties';
import { createEmptyCharacter } from '../types/character';
import type { Character } from '../types/character';
import { calculateConditionPenalties } from './conditionModifiers';
import { calculateSkills } from './sheetStats';
import { getArmor } from '../data/pf2e-loader';

const chain = { checkPenalty: -2, speedPenalty: -5, strength: 3 };

describe('armor without penalties', () => {
    // toBe is Object.is: -0 is not 0
    it.each([0, 3])('gives 0, never -0 (Strength requirement %i not met)', strength => {
        const none = getArmorPenalties(0, { checkPenalty: 0, speedPenalty: 0, strength });
        expect(none.checkPenalty).toBe(0);
        expect(none.speedPenalty).toBe(0);
        expect(none.baseCheckPenalty).toBe(0);
        expect(none.baseSpeedPenalty).toBe(0);
        expect(armorCheckPenaltyForSkill('dex', none, 'thievery')).toBe(0);
        const overridden = getArmorPenalties(0, chain, { checkPenaltyOverride: 0, speedPenaltyOverride: 0 });
        expect(overridden.checkPenalty).toBe(0);
        expect(overridden.speedPenalty).toBe(0);
    });
});

/**
 * Player Core (Armor Traits): "Flexible: you don't apply its check penalty to Acrobatics or Athletics checks."
 * "Noisy: the armor's check penalty applies to Stealth checks even if you have the required Strength modifier."
 * Armor check penalty rules: Str/Dex skill checks, except those with the attack trait; none if you meet the Strength threshold.
 */
describe('armor traits noisy / flexible in skill checks', () => {
    const none = calculateConditionPenalties([]);
    const chainMail = () => getArmor().find(a => a.name === 'Chain Mail')!;
    const breastplate = () => getArmor().find(a => a.name === 'Breastplate')!;
    // L1 fighter, trained in the four skills below: proficiency = level 1 + 2 = 3
    const fighter = (str: number, dex = 14): Character => ({
        ...createEmptyCharacter(),
        level: 1,
        abilityScores: { ...createEmptyCharacter().abilityScores, str, dex },
        skills: ['Stealth', 'Athletics', 'Acrobatics', 'Thievery'].map(name => ({
            name,
            ability: name === 'Athletics' ? 'str' : 'dex',
            proficiency: 'trained',
        })) as Character['skills'],
    });
    const mod = (c: Character, armor: Parameters<typeof getArmorPenalties>[1], id: string) => {
        const strMod = Math.floor((c.abilityScores.str - 10) / 2);
        return calculateSkills(c, none, getArmorPenalties(strMod, armor)).find(s => s.id === id)!;
    };

    it.each(['Leather Armor', 'Leather Lamellar', 'Leaf Weave', 'Rattan Armor'])('%s richiede +0 anche con Forza 8', name => {
        const leather = getArmor().find(a => a.name === name)!;
        expect(mod(fighter(8), leather, 'acrobatics').modifier).toBe(4);
        expect(mod(fighter(10), leather, 'acrobatics').modifier).toBe(5);
    });

    it('solo una soglia scritta limita lo sconto di Velocità', () => {
        const light = { speedPenalty: -10, checkPenalty: -1 };
        for (const strength of [null, undefined]) {
            expect(getArmorPenalties(-1, { ...light, strength })).toMatchObject({ checkPenalty: 0, speedPenalty: -5 });
        }
        expect(getArmorPenalties(-1, { ...light, strength: 0 })).toMatchObject({ checkPenalty: -1, speedPenalty: -10 });
        expect(getArmorPenalties(0, { ...light, strength: 0 }).speedPenalty).toBe(-5);
        expect(getArmorPenalties(-1, { ...light, strength: 0 }, { material: 'dawnsilver' }).checkPenalty).toBe(0);
    });

    it('loader delivers the noisy and flexible traits of chain mail', () => {
        expect(chainMail().traits).toEqual(expect.arrayContaining(['noisy', 'flexible']));
        expect(chainMail().strength).toBe(3);
        expect(chainMail().checkPenalty).toBe(-2);
    });

    it('Str 16 (+3) in chain mail: Stealth keeps the -2 (noisy), Athletics/Acrobatics none, Thievery none', () => {
        const c = fighter(16);
        // Stealth: Dex +2, trained 1+2 = 3, noisy penalty -2 -> 3
        const stealth = mod(c, chainMail(), 'stealth');
        expect(stealth.modifier).toBe(2 + 3 - 2);
        expect(stealth.breakdown!.armor).toBe(-2);
        // Athletics: Str +3 + 3 = 6, Strength met and flexible -> no penalty
        expect(mod(c, chainMail(), 'athletics').modifier).toBe(3 + 3);
        expect(mod(c, chainMail(), 'acrobatics').modifier).toBe(2 + 3);
        // Thievery (Dex): Strength met, not noisy-specific -> no penalty
        expect(mod(c, chainMail(), 'thievery').modifier).toBe(2 + 3);
    });

    it('Str 14 (+2, below +3) in chain mail: flexible skips Acrobatics/Athletics, other Str/Dex checks keep -2', () => {
        const c = fighter(14);
        expect(mod(c, chainMail(), 'athletics').modifier).toBe(2 + 3);
        expect(mod(c, chainMail(), 'athletics').breakdown!.armor).toBe(0);
        expect(mod(c, chainMail(), 'acrobatics').modifier).toBe(2 + 3);
        expect(mod(c, chainMail(), 'stealth').modifier).toBe(2 + 3 - 2);
        expect(mod(c, chainMail(), 'thievery').modifier).toBe(2 + 3 - 2);
    });

    it('Str 14 in breastplate (not flexible): Athletics and Acrobatics take the -2', () => {
        const c = fighter(14);
        expect(mod(c, breastplate(), 'athletics').modifier).toBe(2 + 3 - 2);
        expect(mod(c, breastplate(), 'acrobatics').modifier).toBe(2 + 3 - 2);
    });

    it('armor without noisy and enough Strength: no penalty to Stealth', () => {
        const c = fighter(16);
        expect(mod(c, breastplate(), 'stealth').modifier).toBe(2 + 3);
        expect(mod(c, breastplate(), 'stealth').breakdown!.armor).toBe(0);
    });

    it('noisy armor uses the full base check penalty (override included) for Stealth when Strength is met', () => {
        const r = getArmorPenalties(3, { ...chain, traits: ['noisy'] }, { checkPenaltyOverride: -4 });
        expect(r.checkPenalty).toBe(0);
        expect(r.baseCheckPenalty).toBe(-4);
        expect(armorCheckPenaltyForSkill('dex', r, 'stealth')).toBe(-4);
        expect(armorCheckPenaltyForSkill('dex', r, 'thievery')).toBe(0);
    });
});

/**
 * GM Core, Dawnsilver/Duskwood Armor: "reducing the Strength score necessary to ignore its check penalty by 2 and
 * reducing its Speed penalty by 5 feet" (the data stores the Strength MODIFIER: -2 on the score = -1 on the modifier).
 */
describe('B372 dawnsilver / duskwood armor', () => {
    const fullPlate = () => getArmor().find(a => a.name === 'Full Plate')!;
    it('loader: full plate needs Str +4 (score 18) and has a -10 ft Speed penalty', () => {
        expect([fullPlate().strength, fullPlate().speedPenalty]).toEqual([4, -10]);
    });
    it('Str 16 (+3) in dawnsilver full plate: no check penalty; without dawnsilver the penalty applies', () => {
        const plain = getArmorPenalties(3, fullPlate());
        expect(plain.strengthMet).toBe(false);
        expect(plain.checkPenalty).toBeLessThan(0);
        expect(plain.speedPenalty).toBe(-10);

        const dawn = getArmorPenalties(3, fullPlate(), { material: 'dawnsilver' });
        expect(dawn.strengthRequirement).toBe(3);
        expect(dawn.strengthMet).toBe(true);
        expect(dawn.checkPenalty).toBe(0);
        // Speed: -10, -5 for the material, a further -5 for meeting the Strength requirement
        expect(dawn.baseSpeedPenalty).toBe(-5);
        expect(dawn.speedPenalty).toBe(0);
    });
    it('dawnsilver with the requirement not met: check penalty kept, Speed penalty reduced by 5', () => {
        const dawn = getArmorPenalties(2, fullPlate(), { material: 'dawnsilver' });
        expect(dawn.strengthMet).toBe(false);
        expect(dawn.checkPenalty).toBeLessThan(0);
        expect(dawn.speedPenalty).toBe(-5);
    });
    it('duskwood works the same on wooden armor; other materials do not change anything', () => {
        const wooden = { ...fullPlate(), group: 'wood' };
        expect(getArmorPenalties(3, wooden, { material: 'duskwood' }).strengthMet).toBe(true);
        expect(getArmorPenalties(3, fullPlate(), { material: 'adamantine' }).strengthMet).toBe(false);
        expect(getArmorPenalties(3, fullPlate(), { material: 'adamantine' }).speedPenalty).toBe(-10);
    });
    it('a manual Speed override is final: the material does not reduce it again', () => {
        expect(getArmorPenalties(0, fullPlate(), { material: 'dawnsilver', speedPenaltyOverride: -10 }).speedPenalty).toBe(-10);
    });
    it('B375: saved legacy ids behave like the Remaster ones (mithral = dawnsilver, darkwood = duskwood)', () => {
        // duskwood only counts on wooden armor, so its pair is checked on a wood-group full plate
        for (const [legacy, remaster, group] of [['mithral', 'dawnsilver', undefined], ['darkwood', 'duskwood', 'wood']] as const) {
            const plate = { ...fullPlate(), ...(group ? { group } : {}) };
            for (const str of [2, 3]) {
                expect(getArmorPenalties(str, plate, { material: legacy })).toEqual(getArmorPenalties(str, plate, { material: remaster }));
            }
            expect(getArmorPenalties(3, plate, { material: legacy }).strengthRequirement).toBe(3);
            expect(getArmorPenalties(3, plate, { material: legacy }).strengthMet).toBe(true);
            expect(getArmorPenalties(2, plate, { material: legacy }).speedPenalty).toBe(-5);
            expect(isEasyToWearMaterial(legacy, group)).toBe(true);
        }
    });
});

/** User decision 2026-11-15: duskwood armor exists only as wooden armor (group "wood"); dawnsilver applies to any armor. */
describe('B375 duskwood only on wooden armor', () => {
    const wooden = () => getArmor().find(a => a.name === 'Wooden Breastplate')!;
    const chainMail = () => getArmor().find(a => a.name === 'Chain Mail')!;

    it('loader: wooden breastplate is group wood, chain mail is not', () => {
        expect(wooden().group).toBe('wood');
        expect(chainMail().group).not.toBe('wood');
        expect(wooden().strength).toBe(2);
        expect(wooden().speedPenalty).toBe(-5);
    });
    it('wooden armor + duskwood: Strength requirement −1 on the modifier and Speed penalty −5 ft', () => {
        const plain = getArmorPenalties(1, wooden());
        expect(plain.strengthMet).toBe(false);
        expect(plain.speedPenalty).toBe(-5);
        const dusk = getArmorPenalties(1, wooden(), { material: 'duskwood' });
        expect(dusk.strengthRequirement).toBe(1);
        expect(dusk.strengthMet).toBe(true);
        expect(dusk.checkPenalty).toBe(0);
        expect(dusk.baseSpeedPenalty).toBe(0);
        expect(dusk.speedPenalty).toBe(0);
    });
    it('metal armor (chain mail) + duskwood: no reduction at all', () => {
        for (const material of ['duskwood', 'darkwood']) {
            expect(getArmorPenalties(2, chainMail(), { material })).toEqual(getArmorPenalties(2, chainMail()));
        }
        const r = getArmorPenalties(2, chainMail(), { material: 'duskwood' });
        expect(r.strengthRequirement).toBe(3);
        expect(r.strengthMet).toBe(false);
        expect(isEasyToWearMaterial('duskwood')).toBe(false);
        expect(isEasyToWearMaterial('duskwood', 'chain')).toBe(false);
    });
    it('dawnsilver is unchanged: works on metal armor', () => {
        expect(getArmorPenalties(2, chainMail(), { material: 'dawnsilver' }).strengthMet).toBe(true);
        expect(isEasyToWearMaterial('dawnsilver')).toBe(true);
    });
    it('saved legacy darkwood on wooden armor still reduces (S11 alias)', () => {
        expect(getArmorPenalties(1, wooden(), { material: 'darkwood' })).toEqual(getArmorPenalties(1, wooden(), { material: 'duskwood' }));
        expect(getArmorPenalties(1, wooden(), { material: 'darkwood' }).strengthMet).toBe(true);
    });
});

describe('B374 penalty that stays on Stealth (noisy armor, Strength met)', () => {
    it('noisy + Strength met: general check 0, Stealth keeps the base penalty', () => {
        const r = getArmorPenalties(3, { ...chain, traits: ['noisy'] });
        expect(r.checkPenalty).toBe(0);
        expect(remainingStealthPenalty(r)).toBe(-2);
    });
    it('nothing left to show without noisy, with the Strength not met, or without armor', () => {
        expect(remainingStealthPenalty(getArmorPenalties(3, chain))).toBe(0);
        expect(remainingStealthPenalty(getArmorPenalties(0, { ...chain, traits: ['noisy'] }))).toBe(0);
        expect(remainingStealthPenalty(getArmorPenalties(3, null))).toBe(0);
    });
});

describe('armor penalties', () => {
    it('applies full penalties when Str requirement is not met', () => {
        const r = getArmorPenalties(1, chain);
        expect(r.strengthMet).toBe(false);
        expect(r.checkPenalty).toBe(-2);
        expect(r.speedPenalty).toBe(-5);
    });
    it('removes check penalty and reduces speed penalty by 5 when Str met', () => {
        const r = getArmorPenalties(3, { checkPenalty: -3, speedPenalty: -10, strength: 3 });
        expect(r.checkPenalty).toBe(0);
        expect(r.speedPenalty).toBe(-5);
        expect(getArmorPenalties(3, chain).speedPenalty).toBe(0);
    });
    it('check penalty only affects Str/Dex skills', () => {
        expect(armorCheckPenaltyForSkill('dex', -2)).toBe(-2);
        expect(armorCheckPenaltyForSkill('str', -2)).toBe(-2);
        expect(armorCheckPenaltyForSkill('int', -2)).toBe(0);
    });
    it('detects broken shields', () => {
        expect(isShieldBroken(10, 10)).toBe(true);
        expect(isShieldBroken(11, 10)).toBe(false);
        expect(isShieldBroken(6, undefined, 12)).toBe(true);
    });
});
