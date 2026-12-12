/**
 * Animal companion stage derived from the master's feats (Player Core and archetypes):
 * a "mature" feat makes the companion mature, an "incredible" feat makes it nimble or savage
 * (the player's choice, stored on the pet), a specialized companion feat adds a specialization.
 * Feats above the current level are ignored.
 *
 * A megafauna companion (Mammoth Lord Dedication, flagged on the pet) advances only through the
 * Mammoth Lord feats: indomitable or savage instead of nimble or savage, bully / racer / tracker /
 * wrecker specializations, Huge with Gigantic Megafauna Companion. Likewise the Animal Trainer's
 * companion (flagged on the pet) advances only through Mature Trained, Splendid and Specialized
 * Companion (Animal Trainer). The other companions ignore those feats.
 *
 * The Apocalypse Rider feats advance only a companion whose type has the mount special ability.
 */
import type { AnimalCompanionData, Character, CharacterFeat, CompanionSpecialization } from '../types/character';
import { getAnimalCompanionById, STANDARD_COMPANION_SPECIALIZATIONS, type AnimalCompanionTemplate } from '../data/pets';
import { normalizeCompanionTypeId } from './companionIds';
import { getEffectiveFeats } from './featSlotUsage';

type CompanionStage = AnimalCompanionData['stage'];
export type CompanionStep = 'young' | 'mature' | 'incredible';

/** The part of a companion's data that decides which feats advance it */
export type CompanionScope = Pick<AnimalCompanionData, 'megafauna' | 'trainedAnimal'> & { companionType?: string } | undefined;

interface FeatRef { slug: string; id: string; mountOnly?: boolean }

// «Your apocalypse mount can be any mature animal companion with the mount special ability […] Choose whether your apocalypse mount
// is a nimble or savage animal companion»
const APOCALYPSE_RIDER_DEDICATION: FeatRef = { slug: 'apocalypse-rider-dedication', id: 'dpkGYM2QObR5QbBH', mountOnly: true };  // (12)
// «Your apocalypse mount gains one specialization of your choice», up to three times; the loader slug keeps the comma
const BEHOLD_A_PALE_HORSE: FeatRef = { slug: 'behold,-a-pale-horse', id: 'oO8Cj1PmuoKuwpit', mountOnly: true };  // (14)
const NIGHT_TERROR: FeatRef = { slug: 'night-terror', id: 'XHbdG50JIO8pEaQ4', mountOnly: true };  // (16)
// «You gain the daemon, fiend, and unholy traits, and so does your apocalypse mount»
const IMMORTAL_RUIN: FeatRef = { slug: 'immortal-ruin', id: 'Nn2vUOpKJpr6ps89', mountOnly: true };  // (20)
export const IMMORTAL_RUIN_TRAITS = ['daemon', 'fiend', 'unholy'];

const MAMMOTH_LORD_DEDICATION: FeatRef = { slug: 'mammoth-lord-dedication', id: 'SVhyfYNAphQPxFjd' };  // (4)
const MEGAFAUNA_STAGE_FEATS: (FeatRef & { step: Exclude<CompanionStep, 'young'> })[] = [
    { slug: 'mature-megafauna-companion', id: 'opP9j7RP7JPyt8Zj', step: 'mature' },  // Mature Megafauna Companion (6)
    { slug: 'incredible-megafauna-companion', id: 'lUjWE40fjAjHecNQ', step: 'incredible' },  // Incredible Megafauna Companion (8)
];
const GIGANTIC_MEGAFAUNA: FeatRef = { slug: 'gigantic-megafauna-companion', id: 'HxTqYtXRqFkkLfDQ' };  // (12)
// Up to three times: bully, racer, tracker or wrecker
const MEGAFAUNA_SPECIALIZATION_FEATS: FeatRef[] = [
    { slug: 'specialized-megafauna-companion', id: '9DECwTTiVpHJc4B6' },  // Specialized Megafauna Companion (14)
];
const MEGAFAUNA_SPECIALIZATIONS: CompanionSpecialization[] = ['bully', 'racer', 'tracker', 'wrecker'];

const ANIMAL_TRAINER_DEDICATION: FeatRef = { slug: 'animal-trainer-dedication', id: 'm3ANSHYfBrFyFUvo' };  // (2)
const TRAINED_STAGE_FEATS: (FeatRef & { step: Exclude<CompanionStep, 'young'> })[] = [
    { slug: 'mature-trained-companion', id: 'n3eOMWQd4kdR3A0l', step: 'mature' },  // Mature Trained Companion (6)
    { slug: 'splendid-companion', id: 'AvN95M5eVLLEu2qk', step: 'incredible' },  // Splendid Companion (12)
];
const TRAINED_SPECIALIZATION_FEATS: FeatRef[] = [
    { slug: 'specialized-companion-animal-trainer', id: 'hdt3RHZljLrO49kq' },  // Specialized Companion (Animal Trainer) (18)
];

// «If you have an animal companion, it gains one specialization» / «Your animal companion gains a unique specialization, spirit-blessed»:
// any companion, megafauna and trained ones too. Specialized Spirit Companion up to three times, the first specialization is spirit-blessed
const SPECIALIZED_SPIRIT_COMPANION: FeatRef = { slug: 'specialized-spirit-companion', id: 'lffwKBOaUgWUC9KJ' };  // (14)
const ANY_COMPANION_SPECIALIZATION_FEATS: FeatRef[] = [
    { slug: 'reincarnated-companion', id: 'z74e0oQxRSiviC91' },  // Reincarnated Companion (14, mythic)
    SPECIALIZED_SPIRIT_COMPANION,
];

const matches = (feat: CharacterFeat, ref: FeatRef) => feat.featId === ref.slug || feat.featId === ref.id;

// Feats are matched by slug and by Foundry _id (character.feats[].featId can hold either)
const COMPANION_STAGE_FEATS: (FeatRef & { step: Exclude<CompanionStep, 'young'> })[] = [
    { slug: 'mature-animal-companion-druid', id: 'yozSCfdLFHVBbTxj', step: 'mature' },  // Mature Animal Companion (Druid) (4)
    { slug: 'mature-animal-companion-ranger', id: 'tpkJXDpSuGznfzGJ', step: 'mature' },  // Mature Animal Companion (Ranger) (6)
    { slug: 'mature-beastmaster-companion', id: 'uCElsebJ45ltmZMT', step: 'mature' },  // Mature Beastmaster Companion (4)
    { slug: 'impressive-mount', id: 'Nxke8WzifQafSa4I', step: 'mature' },  // Impressive Mount (4)
    { slug: 'loyal-warhorse', id: 'axvGLVoAvuD9jU78', step: 'mature' },  // Loyal Warhorse (6)
    { slug: 'battle-tested-companion', id: 'x2a3Qb5pWj6Bgu6a', step: 'mature' },  // Battle-Tested Companion (6)
    { slug: 'mature-dragon-companion', id: 'adWnAp41sCCx02Ap', step: 'mature' },  // Mature Dragon Companion (4)
    { slug: 'impressive-unicorn', id: 'D5h52I3euW4Hrnzc', step: 'mature' },  // Impressive Unicorn (Unicorn Rider archetype) (4)
    { slug: 'incredible-companion-druid', id: 'qgW8uHJXJGl3DKBS', step: 'incredible' },  // Incredible Companion (Druid) (8)
    { slug: 'incredible-companion-ranger', id: 'U52NMdeSNbjSSRHE', step: 'incredible' },  // Incredible Companion (Ranger) (10)
    { slug: 'incredible-beastmaster-companion', id: 'aEws1NR19Lbu1Kio', step: 'incredible' },  // Incredible Beastmaster Companion (8)
    { slug: 'incredible-mount', id: 'AYBfwGImT28lUdue', step: 'incredible' },  // Incredible Mount (8)
    { slug: 'imposing-destrier', id: '07jxXvRZ8nD3JLF4', step: 'incredible' },  // Imposing Destrier (10)
    { slug: 'battle-hardened-companion', id: 'ollJpDIYG2z8oSm1', step: 'incredible' },  // Battle-Hardened Companion (10)
    { slug: 'incredible-dragon-companion', id: 'OjGUJyeArTj5gZyG', step: 'incredible' },  // Incredible Dragon Companion (8)
    { ...APOCALYPSE_RIDER_DEDICATION, step: 'incredible' },
];

// Each one grants a specialization; Druid, Ranger, Beastmaster and Cavalier feats can be taken up to three times
const SPECIALIZATION_FEATS: FeatRef[] = [
    { slug: 'specialized-companion-druid', id: '3r5rg0BCqSh5RBNS' },  // Specialized Companion (Druid) (14)
    { slug: 'specialized-companion-ranger', id: 'Fai5VMyrtOrYC5JL' },  // Specialized Companion (Ranger) (16)
    { slug: 'specialized-beastmaster-companion', id: 'bki36RiEM5FR4aiT' },  // Specialized Beastmaster Companion (14)
    { slug: 'specialized-mount', id: 'wijzB1FDUT7SC86a' },  // Specialized Mount (14)
    // Usual specialization or their own one (peerless mascot, auspice)
    { slug: 'peerless-mascot-companion', id: 'hH2utNrlunNjpkKF' },  // Peerless Mascot Companion (16)
    { slug: 'auspicious-mount', id: 'uixN9wbfe0veOHRn' },  // Auspicious Mount (16)
    BEHOLD_A_PALE_HORSE,
];

// Specializations that only their own feat unlocks
const OWN_SPECIALIZATION_FEATS: (FeatRef & { specialization: CompanionSpecialization })[] = [
    { specialization: 'peerless-mascot', slug: 'peerless-mascot-companion', id: 'hH2utNrlunNjpkKF' },
    { specialization: 'auspice', slug: 'auspicious-mount', id: 'uixN9wbfe0veOHRn' },
];

function featsUpToLevel(character: Character): CharacterFeat[] {
    return getEffectiveFeats(character);
}

function hasFeat(character: Character, ref: FeatRef): boolean {
    return featsUpToLevel(character).some(feat => matches(feat, ref));
}

/** The companion's type has the mount special ability. A Custom Pack or unknown type cannot be told: the player knows */
export function canBeMount(scope: CompanionScope): boolean {
    const template = scope?.companionType ? getAnimalCompanionById(normalizeCompanionTypeId(scope.companionType)) : undefined;
    // A custom "other companion" (fixed ranks) is not an animal companion
    return !template || (!template.fixedRanks && (!!template.custom || template.specialAbilities.some(a => a.kind === 'special' && a.id.endsWith('-mount'))));
}

/** What the Apocalypse Rider feats write on the mount's card; nothing on the other companions */
export function getApocalypseMountPerks(character: Character, scope: CompanionScope): { apocalypseMount: boolean; nightTerror: boolean; immortalRuin: boolean } {
    const mount = !scope?.megafauna && !scope?.trainedAnimal && canBeMount(scope) && hasFeat(character, APOCALYPSE_RIDER_DEDICATION);
    return { apocalypseMount: mount, nightTerror: mount && hasFeat(character, NIGHT_TERROR), immortalRuin: mount && hasFeat(character, IMMORTAL_RUIN) };
}

const SOUL_VESSEL_MOUNT: FeatRef = { slug: 'soul-vessel-mount', id: 'drcZf55HVsTnnTcF' };  // (18, mythic)

/** This companion is the apocalypse mount and can consume a soul (soulVesselMount.ts) */
export function hasSoulVesselMount(character: Character, scope: CompanionScope): boolean {
    return getApocalypseMountPerks(character, scope).apocalypseMount && hasFeat(character, SOUL_VESSEL_MOUNT);
}

const STEAL_DEATH: FeatRef = { slug: 'steal-death', id: 'Kb28vpCQNvA6wS1O' };  // (16)

const FEROCIOUS_CHARGE: FeatRef = { slug: 'ferocious-charge', id: '1VLIJgnTUxNlf7T8' };  // (10, Beastmaster)

/** The character's companions with a horn, head or antler Strike learn Ferocious Charge */
export function hasFerociousCharge(character: Character): boolean {
    return hasFeat(character, FEROCIOUS_CHARGE);
}

/** Fast healing of Steal Death now; 0 when the reaction is not running */
export const stealDeathFastHealing = (character: Character): number => (character.stealDeathUses ? 4 + character.stealDeathUses : 0);
/** The character can use Steal Death (stealDeath.ts), with or without the mount's card on the sheet */
export function hasStealDeathRider(character: Character): boolean {
    return hasFeat(character, APOCALYPSE_RIDER_DEDICATION) && hasFeat(character, STEAL_DEATH);
}

/** This companion is the apocalypse mount of a rider with Steal Death */
export function hasStealDeath(character: Character, scope: CompanionScope): boolean {
    return getApocalypseMountPerks(character, scope).apocalypseMount && hasStealDeathRider(character);
}

/** The character can have a megafauna companion (Mammoth Lord Dedication) */
export function hasMegafaunaCompanionSource(character: Character): boolean {
    return hasFeat(character, MAMMOTH_LORD_DEDICATION);
}

/** The character can have an Animal Trainer companion (Animal Trainer Dedication) */
export function hasTrainedAnimalSource(character: Character): boolean {
    return hasFeat(character, ANIMAL_TRAINER_DEDICATION);
}

/** Companion types gated by a feat (the unicorn of the Unicorn Rider Dedication) are offered only to characters that have it */
export function isCompanionTemplateAvailable(character: Character, template: AnimalCompanionTemplate): boolean {
    return !template.requiresFeat || hasFeat(character, template.requiresFeat);
}

/** Gigantic Megafauna Companion: a megafauna companion becomes Huge */
export function isGiganticMegafauna(character: Character, scope: CompanionScope): boolean {
    return !!scope?.megafauna && hasFeat(character, GIGANTIC_MEGAFAUNA);
}

/** The specialization the companion has whether picked or not (spirit-blessed, from Specialized Spirit Companion) */
export function getMandatoryCompanionSpecialization(character: Character): CompanionSpecialization | undefined {
    return hasFeat(character, SPECIALIZED_SPIRIT_COMPANION) ? 'spirit-blessed' : undefined;
}

/** Specializations the companion can take: the six usual ones plus those unlocked by their feat */
export function getAvailableCompanionSpecializations(character: Character, scope?: CompanionScope): CompanionSpecialization[] {
    const mandatory = getMandatoryCompanionSpecialization(character);
    const spirit = mandatory ? [mandatory] : [];
    if (scope?.megafauna) return [...MEGAFAUNA_SPECIALIZATIONS, ...spirit];
    if (scope?.trainedAnimal) return [...STANDARD_COMPANION_SPECIALIZATIONS, ...spirit];
    const feats = featsUpToLevel(character);
    const own = OWN_SPECIALIZATION_FEATS
        .filter(entry => feats.some(feat => matches(feat, entry)))
        .map(entry => entry.specialization);
    return [...STANDARD_COMPANION_SPECIALIZATIONS, ...own, ...spirit];
}

/** A companion can have up to three specializations */
export const MAX_COMPANION_SPECIALIZATIONS = 3;

/** Number of specializations granted by the feats taken up to the character's level */
export function getCompanionSpecializationSlots(character: Character, scope?: CompanionScope): number {
    const feats = [...(scope?.megafauna ? MEGAFAUNA_SPECIALIZATION_FEATS
        : scope?.trainedAnimal ? TRAINED_SPECIALIZATION_FEATS : SPECIALIZATION_FEATS), ...ANY_COMPANION_SPECIALIZATION_FEATS];
    const count = featsUpToLevel(character).filter(feat => feats.some(f => matches(feat, f) && (!f.mountOnly || canBeMount(scope)))).length;
    return Math.min(count, MAX_COMPANION_SPECIALIZATIONS);
}

/** Specializations that apply: the available stored picks, in order, up to the granted number */
export function resolveCompanionSpecializations(
    character: Character,
    stored: CompanionSpecialization[] = [],
    scope?: CompanionScope
): CompanionSpecialization[] {
    const available = getAvailableCompanionSpecializations(character, scope);
    const mandatory = getMandatoryCompanionSpecialization(character);
    // The mandatory one takes a slot and goes last, so the first picked one still drives what depends on «the first specialization»
    const picked = [...new Set(stored)]
        .filter(id => available.includes(id) && id !== mandatory)
        .slice(0, getCompanionSpecializationSlots(character, scope) - (mandatory ? 1 : 0));
    return mandatory ? [...picked, mandatory] : picked;
}

/** The stored picks after turning a specialization on or off; undefined when every slot is taken. Picks of higher levels stay after the applied ones */
export function toggleCompanionSpecialization(
    character: Character,
    stored: CompanionSpecialization[] = [],
    id: CompanionSpecialization,
    scope?: CompanionScope
): CompanionSpecialization[] | undefined {
    const applied = resolveCompanionSpecializations(character, stored, scope);
    if (applied.includes(id)) return stored.filter(s => s !== id);
    if (applied.length >= getCompanionSpecializationSlots(character, scope)) return undefined;
    return [...applied, id, ...stored.filter(s => !applied.includes(s) && s !== id)];
}

/** Furthest companion step granted by the feats taken up to the character's level */
export function getCompanionStepFromFeats(character: Character, scope?: CompanionScope): CompanionStep {
    const stageFeats = scope?.megafauna ? MEGAFAUNA_STAGE_FEATS
        : scope?.trainedAnimal ? TRAINED_STAGE_FEATS : COMPANION_STAGE_FEATS;
    let step: CompanionStep = 'young';
    for (const feat of featsUpToLevel(character)) {
        const entry = stageFeats.find(f => matches(feat, f) && (!f.mountOnly || canBeMount(scope)));
        if (entry?.step === 'incredible') return 'incredible';
        if (entry?.step === 'mature') step = 'mature';
    }
    return step;
}

/**
 * The benefits that grow «if your companion is nimble or savage» (the support benefit's dice, War Rider Stance's aura).
 * Indomitable is an advancement of its own (World Guide, megafauna): it gets the type's maneuver, not these bigger numbers
 */
export const isNimbleOrSavage = (stage: string | undefined): boolean => stage === 'nimble' || stage === 'savage';

/** Stages an incredible companion can choose from: indomitable or savage for megafauna */
export function getIncredibleCompanionStages(scope?: CompanionScope): CompanionStage[] {
    return scope?.megafauna ? ['indomitable', 'savage'] : ['nimble', 'savage'];
}

/** Companion stage from the feats; the incredible choice keeps the stored stage (first option by default) */
export function resolveCompanionStage(character: Character, storedStage?: CompanionStage, scope?: CompanionScope): CompanionStage {
    const step = getCompanionStepFromFeats(character, scope);
    if (step !== 'incredible') return step;
    const options = getIncredibleCompanionStages(scope);
    return storedStage && options.includes(storedStage) ? storedStage : options[0];
}
