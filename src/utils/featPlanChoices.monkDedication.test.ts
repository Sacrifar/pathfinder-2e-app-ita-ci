import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: e => e.name };

/** Fighter at level 15 whose skill increases (odd levels from 3) train exactly `trained`. */
function withDedication(name: string, trained: string[]): Character {
    const feat = getFeats().find(f => f.name === name)!;
    const skillIncreases: Character['skillIncreases'] = {};
    trained.forEach((s, i) => { skillIncreases[3 + 2 * i] = s; });
    return { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 15, skillIncreases,
        feats: [{ featId: feat.rawId || feat.id, level: 15, source: 'class' as const, slotType: 'archetype' }] } as Character;
}
const ids = (c: Character) => getFeatPlanChoices(c, labels).map(s => s.id.replace('feat-0-', ''));

// "Trained in your choice of X or Y; if already trained in all of them, a skill of your choice" (fixed list in its own ChoiceSet)
const CHOICE_SET_SCHEMA: Array<[string, string[]]> = [
    ['Monk Dedication', ['Acrobatics', 'Athletics']],
    ['Fighter Dedication', ['Acrobatics', 'Athletics']],
    ['Battle Harbinger Dedication', ['Acrobatics', 'Athletics']],
    ['Thaumaturge Dedication', ['Arcana', 'Nature', 'Occultism', 'Religion']],
];

describe.each(CHOICE_SET_SCHEMA)('%s skill choice', (name, options) => {
    it('already trained in every option: no fixed pick, only the free skill', () => {
        const out = ids(withDedication(name, options));
        expect(out).not.toContain('skill');
        expect(out.some(i => i.startsWith('grantPick_'))).toBe(true);
    });
    it('one option still untrained: the fixed pick stays, no free skill', () => {
        const out = ids(withDedication(name, options.slice(0, 1)));
        expect(out).toContain('skill');
        expect(out.some(i => i.startsWith('grantPick_'))).toBe(false);
    });
});

// "Trained in X (or X plus Y); if already trained, a skill of your choice" (no ChoiceSet): free skill only when already trained
describe.each([['Rogue Dedication', ['Stealth', 'Thievery']], ['Barbarian Dedication', ['Athletics']]] as Array<[string, string[]]>)(
    '%s fallback', (name, skillsToTrain) => {
        it('offers the free skill once already trained, not before', () => {
            const isFree = (i: string) => /^(conditionalSkill|grantPick)/.test(i);
            expect(ids(withDedication(name, skillsToTrain)).some(isFree)).toBe(true);
            expect(ids(withDedication(name, [])).some(isFree)).toBe(false);
        });
    });
