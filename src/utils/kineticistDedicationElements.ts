/**
 * Elements of the impulses / Elemental Blast for characters whose only Kineticist source may be Kineticist Dedication.
 * The Kineticist class keeps its gates in `classSpecializationId`; the Dedication stores the gate it asked for in the
 * ChoiceSet `elementOne` of the feat (the value is the Foundry id of the Fire/Water/... Gate class feature, the same id
 * the class stores as gate), so the impulse panel must read both places.
 */
import type { Character } from '../types';
import { getKineticistElementFromGateId } from '../data/classSpecializations';
import { getFeats } from '../data/pf2e-loader';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';

const DEDICATION_SLUG = 'kineticist-dedication';
const DEDICATION_RAW_ID = 'CbfszeYw3cf99kdv'; // slug

/**
 * Kinetic element chosen with Kineticist Dedication. Copies above the build level are ignored (builder-mode: they
 * come back when the level goes up).
 */
export function getKineticistDedicationElements(character: Character, level = character.level || 1): string[] {
    // Early exit (called on every buildSheetFacts): no feat of the character is the Dedication, slug or Foundry _id
    const activeFeats = getEffectiveFeats({ ...character, level });
    if (!activeFeats.some(cf => cf.featId === DEDICATION_SLUG || cf.featId === DEDICATION_RAW_ID)) return [];
    const dedication = getFeats().find(f => f.id === DEDICATION_SLUG);
    if (!dedication) return [];
    const picked = activeFeats
        .filter(cf => (cf.level ?? 1) <= level && (cf.featId === dedication.id || cf.featId === dedication.rawId))
        .map(cf => getFeatChoiceValue(cf, dedication, 'elementOne'))
        .map(gateId => (gateId ? getKineticistElementFromGateId(gateId) : null));
    return [...new Set(picked.filter((e): e is string => !!e))];
}

/** Elements of the character's impulses: the class gates (`classSpecializationId`) plus the Dedication's kinetic element. */
export function getImpulseElements(character: Character): string[] {
    const gates = character.classSpecializationId
        ? (Array.isArray(character.classSpecializationId) ? character.classSpecializationId : [character.classSpecializationId])
        : [];
    const fromClass = gates.map(g => getKineticistElementFromGateId(g)).filter((e): e is string => !!e);
    return [...new Set([...fromClass, ...getKineticistDedicationElements(character)])];
}
