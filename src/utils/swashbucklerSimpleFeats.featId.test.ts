import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import * as swashbuckler from './swashbucklerSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti dello Spadaccino riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il primo letterale tra apici del corpo di ogni `has*`, apostrofi compresi), così non
 * c'è un elenco da tenere allineato a mano; gli _id si prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano.
 * Modello: monkSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./swashbucklerSimpleFeats.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof swashbuckler, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{[\s\S]*?'((?:[^'\\]|\\.)+)'[\s\S]*?\n\}/g)]
    .map(m => [m[1] as keyof typeof swashbuckler, m[2].replace(/\\'/g, '\'')]);

/**
 * Rimossi (sf2-slug-swashbuckler): sei «privilegi di classe» scritti come rilevatori di livello + `classId.toLowerCase().includes('swashbuckler')`.
 * Il `classId` è un id Foundry («uJ5aCzlw34GGdWjp»), mai la parola «swashbuckler»: non scattavano mai (e non ritornavano nemmeno un booleano).
 * Nessun chiamante. I privilegi veri (Evasione sicura, Fascino continuo, Sguardo acuto…) stanno nei dati di classe / nei motori dedicati.
 */
const REMOVED_CLASS_FEATURE_DETECTORS = ['hasConfidentEvasion', 'hasExemplaryFinisher', 'hasContinuousFlair', 'hasAssuredEvasion', 'hasKeenFlair', 'hasEternalConfidence'];

const withFeat = (featId: string): Character => ({ ...createEmptyCharacter(), level: 20, feats: [{ featId, level: 1, source: 'class' as const }] }) as Character;

describe('swashbucklerSimpleFeats: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente copre tutti i rilevatori has* esportati (57 talenti)', () => {
        const exported = Object.keys(swashbuckler).filter(name => name.startsWith('has')).sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
        expect(DETECTORS).toHaveLength(57);
    });

    it('ogni slug è un talento dei dati con un _id diverso dallo slug', () => {
        for (const [name, slug] of DETECTORS) {
            const feat = getFeatById(slug);
            expect(feat, `${name}: slug ${slug} non è nei dati`).toBeDefined();
            expect(feat!.rawId, `${slug} senza _id Foundry`).toBeTruthy();
            expect(feat!.rawId).not.toBe(slug);
        }
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = swashbuckler[name] as (c: Character) => boolean;
        expect(detect(withFeat(getFeatById(slug)!.rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug (attivo/effettivo invariato)', () => {
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' as const }] }) as Character;
        expect(swashbuckler.hasElegantBuckler(high('elegant-buckler'))).toBe(false);
        expect(swashbuckler.hasElegantBuckler(high(getFeatById('elegant-buckler')!.rawId!))).toBe(false);
    });

    it('i sei rilevatori di privilegi di classe con classId letto come testo sono stati rimossi e non tornano', () => {
        const exported = new Set(Object.keys(swashbuckler));
        for (const name of REMOVED_CLASS_FEATURE_DETECTORS) expect(exported.has(name), name).toBe(false);
    });
});
