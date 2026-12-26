/**
 * Custom classes converted to the loader's `LoadedClass`, and registered in the class progression tables
 * (`classProgressions`, `SPELLCASTER_CONFIG_BY_CLASS_ID`) under their `custom:<slug>` id, so the recalculation from
 * scratch (HP, saves, perception, weapon/armor ranks, class DC, spell slots, feat slots) reads them like game classes.
 */

import type { LoadedClass } from './pf2e-loader';
import type { Proficiency } from '../types/character';
import type { CustomClass } from '../types/customClass';
import type { ClassProgression, ProficiencyLevel } from './classProgressions';
import { getCustomClasses, getCustomSpecialById } from '../utils/customPack';
import { customSkillIds } from '../utils/customTerms';

export const CUSTOM_CLASS_SOURCE = 'Custom Pack';

const RANKS: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
export const rankToLevel = (p: Proficiency): ProficiencyLevel => Math.max(0, RANKS.indexOf(p)) as ProficiencyLevel;
const flat = (p: Proficiency): ProficiencyLevel[] => Array<ProficiencyLevel>(20).fill(rankToLevel(p));

/** Class DC rank per level (index = level - 1): trained from 1st level unless the class has none; steps raise it. */
export function customClassDCByLevel(def: CustomClass): ProficiencyLevel[] {
    if (!def.hasClassDC) return Array<ProficiencyLevel>(20).fill(0);
    const steps = [...(def.classDCSteps ?? [])].sort((a, b) => a.level - b.level);
    return Array.from({ length: 20 }, (_, i) => {
        let current: ProficiencyLevel = 1;
        for (const s of steps) if (s.level <= i + 1) current = rankToLevel(s.rank);
        return current;
    });
}

export function customClassToProgression(def: CustomClass): ClassProgression {
    return {
        armorProficiencies: {
            light: flat(def.defenses.light), medium: flat(def.defenses.medium),
            heavy: flat(def.defenses.heavy), unarmored: flat(def.defenses.unarmored),
        },
        weaponProficiencies: {
            simple: flat(def.attacks.simple), martial: flat(def.attacks.martial),
            unarmed: flat(def.attacks.unarmed), advanced: flat(def.attacks.advanced),
        },
        savingThrows: { fortitude: flat(def.fortitude), reflex: flat(def.reflex), will: flat(def.will) },
        perception: flat(def.perception),
        classDC: customClassDCByLevel(def),
        ...(def.spellcasting ? { spellcasting: Array<ProficiencyLevel>(20).fill(1) } : {}),
        hitPointsPerLevel: def.hp,
        featProgression: {
            classFeats: [...def.classFeatLevels], generalFeats: [...def.generalFeatLevels], skillFeats: [...def.skillFeatLevels],
            skillIncreases: [...def.skillIncreaseLevels], ancestryFeats: [...def.ancestryFeatLevels],
        },
    };
}

export function customClassToLoaded(def: CustomClass): LoadedClass {
    const specialFeatures = def.specials.flatMap(g => {
        const s = getCustomSpecialById(g.specialId);
        return s ? [{ name: s.name, level: g.level }] : [];
    });
    return {
        id: def.id,
        name: def.name,
        hp: def.hp,
        keyAbility: [...def.keyAbilities],
        perception: rankToLevel(def.perception),
        fortitude: rankToLevel(def.fortitude),
        reflex: rankToLevel(def.reflex),
        will: rankToLevel(def.will),
        attacks: {
            simple: rankToLevel(def.attacks.simple), martial: rankToLevel(def.attacks.martial),
            advanced: rankToLevel(def.attacks.advanced), unarmed: rankToLevel(def.attacks.unarmed),
        },
        defenses: {
            unarmored: rankToLevel(def.defenses.unarmored), light: rankToLevel(def.defenses.light),
            medium: rankToLevel(def.defenses.medium), heavy: rankToLevel(def.defenses.heavy),
        },
        trainedSkills: customSkillIds(def.trainedSkills),
        additionalSkills: def.skillPoints,
        ancestryFeatLevels: [...def.ancestryFeatLevels],
        classFeatLevels: [...def.classFeatLevels],
        generalFeatLevels: [...def.generalFeatLevels],
        skillFeatLevels: [...def.skillFeatLevels],
        skillIncreaseLevels: [...def.skillIncreaseLevels],
        hasSpellcasting: !!def.spellcasting,
        traits: def.traits.map(t => t.trim().toLowerCase()).filter(Boolean),
        rarity: 'common',
        description: def.description,
        source: def.source || CUSTOM_CLASS_SOURCE,
        remaster: true,
        classFeatures: [...def.features.map(f => ({ name: f.name, level: f.level })), ...specialFeatures].sort((a, b) => a.level - b.level),
    };
}

export function getCustomLoadedClasses(): LoadedClass[] {
    return getCustomClasses().map(customClassToLoaded);
}
