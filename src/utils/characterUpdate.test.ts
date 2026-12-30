// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getArmor, getShields } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createAnimalCompanion } from '../data/pets';
import { chooseCompanionType } from './animalCompanion';
import { classCompanionPets, markCompanionsSeparate } from './classCompanionPets';
import { COMPANION_FEAT_IDS, COMPANION_FIELDS, COMPANION_SOURCES } from './companionIds';
import { applyClassSelection, applySecondaryClassSelection, applySecondaryClassSpecializationSelection } from './characterSelections';
import { CLASS_OWNED_FIELDS } from './classChange';
import { addMinionCondition } from './minionStates';
import { setCompanionSupport } from './companionSupportState';
import { grantTimedTempHp } from './tempHpFromEffect';
import { reconcileCharacterWithOffers } from '../hooks/useAllyEffectsReconcile';
import { acceptAllyOffer } from './allyEffects';
import { equipArmorFromInventory, equipShieldFromInventory } from './defenseEquip';
import { applyEncounterEndEffects, tickTurnEffects } from './turnEffects';
import { getBuffBonus } from './conditionModifiers';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import * as b from './characterStorage';
import { createEmptyCharacter, type AnimalCompanionData, type Character } from '../types/character';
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
        const saveBoth = (first: Character, second: Character, automatic = false) => {
            const commit = () => commitCharacterUpdate(second, base, automatic ? 'automatic' : undefined);
            if (pending) commit();
            saveA(first);
            if (!pending) commit();
            b.flushCharacterStorage();
        };
        const race = (first: Character, second: Character) => {
            saveBoth(first, second);
            expect(b.getSheetConflict()).toEqual({ name: base.name, deleted: false });
            expect(disk()).toEqual(JSON.parse(JSON.stringify(a.getCharacter(base.id))));
        };
        for (const reverse of [false, true]) {
            const mode = `invertiti=${reverse}, in attesa=${pending}`;
            const together = (left: Character, right: Character, automaticRight = false) => {
                if (reverse) saveBoth(prepareCharacterUpdate(right), left);
                else saveBoth(prepareCharacterUpdate(left), right, automaticRight);
                expect(b.getSheetConflict()).toBeNull();
                return disk();
            };
            const conflict = (left: Character, right: Character) => {
                if (reverse) race(prepareCharacterUpdate(right), left);
                else race(prepareCharacterUpdate(left), right);
            };
            for (const [action, current, temporary] of [['danno', 55, 0], ['cura', 65, 0], ['temporanei', 60, 5]] as const) {
                for (const condition of ['fine turno', 'prone', 'wounded', 'frightened']) {
                    it(`C1 ${action} e ${condition}, ${mode}`, () => {
                        const turn = condition === 'fine turno';
                        open({ hitPoints: { ...base.hitPoints, current: 60 }, conditions: turn ? [{ id: 'frightened', value: 4 }] : [] });
                        const hp = { ...base, hitPoints: { ...base.hitPoints, current, temporary } };
                        const change = turn ? tickTurnEffects(base) : { ...base, conditions: [{ id: condition, value: 1 }] };
                        const saved = together(hp, change, turn);
                        expect(saved.hitPoints).toMatchObject({ current, temporary });
                        expect(saved.conditions).toEqual([{ id: turn ? 'frightened' : condition, value: turn ? 3 : 1 }]);
                    });
                }
            }
            it('C1 rimuove Prono con Risucchiato invariato e danno, ' + mode, () => {
                const drained = { id: '4D2KBtexWXa6oUMR', value: 1 };
                open({ conditions: [drained, { id: 'prone' }] });
                const current = base.hitPoints.current - 5;
                const saved = together({ ...base, hitPoints: { ...base.hitPoints, current } }, { ...base, conditions: [drained] });
                expect(saved.hitPoints.current).toBe(current);
                expect(saved.conditions).toEqual([drained]);
            });
            for (const id of ['dying', 'yZRUzMqrMmfLu0V1', 'drained', 'tempHpFromEffect']) {
                it(`C1 dipendenza PF e ${id}, ${mode}`, () => {
                    open(id === 'tempHpFromEffect' ? grantTimedTempHp(base, 3, 'test', 'encounter', 2) : {});
                    const related = id === 'tempHpFromEffect'
                        ? grantTimedTempHp(base, 3, 'test', 'encounter', 4)
                        : { ...base, conditions: [{ id, value: 1 }] };
                    conflict({ ...base, hitPoints: { ...base.hitPoints, current: 63 } }, related);
                });
            }
            for (const skill of [false, true]) {
                it(`C2 seconda classe e ${skill ? 'abilità' : 'dottrina'}, ${mode}`, () => {
                    open({ variantRules: { ...base.variantRules, dualClass: true },
                        classId: getClassIdByName(skill ? 'Ranger' : 'Fighter')!,
                        secondaryClassId: getClassIdByName(skill ? 'Fighter' : 'Cleric') });
                    conflict(applySecondaryClassSelection(base, getClassIdByName('Rogue')!),
                        skill ? { ...base, secondaryClassSkillChoice: 'Athletics' }
                            : applySecondaryClassSpecializationSelection(base, 'doctrine_cloistered'));
                });
            }
            it('C2 cambio di Mago e tesi, ' + mode, () => {
                open({ classId: getClassIdByName('Wizard')! });
                conflict(applyClassSelection(base, getClassIdByName('Fighter')!), { ...base, wizardArcaneThesis: 'experimental-spellshaping' });
            });
            for (const raised of [false, true]) {
                it(`C3 scudo ${raised ? 'alzato' : 'danneggiato'} e torcia, ${mode}`, () => {
                    const steel = getShields().find(s => s.name === 'Steel Shield')!;
                    open(equipShieldFromInventory({ ...base, equipment: [...base.equipment,
                        { id: steel.id, name: steel.name, instanceId: 'copia', bulk: 1 }] }, steel, 'copia'));
                    const shieldState = { ...base.shieldState!, raised, currentHp: base.shieldState!.currentHp - (raised ? 0 : 5) };
                    const saved = together({ ...base, shieldState },
                        { ...base, equipment: base.equipment.map(e => e.name === 'Torch' ? { ...e, quantity: 2 } : e) });
                    expect(saved.shieldState).toEqual(shieldState);
                    expect(saved.equipment.find(e => e.name === 'Torch')?.quantity).toBe(2);
                });
            }
            it('C3 scudo alzato e rimozione della copia impugnata, ' + mode, () => {
                const steel = getShields().find(s => s.name === 'Steel Shield')!;
                open(equipShieldFromInventory({ ...base, equipment: [...base.equipment,
                    { id: steel.id, name: steel.name, instanceId: 'copia', bulk: 1 }] }, steel, 'copia'));
                conflict({ ...base, shieldState: { ...base.shieldState!, raised: true } },
                    { ...base, equipment: base.equipment.filter(e => e.instanceId !== 'copia') });
            });
            for (const source of COMPANION_SOURCES) {
                const type = source === 'champion' || source === 'commander' ? 'horse' : 'wolf';
                for (const addedType of [type, 'cat']) {
                    it(`D1 primo compagno ${source} e aggiunta di ${addedType}, ${mode}`, () => {
                        open({ classId: getClassIdByName(source)!, pets: [],
                            feats: [{ featId: COMPANION_FEAT_IDS[source].companion, level: 1, source: 'class' }] });
                        const chosen = { ...base, ...chooseCompanionType(base, source, type) };
                        const pet = createAnimalCompanion('Grigio', addedType, base.level);
                        const saved = together(chosen, { ...markCompanionsSeparate(base), pets: [pet] });
                        const reopened = prepareStoredCharacter(saved);
                        expect([...classCompanionPets(reopened), ...reopened.pets].map(p => [p.id, p.name]))
                            .toEqual([[`class-companion-${source}`, ''], [pet.id, 'Grigio']]);
                        const field = COMPANION_FIELDS[source];
                        expect(saved[field]).toEqual({ ...chosen[field], separateFromPets: true });
                    });
                }
            }
            const companions = () => open({ pets: [{ ...createAnimalCompanion('Lupo', 'wolf', 5), id: 'lupo' },
                { ...createAnimalCompanion('Gatto', 'cat', 5), id: 'gatto' }] });
            it('C3 rimuovi il Lupo e applicagli una condizione, ' + mode, () => {
                companions();
                conflict({ ...base, pets: base.pets.slice(1) }, addMinionCondition(base, 'lupo', { id: 'prone' }));
            });
            it('C3 compagni, due rimozioni, ' + mode, () => {
                companions();
                const saved = together({ ...base, pets: base.pets.slice(1) }, { ...base, pets: base.pets.slice(0, 1) });
                expect(saved.pets).toEqual([]);
            });
            it('C3 due note, ' + mode, () => {
                companions();
                const saved = together({ ...base, pets: [{ ...base.pets[0], notes: 'guardia' }, base.pets[1]] },
                    { ...base, pets: [base.pets[0], { ...base.pets[1], notes: 'caccia' }] });
                expect(saved.pets.map(p => p.notes)).toEqual(['guardia', 'caccia']);
            });
            it('C3 due supporti, ' + mode, () => {
                companions();
                const saved = together(setCompanionSupport(base, 'lupo', true), setCompanionSupport(base, 'gatto', true));
                expect(saved.companionSupport?.sort()).toEqual(['gatto', 'lupo']);
            });
            it('C3 PF del Lupo e condizione del Gatto, ' + mode, () => {
                companions();
                const [wolf, cat] = base.pets;
                const data = wolf.data as AnimalCompanionData;
                const hitPoints = { ...data.hitPoints, current: data.hitPoints.current - 1 };
                const saved = together({ ...base, pets: [{ ...wolf, data: { ...data, hitPoints } }, cat] },
                    addMinionCondition(base, 'gatto', { id: 'prone' }));
                expect(saved.pets[0].data).toMatchObject({ hitPoints });
                expect(saved.minionStates?.gatto.conditions).toEqual([{ id: 'prone' }]);
            });
            for (const action of ['note', 'supporto', 'condizione']) {
                it(`C3 ${action} del Lupo e condizione del Gatto, ${mode}`, () => {
                    companions();
                    const wolf = action === 'supporto' ? setCompanionSupport(base, 'lupo', true)
                        : action === 'condizione' ? addMinionCondition(base, 'lupo', { id: 'prone' })
                        : { ...base, pets: [{ ...base.pets[0], notes: 'guardia' }, base.pets[1]] };
                    const saved = together(wolf, addMinionCondition(base, 'gatto', { id: 'prone' }));
                    expect(saved.minionStates?.gatto.conditions).toEqual([{ id: 'prone' }]);
                    if (action === 'supporto') expect(saved.companionSupport).toEqual(['lupo']);
                    if (action === 'condizione') expect(saved.minionStates?.lupo.conditions).toEqual([{ id: 'prone' }]);
                    if (action === 'note') expect(saved.pets[0].notes).toBe('guardia');
                });
            }
        }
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

    for (const [name, fields] of Object.entries(CLASS_OWNED_FIELDS)) {
        it('C2 protegge tutti i campi di ' + name + ' in entrambe le classi', () => {
            for (const slot of ['classId', 'secondaryClassId'] as const) for (const key of fields!) {
                const start = { ...base, [slot]: getClassIdByName(name) };
                const other = { ...start, [slot]: getClassIdByName('Rogue')! };
                expect(b.mergeSheetChanges(start, { ...start, [key]: 'scelta' }, other), key).toBe(other);
                expect(b.getSheetConflict()).not.toBeNull();
                b.dismissSheetConflict();
            }
        });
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
