import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import * as thaumaturge from './thaumaturgeSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti del Taumaturgo riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (lo slug nel corpo `return hasEffectiveFeat(character, 'slug');` di ogni `has*`),
 * così non c'è un elenco da tenere allineato a mano; gli _id si prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano.
 * Modello: fighterSimpleFeats.featId.test.ts / monkSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./thaumaturgeSimpleFeats.ts', import.meta.url), 'utf8');
const unescape = (s: string) => s.replace(/\\(.)/g, '$1');
const DETECTORS: Array<[keyof typeof thaumaturge, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\.)*)'\);\s*\}/g)]
    .map(m => [m[1] as keyof typeof thaumaturge, unescape(m[2])]);

/** `has*` esportati che NON sono rilevatori per slug di un solo talento. */
const NOT_SLUG_DETECTORS = ['hasImplementSpecificFeat'];

/**
 * Rilevatori il cui slug NON è un talento dei dati (e quindi eliminati come codice morto): nessuno. L'audit featSlugUnknown non trovava slug
 * ignoti in questo file e la tabella qui sotto lo conferma: se ne comparisse uno il test dei «noti» diventa rosso. Elenco dei rilevatori
 * tolti perché morti: vuoto.
 */
const SLUG_NOT_IN_DATA = new Set<string>();

const thaumaturgeId = classes.find(c => c.name === 'Thaumaturge')!.id;
const base = (level = 20): Character => ({ ...createEmptyCharacter(), classId: thaumaturgeId, level }) as Character;
const withFeat = (featId: string, level = 20, entryLevel = 1): Character => ({ ...base(level), feats: [{ featId, level: entryLevel, source: 'class' as const }] }) as Character;
const rawIdOf = (slug: string) => getFeatById(slug)!.rawId!;

describe('thaumaturgeSimpleFeats: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente copre tutti i rilevatori has* esportati (salvo quelli noti)', () => {
        const exported = Object.keys(thaumaturge).filter(name => name.startsWith('has') && !NOT_SLUG_DETECTORS.includes(name)).sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
        expect(DETECTORS.length).toBeGreaterThanOrEqual(38);
    });

    it('gli slug che non sono nei dati sono solo quelli noti (nessuno)', () => {
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug).sort();
        expect(missing).toEqual([...SLUG_NOT_IN_DATA].sort());
    });

    const resolvable = DETECTORS.filter(([, slug]) => !!getFeatById(slug)?.rawId);
    it.each(resolvable)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = thaumaturge[name] as (c: Character) => boolean;
        expect(detect(withFeat(rawIdOf(slug))), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect(base()), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('gli _id che la vecchia versione scriveva a mano erano quelli veri dei dati (nessuna perdita di riconoscimento)', () => {
        expect(getFeatById('ygCLN0brunmBYtJR')?.id).toBe('talisman-esoterica');
        expect(getFeatById('VO8HbMQ79NULE4FQ')?.id).toBe('elaborate-talisman-esoterica');
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug (attivo/effettivo invariato)', () => {
        expect(thaumaturge.hasAmmunitionThaumaturgy(withFeat('ammunition-thaumaturgy', 1, 2))).toBe(false);
        expect(thaumaturge.hasAmmunitionThaumaturgy(withFeat(rawIdOf('ammunition-thaumaturgy'), 1, 2))).toBe(false);
        expect(thaumaturge.hasAmmunitionThaumaturgy(withFeat('ammunition-thaumaturgy', 2, 2))).toBe(true);
    });

    it('un talento in slot archetype con Archetipo Gratuito spento non conta, con acceso sì (slug e _id)', () => {
        const slotted = (featId: string, freeArchetype: boolean): Character => ({
            ...base(20), feats: [{ featId, level: 2, source: 'class' as const, slotType: 'archetype' as const }],
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
        }) as Character;
        for (const id of ['call-implement', rawIdOf('call-implement')]) {
            expect(thaumaturge.hasCallImplement(slotted(id, false))).toBe(false);
            expect(thaumaturge.hasCallImplement(slotted(id, true))).toBe(true);
        }
    });

    describe('effetti che dipendono dai rilevatori (numeri)', () => {
        const saved = (...slugs: string[]) => (asRaw: boolean): Character => ({
            ...base(20), feats: slugs.map(slug => ({ featId: asRaw ? rawIdOf(slug) : slug, level: 1, source: 'class' as const })),
        }) as Character;

        it('getDailyScrollSlots: una pergamena per ogni talento della catena Scroll Esoterica, salvati per slug o per _id', () => {
            const chain = saved('scroll-esoterica', 'elaborate-scroll-esoterica', 'grand-scroll-esoterica');
            for (const asRaw of [false, true]) expect(thaumaturge.getDailyScrollSlots(chain(asRaw))).toBe(3);
            for (const asRaw of [false, true]) expect(thaumaturge.getDailyScrollSlots(saved('scroll-esoterica')(asRaw))).toBe(1);
            expect(thaumaturge.getDailyScrollSlots(base())).toBe(0);
        });

        it('getDailyTalismanCrafting: 2 con Talisman Esoterica, 3 con Elaborate, salvati per slug o per _id; livello massimo = metà livello', () => {
            for (const asRaw of [false, true]) {
                expect(thaumaturge.getDailyTalismanCrafting(saved('talisman-esoterica')(asRaw))).toEqual({ maxLevel: 10, count: 2 });
                expect(thaumaturge.getDailyTalismanCrafting(saved('talisman-esoterica', 'elaborate-talisman-esoterica')(asRaw))).toEqual({ maxLevel: 10, count: 3 });
            }
            expect(thaumaturge.getDailyTalismanCrafting(base())).toEqual({ maxLevel: 10, count: 0 });
        });

        it('getDailyTalismanSlots e getMaxTalismanLevel con Talisman Esoterica salvato per _id', () => {
            expect(thaumaturge.getDailyTalismanSlots(saved('talisman-esoterica')(true))).toBe(2);
            expect(thaumaturge.getMaxTalismanLevel(saved('talisman-esoterica')(true))).toBe(10);
            expect(thaumaturge.getDailyTalismanSlots(base())).toBe(0);
        });

        it('hasImplementSpecificFeat: Shield Block per l\'implemento scudo, salvato per slug o per _id; altri implementi no', () => {
            for (const asRaw of [false, true]) {
                expect(thaumaturge.hasImplementSpecificFeat(saved('shield-block')(asRaw), 'shield')).toBe(true);
                expect(thaumaturge.hasImplementSpecificFeat(saved('shield-block')(asRaw), 'mirror')).toBe(false);
            }
            expect(thaumaturge.hasImplementSpecificFeat(base(), 'shield')).toBe(false);
        });
    });
});
