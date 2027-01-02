import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { getFeatsByLevel } from './printLevels';
import { setFeatPlanChoice } from './featPlanChoices';
import { layoutLevelTable } from './printLayoutPages';
import { buildLevelSections } from '../components/desktop/levelSections';

const feat = (featId: string, level: number, source: CharacterFeat['source'], slotType: CharacterFeat['slotType'] = source as CharacterFeat['slotType']): CharacterFeat =>
    ({ featId, level, source, slotType });

describe('getFeatsByLevel (print sheet: level table)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it.each(['it', 'en'] as const)('prints each Stylish Tricks increase exactly once at its own level (%s)', language => {
        const c = { ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, classSpecializationId: 'braggart',
            swashbucklerStylishTricks: ['Intimidation', 'Acrobatics', 'Intimidation'] };
        const label = language === 'it' ? 'Trucchi Eleganti' : 'Stylish Tricks';
        const style = language === 'it' ? 'Intimidazione' : 'Intimidation';
        const acrobatics = language === 'it' ? 'Acrobazia' : 'Acrobatics';
        for (const level of [20, 6, 2, 20]) {
            const rows = getFeatsByLevel({ ...c, level }, language);
            const printed = rows.flatMap(row => row.features.filter(f => f.startsWith(label + ' (')).map(f => [row.level, f]));
            expect(printed).toEqual([[3, `${label} (${style})`], [7, `${label} (${acrobatics})`], [15, `${label} (${style})`]]);
        }
    });

    it.each(['favored-prey', 'oGu9AtUAx0SpRXy8'])('prints the current prey category even in a future slot (%s)', featId => {
        const c = { ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!, level: 4, feats: [feat(featId, 4, 'class')] };
        expect(getFeatsByLevel(c, 'it')[3].slots[0].name).toBe('Preda Prescelta');
        const picked = setFeatPlanChoice(c, 0, 'favoredPrey', 'fungi-plants', 0);
        const printed = (row: ReturnType<typeof getFeatsByLevel>[number]) => layoutLevelTable([row], 100).rows[0].right[0];
        expect(printed(getFeatsByLevel({ ...picked, level: 3 }, 'it')[3])).toMatchObject({ kind: 'slot', slot: {
            name: 'Preda Prescelta (Funghi e piante)', planned: true,
        } });
        const changed = setFeatPlanChoice(picked, 0, 'favoredPrey', 'dragons', 0);
        expect(printed(getFeatsByLevel(changed, 'en')[3])).toMatchObject({ slot: { name: 'Favored Prey (Dragons)' } });
    });

    it('keeps choices of two free copies distinct, including their planned markers', () => {
        const c = { ...createEmptyCharacter(), level: 1, feats: ['medicine', 'athletics'].map(skill => ({
            ...feat('assurance', 3, 'bonus'), grantedBy: 'test', choices: [skill],
        })) };
        const row = getFeatsByLevel(c, 'en')[2];
        expect(row.freeFeats).toEqual(['Assurance (Medicine)', 'Assurance (Athletics)']);
        expect(row.plannedFreeFeats).toEqual(row.freeFeats);
    });

    it('prints the specialization and feature picks beside their feature', () => {
        const c = createEmptyCharacter();
        const ranger = { ...c, classId: getClassIdByName('Ranger')!, classSpecializationId: 'edge_precision' };
        expect.soft(getFeatsByLevel(ranger, 'en')[0].features).toContain("Hunter's Edge (Precision)");
        const druid: Character = { ...c, classId: getClassIdByName('Druid')!, druidVoiceOfNature: 'plant-empathy' };
        expect.soft(getFeatsByLevel(druid, 'it')[0].features).toContain('Voce della Natura (Empatia Vegetale)');
        const monk: Character = { ...c, classId: getClassIdByName('Monk')!, monkPathToPerfection: ['reflex'] };
        expect.soft(getFeatsByLevel(monk, 'en')[6].features).toContain('Path to Perfection (Reflex)');
    });

    // The slots per level come from the PF2e schedule: ancestry 1/5/9/13/17, class + skill at the even levels, general at
    // 3/7/11/15/19. A slot without a feat is a row with an empty name, left blank on the paper sheet.
    const cleric = (): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 3,
        feats: [feat('reach-spell', 2, 'class'), feat('toughness', 3, 'general')],
    });

    it('Cleric L3: levels 1-3 hold the chosen feats, the unchosen slots are blank rows', () => {
        const rows = getFeatsByLevel(cleric(), 'en');
        expect(rows).toHaveLength(20);
        expect(rows.map(r => r.level)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
        // Level 1: the ancestry slot, nothing chosen yet -> blank
        expect(rows[0].slots).toEqual([{ type: 'ancestry', custom: false, name: '' }]);
        // Level 2: class feat chosen, skill feat blank
        expect(rows[1].slots).toEqual([
            { type: 'class', custom: false, name: 'Reach Spell', featId: 'reach-spell' },
            { type: 'skill', custom: false, name: '' },
        ]);
        // Level 3: general feat
        expect(rows[2].slots).toEqual([{ type: 'general', custom: false, name: 'Toughness', featId: 'toughness' }]);
        // A level above the character's still lists its (blank) slots: the sheet is a plan up to 20
        expect(rows[3].slots.map(s => s.type)).toEqual(['class', 'skill']);
        expect(rows[3].slots.every(s => s.name === '')).toBe(true);
    });

    it('Cleric L3: the feat names come out in Italian when the sheet is Italian', () => {
        const rows = getFeatsByLevel(cleric(), 'it');
        const reachIt = getContentNameIt('feat', 'Reach Spell');
        expect(reachIt).toBeTruthy();
        expect(rows[1].slots[0].name).toBe(reachIt);
    });

    it('a feat stored with its Foundry _id and one stored with its slug both appear, each at its own level', () => {
        // Multitalented is a level-9 ancestry feat (_id C80vQCKQBGRaqcmq), Wizard Dedication a level-2 feat (slug)
        const investigator: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Investigator')!, level: 10,
            variantRules: { ...createEmptyCharacter().variantRules!, freeArchetype: true },
            feats: [
                feat('C80vQCKQBGRaqcmq', 9, 'ancestry'),
                feat('wizard-dedication', 2, 'class', 'archetype'),
            ],
        };
        const rows = getFeatsByLevel(investigator, 'en');
        expect(rows[8].slots.find(s => s.type === 'ancestry')).toMatchObject({ name: 'Multitalented', featId: 'C80vQCKQBGRaqcmq' });
        // the Dedication sits in the archetype slot of level 2, not in the class slot
        expect(rows[1].slots.find(s => s.type === 'archetype')).toMatchObject({ name: 'Wizard Dedication', featId: 'wizard-dedication' });
        expect(rows[1].slots.find(s => s.type === 'class')?.name).toBe('');
    });

    it('a feat added outside the slots is listed at its level, as planned above the current level', () => {
        const added: CharacterFeat = { featId: 'rogue-dedication', level: 2, source: 'class' };
        const c = { ...cleric(), feats: [...cleric().feats, added] };
        const row = getFeatsByLevel(c, 'en')[1];
        expect(row.freeFeats).toEqual(['Rogue Dedication']);
        expect(row.plannedFreeFeats).toBeUndefined();
        expect(getFeatsByLevel({ ...c, level: 1 }, 'en')[1].plannedFreeFeats).toEqual(['Rogue Dedication']);
    });

    // QA n255: the added feat goes in the column of its own type, whatever slotType says after the reload
    it('an added skill, general or ancestry feat is printed in the left column, a class or archetype one in the right', () => {
        const added = ['skill-training', 'fleet', 'rogue-dedication'].map(featId => ({ featId, level: 2, source: 'class' as const }));
        const c = migrateCharacter({ ...cleric(), feats: [...cleric().feats, ...added] });
        const row = getFeatsByLevel(c, 'en')[1];
        expect(row.leftFreeFeats).toEqual(['Skill Training', 'Fleet']);
        const layout = layoutLevelTable([row], 100).rows[0];
        const names = (lines: typeof layout.left) => lines.flatMap(l => l.kind === 'features' ? l.names : []);
        expect(names(layout.left)).toEqual(['Skill Training', 'Fleet']);
        expect(names(layout.right)).toContain('Rogue Dedication');
        expect(names(layout.right)).not.toContain('Skill Training');
    });

    // A reloaded sheet: migrateCharacter writes slotType = source on every entry (QA review #583, A1)
    it('after a reload the added feat is still listed, in the table and in the sidebar', () => {
        const c = migrateCharacter({ ...cleric(), feats: [...cleric().feats, { featId: 'rogue-dedication', level: 2, source: 'class' }] });
        expect(c.feats[2].slotType).toBe('class');
        expect(getFeatsByLevel(c, 'en')[1].freeFeats).toEqual(['Rogue Dedication']);
        expect(addedRows(c)).toEqual(['2:Rogue Dedication']);
    });

    // QA finale 7ac4e79cd, FL6 on paper: a feat of a switched-off variant is marked as the sheet marks it
    it('a feat of a switched-off variant is marked inactive with the sheet\'s reason, on a line of its own', () => {
        const dual = (on: boolean): Character => ({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!, level: 6,
            variantRules: { ...createEmptyCharacter().variantRules!, dualClass: on }, feats: [feat('assurance', 3, 'skill')],
        });
        expect(getFeatsByLevel(dual(true), 'en')[2]).not.toHaveProperty('inactiveFreeFeats');
        const row = getFeatsByLevel(dual(false), 'en')[2];
        expect(row.inactiveFreeFeats).toEqual([{ name: 'Assurance', noteKey: 'feats.inactiveDualClass' }]);
        const lines = layoutLevelTable([row], 100).rows[0];
        expect([...lines.left, ...lines.right].filter(l => l.kind === 'features' && l.names.includes('Assurance')))
            .toEqual([{ kind: 'features', names: ['Assurance'], inactive: 'feats.inactiveDualClass', items: 1 }]);

        const archetype = migrateCharacter({ ...cleric(), feats: [feat('wizard-dedication', 2, 'class', 'archetype')] });
        expect(getFeatsByLevel(archetype, 'en')[1].inactiveFreeFeats).toEqual([{ name: 'Wizard Dedication', noteKey: 'feats.inactiveFreeArchetype' }]);
    });

    it('an archetype feat left without its slot (Free Archetype off) is listed too', () => {
        const c = migrateCharacter({ ...cleric(), feats: [feat('wizard-dedication', 2, 'class', 'archetype')] });
        expect(getFeatsByLevel(c, 'en')[1].freeFeats).toEqual(['Wizard Dedication']);
        expect(addedRows(c)).toEqual(['2:Wizard Dedication']);
    });

    const addedRows = (c: Character) => buildLevelSections({
        character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name,
        choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
        onOpenSelection: () => undefined, openChoiceModal: () => undefined,
    } as unknown as Parameters<typeof buildLevelSections>[0])
        .flatMap(s => s.choices.filter(row => row.id.startsWith('addedFeat-')).map(row => `${s.level}:${row.value}`));

    it('same rows as the level sidebar: every slot feat the sidebar shows is in the table, blank where the sidebar is blank', () => {
        const c = cleric();
        const sections = buildLevelSections({
            character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name,
            choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
            onOpenSelection: () => undefined, openChoiceModal: () => undefined,
        } as unknown as Parameters<typeof buildLevelSections>[0]);
        const rows = getFeatsByLevel(c, 'en');
        for (const section of sections) {
            const sidebar = section.choices.filter(ch => /^(ancestry|class|general|archetype|skill)Feat\d+-\d+$/.test(ch.id)).map(ch => ch.value);
            expect(rows[section.level - 1].slots.map(s => s.name)).toEqual(sidebar);
        }
    });

    it('keeps the sidebar\'s "invalid" signals: wrong-ancestry feat and archetype feat without Dedication are marked, valid ones are not', () => {
        const dwarf = ancestries.find(a => a.name === 'Dwarf')!;
        const goblinFeat = getFeats().find(f => f.name === 'Goblin Scuttle' && f.category === 'ancestry')!;
        const archFeat = getFeats().find(f => f.traits.includes('archetype') && !f.traits.includes('dedication') && f.level <= 4
            && f.prerequisites.some(p => /Dedication/.test(p)))!;
        expect(goblinFeat).toBeDefined();
        expect(archFeat).toBeDefined();
        const c: Character = {
            ...cleric(), ancestryId: dwarf.id, level: 4,
            feats: [feat(goblinFeat.id, 1, 'ancestry'), feat(archFeat.id, 4, 'class'), feat('reach-spell', 2, 'class'), feat('toughness', 3, 'general')],
        };
        const rows = getFeatsByLevel(c, 'en');
        expect(rows[0].slots[0]).toMatchObject({ type: 'ancestry', name: 'Goblin Scuttle', invalid: 'ancestry' });
        expect(rows[3].slots.find(s => s.type === 'class')).toMatchObject({ name: archFeat.name, invalid: 'dedication' });
        // valid feats and blank slots carry no mark
        expect(rows[1].slots.find(s => s.type === 'class')).not.toHaveProperty('invalid');
        expect(rows[2].slots[0]).not.toHaveProperty('invalid');
        expect(rows[1].slots.find(s => s.type === 'skill')).not.toHaveProperty('invalid');
        // the same slots carry the warning flag in the sidebar
        const sections = buildLevelSections({
            character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name,
            choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
            onOpenSelection: () => undefined, openChoiceModal: () => undefined,
        } as unknown as Parameters<typeof buildLevelSections>[0]);
        for (const section of sections) {
            const sidebar = section.choices.filter(ch => /^(ancestry|class|general|archetype|skill)Feat\d+-\d+$/.test(ch.id)).map(ch => !!ch.valueFlags?.includes('warning'));
            expect(rows[section.level - 1].slots.map(s => !!s.invalid)).toEqual(sidebar);
        }
        // and a Dedication in the plan clears the mark
        const dedicationName = archFeat.prerequisites.find(p => /Dedication/.test(p))!.split(/ or /)[0].trim();
        const dedication = getFeats().find(f => f.name === dedicationName)!;
        // (a Dedication picked by hand in an archetype slot only counts with Free Archetype on: with it off the entry is inactive)
        const fixed: Character = { ...c, variantRules: { ...c.variantRules, freeArchetype: true }, feats: [...c.feats!, feat(dedication.id, 2, 'class', 'archetype')] };
        expect(getFeatsByLevel(fixed, 'en')[3].slots.find(s => s.type === 'class')).not.toHaveProperty('invalid');
    });

    it('a feat saved above the character\'s level is marked planned; feats at or below it are not', () => {
        const c: Character = {
            ...cleric(), level: 5,
            feats: [feat('reach-spell', 2, 'class'), feat('toughness', 3, 'general'), feat('fleet', 7, 'general')],
        };
        const rows = getFeatsByLevel(c, 'en');
        // level 7 is above level 5: kept (builder mode) but marked
        expect(rows[6].slots.find(s => s.type === 'general')).toMatchObject({ name: 'Fleet', planned: true });
        // levels 2 and 3 (and the blank slots) are not planned
        expect(rows[1].slots.find(s => s.type === 'class')).not.toHaveProperty('planned');
        expect(rows[2].slots[0]).not.toHaveProperty('planned');
        expect(rows[6].slots.every(s => s.type === 'general' ? true : !s.planned)).toBe(true);
        // going back up to level 7 clears the mark: nothing was deleted
        expect(getFeatsByLevel({ ...c, level: 7 }, 'en')[6].slots.find(s => s.type === 'general')).not.toHaveProperty('planned');
    });

    it('a free feat (bonus/heritage/specialization) saved above the character\'s level is marked planned too', () => {
        const c: Character = {
            ...cleric(), level: 5,
            feats: [
                { ...feat('fleet', 7, 'bonus', 'general'), grantedBy: 'test-source' },
                { ...feat('toughness', 3, 'bonus', 'general'), grantedBy: 'test-source' },
            ],
        };
        const rows = getFeatsByLevel(c, 'en');
        expect(rows[6].freeFeats).toEqual(['Fleet']);
        expect(rows[6].plannedFreeFeats).toEqual(['Fleet']);
        // at or below the character's level: listed, not planned
        expect(rows[2].freeFeats).toEqual(['Toughness']);
        expect(rows[2]).not.toHaveProperty('plannedFreeFeats');
        // back up to level 7: the mark clears
        expect(getFeatsByLevel({ ...c, level: 7 }, 'en')[6]).not.toHaveProperty('plannedFreeFeats');
    });

    it('skill increases and ability boosts: Cleric skill increases at 3, 5, 7...; boosts at 5, 10, 15, 20', () => {
        const c = { ...cleric(), skillIncreases: { 3: 'athletics' } } as Character;
        const rows = getFeatsByLevel(c, 'en');
        expect(rows[2].skillIncrease).toBe('Athletics'); // chosen
        expect(rows[4].skillIncrease).toBe('');          // level 5: the increase exists, not chosen
        expect(rows[1].skillIncrease).toBeUndefined();   // level 2: no skill increase
        expect(rows.filter(r => r.abilityBoost).map(r => r.level)).toEqual([5, 10, 15, 20]);
    });
});
