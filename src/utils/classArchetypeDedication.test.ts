import { describe, it, expect, beforeAll } from 'vitest';
import { createEmptyCharacter } from '../types';
import { readFileSync } from 'node:fs';
import type { Character } from '../types';
import { migrateCharacter } from '../types/character';
import { buildLevelSections, isChoicePending } from '../components/desktop/levelSections';
import { classes } from '../data';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { hasWitchsCharge } from './witchSimpleFeats';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { removeFeat } from './featActions';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getEffectiveFeats, inactiveFeatNoteKey, isInactiveArchetypeFeat } from './featSlotUsage';
import { removeExtraFeatSlot } from './customSlotRemoval';
import { localizedName, makePrintTranslator } from './printSheet';
import {
    ensureClassArchetypeDedication, getClassArchetypeDedications, getCharacterClassArchetype, isClassArchetypeDedicationGrant,
} from './classArchetypeDedication';
import { checkPrerequisites } from './prereqValidator';
import { getSlotFeats } from './featOffers';
import {
    getArchetypeNameFromDedication, isArchetypeDedication, isFeatOfArchetype, localizeArchetypeName,
    findIrregularDedications, getOpenDedicationConstraints, canSelectFeatWithDedicationConstraint, recalculateDedicationTracking,
} from './archetypeDedication';
import { ARCHETYPE_ADDITIONAL_FEATS } from '../data/archetypeAdditionalFeats';
import { characterHasAnySpells } from './spellcastingInitializer';
import { setFeatPlanChoice } from './featPlanChoices';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';

const NOT_SELECTABLE = ['Elemental Magic', 'Flexible Spell Preparation', 'Runelord', 'Wellspring Magic'];

it('War of Immortals p. 67, Additional Fighter Feats: anche un Guerriero senza Dedizione può sceglierli', () => {
    const character = build('Warrior of Legend', 16, { fighterWarriorOfLegend: undefined });
    expect(getCharacterClassArchetype(character)).toBeFalsy();
    for (const name of ['Spear Dancer', "Needle in the Gods' Eyes"]) {
        const f = getFeats().find(x => x.name === name)!;
        const offered = (level: number) => getSlotFeats([f], { character, level, category: 'class', classId: character.classId });
        expect(offered(f.level - 1)).toEqual([]);
        expect(offered(f.level)).toEqual([f]);
    }
});

it('offre i talenti di ogni Dedizione automatica ai livelli del posto senza aprire vincoli', () => {
    for (const e of getClassArchetypeDedications().filter(d => d.selectable)) {
        const c = build(e.featureName, 20);
        const name = getArchetypeNameFromDedication(e.dedicationName);
        const skills = getFeats().filter(f => f.category === 'skill' && f.traits.includes('archetype')
            && isFeatOfArchetype(f, name, 0, false));
        const native = getFeats().filter(f => f.category === 'class' && f.traits.includes('archetype')
            && !isArchetypeDedication(f) && isFeatOfArchetype(f, name, 0, false));
        const extra = (ARCHETYPE_ADDITIONAL_FEATS[name] ?? []).flatMap(o => {
            const f = getFeats().find(f => f.name === o.featName);
            return f && !native.includes(f) ? [{ f, level: o.level }] : [];
        });
        expect(c.archetypeDedications?.[name]).toBeUndefined();
        for (let level = 1; level <= 20; level++) {
            const skillOffers = getSlotFeats(skills, { character: c, level, category: 'skill' });
            for (const f of skills) expect(skillOffers.some(o => o.id === f.id), f.id)
                .toBe(level >= Math.max(f.level, e.grantedAtLevel));
            for (const archetypeOnly of [true, false]) {
                const offered = getSlotFeats([...native, ...extra.map(o => o.f)], {
                    character: c, level, category: 'class', archetypeOnly, classId: archetypeOnly ? undefined : e.classId,
                }).map(f => f.id);
                for (const f of native) expect(offered.includes(f.id), e.featureName + ' ' + f.id + ' ' + level)
                    .toBe(level >= Math.max(f.level, e.grantedAtLevel));
                if (archetypeOnly) for (const o of extra) expect(offered.includes(o.f.id), e.featureName + ' ' + o.f.id + ' ' + level)
                    .toBe(level >= Math.max(o.level, e.grantedAtLevel));
            }
        }
        expect(getOpenDedicationConstraints(c)).toEqual([]);
    }
});
const ALL = ['Avenger', 'Battle Creed', 'Bloodrager', 'Light Mortar Innovation', 'Palatine Detective', 'Seneschal', 'Vindicator', 'Warrior of Legend', 'Way of the Spellshot', ...NOT_SELECTABLE].sort();

/** Fields that make the character have each selectable class archetype. */
function archetypeFields(featureName: string): Partial<Character> {
    switch (featureName) {
        case 'Avenger': return { classSpecializationId: 'racket_avenger', deityId: 'deity-sarenrae' };
        case 'Battle Creed': return { classSpecializationId: 'doctrine_battle_creed' };
        case 'Bloodrager': return { classSpecializationId: 'instinct_bloodrager' };
        case 'Seneschal': return { classSpecializationId: 'seneschal' };
        case 'Palatine Detective': return { classSpecializationId: 'method_esoterica' };
        case 'Vindicator': return { classSpecializationId: 'edge_vindication' };
        case 'Way of the Spellshot': return { classSpecializationId: 'way_spellshot' };
        case 'Light Mortar Innovation': return { classSpecializationId: getClassArchetypeDedications().find(e => e.featureName === featureName)!.featureId };
        case 'Warrior of Legend': return { fighterWarriorOfLegend: 'slashing' } as Partial<Character>;
        default: throw new Error(featureName);
    }
}
const OTHER_SPEC: Record<string, Partial<Character>> = {
    'Avenger': { classSpecializationId: 'racket_thief' }, 'Battle Creed': { classSpecializationId: 'doctrine_warpriest' },
    'Bloodrager': { classSpecializationId: 'instinct_animal' }, 'Palatine Detective': { classSpecializationId: 'method_forensic' },
    'Seneschal': { classSpecializationId: 'the-resentment' }, 'Vindicator': { classSpecializationId: 'edge_flurry' }, 'Way of the Spellshot': { classSpecializationId: 'way_sniper' },
    'Light Mortar Innovation': { classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id }, 'Warrior of Legend': { fighterWarriorOfLegend: undefined } as Partial<Character>,
};
const classOf = (entry: { classId: string }) => classes.find(c => c.id === entry.classId)!;
const build = (featureName: string, level: number, extra: Partial<Character> = {}): Character => {
    const entry = getClassArchetypeDedications().find(e => e.featureName === featureName)!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: entry.classId, level, ...archetypeFields(featureName), ...extra } as Character);
};

it('Detective Palatino: offerte del 4° e del 12° anche con ID Foundry, escluse con la seconda classe spenta', () => {
    const c = build('Palatine Detective', 12);
    const feats = c.feats.map(f => isClassArchetypeDedicationGrant(f.grantedBy)
        ? { ...f, featId: getFeatById(f.featId)!.rawId! } : f);
    const spells = ['esoteric-spellcasting', 'greater-esoteric-spellcasting'].map(id => getFeatById(id)!);
    const offered = (character: Character, level: number) => getSlotFeats(spells, {
        character, level, category: 'class', classId: c.classId,
    }).map(f => f.id);
    expect(offered({ ...c, feats }, 4)).toEqual(['esoteric-spellcasting']);
    expect(offered({ ...c, feats }, 12)).toEqual(spells.map(f => f.id));
    const disabled = feats.map(f => isClassArchetypeDedicationGrant(f.grantedBy) ? { ...f, slotType: 'secondClass' as const } : f);
    expect(offered({ ...c, feats: disabled }, 12)).toEqual([]);
});

it.each([['Avenger', 'brutal-beating'], ['Bloodrager', 'shake-it-off'], ['Warrior of Legend', 'sudden-charge']])(
    '%s preserves the occupied class slot across migration and level changes', (name, featId) => {
        const e = getClassArchetypeDedications().find(a => a.featureName === name)!;
        const old = { featId, level: 2, source: 'class' as const, slotType: 'class' as const, choices: ['saved'] };
        const saved: Character = { ...createEmptyCharacter(), level: 4, classId: e.classId, ...archetypeFields(name),
            feats: [old, { featId: getFeatById(e.dedicationId)!.rawId!, level: 4, source: 'class', slotType: 'class' }] };
        for (const opened of [recalculateCharacter(saved), recalculateCharacter(migrateCharacter(saved)), prepareStoredCharacter(saved)]) {
            expect(opened.feats).toContainEqual(expect.objectContaining({ ...old, level: 4 }));
            const low = recalculateCharacter({ ...opened, level: 2 });
            expect(getEffectiveFeats(low).some(f => f.featId === featId)).toBe(false);
            expect(getEffectiveFeats(low).some(f => f.grantedBy === e.grantId)).toBe(true);
            const high = recalculateCharacter(recalculateCharacter({ ...low, level: 4 }));
            expect(high.feats).toEqual(opened.feats);
            expect(prepareStoredCharacter(JSON.parse(JSON.stringify(high))).feats).toEqual(prepareStoredCharacter(opened).feats);
        }
        expect(old.level).toBe(2);
    });

it('R19 keeps each custom pick in its own slot when the ordinary level 2 slot is free', () => {
    const custom = { source: 'class', slotType: 'class', customSlot: true } as const;
    const first = { ...custom, level: 2, featId: 'mobility' };
    const second = { ...custom, level: 4, featId: 'brutal-beating' };
    const pg = prepareStoredCharacter(build('Avenger', 4, {
        extraFeatSlots: [{ type: 'class', level: 2 }, { type: 'class', level: 4 }],
        feats: [first, { source: 'class', level: 4, featId: 'avenger-dedication' }, second],
    }));
    expect(pg.feats).toContainEqual(expect.objectContaining(first));
    for (const [index, removed, kept] of [[0, first, second], [1, second, first]] as const) {
        const after = recalculateCharacter(removeExtraFeatSlot(pg, index));
        expect(after.feats.some(f => f.featId === removed.featId)).toBe(false);
        expect(getEffectiveFeats(after)).toContainEqual(expect.objectContaining(kept));
    }
});

it('R19 moves an ordinary pick into the custom destination and removes only that pick', () => {
    const pg = build('Avenger', 4, {
        extraFeatSlots: [{ type: 'class', level: 4 }],
        feats: [
            { source: 'class', level: 2, featId: 'mobility' },
            { source: 'class', level: 4, featId: 'avenger-dedication', customSlot: true },
            { source: 'class', level: 4, featId: 'brutal-beating' },
        ],
    });
    const after = recalculateCharacter(removeExtraFeatSlot(pg, 0));
    expect(after.feats.some(f => f.featId === 'mobility')).toBe(false);
    expect(getEffectiveFeats(after).some(f => f.featId === 'brutal-beating')).toBe(true);
});

it('R1 suspends the displaced pick and its grants across reopening and level changes', () => {
    const pg = build('Avenger', 4, {
        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
        feats: [
            { featId: 'mobility', source: 'class', level: 2, choices: ['saved'] },
            { featId: 'toughness', source: 'bonus', level: 2, grantedBy: 'mobility' },
            { featId: 'avenger-dedication', source: 'general', slotType: 'archetype', level: 4 },
        ],
    });
    let c = pg;
    for (const level of [4, 2, 4]) {
        c = prepareStoredCharacter(JSON.parse(JSON.stringify({ ...c, level })));
        const ids = getEffectiveFeats(c).map(f => f.featId);
        expect(ids).not.toContain('mobility');
        expect(ids).not.toContain('toughness');
        expect(ids).toContain('avenger-dedication');
        const saved = c.feats.find(f => f.featId === 'mobility')!;
        expect(saved.choices).toEqual(['saved']);
        expect(isInactiveArchetypeFeat(c, saved)).toBe(true);
        expect(inactiveFeatNoteKey(c, saved)).toBe('feats.inactiveDedicationSlot');
        const extra: Character = { ...c, extraFeatSlots: [{ level: 2, type: 'class' }],
            feats: [...c.feats, { featId: 'brutal-beating', source: 'class', level: 2, customSlot: true }] };
        const rows = planRows(extra, 'it');
        expect(rows.find(r => r.featEntryIndex === c.feats.indexOf(saved))?.staleNote).toContain('Dedizione obbligatoria');
        expect(rows.find(r => r.featEntryIndex === extra.feats.length - 1)?.type).toBe('classFeat');
        expect(removeExtraFeatSlot(extra, 0).feats).toEqual(c.feats);
    }
    const freed = recalculateCharacter({ ...c, ...OTHER_SPEC.Avenger });
    expect(getEffectiveFeats(freed).map(f => f.featId)).toEqual(expect.arrayContaining(['mobility', 'toughness']));
});

it('keeps both saved picks if the later Dedication cannot free a class slot', () => {
    const picked = { featId: 'brutal-beating', source: 'class' as const, level: 2, choices: ['saved'] };
    const manual = { featId: 'avenger-dedication', source: 'general' as const, slotType: 'archetype' as const, level: 4 };
    const pg = build('Avenger', 4, {
        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
        feats: [picked, manual],
    });
    expect(pg.feats).toContainEqual(expect.objectContaining(picked));
    expect(pg.feats).toContainEqual(expect.objectContaining(manual));
    expect(getEffectiveFeats(pg).filter(f => f.featId === manual.featId)).toEqual([
        expect.objectContaining({ level: 2 }),
    ]);
    expect(planRows(pg).some(row => row.level === 4 && row.invalidDuplicate)).toBe(true);
    expect(recalculateCharacter(pg).feats).toEqual(pg.feats);
});

it('Bloodrager inherits the earliest later training at level 2', () => {
    const c = build('Bloodrager', 2, { feats: [
        { featId: 'bloodrager-dedication', source: 'class', level: 6, choices: ['religion'] },
        { featId: 'bloodrager-dedication', source: 'class', level: 4, choices: ['arcana'], choiceMap: { skill: 'arcana' } },
    ] });
    expect(c.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('trained');
    expect(c.feats.find(f => f.level === 2)).toMatchObject({ choices: ['arcana'], choiceMap: { skill: 'arcana' } });
});

it('QFA-06 asks only for the granted school and the duplicate slot', () => {
    const saved = JSON.parse(readFileSync('scripts/qa/fixtures/QFA-06-ladro-eldritch-trickster-L10.json', 'utf8'));
    const pg = prepareStoredCharacter({ ...saved, variantRules: { ...saved.variantRules, freeArchetype: true } });
    const indexes = pg.feats.flatMap((f, i) => f.featId === 'wizard-dedication' ? [i] : []);
    expect(indexes).toHaveLength(2);
    const pending = planRows(pg).filter(r => isChoicePending(r) && indexes.some(i => r.featEntryIndex === i || r.parentId === 'feat-' + i));
    expect(pending.map(r => [r.level, !!r.invalidDuplicate])).toEqual([[1, false], [10, true]]);
    expect(pending[0].id).toMatch(/school/i);
});

describe('class archetype Dedications are read from the class features', () => {
    it('lists the 13 class archetypes, each with the Dedication feat that exists in the data', () => {
        const list = getClassArchetypeDedications();
        expect(list.map(e => e.featureName).sort()).toEqual(ALL);
        for (const e of list) {
            expect(getFeats().some(f => f.id === e.dedicationId), e.featureName).toBe(true);
            expect(e.grantedAtLevel, e.featureName).toBe(2);
        }
    });
    it('marks as not selectable the four the builder cannot choose yet (reported, out of scope)', () => {
        const list = getClassArchetypeDedications();
        expect(list.filter(e => !e.selectable).map(e => e.featureName).sort()).toEqual(NOT_SELECTABLE.sort());
        for (const name of NOT_SELECTABLE) {
            const e = list.find(x => x.featureName === name)!;
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: e.classId, level: 4 } as Character);
            expect(getCharacterClassArchetype(c)).toBeUndefined();
            expect(c.feats.some(f => f.featId === e.dedicationId)).toBe(false);
        }
    });
});

function planRows(character: Character, language: 'it' | 'en' = 'en') {
    const selectedClass = classOf(character);
    return buildLevelSections({
        character, language, t: makePrintTranslator(language), getName: e => localizedName(e, language), choiceSummary: () => '',
        ancestryName: '', className: selectedClass.name, secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: undefined, selectedBackground: undefined, selectedClass,
        onOpenSelection: () => {}, openChoiceModal: () => {},
    }).flatMap(s => s.choices.map(row => ({ ...row, level: s.level })));
}

const SELECTABLE = ALL.filter(n => !NOT_SELECTABLE.includes(n));
describe.each(SELECTABLE)('%s: Dedication granted at level 2 and locked', (name) => {
    const entry = () => getClassArchetypeDedications().find(e => e.featureName === name)!;
    const granted = (c: Character) => c.feats.filter(f => f.featId === entry().dedicationId);

    it('is granted at level 2 in the class slot with a lock marker, not at level 1', () => {
        expect(granted(build(name, 1))).toHaveLength(0);
        const g = granted(build(name, 2));
        expect(g).toHaveLength(1);
        expect(g[0]).toMatchObject({ level: 2, source: 'class', slotType: 'class' });
        expect(isClassArchetypeDedicationGrant(g[0].grantedBy)).toBe(true);
    });
    it('replaces a different feat already picked in the 2nd-level class slot and never duplicates', () => {
        const c2 = build(name, 2);
        const picked = recalculateCharacter({ ...c2, feats: [{ featId: 'zzz-other-class-feat', level: 2, source: 'class', slotType: 'class' }] } as Character);
        expect(picked.feats.filter(f => f.level === 2 && f.slotType === 'class').map(f => f.featId))
            .toEqual(name === 'Battle Creed' ? [entry().dedicationId, 'toughness'] : [entry().dedicationId]);
        expect(granted(recalculateCharacter(picked))).toEqual(granted(c2));
        expect(ensureClassArchetypeDedication(c2)).toBe(c2);
    });
    it('goes away with the class archetype; lowering the level keeps it (builder mode)', () => {
        const c = build(name, 4);
        const low = recalculateCharacter({ ...c, level: 1 } as Character);
        expect(granted(low)).toHaveLength(1);
        expect(granted(recalculateCharacter({ ...low, level: 4 } as Character))).toHaveLength(1);
        const gone = recalculateCharacter({ ...c, ...OTHER_SPEC[name] } as Character);
        expect(granted(gone)).toHaveLength(0);
    });
    it('keeps the locked level 2 grant effective and flags only the later manual copy until removed', () => {
        const { dedicationId: featId, grantId } = entry();
        const manual = { featId, level: 4, source: 'class', slotType: 'class' } as const;
        let c = build(name, 2, { feats: [manual] });
        const saved = c.feats.find(f => f.featId === featId && !f.grantedBy)!;
        expect(saved).toEqual(name === 'Battle Creed' || name === 'Seneschal'
            ? { ...manual, planChoiceId: expect.any(String) } : manual);
        for (const level of [2, 3, 4]) {
            if (level !== 2) c = recalculateCharacter({ ...c, level });
            expect(granted(c)).toHaveLength(2);
            expect(granted(c)).toContainEqual(saved);
            expect(getEffectiveFeats(c).filter(f => f.featId === featId)).toEqual([
                expect.objectContaining({ level: 2, slotType: 'class', grantedBy: grantId }),
            ]);
            const rows = planRows(c);
            expect(rows.find(r => r.level === 2 && r.type === 'classFeat')?.valueFlags).toContain('locked');
            const duplicates = rows.filter(r => r.invalidDuplicate);
            expect(duplicates).toHaveLength(level === 4 ? 1 : 0);
            if (level === 4) {
                expect(c.feats[duplicates[0].featEntryIndex!]).toEqual(saved);
                expect(duplicates[0].valueFlags).toContain('warning');
                expect(duplicates[0].staleNote).toBe('Feat already taken. Choose another feat.');
                expect(isChoicePending(duplicates[0])).toBe(true);
            }
        }
        const entryIndex = c.feats.findIndex(f => f.featId === featId && f.level === 4);
        const removed = removeFeat(c, { entryIndex, selectionType: 'classFeat', selectionLevel: 4, selectionSlotIndex: 0 }, featId)!;
        expect(granted(removed)).toEqual([expect.objectContaining({ level: 2, grantedBy: grantId })]);
        expect(getEffectiveFeats(removed)).toContain(granted(removed)[0]);
        expect(planRows(removed).filter(r => r.invalidDuplicate)).toEqual([]);
    });
    it('keeps a manual Dedication in the level 2 class slot as the only copy without a warning', () => {
        const manual = { featId: entry().dedicationId, level: 2, source: 'class', slotType: 'class' } as const;
        const c = recalculateCharacter(build(name, 4, { feats: [manual] }));
        expect(granted(c)).toEqual([manual]);
        expect(getEffectiveFeats(c)).toContainEqual(manual);
        const row = planRows(c).find(r => r.featEntryIndex === c.feats.indexOf(granted(c)[0]))!;
        expect(row).toMatchObject({ level: 2, type: 'classFeat' });
        expect(row.staleNote).toBeUndefined();
        expect(row.valueFlags ?? []).not.toContain('warning');
        expect(isChoicePending(row)).toBe(false);
    });
    it('the class archetype is recognised only on its own class', () => {
        const c = build(name, 4);
        expect(getCharacterClassArchetype(c)?.featureName).toBe(name);
        const other = classes.find(k => k.id !== entry().classId && k.name === 'Wizard')!;
        expect(getCharacterClassArchetype({ ...c, classId: other.id } as Character)).toBeUndefined();
        expect(classOf(entry()).name.toLowerCase()).toBe(entry().className.toLowerCase());
    });
});

describe('the Dedication prerequisite of a class archetype is shown, not blocking (D3)', () => {
    it('any character can take every class archetype Dedication; the unmet prerequisite becomes a warning', () => {
        const wizard = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 4 } as Character);
        for (const e of getClassArchetypeDedications()) {
            const feat = getFeats().find(f => f.id === e.dedicationId)!;
            const r = checkPrerequisites(feat, wizard);
            expect(r.met, `${e.featureName}: ${r.reasons.join('; ')}`).toBe(true);
        }
        const bloodrager = getFeats().find(f => f.id === 'bloodrager-dedication')!;
        const r = checkPrerequisites(bloodrager, wizard);
        expect(r.warnings?.length).toBeGreaterThan(0);
    });
    it('the level requirement still blocks', () => {
        const wizard = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 1 } as Character);
        expect(checkPrerequisites(getFeats().find(f => f.id === 'bloodrager-dedication')!, wizard).met).toBe(false);
    });
    it('a normal (non class) Dedication keeps blocking on an unmet prerequisite', () => {
        const wizard = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 4 } as Character);
        const blocked = getFeats().filter(f => f.traits.includes('dedication') && f.traits.includes('archetype') && !f.traits.includes('class') && f.level <= 4)
            .filter(f => !checkPrerequisites(f, wizard).met);
        expect(blocked.length).toBeGreaterThan(0);
    });
});

describe('the granted Dedication does not count in the two-feat rule', () => {
    it('does not open a requirement: another Dedication is regular right after it', () => {
        const c = recalculateDedicationTracking(build('Palatine Detective', 4));
        expect(c.feats.some(f => f.featId === 'palatine-detective-dedication')).toBe(true);
        expect(getOpenDedicationConstraints(c)).toEqual([]);
        expect(findIrregularDedications(c)).toEqual([]);
        const bard = getFeats().find(f => f.id === 'bard-dedication')!;
        expect(canSelectFeatWithDedicationConstraint(c, bard, 4).irregular).toBe(false);
    });
    it('a normal Dedication taken afterwards still opens its own requirement', () => {
        // Dedizione a mano nello slot archetipo: serve Archetipo Gratuito acceso (spento non conta)
        const base = build('Palatine Detective', 4);
        const c = recalculateDedicationTracking({ ...base, variantRules: { ...base.variantRules, freeArchetype: true }, feats: [...base.feats, { featId: 'bard-dedication', level: 4, source: 'class', slotType: 'archetype' }] } as Character);
        expect(getOpenDedicationConstraints(c).map(o => o.archetypeName)).toEqual(['bard']);
    });
    // E11 / QA v5 D L-1: the reload recorded the granted Dedication in archetypeDedications and nothing removed it later
    it('the load-time tracking skips the granted Dedication, and a stale entry is pruned when the class archetype goes away', () => {
        for (const name of ['Battle Creed', 'Palatine Detective', 'Seneschal', 'Bloodrager']) {
            const c = build(name, 4);
            expect(recalculateDedicationTracking(c).archetypeDedications, name).toEqual({});
        }
        const bc = build('Battle Creed', 4);
        const stale = { ...bc, archetypeDedications: { 'battle harbinger': { dedicationLevel: 2, featsCount: 1 } } } as Character;
        expect(recalculateCharacter(stale).archetypeDedications).toEqual({});
        const away = recalculateCharacter({ ...stale, ...OTHER_SPEC['Battle Creed'] } as Character);
        expect(away.feats.some(f => f.featId === 'battle-harbinger-dedication')).toBe(false);
        expect(away.archetypeDedications).toEqual({});
    });
    it('a hand-picked copy of the same Dedication keeps its tracking entry', () => {
        const bc = build('Battle Creed', 4);
        const handPicked = { ...bc, feats: [...bc.feats.filter(f => f.grantedBy !== 'class-archetype:battle-creed:dedication'),
            { featId: 'battle-harbinger-dedication', level: 4, source: 'class', slotType: 'archetype' }], classSpecializationId: 'doctrine_warpriest',
            variantRules: { ...bc.variantRules, freeArchetype: true }, // Dedizione a mano nello slot archetipo: serve Archetipo Gratuito acceso
            archetypeDedications: { 'battle harbinger': { dedicationLevel: 4, featsCount: 1 } } } as Character;
        expect(recalculateCharacter(handPicked).archetypeDedications).toEqual({ 'battle harbinger': { dedicationLevel: 4, featsCount: 1 } });
    });
});

describe('feats granted by a class archetype Dedication go away with it (QA-A2 H-1)', () => {
    const count = (c: Character, id: string) => c.feats.filter(f => f.featId === id).length;
    const dedicationEntry = (c: Character) => c.feats.find(f => f.featId === 'battle-harbinger-dedication');

    it('Battle Creed -> another doctrine -> Battle Creed leaves exactly one Dedication and one Toughness', () => {
        let c = build('Battle Creed', 4);
        c = setFeatPlanChoice(c, c.feats.findIndex(f => f.featId === 'battle-harbinger-dedication'), 'skill', 'acrobatics');
        expect(count(c, 'toughness')).toBe(1);
        expect(c.feats.find(f => f.featId === 'toughness')?.grantedBy).toBe('battle-harbinger-dedication');

        const other = recalculateCharacter({ ...c, ...OTHER_SPEC['Battle Creed'] } as Character);
        expect(count(other, 'battle-harbinger-dedication')).toBe(0);
        expect(count(other, 'toughness')).toBe(0);
        expect(count(recalculateCharacter(other), 'toughness')).toBe(0);

        const back = recalculateCharacter({ ...other, ...archetypeFields('Battle Creed') } as Character);
        expect(count(back, 'battle-harbinger-dedication')).toBe(1);
        expect(count(back, 'toughness')).toBe(1);
        // The planner row is the locked Dedication, not an orphan Toughness in the class slot
        const classSlotL2 = back.feats.filter(f => f.level === 2 && f.slotType === 'class');
        expect(classSlotL2[0].featId).toBe('battle-harbinger-dedication');
        expect(isClassArchetypeDedicationGrant(dedicationEntry(back)?.grantedBy)).toBe(true);

        // Answering the choice again grants a single Toughness again, whatever the number of recalculations
        const answered = recalculateCharacter(recalculateCharacter(setFeatPlanChoice(back, back.feats.findIndex(f => f.featId === 'battle-harbinger-dedication'), 'skill', 'athletics')));
        expect(count(answered, 'toughness')).toBe(1);
        expect(count(answered, 'battle-harbinger-dedication')).toBe(1);
    });

    it('a sheet already saved with the orphan Toughness is cleaned on the next recalculation', () => {
        const base = build('Battle Creed', 4);
        const orphan = { featId: 'toughness', level: 2, source: 'bonus', slotType: 'class', grantedBy: 'battle-harbinger-dedication', choiceParentId: 'battle-harbinger-dedication:class:2:1' } as Character['feats'][number];
        const saved = { ...base, ...OTHER_SPEC['Battle Creed'], feats: [orphan] } as Character;
        const healed = recalculateCharacter(saved);
        expect(count(healed, 'toughness')).toBe(0);
        expect(count(healed, 'battle-harbinger-dedication')).toBe(0);
    });

    it('a Dedication taken by hand keeps its granted feats', () => {
        const manual = [
            { featId: 'battle-harbinger-dedication', level: 2, source: 'class', slotType: 'class' },
            { featId: 'toughness', level: 2, source: 'bonus', slotType: 'class', grantedBy: 'battle-harbinger-dedication' },
        ] as Character['feats'];
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassArchetypeDedications().find(e => e.featureName === 'Battle Creed')!.classId, level: 4, feats: manual } as Character);
        expect(count(c, 'toughness')).toBe(1);
        expect(count(c, 'battle-harbinger-dedication')).toBe(1);
    });

    describe.each(SELECTABLE.filter(n => OTHER_SPEC[n]))('%s: a feat granted by its Dedication is dropped with it', (name) => {
        it('is removed with the archetype and only returns if the Dedication grants it', () => {
            const e = getClassArchetypeDedications().find(x => x.featureName === name)!;
            const base = build(name, 4);
            const withChild = name === 'Battle Creed' ? base : { ...base, feats: [...base.feats, { featId: 'toughness', level: 2, source: 'bonus', slotType: 'class', grantedBy: e.dedicationId }] } as Character;
            expect(count(recalculateCharacter(withChild), 'toughness')).toBe(1);
            const gone = recalculateCharacter({ ...withChild, ...OTHER_SPEC[name] } as Character);
            expect(count(gone, e.dedicationId)).toBe(0);
            expect(count(gone, 'toughness')).toBe(0);
            const back = recalculateCharacter({ ...gone, ...archetypeFields(name) } as Character);
            expect(count(back, e.dedicationId)).toBe(1);
            expect(count(back, 'toughness')).toBe(name === 'Battle Creed' ? 1 : 0);
        });
    });
});

describe('Dedication warnings name the archetype in the UI language and Palatine Detective lists its prerequisite (QA-A2 L-1, L-2)', () => {
    // The feat objects may have been built before the Italian dictionaries loaded: resolve the name by content lookup
    const getName = (f: { name: string; nameIt?: string }) => f.nameIt ?? getContentNameIt('feat', f.name) ?? f.name;
    // Warm-up fuori dal test: traduzioni + primo accesso al dataset feat costano ~3s e, sotto il carico della suite completa
    // (isolate:false), facevano sforare i 5s del singolo test.
    beforeAll(async () => {
        await loadContentTranslations();
        localizeArchetypeName('fighter', getName as never, 'it');
    }, 60_000);
    it('opens a legacy Avenger save with a single blocking level 4 warning in Italian and English', () => {
        const rawId = getFeatById('avenger-dedication')!.rawId!;
        const saved = {
            classId: classes.find(c => c.name === 'Rogue')!.id, ...archetypeFields('Avenger'), level: 4,
            feats: [{ featId: rawId, level: 4, source: 'class', slotType: 'class' }],
        };
        const c = recalculateCharacter(migrateCharacter(saved));
        expect(getEffectiveFeats(c).filter(f => getFeatById(f.featId)?.id === 'avenger-dedication')).toEqual([
            expect.objectContaining({ level: 2, grantedBy: 'racket:avenger:dedication' }),
        ]);
        for (const [language, value, staleNote] of [
            ['it', 'Dedizione del Vendicatore', 'Talento già acquisito. Scegli un altro talento.'],
            ['en', 'Avenger Dedication', 'Feat already taken. Choose another feat.'],
        ] as const) {
            const duplicates = planRows(c, language).filter(r => r.invalidDuplicate);
            expect(duplicates).toHaveLength(1);
            expect(duplicates[0]).toMatchObject({ level: 4, type: 'classFeat', value, staleNote });
            expect(c.feats[duplicates[0].featEntryIndex!]).toMatchObject(saved.feats[0]);
            expect(isChoicePending(duplicates[0])).toBe(true);
        }
    });
    it('localizeArchetypeName: Italian name from the Dedication feat, capitalised English otherwise', () => {
        expect(localizeArchetypeName('fighter', getName as never, 'it')).toBe('Guerriero');
        // «della» e «dello» interi: prima restava «la Canaglia», «lo Stregone»
        expect(localizeArchetypeName('rogue', getName as never, 'it')).toBe('Canaglia');
        expect(localizeArchetypeName('sorcerer', getName as never, 'it')).toBe('Stregone');
        expect(localizeArchetypeName('alchemist', getName as never, 'it')).toBe('Alchimista');
        expect(localizeArchetypeName('fighter', getName as never, 'en')).toBe('Fighter');
        expect(localizeArchetypeName('palatine detective', getName as never, 'en')).toBe('Palatine Detective');
        expect(localizeArchetypeName('not an archetype', getName as never, 'it')).toBe('Not An Archetype');
    });
    it('the Palatine Detective Dedication shows the Esoterica methodology prerequisite, as a warning for anyone else', () => {
        const feat = getFeats().find(f => f.id === 'palatine-detective-dedication')!;
        expect(feat.prerequisites).toEqual(['Esoterica Methodology']);
        const investigator = classes.find(c => c.name === 'Investigator')!.id;
        const other = recalculateCharacter({ ...createEmptyCharacter(), classId: investigator, level: 4, classSpecializationId: 'method_forensic' } as Character);
        const r = checkPrerequisites(feat, other);
        expect(r.met).toBe(true);
        expect(r.warnings).toEqual(['Esoterica Methodology']);
        const esoterica = recalculateCharacter({ ...other, classSpecializationId: 'method_esoterica' } as Character);
        const ok = checkPrerequisites(feat, esoterica);
        expect(ok.met).toBe(true);
        expect(ok.warnings ?? []).toEqual([]);
    });
});

describe('Seneschal Witch Dedication grants Witch\'s Charge (M-2)', () => {
    const charge = (c: Character) => c.feats.filter(f => (getFeatById(f.featId)?.name ?? f.featId) === "Witch's Charge");
    const dedication = (c: Character) => c.feats.filter(f => getFeatById(f.featId)?.id === 'seneschal-witch-dedication');

    it('is added as a free granted row tied to the Dedication, once, whatever the recalculations', () => {
        const c = recalculateCharacter(recalculateCharacter(build('Seneschal', 4)));
        expect(dedication(c)).toHaveLength(1);
        expect(charge(c)).toHaveLength(1);
        const g = charge(c)[0];
        expect(g.source).toBe('bonus');
        expect(g.grantedBy).toBe('seneschal-witch-dedication');
        expect(g.slotType).toBeUndefined(); // no slot: the class slot of level 2 stays the Dedication's
        expect(hasWitchsCharge(c)).toBe(true);
    });
    it('grants Witch’s Charge before a later manual copy and flags that copy', () => {
        const base = build('Seneschal', 6);
        const withOwn = recalculateCharacter({ ...base, feats: [...base.feats.filter(f => (getFeatById(f.featId)?.name) !== "Witch's Charge"), { featId: getFeats().find(f => f.name === "Witch's Charge")!.rawId!, level: 6, source: 'class', slotType: 'class' }] } as Character);
        for (const level of [2, 3, 4, 5, 6]) {
            const c = recalculateCharacter({ ...withOwn, level });
            expect(hasWitchsCharge(c)).toBe(true);
            expect(getEffectiveFeats(c).filter(f => charge(c).includes(f))).toHaveLength(1);
        }
        const opened = prepareStoredCharacter(withOwn);
        expect(prepareStoredCharacter(opened).feats).toEqual(opened.feats);
        expect(planRows(opened).filter(r => r.invalidDuplicate).map(r => r.level)).toEqual([6]);
    });
    it('leaves the planner class slot to the Dedication (the granted feat is a free row)', () => {
        const c = build('Seneschal', 4);
        const classL2 = c.feats.filter(f => f.level === 2 && f.slotType === 'class');
        expect(classL2).toHaveLength(1);
        expect(isClassArchetypeDedicationGrant(classL2[0].grantedBy)).toBe(true);
    });
    it('changing the patron drops the Dedication and Witch\'s Charge with it, and a different patron never grants it', () => {
        const c = build('Seneschal', 4);
        const other = recalculateCharacter({ ...c, ...OTHER_SPEC['Seneschal'] } as Character);
        expect(dedication(other)).toHaveLength(0);
        expect(charge(other)).toHaveLength(0);
        expect(hasWitchsCharge(other)).toBe(false);
        const back = recalculateCharacter({ ...other, ...archetypeFields('Seneschal') } as Character);
        expect(dedication(back)).toHaveLength(1);
        expect(charge(back)).toHaveLength(1);
    });
    it('a saved sheet with the Dedication but no Witch\'s Charge is healed on the next recalculation', () => {
        const base = build('Seneschal', 4);
        const stripped = { ...base, feats: base.feats.filter(f => (getFeatById(f.featId)?.name) !== "Witch's Charge") } as Character;
        expect(charge(recalculateCharacter(stripped))).toHaveLength(1);
    });
});

describe('Bloodrager Dedication gives a spell repertoire (M-1)', () => {
    const bloodrager = (level: number, skill?: string) => {
        let c = build('Bloodrager', level);
        if (skill) c = setFeatPlanChoice(c, c.feats.findIndex(f => getFeatById(f.featId)?.id === 'bloodrager-dedication'), 'skill', skill);
        return c;
    };
    // hand-picked in an archetype slot: it only counts while Free Archetype is on (otherwise the sheet shows it "Inactive" and recalculation ignores it)
    const tierFeat = (c: Character, name: string, level: number) =>
        recalculateCharacter({ ...c, variantRules: { ...c.variantRules, freeArchetype: true }, feats: [...c.feats, { featId: getFeats().find(f => f.name === name)!.id, level, source: 'class', slotType: 'archetype' }] } as Character);

    it('the Dedication alone gives a spontaneous Charisma entry, trained, two cantrips, no slots', () => {
        const c = bloodrager(4, 'arcana');
        expect(c.spellcasting).toMatchObject({ archetypeCasting: 'Bloodrager Archetype', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', tradition: 'arcane' });
        expect(Object.values(c.spellcasting!.spellSlots).filter(s => s.max > 0)).toHaveLength(0);
        expect(getDedicationSpellcastingList(c)[0]).toMatchObject({ archetypeSlug: 'bloodrager', cantrips: 2 });
    });
    it('the tradition follows the Arcana / Religion pick (arcane until chosen)', () => {
        expect(bloodrager(4).spellcasting?.tradition).toBe('arcane');
        expect(bloodrager(4, 'religion').spellcasting?.tradition).toBe('divine');
        expect(bloodrager(4, 'arcana').spellcasting?.tradition).toBe('arcane');
    });
    it('Rising / Surging / Exultant Blood Magic give the basic / expert / master benefits', () => {
        let c = tierFeat(bloodrager(8, 'religion'), 'Rising Blood Magic', 4);
        expect(c.spellcasting?.spellSlots[1]?.max).toBe(1);
        expect(c.spellcasting?.proficiency).toBe('trained');
        c = tierFeat({ ...c, level: 12 } as Character, 'Surging Blood Magic', 12);
        expect(c.spellcasting?.proficiency).toBe('expert');
        expect(c.spellcasting?.spellSlots[4]?.max).toBe(1);
        c = tierFeat({ ...c, level: 18 } as Character, 'Exultant Blood Magic', 18);
        expect(c.spellcasting?.proficiency).toBe('master');
        // War of Immortals p. 61: Exultant adds a slot for each rank, including the two highest.
        expect(c.spellcasting?.spellSlots[6]?.max).toBe(2);
        expect(c.spellcasting?.spellSlots[7]?.max).toBe(2);
    });
    it('dropping the Bloodrager instinct removes the spellcasting, and it is idempotent', () => {
        const c = bloodrager(4, 'arcana');
        expect(recalculateCharacter(recalculateCharacter(c)).spellcasting).toEqual(c.spellcasting);
        const gone = recalculateCharacter({ ...c, ...OTHER_SPEC['Bloodrager'] } as Character);
        expect(gone.spellcasting?.archetypeCasting).toBeUndefined();
        expect(getDedicationSpellcastingList(gone)).toEqual([]);
    });
    // E11 / QA v5 D M-1: after the instinct change the Barbarian kept knownSpells / cha / trained and showed a spell DC after reload
    it('changing instinct leaves no spellcasting behind (no spell DC after reload) and returning gets the cantrips back', () => {
        const c = bloodrager(4, 'arcana');
        const picked = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['x-cantrip', 'y-cantrip'] } } as Character;
        const animal = recalculateCharacter({ ...picked, ...OTHER_SPEC['Bloodrager'] } as Character);
        expect(animal.spellcasting?.knownSpells ?? []).toEqual([]);
        expect(characterHasAnySpells(animal)).toBe(false);
        const reloaded = recalculateCharacter(JSON.parse(JSON.stringify(animal)) as Character);
        expect(reloaded.spellcasting?.knownSpells ?? []).toEqual([]);
        expect(characterHasAnySpells(reloaded)).toBe(false);
        const back = recalculateCharacter({ ...reloaded, ...archetypeFields('Bloodrager') } as Character);
        expect(back.spellcasting?.archetypeCasting).toBe('Bloodrager Archetype');
        expect(back.spellcasting?.knownSpells).toEqual(['x-cantrip', 'y-cantrip']);
        expect(back.spellcasting?.dormantArchetypeEntries).toBeUndefined();
    });
    it('cantrips picked in the Spells tab survive a recalculation', () => {
        const c = bloodrager(4, 'arcana');
        const picked = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: ['x-cantrip'] } } as Character;
        expect(recalculateCharacter(picked).spellcasting?.knownSpells).toContain('x-cantrip');
    });
});
