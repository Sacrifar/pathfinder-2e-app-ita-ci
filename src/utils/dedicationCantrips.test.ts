import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { bookCantrips, getArchetypeEntryView, setBookCantrip } from './spellListData';
import { createFamiliar } from '../data/pets';
import { secondaryClassView } from './secondaryClassView';
import { addBrowserSpellTo, removeArchetypeSpellOf } from './spellsPanelState';
import { getSpellPrintData } from './printSpells';
import { getSpellstrikeOptions } from './magusSpellstrikeStrike';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatPlanChoices } from './featPlanChoices';
import { getAllArcaneSchools, getArcaneSchoolDescription } from './wizardArcaneSchool';
import { getSpecializationById } from '../data/classSpecializations';
import { getFeaturePlanChoices } from './featurePlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { en } from '../i18n/en';

const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const feat = (featId: string, level: number) => ({ featId, level, slotType: 'class' as const, source: 'class' as const });
const caster = (name: string, level: number, feats: Character['feats']) =>
    reopen({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level, feats });
const names = ['Telekinetic Projectile', 'Daze', 'Shield', 'Detect Magic', 'Light'];
const add = (pg: Character, name: string) => reopen(addBrowserSpellTo(pg, spell(name), {
    activeSubTab: 'class', browserTarget: 'archetype', browserArchetypeSlug: pg.spellcasting!.archetypeEntry!.archetypeSlug,
    slotMode: false, browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
}));
const choose = (pg: Character, index: number, name: string | null) =>
    reopen(setBookCantrip(pg, index, name && spell(name).id, pg.spellcasting!.archetypeEntry!));
const printed = (c: Character) => getSpellPrintData(c).entries.find(e => e.id === c.spellcasting!.archetypeEntry!.archetypeSlug)!.cantrips;

const connection = () => createFamiliar('Pip', ['fam-cantrip-connection']);
it.each(['Gunslinger', 'Fighter', 'Rogue', 'Ranger'])('%s, libro della Dedizione salvato e riaperto dopo 2 → 1 → 2', name => {
    const base = name === 'Gunslinger'
        ? reopen({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level: 2, classSpecializationId: 'way_spellshot' })
        : caster(name, 2, [feat('wizard-dedication', 2)]);
    const knownSpells = names.slice(0, 2).map(n => spell(n).id);
    const saved = reopen({ ...base, spellcasting: { ...base.spellcasting!, knownSpells } });
    const view = (c: Character) => getSpellPrintData(c).entries[0].cantrips;
    expect(view(saved).spells.map(s => s.spell.id)).toEqual(knownSpells);
    expect(view(saved).book?.limit).toBe(4);
    const full = reopen({ ...saved, spellcasting: { ...saved.spellcasting!, knownSpells: names.slice(0, 4).map(n => spell(n).id) } });
    const changed = setBookCantrip(full, 0, spell('Shield').id);
    const low = reopen({ ...changed, level: 1 });
    const high = reopen({ ...low, level: 2 });
    expect(view(high).spells.map(s => s.spell.name)).toEqual(['Shield', 'Daze']);
    expect(high.spellcasting?.knownSpells).toEqual(full.spellcasting?.knownSpells);
});

it.each(['witch', 'wizard', 'magus', 'necromancer'])('Legame col Trucchetto, Dedizione %s da sola, libro invariato', slug => {
    const featId = slug + '-dedication';
    const limit = slug === 'witch' ? 1 : 2;
    for (const id of [featId, getFeatById(featId)!.rawId!]) {
        const base = caster('Fighter', 2, [{ ...feat(id, 2), choices: ['arcane'] }]);
        const knownSpells = ['Shield', 'Telekinetic Projectile', 'Daze', 'Detect Magic'].slice(0, 2 * limit).map(s => spell(s).id);
        const pg = reopen({ ...base, pets: [connection()], spellcasting: { ...base.spellcasting!, knownSpells } });
        const ready = reopen(knownSpells.slice(0, limit + 1).reduce((c, s, i) => setBookCantrip(c, i, s), pg));
        const page = (c: Character) => getSpellPrintData(c).entries[0].cantrips;
        expect.soft(page(ready).limit, id).toBe(limit + 1);
        expect.soft(page(ready).spells.map(s => s.spell.id), id).toEqual(knownSpells.slice(0, limit + 1));
        expect(page(ready).book?.limit).toBe(2 * limit);
        const off = reopen({ ...ready, pets: [] });
        expect(page(off).spells).toHaveLength(limit);
        expect.soft(page(reopen({ ...off, pets: [connection()] })).spells).toHaveLength(limit + 1);
    }
});

it('Legame col Trucchetto si applica una sola volta tra classe, seconda classe e Dedizione', () => {
    const base = caster('Magus', 5, [{ ...feat('witch-dedication', 2), choices: ['arcane'] }]);
    const c = reopen({ ...base, variantRules: { ...base.variantRules, dualClass: true },
        secondaryClassId: getClassIdByName('Necromancer')!, pets: [connection()] });
    expect([bookCantrips(c)?.limit, bookCantrips(secondaryClassView(c))?.limit,
        bookCantrips(c, c.spellcasting!.archetypeEntry)?.limit]).toEqual([6, 5, 1]);
});

it('il tiro dell’Arciere ignora il trucchetto non preparato della Dedizione del Necromante', () => {
    const base = caster('Magus', 10, [feat('necromancer-dedication', 2), feat('basic-necromancer-spellcasting', 4),
        feat('inevitable-thralls', 6), feat('eldritch-archer-dedication', 10)]);
    const c = names.slice(0, 4).reduce(add, base);
    const ready = choose(choose(c, 0, 'Daze'), 1, 'Shield');
    const ray = spell(names[0]).id;
    expect(printed(ready).spells.map(s => s.spell.name)).toEqual(['Daze', 'Shield']);
    expect(getSpellstrikeOptions(ready).map(s => s.spellId)).not.toContain(ray);
    expect.soft(getEldritchShotOptions(ready).map(s => s.spellId)).not.toContain(ray);
    expect(getEldritchShotOptions(choose(ready, 0, names[0])).map(s => s.spellId)).toContain(ray);
});

it.each(['wizard', 'magus', 'witch'])('Dedizione %s come fonte principale, posti separati dai noti', slug => {
    const limit = slug === 'witch' ? 1 : 2;
    const base = caster('Fighter', 2, [{ ...feat(slug + '-dedication', 2), choices: ['arcane'] }]);
    const knownSpells = names.slice(0, 2 * limit).map(s => spell(s).id);
    const pg = reopen({ ...base, spellcasting: { ...base.spellcasting!, knownSpells } });
    const printedMain = (c: Character) => getSpellPrintData(c).entries[0].cantrips;
    expect(printedMain(pg).spells).toHaveLength(limit);
    expect(printedMain(pg).book?.limit).toBe(2 * limit);
    expect(printedMain(reopen(setBookCantrip(pg, 0, null))).spells).toHaveLength(limit - 1);
});

it.each(['wizard', 'magus', 'witch'])('Dedizione %s, distingue libro e preparazione dopo ogni riapertura', slug => {
    const limit = slug === 'witch' ? 1 : 2;
    const base = caster(slug === 'magus' ? 'Wizard' : 'Magus', 2, [{ ...feat(slug + '-dedication', 2), choices: ['arcane'] }]);
    const pg = names.slice(0, 2 * limit).reduce(add, base);
    const entry = pg.spellcasting!.archetypeEntry!;
    expect(entry.knownSpells).toHaveLength(2 * limit);
    expect.soft(printed(pg).spells.map(s => s.spell.name)).toEqual(names.slice(0, limit));
    expect.soft(printed(pg).book?.limit).toBe(2 * limit);
    expect.soft(getArchetypeEntryView(entry, id => getSpells().find(s => s.id === id), undefined, pg).cantrips).toHaveLength(limit);
    expect.soft(add(pg, 'Light').spellcasting!.archetypeEntry!.knownSpells).toEqual(entry.knownSpells);
    const removed = reopen(removeArchetypeSpellOf(pg, entry, spell(names[0]).id));
    expect.soft(printed(removed).spells.map(s => s.spell.name)).toEqual(names.slice(1, limit));
    const changed = choose(pg, 0, names[limit]);
    expect.soft(printed(changed).spells.map(s => s.spell.name)).toEqual([names[limit], ...names.slice(1, limit)]);
    expect.soft(getSpellstrikeOptions(changed).map(s => s.spellId)).not.toContain(spell(names[0]).id);
    const empty = choose(changed, 0, null);
    expect(printed(empty).spells).toHaveLength(limit - 1);
    expect(empty.spellcasting!.archetypeEntry!.knownSpells).toEqual(entry.knownSpells);
});

it('Scuole del Mago: Dedizione, piano e scheda mostrano anche curriculum e incantesimi di scuola', () => {
    const rogue = caster('Rogue', 2, [feat('wizard-dedication', 2)]);
    const wizard = caster('Wizard', 1, []);
    for (const language of ['it', 'en'] as const) {
        const labels: PlanChoiceLabels = { language, t: k => k, getName: e => language === 'it' ? e.nameIt || e.name : e.name };
        const options = getFeatPlanChoices(rogue, labels).find(c => c.id === 'feat-0-school')!.options;
        const plan = getFeaturePlanChoices(wizard, labels).find(c => c.id === 'wizard-school')!.options;
        expect(options.length).toBeGreaterThanOrEqual(12);
        for (const option of options) {
            const spec = getSpecializationById(option.value);
            const text = option.description;
            if (spec) expect(text, option.label).toBe(language === 'it' ? spec.descriptionIt : spec.description);
            expect(plan.find(o => o.value === option.value)?.description).toBe(text);
            expect(getArcaneSchoolDescription(option.value, language)).toBe(text);
            if (spec?.name === 'School of Battle Magic') {
                expect(text).toContain(language === 'it' ? 'Dardo di Forza' : 'Force Bolt');
                expect(text).toContain(language === 'it' ? 'Assorbimento di Energia' : 'Energy Absorption');
            }
        }
    }
});

it.each(['wizard-dedication', 'oQ6EZRFXbHWCx08C'])('Dedizione del Mago %s, solo scuole accessibili e scelta storica leggibile', featId => {
    const pg = caster('Fighter', 4, [feat(featId, 2), feat('arcane-school-spell', 4)]);
    const row = (c: Character) => getFeatPlanChoices(c, { t: k => en[k] || k, language: 'en', getName: e => e.name })
        .find(s => s.id === 'feat-0-school')!;
    const school = (name: string) => getAllArcaneSchools().find(s => s.name.endsWith(name))!.id;
    for (const [name, dedication] of [['Elemental School', 'elementalist-dedication'], ['Thassilonian Rune Magic', 'runelord-dedication']]) {
        const id = school(name);
        expect.soft(row(pg).options.map(o => o.value)).not.toContain(id);
        expect.soft(row(row(pg).select(pg, id)).value).not.toBe(id);
        const allowed = { ...pg, feats: [...pg.feats, feat(getFeatById(dedication)!.rawId!, 2)] };
        expect(row(allowed).options.map(o => o.value)).toContain(id);
        const saved = row(allowed).select(allowed, id);
        expect(row(reopen({ ...saved, feats: saved.feats.slice(0, 2) })).value).toBe(id);
    }
    const umt = reopen(row(pg).select(pg, school('Unified Magical Theory')));
    expect(umt.spellcasting?.focusSpells).toContain(spell('Hand of the Apprentice').id);
    expect(umt.spellcasting?.focusPool?.max).toBe(1);
});
