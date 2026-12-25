/**
 * Snarecrafter Dedication (Player Core 2): «If you are a ranger, you can use Survival instead of Crafting for all prerequisites and
 * functions of feats from this archetype» e «When you set a snare, the DC of any saving throw it requires uses the higher of your class
 * DC or the snare's DC». Vale col Ranger come prima o seconda classe; con la variante spenta la seconda classe non c'è.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { classes } from '../data';
import { checkPrerequisites } from './prereqValidator';
import { calculateClassDC, normalizeKeyAbilityOptions } from './classProficiency';
import { classViews } from './classFeatureOf';
import { getSnarecrafterClassDC } from './craftingSlots';
import { recalculateCharacter } from './characterRecalculator';

const feat = (slug: string) => getFeats().find(f => f.id === slug)!;

function sheet(first: string, second: string | undefined, on = true, survival: 'trained' | 'master' = 'trained'): Character {
    const c = createEmptyCharacter();
    return {
        ...c, id: `${first}-${second}-${on}-${survival}`, level: 12,
        classId: getClassIdByName(first)!,
        secondaryClassId: second ? getClassIdByName(second)! : undefined,
        variantRules: { ...c.variantRules, dualClass: on },
        // an empty sheet has no skill rows (the recalculation adds them): the two this test is about
        skills: [{ name: 'Crafting', ability: 'int', proficiency: 'untrained' }, { name: 'Survival', ability: 'wis', proficiency: survival }],
        feats: [],
    };
}

describe('Snarecrafter: Sopravvivenza al posto di Artigianato nei prerequisiti del Ranger', () => {
    it('la Dedica chiede solo «trained in Crafting» (Snare Crafting lo dà lei stessa)', () => {
        expect(feat('snarecrafter-dedication').prerequisites).toEqual(['trained in Crafting']);
    });

    it.each([['Ranger', undefined], ['Ranger', 'Fighter'], ['Fighter', 'Ranger']])('%s / %s: la Dedica è disponibile con Sopravvivenza', (first, second) => {
        expect(checkPrerequisites(feat('snarecrafter-dedication'), sheet(first, second)).reasons).toEqual([]);
    });

    it('senza Ranger, o col Ranger seconda classe e la variante spenta, serve Artigianato', () => {
        expect(checkPrerequisites(feat('snarecrafter-dedication'), sheet('Fighter', undefined)).met).toBe(false);
        expect(checkPrerequisites(feat('snarecrafter-dedication'), sheet('Fighter', 'Ranger', false)).met).toBe(false);
    });

    it('Lightning Snares («master in Crafting») con Sopravvivenza da maestro; solo esperto o meno no', () => {
        const lightning = feat('lightning-snares');
        const withDedication = (c: Character): Character => ({ ...c, feats: [{ featId: 'snarecrafter-dedication', level: 2, source: 'class' }] });
        expect(checkPrerequisites(lightning, withDedication(sheet('Fighter', 'Ranger', true, 'master'))).met).toBe(true);
        expect(checkPrerequisites(lightning, withDedication(sheet('Fighter', 'Ranger'))).met).toBe(false);
    });

    it('fuori dall\'archetipo Artigianato resta Artigianato', () => {
        const other = getFeats().find(f => f.prerequisites?.length === 1 && f.prerequisites[0] === 'trained in Crafting' && f.id !== 'snarecrafter-dedication')!;
        expect(checkPrerequisites(other, sheet('Fighter', 'Ranger')).met).toBe(false);
    });
});

describe('Snarecrafter: CD delle trappole = la CD di classe', () => {
    const dedicated = (first: string, second: string | undefined, on = true): Character => recalculateCharacter({
        ...sheet(first, second, on), feats: [{ featId: 'snarecrafter-dedication', level: 2, source: 'class' }],
    });
    const best = (c: Character) => Math.max(...classViews(c).map(view =>
        calculateClassDC(view, normalizeKeyAbilityOptions(classes.find(k => k.id === view.classId)?.keyAbility))!.value));

    it.each([['Ranger', undefined], ['Fighter', 'Ranger'], ['Ranger', 'Fighter']])('%s / %s: la più alta delle CD di classe', (first, second) => {
        const c = dedicated(first, second);
        expect(getSnarecrafterClassDC(c)).toBe(best(c));
    });

    it('con la variante spenta conta solo la prima classe; senza la Dedica niente', () => {
        const off = dedicated('Fighter', 'Ranger', false);
        expect(getSnarecrafterClassDC(off)).toBe(calculateClassDC(off, ['str', 'dex'])!.value);
        expect(getSnarecrafterClassDC(sheet('Fighter', 'Ranger'))).toBeUndefined();
    });
});
