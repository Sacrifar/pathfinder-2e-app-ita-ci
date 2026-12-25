import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getDruidOrderFeatures } from './archetypeChoiceOptions';
import { DRUID_ORDERS, getDruidOrder, isLeafOrder, getAllDruidOrderSpellIds } from './druidOrderSystem';
import { getSpecializationTrainedSkills } from './specializationSkills';
import type { InnateSpellGrant } from '../data/innateSpellSources';
import { CLASS_INNATE_SPELL_SOURCES } from '../data/innateSpellSourcesClass';
import { getGrantedFeatIdsForLevel } from '../data/classGrantedFeats';

const druidId = classes.find(c => c.name === 'Druid')!.id;
const mk = (order: string, level = 1): Character => ({
    ...createEmptyCharacter(), classId: druidId, level, classSpecializationId: order,
}) as unknown as Character;
const spellName = (id: string) => getSpells().find(s => s.id === id)?.name;

describe('Druidic Order (Player Core, Rage of Elements)', () => {
    it('ha 9 ordini con spell id e feat reali', () => {
        const orders = Object.values(DRUID_ORDERS);
        expect(orders).toHaveLength(9);
        for (const o of orders) {
            expect(spellName(o.orderSpell.spellId)).toBe(o.orderSpell.spellName);
            expect(getFeats().some(f => f.id === o.orderFeat)).toBe(true);
            expect(o.anathema.join(' ')).not.toMatch(/metal/i);
        }
    });

    it.each([
        ['order_animal', 'athletics', 'Heal Animal', 'animal-companion'],
        ['order_leaf', 'diplomacy', 'Cornucopia', 'leshy-familiar'],
        ['order_storm', 'acrobatics', 'Tempest Surge', 'storm-born'],
        ['order_wild', 'intimidation', 'Untamed Shift', 'untamed-form'],
        ['order_cultivation', 'crafting', 'Cornucopia', 'leshy-familiar'],
        ['order_flame', 'acrobatics', 'Wildfire', 'fire-lung'],
        ['order_spore', 'intimidation', 'Mushroom Patch', 'leshy-familiar'],
        ['order_stone', 'crafting', 'Crushing Ground', 'steadying-stone'],
        ['order_wave', 'medicine', 'Rising Surf', 'shore-step'],
    ])('%s: abilità, incantesimo focale e talento', (order, skill, spell, feat) => {
        const c = recalculateCharacter(mk(order));
        expect(getSpecializationTrainedSkills(c)).toEqual([skill]);
        expect((c.spellcasting?.focusSpells || []).map(id => spellName(id))).toContain(spell);
        expect(c.spellcasting?.focusPool?.max).toBeGreaterThanOrEqual(1);
        expect(getGrantedFeatIdsForLevel(druidId, order, 1)).toEqual([feat]);
    });

    it('cambiare ordine sostituisce l\'incantesimo focale', () => {
        const a = recalculateCharacter(mk('order_animal'));
        const b = recalculateCharacter({ ...a, classSpecializationId: 'order_wave' });
        const names = (b.spellcasting?.focusSpells || []).map(id => spellName(id));
        expect(names).toContain('Rising Surf');
        expect(names).not.toContain('Heal Animal');
    });

    it('Cultivation e Spore contano come ordine della foglia', () => {
        expect(isLeafOrder(mk('order_cultivation'))).toBe(true);
        expect(isLeafOrder(mk('order_spore'))).toBe(true);
        expect(isLeafOrder(mk('order_flame'))).toBe(false);
        expect(getDruidOrder(mk('order_stone'))?.orderSkill).toBe('crafting');
        expect(getAllDruidOrderSpellIds()).toHaveLength(8);
    });
});

describe('Order Magic', () => {
    it('concede l\'incantesimo d\'ordine scelto sul talento e lo toglie se il talento viene rimosso', () => {
        const wave = getDruidOrderFeatures().find(o => o.name === 'Wave Order')!;
        const feat = getFeats().find(f => f.name === 'Order Magic')!;
        const base = mk('order_animal', 4);
        base.feats = [{ featId: feat.id, level: 4, source: 'class', choiceMap: { orderMagic: wave.id } }] as unknown as Character['feats'];
        const a = recalculateCharacter(base);
        const names = (a.spellcasting?.focusSpells || []).map(id => spellName(id));
        expect(names).toEqual(expect.arrayContaining(['Heal Animal', 'Rising Surf']));
        const removed = recalculateCharacter({ ...a, feats: [] });
        expect((removed.spellcasting?.focusSpells || []).map(id => spellName(id))).toEqual(['Heal Animal']);
    });
});

describe('Advanced Elemental Spell', () => {
    it('concede l\'incantesimo avanzato dell\'ordine e +1 Punto Focus', () => {
        const feat = getFeats().find(f => f.name === 'Advanced Elemental Spell')!;
        const base = mk('order_flame', 6);
        base.feats = [{ featId: feat.id, level: 6, source: 'class' }] as unknown as Character['feats'];
        const a = recalculateCharacter(base);
        const all = [...(a.spellcasting?.focusSpells || []), ...(a.spellcasting?.archetypeFocusSpells || [])].map(id => spellName(id));
        expect(all).toEqual(expect.arrayContaining(['Wildfire', 'Combustion']));
        expect(a.spellcasting?.focusPool?.max).toBe(2);
    });
});

describe('Grown of Oak', () => {
    it('Oaken Resilience un rango sotto il massimo', () => {
        const src = (CLASS_INNATE_SPELL_SOURCES['GmSY4YVyzgAZ4I78'].spells as InnateSpellGrant[])[0];
        const rankAt = (lvl: number) => (src.heightenedRankByLevel || []).reduce((r, st) => (lvl >= st.minLevel ? st.rank : r), src.heightenedRank ?? 0);
        for (const lvl of [6, 7, 8, 9, 12, 19, 20]) expect(rankAt(lvl)).toBe(Math.ceil(lvl / 2) - 1);
    });
});
