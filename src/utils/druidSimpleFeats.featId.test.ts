/**
 * Rilevatori del Druido (druidSimpleFeats.ts): ogni `has*` riconosce il talento sia con lo slug sia con il Foundry `_id`
 * (la voce salvata puo' avere l'una o l'altra forma: AGENTS.md «Feat / item identifiers»). Gli `_id` si leggono dai dati,
 * mai a memoria. Cosi' come le liste per ordine (Animale / Foglia / Tempesta / Selvaggio) che restituiscono gli id salvati.
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import * as druid from './druidSimpleFeats';

const entry = (featId: string, slotType: 'class' | 'archetype' = 'class'): CharacterFeat => ({ featId, level: 1, source: 'class', slotType });

const hero = (feats: CharacterFeat[], freeArchetype = false): Character => {
    const base = createEmptyCharacter();
    return { ...base, level: 20, feats, variantRules: { ...base.variantRules, freeArchetype } };
};

/** `hasMatureAnimalCompanionDruid` -> `mature-animal-companion-druid` (lo slug del talento coincide con il nome della funzione). */
const slugOf = (fnName: string): string => fnName.replace(/^has/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const detectors = Object.entries(druid)
    .filter(([name, fn]) => /^has[A-Z]/.test(name) && typeof fn === 'function')
    .map(([name, fn]) => ({ name, slug: slugOf(name), fn: fn as (c: Character) => boolean }));

const rawIdBySlug = new Map(getFeats().map(f => [f.id, f.rawId] as const));

/** Slug del rilevatore che nei dati ha un'altra forma (il loader tiene l'apostrofo: «Hierophant's Power» -> `hierophant's-power`). */
const DATA_SLUG: Record<string, string> = { 'hierophants-power': 'hierophant\'s-power' };
const rawIdOf = (slug: string): string | undefined => rawIdBySlug.get(slug) ?? rawIdBySlug.get(DATA_SLUG[slug] ?? '');

describe('Druido: rilevatori has* con slug e con Foundry _id', () => {
    it('i rilevatori esportati sono tanti e quasi tutti hanno un talento reale nei dati (_id leggibile)', () => {
        expect(detectors.length).toBeGreaterThanOrEqual(70);
        const withRawId = detectors.filter(d => rawIdOf(d.slug) && rawIdOf(d.slug) !== d.slug);
        expect(withRawId.length).toBeGreaterThanOrEqual(40);
        // unico rilevatore senza talento nei dati: Wild Empathy e' un privilegio, non un talento
        expect(detectors.filter(d => !rawIdOf(d.slug)).map(d => d.name)).toEqual(['hasWildEmpathy']);
    });

    describe.each(detectors.map(d => [d.name, d] as const))('%s', (_name, d) => {
        const rawId = rawIdOf(d.slug);
        const testIfReal = rawId && rawId !== d.slug ? it : it.skip;

        it('riconosce lo slug', () => {
            expect(d.fn(hero([entry(d.slug)]))).toBe(true);
            expect(d.fn(hero([]))).toBe(false);
        });

        testIfReal('riconosce il Foundry _id', () => {
            expect(d.fn(hero([entry(rawId!)]))).toBe(true);
        });

        testIfReal('l\'_id in slot archetipo con Archetipo Gratuito spento non conta, con la variante accesa si', () => {
            expect(d.fn(hero([entry(rawId!, 'archetype')], false))).toBe(false);
            expect(d.fn(hero([entry(rawId!, 'archetype')], true))).toBe(true);
        });
    });
});

describe('Druido: liste per ordine con slug e con Foundry _id', () => {
    const idOf = (slug: string): string => {
        const raw = rawIdBySlug.get(slug);
        if (!raw) throw new Error(`talento ${slug} non presente nei dati`);
        return raw;
    };

    it.each([
        ['Animale', druid.getAnimalOrderFeats, 'animal-empathy'],
        ['Foglia', druid.getLeafOrderFeats, 'plant-empathy'],
        ['Tempesta', druid.getStormOrderFeats, 'storm-born'],
        ['Selvaggio', druid.getUntamedOrderFeats, 'untamed-form'],
        ['Forme selvatiche', druid.getWildShapeFeats, 'form-control'],
    ] as const)('ordine %s: la voce salvata con l\'_id viene elencata (id salvato invariato)', (_n, list, slug) => {
        const raw = idOf(slug);
        expect(list(hero([entry(slug)]))).toEqual([slug]);
        expect(list(hero([entry(raw)]))).toEqual([raw]);
        expect(list(hero([]))).toEqual([]);
        // slot archetipo con variante spenta: non conta, neppure per _id
        expect(list(hero([entry(raw, 'archetype')], false))).toEqual([]);
    });

    it('ogni ordine elenca almeno un talento con l\'_id per ciascuno dei suoi slug presenti nei dati', () => {
        const groups = [
            ['Animale', druid.getAnimalOrderFeats, ['animal-companion', 'animal-empathy', 'mature-animal-companion-druid', 'incredible-companion-druid', 'specialized-companion-druid', 'side-by-side-druid', 'apex-companion']],
            ['Foglia', druid.getLeafOrderFeats, ['verdant-weapon', 'plant-empathy', 'green-empathy', 'floral-restoration', 'pristine-weapon', 'garland-spell', 'sow-spell', 'verdant-metamorphosis', 'impaling-briars', 'verdant-presence']],
            ['Tempesta', druid.getStormOrderFeats, ['storm-born', 'fire-resistance', 'snowdrift-spell', 'current-spell', 'storm-retribution', 'fiery-retort', 'thunderclap-spell', 'wind-caller', 'uplifting-winds', 'invoke-disaster']],
            ['Selvaggio', druid.getUntamedOrderFeats, ['untamed-form', 'form-control', 'insect-shape', 'ferocious-shape', 'soaring-shape', 'elemental-shape', 'plant-shape', 'dragon-shape', 'monstrosity-shape', 'healing-transformation', 'defensive-dismissal', 'explosive-metamorphosis', 'bizarre-transformation', 'cleansing-transformation', 'reactive-transformation', 'verdant-metamorphosis', 'too-much-to-swallow', 'perfect-form-control', 'true-shapeshifter', 'heart-of-the-kaiju']],
        ] as const;
        let tested = 0;
        for (const [, list, slugs] of groups) {
            for (const slug of slugs) {
                const raw = rawIdBySlug.get(slug);
                if (!raw || raw === slug) continue;
                tested++;
                expect(list(hero([entry(raw)])), slug).toEqual([raw]);
            }
        }
        expect(tested).toBeGreaterThanOrEqual(25);
    });

    it('il conteggio dei talenti di classe non cambia con la forma dell\'id', () => {
        expect(druid.getDruidFeatCount(hero([entry(idOf('storm-born')), entry('untamed-form')]))).toBe(2);
    });
});
