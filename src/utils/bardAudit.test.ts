import { describe, it, expect } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getSpellsKnown } from '../data/spellSlotProgression';
import { getExtraSignatureSpells, getSignatureSpellLimit } from './spellHeightening';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';
import { DEVOTION_SPELL_SOURCES } from '../data/devotionSpellSources';

const bardId = () => getClassIdByName('Bard')!;

describe('Bardo: repertorio e Signature Spells', () => {
    it('10° rango: 2 incantesimi noti a liv 19 e 20 (Magnum Opus)', () => {
        expect(getSpellsKnown(bardId(), 19)[10]).toBe(2);
        expect(getSpellsKnown(bardId(), 20)[10]).toBe(2);
    });
    it('nessuna firma extra inventata', () => {
        expect(getExtraSignatureSpells({ classId: bardId(), level: 20, feats: [] } as unknown as Character)).toBe(0);
    });
    it('Signature Spells solo da liv 3, una per rango', () => {
        const mk = (level: number, ranks: number) => ({
            classId: bardId(), level,
            spellcasting: { spellSlots: Object.fromEntries(Array.from({ length: ranks }, (_, i) => [i + 1, { max: 2, used: 0 }])) },
        }) as unknown as Character;
        expect(getSignatureSpellLimit(mk(2, 1))).toBe(0);
        expect(getSignatureSpellLimit(mk(3, 2))).toBe(2);
        expect(getSignatureSpellLimit(mk(20, 10))).toBe(10);
    });
});

describe('Bardo: Soulsight, Perfect Encore, House of Imaginary Walls', () => {
    const bard = classes.find(c => c.name === 'Bard')!;
    const featOf = (name: string, level: number): CharacterFeat => {
        const f = getFeats().find(x => x.name === name)!;
        return { featId: f.rawId || f.id, level, source: 'class' };
    };
    const build = (level: number, feats: CharacterFeat[]) =>
        recalculateCharacter({ ...createEmptyCharacter(), classId: bard.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);

    it('Soulsight (Bard) aggiunge spiritsense impreciso 60 ft', () => {
        const ch = build(8, [featOf('Soulsight (Bard)', 8)]);
        expect(ch.senseDetails?.find(s => s.type === 'spiritsense')).toMatchObject({ acuity: 'imprecise', range: 60 });
        expect(build(8, []).senseDetails?.some(s => s.type === 'spiritsense') ?? false).toBe(false);
    });
    it('Perfect Encore: secondo slot di 10° rango solo con il talento', () => {
        expect(updateSpellSlotsForLevel(build(20, []) as Character).spellcasting?.spellSlots[10]?.max).toBe(1);
        const withFeat = build(20, [featOf('Perfect Encore', 20)]);
        expect(updateSpellSlotsForLevel(withFeat).spellcasting?.spellSlots[10]?.max).toBe(2);
    });
    it('House of Imaginary Walls (cantrip) non da un punto focus', () => {
        expect(DEVOTION_SPELL_SOURCES['house-of-imaginary-walls'].grantsFocusPoint).toBe(false);
    });
});
