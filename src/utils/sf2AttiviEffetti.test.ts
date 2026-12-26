/**
 * Lotto 1 «talenti attivi»: effetti e situazionali. Con Archetipo Gratuito spento un talento in slot 'archetype' e' inattivo:
 * non da' regole (`getActiveRules`), spunte sul tiro, bonus, azioni, opzioni di tiro, iniziativa o suggerimenti di effetti.
 * Con la variante accesa gli effetti ci sono. Le voci restano in `feats` (invariante del builder).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { getFeatModifiers } from './activeFeatBonuses';
import { buildSheetFacts, getActiveRules } from './activeRules';
import { collectSituationalEffects } from './situationalEffects';
import { getFeatGrantedActionNames } from './featGrantedActions';
import { getActionNamesGrantedByRules } from './featGrantedActions';
import { hasBattlePlanner } from './initiativeSkill';
import { hasVersatilePerformance } from './prereqValidator';
import { processRollOptions } from './featPredicates';
import { hasFeatNamed } from './grantedUnarmedStrikes';
import { getSuggestedEffects } from './effectSuggestions';
import { recalculateCharacter } from './characterRecalculator';

const arch = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level: 1, source: 'class', slotType: 'archetype', ...extra });
const cls = (featId: string): CharacterFeat => ({ featId, level: 1, source: 'class', slotType: 'class' });
const hero = (feats: CharacterFeat[], freeArchetype: boolean): Character => ({
    ...createEmptyCharacter(), level: 5,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});

describe('regole attive e spunte sul tiro: un talento in slot archetype non compare con Archetipo Gratuito spento', () => {
    it('Twitchy (FlatModifier + spunta sul tiro): spento niente regole ne\' spunta; acceso ci sono; la voce resta', () => {
        const off = hero([arch('twitchy')], false);
        const on = hero([arch('twitchy')], true);
        expect(getActiveRules(off).some(r => r.source.slug === 'twitchy')).toBe(false);
        expect(getActiveRules(on).some(r => r.source.slug === 'twitchy')).toBe(true);
        expect(collectSituationalEffects(off).rollModifiers.some(e => e.source.name === 'Twitchy')).toBe(false);
        expect(collectSituationalEffects(on).rollModifiers.some(e => e.source.name === 'Twitchy')).toBe(true);
        expect(off.feats).toHaveLength(1);
    });

    it('le roll options del talento: spento assenti nei fatti della scheda e in processRollOptions, acceso presenti', () => {
        const off = hero([cls('marine-marauder-dedication'), arch('aquatic-pirouette')], false);
        const on = hero([cls('marine-marauder-dedication'), arch('aquatic-pirouette')], true);
        expect(buildSheetFacts(off).rollOptions.has('aquatic-pirouette')).toBe(false);
        expect(buildSheetFacts(on).rollOptions.has('aquatic-pirouette')).toBe(true);
        expect(processRollOptions(off)['aquatic-pirouette']).toBeUndefined();
        expect(processRollOptions(on)['aquatic-pirouette']).toBeTruthy();
    });

    it('lo stesso talento in uno slot di classe resta attivo anche con la variante spenta (controllo)', () => {
        const c = hero([cls('twitchy')], false);
        expect(getActiveRules(c).some(r => r.source.slug === 'twitchy')).toBe(true);
    });

    it('il giro completo con recalculateCharacter non cancella la voce inattiva e la riaccensione la riattiva', () => {
        const off = recalculateCharacter(hero([arch('twitchy')], false));
        expect(off.feats).toHaveLength(1);
        expect(collectSituationalEffects(off).rollModifiers.some(e => e.source.name === 'Twitchy')).toBe(false);
        const back = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } });
        expect(back.feats).toHaveLength(1);
        expect(collectSituationalEffects(back).rollModifiers.some(e => e.source.name === 'Twitchy')).toBe(true);
    });
});

describe('rilevatori e bonus letti dalla scheda', () => {
    it('Well-Versed: il bonus compare solo con il talento attivo', () => {
        expect(getFeatModifiers(hero([arch('well-versed')], false), 'will')).toEqual([]);
        expect(getFeatModifiers(hero([arch('well-versed')], true), 'will').length).toBe(1);
    });

    it('iniziativa (Battle Planner) e Versatile Performance (prerequisiti)', () => {
        expect(hasBattlePlanner(hero([arch('battle-planner')], false))).toBe(false);
        expect(hasBattlePlanner(hero([arch('battle-planner')], true))).toBe(true);
        expect(hasVersatilePerformance(hero([arch('versatile-performance')], false))).toBe(false);
        expect(hasVersatilePerformance(hero([arch('versatile-performance')], true))).toBe(true);
    });

    it('hasFeatNamed (Stance e colpi senz\'armi concessi da talenti)', () => {
        expect(hasFeatNamed(hero([arch('twitchy')], false), 'Twitchy')).toBe(false);
        expect(hasFeatNamed(hero([arch('twitchy')], true), 'Twitchy')).toBe(true);
    });

    it('azioni concesse da un talento (GrantItem azione): spento assenti, acceso presenti', () => {
        const feat = getFeats().find(f => Array.isArray(f.rules) && getActionNamesGrantedByRules(f.rules).length > 0);
        expect(feat).toBeDefined();
        const id = feat!.rawId || feat!.id;
        const off = hero([arch(id)], false);
        const on = hero([arch(id)], true);
        expect(getFeatGrantedActionNames(off).size).toBe(0);
        expect(getFeatGrantedActionNames(on).size).toBeGreaterThan(0);
    });
});

describe('suggerimenti di effetti (libreria) dai talenti posseduti', () => {
    it('un effetto con sorgente talento non e\' suggerito se il talento e\' inattivo', () => {
        const names = new Map(getFeats().map(f => [f.name, f]));
        const def = getEffectLibrary().find(d => !d.received && d.sources.some(s => s.kind === 'feat' && names.has(s.name)));
        expect(def).toBeDefined();
        const source = def!.sources.find(s => s.kind === 'feat' && names.has(s.name))!;
        const feat = names.get(source.name)!;
        const id = feat.rawId || feat.id;
        const off = getSuggestedEffects(hero([arch(id)], false)).map(e => e.def.name);
        const on = getSuggestedEffects(hero([arch(id)], true)).map(e => e.def.name);
        expect(off).not.toContain(def!.name);
        expect(on).toContain(def!.name);
    });
});
