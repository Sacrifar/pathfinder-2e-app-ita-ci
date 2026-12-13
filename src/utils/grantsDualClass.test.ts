/**
 * Dual Class (Gamemastery Guide p. 192): i talenti che la scelta della seconda classe concede arrivano UNA volta (né zero né due), come per la
 * prima classe: il talento bonus dell'istinto della furia e la Dedica dell'Eldritch Trickster.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { getFuryBonusFeatOptions } from './barbarianFuryFeat';
import { getClassArchetypeDedications } from './classArchetypeDedication';

function dual(second: string, spec: string, extra: Partial<Character>, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: `fighter-${second}`, level: 2,
        classId: getClassIdByName('Fighter')!,
        secondaryClassId: getClassIdByName(second)!, secondaryClassSpecializationId: spec,
        variantRules: { ...c.variantRules, dualClass: on },
        ...extra,
    });
}
const copies = (c: Character, slug: string) => c.feats.filter(f => f.featId === slug || getFeatById(f.featId)?.id === slug).length;

describe('concessioni della seconda classe, una volta sola', () => {
    it('Guerriero + Barbaro (furia): il talento bonus dell\'istinto una volta; spenta nessuna; il ricalcolo ripetuto non lo raddoppia', () => {
        const furyFeat = getFuryBonusFeatOptions()[0].id;
        const c = dual('Barbarian', 'instinct_fury', { barbarianInstinctChoice: { furyFeat } } as Partial<Character>);
        expect(copies(c, furyFeat)).toBe(1);
        expect(copies(recalculateCharacter(c), furyFeat)).toBe(1);
        expect(copies(dual('Barbarian', 'instinct_fury', { barbarianInstinctChoice: { furyFeat } } as Partial<Character>, false), furyFeat)).toBe(0);
    });

    it('Guerriero + Ladro (Eldritch Trickster): la Dedica scelta una volta; spenta nessuna', () => {
        const extra = { eldritchTricksterArchetype: 'wizard' } as Partial<Character>;
        const c = dual('Rogue', 'racket_eldritch_trickster', extra);
        expect(copies(c, 'wizard-dedication')).toBe(1);
        expect(copies(recalculateCharacter(c), 'wizard-dedication')).toBe(1);
        expect(copies(dual('Rogue', 'racket_eldritch_trickster', extra, false), 'wizard-dedication')).toBe(0);
    });
});

describe('Dedica dell\'archetipo di classe della seconda classe: una volta, nello slot di classe della seconda classe al 2', () => {
    function wizardPlus(second: string, spec: string | undefined, extra: Partial<Character>, on = true): Character {
        const c = createEmptyCharacter();
        return recalculateCharacter({
            ...c, id: `wizard-${second}`, level: 2,
            classId: getClassIdByName('Wizard')!,
            secondaryClassId: getClassIdByName(second)!, secondaryClassSpecializationId: spec,
            variantRules: { ...c.variantRules, dualClass: on },
            ...extra,
        });
    }
    const dedicationOf = (featureName: string) => getClassArchetypeDedications().find(e => e.featureName === featureName)!.dedicationId;
    const spellshotWay = getSpecializationsForClass(getClassIdByName('Gunslinger')!).flatMap(t => t.options).find(o => /spellshot/i.test(o.name))!.id;
    const cases: Array<[string, string, string | undefined, Partial<Character>]> = [
        ['Way of the Spellshot', 'Gunslinger', spellshotWay, {}],
        ['Avenger', 'Rogue', 'racket_avenger', {}],
        ['Vindicator', 'Ranger', 'edge_vindication', {}],
        ['Warrior of Legend', 'Fighter', undefined, { fighterWarriorOfLegend: 'slashing' } as Partial<Character>],
    ];
    for (const [feature, second, spec, extra] of cases) {
        it(`Mago + ${second} (${feature})`, () => {
            const dedication = dedicationOf(feature);
            const c = wizardPlus(second, spec, extra);
            const entries = c.feats.filter(f => f.featId === dedication || getFeatById(f.featId)?.id === dedication);
            expect(entries).toHaveLength(1);
            expect(entries[0].slotType).toBe('secondClass');
            expect(copies(recalculateCharacter(c), dedication)).toBe(1);
            expect(copies(wizardPlus(second, spec, extra, false), dedication)).toBe(0);
        });
    }

    it('il talento già scelto nello slot della seconda classe al 2 è sostituito, quello del Mago resta', () => {
        const wizardFeat = getFeats().find(f => f.category === 'class' && f.level === 2 && f.traits.includes('wizard'))!;
        const gunFeat = getFeats().find(f => f.category === 'class' && f.level === 2 && f.traits.includes('gunslinger') && !f.traits.includes('dedication'))!;
        const c = wizardPlus('Gunslinger', spellshotWay, { feats: [
            { featId: wizardFeat.id, level: 2, source: 'class', slotType: 'class' },
            { featId: gunFeat.id, level: 2, source: 'class', slotType: 'secondClass' },
        ] });
        expect(copies(c, wizardFeat.id)).toBe(1);
        expect(copies(c, gunFeat.id)).toBe(0);
        expect(copies(c, dedicationOf('Way of the Spellshot'))).toBe(1);
    });
});
