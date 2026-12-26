import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import * as sorcerer from './sorcererSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti dello Stregone riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il primo letterale tra apici del corpo di ogni `has*`); gli _id si prendono dai
 * dati (`getFeatById(slug).rawId`), mai scritti a mano. Modello: monkSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./sorcererSimpleFeats.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof sorcerer, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{[\s\S]*?'([^']+)'[\s\S]*?\n\}/g)]
    .map(m => [m[1] as keyof typeof sorcerer, m[2]]);

/** Slug che NON sono talenti dei dati: nessuno (i badge Familiar Spell e Wild Magic sono stati tolti). */
const SLUG_NOT_IN_DATA: string[] = [];

/** Sempre con Wizard Dedication, che Arcane School Spell (archetipo Mago) richiede: da sola non accende nessun rilevatore (vedi «un altro talento»). */
const withFeat = (featId: string): Character => ({ ...createEmptyCharacter(), level: 20, feats: [{ featId: 'wizard-dedication', level: 2, source: 'class' as const }, { featId, level: 1, source: 'class' as const }] }) as Character;

describe('sorcererSimpleFeats: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente copre tutti i rilevatori has* esportati', () => {
        const exported = Object.keys(sorcerer).filter(name => name.startsWith('has')).sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
        expect(DETECTORS.length).toBe(5);
    });

    it('gli slug che non sono nei dati sono solo quelli noti', () => {
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug).sort();
        expect(missing).toEqual([...SLUG_NOT_IN_DATA].sort());
    });

    const resolvable = DETECTORS.filter(([, slug]) => !!getFeatById(slug)?.rawId);
    it.each(resolvable)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = sorcerer[name] as (c: Character) => boolean;
        expect(detect(withFeat(getFeatById(slug)!.rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug', () => {
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' as const }] }) as Character;
        expect(sorcerer.hasCantripExpansion(high('cantrip-expansion'))).toBe(false);
        expect(sorcerer.hasCantripExpansion(high(getFeatById('cantrip-expansion')!.rawId!))).toBe(false);
    });
});
