import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getConditions, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { prepareCharacterUpdate as save } from './characterUpdate';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { getEffectiveFeats } from './featSlotUsage';
import { setTemporaryFeat } from './fighterCombatFlexibility';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { addConditionToCharacter } from './sheetCharacterActions';
import { spendInnateUse, innateRowKey } from './innateRows';
import { restFocusPool, withFocusCurrent } from './recalcSpells';

const feat = (id: string, level: number) => ({ featId: getFeatById(id)!.rawId!, level, source: 'class' as const });
const bard = () => save({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 20,
    feats: [feat('fortissimo-composition', 8), feat('soothing-ballad', 14), feat('studious-capacity', 16)] });
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const at = (c: Character, level: number) => reopen(save({ ...c, level }));
const focus = (c: Character) => c.spellcasting!.focusPool!;
const spend = (c: Character, current: number) => save({ ...c,
    spellcasting: { ...c.spellcasting!, focusPool: { ...focus(c), current } } });

describe('risorse da Flessibilità in Combattimento', () => {
    const id = 'custom:flex-resource';
    const fighter = () => save(setTemporaryFeat({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 9,
    }, 0, id));

    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
        resetCustomPackCache();
        setCustomPack({ ...emptyCustomPack(), feats: [{
            id, name: 'Flexible Reserve', description: '', traits: ['fighter'], actionType: 'passive',
            level: 1, timesTakable: 1, requirements: [],
            effects: [{ kind: 'focus-point', value: 1 }],
        }] });
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

    it('il punto speso al 9° resta speso dopo la riapertura all’8°, salvo riposo', () => {
        const c = fighter();
        expect(focus(c)).toEqual({ current: 1, max: 1 });
        const low = at(spend(c, 0), 8);
        expect(focus(low)).toMatchObject({ current: 0, max: 0 });
        expect.soft(focus(at(low, 9))).toEqual({ current: 0, max: 1 });
        const rested = save({ ...low, spellcasting: { ...low.spellcasting!, focusPool: restFocusPool(focus(low)) } });
        expect(focus(at(rested, 9))).toEqual({ current: 1, max: 1 });
    });

    it('togliere e riprendere il talento dopo la risalita ridà il punto', () => {
        const back = at(at(spend(fighter(), 0), 8), 9);
        expect.soft(focus(back).current).toBe(0);
        const removed = reopen(save(setTemporaryFeat(back, 0, null)));
        expect(focus(removed)).toEqual({ current: 0, max: 0 });
        expect(focus(save(setTemporaryFeat(removed, 0, id)))).toEqual({ current: 1, max: 1 });
    });

    it('se resta un’altra fonte, riprendere il talento temporaneo lascia spesi entrambi i punti', () => {
        const c = save({ ...fighter(), feats: [feat('bright-lion-dedication', 2), { ...feat('blessing-of-the-sun-gods', 4), choiceMap: { sunGodsDomain: 'moon' } }] });
        expect(focus(c)).toMatchObject({ current: 2, max: 2 });
        const back = at(at(spend(c, 0), 8), 9);
        expect(focus(back)).toEqual({ current: 0, max: 2 });
        const removed = reopen(save(setTemporaryFeat(back, 0, null)));
        expect(focus(removed)).toMatchObject({ current: 0, max: 1 });
        expect(focus(save(setTemporaryFeat(removed, 0, id)))).toMatchObject({ current: 0, max: 2 });
    });

    it('sospendere il Guerriero come seconda classe nasconde la scelta senza ricaricarla', () => {
        const base = createEmptyCharacter();
        const c = save(setTemporaryFeat({ ...base, level: 9, classId: getClassIdByName('Rogue')!,
            secondaryClassId: getClassIdByName('Fighter')!, variantRules: { ...base.variantRules, dualClass: true } }, 0, id));
        expect(focus(c)).toEqual({ current: 1, max: 1 });
        const spent = spend(c, 0);
        const off = reopen(save({ ...spent, variantRules: { ...spent.variantRules, dualClass: false } }));
        expect(focus(off).max).toBe(0);
        const back = reopen(save({ ...off, variantRules: c.variantRules }));
        expect.soft(focus(back)).toEqual({ current: 0, max: 1 });
    });
});

describe('talento sospeso da Battle Creed', () => {
    const dedication = { ...feat('battle-harbinger-dedication', 4), slotType: 'archetype' as const };
    const warpriest = (id: string, choices: string[], manual = true, others: Character['feats'] = []) => {
        const c = createEmptyCharacter();
        return save({ ...c, classId: getClassIdByName('Cleric')!, level: 8, classSpecializationId: 'doctrine_warpriest',
            variantRules: { ...c.variantRules, freeArchetype: true },
            feats: [...others, { ...feat(id, 2), slotType: 'class', choices }, ...(manual ? [dedication] : [])] });
    };
    const archetypeSlot = (id: string, level: number) => ({ ...feat(id, level), slotType: 'archetype' as const });
    const wounded = (c: Character) => ({ ...c, hitPoints: { ...c.hitPoints, current: c.hitPoints.max - 1 } });
    const changeDoctrine = (c: Character, classSpecializationId: string) => reopen(save({ ...c, classSpecializationId }));
    const removeSuspended = (c: Character) => reopen(save({ ...c, feats: c.feats.filter(f => !f.dedicationSlotConflict) }));
    const spentInnate = (manual: boolean) => {
        // Captivator Dedication nel posto gratuito del 2°: Battle Creed occupa solo quello di classe
        const c = warpriest('basic-captivator-spellcasting', ['fear'], manual, [archetypeSlot('captivator-dedication', 2)]);
        const sc = c.spellcasting!;
        const rows = sc.innateSpells!;
        expect(rows).toMatchObject([{ uses: 1, maxUses: 1 }]);
        const spent = save({ ...c, spellcasting: { ...sc, innateSpells: spendInnateUse(rows, innateRowKey(rows[0])) } });
        expect(spent.spellcasting?.innateSpells).toMatchObject([{ uses: 0 }]);
        return spent;
    };

    it('riapertura con innato sospeso, poi di nuovo Warpriest con 0/1', () => {
        const off = changeDoctrine(spentInnate(true), 'doctrine_battle_creed');
        expect(off.feats).toContainEqual(expect.objectContaining({ featId: 'basic-captivator-spellcasting', dedicationSlotConflict: true }));
        expect(off.spellcasting?.innateSpells).toEqual([]);
        const back = changeDoctrine(off, 'doctrine_warpriest');
        expect(back.spellcasting?.innateSpells).toMatchObject([{ uses: 0, maxUses: 1 }]);
        const removed = removeSuspended(off);
        expect(changeDoctrine({ ...removed, feats: back.feats }, 'doctrine_warpriest').spellcasting?.innateSpells)
            .toMatchObject([{ uses: 1, maxUses: 1 }]);
    });

    it('senza Dedizione manuale il talento viene sostituito e riprenderlo ridà 1/1', () => {
        const spent = spentInnate(false);
        const replaced = changeDoctrine(spent, 'doctrine_battle_creed');
        expect(replaced.feats.some(f => f.featId === 'basic-captivator-spellcasting')).toBe(false);
        expect(replaced.spellcasting?.innateSpells).toEqual([]);
        const back = changeDoctrine(replaced, 'doctrine_warpriest');
        expect(save({ ...back, feats: spent.feats }).spellcasting?.innateSpells).toMatchObject([{ uses: 1, maxUses: 1 }]);
    });

    it('la sospensione dell’unico dominio nasconde la riserva senza restituire il punto speso', () => {
        const c = warpriest('domain-initiate', ['moon']);
        expect(focus(c)).toMatchObject({ current: 1, max: 1 });
        const off = changeDoctrine(spend(c, 0), 'doctrine_battle_creed');
        expect(focus(off)).toMatchObject({ current: 0, max: 0 });
        expect(focus(changeDoctrine(off, 'doctrine_warpriest'))).toMatchObject({ current: 0, max: 1 });
        const removed = removeSuspended(off);
        expect(focus(changeDoctrine({ ...removed, feats: c.feats }, 'doctrine_warpriest'))).toMatchObject({ current: 1, max: 1 });
    });

    // Fighter Resiliency: «3 additional Hit Points for each fighter archetype class feat you have» (qui 2).
    // Robustezza c'è già da un posto generale, quindi quella data da Battle Harbinger Dedication non compensa il calo.
    it('PF sospesi da Battle Creed: il massimo scende sotto i PF attuali senza guarire la ferita', () => {
        const c = warpriest('fighter-resiliency', [], true, [archetypeSlot('fighter-dedication', 2),
            { ...feat('toughness', 3), source: 'general', slotType: 'general' }]);
        expect(c.hitPoints.max).toBe(78);
        const current = c.hitPoints.max - 1;
        const off = changeDoctrine(wounded(c), 'doctrine_battle_creed');
        expect(off.feats).toContainEqual(expect.objectContaining({ featId: 'fighter-resiliency', dedicationSlotConflict: true }));
        expect(off.hitPoints.max).toBe(72);
        expect(off.hitPoints.max).toBeLessThan(current);
        expect(changeDoctrine(off, 'doctrine_warpriest').hitPoints).toMatchObject({ current, max: c.hitPoints.max });
    });

    // Battle Harbinger Dedication: «You gain the Toughness general feat»
    it('Robustezza sospesa ma concessa dalla Dedizione: massimo e ferita non cambiano', () => {
        const c = warpriest('toughness', []);
        expect(c.hitPoints.max).toBe(72);
        const hitPoints = { current: 71, max: 72 };
        const off = changeDoctrine(wounded(c), 'doctrine_battle_creed');
        const copies = off.feats.filter(f => getFeatById(f.featId)?.id === 'toughness');
        expect(copies.map(f => [!!f.grantedBy, !!f.dedicationSlotConflict])).toEqual([[false, true], [true, false], [true, false]]);
        expect(copies.filter(f => f.grantedBy).map(f => f.level).sort()).toEqual([2, 4]);
        expect(getEffectiveFeats(off).filter(f => copies.includes(f))).toMatchObject([{ level: 2, grantedBy: 'battle-harbinger-dedication' }]);
        expect(off.hitPoints).toMatchObject(hitPoints);
        expect(changeDoctrine(off, 'doctrine_warpriest').hitPoints).toMatchObject(hitPoints);
    });

    // Mummy Dedication: «You gain the Toughness feat»; è l'unica fonte e il suo posto si spegne con la variante
    it('Robustezza sospesa senza un’altra fonte riduce il massimo senza guarire la ferita', () => {
        const base = createEmptyCharacter();
        const mummy = getFeatById('mummy-dedication')!;
        const c = applyFeatSelection(save({ ...base, classId: getClassIdByName('Cleric')!, level: 8,
            variantRules: { ...base.variantRules, freeArchetype: true } }),
        { feat: mummy, source: 'class', slotType: 'archetype', level: 2, grantedItems: parseGrantedItems(mummy) }, 0)!;
        expect(c.hitPoints.max).toBe(72);
        const current = c.hitPoints.max - 1;
        const freeArchetype = (pg: Character, on: boolean) => reopen(save({ ...pg, variantRules: { ...pg.variantRules, freeArchetype: on } }));
        const off = freeArchetype(wounded(c), false);
        expect(off.hitPoints.max).toBe(64);
        expect(off.hitPoints.max).toBeLessThan(current);
        expect(freeArchetype(off, true).hitPoints).toMatchObject({ current, max: c.hitPoints.max });
    });

    it('Studious Capacity sospesa nello slot della seconda classe torna spesa', () => {
        const base = bard();
        const c = save({ ...base, secondaryClassId: getClassIdByName('Cleric')!, secondaryClassSpecializationId: 'doctrine_warpriest',
            variantRules: { ...base.variantRules, freeArchetype: true, dualClass: true },
            feats: [{ ...feat('studious-capacity', 2), slotType: 'secondClass' }, dedication] });
        const remaining = (pg: Character) => pg.customResources.find(r => r.id === 'bard-studious-capacity')?.current;
        expect(remaining(c)).toBe(1);
        const spent = save({ ...c, customResources: c.customResources.map(r => ({ ...r, current: 0 })) });
        const off = reopen(save({ ...spent, secondaryClassSpecializationId: 'doctrine_battle_creed' }));
        expect(off.feats).toContainEqual(expect.objectContaining({ featId: 'studious-capacity', dedicationSlotConflict: true }));
        expect(remaining(off)).toBeUndefined();
        expect(remaining(reopen(save({ ...off, secondaryClassSpecializationId: 'doctrine_warpriest' })))).toBe(0);
        const removed = removeSuspended(off);
        expect(remaining(reopen(save({ ...removed, feats: c.feats, secondaryClassSpecializationId: 'doctrine_warpriest' })))).toBe(1);
    });
});

describe('risorse dopo riapertura a ogni livello', () => {
    it('il Bardo che toglie e riprende un talento passa da 2/3 a 2/2 e torna a 2/3', () => {
        const spent = spend(bard(), 2);
        expect(focus(spent)).toMatchObject({ current: 2, max: 3 });
        const removed = reopen(save({ ...spent, feats: spent.feats.filter(f => f.level !== 14) }));
        expect(focus(removed)).toMatchObject({ current: 2, max: 2 });
        const back = reopen(save({ ...removed, feats: spent.feats }));
        expect(focus(back)).toMatchObject({ current: 2, max: 3 });
    });

    it('focalizzazione da 2/3, tagli intermedi e nuova spesa in basso', () => {
        const start = spend(bard(), 2);
        const low = at(at(start, 8), 1);
        expect(focus(low)).toMatchObject({ current: 1, max: 1 });
        expect.soft(focus(at(low, 8))).toMatchObject({ current: 2, max: 2 });
        const spent = spend(low, 0);
        expect(focus(at(spent, 20))).toMatchObject({ current: 2, max: 3 });
        expect(focus(at(at(spent, 8), 1)).current).toBe(0);
    });

    it('il punto di un talento aggiunto è nuovo, toglierlo lascia speso quello iniziale', () => {
        const c = bard();
        const one = spend(save({ ...c, feats: [] }), 0);
        const two = reopen(save({ ...one, feats: [c.feats[0]] }));
        expect(focus(two)).toMatchObject({ current: 1, max: 2 });
        expect.soft(focus(save({ ...two, feats: [] })).current).toBe(0);
        const refocused = save({ ...two, spellcasting: { ...two.spellcasting!, focusPool: withFocusCurrent(focus(two), 2) } });
        expect(focus(at(refocused, 1)).current).toBe(1);
        expect(focus(at(spend(two, 0), 1)).current).toBe(0);
    });

    it('conserva un vecchio spentBeyondMax anche passando per un massimo intermedio', () => {
        const c = at(bard(), 1);
        const old = reopen({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current: 0, max: 1, spentBeyondMax: 2 } } });
        expect(focus(at(at(old, 8), 20))).toMatchObject({ current: 0, max: 3 });
    });

    it('una vecchia riserva nascosta senza dormantMax sopravvive alla riapertura', () => {
        const c = save({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1,
            feats: [feat('bright-lion-dedication', 2), { ...feat('blessing-of-the-sun-gods', 4), choiceMap: { sunGodsDomain: 'moon' } }] });
        const old = reopen({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current: 0, max: 0, dormantCurrent: 0 } } });
        expect(focus(at(old, 4))).toMatchObject({ current: 0, max: 1 });
    });

    it('PF al limite esatto o ridotti con Risucchiato, poi danno e cura in basso', () => {
        for (const c of [bard(), save(addConditionToCharacter(bard(), getConditions().find(x => x.name === 'Drained')!, 1)!)]) {
            const hp = (pg: Character, current: number) => save({ ...pg, hitPoints: { ...pg.hitPoints, current } });
            const max = at(c, 19).hitPoints.max;
            for (const n of [max, max + 1]) {
                const down = at(hp(c, n), 19);
                expect.soft(at(at(down, 1), 20).hitPoints.current).toBe(n);
                const hurt = hp(down, max - 2);
                expect(at(hurt, 20).hitPoints.current).toBe(max - 2);
                expect(at(hp(hurt, max - 1), 20).hitPoints.current).toBe(max - 1);
                expect(at(hp(hurt, max), 20).hitPoints.current).toBe(c.hitPoints.max);
            }
        }
    });

    it('Studious Capacity resta spesa fino alla rimozione effettiva del talento', () => {
        const c = bard();
        const remaining = (pg: Character) => pg.customResources.find(r => r.id === 'bard-studious-capacity')?.current;
        const low = at({ ...c, customResources: c.customResources.map(r => ({ ...r, current: 0 })) }, 15);
        expect(remaining(low)).toBeUndefined();
        expect.soft(remaining(at(low, 16))).toBe(0);
        const removed = at({ ...low, feats: [] }, 15);
        expect(remaining(at({ ...removed, feats: c.feats }, 20))).toBe(1);
    });

    it('innato speso, blocco di magia vuoto del Guerriero, rimozione e ripresa', () => {
        const c = save({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20,
            feats: [feat('shory-aeromancer', 9)] });
        const sc = c.spellcasting!;
        const rows = sc.innateSpells!;
        expect(rows).toMatchObject([{ uses: 1 }]);
        const low = at({ ...c, spellcasting: { ...sc, innateSpells: spendInnateUse(rows, innateRowKey(rows[0])) } }, 8);
        expect(low.spellcasting?.innateSpells ?? []).toEqual([]);
        expect.soft(at(low, 9).spellcasting!.innateSpells).toMatchObject([{ uses: 0 }]);
        const removed = at({ ...low, feats: [] }, 8);
        expect(at({ ...removed, feats: c.feats }, 9).spellcasting!.innateSpells).toMatchObject([{ uses: 1 }]);
    });
});
