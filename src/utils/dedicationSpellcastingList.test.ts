import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getDedicationSpellcastingList, computeArchetypeSlots } from './dedicationSpellcasting';
import { isFeatAvailableForCharacter } from './featAvailability';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const featId = (name: string) => getFeats().find(f => f.name === name)!.id;
const feats = (...names: Array<[string, number]>) => names.map(([n, level]) => ({ featId: featId(n), level, source: 'class' }));
const make = (cls: string, level: number, list: Array<[string, number]>) =>
    ({ ...createEmptyCharacter(), classId: classId(cls), level, feats: feats(...list) }) as unknown as Character;

describe('several caster dedications (6.2)', () => {
    it('Fighter with Wizard and Cleric dedications keeps both entries', () => {
        const ch = recalculateCharacter(make('Fighter', 8, [
            ['Wizard Dedication', 2], ['Basic Wizard Spellcasting', 4],
            ['Cleric Dedication', 6], ['Basic Cleric Spellcasting', 8],
        ]));
        expect(getDedicationSpellcastingList(ch).map(e => e.archetypeSlug)).toEqual(['wizard', 'cleric']);
        expect(ch.spellcasting?.tradition).toBe('arcane');
        expect(ch.spellcasting?.spellSlots[1]?.max).toBe(1);
        expect(ch.spellcasting?.archetypeEntries?.[0]).toMatchObject({ archetypeSlug: 'cleric', tradition: 'divine', keyAbility: 'wis' });
        expect(ch.spellcasting?.archetypeEntries?.[0].spellSlots[3]?.max).toBe(1);
    });

    it('a caster class with two dedications: first in archetypeEntry, second in archetypeEntries', () => {
        const ch = recalculateCharacter(make('Wizard', 8, [
            ['Cleric Dedication', 2], ['Basic Cleric Spellcasting', 4], ['Druid Dedication', 6],
        ]));
        expect(ch.spellcasting?.archetypeEntry?.archetypeSlug).toBe('cleric');
        expect(ch.spellcasting?.archetypeEntries?.map(e => e.archetypeSlug)).toEqual(['druid']);
    });

    it('removing the second dedication drops its entry', () => {
        const ch = recalculateCharacter(make('Fighter', 8, [['Wizard Dedication', 2], ['Cleric Dedication', 6]]));
        expect(ch.spellcasting?.archetypeEntries).toHaveLength(1);
        const one = recalculateCharacter({ ...ch, feats: ch.feats.slice(0, 1) } as Character);
        expect(one.spellcasting?.archetypeEntries).toBeUndefined();
    });
});

describe('more spellcasting archetypes (6.3)', () => {
    it('Necromancer, Infernal Pactbreaker and Prophet of Kalistrade give slots', () => {
        const necro = recalculateCharacter(make('Fighter', 4, [['Necromancer Dedication', 2], ['Basic Necromancer Spellcasting', 4]]));
        expect(necro.spellcasting).toMatchObject({ tradition: 'occult', keyAbility: 'int' });
        expect(necro.spellcasting?.spellSlots[1]?.max).toBe(1);
        const pact = recalculateCharacter(make('Fighter', 4, [['Infernal Pactbreaker Dedication', 2], ['Basic Pactbreaker Spellcasting', 4]]));
        expect(pact.spellcasting).toMatchObject({ tradition: 'divine', keyAbility: 'int' });
        const prophet = recalculateCharacter(make('Fighter', 4, [['Prophet of Kalistrade Dedication', 2], ['Basic Prophet Spellcasting', 4]]));
        expect(prophet.spellcasting).toMatchObject({ tradition: 'occult', keyAbility: 'cha', spellcastingType: 'spontaneous' });
    });
});

describe('skill-category archetype feats need their dedication (6.4)', () => {
    it('Medical Researcher is unavailable without Medic Dedication', () => {
        const feat = getFeats().find(f => f.category === 'skill' && f.traits.includes('archetype') && !/Dedication$/.test(f.name))!;
        const ch = make('Fighter', 4, []);
        expect(isFeatAvailableForCharacter(ch, feat, 4)).toMatchObject({ available: false, reason: 'missing-dedication' });
    });
});

describe('Breadth feats and archetype spell ranks', () => {
    it('computeArchetypeSlots: Breadth adds 1 to every rank except the two highest', () => {
        const all = { basic: true, expert: true, master: true };
        expect(computeArchetypeSlots(20, all, true)).toEqual({ 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 1, 8: 1 });
        expect(computeArchetypeSlots(20, all)).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 });
        expect(computeArchetypeSlots(6, { basic: true, expert: false, master: false }, true)).toEqual({ 1: 1, 2: 1 });
    });

    it('Wizard Dedication + Arcane Breadth (slug or _id) doubles ranks 1-6 at level 20', () => {
        const base = make('Fighter', 20, [
            ['Wizard Dedication', 2], ['Basic Wizard Spellcasting', 4], ['Expert Wizard Spellcasting', 12], ['Master Wizard Spellcasting', 18],
        ]);
        const withBreadth = { ...base, feats: [...base.feats, { featId: 'arcane-breadth', level: 8, source: 'class' }] } as Character;
        expect(getDedicationSpellcastingList(withBreadth)[0].slots).toEqual({ 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 1, 8: 1 });
        const byId = { ...base, feats: [...base.feats, { featId: 'DwU6CmK4KsH8A3hu', level: 8, source: 'class' }] } as Character;
        expect(getDedicationSpellcastingList(byId)[0].slots[1]).toBe(2);
        expect(getDedicationSpellcastingList(base)[0].slots[1]).toBe(1);
    });
});

describe('A3: ogni archetipo con Basic Spellcasting nei dati ha una voce in DEDICATION_SPELLCASTING', () => {
    it('i talenti "Basic ... Spellcasting/Magic" coincidono con la tabella (Captivator e` innato: captivatorFeats.ts)', async () => {
        const { DEDICATION_SPELLCASTING } = await import('./dedicationSpellcasting');
        const tableBasics = new Set(Object.entries(DEDICATION_SPELLCASTING).map(([slug, cfg]) => cfg.feats?.basic ?? `basic-${slug}-spellcasting`));
        tableBasics.add('basic-wizard-spellcasting'); // Spellshot usa i talenti Wizard
        const dataBasics = getFeats()
            .filter(f => f.traits.includes('archetype') && /^Basic .*(Spellcasting|Red Mantis Magic)$/.test(f.name))
            .map(f => f.id)
            .filter(id => id !== 'basic-captivator-spellcasting');
        expect(dataBasics.filter(id => !tableBasics.has(id))).toEqual([]);
    });

    it('Hedge Mage: preparato, tradizione dalla skill scelta, caratteristica Int o Wis, slot come gli altri', () => {
        const mk = (skill: string, over: Record<string, number> = {}) => {
            const c = make('Fighter', 8, [['Hedge Mage Dedication', 2], ['Basic Hedge Mage Spellcasting', 4]]);
            const f = c.feats[0] as unknown as { choiceMap?: Record<string, string> };
            f.choiceMap = { 'hedge-mage-dedication_grantPick_0_0': skill };
            return { ...recalculateCharacter(c), abilityScores: { ...c.abilityScores, ...over } } as Character;
        };
        const entry = (c: Character) => getDedicationSpellcastingList(c)[0];
        const nature = mk('Nature', { wis: 18, int: 10 });
        expect(entry(nature)).toMatchObject({ tradition: 'primal', keyAbility: 'wis', type: 'prepared', cantrips: 2 });
        expect(entry(nature).slots).toEqual({ 1: 1, 2: 1, 3: 1 });
        expect(entry(mk('Religion')).tradition).toBe('divine');
        expect(entry(mk('Occultism')).tradition).toBe('occult');
        expect(entry(mk('Arcana', { int: 18, wis: 10 }))).toMatchObject({ tradition: 'arcane', keyAbility: 'int' });
    });

    it('A2 (gia` funzionante): due dediche con Basic Spellcasting danno due voci distinte', () => {
        const ch = recalculateCharacter(make('Fighter', 8, [['Necromancer Dedication', 2], ['Basic Necromancer Spellcasting', 4], ['Hedge Mage Dedication', 6], ['Basic Hedge Mage Spellcasting', 8]]));
        expect(getDedicationSpellcastingList(ch).map(e => e.archetypeSlug)).toEqual(['necromancer', 'hedge-mage']);
        expect(ch.spellcasting?.archetypeEntries).toHaveLength(1);
    });
});
