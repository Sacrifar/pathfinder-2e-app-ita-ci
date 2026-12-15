import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import {
    getPreparationSource, getPreparableSpellIds, getVisiblePreparedSlots, prepareSpellInSlot, clearPreparedSlot,
    castPreparedSlot, restorePreparedSlot, resetPreparedSlots, migratePreparedSlots, isPreparedCaster,
    combinationPartner, combinationTarget,
} from './preparedSlots';

const spellOf = (n: string) => getSpells().find(s => s.name === n)!;
const idOf = (n: string) => spellOf(n).id;
const rankOf = (id: string) => getSpells().find(s => s.id === id)?.rank;
const cid = (n: string) => getClassIdByName(n) ?? '';

function make(name: string, level: number): Character {
    const c = {
        classId: cid(name), level, feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 16, cha: 16 },
    } as unknown as Character;
    return recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c)));
}

/** Pre-2.2 shape: no preparedSlots */
function legacy(c: Character, patch: Partial<NonNullable<Character['spellcasting']>>): Character {
    const { preparedSlots: _p, ...rest } = c.spellcasting!;
    return { ...c, spellcasting: { ...rest, ...patch } } as Character;
}

describe('bersagli di Combinazione di Incantesimi', () => {
    it('distingue il bersaglio dalle condizioni e dai bersagli aggiuntivi obbligatori', () => {
        for (const [name, type] of Object.entries({
            'Slow': 'creature', 'Duplicate Foe': 'enemy', 'Rude Awakening': 'ally',
            'Metal Reverberation': 'object', 'Heat Metal': 'creature-or-object', 'Hydraulic Push': 'creature-or-object',
            'Stasis': 'creature-or-object', 'Lashing Rope': 'object', 'Unexpected Transposition': 'creature',
            'Lock Item': 'none', 'Tortoise and the Hare': 'none', 'Manifold Lives': 'unknown',
        })) expect(combinationTarget(spellOf(name)), name).toBe(type);
    });

    it('censisce tutti i ranghi fino a 8 con TS o attacco e chiude le voci non riconosciute', () => {
        const counts: Record<string, number> = {};
        const unknown: string[] = [];
        for (const s of getSpells()) {
            if (s.rank > 8 || (!s.save && !s.traits.includes('attack'))) continue;
            const type = combinationTarget(s);
            counts[type] = (counts[type] ?? 0) + 1;
            if (type === 'unknown') unknown.push(s.name);
            if (type === 'none' || type === 'unknown') expect(combinationPartner(s.id, 10)(s), s.name).toBe(false);
        }
        expect(counts, unknown.sort().join(', ')).toEqual({
            creature: 426, enemy: 5, ally: 1, object: 12, 'creature-or-object': 20, none: 304, unknown: 71,
        });
    });
});

describe('prepared slots', () => {
    const fb = idOf('Force Barrage');
    const wiz = () => make('Wizard', 5);

    it('prepare rejects too-high and rank 0 spells, allows duplicates and lower ranks', () => {
        const w = wiz();
        expect(isPreparedCaster(w)).toBe(true);
        const a = prepareSpellInSlot(w, 1, 0, fb, 1);
        const b = prepareSpellInSlot(a, 1, 1, fb, 1);
        expect(getVisiblePreparedSlots(b, 1).map(s => s.spellId)).toEqual([fb, fb, ...Array(getVisiblePreparedSlots(b, 1).length - 2).fill(null)]);
        const c = prepareSpellInSlot(w, 3, 0, fb, 1);
        expect(getVisiblePreparedSlots(c, 3)[0].spellId).toBe(fb);
        expect(prepareSpellInSlot(w, 1, 0, idOf('Fireball'), 3)).toBe(w);
        expect(prepareSpellInSlot(w, 1, 0, 'x', 0)).toBe(w);
    });

    it('cast / restore / reset keep spellSlots.used in sync', () => {
        let w = prepareSpellInSlot(wiz(), 1, 0, fb, 1);
        w = prepareSpellInSlot(w, 1, 1, fb, 1);
        w = castPreparedSlot(w, 1, 0);
        expect(w.spellcasting!.spellSlots[1].used).toBe(1);
        expect(getVisiblePreparedSlots(w, 1)[0].expended).toBe(true);
        expect(castPreparedSlot(w, 1, 0)).toBe(w);
        w = castPreparedSlot(w, 1, 1);
        expect(w.spellcasting!.spellSlots[1].used).toBe(2);
        w = restorePreparedSlot(w, 1, 0);
        expect(w.spellcasting!.spellSlots[1].used).toBe(1);
        expect(getVisiblePreparedSlots(w, 1)[0].expended).toBeFalsy();
        w = resetPreparedSlots(w);
        expect(getVisiblePreparedSlots(w, 1).every(s => !s.expended)).toBe(true);
        w = clearPreparedSlot(prepareSpellInSlot(w, 2, 0, fb, 1), 2, 0);
        expect(getVisiblePreparedSlots(w, 2)[0].spellId).toBeNull();
    });

    it('migration fills slots by rank in order, keeps overflow in knownSpells only', () => {
        const base = wiz();
        const max1 = base.spellcasting!.spellSlots[1].max;
        const ids = getSpells().filter(sp => sp.rank === 1 && !sp.isRitual).slice(0, max1 + 2).map(sp => sp.id);
        const m = migratePreparedSlots(legacy(base, { knownSpells: ids, heightenedSpells: [] }), rankOf);
        const visible = getVisiblePreparedSlots(m, 1).map(s => s.spellId);
        expect(visible).toEqual(ids.slice(0, max1));
        expect(m.spellcasting!.knownSpells).toEqual(ids);
    });

    it('migration moves prepared heightenedSpells into the heightened rank and removes them', () => {
        const base = wiz();
        const m = migratePreparedSlots(legacy(base, { knownSpells: [], heightenedSpells: [{ spellId: fb, heightenedLevel: 3 }] }), rankOf);
        expect(getVisiblePreparedSlots(m, 3)[0].spellId).toBe(fb);
        expect(m.spellcasting!.heightenedSpells).toEqual([]);
        const again = migratePreparedSlots(m, rankOf);
        expect(again).toBe(m);
    });

    it('migration does not apply to spontaneous casters', () => {
        const s = make('Sorcerer', 5);
        const out = migratePreparedSlots(legacy(s, { knownSpells: [fb] }), rankOf);
        expect(out.spellcasting!.preparedSlots).toBeUndefined();
    });

    it('recalculation runs the migration for a legacy prepared caster', () => {
        const base = wiz();
        const r = recalculateCharacter(legacy(base, { knownSpells: [fb], heightenedSpells: [] }));
        expect(getVisiblePreparedSlots(r, 1).some(s => s.spellId === fb)).toBe(true);
    });

    it('level down then up keeps slots beyond max', () => {
        let w = prepareSpellInSlot(wiz(), 3, 0, fb, 1);
        w = prepareSpellInSlot(w, 3, 1, fb, 1);
        const down = recalculateCharacter({ ...w, level: 1 });
        expect(getVisiblePreparedSlots(down, 3)).toHaveLength(0);
        const up = recalculateCharacter({ ...down, level: 5 });
        expect(getVisiblePreparedSlots(up, 3).filter(s => s.spellId === fb)).toHaveLength(2);
    });

    it('preparation source and wizard options', () => {
        expect(getPreparationSource(wiz())).toBe('book');
        expect(getPreparationSource(make('Witch', 3))).toBe('book');
        expect(getPreparationSource(make('Cleric', 3))).toBe('list');
        const fireball = idOf('Fireball');
        const w = { ...wiz(), wizardSpellbook: { spells: [{ spellId: fireball, rank: 1, source: 'curriculum' as const }] } } as Character;
        expect(getPreparableSpellIds(w)).toContain(fireball);
        expect(getPreparableSpellIds(make('Cleric', 3))).toEqual([]);
    });
});

describe('Possibilita miracolosa (Chierico 18)', () => {
    const withFeat = (c: Character): Character => ({ ...c, feats: [{ featId: '7mGMHb7irGKZ0eQo', level: 18, source: 'class' }] } as Character);
    it('designa uno slot di rango >= 3, ne lancia uno spell di rango <= slot-2 e il riposo lo svuota', async () => {
        const m = await import('./preparedSlots');
        const c = withFeat(make('Cleric', 18));
        expect(m.hasMiraculousPossibility(c)).toBe(true);
        expect(m.setMiraculousSlot(c, 2, 0)).toBe(c); // rango < 3: rifiutato
        const held = m.setMiraculousSlot(c, 6, 0);
        expect(m.getMiraculousSlot(held)).toEqual({ rank: 6, index: 0 });
        // una sola designazione: la nuova sostituisce la vecchia
        const moved = m.setMiraculousSlot(held, 5, 1);
        expect(m.getMiraculousSlot(moved)).toEqual({ rank: 5, index: 1 });
        expect(m.getVisiblePreparedSlots(moved, 6)[0].miraculous).toBeFalsy();
        // spell troppo alto rifiutato (rango 6 -> max 4)
        const fireball = idOf('Fireball');
        expect.soft(m.castMiraculousSlot(held, 6, 0, fireball, 3) === held).toBe(true);
        const blessed = { ...held, deityId: 'deity-sarenrae' };
        expect(m.castMiraculousSlot(blessed, 6, 0, fireball, 3)).not.toBe(blessed);
        expect(m.castMiraculousSlot(held, 6, 0, 'x', 5)).toBe(held);
        const cast = m.castMiraculousSlot(held, 6, 0, idOf('Heal'), 1);
        expect(cast.spellcasting!.spellSlots[6].used).toBe(held.spellcasting!.spellSlots[6].used + 1);
        expect(m.getVisiblePreparedSlots(cast, 6)[0]).toEqual({ spellId: idOf('Heal'), miraculous: true, expended: true });
        // ripristino/riposo: lo slot resta designato ma senza incantesimo
        expect(m.getVisiblePreparedSlots(restorePreparedSlot(cast, 6, 0), 6)[0]).toEqual({ spellId: null, miraculous: true });
        expect(m.getVisiblePreparedSlots(resetPreparedSlots(cast), 6)[0]).toEqual({ spellId: null, miraculous: true });
        // annullare la designazione libera lo slot
        expect(m.getMiraculousSlot(m.clearMiraculousSlot(held))).toBeUndefined();
    });
    it('senza il talento non si puo designare', async () => {
        const m = await import('./preparedSlots');
        const c = make('Cleric', 18);
        expect(m.setMiraculousSlot(c, 6, 0)).toBe(c);
    });
});
