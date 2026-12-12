import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import * as inventor from './inventorSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti dell'Inventore riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il primo letterale tra apici del corpo di ogni `has*`, indipendente dalla forma
 * `hasEffectiveFeat(character, 'slug')` / `getEffectiveFeats(…).some(f => f.featId === 'slug')`), così non c'è un elenco da tenere
 * allineato a mano; gli _id si prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano. I `has*` senza letterale sono i
 * privilegi di classe (`isInventor` + livello), non talenti. Modello: fighterSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./inventorSimpleFeats.ts', import.meta.url), 'utf8');
const unescape = (s: string) => s.replace(/\\(.)/g, '$1');
/** Corpo di ogni `export function has*` (fino alla `}` a inizio riga), senza sconfinare nella funzione seguente. */
const FUNCTIONS = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{((?:(?!\n\})[\s\S])*)\n\}/g)]
    .map(m => ({ name: m[1] as keyof typeof inventor, body: m[2], slug: /'((?:[^'\\]|\\.)*)'/.exec(m[2])?.[1] }));
const DETECTORS: Array<[keyof typeof inventor, string]> = FUNCTIONS.filter(f => f.slug !== undefined).map(f => [f.name, unescape(f.slug!)]);
const CLASS_FEATURES = FUNCTIONS.filter(f => f.slug === undefined);

/**
 * Rilevatori il cui slug NON è un talento dei dati (e quindi eliminati come codice morto): nessuno. L'audit featSlugUnknown non trovava slug
 * ignoti in questo file (i 3 slug con punteggiatura, «no!-no!-i-created-you!», «just-the-thing!» e «you-failed-to-account-for...-this!», sono
 * quelli veri del loader); se ne comparisse uno il test dei «noti» diventa rosso. Elenco dei rilevatori tolti perché morti: vuoto.
 */
const SLUG_NOT_IN_DATA = new Set<string>();

const inventorId = classes.find(c => c.name === 'Inventor')!.id;
const base = (level = 20): Character => ({ ...createEmptyCharacter(), classId: inventorId, level }) as Character;
const withFeat = (featId: string, level = 20, entryLevel = 1): Character => ({ ...base(level), feats: [{ featId, level: entryLevel, source: 'class' as const }] }) as Character;
const rawIdOf = (slug: string) => getFeatById(slug)!.rawId!;

describe('inventorSimpleFeats: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente copre tutti i has* esportati: talenti per slug + privilegi di classe', () => {
        const exported = Object.keys(inventor).filter(name => name.startsWith('has')).sort();
        expect(FUNCTIONS.map(f => f.name).sort()).toEqual(exported);
        expect(DETECTORS.length).toBe(50); // 47 casi dell'audit featSlugOnly + i 3 slug con punteggiatura gia' su characterHasEffectiveFeatId
        // i privilegi di classe dipendono da isInventor e dal livello, non da un talento
        for (const f of CLASS_FEATURES) expect(f.body, f.name).toContain('isInventor(character)');
    });

    it('gli slug che non sono nei dati sono solo quelli noti (nessuno)', () => {
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug).sort();
        expect(missing).toEqual([...SLUG_NOT_IN_DATA].sort());
    });

    const resolvable = DETECTORS.filter(([, slug]) => !!getFeatById(slug)?.rawId);
    it.each(resolvable)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = inventor[name] as (c: Character) => boolean;
        expect(detect(withFeat(rawIdOf(slug))), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect(base()), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug (attivo/effettivo invariato)', () => {
        expect(inventor.hasTamper(withFeat('tamper', 1, 2))).toBe(false);
        expect(inventor.hasTamper(withFeat(rawIdOf('tamper'), 1, 2))).toBe(false);
        expect(inventor.hasTamper(withFeat('tamper', 2, 2))).toBe(true);
    });

    it('un talento in slot archetype con Archetipo Gratuito spento non conta, con acceso sì (slug e _id)', () => {
        const slotted = (featId: string, freeArchetype: boolean): Character => ({
            ...base(20), feats: [{ featId, level: 2, source: 'class' as const, slotType: 'archetype' as const }],
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
        }) as Character;
        for (const id of ['collapse-armor', rawIdOf('collapse-armor')]) {
            expect(inventor.hasCollapseArmor(slotted(id, false))).toBe(false);
            expect(inventor.hasCollapseArmor(slotted(id, true))).toBe(true);
        }
    });

    describe('effetti che dipendono dai rilevatori', () => {
        it('privilegi di classe: solo l\'Inventore, dal livello giusto (non dipendono dai talenti)', () => {
            expect(inventor.hasPeerlessInventor(base(1))).toBe(true);
            expect(inventor.hasInventorWeaponExpertise(base(4))).toBe(false);
            expect(inventor.hasInventorWeaponExpertise(base(5))).toBe(true);
            expect(inventor.hasInfiniteInvention(base(19))).toBe(false);
            expect(inventor.hasInfiniteInvention(base(20))).toBe(true);
            expect(inventor.hasInfiniteInvention({ ...base(20), classId: classes.find(c => c.name === 'Wizard')!.id } as Character)).toBe(false);
        });

        it('Distracting Explosion (usata da InventorModal per il testo dell\'Esplosione): salvato per slug o per _id', () => {
            expect(inventor.hasDistractingExplosion(withFeat('distracting-explosion'))).toBe(true);
            expect(inventor.hasDistractingExplosion(withFeat(rawIdOf('distracting-explosion')))).toBe(true);
            expect(inventor.hasDistractingExplosion(base())).toBe(false);
        });
    });
});
