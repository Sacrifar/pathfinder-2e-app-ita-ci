import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import * as way from './gunslingerWay';

/**
 * Ogni rilevatore `has*` di talento di gunslingerWay.ts (fonte unica dei rilevatori in comune con l'ex doppione gunslingerSimpleFeats.ts)
 * riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item identifiers»). Tabella nome → slug ricavata dal
 * SORGENTE (il letterale passato a `hasEffectiveFeat`); gli _id si prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano.
 * Modello: gunslingerSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./gunslingerWay.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof way, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\')+)'\);/g)]
    .map(m => [m[1] as keyof typeof way, m[2].replace(/\\'/g, '\'')]);

/** I privilegi di classe (livello + `isGunslinger`): non sono talenti, nessun id da riconoscere. */
const CLASS_FEATURES = ['hasInitialDeed', 'hasAdvancedDeed', 'hasGreaterDeed', 'hasSlingersPrecision', 'hasGunslingerExpertise', 'hasGunslingingLegend'];

const withFeat = (featId: string, level = 1, slotType: CharacterFeat['slotType'] = 'class'): Character =>
    ({ ...createEmptyCharacter(), level: 20, feats: [{ featId, level, source: 'class' as const, slotType }] }) as Character;

describe('gunslingerWay: i rilevatori dei talenti riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente ha 27 talenti, tutti con uno slug che esiste nei dati (trait gunslinger)', () => {
        expect(DETECTORS.length).toBe(27);
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug);
        expect(missing).toEqual([]);
        for (const [, slug] of DETECTORS) expect(getFeatById(slug)?.traits, slug).toContain('gunslinger');
    });

    it('i rilevatori di talento sono tutti e soli gli has* che non sono privilegi di livello', () => {
        const exported = Object.keys(way).filter(name => name.startsWith('has')).sort();
        expect(DETECTORS.map(([name]) => name).concat(CLASS_FEATURES as never[]).sort()).toEqual(exported);
    });

    it('nessun confronto grezzo su featId resta nel file (solo hasEffectiveFeat)', () => {
        expect(SOURCE).not.toMatch(/\.featId\s*===/);
        expect(SOURCE).not.toMatch(/getEffectiveFeats/);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = way[name] as (c: Character) => boolean;
        const rawId = getFeatById(slug)?.rawId;
        expect(rawId, `${slug} deve avere un _id nei dati`).toBeTruthy();
        expect(detect(withFeat(rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug; in slot archetipo con Archetipo Gratuito spento non conta', () => {
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' as const }] }) as Character;
        const rawId = getFeatById('blast-lock')!.rawId!;
        expect(way.hasBlastLock(high('blast-lock'))).toBe(false);
        expect(way.hasBlastLock(high(rawId))).toBe(false);
        expect(way.hasBlastLock(withFeat('blast-lock', 2, 'archetype'))).toBe(false);
        expect(way.hasBlastLock(withFeat(rawId, 2, 'archetype'))).toBe(false);
    });
});
