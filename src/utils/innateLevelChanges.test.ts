import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ancestries, getFeatById, getSpells } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomEffect, CustomFeat } from '../types/customPack';
import { customItemRowStillThere } from '../components/desktop/summonPickerLogic';
import { prepareImportedCharacter } from './characterExport';
import { prepareCharacterUpdate as save } from './characterUpdate';
import { resetCustomGearCache, sanitizeCustomWeapon, upsertCustomGear } from './customGear';
import { absorbBundledCustomDefinitions, emptyCustomPack, resetCustomPackCache, setCustomPack, withUsedCustomDefinitions } from './customPack';
import { removeFeat } from './featActions';
import { parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { getEffectiveFeats } from './featSlotUsage';
import { setTemporaryFeat } from './fighterCombatFlexibility';
import { innateRowKey, spendInnateUse } from './innateRows';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getSpellPrintData } from './printSpells';
import { getSummonSpellSources } from './summonSources';

const fighter = (level: number): Character => ({ ...createEmptyCharacter(), level, classId: getClassIdByName('Fighter')! });
const rows = (c: Character) => c.spellcasting?.innateSpells ?? [];
const uses = (c: Character) => rows(c).map(s => s.uses);
const keys = (c: Character) => rows(c).map(innateRowKey);
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const at = (c: Character, level: number) => reopen(save({ ...c, level }));
const spend = (c: Character, i = 0) => save({ ...c, spellcasting: { ...c.spellcasting!,
    innateSpells: spendInnateUse(rows(c), keys(c)[i]) } });

const warpriest = (feats: Character['feats'], slotType: 'class' | 'archetype' = 'class') => save({
    ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest',
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
    feats: [...feats, { featId: 'battle-harbinger-dedication', source: 'class', slotType, level: 4 }],
});
const doctrine = (c: Character, battle: boolean) =>
    save({ ...c, classSpecializationId: battle ? 'doctrine_battle_creed' : 'doctrine_warpriest' });

describe('innati limitati del pacchetto personalizzato', () => {
    const spellId = getSpells().find(s => s.name === 'Summon Animal')!.id;
    const innate = { kind: 'innate-spell', spellId, tradition: 'primal', uses: 1 } as const;
    const def: CustomFeat = { id: 'custom:call', name: 'Call', description: '', traits: ['general'], effects: [innate],
        actionType: 'passive', level: 1, timesTakable: 3, requirements: [] };
    const build = (level: number, levels: number[], effects: CustomEffect[] = [innate]) => {
        setCustomPack({ ...emptyCustomPack(), feats: [{ ...def, effects }] });
        return save({ ...fighter(level), feats: levels.map(level => ({ featId: def.id, level, source: 'general' as const })) });
    };
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
        resetCustomPackCache();
        resetCustomGearCache();
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); resetCustomGearCache(); });

    const human = (timesTakable = 1) => {
        setCustomPack({ ...emptyCustomPack(), feats: [{ ...def, timesTakable }] });
        return save({ ...fighter(20), ancestryId: ancestries.find(a => a.name === 'Human')!.id });
    };
    const manual = (c: Character) => applyFeatSelection(c, {
        feat: getFeatById(def.id)!, source: 'general', slotType: 'general', level: 3,
    }, 0)!;
    const training = (c: Character, level = 9) => {
        const feat = getFeatById('general-training')!;
        return applyFeatSelection(c, { feat, source: 'ancestry', slotType: 'ancestry', level,
            choices: { feat: def.id }, grantedItems: parseGrantedItems(feat) }, 0)!;
    };
    const remove = (c: Character, id: string) => {
        const entryIndex = c.feats.findIndex(f => f.source !== 'bonus' && getFeatById(f.featId)?.id === id);
        return removeFeat(c, { entryIndex, selectionType: null, selectionLevel: null, selectionSlotIndex: 0 }, id)!;
    };
    const copies = (c: Character) => c.feats.filter(f => f.featId === def.id);

    const pack = (timesTakable: number) => setCustomPack({ ...emptyCustomPack(), feats: [
        { ...def, timesTakable, effects: [{ ...innate, uses: 2 }] },
    ] });
    const pick = { featId: def.id, level: 2, source: 'class', slotType: 'class' } as const;

    for (const limit of [2, 0]) it(`da una volta a ${limit || 'illimitate'} la spesa passa a una sola copia`, () => {
        pack(1);
        const c = reopen(spend(manual(fighter(8))));
        expect(uses(c)).toEqual([1]);
        pack(limit);
        const changed = reopen(c);
        expect.soft(uses(changed)).toEqual([1]);
        const extra = { featId: def.id, level: 7, source: 'general' as const };
        expect(uses(reopen({ ...c, feats: [...c.feats, extra] }))).toEqual([1, 2]);
    });

    it('Battle Creed sposta il ripetibile dal 2° al 4° senza ricaricarlo', () => {
        pack(3);
        const c = reopen(spend(warpriest([pick])));
        const moved = reopen(doctrine(c, true));
        expect(copies(moved)).toMatchObject([{ level: 4 }]);
        expect.soft(uses(moved)).toEqual([1]);
        expect(uses(reopen(doctrine(moved, false)))).toEqual([1]);
        expect(keys(moved)).toEqual(keys(c));
        // A pre-migration save can already require the move on its first opening.
        const old = { ...c, feats: c.feats.map(({ innateOrigin: _origin, ...f }) => f), classSpecializationId: 'doctrine_battle_creed' };
        expect(uses(reopen(old))).toEqual([1]);
    });

    it('Flessibilità in Combattimento conserva spesa e definizione esportata sotto il livello del posto', () => {
        setCustomPack({ ...emptyCustomPack(), feats: [{ ...def, traits: ['fighter'] }] });
        const c = save(setTemporaryFeat(fighter(9), 0, def.id));
        expect(uses(c)).toEqual([1]);
        const low = at(spend(c), 8);
        expect(uses(low)).toEqual([]);
        expect.soft(uses(at(low, 9))).toEqual([0]);
        const permanent = save({ ...c, feats: [...c.feats, { ...pick, level: 10 }] });
        const high = at(spend(permanent), 10);
        expect(uses(high)).toEqual([1]);
        expect.soft(uses(at(high, 9))).toEqual([0]);
        const file = JSON.parse(JSON.stringify(withUsedCustomDefinitions(low)));
        setCustomPack(emptyCustomPack());
        const loaded = reopen(prepareImportedCharacter(absorbBundledCustomDefinitions(file) as Character));
        expect(uses(at(loaded, 9))).toEqual([0]);
    });

    it('la copia sospesa al 2° conserva la spesa quando si riempie il posto extra', () => {
        pack(3);
        const c = warpriest([pick], 'archetype');
        const suspended = reopen(doctrine(spend(c), true));
        expect(copies(suspended)).toMatchObject([{ dedicationSlotConflict: true }]);
        expect(uses(suspended)).toEqual([]);
        const extra = applyFeatSelection({ ...suspended, extraFeatSlots: [{ type: 'class', level: 2 }] },
            { ...pick, feat: getFeatById(def.id)!, customSlot: true }, 1)!;
        expect.soft(uses(reopen(extra))).toEqual([2]);
        expect(uses(reopen(doctrine(extra, false)))).toEqual([1, 2]);
        expect(keys(extra)).not.toEqual(keys(c));
    });

    it('sposta le concessioni con il talento e sospende i discendenti della Dedizione rimasta al 4°', () => {
        pack(3);
        const child = { ...pick, source: 'bonus' as const, grantedBy: 'general-training' };
        const parent = { ...pick, featId: 'general-training' };
        const direct = { ...child, level: 4, grantedBy: 'battle-harbinger-dedication' };
        const c = reopen(spend(spend(spend(warpriest([parent, child, direct])), 1), 1));
        const moved = reopen(doctrine(c, true));
        expect(copies(moved).map(f => f.level)).toEqual([4, 2]);
        expect.soft(uses(moved)).toEqual([1, 0]);
        const chain = warpriest([pick, { ...direct, featId: parent.featId, slotType: 'archetype' },
            { ...child, level: 4, slotType: 'archetype' }], 'archetype');
        const aligned = reopen(doctrine(spend(chain, 1), true));
        expect(copies(aligned)[1].level).toBe(4);
        expect(uses(aligned)).toEqual([]);
        expect(aligned.spellcasting?.dormantInnateSpells).toMatchObject([{ uses: 1 }]);
        expect(uses(reopen(doctrine(aligned, false)))).toEqual([2, 1]);
    });

    it('sequenze riproducibili di spostamenti, sospensioni e riaperture confrontate con un contatore per copia', () => {
        pack(0);
        let seed = 12023;
        const index = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
        // The model only knows the remaining uses and whether each pick is visible.
        const model = [{ uses: 2, free: false }];
        let enabled = false;
        let c = save({ ...fighter(8), feats: [pick] });
        for (let step = 0; step < 48; step++) {
            const feats = copies(c);
            const i = index(model.length);
            switch (step % 8) {
                case 0: {
                    const active = model.filter(m => !m.free || enabled);
                    if (active.length) {
                        const j = index(active.length);
                        active[j].uses = Math.max(0, active[j].uses - 1);
                        c = spend(c, j);
                    }
                    break;
                }
                case 1:
                    feats[i] = { ...feats[i], level: feats[i].level === 2 ? 4 : 2 };
                    c = save({ ...c, feats });
                    break;
                case 2:
                    model[i].free = !model[i].free;
                    feats[i] = { ...feats[i], slotType: model[i].free ? 'archetype' : 'class' };
                    c = save({ ...c, feats });
                    break;
                case 3:
                    model.splice(i, 0, { uses: 2, free: false });
                    feats.splice(i, 0, pick);
                    c = save({ ...c, feats });
                    break;
                case 4:
                    enabled = !enabled;
                    c = save({ ...c, variantRules: { ...c.variantRules, freeArchetype: enabled } });
                    break;
                case 5:
                    model.reverse();
                    c = save({ ...c, feats: feats.reverse() });
                    break;
                case 6:
                    if (model.length > 3) {
                        model.splice(i, 1);
                        feats.splice(i, 1);
                        c = save({ ...c, feats });
                    }
                    break;
                case 7:
                    c = reopen(c);
            }
            expect(uses(c), `passo ${step}`).toEqual(model.filter(m => !m.free || enabled).map(m => m.uses));
        }
    });

    it('A: General Training al 9° subentra al talento manuale del 3° senza ridare l’uso', () => {
        const c = training(manual(human()));
        expect(copies(c)).toMatchObject([{ level: 3 }]);
        const after = remove(reopen(spend(c)), def.id);
        expect(copies(after)).toMatchObject([{ level: 9, grantedBy: 'general-training' }]);
        expect.soft(uses(after)).toEqual([0]);
        expect.soft(uses(reopen(after))).toEqual([0]);
        expect(keys(after)).toEqual(keys(c));
        expect(customItemRowStillThere(keys(c)[0])(after)).toBe(true);
        expect(getSpellPrintData(after).innate.rows.map(r => r.displayUses)).toEqual([0]);
    });

    for (const level of [1, 9]) it(`B: tolto General Training del ${level}° resta solo la copia manuale già spesa`, () => {
        const c = manual(training(human(), level));
        expect(copies(c)).toHaveLength(2);
        expect(uses(c)).toEqual([1]);
        const spent = reopen(spend(c));
        expect(uses(spent)).toEqual([0]);
        const after = remove(spent, 'general-training');
        expect(copies(after)).toMatchObject([{ level: 3, source: 'general' }]);
        expect.soft(uses(after)).toEqual([0]);
        expect.soft(uses(reopen(after))).toEqual([0]);
        expect(keys(after)).toEqual(keys(c));
    });

    it('C: al 4° la copia manuale mantiene la spesa di General Training del 9°', () => {
        const c = manual(training(human()));
        const low = at(reopen(spend(c)), 4);
        expect(copies(low)).toHaveLength(2);
        expect.soft(uses(low)).toEqual([0]);
        expect.soft(keys(low)).toEqual(keys(c));
        expect(uses(at(at(low, 1), 20))).toEqual([0]);
    });

    it('rimosso anche l’ultimo concedente mentre è nascosto, si dimentica la spesa', () => {
        const low = at(spend(training(human())), 4);
        expect(low.spellcasting?.dormantInnateSpells).toMatchObject([{ uses: 0 }]);
        const gone = reopen(remove(low, 'general-training'));
        expect(gone.spellcasting?.dormantInnateSpells).toBeUndefined();
        expect(uses(training(at(gone, 20)))).toEqual([1]);
    });

    it('il ripetibile concesso e quello manuale mantengono usi separati', () => {
        const c = manual(training(human(0)));
        expect(new Set(keys(c)).size).toBe(2);
        const spent = at(at(spend(c, 1), 4), 20);
        expect(uses(spent)).toEqual([1, 0]);
        expect(uses(reopen(remove(spent, 'general-training')))).toEqual([0]);
    });

    it('le due copie di Ancestral Paragon concedono ciascuna il ripetibile con i propri usi', () => {
        setCustomPack({ ...emptyCustomPack(), feats: [{ ...def, traits: ['human'], category: 'ancestry' }] });
        const c = save({ ...fighter(20), ancestryId: ancestries.find(a => a.name === 'Human')!.id });
        const paragon = getFeatById('ancestral-paragon')!;
        const advanced = getFeatById('advanced-general-training')!;
        const picked = applyFeatSelection(c, { feat: paragon, source: 'general', slotType: 'general', level: 3,
            choices: { ancestralParagon: def.id }, grantedItems: parseGrantedItems(paragon) }, 0)!;
        const both = applyFeatSelection(picked, { feat: advanced, source: 'ancestry', slotType: 'ancestry', level: 13,
            choices: { advancedGeneralTraining: paragon.id }, grantedItems: parseGrantedItems(advanced) }, 0)!;
        expect(copies(both)).toMatchObject([{ level: 3, grantedBy: paragon.id }, { level: 13, grantedBy: paragon.id }]);
        expect(getEffectiveFeats(both).filter(f => f.featId === def.id)).toMatchObject([{ level: 3, grantedBy: paragon.id }]);
        expect(uses(both)).toEqual([1]);
        const moved = remove(at(spend(both), 4), paragon.id);
        expect(copies(moved)).toMatchObject([{ level: 13, grantedBy: paragon.id }]);
        expect(uses(moved)).toEqual([]);
        const back = at(reopen(moved), 20);
        expect(uses(back)).toEqual([1]);
        expect(keys(back)).not.toEqual(keys(both));
        // Spend the surviving copy's use before refilling the vacated slot.
        const fresh = { featId: def.id, level: 3, source: 'general' as const, slotType: 'general' as const };
        const reused = at({ ...spend(back), feats: [fresh, ...back.feats] }, 20);
        expect(uses(reused)).toEqual([1, 0]);
        expect(keys(reused).slice(1)).toEqual(keys(back));
        expect(uses(at(reused, 4))).toEqual([1]);
    });

    it('lo speciale non assegnato mantiene l’uso anche quando resta solo la voce del 3°', () => {
        setCustomPack({ ...emptyCustomPack(), specials: [{ id: def.id, name: def.name, description: '',
            traits: [], specialType: 'Unassigned', level: 1, effects: [innate] }] });
        const c = save({ ...fighter(20), feats: [
            { featId: def.id, level: 9, source: 'bonus', grantedBy: 'custom:grant' },
            { featId: def.id, level: 3, source: 'general' },
        ] });
        expect(uses(c)).toEqual([1]);
        expect(uses(at(spend(c), 4))).toEqual([0]);
    });

    for (const suffix of ['', '@feat:9:ancestry:0']) it(`riapre la chiave salvata 0${suffix} e conserva la spesa al 4°`, () => {
        const c = manual(training(human()));
        const saved = { ...rows(c)[0], itemGrantKey: 'customPack:custom:call:0' + suffix, uses: 0 };
        const old = reopen({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: [saved] } });
        expect(uses(old)).toEqual([0]);
        expect(uses(at(old, 4))).toEqual([0]);
    });

    it('recupera la spesa ancora nascosta in una scheda salvata al 4° dopo il caso C', () => {
        const c = at(manual(training(human())), 4);
        const saved = reopen({ ...c, spellcasting: { ...c.spellcasting!,
            innateSpells: [{ ...rows(c)[0], itemGrantKey: 'customPack:custom:call:0@feat:3:general:0', uses: 1 }],
            dormantInnateSpells: [{ ...rows(c)[0], itemGrantKey: 'customPack:custom:call:0@feat:9:ancestry:0', uses: 0 }],
        } });
        expect(uses(saved)).toEqual([0]);
        expect(saved.spellcasting?.dormantInnateSpells).toBeUndefined();
        expect(uses(at(saved, 20))).toEqual([0]);
    });

    it('il subentro non ripristina i punti focalizzazione o i PF temporanei spesi', () => {
        const base = human();
        setCustomPack({ ...emptyCustomPack(), feats: [{ ...def, timesTakable: 1, effects: [
            { kind: 'focus-point', value: 1 }, { kind: 'temp-hp', value: 5 },
        ] }] });
        const c = manual(training(base));
        expect(c.spellcasting?.focusPool?.max).toBe(1);
        expect(c.hitPoints.temporary).toBe(5);
        const spent = reopen({ ...c, hitPoints: { ...c.hitPoints, temporary: 2 },
            spellcasting: { ...c.spellcasting!, focusPool: { current: 0, max: 1 } } });
        for (const after of [at(spent, 4), reopen(remove(spent, 'general-training'))]) {
            expect(after.spellcasting?.focusPool).toMatchObject({ current: 0, max: 1 });
            expect(after.hitPoints.temporary).toBe(2);
        }
    });

    for (const level of [5, 17]) it(`spesa al ${level}° con bonus alla CA precedente dal 12°`, () => {
        const c = build(level, [1], [{ kind: 'bonus', target: 'ac', bonusType: 'status', value: 1, minLevel: 12 }, innate]);
        const other = at(spend(c), level === 5 ? 17 : 5);
        expect.soft(uses(other)).toEqual([0]);
        expect.soft(keys(other)).toEqual(keys(c));
        expect(uses(at(other, level))).toEqual([0]);
    });

    it('chiave vecchia al 5° con due effetti dello stesso incantesimo, il primo solo dal 12°', () => {
        const c = build(5, [1], [{ ...innate, minLevel: 12 }, innate]);
        const old = reopen({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: [
            { spellId, source: def.name, sourceType: 'feat', itemGrantKey: 'customPack:custom:call:0', maxUses: 1, uses: 0 },
        ] } });
        expect(uses(old)).toEqual([0]);
        expect(uses(at(old, 17))).toEqual([1, 0]);
    });

    it('due copie con spese indipendenti, riapertura, esportazione e rimozione della prima', () => {
        const c = build(8, [3, 7], [{ ...innate, uses: 2 }]);
        expect(new Set(keys(c)).size).toBe(2);
        const spent = spend(spend(spend(c, 1), 1));
        expect(uses(spent)).toEqual([1, 0]);
        const low = at(spent, 5);
        expect(uses(low)).toEqual([1]);
        const file = JSON.parse(JSON.stringify(withUsedCustomDefinitions(at(low, 1))));
        const imported = reopen(prepareImportedCharacter(absorbBundledCustomDefinitions(file) as Character));
        const up = at(imported, 8);
        expect(keys(up)).toEqual(keys(c));
        expect(uses(up)).toEqual([1, 0]);
        const second = at({ ...up, feats: up.feats.slice(1) }, 8);
        expect(keys(second)).toEqual(keys(c).slice(1));
        expect(uses(second)).toEqual([0]);
        expect(uses(at({ ...second, feats: c.feats }, 8))).toEqual([2, 0]);
    });

    it('due copie nello stesso slot mantengono la seconda anche senza la prima', () => {
        const c = build(8, [3, 3]);
        expect(keys(c)).toHaveLength(2);
        const low = at(spend(c, 1), 1);
        const second = at({ ...low, feats: low.feats.slice(1) }, 8);
        expect(keys(second)).toEqual(keys(c).slice(1));
        expect(uses(second)).toEqual([0]);
    });

    it('un talento ancora nel piano conserva la spesa se lo slot di archetipo è disattivato', () => {
        const base = build(8, [3]);
        const enabled = { ...base.variantRules, freeArchetype: true };
        const c = save({ ...base, variantRules: enabled, feats: [{ ...base.feats[0], slotType: 'archetype' }] });
        const off = at({ ...spend(c), variantRules: { ...enabled, freeArchetype: false } }, 8);
        expect(uses(off)).toEqual([]);
        expect(uses(at({ ...off, variantRules: enabled }, 8))).toEqual([0]);
        const removed = at({ ...off, feats: [] }, 8);
        expect(uses(at({ ...removed, feats: c.feats, variantRules: enabled }, 8))).toEqual([1]);
    });

    it('due contatori salvati con la stessa vecchia chiave vengono assegnati una sola volta', () => {
        const c = build(8, [3, 7]);
        const saved = [1, 0].map(uses => ({ spellId, source: def.name, sourceType: 'feat' as const,
            itemGrantKey: 'customPack:custom:call:0', maxUses: 1, uses }));
        const old = reopen({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: saved } });
        expect(uses(at(at(old, 1), 8))).toEqual([1, 0]);
        const single = reopen({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: saved.slice(1) } });
        expect(uses(single)).toEqual([0, 1]);
    });

    it('due armi uguali impugnate, riposte e scambiate, poi una rimossa', () => {
        const weapon = sanitizeCustomWeapon({ id: 'custom:blade', name: 'Blade', category: 'martial', group: 'sword',
            diceNumber: 1, die: 6, damageType: 'fire', hands: 1, bulk: 1, effects: [innate] })!;
        upsertCustomGear('weapons', weapon);
        const equipment = ['a', 'b'].map(instanceId => ({ instanceId, id: weapon.id, name: weapon.name, bulk: 1, wielded: { hands: 1 as const } }));
        const c = save({ ...fighter(8), equipment });
        expect(new Set(keys(c)).size).toBe(2);
        const spent = spend(c, 1);
        expect(getSpellPrintData(spent).innate.rows.map(r => r.displayUses)).toEqual([1, 0]);
        const off = at({ ...spent, equipment: equipment.map(e => ({ ...e, wielded: undefined })) }, 1);
        expect(rows(off)).toEqual([]);
        const back = at({ ...off, equipment: [...equipment].reverse() }, 8);
        expect(uses(back)).toEqual([0, 1]);
        expect(uses(at({ ...back, equipment: equipment.slice(1) }, 8))).toEqual([0]);
        const removed = at({ ...back, equipment: [] }, 8);
        expect(uses(at({ ...removed, equipment }, 8))).toEqual([1, 1]);
    });

    it('Evoca ritrova la riga del pacchetto finché la fonte è attiva', () => {
        const c = build(8, [3]);
        const check = customItemRowStillThere(keys(c)[0]);
        expect(check(spend(c))).toBe(true);
        expect(check(at(c, 1))).toBe(false);
        const two = build(8, [3, 7]);
        const summons = (pg: Character) => getSummonSpellSources(pg).map(s => s.key);
        expect(summons(at({ ...two, feats: two.feats.slice(1) }, 8))).toEqual(summons(two).slice(1));
    });
});

const esoteric = { featId: 'esoteric-spellcasting', level: 4, source: 'class' as const, slotType: 'class' as const, choices: ['fear'] };
// Prerequisite of Esoteric Spellcasting: without it the feat has no effect
const palatine = { featId: 'palatine-detective-dedication', level: 2, source: 'class' as const, slotType: 'class' as const };

it('Battle Creed sospende la concessione ufficiale ripetibile al 4° conservandone l’uso speso', () => {
    const c = warpriest([{ ...esoteric, source: 'bonus', grantedBy: 'battle-harbinger-dedication' }], 'archetype');
    const spent = reopen(spend(c));
    expect(uses(spent)).toEqual([0]);
    const aligned = reopen(doctrine(spent, true));
    expect(aligned.feats.find(f => f.featId === esoteric.featId)?.level).toBe(4);
    expect(uses(aligned)).toEqual([]);
    expect(aligned.spellcasting?.dormantInnateSpells).toMatchObject([{ uses: 0 }]);
    expect(uses(reopen(doctrine(aligned, false)))).toEqual([0]);
});

it('sostituire la voce precedente con Esoteric Spellcasting non scambia gli usi', () => {
    const c = save({ ...fighter(8), feats: [{ ...esoteric, featId: 'toughness', choices: [] }, esoteric, palatine] });
    const spent = reopen(spend(c));
    const select = (pg: Character, replaceIndex: number) => applyFeatSelection(pg, {
        feat: getFeatById(esoteric.featId)!, source: 'class', slotType: 'class', level: 4, replaceIndex, choices: { spell1: 'fear' },
    }, replaceIndex)!;
    const both = reopen(select(spent, 0));
    expect.soft(uses(both)).toEqual([1, 0]);
    expect(uses(reopen(select(both, 1)))).toEqual([1, 0]);
    const only = reopen({ ...spend(both), feats: [both.feats[0], palatine] });
    expect(keys(reopen(select(only, 0)))).toEqual(keys(only));
    expect(uses(reopen(select(only, 0)))).toEqual([0]);
});

it('Esoteric Spellcasting scelto due volte con Fear, da slug e id Foundry', () => {
    const c = save({ ...fighter(8), feats: [...['esoteric-spellcasting', 'YtfmSKoUFjnqEH0T'].map((featId, i) =>
        ({ featId, source: 'class' as const, level: 4 + i * 2, choices: ['fear'] })), palatine] });
    expect(new Set(keys(c)).size).toBe(2);
    const spent = at(at(spend(c, 1), 4), 8);
    expect(keys(spent)).toEqual(keys(c));
    expect(uses(spent)).toEqual([1, 0]);
    expect(uses(at({ ...spent, feats: spent.feats.slice(1) }, 8))).toEqual([0]);
});

it('una vecchia riga 1/2 di Captivating Intensity resta spesa anche togliendo e riprendendo il bonus', () => {
    const c = save({ ...fighter(20), feats: [
        { featId: 'captivator-dedication', level: 2, source: 'class' },
        { featId: 'basic-captivator-spellcasting', level: 4, source: 'class', choices: ['fear'] },
        { featId: 'captivating-intensity', level: 8, source: 'class' },
    ] });
    const { spellId, sourceKey, source, sourceType } = rows(c)[0];
    const old = reopen({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: [
        { spellId, source, sourceKey, sourceType, maxUses: 1, uses: 1 },
    ] } });
    expect(uses(old)).toEqual([1]);
    const plain = at({ ...old, feats: old.feats.filter(f => f.featId !== 'captivating-intensity') }, 20);
    expect(uses(plain)).toEqual([0]);
    expect(uses(at({ ...plain, feats: old.feats }, 20))).toEqual([1]);
});

it('Elytron Surki e Zodiac Bound conservano gli usi, anche con la riga del retaggio nascosta', () => {
    const c = save({ ...fighter(20), ancestryId: ancestries.find(a => a.name === 'Surki')!.id,
        heritageId: '0Anj61DzUimJ1uMS', backgroundId: 'zodiac-bound', backgroundChoice: 'swallow',
        feats: [{ featId: 'grand-metamorphosis', source: 'ancestry', level: 9, choices: ['glowing-wings'], choiceMap: { evolution: 'glowing-wings' } }] });
    expect(rows(c).map(s => s.sourceType)).toEqual(['heritage', 'background']);
    expect(uses(at(at(c, 1), 20))).toEqual([1, 1]);
    const down = at(spend(spend(c), 1), 1);
    expect(uses(down)).toEqual([0]);
    expect(uses(at(down, 20))).toEqual([0, 0]);
});
