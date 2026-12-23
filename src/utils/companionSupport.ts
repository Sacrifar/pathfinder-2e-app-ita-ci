/**
 * Support benefits of the animal companions on the character's Strikes (Player Core p. 206, Support: «You gain the benefits listed in the
 * companion type's Support Benefit entry», until the start of your next turn). The player ticks «the companion supports you» on a weapon card
 * (companionSupportState.ts); what it adds to a Strike depends on the type:
 * - «your Strikes … also deal … persistent damage» (bird, boar, scorpion, triceratops): damage of the Strike, a persistent roll, ×2 / ×3 on a critical hit;
 * - «the creature takes … damage from the [animal]» (bear, shark, riding drake): damage of the companion, a roll of its own, never multiplied by the
 *   Strike's critical hit;
 * - horse: circumstance bonus to a melee Strike's damage of twice the weapon damage dice, after moving (a jousting weapon: the trait's bonus +2 per die);
 * - the others (and the custom companions, whose benefit is free text): no number, a reminder under the tick and under the outcome of the Strike.
 * The conditions the sheet cannot know (the target is in the companion's reach, you are mounted) are written on the roll.
 */
import { getAnimalCompanionById } from '../data/pets';
import type { AnimalCompanionData, Character, Pet, PetAbility } from '../types/character';
import { classCompanionPets } from './classCompanionPets';
import { isNimbleOrSavage } from './companionStage';
import { calculateCompanionStats } from './companionStats';
import { isCompanionSupporting } from './companionSupportState';
import type { AnimalCompanionPet, PetCombatStats } from './petStats';
import type { OptionalRollModifier, OutcomeNote } from './situationalEffects';
import type { SourcedOutcomeNote } from './strikeOutcomeNotes';
import { hasJoustingTrait } from './weaponJousting';

interface Text { en: string; it: string }

export interface SupportCompanion {
    petId: string;
    /** The companion type's id; undefined for a custom type (its benefit is free text: no numbers) */
    typeId?: string;
    /** Nimble or savage: the dice of the benefit double (an indomitable megafauna companion keeps the base dice) */
    advanced: boolean;
    /** «Goring Tusks (Boar)»: the benefit's name and the companion's */
    label: Text;
    /** The benefit's full text */
    description: Text;
}

type DamageRule = { sides: number; type: string; requirement: Text; fromCompanion?: boolean; strikeTypes?: string[] };

const IN_REACH: Text = { en: 'target in the companion\'s reach', it: 'bersaglio nella portata del compagno' };

const DAMAGE: Record<string, DamageRule> = {
    bird: { sides: 4, type: 'bleed', requirement: { en: 'target the companion threatens', it: 'bersaglio minacciato dal compagno' } },
    boar: { sides: 6, type: 'bleed', requirement: IN_REACH },
    scorpion: { sides: 6, type: 'poison', requirement: IN_REACH },
    triceratops: { sides: 8, type: 'bleed', requirement: { en: 'Prone target in the companion\'s reach', it: 'bersaglio Prono nella portata del compagno' } },
    bear: { sides: 8, type: 'slashing', requirement: IN_REACH, fromCompanion: true },
    shark: { sides: 8, type: 'slashing', requirement: { en: 'target in the companion\'s reach, slashing or piercing damage', it: 'bersaglio nella portata del compagno, danni taglienti o perforanti' }, fromCompanion: true, strikeTypes: ['slashing', 'piercing'] },
    'riding-drake': { sides: 4, type: 'fire', requirement: { en: 'riding the companion, target in its reach', it: 'in sella al compagno, bersaglio nella sua portata' }, fromCompanion: true },
};

const HIT: OutcomeNote['outcomes'] = ['success', 'criticalSuccess'];
/** Benefits that hold whether the Strike hits or not (reactions, flanking, the horn's light) */
const ANY: OutcomeNote['outcomes'] = ['criticalSuccess', 'success', 'failure', 'criticalFailure'];
const reach = (en: string, it: string): Text => ({ en: `${en} (if it is in the companion's reach)`, it: `${it} (se è nella portata del compagno)` });
const threatened = (en: string, it: string): Text => ({ en: `${en} (if the companion threatens it)`, it: `${it} (se il compagno lo minaccia)` });

/** The reminders of the benefits that change no number, by companion type */
const NOTES: Record<string, Array<{ outcomes: OutcomeNote['outcomes']; text: Text }>> = {
    wolf: [
        { outcomes: ['success'], text: threatened('The target takes a -5-foot status penalty to its Speeds for 1 minute', 'Il bersaglio ha una penalità di status di -1,5 m alle Velocità per 1 minuto') },
        { outcomes: ['criticalSuccess'], text: threatened('The target takes a -10-foot status penalty to its Speeds for 1 minute', 'Il bersaglio ha una penalità di status di -3 m alle Velocità per 1 minuto') },
    ],
    bird: [{ outcomes: HIT, text: threatened('The target is dazzled until it removes the bleed', 'Il bersaglio è Abbagliato finché non elimina il sanguinamento') }],
    cat: [{ outcomes: HIT, text: reach('The target is off-guard until the end of your next turn', 'Il bersaglio è Impreparato fino alla fine del tuo prossimo turno') }],
    ape: [{ outcomes: HIT, text: reach('The target is frightened 1', 'Il bersaglio è Spaventato 1') }],
    tyrannosaurus: [{ outcomes: HIT, text: reach('The target is frightened 1', 'Il bersaglio è Spaventato 1') }],
    rhinoceros: [{ outcomes: HIT, text: reach('The first target you hit and damage is clumsy 1 until the end of your next turn', 'Il primo bersaglio che colpisci e danneggi è Maldestro 1 fino alla fine del tuo prossimo turno') }],
    'arboreal-sapling': [{ outcomes: HIT, text: reach('The first square the target moves into is difficult terrain', 'La prima casella in cui il bersaglio si muove è terreno difficile') }],
    badger: [{ outcomes: HIT, text: threatened('The target can\'t Step until it moves from its position', 'Il bersaglio non può Fare un Passo finché non si sposta') }],
    bat: [{ outcomes: HIT, text: reach('The target takes a -1 circumstance penalty to its attack rolls', 'Il bersaglio ha una penalità di circostanza di -1 ai tiri per colpire') }],
    crocodile: [{ outcomes: HIT, text: reach('The companion can latch onto the target', 'Il compagno può aggrapparsi al bersaglio') }],
    elephant: [{ outcomes: HIT, text: reach('The target takes a -4 status penalty to hearing-only Perception checks', 'Il bersaglio ha una penalità di status di -4 alle prove di Percezione basate solo sull\'udito') }],
    snake: [{ outcomes: ANY, text:{ en: 'Creatures the companion threatens can\'t use reactions triggered by your actions, unless their level is higher than yours', it: 'Le creature minacciate dal compagno non possono usare reazioni innescate dalle tue azioni, se il loro livello non supera il tuo' } }],
    dromaeosaur: [{ outcomes: ANY, text:{ en: 'For flanking, the companion counts as being in its space or an empty space within 10 feet of it', it: 'Per fiancheggiare, il compagno conta come se fosse nel suo spazio o in uno spazio libero entro 3 m' } }],
    unicorn: [{ outcomes: ANY, text:{ en: 'Within 10 feet of the horn\'s light, your Strikes are holy and have the benefits of a ghost touch rune', it: 'Entro 3 m, nella luce del corno, i tuoi Colpi sono sacri e hanno i benefici di una runa fantasma' } }],
};

/** «Goring Tusks (Boar)»; a benefit with no name of its own («Support Benefit»: unicorn, legacy megafauna) is the companion's name alone */
const supportLabel = (benefitName: string, who: string): string => (benefitName.includes(':') ? `${benefitName.replace(/^[^:]+:\s*/, '')} (${who})` : who);

function describe(pet: Pet, stats: PetCombatStats, benefit: PetAbility): SupportCompanion {
    const template = getAnimalCompanionById((pet.data as AnimalCompanionData).companionType);
    // A saved name is the player's choice, even when it matches the template.
    const name = pet.name.trim();
    const who = { en: name || template?.name || '', it: name || template?.nameIt || template?.name || '' };
    return {
        petId: pet.id,
        ...(template && !template.custom ? { typeId: template.id } : {}),
        advanced: isNimbleOrSavage(stats.stage),
        label: { en: supportLabel(benefit.name, who.en), it: supportLabel(benefit.nameIt || benefit.name, who.it) },
        description: { en: benefit.description, it: benefit.descriptionIt || benefit.description },
    };
}

/** The character's companions that can Support: the class companions and the animal companions of the sheet */
export function getSupportCompanions(character: Character): SupportCompanion[] {
    const pets = [...classCompanionPets(character), ...(character.pets ?? []).filter(pet => pet.type === 'animal-companion')];
    return pets.flatMap(pet => {
        const stats = calculateCompanionStats(pet as AnimalCompanionPet, character);
        const benefit = stats?.abilities.find(ability => ability.kind === 'support');
        return stats && benefit ? [describe(pet, stats, benefit)] : [];
    });
}

const activeSupports = (character: Character): SupportCompanion[] =>
    character.companionSupport?.length ? getSupportCompanions(character).filter(s => isCompanionSupporting(character, s.petId)) : [];

/** The reminders of one companion's benefit (empty when its whole effect is a roll or a tick); a type with neither gets its written benefit */
export function supportNotes(support: SupportCompanion): SourcedOutcomeNote[] {
    const type = support.typeId;
    const rolled = !!type && (type === 'horse' || !!DAMAGE[type]);
    const notes = (type ? NOTES[type] : undefined) ?? (rolled ? [] : [{ outcomes: HIT, text: support.description }]);
    return notes.map(note => ({ outcomes: note.outcomes, text: note.text.en, textIt: note.text.it, source: support.label.en, sourceIt: support.label.it }));
}

/** The reminders under the outcome of a Strike, for the supports that are on */
export function getSupportStrikeNotes(character: Character): SourcedOutcomeNote[] {
    return activeSupports(character).flatMap(supportNotes);
}

export interface SupportStrike {
    ranged: boolean;
    /** The weapon damage dice of the Strike (the weapon's own and striking's) */
    weaponDice: number;
    damageType?: string;
    traits: readonly string[];
}

const canDeal = (strike: SupportStrike, types: string[]): boolean =>
    types.includes(String(strike.damageType)) || strike.traits.some(trait => trait === 'modular' || types.some(type => trait === `versatile-${type[0]}`));

/** The rolls and ticks the supports that are on give to a Strike */
export function getCompanionSupportModifiers(character: Character, strike: SupportStrike): OptionalRollModifier[] {
    return activeSupports(character).flatMap((support): OptionalRollModifier[] => {
        const base: OptionalRollModifier = {
            id: `support:${support.petId}`, name: support.label.en, bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            source: support.label.en, sourceIt: support.label.it,
        };
        if (support.typeId === 'horse') {
            if (strike.ranged || strike.weaponDice <= 0) return [];
            const perDie = hasJoustingTrait([...strike.traits]) ? 3 : 2;
            return [{
                ...base, bonus: perDie * strike.weaponDice, bonusType: 'circumstance',
                reminderText: 'Mounted on the companion, and you moved 10 feet or more before this melee Strike',
                reminderTextIt: 'In sella al compagno, dopo esserti mosso di 3 m o più prima di questo Colpo in mischia',
            }];
        }
        const rule = support.typeId ? DAMAGE[support.typeId] : undefined;
        if (!rule || (rule.strikeTypes && !canDeal(strike, rule.strikeTypes))) return [];
        return [{
            ...base,
            persistentRoll: {
                base: `${support.advanced ? 2 : 1}d${rule.sides}`, multiplies: !rule.fromCompanion, damageType: rule.type,
                criticalOnly: false, nonCriticalOnly: false, requirement: rule.requirement, ...(rule.fromCompanion ? { fromCompanion: true } : {}),
            },
        }];
    });
}
