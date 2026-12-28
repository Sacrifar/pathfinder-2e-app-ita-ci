// Werecreature: flag dei talenti e debolezza all'argento si calcolano SEMPRE al volo dai talenti effettivi e dal livello; dallo stato
// salvato (character.werecreatureArchetype) si conserva solo cio' che e' una scelta (tipo, trasformazione forzata). La forma e' la
// spunta del pannello (activeToggles); `currentForm` si legge solo dalle schede vecchie.
// Cosi' le schede vecchie con flag congelati si correggono da sole e nessun passo del ricalcolo deve aggiornare lo stato.
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import * as werecreature from './werecreatureArchetype';

const rawIdOf = (slug: string) => getFeatById(slug)!.rawId!;

type Saved = NonNullable<Character['werecreatureArchetype']>;
/** Stato salvato «vecchio»: tutti i flag falsi e la debolezza congelata a 1, come scritti al momento della scelta del tipo. */
const frozenState = (over: Partial<Saved> = {}): Saved => ({
    selectedType: 'werewolf',
    currentForm: 'humanoid',
    forcedTransformation: false,
    feats: {
        hasDedication: false, hasBeastkinResilience: false, hasRapidHybridization: false,
        hasWingsOfTheMoon: false, hasDireGrowth: false, hasFeralSenses: false, hasUndyingBeast: false,
    },
    silverWeakness: 1,
    lastUpdated: '2026-01-01T00:00:00.000Z',
    ...over,
});

const character = (slugs: string[], level: number, saved?: Saved, asRaw = false): Character => ({
    ...createEmptyCharacter(),
    level,
    feats: slugs.map(slug => ({ featId: asRaw ? rawIdOf(slug) : slug, level: 2, source: 'class' as const })),
    werecreatureArchetype: saved,
}) as Character;

const ALL = ['werecreature-dedication', 'beastkin-resilience', 'rapid-hybridization', 'wings-of-the-moon', 'dire-growth', 'feral-senses', 'undying-beast'];

describe('Werecreature: stato derivato al volo', () => {
    it('uno stato salvato con flag falsi e i talenti salvati per _id dà flag veri (anche per slug)', () => {
        for (const asRaw of [true, false]) {
            const state = werecreature.getWerecreatureArchetype(character(ALL, 10, frozenState(), asRaw));
            expect(state.feats, asRaw ? '_id' : 'slug').toEqual({
                hasDedication: true, hasBeastkinResilience: true, hasRapidHybridization: true,
                hasWingsOfTheMoon: true, hasDireGrowth: true, hasFeralSenses: true, hasUndyingBeast: true,
            });
        }
    });

    it('il riepilogo del modale (getArchetypeSummary) e getSilverWeakness leggono i valori derivati, non quelli congelati', () => {
        const c = character(['werecreature-dedication', 'feral-senses'], 10, frozenState(), true);
        const summary = werecreature.getArchetypeSummary(c);
        expect(summary.feats).toEqual(['Werecreature Dedication', 'Feral Senses']);
        expect(summary.hasDedication).toBe(true);
        expect(summary.silverWeakness).toBe(5);
        expect(werecreature.getSilverWeakness(c)).toBe(5);
    });

    it('debolezza all\'argento: mezzo livello con lo stesso stato salvato (5 al L10, 6 al L12, 1 al L2), 0 con Beastkin Resilience aggiunto dopo la scelta del tipo', () => {
        const saved = frozenState();
        expect(werecreature.getSilverWeakness(character(['werecreature-dedication'], 10, saved))).toBe(5);
        expect(werecreature.getSilverWeakness(character(['werecreature-dedication'], 12, saved))).toBe(6);
        expect(werecreature.getSilverWeakness(character(['werecreature-dedication'], 2, saved))).toBe(1);
        // il tipo e' gia' scelto (stato salvato); Beastkin Resilience arriva dopo: da quel momento la debolezza e' 0
        expect(werecreature.getSilverWeakness(character(['werecreature-dedication', 'beastkin-resilience'], 12, saved))).toBe(0);
        expect(werecreature.getSilverWeakness(character(['werecreature-dedication', 'beastkin-resilience'], 12, saved, true))).toBe(0);
    });

    it('senza Dedizione effettiva (assente, o in slot archetype con Archetipo Gratuito spento) nessuna debolezza e nessun flag; con acceso si', () => {
        expect(werecreature.getSilverWeakness(character([], 10, frozenState()))).toBe(0);
        const inactive = { ...character(['werecreature-dedication'], 10, frozenState()) } as Character;
        inactive.feats = [{ ...inactive.feats[0], slotType: 'archetype' as const }];
        expect(werecreature.getWerecreatureArchetype(inactive).feats.hasDedication).toBe(false);
        expect(werecreature.getSilverWeakness(inactive)).toBe(0);
        const active = { ...inactive, variantRules: { ...inactive.variantRules, freeArchetype: true } } as Character;
        expect(werecreature.getWerecreatureArchetype(active).feats.hasDedication).toBe(true);
        expect(werecreature.getSilverWeakness(active)).toBe(5);
    });

    it('dallo stato salvato si conserva solo la scelta: tipo, forma corrente, trasformazione forzata, data', () => {
        const saved = frozenState({ selectedType: 'wereshark', currentForm: 'hybrid', forcedTransformation: true });
        const state = werecreature.getWerecreatureArchetype(character(['werecreature-dedication'], 10, saved));
        expect(state.selectedType).toBe('wereshark');
        expect(state.currentForm).toBe('hybrid');
        expect(state.forcedTransformation).toBe(true);
        expect(state.lastUpdated).toBe('2026-01-01T00:00:00.000Z');
        // senza stato salvato: default di una scheda nuova, e la lettura e' pura (nessuna data nuova a ogni chiamata)
        const fresh = character(['werecreature-dedication'], 10);
        const a = werecreature.getWerecreatureArchetype(fresh);
        expect(a).toMatchObject({ selectedType: undefined, currentForm: 'humanoid', forcedTransformation: false });
        expect(werecreature.getWerecreatureArchetype(fresh)).toEqual(a);
    });

    // Animal Fleetness: «While you're in animal shape, the Speeds granted by that shape increases by 10 feet». Il riepilogo è quello della finestra
    const shapeSpeeds = (type: Saved['selectedType'], form: 'animal' | 'hybrid', fleetness: boolean, level = 10, asRaw = false) => {
        const c = character(['werecreature-dedication'], level, frozenState({ selectedType: type }), asRaw);
        if (fleetness) c.feats.push({ featId: asRaw ? rawIdOf('animal-fleetness') : 'animal-fleetness', level: 8, source: 'class' as const });
        return werecreature.getArchetypeSummary(werecreature.changeShape(c, form)).speedBonuses;
    };

    it('Animal Fleetness: in forma animale il riepilogo aggiunge 10 piedi a ogni Velocità della forma (slug e _id)', () => {
        for (const asRaw of [false, true]) {
            expect(shapeSpeeds('werebat', 'animal', true, 10, asRaw), asRaw ? '_id' : 'slug').toEqual({ land: 20, fly: 25 });
        }
        expect(shapeSpeeds('werecrocodile', 'animal', true)).toEqual({ land: 35, swim: 25 });
        expect(shapeSpeeds('wereshark', 'animal', true)).toEqual({ swim: 45 });
    });

    it('Animal Fleetness: niente in forma ibrida, senza il talento o sotto il livello del talento; la tabella dei tipi non cambia', () => {
        const plain = { land: 10, fly: 15 };
        expect(shapeSpeeds('werebat', 'hybrid', true)).toEqual(plain);
        expect(shapeSpeeds('werebat', 'animal', false)).toEqual(plain);
        expect(shapeSpeeds('werebat', 'animal', true, 7)).toEqual(plain);
        expect(shapeSpeeds('werebat', 'animal', true, 8)).toEqual({ land: 20, fly: 25 });
        expect(werecreature.WERECREATURE_TYPES.werebat.speedBonuses).toEqual(plain);
    });

    it('la lettura non modifica il personaggio e restituisce un oggetto nuovo (non lo stato salvato)', () => {
        const c = character(['werecreature-dedication'], 10, frozenState());
        const snapshot = JSON.stringify(c);
        const state = werecreature.getWerecreatureArchetype(c);
        expect(state).not.toBe(c.werecreatureArchetype);
        expect(JSON.stringify(c)).toBe(snapshot);
    });

    it('changeShape e setArchetypeType non modificano il personaggio di partenza (immutabilita\') e lo stato risultante resta derivato', () => {
        const c = character(['werecreature-dedication', 'beastkin-resilience'], 12, frozenState());
        const frozenCopy = JSON.stringify(c);
        const changed = werecreature.changeShape(c, 'animal');
        expect(JSON.stringify(c), 'changeShape ha modificato l\'ingresso').toBe(frozenCopy);
        // lo stato salvato della forma è la spunta del pannello (QA E1-8), non `currentForm`
        expect(changed.activeToggles).toContain('change-shape:animal');
        expect(changed.werecreatureArchetype?.currentForm).toBe('humanoid');
        expect(werecreature.getCurrentForm(changed)).toBe('animal');
        expect(werecreature.getSilverWeakness(changed)).toBe(0);
        const typed = werecreature.setArchetypeType(changed, 'wererat');
        expect(JSON.stringify(c), 'setArchetypeType ha modificato l\'ingresso').toBe(frozenCopy);
        expect(changed.werecreatureArchetype?.selectedType, 'setArchetypeType ha modificato lo stato dell\'argomento').toBe('werewolf');
        expect(typed.werecreatureArchetype?.selectedType).toBe('wererat');
        expect(werecreature.getCurrentForm(typed)).toBe('animal');
        expect(typed.werecreatureArchetype?.currentForm).toBe('humanoid');
    });

    it('funzioni senza chiamanti tolte: initializeWerecreatureArchetype e updateWerecreatureArchetypeState non esistono piu\'', () => {
        const mod = werecreature as Record<string, unknown>;
        expect(mod.initializeWerecreatureArchetype).toBeUndefined();
        expect(mod.updateWerecreatureArchetypeState).toBeUndefined();
    });
});
