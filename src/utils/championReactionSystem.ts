/**
 * Champion Reaction System (Remaster, Player Core 2)
 *
 * A Champion's cause decides the reaction they gain at level 1:
 * - Justice: Retributive Strike
 * - Liberation: Liberating Step
 * - Redemption: Glimpse of Redemption
 * - Desecration: Selfish Shield
 * - Obedience: Iron Command
 * - Grandeur: Flash of Grandeur
 * - Iniquity: Destructive Vengeance
 * Relentless Reaction (9th) and Exalted Reaction (11th) are class features of the cause, not feats.
 * The cause is the builder's `classSpecializationId` (Foundry _id of the cause, or the older `cause_*` ids).
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { lookupBySpecialization } from './specializationKeys';
// Possesso con effetto: attivo e di livello <= quello del PG (invariante del builder)
import { characterHasEffectiveFeatId as hasActiveFeat } from './featIdMatch';

// ============================================
// CHAMPION REACTION DATA TYPES
// ============================================

export type ChampionCause = 'justice' | 'liberation' | 'redemption' | 'desecration' | 'obedience' | 'grandeur' | 'iniquity';
export type ChampionReactionType = 'retributive-strike' | 'liberating-step' | 'glimpse-of-redemption' | 'selfish-shield' | 'iron-command' | 'flash-of-grandeur' | 'destructive-vengeance';

export interface ChampionReaction {
    id: ChampionReactionType;
    cause: ChampionCause;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    trigger: string;
    triggerIt: string;
    effects: string[]; // Array of effect descriptions
    effectsIt: string[];
}

// ============================================
// CHAMPION REACTION DEFINITIONS
// ============================================

export const CHAMPION_REACTIONS: Record<ChampionReactionType, ChampionReaction> = {
    'retributive-strike': {
        id: 'retributive-strike',
        cause: 'justice',
        name: 'Retributive Strike',
        nameIt: 'Colpo Punitivo',
        description: 'You protect your ally and strike your enemy.',
        descriptionIt: 'Proteggi il tuo alleato e colpisci il tuo nemico.',
        trigger: "An enemy damages your ally, and both are in your champion's aura.",
        triggerIt: 'Un nemico danneggia il tuo alleato ed entrambi sono nella tua aura del campione.',
        effects: [
            'The ally gains resistance to all damage against the triggering damage equal to 2 + your level',
            'If the enemy is within reach, make a melee Strike against it',
            'Relentless Reaction (9th): if the Strike hits, the target takes persistent spirit damage equal to your Charisma modifier',
            'Exalted Reaction (11th): each ally in the aura with the target in melee reach can spend a reaction to Strike it with a -5 penalty',
        ],
        effectsIt: [
            "L'alleato ottiene resistenza a tutti i danni contro il danno scatenante pari a 2 + il tuo livello",
            'Se il nemico è a portata, fai un Colpo in mischia contro di esso',
            'Reazione Implacabile (9°): se il Colpo va a segno, il bersaglio subisce danni spirituali persistenti pari al tuo modificatore di Carisma',
            "Reazione Esaltata (11°): ogni alleato nell'aura con il bersaglio a portata di mischia può spendere una reazione per colpirlo con penalità -5",
        ],
    },
    'liberating-step': {
        id: 'liberating-step',
        cause: 'liberation',
        name: 'Liberating Step',
        nameIt: 'Passo Liberatore',
        description: 'You free an ally from restraint.',
        descriptionIt: 'Liberi un alleato da una costrizione.',
        trigger: "An enemy damages, grabs or restrains your ally, and both are in your champion's aura.",
        triggerIt: 'Un nemico danneggia, afferra o immobilizza il tuo alleato ed entrambi sono nella tua aura del campione.',
        effects: [
            'If the trigger was damage, the ally gains resistance to all damage against the triggering damage equal to 2 + your level',
            'The ally can try to break free of effects that grab, restrain, immobilize or paralyze them (new save or a free Escape)',
            'If the ally can move, they can Step as a free action',
            'Relentless Reaction (9th): an enemy that was holding your ally takes persistent spirit damage equal to your Charisma modifier',
        ],
        effectsIt: [
            "Se lo scatenante era un danno, l'alleato ottiene resistenza a tutti i danni contro il danno scatenante pari a 2 + il tuo livello",
            "L'alleato può tentare di liberarsi da effetti che lo afferrano, immobilizzano o paralizzano (nuovo tiro salvezza o Fuga gratuita)",
            "Se può muoversi, l'alleato può fare un Passo come azione gratuita",
            'Reazione Implacabile (9°): un nemico che tratteneva il tuo alleato subisce danni spirituali persistenti pari al tuo modificatore di Carisma',
        ],
    },
    'glimpse-of-redemption': {
        id: 'glimpse-of-redemption',
        cause: 'redemption',
        name: 'Glimpse of Redemption',
        nameIt: 'Barlume di Redenzione',
        description: "Your enemy hesitates under the weight of sin as visions of redemption play in their mind's eye.",
        descriptionIt: 'Il tuo nemico esita sotto il peso del peccato mentre visioni di redenzione gli scorrono nella mente.',
        trigger: "An enemy damages your ally, and both are in your champion's aura.",
        triggerIt: 'Un nemico danneggia il tuo alleato ed entrambi sono nella tua aura del campione.',
        effects: [
            'The enemy chooses to repent or refuse (mindless enemies refuse)',
            'Repent: the ally is unharmed by the triggering damage',
            'Refuse: the ally gains resistance to all damage against the triggering damage equal to 2 + your level, and the enemy becomes enfeebled 2 until the end of its next turn',
            'Relentless Reaction (9th): if the enemy refuses, it takes persistent spirit damage equal to your Charisma modifier',
        ],
        effectsIt: [
            'Il nemico sceglie se pentirsi o rifiutare (i nemici privi di mente rifiutano)',
            "Pentimento: l'alleato non subisce il danno scatenante",
            'Rifiuto: l\'alleato ottiene resistenza a tutti i danni contro il danno scatenante pari a 2 + il tuo livello e il nemico diventa Infiacchito 2 fino alla fine del suo prossimo turno',
            'Reazione Implacabile (9°): se il nemico rifiuta, subisce danni spirituali persistenti pari al tuo modificatore di Carisma',
        ],
    },
    'selfish-shield': {
        id: 'selfish-shield',
        cause: 'desecration',
        name: 'Selfish Shield',
        nameIt: 'Scudo Egoista',
        description: 'Your self-interest keeps you safe.',
        descriptionIt: 'Il tuo egoismo ti tiene al sicuro.',
        trigger: "An enemy in your champion's aura damages you.",
        triggerIt: 'Un nemico nella tua aura del campione ti danneggia.',
        effects: [
            'You gain resistance to the triggering damage equal to 2 + half your level, regardless of damage type',
            'Your Strikes against the triggering creature deal 1 extra spirit damage until the end of your next turn (2 at 9th level, 3 at 16th)',
            'Relentless Reaction (9th): with Charisma +3 or more, the resistance equals your Charisma modifier + half your level',
            'Exalted Reaction (11th): each enemy in the aura takes a -1 status penalty to attack rolls against you until the start of your next turn',
        ],
        effectsIt: [
            'Ottieni resistenza al danno scatenante pari a 2 + metà del tuo livello, a prescindere dal tipo di danno',
            'I tuoi Colpi contro la creatura scatenante infliggono 1 danno spirituale extra fino alla fine del tuo prossimo turno (2 al 9° livello, 3 al 16°)',
            'Reazione Implacabile (9°): con Carisma +3 o più, la resistenza è pari al tuo modificatore di Carisma + metà del tuo livello',
            "Reazione Esaltata (11°): ogni nemico nell'aura subisce penalità di stato -1 ai tiri per colpire contro di te fino all'inizio del tuo prossimo turno",
        ],
    },
    'iron-command': {
        id: 'iron-command',
        cause: 'obedience',
        name: 'Iron Command',
        nameIt: 'Comando di Ferro',
        description: 'You put an impertinent foe who dared harm you in their proper place.',
        descriptionIt: 'Rimetti al suo posto un nemico impertinente che ha osato ferirti.',
        trigger: "An enemy in your champion's aura damages you.",
        triggerIt: 'Un nemico nella tua aura del campione ti danneggia.',
        effects: [
            'The enemy chooses: Kneel (it falls prone as a free action) or Refuse (it takes 1d6 mental damage, 2d6 at 5th, 3d6 at 9th, 4d6 at 12th, 5d6 at 16th, 6d6 at 19th)',
            'Either way, your Strikes against it deal 1 extra spirit damage until the end of your next turn (2 at 9th level, 3 at 16th)',
            'Relentless Reaction (9th): if the enemy refuses, it takes persistent spirit damage equal to your Charisma modifier',
        ],
        effectsIt: [
            'Il nemico sceglie: Inginocchiarsi (cade Prono come azione gratuita) o Rifiutare (subisce 1d6 danni mentali, 2d6 al 5°, 3d6 al 9°, 4d6 al 12°, 5d6 al 16°, 6d6 al 19°)',
            'In entrambi i casi i tuoi Colpi contro di esso infliggono 1 danno spirituale extra fino alla fine del tuo prossimo turno (2 al 9° livello, 3 al 16°)',
            'Reazione Implacabile (9°): se il nemico rifiuta, subisce danni spirituali persistenti pari al tuo modificatore di Carisma',
        ],
    },
    'flash-of-grandeur': {
        id: 'flash-of-grandeur',
        cause: 'grandeur',
        name: 'Flash of Grandeur',
        nameIt: 'Lampo di Grandiosità',
        description: 'Imperious divine light flashes out from you to surround your foe.',
        descriptionIt: 'Una luce divina imperiosa scaturisce da te e avvolge il tuo nemico.',
        trigger: "An enemy damages your ally, and both are in your champion's aura.",
        triggerIt: 'Un nemico danneggia il tuo alleato ed entrambi sono nella tua aura del campione.',
        effects: [
            'The ally gains resistance to all damage against the triggering damage equal to 2 + your level',
            'Until the end of your next turn, the attacker is affected by revealing light',
            'Relentless Reaction (9th): the enemy also takes persistent spirit damage equal to your Charisma modifier, and cannot recover from it while affected by the revealing light',
            "Exalted Reaction (11th): each other enemy in your champion's aura is affected by revealing light for 1 round",
        ],
        effectsIt: [
            "L'alleato ottiene resistenza a tutti i danni contro il danno scatenante pari a 2 + il tuo livello",
            "Fino alla fine del tuo prossimo turno, l'attaccante è influenzato da luce rivelatrice",
            'Reazione Implacabile (9°): il nemico subisce anche danni spirituali persistenti pari al tuo modificatore di Carisma e non può recuperare da essi finché è influenzato dalla luce rivelatrice',
            "Reazione Esaltata (11°): ogni altro nemico nell'aura del campione è influenzato da luce rivelatrice per 1 round",
        ],
    },
    'destructive-vengeance': {
        id: 'destructive-vengeance',
        cause: 'iniquity',
        name: 'Destructive Vengeance',
        nameIt: 'Vendetta Distruttiva',
        description: 'Bloodshed begets bloodshed as you drag your enemy toward oblivion.',
        descriptionIt: "Lo spargimento di sangue genera altro sangue mentre trascini il tuo nemico verso l'oblio.",
        trigger: "An enemy in your champion's aura damages you.",
        triggerIt: 'Un nemico nella tua aura del campione ti danneggia.',
        effects: [
            'You take extra damage and deal the same amount of spirit damage to the triggering enemy: 1d6, 2d6 at 5th, 3d6 at 9th, 4d6 at 12th, 5d6 at 16th, 6d6 at 19th',
            'Until the end of your next turn, your Strikes against the triggering creature deal 2 extra spirit damage (4 at 9th level, 6 at 16th)',
            'Relentless Reaction (9th): an enemy damaged by the reaction also takes persistent spirit damage equal to your Charisma modifier',
            "Exalted Reaction (11th): each other enemy in your champion's aura takes half the damage you deal to the triggering enemy",
        ],
        effectsIt: [
            'Subisci danni extra e infliggi la stessa quantità di danni spirituali al nemico scatenante: 1d6, 2d6 al 5°, 3d6 al 9°, 4d6 al 12°, 5d6 al 16°, 6d6 al 19°',
            'Fino alla fine del tuo prossimo turno, i tuoi Colpi contro la creatura scatenante infliggono 2 danni spirituali extra (4 al 9° livello, 6 al 16°)',
            'Reazione Implacabile (9°): un nemico danneggiato dalla reazione subisce anche danni spirituali persistenti pari al tuo modificatore di Carisma',
            "Reazione Esaltata (11°): ogni altro nemico nell'aura del campione subisce metà del danno che infliggi al nemico scatenante",
        ],
    },
};

// ============================================
// CAUSE DATA
// ============================================

export interface ChampionCauseData {
    id: ChampionCause;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    reactionType: ChampionReactionType;
}

export const CHAMPION_CAUSES: Record<ChampionCause, ChampionCauseData> = {
    'justice': {
        id: 'justice',
        name: 'Justice',
        nameIt: 'Giustizia',
        description: "In your deity's name you seek justice, following the law and punishing those who transgress it.",
        descriptionIt: 'Nel nome della tua divinità cerchi giustizia, seguendo la legge e punendo chi la infrange.',
        reactionType: 'retributive-strike',
    },
    'liberation': {
        id: 'liberation',
        name: 'Liberation',
        nameIt: 'Liberazione',
        description: 'You will see all people free from bondage and prohibitions.',
        descriptionIt: 'Vuoi vedere tutte le persone libere da schiavitù e divieti.',
        reactionType: 'liberating-step',
    },
    'redemption': {
        id: 'redemption',
        name: 'Redemption',
        nameIt: 'Redenzione',
        description: 'Yearning for all to live in harmony, you make every attempt to redeem those others might slay or dismiss.',
        descriptionIt: 'Desideroso che tutti vivano in armonia, fai ogni tentativo per redimere chi altri ucciderebbero o scarterebbero.',
        reactionType: 'glimpse-of-redemption',
    },
    'desecration': {
        id: 'desecration',
        name: 'Desecration',
        nameIt: 'Dissacrazione',
        description: 'You always take what pleases you, no matter who it hurts, and you spread a malign influence across all you touch.',
        descriptionIt: 'Prendi sempre ciò che ti aggrada, a prescindere da chi ferisce, e diffondi un influsso maligno su tutto ciò che tocchi.',
        reactionType: 'selfish-shield',
    },
    'obedience': {
        id: 'obedience',
        name: 'Obedience',
        nameIt: 'Obbedienza',
        description: 'Society is ordered with good reason, and people should conduct themselves as appropriate for their proper place.',
        descriptionIt: 'La società è ordinata per una buona ragione e le persone devono comportarsi come si addice al loro posto.',
        reactionType: 'iron-command',
    },
    'grandeur': {
        id: 'grandeur',
        name: 'Grandeur',
        nameIt: 'Grandiosità',
        description: 'The glowing grandeur of the immaculate celestial realms inspires you, and you exhort their virtues to bring humility to the denizens of other grim worlds.',
        descriptionIt: 'La luminosa grandiosità dei reami celesti immacolati ti ispira, ed esorti le loro virtù per portare umiltà agli abitanti di altri mondi cupi.',
        reactionType: 'flash-of-grandeur',
    },
    'iniquity': {
        id: 'iniquity',
        name: 'Iniquity',
        nameIt: 'Iniquità',
        description: "You're dishonorable, dishonest, and committed to breaking the false hopes of kindness.",
        descriptionIt: 'Sei privo di onore, disonesto e deciso a infrangere le false speranze della gentilezza.',
        reactionType: 'destructive-vengeance',
    },
};

// ============================================
// HELPER FUNCTIONS
// ============================================

const FOUNDRY_CAUSE_IDS: Record<string, ChampionCause> = {
    'peEXunfbSD8WcMFk': 'justice',
    'FCoMFUsth4xB4veC': 'liberation',
    'UyuwFp0jQqYL2AdF': 'redemption',
    '8YIA0jh64Ecz0TG6': 'desecration',
    'HiIvez0TqESbleB5': 'obedience',
    'h1NGH4TVeBljftni': 'grandeur',
    'EQ6DVIQHAUXUhY6Y': 'iniquity',
};

/**
 * Get the Champion's cause from the selected specialization (null without a Champion or without a cause).
 * Accepts Foundry ids, the older `cause_*` builder ids and the legacy paladin/liberator/redeemer/tyrant ids.
 */
export function getChampionCause(character: Character): ChampionCause | null {
    if (!character.classId || character.classId !== getClassIdByName('Champion')) return null;
    const table: Record<string, ChampionCause> = {
        ...FOUNDRY_CAUSE_IDS,
        justice: 'justice', liberation: 'liberation', redemption: 'redemption', desecration: 'desecration', obedience: 'obedience', grandeur: 'grandeur', iniquity: 'iniquity',
        paladin: 'justice', liberator: 'liberation', redeemer: 'redemption', tyrant: 'desecration',
    };
    return lookupBySpecialization(character, table) ?? null;
}

/**
 * Get the Champion's reaction type based on their cause
 */
export function getChampionReactionType(character: Character): ChampionReactionType | null {
    const cause = getChampionCause(character);
    if (!cause) return null;

    return CHAMPION_CAUSES[cause].reactionType;
}

/**
 * Get the Champion's reaction data
 */
export function getChampionReaction(character: Character): ChampionReaction | null {
    const reactionType = getChampionReactionType(character);
    if (!reactionType) return null;

    return CHAMPION_REACTIONS[reactionType];
}

/**
 * Check if the character has a Champion reaction available
 */
export function hasChampionReaction(character: Character): boolean {
    return getChampionReaction(character) !== null;
}

/**
 * Get the number of times per round a Champion can use their reaction
 * Base: 1 use per round
 * Can be increased with feats (e.g., Exalted Reaction at level 11 adds +1 use)
 */
export function getChampionReactionUses(character: Character): number {
    if (!hasChampionReaction(character)) return 0;

    return 1; // A reaction: one use per round
}

/**
 * Check if the character has Exalted Reaction feat (Level 11)
 */
export function hasExaltedReaction(character: Character): boolean {
    return hasChampionReaction(character) && (character.level || 1) >= 11;
}

/**
 * Relentless Reaction (class feature of the cause, 9th level): adds the cause-specific
 * benefit to the champion's reaction (see CHAMPION_REACTIONS effects); it does not grant extra reactions.
 */
export function hasRelentlessReaction(character: Character): boolean {
    return hasChampionReaction(character) && (character.level || 1) >= 9;
}

/**
 * Check if the character has any reaction enhancement feat
 */
export function hasReactionEnhancement(character: Character): boolean {
    return hasExaltedReaction(character) || hasRelentlessReaction(character);
}

/**
 * Extra spirit damage on Strikes against the creature that triggered Selfish Shield / Iron Command
 * (1, 2 at 9th level, 3 at 16th level). 0 for the other causes.
 */
export function getReactionBonusDamage(character: Character): number {
    const type = getChampionReactionType(character);
    const level = character.level || 1;
    if (type === 'destructive-vengeance') return level >= 16 ? 6 : level >= 9 ? 4 : 2;
    if (type !== 'selfish-shield' && type !== 'iron-command') return 0;
    return level >= 16 ? 3 : level >= 9 ? 2 : 1;
}

/**
 * Relentless Reaction (9th level): persistent spirit damage equal to the Charisma modifier (0 below 9th level).
 */
export function getReactionPersistentDamage(character: Character): number {
    if (!hasRelentlessReaction(character)) return 0;
    const chaMod = Math.floor(((character.abilityScores?.cha ?? 10) - 10) / 2);
    return Math.max(chaMod, 0);
}

/**
 * Resistance granted by the champion's reaction (Player Core 2).
 * Ally-protecting reactions (and Selfish Shield's base): 2 + level for the ally; Selfish Shield: 2 + half level,
 * or with Relentless Reaction and Cha mod +3 or more: Cha mod + half level. Iron Command / Destructive Vengeance: 0.
 */
export function getReactionResistance(character: Character): number {
    const type = getChampionReactionType(character);
    const level = character.level || 1;
    if (!type) return 0;
    if (type === 'selfish-shield') {
        const chaMod = Math.floor(((character.abilityScores?.cha ?? 10) - 10) / 2);
        const half = Math.floor(level / 2);
        return hasRelentlessReaction(character) && chaMod >= 3 ? chaMod + half : 2 + half;
    }
    if (type === 'iron-command' || type === 'destructive-vengeance') return 0;
    return 2 + level;
}

/**
 * Check if the character can use their reaction on a specific target
 * Target must be within champion's aura
 */
export function canUseReactionOnTarget(character: Character, targetDistance: number): boolean {
    // Get aura radius
    const auraRadius = getChampionAuraRadius(character);
    if (auraRadius === 0) return false;

    // Target must be within aura
    return targetDistance <= auraRadius;
}

/**
 * Import aura radius calculation (will be implemented in championAuraSystem.ts)
 */
export function getChampionAuraRadius(character: Character): number {
    // Base aura radius is 15 feet
    let radius = 15;

    // Expand Aura feat (Level 6) doubles the radius to 30 feet
    if (hasExpandAura(character)) {
        radius = 30;
    }

    return radius;
}

/**
 * Check if the character has Expand Aura feat (Level 6)
 */
export function hasExpandAura(character: Character): boolean {
    return hasActiveFeat(character, 'expand-aura');
}

// ============================================
// AURA FEAT HELPERS
// ============================================

/**
 * Check if character has Aura of Courage (Level 4)
 */
export function hasAuraOfCourage(character: Character): boolean {
    return hasActiveFeat(character, 'aura-of-courage');
}

/**
 * Check if character has Aura of Despair (Level 4, Tyrant)
 */
export function hasAuraOfDespair(character: Character): boolean {
    return hasActiveFeat(character, 'aura-of-despair');
}

/**
 * Check if character has Aura of Faith (Level 4, Paladin)
 */
export function hasAuraOfFaith(character: Character): boolean {
    return hasActiveFeat(character, 'aura-of-faith');
}

/**
 * Check if character has Aura of Life (Level 4)
 */
export function hasAuraOfLife(character: Character): boolean {
    return hasActiveFeat(character, 'aura-of-life');
}

/**
 * Check if character has Aura of Righteousness (Level 12, Paladin)
 */
export function hasAuraOfRighteousness(character: Character): boolean {
    return hasActiveFeat(character, 'aura-of-righteousness');
}

/**
 * Check if character has Aura of Vengeance (Level 12, Tyrant)
 */
export function hasAuraOfVengeance(character: Character): boolean {
    return hasActiveFeat(character, 'aura-of-vengeance');
}

/**
 * Check if character has Aura of Determination (Level 12, Redeemer)
 */
export function hasAuraOfDetermination(character: Character): boolean {
    return hasActiveFeat(character, 'aura-of-determination');
}

/**
 * Check if character has Anchoring Aura (Level 12)
 */
export function hasAnchoringAura(character: Character): boolean {
    return hasActiveFeat(character, 'anchoring-aura');
}

/**
 * Get all Champion reaction data for display
 */
export function getChampionReactionDisplayData(character: Character): {
    cause: ChampionCauseData | null;
    reaction: ChampionReaction | null;
    uses: number;
    auraRadius: number;
    hasEnhancements: boolean;
} {
    const cause = getChampionCause(character);
    const reaction = getChampionReaction(character);
    const uses = getChampionReactionUses(character);
    const auraRadius = getChampionAuraRadius(character);
    const hasEnhancements = hasReactionEnhancement(character);

    return {
        cause: cause ? CHAMPION_CAUSES[cause] : null,
        reaction,
        uses,
        auraRadius,
        hasEnhancements,
    };
}
