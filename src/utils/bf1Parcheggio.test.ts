/**
 * BF1: parcheggio degli slot spesi al cambio di livello / di dedica (B338, B339, B360).
 * Invariante builder: scendere di livello non cancella nulla, risalire ripristina.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';

const roundTrip = (c: Character): Character => JSON.parse(JSON.stringify(c));
const goTo = (c: Character, level: number) => recalculateCharacter({ ...roundTrip(c), level });
const featId = (name: string) => getFeats().find(f => f.name === name)!.id;
const feat = (name: string, level: number) => ({ featId: featId(name), level, source: 'class' as const });

describe('B338: Animista, 10° rango dell\'apparizione', () => {
    const animist = (level: number): Character => {
        const ch = {
            ...createEmptyCharacter(), classId: getClassIdByName('Animist'), level,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            animistApparitions: { boundApparitions: ['crafter-in-the-vault', 'impostor-in-hidden-places'] },
        } as unknown as Character;
        return recalculateCharacter(initializeSpellcastingForClass(ch));
    };
    const spendTop = (c: Character): Character => {
        const e = c.spellcasting!.apparitionEntry!;
        return { ...c, spellcasting: { ...c.spellcasting!, apparitionEntry: { ...e, spellSlots: { ...e.spellSlots, 10: { ...e.spellSlots[10], used: 1 } } } } };
    };

    it('19 -> 18 -> 19: il 10° rango speso resta speso', () => {
        const top = animist(19);
        expect(top.spellcasting?.apparitionEntry?.spellSlots[10]?.max).toBe(1);
        const spent = spendTop(top);
        const down = goTo(spent, 18);
        expect(down.spellcasting?.apparitionEntry?.spellSlots[10]).toBeUndefined();
        const up = goTo(down, 19);
        expect(up.spellcasting?.apparitionEntry?.spellSlots[10]?.used).toBe(1);
        // anche scendendo di piu` e risalendo in un solo passo
        expect(goTo(goTo(spent, 5), 19).spellcasting?.apparitionEntry?.spellSlots[10]?.used).toBe(1);
    });

    it('20 -> 19 -> 20: il 10° rango di True Channel Spell (blocco principale) speso resta speso', () => {
        const base = animist(20);
        const top = recalculateCharacter({ ...base, feats: [...(base.feats || []), { featId: 'true-channel-spell', level: 20, source: 'class' }] });
        expect(top.spellcasting?.spellSlots[10]?.max).toBe(1);
        const spent = { ...top, spellcasting: { ...top.spellcasting!, spellSlots: { ...top.spellcasting!.spellSlots, 10: { max: 1, used: 1 } } } };
        const down = goTo(spent, 19);
        expect(down.spellcasting?.spellSlots[10]).toBeUndefined();
        expect(goTo(down, 20).spellcasting?.spellSlots[10]?.used).toBe(1);
        // percorso della scheda: ricalcolo + updateSpellSlotsForLevel
        const sheetDown = updateSpellSlotsForLevel(recalculateCharacter({ ...roundTrip(spent), level: 19 }));
        expect(updateSpellSlotsForLevel(recalculateCharacter({ ...roundTrip(sheetDown), level: 20 })).spellcasting?.spellSlots[10]?.used).toBe(1);
    });

    it('20 -> 19 -> 20: il 10° rango dell\'apparizione speso resta speso (percorso della scheda)', () => {
        const spent = spendTop(animist(20));
        const down = updateSpellSlotsForLevel(recalculateCharacter({ ...roundTrip(spent), level: 18 }));
        expect(down.spellcasting?.apparitionEntry?.spellSlots[10]).toBeUndefined();
        const up = updateSpellSlotsForLevel(recalculateCharacter({ ...roundTrip(down), level: 20 }));
        expect(up.spellcasting?.apparitionEntry?.spellSlots[10]?.used).toBe(1);
    });
});

describe('B339: dedica A -> B -> A', () => {
    const fighter = (feats: ReturnType<typeof feat>[]) => recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 6, feats,
    } as unknown as Character);
    const wizardFeats = [feat('Wizard Dedication', 2), feat('Basic Wizard Spellcasting', 4)];
    const sorcererFeats = [feat('Sorcerer Dedication', 2), feat('Basic Sorcerer Spellcasting', 4)];
    const spend = (c: Character, rank: number): Character => ({
        ...c, spellcasting: { ...c.spellcasting!, spellSlots: { ...c.spellcasting!.spellSlots, [rank]: { ...c.spellcasting!.spellSlots[rank], used: c.spellcasting!.spellSlots[rank].max } } },
    });
    const used = (c: Character, rank: number) => c.spellcasting?.spellSlots[rank]?.used;

    it('sostituzione diretta A -> B -> A: gli slot spesi di A tornano', () => {
        const a = fighter(wizardFeats);
        const max2 = a.spellcasting!.spellSlots[2].max;
        expect(max2).toBeGreaterThan(0);
        const spent = spend(a, 2);
        const b = recalculateCharacter({ ...roundTrip(spent), feats: sorcererFeats });
        expect(used(b, 2)).toBe(0);
        const back = recalculateCharacter({ ...roundTrip(b), feats: wizardFeats });
        expect(used(back, 2)).toBe(max2);
    });

    it('A -> nessuna -> B -> A: gli slot spesi di A tornano', () => {
        const spent = spend(fighter(wizardFeats), 2);
        const max2 = spent.spellcasting!.spellSlots[2].max;
        const none = recalculateCharacter({ ...roundTrip(spent), feats: [] });
        const b = recalculateCharacter({ ...roundTrip(none), feats: sorcererFeats });
        expect(used(b, 2)).toBe(0);
        const back = recalculateCharacter({ ...roundTrip(b), feats: wizardFeats });
        expect(used(back, 2)).toBe(max2);
    });

    it('A -> B (con slot spesi di B) -> A -> B: anche gli slot di B tornano', () => {
        const a = fighter(wizardFeats);
        const b = recalculateCharacter({ ...roundTrip(spend(a, 1)), feats: sorcererFeats });
        const bSpent = spend(b, 1);
        const maxB = bSpent.spellcasting!.spellSlots[1].max;
        const backA = recalculateCharacter({ ...roundTrip(bSpent), feats: wizardFeats });
        expect(used(backA, 1)).toBe(a.spellcasting!.spellSlots[1].max);
        const backB = recalculateCharacter({ ...roundTrip(backA), feats: sorcererFeats });
        expect(used(backB, 1)).toBe(maxB);
    });
});

describe('B360: dedica senza incantesimi conosciuti', () => {
    const featsOf = (...names: [string, number][]) => names.map(([n, l]) => feat(n, l));

    it('Guerriero con dedica Mago L6 -> L1 -> L6: il blocco della dedica torna com\'era', () => {
        const f = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 6,
            feats: featsOf(['Wizard Dedication', 2], ['Basic Wizard Spellcasting', 4]),
        } as unknown as Character);
        const spent = { ...f, spellcasting: { ...f.spellcasting!, knownSpells: [], spellSlots: { ...f.spellcasting!.spellSlots, 1: { ...f.spellcasting!.spellSlots[1], used: f.spellcasting!.spellSlots[1].max } } } };
        const down = goTo(spent, 1);
        expect(down.spellcasting?.archetypeCasting).toBeUndefined();
        const up = goTo(down, 6);
        expect(up.spellcasting?.archetypeCasting).toBe(f.spellcasting!.archetypeCasting);
        expect(up.spellcasting?.spellSlots[1]).toEqual(spent.spellcasting.spellSlots[1]);
        expect(up.spellcasting?.tradition).toBe(f.spellcasting!.tradition);
    });

    it('Mago con dedica Chierico (nessun incantesimo noto) L4 -> L1 -> L4: slot spesi della dedica tornano', () => {
        const w = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 4,
            feats: featsOf(['Cleric Dedication', 2], ['Basic Cleric Spellcasting', 4]),
        } as unknown as Character);
        const entry = w.spellcasting!.archetypeEntry!;
        expect(entry.knownSpells).toEqual([]);
        const max1 = entry.spellSlots[1].max;
        expect(max1).toBeGreaterThan(0);
        const spent = { ...w, spellcasting: { ...w.spellcasting!, archetypeEntry: { ...entry, spellSlots: { ...entry.spellSlots, 1: { ...entry.spellSlots[1], used: max1 } } } } };
        const down = goTo(spent, 1);
        expect(down.spellcasting?.archetypeEntry).toBeUndefined();
        const up = goTo(down, 4);
        expect(up.spellcasting?.archetypeEntry?.spellSlots[1]?.used).toBe(max1);
    });
});
