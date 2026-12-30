import { expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellPrintData } from './printSpells';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { getCantripsKnownLimit, setDirgeCantrip } from './spellListData';
import { getSpellstrikeOptions } from './magusSpellstrikeStrike';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { buildSpellPageLines } from './printSpellPage';
import { initializeSpellcastingForClass } from './spellcastingInitializer';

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
    const empty = { ...base, spellcasting: { ...base.spellcasting, preparedSlots: { 0: [] } } };
    expect(getSpellPrintData(empty).entries[0].cantrips.spells).toEqual([]);
    const prepared = ids.reduce((pg, id, i) => setDirgeCantrip(pg, i, id), base as typeof c);
    expect(getSpellPrintData(recalculateCharacter(prepared)).entries[0].cantrips.spells.map(s => s.spell.id)).toEqual(ids);
    if (wizard) expect(setDirgeCantrip(prepared, 5, knownSpells[6])).toBe(prepared);
});
