/**
 * Il rango di una riga innata è quello che dà la fonte (Player Core p. 299: gli innati non si potenziano, ma la fonte può darli a un rango più alto
 * o cambiare il rango di lancio). La riga e la finestra dei dadi devono mostrare e tirare il danno di quel rango.
 */
import { describe, it, expect } from 'vitest';
import { getSpells, getSpellById } from '../../../data/pf2e-loader';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { getInnateDamageRank, getInnateRowSpell } from '../../../utils/innateSpellStats';
import { getInnateSpellList } from '../../../utils/spellListData';
import { getHeightenedSpellData } from '../../../utils/spellHeightening';
import { getDisplayedSpellDamage } from '../../../utils/spellDisplayDamage';
import { buildSpellRollData } from './buildSpellRollData';
import { createEmptyCharacter } from '../../../types';
import type { Character, CharacterFeat } from '../../../types';
import type { LoadedSpell } from '../../../data/pf2e-loader';

const byName = (name: string) => getSpells().find(s => s.name === name)!;

/** La stessa copia potenziata che il pannello tiene in cache (SpellsPanel, getHeightenedDisplay) */
const heighten = (base: LoadedSpell, rank: number): LoadedSpell =>
    ({ ...base, baseRank: base.rank, rank, heightenedLevel: rank, ...getHeightenedSpellData(base, rank) }) as LoadedSpell;

/** Cosa scrive la riga e cosa tira la finestra, per l'unica riga innata del personaggio */
function row(character: Character) {
    const [entry] = getInnateSpellList(character, getSpellById);
    const damageRank = getInnateDamageRank(entry.spell, entry.heightenedRank);
    const spell = getInnateRowSpell(entry.spell, entry, heighten);
    const { spellData } = buildSpellRollData({
        character, spell, heightenedLevel: damageRank, castSource: 'other', innateEntry: { tradition: entry.tradition }, variantActions: {}, focusSpellIdSet: new Set(),
        mainStats: { keyAbility: 'cha', keyMod: 4, spellAttack: 20, spellDC: 30 }, language: 'en', t: (k: string) => k, getName: (e: { name: string }) => e.name,
        spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    } as unknown as Parameters<typeof buildSpellRollData>[0]);
    return { shown: entry.heightenedRank, rowDamage: getDisplayedSpellDamage(spell, character.level, damageRank), rolled: spellData.damage };
}

const at = (level: number, extra: Partial<Character>): Character => ({ ...createEmptyCharacter(), level, ...extra }) as Character;

const innate = (level: number, spellName: string, heightenedRank?: number, itemGrantKey?: string): Character => at(level, {
    spellcasting: {
        ...createEmptyCharacter().spellcasting!, tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'cha', proficiency: 'trained',
        innateSpells: [{ spellId: byName(spellName).id, uses: 1, maxUses: 1, source: 'x', sourceType: itemGrantKey ? 'item' : 'feat', tradition: 'arcane', heightenedRank, itemGrantKey }],
    },
});

describe('Dragon Prince: Dragon Breath innato, un rango in più al 12° e ogni 3 livelli', () => {
    it.each([[9, 3, '5d6'], [11, 3, '5d6'], [12, 4, '7d6'], [15, 5, '9d6'], [18, 6, '11d6'], [20, 6, '11d6']])('al %i°: rango %i, %s nella riga e nella finestra', (level, rank, dice) => {
        const character = recalculateCharacter(at(level, {
            feats: [{ featId: 'dragon-prince', level: 9, source: 'ancestry', slotType: 'ancestry', choices: [] } as unknown as CharacterFeat],
        }));
        const result = row(character);
        expect(result.shown).toBe(rank);
        expect(result.rowDamage).toContain(dice);
        expect(result.rolled).toContain(dice);
    });
});

describe('righe innate a rango fisso: il danno è quello del rango', () => {
    it.each([
        ['Fireball di un talento al 5°', innate(15, 'Fireball', 5), '10d6'],
        ['Lightning Bolt di un talento al 6° (Hurricane Swing)', innate(12, 'Lightning Bolt', 6), '7d12'],
        ['Fireball senza rango: base', innate(15, 'Fireball'), '6d6'],
        ['Heal di un talento al 7°: una volta sola, non 13d8', innate(15, 'Heal', 7), '7d8'],
        ['Dragon Breath da oggetto al 5° (già così)', innate(15, 'Dragon Breath', 5, 'item:a'), '9d6'],
        ['Dragon Breath senza rango dalla fonte: segue il livello (già così)', innate(15, 'Dragon Breath'), '15d6'],
    ])('%s', (_label, character, dice) => {
        const result = row(character);
        expect(result.rowDamage).toContain(dice);
        expect(result.rolled).toContain(dice);
    });
});
