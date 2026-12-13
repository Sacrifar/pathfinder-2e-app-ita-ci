/**
 * Eldritch Researcher (Pathfinder #164). Dedication: «You gain the ability to cast a single arcane or occult cantrip of your
 * choice [...] If you weren't already, you become trained in that tradition's spell DCs and spell attack rolls with Intelligence
 * as your spellcasting ability. Regardless of whether you choose an arcane or occult cantrip, you also become an expert in your
 * choice of either Arcana or Occultism.» Seeker of Truths: «You cast that domain's domain spell as a focus spell of the same
 * tradition as your cantrip from Eldritch Researcher Dedication.»
 */
import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { parseFeatChoices } from './featChoiceParsing';
import { getSpellIdByName } from './magusSpellcasting';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getFocusSpellSource } from './spellSources';

const lf = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, level: number, choiceMap: Record<string, string> = {}, useSlug = false): CharacterFeat =>
    ({ featId: useSlug ? lf(name).id : lf(name).rawId || lf(name).id, level, source: 'class', slotType: 'class', choiceMap }) as CharacterFeat;

const skillPick = (skill: 'arcana' | 'occultism') => JSON.stringify({ name: skill, value: skill });
const dedication = (skill: 'arcana' | 'occultism', tradition?: 'arcane' | 'occult', useSlug = false): CharacterFeat =>
    entry('Eldritch Researcher Dedication', 2, { eldritch: skillPick(skill), ...(tradition ? { tradition } : {}) }, useSlug);

// The same road as a stored sheet: the class's spellcasting first, then the recalculation (prepareStoredCharacter)
const build = (cls: string, feats: CharacterFeat[], level = 10): Character =>
    recalculateCharacter(initializeSpellcastingForClass({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats,
        abilityScores: { str: 18, dex: 12, con: 12, int: 14, wis: 10, cha: 18 },
    } as Character));

const spell = (name: string) => getSpellIdByName(name)!;
const casting = (c: Character) => getDedicationSpellcastingList(c).find(e => e.archetypeSlug === 'eldritch-researcher');

describe('Dedizione del Ricercatore Arcano: il trucchetto', () => {
    it('chiede la tradizione del trucchetto (arcana o occulta), oltre all\'abilità', () => {
        const choices = parseFeatChoices(lf('Eldritch Researcher Dedication'));
        expect(choices.map(c => c.flag)).toEqual(['eldritch', 'tradition']);
        expect(choices[1].options!.map(o => o.value)).toEqual(['arcane', 'occult']);
    });

    it.each([['occultism', 'arcane'], ['arcana', 'occult']] as const)(
        'l\'abilità (%s) non decide la tradizione del trucchetto (%s)', (skill, tradition) => {
            const c = build('Fighter', [dedication(skill, tradition)]);
            expect(casting(c)).toMatchObject({ tradition, keyAbility: 'int', proficiency: 'trained', cantrips: 1, slots: {} });
            expect(c.spellcasting).toMatchObject({ archetypeCasting: 'Eldritch Researcher Archetype', tradition, keyAbility: 'int' });
        });

    it('sotto il 2° livello non c\'è; risalendo torna (invariante del builder)', () => {
        expect(casting(build('Fighter', [dedication('arcana', 'occult')], 1))).toBeUndefined();
        expect(casting(build('Fighter', [dedication('arcana', 'occult')], 2))).toBeDefined();
    });

    it('un incantatore già addestrato in quella tradizione tiene la sua caratteristica («If you weren\'t already»)', () => {
        const bard = build('Bard', [dedication('occultism', 'occult')]);
        expect(casting(bard)).toMatchObject({ tradition: 'occult', keyAbility: 'cha' });
        expect(casting(build('Bard', [dedication('occultism', 'arcane')]))).toMatchObject({ tradition: 'arcane', keyAbility: 'int' });
    });
});

describe('Cercatore di Verità: la tradizione del trucchetto', () => {
    const seeker = (useSlug = false) => entry('Seeker of Truths', 6, { archetypeSpell: 'Word of Truth' }, useSlug);

    it.each([false, true])('Guerriero: occulto su Intelligenza (talenti salvati come slug: %s)', useSlug => {
        const c = build('Fighter', [dedication('arcana', 'occult', useSlug), seeker(useSlug)]);
        expect(getFocusSpellSource(c, spell('Word of Truth'))).toMatchObject({ tradition: 'occult', keyAbility: 'int', proficiency: 'trained' });
        expect(c.spellcasting!.focusPool?.max).toBe(1);
    });

    it('arcano se il trucchetto è arcano, anche con Occultismo come abilità', () => {
        const c = build('Fighter', [dedication('occultism', 'arcane'), seeker()]);
        expect(getFocusSpellSource(c, spell('Word of Truth'))).toMatchObject({ tradition: 'arcane', keyAbility: 'int' });
    });

    it('accanto a Guarigione Animale restano due fonti: occulta su Intelligenza e primordiale su Carisma', () => {
        const c = build('Fighter', [dedication('arcana', 'occult'), seeker(), entry('Beastmaster Dedication', 8), entry('Heal Animal', 10)]);
        expect(getFocusSpellSource(c, spell('Word of Truth'))).toMatchObject({ tradition: 'occult', keyAbility: 'int' });
        expect(getFocusSpellSource(c, spell('Heal Animal'))).toMatchObject({ tradition: 'primal', keyAbility: 'cha' });
    });

    it('anche l\'incantesimo avanzato di Cercatore di Verità Avanzato', () => {
        const c = build('Fighter', [dedication('arcana', 'occult'), seeker(), entry('Advanced Seeker of Truths', 12, { advancedSeekerDomain: 'truth' })], 12);
        const advanced = c.spellcasting!.focusSpells!.filter(id => id !== spell('Word of Truth'));
        expect(advanced).toHaveLength(1);
        expect(getFocusSpellSource(c, advanced[0])).toMatchObject({ tradition: 'occult', keyAbility: 'int' });
    });

    it('un Bardo con il trucchetto occulto lo lancia su Carisma', () => {
        const c = build('Bard', [dedication('occultism', 'occult'), seeker()]);
        expect(getFocusSpellSource(c, spell('Word of Truth'))).toMatchObject({ tradition: 'occult', keyAbility: 'cha' });
    });

    it('sotto il 6° livello non dà l\'incantesimo', () => {
        const c = build('Fighter', [dedication('arcana', 'occult'), seeker()], 5);
        expect(c.spellcasting?.focusSpells ?? []).not.toContain(spell('Word of Truth'));
    });
});
