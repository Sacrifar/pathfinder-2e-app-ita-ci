import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getBattleFormById, getBattleFormsByFamily } from '../data/battleForms';
import { computeBattleFormView } from './battleFormView';
import { activateBattleForm } from './battleFormState';
import { getBattleFormFamilyOptions, getBattleFormRankOptions } from './battleFormTab';
import { activateWildShape, getAvailableWildShapeForms, getUntamedFormRank, isWildShaped } from './druidWildShape';
import {
    canTakeUntamedForm, defaultBattleFormChoices, endBattleFormAndWildShape, getUntamedFormVariants, takeUntamedForm,
} from './druidWildShapeBattleForm';

const feat = (featId: string) => ({ featId, level: 1, source: 'class', slotType: 'class' });

/** Druid with Untamed Form and the Elemental / Dragon / Form Control feats; Dex 20 (+5) and Unarmed trained (2 + level 9) give an own attack of +16, under the form's at rank 5 */
const druid = (level: number, extra: Partial<Character> = {}, feats: string[] = ['untamed-form', 'elemental-shape', 'dragon-shape']): Character => ({
    ...createEmptyCharacter(),
    level,
    classId: getClassIdByName('Druid'),
    feats: feats.map(feat) as unknown as Character['feats'],
    abilityScores: { str: 16, dex: 20, con: 14, int: 10, wis: 18, cha: 10 },
    weaponProficiencies: [{ category: 'unarmed', proficiency: 'trained' }],
    hitPoints: { current: 60, max: 60, temporary: 0 },
    ...extra,
} as Character);

describe('takeUntamedForm: Druido livello 9 (rango di Untamed Form 5)', () => {
    it('Dragon Form (rango 6) non è disponibile: né nella lista di Forma Selvaggia né nella tab; il personaggio non cambia', () => {
        const c = druid(9);
        expect(takeUntamedForm(c, 'dragon-form')).toBe(c);
        expect(getBattleFormFamilyOptions(c).families.map(f => f.family)).not.toContain('Dragon Form');
        const dragon = getBattleFormsByFamily('Dragon Form')[0];
        expect(getBattleFormRankOptions(c, dragon, 'untamed-form')).toEqual([]);
        expect(getUntamedFormVariants(c, 'dragon-form')).toEqual([]);
    });

    it('Elemental Form (rango 5) sì: battleForm a rango 5, fonte untamed-form, 1 minuto = 10 round; CA 19 + 9 = 28', () => {
        const c = druid(9);
        const next = takeUntamedForm(c, 'elemental-form', { startedAt: '2026-11-16T10:00:00.000Z' });
        expect(next.druidWildShape).toMatchObject({ isActive: true, currentFormId: 'elemental-form' });
        const state = next.battleForm!;
        expect(state).toMatchObject({ rank: 5, source: 'untamed-form', roundsRemaining: 10, startedAt: '2026-11-16T10:00:00.000Z' });
        expect(getBattleFormById(state.formId)!.family).toBe('Elemental Form');
        expect(state.choices).toEqual(defaultBattleFormChoices(getBattleFormById(state.formId)!));
        const view = computeBattleFormView(next, { formId: state.formId, rank: state.rank, choices: state.choices, source: state.source })!;
        expect(view.ac).toMatchObject({ base: 28, total: 28 });
    });

    it('la forma presa dalla scheda del Druido porta i PF temporanei della forma e le resistenze dei talenti (via druidWildShape)', () => {
        const next = takeUntamedForm(druid(9), 'animal-form');
        expect(next.hitPoints.temporary).toBeGreaterThan(0);
        expect(next.battleForm!.tempHpGranted).toBe(next.hitPoints.temporary);
        // Elemental Shape: resistenza 5 al fuoco fuori dalla Forma Elementale; Dragon Shape: contundente 5
        expect(next.resistances!.map(r => r.type).sort()).toEqual(['bludgeoning', 'fire']);
    });

    it('variante scelta (Orso) e scelta del ChoiceSet (Elemental Form: aria)', () => {
        const bear = getBattleFormsByFamily('Animal Form').find(f => f.variant === 'Bear')!;
        expect(takeUntamedForm(druid(9), 'animal-form', { variantId: bear.id }).battleForm!.formId).toBe(bear.id);
        const elemental = getBattleFormsByFamily('Elemental Form')[0];
        const flag = elemental.choices[0].flag;
        const air = elemental.choices[0].options.find(o => o.key === 'air')!;
        const next = takeUntamedForm(druid(9), 'elemental-form', { choices: { [flag]: air.key } });
        expect(next.battleForm!.choices).toEqual({ [flag]: 'air' });
    });
});

describe('durata (Pest Form 10 minuti, Form Control)', () => {
    it('Pest Form dura 10 minuti = 100 round sia nella Forma Selvaggia sia nella forma di battaglia', () => {
        const next = takeUntamedForm(druid(1, {}, ['untamed-form']), 'pest-form');
        expect(next.druidWildShape!.durationRemaining).toBe(100);
        expect(next.battleForm).toMatchObject({ roundsRemaining: 100, rank: 1, source: 'untamed-form' });
    });

    it('Form Control: 1 ora (600 round); con Perfect Form Control nessuna scadenza; senza la spunta resta 1 minuto', () => {
        const fc = druid(9, {}, ['untamed-form', 'form-control']);
        expect(takeUntamedForm(fc, 'animal-form', { formControl: true }).battleForm!.roundsRemaining).toBe(600);
        expect(takeUntamedForm(fc, 'animal-form').battleForm!.roundsRemaining).toBe(10);
        const perfect = druid(9, {}, ['untamed-form', 'form-control', 'perfect-form-control']);
        const next = takeUntamedForm(perfect, 'animal-form', { formControl: true });
        expect(next.battleForm!.roundsRemaining).toBeUndefined();
        expect(next.druidWildShape!.extendedDuration).toBe(true);
    });
});

describe('Form Control: incantesimo di 2 ranghi inferiore (minimo 1)', () => {
    const fcDruid = () => druid(9, {}, ['untamed-form', 'elemental-shape', 'form-control']);

    it('Druido L9 (rango 5) con Elemental Shape + Form Control: Elemental Form (rango 5) non è prendibile, Animal Form sì a rango 3 per 1 ora', () => {
        const c = fcDruid();
        expect(getAvailableWildShapeForms(c, true).map(f => f.id)).toEqual(['pest-form', 'animal-form']);
        expect(takeUntamedForm(c, 'elemental-form', { formControl: true })).toBe(c);
        const next = takeUntamedForm(c, 'animal-form', { formControl: true });
        expect(next.battleForm).toMatchObject({ rank: 3, source: 'untamed-form', roundsRemaining: 600 });
        expect(next.druidWildShape!.durationRemaining).toBe(600);
        expect(getUntamedFormVariants(c, 'animal-form', true).every(v => v.rank <= 3)).toBe(true);
    });

    it('senza la spunta resta come prima: Elemental Form a rango 5, Animal Form a rango 5 per 1 minuto', () => {
        const c = fcDruid();
        expect(getAvailableWildShapeForms(c).map(f => f.id)).toContain('elemental-form');
        expect(takeUntamedForm(c, 'elemental-form').battleForm).toMatchObject({ rank: 5, roundsRemaining: 10 });
        expect(takeUntamedForm(c, 'animal-form').battleForm).toMatchObject({ rank: 5, roundsRemaining: 10 });
    });

    it('il rango non scende sotto il 1°; senza il talento la spunta non cambia il rango', () => {
        const low = druid(2, {}, ['untamed-form', 'form-control']);
        expect(getUntamedFormRank(low, true)).toBe(1);
        const noFeat = druid(9, {}, ['untamed-form', 'elemental-shape']);
        expect(getUntamedFormRank(noFeat, true)).toBe(5);
        expect(takeUntamedForm(noFeat, 'elemental-form', { formControl: true }).battleForm!.rank).toBe(5);
    });
});

describe('talenti salvati come _id Foundry (rawId)', () => {
    it('Untamed Form, Elemental Shape e Form Control con featId = _id sbloccano le stesse forme dello slug', () => {
        const byId = druid(9, {}, ['VaIHQzOE5ibmbtqU', 'F0MYBfiyOD8YHq5t', 'RsluSLtSWq1vN8Hc']);
        const bySlug = druid(9, {}, ['untamed-form', 'elemental-shape', 'form-control']);
        expect(getAvailableWildShapeForms(byId).map(f => f.id)).toEqual(getAvailableWildShapeForms(bySlug).map(f => f.id));
        expect(getAvailableWildShapeForms(byId).map(f => f.id)).toContain('elemental-form');
        expect(getAvailableWildShapeForms(byId, true).map(f => f.id)).not.toContain('elemental-form');
        expect(takeUntamedForm(byId, 'animal-form', { formControl: true }).battleForm!.roundsRemaining).toBe(600);
        // Elemental Shape: resistenza al fuoco anche fuori dalla Forma Elementale
        expect(takeUntamedForm(byId, 'animal-form').resistances!.map(r => r.type)).toContain('fire');
    });
});

describe('terminare la forma: tutte e due si spengono', () => {
    it('dalla modale o dalla tab: PF temporanei della forma tolti, resistenze e bonus dei talenti tolti, druidWildShape non attivo', () => {
        const on = takeUntamedForm(druid(9), 'animal-form');
        expect(isWildShaped(on) && !!on.battleForm).toBe(true);
        const off = endBattleFormAndWildShape(on);
        expect(off.battleForm).toBeUndefined();
        expect(isWildShaped(off)).toBe(false);
        expect(off.hitPoints.temporary).toBe(0);
        expect(off.resistances ?? []).toEqual([]);
        expect(off.buffs ?? []).toEqual([]);
    });

    it('una forma di battaglia da incantesimo non tocca i campi del Druido (e viceversa una Forma Selvaggia sola si spegne da sola)', () => {
        const spell = activateBattleForm(druid(9), { formId: getBattleFormsByFamily('Animal Form')[0].id, rank: 3, source: 'spell' });
        const off = endBattleFormAndWildShape(spell);
        expect(off.battleForm).toBeUndefined();
        expect(off.druidWildShape).toBeUndefined();
        const wildOnly = { ...druid(9), ...activateWildShape(druid(9), 'animal-form') } as Character;
        const offWild = endBattleFormAndWildShape(wildOnly);
        expect(isWildShaped(offWild)).toBe(false);
        const idle = druid(9);
        expect(endBattleFormAndWildShape(idle)).toBe(idle);
    });

    it('prendere un\'altra forma Untamed sostituisce la precedente (una sola trasformazione); una forma da incantesimo la blocca', () => {
        const animal = takeUntamedForm(druid(9), 'animal-form');
        const pest = takeUntamedForm(animal, 'pest-form');
        expect(pest.druidWildShape!.currentFormId).toBe('pest-form');
        expect(getBattleFormById(pest.battleForm!.formId)!.family).toBe('Pest Form');
        const spell = activateBattleForm(druid(9), { formId: getBattleFormsByFamily('Animal Form')[0].id, rank: 3, source: 'spell' });
        expect(canTakeUntamedForm(spell)).toBe(false);
        expect(takeUntamedForm(spell, 'animal-form')).toBe(spell);
        expect(canTakeUntamedForm(animal)).toBe(true);
    });
});

describe('+2 status di Untamed Form: solo quando vale l\'attacco proprio', () => {
    const view = (c: Character) => {
        const s = c.battleForm!;
        return computeBattleFormView(c, { formId: s.formId, rank: s.rank, choices: s.choices, source: s.source })!;
    };

    it('attacco proprio più alto di quello della forma (Unarmed maestro, Dex +5: 6 + 9 + 5 = 20 contro la forma): +2 status, attacco proprio + 2', () => {
        const master = druid(9, { weaponProficiencies: [{ category: 'unarmed', proficiency: 'master' }] });
        const strikes = view(takeUntamedForm(master, 'animal-form')).strikes;
        expect(strikes.length).toBeGreaterThan(0);
        for (const s of strikes) expect(s).toMatchObject({ usesOwn: true, untamedBonus: 2, attack: s.ownBonus + 2 });
    });

    it('attacco proprio più basso di quello della forma: vale la forma, nessun +2', () => {
        const weak = druid(9, { abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 }, weaponProficiencies: [] });
        const strikes = view(takeUntamedForm(weak, 'animal-form')).strikes;
        expect(strikes.length).toBeGreaterThan(0);
        for (const s of strikes) expect(s).toMatchObject({ usesOwn: false, untamedBonus: 0, attack: s.formBonus });
    });

    it('la stessa forma presa come incantesimo non ha il +2', () => {
        const spell = activateBattleForm(druid(9), { formId: getBattleFormsByFamily('Animal Form')[0].id, rank: 3, source: 'spell' });
        for (const s of view(spell).strikes) expect(s.untamedBonus).toBe(0);
    });
});
