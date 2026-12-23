/**
 * Archetipo Strega (Player Core, Witch Dedication / Basic e Advanced Witchcraft). La Dedizione non dà nulla del patrono oltre alla
 * tradizione («aside from the tradition, you don't gain any other effects the patron would usually grant»): né Hex Spells né il
 * trucchetto di maleficio. I malefici vengono solo dai talenti da strega ottenuti (Cackle: «You learn the cackle hex»; le Lezioni:
 * «You gain its associated hex, and your familiar learns the associated spell»). Gli incantesimi sono su Intelligenza, della
 * tradizione del patrono; la Riserva ha un punto per maleficio (p. 298), al massimo 3.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import type { CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { getSpellIdByName } from './magusSpellcasting';
import { getFocusSpellSource } from './spellSources';

const loaded = (name: string) => getFeats().find(x => x.name === name)!;

function feat(name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat {
    const f = loaded(name);
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'archetype', ...extra } as CharacterFeat;
}

const dedication = feat('Witch Dedication', 2, { choiceMap: { patron: 'paradox-of-opposites' }, choices: ['paradox-of-opposites'] });
/** Il talento concesso da Basic / Advanced Witchcraft, come lo salva il builder */
const given = (name: string, level: number, by: string, lesson?: string) => feat(name, level, {
    source: 'bonus', grantedBy: by, ...(lesson ? { choiceMap: { lesson }, choices: [lesson] } : {}),
});
const cackle = [feat('Basic Witchcraft', 4), given('Cackle', 4, 'basic-witchcraft')];
const lesson = (id: string) => [feat('Basic Witchcraft', 4), given('Basic Lesson', 4, 'basic-witchcraft', id)];
const both = [...cackle, feat('Advanced Witchcraft', 6), given('Basic Lesson', 6, 'advanced-witchcraft', 'lesson-of-life')];

const build = (c: Character) => recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));

function hero(cls: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return build({
        ...c, level, classId: getClassIdByName(cls)!, variantRules: { ...c.variantRules, freeArchetype: true }, feats, ...extra,
    } as Character);
}

const id = (name: string) => getSpellIdByName(name)!;
const focus = (c: Character) => c.spellcasting?.focusSpells ?? [];
const pool = (c: Character) => c.spellcasting?.focusPool;
const sourceOf = (c: Character, spell: string) => {
    const s = getFocusSpellSource(c, id(spell));
    return s && [s.tradition, s.keyAbility];
};
/** Gli incantesimi conosciuti della voce di archetipo, ovunque stia (blocco unico o voce a parte) */
const book = (c: Character) => c.spellcasting?.archetypeCasting === 'Witch Archetype'
    ? c.spellcasting.knownSpells ?? []
    : [c.spellcasting?.archetypeEntry, ...(c.spellcasting?.archetypeEntries ?? [])].find(e => e?.archetypeSlug === 'witch')?.knownSpells ?? [];

describe('Archetipo Strega: malefici e Riserva', () => {
    it('la sola Dedizione non dà malefici né Riserva', () => {
        const c = hero('Fighter', 4, [dedication]);
        expect(focus(c)).toEqual([]);
        expect(pool(c)?.max ?? 0).toBe(0);
    });

    it('con i talenti salvati per slug (schede migrate) è lo stesso', () => {
        const slugged = [dedication, ...lesson('lesson-of-life')].map(f => ({ ...f, featId: getFeats().find(x => x.rawId === f.featId)!.id }));
        const c = hero('Fighter', 4, slugged);
        expect(focus(c)).toEqual([id('Life Boost')]);
        expect(book(c)).toContain(id('Spirit Link'));
        expect(pool(c)?.max).toBe(1);
    });

    it('Cackle: il maleficio, un punto, Intelligenza e tradizione del patrono', () => {
        const c = hero('Fighter', 4, [dedication, ...cackle]);
        expect(focus(c)).toEqual([id('Cackle')]);
        expect(pool(c)).toMatchObject({ current: 1, max: 1 });
        expect(sourceOf(c, 'Cackle')).toEqual(['divine', 'int']);
    });

    it('una Lezione: il suo maleficio e l’incantesimo al famiglio', () => {
        const c = hero('Fighter', 4, [dedication, ...lesson('lesson-of-life')]);
        expect(focus(c)).toEqual([id('Life Boost')]);
        expect(pool(c)?.max).toBe(1);
        expect(book(c)).toContain(id('Spirit Link'));
    });

    it('due malefici: due punti', () => {
        const c = hero('Fighter', 6, [dedication, ...both]);
        expect(focus(c).sort()).toEqual([id('Cackle'), id('Life Boost')].sort());
        expect(pool(c)?.max).toBe(2);
    });

    it('sotto il livello del talento non c’è ancora', () => {
        const c = hero('Fighter', 2, [dedication, ...cackle]);
        expect(focus(c)).toEqual([]);
        expect(pool(c)?.max ?? 0).toBe(0);
    });

    it('cambiata la Lezione se ne va anche il suo incantesimo; quelli aggiunti a mano restano', () => {
        const first = hero('Fighter', 4, [dedication, ...lesson('lesson-of-life')]);
        const withManual: Character = { ...first, spellcasting: { ...first.spellcasting!, knownSpells: [...book(first), id('Bless')] } };
        const c = recalculateCharacter({ ...withManual, feats: [dedication, ...lesson('lesson-of-dreams')] });
        expect(focus(c)).toEqual([id('Veil of Dreams')]);
        expect(book(c)).toContain(id('Bless'));
        expect(book(c)).toContain(id('Sleep'));
        expect(book(c)).not.toContain(id('Spirit Link'));
    });

    it('tolta la Dedizione e i suoi talenti spariscono maleficio, Riserva e incantesimo del famiglio', () => {
        const c = recalculateCharacter({ ...hero('Fighter', 4, [dedication, ...lesson('lesson-of-life')]), feats: [] });
        expect(focus(c)).toEqual([]);
        expect(pool(c)?.max ?? 0).toBe(0);
        expect(c.spellcasting?.knownSpells ?? []).not.toContain(id('Spirit Link'));
    });

    it('ricalcolare di nuovo non cambia nulla', () => {
        const c = hero('Fighter', 6, [dedication, ...both]);
        expect(recalculateCharacter(c).spellcasting).toEqual(c.spellcasting);
    });

    it('Mago: il maleficio ha la sua fonte, gli incantesimi di classe restano com’erano', () => {
        const school = { classSpecializationId: 'school_ars_grammatica' };
        const plain = hero('Wizard', 4, [], school);
        const c = hero('Wizard', 4, [dedication, ...lesson('lesson-of-life')], school);
        expect(sourceOf(c, 'Life Boost')).toEqual(['divine', 'int']);
        expect(pool(c)?.max).toBe((pool(plain)?.max ?? 0) + 1);
        expect(c.spellcasting?.tradition).toBe('arcane');
        expect(book(c)).toContain(id('Spirit Link'));
        expect(c.spellcasting?.knownSpells ?? []).not.toContain(id('Spirit Link'));
    });

    it('Campione: il maleficio usa Intelligenza, la devozione resta su Carisma', () => {
        const c = hero('Champion', 4, [dedication, ...cackle], { championDevotionChoice: 'shields' });
        expect(sourceOf(c, 'Cackle')).toEqual(['divine', 'int']);
        expect(sourceOf(c, 'Shields of the Spirit')).toEqual(['divine', 'cha']);
        expect(pool(c)?.max).toBe(2);
    });

    it('la scelta fatta nel builder (Basic Witchcraft → Cackle) basta', () => {
        const base = hero('Fighter', 4, [dedication]);
        const picked = applyFeatSelection(base, {
            feat: loaded('Basic Witchcraft'), source: 'class', slotType: 'archetype', level: 4,
            choices: { basicWitchcraft: 'cackle' }, grantedItems: parseGrantedItems(loaded('Basic Witchcraft')),
        }, 0)!;
        const c = recalculateCharacter(picked);
        expect(focus(c)).toEqual([id('Cackle')]);
        expect(pool(c)?.max).toBe(1);
    });
});
