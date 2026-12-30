import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { clearInitiativeSubstitution, getInitiativeSubstitution } from './initiativeSubstitution';

const feat = (name: string, level = 2): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (feats: CharacterFeat[], level = 4): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);
const withPick = (value?: string, level = 4): Character => {
    const base = build([feat('Chronoskimmer Dedication')], level);
    if (value === undefined) return base;
    const [p] = listFeatDailyPicks(base);
    return recalculateCharacter(setFeatDailyPick(base, p.featId, p.flag, value));
};

describe('Chronoskimmer Dedication: initiative substitution (SubstituteRoll)', () => {
    it('offers the three modes as picks of the moment', () => {
        const [p] = listFeatDailyPicks(withPick());
        expect(p.options.sort()).toEqual(['destabilize-failure', 'destabilize-success', 'stabilize']);
    });

    it('stabilize replaces the d20 with 10, destabilize with 19 (flat check success) or 1 (failure)', () => {
        expect(getInitiativeSubstitution(withPick('stabilize'))).toMatchObject({ base: 10, pick: 'stabilize', featName: 'Chronoskimmer Dedication' });
        expect(getInitiativeSubstitution(withPick('destabilize-success'))).toMatchObject({ base: 19, pick: 'destabilize-success' });
        expect(getInitiativeSubstitution(withPick('destabilize-failure'))).toMatchObject({ base: 1, pick: 'destabilize-failure' });
    });

    it('no pick, no substitution (the initiative is rolled normally)', () => {
        expect(getInitiativeSubstitution(withPick())).toBeUndefined();
    });

    it('without the feat there is no option', () => {
        expect(getInitiativeSubstitution(build([]))).toBeUndefined();
    });

    it('a pick stored on a feat above the character level is not read (builder-mode: kept, not applied)', () => {
        const ch = withPick('stabilize');
        const lowered = { ...ch, level: 1 } as Character;
        expect(getInitiativeSubstitution(lowered)).toBeUndefined();
        expect(getInitiativeSubstitution({ ...lowered, level: 4 } as Character)).toMatchObject({ base: 10 });
    });

    it('the choice belongs to one initiative roll: after it is recorded the pick is empty and the next roll is the normal d20', () => {
        for (const mode of ['stabilize', 'destabilize-success', 'destabilize-failure']) {
            const ch = withPick(mode);
            expect(getInitiativeSubstitution(ch)).toBeDefined();
            const after = clearInitiativeSubstitution(ch);
            expect(listFeatDailyPicks(after)[0].value).toBeUndefined();
            expect(getInitiativeSubstitution(after)).toBeUndefined();
            // the player can choose again at the next initiative roll
            const [p] = listFeatDailyPicks(after);
            expect(getInitiativeSubstitution(setFeatDailyPick(after, p.featId, p.flag, 'stabilize'))).toMatchObject({ base: 10 });
        }
    });

    it('clearing with no pick changes nothing', () => {
        const ch = withPick();
        expect(clearInitiativeSubstitution(ch)).toBe(ch);
    });
});
