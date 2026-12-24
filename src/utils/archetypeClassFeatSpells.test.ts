/**
 * Talenti di classe presi con un archetipo multiclasse (Basic / Advanced X): il talento insegna un incantesimo di
 * focalizzazione anche a chi non è della classe. La Riserva ha un punto per incantesimo di focalizzazione, al massimo 3
 * (Player Core p. 298); i trucchetti (di legame, di tomba) non ne danno. I numeri sono quelli dell'archetipo.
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
import { getFocusSpellSource } from './spellSources';
import { getAllArcaneSchools } from './wizardArcaneSchool';

const loaded = (name: string) => getFeats().find(x => x.name === name)!;

function feat(name: string, level: number, picks: Record<string, string> = {}, extra: Partial<CharacterFeat> = {}): CharacterFeat {
    const f = loaded(name);
    return {
        featId: f.rawId || f.id, level, source: 'class', slotType: 'archetype',
        ...(Object.keys(picks).length ? { choiceMap: picks, choices: Object.values(picks) } : {}), ...extra,
    } as CharacterFeat;
}
/** Il talento concesso da Basic / Advanced X, come lo salva il builder */
const given = (name: string, level: number, by: string, picks: Record<string, string> = {}) =>
    feat(name, level, picks, { source: 'bonus', grantedBy: by });
const slugged = (feats: CharacterFeat[]) => feats.map(f => ({ ...f, featId: getFeats().find(x => x.rawId === f.featId)!.id }));

const build = (c: Character) => recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));

function hero(cls: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return build({
        ...c, level, classId: getClassIdByName(cls)!, variantRules: { ...c.variantRules, freeArchetype: true }, feats, ...extra,
    } as Character);
}

const id = (name: string) => getSpellIdByName(name)!;
const focus = (c: Character) => c.spellcasting?.focusSpells ?? [];
const pool = (c: Character) => c.spellcasting?.focusPool?.max ?? 0;
const numbersOf = (c: Character, spell: string) => {
    const s = getFocusSpellSource(c, id(spell));
    return s && [s.tradition, s.keyAbility];
};

// ---------------------------------------------------------------------------------------------
// Evocatore
// ---------------------------------------------------------------------------------------------

const angel = feat('Summoner Dedication', 2, { eidolonType: 'angel' });
const extendBoost = [feat('Basic Synergy', 4), given('Extend Boost', 4, 'basic-synergy')];
const lifelink = [feat('Advanced Synergy', 8), given('Lifelink Surge', 8, 'advanced-synergy')];
const wrath = [feat('Advanced Synergy', 12), given("Eidolon's Wrath", 12, 'advanced-synergy')];

describe('Archetipo Evocatore: incantesimi di legame', () => {
    it('Extend Boost dà l\'incantesimo e 1 Punto, divino (eidolon angelo) su Carisma', () => {
        const c = hero('Fighter', 4, [angel, ...extendBoost]);
        expect(focus(c)).toEqual([id('Extend Boost')]);
        expect(pool(c)).toBe(1);
        expect(numbersOf(c, 'Extend Boost')).toEqual(['divine', 'cha']);
        // niente incantesimi della classe: Evolution Surge e Boost Eidolon sono privilegi dell'Evocatore
        expect(focus(c)).not.toContain(id('Boost Eidolon'));
    });

    it('con i talenti salvati per slug è lo stesso', () => {
        const c = hero('Fighter', 4, slugged([angel, ...extendBoost]));
        expect(focus(c)).toEqual([id('Extend Boost')]);
        expect(pool(c)).toBe(1);
    });

    it('sotto il livello del talento non c\'è, risalendo torna', () => {
        const high = hero('Fighter', 4, [angel, ...extendBoost]);
        const low = build({ ...high, level: 3 });
        expect(focus(low)).toEqual([]);
        expect(pool(low)).toBe(0);
        const again = build({ ...low, level: 4 });
        expect(focus(again)).toEqual([id('Extend Boost')]);
        expect(pool(again)).toBe(1);
    });

    it('un trucchetto di legame (Reinforce Eidolon) non costa né dà Punti', () => {
        const c = hero('Fighter', 4, [angel, feat('Basic Synergy', 4), given('Reinforce Eidolon', 4, 'basic-synergy')]);
        expect(focus(c)).toEqual([id('Reinforce Eidolon')]);
        expect(pool(c)).toBe(0);
    });

    it('un punto per incantesimo, mai più di 3', () => {
        const c = hero('Fighter', 14, [angel, ...extendBoost, ...lifelink, ...wrath, feat('Advanced Synergy', 14), given('Unfetter Eidolon', 14, 'advanced-synergy')]);
        expect(focus(c)).toEqual(['Extend Boost', 'Lifelink Surge', "Eidolon's Wrath", 'Unfetter Eidolon'].map(id));
        expect(pool(c)).toBe(3);
        expect(pool(build({ ...c, level: 8 }))).toBe(2);
    });

    it('accanto a una classe incantatrice restano i numeri dell\'archetipo', () => {
        const c = hero('Wizard', 4, [angel, ...extendBoost]);
        expect(focus(c)).toContain(id('Extend Boost'));
        expect(numbersOf(c, 'Extend Boost')).toEqual(['divine', 'cha']);
    });

    it('tolto il talento, l\'incantesimo se ne va', () => {
        const c = hero('Fighter', 4, [angel, ...extendBoost]);
        const without = build({ ...c, feats: [angel] });
        expect(focus(without)).toEqual([]);
        expect(pool(without)).toBe(0);
    });

    it('l\'Evocatore di classe non li conta due volte', () => {
        const c = hero('Summoner', 4, [given('Extend Boost', 4, 'basic-synergy')]);
        expect(focus(c).filter(x => x === id('Extend Boost'))).toHaveLength(1);
        expect(pool(c)).toBe(2); // Evolution Surge + Extend Boost
    });
});

// ---------------------------------------------------------------------------------------------
// Druido
// ---------------------------------------------------------------------------------------------

const druid = feat('Druid Dedication', 2, { druidicOrder: 'leaf-order' });
const explorer = (order: string) => [feat('Basic Wilding', 4), given('Order Explorer', 4, 'basic-wilding', { order })];
const orderMagic = (order: string) => [feat('Advanced Wilding', 8), given('Order Magic', 8, 'advanced-wilding', { orderMagic: order })];

describe('Archetipo Druido: Order Magic e talenti d\'ordine', () => {
    it('Order Magic dà l\'incantesimo dell\'altro ordine e 1 Punto, primevo su Saggezza', () => {
        const c = hero('Fighter', 8, [druid, ...explorer('storm-order'), ...orderMagic('storm-order')]);
        expect(focus(c)).toContain(id('Tempest Surge'));
        expect(pool(c)).toBe(1);
        expect(numbersOf(c, 'Tempest Surge')).toEqual(['primal', 'wis']);
    });

    it('con i talenti salvati per slug e sotto il livello', () => {
        const feats = slugged([druid, ...explorer('storm-order'), ...orderMagic('storm-order')]);
        const c = hero('Fighter', 8, feats);
        expect(focus(c)).toContain(id('Tempest Surge'));
        expect(focus(build({ ...c, level: 7 }))).not.toContain(id('Tempest Surge'));
        expect(focus(build({ ...build({ ...c, level: 7 }), level: 8 }))).toContain(id('Tempest Surge'));
    });

    it('con Order Spell del proprio ordine sono due incantesimi, 2 Punti', () => {
        const c = hero('Fighter', 8, [druid, feat('Order Spell', 6), ...explorer('storm-order'), ...orderMagic('storm-order')]);
        expect(focus(c)).toEqual(expect.arrayContaining([id('Cornucopia'), id('Tempest Surge')]));
        expect(pool(c)).toBe(2);
    });

    it('lo stesso incantesimo da due vie conta una volta', () => {
        const c = hero('Fighter', 8, [druid, feat('Order Spell', 6), ...orderMagic('leaf-order')]);
        expect(focus(c).filter(x => x === id('Cornucopia'))).toHaveLength(1);
        expect(pool(c)).toBe(1);
    });

    it('accanto a una classe incantatrice Order Spell e Order Magic usano i numeri del Druido', () => {
        const c = hero('Wizard', 8, [druid, feat('Order Spell', 6), ...explorer('storm-order'), ...orderMagic('storm-order')]);
        expect(numbersOf(c, 'Cornucopia')).toEqual(['primal', 'wis']);
        expect(numbersOf(c, 'Tempest Surge')).toEqual(['primal', 'wis']);
    });

    it('Order Explorer dà il talento di 1° livello dell\'altro ordine (Selvaggio: Untamed Form, con il suo incantesimo)', () => {
        const c = hero('Fighter', 4, [druid, ...explorer('untamed-order')]);
        expect(c.feats.some(f => ['untamed-form', loaded('Untamed Form').rawId].includes(f.featId))).toBe(true);
        expect(focus(c)).toEqual([id('Untamed Form')]);
        expect(pool(c)).toBe(1);
    });

    it('Advanced Elemental Spell segue l\'ordine della Dedizione', () => {
        const storm = feat('Druid Dedication', 2, { druidicOrder: 'storm-order' });
        const c = hero('Fighter', 12, [storm, feat('Advanced Wilding', 12), given('Advanced Elemental Spell', 12, 'advanced-wilding')]);
        expect(focus(c)).toContain(id('Powerful Inhalation'));
        expect(pool(c)).toBe(1);
        expect(numbersOf(c, 'Powerful Inhalation')).toEqual(['primal', 'wis']);
    });

    it('il Druido di classe non conta due volte Order Magic', () => {
        const c = hero('Druid', 8, [given('Order Magic', 8, 'x', { orderMagic: 'storm-order' })], { classSpecializationId: 'order_leaf' });
        expect(focus(c).filter(x => x === id('Tempest Surge'))).toHaveLength(1);
        expect(pool(c)).toBe(2);
    });
});

// ---------------------------------------------------------------------------------------------
// Le altre classi con lo stesso buco
// ---------------------------------------------------------------------------------------------

describe('Altri archetipi multiclasse', () => {
    it.each([
        ['Force Fang', 'Force Fang', feat('Magus Dedication', 2), 'Basic Martial Magic', 4, 'arcane', 'int'],
        ['Runic Impression', 'Runic Impression', feat('Magus Dedication', 2), 'Advanced Martial Magic', 16, 'arcane', 'int'],
        ['Deathly Scream', 'Deathly Scream', feat('Necromancer Dedication', 2), 'Basic Death Dealing', 4, 'occult', 'int'],
    ])('%s: incantesimo, 1 Punto e numeri dell\'archetipo', (talent, spell, dedicationFeat, by, level, tradition, ability) => {
        const c = hero('Fighter', level as number, [dedicationFeat as CharacterFeat, feat(by as string, level as number), given(talent as string, level as number, by as string)]);
        expect(focus(c)).toContain(id(spell as string));
        expect(pool(c)).toBe(1);
        expect(numbersOf(c, spell as string)).toEqual([tradition, ability]);
    });

    it('Stregone: Advanced Bloodline dà l\'incantesimo avanzato della stirpe', () => {
        const ded = feat('Sorcerer Dedication', 2, { bloodline: 'draconic' });
        const c = hero('Fighter', 12, [ded, feat('Basic Bloodline Spell', 4), feat('Advanced Blood Potency', 12), given('Advanced Bloodline', 12, 'advanced-blood-potency')]);
        expect(focus(c)).toContain(id('Dragon Breath'));
        expect(pool(c)).toBe(2);
    });

    it('Oracolo: Advanced Revelation dà la rivelazione avanzata del mistero', () => {
        const ded = feat('Oracle Dedication', 2, { mystery: 'flames' });
        const c = hero('Fighter', 12, [ded, feat('Advanced Mysteries', 12), given('Advanced Revelation', 12, 'advanced-mysteries')]);
        expect(focus(c)).toContain(id('Whirling Flames'));
        expect(pool(c)).toBe(1);
        expect(numbersOf(c, 'Whirling Flames')).toEqual(['divine', 'cha']);
    });

    it('Mago: Advanced School Spell dà l\'incantesimo di scuola avanzato', () => {
        const school = getAllArcaneSchools().find(s => s.schoolSpells.advanced)!;
        const wizardDed = feat('Wizard Dedication', 2, { school: school.id });
        const c = hero('Fighter', 16, [wizardDed, feat('Advanced Arcana', 16), given('Advanced School Spell', 16, 'advanced-arcana')]);
        expect(focus(c)).toEqual([school.schoolSpells.advanced]);
        expect(pool(c)).toBe(1);
        const source = getFocusSpellSource(c, school.schoolSpells.advanced);
        expect([source?.tradition, source?.keyAbility]).toEqual(['arcane', 'int']);
    });
});
