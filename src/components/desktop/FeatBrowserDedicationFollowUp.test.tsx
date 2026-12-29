import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { recalculateDedicationTracking, reconcileDedicationTracking } from '../../utils/archetypeDedication';
import { applyFeatSelection, clearFeatSlotType } from '../../utils/featSelection';
import { setFeatPlanChoice } from '../../utils/featPlanChoices';
import horatioFixture from '../../utils/__fixtures__/char-investigator-L20.json';
import { FeatBrowser } from './FeatBrowser';
import { FEAT_KINDS } from '../../utils/featKinds';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules (FeatBrowser, DetailModal) already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const renderToStaticMarkup = (element: React.ReactElement) => renderStatic(<LanguageProvider>{element}</LanguageProvider>);

// "Basic Wizard Spellcasting" (and every archetype feat that needs a Dedication) must be on offer in the slot after the
// Dedication, however the Dedication got on the sheet: picked in a slot, or granted by another feat (Multitalented).
const rowOf = (markup: string, name: string) => markup.split(/<div\b[^>]*\sclass="browser-item(?=[ "])/).find(part => part.includes(`>${name}<`)) ?? '';
// The picker splits the feats in tabs (own / Dedications / archetype feats / class archetypes): render every tab and join them
const renderSlot = (character: Character, slotLevel: number, mode: 'class' | 'archetype') => FEAT_KINDS.map(kind => renderToStaticMarkup(
    mode === 'class'
        ? <FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={character} characterLevel={slotLevel}
            filterCategory="class" classId={character.classId} initialKindTab={kind} />
        : <FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={character} characterLevel={slotLevel}
            filterCategory="class" archetypeOnly initialKindTab={kind} />)).join('');
const expectOffered = (character: Character, slotLevel: number, mode: 'class' | 'archetype') => {
    const row = rowOf(renderSlot(character, slotLevel, mode), 'Basic Wizard Spellcasting');
    expect(row).toContain('Basic Wizard Spellcasting');
    expect(row).not.toContain('prereq-unmet');
};

const base = (className: string, level: number): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level } as Character);
const multitalentedChoice = `Compendium.pf2e.feats-srd.Item.${getFeatById('wizard-dedication')!.rawId}`;
const multitalentedGrant = [{ uuid: '{item|flags.system.rulesSelections.multitalented}', type: 'feat' }];
const takeMultitalented = (character: Character, answered = true): Character => applyFeatSelection(character, {
    feat: getFeatById('multitalented')!, source: 'ancestry', slotType: 'ancestry', level: 9,
    ...(answered ? { choices: { multitalented: multitalentedChoice } } : {}),
    grantedItems: multitalentedGrant,
}, 0)!;
const grantedDedication = (character: Character) =>
    character.feats.find(f => f.grantedBy === 'multitalented' && getFeatById(f.featId)?.id === 'wizard-dedication');

describe('Basic Wizard Spellcasting in the slot after a Dedication taken in a slot', () => {
    for (const mode of ['class', 'archetype'] as const) {
        for (const [className, dedicationLevel] of [['Fighter', 8], ['Fighter', 9], ['Rogue', 9], ['Cleric', 9]] as const) {
            it(`${mode} slot at 10: ${className}, Wizard Dedication at ${dedicationLevel}`, () => {
                // Dedizione a mano nello slot archetipo: serve Archetipo Gratuito acceso (spento non conta)
                const fa = base(className, 10);
                const c = applyFeatSelection({ ...fa, variantRules: { ...fa.variantRules, freeArchetype: true } }, {
                    feat: getFeatById('wizard-dedication')!, source: 'class', slotType: 'archetype', level: dedicationLevel,
                }, 0)!;
                expectOffered(c, 10, mode);
            });
        }
    }
});

describe('Dedication granted by Multitalented (Human ancestry feat, level 9)', () => {
    for (const mode of ['class', 'archetype'] as const) {
        it(`${mode} slot at 10 offers Basic Wizard Spellcasting`, () => {
            const c = takeMultitalented(base('Fighter', 10));
            expect(grantedDedication(c)).toBeDefined();
            expect(c.archetypeDedications?.wizard).toEqual({ dedicationLevel: 9, featsCount: 1 });
            expectOffered(c, 10, mode);
        });
    }

    it('also when the Dedication is chosen afterwards through the feat plan choice', () => {
        let c = takeMultitalented(base('Fighter', 10), false);
        expect(grantedDedication(c)).toBeUndefined();
        expect(c.archetypeDedications?.wizard).toBeUndefined();
        const index = c.feats.findIndex(f => getFeatById(f.featId)?.id === 'multitalented');
        c = setFeatPlanChoice(c, index, 'multitalented', multitalentedChoice, 0);
        expect(grantedDedication(c)).toBeDefined();
        expect(c.archetypeDedications?.wizard?.dedicationLevel).toBe(9);
        expectOffered(c, 10, 'class');
    });

    it('a sheet saved before the fix (granted Dedication missing from the tracking) is repaired on load', () => {
        const fixed = takeMultitalented(base('Fighter', 10));
        const stale: Character = { ...fixed, archetypeDedications: { rogue: { dedicationLevel: 2, featsCount: 1 } } };
        const repaired = reconcileDedicationTracking(stale);
        expect(repaired.archetypeDedications?.wizard).toEqual({ dedicationLevel: 9, featsCount: 1 });
        expectOffered(repaired, 10, 'class');
    });

    it('removing Multitalented drops the Dedication it granted from the tracking', () => {
        const c = takeMultitalented(base('Fighter', 10));
        const without: Character = { ...c, feats: c.feats.filter(f => f.grantedBy !== 'multitalented' && getFeatById(f.featId)?.id !== 'multitalented') };
        expect(reconcileDedicationTracking(without).archetypeDedications).toEqual({});
    });
});

describe('reconcileDedicationTracking', () => {
    it('returns the same object when the tracking already matches the feats', () => {
        const c = recalculateDedicationTracking(takeMultitalented(base('Fighter', 10)));
        expect(reconcileDedicationTracking(c)).toBe(c);
    });
});

describe('Bestiary Scholar (needs the Scrollmaster Dedication) in the archetype slot at 10', () => {
    const horatio = () => migrateCharacter(structuredClone(horatioFixture) as Parameters<typeof migrateCharacter>[0]);
    const withoutBestiaryScholar = (c: Character): Character => ({ ...c, feats: c.feats.filter(f => f.featId !== 'bestiary-scholar') });
    const bestiaryRow = (c: Character) => rowOf(renderSlot(c, 10, 'archetype'), 'Bestiary Scholar');

    it('is selectable when the Scrollmaster Dedication is on the sheet (Horatio, level 6 Dedication)', () => {
        const row = bestiaryRow(withoutBestiaryScholar(horatio()));
        expect(row).toContain('Bestiary Scholar');
        expect(row).not.toContain('prereq-unmet');
    });

    it('"Clear" on the archetype slots drops the Dedications from the tracking, so the picker stops offering their feats', () => {
        const c = horatio();
        expect(Object.keys(c.archetypeDedications ?? {})).toContain('scrollmaster');
        const cleared = clearFeatSlotType(c, 'archetype')!;
        expect(cleared.feats.some(f => f.featId === 'scrollmaster-dedication')).toBe(false);
        expect(Object.keys(cleared.archetypeDedications ?? {})).not.toContain('scrollmaster');
        expect(Object.keys(cleared.archetypeDedications ?? {})).not.toContain('pathfinder agent');
        // No half state (tracking says yes, feats say no): the feat is simply not on offer until the Dedication is taken again
        expect(bestiaryRow(withoutBestiaryScholar(cleared))).toBe('');
        expect(clearFeatSlotType(cleared, 'archetype')).toBeNull();
    });

    it('taking the Dedication again brings Bestiary Scholar back, selectable', () => {
        const cleared = clearFeatSlotType(horatio(), 'archetype')!;
        const again = applyFeatSelection(cleared, { feat: getFeatById('scrollmaster-dedication')!, source: 'class', slotType: 'archetype', level: 6 }, 0)!;
        expect(Object.keys(again.archetypeDedications ?? {})).toContain('scrollmaster');
        const row = bestiaryRow(withoutBestiaryScholar(again));
        expect(row).toContain('Bestiary Scholar');
        expect(row).not.toContain('prereq-unmet');
    });

    it('a sheet whose tracking names an archetype whose Dedication is not among the feats (saved after a "Clear") is repaired', () => {
        const stale: Character = { ...horatio(), feats: horatio().feats.filter(f => f.featId !== 'scrollmaster-dedication' && f.featId !== 'bestiary-scholar') };
        expect(Object.keys(stale.archetypeDedications ?? {})).toContain('scrollmaster');
        expect(Object.keys(reconcileDedicationTracking(stale).archetypeDedications ?? {})).not.toContain('scrollmaster');
    });
});
