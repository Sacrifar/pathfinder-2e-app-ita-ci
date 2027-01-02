/**
 * Animist Apparition System
 *
 * The Animist attunes to 2-4 apparitions (spiritual entities) daily.
 * Level 1: 2 apparitions
 * Level 7: 3 apparitions
 * Level 15: 4 apparitions
 *
 * One apparition is designated as the "primary" which grants a vessel spell.
 * All attuned apparitions contribute spells to the apparition spell repertoire.
 * Each apparition grants Lore skills (trained → expert at 8 → master at 16).
 *
 * Key Features:
 * - 11 apparitions total with unique spells, vessel spells, and avatar forms
 * - 4 animistic practices (Liturgist, Medium, Seer, Shaman)
 * - Spirit Familiar support (Shaman practice)
 * - Apparition Sense (Seer practice)
 * - Circle of Spirits (swap primary apparition)
 * - Relinquish Control (Medium practice)
 * - Avatar form at level 19 (Supreme Incarnation)
 */

import type { ArchetypeSpellcastingEntry, Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationById } from '../data/classSpecializations';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { getContentNameIt } from '../data/translations';
import { getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { getSpellBySlug } from './spellSlug';

/** Nome italiano dell'incantesimo del vaso: sempre da spells.it.json / translations.ts (fonte unica, come ovunque nell'app); ripiego sul nome inglese. */
export function getVesselSpellNameIt(apparition: { vesselSpellName: string }): string {
    return getContentNameIt('spell', apparition.vesselSpellName) || apparition.vesselSpellName;
}

// ============================================
// TYPE DEFINITIONS
// ============================================

export type AnimisticPractice = 'liturgist' | 'medium' | 'seer' | 'shaman';

export interface ApparitionSpell {
    id: string;          // Spell ID
    name: string;        // English name
    nameIt?: string;     // Italian name
    rank: number;        // Spell rank (0 for cantrips)
}

export interface Apparition {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    loreSkills: string[];  // Array of Lore skill names
    spells: ApparitionSpell[];  // All apparition spells
    vesselSpell: string;   // Vessel spell ID (focus spell from primary)
    vesselSpellName: string;
    avatar: {
        name: string;
        nameIt: string;
        speed: string;
        melee?: {
            name: string;
            nameIt: string;
            damage: string;
        };
        ranged?: {
            name: string;
            nameIt: string;
            damage: string;
        };
    };
}

export interface AnimistApparitionState {
    /**
     * ID delle apparizioni sintonizzate, per posizione: un posto per ogni apparizione (2/3/4 secondo il livello).
     * I posti oltre il tetto del livello restano parcheggiati (si può scendere e risalire); '' = posto vuoto sotto uno
     * parcheggiato. Leggere solo con getActive* (mai il campo grezzo).
     */
    boundApparitions: string[];
    primaryApparition?: string;  // ID of primary apparition (grants vessel spell); read with getActivePrimaryApparition
    secondPrimaryApparition?: string;
    spiritFamiliar?: {
        apparitionId: string;  // Which apparition is manifested as familiar
        active: boolean;
        abilities: string[];   // Familiar/master abilities
    };
    animisticPractice?: AnimisticPractice;
    circleOfSpiritsUsed?: boolean;  // Track if used this round
    eternalGuideSettlement?: string;  // Level 20 feat
}

// ============================================
// ALL 14 APPARITIONS
// ============================================

export const ANIMIST_APPARITIONS: Apparition[] = [
    // =========================================================================
    // CRAFTERS IN THE VAULT
    // =========================================================================
    {
        id: 'crafter-in-the-vault',
        name: 'Crafter in the Vault',
        nameIt: 'Artefice nel Caveau',
        description: 'Spirits of creation found in dungeons, forges, or places where creation and injury occur concurrently.',
        descriptionIt: 'Spiriti della creazione trovati in dungeon, fucine o luoghi dove creazione e ferita avvengono simultaneamente.',
        loreSkills: ['Architecture Lore', 'Engineering Lore'],
        spells: [
            { id: 'sigil', name: 'Sigil', nameIt: 'Sigillo', rank: 0 },
            { id: 'mending', name: 'Mending', nameIt: 'Riparare', rank: 1 },
            { id: 'knock', name: 'Knock', nameIt: 'Scassinare', rank: 2 },
            { id: 'ghostly-weapon', name: 'Ghostly Weapon', nameIt: 'Arma Spettrale', rank: 3 },
            { id: 'creation', name: 'Creation', nameIt: 'Creazione', rank: 4 },
            { id: 'impaling-spike', name: 'Impaling Spike', nameIt: 'Spuntone Impalante', rank: 5 },
            { id: 'wall-of-metal', name: 'Wall of Metal', nameIt: 'Muro di Metallo', rank: 6 },
            { id: 'beheading-buzz-saw', name: 'Beheading Buzz Saw', nameIt: 'Sega Decapitante Ronzante', rank: 7 },
            { id: 'ferrous-form', name: 'Ferrous Form', nameIt: 'Forma Ferrosa', rank: 8 },
            { id: 'resplendent-mansion', name: 'Resplendent Mansion', nameIt: 'Dimora Splendente', rank: 9 },
        ],
        vesselSpell: 'traveling-workshop',
        vesselSpellName: 'Traveling Workshop',
        avatar: {
            name: 'Incarnate Dungeon',
            nameIt: 'Dungeon Incarnato',
            speed: 'Speed 50 feet, either burrow Speed 50 feet or fly Speed 50 feet',
            melee: {
                name: 'Dungeon Trap',
                nameIt: 'Trappola del Dungeon',
                damage: '6d6+6 slashing plus Grab',
            },
            ranged: {
                name: 'Deadly Darts',
                nameIt: 'Dardi Mortali',
                damage: '6d6+6 piercing',
            },
        },
    },

    // =========================================================================
    // CUSTODIAN OF GROVES AND GARDENS
    // =========================================================================
    {
        id: 'custodian-of-groves',
        name: 'Custodian of Groves and Gardens',
        nameIt: 'Custode di Boschi e Giardini',
        description: 'Peaceful spirits found in tended greenery and farmlands, places of reflection and restoration.',
        descriptionIt: 'Spiriti pacifici trovati in vegetazione curata e fattorie, luoghi di riflessione e ripristino.',
        loreSkills: ['Farming Lore', 'Herbalism Lore'],
        spells: [
            { id: 'tangle-vine', name: 'Tangle Vine', nameIt: 'Liana Intralciante', rank: 0 },
            { id: 'protector-tree', name: 'Protector Tree', nameIt: 'Albero Protettore', rank: 1 },
            { id: 'gentle-breeze', name: 'Gentle Breeze', nameIt: 'Brezza Lieve', rank: 2 },
            { id: 'safe-passage', name: 'Safe Passage', nameIt: 'Passaggio Sicuro', rank: 3 },
            { id: 'peaceful-bubble', name: 'Peaceful Bubble', nameIt: 'Bolla Pacifica', rank: 4 },
            { id: 'truespeech', name: 'Truespeech', nameIt: 'Lingua Primeva', rank: 5 },
            { id: 'field-of-life', name: 'Field of Life', nameIt: 'Campo di Vita', rank: 6 },
            { id: 'lifewood-cage', name: 'Lifewood Cage', nameIt: 'Gabbia di Legno Vitale', rank: 7 },
            { id: 'moment-of-renewal', name: 'Moment of Renewal', nameIt: 'Momento di Risanamento', rank: 8 },
            { id: 'natures-enmity', name: 'Nature\'s Enmity', nameIt: 'Inimicizia della Natura', rank: 9 },
        ],
        vesselSpell: 'garden-of-healing',
        vesselSpellName: 'Garden of Healing',
        avatar: {
            name: 'Peaceful Reaches',
            nameIt: 'Distese Pacifiche',
            speed: 'Speed 60 feet, ignore difficult terrain and greater difficult terrain',
            melee: {
                name: 'Garden\'s Cradle',
                nameIt: 'Culla del Giardino',
                damage: '6d6+6 bludgeoning plus Grab',
            },
            ranged: {
                name: 'Impose Peace',
                nameIt: 'Imporre la Pace',
                damage: '6d6+6 mental',
            },
        },
    },

    // =========================================================================
    // ECHO OF LOST MOMENTS
    // =========================================================================
    {
        id: 'echo-of-lost-moments',
        name: 'Echo of Lost Moments',
        nameIt: 'Eco dei Momenti Perduti',
        description: 'Apparitions born from forgotten memories, arising from time-altering magic fragments.',
        descriptionIt: 'Apparizioni nate da ricordi dimenticati, sorte da frammenti di magia alteratrice del tempo.',
        loreSkills: ['Fortune-Telling Lore', 'Genealogy Lore'],
        spells: [
            { id: 'figment', name: 'Figment', nameIt: 'Figmento', rank: 0 },
            { id: 'deja-vu', name: 'Déjà Vu', nameIt: 'Déjà Vu', rank: 1 },
            { id: 'dispel-magic', name: 'Dispel Magic', nameIt: 'Dissolvi Magie', rank: 2 },
            { id: 'curse-of-lost-time', name: 'Curse of Lost Time', nameIt: 'Maledizione del Tempo Perduto', rank: 3 },
            { id: 'vision-of-death', name: 'Vision of Death', nameIt: 'Visione di Morte', rank: 4 },
            { id: 'illusory-scene', name: 'Illusory Scene', nameIt: 'Scena Illusoria', rank: 5 },
            { id: 'phantasmal-calamity', name: 'Phantasmal Calamity', nameIt: 'Allucinazione Catastrofica', rank: 6 },
            { id: 'retrocognition', name: 'Retrocognition', nameIt: 'Retrocognizione', rank: 7 },
            { id: 'quandary', name: 'Quandary', nameIt: 'Dilemma', rank: 8 },
            { id: 'foresight', name: 'Foresight', nameIt: 'Previsione', rank: 9 },
        ],
        vesselSpell: 'store-time',
        vesselSpellName: 'Store Time',
        avatar: {
            name: 'Devourer of Lost Time',
            nameIt: 'Divoratore di Tempo Perduto',
            speed: 'Speed 30 feet, fly Speed 50 feet',
            melee: {
                name: 'Devour Potential',
                nameIt: 'Divorare il Potenziale',
                damage: '6d10+6 void',
            },
            ranged: {
                name: 'Scream of Loss',
                nameIt: 'Urlo di Perdita',
                damage: '6d6+6 void',
            },
        },
    },

    // =========================================================================
    // IMPOSTOR IN HIDDEN PLACES
    // =========================================================================
    {
        id: 'impostor-in-hidden-places',
        name: 'Impostor in Hidden Places',
        nameIt: 'Impostore nei Luoghi Nascosti',
        description: 'Spirits whispering in quiet corners, hoarding secrets and pondering unknowable truths.',
        descriptionIt: 'Spiriti che sussurrano in angoli quieti, accumulando segreti e ponderando verità impensabili.',
        loreSkills: ['Fortune-Telling Lore', 'Underworld Lore'],
        spells: [
            { id: 'telekinetic-hand', name: 'Telekinetic Hand', nameIt: 'Mano Telecinetica', rank: 0 },
            { id: 'ill-omen', name: 'Ill Omen', nameIt: 'Cattivo Presagio', rank: 1 },
            { id: 'invisibility', name: 'Invisibility', nameIt: 'Invisibilità', rank: 2 },
            { id: 'veil-of-privacy', name: 'Veil of Privacy', nameIt: 'Velo Privato', rank: 3 },
            { id: 'liminal-doorway', name: 'Liminal Doorway', nameIt: 'Varco Liminale', rank: 4 },
            { id: 'strange-geometry', name: 'Strange Geometry', nameIt: 'Geometria Bizzarra', rank: 5 },
            { id: 'mislead', name: 'Mislead', nameIt: 'Fuorviare', rank: 6 },
            { id: 'planar-palace', name: 'Planar Palace', nameIt: 'Palazzo Planare', rank: 7 },
            { id: 'disappearance', name: 'Disappearance', nameIt: 'Sparizione', rank: 8 },
            { id: 'phantasmagoria', name: 'Phantasmagoria', nameIt: 'Fantasmagoria', rank: 9 },
        ],
        vesselSpell: 'discomfiting-whispers',
        vesselSpellName: 'Discomfiting Whispers',
        avatar: {
            name: 'Whisper Hiding in Shadows',
            nameIt: 'Sussurro Nascosto nelle Ombre',
            speed: 'Speed 50 feet, fly Speed 50 feet',
            melee: {
                name: 'Shadowed Touch',
                nameIt: 'Tocco Ombreggiato',
                damage: '6d10+6 void',
            },
            ranged: {
                name: 'Whisper of Despair',
                nameIt: 'Sussurro della Disperazione',
                damage: '6d6+6 void',
            },
        },
    },

    // =========================================================================
    // LURKER IN DEVOURING DARK
    // =========================================================================
    {
        id: 'lurker-in-devouring-dark',
        name: 'Lurker in Devouring Dark',
        nameIt: 'Appostato nell\'Oscurità Divoratrice',
        description: 'Found near shipwrecks, icebergs, and places where ice and deep water prevail.',
        descriptionIt: 'Trovato vicino ai relitti, agli iceberg e ai luoghi dove il ghiaccio e l\'acqua profonda prevalgono.',
        loreSkills: ['Ocean Lore', 'Sailing Lore'],
        spells: [
            { id: 'caustic-blast', name: 'Caustic Blast', nameIt: 'Scoppio Caustico', rank: 0 },
            { id: 'grim-tendrils', name: 'Grim Tendrils', nameIt: 'Rampicanti Macabri', rank: 1 },
            { id: 'acid-grip', name: 'Acid Grip', nameIt: 'Stretta Acida', rank: 2 },
            { id: 'aqueous-orb', name: 'Aqueous Orb', nameIt: 'Globo d\'Acqua', rank: 3 },
            { id: 'grasp-of-the-deep', name: 'Grasp of the Deep', nameIt: 'Presa delle Profondità', rank: 4 },
            { id: 'wall-of-ice', name: 'Wall of Ice', nameIt: 'Muro di Ghiaccio', rank: 5 },
            { id: 'frost-pillar', name: 'Frost Pillar', nameIt: 'Pilastro di Gelo', rank: 6 },
            { id: 'hungry-depths', name: 'Hungry Depths', nameIt: 'Abissi Affamati', rank: 7 },
            { id: 'arctic-rift', name: 'Arctic Rift', nameIt: 'Spaccatura Artica', rank: 8 },
            { id: 'implosion', name: 'Implosion', nameIt: 'Implosione', rank: 9 },
        ],
        vesselSpell: 'devouring-dark-form',
        vesselSpellName: 'Devouring Dark Form',
        avatar: {
            name: 'Tentacles from the Dark',
            nameIt: 'Tentacoli dall\'Oscurità',
            speed: 'Speed 70 feet, swim Speed 70 feet',
            melee: {
                name: 'Grasping Tentacles',
                nameIt: 'Tentacoli Aggancianti',
                damage: '6d10+6 bludgeoning plus Grab',
            },
        },
    },

    // =========================================================================
    // MONARCH OF THE FEY COURTS
    // =========================================================================
    {
        id: 'monarch-of-fey-courts',
        name: 'Monarch of the Fey Courts',
        nameIt: 'Monarca delle Corti Fatate',
        description: 'Make homes near places with strong ties to the First World. Capricious and vain.',
        descriptionIt: 'Fanno le case vicino a luoghi con forti legami con il Primo Mondo. Capricciosi e vanitosi.',
        loreSkills: ['Art Lore', 'Fey Lore'],
        spells: [
            { id: 'tangle-vine', name: 'Tangle Vine', nameIt: 'Liana Intralciante', rank: 0 },
            { id: 'charm', name: 'Charm', nameIt: 'Charme', rank: 1 },
            { id: 'create-food', name: 'Create Food', nameIt: 'Creare Cibo', rank: 2 },
            { id: 'enthrall', name: 'Enthrall', nameIt: 'Estasiare', rank: 3 },
            { id: 'suggestion', name: 'Suggestion', nameIt: 'Suggestione', rank: 4 },
            { id: 'hallucination', name: 'Hallucination', nameIt: 'Allucinazione', rank: 5 },
            { id: 'dominate', name: 'Dominate', nameIt: 'Dominare', rank: 6 },
            { id: 'mask-of-terror', name: 'Mask of Terror', nameIt: 'Maschera di Terrore', rank: 7 },
            { id: 'uncontrollable-dance', name: 'Uncontrollable Dance', nameIt: 'Danza Irrefrenabile', rank: 8 },
            { id: 'unfathomable-song', name: 'Unfathomable Song', nameIt: 'Canzone Incomprensibile', rank: 9 },
        ],
        vesselSpell: 'nymphs-grace',
        vesselSpellName: 'Nymph\'s Grace',
        avatar: {
            name: 'Queen of the Winter Court',
            nameIt: 'Regina della Corte Invernale',
            speed: 'Speed 50 feet, fly Speed 50 feet, swim Speed 50 feet',
            melee: {
                name: 'Queen\'s Caress',
                nameIt: 'Carezza della Regina',
                damage: '6d10+6 mental',
            },
            ranged: {
                name: 'Monarch\'s Spite',
                nameIt: 'Rancore del monarca',
                damage: '6d6+6 mental',
            },
        },
    },

    // =========================================================================
    // REVELER IN LOST GLEE
    // =========================================================================
    {
        id: 'reveler-in-lost-glee',
        name: 'Reveler in Lost Glee',
        nameIt: 'Festaiolo nella Gioia Perduta',
        description: 'Twisted apparitions from abandoned places of joy, taking mirth in causing harm.',
        descriptionIt: 'Apparizioni contorte da luoghi abbandonati di gioia, prendendo piacere nel causare danni.',
        loreSkills: ['Circus Lore', 'Fortune-Telling Lore'],
        spells: [
            { id: 'prestidigitation', name: 'Prestidigitation', nameIt: 'Prestidigitazione', rank: 0 },
            { id: 'dizzying-colors', name: 'Dizzying Colors', nameIt: 'Colori Frastornanti', rank: 1 },
            { id: 'laughing-fit', name: 'Laughing Fit', nameIt: 'Scoppio di Risa', rank: 2 },
            { id: 'hypnotize', name: 'Hypnotize', nameIt: 'Ipnotizzare', rank: 3 },
            { id: 'confusion', name: 'Confusion', nameIt: 'Confusione', rank: 4 },
            { id: 'illusory-scene', name: 'Illusory Scene', nameIt: 'Scena Illusoria', rank: 5 },
            { id: 'vibrant-pattern', name: 'Vibrant Pattern', nameIt: 'Trama Vibrante', rank: 6 },
            { id: 'warp-mind', name: 'Warp Mind', nameIt: 'Distorcere Mente', rank: 7 },
            { id: 'quandary', name: 'Quandary', nameIt: 'Dilemma', rank: 8 },
            { id: 'wails-of-the-damned', name: 'Wails of the Damned', nameIt: 'Lamenti dei Dannati', rank: 9 },
        ],
        vesselSpell: 'tricksters-mirrors',
        vesselSpellName: 'Trickster\'s Mirrors',
        avatar: {
            name: 'Ringmaster of the Dark Celebration',
            nameIt: 'Direttore della Celebrazione Oscura',
            speed: 'Speed 50 feet, ignore difficult terrain and greater difficult terrain',
            melee: {
                name: 'Ringmaster\'s Whip',
                nameIt: 'Frusta del Direttore',
                damage: '6d10+6 slashing',
            },
            ranged: {
                name: 'Feast of the Lost',
                nameIt: 'Festa dei Perduti',
                damage: '6d6+6 acid',
            },
        },
    },

    // =========================================================================
    // STALKER IN DARKENED BOUGHS
    // =========================================================================
    {
        id: 'stalker-in-darkened-boughs',
        name: 'Stalker in Darkened Boughs',
        nameIt: 'Cacciatore tra i Rami Oscuri',
        description: 'Make homes in ancient forests and jungles. Moody, impulsive, violent.',
        descriptionIt: 'Fanno le case in foreste e giungle antiche. Malinconici, impulsivi, violenti.',
        loreSkills: ['Forest Lore', 'Hunting Lore'],
        spells: [
            { id: 'gouging-claw', name: 'Gouging Claw', nameIt: 'Artiglio da Sventramento', rank: 0 },
            { id: 'runic-body', name: 'Runic Body', nameIt: 'Corpo Runico', rank: 1 },
            { id: 'vomit-swarm', name: 'Vomit Swarm', nameIt: 'Sciame Vomitante', rank: 2 },
            { id: 'wall-of-thorns', name: 'Wall of Thorns', nameIt: 'Muro di Spine', rank: 3 },
            { id: 'bestial-curse', name: 'Bestial Curse', nameIt: 'Maledizione Bestiale', rank: 4 },
            { id: 'moon-frenzy', name: 'Moon Frenzy', nameIt: 'Frenesia Lunare', rank: 5 },
            { id: 'tangling-creepers', name: 'Tangling Creepers', nameIt: 'Groviglio di Rampicanti', rank: 6 },
            { id: 'unfettered-pack', name: 'Unfettered Pack', nameIt: 'Senza Ostacoli', rank: 7 },
            { id: 'monstrosity-form', name: 'Monstrosity Form', nameIt: 'Forma di Mostruosità', rank: 8 },
            { id: 'wrathful-storm', name: 'Wrathful Storm', nameIt: 'Furia della Tempesta', rank: 9 },
        ],
        vesselSpell: 'darkened-forest-form',
        vesselSpellName: 'Darkened Forest Form',
        avatar: {
            name: 'Beast of the Boughs',
            nameIt: 'Bestia dei Rami',
            speed: 'Speed 70 feet, fly Speed 70 feet',
            melee: {
                name: 'Devouring Jaws',
                nameIt: 'Mascelle Divoratrici',
                damage: '6d10+6 piercing',
            },
        },
    },

    // =========================================================================
    // STEWARD OF STONE AND FIRE
    // =========================================================================
    {
        id: 'steward-of-stone-and-fire',
        name: 'Steward of Stone and Fire',
        nameIt: 'Custode di Pietra e Fuoco',
        description: 'Linger near volcanoes and deep places. Quick to anger and slow to forget.',
        descriptionIt: 'Indugiano vicino ai vulcani e luoghi profondi. Veloci ad arrabbiarsi e lenti a dimenticare.',
        loreSkills: ['Mountain Lore', 'Volcano Lore'],
        spells: [
            { id: 'ignition', name: 'Ignition', nameIt: 'Combustione', rank: 0 },
            { id: 'interposing-earth', name: 'Interposing Earth', nameIt: 'Terra Interposta', rank: 1 },
            { id: 'exploding-earth', name: 'Exploding Earth', nameIt: 'Terra Esplosiva', rank: 2 },
            { id: 'fireball', name: 'Fireball', nameIt: 'Palla di Fuoco', rank: 3 },
            { id: 'wall-of-fire', name: 'Wall of Fire', nameIt: 'Muro di Fuoco', rank: 4 },
            { id: 'wall-of-stone', name: 'Wall of Stone', nameIt: 'Muro di Pietra', rank: 5 },
            { id: 'petrify', name: 'Petrify', nameIt: 'Pietrificare', rank: 6 },
            { id: 'volcanic-eruption', name: 'Volcanic Eruption', nameIt: 'Eruzione Vulcanica', rank: 7 },
            { id: 'earthquake', name: 'Earthquake', nameIt: 'Terremoto', rank: 8 },
            { id: 'falling-stars', name: 'Falling Stars', nameIt: 'Sciame di Meteore', rank: 9 },
        ],
        vesselSpell: 'earths-bile',
        vesselSpellName: 'Earth\'s Bile',
        avatar: {
            name: 'Blood of Planets',
            nameIt: 'Sangue dei Pianeti',
            speed: 'Speed 50 feet, burrow Speed 50 feet, ignore difficult terrain and greater difficult terrain',
            melee: {
                name: 'Avalanche of Molten Stone',
                nameIt: 'Valanga di Pietra Fusa',
                damage: '6d10+6 fire',
            },
            ranged: {
                name: 'Cleansing Eruption',
                nameIt: 'Eruzione Purificatrice',
                damage: '6d6+6 fire',
            },
        },
    },

    // =========================================================================
    // VANGUARD OF ROARING WATERS
    // =========================================================================
    {
        id: 'vanguard-of-roaring-waters',
        name: 'Vanguard of Roaring Waters',
        nameIt: 'Avanguardia delle Acque Rombanti',
        description: 'Found where rivers carve through mountains. Encourage chaos, easily bored.',
        descriptionIt: 'Trovati dove i fiumi scavano attraverso le montagne. Incoraggiano il caos, si annoiano facilmente.',
        loreSkills: ['Mountain Lore', 'River Lore'],
        spells: [
            { id: 'rousing-splash', name: 'Rousing Splash', nameIt: 'Spruzzo Esaltante', rank: 0 },
            { id: 'hydraulic-push', name: 'Hydraulic Push', nameIt: 'Spinta Idraulica', rank: 1 },
            { id: 'mist', name: 'Mist', nameIt: 'Nebbia', rank: 2 },
            { id: 'crashing-wave', name: 'Crashing Wave', nameIt: 'Onda Frangente', rank: 3 },
            { id: 'hydraulic-torrent', name: 'Hydraulic Torrent', nameIt: 'Torrente Impetuoso', rank: 4 },
            { id: 'control-water', name: 'Control Water', nameIt: 'Controllare Acqua', rank: 5 },
            { id: 'personal-ocean', name: 'Personal Ocean', nameIt: 'Oceano Personale', rank: 6 },
            { id: 'dancing-fountain', name: 'Dancing Fountain', nameIt: 'Fontana Danzante', rank: 7 },
            { id: 'whirlpool', name: 'Whirlpool', nameIt: 'Vortice', rank: 8 },
            { id: 'wrathful-storm', name: 'Wrathful Storm', nameIt: 'Furia della Tempesta', rank: 9 },
        ],
        vesselSpell: 'river-carving-mountains',
        vesselSpellName: 'River Carving Mountains',
        avatar: {
            name: 'River that Splits the World',
            nameIt: 'Fiume che Divide il Mondo',
            speed: 'Speed 50 feet, swim Speed 70 feet',
            melee: {
                name: 'Parting Mountains',
                nameIt: 'Montagne che si Dividono',
                damage: '6d10+6 bludgeoning',
            },
            ranged: {
                name: 'Crash into the Sea',
                nameIt: 'Schianto nel Mare',
                damage: '6d6+6 bludgeoning',
            },
        },
    },

    // =========================================================================
    // WITNESS TO ANCIENT BATTLES
    // =========================================================================
    {
        id: 'witness-to-ancient-battles',
        name: 'Witness to Ancient Battles',
        nameIt: 'Testimone di Antiche Battaglie',
        description: 'Remnants of soldiers or valkyries from battlefields. Somber and grim.',
        descriptionIt: 'Resti di soldati o valchirie dai campi di battaglia. Malinconici e funesti.',
        loreSkills: ['Battlegrounds Lore', 'Heraldry Lore'],
        spells: [
            { id: 'shield', name: 'Shield', nameIt: 'Scudo', rank: 0 },
            { id: 'sure-strike', name: 'Sure Strike', nameIt: 'Colpo Sicuro', rank: 1 },
            { id: 'enlarge', name: 'Enlarge', nameIt: 'Ingrandire', rank: 2 },
            { id: 'ghostly-weapon', name: 'Ghostly Weapon', nameIt: 'Arma Spettrale', rank: 3 },
            { id: 'weapon-storm', name: 'Weapon Storm', nameIt: 'Tempesta di Armi', rank: 4 },
            { id: 'invoke-spirits', name: 'Invoke Spirits', nameIt: 'Invocare Spiriti', rank: 5 },
            { id: 'phantasmal-calamity', name: 'Phantasmal Calamity', nameIt: 'Allucinazione Catastrofica', rank: 6 },
            { id: 'true-target', name: 'True Target', nameIt: 'Bersaglio Accurato', rank: 7 },
            { id: 'canticle-of-everlasting-grief', name: 'Canticle of Everlasting Grief', nameIt: 'Cantico del Lutto Perenne', rank: 8 },
            { id: 'weapon-of-judgment', name: 'Weapon of Judgment', nameIt: 'Arma del Giudizio', rank: 9 },
        ],
        vesselSpell: 'embodiment-of-battle',
        vesselSpellName: 'Embodiment of Battle',
        avatar: {
            name: 'General of Endless Battle',
            nameIt: 'Generale della Battaglia Infinita',
            speed: 'Speed 70 feet, immune to immobilized',
            melee: {
                name: 'Final Strike',
                nameIt: 'Colpo Finale',
                damage: '6d8+6 slashing',
            },
        },
    },
    {
        id: 'lamentation-of-sinister-deals',
        name: 'Lamentation of Sinister Deals',
        nameIt: 'Lamento dei Patti Sinistri',
        description: 'Spirits of corrupt bargains who tempt the animist with minor wishes granting momentary knowledge or power.',
        descriptionIt: 'Spiriti di patti corrotti che tentano l’animista con piccoli desideri che concedono conoscenza o potere momentanei.',
        loreSkills: ['Legal Lore', 'Scribing Lore'],
        spells: [
            { id: 'message', name: 'Message', rank: 0 },
            { id: 'sure-strike', name: 'Sure Strike', rank: 1 },
            { id: 'blistering-invective', name: 'Blistering Invective', rank: 2 },
            { id: 'hypercognition', name: 'Hypercognition', rank: 3 },
            { id: 'honeyed-words', name: 'Honeyed Words', rank: 4 },
            { id: 'breath-of-life', name: 'Breath of Life', rank: 5 },
            { id: 'sacred-form', name: 'Sacred Form', rank: 6 },
            { id: 'contingency', name: 'Contingency', rank: 7 },
            { id: 'moment-of-renewal', name: 'Moment of Renewal', rank: 8 },
            { id: 'resplendent-mansion', name: 'Resplendent Mansion', rank: 9 },
        ],
        vesselSpell: 'wish-market',
        vesselSpellName: 'Wish Market',
        avatar: {
            name: 'Cosmic Notary',
            nameIt: 'Cosmic Notary',
            speed: 'Speed 30 feet, fly Speed 50 feet',
            melee: {
                name: 'Burning pen',
                nameIt: 'Burning pen',
                damage: '6d6+6 piercing',
            },
            ranged: {
                name: 'Exacting language',
                nameIt: 'Exacting language',
                damage: '6d6+6 mental',
            },
        },
    },

    {
        id: 'shepherd-of-errant-winds',
        name: 'Shepherd of Errant Winds',
        nameIt: 'Pastore dei Venti Erranti',
        description: 'Spirits spun from eddies of air that delight in movement and freedom.',
        descriptionIt: 'Spiriti nati da mulinelli d’aria che amano il movimento e la libertà.',
        loreSkills: ['Sailing Lore', 'Scouting Lore'],
        spells: [
            { id: 'slashing-gust', name: 'Slashing Gust', rank: 0 },
            { id: 'tailwind', name: 'Tailwind', rank: 1 },
            { id: 'propulsive-breeze', name: 'Propulsive Breeze', rank: 2 },
            { id: 'wall-of-wind', name: 'Wall of Wind', rank: 3 },
            { id: 'vapor-form', name: 'Vapor Form', rank: 4 },
            { id: 'scouting-eye', name: 'Scouting Eye', rank: 5 },
            { id: 'mislead', name: 'Mislead', rank: 6 },
            { id: 'vacuum', name: 'Vacuum', rank: 7 },
            { id: 'punishing-winds', name: 'Punishing Winds', rank: 8 },
            { id: 'wrathful-storm', name: 'Wrathful Storm', rank: 9 },
        ],
        vesselSpell: 'gift-of-the-anemos',
        vesselSpellName: 'Gift of the Anemos',
        avatar: {
            name: 'Will of the Winds',
            nameIt: 'Volontà dei Venti',
            speed: 'Speed 40 feet, fly Speed 70 feet, ignore difficult terrain and greater difficult terrain',
            melee: {
                name: 'Air blast',
                nameIt: 'Esplosione d\'Aria',
                damage: '6d8+6 bludgeoning',
            },
            ranged: {
                name: 'Thunderclap',
                nameIt: 'Tuono Fragoroso',
                damage: '6d6+3 electricity',
            },
        },
    },

    {
        id: 'speaker-in-sibilance',
        name: 'Speaker in Sibilance',
        nameIt: 'Oratore nel Sibilo',
        description: 'Serpentine spirits that offer forbidden knowledge and revel in the anguish of an unprepared mind.',
        descriptionIt: 'Spiriti serpentini che offrono conoscenza proibita e si compiacciono dell’angoscia di una mente impreparata.',
        loreSkills: ['Fortune-Telling Lore', 'Mountain Lore'],
        spells: [
            { id: 'puff-of-poison', name: 'Puff of Poison', rank: 0 },
            { id: 'ill-omen', name: 'Ill Omen', rank: 1 },
            { id: 'stupefy', name: 'Stupefy', rank: 2 },
            { id: 'hypercognition', name: 'Hypercognition', rank: 3 },
            { id: 'snake-fangs', name: 'Snake Fangs', rank: 4 },
            { id: 'slither', name: 'Slither', rank: 5 },
            { id: 'petrify', name: 'Petrify', rank: 6 },
            { id: 'mask-of-terror', name: 'Mask of Terror', rank: 7 },
            { id: 'unrelenting-observation', name: 'Unrelenting Observation', rank: 8 },
            { id: 'unfathomable-song', name: 'Unfathomable Song', rank: 9 },
        ],
        vesselSpell: 'crown-of-prophets',
        vesselSpellName: 'Crown of Prophets',
        avatar: {
            name: 'Medusa of Merciless Mysteries',
            nameIt: 'Medusa of Merciless Mysteries',
            speed: 'Speed 60 feet, climb Speed 60 feet',
            melee: {
                name: 'Biting hair',
                nameIt: 'Biting hair',
                damage: '6d6+6 piercing plus 2d6 persistent poison',
            },
            ranged: {
                name: 'Jarring prophecy',
                nameIt: 'Jarring prophecy',
                damage: '6d6+3 mental',
            },
        },
    },
];

// ============================================
// ANIMISTIC PRACTICES
// ============================================

export const ANIMISTIC_PRACTICES = {
    liturgist: {
        id: 'liturgist' as const,
        name: 'Liturgist',
        nameIt: 'Liturgista',
        description: 'Draw forth apparitions through song and dance, connecting spiritual to physical.',
        descriptionIt: 'Evochi le apparizioni attraverso canto e danza, collegando lo spiritico al fisico.',
        firstInvocation: {
            name: 'Song of Invocation',
            nameIt: 'Canto di Invocazione',
            description: 'You gain the Circle of Spirits feat.',
            descriptionIt: 'Ottieni il talento Cerchio degli Spiriti.',
        },
        secondInvocation: {
            name: 'Dancing Invocation',
            nameIt: 'Invocazione della Danza',
            description: 'When you Leap, Step, or Tumble Through, you also Sustain an apparition or vessel spell.',
            descriptionIt: 'Quando Salti, Passi o Scivoli Tra, anche Mantieni un incantesimo di apparizione o un Incantesimo del Vaso.',
        },
        thirdInvocation: {
            name: 'Invocation of Praise',
            nameIt: 'Invocazione di Lode',
            description: 'When you roll initiative, you can use Circle of Spirits as a free action. If your first action is to cast a cantrip from your primary apparition, reduce its actions by 1 (minimum 1).',
            descriptionIt: 'Quando tiri l\'iniziativa, puoi usare Cerchio degli Spiriti come azione gratuita. Se come prima azione del tuo primo turno lanci un trucchetto concesso dalla tua apparizione primaria, riduci di 1 il numero di azioni necessarie (minimo 1).',
        },
    },
    medium: {
        id: 'medium' as const,
        name: 'Medium',
        nameIt: 'Medium',
        description: 'Good at acting as conduit for spiritual energy, associate with many apparitions.',
        descriptionIt: 'Bravo ad agire come conducente per l\'energia spiritica, associarsi con molte apparizioni.',
        firstInvocation: {
            name: 'Invocation of Unity',
            nameIt: 'Invocazione dell\'Unità',
            description: 'You gain the Relinquish Control feat.',
            descriptionIt: 'Ottieni il talento Cedere il Controllo.',
        },
        secondInvocation: {
            name: 'Dual Invocation',
            nameIt: 'Invocazione Duale',
            description: 'You can have two primary apparitions. Focus pool equals number of focus spells or primary apparitions, whichever is higher (max 3).',
            descriptionIt: 'Puoi avere due apparizioni primarie. La Riserva di Focalizzazione equivale al numero di incantesimi di focalizzazione o apparizioni primarie, il più alto (max 3).',
        },
        thirdInvocation: {
            name: 'Invocation of Synchronization',
            nameIt: 'Invocazione della Sincronizzazione',
            description: 'While Relinquished Control: once/round free Recall Knowledge, +2 spirit damage on Strikes, resistance to physical damage equal to half level, weakness to spirit damage equal to level.',
            descriptionIt: 'Mentre Cedi il Controllo: una volta per round Ricordare Conoscenze gratuito, +2 danno spirituale sui Colpi, resistenza al danno fisico pari alla metà del livello, debolezza al danno spirituale pari al livello.',
        },
    },
    seer: {
        id: 'seer' as const,
        name: 'Seer',
        nameIt: 'Veggente',
        description: 'Sensitive to presence of spirits and undead, can detect lingering spirits.',
        descriptionIt: 'Sensibile alla presenza di spiriti e non morti, può rilevare spiriti persistenti.',
        firstInvocation: {
            name: 'Invocation of Sight',
            nameIt: 'Invocazione della Vista',
            description: 'You gain the Apparition Sense feat. +1 status bonus to saves and AC against haunts, spirits, and incorporeal undead.',
            descriptionIt: 'Ottieni il talento Senso dell\'Apparizione. Bonus di status +1 a tiri salvezza e CA contro infestazioni, spiriti e non morti incorporei.',
        },
        secondInvocation: {
            name: 'Invocation of Protection',
            nameIt: 'Invocazione della Protezione',
            description: 'Spirit and void resistance equal to half your level. Status bonus to saves and AC increases to +2.',
            descriptionIt: 'Resistenza spirituale e vuoto pari alla metà del tuo livello. Il bonus di status a tiri salvezza e CA aumenta a +2.',
        },
        thirdInvocation: {
            name: 'Invocation of Resilience',
            nameIt: 'Invocazione della Resilienza',
            description: 'Apparition sight becomes precise. Status bonus to saves and AC increases to +3.',
            descriptionIt: 'La vista dell\'apparizione diventa precisa. Il bonus di status a tiri salvezza e CA aumenta a +3.',
        },
    },
    shaman: {
        id: 'shaman' as const,
        name: 'Shaman',
        nameIt: 'Sciamano',
        description: 'Form close bonds with apparitions, allowing them to take physical form.',
        descriptionIt: 'Forma legami stretti con le apparizioni, permettendo loro di prendere forma fisica.',
        firstInvocation: {
            name: 'Invocation of Embodiment',
            nameIt: 'Invocazione dell\'Incarnazione',
            description: 'You gain the Spirit Familiar feat. At 2nd level, you gain the Enhanced Familiar feat.',
            descriptionIt: 'Ottieni il talento Famiglio Spirituale. Al 2° livello, ottieni il talento Famiglio Potenziato.',
        },
        secondInvocation: {
            name: 'Invocation of Growth',
            nameIt: 'Invocazione della Crescita',
            description: 'You gain the Incredible Familiar feat.',
            descriptionIt: 'Ottieni il talento Famiglio Incredibile.',
        },
        thirdInvocation: {
            name: 'Invocation of Otherworldliness',
            nameIt: 'Invocazione dell\'Alterità',
            description: 'Your spirit familiar can become incorporeal for 1 minute as a concentrate action. Gains incorporeal trait, immunity to precision, resistance to physical damage (half level, double vs non-magical), weakness to force (half level). Must stay within 60 feet and maintain line of effect.',
            descriptionIt: 'Il tuo famiglio spiritico può diventare incorporeo per 1 minuto come azione concentrata. Guadagna tratto incorporeo, immunità a precisione, resistenza al danno fisico (metà livello, doppia contro non magico), debolezza alla forza (metà livello). Deve rimanere entro 18 m e mantenere linea d\'effetto.',
        },
    },
};

// ============================================
// STATE MANAGEMENT FUNCTIONS
// ============================================

/**
 * Get the maximum number of apparitions an animist can attune to based on level
 */
export function getMaxApparitions(level: number): number {
    if (level >= 15) return 4;
    if (level >= 7) return 3;
    return 2;
}

/**
 * Animist as first or second class, read like ClassModalHost does to open the window: the choices are saved whenever the window is shown
 * (the second class only has effects with Dual Class on, see getApparitionLoreProficiencies).
 */
export function isAnimist(character: Character): boolean {
    const animist = getClassIdByName('Animist');
    return !!animist && (character.classId === animist || character.secondaryClassId === animist);
}

/** War of Immortals p. 56. This bond never occupies a class slot or grants a vessel spell. */
export function getDedicationApparition(character: Character, requireAttunement = false): Apparition | undefined {
    const choices = getEffectiveFeats(character).find(f => featIdMatches(f.featId, 'animist-dedication'))?.choiceMap;
    if (!choices?.apparition || (requireAttunement && choices.apparitionAttunement !== choices.apparition)) return undefined;
    return getApparitionById(choices.apparition);
}

/** War of Immortals p. 56. The bond, not daily attunement, extends only the Animist dedication's list. */
export function bondedSpellIds(character: Character, entry?: ArchetypeSpellcastingEntry): Set<string> {
    const ids = new Set<string>();
    if (entry ? entry.archetypeSlug !== 'animist' : character.spellcasting?.archetypeCasting !== 'Animist Archetype') return ids;
    const bond = getDedicationApparition(character);
    if (!bond) return ids;
    const slots = (entry ?? character.spellcasting)?.spellSlots;
    const basic = characterHasEffectiveFeatId(character, 'basic-animist-spellcasting');
    for (const spell of bond.spells) {
        if (spell.rank && (!basic || !slots?.[spell.rank]?.max)) continue;
        const id = getSpellBySlug(spell.id)?.id;
        if (id) ids.add(id);
    }
    return ids;
}

/**
 * Saved apparitions of the character ([] when missing or malformed, e.g. imported data). One position per slot: beyond the cap of the level
 * they are only parked, and '' is a slot left empty below a parked one. Readers of what is in effect use getActiveApparitions.
 */
function boundOf(character: Character): string[] {
    const bound = character.animistApparitions?.boundApparitions;
    return Array.isArray(bound) ? bound : [];
}

/** Apparitions in effect at the current level. The others stay saved: choices are never deleted because of the level. */
export function getActiveApparitions(character: Character): string[] {
    return boundOf(character).slice(0, getMaxApparitions(character.level)).filter(Boolean);
}

/**
 * The saved primary as it is stored, even parked above the level. ONLY for the Animist modal, which edits the choice and shows a parked
 * primary; every reader of what is in effect uses getActivePrimaryApparition (animistBoundReadsScan).
 */
export function getSavedPrimaryApparition(character: Character): string | undefined {
    return character.animistApparitions?.primaryApparition;
}

/** Primary in effect: the saved one, or the first active one while the saved one is parked above the level */
export function getActivePrimaryApparition(character: Character): string | undefined {
    const saved = getSavedPrimaryApparition(character);
    if (!saved) return undefined;
    const active = getActiveApparitions(character);
    return active.includes(saved) ? saved : active[0];
}

export function invocationTier(character: Character): number {
    return getProgressionValue<number>('animist-invocations', character.level) ?? 0;
}

export function animistPractice(character: Character) {
    const spec = typeof character.classSpecializationId === 'string' ? getSpecializationById(character.classSpecializationId) : undefined;
    return Object.values(ANIMISTIC_PRACTICES).find(p => p.name === spec?.name)?.id ?? character.animistApparitions?.animisticPractice;
}

export function hasDualInvocation(character: Character): boolean {
    return isAnimist(character) && animistPractice(character) === 'medium' && invocationTier(character) >= 2;
}

/** On older sheets, keep the first primary and use the first other active bond until chosen. */
export function getActivePrimaries(character: Character): string[] {
    const first = getActivePrimaryApparition(character);
    if (!first) return [];
    if (!hasDualInvocation(character)) return [first];
    const others = getActiveApparitions(character).filter(id => id !== first);
    const saved = character.animistApparitions?.secondPrimaryApparition;
    const second = saved && others.includes(saved) ? saved : others[0];
    return second ? [first, second] : [first];
}

export function setSecondPrimary(character: Character, id: string): Character {
    if (!hasDualInvocation(character) || !getActiveApparitions(character).includes(id) || id === getActivePrimaryApparition(character)) return character;
    return withApparitions(character, { secondPrimaryApparition: id });
}

/** Spirit familiar in effect: only while its apparition is active */
export function getActiveSpiritFamiliar(character: Character): NonNullable<Character['animistApparitions']>['spiritFamiliar'] {
    const familiar = character.animistApparitions?.spiritFamiliar;
    return familiar && getActiveApparitions(character).includes(familiar.apparitionId) ? familiar : undefined;
}

/** New character with `animistApparitions` updated: the original object is never written to */
function withApparitions(character: Character, changes: Partial<NonNullable<Character['animistApparitions']>>): Character {
    return {
        ...character,
        animistApparitions: { ...character.animistApparitions, boundApparitions: boundOf(character), ...changes },
    };
}

/**
 * Initialize animist apparition state with defaults
 */
export function initializeAnimistApparitions(character: Character): Character {
    if (!isAnimist(character)) return character;

    return withApparitions(character, character.animistApparitions ? {} : {
        primaryApparition: undefined,
        spiritFamiliar: undefined,
        animisticPractice: undefined,
        circleOfSpiritsUsed: false,
    });
}

/**
 * Set attuned apparitions (during daily preparations)
 */
export function setAttunedApparitions(character: Character, apparitionIds: string[]): Character {
    if (!isAnimist(character)) return character;

    const maxApparitions = getMaxApparitions(character.level);
    const chosen = apparitionIds.filter(id => ANIMIST_APPARITIONS.some(a => a.id === id)).slice(0, maxApparitions);

    // What is parked above the cap of this level keeps its position and comes back with the level
    const parked = boundOf(character).slice(maxApparitions).map(id => (chosen.includes(id) ? '' : id));
    while (parked.length > 0 && !parked[parked.length - 1]) parked.pop();
    const bound = parked.length > 0
        ? [...chosen, ...Array<string>(maxApparitions - chosen.length).fill(''), ...parked]
        : chosen;

    // Set primary to first if not set or not in bound list
    const primary = character.animistApparitions?.primaryApparition;
    // Spirit Familiar: «If you disperse the apparition you have manifested as a familiar, the familiar is destroyed»
    const familiar = character.animistApparitions?.spiritFamiliar;

    return withApparitions(character, {
        boundApparitions: bound,
        primaryApparition: primary && bound.includes(primary) ? primary : chosen[0],
        spiritFamiliar: familiar && bound.includes(familiar.apparitionId) ? familiar : undefined,
    });
}

/**
 * Set primary apparition (grants vessel spell)
 */
export function setPrimaryApparition(character: Character, apparitionId: string): Character {
    if (!isAnimist(character)) return character;

    // Only an active apparition: '' (empty slot) and parked ones are rejected
    const active = getActiveApparitions(character);
    if (!active.includes(apparitionId)) return withApparitions(character, {});
    const [first, second] = getActivePrimaries(character);
    const saved = character.animistApparitions?.secondPrimaryApparition;
    // Keep an implicit second primary stable when changing the first. Leave parked choices alone.
    if (second && (!saved || active.includes(saved))) {
        return withApparitions(character, {
            primaryApparition: apparitionId,
            secondPrimaryApparition: second === apparitionId ? first : second,
        });
    }
    return withApparitions(character, { primaryApparition: apparitionId });
}

/**
 * Set animistic practice
 */
export function setAnimisticPractice(character: Character, practice: AnimisticPractice | undefined): Character {
    if (!isAnimist(character)) return character;

    return withApparitions(character, { animisticPractice: practice });
}

/**
 * Get all lore skills from bound apparitions
 */
export function getApparitionLoreSkills(character: Character): string[] {
    const loreSkills: string[] = [];
    getActiveApparitions(character).forEach(apparitionId => {
        const apparition = ANIMIST_APPARITIONS.find(a => a.id === apparitionId);
        if (apparition) {
            loreSkills.push(...apparition.loreSkills);
        }
    });

    return [...new Set(loreSkills)]; // Remove duplicates
}

/**
 * Get all apparition spells from bound apparitions
 */
export function getApparitionSpells(character: Character): ApparitionSpell[] {
    const spells: ApparitionSpell[] = [];
    getActiveApparitions(character).forEach(apparitionId => {
        const apparition = ANIMIST_APPARITIONS.find(a => a.id === apparitionId);
        if (apparition) {
            spells.push(...apparition.spells);
        }
    });

    // Remove duplicates (same spell from multiple apparitions)
    const uniqueSpells = spells.filter((spell, index, self) =>
        index === self.findIndex(s => s.id === spell.id)
    );

    return uniqueSpells;
}

/**
 * Get vessel spell from primary apparition
 */
export function getVesselSpell(character: Character): { id: string; name: string; nameIt: string } | null {
    const primaryApparitionId = getActivePrimaryApparition(character);
    if (!primaryApparitionId) return null;

    const apparition = ANIMIST_APPARITIONS.find(a => a.id === primaryApparitionId);
    if (!apparition) return null;

    return {
        id: apparition.vesselSpell,
        name: apparition.vesselSpellName,
        nameIt: getVesselSpellNameIt(apparition),
    };
}

/**
 * Get apparition by ID
 */
export function getApparitionById(id: string): Apparition | undefined {
    return ANIMIST_APPARITIONS.find(a => a.id === id);
}

/**
 * Get animistic practice by ID
 */
export function getPracticeById(id: AnimisticPractice): typeof ANIMISTIC_PRACTICES[AnimisticPractice] {
    return ANIMISTIC_PRACTICES[id];
}

/**
 * Get practice invocations based on character level
 */
export function getPracticeInvocations(character: Character): {
    first: typeof ANIMISTIC_PRACTICES.liturgist.firstInvocation;
    second?: typeof ANIMISTIC_PRACTICES.liturgist.secondInvocation;
    third?: typeof ANIMISTIC_PRACTICES.liturgist.thirdInvocation;
} | null {
    const id = animistPractice(character);
    if (!id) return null;
    const practice = ANIMISTIC_PRACTICES[id];
    const tier = invocationTier(character);

    return {
        first: practice.firstInvocation,
        second: tier >= 2 ? practice.secondInvocation : undefined,
        third: tier >= 3 ? practice.thirdInvocation : undefined,
    };
}

/** The retired Practice button and the save toggle could both be on. Consume the old flag only once. */
export function migrateRelinquishControl(character: Character): Character {
    const state = character.animistApparitions;
    if (state?.relinquishControlActive === undefined) return character;
    const { relinquishControlActive, ...animistApparitions } = state;
    const activeToggles = relinquishControlActive === true
        ? [...new Set([...(character.activeToggles ?? []), 'self:effect:relinquish-control-save'])]
        : character.activeToggles;
    return { ...character, animistApparitions, activeToggles };
}

/**
 * Set Spirit Familiar (Shaman practice); `undefined` removes it, '' and non-active ids are rejected (nothing changes)
 */
export function setSpiritFamiliar(character: Character, apparitionId: string | undefined): Character {
    if (!isAnimist(character)) return character;

    if (apparitionId === undefined) return withApparitions(character, { spiritFamiliar: undefined });

    return withApparitions(character, getActiveApparitions(character).includes(apparitionId)
        ? { spiritFamiliar: { apparitionId, active: true, abilities: [] } }
        : {});
}

/**
 * Set Eternal Guide settlement (Level 20 feat)
 */
export function setEternalGuideSettlement(character: Character, settlement: string | undefined): Character {
    if (!isAnimist(character)) return character;

    return withApparitions(character, { eternalGuideSettlement: settlement });
}

/**
 * Get animist summary for display
 */
export function getAnimistSummary(character: Character, language: 'en' | 'it' = 'en'): {
    boundCount: number;
    maxBound: number;
    primaryName: string;
    practiceName?: string;
    hasSpiritFamiliar: boolean;
    vesselSpell?: { id: string; name: string };
} {
    if (!isAnimist(character) || !character.animistApparitions) {
        return {
            boundCount: 0,
            maxBound: getMaxApparitions(character.level),
            primaryName: language === 'it' ? 'Nessuno' : 'None',
            hasSpiritFamiliar: false,
        };
    }

    const activePrimary = getActivePrimaryApparition(character);
    const primaryApparition = activePrimary ? getApparitionById(activePrimary) : null;

    const practice = character.animistApparitions.animisticPractice
        ? ANIMISTIC_PRACTICES[character.animistApparitions.animisticPractice]
        : null;

    const vesselSpell = getVesselSpell(character);

    return {
        boundCount: getActiveApparitions(character).length,
        maxBound: getMaxApparitions(character.level),
        primaryName: primaryApparition
            ? (language === 'it' ? primaryApparition.nameIt : primaryApparition.name)
            : (language === 'it' ? 'Nessuno' : 'None'),
        practiceName: practice
            ? (language === 'it' ? practice.nameIt : practice.name)
            : undefined,
        hasSpiritFamiliar: !!getActiveSpiritFamiliar(character)?.active,
        vesselSpell: vesselSpell ? {
            id: vesselSpell.id,
            name: language === 'it' ? vesselSpell.nameIt : vesselSpell.name,
        } : undefined,
    };
}
