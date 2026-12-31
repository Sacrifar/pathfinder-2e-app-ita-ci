/**
 * Animal companions of the Ranger, Druid, Champion and Commander (Player Core pp. 206-212).
 *
 * The class field (`rangerCompanion`…) is the only place their data live. Every number comes from `calculateCompanionStats`, the same one the
 * Pets tab uses on the card derived from that field. The stage is derived from the companion feats the character has at the current level, so
 * going down a level reverts the stage and going back up restores it (builder-mode invariant: feats and picks are never deleted).
 */

import type { AnimalCompanionData, Character, ClassCompanionState, CompanionSpecialization, PetAbility } from '../types/character';
import {
    animalCompanionTemplates,
    getAnimalCompanionById,
    getAnimalCompanionTemplates,
    isSpecializedStage,
    type AnimalCompanionStage,
    type AnimalCompanionTemplate,
    type PetAttributes,
} from '../data/pets';
import { calculateCompanionStats } from './companionStats';
import type { AnimalCompanionPet, PetCombatStats } from './petStats';
import { getCompanionSpecializationSlots, getCompanionStepFromFeats, toggleCompanionSpecialization } from './companionStage';
import { COMPANION_FEAT_IDS, COMPANION_FIELDS, normalizeCompanionTypeId, type CompanionSource } from './companionIds';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { healedMinionConditions, withMinionState } from './minionStateUpdate';
import { restoreHitPoints } from './conditionModifiers';

export { COMPANION_FEAT_IDS, normalizeCompanionTypeId, type CompanionSource } from './companionIds';

export function hasCompanionFeat(character: Character, source: CompanionSource): boolean {
    // Con effetto: sotto il livello del talento (invariante del builder) il compagno non c'è
    return characterHasEffectiveFeatId(character, COMPANION_FEAT_IDS[source].companion);
}

/** The Player Core companion types a Ranger or Druid can pick (not the ones an archetype grants, like the unicorn) */
export function getSelectableCompanionTypes(): AnimalCompanionTemplate[] {
    // Custom Pack companions join the official types (not the minimum-level "other" ones: they are a separate pet kind)
    return [...animalCompanionTemplates.filter(t => !t.requiresFeat), ...getAnimalCompanionTemplates().filter(t => t.custom && !t.fixedRanks)];
}

function getState(character: Character, source: CompanionSource): ClassCompanionState | undefined {
    return character[COMPANION_FIELDS[source]];
}

function withState(source: CompanionSource, state: ClassCompanionState): Partial<Character> {
    return { [COMPANION_FIELDS[source]]: state };
}

/** The data of the companion in the shape the Pets tab and the stat engine read (never saved in `pets[]`) */
export function classCompanionData(character: Character, source: CompanionSource, state: ClassCompanionState): AnimalCompanionData {
    return {
        companionType: normalizeCompanionTypeId(state.companionTypeId),
        classSource: source,
        level: character.level,
        stage: state.incredibleChoice ?? 'young',
        specializations: state.specializations,
        baseSize: state.baseSize,
        racerSpeed: state.racerSpeed,
        auspiceTrait: state.auspiceTrait,
        apocalypseAttack: state.apocalypseAttack,
        inDarkness: state.inDarkness,
        maneuveringInFlight: state.maneuveringInFlight,
        soulConsumed: state.soulConsumed,
        hitPoints: state.hitPoints,
    } as AnimalCompanionData;
}

function computeCompanion(character: Character, source: CompanionSource, state: ClassCompanionState): PetCombatStats | null {
    const pet = { id: source, name: '', type: 'animal-companion', data: classCompanionData(character, source, state) } as AnimalCompanionPet;
    return calculateCompanionStats(pet, character);
}

export interface CompanionAdvancement {
    stage: AnimalCompanionStage;
    specialized: boolean;
    /** An incredible companion feat is present but nimble or savage has not been chosen yet */
    needsIncredibleChoice: boolean;
}

/**
 * Stage of the companion from the feats at the current level (any companion feat, like the Pets tab). An incredible companion is nimble or
 * savage (the stored choice; mature until chosen); a specialized companion feat applies on top of that.
 */
export function getCompanionAdvancement(character: Character, source: CompanionSource): CompanionAdvancement {
    const state = getState(character, source);
    const scope = { companionType: state?.companionTypeId };
    const step = getCompanionStepFromFeats(character, scope);
    const choice = state?.incredibleChoice;
    const stage: AnimalCompanionStage = step === 'incredible' ? choice ?? 'mature' : step;

    return {
        stage,
        specialized: isSpecializedStage(stage, getCompanionSpecializationSlots(character, scope) > 0),
        needsIncredibleChoice: step === 'incredible' && !choice,
    };
}

export interface ResolvedCompanion extends CompanionAdvancement {
    source: CompanionSource;
    typeId: string;
    template: AnimalCompanionTemplate;
    /** An animal companion has all six attributes */
    combat: PetCombatStats & { maxHP: number; attributes: PetAttributes };
    hitPoints: { current: number; max: number };
    /** Senses, special, support benefit, (nimble, savage) advanced maneuver and specializations known at this stage */
    abilities: PetAbility[];
}

/** Stored companion with every statistic computed by the rule engine; undefined without the feat, the choice or a known type */
export function resolveCompanion(character: Character, source: CompanionSource): ResolvedCompanion | undefined {
    const state = getState(character, source);
    if (!state || !hasCompanionFeat(character, source)) return undefined;
    const typeId = normalizeCompanionTypeId(state.companionTypeId);
    const template = getAnimalCompanionById(typeId);
    const combat = template && computeCompanion(character, source, state);
    if (!template || !combat) return undefined;

    return {
        ...getCompanionAdvancement(character, source),
        source,
        typeId,
        template,
        combat: { ...combat, maxHP: combat.hitPoints.max, attributes: combat.attributes as PetAttributes },
        hitPoints: combat.hitPoints,
        abilities: combat.abilities,
    };
}

/** Pick the companion type (also used to change it: the other picks are kept); starts at full HP */
export function chooseCompanionType(character: Character, source: CompanionSource, typeId: string): Partial<Character> {
    const template = getAnimalCompanionById(normalizeCompanionTypeId(typeId));
    if (!template) return {};
    const previous = getState(character, source);
    const draft: ClassCompanionState = { ...previous, companionTypeId: template.id, hitPoints: { current: 0, max: 0 } };
    // A companion already added in the Pets tab stays a second one: the copies are only merged for the sheets saved before (classCompanionMigration)
    if ((character.pets ?? []).some(pet => pet.type === 'animal-companion')) draft.separateFromPets = true;
    const max = computeCompanion({ ...character, ...withState(source, draft) }, source, draft)?.hitPoints.max ?? 0;
    return withState(source, { ...draft, hitPoints: { current: max, max } });
}

/** Change the picks kept with the companion (name, specializations, young size, racer speed, auspice, apocalypse attack) */
export function updateClassCompanion(
    character: Character,
    source: CompanionSource,
    patch: Partial<Pick<ClassCompanionState, 'name' | 'specializations' | 'baseSize' | 'racerSpeed' | 'auspiceTrait' | 'apocalypseAttack' | 'inDarkness' | 'maneuveringInFlight' | 'soulConsumed'>>
): Partial<Character> {
    const state = getState(character, source);
    return state ? withState(source, { ...state, ...patch }) : {};
}

/** Turn a specialization of the class companion on or off; nothing changes when every slot of this companion is taken */
export function toggleClassCompanionSpecialization(character: Character, source: CompanionSource, id: CompanionSpecialization): Partial<Character> {
    const state = getState(character, source);
    // The scope (type of the companion) decides the slots: the mountOnly ones count only for a mount
    const next = state && toggleCompanionSpecialization(character, state.specializations, id, classCompanionData(character, source, state));
    return next ? updateClassCompanion(character, source, { specializations: next }) : {};
}

/** Store the Incredible Companion choice (nimble or savage) */
export function chooseIncredibleAdvancement(character: Character, source: CompanionSource, choice: 'nimble' | 'savage'): Partial<Character> {
    const state = getState(character, source);
    if (!state) return {};
    const next: ClassCompanionState = { ...state, incredibleChoice: choice };
    const resolved = resolveCompanion({ ...character, ...withState(source, next) }, source);
    return withState(source, {
        ...next,
        hitPoints: { current: resolved?.hitPoints.current ?? state.hitPoints.current, max: resolved?.hitPoints.max ?? state.hitPoints.max },
    });
}

/** A deliberate heal counts even at full HP. Natural recovery is handled separately by restCompanions. */
export function companionHealingConditions(character: Character, id: string, before: number, after: number): Partial<Character> {
    const state = character.minionStates?.[id];
    if (!state?.conditions?.length) return {};
    const conditions = restoreHitPoints(state.conditions, before, after, undefined, { event: 'healing' });
    if (conditions === state.conditions) return {};
    return { minionStates: withMinionState(character, id, { ...state, conditions }).minionStates };
}

/** Add (or, if negative, remove) hit points, within 0 and the derived maximum */
export function healCompanion(character: Character, source: CompanionSource, amount: number, resting = false): Partial<Character> {
    const state = getState(character, source);
    const resolved = resolveCompanion(character, source);
    if (!state || !resolved) return {};
    const current = Math.max(0, Math.min(resolved.hitPoints.max, resolved.hitPoints.current + amount));
    const hitPoints = { current, max: resolved.hitPoints.max };
    const patch = withState(source, { ...state, hitPoints });
    const id = `class-companion-${source}`;
    if (resting) return { ...patch, ...healedMinionConditions(character, id, resolved.hitPoints.current, hitPoints, true) };
    return amount > 0 ? { ...patch, ...companionHealingConditions(character, id, resolved.hitPoints.current, current) } : patch;
}

export function fullRestoreCompanion(character: Character, source: CompanionSource): Partial<Character> {
    const resolved = resolveCompanion(character, source);
    return resolved ? healCompanion(character, source, resolved.hitPoints.max) : {};
}
