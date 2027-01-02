/**
 * Monk Stance System Utility Functions
 * Handles stance selection, activation, and stance-specific bonuses
 */

import type { IconName } from '../icons/names';
import { Character } from '@/types/character';
import { getFeats } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { STANCE_STRIKES, getStanceAcEffects, hasFeatNamed, setStrikeStance } from './grantedUnarmedStrikes';
import { activeFusion, fusionBlock, FUSE_ID, FUSE_TOGGLE, fusedStance, singleStanceBlock, type Fusion } from './fuseStance';
import { clearOtherStances, endStance } from './stanceState';
import { localizeSpellDamage } from './spellText';
// `hasFighterStance` = «a feat with this slug/_id is effective» (not limited to Fighter stances)
import { hasFighterStance } from './fighterStanceSystem';

/** Tipo di danno di una posizione per l'interfaccia: in italiano «perforante», «fuoco»…, in inglese invariato (tabella dei tipi di danno di spellText). */
export function localizeStanceDamageType(damageType: string, language: string): string {
    return localizeSpellDamage(damageType, language);
}

// ============================================
// STANCE TYPE DEFINITIONS
// ============================================

export interface StanceInfo {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    traits: string[];
    damageType: string;
    damageDice: string;
    abilities: StanceAbility[];
    level: number;
    movementBonus?: number;
    /** AC bonus the stance gives (from STANCE_STRIKES, the data getAC uses); the type is in `acBonusType` */
    acBonus?: number;
    acBonusType?: 'circumstance' | 'item' | 'status';
    /** Dexterity cap the stance sets (Mountain Stance +0) */
    dexCap?: number;
    /** Feet taken off every Speed (Mountain Stance 5) */
    speedPenalty?: number;
    acPenalty?: number;
    restrictions?: string[];
    restrictionsIt?: string[];
}

export interface StanceAbility {
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    actionCost?: number;
}

// ============================================
// ALL MONK STANCES
// ============================================

/**
 * Get all available Monk stances.
 * The static list below only supplies ids, names and icons: its descriptions, AC/movement/damage numbers were
 * not taken from the rules, so they are replaced by the real feat text (name, level, description) and, when the
 * sheet models the stance Strike (STANCE_STRIKES), by that Strike. Stances without a modelled Strike show none.
 */
/** AC numbers of a stance, from the same table the AC calculation reads (STANCE_STRIKES.ac), so they cannot diverge. */
function stanceAcFields(id: string): Pick<StanceInfo, 'acBonus' | 'acBonusType' | 'dexCap' | 'speedPenalty'> {
    const def = STANCE_STRIKES.find(x => x.toggle === `stance:${id}`);
    const ac = def?.ac;
    const type = ac?.item ? 'item' : ac?.circumstance ? 'circumstance' : ac?.status ? 'status' : undefined;
    return {
        acBonus: type ? ac![type] : undefined,
        acBonusType: type,
        dexCap: ac?.dexCap,
        speedPenalty: def?.speedPenalty,
    };
}

function fusionInfo(fusion: Fusion): StanceInfo {
    // Keep both Strikes in the description: the ordinary card has just one damage icon.
    const fields = fusion.parts.map(p => stanceAcFields(p.id)).filter(f => f.acBonus);
    const types = new Set(fields.map(f => f.acBonusType));
    return { ...fusion, damageDice: '', damageType: '', abilities: [],
        acBonus: fields.length ? [...types].reduce((sum, type) =>
            sum + Math.max(...fields.filter(f => f.acBonusType === type).map(f => f.acBonus ?? 0)), 0) : undefined,
        acBonusType: types.size === 1 ? fields[0].acBonusType : undefined,
        dexCap: fields.find(f => f.dexCap !== undefined)?.dexCap,
        speedPenalty: Math.max(...fusion.parts.map(p => p.def?.speedPenalty ?? 0)) };
}

export function getAllStances(character?: Character): StanceInfo[] {
    if (!realStancesCache) {
        const feats = getFeats();
        realStancesCache = rawStances().map(st => {
            const feat = feats.find(f => f.name.toLowerCase() === st.name.toLowerCase() && f.traits.includes('stance'))
                ?? feats.find(f => f.name.toLowerCase() === st.name.toLowerCase());
            const strike = STANCE_STRIKES.find(x => x.toggle === `stance:${st.id}`)?.strike;
            return {
                ...st,
                // Mountain Stance's summary was written from the rules text and is covered by monkStances.test.ts: keep it
                description: HAND_CHECKED_DESCRIPTIONS.has(st.id) ? st.description : feat?.description ?? '',
                descriptionIt: HAND_CHECKED_DESCRIPTIONS.has(st.id) ? st.descriptionIt : feat?.descriptionIt ?? feat?.description ?? '',
                level: feat?.level ?? st.level,
                damageDice: strike?.damage ?? '',
                damageType: (strike?.damageType ?? '') as StanceInfo['damageType'],
                ...stanceAcFields(st.id),
                acPenalty: undefined,
                movementBonus: undefined,
                abilities: [],
            };
        });
    }
    const fusion = character && fusedStance(character);
    return fusion ? [...realStancesCache, fusionInfo(fusion)] : realStancesCache;
}

const HAND_CHECKED_DESCRIPTIONS = new Set(['mountain-stance']);

let realStancesCache: StanceInfo[] | null = null;

function rawStances(): StanceInfo[] {
    return [
        // Traditional Animal Stances
        {
            id: 'wolf-stance',
            name: 'Wolf Stance',
            nameIt: 'Posizione del Lupo',
            description: 'You prowl and strike like a wolf. Your fist attacks deal 1d6 piercing damage, and your heel attacks deal 1d8 bludgeoning damage. While in this stance, you gain a +2 circumstance bonus to Intimidation checks.',
            descriptionIt: 'Si muovi e colpisci come un lupo. I tuoi attacchi con il pugno infliggono 1d6 danni perforanti e i tuoi attacchi con il tallone infliggono 1d8 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +2 ai tiri di Intimidazione.',
            traits: ['monk'],
            damageType: 'piercing',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Wolf Fang',
                    nameIt: 'Fauci del Lupo',
                    description: 'Make two fist Strikes. If both hit the same creature, combine their damage for purposes of resistances and weaknesses.',
                    descriptionIt: 'Effettua due attacchi con il pugno. Se entrambi colpiscono la stessa creatura, combina i loro danni per lo scopo di resistenze e debolezze.',
                },
            ],
            level: 1,
        },
        {
            id: 'tiger-stance',
            name: 'Tiger Stance',
            nameIt: 'Posizione della Tigre',
            description: 'You crouch and strike like a pouncing tiger. Your fist attacks deal 1d8 slashing damage. While in this stance, you gain a +2 circumstance bonus to Athletics checks to Climb.',
            descriptionIt: 'Ti accovacci e colpisci come una tigre che salta. I tuoi attacchi con il pugno infliggono 1d8 danni taglienti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +2 ai tiri di Atletica per Arrampicarsi.',
            traits: ['monk'],
            damageType: 'slashing',
            damageDice: '1d8',
            abilities: [
                {
                    name: 'Tiger Claw',
                    nameIt: 'Artiglio della Tigre',
                    description: 'Make two fist Strikes. If both hit the same target, that target becomes flat-footed until the start of your next turn.',
                    descriptionIt: 'Effettua due attacchi con il pugno. Se entrambi colpiscono lo stesso bersaglio, quel bersaglio diventa Impreparato fino all\'inizio del tuo prossimo turno.',
                },
            ],
            level: 1,
        },
        {
            id: 'crane-stance',
            name: 'Crane Stance',
            nameIt: 'Posizione della Gru',
            description: 'You adopt the balanced pose of the crane. You gain a +1 circumstance bonus to AC, but the only Strikes you can make are crane wing attacks (1d6 bludgeoning; agile, finesse, nonlethal, unarmed).',
            descriptionIt: "Adotti la postura bilanciata della gru. Ottieni un bonus di circostanza di +1 alla CA, ma gli unici Colpi che puoi effettuare sono gli attacchi con l'ala della gru (1d6 contundente; agile, accurata, non letale, disarmato).",
            traits: ['monk', 'stance'],
            damageType: 'bludgeoning',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Crane Flutter',
                    nameIt: "Battito d'Ali della Gru",
                    description: 'Make a fist Strike. You can use a Step action to move 5 feet.',
                    descriptionIt: 'Effettua un attacco con il pugno. Puoi usare un\'azione Passo per muoverti di 1,5 m.',
                },
            ],
            level: 1,
        },
        {
            id: 'dragon-stance',
            name: 'Dragon Stance',
            nameIt: 'Posizione del Drago',
            description: 'You stand like a dragon ready to unleash fury. Your fist attacks deal 1d8 bludgeoning damage. While in this stance, you gain a +2 circumstance bonus to Intimidation checks.',
            descriptionIt: 'Stai come un drago pronto a scatenare la furia. I tuoi attacchi con il pugno infliggono 1d8 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +2 ai tiri di Intimidazione.',
            traits: ['monk'],
            damageType: 'bludgeoning',
            damageDice: '1d8',
            abilities: [
                {
                    name: 'Dragon Breath',
                    nameIt: 'Respiro del Drago',
                    description: 'Make a fist Strike with a +2 circumstance bonus to damage.',
                    descriptionIt: 'Effettua un attacco con il pugno con un bonus circostanziale di +2 ai danni.',
                },
            ],
            level: 1,
        },
        {
            id: 'gorilla-stance',
            name: 'Gorilla Stance',
            nameIt: 'Posizione del Gorilla',
            description: 'You loom like a massive gorilla. Your fist attacks deal 1d8 bludgeoning damage. While in this stance, you gain a +2 circumstance bonus to Athletics checks to Force Open.',
            descriptionIt: 'Ti innalzi come un enorme gorilla. I tuoi attacchi con il pugno infliggono 1d8 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +2 ai tiri di Atletica per Forzare Aperture.',
            traits: ['monk'],
            damageType: 'bludgeoning',
            damageDice: '1d8',
            abilities: [
                {
                    name: 'Gorilla Slam',
                    nameIt: 'Schianto del Gorilla',
                    description: 'Make a fist Strike. On a critical hit, the target is moved 5 feet.',
                    descriptionIt: 'Effettua un attacco con il pugno. Su un colpo critico, il bersaglio viene spostato di 1,5 m.',
                },
            ],
            level: 1,
        },

        // Elemental Stances
        {
            id: 'flood-stance',
            name: 'Flood Stance',
            nameIt: 'Posizione dell\'Inondazione',
            description: 'You flow like rushing water. Your fist attacks deal 1d6 bludgeoning damage. While in this stance, you gain a +1 circumstance bonus to Fortitude saves against effects with the water trait.',
            descriptionIt: 'Scorri come acqua impetuosa. I tuoi attacchi con il pugno infliggono 1d6 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +1 ai tiri salvezza su Volontà contro gli effetti con il tratto acqua.',
            traits: ['monk', 'water'],
            damageType: 'bludgeoning',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Water Step',
                    nameIt: 'Passo sull\'Acqua',
                    description: 'Make a fist Strike. You can Step into any space adjacent to water.',
                    descriptionIt: 'Effettua un attacco con il pugno. Puoi fare un Passo in qualsiasi spazio adiacente all\'acqua.',
                },
            ],
            level: 1,
        },
        {
            id: 'rain-of-embers-stance',
            name: 'Rain of Embers Stance',
            nameIt: 'Posizione della Pioggia di Braci',
            description: 'You flicker like dying flames. Your fist attacks deal 1d6 fire damage. While in this stance, you can use the Burning Brand activity.',
            descriptionIt: 'Tremiti come fiamme morenti. I tuoi attacchi con il pugno infliggono 1d6 danni da fuoco. Mentre sei in questa posizione, puoi usare l\'attività Marchio Ardente.',
            traits: ['monk', 'fire'],
            damageType: 'slashing',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Ember Spark',
                    nameIt: 'Scintilla di Brace',
                    description: 'Make a fist Strike. On a critical hit, the target takes 1d6 persistent fire damage.',
                    descriptionIt: 'Effettua un attacco con il pugno. Su un colpo critico, il bersaglio subisce 1d6 danni persistenti da fuoco.',
                },
            ],
            level: 1,
        },
        {
            id: 'stoked-flame-stance',
            name: 'Stoked Flame Stance',
            nameIt: 'Posizione della Fiamma Alimentata',
            description: 'You burn with inner fire. Your fist attacks deal 1d8 fire damage. While in this stance, you gain fire resistance equal to half your level.',
            descriptionIt: 'Ardi di fuoco interiore. I tuoi attacchi con il pugno infliggono 1d8 danni da fuoco. Mentre sei in questa posizione, guadagni resistenza al fuoco pari alla metà del tuo livello.',
            traits: ['monk', 'fire'],
            damageType: 'slashing',
            damageDice: '1d8',
            abilities: [
                {
                    name: 'Burning Palm',
                    nameIt: 'Palmo Ardente',
                    description: 'Make a fist Strike. On a hit, the target takes 1d6 fire damage.',
                    descriptionIt: 'Effettua un attacco con il pugno. Su un colpo, il bersaglio subisce 1d6 danni da fuoco.',
                },
            ],
            level: 1,
        },

        // Special Stances
        {
            id: 'mountain-stance',
            name: 'Mountain Stance',
            nameIt: 'Posizione della Montagna',
            description: 'While unarmored and touching the ground, you can only make Falling Stone Strikes (1d8 bludgeoning). You gain a +4 item bonus to AC, a Dexterity cap of +0, and a +2 circumstance bonus to defenses against Reposition, Shove, Trip, and other forced movement. All your Speeds are reduced by 5 feet.',
            descriptionIt: 'Mentre sei senza armatura e a contatto con il suolo, puoi effettuare solo Colpi Pietra Cadente (1d8 contundenti). Ottieni un bonus di oggetto di +4 alla CA, un limite di Destrezza di +0 e un bonus di circostanza di +2 alle difese contro Riposizionare, Spingere, Sbilanciare e altri effetti di movimento forzato. Tutte le tue Velocità sono ridotte di 1,5 m.',
            traits: ['monk', 'stance'],
            damageType: 'bludgeoning',
            damageDice: '1d8',
            abilities: [
                {
                    name: 'Mountain Block',
                    nameIt: 'Blocco della Montagna',
                    description: 'Gain a +2 circumstance bonus to AC until the start of your next turn.',
                    descriptionIt: 'Guadagni un bonus circostanziale di +2 alla CA fino all\'inizio del tuo prossimo turno.',
                },
            ],
            level: 1,
        },
        {
            id: 'monastic-archer-stance',
            name: 'Monastic Archer Stance',
            nameIt: 'Posizione dell\'Arciere Monastico',
            description: 'You prepare to fire arrows with martial precision. While in this stance, you can make ki strikes with a bow.',
            descriptionIt: 'Ti prepari a scoccare frecce con precisione marziale. Mentre sei in questa posizione, puoi fare colpi ki con un arco.',
            traits: ['monk', 'archery'],
            damageType: 'piercing',
            damageDice: '1d8',
            abilities: [
                {
                    name: 'Archer\'s Flurry',
                    nameIt: 'Frenesia dell\'Arciere',
                    description: 'Make two bow Strikes. If you have ki, you can spend 1 ki to make a third Strike.',
                    descriptionIt: 'Effettua due attacchi con l\'arco. Se hai ki, puoi spendere 1 ki per fare un terzo attacco.',
                },
            ],
            level: 1,
        },
        {
            id: 'reflective-ripple-stance',
            name: 'Reflective Ripple Stance',
            nameIt: 'Posizione dell\'Onda Riflessa',
            description: 'You move like a reflective pool. Your fist attacks deal 1d6 bludgeoning damage. While in this stance, you gain a +1 circumstance bonus to Reflex saves.',
            descriptionIt: 'Ti muovi come uno specchio d\'acqua. I tuoi attacchi con il pugno infliggono 1d6 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +1 ai tiri di Riflesso.',
            traits: ['monk'],
            damageType: 'bludgeoning',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Rippling Reflection',
                    nameIt: 'Riflesso dell\'Onda',
                    description: 'Make a fist Strike. You gain a +1 circumstance bonus to AC until the start of your next turn.',
                    descriptionIt: 'Effettua un attacco con il pugno. Guadagni un bonus circostanziale di +1 alla CA fino all\'inizio del tuo prossimo turno.',
                },
            ],
            level: 1,
        },

        // Flow Stances
        {
            id: 'rushing-goat-stance',
            name: 'Rushing Goat Stance',
            nameIt: 'Posizione della Capra Impetuosa',
            description: 'You dart like a mountain goat. Your fist attacks deal 1d6 bludgeoning damage. While in this stance, you gain a +5-foot status bonus to your Speed.',
            descriptionIt: 'Ti muovi rapidamente come una capra di montagna. I tuoi attacchi con il pugno infliggono 1d6 danni contundenti. Mentre sei in questa posizione, guadagni un bonus di status di +1,5 m alla tua Velocità.',
            traits: ['monk'],
            damageType: 'bludgeoning',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Goat Rush',
                    nameIt: 'Impeto della Capra',
                    description: 'Make a fist Strike. You can Step twice.',
                    descriptionIt: 'Effettua un attacco con il pugno. Puoi fare un Passo due volte.',
                },
            ],
            level: 1,
            movementBonus: 5,
        },
        {
            id: 'twisting-petal-stance',
            name: 'Twisting Petal Stance',
            nameIt: 'Posizione del Petalo Contorto',
            description: 'You twist like falling petals. Your fist attacks deal 1d4 bludgeoning damage. While in this stance, you gain a +1 circumstance bonus to AC.',
            descriptionIt: 'Ti contorti come petali cadenti. I tuoi attacchi con il pugno infliggono 1d4 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +1 alla CA.',
            traits: ['monk', 'stance'],
            damageType: 'bludgeoning',
            damageDice: '1d4',
            abilities: [
                {
                    name: 'Petal Storm',
                    nameIt: 'Tempesta di Petali',
                    description: 'Make two fist Strikes. If both hit, you can Step.',
                    descriptionIt: 'Effettua due attacchi con il pugno. Se entrambi colpiscono, puoi fare un Passo.',
                },
            ],
            level: 1,
        },
        {
            id: 'stumbling-stance',
            name: 'Stumbling Stance',
            nameIt: 'Posizione Barcollante',
            description: 'You move unpredictably. Your fist attacks deal 1d6 bludgeoning damage. While in this stance, you gain a +2 circumstance bonus to Deception checks.',
            descriptionIt: 'Ti muovi in modo imprevedibile. I tuoi attacchi con il pugno infliggono 1d6 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +2 ai tiri di Inganno.',
            traits: ['monk'],
            damageType: 'bludgeoning',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Confusing Jab',
                    nameIt: 'Stoccata Confusiva',
                    description: 'Make a fist Strike. The target is flat-footed until the start of your next turn.',
                    descriptionIt: 'Effettua un attacco con il pugno. Il bersaglio è Impreparato fino all\'inizio del tuo prossimo turno.',
                },
            ],
            level: 1,
        },

        // Higher Level Stances
        {
            id: 'waterfowl-stance',
            name: 'Waterfowl Stance',
            nameIt: 'Posizione del Volatile Acquatico',
            description: 'You glide over water like a duck. Your fist attacks deal 1d6 bludgeoning damage. While in this stance, you can walk on liquids.',
            descriptionIt: 'Planerai sull\'acqua come un\'anatra. I tuoi attacchi con il pugno infliggono 1d6 danni contundenti. Mentre sei in questa posizione, puoi camminare sui liquidi.',
            traits: ['monk', 'water'],
            damageType: 'bludgeoning',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Waterfowl Glide',
                    nameIt: 'Planata del Volatile Acquatico',
                    description: 'You can walk on liquids at full speed.',
                    descriptionIt: 'Puoi camminare sui liquidi a Velocità completa.',
                },
            ],
            level: 2,
        },
        {
            id: 'shooting-stars-stance',
            name: 'Shooting Stars Stance',
            nameIt: 'Posizione delle Stelle Cadenti',
            description: 'You leap like shooting stars. Your fist attacks deal 1d6 fire damage. While in this stance, you can Leap as a free action once per turn.',
            descriptionIt: 'Salti come stelle cadenti. I tuoi attacchi con il pugno infliggono 1d6 danni da fuoco. Mentre sei in questa posizione, puoi fare un Balzo come azione gratuita una volta per turno.',
            traits: ['monk', 'fire'],
            damageType: 'slashing',
            damageDice: '1d6',
            abilities: [
                {
                    name: 'Star Leap',
                    nameIt: 'Balzo della Stella',
                    description: 'Leap up to half your Speed as a free action.',
                    descriptionIt: 'Salta fino a metà della tua Velocità come azione gratuita.',
                },
            ],
            level: 2,
            movementBonus: 10,
        },
        {
            id: 'kaiju-stance',
            name: 'Kaiju Stance',
            nameIt: 'Posizione Kaiju',
            description: 'You tower like a giant monster. Your fist attacks deal 1d10 bludgeoning damage. While in this stance, you gain a +2 circumstance bonus to Intimidation checks and can use weapons one size larger.',
            descriptionIt: 'Ti erigi come un mostro gigante. I tuoi attacchi con il pugno infliggono 1d10 danni contundenti. Mentre sei in questa posizione, guadagni un bonus circostanziale di +2 ai tiri di Intimidazione e puoi usare armi di una taglia più grande.',
            traits: ['monk', 'stance'],
            damageType: 'bludgeoning',
            damageDice: '1d10',
            abilities: [
                {
                    name: 'Titanic Slam',
                    nameIt: 'Schianto Titanico',
                    description: 'Make a fist Strike. On a critical hit, push the target 10 feet.',
                    descriptionIt: 'Effettua un attacco con il pugno. Su un colpo critico, spingi il bersaglio di 3 m.',
                },
            ],
            level: 8,
        },
        // Altre posizioni del Monaco (talenti di classe con tratto stance): nomi e livelli segnaposto, testo e Colpo
        // vengono dal talento / da STANCE_STRIKES in getAllStances()
        ...([
            ['cobra-stance', 'Cobra Stance', 'Posizione del Cobra', 4],
            ['peafowl-stance', 'Peafowl Stance', 'Posizione del Pavone', 4],
            ['asp-stance', 'Asp Stance', "Posizione dell'Aspide", 6],
            ['ironblood-stance', 'Ironblood Stance', 'Posizione del Sangue di Ferro', 8],
            ['jellyfish-stance', 'Jellyfish Stance', 'Posizione della Medusa', 8],
            ['tangled-forest-stance', 'Tangled Forest Stance', 'Posizione della Foresta Intricata', 8],
            ['whirling-blade-stance', 'Whirling Blade Stance', 'Posizione della Lama Vorticosa', 14],
            ['vitality-manipulating-stance', 'Vitality-Manipulating Stance', 'Posizione che Manipola la Vitalità', 20],
        ] as const).map(([id, name, nameIt, level]): StanceInfo => ({
            id, name, nameIt, description: '', descriptionIt: '', traits: ['monk', 'stance'],
            damageType: '', damageDice: '', abilities: [], level,
        })),
    ];
}

/**
 * Get stance by ID
 */
export function getStanceById(stanceId: string): StanceInfo | null {
    const allStances = getAllStances();
    return allStances.find(s => s.id === stanceId) || null;
}

/**
 * Get stances available for character level
 */
export function getAvailableStances(character: Character): StanceInfo[] {
    const allStances = getAllStances(character);
    return allStances.filter(stance => isStanceUsable(character, stance));
}

/** A stance can be entered only with the feat that grants it (Monk class feat or Martial Artist archetype) at the character's level. */
export function isStanceUsable(character: Character, stance: StanceInfo): boolean {
    return !monkStanceBlock(character, stance);
}

export function monkStanceBlock(character: Character, stance: StanceInfo) {
    if (stance.id === FUSE_ID) {
        const fusion = fusedStance(character);
        return fusion ? fusionBlock(character, fusion) : 'monk.requiresStances';
    }
    if (stance.level > character.level || !hasFeatNamed(character, stance.name)) return 'monk.requiresFeat';
    return singleStanceBlock(character, stance.id);
}

// ============================================
// STANCE STATE MANAGEMENT
// ============================================

/**
 * Get the currently active stance
 */
export function getActiveStance(character: Character): StanceInfo | null {
    const fusion = activeFusion(character);
    if (fusion) return fusionInfo(fusion);
    const stanceId = character.activeMonkStance?.stanceId;
    // A saved stance whose feat is not effective now (level lowered, Free Archetype off) is ignored, never cleared (QA 01-07)
    if (!stanceId || !hasFighterStance(character, stanceId)) return null;
    return getStanceById(stanceId);
}

/**
 * Check if character has an active stance
 */
export function hasActiveStance(character: Character): boolean {
    if (character.activeMonkStance?.stanceId === FUSE_ID) return !!activeFusion(character);
    return character.activeMonkStance !== undefined &&
           character.activeMonkStance !== null &&
           character.activeMonkStance.stanceId !== undefined &&
           hasFighterStance(character, character.activeMonkStance.stanceId);
}

/**
 * Activate a stance - returns updated character
 */
export function activateStance(character: Character, stanceId: string): Character {
    if (stanceId === FUSE_ID) return setStrikeStance(character, FUSE_TOGGLE, true);
    const stance = getStanceById(stanceId);
    if (!stance || singleStanceBlock(character, stanceId)) return character;

    return {
        ...clearOtherStances(character, stance.id),
        activeMonkStance: {
            stanceId: stance.id,
            stanceName: stance.name,
            stanceNameIt: stance.nameIt,
            startedAt: new Date().toISOString(),
        },
        updatedAt: new Date().toISOString(),
    };
}

/**
 * Deactivate current stance - returns updated character
 */
export function deactivateStance(character: Character): Character {
    if (!character.activeMonkStance) return character;

    return {
        ...endStance(character, character.activeMonkStance.stanceId),
        updatedAt: new Date().toISOString(),
    };
}

/**
 * Switch to a different stance
 */
export function switchStance(character: Character, newStanceId: string): Character {
    // activateStance checks entry requirements before it clears the old stance.
    return activateStance(character, newStanceId);
}

// ============================================
// STANCE BONUSES
// ============================================

/**
 * Get AC bonus from active stance
 */
export function getStanceACBonus(character: Character): number {
    const stance = getActiveStance(character);
    if (!stance) return 0;

    let bonus = stance.acBonus || 0;

    // Apply penalties
    if (stance.acPenalty) {
        bonus -= stance.acPenalty;
    }

    return bonus;
}

/**
 * Get movement bonus from active stance
 */
export function getStanceMovementBonus(character: Character): number {
    const stance = getActiveStance(character);
    if (!stance) return 0;

    return stance.movementBonus || 0;
}

/**
 * Get stance damage dice
 */
export function getStanceDamageDice(character: Character): string {
    const stance = getActiveStance(character);
    if (!stance) return '';

    return stance.damageDice;
}

/**
 * Get stance damage type
 */
export function getStanceDamageType(character: Character): string {
    const stance = getActiveStance(character);
    if (!stance) return '';

    return stance.damageType;
}

/**
 * Get stance traits
 */
export function getStanceTraits(character: Character): string[] {
    const stance = getActiveStance(character);
    if (!stance) return [];

    return stance.traits;
}

// ============================================
// STANCE FEAT DETECTION
// ============================================

/**
 * Check for Stumbling Stance
 */
export function hasStumblingStance(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'stumbling-stance' || feat.featId === '7FRYyKXDKjGoANYj'
    ) || false;
}

/**
 * Check for Crane Flutter feat
 */
export function hasCraneFlutter(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'crane-flutter' || feat.featId === 'S14S52HjszTgIy4l'
    ) || false;
}

/**
 * Check for Water Step feat
 */
export function hasWaterStep(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'water-step' || feat.featId === '6gLWr3xghsHSFwxc'
    ) || false;
}

/**
 * Check for Fuse Stance feat (Level 16)
 * Can combine two stances
 */
export { hasFuseStance } from './monkSimpleFeats';

/**
 * Check for Mountain Stronghold feat
 * Defensive perfection
 */
export function hasMountainStronghold(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'mountain-stronghold' || feat.featId === 'n2hawNmzW7DBn1Lm'
    ) || false;
}

/**
 * Check for Tangled Forest Stance feat
 */
export function hasTangledForestStance(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'tangled-forest-stance' || feat.featId === '2tUdsoPEnW9yS8so'
    ) || false;
}

/**
 * Check for Wake to Strife feat
 */
export function hasWakeToStrife(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'wake-to-strife' || feat.featId === 'iAtdHXY6wqL7QRBb'
    ) || false;
}

/**
 * Check for Whirling in the Summer Storm feat
 */
export function hasWhirlingInTheSummerStorm(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'whirling-in-the-summer-storm' || feat.featId === 'EqNhUXGFjk99QzCg'
    ) || false;
}

/**
 * Check for Winding Flow feat
 */
export function hasWindingFlow(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'winding-flow' || feat.featId === 'vXH0HWMHzevA1Wox'
    ) || false;
}

/**
 * Check for Peafowl Strut feat
 */
export function hasPeafowlStrut(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'peafowl-strut' || feat.featId === 'u2fgdFIdQDplKOS3'
    ) || false;
}

/**
 * Check for Wave Spiral feat
 */
export function hasWaveSpiral(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'wave-spiral' || feat.featId === 'fLlCodqKXyXbZR7C'
    ) || false;
}

/**
 * Check for Whirling Blade Stance feat
 */
export function hasWhirlingBladeStance(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'whirling-blade-stance' || feat.featId === 'IaiEZaA8erufMUCr'
    ) || false;
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get stance information for UI display
 */
export function getStanceInfoForUI(character: Character): {
    activeStance: StanceInfo | null;
    hasActiveStance: boolean;
    availableStances: StanceInfo[];
    acBonus: number;
    acBonusType?: StanceInfo['acBonusType'];
    /** Dexterity cap of the active stance (character-aware: Mountain Stronghold / Quake raise it) */
    dexCap?: number;
    speedPenalty: number;
    movementBonus: number;
    damageDice: string;
    damageType: string;
    traits: string[];
} {
    return {
        activeStance: getActiveStance(character),
        hasActiveStance: hasActiveStance(character),
        availableStances: getAvailableStances(character),
        acBonus: getStanceACBonus(character),
        acBonusType: getActiveStance(character)?.acBonusType,
        dexCap: getActiveStance(character) ? getStanceAcEffects(character).dexCap : undefined,
        speedPenalty: getActiveStance(character)?.speedPenalty ?? 0,
        movementBonus: getStanceMovementBonus(character),
        damageDice: getStanceDamageDice(character),
        damageType: getStanceDamageType(character),
        traits: getStanceTraits(character),
    };
}

/**
 * Format stance name for display
 */
export function formatStanceName(stance: StanceInfo, language: 'en' | 'it'): string {
    return language === 'it' ? stance.nameIt || stance.name : stance.name;
}

/**
 * Get stance icon for UI
 */
export function getStanceIcon(stanceId: string): IconName {
    const icons: Record<string, IconName> = {
        'wolf-stance': 'wolf-stance',
        'tiger-stance': 'tiger-stance',
        'crane-stance': 'crane-stance',
        'dragon-stance': 'dragon-stance',
        'gorilla-stance': 'gorilla-stance',
        'flood-stance': 'flood-stance',
        'rain-of-embers-stance': 'rain-of-embers-stance',
        'stoked-flame-stance': 'stoked-flame-stance',
        'mountain-stance': 'mountain-stance',
        'monastic-archer-stance': 'monastic-archer-stance',
        'reflective-ripple-stance': 'reflective-ripple-stance',
        'rushing-goat-stance': 'rushing-goat-stance',
        'twisting-petal-stance': 'twisting-petal-stance',
        'stumbling-stance': 'stumbling-stance',
        'waterfowl-stance': 'waterfowl-stance',
        'shooting-stars-stance': 'shooting-stars-stance',
        'kaiju-stance': 'kaiju-stance',
    };

    return icons[stanceId] || 'martial-arts';
}
