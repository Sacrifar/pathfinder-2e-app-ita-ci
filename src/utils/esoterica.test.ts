import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getClassIdByName } from '../data/classMetadata';
import { applyClassSpecializationSelection } from './characterSelections';
import { getSpells } from '../data/pf2e-loader';
import { isInvestigatorActionAvailable, getMethodologySkill, getEsotericaCantrips, getEsotericaSourceLabel, getMethodologyDescription, INVESTIGATOR_METHODOLOGIES } from './investigatorMethodology';
import { getSpecializationById } from '../data/classSpecializations';
import { classFeatureNamesIt } from '../data/classFeatureNamesIt';

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;

describe('Esoterica methodology (Palatine Detective)', () => {
    const base = { ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Investigator')!, classSpecializationId: 'method_esoterica' };

    it('displays Italian methodology and class-archetype text with an English fallback', () => {
        const methodology = INVESTIGATOR_METHODOLOGIES.esoterica;
        expect(getMethodologyDescription(methodology, 'it')).toContain('Detective Palatino');
        expect(getMethodologyDescription(methodology, 'it')).toContain('Identificazione Rapida');
        expect(getMethodologyDescription(methodology, 'en')).toBe(methodology.description);
        // senza descrizione italiana si ricade sull'inglese; le metodologie ora hanno la propria traduzione
        expect(getMethodologyDescription({ ...INVESTIGATOR_METHODOLOGIES.empiricism, descriptionIt: undefined }, 'it')).toBe(INVESTIGATOR_METHODOLOGIES.empiricism.description);
        expect(getMethodologyDescription(INVESTIGATOR_METHODOLOGIES.empiricism, 'it')).toContain('dati');
        expect(getSpecializationById('method_esoterica')?.descriptionIt).toContain('Detective Palatino');
        expect(classFeatureNamesIt['Palatine Detective']).toBe('Detective Palatino');
    });

    it('localizes innate labels without changing their stored source identifiers', () => {
        const ch = { ...base, esoterica: { occultCantrip: spellId('Needle Darts'), divineCantrip: spellId('Guidance') } };
        const sources = getEsotericaCantrips(ch).map(s => s.source);
        expect(sources).toEqual(['Esoterica (Occult)', 'Esoterica (Divine)']);
        expect(sources.map(s => getEsotericaSourceLabel(s, 'it'))).toEqual(['Esoterica (Occulto)', 'Esoterica (Divino)']);
        expect(sources.map(s => getEsotericaSourceLabel(s, 'en'))).toEqual(sources);
        expect(getEsotericaSourceLabel('Other source', 'it')).toBe('Other source');
        expect(getEsotericaCantrips(ch).map(s => s.source)).toEqual(sources);
    });

    it('trains the chosen skill', () => {
        const ch = recalculateCharacter({ ...base, esoterica: { skill: 'religion' } });
        expect(ch.skills.find(s => s.name.toLowerCase() === 'religion')?.proficiency).toBe('trained');
        expect(ch.skills.find(s => s.name.toLowerCase() === 'occultism')?.proficiency).toBe('untrained');
    });

    it('adds the chosen cantrips as Int innate spells, and only with the methodology', () => {
        const esoterica = { skill: 'occultism' as const, occultCantrip: spellId('Needle Darts'), divineCantrip: spellId('Guidance') };
        const ch = recalculateCharacter({ ...base, esoterica });
        const innate = ch.spellcasting?.innateSpells ?? [];
        expect(innate.map(i => `${i.tradition}:${i.keyAbility}`).sort()).toEqual(['divine:int', 'occult:int']);
        const other = recalculateCharacter({ ...base, classSpecializationId: 'method_empiricism', esoterica });
        expect(other.spellcasting?.innateSpells ?? []).toHaveLength(0);
    });

    it('selecting the methodology grants Quick Identification once, and switching away removes it', () => {
        const ch = applyClassSpecializationSelection({ ...base, classSpecializationId: undefined }, 'method_esoterica');
        expect(ch.feats.filter(f => f.featId === 'quick-identification')).toHaveLength(1);
        const again = applyClassSpecializationSelection(ch, 'method_esoterica');
        expect(again.feats.filter(f => f.featId === 'quick-identification')).toHaveLength(1);
        const other = applyClassSpecializationSelection(ch, 'method_empiricism');
        expect(other.feats.some(f => f.featId === 'quick-identification')).toBe(false);
    });

    it('the other methodologies grant their feats, replaced when the methodology changes', () => {
        const start = { ...base, classSpecializationId: undefined };
        const ids = (c: ReturnType<typeof applyClassSpecializationSelection>) => c.feats.map(f => f.featId).sort();
        const forensic = applyClassSpecializationSelection(start, 'method_forensic');
        expect(ids(forensic)).toEqual(['battle-medicine', 'forensic-acumen']);
        const alchemy = applyClassSpecializationSelection(forensic, 'method_alchemy');
        expect(ids(alchemy)).toEqual(['alchemical-crafting']);
        expect(ids(applyClassSpecializationSelection(alchemy, 'method_interrogation'))).toEqual(['no-cause-for-alarm']);
        expect(ids(applyClassSpecializationSelection(alchemy, 'method_empiricism'))).toEqual(["that's-odd"]);
    });

    it('Empiricism trains the chosen Int skill', () => {
        const emp = { ...base, classSpecializationId: 'method_empiricism' };
        const ch = recalculateCharacter({ ...emp, empiricismSkill: 'arcana' as const });
        expect(ch.skills.find(s => s.name.toLowerCase() === 'arcana')?.proficiency).toBe('trained');
        expect(getMethodologySkill(ch)).toBe('arcana');
        expect(recalculateCharacter(emp).skills.find(s => s.name.toLowerCase() === 'arcana')?.proficiency).toBe('untrained');
    });
});

describe('Investigator methodology actions', () => {
    it('lists Quick Tincture, Expeditious Inspection and Pointed Question only for their methodology', () => {
        const c = (spec: string) => ({ ...createEmptyCharacter(), classId: getClassIdByName('Investigator')!, classSpecializationId: spec });
        expect(isInvestigatorActionAvailable(c('method_alchemy'), 'Quick Tincture')).toBe(true);
        expect(isInvestigatorActionAvailable(c('method_empiricism'), 'Quick Tincture')).toBe(false);
        expect(isInvestigatorActionAvailable(c('method_empiricism'), 'Expeditious Inspection')).toBe(true);
        expect(isInvestigatorActionAvailable(c('method_interrogation'), 'Pointed Question')).toBe(true);
        expect(isInvestigatorActionAvailable(c('method_forensic'), 'Pointed Question')).toBe(false);
        expect(isInvestigatorActionAvailable(c('method_forensic'), 'Pursue a Lead')).toBe(true);
    });
});

describe('Flexible Studies', () => {
    it('trains the daily picked skill only while the feat is present', () => {
        const base = { ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Investigator')!, classSpecializationId: 'method_alchemy' };
        const withFeat = { ...base, feats: [{ featId: 'flexible-studies', level: 1, choiceMap: { flexibleStudies: 'nature' } }] } as unknown as typeof base;
        const prof = (c: typeof base, n: string) => recalculateCharacter(c).skills.find(s => s.name.toLowerCase() === n)?.proficiency;
        expect(prof(withFeat, 'nature')).toBe('trained');
        expect(prof(base, 'nature')).toBe('untrained');
    });
});
