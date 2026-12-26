/**
 * Pets & Companions Data
 * Definitions for Familiars, Animal Companions, and Eidolons
 */

import { PetAbility, PetAttack, Speed, Pet, FamiliarData, AnimalCompanionData, CompanionSpecialization, EidolonData, EidolonAttribute, Proficiency } from '../types/character';
import { generateId } from '../utils/uuid';
import { formatDistance } from '../utils/formatDistance';
import { getProficiencyBonusForRank } from '../utils/proficiencyBonus';
import { getProgressionValue } from './classAbilityProgressions';
import { skills as skillDefinitions } from './skills';
import { getLoreNameIt } from './translations';
import { eidolonTemplates, type EidolonTemplate, type EidolonKeyAttribute } from './eidolonTemplates';
import { getFamiliarCatalog } from './familiarCatalog';
import { splitFamiliarSelection } from '../utils/familiarMigration';
import { getCustomAnimalCompanionTemplates, getCustomEidolonTemplates, getCustomFamiliarById, getCustomFamiliarKit } from '../utils/customPets';

// ============ Animal Companion Types ============

export type AnimalCompanionStage = AnimalCompanionData['stage'];
export type PetSize = 'tiny' | 'small' | 'medium' | 'large' | 'huge';

/** Attribute modifiers of a companion or eidolon */
export interface PetAttributes {
    str: number;
    dex: number;
    con: number;
    int: number;
    wis: number;
    cha: number;
}

/** Skills an animal companion can be trained in by its type, stage and specializations */
export type CompanionSkill = 'acrobatics' | 'athletics' | 'diplomacy' | 'intimidation' | 'stealth' | 'survival' | 'performance' | 'religion' | 'warfare-lore';

/** Unarmed attack of a template: dice count and bonuses come from level, stage and attributes */
export interface PetAttackTemplate {
    name: string;
    nameIt: string;
    die: 'd4' | 'd6' | 'd8' | 'd10' | 'd12';
    damageType: string;
    traits: string[];
    /** Extra damage dice of a type (scorpion stinger poison): more dice once the companion is specialized */
    extraDamage?: { dice: number; specializedDice: number; die: 'd4' | 'd6' | 'd8'; damageType: string };
}

export interface AnimalCompanionTemplate {
    id: string;
    name: string;
    nameIt: string;
    size: PetSize;  // Young size (the default when the type offers a choice)
    sizeOptions?: PetSize[];  // Young sizes the player can pick from (Player Core: horse Medium or Large)
    speed: Speed;
    startingHP: number;  // Ancestry Hit Points of the companion type (Player Core)
    attributes: PetAttributes;  // Young stat block (Intelligence is -4 for every type)
    skill: CompanionSkill;      // Skill of the type (trained; expert once mature)
    /** Only offered to characters with one of these feats (slug and Foundry _id), e.g. Unicorn Rider Dedication */
    requiresFeat?: { slug: string; id: string };
    uncommon?: boolean;  // Needs access (arboreal sapling: leaf order; riding drake; Burning Tundra megafauna)
    cardTraits?: string[];  // Creature traits the card shows (the unicorn of its stat block)
    custom?: boolean;  // Custom Pack companion (utils/customPets.ts)
    minLevel?: number;  // Custom "other companion": minimum character level
    /** Custom "other companion": fixed proficiency ranks, no young/mature/nimble progression */
    fixedRanks?: { fortitude: Proficiency; reflex: Proficiency; will: Proficiency; perception: Proficiency; unarmored: Proficiency; unarmed: Proficiency };
    attacks: PetAttackTemplate[];
    /**
     * A ranged Strike the type's advanced maneuver makes (arboreal sapling, Throw Rock): on the companion's attacks once it knows
     * the maneuver. Not an unarmed attack: its own dice (`dice`, `specializedDice`), Dexterity to hit, Strength to damage (thrown),
     * no stage damage bonus (that one is for unarmed attacks); magical like every attack of a nimble or savage companion.
     */
    maneuverAttack?: { name: string; nameIt: string; die: 'd4' | 'd6' | 'd8'; dice: number; specializedDice: number; damageType: string; rangeIncrement: number };
    // Senses, special entry, support benefit and advanced maneuver (kind tells them apart)
    specialAbilities: PetAbility[];
}

/** Player Core: the type's advanced maneuver comes with the nimble, savage or indomitable advancement, never to an Animal Trainer's animal */
function knowsTypeManeuver(stage: AnimalCompanionStage, trainedAnimal = false): boolean {
    return !trainedAnimal && (stage === 'nimble' || stage === 'savage' || stage === 'indomitable');
}

const SENSE_DESCRIPTIONS = {
    lowLight: { en: 'Treats dim light as bright light.', it: 'Considera la luce fioca come luce intensa.' },
} as const;

function lowLightVision(typeId: string): PetAbility {
    return {
        id: `ac-${typeId}-low-light`,
        kind: 'sense',
        name: 'Low-Light Vision',
        nameIt: 'Visione crepuscolare',
        description: SENSE_DESCRIPTIONS.lowLight.en,
        descriptionIt: SENSE_DESCRIPTIONS.lowLight.it,
        type: 'passive'
    };
}

function scentSense(typeId: string, range = 30): PetAbility {
    return {
        id: `ac-${typeId}-scent`,
        kind: 'sense',
        name: `Scent (imprecise, ${range} ft)`,
        nameIt: `Fiuto (impreciso, ${formatDistance(range, 'it')})`,
        description: `Imprecise sense of smell within ${range} ft.`,
        descriptionIt: `Fiuto impreciso entro ${formatDistance(range, 'it')}.`,
        type: 'passive'
    };
}

// The legacy megafauna types have no name for their support benefit: pass '' for the plain label
function supportBenefit(typeId: string, name: string, nameIt: string, description: string, descriptionIt: string): PetAbility {
    return {
        id: `ac-${typeId}-support`,
        kind: 'support',
        name: name ? `Support Benefit: ${name}` : 'Support Benefit',
        nameIt: nameIt ? `Beneficio di Supporto: ${nameIt}` : 'Beneficio di Supporto',
        description,
        descriptionIt,
        type: 'action',
        actionCost: 1
    };
}

function advancedManeuver(
    typeId: string, slug: string, name: string, nameIt: string,
    cost: 1 | 2 | 'reaction', description: string, descriptionIt: string
): PetAbility {
    return {
        id: `ac-${typeId}-${slug}`,
        kind: 'advanced-maneuver',
        name: `Advanced Maneuver: ${name}`,
        nameIt: `Manovra Avanzata: ${nameIt}`,
        description,
        descriptionIt,
        type: cost === 'reaction' ? 'reaction' : 'action',
        ...(cost === 'reaction' ? {} : { actionCost: cost })
    };
}

function mountSpecial(typeId: string): PetAbility {
    return {
        id: `ac-${typeId}-mount`,
        kind: 'special',
        name: 'Special: Mount',
        nameIt: 'Speciale: Cavalcatura',
        description: 'Especially suited to carrying a rider: it ignores the usual restrictions on riding a companion (it can use its other Speeds and still Support you).',
        descriptionIt: 'È particolarmente adatto a portare un cavaliere: ignora le consuete restrizioni sul cavalcare un compagno (può usare le altre Velocità e comunque Supportarti).',
        type: 'passive'
    };
}

// Young stat blocks from Player Core (pp. 206-211)
export const animalCompanionTemplates: AnimalCompanionTemplate[] = [
    {
        id: 'wolf',
        name: 'Wolf',
        nameIt: 'Lupo',
        size: 'small',
        speed: { land: 40 },
        startingHP: 6,
        attributes: { str: 2, dex: 3, con: 2, int: -4, wis: 1, cha: 0 },
        skill: 'survival',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: ['finesse'] },
        ],
        specialAbilities: [
            {
                id: 'ac-wolf-low-light',
                kind: 'sense',
                name: 'Low-Light Vision',
                nameIt: 'Visione crepuscolare',
                description: 'Treats dim light as bright light.',
                descriptionIt: 'Considera la luce fioca come luce intensa.',
                type: 'passive'
            },
            {
                id: 'ac-wolf-scent',
                kind: 'sense',
                name: 'Scent (imprecise, 30 ft)',
                nameIt: 'Fiuto (impreciso, 9 m)',
                description: 'Imprecise sense of smell within 30 ft.',
                descriptionIt: 'Fiuto impreciso entro 9 m.',
                type: 'passive'
            },
            {
                id: 'ac-wolf-support',
                kind: 'support',
                name: 'Support Benefit: Tearing Tendons',
                nameIt: 'Beneficio di Supporto: Tendini Lacerati',
                description: 'Until the start of your next turn, your Strikes that damage a creature the wolf threatens give the target a -5 ft status penalty to its Speeds for 1 minute (-10 ft on a critical hit).',
                descriptionIt: 'Fino all\'inizio del tuo prossimo turno, i tuoi Colpi che danneggiano una creatura minacciata dal lupo le infliggono una penalità di status di -1,5 m alle Velocità per 1 minuto (-3 m con un colpo critico).',
                type: 'action',
                actionCost: 1
            },
            {
                id: 'ac-wolf-takedown',
                kind: 'advanced-maneuver',
                name: 'Advanced Maneuver: Takedown',
                nameIt: 'Manovra Avanzata: Atterramento',
                description: 'Requires that the wolf\'s last action was a successful jaws Strike. The wolf automatically knocks the target of that Strike prone.',
                descriptionIt: 'Richiede che l\'ultima azione del lupo sia stata un Colpo di fauci riuscito. Il lupo getta automaticamente Prono il bersaglio di quel Colpo.',
                type: 'action',
                actionCost: 1
            }
        ]
    },
    {
        id: 'bear',
        name: 'Bear',
        nameIt: 'Orso',
        size: 'small',
        speed: { land: 35 },
        startingHP: 8,
        attributes: { str: 3, dex: 2, con: 2, int: -4, wis: 1, cha: 0 },
        skill: 'intimidation',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Claw', nameIt: 'Artiglio', die: 'd6', damageType: 'slashing', traits: ['agile'] },
        ],
        specialAbilities: [
            {
                id: 'ac-bear-low-light',
                kind: 'sense',
                name: 'Low-Light Vision',
                nameIt: 'Visione crepuscolare',
                description: 'Treats dim light as bright light.',
                descriptionIt: 'Considera la luce fioca come luce intensa.',
                type: 'passive'
            },
            {
                id: 'ac-bear-scent',
                kind: 'sense',
                name: 'Scent (imprecise, 30 ft)',
                nameIt: 'Fiuto (impreciso, 9 m)',
                description: 'Imprecise sense of smell within 30 ft.',
                descriptionIt: 'Fiuto impreciso entro 9 m.',
                type: 'passive'
            },
            {
                id: 'ac-bear-support',
                kind: 'support',
                name: 'Support Benefit: Mauling',
                nameIt: 'Beneficio di Supporto: Squarcio',
                description: 'Until the start of your next turn, each time you hit a creature in the bear\'s reach with a Strike, it takes 1d8 slashing damage from the bear (2d8 if the bear is nimble or savage).',
                descriptionIt: 'Fino all\'inizio del tuo prossimo turno, ogni volta che colpisci con un Colpo una creatura nella portata dell\'orso, questa subisce 1d8 danni taglienti dall\'orso (2d8 se l\'orso è agile o selvaggio).',
                type: 'action',
                actionCost: 1
            },
            {
                id: 'ac-bear-hug',
                kind: 'advanced-maneuver',
                name: 'Advanced Maneuver: Bear Hug',
                nameIt: 'Manovra Avanzata: Abbraccio dell\'Orso',
                description: 'Requires that the bear\'s last action was a successful claw Strike. The bear makes another claw Strike against the same target; if it hits, the target is also grabbed, as if the bear had successfully Grappled it.',
                descriptionIt: 'Richiede che l\'ultima azione dell\'orso sia stata un Colpo di artiglio riuscito. L\'orso effettua un altro Colpo di artiglio contro lo stesso bersaglio; se colpisce, il bersaglio è anche Afferrato, come se l\'orso lo avesse Afferrato con successo.',
                type: 'action',
                actionCost: 1
            }
        ]
    },
    {
        id: 'bird',
        name: 'Bird',
        nameIt: 'Uccello',
        size: 'small',
        speed: { land: 10, fly: 60 },
        startingHP: 4,
        attributes: { str: 2, dex: 3, con: 1, int: -4, wis: 2, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd6', damageType: 'piercing', traits: ['finesse'] },
            { name: 'Talon', nameIt: 'Artiglio', die: 'd4', damageType: 'slashing', traits: ['agile', 'finesse'] },
        ],
        specialAbilities: [
            {
                id: 'ac-bird-low-light',
                kind: 'sense',
                name: 'Low-Light Vision',
                nameIt: 'Visione crepuscolare',
                description: 'Treats dim light as bright light.',
                descriptionIt: 'Considera la luce fioca come luce intensa.',
                type: 'passive'
            },
            {
                id: 'ac-bird-support',
                kind: 'support',
                name: 'Support Benefit: Pecking',
                nameIt: 'Beneficio di Supporto: Beccate',
                description: 'Until the start of your next turn, your Strikes that damage a creature the bird threatens also deal 1d4 persistent bleed damage, and the target is dazzled until it removes the bleed (2d4 bleed if the bird is nimble or savage).',
                descriptionIt: 'Fino all\'inizio del tuo prossimo turno, i tuoi Colpi che danneggiano una creatura minacciata dall\'uccello infliggono anche 1d4 danni persistenti da sanguinamento e il bersaglio è Abbagliato finché non elimina il sanguinamento (2d4 se l\'uccello è agile o selvaggio).',
                type: 'action',
                actionCost: 1
            },
            {
                id: 'ac-bird-flyby',
                kind: 'advanced-maneuver',
                name: 'Advanced Maneuver: Flyby Attack',
                nameIt: 'Manovra Avanzata: Attacco in Volo',
                description: 'The bird Flies and makes a talon Strike at any point along the way.',
                descriptionIt: 'L\'uccello Vola ed effettua un Colpo di artiglio in qualsiasi punto del percorso.',
                type: 'action',
                actionCost: 2
            }
        ]
    },
    {
        id: 'cat',
        name: 'Cat',
        nameIt: 'Gatto',
        size: 'small',
        speed: { land: 35 },
        startingHP: 4,
        attributes: { str: 2, dex: 3, con: 1, int: -4, wis: 2, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd6', damageType: 'piercing', traits: ['finesse'] },
            { name: 'Claw', nameIt: 'Artiglio', die: 'd4', damageType: 'slashing', traits: ['agile', 'finesse'] },
        ],
        specialAbilities: [
            {
                id: 'ac-cat-low-light',
                kind: 'sense',
                name: 'Low-Light Vision',
                nameIt: 'Visione crepuscolare',
                description: 'Treats dim light as bright light.',
                descriptionIt: 'Considera la luce fioca come luce intensa.',
                type: 'passive'
            },
            {
                id: 'ac-cat-scent',
                kind: 'sense',
                name: 'Scent (imprecise, 30 ft)',
                nameIt: 'Fiuto (impreciso, 9 m)',
                description: 'Imprecise sense of smell within 30 ft.',
                descriptionIt: 'Fiuto impreciso entro 9 m.',
                type: 'passive'
            },
            {
                id: 'ac-cat-precision',
                kind: 'special',
                name: 'Special: Ambush Predator',
                nameIt: 'Speciale: Predatore da Imboscata',
                description: 'The cat deals 1d4 extra precision damage against off-guard targets.',
                descriptionIt: 'Il gatto infligge 1d4 danni di precisione extra ai bersagli Impreparati.',
                type: 'passive'
            },
            {
                id: 'ac-cat-support',
                kind: 'support',
                name: 'Support Benefit: Off-Balance',
                nameIt: 'Beneficio di Supporto: Squilibrio',
                description: 'Until the start of your next turn, your Strikes that deal damage to a creature within the cat\'s reach make the target off-guard until the end of your next turn.',
                descriptionIt: 'Fino all\'inizio del tuo prossimo turno, i tuoi Colpi che infliggono danni a una creatura nella portata del gatto la rendono Impreparata fino alla fine del tuo prossimo turno.',
                type: 'action',
                actionCost: 1
            },
            {
                id: 'ac-cat-pounce',
                kind: 'advanced-maneuver',
                name: 'Advanced Maneuver: Cat Pounce',
                nameIt: 'Manovra Avanzata: Balzo del Gatto',
                description: 'Flourish. The cat Strides and then Strikes. If it was undetected at the start of the Cat Pounce, it remains undetected until after the attack.',
                descriptionIt: 'Ostentazione. Il gatto Avanza e poi Colpisce. Se era Non Individuato all\'inizio del Balzo del Gatto, resta Non Individuato fino a dopo l\'attacco.',
                type: 'action',
                actionCost: 1
            }
        ]
    },
    {
        id: 'horse',
        name: 'Horse',
        nameIt: 'Cavallo',
        size: 'medium',  // Medium or Large: the player picks, Medium is the default
        sizeOptions: ['medium', 'large'],
        speed: { land: 40 },
        startingHP: 8,
        attributes: { str: 3, dex: 2, con: 2, int: -4, wis: 1, cha: 0 },
        skill: 'survival',
        attacks: [
            { name: 'Hoof', nameIt: 'Zoccolo', die: 'd6', damageType: 'bludgeoning', traits: ['agile'] },
        ],
        specialAbilities: [
            {
                id: 'ac-horse-low-light',
                kind: 'sense',
                name: 'Low-Light Vision',
                nameIt: 'Visione crepuscolare',
                description: 'Treats dim light as bright light.',
                descriptionIt: 'Considera la luce fioca come luce intensa.',
                type: 'passive'
            },
            {
                id: 'ac-horse-scent',
                kind: 'sense',
                name: 'Scent (imprecise, 30 ft)',
                nameIt: 'Fiuto (impreciso, 9 m)',
                description: 'Imprecise sense of smell within 30 ft.',
                descriptionIt: 'Fiuto impreciso entro 9 m.',
                type: 'passive'
            },
            {
                id: 'ac-horse-mount',
                kind: 'special',
                name: 'Special: Mount',
                nameIt: 'Speciale: Cavalcatura',
                description: 'Especially suited to carrying a rider: it ignores the usual restrictions on riding a companion (it can use its other Speeds and still Support you).',
                descriptionIt: 'È particolarmente adatto a portare un cavaliere: ignora le consuete restrizioni sul cavalcare un compagno (può usare le altre Velocità e comunque Supportarti).',
                type: 'passive'
            },
            {
                id: 'ac-horse-support',
                kind: 'support',
                name: 'Support Benefit: Charge',
                nameIt: 'Beneficio di Supporto: Carica',
                description: 'Until the start of your next turn, if you are mounted on the horse and moved 10 ft or more before a melee Strike, add a circumstance bonus to that Strike\'s damage equal to twice the number of weapon damage dice (a weapon with the jousting trait gets +2 per die on the trait\'s bonus instead).',
                descriptionIt: 'Fino all\'inizio del tuo prossimo turno, se sei in sella al cavallo e ti sei mosso di 3 m o più prima di un Colpo in mischia, aggiungi ai danni di quel Colpo un bonus di circostanza pari al doppio dei dadi di danno dell\'arma (un\'arma con il tratto giostra ottiene invece +2 per dado sul bonus del tratto).',
                type: 'action',
                actionCost: 1
            },
            {
                id: 'ac-horse-gallop',
                kind: 'advanced-maneuver',
                name: 'Advanced Maneuver: Gallop',
                nameIt: 'Manovra Avanzata: Galoppo',
                description: 'Move. The horse Strides twice with a +10 ft circumstance bonus to Speed.',
                descriptionIt: 'Movimento. Il cavallo Avanza due volte con un bonus di circostanza di +3 m alla Velocità.',
                type: 'action',
                actionCost: 2
            }
        ]
    },
    {
        id: 'snake',
        name: 'Snake',
        nameIt: 'Serpente',
        size: 'small',
        speed: { land: 20, climb: 20, swim: 20 },
        startingHP: 6,
        attributes: { str: 3, dex: 3, con: 1, int: -4, wis: 1, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: ['finesse'] },
        ],
        specialAbilities: [
            {
                id: 'ac-snake-low-light',
                kind: 'sense',
                name: 'Low-Light Vision',
                nameIt: 'Visione crepuscolare',
                description: 'Treats dim light as bright light.',
                descriptionIt: 'Considera la luce fioca come luce intensa.',
                type: 'passive'
            },
            {
                id: 'ac-snake-scent',
                kind: 'sense',
                name: 'Scent (imprecise, 30 ft)',
                nameIt: 'Fiuto (impreciso, 9 m)',
                description: 'Imprecise sense of smell within 30 ft.',
                descriptionIt: 'Fiuto impreciso entro 9 m.',
                type: 'passive'
            },
            {
                id: 'ac-snake-support',
                kind: 'support',
                name: 'Support Benefit: Coils',
                nameIt: 'Beneficio di Supporto: Spire',
                description: 'Until the start of your next turn, creatures the snake threatens can\'t use reactions triggered by your actions, unless their level is higher than yours.',
                descriptionIt: 'Fino all\'inizio del tuo prossimo turno, le creature minacciate dal serpente non possono usare reazioni innescate dalle tue azioni, a meno che il loro livello sia superiore al tuo.',
                type: 'action',
                actionCost: 1
            },
            {
                id: 'ac-snake-constrict',
                kind: 'advanced-maneuver',
                name: 'Advanced Maneuver: Constrict',
                nameIt: 'Manovra Avanzata: Costrizione',
                description: 'Requires that the snake has a smaller creature grabbed. The snake deals 12 bludgeoning damage to it (20 if specialized); the creature attempts a basic Fortitude save against your class DC.',
                descriptionIt: 'Richiede che il serpente tenga Afferrata una creatura più piccola. Il serpente le infligge 12 danni contundenti (20 se specializzato); la creatura effettua un tiro salvezza base su Tempra contro la tua CD di classe.',
                type: 'action',
                actionCost: 1
            }
        ]
    },
    {
        id: 'ape',
        name: 'Ape',
        nameIt: 'Scimmia',
        size: 'small',
        speed: { land: 25, climb: 25 },
        startingHP: 8,
        attributes: { str: 3, dex: 1, con: 2, int: -4, wis: 2, cha: 0 },
        skill: 'intimidation',
        attacks: [
            { name: 'Fist', nameIt: 'Pugno', die: 'd8', damageType: 'bludgeoning', traits: [] },
        ],
        specialAbilities: [
            lowLightVision('ape'),
            supportBenefit('ape', 'Menacing Growls', 'Ringhi Minacciosi',
                'Until the start of your next turn, if you hit and deal damage to a creature in the ape\'s reach, the creature becomes frightened 1.',
                'Fino all\'inizio del tuo prossimo turno, se colpisci e infliggi danni a una creatura nella portata della scimmia, questa diventa Spaventata 1.'),
            advancedManeuver('ape', 'frightening-display', 'Frightening Display', 'Dimostrazione Spaventosa', 1,
                'The ape makes a loud, frightening display. It attempts to Demoralize the target creature; the display has the visual trait and needs no shared language. While the target is frightened by it, it is off-guard to the ape.',
                'La scimmia fa una dimostrazione rumorosa e spaventosa. Tenta di Demoralizzare la creatura bersaglio; la dimostrazione ha il tratto visivo e non richiede un linguaggio comune. Finché è Spaventato da questa capacità, il bersaglio è Impreparato contro la scimmia.'),
        ]
    },
    {
        id: 'arboreal-sapling',
        name: 'Arboreal Sapling',
        nameIt: 'Virgulto Arboreo',
        uncommon: true,
        cardTraits: ['plant'],  // Player Core: the plant trait instead of animal
        size: 'small',
        speed: { land: 25 },
        startingHP: 8,
        attributes: { str: 3, dex: 1, con: 2, int: -4, wis: 2, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Branch', nameIt: 'Ramo', die: 'd8', damageType: 'bludgeoning', traits: [] },
        ],
        // Throw Rock: the maneuver comes at nimble or savage, so the dice are already the mature ones (2d6; 3d6 specialized)
        // «Roccia»: the creatures' Rock Strike and the «Lancio di Roccia» maneuver on the same card
        maneuverAttack: { name: 'Rock', nameIt: 'Roccia', die: 'd6', dice: 2, specializedDice: 3, damageType: 'bludgeoning', rangeIncrement: 30 },
        specialAbilities: [
            lowLightVision('arboreal-sapling'),
            supportBenefit('arboreal-sapling', 'Grasping Roots', 'Radici Avvinghianti',
                'Until the start of your next turn, if you hit and deal damage to a creature in the sapling\'s reach, the first square the creature moves into after taking that damage is difficult terrain.',
                'Fino all\'inizio del tuo prossimo turno, se colpisci e infliggi danni a una creatura nella portata del virgulto, la prima casella in cui la creatura si muove dopo aver subito quei danni è terreno difficile.'),
            advancedManeuver('arboreal-sapling', 'throw-rock', 'Throw Rock', 'Lancio di Roccia', 'reaction',
                'The sapling Interacts to pick up a rock within reach or retrieve a stowed one, then throws it with a ranged Strike dealing a base of 1d6 bludgeoning damage, with a 30-foot range increment. The damage is 2d6 for a mature sapling and 3d6 for a specialized one.',
                'Il virgulto Interagisce per raccogliere un sasso a portata o recuperarne uno riposto, poi lo scaglia con un Colpo a distanza che infligge base 1d6 danni contundenti, con incremento di gittata di 9 m. I danni sono 2d6 per un virgulto adulto e 3d6 per uno specializzato.'),
        ]
    },
    {
        id: 'badger',
        name: 'Badger',
        nameIt: 'Tasso',
        size: 'small',
        speed: { land: 25, burrow: 10, climb: 10 },
        startingHP: 8,
        attributes: { str: 2, dex: 2, con: 2, int: -4, wis: 2, cha: 0 },
        skill: 'survival',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Claw', nameIt: 'Artiglio', die: 'd6', damageType: 'slashing', traits: ['agile'] },
        ],
        specialAbilities: [
            lowLightVision('badger'),
            scentSense('badger'),
            supportBenefit('badger', 'Churned Earth', 'Terra Smossa',
                'Until the start of your next turn, if you hit and deal damage to a creature the badger threatens, the target can\'t Step (unless it can Step through difficult terrain) until it moves from its current position.',
                'Fino all\'inizio del tuo prossimo turno, se colpisci e infliggi danni a una creatura minacciata dal tasso, il bersaglio non può usare Passo (a meno che possa Fare un Passo attraverso il terreno difficile) finché non si sposta dalla posizione attuale.'),
            advancedManeuver('badger', 'badger-rage', 'Badger Rage', 'Furia del Tasso', 1,
                'Concentrate, emotion, mental. Requires that the badger is not fatigued or raging. It enters a rage lasting 1 minute, until no enemies are perceivable, or until it falls unconscious, and it can\'t stop voluntarily. While raging it deals 4 additional damage with jaws and 2 with claws, takes a -1 penalty to AC and can\'t use concentrate actions (it can still Seek). After the rage ends it can\'t use Badger Rage again for 1 minute.',
                'Concentrazione, emozione, mentale. Richiede che il tasso non sia Affaticato né in furia. Entra in una furia che dura 1 minuto, finché non percepisce più nemici o finché perde i sensi, e non può smettere volontariamente. Durante la furia infligge 4 danni aggiuntivi con le fauci e 2 con gli artigli, subisce una penalità di -1 alla CA e non può usare azioni con il tratto concentrazione (può comunque Individuare). Terminata la furia, non può usare di nuovo Furia del Tasso per 1 minuto.'),
        ]
    },
    {
        id: 'bat',
        name: 'Bat',
        nameIt: 'Pipistrello',
        size: 'small',
        speed: { land: 15, fly: 30 },
        startingHP: 6,
        attributes: { str: 2, dex: 3, con: 2, int: -4, wis: 1, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd6', damageType: 'piercing', traits: ['finesse'] },
            { name: 'Wing', nameIt: 'Ala', die: 'd4', damageType: 'slashing', traits: ['agile', 'finesse'] },
        ],
        specialAbilities: [
            {
                id: 'ac-bat-echolocation',
                kind: 'sense',
                name: 'Echolocation (20 ft)',
                nameIt: 'Ecolocalizzazione (6 m)',
                description: 'Can use hearing as a precise sense within 20 feet.',
                descriptionIt: 'Può usare l\'udito come senso preciso entro 6 m.',
                type: 'passive'
            },
            lowLightVision('bat'),
            supportBenefit('bat', 'Flapping Wings', 'Battito d\'Ali',
                'Until the start of your next turn, creatures in the bat\'s reach that you damage with Strikes take a -1 circumstance penalty to their attack rolls.',
                'Fino all\'inizio del tuo prossimo turno, le creature nella portata del pipistrello che danneggi con i Colpi subiscono una penalità di circostanza di -1 ai tiri per colpire.'),
            advancedManeuver('bat', 'wing-thrash', 'Wing Thrash', 'Raffica di Ali', 2,
                'The bat thrashes its wings, making wing Strikes against up to three adjacent foes. Each attack counts toward its multiple attack penalty, but the penalty increases only after all the attacks have been made.',
                'Il pipistrello sbatte furiosamente le ali ed effettua Colpi di ala contro fino a tre nemici adiacenti. Ogni attacco conta ai fini della penalità per attacchi multipli, ma la penalità aumenta solo dopo che tutti gli attacchi sono stati effettuati.'),
        ]
    },
    {
        id: 'boar',
        name: 'Boar',
        nameIt: 'Cinghiale',
        size: 'small',
        speed: { land: 35 },
        startingHP: 8,
        attributes: { str: 3, dex: 1, con: 2, int: -4, wis: 2, cha: 0 },
        skill: 'survival',
        attacks: [
            { name: 'Tusk', nameIt: 'Zanna', die: 'd8', damageType: 'piercing', traits: [] },
        ],
        specialAbilities: [
            lowLightVision('boar'),
            scentSense('boar'),
            supportBenefit('boar', 'Goring Tusks', 'Zanne Squarcianti',
                'Until the start of your next turn, your Strikes that damage a creature in the boar\'s reach also deal 1d6 persistent bleed damage (2d6 if the boar is nimble or savage).',
                'Fino all\'inizio del tuo prossimo turno, i tuoi Colpi che danneggiano una creatura nella portata del cinghiale infliggono anche 1d6 danni persistenti da sanguinamento (2d6 se il cinghiale è agile o selvaggio).'),
            advancedManeuver('boar', 'boar-charge', 'Boar Charge', 'Carica del Cinghiale', 2,
                'The boar Strides twice in a straight line and then makes a tusk Strike. If it moved at least 20 feet, it gains a +2 circumstance bonus to the attack roll.',
                'Il cinghiale Avanza due volte in linea retta e poi effettua un Colpo di zanna. Se si è mosso di almeno 6 m, ottiene un bonus di circostanza di +2 al tiro per colpire.'),
        ]
    },
    {
        id: 'crocodile',
        name: 'Crocodile',
        nameIt: 'Coccodrillo',
        size: 'small',
        speed: { land: 20, swim: 25 },
        startingHP: 6,
        attributes: { str: 3, dex: 2, con: 2, int: -4, wis: 1, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Tail', nameIt: 'Coda', die: 'd6', damageType: 'bludgeoning', traits: ['agile'] },
        ],
        specialAbilities: [
            lowLightVision('crocodile'),
            {
                id: 'ac-crocodile-breath',
                kind: 'special',
                name: 'Special: Hold Breath',
                nameIt: 'Speciale: Trattenere il Respiro',
                description: 'The crocodile can hold its breath for about 2 hours.',
                descriptionIt: 'Il coccodrillo può trattenere il respiro per circa 2 ore.',
                type: 'passive'
            },
            supportBenefit('crocodile', 'Clamping Jaws', 'Fauci Serrate',
                'Until the start of your next turn, if your Strike damages a creature in the crocodile\'s reach, the crocodile can latch onto it. While attached, it moves along with the target whenever the target moves, until the end of your next turn. It can latch onto only one creature this way and must release it to make a jaws Strike. If the target is smaller than the crocodile, it takes a -10-foot circumstance penalty to its Speeds and can\'t Fly while the crocodile is latched on.',
                'Fino all\'inizio del tuo prossimo turno, se il tuo Colpo danneggia una creatura nella portata del coccodrillo, questo può aggrapparsi ad essa. Finché è attaccato, si muove con il bersaglio ogni volta che questo si muove, fino alla fine del tuo prossimo turno. Può aggrapparsi a una sola creatura in questo modo e deve rilasciarla per effettuare un Colpo di fauci. Se il bersaglio è più piccolo del coccodrillo, subisce una penalità di circostanza di -3 m alle Velocità e non può Volare finché il coccodrillo è aggrappato.'),
            advancedManeuver('crocodile', 'death-roll', 'Death Roll', 'Rotolata Mortale', 1,
                'Requires that the crocodile has a creature grabbed. It rolls rapidly and makes a jaws Strike against the grabbed creature with a +2 circumstance bonus to the attack roll. If it hits, the creature is also knocked prone; if it misses, the crocodile releases the creature.',
                'Richiede che il coccodrillo tenga una creatura Afferrata. Rotola rapidamente ed effettua un Colpo di fauci contro la creatura Afferrata con un bonus di circostanza di +2 al tiro per colpire. Se colpisce, la creatura è anche gettata Prona; se manca, il coccodrillo rilascia la creatura.'),
        ]
    },
    {
        id: 'dromaeosaur',
        name: 'Dromaeosaur',
        nameIt: 'Dromeosauro',
        size: 'small',
        speed: { land: 50 },
        startingHP: 6,
        attributes: { str: 2, dex: 3, con: 2, int: -4, wis: 1, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: ['finesse'] },
            { name: 'Talon', nameIt: 'Artiglio', die: 'd6', damageType: 'slashing', traits: ['agile', 'finesse'] },
        ],
        specialAbilities: [
            lowLightVision('dromaeosaur'),
            scentSense('dromaeosaur'),
            supportBenefit('dromaeosaur', 'Flanking Dart', 'Scatto Fiancheggiante',
                'Until the start of your next turn, the raptor counts as being in its space or in an empty space of your choice within 10 feet when determining whether you and your companion are flanking; you can choose a different space for each of your attacks.',
                'Fino all\'inizio del tuo prossimo turno, il rapace conta come se fosse nel suo spazio o in uno spazio libero a tua scelta entro 3 m per determinare se tu e il tuo compagno state fiancheggiando; puoi scegliere uno spazio diverso per ciascuno dei tuoi attacchi.'),
            advancedManeuver('dromaeosaur', 'darting-attack', 'Darting Attack', 'Attacco Guizzante', 1,
                'Flourish. The raptor Steps up to 10 feet and then Strikes, or Strikes and then Steps up to 10 feet.',
                'Ostentazione. Il rapace Fa un Passo fino a 3 m e poi Colpisce, oppure Colpisce e poi Fa un Passo fino a 3 m.'),
        ]
    },
    {
        id: 'riding-drake',
        name: 'Riding Drake',
        nameIt: 'Draghetto da Sella',
        uncommon: true,
        cardTraits: ['dragon'],  // Player Core: the dragon trait instead of animal
        size: 'large',
        speed: { land: 45 },
        startingHP: 8,
        attributes: { str: 2, dex: 1, con: 2, int: -4, wis: 1, cha: 2 },
        skill: 'intimidation',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Tail', nameIt: 'Coda', die: 'd6', damageType: 'bludgeoning', traits: [] },
        ],
        specialAbilities: [
            {
                id: 'ac-riding-drake-darkvision',
                kind: 'sense',
                name: 'Darkvision',
                nameIt: 'Scurovisione',
                description: 'Sees in darkness and dim light as if it were bright light, in black and white.',
                descriptionIt: 'Vede nell\'oscurità e nella luce fioca come se fosse luce intensa, in bianco e nero.',
                type: 'passive'
            },
            {
                id: 'ac-riding-drake-mount',
                kind: 'special',
                name: 'Special: Mount',
                nameIt: 'Speciale: Cavalcatura',
                description: 'Especially suited to carrying a rider: it ignores the usual restrictions on riding a companion (it can use its other Speeds and still Support you). It has the dragon trait instead of animal.',
                descriptionIt: 'È particolarmente adatto a portare un cavaliere: ignora le consuete restrizioni sul cavalcare un compagno (può usare le altre Velocità e comunque Supportarti). Ha il tratto drago al posto di animale.',
                type: 'passive'
            },
            supportBenefit('riding-drake', 'Fiery Snort', 'Sbuffo Infuocato',
                'Until the start of your next turn, each time you Strike while riding the drake and hit a creature in the drake\'s reach, the creature takes 1d4 fire damage from the drake (2d4 if the drake is nimble or savage).',
                'Fino all\'inizio del tuo prossimo turno, ogni volta che Colpisci in sella al draghetto e colpisci una creatura nella portata del draghetto, questa subisce 1d4 danni da fuoco dal draghetto (2d4 se il draghetto è agile o selvaggio).'),
            advancedManeuver('riding-drake', 'fire-breath', 'Fire Breath', 'Soffio di Fuoco', 2,
                'Frequency once per hour. The drake breathes a 30-foot cone of fire dealing 1d6 fire damage for every 2 levels the drake has to all creatures in the area (basic Reflex save). The DC is a trained DC using the drake\'s Constitution modifier, or an expert DC if the drake is specialized.',
                'Frequenza una volta all\'ora. Il draghetto soffia un cono di fuoco di 9 m che infligge 1d6 danni da fuoco ogni 2 livelli del draghetto a tutte le creature nell\'area (tiro salvezza base su Riflessi). La CD è una CD addestrata che usa il modificatore di Costituzione del draghetto, o una CD esperta se il draghetto è specializzato.'),
        ]
    },
    // Feybound (p. 24): granted by the Unicorn Rider Dedication, not a choice of the Ranger or Druid
    {
        id: 'unicorn',
        name: 'Unicorn',
        nameIt: 'Unicorno',
        uncommon: true,
        cardTraits: ['beast', 'fey', 'holy'],
        requiresFeat: { slug: 'unicorn-rider-dedication', id: 'QCs1P1yEDITX0fld' },
        size: 'large', // the stat block (Feybound p. 24) has no Size line: Large is the user's decision (2026-11-12)
        speed: { land: 45 },
        startingHP: 6,
        attributes: { str: 3, dex: 1, con: 1, int: -2, wis: 2, cha: 1 },
        skill: 'diplomacy',
        attacks: [
            { name: 'Horn', nameIt: 'Corno', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Hoof', nameIt: 'Zoccolo', die: 'd6', damageType: 'bludgeoning', traits: ['agile'] },
        ],
        specialAbilities: [
            {
                id: 'ac-unicorn-darkvision',
                kind: 'sense',
                name: 'Darkvision',
                nameIt: 'Scurovisione',
                description: 'Sees in darkness and dim light as if it were bright light, in black and white.',
                descriptionIt: 'Vede nell\'oscurità e nella luce fioca come se fosse luce intensa, in bianco e nero.',
                type: 'passive'
            },
            scentSense('unicorn'),
            {
                id: 'ac-unicorn-mount',
                kind: 'special',
                name: 'Special: Mount; Speaks Common and Fey',
                nameIt: 'Speciale: Cavalcatura; parla Comune e Fatato',
                description: 'Especially suited to carrying a rider: it ignores the usual restrictions on riding a companion (it can use its other Speeds and still Support you). The unicorn speaks and understands Common and Fey. It has the beast, fey and holy traits (uncommon).',
                descriptionIt: 'È particolarmente adatto a portare un cavaliere: ignora le consuete restrizioni sul cavalcare un compagno (può usare le altre Velocità e comunque Supportarti). L\'unicorno parla e comprende il Comune e il Fatato. Ha i tratti bestia, fatato e sacro (non comune).',
                type: 'passive'
            },
            supportBenefit('unicorn', '', '',
                'Until the start of your next turn, the unicorn\'s horn sheds bright light in a 10-foot radius. Within that light, you and your Strikes gain the holy trait and the benefits of a ghost touch rune.',
                'Fino all\'inizio del tuo turno successivo, il corno dell\'unicorno emana luce intensa in un raggio di 3 m. Entro quella luce, tu e i tuoi Colpi ottenete il tratto sacro e i benefici di una runa tocco fantasma.'),
            advancedManeuver('unicorn', 'invigorating-nobility', 'Invigorating Nobility', 'Nobiltà Rinvigorente', 1,
                'Healing, manipulate, primal, vitality. The unicorn touches its horn to an adjacent creature and restores 2d8 + your level Hit Points to it. If the target is prone, it can Stand as a free action. The creature is then immune to Invigorating Nobility for 10 minutes.',
                'Guarigione, maneggiare, primevo, vitalità. L\'unicorno tocca con il corno una creatura adiacente e le restituisce 2d8 + il tuo livello Punti Ferita. Se il bersaglio è Prono, può Rialzarsi come azione gratuita. La creatura diventa poi immune a Nobiltà Rinvigorente per 10 minuti.'),
        ]
    },
    {
        id: 'scorpion',
        name: 'Scorpion',
        nameIt: 'Scorpione',
        size: 'small',
        speed: { land: 30 },
        startingHP: 6,
        attributes: { str: 3, dex: 3, con: 1, int: -4, wis: 1, cha: 0 },
        skill: 'stealth',
        attacks: [
            {
                name: 'Stinger', nameIt: 'Pungiglione', die: 'd6', damageType: 'piercing', traits: [],
                extraDamage: { dice: 1, specializedDice: 2, die: 'd4', damageType: 'poison' }
            },
            { name: 'Pincer', nameIt: 'Chela', die: 'd6', damageType: 'slashing', traits: ['agile'] },
        ],
        specialAbilities: [
            {
                id: 'ac-scorpion-darkvision',
                kind: 'sense',
                name: 'Darkvision',
                nameIt: 'Scurovisione',
                description: 'Sees in darkness and dim light as if it were bright light, in black and white.',
                descriptionIt: 'Vede nell\'oscurità e nella luce fioca come se fosse luce intensa, in bianco e nero.',
                type: 'passive'
            },
            {
                id: 'ac-scorpion-poison',
                kind: 'special',
                name: 'Special: Stinger Poison',
                nameIt: 'Speciale: Veleno del Pungiglione',
                description: 'The stinger deals 1d4 additional poison damage (2d4 if the scorpion is specialized).',
                descriptionIt: 'Il pungiglione infligge 1d4 danni da veleno aggiuntivi (2d4 se lo scorpione è specializzato).',
                type: 'passive'
            },
            supportBenefit('scorpion', 'Venom Drip', 'Gocce di Veleno',
                'Until the start of your next turn, your Strikes that damage a creature in the scorpion\'s reach also deal 1d6 persistent poison damage (2d6 if the scorpion is nimble or savage).',
                'Fino all\'inizio del tuo prossimo turno, i tuoi Colpi che danneggiano una creatura nella portata dello scorpione infliggono anche 1d6 danni persistenti da veleno (2d6 se lo scorpione è agile o selvaggio).'),
            advancedManeuver('scorpion', 'grab-and-sting', 'Grab and Sting', 'Afferra e Pungi', 2,
                'The scorpion holds its foe with its pincers to sting it. It makes a pincer Strike; if it hits, the target is automatically grabbed until the end of your next turn, and the scorpion then makes a stinger Strike against it.',
                'Lo scorpione blocca il nemico con le pinze per pungerlo. Effettua un Colpo di pinza; se colpisce, il bersaglio è automaticamente Afferrato fino alla fine del tuo prossimo turno, e lo scorpione effettua poi un Colpo di pungiglione contro di esso.'),
        ]
    },
    {
        id: 'shark',
        name: 'Shark',
        nameIt: 'Squalo',
        cardTraits: ['aquatic'],
        size: 'small',
        speed: { land: 0, swim: 40 },
        startingHP: 6,
        attributes: { str: 3, dex: 2, con: 2, int: -4, wis: 1, cha: 0 },
        skill: 'stealth',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: [] },
        ],
        specialAbilities: [
            {
                id: 'ac-shark-blood-scent',
                kind: 'sense',
                name: 'Blood Scent',
                nameIt: 'Fiuto del Sangue',
                description: 'Smells blood in the water from up to 1 mile away.',
                descriptionIt: 'Fiuta il sangue nell\'acqua fino a 1,5 km di distanza.',
                type: 'passive'
            },
            scentSense('shark', 60),
            {
                id: 'ac-shark-aquatic',
                kind: 'special',
                name: 'Special: Aquatic',
                nameIt: 'Speciale: Acquatico',
                description: 'The shark has the aquatic trait.',
                descriptionIt: 'Lo squalo ha il tratto acquatico.',
                type: 'passive'
            },
            supportBenefit('shark', 'Blood Frenzy', 'Frenesia di Sangue',
                'Until the start of your next turn, each time you hit a creature in the shark\'s reach with a Strike and deal slashing or piercing damage, the creature takes 1d8 slashing damage from the shark (2d8 if the shark is nimble or savage).',
                'Fino all\'inizio del tuo prossimo turno, ogni volta che colpisci una creatura nella portata dello squalo con un Colpo e infliggi danni taglienti o perforanti, la creatura subisce 1d8 danni taglienti dallo squalo (2d8 se lo squalo è agile o selvaggio).'),
            advancedManeuver('shark', 'shred', 'Shred', 'Dilaniare', 1,
                'Requires that the shark hit with a jaws Strike on its most recent action this turn. The shark rips into the wound: the target of the Strike takes 1d8 slashing damage (2d8 for a mature shark, 3d8 for a specialized one).',
                'Richiede che lo squalo abbia colpito con un Colpo di fauci nella sua azione più recente in questo turno. Lo squalo lacera la ferita: il bersaglio del Colpo subisce 1d8 danni taglienti (2d8 per uno squalo adulto, 3d8 per uno specializzato).'),
        ]
    },
    // Pathfinder #177: Burning Tundra (legacy, uncommon): megafauna companions of the Mammoth Lords
    {
        id: 'elephant',
        name: 'Elephant',
        nameIt: 'Elefante',
        uncommon: true,
        size: 'large',
        speed: { land: 35 },
        startingHP: 8,
        attributes: { str: 3, dex: 1, con: 2, int: -4, wis: 2, cha: 0 },
        skill: 'intimidation',
        attacks: [
            { name: 'Tusk', nameIt: 'Zanna', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Foot', nameIt: 'Zampa', die: 'd6', damageType: 'bludgeoning', traits: [] },
        ],
        specialAbilities: [
            lowLightVision('elephant'),
            scentSense('elephant'),
            mountSpecial('elephant'),
            supportBenefit('elephant', '', '',
                'Your elephant trumpets to menace your foes and ring their ears. Until the start of your next turn, a creature within your elephant\'s reach that you hit takes a -4 status penalty to Perception checks that rely only on hearing until the end of your elephant\'s next turn.',
                'Il tuo elefante barrisce per minacciare i nemici e assordarli. Fino all\'inizio del tuo turno successivo, una creatura entro la portata dell\'elefante che colpisci subisce una penalità di status di -4 alle prove di Percezione basate solo sull\'udito fino alla fine del turno successivo dell\'elefante.'
            ),
            advancedManeuver('elephant', 'grabbing-trunk', 'Grabbing Trunk', 'Proboscide Prensile', 2,
                'The elephant attempts an Athletics check to Grapple a creature up to two sizes smaller than it with its trunk and carries it off. If the target is already grabbed or restrained, the elephant can move it to another space within its reach.',
                'L\'elefante effettua una prova di Atletica per Lottare con una creatura fino a due taglie più piccola usando la proboscide e la porta via. Se il bersaglio è già Afferrato o Trattenuto, l\'elefante può spostarlo in un altro spazio entro la sua portata.'
            ),
        ]
    },
    {
        id: 'rhinoceros',
        name: 'Rhinoceros',
        nameIt: 'Rinoceronte',
        uncommon: true,
        size: 'large',
        speed: { land: 30 },
        startingHP: 8,
        attributes: { str: 3, dex: 1, con: 3, int: -4, wis: 1, cha: 0 },
        skill: 'survival',
        attacks: [
            { name: 'Horn', nameIt: 'Corno', die: 'd8', damageType: 'piercing', traits: [] },
        ],
        specialAbilities: [
            scentSense('rhinoceros'),
            mountSpecial('rhinoceros'),
            supportBenefit('rhinoceros', '', '',
                'Your rhino swings its heavy head to unbalance your enemy. The first creature within your rhino\'s reach that you hit and deal damage to before the start of your next turn becomes clumsy 1 until the end of your next turn.',
                'Il tuo rinoceronte agita la testa pesante per sbilanciare il nemico. La prima creatura entro la portata del rinoceronte che colpisci e danneggi prima dell\'inizio del tuo turno successivo diventa Maldestra 1 fino alla fine del tuo turno successivo.'
            ),
            advancedManeuver('rhinoceros', 'charge', 'Rhinoceros Charge', 'Carica del Rinoceronte', 2,
                'The rhino Strides and makes a horn Strike at the end of its Stride. As long as the rhino moved at least 20 feet, the horn Strike deals 1d8 additional piercing damage, or 2d8 if your rhino is nimble or savage.',
                'Il rinoceronte Avanza ed effettua un Colpo con il corno alla fine del movimento. Se si è mosso di almeno 6 m, il Colpo infligge 1d8 danni perforanti aggiuntivi, o 2d8 se il rinoceronte è agile o selvaggio.'
            ),
        ]
    },
    {
        id: 'triceratops',
        name: 'Triceratops',
        nameIt: 'Triceratopo',
        uncommon: true,
        size: 'large',
        speed: { land: 25 },
        startingHP: 8,
        attributes: { str: 3, dex: 1, con: 2, int: -4, wis: 2, cha: 0 },
        skill: 'intimidation',
        attacks: [
            { name: 'Horn', nameIt: 'Corno', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Foot', nameIt: 'Zampa', die: 'd6', damageType: 'bludgeoning', traits: [] },
        ],
        specialAbilities: [
            lowLightVision('triceratops'),
            scentSense('triceratops'),
            mountSpecial('triceratops'),
            supportBenefit('triceratops', '', '',
                'Your triceratops gores prone foes. Until the start of your next turn, your Strikes that damage a prone creature within your triceratops\'s reach also deal 1d8 persistent bleed damage, or 2d8 if your triceratops is nimble or savage.',
                'Il tuo triceratopo incorna i nemici Proni. Fino all\'inizio del tuo turno successivo, i tuoi Colpi che danneggiano una creatura Prona entro la portata del triceratopo infliggono anche 1d8 danni persistenti da sanguinamento, o 2d8 se il triceratopo è agile o selvaggio.'
            ),
            advancedManeuver('triceratops', 'lumbering-knockdown', 'Lumbering Knockdown', 'Atterramento Possente', 2,
                'The triceratops Strides up to 10 feet and then makes a horn Strike. On a success, the target is knocked prone.',
                'Il triceratopo Avanza fino a 3 m e poi effettua un Colpo con il corno. Se ha successo, il bersaglio cade Prono.'
            ),
        ]
    },
    {
        id: 'tyrannosaurus',
        name: 'Tyrannosaurus',
        nameIt: 'Tirannosauro',
        uncommon: true,
        size: 'large',
        speed: { land: 35 },
        startingHP: 8,
        attributes: { str: 3, dex: 1, con: 3, int: -4, wis: 1, cha: 0 },
        skill: 'intimidation',
        attacks: [
            { name: 'Jaws', nameIt: 'Fauci', die: 'd8', damageType: 'piercing', traits: [] },
            { name: 'Foot', nameIt: 'Zampa', die: 'd6', damageType: 'bludgeoning', traits: [] },
        ],
        specialAbilities: [
            lowLightVision('tyrannosaurus'),
            scentSense('tyrannosaurus'),
            supportBenefit('tyrannosaurus', '', '',
                'Your tyrannosaurus roars and makes a fearsome display, startling your foes. Until the start of your next turn, a creature within its reach that you hit and damage becomes frightened 1.',
                'Il tuo tirannosauro ruggisce e si esibisce in una dimostrazione terrificante, spaventando i nemici. Fino all\'inizio del tuo turno successivo, una creatura entro la sua portata che colpisci e danneggi diventa Spaventata 1.'
            ),
            advancedManeuver('tyrannosaurus', 'overwhelm', 'Overwhelm', 'Sopraffare', 2,
                'The tyrannosaurus pins an enemy with its jaws: it makes a jaws Strike. If it hits, the target is grabbed.',
                'Il tirannosauro blocca un nemico con le fauci: effettua un Colpo con le fauci. Se colpisce, il bersaglio è Afferrato.'
            ),
        ]
    }
];

/**
 * Abilities of a companion at a given stage: senses and special entry, the support benefit,
 * the advanced maneuver once it is nimble, savage or indomitable (Player Core), and specializations
 */
export function getAnimalCompanionAbilities(
    template: AnimalCompanionTemplate,
    stage: AnimalCompanionStage = 'young',
    specializations: CompanionSpecialization[] = [],
    trainedAnimal = false,
    apocalypse?: { apocalypseMount: boolean; nightTerror: boolean; immortalRuin?: boolean }
): PetAbility[] {
    const knowsManeuver = knowsTypeManeuver(stage, trainedAnimal);
    const specialized = [...new Set(specializations)].filter(id => id in COMPANION_SPECIALIZATIONS);
    return [
        ...template.specialAbilities.filter(ability => ability.kind !== 'advanced-maneuver' || knowsManeuver),
        // Animal Trainer: Mesmerizing Performance from mature, never the type's maneuver
        ...(trainedAnimal && stage !== 'young' ? [MESMERIZING_PERFORMANCE] : []),
        ...(specialized.length > 0 ? [COMPANION_SPECIALIZED] : []),
        ...specialized.map(id => COMPANION_SPECIALIZATIONS[id].ability),
        ...(apocalypse?.apocalypseMount ? [APOCALYPSE_MOUNT] : []),
        ...(apocalypse?.nightTerror ? [NIGHT_TERROR] : []),
        ...(apocalypse?.immortalRuin ? [IMMORTAL_RUIN] : []),
    ];
}

// Apocalypse Rider Dedication, Night Terror and Immortal Ruin: what the player must remember about the mount
const APOCALYPSE_MOUNT: PetAbility = {
    id: 'ac-apocalypse-mount',
    name: 'Apocalypse Mount',
    nameIt: 'Cavalcatura Apocalittica',
    description: 'During an encounter, even if you don\'t Command an Animal, it can still use 1 action on your turn to Stride or Strike.',
    descriptionIt: 'Durante un incontro, anche se non usi Comandare Animali, può comunque usare 1 azione nel tuo turno per Avanzare o Colpire.',
    type: 'passive'
};

const NIGHT_TERROR: PetAbility = {
    id: 'ac-night-terror',
    name: 'Night Terror',
    nameIt: 'Terrore Notturno',
    description: 'Fly Speed equal to its land Speed (if it already had a fly Speed: +2 circumstance bonus to Acrobatics checks to Maneuver in Flight instead). At night or without natural sunlight: +10-foot circumstance bonus to its fly Speed, and critical failures to Maneuver in Flight become failures.',
    descriptionIt: 'Velocità di volo pari alla Velocità sul terreno (se aveva già una Velocità di volo: invece bonus di circostanza +2 alle prove di Acrobazia per Manovrare in Volo). Di notte o senza luce solare naturale: bonus di circostanza di +3 m alla Velocità di volo, e i fallimenti critici per Manovrare in Volo diventano fallimenti.',
    type: 'passive'
};

const IMMORTAL_RUIN: PetAbility = {
    id: 'ac-immortal-ruin',
    name: 'Immortal Ruin',
    nameIt: 'Rovina Immortale',
    description: 'While you are conscious and within 30 feet of it, it can\'t be killed. At 0 Hit Points it immediately stabilizes and its dying condition can\'t increase; its doomed condition can\'t increase to 4 or more. If you move more than 30 feet away or fall unconscious, it loses these benefits and might die.',
    descriptionIt: 'Finché sei cosciente ed entro 9 m, non può essere uccisa. A 0 Punti Ferita si stabilizza subito e la sua condizione di Morente non può aumentare; la condizione di Condannato non può aumentare a 4 o più. Se ti allontani oltre 9 m o diventi Privo di Sensi, perde questi benefici e potrebbe morire.',
    type: 'passive'
};

// ============ Eidolon Types ============
// Templates live in eidolonTemplates.ts (remastered Summoner: 15 types, Str/Dex key attribute)

export { eidolonTemplates };
export type { EidolonTemplate, EidolonKeyAttribute };

// ============ Combat Statistics ============
// Single source for companion and eidolon AC, attacks, Perception and saves: used both when a pet
// is created and by utils/petStats (kept here so petStats can import it without a cycle)

/** A check with its proficiency rank */
export interface PetCheck {
    rank: Proficiency;
    modifier: number;
}

/** Combat statistics of an animal companion or eidolon */
/** A skill of a companion with its rank and modifier */
export interface PetSkill extends PetCheck {
    id: CompanionSkill | (string & {});  // The eidolon shares any of the summoner's skills, Lore included
    name: string;
    nameIt: string;
    condition?: string;  // i18n key: the modifier is for that action only (a switch of the card is on)
}

export interface PetCombat {
    level: number;
    skills?: PetSkill[];  // Trained skills of an animal companion
    stage?: AnimalCompanionStage;  // Animal companions only
    size: PetSize;
    armorClass: number;
    perception: PetCheck;
    saves: {
        fortitude: PetCheck;
        reflex: PetCheck;
        will: PetCheck;
    };
    attacks: PetAttack[];
    speed: Speed;
    /** Night Terror on a mount that already had a fly Speed: its +2 to Maneuver in Flight can be switched on */
    nightTerrorManeuver?: boolean;
    /** Animal companions: proficiency ranks of the attacks and of the unarmored defense (Masterful Companion needs them) */
    attackRank?: Proficiency;
    defenseRank?: Proficiency;
    /** Eidolons: senses, resistances (text), reach in feet and reminders from the type and the evolution feats */
    senses?: string[];
    resistances?: string[];
    reach?: number;
    notes?: string[];
    /** Eidolons: sizes Shrink Down can reach, and the starting attacks Weighty Impact can be applied to (0 primary, 1 secondary) */
    shrinkSizes?: PetSize[];
    weightyEligible?: number[];
}

function petCheck(rank: Proficiency, attribute: number, level: number, withoutLevel: boolean | undefined, bonus = 0): PetCheck {
    return { rank, modifier: attribute + getProficiencyBonusForRank(rank, level, withoutLevel) + bonus };
}

const SIZE_ORDER: PetSize[] = ['tiny', 'small', 'medium', 'large', 'huge'];
const WEIGHTY_TRAITS = ['shove', 'trip'];

/** Grow by one size if Medium or smaller */
function growSize(size: PetSize): PetSize {
    const index = SIZE_ORDER.indexOf(size);
    return index < SIZE_ORDER.indexOf('large') ? SIZE_ORDER[index + 1] : size;
}

function formatDamage(dice: number, die: string, bonus: number): string {
    if (bonus === 0) return `${dice}${die}`;
    return `${dice}${die}${bonus > 0 ? '+' : ''}${bonus}`;
}

const DAMAGE_DICE: PetAttackTemplate['die'][] = ['d4', 'd6', 'd8', 'd10', 'd12'];

/** One die size up (Player Core, "Increasing Die Size"); undefined for a d12, which can't grow */
export function nextDamageDie(die: PetAttackTemplate['die']): PetAttackTemplate['die'] | undefined {
    return DAMAGE_DICE[DAMAGE_DICE.indexOf(die) + 1];
}

function buildPetAttack(
    attack: PetAttackTemplate,
    attributes: PetAttributes,
    proficiencyBonus: number,
    dice: number,
    extraDamage: number,
    options: { magical?: boolean; specialized?: boolean } = {}
): PetAttack {
    // Finesse attacks use the better of Strength and Dexterity; damage always adds Strength
    const attackAttribute = attack.traits.includes('finesse')
        ? Math.max(attributes.str, attributes.dex)
        : attributes.str;
    return {
        name: attack.name,
        nameIt: attack.nameIt,
        actionCost: 1,
        attackBonus: attackAttribute + proficiencyBonus,
        damage: formatDamage(dice, attack.die, attributes.str + extraDamage)
            + (attack.extraDamage
                ? ` + ${options.specialized ? attack.extraDamage.specializedDice : attack.extraDamage.dice}${attack.extraDamage.die} ${attack.extraDamage.damageType}`
                : ''),
        damageType: attack.damageType,
        traits: options.magical ? [...attack.traits, 'magical'] : attack.traits,
    };
}

/**
 * The ranged Strike of the type's advanced maneuver (Throw Rock): a reaction in the Player Core, so no action cost.
 * Magical with the stage: «Its attacks become magical» (nimble, savage) is for every attack, not only the unarmed ones.
 */
function buildManeuverAttack(
    attack: NonNullable<AnimalCompanionTemplate['maneuverAttack']>,
    attributes: PetAttributes,
    proficiencyBonus: number,
    specialized: boolean,
    magical?: boolean
): PetAttack {
    return {
        name: attack.name,
        nameIt: attack.nameIt,
        actionCost: null,
        attackBonus: attributes.dex + proficiencyBonus,
        damage: formatDamage(specialized ? attack.specializedDice : attack.dice, attack.die, attributes.str),
        damageType: attack.damageType,
        // thrown: the companion throws it, so Strength goes to damage (as on a thrown weapon)
        traits: ['thrown', `range-increment-${attack.rangeIncrement}`, ...(magical ? ['magical'] : [])],
    };
}

interface CompanionStageRules {
    attributes: Partial<PetAttributes>;  // Added to the young stat block
    sizeIncreases: number;      // Each one applies only while Medium or smaller
    perceptionAndSaves: Proficiency;
    damageDice: number;
    extraDamage: number;
    expertSkill?: CompanionSkill;  // Nimble Acrobatics, savage Athletics
    magical?: boolean;  // Unarmed attacks count as magical (nimble, savage, indomitable)
}

// Player Core: mature, then nimble or savage on top of mature (values include the mature increases)
const COMPANION_STAGES: Record<AnimalCompanionStage, CompanionStageRules> = {
    young: { attributes: { str: 0, dex: 0, con: 0, wis: 0 }, sizeIncreases: 0, perceptionAndSaves: 'trained', damageDice: 1, extraDamage: 0 },
    mature: { attributes: { str: 1, dex: 1, con: 1, wis: 1 }, sizeIncreases: 1, perceptionAndSaves: 'expert', damageDice: 2, extraDamage: 0 },
    nimble: { attributes: { str: 2, dex: 3, con: 2, wis: 2 }, sizeIncreases: 1, perceptionAndSaves: 'expert', damageDice: 2, extraDamage: 2, expertSkill: 'acrobatics', magical: true },
    savage: { attributes: { str: 3, dex: 2, con: 2, wis: 2 }, sizeIncreases: 2, perceptionAndSaves: 'expert', damageDice: 2, extraDamage: 3, expertSkill: 'athletics', magical: true },
    // Megafauna only (World Guide): Con +2, Str, Dex and Wis +1, Athletics expert, 3 additional damage, grows
    indomitable: { attributes: { str: 2, dex: 2, con: 3, wis: 2 }, sizeIncreases: 2, perceptionAndSaves: 'expert', damageDice: 2, extraDamage: 3, expertSkill: 'athletics', magical: true },
};

function getCompanionStageRules(stage: AnimalCompanionStage | undefined): CompanionStageRules {
    return COMPANION_STAGES[stage ?? 'young'] ?? COMPANION_STAGES.young;
}

// ============ Companion Specializations ============

export interface CompanionSpecializationOptions {
    proficiencyWithoutLevel?: boolean;
    specializations?: CompanionSpecialization[];
    // First specialization's general benefits without a chosen specialization (Ranger/Druid companions)
    specialized?: boolean;
    megafauna?: boolean;  // Mammoth Lord: a Small type can start Medium
    // Animal Trainer companion: Performance instead of the type's skill and of some skill increases
    trainedAnimal?: boolean;
    performanceInsteadOfMature?: AnimalCompanionData['performanceInsteadOfMature'];
    performanceInsteadOfSpecialization?: string;
    gigantic?: boolean;   // Gigantic Megafauna Companion: Huge
    nightTerror?: boolean;  // Apocalypse Rider, Night Terror: fly Speed equal to its land Speed
    inDarkness?: boolean;   // Night Terror, switched on at night or without sunlight: +10-foot circumstance to the fly Speed
    maneuveringInFlight?: boolean;  // Night Terror on a mount that already flew: +2 circumstance to Acrobatics
    boostedAttack?: string; // Apocalypse Rider Dedication, Special: this unarmed attack goes up one die size
    racerSpeed?: AnimalCompanionData['racerSpeed'];
    auspiceTrait?: AnimalCompanionData['auspiceTrait'];
    /** Status bonus to the land Speed for a while (Soul Vessel Mount): the highest of it and Racer's counts */
    statusSpeedBonus?: number;
    /** Proficiency bonus of the unarmed Strikes that replaces the companion's own rank (mythic proficiency) */
    strikeProficiencyBonus?: number;
}

interface CompanionSpecializationRules {
    ability: PetAbility;
    attributes: Partial<PetAttributes>;
    unarmoredDefense?: Proficiency;
    fortitude?: Proficiency;
    // 'expert' raises the skill to expert, or to master if it is the type's skill and already expert;
    // 'master' raises it to master
    skills?: Partial<Record<CompanionSkill, 'expert' | 'master'>>;
    bonusHP?: boolean;  // +20 max HP, 25 at 18th level, 30 at 20th (peerless mascot, auspice)
}

/** Extra max HP of the peerless mascot and auspice specializations */
function specializationBonusHP(level: number): number {
    if (level >= 20) return 30;
    if (level >= 18) return 25;
    return 20;
}

// Player Core: the first specialization also grants the general benefits below
export const COMPANION_SPECIALIZED: PetAbility = {
    id: 'ac-specialized',
    name: 'Specialized',
    nameIt: 'Specializzato',
    description: 'First specialization: unarmed attacks expert, saving throws and Perception master, Dexterity +1, Intelligence +2, unarmed attack damage three dice, additional damage 2 -> 4 (nimble) or 3 -> 6 (savage).',
    descriptionIt: 'Prima specializzazione: attacchi senz\'armi esperto, tiri salvezza e Percezione maestro, Destrezza +1, Intelligenza +2, danni degli attacchi senz\'armi a tre dadi, danni aggiuntivi da 2 a 4 (agile) o da 3 a 6 (selvaggio).',
    type: 'passive'
};

export const COMPANION_SPECIALIZATIONS: Record<CompanionSpecialization, CompanionSpecializationRules> = {
    ambusher: {
        attributes: { dex: 1 },
        unarmoredDefense: 'expert',
        skills: { stealth: 'expert' },
        ability: {
            id: 'ac-spec-ambusher', name: 'Ambusher', nameIt: 'Imboscatore', type: 'passive',
            description: 'In its natural environment, it can Sneak even if it\'s currently observed. Stealth expert (master if already expert from its type), Dexterity +1, unarmored defense expert.',
            descriptionIt: 'Nel suo ambiente naturale può Muoversi Furtivamente anche se è osservato. Furtività esperto (maestro se già esperto per il suo tipo), Destrezza +1, difesa senza armatura esperto.'
        }
    },
    bully: {
        attributes: { str: 1, cha: 3 },
        skills: { athletics: 'expert', intimidation: 'expert' },
        ability: {
            id: 'ac-spec-bully', name: 'Bully', nameIt: 'Prepotente', type: 'passive',
            description: 'Your companion terrorizes foes with dominance displays and pushes them around the battlefield. Athletics and Intimidation expert (master if already expert from its type), Strength +1, Charisma +3.',
            descriptionIt: 'Il tuo compagno terrorizza i nemici con dimostrazioni di dominio e li spinge in giro per il campo di battaglia. Atletica e Intimidazione esperto (maestro se già esperto per il suo tipo), Forza +1, Carisma +3.'
        }
    },
    daredevil: {
        attributes: { dex: 1 },
        unarmoredDefense: 'expert',
        skills: { acrobatics: 'master' },
        ability: {
            id: 'ac-spec-daredevil', name: 'Daredevil', nameIt: 'Temerario', type: 'passive',
            description: 'It gains deny advantage: it isn\'t off-guard to hidden, undetected or flanking creatures of your level or lower. Acrobatics master, Dexterity +1, unarmored defense expert.',
            descriptionIt: 'Ottiene Negare Vantaggio: non è Impreparato nei confronti di creature Nascoste, Non Individuate o che lo fiancheggiano di livello pari o inferiore al tuo. Acrobazia maestro, Destrezza +1, difesa senza armatura esperto.'
        }
    },
    racer: {
        attributes: { con: 1 },
        fortitude: 'legendary',
        ability: {
            id: 'ac-spec-racer', name: 'Racer', nameIt: 'Corridore', type: 'passive',
            description: 'It gains a +10-foot status bonus to its Speed, swim Speed or fly Speed (your choice). Fortitude legendary, Constitution +1.',
            descriptionIt: 'Ottiene un bonus di status di +3 m alla Velocità, alla Velocità di nuoto o di volo (a tua scelta). Tempra leggendario, Costituzione +1.'
        }
    },
    tracker: {
        attributes: { wis: 1 },
        skills: { survival: 'expert' },
        ability: {
            id: 'ac-spec-tracker', name: 'Tracker', nameIt: 'Segugio', type: 'passive',
            description: 'It can move at full Speed while following tracks. Survival expert (master if already expert from its type), Wisdom +1.',
            descriptionIt: 'Può muoversi a Velocità piena mentre segue tracce. Sopravvivenza esperto (maestro se già esperto per il suo tipo), Saggezza +1.'
        }
    },
    wrecker: {
        attributes: { str: 1 },
        skills: { athletics: 'master' },
        ability: {
            id: 'ac-spec-wrecker', name: 'Wrecker', nameIt: 'Distruttore', type: 'passive',
            description: 'Its unarmed attacks ignore half an object\'s Hardness. Athletics master, Strength +1.',
            descriptionIt: 'I suoi attacchi senz\'armi ignorano metà della Durezza di un oggetto. Atletica maestro, Forza +1.'
        }
    },
    // Commander, Peerless Mascot Companion (16)
    'peerless-mascot': {
        attributes: { int: 2, wis: 1 },
        skills: { 'warfare-lore': 'expert' },
        bonusHP: true,
        ability: {
            id: 'ac-spec-peerless-mascot', name: 'Peerless Mascot', nameIt: 'Mascotte Impareggiabile', type: 'passive',
            description: 'It gains a 30-foot aura that grants the same benefits as your banner, acting as a second banner; with your banner affixed to it, a single 60-foot aura (100 feet with Glorious Banner). It gains the beast trait and can speak one language you also speak. Intelligence +2, Wisdom +1, Warfare Lore expert, +20 max HP (25 at 18th level, 30 at 20th), climb and swim Speeds equal to its land Speed (all equal to its highest Speed if one was greater).',
            descriptionIt: 'Ottiene un\'aura di 9 m che conferisce gli stessi benefici del tuo stendardo, come un secondo stendardo; con il tuo stendardo fissato su di esso, un\'unica aura di 18 m (30 m con Stendardo Glorioso). Ottiene il tratto bestia e può parlare una lingua che parli anche tu. Intelligenza +2, Saggezza +1, Sapienza (Guerra) esperto, +20 PF massimi (25 al 18° livello, 30 al 20°), Velocità di scalata e di nuoto pari alla Velocità sul terreno (tutte pari alla Velocità più alta se una era superiore).'
        }
    },
    // Rivethun Involutionist, Specialized Spirit Companion (14): no attribute change of its own
    'spirit-blessed': {
        attributes: {},
        ability: {
            id: 'ac-spec-spirit-blessed', name: 'Spirit-blessed', nameIt: 'Benedetto dagli Spiriti', type: 'passive',
            description: 'It can harm wayward spirits, ghosts and other incorporeal creatures as easily as creatures of flesh and bone: all its Strikes gain the effects of the ghost touch property rune.',
            descriptionIt: 'Può ferire spiriti inquieti, fantasmi e altre creature incorporee con la stessa facilità di creature in carne e ossa: tutti i suoi Colpi ottengono gli effetti della runa di proprietà tocco fantasma.'
        }
    },
    // Champion, Auspicious Mount (16)
    auspice: {
        attributes: { int: 2, wis: 1 },
        skills: { religion: 'expert' },
        bonusHP: true,
        ability: {
            id: 'ac-spec-auspice', name: 'Auspice', nameIt: 'Auspicio', type: 'passive',
            description: 'It gains the celestial, fiend or monitor trait matching your deity\'s servitors (and holy if celestial, unholy if fiend) and can speak their language. Intelligence +2, Wisdom +1, Religion expert, +20 max HP (25 at 18th level, 30 at 20th; 5 more and weakness 5 to unholy if celestial, to holy if fiend), wings with a fly Speed equal to its land Speed.',
            descriptionIt: 'Ottiene il tratto celestiale, nefando o osservatore dei servitori della tua divinità (e sacro se celestiale, sacrilego se nefando) e può parlare la loro lingua. Intelligenza +2, Saggezza +1, Religione esperto, +20 PF massimi (25 al 18° livello, 30 al 20°; 5 in più e debolezza 5 al sacrilego se celestiale, al sacro se nefando), ali con Velocità di volo pari alla Velocità sul terreno.'
        }
    },
};

/** Specializations any companion can take; the others need their own feat */
export const STANDARD_COMPANION_SPECIALIZATIONS: CompanionSpecialization[] = ['ambusher', 'bully', 'daredevil', 'racer', 'tracker', 'wrecker'];

function validSpecializations(options?: CompanionSpecializationOptions): CompanionSpecialization[] {
    return [...new Set(options?.specializations ?? [])].filter(id => id in COMPANION_SPECIALIZATIONS);
}

/** The companion has the first specialization's general benefits (the bare flag only once nimble, savage or indomitable) */
function isSpecialized(options: CompanionSpecializationOptions | undefined, stage: AnimalCompanionStage): boolean {
    return validSpecializations(options).length > 0 || isSpecializedStage(stage, options?.specialized);
}

/** A companion can be specialized only once it is nimble, savage or indomitable */
export function isSpecializedStage(stage: AnimalCompanionStage | undefined, specialized: boolean | undefined): boolean {
    return !!specialized && (stage === 'nimble' || stage === 'savage' || stage === 'indomitable');
}

/** Companion attribute modifiers at a given stage, with its specializations */
export function getAnimalCompanionAttributes(
    template: AnimalCompanionTemplate,
    stage: AnimalCompanionStage = 'young',
    options?: CompanionSpecializationOptions
): PetAttributes {
    const attributes: PetAttributes = { ...template.attributes };
    const add = (bonus: Partial<PetAttributes>) => {
        for (const key of Object.keys(bonus) as (keyof PetAttributes)[]) attributes[key] += bonus[key] ?? 0;
    };
    add(getCompanionStageRules(stage).attributes);
    const specializations = validSpecializations(options);
    if (isSpecialized(options, stage)) add({ dex: 1, int: 2 });  // First specialization
    for (const id of specializations) add(COMPANION_SPECIALIZATIONS[id].attributes);
    return attributes;
}

const COMPANION_SKILLS: CompanionSkill[] = ['acrobatics', 'athletics', 'diplomacy', 'intimidation', 'stealth', 'survival', 'performance', 'religion', 'warfare-lore'];
const MATURE_SKILLS: NonNullable<AnimalCompanionData['performanceInsteadOfMature']>[] = ['intimidation', 'stealth', 'survival'];

/** Animal Trainer: mature skill increase replaced by Performance (the type's skill unless chosen) */
export function getPerformanceInsteadOfMature(
    template: AnimalCompanionTemplate,
    choice?: AnimalCompanionData['performanceInsteadOfMature']
): NonNullable<AnimalCompanionData['performanceInsteadOfMature']> {
    if (choice && MATURE_SKILLS.includes(choice)) return choice;
    return MATURE_SKILLS.find(skill => skill === template.skill) ?? 'intimidation';
}

/** Skill increases of a specialization (Animal Trainer: one of them becomes Performance legendary) */
export function getSpecializationSkillIncreases(id: CompanionSpecialization): CompanionSkill[] {
    return Object.keys(COMPANION_SPECIALIZATIONS[id]?.skills ?? {}) as CompanionSkill[];
}

/** Animal Trainer: the specialization skill increase replaced by Performance (the first unless chosen) */
export function getPerformanceInsteadOfSpecialization(id: CompanionSpecialization, choice?: string): CompanionSkill | undefined {
    const increases = getSpecializationSkillIncreases(id);
    return increases.find(skill => skill === choice) ?? increases[0];
}

// Animal Trainer's advanced maneuver, gained when mature (Mature Trained Companion) instead of the type's
export const MESMERIZING_PERFORMANCE: PetAbility = {
    id: 'ac-mesmerizing-performance',
    name: 'Mesmerizing Performance',
    nameIt: 'Esibizione Ipnotica',
    description: 'Requirements: the companion\'s last action was a successful Performance check to Perform. It maintains its performance to captivate a single target within 30 feet that witnessed it; the target attempts a Will save.\nSuccess: unaffected and temporarily immune for 1 hour.\nFailure: fascinated by the companion for its next action, then temporarily immune for 1 hour.\nCritical failure: fascinated for 1 round and can\'t use reactions while fascinated.',
    descriptionIt: 'Requisiti: l\'ultima azione del compagno è stata una prova di Esibizione riuscita per Esibirsi. Prosegue l\'esibizione per affascinare un singolo bersaglio entro 9 m che l\'ha vista; il bersaglio effettua un tiro salvezza su Volontà.\nSuccesso: non subisce effetti ed è temporaneamente immune per 1 ora.\nFallimento: è Affascinato dal compagno per la sua azione successiva, poi temporaneamente immune per 1 ora.\nFallimento critico: è Affascinato per 1 round e non può usare reazioni finché resta Affascinato.',
    type: 'action',
    actionCost: 1
};
const RANK_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const higherRank = (a: Proficiency, b: Proficiency): Proficiency =>
    RANK_ORDER.indexOf(a) >= RANK_ORDER.indexOf(b) ? a : b;

/**
 * Companion skill ranks (Player Core): young trained in Acrobatics, Athletics and the type's skill;
 * mature trained in Intimidation, Stealth and Survival (expert in the type's skill); nimble expert in
 * Acrobatics, savage in Athletics; then the specializations.
 */
export function getAnimalCompanionSkillRanks(
    template: AnimalCompanionTemplate,
    stage: AnimalCompanionStage = 'young',
    options?: CompanionSpecializationOptions
): Record<CompanionSkill, Proficiency> {
    const ranks = Object.fromEntries(COMPANION_SKILLS.map(id => [id, 'untrained'])) as Record<CompanionSkill, Proficiency>;
    const raise = (id: CompanionSkill, rank: Proficiency) => { ranks[id] = higherRank(ranks[id], rank); };

    // Animal Trainer (Dedication, Mature Trained, Splendid and Specialized Companion): Performance
    // replaces the type's skill and one increase at each step
    const trained = !!options?.trainedAnimal;

    raise('acrobatics', 'trained');
    raise('athletics', 'trained');
    raise(trained ? 'performance' : template.skill, 'trained');
    if (stage !== 'young') {
        const replaced = trained ? getPerformanceInsteadOfMature(template, options?.performanceInsteadOfMature) : undefined;
        for (const skill of MATURE_SKILLS) if (skill !== replaced) raise(skill, 'trained');
        raise(trained ? 'performance' : template.skill, 'expert');
    }
    const stageSkill = getCompanionStageRules(stage).expertSkill;
    // Splendid Companion: Performance master instead of Acrobatics (nimble) or Athletics (savage)
    if (stageSkill) raise(trained ? 'performance' : stageSkill, trained ? 'master' : 'expert');

    validSpecializations(options).forEach((id, index) => {
        const skillRules = COMPANION_SPECIALIZATIONS[id].skills ?? {};
        // Specialized Companion (Animal Trainer): one skill increase becomes Performance legendary
        const replaced = trained && index === 0
            ? getPerformanceInsteadOfSpecialization(id, options?.performanceInsteadOfSpecialization)
            : undefined;
        if (replaced) raise('performance', 'legendary');
        for (const skill of Object.keys(skillRules) as CompanionSkill[]) {
            if (skill === replaced) continue;
            const increase = skillRules[skill];
            const fromType = !trained && skill === template.skill && ranks[skill] === 'expert';
            raise(skill, increase === 'master' || fromType ? 'master' : 'expert');
        }
    });
    return ranks;
}

/**
 * Animal companion max HP: type Hit Points + (6 + its Constitution modifier) per level (Player Core)
 */
export function getAnimalCompanionMaxHP(
    template: AnimalCompanionTemplate,
    level: number,
    stage: AnimalCompanionStage = 'young',
    options?: CompanionSpecializationOptions
): number {
    const companionLevel = Math.max(1, level);
    const specializations = validSpecializations(options);
    let bonus = 0;
    if (specializations.some(id => COMPANION_SPECIALIZATIONS[id].bonusHP)) bonus += specializationBonusHP(companionLevel);
    // Auspice: 5 more as a celestial or fiend
    if (specializations.includes('auspice') && (options?.auspiceTrait === 'celestial' || options?.auspiceTrait === 'fiend')) bonus += 5;
    return template.startingHP + (6 + getAnimalCompanionAttributes(template, stage, options).con) * companionLevel + bonus;
}

/** Young sizes the player can pick: the type's options; a Small megafauna can also start Medium */
export function getAnimalCompanionSizeOptions(template: AnimalCompanionTemplate, megafauna = false): PetSize[] | undefined {
    if (template.sizeOptions) return template.sizeOptions;
    return megafauna && template.size === 'small' ? ['small', 'medium'] : undefined;
}

/** Young size of a companion: the player's pick when the type allows it, else the type's size */
export function getAnimalCompanionBaseSize(template: AnimalCompanionTemplate, baseSize?: PetSize, megafauna = false): PetSize {
    return baseSize && getAnimalCompanionSizeOptions(template, megafauna)?.includes(baseSize) ? baseSize : template.size;
}

/**
 * Animal companion combat statistics (Player Core). The companion's level equals the master's.
 * Trained in unarmed attacks and unarmored defense; Perception and saves trained, expert from mature.
 * A specialized companion (first specialization) is expert in unarmed attacks, master in Perception
 * and saves, deals three damage dice and doubles its additional damage.
 */
export function computeAnimalCompanionCombat(
    template: AnimalCompanionTemplate,
    level: number,
    stage: AnimalCompanionStage = 'young',
    baseSize?: PetSize,
    options?: CompanionSpecializationOptions
): PetCombat & { maxHP: number; attributes: PetAttributes } {
    const companionLevel = Math.max(1, level);
    const fixed = template.fixedRanks;  // Custom "other companion": ranks fixed by its definition, no stage progression
    const withoutLevel = options?.proficiencyWithoutLevel;
    if (fixed) { stage = 'young'; options = { ...options, specializations: [], specialized: false }; }
    const rules = getCompanionStageRules(stage);
    const attributes = getAnimalCompanionAttributes(template, stage, options);
    const specializations = validSpecializations(options);
    const specialized = isSpecialized(options, stage);
    const specializationRules = specializations.map(id => COMPANION_SPECIALIZATIONS[id]);

    let size = getAnimalCompanionBaseSize(template, baseSize, options?.megafauna);
    for (let i = 0; i < rules.sizeIncreases; i++) size = growSize(size);
    if (options?.gigantic) size = 'huge';

    const rank: Proficiency = specialized ? 'master' : rules.perceptionAndSaves;
    const fortitudeRank = fixed?.fortitude ?? specializationRules.find(r => r.fortitude)?.fortitude ?? rank;
    const defenseRank = fixed?.unarmored ?? specializationRules.find(r => r.unarmoredDefense)?.unarmoredDefense ?? 'trained';
    const attackRank: Proficiency = fixed?.unarmed ?? (specialized ? 'expert' : 'trained');
    const attackBonus = options?.strikeProficiencyBonus ?? getProficiencyBonusForRank(attackRank, companionLevel, withoutLevel);
    const damageDice = specialized ? 3 : rules.damageDice;
    const extraDamage = specialized ? rules.extraDamage * 2 : rules.extraDamage;

    // Racer: +10-foot status bonus to the chosen Speed (land unless the companion has the other one)
    let speed: Speed = { ...template.speed };
    if (specializations.includes('peerless-mascot')) {
        // Climb and swim equal to land; all equal to the highest Speed if one was greater
        const highest = Math.max(speed.land, ...(['fly', 'swim', 'climb', 'burrow'] as const).map(type => speed[type] ?? 0));
        speed = { ...speed, land: highest, climb: highest, swim: highest };
    }
    if (specializations.includes('auspice')) {
        speed = { ...speed, fly: Math.max(speed.fly ?? 0, speed.land) };
    }
    // Night Terror only gives a fly Speed to a mount without one; set before Racer, so Racer can pick it
    const nightTerrorFlight = !!options?.nightTerror && !speed.fly;
    if (nightTerrorFlight) speed = { ...speed, fly: speed.land };
    let racerLand = 0;
    if (specializations.includes('racer')) {
        const racerSpeed = options?.racerSpeed && options.racerSpeed !== 'land' && speed[options.racerSpeed]
            ? options.racerSpeed : 'land';
        speed = { ...speed, [racerSpeed]: (speed[racerSpeed] ?? 0) + 10 };
        if (racerSpeed === 'land') racerLand = 10;
    }
    // Two status bonuses to the same Speed do not add up
    if (options?.statusSpeedBonus) speed = { ...speed, land: speed.land + Math.max(0, options.statusSpeedBonus - racerLand) };
    // Night Terror's flight stays equal to the land Speed when Racer or a consumed soul raise that one
    if (nightTerrorFlight) speed = { ...speed, fly: Math.max(speed.fly ?? 0, speed.land) };
    // The circumstance bonus of the dark comes last: it adds to the status ones
    if (options?.nightTerror && options.inDarkness && speed.fly) speed = { ...speed, fly: speed.fly + 10 };
    const nightTerrorManeuver = !!options?.nightTerror && !nightTerrorFlight;

    return {
        level: companionLevel,
        stage,
        size,
        maxHP: getAnimalCompanionMaxHP(template, companionLevel, stage, options),
        armorClass: 10 + attributes.dex + getProficiencyBonusForRank(defenseRank, companionLevel, withoutLevel),
        perception: petCheck(fixed?.perception ?? rank, attributes.wis, companionLevel, withoutLevel),
        saves: {
            fortitude: petCheck(fortitudeRank, attributes.con, companionLevel, withoutLevel),
            reflex: petCheck(fixed?.reflex ?? rank, attributes.dex, companionLevel, withoutLevel),
            will: petCheck(fixed?.will ?? rank, attributes.wis, companionLevel, withoutLevel),
        },
        attacks: [
            ...template.attacks.map(attack =>
                buildPetAttack(
                    attack.name === options?.boostedAttack ? { ...attack, die: nextDamageDie(attack.die) ?? attack.die } : attack,
                    attributes, attackBonus, damageDice, extraDamage, { magical: rules.magical, specialized }
                )
            ),
            ...(template.maneuverAttack && knowsTypeManeuver(stage, options?.trainedAnimal) ? [buildManeuverAttack(template.maneuverAttack, attributes, attackBonus, specialized, rules.magical)] : []),
        ],
        skills: Object.entries(fixed ? {} : getAnimalCompanionSkillRanks(template, stage, options))
            .filter(([, rank]) => rank !== 'untrained')
            .map(([id, rank]) => {
                const definition = skillDefinitions.find(skill => skill.id === id);
                const ability = definition?.ability ?? (id.endsWith('-lore') ? 'int' : 'str');
                // Lore skills: 'warfare-lore' -> "Warfare Lore" / "Sapienza (Guerra)"
                const name = definition?.name ?? id.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
                const check = petCheck(rank, attributes[ability], companionLevel, withoutLevel);
                const maneuvering = id === 'acrobatics' && nightTerrorManeuver && !!options?.maneuveringInFlight;
                return {
                    id: id as CompanionSkill,
                    name,
                    nameIt: definition?.nameIt ?? getLoreNameIt(name) ?? name,
                    ...check,
                    ...(maneuvering ? { modifier: check.modifier + 2, condition: 'pets.animal.skillToManeuver' } : {}),
                };
            }),
        speed,
        nightTerrorManeuver,
        attributes,
        attackRank,
        defenseRank,
    };
}

export type EidolonAttributes = EidolonTemplate['attributes'];
export type EidolonAbilityBoosts = NonNullable<EidolonData['abilityBoosts']>;

/** Levels at which the eidolon gains four ability boosts (Secrets of Magic) */
export const EIDOLON_BOOST_LEVELS = [5, 10, 15, 20];
export const EIDOLON_BOOSTS_PER_LEVEL = 4;

/** Level of Eidolon Transcendence: one attribute modifier of the eidolon rises by 1 */
export const EIDOLON_TRANSCENDENCE_LEVEL = 17;

/** Old stored eidolons used the single 'phantom' template (the anger phantom abilities) */
const EIDOLON_TEMPLATE_ALIASES: Record<string, string> = { phantom: 'anger-phantom' };

/**
 * Modifications to an eidolon's statistics from the summoner's evolution feats, link cantrips and toggles
 * (resolved by utils/eidolonFeats). All fields optional.
 */
export interface EidolonFeatEffects {
    /** Added to the land Speed (Alacritous Action +10, Evolution Surge +20) */
    speedBonus?: number;
    swimSpeed?: boolean;
    /** Fixed swim Speed (water elemental: 25 ft) */
    swimValue?: number;
    burrowSpeed?: boolean;
    flySpeed?: boolean;
    sizeOverride?: PetSize;
    reach?: number;
    /** Shrink Down: the smallest size it can reach (Tiny with Miniaturize) and the size chosen while it is in use */
    shrinkMin?: PetSize;
    shrinkTo?: PetSize;
    /** Weighty Impact: the attack chosen to gain the other trait between shove and trip */
    weightyImpact?: { attack?: 0 | 1 };
    senses?: string[];
    /** Resistances as text ("fire 4", "physical 5") */
    resistances?: string[];
    /** Circumstance bonus to Perception (Ever-Vigilant Senses) */
    perceptionBonus?: number;
    /** Status bonus to AC / to all saves (reinforce eidolon, Spell-Repelling Form while it applies) */
    acBonus?: number;
    saveBonus?: number;
    /** Status bonus to damage per weapon damage die (boost eidolon) */
    damagePerDie?: number;
    /** Changes to the starting unarmed attacks (0 primary, 1 secondary) */
    attackChanges?: Array<{ index: number; damageType?: string; addTraits?: string[] }>;
    /** Traits on every unarmed attack, Ranged Combatant's included (elemental core: the element) */
    unarmedTraits?: string[];
    /** Ranged Combatant: damage type of the extra ranged unarmed attack */
    rangedAttackType?: string;
    /** Reminders that don't change a number (Nimble Form MAP, Twin Juggernauts, ...) */
    notes?: string[];
}

export interface EidolonOptions {
    proficiencyWithoutLevel?: boolean;
    keyAttribute?: EidolonKeyAttribute;
    transcendenceBoost?: EidolonAttribute;
    primaryDamageType?: string;
    primaryTrait?: string;
    secondaryDamageType?: string;
    /** Starting size chosen by the player; only a size of the type counts */
    size?: PetSize;
    effects?: EidolonFeatEffects;
    /** The eidolon of a Summoner Dedication (summonerDedication.getArchetypeEidolon) */
    archetype?: ArchetypeEidolon;
}

/**
 * What the eidolon of a Summoner Dedication has in place of the class progressions (Impossible Magic p. 91): the key attribute
 * starts at +3 (+4 from 5th level), no transcendence, the summoner's own Perception and save ranks.
 */
export interface ArchetypeEidolon {
    attacks: Proficiency;
    defense: Proficiency;
    perception: Proficiency;
    fortitude: Proficiency;
    reflex: Proficiency;
    will: Proficiency;
    specializationDamage: number;
    /** Initial Eidolon Ability: the only eidolon ability of the archetype */
    initialAbility: boolean;
}

/** Attribute array of the type for the chosen key attribute (Strength by default) */
export function getEidolonBaseAttributes(template: EidolonTemplate, keyAttribute: EidolonKeyAttribute = 'str'): EidolonAttributes {
    if (keyAttribute === 'dex') return { ...(template.dexArray ?? { str: 2, dex: 4, ...template.fixedAttributes }) };
    return { ...template.attributes };
}

/** AC item bonus and Dexterity cap: Strength key +2 / cap 3, Dexterity key +1 / cap 4 (Impossible Magic) */
export function getEidolonDefenseArray(keyAttribute: EidolonKeyAttribute = 'str', template?: EidolonTemplate): { acBonus: number; dexCap: number } {
    // Custom eidolons carry the defense of their two types
    if (template?.custom) return keyAttribute === 'dex' && template.dexDefense ? template.dexDefense : { acBonus: template.acBonus, dexCap: template.dexCap };
    return keyAttribute === 'dex' ? { acBonus: 1, dexCap: 4 } : { acBonus: 2, dexCap: 3 };
}

/**
 * Eidolon attribute modifiers at a given level: the array of its type for the key attribute plus the
 * ability boosts of 5th, 10th, 15th and 20th level up to that level. A boost raises a modifier by 1, or
 * by half (two boosts for +1) once it is +4 or higher (score 18+). Boosts above the level are ignored.
 * From the 17th level the Eidolon Transcendence attribute rises by 1.
 */
export function getEidolonAttributes(
    template: EidolonTemplate,
    level: number,
    boosts: EidolonAbilityBoosts = {},
    options: Pick<EidolonOptions, 'keyAttribute' | 'transcendenceBoost' | 'archetype'> = {}
): EidolonAttributes {
    const attributes = getEidolonBaseAttributes(template, options.keyAttribute);
    // Summoner Dedication: «your eidolon starts with a +3», which at 5th level increases to +4 before the boosts
    if (options.archetype && level < 5) attributes[options.keyAttribute ?? 'str'] -= 1;
    const partial: Partial<Record<EidolonAttribute, boolean>> = {};
    for (const boostLevel of EIDOLON_BOOST_LEVELS) {
        if (boostLevel > level) break;
        // One boost per attribute at each level
        for (const attribute of [...new Set(boosts[boostLevel] ?? [])]) {
            if (!(attribute in attributes)) continue;
            if (attributes[attribute] < 4) {
                attributes[attribute] += 1;
            } else if (partial[attribute]) {
                attributes[attribute] += 1;
                partial[attribute] = false;
            } else {
                partial[attribute] = true;
            }
        }
    }
    if (level >= EIDOLON_TRANSCENDENCE_LEVEL && !options.archetype && options.transcendenceBoost && options.transcendenceBoost in attributes) {
        attributes[options.transcendenceBoost] += 1;
    }
    return attributes;
}

/**
 * Eidolon combat statistics (Impossible Magic). The eidolon's level equals the summoner's;
 * proficiency ranks follow the summoner progressions in classAbilityProgressions.
 * AC = 10 + min(Dex, array cap) + array AC bonus + unarmored defense proficiency.
 */
export function computeEidolonCombat(
    template: EidolonTemplate,
    level: number,
    boosts: EidolonAbilityBoosts = {},
    options: EidolonOptions = {}
): PetCombat {
    const eidolonLevel = Math.max(1, level);
    const withoutLevel = options.proficiencyWithoutLevel;
    const effects = options.effects ?? {};
    const rankAt = (progressionId: string): Proficiency =>
        getProgressionValue<Proficiency>(progressionId, eidolonLevel) ?? 'trained';
    const own = options.archetype;
    const attackRank = own?.attacks ?? rankAt('eidolon-unarmed-attacks');
    const specializationDamage = own ? own.specializationDamage : getProgressionValue<Partial<Record<Proficiency, number>>>(
        'eidolon-weapon-specialization', eidolonLevel
    )?.[attackRank] ?? 0;
    const attributes = getEidolonAttributes(template, eidolonLevel, boosts, options);
    const attackBonus = getProficiencyBonusForRank(attackRank, eidolonLevel, withoutLevel);
    const defense = getEidolonDefenseArray(options.keyAttribute, template);
    const saveBonus = effects.saveBonus ?? 0;

    const startingAttacks = template.attacks.map((base, index) => {
        let attack: PetAttackTemplate = { ...base, traits: [...base.traits] };
        if (index === 0) {
            if (options.primaryDamageType) attack.damageType = options.primaryDamageType;
            if (options.primaryTrait) attack.traits = [options.primaryTrait];
        } else if (options.secondaryDamageType) {
            attack.damageType = options.secondaryDamageType;
        }
        for (const change of effects.attackChanges ?? []) {
            if (change.index !== index) continue;
            attack = {
                ...attack,
                damageType: change.damageType ?? attack.damageType,
                traits: [...attack.traits, ...(change.addTraits ?? []).filter(trait => !attack.traits.includes(trait))],
            };
        }
        const unarmedTraits = (effects.unarmedTraits ?? []).filter(trait => !attack.traits.includes(trait));
        return unarmedTraits.length ? { ...attack, traits: [...attack.traits, ...unarmedTraits] } : attack;
    });

    // Weighty Impact: an attack with shove or trip gains the other one too (the chosen attack, otherwise the first that qualifies)
    const weightyEligible = startingAttacks.flatMap((attack, index) => (WEIGHTY_TRAITS.some(trait => attack.traits.includes(trait)) ? [index] : []));
    if (effects.weightyImpact) {
        const chosen = effects.weightyImpact.attack;
        const index = chosen !== undefined && weightyEligible.includes(chosen) ? chosen : weightyEligible[0];
        const attack = index === undefined ? undefined : startingAttacks[index];
        if (attack) attack.traits = [...attack.traits, ...WEIGHTY_TRAITS.filter(trait => !attack.traits.includes(trait))];
    }

    const attacks = startingAttacks.map(attack =>
        buildPetAttack(attack, attributes, attackBonus, 1, specializationDamage + (effects.damagePerDie ?? 0)));

    // Size: the one chosen among those of the type, a size feat, then Shrink Down (only to a smaller size, down to its minimum)
    const startingSize: PetSize = template.sizes?.find(size => size === options.size) ?? template.size;
    const fullSize = effects.sizeOverride ?? startingSize;
    const shrinkSizes = effects.shrinkMin ? SIZE_ORDER.slice(SIZE_ORDER.indexOf(effects.shrinkMin), SIZE_ORDER.indexOf(fullSize)) : [];
    const shrunk = shrinkSizes.find(size => size === effects.shrinkTo);
    // Shrunk reach: 5 feet, 10 when a Huge eidolon (Towering Size) shrinks to Large, 0 when Tiny
    const shrunkReach = shrunk === 'tiny' ? 0 : shrunk === 'large' && fullSize === 'huge' ? 10 : 5;

    // Ranged Combatant: 1d4 ranged unarmed attack (Dexterity to hit, propulsive adds half Strength to damage)
    if (effects.rangedAttackType) {
        const propulsive = attributes.str > 0 ? Math.floor(attributes.str / 2) : attributes.str;
        attacks.push({
            name: 'Ranged Attack',
            nameIt: 'Attacco a distanza',
            actionCost: 1,
            attackBonus: attributes.dex + attackBonus,
            damage: formatDamage(1, 'd4', propulsive + specializationDamage + (effects.damagePerDie ?? 0)),
            damageType: effects.rangedAttackType,
            traits: ['magical', 'propulsive', 'range-increment-30', ...(effects.unarmedTraits ?? [])],
        });
    }

    const land = template.speed.land + (effects.speedBonus ?? 0);
    const speed: Speed = { ...template.speed, land };
    if (effects.swimSpeed) speed.swim = Math.max(speed.swim ?? 0, Math.min(land, 25));
    if (effects.swimValue) speed.swim = Math.max(speed.swim ?? 0, effects.swimValue);
    if (effects.burrowSpeed) speed.burrow = Math.max(speed.burrow ?? 0, 15);
    if (effects.flySpeed) speed.fly = Math.max(speed.fly ?? 0, land);

    return {
        level: eidolonLevel,
        size: shrunk ?? fullSize,
        shrinkSizes,
        weightyEligible: effects.weightyImpact ? weightyEligible : [],
        armorClass: 10 + Math.min(attributes.dex, defense.dexCap) + defense.acBonus
            + getProficiencyBonusForRank(own?.defense ?? rankAt('eidolon-unarmored-defense'), eidolonLevel, withoutLevel) + (effects.acBonus ?? 0),
        perception: petCheck(own?.perception ?? rankAt('eidolon-perception'), attributes.wis, eidolonLevel, withoutLevel, effects.perceptionBonus ?? 0),
        saves: {
            fortitude: petCheck(own?.fortitude ?? rankAt('eidolon-fortitude'), attributes.con, eidolonLevel, withoutLevel, saveBonus),
            reflex: petCheck(own?.reflex ?? rankAt('eidolon-reflex'), attributes.dex, eidolonLevel, withoutLevel, saveBonus),
            will: petCheck(own?.will ?? rankAt('eidolon-will'), attributes.wis, eidolonLevel, withoutLevel, saveBonus),
        },
        attacks,
        speed,
        senses: [...template.senses, ...(effects.senses ?? [])],
        resistances: effects.resistances,
        reach: shrunk ? shrunkReach : effects.reach,
        notes: effects.notes,
    };
}

// ============ Utility Functions ============

/**
 * Stored data of a new animal companion (petStats recomputes it from the template on display)
 */
export function calculateAnimalCompanionStats(
    template: AnimalCompanionTemplate,
    masterLevel: number,
    stage: AnimalCompanionStage = 'young',  // Companions start as young
    proficiencyWithoutLevel?: boolean
): Omit<AnimalCompanionData, 'companionType'> {
    const combat = computeAnimalCompanionCombat(template, masterLevel, stage, undefined, { proficiencyWithoutLevel });

    return {
        size: combat.size,
        level: combat.level,
        stage,
        hitPoints: {
            current: combat.maxHP,
            max: combat.maxHP
        },
        armorClass: combat.armorClass,
        attacks: combat.attacks,
        specialAbilities: getAnimalCompanionAbilities(template, stage),
        perception: combat.perception.modifier,
        Fortitude: combat.saves.fortitude.rank,
        reflex: combat.saves.reflex.rank,
        will: combat.saves.will.rank,
        speed: combat.speed
    };
}

/**
 * Stored data of a new eidolon (petStats recomputes it from the template on display)
 */
export function calculateEidolonStats(
    template: EidolonTemplate,
    summonerLevel: number,
    keyAttribute: EidolonKeyAttribute = 'str',
    proficiencyWithoutLevel?: boolean
): Omit<EidolonData, 'type'> {
    const combat = computeEidolonCombat(template, summonerLevel, {}, { keyAttribute, proficiencyWithoutLevel });

    return {
        size: template.size,
        level: combat.level,
        // The summoner and the eidolon share a single Hit Point pool (Secrets of Magic):
        // petStats reads it from the summoner, nothing is tracked on the eidolon
        hitPoints: {
            current: 0,
            max: 0
        },
        sharesHP: true,
        armorClass: combat.armorClass,
        attacks: combat.attacks,
        selectedEvolutions: [],
        abilityBoosts: {},
        perception: combat.perception.modifier,
        saves: {
            fortitude: combat.saves.fortitude.rank,
            reflex: combat.saves.reflex.rank,
            will: combat.saves.will.rank
        },
        speed: combat.speed,
        actTogetherUsed: false,
        keyAttribute
    };
}

/**
 * Create a new familiar pet
 */
export function createFamiliar(name: string, selectedAbilities: string[] = [], customFamiliarId?: string, abilityChoices?: Record<string, string[]>): Pet {
    // Specific familiar of the Custom Pack: required abilities, specials and awarded abilities come with it
    const custom = getCustomFamiliarById(customFamiliarId);
    const kit = custom ? getCustomFamiliarKit(custom) : undefined;
    // A Custom Pack familiar may still require one of the abilities that are not in the rules: it is kept apart, with a warning
    const split = splitFamiliarSelection(kit ? [...new Set([...kit.selected, ...selectedAbilities])] : selectedAbilities);
    return {
        id: generateId(),
        name,
        type: 'familiar',
        data: {
            abilities: kit ? [...kit.abilities] : [], // only the ones the catalogue does not have
            selectedAbilities: split.selected, // The panel enforces the daily limit (leshy abilities sit outside it)
            ...(split.unrecognized.length ? { unrecognizedAbilities: split.unrecognized } : {}),
            ...(abilityChoices && Object.keys(abilityChoices).length ? { abilityChoices } : {}),
            ...(custom ? { customFamiliarId: custom.id } : {})
        } as FamiliarData
    };
}

/**
 * Create a new animal companion pet
 */
export function createAnimalCompanion(
    name: string,
    templateId: string,
    masterLevel: number,
    proficiencyWithoutLevel?: boolean
): Pet {
    const template = getAnimalCompanionById(templateId);
    if (!template) {
        throw new Error(`Animal companion template "${templateId}" not found`);
    }

    const stats = calculateAnimalCompanionStats(template, masterLevel, 'young', proficiencyWithoutLevel);

    return {
        id: generateId(),
        name,
        type: 'animal-companion',
        data: {
            companionType: templateId,
            ...stats
        } as AnimalCompanionData
    };
}

/**
 * Create a new eidolon pet
 */
export function createEidolon(
    name: string,
    templateId: string,
    summonerLevel: number,
    keyAttribute: EidolonKeyAttribute = 'str',
    proficiencyWithoutLevel?: boolean
): Pet {
    const template = getEidolonById(templateId);
    if (!template) {
        throw new Error(`Eidolon template "${templateId}" not found`);
    }

    const stats = calculateEidolonStats(template, summonerLevel, keyAttribute, proficiencyWithoutLevel);

    return {
        id: generateId(),
        name,
        type: 'eidolon',
        data: {
            type: template.id,
            ...stats
        } as EidolonData
    };
}

// ============ Getters ============

/** Familiar and master abilities, one per file of the Foundry pack (data/familiarCatalog.ts) */
export function getFamiliarAbilities(): PetAbility[] {
    return getFamiliarCatalog();
}

/** Official companion types plus the Custom Pack ones (animal companions and "other" companions) */
export function getAnimalCompanionTemplates(): AnimalCompanionTemplate[] {
    return [...animalCompanionTemplates, ...getCustomAnimalCompanionTemplates()];
}

export function getEidolonTemplates(): EidolonTemplate[] {
    return [...eidolonTemplates, ...getCustomEidolonTemplates()];
}

export function getAnimalCompanionById(id: string): AnimalCompanionTemplate | undefined {
    return animalCompanionTemplates.find(t => t.id === id) ?? getCustomAnimalCompanionTemplates().find(t => t.id === id);
}

export function getEidolonById(id: string): EidolonTemplate | undefined {
    const resolved = EIDOLON_TEMPLATE_ALIASES[id] ?? id;
    return eidolonTemplates.find(t => t.id === resolved) ?? getCustomEidolonTemplates().find(t => t.id === resolved);
}

/** Eidolon abilities available at the given level (initial 1, symbiosis 7, transcendence 17) */
export function getEidolonAbilities(template: EidolonTemplate, level: number): PetAbility[] {
    return template.abilities.filter(ability => (ability.minLevel ?? 1) <= level);
}
