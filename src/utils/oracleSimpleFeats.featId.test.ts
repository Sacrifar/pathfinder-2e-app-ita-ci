import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import * as oracle from './oracleSimpleFeats';
import { canUseForestallCurse } from './oracleCurse';
import { applyOracleResources } from './oracleExtras';

/**
 * Ogni rilevatore `has*` dei talenti dell'Oracolo riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il letterale passato a `hasEffectiveFeat`); gli _id si prendono dai dati
 * (`getFeatById(slug).rawId`), mai scritti a mano. Modello: psychicSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./oracleSimpleFeats.ts', import.meta.url), 'utf8');
const CURSE_SOURCE = readFileSync(new URL('./oracleCurse.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof oracle, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\')+)'\);/g)]
    .map(m => [m[1] as keyof typeof oracle, m[2].replace(/\\'/g, '\'')]);

const withFeat = (featId: string, level = 1, slotType: CharacterFeat['slotType'] = 'class', charLevel = 20): Character =>
    ({ ...createEmptyCharacter(), level: charLevel, feats: [{ featId, level, source: 'class' as const, slotType }] }) as Character;

const idOf = (slug: string): string => {
    const raw = getFeatById(slug)?.rawId;
    if (!raw) throw new Error(`slug ${slug} non presente nel loader (o senza _id)`);
    return raw;
};

describe('oracleSimpleFeats: i rilevatori dei talenti riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente ha 36 talenti, tutti con uno slug che esiste nei dati (trait oracle) e talenti di classe dell\'Oracolo', () => {
        expect(DETECTORS.length).toBe(36);
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug);
        expect(missing).toEqual([]);
        for (const [, slug] of DETECTORS) expect(getFeatById(slug)?.traits, slug).toContain('oracle');
        // i 3 talenti dell'Oracolo senza rilevatore qui (Trance of Celerity, On Borrowed Time, Lighter than Air) esistono nei dati
        const oracleClassFeats = getFeats().filter(f => f.category === 'class' && f.traits.includes('oracle') && !f.traits.includes('archetype')).map(f => f.id);
        for (const [, slug] of DETECTORS) expect(oracleClassFeats, slug).toContain(slug);
    });

    it('i rilevatori di talento sono tutti e soli gli has* esportati con la firma (character)', () => {
        const exported = Object.keys(oracle).filter(name => name.startsWith('has') && name !== 'hasOracleFeat').sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
    });

    it('nessun confronto grezzo su featId resta nei due file (solo hasEffectiveFeat / featIdMatches)', () => {
        for (const src of [SOURCE, CURSE_SOURCE]) {
            expect(src).not.toMatch(/\.featId\s*===\s*'/);
        }
        expect(CURSE_SOURCE).not.toMatch(/getEffectiveFeats/);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = oracle[name] as (c: Character) => boolean;
        const rawId = getFeatById(slug)?.rawId;
        expect(rawId, `${slug} deve avere un _id nei dati`).toBeTruthy();
        expect(detect(withFeat(rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug; in slot archetipo con Archetipo Gratuito spento non conta', () => {
        for (const featId of ['foretell-harm', idOf('foretell-harm')]) {
            expect(oracle.hasForetellHarm(withFeat(featId, 2, 'class', 1))).toBe(false);
            expect(oracle.hasForetellHarm(withFeat(featId, 2, 'archetype'))).toBe(false);
        }
    });
});

describe('oracleSimpleFeats: contatori, elenchi e Forestall Curse con slug e con _id', () => {
    it('Domain Acumen: il conteggio delle selezioni conta slug e _id insieme', () => {
        const c = { ...createEmptyCharacter(), level: 20, feats: [
            { featId: 'domain-acumen', level: 2, source: 'class', slotType: 'class' },
            { featId: idOf('domain-acumen'), level: 4, source: 'class', slotType: 'class' },
        ] } as Character;
        expect(oracle.getDomainAcumenCount(c)).toBe(2);
        expect(oracle.getDomainAcumenCount({ ...createEmptyCharacter(), level: 20 } as Character)).toBe(0);
    });

    it('hasOracleFeat (parametro) e isCurseboundFeat riconoscono slug e _id', () => {
        for (const featId of ['glean-lore', idOf('glean-lore')]) expect(oracle.hasOracleFeat(withFeat(featId), 'glean-lore')).toBe(true);
        expect(oracle.hasOracleFeat(withFeat(idOf('glean-lore')), idOf('glean-lore'))).toBe(true);
        expect(oracle.hasOracleFeat(withFeat('glean-lore'), 'divine-aegis')).toBe(false);
        for (const featId of ['foretell-harm', idOf('foretell-harm')]) expect(oracle.isCurseboundFeat(featId)).toBe(true);
        expect(oracle.isCurseboundFeat('glean-lore')).toBe(false);
    });

    it('oracleCurse non ha piu\' il doppione isCurseboundFeat (fonte unica: oracleSimpleFeats)', async () => {
        const curse = await import('./oracleCurse');
        expect((curse as Record<string, unknown>).isCurseboundFeat).toBeUndefined();
    });

    it('Forestall Curse: la risorsa giornaliera (1 al giorno, come la frequenza del talento) si crea con slug e con _id, non senza il talento', () => {
        const base = (featId?: string): Character => ({
            ...createEmptyCharacter(), classId: getClassIdByName('Oracle')!, level: 14, customResources: [],
            feats: featId ? [{ featId, level: 14, source: 'class' as const, slotType: 'class' as const }] : [],
        }) as Character;
        for (const featId of ['forestall-curse', idOf('forestall-curse')]) {
            const c = applyOracleResources(base(featId));
            expect(c.customResources.map(r => [r.id, r.max, r.current, r.frequency]), featId).toEqual([['forestall-curse', 1, 1, 'daily']]);
            expect(canUseForestallCurse(c), featId).toBe(true);
            // risorsa esaurita: non utilizzabile
            expect(canUseForestallCurse({ ...c, customResources: c.customResources.map(r => ({ ...r, current: 0 })) }), featId).toBe(false);
        }
        expect(applyOracleResources(base()).customResources).toEqual([]);
        expect(canUseForestallCurse(base())).toBe(false);
        // sopra il livello del personaggio: nessuna risorsa
        const early = { ...base('forestall-curse'), level: 13 } as Character;
        expect(applyOracleResources(early).customResources).toEqual([]);
    });
});
