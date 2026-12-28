// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getArmor, getShields } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { reconcileCharacterWithOffers } from '../hooks/useAllyEffectsReconcile';
import { acceptAllyOffer } from './allyEffects';
import { equipArmorFromInventory, equipShieldFromInventory } from './defenseEquip';
import { applyEncounterEndEffects, tickTurnEffects } from './turnEffects';
import { getBuffBonus } from './conditionModifiers';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import * as b from './characterStorage';
import { createEmptyCharacter, type Character } from '../types/character';
import { commitCharacterUpdate, prepareCharacterUpdate } from './characterUpdate';

const wizard = (): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/DC1-mago-chierico-L5.json'), 'utf8'));

describe('due finestre sulla stessa scheda', () => {
    let a: typeof b;
    let base: Character;
    const disk = (): Character => JSON.parse(localStorage.getItem(b.CHARACTERS_STORAGE_KEY)!)[0];
    const open = (extra: Partial<Character>) => {
        base = b.upsertCharacter(prepareStoredCharacter({ ...base, ...extra }), { immediate: true });
        a.getLatestCharacter(base.id);
    };
    const saveA = (pg: Character) => a.upsertCharacter(pg, { immediate: true });
    beforeEach(async () => {
        localStorage.clear();
        b._resetCharacterStorageForTests();
        a = await vi.importActual<typeof b>('./characterStorage?altraScheda');
        a._resetCharacterStorageForTests();
        base = JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/O3S4-guerriero-torcia-randello-L5.json'), 'utf8'));
    });
    afterEach(() => {
        a._resetCharacterStorageForTests();
        b._resetCharacterStorageForTests();
        localStorage.clear();
    });

    for (const pending of [false, true]) {
        const race = (first: Character, second: Character) => {
            if (pending) commitCharacterUpdate(second, base);
            saveA(first);
            if (!pending) commitCharacterUpdate(second, base);
            b.flushCharacterStorage();
            expect(b.getSheetConflict()).toEqual({ name: base.name, deleted: false });
            expect(disk()).toEqual(JSON.parse(JSON.stringify(a.getCharacter(base.id))));
        };
        for (const shield of [false, true]) for (const sellFirst of [true, false]) {
            it(`${shield ? 'scudo' : 'armatura'} in vendita e in uso, vende A=${sellFirst}, B in attesa=${pending}`, () => {
                const steel = getShields().find(s => s.name === 'Steel Shield')!;
                const armor = getArmor().find(s => s.name === 'Breastplate')!;
                const item = shield ? steel : armor;
                const instanceId = 'copia';
                open({ equipment: [...base.equipment, { id: item.id, name: item.name, instanceId, bulk: 2 }] });
                const sale = { ...base, equipment: base.equipment.slice(0, -1), currency: { ...base.currency, gp: shield ? 16 : 19 } };
                const wear = shield ? equipShieldFromInventory(base, steel, instanceId) : equipArmorFromInventory(base, armor, instanceId);
                if (sellFirst) race(sale, wear);
                else race(wear, sale);
            });
        }
        it('Monaco e racket da Ladro, B in attesa=' + pending, () => {
            open({ classId: getClassIdByName('Rogue')!, classSpecializationId: undefined });
            race(prepareCharacterUpdate({ ...base, classId: getClassIdByName('Monk')! }), { ...base, classSpecializationId: 'racket_avenger' });
        });
        it('due + uguali sulla torcia, B in attesa=' + pending, () => {
            open({});
            const plus = { ...base, equipment: base.equipment.map(e => e.name === 'Torch' ? { ...e, quantity: 2 } : e) };
            race(plus, plus);
        });
        for (const effect of ['fine turno', 'svuota iniziativa', 'ritiro alleato']) {
            it(effect + ' già applicato, B in attesa=' + pending, () => {
                if (effect === 'fine turno') open({ conditions: [{ id: 'frightened', value: 2 }] });
                if (effect === 'svuota iniziativa') open({ customResources: [{ id: 'x', frequency: 'per-encounter', name: 'X', current: 0, max: 3 }] });
                if (effect === 'ritiro alleato') {
                    open(acceptAllyOffer(base, { key: 'composition:courageous-anthem', kind: 'composition', fromUid: 'kyra', fromName: 'Kyra', rounds: 1 }));
                    expect(getBuffBonus(base.buffs, 'attack')).toBe(1);
                }
                const next = () => effect === 'fine turno' ? tickTurnEffects(base)
                    : effect === 'svuota iniziativa' ? { ...applyEncounterEndEffects(base), lastInitiativeClear: { sessionCode: 'ABC', initiativeClearedAt: 123 } }
                    : reconcileCharacterWithOffers(base, { offers: [], unconfirmed: [], freshUids: ['kyra'] });
                const writes = b.getSuccessfulSaveCount();
                if (pending) commitCharacterUpdate(next(), base, 'automatic');
                saveA(prepareCharacterUpdate(next()));
                if (!pending) commitCharacterUpdate(next(), base, 'automatic');
                b.flushCharacterStorage();
                if (effect === 'fine turno') expect(disk().conditions[0].value).toBe(1);
                if (effect === 'svuota iniziativa') expect(disk().customResources[0].current).toBe(3);
                if (effect === 'ritiro alleato') expect(getBuffBonus(disk().buffs, 'attack')).toBe(0);
                expect(b.getSheetConflict()).toBeNull();
                expect(b.getSuccessfulSaveCount()).toBe(writes);
            });
        }
    }

    for (const [name, left, right] of [
        ['stirpe e retaggio', { ancestryId: 'altra' }, { heritageId: 'nuovo' }],
        ['background e scelta', { backgroundId: 'altro' }, { backgroundChoice: 'segno' }],
        ['divinità e dominio', { deityId: 'altra' }, { clericDomains: ['sun'] }],
        ['compagno e stato', { pets: [] }, { minionStates: { gatto: { ticks: ['a'] } } }],
        ['PF e condizioni', { hitPoints: { current: 0 } }, { conditions: [{ id: 'dying', value: 1 }] }],
        ['inventario e CA', { equipment: [] }, { armorClass: { acBonus: 4 } }],
        ['inventario e munizioni', { equipment: [] }, { loadedAmmo: { arco: 'freccia' } }],
        ['preparazione e libro', { spellcasting: {} }, { wizardSpellbook: {} }],
    ] as const) {
        it('campi collegati, ' + name, () => {
            const start = { ...base, pets: [{ id: 'gatto' }] } as Character;
            const diskCopy = { ...start, ...left } as Character;
            expect(b.mergeSheetChanges(start, { ...start, ...right } as Character, diskCopy) === diskCopy).toBe(true);
            expect(b.getSheetConflict()).not.toBeNull();
        });
    }

    for (const first of [true, false]) for (const both of [true, false]) {
        it(`turno e torcia nello stesso timer, prima il turno=${first}, + anche in A=${both}`, () => {
            open({ conditions: [{ id: 'frightened', value: 2 }] });
            const plus = (pg: Character) => ({ ...pg, equipment: pg.equipment.map(e => e.name === 'Torch' ? { ...e, quantity: 2 } : e) });
            const mid = first ? commitCharacterUpdate(tickTurnEffects(base), base, 'automatic')! : commitCharacterUpdate(plus(base), base)!;
            if (first) commitCharacterUpdate(plus(mid), mid);
            else commitCharacterUpdate(tickTurnEffects(mid), mid, 'automatic');
            saveA(prepareCharacterUpdate(tickTurnEffects(both ? plus(base) : base)));
            b.flushCharacterStorage();
            expect(!!b.getSheetConflict()).toBe(both);
            expect(disk().conditions[0].value).toBe(1);
            expect(disk().equipment.find(e => e.name === 'Torch')?.quantity).toBe(2);
        });
    }

    it('il turno non nasconde due riduzioni manuali uguali di Spaventato', () => {
        open({ conditions: [{ id: 'frightened', value: 3 }] });
        const manual = { ...base, conditions: [{ id: 'frightened', value: 2 }] };
        const mid = commitCharacterUpdate(manual, base)!;
        commitCharacterUpdate(tickTurnEffects(mid), mid, 'automatic');
        saveA(prepareCharacterUpdate(tickTurnEffects(manual)));
        b.flushCharacterStorage();
        expect(disk().conditions[0].value).toBe(1);
        expect(b.getSheetConflict()).not.toBeNull();
    });

    it('dopo la fusione ricalcola Arcano prima di scrivere su disco e nel cloud', () => {
        open({});
        const save = vi.fn(async (_pg: Character) => {});
        b.setCloudSynchronizer({ save, delete: async () => {} });
        commitCharacterUpdate({ ...base, notes: 'B' }, base);
        saveA({ ...base, manualSkillTraining: ['Arcana'] });
        b.flushCharacterStorage();
        expect(disk().notes).toBe('B');
        expect(disk().skills.find(s => s.name === 'Arcana')?.proficiency).toBe('trained');
        expect(save.mock.calls.map(([pg]) => JSON.parse(JSON.stringify(pg)))).toEqual([disk()]);
    });
});

describe('sequenza di salvataggio della scheda', () => {
    beforeEach(() => {
        localStorage.clear();
        b._resetCharacterStorageForTests();
    });
    afterEach(() => {
        localStorage.clear();
        b._resetCharacterStorageForTests();
    });

    it('un personaggio nuovo ancora vuoto si vede ma non si salva', () => {
        const blank = createEmptyCharacter();
        const shown = commitCharacterUpdate(blank);
        expect(shown.id).toBe(blank.id);
        expect(b.getCharacter(blank.id)).toBeFalsy();
    });

    it('con la prima scelta si salva, e da lì anche se torna vuoto', () => {
        const chosen = commitCharacterUpdate({ ...createEmptyCharacter(), classId: wizard().classId });
        expect(b.getCharacter(chosen.id)?.classId).toBe(wizard().classId);
        const emptied = commitCharacterUpdate({ ...chosen, classId: '' });
        expect(b.getCharacter(emptied.id)?.classId).toBe('');
    });

    it('la scheda mostrata porta la stessa data di quella salvata', () => {
        const first = commitCharacterUpdate(wizard());
        const second = commitCharacterUpdate({ ...first, name: 'Altro nome' });
        expect(second.updatedAt).toBe(b.getCharacter(second.id)!.updatedAt);
        expect(second.updatedAt).not.toBe(first.updatedAt);
    });

    it('salendo di livello gli slot si aggiornano, e non tocca la scheda ricevuta', () => {
        const before = wizard();
        expect(before.spellcasting?.spellSlots[4]).toBeUndefined();
        expect(before.secondarySpellcasting?.spellSlots[4]).toBeUndefined();
        const input = { ...before, level: 7 };
        const copy = structuredClone(input);
        const after = prepareCharacterUpdate(input);
        expect(after.spellcasting?.spellSlots[4]).toEqual({ max: 2, used: 0 });
        expect(after.secondarySpellcasting?.spellSlots[4]).toEqual({ max: 2, used: 0 });
        expect(input).toEqual(copy);
    });
});
