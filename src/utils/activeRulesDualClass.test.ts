/**
 * Dual Class (Gamemastery Guide p. 192): «add everything from each class [...] class features». Oracolo dei privilegi di classe raggiunti e delle
 * loro regole: con la variante le due classi insieme sono l'unione di ciascuna da sola (la prima vince sui privilegi in comune); spenta, solo la
 * prima; dentro la vista della seconda classe, solo la seconda.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { secondaryClassModalView } from './secondaryClassView';
import { getClassFeatureRules, getReachedClassFeatures, buildSheetFacts, hasClassSlug } from './activeRules';
import { getWeapons } from '../data/pf2e-loader';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { hasToughToKill } from './guardianToughToKill';
import { computeGeneralFeatStats } from './generalFeatEffects';

function build(first: string, second: string | undefined, level: number, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `${first}-${second ?? 'solo'}`, level,
        classId: getClassIdByName(first)!,
        secondaryClassId: second ? getClassIdByName(second)! : undefined,
        abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
        variantRules: { ...c.variantRules, dualClass: on && !!second },
    }));
}

const featureIds = (c: Character): string[] => getReachedClassFeatures(c).map(s => s.id);
const ruleKeys = (c: Character): string[] => getClassFeatureRules(c).map(r => `${r.source.id}|${r.fromAura ?? ''}|${JSON.stringify(r.rule)}`);

/** Unione nell'ordine della prima classe: i privilegi della seconda già presenti nella prima non si ripetono */
function unionBySource(a: string[], b: string[]): string[] {
    const sourceOf = (k: string) => k.split('|')[0];
    const firstSources = new Set(a.map(sourceOf));
    return [...a, ...b.filter(k => !firstSources.has(sourceOf(k)))];
}

const PAIRS: Array<[string, string]> = [
    ['Fighter', 'Rogue'],
    ['Barbarian', 'Swashbuckler'],
    ['Monk', 'Champion'],
    ['Wizard', 'Sorcerer'],
    ['Guardian', 'Commander'],
];

describe('privilegi di classe con la Classe Doppia: unione delle due classi', () => {
    for (const [a, b] of PAIRS) {
        for (const [first, second] of [[a, b], [b, a]]) {
            it(`${first} + ${second} al livello 11: privilegi e regole = ${first} ∪ ${second}`, () => {
                const dual = build(first, second, 11);
                const soloFirst = build(first, undefined, 11);
                const soloSecond = build(second, undefined, 11);
                const expected = unionBySource(featureIds(soloFirst), featureIds(soloSecond));
                expect(featureIds(dual)).toEqual(expected);
                expect(new Set(featureIds(dual)).size).toBe(featureIds(dual).length);
                expect(ruleKeys(dual)).toEqual(unionBySource(ruleKeys(soloFirst), ruleKeys(soloSecond)));
            });

            it(`${first} + ${second}: variante spenta = solo ${first}; nella vista della seconda classe = solo ${second}`, () => {
                expect(featureIds(build(first, second, 11, false))).toEqual(featureIds(build(first, undefined, 11)));
                const view = secondaryClassModalView(build(first, second, 11))!;
                expect(featureIds(view)).toEqual(featureIds(build(second, undefined, 11)));
            });
        }
    }

    it('Guerriero + Spadaccino al 5 con panache: il danno di Precise Strike (+3) arriva sul Colpo con lo stocco, come per lo Spadaccino da solo', () => {
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        const panache = (c: Character) => recalculateCharacter(setSituationToggle(c, 'self:effect:panache', true));
        const dual = build('Fighter', 'Swashbuckler', 5);
        expect(getClassFeatureStrikeDamage(panache(dual), rapier).flat.map(f => f.value)).toEqual([3]);
        expect(getClassFeatureStrikeDamage(panache(dual), rapier).optional.map(o => o.dice)).toEqual(['3d6']);
        // Precise Strike non chiede il panache (AoN, Classes 63): vale anche senza
        expect(getClassFeatureStrikeDamage(dual, rapier).flat.map(f => f.value)).toEqual([3]);
        // la vista non scrive: dopo il ricalcolo il personaggio resta Guerriero con lo Spadaccino come seconda classe
        expect(panache(dual).classId).toBe(getClassIdByName('Fighter'));
        expect(panache(dual).secondaryClassId).toBe(getClassIdByName('Swashbuckler'));
        expect(panache(dual).classKeyAbility).toBe(dual.classKeyAbility);
    });

    it('Mago + Guardiano: Tough to Kill della seconda classe (morente fino a 5); spenta no', () => {
        expect(hasToughToKill(build('Wizard', 'Guardian', 3))).toBe(true);
        expect(computeGeneralFeatStats(build('Wizard', 'Guardian', 3)).dyingMax).toBe(5);
        expect(hasToughToKill(build('Wizard', 'Guardian', 3, false))).toBe(false);
    });

    it('i fatti della scheda vedono tutte e due le classi (atomo class:), spenta solo la prima', () => {
        const facts = buildSheetFacts(build('Fighter', 'Swashbuckler', 5));
        expect(hasClassSlug(facts, 'fighter')).toBe(true);
        expect(hasClassSlug(facts, 'swashbuckler')).toBe(true);
        const off = buildSheetFacts(build('Fighter', 'Swashbuckler', 5, false));
        expect(hasClassSlug(off, 'swashbuckler')).toBe(false);
    });
});
