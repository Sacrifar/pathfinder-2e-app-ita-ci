import { describe, expect, it } from 'vitest';
import { humanizeFoundryFormula, humanizeResidualFormulas, RAW_FORMULA_PATTERN } from './foundryFormulaText';
import { parsePF2EAnnotations } from './pf2eAnnotationParser';

describe('humanizeFoundryFormula', () => {
    it('keeps the simple cases already used in damage text', () => {
        expect(humanizeFoundryFormula('(ceil(@item.level/2))', 'en')).toBe("half the spell's rank (rounded up)");
        expect(humanizeFoundryFormula('(ceil(@item.level/2))', 'it')).toBe("metà del rango dell'incantesimo (arrotondato per eccesso)");
        expect(humanizeFoundryFormula('5*@item.level', 'en')).toBe("5 × the spell's rank");
        expect(humanizeFoundryFormula('@item.level*2', 'it')).toBe("2 × il rango dell'incantesimo");
        expect(humanizeFoundryFormula('floor(@actor.level/2)', 'en')).toBe('half your level (rounded down)');
    });

    it('describes nested ceil/floor formulas (Echoing Weapon, Begone, Wall of Flesh)', () => {
        expect(humanizeFoundryFormula('(ceil(@item.level/2)*2)', 'en')).toBe("2 × (half the spell's rank (rounded up))");
        expect(humanizeFoundryFormula('(5 * ceil((@item.level - 2) / 2))', 'en')).toBe("5 × (half of (the spell's rank - 2) (rounded up))");
        expect(humanizeFoundryFormula('(5 * ceil((@item.level - 2) / 2))', 'it')).toBe("5 × (metà di (il rango dell'incantesimo - 2) (arrotondato per eccesso))");
        expect(humanizeFoundryFormula('(1+(ceil((@item.level - 4) / 2)))d6', 'en')).toBe("(1 + half of (the spell's rank - 4) (rounded up))d6");
    });

    it('describes dice counts that depend on the level', () => {
        expect(humanizeFoundryFormula('(ceil(@actor.level/2))d8', 'en')).toBe('(half your level (rounded up))d8');
        expect(humanizeFoundryFormula('(ceil(@actor.level/2))d8', 'it')).toBe('(metà del tuo livello (arrotondato per eccesso))d8');
        expect(humanizeFoundryFormula('(@actor.level)d6', 'en')).toBe('(your level)d6');
    });

    it('describes max/min with a minimum or maximum', () => {
        expect(humanizeFoundryFormula('(max(2,@item.level))', 'en')).toBe("the spell's rank (minimum 2)");
        expect(humanizeFoundryFormula('max(1,ceil(@actor.level/2))d10', 'it')).toBe('(metà del tuo livello (arrotondato per eccesso) (minimo 1))d10');
        expect(humanizeFoundryFormula('min(@actor.level,10)', 'en')).toBe('your level (maximum 10)');
        expect(humanizeFoundryFormula('max(@actor.level,@item.level)', 'en')).toBe("the higher of your level and the spell's rank");
    });

    it('describes modifiers, proficiency ranks and ternaries', () => {
        expect(humanizeFoundryFormula('@actor.abilities.str.mod + @actor.level', 'en')).toBe('your Strength modifier + your level');
        expect(humanizeFoundryFormula('@actor.system.abilities.wis.mod', 'it')).toBe('il tuo modificatore di Saggezza');
        expect(humanizeFoundryFormula('ternary(gte(@actor.system.skills.intimidation.rank,4),3,ternary(gte(@actor.system.skills.intimidation.rank,3),2,1))', 'en'))
            .toBe('3 if you are at least Legendary in Intimidation, otherwise (2 if you are at least Master in Intimidation, otherwise 1)');
        expect(humanizeFoundryFormula('ternary(lte(@actor.level,12),5,6)', 'it')).toBe('5 se il tuo livello è 12 o inferiore, altrimenti 6');
        expect(humanizeFoundryFormula('resolve(max(37,@actor.system.attributes.classOrSpellDC.value))', 'en'))
            .toBe('your class DC or spell DC (whichever is higher) (minimum 37)');
    });

    it('describes character-choice flags instead of leaving the path', () => {
        expect(humanizeFoundryFormula('@actor.flags.system.dragonDisciple.energyType', 'en')).toBe('(chosen type)');
        expect(humanizeFoundryFormula('@actor.flags.system.sneakAttackDamage.number', 'it')).toBe('il tuo numero di dadi di Attacco Furtivo');
    });

    it('never leaves raw syntax, even for formulas it cannot parse', () => {
        for (const formula of ['ceil(@actor.level/2', '@actor.level ?? 3', 'foo(@item.level)', 'floor(@actor.level/2)#round', 'ceil(', '@item.level d6']) {
            for (const language of ['en', 'it'] as const) {
                const text = humanizeFoundryFormula(formula, language);
                expect(text, `${formula} [${language}]`).not.toMatch(RAW_FORMULA_PATTERN);
            }
        }
    });
});

describe('humanizeResidualFormulas (formulas written in free text)', () => {
    it('cleans formulas next to words, with adjacent arithmetic', () => {
        expect(humanizeResidualFormulas("ignoring the target's Hardness if it's @item.level*2 or lower.", 'en'))
            .toBe("ignoring the target's Hardness if it's 2 × the spell's rank or lower.");
        expect(humanizeResidualFormulas('The target takes 5*@item.level damage', 'it')).toBe("The target takes 5 × il rango dell'incantesimo damage");
        expect(humanizeResidualFormulas('takes floor(@actor.level/2)d6 fire damage', 'en')).toBe('takes (half your level (rounded down))d6 fire damage');
    });

    it('leaves ordinary text alone', () => {
        const text = 'The creature takes 2d6 fire damage (basic Reflex save) and is Frightened 1 for 3 rounds - or more.';
        expect(humanizeResidualFormulas(text, 'en')).toBe(text);
    });
});

describe('formulas through the annotation parser', () => {
    it('handles @Damage with a rank formula, a damage type from a choice and no type', () => {
        expect(parsePF2EAnnotations('takes @Damage[(5 * ceil((@item.level - 2) / 2))[bludgeoning]] damage', 'en'))
            .toBe("takes 5 × (half of (the spell's rank - 2) (rounded up)) bludgeoning damage");
        expect(parsePF2EAnnotations('deals @Damage[9d6[@actor.flags.system.dragonDisciple.energyType]] damage', 'en')).toBe('deals 9d6 (chosen type) damage');
        expect(parsePF2EAnnotations('takes @Damage[(@actor.level)|options:area-damage] damage', 'en')).toBe('takes your level damage');
    });

    it('handles inline rolls and free-text formulas together', () => {
        const text = parsePF2EAnnotations('Heals [[/r (ceil(@actor.level/2))d8]] HP, ignoring Hardness up to @item.level*2.', 'en');
        expect(text).toBe("Heals (half your level (rounded up))d8 HP, ignoring Hardness up to 2 × the spell's rank.");
    });

    it('does not repeat the saving throw named before an Italian @Check', () => {
        const text = parsePF2EAnnotations('danni con un tiro salvezza su Tempra @Check[fortitude|against:kineticist|basic] contro la CD di classe.', 'it');
        expect(text).toMatch(/^danni con un tiro salvezza base su Tempra contro la CD di classe\.$/);
    });
});
