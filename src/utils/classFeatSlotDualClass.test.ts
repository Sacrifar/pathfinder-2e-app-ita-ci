/**
 * Dual Class (Gamemastery Guide p. 192): i lettori dei talenti di una classe leggono lo slot di quella classe. Con la classe come seconda i suoi
 * talenti stanno nello slot 'secondClass' anche nella vista del suo modale (la vista scambia le classi, non gli slot dei talenti), e i
 * requisiti che la seconda classe concede (talenti della sua specializzazione) valgono come quelli della prima.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { secondaryClassModalView } from './secondaryClassView';
import { classFeatSlotOf } from './classFeatureOf';
import { getChampionFeats } from './championSimpleFeats';
import { getWizardFeatCount, getWizardFeats } from './wizardSimpleFeats';
import { checkPrerequisites } from './prereqValidator';

const classFeat = (trait: string, slotType: 'class' | 'secondClass'): CharacterFeat => {
    const f = getFeats().find(x => x.category === 'class' && x.level === 1 && x.traits.includes(trait) && !x.traits.includes('dedication'))!;
    return { featId: f.id, level: 1, source: 'class', slotType };
};

function dual(first: string, second: string, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    return {
        ...c, id: `${first}-${second}`, level: 2,
        classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: on },
        ...extra,
    };
}

describe('classFeatSlotOf', () => {
    it('prima classe, seconda classe, vista del modale della seconda, variante spenta', () => {
        const c = dual('Wizard', 'Champion');
        expect(classFeatSlotOf(c, 'Wizard')).toBe('class');
        expect(classFeatSlotOf(c, 'Champion')).toBe('secondClass');
        const view = secondaryClassModalView(c)!;
        expect(classFeatSlotOf(view, 'Champion')).toBe('secondClass');
        expect(classFeatSlotOf(view, 'Wizard')).toBe('class');
        expect(classFeatSlotOf(dual('Wizard', 'Champion', {}, false), 'Champion')).toBeUndefined();
        expect(classFeatSlotOf(c, 'Fighter')).toBeUndefined();
    });
});

describe('talenti di classe nel modale della seconda classe', () => {
    const wizardFeat = classFeat('wizard', 'class');
    const championFeat = classFeat('champion', 'secondClass');

    it('Mago + Campione: il modale del Campione (vista) elenca il talento del Campione, non quello del Mago', () => {
        const c = dual('Wizard', 'Champion', { feats: [wizardFeat, championFeat] });
        expect(getChampionFeats(secondaryClassModalView(c)!)).toEqual([championFeat.featId]);
        expect(getChampionFeats(c)).toEqual([championFeat.featId]);
    });

    it('Campione + Mago: il modale del Mago (vista) conta il talento del Mago; il Campione come prima classe resta com\'era', () => {
        const c = dual('Champion', 'Wizard', { feats: [classFeat('champion', 'class'), classFeat('wizard', 'secondClass')] });
        expect(getWizardFeats(secondaryClassModalView(c)!)).toEqual([classFeat('wizard', 'secondClass').featId]);
        expect(getWizardFeatCount(secondaryClassModalView(c)!)).toBe(1);
        expect(getChampionFeats(c)).toEqual([classFeat('champion', 'class').featId]);
    });
});

// Già vero prima di questa PR: il requisito passa dalle regole GrantItem sui fatti della scheda, che leggono tutte e due le classi (regressione)
describe('requisito concesso dalla seconda classe', () => {
    it('Mago + Inventore: Shield Block, concesso da ogni innovazione, soddisfa il requisito; spenta no', () => {
        const innovation = getSpecializationsForClass(getClassIdByName('Inventor')!).flatMap(t => t.options)
            .find(o => /weapon innovation/i.test(o.name))!.id;
        const needsShieldBlock = { level: 1, prerequisites: ['Shield Block'] };
        const c = dual('Wizard', 'Inventor', { secondaryClassSpecializationId: innovation });
        expect(checkPrerequisites(needsShieldBlock as never, c).met).toBe(true);
        expect(checkPrerequisites(needsShieldBlock as never, dual('Wizard', 'Inventor', { secondaryClassSpecializationId: innovation }, false)).met).toBe(false);
    });
});
