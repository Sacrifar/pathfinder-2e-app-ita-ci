/**
 * Werecreature Archetype System
 *
 * Handles Werecreature archetype dedication feats for multiclass characters.
 * This system manages:
 * - Werecreature type selection (9 types: bat, bear, boar, crocodile, moose, rat, shark, tiger, wolf)
 * - Change Shape system (3 forms: humanoid, animal, hybrid)
 * - Silver weakness (half level)
 * - Full moon forced transformation
 * - Type-specific unarmed strikes
 * - Type-specific speed bonuses
 *
 * Archetype Feats (27 total):
 * - Werecreature Dedication (Level 2): Type selection, Change Shape, silver weakness, Toughness
 * - Various other feats that grant abilities while transformed
 */

import type { Character } from '../types/character';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getFeatById, getFeats, getHeritageById } from '../data/pf2e-loader';
import { setSituationToggle } from './situationalToggles';

/** Level of a Werecreature archetype feat read from the game data, never written by hand (Rapid Hybridization 14, Wings of the Moon 12) */
export function getArchetypeFeatLevel(name: string): number | string {
    return getFeats().find(f => f.name === name)?.level ?? '?';
}

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here. Named `hasEffectiveFeat` so that the slug audits (featSlugUnknown) recognise the call sites.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// WERECREATURE TYPE DEFINITIONS
// ============================================

export type WerecreatureType =
    | 'werebat'
    | 'werebear'
    | 'wereboar'
    | 'werecrocodile'
    | 'weremoose'
    | 'wererat'
    | 'wereshark'
    | 'weretiger'
    | 'werewolf';

export type ChangeShapeForm = 'humanoid' | 'animal' | 'hybrid';

export interface WerecreatureTypeData {
    id: WerecreatureType;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    animalName: string;
    animalNameIt: string;
    // Speed bonuses in animal/hybrid forms
    // Most types use simple bonuses, wereshark uses form-specific bonuses
    speedBonuses: {
        land?: number;
        swim?: number;
        fly?: number;
    } | {
        hybrid: { land?: number; swim?: number; fly?: number; };
        animal: { land?: number; swim?: number; fly?: number; };
    };
    // Unarmed strikes
    unarmedStrikes: {
        name: string;
        nameIt: string;
        damage: string;
        damageType: string;
        traits: string[];
    }[];
    // Special traits
    traits: string[];
    // Size in animal form (if different from Medium)
    animalSize?: 'tiny' | 'small' | 'medium' | 'large';
}

// ============================================
// WERECREATURE TYPE DATA
// ============================================

export const WERECREATURE_TYPES: Record<WerecreatureType, WerecreatureTypeData> = {
    werebat: {
        id: 'werebat',
        name: 'Werebat',
        nameIt: 'Pipistrello Mannaro',
        description: 'A werebat is a monstrous humanoid with the ability to transform into a bat.',
        descriptionIt: 'Il pipistrello mannaro è un umanoide mostruoso con la capacità di trasformarsi in un pipistrello.',
        animalName: 'Bat',
        animalNameIt: 'Pipistrello',
        speedBonuses: { land: 10, fly: 15 },
        unarmedStrikes: [
            {
                name: 'Fangs',
                nameIt: 'Zanne',
                damage: '1d8',
                damageType: 'piercing',
                traits: ['unarmed'],
            },
        ],
        traits: [],
    },
    werebear: {
        id: 'werebear',
        name: 'Werebear',
        nameIt: 'Orso Mannaro',
        description: 'A werebear is a powerful humanoid with the ability to transform into a bear.',
        descriptionIt: "L'orso mannaro è un umanoide potente con la capacità di trasformarsi in un orso.",
        animalName: 'Bear',
        animalNameIt: 'Orso',
        speedBonuses: { land: 25 },
        unarmedStrikes: [
            {
                name: 'Jaws',
                nameIt: 'Mascella',
                damage: '1d8',
                damageType: 'piercing',
                traits: ['unarmed'],
            },
            {
                name: 'Claw',
                nameIt: 'Artiglio',
                damage: '1d6',
                damageType: 'slashing',
                traits: ['agile', 'unarmed'],
            },
        ],
        traits: [],
    },
    wereboar: {
        id: 'wereboar',
        name: 'Wereboar',
        nameIt: 'Cinghiale Mannaro',
        description: 'A wereboar is a sturdy humanoid with the ability to transform into a boar.',
        descriptionIt: 'Il cinghiale mannaro è un umanoide robusto con la capacità di trasformarsi in un cinghiale.',
        animalName: 'Boar',
        animalNameIt: 'Cinghiale',
        speedBonuses: { land: 30 },
        unarmedStrikes: [
            {
                name: 'Tusk',
                nameIt: 'Zanna',
                damage: '1d8',
                damageType: 'slashing',
                traits: ['sweep', 'unarmed'],
            },
        ],
        traits: [],
    },
    werecrocodile: {
        id: 'werecrocodile',
        name: 'Werecrocodile',
        nameIt: 'Coccodrillo Mannaro',
        description: 'A werecrocodile is a stealthy humanoid with the ability to transform into a crocodile.',
        descriptionIt: 'Il coccodrillo mannaro è un umanoide furtivo con la capacità di trasformarsi in un coccodrillo.',
        animalName: 'Crocodile',
        animalNameIt: 'Coccodrillo',
        speedBonuses: { land: 25, swim: 15 },
        unarmedStrikes: [
            {
                name: 'Jaws',
                nameIt: 'Mascella',
                damage: '1d8',
                damageType: 'piercing',
                traits: ['grapple', 'unarmed'],
            },
        ],
        traits: [],
    },
    weremoose: {
        id: 'weremoose',
        name: 'Weremoose',
        nameIt: 'Alce Mannaro',
        description: 'A weremoose is a majestic humanoid with the ability to transform into a moose.',
        descriptionIt: "L'alce mannaro è un umanoide maestoso con la capacità di trasformarsi in un alce.",
        animalName: 'Moose',
        animalNameIt: 'Alce',
        speedBonuses: { land: 25 },
        unarmedStrikes: [
            {
                name: 'Antler',
                nameIt: 'Palco',
                damage: '1d8',
                damageType: 'piercing',
                traits: ['shove', 'unarmed'],
            },
        ],
        traits: [],
    },
    wererat: {
        id: 'wererat',
        name: 'Wererat',
        nameIt: 'Ratto Mannaro',
        description: 'A wererat is a cunning humanoid with the ability to transform into a rat.',
        descriptionIt: 'Il ratto mannaro è un umanoide astuto con la capacità di trasformarsi in un ratto.',
        animalName: 'Rat',
        animalNameIt: 'Ratto',
        speedBonuses: { land: 25 },
        unarmedStrikes: [
            {
                name: 'Jaws',
                nameIt: 'Mascella',
                damage: '1d6',
                damageType: 'piercing',
                traits: ['finesse', 'unarmed'],
            },
            {
                name: 'Claw',
                nameIt: 'Artiglio',
                damage: '1d4',
                damageType: 'slashing',
                traits: ['agile', 'finesse', 'unarmed'],
            },
        ],
        traits: [],
        animalSize: 'small',
    },
    wereshark: {
        id: 'wereshark',
        name: 'Wereshark',
        nameIt: 'Squalo Mannaro',
        description: 'A wereshark is a fierce humanoid with the ability to transform into a shark.',
        descriptionIt: 'Lo squalo mannaro è un umanoide feroce con la capacità di trasformarsi in uno squalo.',
        animalName: 'Shark',
        animalNameIt: 'Squalo',
        speedBonuses: {
            hybrid: { land: 15, swim: 25 },
            animal: { swim: 35 },
        },
        unarmedStrikes: [
            {
                name: 'Jaws',
                nameIt: 'Mascella',
                damage: '1d8',
                damageType: 'piercing',
                traits: ['grapple', 'unarmed'],
            },
        ],
        traits: ['amphibious'], // Hybrid form
    },
    weretiger: {
        id: 'weretiger',
        name: 'Weretiger',
        nameIt: 'Tigre Mannara',
        description: 'A weretiger is a majestic humanoid with the ability to transform into a tiger.',
        descriptionIt: 'La tigre mannara è un umanoide maestoso con la capacità di trasformarsi in una tigre.',
        animalName: 'Tiger',
        animalNameIt: 'Tigre',
        speedBonuses: { land: 25 },
        unarmedStrikes: [
            {
                name: 'Jaws',
                nameIt: 'Mascella',
                damage: '1d8',
                damageType: 'piercing',
                traits: ['trip', 'unarmed'],
            },
            {
                name: 'Claw',
                nameIt: 'Artiglio',
                damage: '1d6',
                damageType: 'slashing',
                traits: ['agile', 'unarmed'],
            },
        ],
        traits: [],
    },
    werewolf: {
        id: 'werewolf',
        name: 'Werewolf',
        nameIt: 'Lupo Mannaro',
        description: 'A werewolf is a fearsome humanoid with the ability to transform into a wolf.',
        descriptionIt: 'Il lupo mannaro è un umanoide temibile con la capacità di trasformarsi in un lupo.',
        animalName: 'Wolf',
        animalNameIt: 'Lupo',
        speedBonuses: { land: 30 },
        unarmedStrikes: [
            {
                name: 'Jaws',
                nameIt: 'Mascella',
                damage: '1d8',
                damageType: 'piercing',
                traits: ['trip', 'unarmed'],
            },
        ],
        traits: [],
    },
};

// ============================================
// WERECREATURE ARCHETYPE STATE TYPE
// ============================================

export interface WerecreatureArchetypeState {
    // The selected werecreature type (from Werecreature Dedication)
    selectedType?: WerecreatureType;

    // Current form (humanoid, animal, hybrid)
    currentForm: ChangeShapeForm;

    // Whether currently forced into hybrid form (full moon)
    forcedTransformation: boolean;

    // Feat access tracking (key feats that affect mechanics)
    feats: {
        hasDedication: boolean;           // Werecreature Dedication (Level 2)
        hasBeastkinResilience: boolean;   // Beastkin Resilience (removes silver weakness)
        hasRapidHybridization: boolean;   // Rapid Hybridization (faster transformation)
        hasWingsOfTheMoon: boolean;       // Wings of the Moon (gain fly speed in hybrid)
        hasDireGrowth: boolean;           // Dire Growth (large size in animal/hybrid)
        hasFeralSenses: boolean;          // Feral Senses (imprecise/scent)
        hasUndyingBeast: boolean;         // Undying Beast (recover from dying when transformed)
    };

    // Silver weakness (half level, unless has Beastkin Resilience)
    silverWeakness: number;

    // Date of last update
    lastUpdated?: string;
}

// ============================================
// ARCHETYPE FEAT DETECTION FUNCTIONS
// ============================================

export function hasWerecreatureDedication(character: Character): boolean {
    return hasEffectiveFeat(character, 'werecreature-dedication');
}

export function hasBeastkinResilience(character: Character): boolean {
    return hasEffectiveFeat(character, 'beastkin-resilience');
}

export function hasAnimalFleetness(character: Character): boolean {
    return hasEffectiveFeat(character, 'animal-fleetness');
}

export function hasRapidHybridization(character: Character): boolean {
    return hasEffectiveFeat(character, 'rapid-hybridization');
}

export function hasWingsOfTheMoon(character: Character): boolean {
    return hasEffectiveFeat(character, 'wings-of-the-moon');
}

export function hasDireGrowth(character: Character): boolean {
    return hasEffectiveFeat(character, 'dire-growth');
}

export function hasFeralSenses(character: Character): boolean {
    return hasEffectiveFeat(character, 'feral-senses');
}

export function hasUndyingBeast(character: Character): boolean {
    return hasEffectiveFeat(character, 'undying-beast');
}

export function isWerecreatureArchetype(character: Character): boolean {
    return hasWerecreatureDedication(character);
}

// ============================================
// ARCHETYPE STATE MANAGEMENT
// ============================================

/**
 * Flags of the key feats, from the EFFECTIVE feats of the character (active and at or below the level): always computed on the fly,
 * never read from the saved state.
 */
function deriveFeatFlags(character: Character): WerecreatureArchetypeState['feats'] {
    return {
        hasDedication: hasWerecreatureDedication(character),
        hasBeastkinResilience: hasBeastkinResilience(character),
        hasRapidHybridization: hasRapidHybridization(character),
        hasWingsOfTheMoon: hasWingsOfTheMoon(character),
        hasDireGrowth: hasDireGrowth(character),
        hasFeralSenses: hasFeralSenses(character),
        hasUndyingBeast: hasUndyingBeast(character),
    };
}

/**
 * Silver weakness (Werecreature Dedication: "a weakness to silver equal to half your level"; Beastkin Resilience: "You no longer gain silver
 * weakness from Werecreature Dedication"): half the level while the Dedication is effective and Beastkin Resilience is not, otherwise none.
 */
function deriveSilverWeakness(character: Character): number {
    if (!hasWerecreatureDedication(character) || hasBeastkinResilience(character)) return 0;
    return Math.floor((character.level || 0) / 2);
}

/**
 * The type of werecreature, the one reader for the panel (rules and shape menu), the Strikes, the Speeds and the window: the pick of
 * the Dedication in its slot (`werecreatureDedication`), else the one older sheets saved on `werecreatureArchetype.selectedType`.
 */
export function getWerecreatureType(character: Character): WerecreatureType | undefined {
    const dedication = getFeatById('werecreature-dedication');
    const entry = dedication && getEffectiveFeats(character).find(f => featIdMatches(f.featId, dedication.id));
    const picked = entry && dedication ? getFeatChoiceValue(entry, dedication, 'werecreatureDedication') : undefined;
    if (picked && Object.prototype.hasOwnProperty.call(WERECREATURE_TYPES, picked)) return picked as WerecreatureType;
    return character.werecreatureArchetype?.selectedType || undefined;
}

/** The shape toggles only the Werecreature gives: «animal», and Dire Growth, which changes into it */
const WERECREATURE_ONLY_TOGGLES = ['change-shape:animal', 'dire-growth'];

/**
 * With the Dedication REMOVED from the sheet the saved type and shape go too, so taking it again starts with no type and in humanoid
 * shape (otherwise the reserve of `getWerecreatureType` and the import of `migrateFeatPlanChoices` bring the old type back, and
 * `currentForm` or the shape tick of the panel the old shape). «Removed» means no entry at all: a Dedication above the level or in
 * an inactive slot is still there and keeps everything (builder invariant). Once cleared, it does not touch the sheet again.
 */
export function dropRemovedWerecreatureChoices(character: Character): Character {
    const saved = character.werecreatureArchetype;
    const toggles = character.activeToggles ?? [];
    const shaped = !!saved && (!!saved.selectedType || (saved.currentForm ?? 'humanoid') !== 'humanoid');
    if (!shaped && !toggles.some(t => WERECREATURE_ONLY_TOGGLES.includes(t))) return character;
    // feats-grezzo: contano tutte le voci, anche inattive o sopra il livello: si pulisce solo se la Dedizione non c'è più
    const owned = character.feats ?? [];
    if (owned.some(f => featIdMatches(f.featId, 'werecreature-dedication'))) return character;
    // «hybrid» is also the shape of a Beastkin and of the Anadi feat Hybrid Shape: with one of them it stays on
    const hasOwnHybrid = getHeritageById(character.heritageId ?? '')?.name === 'Beastkin' || owned.some(f => featIdMatches(f.featId, 'hybrid-shape'));
    const gone = hasOwnHybrid ? WERECREATURE_ONLY_TOGGLES : [...WERECREATURE_ONLY_TOGGLES, 'change-shape:hybrid'];
    return {
        ...character,
        ...(saved ? { werecreatureArchetype: { ...saved, selectedType: undefined, currentForm: 'humanoid' as const, forcedTransformation: false } } : {}),
        ...(toggles.some(t => gone.includes(t)) ? { activeToggles: toggles.filter(t => !gone.includes(t)) } : {}),
    };
}

/** The two shapes the Dedication gives: each is the tick `change-shape:<shape>` of the situational panel */
const SHAPES = ['animal', 'hybrid'] as const;
type TakenShape = typeof SHAPES[number];
const shapeToggle = (shape: TakenShape) => `change-shape:${shape}`;
const isShape = (value: unknown): value is TakenShape => (SHAPES as readonly unknown[]).includes(value);

/** The flag of the old «feat options» menu, which saved the shape on the Dedication's own entry */
const MENU_FLAG = 'changeShape';
const isDedicationEntry = (entry: { featId: string }) => featIdMatches(entry.featId, 'werecreature-dedication');

/** The shape the old menu saved on the Dedication's entry: the rules read it BEFORE the panel tick (`choiceOptions` in activeRules.ts) */
function getOldMenuShape(character: Character): TakenShape | undefined {
    // feats-grezzo: la scelta salvata sta sulla voce, anche se oggi è inattiva o sopra il livello
    const picked = (character.feats ?? []).find(f => isDedicationEntry(f) && f.choiceMap?.[MENU_FLAG])?.choiceMap?.[MENU_FLAG];
    return isShape(picked) ? picked : undefined;
}

const getTickedShape = (character: Character) => SHAPES.find(shape => (character.activeToggles ?? []).includes(shapeToggle(shape)));

/** The shape the old window button saved, which gave the Strikes only */
function getOldWindowShape(character: Character): TakenShape | undefined {
    const form = character.werecreatureArchetype?.currentForm;
    return isShape(form) ? form : undefined;
}

/** The same character without the two older places (itself when they hold nothing) */
function withoutOlderSavedShape(character: Character): Character {
    const saved = character.werecreatureArchetype;
    const inWindow = !!saved && (saved.currentForm ?? 'humanoid') !== 'humanoid';
    // feats-grezzo: pulisce la voce nella lista completa
    const inMenu = (character.feats ?? []).some(f => isDedicationEntry(f) && f.choiceMap?.[MENU_FLAG] !== undefined);
    if (!inWindow && !inMenu) return character;
    return {
        ...character,
        ...(inWindow ? { werecreatureArchetype: { ...saved!, currentForm: 'humanoid' as const } } : {}),
        // feats-grezzo: riscrive la lista completa, le altre voci restano com'erano
        ...(inMenu ? { feats: (character.feats ?? []).map(f => {
            if (!isDedicationEntry(f) || f.choiceMap?.[MENU_FLAG] === undefined) return f;
            const { [MENU_FLAG]: _shape, ...choiceMap } = f.choiceMap;
            return { ...f, choiceMap };
        }) } : {}),
    };
}

/**
 * The shape the character is in, the ONE reader (window, Strikes, panel). The saved state is the panel tick in `activeToggles`, which
 * the rules (Speeds, Dire Growth...) already read; the older places count only until `migrateWerecreatureShape` moves them there.
 * Order, as the sheets of before showed it: the old menu, the tick, the old window button.
 */
export function getCurrentForm(character: Character): ChangeShapeForm {
    return getOldMenuShape(character) ?? getTickedShape(character) ?? getOldWindowShape(character) ?? 'humanoid';
}

/**
 * Sheets saved with the shape in the old menu or in the window (`currentForm`): it becomes the panel tick. When they disagree the menu
 * wins (the rules read it first, and it hid the tick), then the tick, then the window. Run at every recalculation; it does nothing the second time.
 */
export function migrateWerecreatureShape(character: Character): Character {
    return migrateBeastkinShape(migrateOlderSavedShape(character));
}

/**
 * The Beastkin's own hybrid form (its natural shape) has its own tick: «These forms are otherwise separate» (Werecreature Dedication, Special). Not the
 * `change-shape:hybrid` of the Werecreature and of the Anadi feat Hybrid Shape.
 */
// (the panel sorts its rows by atom: this one comes after the Werecreature's `change-shape:hybrid`)
export const BEASTKIN_HYBRID_TOGGLE = 'change-shape:natural-hybrid';

/**
 * A Beastkin sheet saved with the shared tick and with nothing else that gives a hybrid shape (no Dedication entry, even above the level, and no
 * Hybrid Shape) meant its own form: the tick becomes the Beastkin one.
 */
function migrateBeastkinShape(character: Character): Character {
    const toggles = character.activeToggles ?? [];
    if (!toggles.includes(shapeToggle('hybrid')) || getHeritageById(character.heritageId ?? '')?.name !== 'Beastkin') return character;
    // feats-grezzo: contano tutte le voci, anche inattive o sopra il livello (la forma scelta torna con il livello)
    if ((character.feats ?? []).some(f => isDedicationEntry(f) || featIdMatches(f.featId, 'hybrid-shape'))) return character;
    return { ...character, activeToggles: [...toggles.filter(t => t !== shapeToggle('hybrid') && t !== BEASTKIN_HYBRID_TOGGLE), BEASTKIN_HYBRID_TOGGLE] };
}

function migrateOlderSavedShape(character: Character): Character {
    const cleared = withoutOlderSavedShape(character);
    if (cleared === character) return character;
    const shape = getOldMenuShape(character) ?? (getTickedShape(character) ? undefined : getOldWindowShape(character));
    if (!shape) return cleared;
    return { ...cleared, activeToggles: [...(cleared.activeToggles ?? []).filter(t => !t.startsWith('change-shape:')), shapeToggle(shape)] };
}

/**
 * The Werecreature archetype state. From the saved `character.werecreatureArchetype` only what is a CHOICE is kept (forced
 * transformation, last update, and the type when the Dedication has no pick: `getWerecreatureType`); the shape comes from
 * `getCurrentForm`; the feat flags and the silver weakness are ALWAYS derived from the effective feats and the level, so a sheet saved
 * with frozen flags (older versions, feats saved by `_id`, a feat taken after choosing the type, a level change) is correct on its own.
 * Pure: it never changes the character and returns a new object.
 */
export function getWerecreatureArchetype(character: Character): WerecreatureArchetypeState {
    const saved = character.werecreatureArchetype;
    return {
        selectedType: getWerecreatureType(character),
        currentForm: getCurrentForm(character),
        forcedTransformation: saved?.forcedTransformation ?? false,
        feats: deriveFeatFlags(character),
        silverWeakness: deriveSilverWeakness(character),
        lastUpdated: saved?.lastUpdated,
    };
}

// ============================================
// CHANGE SHAPE FUNCTIONS
// ============================================

export function canChangeShape(character: Character): boolean {
    return hasWerecreatureDedication(character);
}

/** The window's writer: the same ticks as the panel, through the panel's own writer (one shape at a time; Dire Growth follows the animal shape) */
export function changeShape(
    character: Character,
    form: ChangeShapeForm
): Character {
    let next = withoutOlderSavedShape(character);
    for (const other of SHAPES) {
        if (other !== form && (next.activeToggles ?? []).includes(shapeToggle(other))) next = setSituationToggle(next, shapeToggle(other), false);
    }
    // the humanoid shape also ends the Beastkin's own hybrid form (taking another shape does it through the writer: one shape at a time)
    if (form === 'humanoid') return (next.activeToggles ?? []).includes(BEASTKIN_HYBRID_TOGGLE) ? setSituationToggle(next, BEASTKIN_HYBRID_TOGGLE, false) : next;
    return setSituationToggle(next, shapeToggle(form), true);
}

/** What is written back on `werecreatureArchetype`: the derived values (the type requires them, they are never read back), never the derived shape */
export function savedWerecreatureState(character: Character): WerecreatureArchetypeState {
    return { ...getWerecreatureArchetype(character), currentForm: character.werecreatureArchetype?.currentForm ?? 'humanoid' };
}

export function isInAnimalOrHybridForm(character: Character): boolean {
    const form = getCurrentForm(character);
    return form === 'animal' || form === 'hybrid';
}

// ============================================
// TYPE SELECTION FUNCTIONS
// ============================================

export function getArchetypeType(character: Character): WerecreatureTypeData | null {
    const state = getWerecreatureArchetype(character);
    if (!state.selectedType) return null;
    return WERECREATURE_TYPES[state.selectedType];
}

export function setArchetypeType(
    character: Character,
    type: WerecreatureType
): Character {
    return {
        ...character,
        werecreatureArchetype: { ...savedWerecreatureState(character), selectedType: type, lastUpdated: new Date().toISOString() },
    };
}

// ============================================
// SPEED BONUSES
// ============================================

// Type guard to check if speedBonuses has form-specific speeds (wereshark)
function hasFormSpecificSpeeds(
    speedBonuses: WerecreatureTypeData['speedBonuses']
): speedBonuses is { hybrid: { land?: number; swim?: number; fly?: number; }; animal: { land?: number; swim?: number; fly?: number; }; } {
    return 'hybrid' in speedBonuses && 'animal' in speedBonuses;
}

/**
 * Animal Fleetness (Werecreature, 4th level): «While you're in animal shape, the Speeds granted by that shape increases by 10 feet». The sheet's
 * Speeds get it from the feat's own rules; here it is added to the Speeds the window writes for the shape.
 */
export function getSpeedBonuses(character: Character): {
    land?: number;
    swim?: number;
    fly?: number;
} {
    const speeds = getShapeSpeeds(character);
    if (getCurrentForm(character) !== 'animal' || !hasAnimalFleetness(character)) return speeds;
    return Object.fromEntries(Object.entries(speeds).map(([move, value]) => [move, value + 10]));
}

/** The Speeds of the type in the current shape, without feats */
function getShapeSpeeds(character: Character): {
    land?: number;
    swim?: number;
    fly?: number;
} {
    const type = getArchetypeType(character);
    const form = getCurrentForm(character);

    if (!type || form === 'humanoid') {
        return {};
    }

    // Special handling for wereshark which has different speeds per form
    if (type.id === 'wereshark' && hasFormSpecificSpeeds(type.speedBonuses)) {
        if (form === 'hybrid') {
            return type.speedBonuses.hybrid;
        }
        if (form === 'animal') {
            return type.speedBonuses.animal;
        }
    }

    // For non-wereshark types, speedBonuses is a simple object
    if (!hasFormSpecificSpeeds(type.speedBonuses)) {
        return type.speedBonuses;
    }

    return {};
}

// ============================================
// UNARMED STRIKES
// ============================================

export function getUnarmedStrikes(character: Character): Array<{
    name: string;
    nameIt: string;
    damage: string;
    damageType: string;
    traits: string[];
}> {
    // The Dedication gives the attacks: a saved type and form with the feat gone or above the level give none
    if (!hasWerecreatureDedication(character)) return [];
    const type = getArchetypeType(character);
    if (!type || !isInAnimalOrHybridForm(character)) {
        return [];
    }
    return type.unarmedStrikes;
}

// ============================================
// SILVER WEAKNESS
// ============================================

export function getSilverWeakness(character: Character): number {
    const state = getWerecreatureArchetype(character);
    return state.silverWeakness;
}

// ============================================
// DISPLAY FUNCTIONS
// ============================================

export function getArchetypeSummary(character: Character): {
    hasDedication: boolean;
    type?: WerecreatureTypeData;
    currentForm: ChangeShapeForm;
    forcedTransformation: boolean;
    feats: string[];
    silverWeakness: number;
    speedBonuses: { land?: number; swim?: number; fly?: number };
    unarmedStrikes: Array<{
        name: string;
        nameIt: string;
        damage: string;
        damageType: string;
    }>;
} {
    const type = getArchetypeType(character);
    const state = getWerecreatureArchetype(character);

    const featList: string[] = [];
    if (state.feats.hasDedication) featList.push('Werecreature Dedication');
    if (state.feats.hasBeastkinResilience) featList.push('Beastkin Resilience');
    if (state.feats.hasRapidHybridization) featList.push('Rapid Hybridization');
    if (state.feats.hasWingsOfTheMoon) featList.push('Wings of the Moon');
    if (state.feats.hasDireGrowth) featList.push('Dire Growth');
    if (state.feats.hasFeralSenses) featList.push('Feral Senses');
    if (state.feats.hasUndyingBeast) featList.push('Undying Beast');

    return {
        hasDedication: hasWerecreatureDedication(character),
        type: type || undefined,
        currentForm: state.currentForm,
        forcedTransformation: state.forcedTransformation,
        feats: featList,
        silverWeakness: state.silverWeakness,
        speedBonuses: getSpeedBonuses(character),
        unarmedStrikes: getUnarmedStrikes(character).map(strike => ({
            name: strike.name,
            nameIt: strike.nameIt,
            damage: strike.damage,
            damageType: strike.damageType,
        })),
    };
}

export function getAllWerecreatureTypes(): WerecreatureTypeData[] {
    return Object.values(WERECREATURE_TYPES);
}
