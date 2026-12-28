import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { hasGunslingerDedication, isGunslingerArchetype } from './gunslingerArchetype';
import { hasPsychicDedication, isPsychicArchetype } from './psychicArchetype';
import { hasSwashbucklerDedication, isSwashbucklerArchetype } from './swashbucklerArchetype';
import { hasThaumaturgeDedication, isThaumaturgeArchetype } from './thaumaturgeArchetype';
import { isAlchemist } from './alchemistResearchField';
import { getWizardFeats, getWizardFeatsByLevel, getWizardFeatCount, hasWizardFeat } from './wizardSimpleFeats';

/**
 * Dedizioni d'archetipo: il `featId` salvato è lo slug o l'_id Foundry (AGENTS.md «Feat / item identifiers»); l'_id si prende dai dati, mai a mano.
 * `isXArchetype` = dedizione && NON essere di quella classe (classId = id Foundry da getClassIdByName).
 */
const DEDICATIONS: Array<[string, (c: Character) => boolean, (c: Character) => boolean, string, string]> = [
    ['Gunslinger', hasGunslingerDedication, isGunslingerArchetype, 'gunslinger-dedication', 'Gunslinger'],
    ['Psychic', hasPsychicDedication, isPsychicArchetype, 'psychic-dedication', 'Psychic'],
    ['Swashbuckler', hasSwashbucklerDedication, isSwashbucklerArchetype, 'swashbuckler-dedication', 'Swashbuckler'],
    ['Thaumaturge', hasThaumaturgeDedication, isThaumaturgeArchetype, 'thaumaturge-dedication', 'Thaumaturge'],
];

const withFeat = (featId: string, over: Partial<Character> = {}, featLevel = 2): Character =>
    ({ ...createEmptyCharacter(), level: 10, classId: getClassIdByName('Fighter'), feats: [{ featId, level: featLevel, source: 'archetype' as const }], ...over }) as Character;

describe('dedizioni degli archetipi: slug e _id Foundry', () => {
    it.each(DEDICATIONS)('%s: la dedizione salvata per _id → true, per slug → true; assente / altro talento → false', (_n, has, _is, slug) => {
        const feat = getFeatById(slug)!;
        expect(feat, `${slug} non è nei dati`).toBeDefined();
        expect(feat.rawId).toBeTruthy();
        expect(has(withFeat(feat.rawId!)), 'con l\'_id').toBe(true);
        expect(has(withFeat(slug)), 'con lo slug').toBe(true);
        expect(has({ ...createEmptyCharacter(), level: 10 } as Character), 'senza').toBe(false);
        expect(has(withFeat('altro-talento-inesistente')), 'altro talento').toBe(false);
    });

    it.each(DEDICATIONS)('%s: attivo/effettivo invariato: una dedizione sopra il livello del personaggio non conta (né _id né slug)', (_n, has, _is, slug) => {
        const feat = getFeatById(slug)!;
        expect(has(withFeat(feat.rawId!, { level: 1 }, 2))).toBe(false);
        expect(has(withFeat(slug, { level: 1 }, 2))).toBe(false);
    });

    it.each(DEDICATIONS)('%s: è «archetipo» con la dedizione (per _id o slug) in un\'altra classe, NON se è proprio di quella classe', (_n, _has, isArchetype, slug, className) => {
        const feat = getFeatById(slug)!;
        expect(isArchetype(withFeat(feat.rawId!)), 'archetipo, _id').toBe(true);
        expect(isArchetype(withFeat(slug)), 'archetipo, slug').toBe(true);
        expect(isArchetype(withFeat(feat.rawId!, { classId: getClassIdByName(className) })), 'della classe stessa').toBe(false);
    });
});

describe('classi con la scheda vera: Alchimista e funzioni del Mago', () => {
    const withClass = (classId: string | undefined, feats: Character['feats'] = []): Character => ({ ...createEmptyCharacter(), level: 10, classId, feats }) as Character;

    it('isAlchemist: vero con l\'id dell\'Alchimista, falso con un\'altra classe, il nome o senza classe', () => {
        expect(isAlchemist(withClass(getClassIdByName('Alchemist')))).toBe(true);
        expect(isAlchemist(withClass(getClassIdByName('Fighter')))).toBe(false);
        expect(isAlchemist(withClass('Alchemist'))).toBe(false);
        expect(isAlchemist(withClass(undefined))).toBe(false);
    });

    it('getWizardFeats / ...ByLevel / ...Count / hasWizardFeat: elencano i talenti di classe solo per un vero Mago', () => {
        const feats: Character['feats'] = [{ featId: 'reach-spell', level: 2, source: 'class', slotType: 'class' }] as Character['feats'];
        const wizard = withClass(getClassIdByName('Wizard'), feats);
        const fighter = withClass(getClassIdByName('Fighter'), feats);
        expect(getWizardFeats(wizard)).toEqual(['reach-spell']);
        expect(getWizardFeatsByLevel(wizard, 2)).toEqual(['reach-spell']);
        expect(getWizardFeatCount(wizard)).toBe(1);
        expect(hasWizardFeat(wizard, 'reach-spell')).toBe(true);
        for (const other of [fighter, withClass(undefined, feats), withClass('Wizard', feats)]) {
            expect(getWizardFeats(other)).toEqual([]);
            expect(getWizardFeatCount(other)).toBe(0);
            expect(hasWizardFeat(other, 'reach-spell')).toBe(false);
        }
    });
});
