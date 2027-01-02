import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { migrateCharacter } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import {
    getVisiblePreparedSlots, prepareSpellInSlot, castPreparedSlot, resetPreparedSlots, clearPreparedSlot,
    canRepeatLastPreparation, repeatLastPreparation, isSpellInPreparationBook, getPreparableSpellIds,
} from './preparedSlots';

const idOf = (n: string) => getSpells().find(s => s.name === n)!.id;

function make(name: string, level: number): Character {
    const c = {
        classId: getClassIdByName(name) ?? '', level, feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 16, cha: 16 },
    } as unknown as Character;
    return recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c)));
}

describe('Ripeti ultima preparazione', () => {
    const fb = idOf('Force Barrage');
    const ml = idOf('Grease');
    const all = () => true;

    function prepared() {
        let c = make('Wizard', 5);
        c = prepareSpellInSlot(c, 1, 0, fb, 1);
        c = prepareSpellInSlot(c, 1, 1, ml, 1);
        return c;
    }

    it('salva l\'istantanea al primo slot speso, senza expended', () => {
        const c = prepared();
        expect(c.spellcasting!.lastPreparedSlots).toBeUndefined();
        const cast = castPreparedSlot(c, 1, 0);
        const snap = cast.spellcasting!.lastPreparedSlots![1];
        expect(snap.slice(0, 2).map(s => s.spellId)).toEqual([fb, ml]);
        expect(snap.some(s => s.expended)).toBe(false);
        // il secondo lancio non sovrascrive l'istantanea
        const cleared = clearPreparedSlot(cast, 1, 1);
        const cast2 = castPreparedSlot(cleared, 1, 0, 'main');
        expect(cast2.spellcasting!.lastPreparedSlots![1][1].spellId).toBe(ml);
    });

    it('ripristina dopo modifiche e riposo; il pulsante compare solo se differisce', () => {
        const base = prepared();
        const cast = castPreparedSlot(base, 1, 0);
        const rested = resetPreparedSlots(cast);
        expect(canRepeatLastPreparation(rested)).toBe(false);
        const changed = clearPreparedSlot(rested, 1, 1);
        expect(canRepeatLastPreparation(changed)).toBe(true);
        const { character, skipped } = repeatLastPreparation(changed, all);
        expect(skipped).toEqual([]);
        expect(getVisiblePreparedSlots(character, 1).slice(0, 2).map(s => s.spellId)).toEqual([fb, ml]);
        expect(canRepeatLastPreparation(character)).toBe(false);
    });

    it('QA n274-B3: un incantesimo non più nel libro ma ancora nel suo slot non è «non ripristinato»', () => {
        const rested = resetPreparedSlots(castPreparedSlot(prepared(), 1, 0));
        const changed = clearPreparedSlot(rested, 1, 1);
        const { character, skipped } = repeatLastPreparation(changed, () => false);
        expect(skipped).toEqual([{ spellId: ml, rank: 1 }]); // solo quello tolto dallo slot
        expect(getVisiblePreparedSlots(character, 1)[0].spellId).toBe(fb);
    });

    it('QA n274-B3: lo stesso per il secondo incantesimo dello slot', () => {
        const base = prepared().spellcasting!;
        const both = [{ spellId: fb, altSpellId: ml, combined: true }];
        const c = { ...prepared(), spellcasting: { ...base, preparedSlots: { 1: both }, lastPreparedSlots: { 1: both } } } as Character;
        const { character, skipped } = repeatLastPreparation(c, id => id === fb);
        expect(skipped).toEqual([]);
        expect(getVisiblePreparedSlots(character, 1)[0]).toMatchObject({ spellId: fb, altSpellId: ml, combined: true });
    });

    it('principale non più preparabile ma al suo posto, secondo cambiato: il secondo salvato si ripristina, o si elenca', () => {
        const start = prepared();
        const slotsWith = (alt: string) => ({ 1: [{ spellId: fb, altSpellId: alt, combined: true }] });
        const c = { ...start, spellcasting: { ...start.spellcasting!, preparedSlots: slotsWith(idOf('Fear')), lastPreparedSlots: slotsWith(ml) } } as Character;
        const restored = repeatLastPreparation(c, id => id === ml);
        expect(restored.skipped).toEqual([]);
        expect(getVisiblePreparedSlots(restored.character, 1)[0]).toMatchObject({ spellId: fb, altSpellId: ml });
        expect(repeatLastPreparation(c, () => false).skipped).toEqual([{ spellId: ml, rank: 1 }]);
    });

    it('salta incantesimi non più disponibili e slot inesistenti, elencandoli', () => {
        const base = castPreparedSlot(prepared(), 1, 0);
        const changed = clearPreparedSlot(resetPreparedSlots(base), 1, 0);
        const { character, skipped } = repeatLastPreparation(changed, id => id !== fb);
        expect(skipped).toEqual([{ spellId: fb, rank: 1 }]);
        expect(getVisiblePreparedSlots(character, 1)[0].spellId).toBeNull();
        expect(getVisiblePreparedSlots(character, 1)[1].spellId).toBe(ml);
        // livello sceso: lo slot oltre il massimo viene saltato
        const sc = base.spellcasting!;
        const shrunk = { ...base, spellcasting: { ...sc, spellSlots: { ...sc.spellSlots, 1: { ...sc.spellSlots![1], max: 1 } } } } as Character;
        const r = repeatLastPreparation(shrunk, all);
        expect(r.skipped.map(s => s.spellId)).toContain(ml);
    });

    it('il libro riconosce l\'incantesimo per _id, slug con trattini e nome', () => {
        const w = make('Wizard', 5);
        const spell = getSpells().find(s => s.id === fb)!;
        const withBook = { ...w, spellcasting: { ...w.spellcasting!, knownSpells: [fb] } } as Character;
        expect(isSpellInPreparationBook(withBook, spell)).toBe(true);
        const bySlug = { ...w, spellcasting: { ...w.spellcasting!, knownSpells: ['force-barrage'] } } as Character;
        expect(isSpellInPreparationBook(bySlug, spell)).toBe(true);
        const none = { ...w, spellcasting: { ...w.spellcasting!, knownSpells: [] } } as Character;
        expect(isSpellInPreparationBook(none, spell) && getPreparableSpellIds(none).length === 0).toBe(false);
    });

    it('slot vuoto salvato su slot speso: non resta speso e used scende', () => {
        const cast = castPreparedSlot(prepared(), 1, 0);
        const used = cast.spellcasting!.spellSlots![1].used;
        const withLast = { ...cast, spellcasting: { ...cast.spellcasting!, lastPreparedSlots: { 1: [{ spellId: null }, { spellId: ml }] } } } as Character;
        const r = repeatLastPreparation(withLast, all).character;
        expect(getVisiblePreparedSlots(r, 1)[0]).toEqual({ spellId: null });
        expect(r.spellcasting!.spellSlots![1].used).toBe(used - 1);
    });

    it('curriculum: lo slot di curriculum che non c\'e\' piu\' va nell\'ultimo slot valido', () => {
        const base = castPreparedSlot(prepared(), 1, 0);
        const sc = base.spellcasting!;
        const last = [{ spellId: fb }, { spellId: ml }];
        const shrunk = { ...base, spellcasting: { ...sc, lastPreparedSlots: { 1: last }, spellSlots: { ...sc.spellSlots, 1: { ...sc.spellSlots![1], max: 1 } } } } as Character;
        const r = repeatLastPreparation(shrunk, all, { hasCurriculumSlot: () => true, isCurriculumSpell: id => id === ml });
        expect(getVisiblePreparedSlots(r.character, 1)[0].spellId).toBe(ml);
        expect(r.skipped.map(s => s.spellId)).toContain(fb);
        expect(r.skipped.map(s => s.spellId)).not.toContain(ml);
    });

    it('migrateCharacter tiene l\'istantanea e toglie expended', () => {
        const c = castPreparedSlot(prepared(), 1, 0);
        const dirty = JSON.parse(JSON.stringify(c));
        dirty.spellcasting.lastPreparedSlots[1][0].expended = true;
        const m = migrateCharacter(dirty);
        expect(m.spellcasting!.lastPreparedSlots![1][0].spellId).toBe(fb);
        expect(m.spellcasting!.lastPreparedSlots![1][0].expended).toBeUndefined();
    });

    it('sopravvive a recalculateCharacter', () => {
        const c = castPreparedSlot(prepared(), 1, 0);
        expect(recalculateCharacter(c).spellcasting!.lastPreparedSlots).toEqual(c.spellcasting!.lastPreparedSlots);
    });
});
