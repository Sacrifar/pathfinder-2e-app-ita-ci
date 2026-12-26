import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getSpellFlatDamageModifiers, spellPredicateAllows } from './spellFlatDamage';
import { recalculateCharacter } from './characterRecalculator';
import { resolveSpellDamage } from './spellRollModifiers';
import { setSituationToggle } from './situationalToggles';
import { mapFlatModifierSelector, expandAbilityBasedSelector } from './recalcModifiers';

function withFeat(name: string, useRawId: boolean, level = 5): Character {
    const feat = getFeats().find(f => f.name === name)!;
    expect(feat).toBeDefined();
    return { ...createEmptyCharacter(), level, feats: [{ featId: useRawId ? (feat.rawId || feat.id) : feat.id, level: feat.level ?? 1, source: 'ancestry', slotType: 'ancestry', choices: [] }] } as unknown as Character;
}

describe('spell-damage FlatModifier (lotto F3)', () => {
    it.each([[false], [true]])('Burn It!: +max(floor(rango/2),1) di stato, spunta sul tiro (rawId=%s)', (raw) => {
        const c = withFeat('Burn It!', raw);
        const at = (rank: number) => getSpellFlatDamageModifiers(c, { name: 'Fireball', traits: ['fire'], damage: '6d6 fire' }, rank);
        expect(at(1)).toHaveLength(1);
        expect(at(1)[0]).toMatchObject({ bonus: 1, bonusType: 'status', selectors: ['spell-damage'], source: 'Burn It!' });
        expect(at(3)[0].bonus).toBe(1);
        expect(at(4)[0].bonus).toBe(2);
        expect(at(9)[0].bonus).toBe(4);
    });

    // QA giro F, riga 13: il +1 «ai danni persistenti da fuoco» di Burn It! finiva nei danni sempre attivi (6d6+1 sulla Palla di Fuoco)
    it('Burn It!: il +1 al danno persistente non e\' un bonus sempre attivo al danno diretto', () => {
        const c = recalculateCharacter(withFeat('Burn It!', false));
        expect((c.buffs ?? []).filter(b => b.selector === 'damage')).toEqual([]);
        expect(resolveSpellDamage(c, { name: 'Fireball' }, '6d6 fire', 3).damage).toBe('6d6 fire');
    });

    it('Burn It!: solo per incantesimi che infliggono danno da fuoco («spells … that deal fire damage»)', () => {
        const c = withFeat('Burn It!', false);
        expect(getSpellFlatDamageModifiers(c, { name: 'Ray of Frost', traits: ['cold'], damage: '2d4 cold' }, 3)).toEqual([]);
        expect(getSpellFlatDamageModifiers(c, { name: 'Fireball', traits: ['fire'], damage: '6d6 fire' }, 3)).toHaveLength(1);
    });

    it('Oath of the Slayer: solo sugli incantesimi di devozione del Campione, non su un altro incantesimo; stesso valore del Colpo', () => {
        const oath = getFeats().find(f => f.id === 'oath-of-the-slayer')!;
        const c = { ...createEmptyCharacter(), level: 7, feats: [{ featId: oath.id, level: 7, source: 'class', choices: [] }] } as unknown as Character;
        const devotion = getSpellFlatDamageModifiers(c, { name: 'Lay on Hands', traits: ['champion', 'focus'], damage: '1d6 vitality' }, 4);
        expect(devotion.map(m => m.bonus)).toEqual([2]);
        // un incantesimo qualsiasi (nemmeno un Colpo): nessuna spunta
        expect(getSpellFlatDamageModifiers(c, { name: 'Fireball', traits: ['fire'], damage: '6d6 fire' }, 4)).toEqual([]);
        expect(getSpellFlatDamageModifiers(c, { name: 'Shield', traits: ['force'] }, 4)).toEqual([]);
    });

    it('Oath of the Slayer, raddoppio acceso: due spunte sugli incantesimi di devozione, nessuna su Fireball', () => {
        const oath = getFeats().find(f => f.id === 'oath-of-the-slayer')!;
        const base = { ...createEmptyCharacter(), level: 7, feats: [{ featId: oath.id, level: 7, source: 'class', choices: [] }] } as unknown as Character;
        const doubled = setSituationToggle(base, 'self:effect:oath-of-the-slayer-double', true);
        const devotion = getSpellFlatDamageModifiers(doubled, { name: 'Lay on Hands', traits: ['champion', 'focus'], damage: '1d6 vitality' }, 4);
        expect(devotion.map(m => m.bonus)).toEqual([2, 2]);
        expect(getSpellFlatDamageModifiers(doubled, { name: 'Fireball', traits: ['fire'], damage: '6d6 fire' }, 4)).toEqual([]);
        // senza l'interruttore una sola spunta
        expect(getSpellFlatDamageModifiers(base, { name: 'Lay on Hands', traits: ['champion', 'focus'], damage: '1d6 vitality' }, 4).map(m => m.bonus)).toEqual([2]);
    });

    it('senza il talento nessuna spunta; una cura pura non la riceve', () => {
        expect(getSpellFlatDamageModifiers({ ...createEmptyCharacter(), level: 5 } as Character, { name: 'Fireball' }, 3)).toEqual([]);
        expect(getSpellFlatDamageModifiers(withFeat('Burn It!', false), { name: 'Heal', healingOnly: true }, 3)).toEqual([]);
    });

    it('Dokkaebi Fire con Burn It!: la copia con lo stesso slug non raddoppia, e solo per Ignition', () => {
        const burn = withFeat('Burn It!', false);
        const dok = getFeats().find(f => f.name === 'Dokkaebi Fire')!;
        const c = { ...burn, feats: [...burn.feats, { featId: dok.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: [] }] } as Character;
        const mods = getSpellFlatDamageModifiers(c, { name: 'Fireball', damage: '6d6 fire' }, 4);
        expect(mods.map(m => [m.source, m.bonus, m.bonusType])).toEqual([['Burn It!', 2, 'status']]);
        // Ignition (fuoco): Burn It! una sola volta; la copia mentale di Dokkaebi Fire vale solo per un incantatore occulto innato, che qui non c'è
        expect(getSpellFlatDamageModifiers(c, { name: 'Ignition', damage: '2d4 fire' }, 4).filter(m => m.bonusType === 'status')).toHaveLength(1);
    });

    it('il predicato item: decide dall\'incantesimo, un atomo ignoto resta una conferma', () => {
        const c = createEmptyCharacter() as Character;
        expect(spellPredicateAllows(['item:slug:ignition'], { name: 'Ignition' }, c)).toBe(true);
        expect(spellPredicateAllows(['item:slug:ignition'], { name: 'Fireball' }, c)).toBe(false);
        expect(spellPredicateAllows(['item:trait:focus', 'item:trait:necromancer'], { name: 'X', traits: ['focus'] }, c)).toBe(false);
        expect(spellPredicateAllows([{ not: 'item:trait:focus' }], { name: 'X', traits: ['focus'] }, c)).toBe(false);
        expect(spellPredicateAllows(['psychic-duel'], { name: 'X' }, c)).toBe(true);
    });
});

describe('alias dei selettori FlatModifier (lotto F3)', () => {
    it('mappa i selettori letti come spunte sul tiro', () => {
        expect(mapFlatModifierSelector('check')).toBe('check');
        expect(mapFlatModifierSelector('all')).toBe('check');
        expect(mapFlatModifierSelector('lore')).toBe('lore-skill-check');
        expect(mapFlatModifierSelector('lore-check')).toBe('lore-skill-check');
        expect(mapFlatModifierSelector('sailing')).toBe('skill-sailing-lore');
        expect(mapFlatModifierSelector('midwifery')).toBe('skill-midwifery-lore');
        expect(mapFlatModifierSelector('esoteric')).toBe('skill-esoteric-lore');
        expect(mapFlatModifierSelector('bardic')).toBe('skill-bardic-lore');
        expect(mapFlatModifierSelector('melee-attack-roll')).toBe('melee-attack');
        expect(mapFlatModifierSelector('unarmed-attack-roll')).toBe('unarmed-attack');
        expect(mapFlatModifierSelector('unarmed-strike-attack')).toBe('unarmed-attack');
        expect(mapFlatModifierSelector('fotitude')).toBe('fortitude');
        // the damage of Strikes only, never of spells
        expect(mapFlatModifierSelector('attack-damage')).toBe('damage');
        expect(mapFlatModifierSelector('spell-damage')).toBeNull();
    });

    it('cha-skill-check / dex-skill-check: ogni abilità di quella caratteristica', () => {
        expect(expandAbilityBasedSelector('cha-skill-check')).toContain('skill-deception');
        expect(expandAbilityBasedSelector('dex-skill-check')).toEqual(expect.arrayContaining(['skill-acrobatics', 'skill-stealth', 'skill-thievery']));
        expect(expandAbilityBasedSelector('int-skill-check')).toContain('lore-skill-check');
    });
});
