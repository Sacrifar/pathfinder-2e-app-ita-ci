import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, backgrounds, classes } from '../data';
import { en } from '../i18n/en';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getFeatById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { applyFeatSelection, findOpenSlotFeatIndex } from './featSelection';

// Planner of the levels above the character's: choices made there are saved (builder invariant of AGENTS.md) and their effects
// appear only when the character reaches the slot's level. Same path as CharacterSheetPage (applyFeatSelection / levelUp boosts / skillIncreases).

const fighter = (level: number, patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id, ...patch,
});
// Every derived field of the sheet (stats, skills, proficiencies, actions, effects...): only the saved choices themselves
// (and archetypeDedications, the bookkeeping of the saved feats) are left out.
const snapshot = (c: Character) => {
    const { feats: _feats, skillIncreases: _skillIncreases, abilityBoosts: _abilityBoosts, archetypeDedications: _dedications, ...derived } = c;
    return JSON.parse(JSON.stringify(derived)) as Record<string, unknown>;
};

const labels = { t: (key: string) => en[key] || key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const planFor = (ch: Character, onOpenSelection: (type: string, level?: number, slotIndex?: number) => void) => buildLevelSections({
    character: ch, ...labels, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
    selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: classes.find(c => c.id === ch.classId),
    onOpenSelection, openChoiceModal: () => {},
});

describe('planner rows of future levels open the pickers with the slot level', () => {
    it('feat, boost and skill increase rows above the character level call onOpenSelection with their own level', () => {
        const calls: Array<[string, number | undefined, number | undefined]> = [];
        const sections = planFor(fighter(5), (type, level, slotIndex) => calls.push([type, level, slotIndex]));
        const rowsOf = (level: number) => sections.find(s => s.level === level)!.choices;
        const click = (level: number, type: string) => rowsOf(level).find(c => c.type === type && !c.readOnly)!.onClick();
        click(11, 'generalFeat');
        click(10, 'boost');
        click(15, 'skill');
        click(12, 'classFeat');
        expect(calls).toEqual([['generalFeat', 11, 0], ['boost10', 10, undefined], ['skillIncrease', 15, undefined], ['classFeat', 12, 0]]);
    });
});

describe('choices made on a slot above the character level (planner)', () => {
    it('a general feat in a level-11 slot is saved at level 11 but its effect (Toughness HP) waits for level 11', () => {
        const toughness = getFeatById('toughness')!;
        const base5 = fighter(5);
        const picked = recalculateCharacter(applyFeatSelection(base5, { feat: toughness, source: 'general', slotType: 'general', level: 11 }, 0)!);
        expect(picked.level).toBe(5);
        expect(picked.feats.filter(f => f.level === 11 && f.slotType === 'general').map(f => f.featId)).toEqual([toughness.rawId || toughness.id]);
        expect(snapshot(picked)).toEqual(snapshot(base5));
        // reaching the slot level makes the feat count (+1 HP per level)
        const at11 = recalculateCharacter({ ...picked, level: 11 });
        expect(at11.feats).toEqual(picked.feats);
        expect(at11.hitPoints.max).toBeGreaterThan(fighter(11).hitPoints.max);
        // going back down keeps the choice and drops the effect again
        const back = recalculateCharacter({ ...at11, level: 5 });
        expect(back.feats).toEqual(picked.feats);
        expect(snapshot(back)).toEqual(snapshot(base5));
    });

    it('the open slot lookup uses the slot level, not the character level', () => {
        const toughness = getFeatById('toughness')!;
        const picked = applyFeatSelection(fighter(5), { feat: toughness, source: 'general', slotType: 'general', level: 11 }, 0)!;
        expect(findOpenSlotFeatIndex(picked, 'general', 11, 0)).toBe(picked.feats.findIndex(f => f.level === 11 && f.slotType === 'general'));
        expect(findOpenSlotFeatIndex(picked, 'general', 5, 0)).toBeUndefined();
    });

    it('an ability boost chosen for level 10 is saved but does not change the scores at level 5; it does at level 10', () => {
        const base5 = fighter(5);
        const picked = recalculateCharacter({ ...base5, abilityBoosts: { ...base5.abilityBoosts, levelUp: { ...base5.abilityBoosts.levelUp, 10: ['str', 'dex', 'con', 'wis'] } } });
        expect(picked.abilityBoosts.levelUp[10]).toEqual(['str', 'dex', 'con', 'wis']);
        expect(snapshot(picked)).toEqual(snapshot(base5));
        const at10 = recalculateCharacter({ ...picked, level: 10 });
        expect(at10.abilityScores).not.toEqual(fighter(10).abilityScores);
        expect(at10.hitPoints.max).toBeGreaterThanOrEqual(fighter(10).hitPoints.max);
    });

    it('a skill increase chosen for level 15 is saved but the proficiency changes only from level 15', () => {
        const base5 = fighter(5);
        const picked = recalculateCharacter({ ...base5, skillIncreases: { ...base5.skillIncreases, 15: 'Stealth' } });
        expect(picked.skillIncreases[15]).toBe('Stealth');
        expect(snapshot(picked)).toEqual(snapshot(base5));
        const at15 = recalculateCharacter({ ...picked, level: 15 });
        expect(at15.skills.find(s => s.name === 'Stealth')?.proficiency).not.toBe(fighter(15).skills.find(s => s.name === 'Stealth')?.proficiency);
    });
});
