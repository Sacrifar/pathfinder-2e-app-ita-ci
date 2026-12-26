import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { computeOrphanedToggleAtoms, pruneOrphanedToggles, type FoundryRuleElement } from './activeRules';
import { getEffectiveToggles, setSituationToggle } from './situationalToggles';
import { startRaging, stopRaging } from './barbarianRage';
import { applyFuriousFinish } from './barbarianFeatEffects';
import { applyTurnStartEffects } from './turnEffects';
import { losePanache } from './swashbucklerPanache';

// SF2 basse J1 correttivo, punto 1: l'ira (e le condizioni, e Panache) si chiudono da molti punti, non solo dal pannello
// situazionale (pulsante, modale del Barbaro, scadenza a fine turno, Furious Finish, barra delle condizioni). Un unico punto,
// la riconciliazione nel ricalcolo (ogni aggiornamento della scheda passa da recalculateCharacter), spegne i toggle il cui
// requisito non è più acceso.

const toggle = (option: string, predicate?: unknown): FoundryRuleElement => ({ key: 'RollOption', option, toggleable: true, ...(predicate === undefined ? {} : { predicate }) });
const A = 'self:toggle-a', B = 'self:toggle-b', C = 'self:toggle-c';

describe('computeOrphanedToggleAtoms (pura)', () => {
    it('un toggle acceso il cui requisito è spento è orfano; con il requisito acceso no', () => {
        const rules = [toggle('x', [A])];
        expect(computeOrphanedToggleAtoms(rules, new Set(['x']), ['x'])).toEqual(['x']);
        expect(computeOrphanedToggleAtoms(rules, new Set(['x', A]), ['x'])).toEqual([]);
    });
    it('regole alternative: orfano solo quando nessuna regola è soddisfatta', () => {
        const rules = [toggle('x', [A]), toggle('x', [B])];
        expect(computeOrphanedToggleAtoms(rules, new Set(['x', B]), ['x'])).toEqual([]);
        expect(computeOrphanedToggleAtoms(rules, new Set(['x']), ['x'])).toEqual(['x']);
    });
    it('una regola senza predicato, o senza regole per quella option: non è orfano', () => {
        expect(computeOrphanedToggleAtoms([toggle('x'), toggle('x', [A])], new Set(['x']), ['x'])).toEqual([]);
        expect(computeOrphanedToggleAtoms([toggle('y', [A])], new Set(['x']), ['x'])).toEqual([]);
    });
    it('catena: se cade un orfano cadono anche quelli che lo richiedevano', () => {
        const rules = [toggle('x', [A]), toggle('y', ['x'])];
        expect(computeOrphanedToggleAtoms(rules, new Set(['x', 'y']), ['x', 'y']).sort()).toEqual(['x', 'y']);
    });
    it('un toggle spento (non tra gli attivi) o con requisiti che non sono toggle non viene toccato', () => {
        expect(computeOrphanedToggleAtoms([toggle('x', [A])], new Set(), ['z'])).toEqual([]);
        // `target:enemy` è un atomo di tiro, non un toggle: non può far cadere il toggle
        expect(computeOrphanedToggleAtoms([toggle('x', ['target:enemy'])], new Set(['x']), ['x'])).toEqual([]);
    });
    it('un predicato con `or` non nomina un requisito singolo: il toggle resta', () => {
        expect(computeOrphanedToggleAtoms([toggle('x', [{ or: [A, B] }])], new Set(['x']), ['x'])).toEqual([]);
    });
});

describe('pruneOrphanedToggles: condizioni e stati di classe', () => {
    const swash = classes.find(c => c.name === 'Swashbuckler')!;
    const human = ancestries.find(a => a.name === 'Human')!.id;

    it('condizione tolta dalla barra: il toggle che la richiede si spegne, gli altri restano', () => {
        const rules = [toggle('toggle-on-fright', ['self:condition:frightened'])];
        const withCondition = setSituationToggle(createEmptyCharacter() as Character, 'self:condition:frightened', true);
        const armed = { ...withCondition, activeToggles: ['toggle-on-fright', C] };
        // con la condizione presente non succede nulla
        expect(pruneOrphanedToggles(armed, rules)).toBe(armed);
        // la barra toglie la condizione dall'elenco senza passare dal pannello
        const removedFromBar = { ...armed, conditions: [] };
        expect(pruneOrphanedToggles(removedFromBar, rules).activeToggles).toEqual([C]);
    });
    it('Panache perso (modale di classe, scadenza): il toggle che lo richiede si spegne', () => {
        const rules = [toggle('needs-panache', ['self:effect:panache'])];
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: swash.id, level: 3, ancestryId: human } as Character);
        const withPanache = setSituationToggle(base, 'self:effect:panache', true);
        expect(getEffectiveToggles(withPanache).has('self:effect:panache')).toBe(true);
        const armed = { ...withPanache, activeToggles: [...(withPanache.activeToggles ?? []), 'needs-panache', C] };
        expect(pruneOrphanedToggles(armed, rules)).toBe(armed);
        const lost = { ...armed, ...losePanache(armed) };
        expect(getEffectiveToggles(lost).has('self:effect:panache')).toBe(false);
        expect(pruneOrphanedToggles(lost, rules).activeToggles).toEqual([C]);
    });
});

// Caso reale: Guard's Fury, `guards-fury-adjacent` richiede self:effect:rage.
describe('ira chiusa dai punti fuori dal pannello situazionale (Guard\'s Fury)', () => {
    const barbarian = classes.find(c => c.name === 'Barbarian')!;
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const GF = 'guards-fury-adjacent';
    const feat = (name: string, level: number): CharacterFeat => {
        const f = getFeats().find(x => x.name === name)!;
        return { featId: f.rawId || f.id, level, source: 'class' };
    };
    // Barbaro in ira con il toggle acceso e un toggle estraneo (`self:flying`) che non dipende da nulla
    const ragingWithToggle = (): Character => {
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: barbarian.id, level: 6, ancestryId: human, feats: [feat('Ulfen Guard Dedication', 2), feat('Guard\'s Fury', 4)],
        } as Character);
        const raging = setSituationToggle(base, 'self:effect:rage', true);
        const armed = setSituationToggle(raging, GF, true);
        expect(armed.activeToggles).toContain(GF);
        return { ...armed, activeToggles: [...(armed.activeToggles ?? []), 'self:flying'] };
    };

    it('pulsante «Termina Furia» (RageToggle) e modale del Barbaro: stopRaging + ricalcolo spegne il toggle, `self:flying` resta', () => {
        const after = recalculateCharacter(stopRaging(ragingWithToggle()));
        expect(getEffectiveToggles(after).has('self:effect:rage')).toBe(false);
        expect(after.activeToggles ?? []).not.toContain(GF);
        expect(after.activeToggles).toContain('self:flying');
    });
    it('scadenza a inizio turno (applyTurnStartEffects): a 0 round rimasti l\'ira finisce e il toggle si spegne', () => {
        const base = ragingWithToggle();
        const ticking = { ...base, activeRage: { ...base.activeRage!, roundsRemaining: 1 } } as Character;
        const after = recalculateCharacter(applyTurnStartEffects(ticking));
        expect(getEffectiveToggles(after).has('self:effect:rage')).toBe(false);
        expect(after.activeToggles ?? []).not.toContain(GF);
        expect(after.activeToggles).toContain('self:flying');
    });
    it('un round che non fa scadere l\'ira lascia il toggle acceso', () => {
        const base = ragingWithToggle();
        const ticking = { ...base, activeRage: { ...base.activeRage!, roundsRemaining: 5 } } as Character;
        const after = recalculateCharacter(applyTurnStartEffects(ticking));
        expect(after.activeRage?.roundsRemaining).toBe(4);
        expect(getEffectiveToggles(after).has('self:effect:rage')).toBe(true);
        expect(after.activeToggles).toContain(GF);
    });
    it('Furious Finish (barbarianFeatEffects) chiude l\'ira: il toggle si spegne', () => {
        const after = recalculateCharacter(applyFuriousFinish(ragingWithToggle()));
        expect(getEffectiveToggles(after).has('self:effect:rage')).toBe(false);
        expect(after.activeToggles ?? []).not.toContain(GF);
    });
    it('con l\'ira ancora accesa il ricalcolo non tocca il toggle; rientrare in ira dopo averla chiusa non lo ripristina', () => {
        const armed = ragingWithToggle();
        expect(recalculateCharacter(armed).activeToggles).toContain(GF);
        const ended = recalculateCharacter(stopRaging(armed));
        const again = recalculateCharacter(startRaging(ended));
        expect(getEffectiveToggles(again).has('self:effect:rage')).toBe(true);
        expect(again.activeToggles ?? []).not.toContain(GF);
    });
});
