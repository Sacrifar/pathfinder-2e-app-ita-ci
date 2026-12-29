import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import type { CustomEffect } from '../types/customPack';
import { ancestries, classes, getSpells } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { migrateCharacter } from '../types/character';
import { updateCustomBuff } from './mobileSheetUpdates';
import { listMobileBuffCards } from './mobileBuffCards';
import { applyEncounterEndEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { addBuffToCharacter, setBuffDuration } from './sheetCharacterActions';
import { BUFF_PRESETS } from './buffPresets';
import { emptyCustomPack, exportCustomPackJson, getCustomPack, importCustomPackJson, resetCustomPackCache, setCustomPack } from './customPack';
import {
    applyCustomBuffDef, appliedCustomBuffIdOfBuff, buildCustomBuffDef, copyCustomBuffDef, customBuffName, effectsFromBuffForm,
    getCustomBuffDefs, removeAppliedCustomBuff, removeCustomBuffDef, upsertCustomBuffDef,
} from './customBuffLibrary';

const fighter = classes.find(c => c.name === 'Fighter')!;
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 3, ...extra } as Character);

const EFFECTS: CustomEffect[] = [
    { kind: 'bonus', target: 'ac', bonusType: 'status', value: 2 },
    { kind: 'bonus', target: 'save', save: 'will', bonusType: 'status', value: 1 },
    { kind: 'bonus', target: 'skill', skill: 'athletics', bonusType: 'circumstance', value: 3 },
    { kind: 'bonus', target: 'speed', bonusType: 'status', value: 10 },
    { kind: 'temp-hp', value: 7 },
    { kind: 'resistance', damageType: 'fire', value: 5 },
];

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom buff library store', () => {
    it('keeps saved all resistances valid and derives all damage once after reload', () => {
        const effects: CustomEffect[] = [{ kind: 'resistance', damageType: 'all', value: 5 }];
        upsertCustomBuffDef(buildCustomBuffDef({ name: 'Protezione', effects })!);
        resetCustomPackCache();
        const [saved] = getCustomBuffDefs();
        const active = recalculateCharacter(applyCustomBuffDef(build(), saved));
        const again = recalculateCharacter(active);
        expect(again.resistances.filter(r => r.type === 'all-damage').map(r => r.value)).toEqual([5]);
        expect(saved.effects).toEqual(effects);
    });

    it('saves, edits, copies, deletes and survives a pack reload', () => {
        const def = buildCustomBuffDef({ name: 'Benedizione', nameIt: 'Benedizione IT', description: 'd', descriptionIt: 'di', effects: EFFECTS })!;
        expect(def.id).toBe('custom:benedizione');
        upsertCustomBuffDef(def);
        upsertCustomBuffDef({ ...def, description: 'nuovo' });
        expect(getCustomBuffDefs()).toHaveLength(1);

        const copy = copyCustomBuffDef(def, 'copia');
        expect(copy.id).not.toBe(def.id);
        upsertCustomBuffDef(copy);
        expect(getCustomBuffDefs()).toHaveLength(2);

        resetCustomPackCache(); // reload from localStorage
        const reloaded = getCustomBuffDefs().find(b => b.id === def.id)!;
        expect(reloaded.effects).toEqual(EFFECTS);
        expect(reloaded.description).toBe('nuovo');
        expect(customBuffName(reloaded, 'it')).toBe('Benedizione IT');
        expect(customBuffName(reloaded, 'en')).toBe('Benedizione');

        removeCustomBuffDef(def.id);
        expect(getCustomBuffDefs().map(b => b.id)).toEqual([copy.id]);
    });

    it('is exported and imported with the pack; older packs without buffs load', () => {
        upsertCustomBuffDef(buildCustomBuffDef({ name: 'Inno', effects: [EFFECTS[0]] })!);
        const json = exportCustomPackJson();
        setCustomPack(emptyCustomPack());
        expect(getCustomBuffDefs()).toHaveLength(0);
        expect(importCustomPackJson(json)).toMatchObject({ ok: true, added: 1 });
        expect(getCustomBuffDefs()[0].name).toBe('Inno');

        localStorage.setItem('pf2e-custom-pack', JSON.stringify({ version: 1, feats: [], heritages: [], specials: [], backgrounds: [] }));
        resetCustomPackCache();
        expect(getCustomPack().buffs).toEqual([]);
    });

    it('needs a name', () => {
        expect(buildCustomBuffDef({ name: '  ', effects: [] })).toBeNull();
    });
});

describe('effectsFromBuffForm', () => {
    const form = { bonus: 1, type: 'status' as const, selector: 'attack' as const, condition: '', resistanceType: 'fire' };
    it('maps the quick form to effects', () => {
        expect(effectsFromBuffForm(form)).toEqual([{ kind: 'bonus', bonusType: 'status', value: 1, target: 'attack' }]);
        expect(effectsFromBuffForm({ ...form, selector: 'fortitude' })[0]).toMatchObject({ target: 'save', save: 'fortitude' });
        expect(effectsFromBuffForm({ ...form, selector: 'all-saves', type: 'penalty', condition: 'x' })[0])
            .toMatchObject({ target: 'save', save: 'all', bonusType: 'untyped', condition: 'x' });
        expect(effectsFromBuffForm({ ...form, selector: 'resistance', bonus: 5 })).toEqual([{ kind: 'resistance', damageType: 'fire', value: 5 }]);
    });
});

describe('applied library buff changes the sheet', () => {
    const model = (duration: number, effects = EFFECTS.slice(0, 2)) =>
        recalculateCharacter(applyCustomBuffDef(build(), buildCustomBuffDef({ name: 'Doppio', effects, duration })!));
    const reopen = (c: Character) => recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
    const cards = (c: Character) => listMobileBuffCards(c.buffs, c.pausedBuffs ?? [], []).filter(b => b.buff.name === 'Doppio');

    it('sospende solo la CA, mantiene Volontà e le due carte anche alla riapertura', () => {
        const c = model(3);
        const ac = cards(c)[0].buff;
        const paused = reopen(updateCustomBuff(c, ac, 'toggle'));
        expect(getBuffBonus(paused.buffs, 'will')).toBe(1);
        expect(getBuffBonus(paused.buffs, 'ac')).toBe(0);
        expect(cards(paused)).toHaveLength(2);
        const next = reopen(applyTurnStartEffects(tickTurnEffects(paused)));
        expect(cards(next).map(b => b.buff.duration)).toEqual([2, 2]);
        const both = reopen(updateCustomBuff(next, cards(next)[0].buff, 'toggle'));
        expect(both.pausedBuffs).toHaveLength(2);
        const back = reopen(updateCustomBuff(both, both.pausedBuffs!.find(b => b.id === ac.id)!, 'toggle'));
        expect(getBuffBonus(back.buffs, 'ac')).toBe(2);
        expect(getBuffBonus(back.buffs, 'will')).toBe(0);
        expect(cards(reopen(applyTurnStartEffects(applyTurnStartEffects(back))))).toHaveLength(0);
    });

    it('a zero round il modello si comporta come la carta manuale', () => {
        const c = model(1);
        const ac = cards(c)[0].buff;
        const normal = { ...ac, id: 'plain', source: undefined };
        const plain = reopen(updateCustomBuff(addBuffToCharacter(build(), normal), normal, 'duration', 0));
        const zero = reopen(updateCustomBuff(c, ac, 'duration', 0));
        expect(cards(zero).map(b => b.buff.duration)).toEqual([0, 0]);
        expect(getBuffBonus(zero.buffs, 'ac')).toBe(getBuffBonus(plain.buffs, 'ac'));
    });

    it('sospendere la sola carta Velocità ferma anche resistenza e orologio, fino alla ripresa', () => {
        const c = reopen({ ...model(2, [EFFECTS[3], EFFECTS[5]]), ancestryId: ancestries.find(a => a.name === 'Human')!.id });
        expect(c.speed.land).toBe(35);
        const paused = reopen(updateCustomBuff(c, cards(c)[0].buff, 'toggle'));
        expect(paused.speed.land).toBe(c.speed.land - 10);
        expect.soft(paused.resistances?.some(r => r.type === 'Fire')).toBeFalsy();
        const stopped = reopen(applyTurnStartEffects(tickTurnEffects(paused)));
        expect(stopped.customBuffs?.[0]).toMatchObject({ duration: 2 });
        expect(stopped.customBuffs?.[0].seenTurn).toBeFalsy();
        const back = reopen(updateCustomBuff(stopped, cards(stopped)[0].buff, 'toggle'));
        expect(back.resistances?.some(r => r.type === 'Fire' && r.value === 5)).toBe(true);
        const ended = reopen(applyEncounterEndEffects(tickTurnEffects(back)));
        expect(ended.resistances?.some(r => r.type === 'Fire')).toBeFalsy();
        expect(cards(ended)).toHaveLength(0);
    });

    it('senza carte al livello corrente il modello prosegue, anche se una carta futura è in pausa', () => {
        const c = model(3, [{ ...EFFECTS[0], minLevel: 3 }, EFFECTS[5]]);
        const low = reopen({ ...updateCustomBuff(c, cards(c)[0].buff, 'toggle'), level: 2 });
        const next = reopen(applyTurnStartEffects(tickTurnEffects(low)));
        expect(next.resistances?.some(r => r.type === 'Fire')).toBe(true);
        expect(next.customBuffs?.[0].duration).toBe(2);
        const up = reopen({ ...next, level: 3 });
        expect(up.resistances?.some(r => r.type === 'Fire')).toBeFalsy();
        expect(reopen(applyTurnStartEffects(up)).customBuffs?.[0].duration).toBe(2);
    });

    it('la pausa non rimborsa PF temporanei, punti focalizzazione o usi innati già spesi', () => {
        const c = model(3, [EFFECTS[0], EFFECTS[4], { kind: 'focus-point', value: 2 },
            { kind: 'innate-spell', spellId: getSpells().find(s => s.name === 'Shield')!.id, tradition: 'arcane', uses: 2 }]);
        const spent = reopen({ ...c, hitPoints: { ...c.hitPoints, temporary: 4 }, spellcasting: { ...c.spellcasting!,
            focusPool: { current: 1, max: 2 }, innateSpells: c.spellcasting!.innateSpells!.map(s => ({ ...s, uses: 1 })) } });
        const off = reopen(updateCustomBuff(spent, cards(spent)[0].buff, 'toggle'));
        const on = reopen(updateCustomBuff(off, cards(off)[0].buff, 'toggle'));
        expect(on.hitPoints.temporary).toBe(4);
        expect(on.spellcasting?.innateSpells).toMatchObject([{ uses: 1 }]);
        expect(on.spellcasting?.focusPool).toMatchObject({ current: 1, max: 2 });
    });

    it('una formula a zero non crea una carta né tiene accesa la seconda copia del modello', () => {
        const effects: CustomEffect[] = [EFFECTS[0], EFFECTS[5], { kind: 'bonus', target: 'attack', bonusType: 'status', value: 'half-level' }];
        const two = reopen({ ...applyCustomBuffDef(model(3, effects), buildCustomBuffDef({ name: 'Doppio', effects, duration: 3 })!), level: 1 });
        expect(cards(two)).toHaveLength(2);
        const paused = reopen(updateCustomBuff(two, cards(two)[1].buff, 'toggle'));
        const after = reopen(applyTurnStartEffects(tickTurnEffects(paused)));
        expect.soft(after.customBuffs?.map(b => b.duration)).toEqual([2, 3]);
        expect(after.resistances?.filter(r => r.type === 'Fire')).toHaveLength(1);
    });

    it('la pausa appartiene allo stesso effetto anche scendendo e risalendo di livello', () => {
        const c = model(3, [{ ...EFFECTS[0], minLevel: 3 }, EFFECTS[1]]);
        const paused = reopen(updateCustomBuff(c, cards(c)[0].buff, 'toggle'));
        const low = reopen({ ...paused, level: 1 });
        expect(getBuffBonus(low.buffs, 'will')).toBe(1);
        const back = reopen({ ...low, level: 3 });
        expect(getBuffBonus(back.buffs, 'ac')).toBe(0);
        expect(cards(back)).toHaveLength(2);
    });

    it('una carta condizionata spenta si può riaccendere anche dopo aver perso la spunta sul tiro', () => {
        const c = model(2, [{ kind: 'bonus', target: 'ac', bonusType: 'status', value: 2, condition: 'Test' }, EFFECTS[1]]);
        const paused = reopen(updateCustomBuff(c, c.buffs.find(b => b.condition === 'Test')!, 'toggle'));
        expect(cards(paused)).toHaveLength(2);
        expect(getBuffBonus(paused.buffs, 'will')).toBe(1);
    });

    it('Fine incontro dopo un turno chiude Benedizione, bonus manuale e modello breve anche dopo il salvataggio', () => {
        const c = model(10);
        const paused = reopen(updateCustomBuff(c, cards(c)[0].buff, 'toggle'));
        const bless = addBuffToCharacter(paused, { ...BUFF_PRESETS[0], id: 'bless' });
        const manual = addBuffToCharacter(bless, { ...BUFF_PRESETS[0], id: 'manual', duration: 2 });
        expect(applyEncounterEndEffects(manual).buffs).toEqual(manual.buffs);
        for (const step of [applyTurnStartEffects, tickTurnEffects]) {
            const ended = reopen(applyEncounterEndEffects(reopen(step(manual))));
            expect(getBuffBonus(ended.buffs, 'attack')).toBe(0);
            expect(cards(ended)).toHaveLength(0);
            expect(ended.customBuffs).toEqual([]);
        }
    });

    it('conta la durata iniziale di 12 round, anche a 8 o 1, e per i vecchi bonus solo l’ultimo round', () => {
        const c = addBuffToCharacter(model(12), { ...BUFF_PRESETS[0], duration: 12, id: 'long' });
        const old = { ...BUFF_PRESETS[0], duration: 8, id: 'old' };
        for (const left of [1, 8]) {
            const next = setBuffDuration(setBuffDuration(c, 'long', left), cards(c)[0].buff.id, left);
            const ended = reopen(applyEncounterEndEffects(tickTurnEffects(reopen({ ...next, buffs: [...next.buffs, { ...old, duration: left }] }))));
            expect(cards(ended)).toHaveLength(2);
            expect(ended.buffs.some(b => b.id === 'long')).toBe(true);
            expect(ended.buffs.some(b => b.id === 'old')).toBe(left > 1);
        }
    });
    it('multi-effect buff changes AC, save, skill, speed, temp HP and resistance; removing restores them', () => {
        const base = build();
        const def = buildCustomBuffDef({ name: 'Benedizione', effects: EFFECTS })!;
        const on = recalculateCharacter(applyCustomBuffDef(base, def));

        expect(on.customBuffs).toHaveLength(1);
        expect(getBuffBonus(on.buffs, 'ac') - getBuffBonus(base.buffs, 'ac')).toBe(2);
        expect(getBuffBonus(on.buffs, 'will')).toBe(1);
        expect(getBuffBonus(on.buffs, 'skill-athletics')).toBe(3);
        expect(getBuffBonus(on.buffs, 'speed')).toBe(10);
        expect(on.hitPoints.temporary).toBeGreaterThanOrEqual(7);
        expect(on.resistances?.some(r => r.type === 'Fire' && r.value === 5)).toBe(true);
                const buffRow = on.buffs!.find(b => b.selector === 'ac')!;
        expect(appliedCustomBuffIdOfBuff(on, buffRow)).toBe(on.customBuffs![0].id);

        // stored library survives; the sheet keeps its own snapshot even if the definition changes later
        upsertCustomBuffDef(def);
        const off = recalculateCharacter(removeAppliedCustomBuff(on, on.customBuffs![0].id));
        expect(getBuffBonus(off.buffs, 'ac')).toBe(getBuffBonus(base.buffs, 'ac'));
        expect(getBuffBonus(off.buffs, 'will')).toBe(0);
        expect(getBuffBonus(off.buffs, 'skill-athletics')).toBe(0);
        expect(on.hitPoints.temporary).toBeGreaterThan(off.hitPoints.temporary);
        expect(off.resistances?.some(r => r.type === 'Fire')).toBeFalsy();
        expect(off.buffs?.some(b => b.selector === 'speed' && b.bonus === 10)).toBeFalsy();
    });
});
