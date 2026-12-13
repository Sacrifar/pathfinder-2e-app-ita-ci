/**
 * Prima il compagno scelto per la classe (campi *Companion) si vedeva solo nel modale: chi lo voleva nella scheda Compagni lo aggiungeva una seconda
 * volta in `pets[]`. Al caricamento le due copie diventano una: la voce della scheda passa nel campo di classe (dove i valori differiscono vince lei).
 * Si unisce una volta sola (`separateFromPets`): un secondo compagno dello stesso tipo aggiunto dopo resta un secondo compagno.
 */
import type { AnimalCompanionData, Character, ClassCompanionState, Pet } from '../types/character';
import { isInactiveArchetypeFeat } from './featSlotUsage';
import { COMPANION_FEAT_IDS, COMPANION_FIELDS, COMPANION_SOURCES, normalizeCompanionTypeId } from './companionIds';

// The incredible companion feats of an unflagged companion (COMPANION_STAGE_FEATS of companionStage.ts, which cannot be imported here)
const INCREDIBLE_FEAT_IDS: readonly string[] = [
    ...COMPANION_SOURCES.map(source => COMPANION_FEAT_IDS[source].incredible),
    'aEws1NR19Lbu1Kio',  // incredible-beastmaster-companion
    'AYBfwGImT28lUdue',  // incredible-mount
    'OjGUJyeArTj5gZyG',  // incredible-dragon-companion
    'dpkGYM2QObR5QbBH',  // apocalypse-rider-dedication (mounts only: on another type the saved pick has no effect)
];

// «Contrary to the usual rules for (animal) companions» it is possible to have more than one: a second one of the same type may be wanted
const SEVERAL_COMPANIONS_FEATS = [
    { slug: 'beastmaster-dedication', id: 'wdmUH6hdat7jpEWt' },
    { slug: 'mammoth-lord-dedication', id: 'SVhyfYNAphQPxFjd' },
    { slug: 'undead-master-dedication', id: 'M6cWLywN0aWnX5Gl' },
];

// Like characterHasFeatId (featIdMatch.ts), without its imports: they close a cycle with types/character.
// An inactive archetype entry does not count (it does not show the class companion, so its copy in the tab must stay visible)
function hasEntry(character: Character, wanted: readonly string[], rawIdOf: RawIdOf, upToLevel = Infinity): boolean {
    return (character.feats ?? []).some(f => (wanted.includes(f.featId) || wanted.includes(rawIdOf(f.featId) ?? '')) // feats-grezzo: il livello si passa dove serve, l'archetipo spento e' escluso con isInactiveArchetypeFeat
        && (f.level ?? 1) <= upToLevel && (!character.variantRules || !isInactiveArchetypeFeat(character, f)));
}

// A custom «other companion» with fixed ranks is never a class choice (getSelectableCompanionTypes), so the same type excludes it
function isSameCompanion(pet: Pet, typeId: string): boolean {
    if (pet.type !== 'animal-companion') return false;
    const data = pet.data as AnimalCompanionData;
    return !data.megafauna && !data.trainedAnimal && normalizeCompanionTypeId(data.companionType) === typeId;
}

function absorb(state: ClassCompanionState, pet: Pet): ClassCompanionState {
    const data = pet.data as AnimalCompanionData;
    const merged: ClassCompanionState = { ...state, separateFromPets: true };
    if (pet.name?.trim()) merged.name = pet.name;
    if (pet.notes) merged.notes = pet.notes;
    if (data.specializations?.length) merged.specializations = data.specializations;
    if (data.baseSize) merged.baseSize = data.baseSize;
    if (data.racerSpeed) merged.racerSpeed = data.racerSpeed;
    if (data.auspiceTrait) merged.auspiceTrait = data.auspiceTrait;
    if (data.apocalypseAttack) merged.apocalypseAttack = data.apocalypseAttack;
    if (data.inDarkness) merged.inDarkness = true;
    if (data.maneuveringInFlight) merged.maneuveringInFlight = true;
    if (data.stage === 'nimble' || data.stage === 'savage') merged.incredibleChoice = data.stage;
    if (data.hitPoints) merged.hitPoints = { ...data.hitPoints };
    return merged;
}

/** `getFeatById(id)?.rawId`, passed by the caller: importing the loader here grows the cycle of types/character */
type RawIdOf = (featId: string) => string | undefined;

export function mergeClassCompanionDuplicates(character: Character, rawIdOf: RawIdOf): void {
    const mergedTypes = new Set<string>();
    const severalAllowed = hasEntry(character, SEVERAL_COMPANIONS_FEATS.flatMap(f => [f.slug, f.id]), rawIdOf);
    for (const source of COMPANION_SOURCES) {
        const field = COMPANION_FIELDS[source];
        const state = character[field];
        if (!state || state.separateFromPets || !hasEntry(character, [COMPANION_FEAT_IDS[source].companion], rawIdOf)) continue;
        const typeId = normalizeCompanionTypeId(state.companionTypeId);
        if (mergedTypes.has(typeId)) continue;
        const pet = (character.pets ?? []).find(p => isSameCompanion(p, typeId));
        if (!pet) continue;
        mergedTypes.add(typeId);
        if (severalAllowed) {
            // Both stay, also if the dedication is retrained later
            character[field] = { ...state, separateFromPets: true };
            continue;
        }
        const merged = absorb(state, pet);
        // Without a saved pick the tab showed an incredible companion as nimble (first option of resolveCompanionStage): it stays so
        if (!merged.incredibleChoice && hasEntry(character, INCREDIBLE_FEAT_IDS, rawIdOf, character.level || 1)) merged.incredibleChoice = 'nimble';
        character[field] = merged;
        character.pets = character.pets!.filter(p => p !== pet);
    }
}
