import { expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellPrintData } from './printSpells';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { getCantripsKnownLimit, bookCantrips, setBookCantrip } from './spellListData';
import { getSpellstrikeOptions } from './magusSpellstrikeStrike';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { buildSpellPageLines } from './printSpellPage';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getCharacterActions } from './characterActions';
import { createFamiliar } from '../data/pets';
import type { Character } from '../types';

const idOf = (name: string) => getSpells().find(s => s.name === name)!.id;
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const legacy = (name: string, names: string[]) => {
    const base = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level: 7,
        classSpecializationId: name === 'Wizard' ? getAllArcaneSchools().find(s => s.name.endsWith('Battle Magic'))!.id
            : name === 'Witch' ? 'spinner-of-threads' : undefined });
    return reopen({ ...base, feats: [{ featId: 'eldritch-archer-dedication', source: 'class', level: 6 }],
        spellcasting: { ...base.spellcasting!, knownSpells: names.map(idOf), preparedSlots: {} } });
};
const printed = (c: Character) => getSpellPrintData(c).entries[0].cantrips.spells.map(s => s.spell.id);

it('Fusione, i due trucchetti seguono lo slot realmente scambiato 5 → 2 → 5', () => {
    const names = ['Shield', 'Telekinetic Projectile', 'Daze', 'Detect Magic', 'Light', 'Figment', 'Electric Arc', 'Read Aura'];
    const c = reopen({ ...legacy('Wizard', names), level: 5, wizardArcaneThesis: 'spell-blending',
        wizardSpellBlending: { trades: [], cantripTradeRank: 3 } });
    const ready = names.reduce((pg, name, i) => setBookCantrip(pg, i, idOf(name)), c);
    const down = reopen({ ...ready, level: 2 });
    const up = reopen({ ...down, level: 5 });
    expect([ready, down, up].map(pg => pg.spellcasting!.spellSlots[3]?.max ?? 0)).toEqual([2, 0, 2]);
    expect.soft([ready, down, up].map(getCantripsKnownLimit)).toEqual([8, 6, 8]);
    expect.soft([ready, down, up].map(pg => printed(pg).length)).toEqual([8, 6, 8]);
    expect(printed(up)).toEqual(names.map(idOf));
});

it('Legame col Trucchetto del famiglio dà un sesto posto, separato da Nudge Fate', () => {
    const names = ['Telekinetic Projectile', 'Daze', 'Shield', 'Detect Magic', 'Figment', 'Read Aura'];
    const c = reopen({ ...legacy('Witch', names), level: 1, feats: [], pets: [createFamiliar('Pip', ['fam-cantrip-connection'])] });
    const ready = names.reduce((pg, name, i) => setBookCantrip(pg, i, idOf(name)), c);
    expect.soft(getCantripsKnownLimit(ready)).toBe(6);
    expect.soft(printed(reopen(ready))).toEqual(names.map(idOf));
    expect(bookCantrips(ready)?.automatic.map(s => s.name)).toEqual(['Nudge Fate']);
    const off = reopen({ ...ready, pets: [createFamiliar('Pip', [])] });
    expect(printed(off)).toHaveLength(5);
    expect(printed(reopen({ ...off, pets: ready.pets }))).toHaveLength(6);
});

it.each(['Wizard', 'Magus', 'Witch', 'Necromancer'])('%s senza preparazioni conserva i lanci, alla prima modifica salva gli altri posti', name => {
    const names = ['Telekinetic Projectile', 'Protect Companion'];
    const c = legacy(name, names);
    for (const preparedSlots of [undefined, { 0: [] }]) {
        expect(printed(reopen({ ...c, spellcasting: { ...c.spellcasting!, preparedSlots } }))).toEqual(names.map(idOf));
    }
    expect.soft(printed(c)).toEqual(names.map(idOf));
    expect.soft(getCharacterActions(c, 'en').map(a => a.name)).toContain('Life Block');
    expect.soft(getEldritchShotOptions(c).map(s => s.spellId)).toContain(idOf(names[0]));
    if (name === 'Magus') expect.soft(getSpellstrikeOptions(c).map(s => s.spellId)).toContain(idOf(names[0]));
    if (name === 'Witch') expect(bookCantrips(c)?.automatic.map(s => s.name)).toEqual(['Nudge Fate']);
    const one = reopen(setBookCantrip(c, 0, null));
    expect(one.spellcasting!.preparedSlots?.[0]?.[1]?.spellId).toBe(idOf(names[1]));
    expect(printed(one)).toEqual([idOf(names[1])]);
    const empty = reopen(setBookCantrip(one, 1, null));
    expect(printed(empty)).toEqual([]);
    expect(getCharacterActions(empty, 'en').map(a => a.name)).not.toContain('Life Block');
    expect(getEldritchShotOptions(empty).map(s => s.spellId)).not.toContain(idOf(names[0]));
});

it('Mago, prima i noti in ordine anche con doppioni e curriculum storico, sesto posto vincolato', () => {
    const names = ['Detect Magic', 'Light', 'Daze', 'Figment', 'Read Aura', 'Electric Arc', 'Shield'];
    const c = legacy('Wizard', ['Detect Magic', ...names]);
    const pg = reopen({ ...c, wizardSpellbook: { spells: [{ spellId: idOf('Telekinetic Projectile'), rank: 1, source: 'curriculum' }] } });
    expect(printed(pg)).toEqual([...names.slice(0, 5), 'Shield'].map(idOf));
    expect(printed(reopen(setBookCantrip(pg, 2, idOf('Electric Arc'))))).toEqual(
        ['Detect Magic', 'Light', 'Electric Arc', 'Figment', 'Read Aura', 'Shield'].map(idOf));
});

it('Magus, Colpo Magico e tiro dell’arciere offrono il trucchetto preparato una volta al grado automatico', () => {
    const c = recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Magus')!, level: 7 }));
    const ray = getSpells().find(s => s.name === 'Ray of Frost')!.id;
    const pg = { ...c, feats: [{ featId: 'eldritch-archer-dedication', source: 'class' as const, level: 6 }],
        spellcasting: { ...c.spellcasting!, knownSpells: [ray, getSpells().find(s => s.name === 'Electric Arc')!.id],
            preparedSlots: { 0: [{ spellId: ray }] } } };
    expect.soft(getSpellstrikeOptions(pg).map(s => [s.spellId, s.rank])).toEqual([[ray, 4]]);
    expect(getEldritchShotOptions(pg).map(s => [s.spellId, s.rank])).toEqual([[ray, 4]]);
});

it.each(['Wizard', 'Magus', 'Witch', 'Necromancer'])('%s stampa e prepara solo i trucchetti scelti dal libro', name => {
    const wizard = name === 'Wizard';
    const c = recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(name)!,
        classSpecializationId: wizard ? getAllArcaneSchools().find(s => s.name.endsWith('Battle Magic'))!.id : undefined }));
    expect(c.spellcasting!.spellcastingType).toBe('prepared');
    const knownSpells = getSpells().filter(s => s.rank === 0 && !s.traits.includes('focus') && s.traditions.includes(c.spellcasting!.tradition)
        && !['Shield', 'Telekinetic Projectile'].includes(s.name)).slice(0, 10).map(s => s.id);
    const shield = getSpells().find(s => s.name === 'Shield')!.id;
    const base = { ...c, spellcasting: { ...c.spellcasting!, knownSpells },
        wizardSpellbook: { spells: wizard ? [{ spellId: shield, rank: 0, source: 'curriculum' as const }] : [] } };
    const limit = getCantripsKnownLimit(base);
    expect(limit).toBe(wizard ? 6 : 5);
    const ids = knownSpells.slice(0, limit);
    if (wizard) ids[5] = shield;
    const saved = { ...base, spellcasting: { ...base.spellcasting, preparedSlots: { 0: ids.map(spellId => ({ spellId })) } } };
    const page = getSpellPrintData(saved).entries[0].cantrips;
    expect(buildSpellPageLines(getSpellPrintData(saved), 'it')).toContainEqual(
        expect.objectContaining({ kind: 'heading', count: expect.stringContaining(limit + '/' + limit) }));
    expect(page.spells.map(s => s.spell.id)).toEqual(ids);
    expect(page.limit).toBe(limit);
    expect(page.book?.spells).toHaveLength(wizard ? 11 : 10);
    const empty = { ...base, spellcasting: { ...base.spellcasting, preparedSlots: { 0: [{ spellId: null }] } } };
    expect(getSpellPrintData(empty).entries[0].cantrips.spells).toEqual([]);
    const prepared = ids.reduce((pg, id, i) => setBookCantrip(pg, i, id), base as typeof c);
    expect(getSpellPrintData(recalculateCharacter(prepared)).entries[0].cantrips.spells.map(s => s.spell.id)).toEqual(ids);
    if (wizard) expect(setBookCantrip(prepared, 5, knownSpells[6])).toBe(prepared);
});
