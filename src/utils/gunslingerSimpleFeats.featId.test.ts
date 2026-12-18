import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import * as gunslinger from './gunslingerSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti del Pistolero riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il letterale passato a `hasEffectiveFeat` nel corpo di ogni rilevatore); gli _id si
 * prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano. Modello: summonerSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./gunslingerSimpleFeats.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof gunslinger, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\')+)'\);/g)]
    .map(m => [m[1] as keyof typeof gunslinger, m[2].replace(/\\'/g, '\'')]);

/** L'unico privilegio di classe rimasto qui (livello + `isGunslinger`): non e' un talento, nessun id da riconoscere. Gli altri stanno in gunslingerWay.ts. */
const CLASS_FEATURES = ['hasShootistsEdge'];

const withFeat = (featId: string, level = 1, slotType: CharacterFeat['slotType'] = 'class'): Character =>
    ({ ...createEmptyCharacter(), level: 20, feats: [{ featId, level, source: 'class' as const, slotType }] }) as Character;

describe('gunslingerSimpleFeats: i rilevatori dei talenti riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente ha 34 talenti (quelli che gunslingerWay.ts non ha), tutti con uno slug che esiste nei dati (trait gunslinger)', () => {
        expect(DETECTORS.length).toBe(34);
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug);
        expect(missing).toEqual([]);
        for (const [, slug] of DETECTORS) expect(getFeatById(slug)?.traits, slug).toContain('gunslinger');
    });

    it('i rilevatori di talento sono tutti e soli gli has* che non sono privilegi di livello', () => {
        const exported = Object.keys(gunslinger).filter(name => name.startsWith('has')).sort();
        expect(DETECTORS.map(([name]) => name).concat(CLASS_FEATURES as never[]).sort()).toEqual(exported);
    });

    it('nessun confronto grezzo su featId resta nel file (solo hasEffectiveFeat)', () => {
        expect(SOURCE).not.toMatch(/\.featId\s*===/);
        expect(SOURCE).not.toMatch(/getEffectiveFeats/);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = gunslinger[name] as (c: Character) => boolean;
        const rawId = getFeatById(slug)?.rawId;
        expect(rawId, `${slug} deve avere un _id nei dati`).toBeTruthy();
        expect(detect(withFeat(rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug; in slot archetipo con Archetipo Gratuito spento non conta', () => {
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' as const }] }) as Character;
        const rawId = getFeatById('cover-fire')!.rawId!;
        expect(gunslinger.hasCoverFire(high('cover-fire'))).toBe(false);
        expect(gunslinger.hasCoverFire(high(rawId))).toBe(false);
        expect(gunslinger.hasCoverFire(withFeat('cover-fire', 2, 'archetype'))).toBe(false);
        expect(gunslinger.hasCoverFire(withFeat(rawId, 2, 'archetype'))).toBe(false);
    });

    it('nessun has* e` esportato sia da gunslingerSimpleFeats.ts sia da gunslingerWay.ts (fonte unica: gunslingerWay.ts)', async () => {
        const way = await import('./gunslingerWay');
        const mine = Object.keys(gunslinger).filter(name => name.startsWith('has') || name === 'isGunslinger');
        const theirs = new Set(Object.keys(way));
        expect(mine.filter(name => theirs.has(name))).toEqual([]);
    });
});
