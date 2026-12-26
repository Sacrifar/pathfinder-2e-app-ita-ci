/** Stampa, «Repertorio N/limite»: i sacri (n274-B1) e il distintivo del Rianimatore occupano solo il posto del loro rango. */
import { describe, expect, it } from 'vitest';
import { ancestries, classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';
import { getSpellPrintData } from './printSpells';
import { buildSpellPageLines, type SpellPageLine } from './printSpellPage';

const named = (name: string) => getSpells().find(s => s.name === name)!.id;

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};

const sorcerer = (feats: CharacterFeat[], known: string[]): Character => {
    const c = updateSpellSlotsForLevel(recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Sorcerer')!.id, level: 5,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats,
    } as Character));
    return { ...c, spellcasting: { ...c.spellcasting!, knownSpells: known, signatureSpells: [], heightenedSpells: [] } };
};

const rankLines = (c: Character, rank: number) => {
    const data = getSpellPrintData(c);
    const lines = buildSpellPageLines(data, 'en');
    const at = lines.findIndex(l => l.kind === 'rank' && l.rank === rank);
    const rest = lines.slice(at + 1);
    const end = rest.findIndex(l => l.kind !== 'spell' && l.kind !== 'blank');
    const block = end < 0 ? rest : rest.slice(0, end);
    return {
        header: lines[at] as Extract<SpellPageLine, { kind: 'rank' }>,
        printed: block.filter(l => l.kind === 'spell').length,
        blanks: block.filter(l => l.kind === 'blank').length,
        limit: data.entries[0].ranks.find(r => r.rank === rank)!.knownLimit!,
    };
};

describe('stampa del repertorio spontaneo: le potenziate in automatico non occupano posti', () => {
    it('Sacred Spells: il sacro innalzato da sé è stampato al 2° ma il repertorio resta 0', () => {
        const withPick = { ...feat('Sacred Spells', 4), choiceMap: { sacredSpell0: named('Infuse Vitality') } } as CharacterFeat;
        const { header, printed, blanks, limit } = rankLines(sorcerer([feat('Hallowed Necromancer Dedication', 2), withPick], []), 2);
        expect(printed).toBe(1);
        expect(header.known).toBe(`0/${limit}`);
        expect(blanks).toBe(limit);
    });

    it('Rianimatore: Evoca Non Morto occupa il posto del 1° (è imparato), non quello del 2°', () => {
        const c = sorcerer([feat('Reanimator Dedication', 2)], [named('Summon Undead')]);
        expect(rankLines(c, 1).header.known).toBe(`1/${rankLines(c, 1).limit}`);
        const second = rankLines(c, 2);
        expect(second.printed).toBe(1);
        expect(second.header.known).toBe(`0/${second.limit}`);
        expect(second.blanks).toBe(second.limit);
    });
});
