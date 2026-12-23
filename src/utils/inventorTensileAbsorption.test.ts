import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getInventorModificationOptions } from '../data/classFeatures';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureByName } from '../data/classFeatures';
import { getActiveInventorModifications, getInventorSlotOptions } from './inventorModificationSlots';

/** Nei dati Tensile Absorption non ha il tag delle modifiche dell'armatura: le liste di Innovazione Radicale e Rivoluzionaria la offrono lo stesso */
const inventor = (): Character => ({
    ...createEmptyCharacter(),
    level: 7,
    classId: getClassIdByName('Inventor')!,
    classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
    inventorModifications: [{ name: 'Tensile Absorption', level: 7 }],
});

describe('Tensile Absorption', () => {
    it("e' fra le modifiche dell'armatura, si offre nello slot del 7° e quella salvata conta", () => {
        expect(getInventorModificationOptions('armor', 15).map(o => o.name)).toContain('Tensile Absorption');
        expect(getInventorModificationOptions('weapon', 15).map(o => o.name)).not.toContain('Tensile Absorption');
        const c = inventor();
        expect(getInventorSlotOptions(c, 7).map(o => o.name)).toContain('Tensile Absorption');
        expect(getActiveInventorModifications(c).map(m => m.name)).toContain('Tensile Absorption');
    });
});
