/**
 * Riserva di Focalizzazione della Strega (Player Core, Witch, Hex Spells: «The maximum Focus Points your focus pool can hold is
 * equal to the number of focus spells you have, but it can never be more than 3 points»; p. 298: contano solo gli incantesimi che
 * costano un punto, quindi il trucchetto di maleficio del patrono no). Malefici: Hex Spells (privilegio), Cackle, le tre Lezioni.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import type { CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { getSpellIdByName } from './magusSpellcasting';

type FeatKey = 'slug' | 'rawId';

function feat(slug: string, level: number, lesson?: string, key: FeatKey = 'rawId', store: 'both' | 'choices' | 'choiceMap' = 'both'): CharacterFeat {
    const f = getFeats().find(x => x.id === slug)!;
    return {
        featId: key === 'rawId' ? f.rawId! : f.id, level, source: 'class',
        ...(lesson && store !== 'choiceMap' ? { choices: [lesson] } : {}),
        ...(lesson && store !== 'choices' ? { choiceMap: { lesson } } : {}),
    } as CharacterFeat;
}

const CACKLE = feat('cackle', 1);
const LIFE = feat('basic-lesson', 2, 'lesson-of-life');
const SNOW = feat('greater-lesson', 6, 'lesson-of-snow');
const DEATH = feat('major-lesson', 10, 'lesson-of-death');

/** Come il builder: alla scelta della classe nasce il blocco incantesimi, poi il ricalcolo. */
const build = (c: Character) => recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));

function witch(level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character {
    return build({ ...createEmptyCharacter(), level, classId: getClassIdByName('Witch')!, feats, ...extra } as Character);
}

function dual(first: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return build({
        ...c, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName('Witch')!,
        variantRules: { ...c.variantRules, dualClass: true }, feats, ...extra,
    } as Character);
}

const pool = (c: Character) => c.spellcasting?.focusPool;
const hexes = (c: Character) => c.spellcasting?.focusSpells ?? [];
const ids = (...names: string[]) => names.map(n => getSpellIdByName(n)!);
const spend = (c: Character, current: number): Character => ({
    ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current } },
});

describe('Strega: un Punto Focalizzazione per ogni maleficio di focalizzazione, al massimo 3', () => {
    const TABLE: Array<{ caso: string; level: number; feats: CharacterFeat[]; spells: string[]; max: number }> = [
        { caso: '1° senza talenti', level: 1, feats: [], spells: ["Patron's Puppet"], max: 1 },
        { caso: '1° con Cackle', level: 1, feats: [CACKLE], spells: ["Patron's Puppet", 'Cackle'], max: 2 },
        { caso: '2° con Lezione della Vita', level: 2, feats: [LIFE], spells: ["Patron's Puppet", 'Life Boost'], max: 2 },
        { caso: '12° con Cackle e Lezione della Vita', level: 12, feats: [CACKLE, LIFE], spells: ["Patron's Puppet", 'Cackle', 'Life Boost'], max: 3 },
        { caso: '6° con Lezione base e superiore', level: 6, feats: [LIFE, SNOW], spells: ["Patron's Puppet", 'Life Boost', 'Personal Blizzard'], max: 3 },
        { caso: '6° con 4 malefici: resta 3', level: 6, feats: [CACKLE, LIFE, SNOW], spells: ["Patron's Puppet", 'Cackle', 'Life Boost', 'Personal Blizzard'], max: 3 },
        { caso: '20° con 5 malefici: resta 3', level: 20, feats: [CACKLE, LIFE, SNOW, DEATH], spells: ["Patron's Puppet", 'Cackle', 'Life Boost', 'Personal Blizzard', 'Curse of Death'], max: 3 },
        { caso: '10° con la sola Lezione superiore (major-lesson)', level: 10, feats: [DEATH], spells: ["Patron's Puppet", 'Curse of Death'], max: 2 },
        { caso: 'Lezione senza scelta: nessun maleficio, nessun punto', level: 12, feats: [feat('basic-lesson', 2)], spells: ["Patron's Puppet"], max: 1 },
        { caso: 'talenti sopra il livello: ignorati', level: 1, feats: [LIFE, SNOW], spells: ["Patron's Puppet"], max: 1 },
    ];

    it.each(TABLE)('$caso', ({ level, feats, spells, max }) => {
        const c = witch(level, feats);
        expect(hexes(c)).toEqual(expect.arrayContaining(ids(...spells)));
        expect(hexes(c)).toHaveLength(spells.length);
        expect(pool(c)).toEqual({ current: max, max });
    });

    it('il trucchetto di maleficio del patrono non conta: con il patrono la Riserva non cambia', () => {
        const senza = witch(12, [CACKLE]);
        const con = witch(12, [CACKLE], { classSpecializationId: 'faiths-flamekeeper' });
        expect(con.spellcasting!.knownSpells.length).toBeGreaterThan(senza.spellcasting!.knownSpells.length);
        expect(pool(con)).toEqual(pool(senza));
        expect(pool(con)?.max).toBe(2);
    });

    it.each(['slug', 'rawId'] as const)('talenti salvati con %s', key => {
        const c = witch(12, [feat('cackle', 1, undefined, key), feat('basic-lesson', 2, 'lesson-of-life', key)]);
        expect(pool(c)?.max).toBe(3);
    });

    it.each(['choices', 'choiceMap'] as const)('lezione salvata solo in %s', store => {
        expect(pool(witch(2, [feat('basic-lesson', 2, 'lesson-of-life', 'rawId', store)]))?.max).toBe(2);
    });

    it('Phase Familiar al posto di Patron\'s Puppet: conta una volta sola', () => {
        const c = witch(2, [LIFE], { witchHexSpell: 'phase-familiar' });
        expect(hexes(c)).toEqual(ids('Phase Familiar', 'Life Boost'));
        expect(pool(c)?.max).toBe(2);
    });
});

describe('Classe Doppia con la Strega come seconda classe: Riserva unica, tetto 3', () => {
    it('Guerriero + Strega: contano i malefici della Strega', () => {
        expect(pool(dual('Fighter', 12, []))?.max).toBe(1);
        expect(pool(dual('Fighter', 12, [LIFE]))?.max).toBe(2);
        expect(pool(dual('Fighter', 12, [CACKLE, LIFE]))?.max).toBe(3);
    });

    it('Stregone + Strega: i punti si sommano fino a 3', () => {
        const extra = { classSpecializationId: 'bloodline_draconic' };
        expect(pool(dual('Sorcerer', 12, [], extra))?.max).toBe(2);
        expect(pool(dual('Sorcerer', 12, [LIFE], extra))?.max).toBe(3);
        expect(pool(dual('Sorcerer', 12, [CACKLE, LIFE], extra))?.max).toBe(3);
    });

    it('Classe Doppia spenta: la seconda classe non porta punti, il percorso su e giù non ne lascia', () => {
        const on = dual('Fighter', 12, [CACKLE, LIFE]);
        const off = recalculateCharacter({ ...on, variantRules: { ...on.variantRules, dualClass: false } });
        expect(pool(off)?.max).toBe(0);
        const back = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, dualClass: true } });
        expect(pool(back)).toEqual({ current: 3, max: 3 });
    });
});

describe('Builder: livello giù e su, talenti conservati', () => {
    it('un punto speso: 2/3 → 1° (2/2, Cackle resta) → 12° di nuovo 2/3', () => {
        const spent = recalculateCharacter(spend(witch(12, [CACKLE, LIFE]), 2));
        const down = recalculateCharacter({ ...spent, level: 1 });
        expect(pool(down)).toMatchObject({ current: 2, max: 2 });
        const up = recalculateCharacter({ ...down, level: 12 });
        expect(pool(up)).toEqual({ current: 2, max: 3 });
        expect(up.feats).toHaveLength(2);
    });

    it('riserva vuota: scendendo e risalendo non si ricarica', () => {
        const empty = recalculateCharacter(spend(witch(12, [LIFE, SNOW]), 0));
        const down = recalculateCharacter({ ...empty, level: 1 });
        expect(pool(down)).toMatchObject({ current: 0, max: 1 });
        const up = recalculateCharacter({ ...down, level: 12 });
        expect(pool(up)).toEqual({ current: 0, max: 3 });
    });

    it('lezione tolta: il punto se ne va', () => {
        const c = witch(12, [CACKLE, LIFE]);
        expect(pool(recalculateCharacter({ ...c, feats: [CACKLE] }))).toEqual({ current: 2, max: 2 });
    });

    it.each([[1, 2], [0, 1]])('scheda salvata ferma a %i/1 con 2 malefici: diventa %i/2', (current, atteso) => {
        const c = witch(2, [LIFE]);
        const old = { ...c, spellcasting: { ...c.spellcasting!, focusPool: { current, max: 1 } } };
        expect(pool(recalculateCharacter(old))).toEqual({ current: atteso, max: 2,
            ...(current === 0 ? { dormantCurrent: 0, dormantMax: 1 } : {}) });
    });
});
