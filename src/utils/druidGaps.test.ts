import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getSpells } from '../data/pf2e-loader';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { prepareCharacterUpdate } from './characterUpdate';
import { castPreparedSlot, getVisiblePreparedSlots, prepareSpellInSlot } from './preparedSlots';
import {
    ensureDruidGrants, hasDruidPrimalFocus, hasDruidHierophantsPower, getDruidFamiliarAbilityBonus,
    togglePrimalAegis, isPrimalAegisActive, getAvailableDruidSpellshapes, armDruidSpellshape, getArmedDruidSpellshape,
} from './druidGaps';

const druidId = classes.find(c => c.name === 'Druid')!.id;
const feat = (featId: string, level = 1, extra: Record<string, unknown> = {}) => ({ featId, level, source: 'class', slotType: 'class', ...extra });
const mk = (level = 1, feats: unknown[] = [], extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: druidId, level, classSpecializationId: 'order_leaf', feats, ...extra,
}) as unknown as Character;

describe('Druido: concessioni automatiche', () => {
    it('concede Shield Block al Druido e non agli altri', () => {
        expect(ensureDruidGrants(mk()).feats.some(f => f.featId === 'shield-block')).toBe(true);
        const other = { ...mk(), classId: 'x' } as Character;
        expect(ensureDruidGrants(other)).toBe(other);
    });
    it('Voice of Nature concede Animal/Plant Empathy e la sostituisce al cambio scelta', () => {
        let c = ensureDruidGrants(mk(1, [], { druidVoiceOfNature: 'animal-empathy' }));
        expect(c.feats.some(f => f.featId === 'animal-empathy')).toBe(true);
        c = ensureDruidGrants({ ...c, druidVoiceOfNature: 'plant-empathy' });
        expect(c.feats.some(f => f.featId === 'plant-empathy')).toBe(true);
        expect(c.feats.some(f => f.featId === 'animal-empathy')).toBe(false);
        expect(ensureDruidGrants(c)).toBe(c); // idempotente
    });
    it('Order Explorer concede il talento di 1° livello dell\'ordine scelto (non il proprio) e non lo cancella a livello basso', () => {
        const withExplorer = mk(2, [feat('order-explorer', 2, { choiceMap: { order: 'storm-order' } })]);
        const c = ensureDruidGrants(withExplorer);
        expect(c.feats.some(f => f.featId === 'storm-born')).toBe(true);
        const own = ensureDruidGrants(mk(2, [feat('order-explorer', 2, { choiceMap: { order: 'leaf-order' } })]));
        expect(own.feats.filter(f => f.featId === 'leshy-familiar')).toHaveLength(0);
        const removed = ensureDruidGrants({ ...c, feats: c.feats.filter(f => f.featId !== 'order-explorer') });
        expect(removed.feats.some(f => f.featId === 'storm-born')).toBe(false);
    });
});

describe('Druido: livello dei talenti concessi (B599)', () => {
    it('Order Explorer preso a livello 4: il talento dell\'ordine concesso ha il livello del genitore, non 1', () => {
        const c = ensureDruidGrants(mk(10, [feat('order-explorer', 4, { choiceMap: { order: 'storm-order' } })]));
        expect(c.feats.find(f => f.featId === 'storm-born')?.level).toBe(4);
    });
    it('una voce concessa gia\' salvata a livello 1 viene riallineata al livello del genitore, una volta sola', () => {
        const stale = mk(10, [feat('order-explorer', 4, { choiceMap: { order: 'storm-order' } }),
            { featId: 'storm-born', level: 1, source: 'bonus', slotType: 'class', grantedBy: 'feat:order-explorer:0' }]);
        const fixed = ensureDruidGrants(stale);
        expect(fixed.feats.find(f => f.featId === 'storm-born')?.level).toBe(4);
        expect(ensureDruidGrants(fixed)).toBe(fixed);
    });
    it('Shield Block e Voice of Nature sono privilegi di 1° livello: restano a 1, anche a livello 10', () => {
        const c = ensureDruidGrants(mk(10, [], { druidVoiceOfNature: 'animal-empathy' }));
        expect(c.feats.find(f => f.featId === 'shield-block')?.level).toBe(1);
        expect(c.feats.find(f => f.featId === 'animal-empathy')?.level).toBe(1);
    });
});

describe('Druido: Primal Focus, Hierophant\'s Power, famiglio', () => {
    it('rileva Primal Focus solo al livello giusto', () => {
        expect(hasDruidPrimalFocus(mk(12, [feat('primal-focus', 12)]))).toBe(true);
        expect(hasDruidPrimalFocus(mk(10, [feat('primal-focus', 12)]))).toBe(false);
    });
    it('Hierophant\'s Power aggiunge il secondo slot di 10° rango', () => {
        const base = recalculateCharacter(mk(20));
        const withFeat = recalculateCharacter(mk(20, [feat('hierophants-power', 20)]));
        const b = base.spellcasting?.spellSlots?.[10]?.max ?? 0;
        expect(b).toBe(1);
        expect(withFeat.spellcasting?.spellSlots?.[10]?.max).toBe(b + 1);
        expect(hasDruidHierophantsPower(mk(19, [feat('hierophants-power', 12)]))).toBe(false);
    });
    it("Hierophant's Power conserva i due Guarire spesi al 10° dopo la migrazione e la risalita", () => {
        const heal = getSpells().find(s => s.name === 'Heal')!.id;
        let c = recalculateCharacter(mk(20, [feat('Chu6s3xVnpOB64GH', 20)]));
        for (const index of [0, 1]) {
            c = prepareCharacterUpdate(castPreparedSlot(prepareSpellInSlot(c, 10, index, heal, 1), 10, index));
        }
        expect(c.spellcasting!.spellSlots[10]).toEqual({ max: 2, used: 2 });
        const opened = prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
        expect(opened.feats.some(f => f.featId === "hierophant's-power")).toBe(true);
        const low = prepareCharacterUpdate({ ...opened, level: 19 });
        expect(hasDruidHierophantsPower(low)).toBe(false);
        for (const restored of [opened, prepareCharacterUpdate({ ...low, level: 20 })]) {
            expect.soft(restored.spellcasting!.spellSlots[10]).toEqual({ max: 2, used: 2 });
            expect.soft(getVisiblePreparedSlots(restored, 10).filter(s => s.expended && s.spellId === heal)).toHaveLength(2);
            expect.soft(restored.spellcasting!.dormantSlotsUsed?.[10]).toBeUndefined();
        }
    });
    it('Leshy Familiar e Secrets aggiungono abilita\' extra al famiglio', () => {
        expect(getDruidFamiliarAbilityBonus(mk(4, [feat('leshy-familiar'), feat('leshy-familiar-secrets', 4)]))).toBe(2);
        expect(getDruidFamiliarAbilityBonus(mk(1))).toBe(0);
    });
});

describe('Druido: Primal Aegis e plasmaggi', () => {
    it('Primal Aegis applica resistenza = mod. Saggezza a sei tipi e si toglie', () => {
        const c0 = mk(18, [feat('primal-aegis', 18)]);
        c0.abilityScores = { ...c0.abilityScores, wis: 18 };
        const on = togglePrimalAegis(c0);
        expect(isPrimalAegisActive(on)).toBe(true);
        expect(on.resistances?.filter(r => r.id.startsWith('druid:primal-aegis:')).map(r => r.value)).toEqual([4, 4, 4, 4, 4, 4]);
        expect(isPrimalAegisActive(togglePrimalAegis(on))).toBe(false);
        expect(isPrimalAegisActive(recalculateCharacter(on))).toBe(true); // sopravvive al ricalcolo
    });
    it('arma un plasmaggio, Current Spell aggiunge bonus opzionali e disarmando li toglie', () => {
        const c = mk(6, [feat('current-spell', 6), feat('garland-spell', 12)]);
        expect(getAvailableDruidSpellshapes(c).map(s => s.id)).toEqual(['current-spell']); // Garland e' al 12
        const armed = armDruidSpellshape(c, 'current-spell');
        expect(getArmedDruidSpellshape(armed)?.id).toBe('current-spell');
        const opt = (armed.buffs || []).filter(b => b.source === 'druid:spellshape');
        expect(opt.length).toBe(2);
        expect(opt.every(b => !!b.condition)).toBe(true);
        expect(opt.map(b => b.initialDuration)).toEqual([1, 1]);
        const off = armDruidSpellshape(armed, 'current-spell');
        expect(off.druidArmedSpellshape).toBeUndefined();
        expect((off.buffs || []).some(b => b.source === 'druid:spellshape')).toBe(false);
        expect(armDruidSpellshape(c, 'garland-spell')).toBe(c);
    });

    it('armare un plasmaggio del Druido toglie il tipo di danno scelto per Arrivo Ostentato/Esplosivo (sf2-qa1 P2)', () => {
        // armedSpellshapeDamage appartiene al plasmaggio armato prima: con un altro armato non deve restare (né finire nel promemoria al lancio)
        const c = mk(6, [feat('current-spell', 6)], { armedSpellshape: 'ostentatious-arrival', armedSpellshapeDamage: 'acid' });
        const armed = armDruidSpellshape(c, 'current-spell');
        expect(armed.armedSpellshapeDamage).toBeUndefined();
        expect(armed.armedSpellshape).toBeUndefined();
        expect(armed.druidArmedSpellshape).toBe('current-spell');
    });
});

import {
    getAvailableWildShapeForms, activateWildShape, deactivateWildShape, advanceWildShapeDuration, calculateWildShapeDuration,
} from './druidWildShape';

describe('Druido: Forma Selvaggia (Untamed Form)', () => {
    const wild = (level: number, feats: string[]) => mk(level, ['untamed-form', ...feats].map(id => feat(id, 1)));
    it('forme per rango di Untamed Form e talenti, senza forme inventate', () => {
        expect(getAvailableWildShapeForms(wild(1, [])).map(f => f.id)).toEqual(['pest-form']);
        expect(getAvailableWildShapeForms(wild(3, [])).map(f => f.id)).toEqual(['pest-form', 'animal-form']);
        const ids = getAvailableWildShapeForms(wild(13, ['insect-shape', 'elemental-shape', 'dragon-shape', 'monstrosity-shape'])).map(f => f.id);
        expect(ids).toEqual(expect.arrayContaining(['insect-form', 'elemental-form', 'dragon-form']));
        expect(ids).not.toContain('monstrosity-form'); // rango 8 = livello 15, qui 13
        expect(getAvailableWildShapeForms(wild(15, ['dinosaur'])).some(f => f.id === 'dinosaur-form')).toBe(false);
    });
    it('durata: Pest 10 minuti, altre 1 minuto; Form Control 1 ora, Perfect illimitata', () => {
        const c = wild(9, ['form-control']);
        expect(calculateWildShapeDuration(c, 'pest-form')).toBe(100);
        expect(calculateWildShapeDuration(c, 'animal-form')).toBe(10);
        expect(calculateWildShapeDuration(c, 'animal-form', true)).toBe(600);
        expect(calculateWildShapeDuration(wild(18, ['form-control', 'perfect-form-control']), 'animal-form', true)).toBe(-1);
    });
    it('attiva la forma con bonus e resistenze dei talenti e li toglie alla fine', () => {
        const c = wild(12, ['ferocious-shape', 'elemental-shape', 'dragon-shape']);
        const on = { ...c, ...activateWildShape(c, 'animal-form', { dragonResistance: 'poison' }) } as Character;
        expect(on.druidWildShape?.isActive).toBe(true);
        expect(on.buffs?.some(b => b.selector === 'skill-athletics' && !!b.condition)).toBe(true);
        expect(on.resistances?.map(r => r.type).sort()).toEqual(['fire', 'poison']);
        const off = { ...on, ...deactivateWildShape(on) } as Character;
        expect(off.buffs?.some(b => b.source === 'druid:wildshape')).toBeFalsy();
        expect(off.resistances?.length ?? 0).toBe(0);
        const ended = { ...on, ...advanceWildShapeDuration(on, 10) } as Character;
        expect(ended.druidWildShape?.isActive).toBe(false);
    });
});

import { getVerdantWeaponOptions, ensureVerdantWeapon } from './druidGaps';

describe('Druido: Verdant Weapon', () => {
    it('aggiunge l\'arma-seme all\'equipaggiamento, sposta le rune al cambio e la toglie senza il talento', () => {
        const base = recalculateCharacter(mk(1, [feat('verdant-weapon')]));
        const opts = getVerdantWeaponOptions(base);
        expect(opts.length).toBeGreaterThan(1);
        expect(opts.every(w => w.level === 0 && w.category !== 'advanced')).toBe(true);
        const a = ensureVerdantWeapon({ ...base, druidVerdantWeapon: opts[0].id });
        expect(a.equipment.filter(e => e.instanceId === 'druid:verdant-weapon')).toHaveLength(1);
        const withRunes = { ...a, equipment: a.equipment.map(e => ({ ...e, runes: { potency: 1 } as never })) };
        const b = ensureVerdantWeapon({ ...withRunes, druidVerdantWeapon: opts[1].id });
        expect(b.equipment.filter(e => e.instanceId === 'druid:verdant-weapon')).toHaveLength(1);
        expect(b.equipment[0].id).toBe(opts[1].id);
        expect((b.equipment[0].runes as { potency?: number }).potency).toBe(1);
        expect(ensureVerdantWeapon({ ...b, feats: [] }).equipment).toHaveLength(0);
    });
});

import { DRUID_FEAT_REMINDERS, getDruidFeatReminders } from './druidGaps';
import { getFeatById } from '../data';

it('tutti i promemoria prima e dopo la migrazione seguono il livello', () => {
    for (const row of DRUID_FEAT_REMINDERS) {
        const f = getFeatById(row.featIds[0])!;
        for (const id of [f.id, f.rawId!]) {
            const plan = [feat(id, f.level)];
            expect(getDruidFeatReminders(mk(f.level, plan)), id).toContain(row);
            expect(getDruidFeatReminders(mk(f.level - 1, plan))).not.toContain(row);
        }
    }
});

it('Pristine Weapon indica il sanguinamento persistente nel dettaglio inglese', () => {
    expect(getFeatById('pristine-weapon')!.description).toContain('1d6 persistent bleed');
});

describe('Druido: promemoria dei talenti', () => {
    it('Wildsong sempre, gli altri solo con il talento', () => {
        expect(getDruidFeatReminders(mk()).map(r => r.name)).toEqual(['Wildsong']);
        expect(getDruidFeatReminders(mk(8, [feat('fey-caller', 8), feat('shore-step')])).map(r => r.name)).toEqual(['Wildsong', 'Shore Step', 'Fey Caller']);
    });
});

import { checkPrerequisites } from './prereqValidator';
import { checkDruidOrderPrereq } from './druidOrderSystem';

describe('Druido: appartenenza all\'ordine per i prerequisiti', () => {
    it('ordine proprio, Order Explorer, varianti della foglia e incantesimo d\'ordine', () => {
        const leaf = mk(4);
        expect(checkDruidOrderPrereq('leaf order', leaf)).toBe(true);
        expect(checkDruidOrderPrereq('storm order', leaf)).toBe(false);
        expect(checkDruidOrderPrereq('tempest surge order spell', leaf)).toBe(false);
        const storm = mk(4, [], { classSpecializationId: 'order_storm' });
        expect(checkDruidOrderPrereq('tempest surge order spell', storm)).toBe(true);
        expect(checkDruidOrderPrereq('flame stone storm or wave order', storm)).toBe(true);
        expect(checkDruidOrderPrereq('leaf order or Untamed Form', storm)).toBe(false);
        const spore = mk(4, [], { classSpecializationId: 'order_spore' });
        expect(checkDruidOrderPrereq('leaf order', spore)).toBe(true);
        const explorer = mk(4, [feat('order-explorer', 2, { choiceMap: { order: 'storm-order' } })]);
        expect(checkDruidOrderPrereq('storm order', explorer)).toBe(true);
        expect(checkDruidOrderPrereq('storm order', { ...explorer, level: 1 })).toBe(false);
        const wild = mk(4, [], { classSpecializationId: 'order_wild' });
        expect(checkDruidOrderPrereq('leaf order or Untamed Form', wild)).toBe(true);
        expect(checkDruidOrderPrereq('level 3', leaf)).toBeNull();
    });
    it('Green Empathy: soddisfatto con ordine della foglia, non con tempesta, si\' con Order Explorer', () => {
        const ge = { id: 'green-empathy', name: 'Green Empathy', level: 2, prerequisites: ['leaf order'] } as unknown as Parameters<typeof checkPrerequisites>[0];
        expect(checkPrerequisites(ge, mk(2)).reasons).toEqual([]);
        const storm = mk(2, [], { classSpecializationId: 'order_storm' });
        expect(checkPrerequisites(ge, storm).met).toBe(false);
        const explorer = mk(4, [feat('order-explorer', 2, { choiceMap: { order: 'leaf-order' } })], { classSpecializationId: 'order_storm' });
        expect(checkPrerequisites(ge, explorer).met).toBe(true);
    });
});
