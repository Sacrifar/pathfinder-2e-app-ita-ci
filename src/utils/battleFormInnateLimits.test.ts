import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getBattleFormsByFamily } from '../data/battleForms';
import { recalculateCharacter } from './characterRecalculator';
import { getBattleFormChoices, getBattleFormFamilyOptions, getBattleFormRankOptions } from './battleFormTab';
import { computeBattleFormView } from './battleFormView';
import { getSpellBySlug } from './spellSlug';

// Il talento che dà la forma come innato dice quale forma: la linguetta Forma offre solo quella (e Skeletal Transformation 3°, 4° e 5°)
const feat = (featId: string, extra: Partial<CharacterFeat> = {}) => ({ featId, level: 13, source: 'ancestry', slotType: 'ancestry', ...extra } as CharacterFeat);
const character = (feats: CharacterFeat[], over: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 18, feats, ...over,
} as Character);
const forms = (c: Character, family: string) => getBattleFormFamilyOptions(c).families.find(f => f.family === family)?.forms.map(f => f.name) ?? [];
const options = (c: Character, family: string, flag: string, rank: number) =>
    getBattleFormChoices(c, getBattleFormsByFamily(family).find(d => d.name === family)!, 'spell', rank)
        .find(x => x.flag === flag)!.options.map(o => o.key);
const ELEMENT = 'spellEffectElementalForm';

// Pathfinder #171: «While in this form, you gain the following cloud dragon-specific abilities»
describe('Shape of the Cloud Dragon: attacchi e soffio del talento', () => {
    const dragonForm = () => getBattleFormsByFamily('Dragon Form')[0];
    const owner = (level: number, over: Partial<Character> = {}) =>
        character([
            feat('dragon-disciple-dedication', { level: 2, slotType: 'class', source: 'class' }), // la richiede il talento
            feat('shape-of-the-cloud-dragon', { level: 14, slotType: 'class', source: 'class' }),
        ], { level, ...over });
    const view = (c: Character, rank: number, source: 'spell' | 'feat' = 'spell', dragon = 'cloud') =>
        computeBattleFormView(c, { formId: dragonForm().id, rank, choices: { dragonForm: dragon }, source })!;
    const strikes = (v: ReturnType<typeof view>) => Object.fromEntries(v.strikes.map(s => [s.slug, [s.damage.totalFormula, s.damage.damageType, s.traits.find(t => t.startsWith('reach')) ?? '']]));

    it('7° rango: fauci 2d10 + 1d12 elettricità, corno 3d8 a 3 m, soffio 6d12', () => {
        const v = view(owner(14), 7);
        expect(strikes(v)).toEqual({
            jaws: ['2d10+6+1d12', 'piercing', ''], claw: ['3d10+6', 'slashing', ''], tail: ['3d10+6', 'bludgeoning', 'reach-10'], horn: ['3d8+6', 'piercing', 'reach-10'],
        });
        expect(v.strikes.find(s => s.slug === 'jaws')!.extras.map(e => [e.formula, e.damageType])).toEqual([['1d12', 'electricity']]);
        expect(v.featBreath).toMatchObject({ feet: 30, formula: '6d12', damageType: 'electricity' });
        expect(v.featBreath!.dc).toBeGreaterThan(10);
    });

    it('9° rango: i numeri del grado (danno +12, portata maggiore) con i dadi del talento; soffio 6d12+4d6', () => {
        const v = view(owner(18), 9);
        expect(strikes(v).horn).toEqual(['3d8+12', 'piercing', 'reach-15']);
        expect(strikes(v).jaws).toEqual(['2d10+12+1d12', 'piercing', 'reach-10']);
        expect(v.featBreath!.formula).toBe('6d12+4d6');
    });

    it('un altro drago, o il personaggio senza il talento: i numeri dell\'incantesimo', () => {
        expect(strikes(view(owner(14), 7, 'spell', 'rime')).horn).toBeUndefined();
        expect(view(owner(14), 7, 'spell', 'rime').featBreath).toBeUndefined();
        const without = view(character([], { level: 14 }), 7);
        expect(strikes(without).jaws[0]).toBe('2d12+6+2d6');
        expect(without.featBreath).toBeUndefined();
    });

    it('Forma di Drago anche da un\'altra fonte: l\'incantesimo resta quello, il talento è una fonte a sé da scegliere', () => {
        const base = owner(14);
        const c = { ...base, spellcasting: { ...base.spellcasting!, knownSpells: [getSpellBySlug('dragon-form')!.id] } } as Character;
        expect(strikes(view(c, 7)).horn).toBeUndefined();
        expect(getBattleFormFamilyOptions(c).families.find(f => f.family === 'Dragon Form')!.sources).toEqual(['spell', 'feat']);
        expect(getBattleFormRankOptions(c, dragonForm(), 'feat')).toEqual([7]);
        expect(getBattleFormChoices(c, dragonForm(), 'feat', 7).find(x => x.flag === 'dragonForm')!.options.map(o => o.key)).toEqual(['cloud']);
        expect(strikes(view(c, 7, 'feat')).horn).toEqual(['3d8+6', 'piercing', 'reach-10']);
    });

    it('Forma di Drago solo innata: nessuna seconda fonte', () => {
        expect(getBattleFormFamilyOptions(owner(14)).families.find(f => f.family === 'Dragon Form')!.sources).toEqual(['spell']);
    });
});

describe('forme da incantesimo innato: solo la variante del talento', () => {
    it.each([['form-of-the-sea', ['water']], ['stone-form', ['earth']], ['storm-form', ['air']]])('%s: un solo elemento', (id, only) => {
        expect(options(character([feat(id)]), 'Elemental Form', ELEMENT, 7)).toEqual(only);
    });

    it('due talenti: i due elementi; l\'incantesimo conosciuto li riapre tutti', () => {
        expect(options(character([feat('stone-form'), feat('storm-form')]), 'Elemental Form', ELEMENT, 7)).toEqual(['air', 'earth']);
        const known = character([feat('stone-form')]);
        known.spellcasting = { ...known.spellcasting!, knownSpells: [getSpellBySlug('elemental-form')!.id] };
        expect(options(known, 'Elemental Form', ELEMENT, 7)).toHaveLength(6);
    });

    it('Form of the Beloved Mother: solo il serpente', () => {
        expect(forms(character([feat('form-of-the-beloved-mother')]), 'Animal Form')).toEqual(['Animal Form (Snake)']);
    });

    it('Form of the Beloved Mother: anche Serpeggiare al 5°, riga a sé con il suo uso e la condizione', () => {
        const rows = character([feat('form-of-the-beloved-mother')]).spellcasting!.innateSpells!;
        const slither = rows.find(r => r.spellId === getSpellBySlug('slither')!.id);
        expect(slither).toMatchObject({ uses: 1, maxUses: 1, heightenedRank: 5, tradition: 'occult', conditionKey: 'spells.innate.condition.withAnimalForm' });
        expect(slither!.usesGroup).toBeUndefined();
        expect(rows.find(r => r.spellId === getSpellBySlug('animal-form')!.id)!.conditionKey).toBe('spells.innate.condition.formSnake');
    });

    it('Skeletal Transformation: ogni animale a 3°, 4° e 5°; con la Beloved Mother il serpente resta anche suo', () => {
        const skeleton = character([feat('skeletal-transformation')]);
        const bear = getBattleFormsByFamily('Animal Form').find(d => d.variant === 'Bear')!;
        expect(forms(skeleton, 'Animal Form')).toHaveLength(getBattleFormsByFamily('Animal Form').length);
        expect(getBattleFormRankOptions(skeleton, bear, 'spell')).toEqual([3, 4, 5]);
        const both = character([feat('skeletal-transformation'), feat('form-of-the-beloved-mother')]);
        expect(getBattleFormRankOptions(both, bear, 'spell')).toEqual([3, 4, 5]);
        expect(forms(both, 'Animal Form')).toHaveLength(getBattleFormsByFamily('Animal Form').length);
    });

    it('Shape of the Cloud Dragon: solo il drago delle nuvole', () => {
        // al 18° l'innato è di 9° rango
        expect(options(character([feat('shape-of-the-cloud-dragon')]), 'Dragon Form', 'dragonForm', 9)).toEqual(['cloud']);
    });

    it('Shape of the Dragon: il drago scelto con Dragon Disciple; senza scelta, tutti', () => {
        const dedication = feat('dragon-disciple-dedication', { choiceMap: { dragonType: 'omen' }, source: 'class', slotType: 'class' });
        expect(options(character([dedication, feat('shape-of-the-dragon')]), 'Dragon Form', 'dragonForm', 9)).toEqual(['omen']);
        expect(options(character([feat('shape-of-the-dragon')]), 'Dragon Form', 'dragonForm', 9).length).toBeGreaterThan(10);
    });

    // il talento salvato col _id Foundry o con lo slug del loader (con l'apostrofo)
    it.each(['l80R1OduACbaeKtR', 'phoenix\'s-flight'])('Phoenix\'s Flight (%s): solo la fenice', id => {
        expect([...new Set(options(character([feat(id)]), 'Monstrosity Form', 'monstrosity-form', 8))]).toEqual(['phoenix']);
        // il kaiju è un'altra forma dell'incantesimo: non offerto
        expect(forms(character([feat(id)]), 'Monstrosity Form')).toEqual(['Monstrosity Form']);
    });

    it('Merge with the Source (Elemental Form senza limiti) apre tutti gli elementi accanto a Stone Form', () => {
        const merge = feat('merge-with-the-source', { choiceMap: { spell: getSpellBySlug('elemental-form')!.id, tradition: 'primal' } });
        expect(options(character([merge, feat('stone-form')]), 'Elemental Form', ELEMENT, 7)).toHaveLength(6);
    });
});
