import { describe, it, expect } from 'vitest';
import { fixKnownFeatDescription, fixKnownFeatRules } from './errataSystem';
import { getFeats } from './pf2e-loader';
import { evaluateFormula } from '../utils/formulaEvaluator';

const RAW = 'match(when(gte(@actor.level, 1), 3), when(gte(@actor.level, 15), 4))';
const FIXED = 'match(when(gte(@actor.level, 15), 4), when(gte(@actor.level, 1), 3))';

describe('fixKnownFeatDescription: Student of Perfection Dedication', () => {
    it('lets you choose the qi spell as the Remaster Qi Spells feat does, instead of ki strike', () => {
        const text = getFeats().find(f => f.name === 'Student of Perfection Dedication')!.rawDescription!;
        expect(text).toContain('which grants you your choice of @UUID[Compendium.pf2e.spells-srd.Item.Inner Upheaval], @UUID[Compendium.pf2e.spells-srd.Item.Qi Rush], or another 1st-rank monk qi spell you have access to, and a focus pool');
        expect(text).toContain('Your qi spells from Student of Perfection are occult spells.');
        expect(text).not.toMatch(/\bki\b/);
    });
});

describe('fixKnownFeatDescription (B719)', () => {
    it("Sprite's Spark: la description EN dice (bludgeoning) per Leungli, come il manuale; le altre voci restano", () => {
        const feat = getFeats().find(f => f.name === "Sprite's Spark")!;
        expect(feat.rawDescription).toContain('Leungli</strong> surging splash (bludgeoning)');
        expect(feat.rawDescription).not.toContain('surging splash (mental)');
        expect(feat.description).toContain('surging splash (bludgeoning)');
        expect(feat.rawDescription).toContain('sour note (sonic)');
    });
    it('un altro talento non cambia', () => {
        expect(fixKnownFeatDescription('Toughness', '<p>Leungli</strong> surging splash (mental)</p>')).toBe('<p>Leungli</strong> surging splash (mental)</p>');
    });
});

describe('fixKnownFeatRules', () => {
    it('reverses the Operatic Adventurer cases and leaves other rules and feats untouched', () => {
        const rules = [{ key: 'ActiveEffectLike', value: RAW }, { key: 'FlatModifier', value: 3 }];
        const out = fixKnownFeatRules('operatic-adventurer', rules)!;
        expect(out[0]).toEqual({ key: 'ActiveEffectLike', value: FIXED });
        expect(out[1]).toBe(rules[1]);
        expect(fixKnownFeatRules('other-feat', rules)).toBe(rules);
        // idempotent: the corrected formula stays as it is
        const again = fixKnownFeatRules('operatic-adventurer', out)!;
        expect(again).toBe(out);
        expect(fixKnownFeatRules('operatic-adventurer', undefined)).toBeUndefined();
    });

    it.each([[1, 3], [14, 3], [15, 4], [20, 4]])('Operatic Adventurer loaded from the data: level %i gives Performance rank %i (3 = master, 4 = legendary)', (level, rank) => {
        const feat = getFeats().find(f => f.name === 'Operatic Adventurer');
        const rule = feat?.rules?.find(r => r.key === 'ActiveEffectLike' && r.path === 'system.skills.performance.rank');
        expect(typeof rule?.value).toBe('string');
        expect(evaluateFormula(rule!.value as string, { actor: { level } })).toBe(rank);
    });
});
