import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import type { LoadedSpell } from '../data/pf2e-loader';
import { castMiraculousSlot, getPreparationSource, prepareAltSpellInSlot, prepareSpellInSlot } from './preparedSlots';
import { getSecondSpellMode } from './wizardBond';
import { getDeityClericSpellNames } from './classSpellExtras';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import type { ArchetypeSpellcastingEntry } from '../types/character';
import {
    RANK_OPEN_KEY, VARIANT_ACTIONS_KEY, readVariantActions, writeVariantActions, addBrowserSpellTo, addHeightenedVersionOf, consumeRestrictedSlotOf, defaultRankOpen, findArchetypeEntry, readRankChoices, removeArchetypeSpellOf,
    removeHeightenedVersionOf, repeatPreparationOf, restoreRestrictedSlotOf, setArchetypeSpellRankOf, toggleArchetypeSlotOf, updateArchetypeEntryOf, writeRankChoices,
} from './spellsPanelState';

const entry = (slug: string, extra: Partial<ArchetypeSpellcastingEntry> = {}): ArchetypeSpellcastingEntry => ({
    archetypeSlug: slug, archetype: slug, tradition: 'divine', keyAbility: 'wis', cantrips: 2, knownSpells: ['a', 'b'], spellRanks: { a: 3 },
    spellSlots: { 1: { max: 2, used: 0 } },
    ...extra,
} as ArchetypeSpellcastingEntry);

const withSpellcasting = (spellcasting: Record<string, unknown>): Character =>
    ({ ...createEmptyCharacter(), spellcasting: { tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: [], ...spellcasting } }) as Character;

describe('spellsPanelState: ranghi aperti', () => {
    // ambiente node: uno storage finto, ripristinato a fine prova
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => { store.set(k, v); },
            removeItem: (k: string) => { store.delete(k); },
        });
    });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('senza scelta: tutto aperto fino al 10, poi solo il rango più alto (e il 9 se il più alto è il 10)', () => {
        expect(defaultRankOpen(1, 10, 5)).toBe(true);
        expect(defaultRankOpen(1, 11, 5)).toBe(false);
        expect(defaultRankOpen(5, 11, 5)).toBe(true);
        expect(defaultRankOpen(0, 20, 10)).toBe(true);
        expect(defaultRankOpen(9, 20, 10)).toBe(true);
        expect(defaultRankOpen(8, 20, 10)).toBe(false);
    });

    it('scrive e rilegge per personaggio, scarta i valori non booleani e un id vuoto', () => {
        writeRankChoices('pg1', { r1: true, r2: false });
        writeRankChoices('', { x: true });
        expect(readRankChoices('pg1')).toEqual({ r1: true, r2: false });
        expect(readRankChoices('pg2')).toEqual({});
        localStorage.setItem(RANK_OPEN_KEY, JSON.stringify({ pg1: { ok: true, bad: 3 }, pg3: [1] }));
        expect(readRankChoices('pg1')).toEqual({ ok: true });
        expect(readRankChoices('pg3')).toEqual({});
        localStorage.setItem(RANK_OPEN_KEY, '{non json');
        expect(readRankChoices('pg1')).toEqual({});
    });

    it('le azioni scelte (Harm «3 az.», QA giro H riga 10) si ricordano per personaggio e sopravvivono allo smontaggio della tab', () => {
        writeVariantActions('pg1', { 'harm:other': 3 });
        writeVariantActions('', { x: 2 });
        expect(readVariantActions('pg1')).toEqual({ 'harm:other': 3 });
        expect(readVariantActions('pg2')).toEqual({});
        // valori non validi e forme sbagliate scartati
        localStorage.setItem(VARIANT_ACTIONS_KEY, JSON.stringify({ pg1: { a: 2, b: 7, c: 'x' }, pg3: [1] }));
        expect(readVariantActions('pg1')).toEqual({ a: 2 });
        expect(readVariantActions('pg3')).toEqual({});
        localStorage.setItem(VARIANT_ACTIONS_KEY, '{non json');
        expect(readVariantActions('pg1')).toEqual({});
    });
});

describe('spellsPanelState: versioni potenziate', () => {
    it('aggiunge una volta sola e toglie', () => {
        const base = withSpellcasting({});
        const once = addHeightenedVersionOf(base, 's', 4)!;
        expect(once.spellcasting!.heightenedSpells).toEqual([{ spellId: 's', heightenedLevel: 4 }]);
        expect(addHeightenedVersionOf(once, 's', 4)).toBeUndefined();
        expect(removeHeightenedVersionOf(once, 's', 4).spellcasting!.heightenedSpells).toEqual([]);
    });
});

describe('spellsPanelState: ripeti ultima preparazione', () => {
    const cleric = (extra: Record<string, unknown>) =>
        ({ ...withSpellcasting({ spellcastingType: 'prepared', tradition: 'divine', ...extra }), classId: getClassIdByName('Cleric')! }) as Character;
    const spells: Record<string, unknown> = { a: { id: 'a', name: 'Alpha', nameIt: 'Alfa', rank: 1 }, b: { id: 'b', name: 'Beta', nameIt: 'Bèta', rank: 1 } };
    const resolve = (id: string) => spells[id] as LoadedSpell | undefined;

    it('ripristina quel che c\'e\' e nomina («nome (rango)», in italiano se serve) cio\' che non entra o non si trova', () => {
        const c = cleric({
            spellSlots: { 1: { max: 1, used: 0 } },
            preparedSlots: { 1: [{ spellId: null }] },
            lastPreparedSlots: { 1: [{ spellId: 'a' }, { spellId: 'b' }, { spellId: 'zz' }] },
        });
        const it = repeatPreparationOf(c, resolve, 'it');
        expect(it.character.spellcasting!.preparedSlots![1][0].spellId).toBe('a');
        expect(it.names).toEqual(['Bèta (1)', 'zz (1)']);
        expect(repeatPreparationOf(c, resolve, 'en').names).toEqual(['Beta (1)', 'zz (1)']);
    });

    it('senza una preparazione salvata non cambia nulla', () => {
        const c = cleric({ spellSlots: { 1: { max: 1, used: 0 } } });
        const r = repeatPreparationOf(c, resolve, 'en');
        expect(r.character).toBe(c);
        expect(r.names).toEqual([]);
    });
});

describe('spellsPanelState: slot ristretti', () => {
    const c = withSpellcasting({ restrictedSlots: [{ source: 'divine-font', rank: 1, max: 2, used: 1, allowed: ['heal'] }] });

    it('spende e ripristina entro i limiti', () => {
        expect(consumeRestrictedSlotOf(c, 0)!.spellcasting!.restrictedSlots![0].used).toBe(2);
        expect(consumeRestrictedSlotOf(consumeRestrictedSlotOf(c, 0)!, 0)).toBeUndefined();
        expect(restoreRestrictedSlotOf(c, 0)!.spellcasting!.restrictedSlots![0].used).toBe(0);
        expect(restoreRestrictedSlotOf(restoreRestrictedSlotOf(c, 0)!, 0)).toBeUndefined();
        expect(consumeRestrictedSlotOf(c, 5)).toBeUndefined();
    });
});

describe('spellsPanelState: aggiunta dal browser', () => {
    const ctx = { activeSubTab: 'class', browserTarget: 'class' as const, browserArchetypeSlug: null, slotMode: false, browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null };
    const spell = { id: 's1', name: 'Fireball', rank: 3 };

    it('un repertorio spontaneo senza slot rifiuta il rango 3 anche per un incantesimo fuori catalogo', () => {
        const c = withSpellcasting({ spellcastingType: 'spontaneous' });
        expect(addBrowserSpellTo(c, spell, ctx)).toBe(c);
    });

    it('tab rituali: aggiunge ai rituali una volta sola', () => {
        const c = withSpellcasting({});
        const once = addBrowserSpellTo(c, spell, { ...ctx, activeSubTab: 'rituals' });
        expect(once.spellcasting!.rituals).toEqual(['s1']);
        expect(addBrowserSpellTo(once, spell, { ...ctx, activeSubTab: 'rituals' }).spellcasting!.rituals).toEqual(['s1']);
    });

    it('bersaglio archetipo: aggiunge alla voce giusta, senza duplicati', () => {
        const c = withSpellcasting({ archetypeEntry: entry('cleric') });
        const next = addBrowserSpellTo(c, spell, { ...ctx, browserTarget: 'archetype', browserArchetypeSlug: 'cleric' });
        expect(next.spellcasting!.archetypeEntry!.knownSpells).toEqual(['a', 'b', 's1']);
        expect(addBrowserSpellTo(next, spell, { ...ctx, browserTarget: 'archetype', browserArchetypeSlug: 'cleric' }).spellcasting!.archetypeEntry!.knownSpells).toEqual(['a', 'b', 's1']);
    });

    it('slot preparato: uguale a prepareSpellInSlot / prepareAltSpellInSlot (combinazione o no) / castMiraculousSlot', () => {
        const c = withSpellcasting({ preparedSlots: {} });
        const slot = { ...ctx, slotMode: true, browserSlotRank: 3, browserSlotIndex: 0 };
        expect(addBrowserSpellTo(c, spell, slot)).toEqual(prepareSpellInSlot(c, 3, 0, 's1', 3));
        expect(addBrowserSpellTo(c, spell, { ...slot, browserSlotAlt: true, altMode: 'combination' })).toEqual(prepareAltSpellInSlot(c, 3, 0, 's1', 3, true, getSecondSpellMode));
        expect(addBrowserSpellTo(c, spell, { ...slot, browserSlotAlt: true, altMode: null })).toEqual(prepareAltSpellInSlot(c, 3, 0, 's1', 3, false, getSecondSpellMode));
        expect(addBrowserSpellTo(c, spell, { ...slot, browserMiraculous: true })).toEqual(castMiraculousSlot(c, 3, 0, 's1', 3, getDeityClericSpellNames));
    });

    it('libro (Mago): uno spell fuori dal repertorio con la lista completa viene anche imparato, uno già nel repertorio no', () => {
        const wizard = { ...withSpellcasting({ knownSpells: ['s2'], preparedSlots: {} }), classId: getClassIdByName('Wizard')! } as Character;
        const slot = { ...ctx, slotMode: true, browserSlotRank: 3, browserSlotIndex: 0 };
        expect(getPreparationSource(wizard)).toBe('book');
        const outside = addBrowserSpellTo(wizard, spell, slot);
        expect(outside.spellcasting!.knownSpells).toEqual(['s2', 's1']);
        const inside = addBrowserSpellTo(wizard, { id: 's2', name: 'Other', rank: 1 }, { ...slot, browserSlotRank: 1 });
        expect(inside.spellcasting!.knownSpells).toEqual(['s2']);
    });

    it('incantesimi noti (caso base): mai due volte lo stesso', () => {
        const c = withSpellcasting({ knownSpells: ['x'] });
        const next = addBrowserSpellTo(c, spell, ctx);
        expect(next.spellcasting!.knownSpells).toEqual(['x', 's1']);
        expect(addBrowserSpellTo(next, spell, ctx).spellcasting!.knownSpells).toEqual(['x', 's1']);
    });
});

describe('spellsPanelState: incantesimi d\'archetipo', () => {
    const c = withSpellcasting({ archetypeEntry: entry('cleric'), archetypeEntries: [entry('wizard')] });

    it('findArchetypeEntry trova per slug e ripiega sul primo', () => {
        expect(findArchetypeEntry(c, 'wizard')!.archetypeSlug).toBe('wizard');
        expect(findArchetypeEntry(c, 'altro')!.archetypeSlug).toBe('cleric');
        expect(findArchetypeEntry(createEmptyCharacter() as Character, null)).toBeUndefined();
    });

    it('updateArchetypeEntryOf cambia solo la voce giusta', () => {
        const next = updateArchetypeEntryOf(c, 'wizard', e => ({ ...e, cantrips: 9 }));
        expect(next.spellcasting!.archetypeEntries![0].cantrips).toBe(9);
        expect(next.spellcasting!.archetypeEntry!.cantrips).toBe(2);
    });

    it('slot: icona libera spende, usata ripristina, rango senza slot niente', () => {
        const e = c.spellcasting!.archetypeEntry!;
        const spent = toggleArchetypeSlotOf(c, e, 1, true)!;
        expect(spent.spellcasting!.archetypeEntry!.spellSlots[1].used).toBe(1);
        const back = toggleArchetypeSlotOf(spent, spent.spellcasting!.archetypeEntry!, 1, false)!;
        expect(back.spellcasting!.archetypeEntry!.spellSlots[1].used).toBe(0);
        expect(toggleArchetypeSlotOf(c, e, 4, true)).toBeUndefined();
    });

    it('rimuove un incantesimo con il suo rango e imposta o toglie il rango potenziato', () => {
        const e = c.spellcasting!.archetypeEntry!;
        const removed = removeArchetypeSpellOf(c, e, 'a').spellcasting!.archetypeEntry!;
        expect(removed.knownSpells).toEqual(['b']);
        expect(removed.spellRanks).toEqual({});
        const raised = setArchetypeSpellRankOf(c, e, { id: 'b', rank: 1 }, 3).spellcasting!.archetypeEntry!;
        expect(raised.spellRanks).toEqual({ a: 3, b: 3 });
        const cleared = setArchetypeSpellRankOf(c, e, { id: 'a', rank: 3 }, 3).spellcasting!.archetypeEntry!;
        expect(cleared.spellRanks).toEqual({});
    });
});
