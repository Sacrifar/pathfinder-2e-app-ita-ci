import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import {
    applySpellBlendingToSlots, setSpellBlending, getSpellBlendingExtraCantrips, prepareStaff, getStaffCharges, spendStaffCharge,
    getDailySpellshapeOptions, setDailySpellshape, ensureImprovedFamiliarFeat,
} from './wizardThesisTools';
import { hasWizardSpellshape } from './wizardSpellshape';
import { getFamiliarAbilityLimit } from './runesmithFamiliar';
import { spendDrainBondedItem, resolveBondConservation } from './wizardBond';

const wizard = (patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Wizard')!.id, level: 9, ...patch,
});
const slotsOf = (c: Character) => Object.fromEntries(Object.entries(c.spellcasting!.spellSlots).map(([r, s]) => [r, s.max]));

describe('Spell Blending', () => {
    it('due slot -> un bonus fino a +2 ranghi, un bonus per rango, valido solo con la tesi', () => {
        const base = wizard({ wizardArcaneThesis: 'spell-blending' });
        const before = slotsOf(base);
        const c = wizard({ wizardArcaneThesis: 'spell-blending', wizardSpellBlending: { trades: [{ from: 1, to: 3 }, { from: 1, to: 3 }] } });
        const after = slotsOf(c);
        expect(after[1]).toBe(before[1] - 2);
        expect(after[3]).toBe(before[3] + 1); // il secondo scambio verso lo stesso rango e' ignorato
        const noThesis = wizard({ wizardArcaneThesis: 'staff-nexus', wizardSpellBlending: { trades: [{ from: 1, to: 3 }] } });
        expect(slotsOf(noThesis)[1]).toBe(before[1]);
    });

    it('scambi non validi (oltre +2, oltre il rango massimo, slot insufficienti) vengono ignorati', () => {
        const base = wizard({ wizardArcaneThesis: 'spell-blending' });
        const slots = base.spellcasting!.spellSlots;
        expect(applySpellBlendingToSlots({ ...base, wizardSpellBlending: { trades: [{ from: 1, to: 4 }] } }, slots).slots[1].max).toBe(slots[1].max);
        expect(applySpellBlendingToSlots({ ...base, wizardSpellBlending: { trades: [{ from: 5, to: 6 }] } }, slots).slots[5].max).toBe(slots[5].max);
    });

    it('uno slot -> 2 trucchetti extra, una sola volta', () => {
        const c = wizard({ wizardArcaneThesis: 'spell-blending', wizardSpellBlending: { trades: [], cantripTradeRank: 1 } });
        expect(getSpellBlendingExtraCantrips(c)).toBe(2);
        expect(getSpellBlendingExtraCantrips(wizard({ wizardArcaneThesis: 'staff-nexus', wizardSpellBlending: { trades: [], cantripTradeRank: 1 } }))).toBe(0);
        expect(setSpellBlending(c, { trades: [] }).wizardSpellBlending).toBeUndefined();
    });
});

describe('Staff Nexus', () => {
    const w = wizard({ wizardArcaneThesis: 'staff-nexus' });
    it('cariche = somma dei ranghi, limite per livello, svaniscono dopo 24 ore', () => {
        const now = Date.parse('2026-01-01T10:00:00Z');
        const one = prepareStaff(w, [4, 3, 2], now); // livello 9: massimo 2 incantesimi
        expect(getStaffCharges(one, now)).toBe(7);
        expect(getStaffCharges(one, now + 23 * 3600 * 1000)).toBe(7);
        expect(getStaffCharges(one, now + 25 * 3600 * 1000)).toBe(0);
        expect(getStaffCharges(spendStaffCharge(one, 2, now), now)).toBe(5);
        expect(spendStaffCharge(one, 9, now)).toBe(one);
        expect(prepareStaff(wizard({ wizardArcaneThesis: 'spell-blending' }), [2], now).wizardStaffNexus).toBeUndefined();
    });
});

describe('Experimental Spellshaping e Improved Familiar Attunement', () => {
    it('il talento di plasmaggio giornaliero rende disponibile il plasmaggio solo dal 4o livello e fino a meta livello', () => {
        const w = wizard({ wizardArcaneThesis: 'experimental-spellshaping', level: 10 });
        const options = getDailySpellshapeOptions(w);
        expect(options.length).toBeGreaterThan(0);
        expect(options.every(f => f.level <= 5)).toBe(true);
        const ed = options.find(f => f.id === 'elemental-defense');
        if (ed) {
            const c = setDailySpellshape(w, ed.id);
            expect(hasWizardSpellshape(c, 'elemental-defense')).toBe(true);
            expect(hasWizardSpellshape({ ...c, wizardArcaneThesis: 'staff-nexus' }, 'elemental-defense')).toBe(false);
        }
        expect(getDailySpellshapeOptions(wizard({ wizardArcaneThesis: 'experimental-spellshaping', level: 3 }))).toEqual([]);
    });

    it('Improved Familiar Attunement aumenta il limite di abilita del famiglio (+1, +1 a 6/12/18)', () => {
        expect(getFamiliarAbilityLimit(wizard({ wizardArcaneThesis: 'improved-familiar-attunement', level: 5 }))).toBe(3);
        expect(getFamiliarAbilityLimit(wizard({ wizardArcaneThesis: 'improved-familiar-attunement', level: 12 }))).toBe(5);
        expect(getFamiliarAbilityLimit(wizard({ wizardArcaneThesis: 'staff-nexus', level: 12 }))).toBe(2);
    });
});

describe('Bond Conservation', () => {
    it('dopo un Drain con il talento compare l uso extra, che si chiude a mano', () => {
        const c = wizard({ level: 10, feats: [{ featId: 'bond-conservation', level: 8, source: 'class', slotType: 'class' }] });
        const after = spendDrainBondedItem(c, false)!;
        expect(after.wizardBondConservation).toBe(true);
        expect(resolveBondConservation(after).wizardBondConservation).toBeUndefined();
        const without = spendDrainBondedItem(wizard({ level: 10 }), false)!;
        expect(without.wizardBondConservation).toBeUndefined();
    });
});

describe('Improved Familiar Attunement: talento Familiar concesso', () => {
    it('concesso dalla tesi, tolto cambiando tesi, non duplicato se gia preso', () => {
        const c = wizard({ wizardArcaneThesis: 'improved-familiar-attunement' });
        expect(c.feats.filter(f => f.grantedBy === 'improved-familiar-attunement')).toHaveLength(1);
        expect(c.feats.find(f => f.grantedBy === 'improved-familiar-attunement')).toMatchObject({ featId: 'familiar', source: 'bonus' });
        expect(wizard(c).feats.filter(f => f.featId === 'familiar')).toHaveLength(1);
        const other = wizard({ ...c, wizardArcaneThesis: 'staff-nexus' });
        expect(other.feats.some(f => f.grantedBy === 'improved-familiar-attunement')).toBe(false);
        const own = wizard({ wizardArcaneThesis: 'improved-familiar-attunement', feats: [{ featId: 'familiar', level: 1, source: 'class', slotType: 'class' }] });
        expect(own.feats.filter(f => f.featId === 'familiar')).toHaveLength(1);
    });

    it('una copia inattiva (slot archetipo, Archetipo Gratuito spento) non conta come gia presa: il talento viene concesso', () => {
        const inactive = { featId: 'familiar', level: 1, source: 'class' as const, slotType: 'archetype' as const };
        // chiamata diretta: nel ricalcolo un altro passaggio concede comunque il talento, qui si prova solo la funzione
        const base = { ...wizard({ wizardArcaneThesis: 'improved-familiar-attunement' }), feats: [inactive] };
        const off = ensureImprovedFamiliarFeat(base);
        expect(off.feats.filter(f => f.grantedBy === 'improved-familiar-attunement')).toHaveLength(1);
        expect(ensureImprovedFamiliarFeat(off)).toBe(off);
        // con Archetipo Gratuito acceso la copia e' attiva e non si aggiunge nulla
        const on = { ...base, variantRules: { ...base.variantRules, freeArchetype: true } };
        expect(ensureImprovedFamiliarFeat(on)).toBe(on);
    });

    it('riaccendendo Archetipo Gratuito la copia in slot archetipo torna attiva: la voce concessa sparisce, spegnendo torna', () => {
        const archetypeCopy = { featId: 'familiar', level: 1, source: 'class' as const, slotType: 'archetype' as const };
        const base = { ...wizard({ wizardArcaneThesis: 'improved-familiar-attunement' }), feats: [archetypeCopy] };
        // Archetipo Gratuito spento: la copia e' inattiva, la concessa viene aggiunta
        const granted = ensureImprovedFamiliarFeat(base);
        expect(granted.feats.filter(f => f.grantedBy === 'improved-familiar-attunement')).toHaveLength(1);
        // Archetipo Gratuito acceso: dalla scheda con la voce concessa, la concessa sparisce e resta una sola copia di Familiar
        const on = ensureImprovedFamiliarFeat({ ...granted, variantRules: { ...granted.variantRules, freeArchetype: true } });
        expect(on.feats.some(f => f.grantedBy === 'improved-familiar-attunement')).toBe(false);
        expect(on.feats.filter(f => f.featId === 'familiar')).toHaveLength(1);
        // di nuovo spento: la copia torna inattiva e la concessa ricompare
        const off = ensureImprovedFamiliarFeat({ ...on, variantRules: { ...on.variantRules, freeArchetype: false } });
        expect(off.feats.filter(f => f.grantedBy === 'improved-familiar-attunement')).toHaveLength(1);
        expect(ensureImprovedFamiliarFeat(off)).toBe(off);
    });

    it('una copia concessa con Foundry _id conta come gia presa (nessun doppione)', () => {
        const byId = { featId: 'bcxIg7wi8ZAhvhOD', level: 1, source: 'class' as const, slotType: 'class' as const };
        const c = { ...wizard({ wizardArcaneThesis: 'improved-familiar-attunement' }), feats: [byId] };
        expect(ensureImprovedFamiliarFeat(c)).toBe(c);
    });
});
