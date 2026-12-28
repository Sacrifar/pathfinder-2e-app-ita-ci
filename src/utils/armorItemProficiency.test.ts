/**
 * Armiger's Protection (Hellfire Dispatches): «You become trained in light armor and Hellknight breastplate, a medium armor. If you were
 * already trained in light armor and medium armor, you gain training in Hellknight half plate and Hellknight plate. Whenever you gain a class
 * feature that grants you expert or greater proficiency in any type of armor (but not unarmored defense), you also gain that proficiency in
 * the armor types granted to you by this feat. If you have a class feature that grants you expert proficiency in unarmored defense and
 * you're 13th level or higher, you also become an expert in the armor types granted to you by this feat.»
 * The rank belongs to THAT armor (`MartialProficiency` with `kind: "defense"`), never to the medium or heavy category.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { classes } from '../data';
import { getArmor, getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { applyFeatSelection } from './featSelection';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { calculateACWithABP } from './pf2e-math';
import { getArmorClassBreakdown } from './armorClassBreakdown';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { getAllyOffers } from './allyOffers';
import { checkPrerequisites } from './prereqValidator';
import { buildPrintPage1 } from './printSheet';
import { layoutPage1 } from './printLayout';
import { setFeatPlanChoice } from './featPlanChoices';
import { getClassFeatureSupplementRules } from './classFeatureChoices';

const featByName = (name: string): LoadedFeat => getFeats().find(f => f.name === name)!;
const armor = (name: string) => getArmor().find(a => a.name === name)!;
const worn = (name: string): EquippedItem => ({ id: armor(name).id, name, bulk: armor(name).bulk as number, worn: true });

function sheet(cls: string, level: number, armorName: string, feats: CharacterFeat[] = []): Character {
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === cls)!.id, level, feats,
        equippedArmor: armor(armorName).id, equipment: [worn(armorName)],
    } as Character);
}

/** The Dedication Armiger's Protection requires: without it the feat has no effect */
const hellknight = (): CharacterFeat => ({ featId: featByName('Hellknight Dedication').id, level: 2, source: 'class', slotType: 'class' });

/** Takes Armiger's Protection (after its Dedication) the way the feat picker does, with the armor choice `pick` */
function withArmiger(c: Character, pick: 'hellknight-breastplate' | 'hellknight-plates', level = 4): Character {
    const feat = featByName("Armiger's Protection");
    const flag = parseFeatChoices(feat)[0].flag;
    return applyFeatSelection(recalculateCharacter({ ...c, feats: [...c.feats, hellknight()] }), { feat, source: 'class', slotType: 'class', level, choices: { [flag]: pick }, grantedItems: parseGrantedItems(feat) }, 0)!;
}

/** AC of the same sheet with the armor rank forced: the difference is what the proficiency adds */
const acAt = (c: Character, proficiency: Character['armorClass']['proficiency']) => calculateACWithABP({ ...c, armorClass: { ...c.armorClass, proficiency } });
const category = (c: Character, name: string) => c.armorProficiencies.find(p => p.category === name)?.proficiency;

describe("Armiger's Protection: the rank with the Hellknight armors", () => {
    it('Wizard 4 in a Hellknight Breastplate: trained, AC + level + 2, in the sheet, in the armor window and in print', () => {
        const before = sheet('Wizard', 4, 'Hellknight Breastplate');
        expect(before.armorClass.proficiency).toBe('untrained');
        const c = withArmiger(before, 'hellknight-breastplate');
        expect(c.armorClass.proficiency).toBe('trained');
        expect(calculateACWithABP(c)).toBe(acAt(c, 'untrained') + 6);
        const a = armor('Hellknight Breastplate');
        expect(getArmorClassBreakdown(c, a, {}).proficiencyRank).toBe('trained');
        expect(buildPrintPage1(c, 'it').ac.rank).toBe('trained');
        expect(buildPrintPage1(c, 'it').ac.proficiency).toBe(6);
    });

    it('the category is not trained: a plain Breastplate and a Hellknight Plate stay untrained', () => {
        const wizard = withArmiger(sheet('Wizard', 4, 'Hellknight Breastplate'), 'hellknight-breastplate');
        expect(category(wizard, 'medium')).toBeUndefined();
        expect(category(wizard, 'heavy')).toBeUndefined();
        for (const other of ['Breastplate', 'Hellknight Plate', 'Hellknight Half Plate']) {
            const c = recalculateCharacter({ ...wizard, equippedArmor: armor(other).id, equipment: [worn(other)] });
            expect(c.armorClass.proficiency, other).toBe('untrained');
        }
    });

    it.each(['Hellknight Plate', 'Hellknight Half Plate'])('Ranger 4 with the plates: %s is trained, Full Plate is not', name => {
        const c = withArmiger(sheet('Ranger', 4, name), 'hellknight-plates');
        expect(c.armorClass.proficiency).toBe('trained');
        expect(calculateACWithABP(c)).toBe(acAt(c, 'untrained') + 6);
        expect(category(c, 'heavy')).toBeUndefined();
        const plain = recalculateCharacter({ ...c, equippedArmor: armor('Full Plate').id, equipment: [worn('Full Plate')] });
        expect(plain.armorClass.proficiency).toBe('untrained');
    });

    // The two ways the app stores the pick: the feat picker (keys `<feat>_<flag>_<n>`) and the choice box of the Build tab (setFeatPlanChoice)
    it('the pick as the picker stores it (`<feat>_<flag>_0`) and as the Build tab box stores it', () => {
        const feat = featByName("Armiger's Protection");
        const flag = parseFeatChoices(feat)[0].flag;
        const base = sheet('Ranger', 4, 'Hellknight Plate', [hellknight()]);
        const picker = applyFeatSelection(base, { feat, source: 'class', slotType: 'class', level: 4, choices: { [`${feat.id}_${flag}_0`]: 'hellknight-plates' }, grantedItems: parseGrantedItems(feat) }, 0)!;
        expect(picker.armorClass.proficiency).toBe('trained');
        const open = applyFeatSelection(base, { feat, source: 'class', slotType: 'class', level: 4, grantedItems: parseGrantedItems(feat) }, 0)!;
        expect(open.armorClass.proficiency).toBe('untrained');
        const index = open.feats.findIndex(f => f.featId === (feat.rawId || feat.id));
        expect(recalculateCharacter(setFeatPlanChoice(open, index, flag, 'hellknight-plates')).armorClass.proficiency).toBe('trained');
    });

    it.each(['slug', 'rawId'] as const)('the stored feat id as %s', kind => {
        const feat = featByName("Armiger's Protection");
        const entry: CharacterFeat = {
            featId: kind === 'slug' ? feat.id : feat.rawId!, level: 4, source: 'class', slotType: 'class',
            choices: ['hellknight-breastplate'], choiceMap: { [parseFeatChoices(feat)[0].flag]: 'hellknight-breastplate' },
        };
        expect(sheet('Wizard', 4, 'Hellknight Breastplate', [hellknight(), entry]).armorClass.proficiency).toBe('trained');
    });

    it('builder: nothing below the level of the feat, and it comes back going up again', () => {
        const at4 = withArmiger(sheet('Wizard', 4, 'Hellknight Breastplate'), 'hellknight-breastplate');
        const at3 = recalculateCharacter({ ...at4, level: 3 });
        expect(at3.armorClass.proficiency).toBe('untrained');
        expect(at3.feats).toHaveLength(at4.feats.length);
        expect(recalculateCharacter({ ...at3, level: 4 }).armorClass.proficiency).toBe('trained');
    });

    it('no pick, or the feat removed: untrained', () => {
        const feat = featByName("Armiger's Protection");
        const noPick: CharacterFeat = { featId: feat.id, level: 4, source: 'class', slotType: 'class' };
        expect(sheet('Wizard', 4, 'Hellknight Breastplate', [hellknight(), noPick]).armorClass.proficiency).toBe('untrained');
        const taken = withArmiger(sheet('Wizard', 4, 'Hellknight Breastplate'), 'hellknight-breastplate');
        expect(recalculateCharacter({ ...taken, feats: [] }).armorClass.proficiency).toBe('untrained');
        const removed = taken.feats.filter(f => f.featId !== feat.id && f.featId !== feat.rawId);
        expect(removed).toHaveLength(taken.feats.length - 1);
        expect(recalculateCharacter({ ...taken, feats: removed }).armorClass.proficiency, 'the Dedication alone').toBe('untrained');
    });

    it('expert unarmored defense: expert with the granted armor only from level 13 (Wizard: Defensive Robes)', () => {
        const taken = withArmiger(sheet('Wizard', 4, 'Hellknight Breastplate'), 'hellknight-breastplate');
        expect(recalculateCharacter({ ...taken, level: 12 }).armorClass.proficiency).toBe('trained');
        expect(recalculateCharacter({ ...taken, level: 13 }).armorClass.proficiency).toBe('expert');
    });

    it('expert in an armor type from the class: the Hellknight plates follow (Ranger 11)', () => {
        const taken = withArmiger(sheet('Ranger', 4, 'Hellknight Plate'), 'hellknight-plates');
        expect(recalculateCharacter({ ...taken, level: 10 }).armorClass.proficiency).toBe('trained');
        expect(recalculateCharacter({ ...taken, level: 11 }).armorClass.proficiency).toBe('expert');
    });

    it('a Fighter, already trained in everything, keeps the class rank (never lowered)', () => {
        const c = withArmiger(sheet('Fighter', 11, 'Hellknight Plate'), 'hellknight-plates');
        expect(c.armorClass.proficiency).toBe('expert');
    });
});

describe('the other readers of the rank with the worn armor', () => {
    it('Armored Stealth counts a Hellknight armor you are trained in only through the feat', () => {
        const armored: CharacterFeat = { featId: featByName('Armored Stealth').id, level: 1, source: 'skill', slotType: 'skill' };
        const stealthOf = (c: Character) => {
            const skilled = { ...c, skills: c.skills.map(s => (s.name === 'Stealth' ? { ...s, proficiency: 'trained' as const } : s)) };
            return getEffectiveArmorPenalties(skilled, armor('Hellknight Breastplate')).stealthReduction;
        };
        const plain = sheet('Wizard', 4, 'Hellknight Breastplate', [armored]);
        expect(stealthOf(plain)).toBe(0);
        expect(stealthOf(withArmiger(plain, 'hellknight-breastplate'))).toBe(1);
    });

    it('Area Armor: «master in your armor» reads the rank with the armor worn (Inventor 19 in Hellknight Plate)', () => {
        const area: CharacterFeat = { featId: featByName('Area Armor').id, level: 2, source: 'class', slotType: 'class' };
        const c = withArmiger(sheet('Inventor', 19, 'Hellknight Plate', [area]), 'hellknight-plates');
        expect(category(c, 'medium')).toBe('master');
        expect(category(c, 'heavy')).toBeUndefined();
        expect(c.armorClass.proficiency).toBe('master');
        expect(getAllyOffers(c).find(o => o.key.includes('area-armor'))?.rank).toBe(2);
    });

    // Masterful Hunter (Outwit): «If you have master proficiency with your armor, increase the circumstance bonus to AC against the prey from +1 to +2.»
    it('Masterful Hunter (Outwit): master with the worn armor through the feat gives +2 AC against the prey', () => {
        const c = withArmiger(sheet('Ranger', 19, 'Hellknight Plate'), 'hellknight-plates');
        expect(category(c, 'medium')).toBe('master');
        expect(category(c, 'heavy')).toBeUndefined();
        const acBonus = (x: Character) => getClassFeatureSupplementRules('masterful-hunter-outwit', x).find(r => r.selector === 'ac')?.value;
        expect(acBonus(c)).toBe(2);
        // without the feat the heavy armor is untrained: +1
        expect(acBonus(sheet('Ranger', 19, 'Hellknight Plate'))).toBe(1);
    });

    const unmet = (feat: string, c: Character) => checkPrerequisites(featByName(feat), c).unmet ?? [];

    it('prerequisite «trained in Hellknight plate»: met by the heavy category or by the feat, not by a Wizard', () => {
        const text = 'trained in Hellknight plate';
        expect(unmet('Hellknight Preferment', sheet('Wizard', 8, 'Hellknight Plate'))).toContain(text);
        expect(unmet('Hellknight Preferment', sheet('Fighter', 8, 'Hellknight Plate'))).not.toContain(text);
        expect(unmet('Hellknight Preferment', withArmiger(sheet('Ranger', 8, 'Hellknight Plate'), 'hellknight-plates'))).not.toContain(text);
        expect(unmet('Hellknight Preferment', withArmiger(sheet('Ranger', 8, 'Hellknight Breastplate'), 'hellknight-breastplate'))).toContain(text);
        expect(unmet('Hellknight Signifer Preferment', withArmiger(sheet('Wizard', 8, 'Hellknight Breastplate'), 'hellknight-breastplate'))).not.toContain('trained in Hellknight breastplate');
    });

    it('prerequisite «expert in Hellknight half plate or Hellknight plate» follows the rank', () => {
        const text = 'expert in Hellknight half plate or Hellknight plate';
        const ranger = withArmiger(sheet('Ranger', 8, 'Hellknight Plate'), 'hellknight-plates');
        expect(unmet('Hellknight Mobility', ranger)).toContain(text);
        expect(unmet('Hellknight Mobility', recalculateCharacter({ ...ranger, level: 11 }))).not.toContain(text);
        expect(unmet('Hellknight Mobility', sheet('Fighter', 11, 'Hellknight Plate'))).not.toContain(text);
    });

    // The printed box is small and hides the rows that do not fit («+1»): the armor the character wears must be among the ones shown
    it.each(['Hellknight Plate', 'Hellknight Half Plate'])('print in Italian: the row of the worn %s is not the one cut off', name => {
        const c = withArmiger(sheet('Ranger', 4, name), 'hellknight-plates');
        expect(layoutPage1(buildPrintPage1(c, 'it')).armors.items.map(p => p.category)).toContain(armor(name).nameIt);
    });

    it('print: a row for the armor with its own rank, only when it is above the category rank', () => {
        const wizard = withArmiger(sheet('Wizard', 4, 'Hellknight Breastplate'), 'hellknight-breastplate');
        expect(buildPrintPage1(wizard, 'it').armorProficiencies).toContainEqual({ category: armor('Hellknight Breastplate').nameIt, rank: 'trained' });
        expect(buildPrintPage1(wizard, 'en').armorProficiencies).toContainEqual({ category: 'Hellknight Breastplate', rank: 'trained' });
        const fighter = withArmiger(sheet('Fighter', 4, 'Hellknight Plate'), 'hellknight-plates');
        expect(buildPrintPage1(fighter, 'en').armorProficiencies.map(p => p.category).filter(n => n.startsWith('Hellknight'))).toEqual([]);
    });
});
