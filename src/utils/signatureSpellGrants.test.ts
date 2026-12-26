/** Distintivi dati da un talento (Rianimatore, Sacred Spells): in più, non occupano posti anche se già spuntati. */
import { describe, expect, it } from 'vitest';
import { ancestries, classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';
import { isSignatureSpell } from './spellHeightening';
import { toggleSignatureSpellOf } from './spellsPanelState';
import { getSignatureRefusal, getSignatureSpellState } from './signatureSpellRules';

const named = (name: string) => getSpells().find(s => s.name === name)!.id;

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};

const sorcerer = (feats: CharacterFeat[], signatures: string[], known: string[], level = 5): Character => {
    const c = updateSpellSlotsForLevel(recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Sorcerer')!.id, level,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats,
    } as Character));
    return { ...c, spellcasting: { ...c.spellcasting!, knownSpells: known, signatureSpells: signatures, heightenedSpells: [] } };
};

describe('distintivi dati da un talento: in più, non occupano posti', () => {
    it('Reanimator Dedication: Evoca Non Morto già spuntato non occupa il 1° rango', () => {
        const undead = named('Summon Undead');
        const other = named('Fear');
        const c = sorcerer([feat('Reanimator Dedication', 2)], [undead], [undead, other]);
        expect(isSignatureSpell(c, undead)).toBe(true);
        expect(getSignatureSpellState(c)).toMatchObject({ active: [], conflicts: [] });
        expect(getSignatureRefusal(c, other)).toBeNull();
        expect(getSignatureSpellState(toggleSignatureSpellOf(c, other)!)).toMatchObject({ active: [other], conflicts: [] });
        // senza il talento è un distintivo come gli altri
        expect(getSignatureRefusal(sorcerer([], [undead], [undead, other]), other)).toBe('rank');
    });

    it('Sacred Spells: il sacro scelto, anche se già spuntato, non occupa il rango', () => {
        const sacred = named('Infuse Vitality');
        const other = named('Fear');
        const withPick = { ...feat('Sacred Spells', 4), choiceMap: { sacredSpell0: sacred } } as CharacterFeat;
        const c = sorcerer([feat('Hallowed Necromancer Dedication', 2), withPick], [sacred], [sacred, other]);
        expect(isSignatureSpell(c, sacred)).toBe(true);
        expect(getSignatureSpellState(c)).toMatchObject({ active: [], conflicts: [] });
        expect(getSignatureRefusal(c, other)).toBeNull();
    });

    it('scendendo sotto il livello del talento non si chiede di togliere nulla', () => {
        const sacred = named('Infuse Vitality');
        const undead = named('Summon Undead');
        const other = named('Fear');
        const withPick = { ...feat('Sacred Spells', 6), choiceMap: { sacredSpell0: sacred } } as CharacterFeat;
        for (const [talent, granted] of [[withPick, sacred], [feat('Reanimator Dedication', 4), undead]] as const) {
            const c = sorcerer(talent === withPick ? [feat('Hallowed Necromancer Dedication', 2), talent] : [talent], [granted, other], [granted, other], 3);
            expect(getSignatureSpellState(c).conflicts).toEqual([]);
        }
    });
});
