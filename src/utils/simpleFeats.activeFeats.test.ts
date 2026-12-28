import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { hasAlchemicalAssessment, hasQuickBomber } from './alchemistSimpleFeats';
import { hasBlastLock, hasDeadeye } from './gunslingerWay';
import { hasMartialPerformance, hasHymnOfHealing } from './bardSimpleFeats';
import { hasAmmunitionThaumaturgy, getDailyScrollSlots, getDailyTalismanCrafting } from './thaumaturgeSimpleFeats';

// Un talento di classe preso in uno slot 'archetype' (come farebbe una Dedizione multiclasse) e' INATTIVO con Archetipo Gratuito
// spento: i rilevatori devono dare false; con freeArchetype:true diventa attivo.
const archFeat = (featId: string, extra: Record<string, unknown> = {}) =>
    ({ featId, level: 2, source: 'archetype', slotType: 'archetype', ...extra });
const mk = (feats: unknown[], freeArchetype?: boolean): Character => ({
    ...createEmptyCharacter(), level: 8, feats,
    variantRules: freeArchetype === undefined ? undefined : { freeArchetype },
} as unknown as Character);
const classFeat = (featId: string) => ({ featId, level: 2, source: 'class', slotType: 'class' });

describe('rilevatori Alchimista: talenti d\'archetipo inattivi', () => {
    it('Alchemical Assessment (slug e _id) in slot archetype: false senza Archetipo Gratuito, true con', () => {
        for (const id of ['alchemical-assessment', 'ypir96PNY6LBSIWT']) {
            expect(hasAlchemicalAssessment(mk([archFeat(id)]))).toBe(false);
            expect(hasAlchemicalAssessment(mk([archFeat(id)], false))).toBe(false);
            expect(hasAlchemicalAssessment(mk([archFeat(id)], true))).toBe(true);
        }
    });
    it('lo stesso talento in slot di classe resta attivo; talento non presente resta false', () => {
        expect(hasQuickBomber(mk([classFeat('quick-bomber')]))).toBe(true);
        expect(hasQuickBomber(mk([archFeat('far-lobber')], true))).toBe(false);
    });
});

describe('rilevatori Pistolero: talenti d\'archetipo inattivi', () => {
    it('Blast Lock in slot archetype: false senza Archetipo Gratuito, true con', () => {
        expect(hasBlastLock(mk([archFeat('blast-lock')]))).toBe(false);
        expect(hasBlastLock(mk([archFeat('blast-lock')], true))).toBe(true);
    });
    it('Deadeye in slot di classe resta attivo anche senza Archetipo Gratuito', () => {
        expect(hasDeadeye(mk([classFeat('deadeye')]))).toBe(true);
    });
});

describe('rilevatori Bardo: talenti d\'archetipo inattivi', () => {
    it('Martial Performance (slug e _id) in slot archetype: false senza Archetipo Gratuito, true con', () => {
        for (const id of ['martial-performance', 'q1iP3SjAF5uceI0M']) {
            expect(hasMartialPerformance(mk([archFeat(id)]))).toBe(false);
            expect(hasMartialPerformance(mk([archFeat(id)], true))).toBe(true);
        }
    });
    it('Hymn of Healing in slot di classe resta attivo', () => {
        expect(hasHymnOfHealing(mk([classFeat('hymn-of-healing')]))).toBe(true);
    });
});

describe('rilevatori Taumaturgo: talenti d\'archetipo inattivi', () => {
    it('Ammunition Thaumaturgy in slot archetype: false senza Archetipo Gratuito, true con', () => {
        expect(hasAmmunitionThaumaturgy(mk([archFeat('ammunition-thaumaturgy')]))).toBe(false);
        expect(hasAmmunitionThaumaturgy(mk([archFeat('ammunition-thaumaturgy')], true))).toBe(true);
    });
    it('gli effetti calcolati (slot di pergamene, talismani) ignorano i talenti inattivi', () => {
        expect(getDailyScrollSlots(mk([archFeat('scroll-esoterica')]))).toBe(0);
        expect(getDailyScrollSlots(mk([archFeat('scroll-esoterica')], true))).toBe(1);
        expect(getDailyTalismanCrafting(mk([archFeat('talisman-esoterica')])).count).toBe(0);
        expect(getDailyTalismanCrafting(mk([archFeat('talisman-esoterica')], true)).count).toBe(2);
    });
});
