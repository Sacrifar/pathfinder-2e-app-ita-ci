import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getLanguageChoices } from './recalcMovementSenses';
import { tallyLanguages } from './languagePicker';

const fighter = classes.find(c => c.name === 'Fighter')!;
const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
/** Recalculated character with the Intelligence score forced afterwards (ancestry boosts would otherwise move it) */
const build = (name: string, int: number, extra: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    const c = recalculateCharacter({ ...base, classId: fighter.id, level: 1, ancestryId: ancestry(name), ...extra } as Character);
    return { ...c, abilityScores: { ...c.abilityScores, int } };
};
const tally = (c: Character) => {
    const choices = getLanguageChoices(c);
    return tallyLanguages({ fixed: choices.fixedLanguages, chosen: choices.chosenLanguages, totalSlots: choices.totalSlots });
};

describe('language counter "known / capacity" (Common is known for free, never a chosen slot)', () => {
    it('Human Int +0: Common known, one ancestry slot to fill', () => {
        const c = build('Human', 10);
        expect(c.languages).toEqual(['Common']);
        expect(tally(c)).toEqual({ known: 1, capacity: 2, automatic: 1, picked: 0, slots: 1 });
    });

    it('Human Int +0 with its bonus language chosen: 2/2, Common counted once', () => {
        const c = build('Human', 10, { chosenLanguages: ['Draconic'] });
        expect(tally(c)).toEqual({ known: 2, capacity: 2, automatic: 1, picked: 1, slots: 1 });
    });

    it('choosing Common again adds nothing (no double count)', () => {
        const c = build('Human', 10, { chosenLanguages: ['Common'] });
        expect(tally(c)).toEqual({ known: 1, capacity: 2, automatic: 1, picked: 0, slots: 1 });
    });

    it('Elf Int +2: Common and Elven automatic, the two Int slots to fill', () => {
        const c = build('Elf', 14);
        expect(c.languages).toEqual(['Common', 'Elven']);
        expect(tally(c)).toEqual({ known: 2, capacity: 4, automatic: 2, picked: 0, slots: 2 });
        expect(tally(build('Elf', 14, { chosenLanguages: ['Draconic'] }))).toEqual({ known: 3, capacity: 4, automatic: 2, picked: 1, slots: 2 });
    });

    it('negative Intelligence removes no language and adds no slot', () => {
        expect(tally(build('Elf', 8))).toEqual({ known: 2, capacity: 2, automatic: 2, picked: 0, slots: 0 });
        // Human keeps its ancestry slot even with Int -1
        expect(tally(build('Human', 8))).toEqual({ known: 1, capacity: 2, automatic: 1, picked: 0, slots: 1 });
    });

    it('Multilingual adds two slots to the capacity', () => {
        const before = tally(build('Human', 10));
        const after = tally(build('Human', 10, { feats: [feat('Multilingual', 2)], level: 2 }));
        expect(after.capacity).toBe(before.capacity + 2);
        expect(after.automatic).toBe(before.automatic);
    });

    it('chosen languages beyond the slots (Int dropped) are not counted as known', () => {
        expect(tallyLanguages({ fixed: ['Common'], chosen: ['Draconic', 'Elven', 'Dwarven'], totalSlots: 2 }))
            .toEqual({ known: 3, capacity: 3, automatic: 1, picked: 2, slots: 2 });
    });

    it('ignores empty entries and negative slot totals', () => {
        expect(tallyLanguages({ fixed: ['Common', ''], chosen: ['', 'draconic'], totalSlots: -1 }))
            .toEqual({ known: 1, capacity: 1, automatic: 1, picked: 0, slots: 0 });
    });
});
