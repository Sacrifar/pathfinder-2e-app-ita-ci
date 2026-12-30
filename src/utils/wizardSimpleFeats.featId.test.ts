import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import * as wizard from './wizardSimpleFeats';
import { hasReclaimSpell, hasSpellMastery } from './wizardSpellbook';

/**
 * Ogni rilevatore `has*` dei talenti del Mago riconosce il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item
 * identifiers»). Tabella nome → slug ricavata dal SORGENTE (il letterale passato a `hasEffectiveFeat`); gli _id si prendono dai dati
 * (`getFeatById(slug).rawId`), mai scritti a mano. Modello: oracleSimpleFeats.featId.test.ts.
 */
const SOURCE = readFileSync(new URL('./wizardSimpleFeats.ts', import.meta.url), 'utf8');
const SPELLBOOK_SOURCE = readFileSync(new URL('./wizardSpellbook.ts', import.meta.url), 'utf8');
const DETECTORS: Array<[keyof typeof wizard, string]> = [...SOURCE.matchAll(/export function (has\w+)\(character: Character\): boolean \{\s*return hasEffectiveFeat\(character, '((?:[^'\\]|\\')+)'\);/g)]
    .map(m => [m[1] as keyof typeof wizard, m[2].replace(/\\'/g, '\'')]);

/** Talenti di classe del Mago nei dati senza rilevatore qui (nessun chiamante): elenco esplicito, cosi' un talento nuovo nei dati non passa inosservato. */
const NO_DETECTOR = ['elemental-defense', 'incriminating-spell', 'shrink-spell', 'knockback-spell', 'spellbinding-speech', 'shared-focus', 'spatial-awareness',
    'redirect-teleportation', 'dizzying-spell',
    // rilevati nei moduli che l'app usa (stessi slug): wizardBond.ts, wizardSpellshape.ts, wizardSpellbook.ts
    'bond-conservation', 'irresistible-magic', 'spell-mastery', 'reclaim-spell'];

/** `_id` Foundry di tutti i JSON sotto una cartella (ricorsivo). */
function jsonIdsUnder(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) out.push(...jsonIdsUnder(full));
        else if (entry.name.endsWith('.json')) out.push((JSON.parse(readFileSync(full, 'utf8')) as { _id: string })._id);
    }
    return out;
}

const withFeat = (featId: string, level = 1, slotType: CharacterFeat['slotType'] = 'class', charLevel = 20): Character =>
    // Sempre con Wizard Dedication, che Arcane Breadth (archetipo) richiede: da sola non accende nessun rilevatore (vedi «un altro talento»)
    ({ ...createEmptyCharacter(), level: charLevel, feats: [{ featId: 'wizard-dedication', level: 2, source: 'class' as const, slotType: 'class' as const }, { featId, level, source: 'class' as const, slotType }] }) as Character;

const idOf = (slug: string): string => {
    const raw = getFeatById(slug)?.rawId;
    if (!raw) throw new Error(`slug ${slug} non presente nel loader (o senza _id)`);
    return raw;
};

describe('wizardSimpleFeats: i rilevatori dei talenti riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dal sorgente copre i talenti di classe del Mago nei dati (meno quelli letti altrove) piu\' Arcane Breadth, e tutti gli slug esistono', () => {
        expect(DETECTORS.length).toBe(28);
        const missing = DETECTORS.filter(([, slug]) => !getFeatById(slug)).map(([, slug]) => slug);
        expect(missing).toEqual([]);
        // talenti di classe del Mago = i JSON in feats/class/wizard (il trait wizard e' anche su talenti condivisi o di altre classi)
        const wizardClassFeats = jsonIdsUnder(fileURLToPath(new URL('../data/pf2e/feats/class/wizard', import.meta.url))).map(id => getFeatById(id)!.id);
        const covered = new Set([...DETECTORS.map(([, slug]) => slug), ...NO_DETECTOR]);
        expect(wizardClassFeats.filter(slug => !covered.has(slug))).toEqual([]);
        for (const slug of NO_DETECTOR) expect(getFeatById(slug), slug).toBeTruthy();
    });

    it('i rilevatori di talento sono tutti e soli gli has* esportati (Arcane Breadth compreso)', () => {
        const exported = Object.keys(wizard).filter(name => name.startsWith('has') && name !== 'hasWizardFeat').sort();
        expect(DETECTORS.map(([name]) => name).sort()).toEqual(exported);
    });

    it('nessun confronto grezzo su featId e nessun doppione dei moduli usati dall\'app resta nel file', () => {
        expect(SOURCE).not.toMatch(/\.featId\s*===/);
        for (const gone of ['hasFaeFamiliar', 'hasSpellMasteryFeat', 'hasReclaimSpellFeat', 'hasBondConservation', 'hasIrresistibleMagic']) {
            expect((wizard as Record<string, unknown>)[gone], gone).toBeUndefined();
        }
        expect(SPELLBOOK_SOURCE).not.toMatch(/\.featId\s*===/);
        expect(SPELLBOOK_SOURCE).not.toMatch(/reclaim-spell-id/);
    });

    it.each(DETECTORS)('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (name, slug) => {
        const detect = wizard[name] as (c: Character) => boolean;
        const rawId = getFeatById(slug)?.rawId;
        expect(rawId, `${slug} deve avere un _id nei dati`).toBeTruthy();
        expect(detect(withFeat(rawId!)), `${name} con l'_id`).toBe(true);
        expect(detect(withFeat(slug)), `${name} con lo slug`).toBe(true);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character), `${name} senza il talento`).toBe(false);
        expect(detect(withFeat('altro-talento-inesistente')), `${name} con un altro talento`).toBe(false);
    });

    it('un talento sopra il livello del personaggio non conta; in slot archetipo con Archetipo Gratuito spento non conta', () => {
        for (const featId of ['spellbook-prodigy', idOf('spellbook-prodigy')]) {
            expect(wizard.hasSpellbookProdigy(withFeat(featId, 2, 'class', 1))).toBe(false);
            expect(wizard.hasSpellbookProdigy(withFeat(featId, 2, 'archetype'))).toBe(false);
        }
    });

    it('hasWizardFeat / getWizardFeats: id di classe da getClassIdByName, talento cercato per slug o _id nel parametro e nella voce salvata', () => {
        const wizardClassId = getClassIdByName('Wizard');
        const base = { ...createEmptyCharacter(), level: 20, classId: wizardClassId } as Character;
        for (const stored of ['spell-tinker', idOf('spell-tinker')]) {
            const c = { ...base, feats: [{ featId: stored, level: 16, source: 'class', slotType: 'class' }] } as Character;
            for (const asked of ['spell-tinker', idOf('spell-tinker')]) expect(wizard.hasWizardFeat(c, asked), `${stored} / ${asked}`).toBe(true);
            expect(wizard.hasWizardFeat(c, 'second-thoughts')).toBe(false);
            expect(wizard.getWizardFeats(c)).toEqual([stored]);
            expect(wizard.getWizardFeatsByLevel(c, 16)).toEqual([stored]);
            expect(wizard.getWizardFeatCount(c)).toBe(1);
            // un'altra classe non e' un Mago
            expect(wizard.hasWizardFeat({ ...c, classId: 'altra-classe' } as Character, 'spell-tinker')).toBe(false);
            expect(wizard.getWizardFeatCount({ ...c, classId: 'altra-classe' } as Character)).toBe(0);
        }
    });

    it('Arcane Breadth: riconosce slug e _id separatamente e conta il doppione una volta sola', () => {
        // Player Core p. 223, description «Increase the spell slots you gain from wizard archetype feats by 1».
        // Nessuna clausola Special di ripetizione e nessun maxTakable.
        const slug = withFeat('arcane-breadth', 8);
        const raw = withFeat(idOf('arcane-breadth'), 10);
        expect(wizard.getArcaneBreadthCount(slug)).toBe(1);
        expect(wizard.getArcaneBreadthCount(raw)).toBe(1);
        expect(wizard.getArcaneBreadthCount({ ...slug, feats: [...slug.feats, ...raw.feats] })).toBe(1);
        expect(wizard.getArcaneBreadthCount({ ...slug, feats: [] })).toBe(0);
    });
});

describe('wizardSpellbook: Spell Mastery e Reclaim Spell (livello 20) con slug e con _id', () => {
    it.each(['spell-mastery', 'reclaim-spell'])('%s', slug => {
        const detect = slug === 'spell-mastery' ? hasSpellMastery : hasReclaimSpell;
        for (const featId of [slug, idOf(slug)]) {
            expect(detect(withFeat(featId, 20, 'class', 20)), featId).toBe(true);
            expect(detect(withFeat(featId, 20, 'class', 19)), `${featId} a livello 19`).toBe(false);
        }
        expect(detect(withFeat('reclaim-spell-id', 20, 'class', 20))).toBe(false);
        expect(detect({ ...createEmptyCharacter(), level: 20 } as Character)).toBe(false);
    });
});
