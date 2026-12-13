import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells, getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass, getSpecializationById } from '../data/classSpecializations';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { processClassSpellExtras } from './classSpellExtras';
import { WITCH_PATRONS } from './witchPatron';
import { getWitchLessons, getWitchSpells, getAllWitchManagedSpellIds } from './witchSpells';
import { parseFeatChoices } from './featChoices';
import { migrateCharacter } from '../types/character';
import { getGear } from '../data/pf2e-loader';
import { HANDWRAPS_ID } from './fistStrike';

const nameOf = (id: string) => getSpells().find(s => s.id === id)?.name;
function witch(level: number, patron: string, extra: Partial<Character> = {}): Character {
    return {
        classId: getClassIdByName('Witch') ?? '',
        classSpecializationId: patron,
        level,
        feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        },
        ...extra,
    } as unknown as Character;
}
const lessonFeat = (slug: string, lesson: string, level: number) => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, choices: [lesson], choiceMap: { lesson } };
};

describe('witch patron and lessons', () => {
    it('the class choice offers every WITCH_PATRONS slug', () => {
        const options = getSpecializationsForClass(getClassIdByName('Witch')!).flatMap(t => t.options.map(o => o.id));
        for (const slug of Object.keys(WITCH_PATRONS)) expect(options).toContain(slug);
        expect(getSpecializationById('spinner-of-threads')?.className).toBe('Witch');
    });
    it('every patron hex cantrip and fixed familiar spell resolves to a spell', () => {
        for (const slug of Object.keys(WITCH_PATRONS)) {
            const w = getWitchSpells(witch(1, slug));
            expect(w.cantrips, slug).toHaveLength(1);
            const fam = WITCH_PATRONS[slug as keyof typeof WITCH_PATRONS].lesson.familiarSpell;
            if (typeof fam === 'string' && fam !== 'any-1st') expect(w.familiar, slug).toHaveLength(1);
        }
    });
    it('Spinner of Threads: Nudge Fate cantrip, occult tradition, Occultism trained, Sure Strike familiar spell', () => {
        const c = witch(1, 'spinner-of-threads');
        expect(getSpecializationTrainedSkills(c)).toEqual(['occultism']);
        const out = processClassSpellExtras(c);
        expect(out.spellcasting!.tradition).toBe('occult');
        expect(out.spellcasting!.knownSpells.map(nameOf)).toEqual(expect.arrayContaining(['Nudge Fate', 'Sure Strike']));
        expect(out.spellcasting!.focusSpells!.map(nameOf)).toEqual(["Patron's Puppet"]);
    });
    it('Basic Lesson offers the level 2 lessons and grants the hex + familiar spell, dropped when the patron changes', () => {
        const f = getFeats().find(x => x.id === 'basic-lesson')!;
        const [c] = parseFeatChoices(f);
        const values = (c.options || []).map(o => o.value);
        expect(values).toContain('lesson-of-protection');
        expect(values).not.toContain('lesson-of-shadow');
        const withLesson = witch(2, 'baba-yaga', { feats: [lessonFeat('basic-lesson', 'lesson-of-protection', 2)] as unknown as Character['feats'] });
        const out = processClassSpellExtras(withLesson);
        expect(out.spellcasting!.focusSpells!.map(nameOf)).toEqual(expect.arrayContaining(['Blood Ward']));
        expect(out.spellcasting!.knownSpells.map(nameOf)).toEqual(expect.arrayContaining(['Mystic Armor', 'Spirit Object']));
        // level down: the lesson stays in feats but its effects are ignored
        const down = processClassSpellExtras({ ...out, level: 1, feats: withLesson.feats } as Character);
        expect(down.spellcasting!.focusSpells!.map(nameOf)).not.toContain('Blood Ward');
        expect(down.spellcasting!.knownSpells.map(nameOf)).not.toContain('Mystic Armor');
        // patron change replaces the patron cantrip
        const other = processClassSpellExtras({ ...out, classSpecializationId: 'the-resentment' } as Character);
        expect(other.spellcasting!.knownSpells.map(nameOf)).toEqual(expect.arrayContaining(['Evil Eye']));
        expect(other.spellcasting!.knownSpells.map(nameOf)).not.toContain('Spirit Object');
    });
    it('parses all lessons with a hex', () => {
        expect(getWitchLessons().length).toBeGreaterThan(15);
        expect(getAllWitchManagedSpellIds().focus.length).toBeGreaterThan(15);
    });
    it('migration clears obsolete lesson_* patron ids but keeps valid ones', () => {
        expect(migrateCharacter({ classSpecializationId: 'lesson_protection' }).classSpecializationId).toBeUndefined();
        expect(migrateCharacter({ classSpecializationId: 'baba-yaga' }).classSpecializationId).toBe('baba-yaga');
    });
    it('keeps manually added known spells and does not duplicate grants across recalculations', () => {
        const command = getSpells().find(s => s.name === 'Command')!.id;
        const c = witch(1, 'spinner-of-threads');
        c.spellcasting!.knownSpells = [command];
        const once = processClassSpellExtras(c);
        const twice = processClassSpellExtras(once);
        for (const out of [once, twice]) {
            const known = out.spellcasting!.knownSpells;
            expect(known).toContain(command);
            expect(known.map(nameOf)).toContain('Nudge Fate');
            expect(new Set(known).size).toBe(known.length);
        }
        const other = processClassSpellExtras({ ...twice, classSpecializationId: 'the-resentment' } as Character);
        expect(other.spellcasting!.knownSpells).toContain(command);
        expect(other.spellcasting!.knownSpells.map(nameOf)).not.toContain('Nudge Fate');
    });
    it("Hex Spells choice: Patron's Puppet by default, Phase Familiar when chosen", () => {
        const def = processClassSpellExtras(witch(1, 'baba-yaga'));
        expect(def.spellcasting!.focusSpells!.map(nameOf)).toEqual(["Patron's Puppet"]);
        const phase = processClassSpellExtras(witch(1, 'baba-yaga', { witchHexSpell: 'phase-familiar' }));
        expect(phase.spellcasting!.focusSpells!.map(nameOf)).toEqual(['Phase Familiar']);
    });
    it('Choir Politic and Mosquito Witch patrons resolve their spells', () => {
        expect(getWitchSpells(witch(1, 'choir-politic')).cantrips.map(nameOf)).toEqual(['Share Vision']);
        expect(getWitchSpells(witch(1, 'choir-politic')).familiar.map(nameOf)).toEqual(['Share Lore']);
        expect(getWitchSpells(witch(1, 'mosquito-witch')).cantrips.map(nameOf)).toEqual(['Buzzing Bites']);
        expect(getWitchSpells(witch(1, 'mosquito-witch')).familiar.map(nameOf)).toEqual(['Pest Form']);
        expect(getSpecializationTrainedSkills(witch(1, 'choir-politic'))).toEqual(['society']);
    });
    it('Cackle feat grants the Cackle hex focus spell', () => {
        const base = witch(1, 'baba-yaga');
        expect(getWitchSpells(base).focus.map(nameOf)).not.toContain('Cackle');
        const f = getFeats().find(x => x.id === 'cackle')!;
        const withCackle = witch(1, 'baba-yaga', { feats: [{ featId: f.rawId || f.id, level: 1 }] as unknown as Character['feats'] });
        expect(getWitchSpells(withCackle).focus.map(nameOf)).toContain('Cackle');
        expect(processClassSpellExtras(withCackle).spellcasting!.focusSpells!.map(nameOf)).toContain('Cackle');
        expect(getAllWitchManagedSpellIds().focus.map(nameOf)).toContain('Cackle');
    });
    it("Patron's Truth gives a second 10th-rank slot at level 20", () => {
        const f = getFeats().find(x => x.id === "patron's-truth")!;
        const ch = witch(20, 'baba-yaga', { feats: [{ featId: f.rawId || f.id, level: 20 }] as unknown as Character['feats'] });
        expect(processClassSpellExtras(ch).spellcasting!.spellSlots[10].max).toBe(2);
        expect(processClassSpellExtras(witch(20, 'baba-yaga')).spellcasting!.spellSlots[10].max).toBe(1);
    });
    it('Handwraps of Mighty Blows come with their +1 potency rune', () => {
        expect(getGear().find(g => g.id === HANDWRAPS_ID)?.baseRunes).toEqual({ potencyRune: 1 });
    });
});
