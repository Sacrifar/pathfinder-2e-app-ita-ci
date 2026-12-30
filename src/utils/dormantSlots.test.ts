/**
 * Lotto L9, giro 2: lo stato speso non torna pieno cambiando livello (slot parcheggiati in dormantSlotsUsed,
 * PF in hitPoints.dormantCurrent) e un riposo lo azzera. Regole: decisione utente 2026-11-13.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getConditions } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { resetSpellSlotUsage } from './spellcastingInitializer';
import { restoreSheetSpellSlots } from './mobileSheetUpdates';
import { applyLongRestToHitPoints } from './longRest';
import { MAX_STATE_FIXTURES } from './__fixtures__/maxState';
import { parkSlotUses } from './dormantSlots';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { prepareCharacterUpdate } from './characterUpdate';
import { castPreparedSlot, getVisiblePreparedSlots, prepareSpellInSlot, restorePreparedSlot } from './preparedSlots';
import { processApparitionSpellcasting } from './animistApparitionCasting';
import { getClassIdByName } from '../data/classMetadata';

const roundTrip = (c: Character): Character => JSON.parse(JSON.stringify(c));
const goTo = (c: Character, level: number) => recalculateCharacter({ ...roundTrip(c), level });
const withUsed = (c: Character, rank: number, used: number): Character => ({
    ...c, spellcasting: { ...c.spellcasting!, spellSlots: { ...c.spellcasting!.spellSlots, [rank]: { ...c.spellcasting!.spellSlots[rank], used } } },
});
const usedAt = (c: Character, rank: number) => c.spellcasting?.spellSlots[rank]?.used;

describe('parkSlotUses (puro)', () => {
    it('rango assente: parcheggia; ritorno: ripristina limitato al massimo', () => {
        const down = parkSlotUses({ 3: { max: 2, used: 2 } }, undefined, { 1: { max: 3, used: 0 } });
        expect(down.dormant).toEqual({ 3: 2 });
        const up = parkSlotUses({ 1: { max: 3, used: 0 } }, down.dormant, { 1: { max: 3, used: 0 }, 3: { max: 1, used: 0 } });
        expect(up.spellSlots[3].used).toBe(1);
        expect(up.dormant).toEqual({ 3: 2 });
    });
    it('valore parcheggiato non piu` fedele (slot cambiati dal giocatore): scartato', () => {
        const up = parkSlotUses({ 2: { max: 2, used: 1 } }, { 2: 3 }, { 2: { max: 4, used: 1 } });
        expect(up.spellSlots[2].used).toBe(1);
        expect(up.dormant).toEqual({});
    });
});

describe('Mago: slot di rango 3 spesi, scende e risale', () => {
    const wizard = () => {
        const w = MAX_STATE_FIXTURES.wizard();
        return withUsed(w, 3, w.spellcasting!.spellSlots[3].max);
    };

    it('(punto 1) riposo a livello basso poi risalita: rango 3 con used 0 (riposo desktop e "ripristina slot" mobile)', () => {
        const w = wizard();
        expect(usedAt(w, 3)).toBeGreaterThan(0);
        const down = goTo(w, 4);
        expect(down.spellcasting?.spellSlots[3]).toBeUndefined();
        expect(down.spellcasting?.dormantSlotsUsed?.[3]).toBe(usedAt(w, 3));
        for (const rest of [resetSpellSlotUsage, restoreSheetSpellSlots]) {
            const rested = rest(down);
            expect(rested.spellcasting?.dormantSlotsUsed).toBeUndefined();
            expect(usedAt(goTo(rested, w.level), 3)).toBe(0);
        }
    });

    it('senza riposo gli slot restano spesi, anche dopo un salvataggio JSON', () => {
        const w = wizard();
        expect(usedAt(goTo(goTo(w, 4), w.level), 3)).toBe(usedAt(w, 3));
    });

    it('(punto 4) calo parziale del massimo: l\'eccedenza e` parcheggiata e torna', () => {
        const w = MAX_STATE_FIXTURES.wizard();
        // cerca un rango il cui massimo cala senza arrivare a 0 scendendo di livello
        let found: { rank: number; hi: number; lo: number; max: number } | undefined;
        for (let lo = w.level - 1; lo >= 1 && !found; lo--) {
            const low = goTo(w, lo);
            for (const [r, slot] of Object.entries(w.spellcasting!.spellSlots)) {
                const lowMax = low.spellcasting?.spellSlots[Number(r)]?.max ?? 0;
                if (lowMax > 0 && lowMax < slot.max) found = { rank: Number(r), hi: w.level, lo, max: slot.max };
            }
        }
        expect(found).toBeDefined();
        const full = withUsed(w, found!.rank, found!.max);
        const down = goTo(full, found!.lo);
        expect(usedAt(down, found!.rank)).toBe(down.spellcasting!.spellSlots[found!.rank].max);
        expect(usedAt(goTo(down, found!.hi), found!.rank)).toBe(found!.max);
        // dopo un riposo a livello basso: libero
        expect(usedAt(goTo(resetSpellSlotUsage(down), found!.hi), found!.rank)).toBe(0);
    });
});

it('Mago di scuola: quattro lanci, livello 1, riapertura e risalita non restituiscono lo slot del curriculum', () => {
    let c = MAX_STATE_FIXTURES.wizard();
    const level = c.level;
    const spell = getVisiblePreparedSlots(c, 1)[0].spellId!;
    expect(c.spellcasting!.spellSlots[1]).toEqual({ max: 4, used: 1 });
    for (let i = 1; i < 4; i++) {
        c = prepareCharacterUpdate(castPreparedSlot(prepareSpellInSlot(c, 1, i, spell, 1), 1, i));
    }
    expect(usedAt(c, 1)).toBe(4);
    const low = prepareCharacterUpdate({ ...c, level: 1 });
    expect(low.spellcasting?.dormantSlotsUsed?.[1]).toBe(4);
    const opened = prepareStoredCharacter(roundTrip(low));
    expect.soft(opened.spellcasting?.spellSlots[1]).toEqual({ max: 3, used: 3 });
    expect.soft(opened.spellcasting?.dormantSlotsUsed?.[1]).toBe(4);
    const up = prepareCharacterUpdate({ ...opened, level });
    expect.soft(up.spellcasting?.spellSlots[1]).toEqual({ max: 4, used: 4 });
    expect(getVisiblePreparedSlots(up, 1).filter(s => s.expended)).toHaveLength(4);
    expect(usedAt(goTo(resetSpellSlotUsage(opened), level), 1)).toBe(0);
});

it('ripristinare la prima preparazione lascia spesa la quarta sospesa, anche con posti intermedi liberi', () => {
    for (const indexes of [[1, 2, 3], [3]]) {
        let c = MAX_STATE_FIXTURES.wizard();
        const spell = getVisiblePreparedSlots(c, 1)[0].spellId!;
        for (const i of indexes) c = prepareCharacterUpdate(castPreparedSlot(prepareSpellInSlot(c, 1, i, spell, 1), 1, i));
        const low = prepareStoredCharacter(roundTrip(prepareCharacterUpdate({ ...c, level: 1 })));
        const restored = prepareCharacterUpdate(restorePreparedSlot(low, 1, 0));
        const up = prepareCharacterUpdate({ ...prepareStoredCharacter(roundTrip(restored)), level: c.level });
        for (const [sheet, count] of [[low, indexes.length], [restored, indexes.length - 1], [up, indexes.length]] as const) {
            expect(getVisiblePreparedSlots(sheet, 1).filter(s => s.expended)).toHaveLength(count);
            expect.soft(usedAt(sheet, 1)).toBe(count);
        }
        expect(usedAt(goTo(resetSpellSlotUsage(restored), c.level), 1)).toBe(0);
    }
});

describe('Dedica di incantatore (Guerriero con Wizard Dedication + Basic Wizard Spellcasting)', () => {
    const featId = (name: string) => getFeats().find(f => f.name === name)!.id;
    const fighter = () => recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 6,
        feats: [['Wizard Dedication', 2], ['Basic Wizard Spellcasting', 4]].map(([n, level]) => ({ featId: featId(n as string), level, source: 'class' })),
    } as unknown as Character);

    it('(punto 3) slot di rango 2 speso, scende a L5 e risale: resta speso; un riposo a L5 lo libera', () => {
        const f = fighter();
        expect(f.spellcasting?.spellSlots[2]?.max).toBeGreaterThan(0);
        const spent = withUsed(f, 2, f.spellcasting!.spellSlots[2].max);
        const down = goTo(spent, 5);
        expect(down.spellcasting?.spellSlots[2]?.max ?? 0).toBe(0);
        expect(usedAt(goTo(down, 6), 2)).toBe(f.spellcasting!.spellSlots[2].max);
        expect(usedAt(goTo(resetSpellSlotUsage(down), 6), 2)).toBe(0);
    });
});

describe('Giro 3', () => {
    const featId = (name: string) => getFeats().find(f => f.name === name)!.id;
    const feat = (name: string, level: number) => ({ featId: featId(name), level, source: 'class' as const });

    it('(punto 1) dedica tolta e sostituita da un\'altra: gli slot spesi non passano alla nuova', () => {
        const f = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 6,
            feats: [feat('Wizard Dedication', 2), feat('Basic Wizard Spellcasting', 4)],
        } as unknown as Character);
        let spent = f;
        for (const r of [1, 2]) spent = withUsed(spent, r, f.spellcasting!.spellSlots[r].max);
        expect(usedAt(spent, 1)).toBeGreaterThan(0);
        // due passi: dedica tolta, poi presa un'altra
        const none = recalculateCharacter({ ...roundTrip(spent), feats: [] });
        const sorcerer = recalculateCharacter({ ...roundTrip(none), feats: [feat('Sorcerer Dedication', 2), feat('Basic Sorcerer Spellcasting', 4)] });
        expect(sorcerer.spellcasting?.spellSlots[1]?.max).toBeGreaterThan(0);
        expect(usedAt(sorcerer, 1)).toBe(0);
        expect(usedAt(sorcerer, 2)).toBe(0);
        // un solo passo: sostituzione diretta
        const direct = recalculateCharacter({ ...roundTrip(spent), feats: [feat('Sorcerer Dedication', 2), feat('Basic Sorcerer Spellcasting', 4)] });
        expect(usedAt(direct, 1)).toBe(0);
        expect(usedAt(direct, 2)).toBe(0);
        // la stessa dedica che torna: gli slot spesi tornano
        const back = recalculateCharacter({ ...roundTrip(none), feats: [feat('Wizard Dedication', 2), feat('Basic Wizard Spellcasting', 4)] });
        expect(usedAt(back, 2)).toBe(f.spellcasting!.spellSlots[2].max);
    });

    it('(punto 2) il riposo libera anche gli slot delle dediche, attive o parcheggiate (desktop e mobile)', () => {
        const wiz = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 4,
            feats: [feat('Cleric Dedication', 2), feat('Basic Cleric Spellcasting', 4)],
        } as unknown as Character);
        const entry = wiz.spellcasting!.archetypeEntry!;
        expect(entry.spellSlots[1].max).toBeGreaterThan(0);
        const spentEntry = { ...wiz, spellcasting: { ...wiz.spellcasting!, archetypeEntry: { ...entry, knownSpells: entry.knownSpells.length ? entry.knownSpells : ['x'],
            spellSlots: { ...entry.spellSlots, 1: { ...entry.spellSlots[1], used: entry.spellSlots[1].max } } } } };
        const down = goTo(spentEntry, 1);
        const parked = down.spellcasting!.dormantArchetypeEntries?.[0];
        expect(parked?.spellSlots[1]?.used).toBe(entry.spellSlots[1].max);
        for (const rest of [resetSpellSlotUsage, restoreSheetSpellSlots]) {
            const rested = rest(down);
            expect(rested.spellcasting!.dormantArchetypeEntries?.[0]?.spellSlots[1]?.used).toBe(0);
            expect(goTo(rested, 4).spellcasting!.archetypeEntry?.spellSlots[1]?.used).toBe(0);
            // riposo a L4 con la dedica attiva
            expect(rest(spentEntry).spellcasting!.archetypeEntry?.spellSlots[1]?.used).toBe(0);
        }
    });

    const cleric = () => recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Cleric')!.id, level: 5 } as unknown as Character);
    const fontUsed = (c: Character) => c.spellcasting?.restrictedSlots?.find(s => s.source === 'divine-font')?.used;
    const withFontUsed = (c: Character, used: number): Character => ({
        ...c, spellcasting: { ...c.spellcasting!, restrictedSlots: c.spellcasting!.restrictedSlots!.map(s => s.source === 'divine-font' ? { ...s, used } : s) },
    });

    it('(punto 3) Fonte Divina 5/5 spesi: L4 poi L5 = 5/5; il riposo li libera anche da parcheggiati', () => {
        const c = cleric();
        const font = c.spellcasting!.restrictedSlots!.find(s => s.source === 'divine-font')!;
        expect(font.max).toBe(5);
        const spent = withFontUsed(c, 5);
        const down = goTo(spent, 4);
        expect(fontUsed(down)).toBe(4);
        expect(fontUsed(goTo(down, 5))).toBe(5);
        expect(fontUsed(goTo(roundTrip(down), 5))).toBe(5);
        for (const rest of [resetSpellSlotUsage, restoreSheetSpellSlots]) {
            const rested = rest(down);
            expect(rested.spellcasting?.dormantRestrictedUsed).toBeUndefined();
            expect(fontUsed(goTo(rested, 5))).toBe(0);
        }
        // l'utente ripristina un solo slot a L4: il valore parcheggiato non e` piu` fedele e decade
        const fixed = withFontUsed(down, 3);
        expect(fontUsed(goTo(fixed, 5))).toBe(3);
    });

    it('(punto 3) Animista: rango di slot dell\'apparizione perso e riguadagnato = spesi uguali', () => {
        const animist = (level: number) => ({
            level, classId: getClassIdByName('Animist'), feats: [], animistApparitions: { boundApparitions: ['crafter-in-the-vault', 'impostor-in-hidden-places'] },
            spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: { 1: { max: 1, used: 0 } }, knownSpells: [] },
        } as unknown as Character);
        // livello 14: il rango 4 ha 2 slot da apparizione (tabella "+": 2 nei ranghi bassi dal 10°)
        const hi = processApparitionSpellcasting(animist(14));
        const e = hi.spellcasting!.apparitionEntry!;
        expect(e.spellSlots[4].max).toBe(2);
        const spent = { ...hi, spellcasting: { ...hi.spellcasting!, apparitionEntry: { ...e, spellSlots: { ...e.spellSlots, 4: { max: 2, used: 2 } } } } };
        const down = processApparitionSpellcasting({ ...spent, level: 4 });
        expect(down.spellcasting!.apparitionEntry!.spellSlots[4]).toBeUndefined();
        const up = processApparitionSpellcasting({ ...roundTrip(down), level: 14 });
        expect(up.spellcasting!.apparitionEntry!.spellSlots[4].used).toBe(2);
        const rested = restoreSheetSpellSlots(down);
        expect(rested.spellcasting!.apparitionEntry!.dormantSlotsUsed).toBeUndefined();
        expect(processApparitionSpellcasting({ ...rested, level: 14 }).spellcasting!.apparitionEntry!.spellSlots[4].used).toBe(0);
    });
});

describe('PF', () => {
    it('(punto 2) 23/68 -> livello 1 -> riposo lungo -> livello 6 = 68/68', () => {
        const c = MAX_STATE_FIXTURES.champion();
        expect(c.hitPoints.current).toBe(23);
        const down = goTo(c, 1);
        expect(down.hitPoints.dormantCurrent).toBe(23);
        const rested = { ...down, hitPoints: applyLongRestToHitPoints(down.hitPoints, down.abilityScores.con, down.level) };
        expect('dormantCurrent' in rested.hitPoints).toBe(false);
        const up = goTo(rested, c.level);
        expect(up.hitPoints.current).toBe(up.hitPoints.max);
    });

    it('(punto 5) Risucchiato non parcheggia i PF: 60/max -> clamp -> tolta la condizione torna il comportamento di prima', () => {
        const base = MAX_STATE_FIXTURES.champion();
        const drained = getConditions().find(x => x.name === 'Drained');
        expect(drained).toBeDefined();
        const hurt = recalculateCharacter({ ...base, hitPoints: { ...base.hitPoints, current: base.hitPoints.max - 8 } });
        const withDrain = recalculateCharacter({ ...hurt, conditions: [{ id: drained!.id, name: 'Drained', value: 2 }] } as unknown as Character);
        expect(withDrain.hitPoints.max).toBeLessThan(hurt.hitPoints.max);
        expect(withDrain.hitPoints.dormantCurrent).toBeUndefined();
        const cleared = recalculateCharacter({ ...withDrain, conditions: [] });
        expect(cleared.hitPoints.dormantCurrent).toBeUndefined();
        expect(cleared.hitPoints.max).toBe(hurt.hitPoints.max);
    });
});
