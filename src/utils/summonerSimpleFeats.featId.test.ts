import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import * as summoner from './summonerSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti del Evocatore riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il letterale passato a `hasEffectiveFeat` nel corpo di ogni rilevatore); gli _id si
 * prendono dai dati (`getFeatById(slug).rawId`), mai scritti a mano. Modello: sorcererSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./summonerSimpleFeats.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof summoner, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\')+)'\);/g)]
    .map(m => [m[1] as keyof typeof summoner, m[2].replace(/\\'/g, '\'')]);

const withFeat = (featId: string, level = 1, slotType: CharacterFeat['slotType'] = 'class'): Character =>
    ({ ...createEmptyCharacter(), level: 20, feats: [{ featId, level, source: 'class' as const, slotType }] }) as Character;

describe('summonerSimpleFeats: i rilevatori dei talenti riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente ha 58 talenti, tutti con uno slug che esiste nei dati', () => {
        expect(DETECTORS.length).toBe(58);
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug);
        expect(missing).toEqual([]);
        // tutti i talenti di classe dell'Evocatore con un rilevatore sono nei dati con trait summoner
        for (const [, slug] of DETECTORS) expect(getFeatById(slug)?.traits, slug).toContain('summoner');
    });

    it('i rilevatori di talento sono tutti e soli gli has* che non sono privilegi di livello', () => {
        const exported = Object.keys(summoner).filter(name => name.startsWith('has')).sort();
        const levelOnly = ['hasEidolon', 'hasSummonerSpellcasting', 'hasSpellRepertoire', 'hasLinkSpells', 'hasEvolutionFeat', 'hasUnlimitedSignatureSpells', 'hasSharedVigilance',
            'hasEidolonUnarmedExpertise', 'hasEidolonSymbiosis', 'hasEidolonWeaponSpecialization', 'hasExpertSpellcaster', 'hasSharedReflexes', 'hasEidolonDefensiveExpertise',
            'hasTwinJuggernauts', 'hasSimpleWeaponExpertise', 'hasEidolonUnarmedMastery', 'hasWeaponSpecialization', 'hasDefensiveRobes', 'hasGreaterEidolonSpecialization',
            'hasSharedResolve', 'hasMasterSpellcaster', 'hasEidolonTranscendence', 'hasInstantManifestation', 'hasEidolonDefensiveMastery'];
        expect(DETECTORS.map(([name]) => name).concat(levelOnly as never[]).sort()).toEqual(exported);
    });

    it('nessun letterale slug/_id grezzo resta nel file (solo hasEffectiveFeat)', () => {
        expect(SOURCE).not.toMatch(/\.featId\s*===/);
        expect(SOURCE).not.toMatch(/getEffectiveFeats/);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = summoner[name] as (c: Character) => boolean;
        const rawId = getFeatById(slug)?.rawId;
        expect(rawId, `${slug} deve avere un _id nei dati`).toBeTruthy();
        expect(detect(withFeat(rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug; in slot archetipo con Archetipo Gratuito spento non conta', () => {
        const high = (featId: string): Character => ({ ...createEmptyCharacter(), level: 1, feats: [{ featId, level: 2, source: 'class' as const }] }) as Character;
        expect(summoner.hasReinforceEidolon(high('reinforce-eidolon'))).toBe(false);
        expect(summoner.hasReinforceEidolon(high(getFeatById('reinforce-eidolon')!.rawId!))).toBe(false);
        expect(summoner.hasReinforceEidolon(withFeat('reinforce-eidolon', 2, 'archetype'))).toBe(false);
        expect(summoner.hasReinforceEidolon(withFeat(getFeatById('reinforce-eidolon')!.rawId!, 2, 'archetype'))).toBe(false);
    });

    it('i nomi pre-Remaster (Eidolon\'s Opportunity, Trample (Summoner)) non sono più slug dei dati: il talento Remaster e\' riconosciuto con lo slug vero e con l\'_id', () => {
        expect(getFeatById('eidolons-opportunity')).toBeUndefined();
        expect(getFeatById('trample-summoner')).toBeUndefined();
        expect(summoner.hasEidolonsRetort(withFeat('eidolon\'s-retort'))).toBe(true);
        expect(summoner.hasEidolonsTrample(withFeat('eidolon\'s-trample'))).toBe(true);
        // il vecchio _id degli stessi talenti (invariato nei dati) li riconosce ancora
        const idOf = (slug: string) => getFeats().find(f => f.id === slug)!.rawId!;
        expect(summoner.hasEidolonsRetort(withFeat(idOf('eidolon\'s-retort')))).toBe(true);
        expect(summoner.hasEidolonsTrample(withFeat(idOf('eidolon\'s-trample')))).toBe(true);
    });
});
