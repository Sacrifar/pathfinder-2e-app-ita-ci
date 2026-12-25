import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import * as psychic from './psychicSimpleFeats';

/**
 * Ogni rilevatore `has*` dei talenti dello Psichico riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il letterale passato a `hasEffectiveFeat`); gli _id si prendono dai dati
 * (`getFeatById(slug).rawId`), mai scritti a mano. Modello: gunslingerWay.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./psychicSimpleFeats.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof psychic, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\')+)'\);/g)]
    .map(m => [m[1] as keyof typeof psychic, m[2].replace(/\\'/g, '\'')]);

/** Funzioni `has*` che non sono rilevatori di un solo talento (derivano da un rilevatore). */
const DERIVED = ['hasPsychicRapportActive', 'hasWanderingThoughtsActive'];

const withFeat = (featId: string, level = 1, slotType: CharacterFeat['slotType'] = 'class', charLevel = 20): Character =>
    ({ ...createEmptyCharacter(), level: charLevel, feats: [{ featId, level, source: 'class' as const, slotType }] }) as Character;

describe('psychicSimpleFeats: i rilevatori dei talenti riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente ha 44 talenti, quanti i talenti di classe dello Psichico nei dati, e tutti gli slug esistono', () => {
        expect(DETECTORS.length).toBe(44);
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug);
        expect(missing).toEqual([]);
        for (const [, slug] of DETECTORS) expect(getFeatById(slug)?.traits, slug).toContain('psychic');
        // Cantrip Expansion e Steady Spellcasting hanno il trait psychic ma sono talenti di classe condivisi (feats/class/shared-class-feats), non dello Psichico
        const shared = ['cantrip-expansion', 'steady-spellcasting'];
        const classFeats = getFeats().filter(f => f.category === 'class' && f.traits.includes('psychic') && !f.traits.includes('archetype') && !shared.includes(f.id));
        expect(new Set(DETECTORS.map(([, slug]) => slug))).toEqual(new Set(classFeats.map(f => f.id)));
    });

    it('i rilevatori di talento sono tutti e soli gli has* esportati (esclusi i derivati)', () => {
        const exported = Object.keys(psychic).filter(name => name.startsWith('has') && !DERIVED.includes(name)).sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
    });

    it('nessun confronto grezzo su featId resta nel file (solo hasEffectiveFeat)', () => {
        expect(SOURCE).not.toMatch(/\.featId\s*===/);
        expect(SOURCE).not.toMatch(/getEffectiveFeats/);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = psychic[name] as (c: Character) => boolean;
        const rawId = getFeatById(slug)?.rawId;
        expect(rawId, `${slug} deve avere un _id nei dati`).toBeTruthy();
        expect(detect(withFeat(rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta né con _id né con slug; in slot archetipo con Archetipo Gratuito spento non conta', () => {
        const rawId = getFeatById('mental-buffer')!.rawId!;
        expect(psychic.hasMentalBuffer(withFeat('mental-buffer', 2, 'class', 1))).toBe(false);
        expect(psychic.hasMentalBuffer(withFeat(rawId, 2, 'class', 1))).toBe(false);
        expect(psychic.hasMentalBuffer(withFeat('mental-buffer', 2, 'archetype'))).toBe(false);
        expect(psychic.hasMentalBuffer(withFeat(rawId, 2, 'archetype'))).toBe(false);
    });
});

describe('psychicSimpleFeats: numeri dei talenti riconosciuti anche per _id (descrizioni JSON)', () => {
    const idOf = (slug: string): string => getFeatById(slug)!.rawId!;

    it('Mental Buffer: resistenza mentale = meta\' livello (min 1), = livello con la Psiche scatenata', () => {
        for (const featId of ['mental-buffer', idOf('mental-buffer')]) {
            expect(psychic.getMentalBufferResistance(withFeat(featId, 1, 'class', 1))).toBe(1);
            expect(psychic.getMentalBufferResistance(withFeat(featId, 1, 'class', 7))).toBe(3);
            const unleashed = { ...withFeat(featId, 1, 'class', 7), psychicUnleashPsyche: { isActive: true } } as Character;
            expect(psychic.getMentalBufferResistance(unleashed)).toBe(7);
        }
        expect(psychic.getMentalBufferResistance({ ...createEmptyCharacter(), level: 7 } as Character)).toBe(0);
    });

    it('Psi Burst: ceil(livello/2)d4', () => {
        expect([1, 2, 3, 4, 5, 20].map(l => psychic.getPsiBurstDamage({ ...createEmptyCharacter(), level: l } as Character))).toEqual(['1d4', '1d4', '2d4', '2d4', '3d4', '10d4']);
    });

    it('Signature Spell Expansion: «two additional signature spells» (non cresce col livello), con slug e con _id', () => {
        for (const featId of ['signature-spell-expansion-psychic', idOf('signature-spell-expansion-psychic')]) {
            expect(psychic.getPsychicSignatureSpellExpansion(withFeat(featId, 10, 'class', 10))).toBe(2);
            expect(psychic.getPsychicSignatureSpellExpansion(withFeat(featId, 10, 'class', 18))).toBe(2);
            expect(psychic.getPsychicSignatureSpellExpansion(withFeat(featId, 10, 'class', 9))).toBe(0);
        }
        expect(psychic.getPsychicSignatureSpellExpansion({ ...createEmptyCharacter(), level: 20 } as Character)).toBe(0);
    });

    it('Deep Roots non da\' punti ferita temporanei (e\' 1d6 mentale per rango): l\'esportazione sbagliata e\' stata tolta', () => {
        expect((psychic as Record<string, unknown>).getDeepRootsTempHP).toBeUndefined();
    });
});
