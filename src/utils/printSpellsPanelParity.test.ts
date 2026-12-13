import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import {
    buildSpellSlugIndex, resolveSpellSlug, getValidKnownSpellIds, groupSpellsByRank, getFocusSpellList, splitFocusSpells,
    getRitualList, getInnateSpellList, getItemSpellList, getArchetypeEntries,
} from './spellListData';
import { getSpellPrintData, getSpellPrintDataOrNull } from './printSpells';

/**
 * Parità stampa/pannello (L2d): SpellsPanel costruisce le sue liste con le funzioni di spellListData; qui si richiamano le
 * stesse funzioni sugli stessi dati e si confrontano conteggi e nomi con `getSpellPrintData`, più gli slot max/usati.
 */
const allSpells = getSpells();
const index = buildSpellSlugIndex(allSpells);
const resolve = (slug: string) => resolveSpellSlug(index, slug);

const base = (classId: string | undefined, level: number, scores: Partial<Character['abilityScores']>, over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: classId ?? '',
    level,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...scores },
    ...over,
});

const sc = (over: Partial<NonNullable<Character['spellcasting']>>): NonNullable<Character['spellcasting']> => ({
    tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
    spellSlots: {}, knownSpells: [], ...over,
});

const ID = {
    light: 'WBmvzNDfpwka3qT4', shield: 'TVKNbcgTee19PXZR', electricArc: 'kBhaPuzLUSwS6vVf', bless: 'XSujb7EsSwKl19Uu',
    heal: 'rfZpqmj0AIIdkVIs', spiritualWeapon: 'Fq9yCbqI2RDt6Orw', fear: '4koZzrnMXhhosn0D', forceBarrage: 'gKKqvLohtrSJj3BM',
    fireball: 'sxQZ6yqTn0czJxVd',
};

const nm = (list: Array<{ name: string }>) => list.map(s => s.name);

/** Ciò che il pannello calcola con le sue funzioni, confrontato con la stampa. */
function expectParity(character: Character) {
    const data = getSpellPrintData(character, allSpells);
    const sc = character.spellcasting;

    // Incantesimi noti per rango (voce di classe)
    const classEntry = data.entries.find(e => e.kind === 'class');
    if (classEntry && sc && sc.spellcastingType === 'spontaneous') {
        const byRank = groupSpellsByRank(getValidKnownSpellIds(character, allSpells), resolve);
        expect(nm(classEntry.cantrips.spells.map(r => r.spell))).toEqual(nm(byRank[0] || []));
        for (const block of classEntry.ranks) {
            const known = nm(byRank[block.rank] || []);
            // i noti del rango sono un prefisso (dopo di essi vengono i potenziati)
            expect(nm(block.spells.map(r => r.spell)).slice(0, known.length)).toEqual(known);
        }
    }
    // Slot
    if (classEntry && sc) {
        for (const block of classEntry.ranks) {
            expect(block.slotsMax).toBe(sc.spellSlots[block.rank].max);
            expect(block.slotsUsed).toBe(sc.spellSlots[block.rank].used);
        }
        expect(classEntry.ranks.length).toBe(Object.keys(sc.spellSlots).filter(r => Number(r) > 0).length);
    }
    // Voci di dedica/apparizione
    const archetypeEntries = getArchetypeEntries(sc);
    expect(data.entries.filter(e => e.kind !== 'class').length).toBe(archetypeEntries.length);
    archetypeEntries.forEach(entry => {
        const pe = data.entries.find(e => e.id === entry.archetypeSlug)!;
        for (const block of pe.ranks) {
            expect(block.slotsMax).toBe(entry.spellSlots[block.rank].max);
            expect(block.slotsUsed).toBe(entry.spellSlots[block.rank].used);
        }
    });
    // Focus, innati, oggetti, rituali
    const focus = getFocusSpellList(character, resolve);
    const split = splitFocusSpells(focus);
    expect(nm(data.focus.cantrips)).toEqual(nm(split.cantrips));
    expect(nm(data.focus.spells)).toEqual(nm(split.spells));
    const innate = getInnateSpellList(character, resolve);
    expect(nm(data.innate.rows.map(r => r.spell))).toEqual(nm(innate.map(r => r.spell)));
    expect(data.itemSpells.map(r => r.spell.name)).toEqual(getItemSpellList(character, resolve, innate).map(r => r.spell.name));
    expect(nm(data.rituals)).toEqual(nm(getRitualList(character, resolve)));
    return data;
}

describe('getSpellPrintData: parità con le liste del pannello', () => {
    it('chierico L5 preparato (con focus)', () => {
        const cleric = base(getClassIdByName('Cleric'), 5, { wis: 16 }, {
            spellcasting: sc({
                spellSlots: { 1: { max: 3, used: 1 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 2 } },
                knownSpells: [ID.light, ID.shield, ID.bless, ID.heal, ID.spiritualWeapon],
                preparedSlots: { 1: [{ spellId: 'bless' }, { spellId: 'heal', expended: true }], 2: [{ spellId: 'spiritual-weapon' }] },
                focusPool: { current: 1, max: 2 },
                focusSpells: ['dazzling-flash'],
            }),
        });
        const data = expectParity(cleric);
        expect(data.focus.spells.length + data.focus.cantrips.length).toBeGreaterThan(0);
        const slot1 = data.entries[0].ranks.find(r => r.rank === 1)!;
        expect([slot1.slotsMax, slot1.slotsUsed]).toEqual([3, 1]);
    });

    it('stregone L5 spontaneo', () => {
        const sorcerer = base(getClassIdByName('Sorcerer'), 5, { cha: 18 }, {
            spellcasting: sc({
                tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha',
                spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 1 }, 3: { max: 2, used: 0 } },
                knownSpells: [ID.electricArc, ID.shield, ID.forceBarrage, ID.fear, ID.fireball],
                signatureSpells: [ID.forceBarrage],
            }),
        });
        const data = expectParity(sorcerer);
        expect(data.entries[0].ranks.reduce((n, r) => n + r.spells.length, 0)).toBeGreaterThan(0);
    });

    it('cineta L12 (fixture QA): innati, oggetti e focus come il pannello', () => {
        const raw = JSON.parse(readFileSync(resolvePath(process.cwd(), 'scripts/qa/fixtures/G-cineta-scudi-frantumati-L12.json'), 'utf8')) as Character;
        const kin = recalculateCharacter(raw);
        expect(kin.level).toBe(12);
        const data = expectParity(kin);
        // il Cineticista non incanta di classe: nessuna voce di classe, ma gli incantesimi dati da oggetto/innati compaiono
        expect(data.entries.find(e => e.kind === 'class')).toBeUndefined();
        expect(data.innate.rows.length + data.itemSpells.length + data.focus.spells.length + data.focus.cantrips.length).toBeGreaterThan(0);
        expect(data.hasContent).toBe(true);
    });
});

describe('getSpellPrintDataOrNull', () => {
    it('PG senza incantesimi: null', () => {
        expect(getSpellPrintDataOrNull(base(getClassIdByName('Fighter'), 3, {}), allSpells)).toBeNull();
    });
    it('PG con incantesimi: gli stessi dati di getSpellPrintData', () => {
        const wiz = base(getClassIdByName('Wizard'), 1, { int: 16 }, {
            spellcasting: sc({ tradition: 'arcane', keyAbility: 'int', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [ID.shield] }),
        });
        const d = getSpellPrintDataOrNull(wiz, allSpells);
        expect(d).not.toBeNull();
        expect(d!.entries[0].ranks[0].slotsMax).toBe(2);
    });
});
