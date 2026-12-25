import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getArmor } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { armorCheckPenaltyForSkill } from './armorPenalties';
import { getReachedClassFeatures } from './activeRules';
import { getUnfitModification } from './inventorModificationSlots';
import {
    applyHeavyConstruction, getEffectiveArmorPenalties, getEffectiveEquippedArmor, hasActiveHeavyConstruction,
    hasBattleFormSource, isInBattleForm, isManualBattleFormRowOn, setManualBattleForm, showManualBattleFormToggle,
} from './inventorArmor';

const armorInnovation = getClassFeatureByName('Armor Innovation')!.id;
const powerSuit = getArmor().find(a => a.name === 'Power Suit')!;
const worn: EquippedItem = { id: powerSuit.id, name: powerSuit.name, bulk: 2, worn: true };
const suit = (mods: Array<{ name: string; level: number }>, level: number, str = 10): Character => {
    const c = recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Inventor')!.id, level,
        classSpecializationId: armorInnovation, inventorModifications: mods, equippedArmor: powerSuit.id, equipment: [worn],
    } as Partial<Character> as Character);
    return { ...c, abilityScores: { ...c.abilityScores, str } };
};
const HC = [{ name: 'Heavy Construction', level: 7 }];

describe('armor penalties on the sheet (material and battle form)', () => {
    const fullPlate = getArmor().find(a => a.name === 'Full Plate')!;
    const chainMail = getArmor().find(a => a.name === 'Chain Mail')!;
    const wearing = (armor: typeof fullPlate, str: number, customization?: EquippedItem['customization'], extra: Partial<Character> = {}): Character => ({
        ...createEmptyCharacter(),
        abilityScores: { ...createEmptyCharacter().abilityScores, str },
        equippedArmor: armor.id,
        equipment: [{ id: armor.id, name: armor.name, bulk: armor.bulk, worn: true, customization }],
        ...extra,
    });

    it('B372: dawnsilver full plate with Str 16: no check penalty, Speed -0; plain full plate: both apply', () => {
        const dawn = getEffectiveArmorPenalties(wearing(fullPlate, 16, { material: 'dawnsilver' }), fullPlate);
        expect([dawn.strengthMet, dawn.checkPenalty, dawn.speedPenalty]).toEqual([true, 0, 0]);
        const plain = getEffectiveArmorPenalties(wearing(fullPlate, 16), fullPlate);
        expect(plain.strengthMet).toBe(false);
        expect(plain.checkPenalty).toBeLessThan(0);
        expect(plain.speedPenalty).toBe(-10);
    });

    it('B373: Druid wild shape in a battle form ignores the check penalty (noisy included) and the Speed reduction', () => {
        const base = wearing(chainMail, 10);
        const plain = getEffectiveArmorPenalties(base, chainMail);
        expect([plain.checkPenalty, plain.speedPenalty]).toEqual([-2, -5]);
        const shaped = { ...base, druidWildShape: { isActive: true, currentFormId: 'animal-form', durationRemaining: 10 } } as Character;
        const r = getEffectiveArmorPenalties(shaped, chainMail);
        expect([r.checkPenalty, r.speedPenalty, r.noisy]).toEqual([0, 0, false]);
        const strong = { ...wearing(chainMail, 16), druidWildShape: shaped.druidWildShape } as Character;
        expect(armorCheckPenaltyForSkill('dex', getEffectiveArmorPenalties(strong, chainMail), 'stealth')).toBe(0);
        expect(armorCheckPenaltyForSkill('dex', getEffectiveArmorPenalties(wearing(chainMail, 16), chainMail), 'stealth')).toBe(-2);
    });

    it('B373: Humanoid Form is not a battle form, and an inactive wild shape changes nothing', () => {
        const druidWildShape = { isActive: true, currentFormId: 'humanoid-form', durationRemaining: 10 };
        expect(getEffectiveArmorPenalties({ ...wearing(chainMail, 10), druidWildShape } as Character, chainMail).checkPenalty).toBe(-2);
        const off = { ...wearing(chainMail, 10), druidWildShape: { isActive: false, durationRemaining: 0 } } as Character;
        expect(getEffectiveArmorPenalties(off, chainMail).checkPenalty).toBe(-2);
    });
});

describe('B373: manual "battle form active" switch (battle forms cast as spells)', () => {
    const ANIMAL_FORM = 'wp09USMB3GIW1qbp'; // spell ids are the Foundry _id
    const fullPlate = getArmor().find(a => a.name === 'Full Plate')!;
    const chainMail = getArmor().find(a => a.name === 'Chain Mail')!;
    const wizard = (armor: typeof fullPlate, str: number, extra: Partial<Character> = {}): Character => ({
        ...createEmptyCharacter(),
        classId: classes.find(k => k.name === 'Wizard')!.id,
        abilityScores: { ...createEmptyCharacter().abilityScores, str },
        equippedArmor: armor.id,
        equipment: [{ id: armor.id, name: armor.name, bulk: armor.bulk, worn: true }],
        ...extra,
    });

    it('switch off: Wizard in Full Plate with low Str keeps check penalty and Speed reduction', () => {
        const c = wizard(fullPlate, 8);
        expect(isInBattleForm(c)).toBe(false);
        const r = getEffectiveArmorPenalties(c, fullPlate);
        expect(r.checkPenalty).toBeLessThan(0);
        expect(r.speedPenalty).toBe(-10);
        expect(armorCheckPenaltyForSkill('str', r, 'athletics')).toBeLessThan(0);
    });

    it('switch on: no check penalty (Stealth included, noisy or not) and no Speed reduction', () => {
        const on = setManualBattleForm(wizard(fullPlate, 8), true);
        expect(on.manualBattleForm).toBe(true);
        expect(isInBattleForm(on)).toBe(true);
        const r = getEffectiveArmorPenalties(on, fullPlate);
        expect([r.checkPenalty, r.speedPenalty, r.noisy]).toEqual([0, 0, false]);
        expect(armorCheckPenaltyForSkill('str', r, 'athletics')).toBe(0);
        // Chain mail is noisy: with Str 16 its penalty would still hit Stealth, the battle form removes it
        const noisyOn = setManualBattleForm(wizard(chainMail, 16), true);
        expect(armorCheckPenaltyForSkill('dex', getEffectiveArmorPenalties(noisyOn, chainMail), 'stealth')).toBe(0);
        expect(armorCheckPenaltyForSkill('dex', getEffectiveArmorPenalties(wizard(chainMail, 16), chainMail), 'stealth')).toBe(-2);
    });

    it('switching off again drops the field and restores the penalties', () => {
        const off = setManualBattleForm(setManualBattleForm(wizard(fullPlate, 8), true), false);
        expect('manualBattleForm' in off).toBe(false);
        expect(getEffectiveArmorPenalties(off, fullPlate).speedPenalty).toBe(-10);
    });

    it('the Druid Wild Shape state is unchanged by the manual switch', () => {
        const druidWildShape = { isActive: true, currentFormId: 'animal-form', durationRemaining: 10 };
        const shaped = wizard(chainMail, 10, { druidWildShape } as Partial<Character>);
        expect(isInBattleForm(shaped)).toBe(true);
        expect(getEffectiveArmorPenalties(shaped, chainMail).checkPenalty).toBe(0);
        const humanoid = wizard(chainMail, 10, { druidWildShape: { ...druidWildShape, currentFormId: 'humanoid-form' } } as Partial<Character>);
        expect(isInBattleForm(humanoid)).toBe(false);
        expect(getEffectiveArmorPenalties(humanoid, chainMail).checkPenalty).toBe(-2);
    });

    it('the panel row exists only with a battle form source and something to ignore (and never while Wild Shape drives the state)', () => {
        const withAnimalForm = (c: Character): Character => ({
            ...c, spellcasting: { ...(c.spellcasting ?? {}), knownSpells: [ANIMAL_FORM] } as unknown as Character['spellcasting'],
        });
        expect(showManualBattleFormToggle(withAnimalForm(wizard(fullPlate, 8)))).toBe(true);
        expect(showManualBattleFormToggle(createEmptyCharacter())).toBe(false);
        // Str 16 meets Chain Mail, but it is noisy: the Stealth penalty remains, so there is something to ignore
        expect(showManualBattleFormToggle(withAnimalForm(wizard(chainMail, 16)))).toBe(true);
        // Leather has no penalty to ignore
        const leather = getArmor().find(a => a.name === 'Leather Armor')!;
        expect(showManualBattleFormToggle(withAnimalForm(wizard(leather, 10)))).toBe(false);
        // Already on: the row stays so it can be switched off even if the armor was changed or the source is gone
        expect(showManualBattleFormToggle({ ...wizard(leather, 10), manualBattleForm: true })).toBe(true);
        const druidWildShape = { isActive: true, currentFormId: 'animal-form', durationRemaining: 10 };
        expect(showManualBattleFormToggle(withAnimalForm(wizard(fullPlate, 8, { druidWildShape, manualBattleForm: true } as Partial<Character>)))).toBe(false);
    });

    it('B373 giro 3: no battle form source, no row (Fighter in Full Plate); sources: prepared / innate / focus spell, polymorph feat', () => {
        const fighter = wizard(fullPlate, 8, { classId: classes.find(k => k.name === 'Fighter')!.id });
        expect(hasBattleFormSource(fighter)).toBe(false);
        expect(showManualBattleFormToggle(fighter)).toBe(false);
        const casting = (sc: Record<string, unknown>) => ({ ...fighter, spellcasting: sc as unknown as Character['spellcasting'] });
        // Animal Form prepared in a slot, innate, focus; a polymorph spell that is no battle form (Humanoid Form) does not count
        expect(showManualBattleFormToggle(casting({ preparedSlots: { 2: [{ spellId: ANIMAL_FORM }] } }))).toBe(true);
        expect(showManualBattleFormToggle(casting({ innateSpells: [{ spellId: ANIMAL_FORM, uses: 1, maxUses: 1, source: 'x', sourceType: 'feat' }] }))).toBe(true);
        expect(showManualBattleFormToggle(casting({ focusSpells: [ANIMAL_FORM] }))).toBe(true);
        expect(hasBattleFormSource(casting({ knownSpells: ['2qGqa33E4GPUCbMV'] }))).toBe(false); // Humanoid Form: polymorph, not a battle form
        expect(hasBattleFormSource(casting({ knownSpells: ['sxQZ6yqTn0czJxVd'] }))).toBe(false); // Fireball
        // Feat with the polymorph trait that grants a battle form (Ratfolk Rat Form, by Foundry _id and by slug)
        expect(hasBattleFormSource({ ...fighter, feats: [{ featId: 'SuEmijj909yxmYOO' }] as unknown as Character['feats'] })).toBe(true);
        expect(hasBattleFormSource({ ...fighter, feats: [{ featId: 'rat-form' }] as unknown as Character['feats'] })).toBe(true);
        // Switch on without any source: the row is still shown so it can be switched off
        expect(showManualBattleFormToggle({ ...fighter, manualBattleForm: true })).toBe(true);
    });

    it('sf2: a battle form feat picked by hand in an archetype slot is no source while Free Archetype is off (present with it on)', () => {
        const fighter = wizard(fullPlate, 8, { classId: classes.find(k => k.name === 'Fighter')!.id, level: 2 }); // il talento sta in uno slot di 2° livello (rilevatori-livello)
        const inArchetypeSlot = (freeArchetype: boolean): Character => ({
            ...fighter,
            variantRules: { ...fighter.variantRules, freeArchetype },
            feats: [{ featId: 'rat-form', level: 2, source: 'class', slotType: 'archetype' }],
        });
        expect(hasBattleFormSource(inArchetypeSlot(false))).toBe(false);
        expect(showManualBattleFormToggle(inArchetypeSlot(false))).toBe(false);
        expect(hasBattleFormSource(inArchetypeSlot(true))).toBe(true);
        expect(showManualBattleFormToggle(inArchetypeSlot(true))).toBe(true);
        // the same feat in a normal slot is a source whatever the variant
        expect(hasBattleFormSource({ ...fighter, feats: [{ featId: 'rat-form', level: 1, source: 'ancestry', slotType: 'ancestry' }] })).toBe(true);
    });

    it('B373 giro 3: the badge counts the row only when it is shown and switched on', () => {
        const druidWildShape = { isActive: true, currentFormId: 'animal-form', durationRemaining: 10 };
        // Switched on and shown (no source needed to stay visible)
        expect(isManualBattleFormRowOn(wizard(fullPlate, 8, { manualBattleForm: true }))).toBe(true);
        // Switch off: not counted
        expect(isManualBattleFormRowOn(wizard(fullPlate, 8))).toBe(false);
        // Hidden row (Wild Shape drives the state) with a stale manual switch: not counted
        expect(isManualBattleFormRowOn(wizard(fullPlate, 8, { druidWildShape, manualBattleForm: true } as Partial<Character>))).toBe(false);
    });
});

describe('Heavy Construction (Power Suit)', () => {
    it('not active before level 7 or without the modification', () => {
        expect(hasActiveHeavyConstruction(suit(HC, 5))).toBe(false);
        expect(hasActiveHeavyConstruction(suit([], 7))).toBe(false);
        expect(getEffectiveEquippedArmor(suit([], 7))?.category).toBe('medium');
    });
    it('turns the armor heavy: Bulk 3, Strength 3, bulwark + entrench traits, AC and Dex cap unchanged', () => {
        const c = suit(HC, 7);
        const a = getEffectiveEquippedArmor(c)!;
        expect(hasActiveHeavyConstruction(c)).toBe(true);
        expect([a.category, a.bulk, a.strength, a.speedPenalty]).toEqual(['heavy', 3, 3, -10]);
        expect(a.traits).toEqual(expect.arrayContaining(['bulwark', 'entrench-melee', 'entrench-ranged']));
        expect([a.acBonus, a.dexCap]).toEqual([powerSuit.acBonus, powerSuit.dexCap]);
    });
    it('keeps medium-armor proficiency', () => {
        const medium = suit([], 7).armorClass.proficiency;
        expect(suit(HC, 7).armorClass.proficiency).toBe(medium);
    });
    it('Speed penalty: -10 below Str +3, none at Str +3 or more', () => {
        expect(getEffectiveArmorPenalties(suit(HC, 7, 10), powerSuit).speedPenalty).toBe(-10);
        expect(getEffectiveArmorPenalties(suit(HC, 7, 16), powerSuit).speedPenalty).toBe(0);
        expect(getEffectiveArmorPenalties(suit([], 7, 10), powerSuit).speedPenalty).toBe(-5);
    });
    it('does not alter another armor', () => {
        const c = suit(HC, 7);
        const other = getArmor().find(a => a.name === 'Chain Mail')!;
        expect(applyHeavyConstruction(c, other)).toBe(other);
    });
});

describe('the level 8 slot (Manifold Modifications), recalculation path', () => {
    // recalculateCharacter reads the modifications through recalcMovementSenses (armor Speed penalty) -> getEffectiveArmorPenalties
    // -> applyHeavyConstruction -> getActiveWeaponModifications -> getEffectiveFeats: the level 8 slot counts only while the
    // Manifold Modifications entry is active AND already taken at the character level (builder invariant).
    // The slot gives an INITIAL modification: Speed Boosters (+5 status Speed)
    const MM_SLOT = [{ name: 'Speed Boosters', level: 8 }];
    const manifold = (featLevel: number, slotType = 'class') =>
        [{ featId: 'manifold-modifications', level: featLevel, source: slotType, slotType }] as unknown as Character['feats'];
    const recalculated = (mods: Array<{ name: string; level: number }>, level: number, feats?: Character['feats']): Character =>
        recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Inventor')!.id, level,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id, // the Speed step needs an ancestry
            classSpecializationId: armorInnovation, inventorModifications: mods, equippedArmor: powerSuit.id, equipment: [worn], feats: feats ?? [],
        } as Partial<Character> as Character);

    // Generic rules pipeline (rules, roll options, armor specialization...): getReachedClassFeatures must follow the same gate
    const reached = (c: Character) => getReachedClassFeatures(c).some(f => f.slug === 'speed-boosters');

    it('the level 8 modification counts for the Speed only with the Manifold Modifications entry', () => {
        const without = recalculated(MM_SLOT, 8);
        const withFeat = recalculated(MM_SLOT, 8, manifold(8));
        expect(reached(without)).toBe(false);
        expect(reached(withFeat)).toBe(true);
        expect(withFeat.speed.land).toBe(without.speed.land + 5);
    });

    it('a Manifold Modifications entry above the character level gives nothing, and counts again once the level is reached', () => {
        const lateFeat = recalculated(MM_SLOT, 8, manifold(10));
        expect(reached(lateFeat)).toBe(false);
        expect(lateFeat.speed.land).toBe(recalculated(MM_SLOT, 8).speed.land);
        expect(reached(recalculated(MM_SLOT, 10, manifold(10)))).toBe(true);
    });

    it('an inactive archetype-slot entry (Free Archetype off) does not count', () => {
        expect(reached(recalculated(MM_SLOT, 8, manifold(8, 'archetype')))).toBe(false);
    });

    it('the entry saved with the Foundry _id of Manifold Modifications counts like the slug one', () => {
        const byRawId = (featLevel: number) => manifold(featLevel).map(f => ({ ...f, featId: '4osf0dNeZ19KBoTb' })) as Character['feats'];
        expect(reached(recalculated(MM_SLOT, 8, byRawId(8)))).toBe(true);
        expect(reached(recalculated(MM_SLOT, 8, byRawId(10)))).toBe(false);
    });

    it('a breakthrough modification is not valid in the level 1 slot either, and is valid in the level 15 one', () => {
        const at = (level: number) => recalculated([{ name: 'Heavy Construction', level }], 15);
        expect(hasActiveHeavyConstruction(at(1))).toBe(false);
        expect(getUnfitModification(at(1), 1)).toBe('Heavy Construction');
        expect(hasActiveHeavyConstruction(at(15))).toBe(true);
        expect(getUnfitModification(at(15), 15)).toBeUndefined();
    });

    it('a breakthrough modification saved in this slot is not valid: kept and ignored, even with the entry', () => {
        const heavy = [{ name: 'Heavy Construction', level: 8 }];
        const c = recalculated(heavy, 10, manifold(8));
        expect(hasActiveHeavyConstruction(c)).toBe(false);
        expect(getReachedClassFeatures(c).some(f => f.slug === 'heavy-construction')).toBe(false);
        expect(c.speed.land).toBe(recalculated([], 10, manifold(8)).speed.land);
        expect(getUnfitModification(c, 8)).toBe('Heavy Construction');
        expect(c.inventorModifications).toEqual(heavy);
    });
});
