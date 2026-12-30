/**
 * Cleric Domain System
 *
 * Clerics can select domains from their deity's list, gaining domain spells
 * as focus spells. Domain spells are automatically heightened to half the cleric's level.
 *
 * Key Features:
 * - Domain Initiate feat (Level 1) - Select one domain, gain initial domain spell
 * - Advanced Domain feat (Level 8) - Select another domain or gain advanced domain spell
 * - Expanded Domain Initiate feat (Level 4) - Select an additional domain
 * - Domain Focus feat (Level 12) - Cast domain spells with 1 fewer action (typically down to 1 action)
 *
 * Domains grant initial domain spells (Level 1) and advanced domain spells (Level 8)
 */

import type { Character } from '../types/character';
import { getDeityById } from '../data/deities';
import { getWeapons } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classMetadata';
import { isVindicator } from './rangerHuntersEdge';
import { getEffectiveFeats, isSuspendedFeatGrant } from './featSlotUsage';
import { BATTLE_CREED_REACTIVE_STRIKE_GRANT } from './grantTags';
import { featIdMatches } from './featIdMatch';
import { isBattleCreed } from './clericBattleCreed';
import { getSyncretismDomains } from './clericSyncretism';
import { isDomainInitiateFromFeat } from './domainInitiateSources';
import { getAutoHeightenRank } from './spellRanks';

// ============================================
// DOMAIN DATA TYPES
// ============================================

export interface DomainSpell {
    domainId: string;
    domainName: string;
    domainNameIt: string;
    spellId: string;
    spellLevel: number; // 1 for initial, 8 for advanced
    isAdvanced: boolean;
}

export interface ClericDomainState {
    selectedDomains: string[]; // Domain IDs selected through feats
    domainSpells: DomainSpell[]; // Domain spells granted
}

// ============================================
// DOMAIN DEFINITIONS
// ============================================

// Remaster (Player Core, Divine Mysteries, ...) cleric domains. initialSpellId / advancedSpellId are the
// Foundry _id of the focus spell (the id stored in spellcasting.focusSpells); the comment gives the spell name.
export const DOMAINS: Record<string, {
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    initialSpellId: string; // Level 1 domain spell
    advancedSpellId?: string; // Level 8 domain spell
}> = {
    'abomination': {
        name: 'Abomination',
        nameIt: 'Abominio',
        description: 'You seek to instill abhorrence and horror in those around you',
        descriptionIt: 'Cerchi di instillare ripugnanza e orrore in chi ti circonda',
        initialSpellId: '6GjJtLJnwC18Y0aZ', // Lift Nature's Caul
        advancedSpellId: '0qA4MfMkFklOz2Lk', // Fearful Feast
    },
    'air': {
        name: 'Air',
        nameIt: 'Aria',
        description: 'Wind, clouds, and the sky',
        descriptionIt: 'Vento, nuvole e cielo',
        initialSpellId: 'myC2EIrsjmB8xosi', // Pushing Gust
        advancedSpellId: 'L8pzCOi7Jzx5ALs9', // Disperse into Air
    },
    'ambition': {
        name: 'Ambition',
        nameIt: 'Ambizione',
        description: 'Goals and drive to succeed',
        descriptionIt: 'Obiettivi e voglia di successo',
        initialSpellId: 'Dj44lViYKvOJ8a53', // Ignite Ambition
        advancedSpellId: 'NOB92Wpn7jXvtyVW', // Competitive Edge
    },
    'change': {
        name: 'Change',
        nameIt: 'Cambiamento',
        description: 'Transformation and alteration',
        descriptionIt: 'Trasformazione e alterazione',
        initialSpellId: 'GUnw9YXaW3YyaCAU', // Adapt Self
        advancedSpellId: 'GoKkejPj5yWJPIPK', // Adaptive Ablation
    },
    'cities': {
        name: 'Cities',
        nameIt: 'Città',
        description: 'Civilization and urban areas',
        descriptionIt: 'Civilizzazione e aree urbane',
        initialSpellId: 'yH13KXUK2x093NUv', // Face in the Crowd
        advancedSpellId: 'ivKnEtI1z4UqEKIA', // Pulse of Civilization
    },
    'cold': {
        name: 'Cold',
        nameIt: 'Freddo',
        description: 'You control ice, snow, and freezing temperatures',
        descriptionIt: 'Controlli ghiaccio, neve e temperature gelide',
        initialSpellId: 'DeNz6eAUlE0IE9U3', // Winter Bolt
        advancedSpellId: 'wjJW9hWY5CkkMvY5', // Diamond Dust
    },
    'confidence': {
        name: 'Confidence',
        nameIt: 'Fiducia',
        description: 'You overcome your fear and project pride',
        descriptionIt: 'Superi la tua paura e proietti orgoglio',
        initialSpellId: 'Q25JQAgnJSGgFDKZ', // Veil of Confidence
        advancedSpellId: 'J8pL8yTshga8QOk8', // Delusional Pride
    },
    'creation': {
        name: 'Creation',
        nameIt: 'Creazione',
        description: 'Bringing things into existence',
        descriptionIt: 'Portare le cose in esistenza',
        initialSpellId: 'xTpp8dHZsNMDm75B', // Creative Splash
        advancedSpellId: 'eb4FXf62NYArTqek', // Artistic Flourish
    },
    'darkness': {
        name: 'Darkness',
        nameIt: 'Oscurità',
        description: 'Shadows and the absence of light',
        descriptionIt: 'Ombre e assenza di luce',
        initialSpellId: 'SE0fbgBj7atuukdv', // Cloak of Shadow
        advancedSpellId: '2WNFbvToMsEGxmeK', // Darkened Sight
    },
    'death': {
        name: 'Death',
        nameIt: 'Morte',
        description: 'The end of life and undead',
        descriptionIt: 'La fine della vita e non morti',
        initialSpellId: 'HG4afO9EOGEU9bZN', // Death's Call
        advancedSpellId: 'J5MNC4xq3CHH31qT', // Eradicate Undeath
    },
    'decay': {
        name: 'Decay',
        nameIt: 'Decomposizione',
        description: 'You have the power to spoil and deteriorate matter',
        descriptionIt: 'Hai il potere di far marcire e deteriorare la materia',
        initialSpellId: '7tp97g0UCJ9wOrd5', // Withering Grasp
        advancedSpellId: '2RhZkHNv8ajq0yLq', // Fallow Field
    },
    'destruction': {
        name: 'Destruction',
        nameIt: 'Distruzione',
        description: 'Ruin and catastrophe',
        descriptionIt: 'Rovina e catastrofe',
        initialSpellId: '0H1ozccQGGFLUwFI', // Cry of Destruction
        advancedSpellId: '7d4DUTDIlzDa8OvX', // Destructive Aura
    },
    'disorientation': {
        name: 'Disorientation',
        nameIt: 'Disorientamento',
        description: 'You can bewilder and perplex your foes',
        descriptionIt: 'Sai disorientare e confondere i tuoi nemici',
        initialSpellId: 'XhgMx9WC6NfXd9RP', // Clouded Focus
        advancedSpellId: 'HisaZTk67YAxLGBq', // Ephemeral Hazards
    },
    'dragon': {
        name: 'Dragon',
        nameIt: 'Drago',
        description: 'You draw on the power of dragons, linnorms, and other powerful reptilian creatures',
        descriptionIt: 'Attingi al potere dei draghi, dei linnorm e di altre potenti creature rettiliane',
        initialSpellId: 'S6Kkk15MWGqzC00a', // Draconic Barrage
        advancedSpellId: 'FSu6ZKxr3xdS75wq', // Roar of the Dragon
    },
    'dreams': {
        name: 'Dreams',
        nameIt: 'Sogni',
        description: 'You have the power to enter and manipulate dreams',
        descriptionIt: 'Hai il potere di entrare nei sogni e manipolarli',
        initialSpellId: 'BRtKFk0PKfWIlCAB', // Sweet Dream
        advancedSpellId: 'PztLrElcZfLwRnEq', // Dreamer's Call
    },
    'dust': {
        name: 'Dust',
        nameIt: 'Polvere',
        description: 'You have the power to dry and crumble what opposes you',
        descriptionIt: 'Hai il potere di inaridire e sgretolare ciò che si oppone a te',
        initialSpellId: '7CUgqHunmHfW2lC5', // Parch
        advancedSpellId: 'K1wmI4qPmRhFczmy', // Dust Storm
    },
    'duty': {
        name: 'Duty',
        nameIt: 'Dovere',
        description: 'You defend oaths and carry out your divine missions with great dedication',
        descriptionIt: 'Difendi i giuramenti e porti a termine le tue missioni divine con grande dedizione',
        initialSpellId: 'AYN0UihkU8Fa8yC6', // Swear Oath
        advancedSpellId: 'caehfpQz7yp9yNzz', // Dutiful Challenge
    },
    'earth': {
        name: 'Earth',
        nameIt: 'Terra',
        description: 'Stone, metal, and soil',
        descriptionIt: 'Pietra, metallo e suolo',
        initialSpellId: 'pRKaEXnjGJXbPHPC', // Hurtling Stone
        advancedSpellId: 'cBUuG1yJHGeKffpg', // Localized Quake
    },
    'family': {
        name: 'Family',
        nameIt: 'Famiglia',
        description: 'You aid and protect your family and community more effectively',
        descriptionIt: 'Aiuti e proteggi la tua famiglia e la tua comunità con maggiore efficacia',
        initialSpellId: 'YGRpHU5yxw73mls8', // Soothing Words
        advancedSpellId: 'tYLBjOTvBVn9JtRb', // Unity
    },
    'fate': {
        name: 'Fate',
        nameIt: 'Destino',
        description: 'Destiny and fortune',
        descriptionIt: 'Destino e fortuna',
        initialSpellId: 'Vvxgn7saUPW2bJhb', // Read Fate
        advancedSpellId: 'GqvKSxzN7A7kuFk4', // Tempt Fate
    },
    'fire': {
        name: 'Fire',
        nameIt: 'Fuoco',
        description: 'Flame and heat',
        descriptionIt: 'Fiamma e calore',
        initialSpellId: 'oJKZi8OQgmVXHOc0', // Fire Ray
        advancedSpellId: 'y7Tusv3CieZktkkV', // Flame Barrier
    },
    'freedom': {
        name: 'Freedom',
        nameIt: 'Libertà',
        description: 'Liberation from restraint',
        descriptionIt: 'Liberazione dalla restrizione',
        initialSpellId: 'gwOYh5zMVZB0HNcT', // Unimpeded Stride
        advancedSpellId: '2jB9eyX7YekwoCvA', // Word of Freedom
    },
    'glyph': {
        name: 'Glyph',
        nameIt: 'Glifo',
        description: 'You wield power over written words and symbols',
        descriptionIt: 'Eserciti potere su parole e simboli scritti',
        initialSpellId: 'ifXNOhtmU4fKL68v', // Redact
        advancedSpellId: 'vhe9DduqaivMs8FV', // Ghostly Transcription
    },
    'healing': {
        name: 'Healing',
        nameIt: 'Guarigione',
        description: 'Restoring health and curing',
        descriptionIt: 'Ripristinare la salute e curare',
        initialSpellId: 'rhJyqB9g3ziImQgM', // Healer's Blessing
        advancedSpellId: '4nHYSMHito1GUXlm', // Rebuke Death
    },
    'indulgence': {
        name: 'Indulgence',
        nameIt: 'Indulgenza',
        description: 'You feast mightily and can shake off the effects of overindulging',
        descriptionIt: 'Banchetti con gran gusto e sai scrollarti di dosso gli effetti dell’eccesso',
        initialSpellId: 'mFHQ2u4LWiejqKQG', // Overstuff
        advancedSpellId: 'ZeHeNQ5BNq6m5F1j', // Take its Course
    },
    'introspection': {
        name: 'Introspection',
        nameIt: 'Introspezione',
        description: 'You guide others in examining their lives, emotions, and motivations to ultimately become a truer version of themselves—a difficult and often painful process',
        descriptionIt: 'Guidi gli altri a esaminare la propria vita, le proprie emozioni e le proprie motivazioni per diventare, alla fine, una versione più autentica di sé: un processo difficile e spesso doloroso',
        initialSpellId: 'R569jdqpNry8m0TJ', // Guided Introspection
        advancedSpellId: 'VGK9s6LCMMS027zP', // Confront Selves
    },
    'knowledge': {
        name: 'Knowledge',
        nameIt: 'Conoscenza',
        description: 'Learning and information',
        descriptionIt: 'Apprendimento e informazioni',
        initialSpellId: 'dXIRotMLsABDQQSB', // Scholarly Recollection
        advancedSpellId: 'l6zjNysNedpJcmDT', // Know the Enemy
    },
    'lightning': {
        name: 'Lightning',
        nameIt: 'Fulmine',
        description: 'You control electricity, thunder, and storms',
        descriptionIt: 'Controlli elettricità, tuoni e tempeste',
        initialSpellId: 'g1eY1vN44mgluE33', // Charged Javelin
        advancedSpellId: 'VUwpDY4Z91s9QCg0', // Bottle the Storm
    },
    'luck': {
        name: 'Luck',
        nameIt: 'Fortuna',
        description: 'Fortune and chance',
        descriptionIt: 'Fortuna e caso',
        initialSpellId: 'Fr2CGvWcgSyLcUi7', // Bit of Luck
        advancedSpellId: '7OwZHalOdRCRnFmZ', // Lucky Break
    },
    'magic': {
        name: 'Magic',
        nameIt: 'Magia',
        description: 'You perform the unexpected and inexplicable',
        descriptionIt: 'Compi l’inaspettato e l’inspiegabile',
        initialSpellId: 'u4FGIUQgruLjml7J', // Magic's Vessel
        advancedSpellId: '2SYq0ZTsOtJEigFx', // Mystic Beacon
    },
    'metal': {
        name: 'Metal',
        nameIt: 'Metallo',
        description: 'You manipulate flexible mutable metal',
        descriptionIt: 'Manipoli il metallo flessibile e mutevole',
        initialSpellId: 'YKexU7BkwNq4ESCc', // Serrate
        advancedSpellId: 'pZBovpzdBNLQQQmE', // Repel Metal
    },
    'might': {
        name: 'Might',
        nameIt: 'Potenza',
        description: 'Physical power and strength',
        descriptionIt: 'Potenza fisica e forza',
        initialSpellId: 'UGJzJRJDoonfWqqI', // Athletic Rush
        advancedSpellId: 'eG1fBodYwolaXK98', // Enduring Might
    },
    'moon': {
        name: 'Moon',
        nameIt: 'Luna',
        description: 'You command powers associated with the moon',
        descriptionIt: 'Comandi i poteri associati alla luna',
        initialSpellId: 'SuBtUJiU6DbSJYIw', // Moonbeam
        advancedSpellId: 'oXCwHBeDja4e0Mx0', // Touch of the Moon
    },
    'naga': {
        name: 'Naga',
        nameIt: 'Naga',
        description: 'Like many nagas, you believe you understand your place in the Universe, try to help those who don’t, and dissuade those who would serve to fool others into straying from their purpose',
        descriptionIt: 'Come molte naga, credi di comprendere il tuo posto nell’Universo, cerchi di aiutare chi non lo comprende e di dissuadere chi vorrebbe ingannare gli altri facendoli allontanare dal loro scopo',
        initialSpellId: 'JkyUu62rLxcNT4K9', // Chastising Retort
        advancedSpellId: 'jLc8tHSNeXm0RvMQ', // Show the Path
    },
    'nature': {
        name: 'Nature',
        nameIt: 'Natura',
        description: 'Plants and the natural world',
        descriptionIt: 'Piante e mondo naturale',
        initialSpellId: 'nnSipUPNd3sm5vYL', // Vibrant Thorns
        advancedSpellId: 'vSSKyUdrHu86E5Gk', // Nature's Bounty
    },
    'nightmares': {
        name: 'Nightmares',
        nameIt: 'Incubi',
        description: 'You fill minds with horror and dread',
        descriptionIt: 'Riempi le menti di orrore e terrore',
        initialSpellId: 'DU5daB09xwfE1y38', // Waking Nightmare
        advancedSpellId: 'skvgOWNTitLehL0b', // Shared Nightmare
    },
    'nothingness': {
        name: 'Nothingness',
        nameIt: 'Vuoto',
        description: 'You draw power from emptiness',
        descriptionIt: 'Attingi potere dal vuoto',
        initialSpellId: '0cF9HvHzzWSbCFBP', // Empty Inside
        advancedSpellId: 'iMmexY6ZosLS4I5R', // Door to Beyond
    },
    'pain': {
        name: 'Pain',
        nameIt: 'Dolore',
        description: 'You punish those who displease you with the sharp sting of pain',
        descriptionIt: 'Punisci chi ti dispiace con il pungente morso del dolore',
        initialSpellId: 'xn0V2HDrmDWNzPEt', // Savor the Sting
        advancedSpellId: 'SSsUC7rZo0CwayPn', // Retributive Pain
    },
    'passion': {
        name: 'Passion',
        nameIt: 'Passione',
        description: 'Emotion and desire',
        descriptionIt: 'Emozione e desiderio',
        initialSpellId: 'ut9IhJ9jSZSHDUop', // Charming Touch
        advancedSpellId: 'jJphHQlENHFlSElH', // Captivating Adoration
    },
    'perfection': {
        name: 'Perfection',
        nameIt: 'Perfezione',
        description: 'Flawlessness and excellence',
        descriptionIt: 'Senza difetti ed eccellenza',
        initialSpellId: 'cDFAQN7Z3es07WSA', // Perfected Mind
        advancedSpellId: '8ifpNZkaxrbs3dBJ', // Perfected Body
    },
    'plague': {
        name: 'Plague',
        nameIt: 'Pestilenza',
        description: 'You wield disease and pestilence like a weapon',
        descriptionIt: 'Brandisci malattia e pestilenza come un’arma',
        initialSpellId: 'NkeLctXo9FLGnDhi', // Divine Plagues
        advancedSpellId: '6nTBr5XNuKOuPM5m', // Foul Miasma
    },
    'protection': {
        name: 'Protection',
        nameIt: 'Protezione',
        description: 'Safety and defense',
        descriptionIt: 'Sicurezza e difesa',
        initialSpellId: 'rQYob0QMJ0I1U2sU', // Protector's Sacrifice
        advancedSpellId: 'DH9Y3RQGWO0GzXGU', // Protector's Sphere
    },
    'repose': {
        name: 'Repose',
        nameIt: 'Riposo',
        description: 'Rest and peace',
        descriptionIt: 'Riposo e pace',
        initialSpellId: 'cJq5NarY0eOZN74A', // Share Burden
        advancedSpellId: 'yY1H5zhO5dHmD8lz', // Font of Serenity
    },
    'secrecy': {
        name: 'Secrecy',
        nameIt: 'Segretezza',
        description: 'You protect secrets and keep them hidden',
        descriptionIt: 'Proteggi i segreti e li tieni nascosti',
        initialSpellId: '1RxPW9I70Nd7wokz', // Whispering Quiet
        advancedSpellId: 'OsrtOeG0TvDNnEFH', // Safeguard Secret
    },
    'sorrow': {
        name: 'Sorrow',
        nameIt: 'Tristezza',
        description: 'You have a powerful and painful connection to melancholy and sadness',
        descriptionIt: 'Hai un legame potente e doloroso con la malinconia e la tristezza',
        initialSpellId: 'T90ij2uu6ZaBaSXV', // Lament
        advancedSpellId: 'eCniO6INHNfc9Svr', // Overflowing Sorrow
    },
    'soul': {
        name: 'Soul',
        nameIt: 'Anima',
        description: 'You wield power over the spiritual',
        descriptionIt: 'Eserciti potere sullo spirituale',
        initialSpellId: 'rVhHaWqUsVUO4GuY', // Eject Soul
        advancedSpellId: 'QE9f3OxvvBThymD4', // Ectoplasmic Interstice
    },
    'star': {
        name: 'Star',
        nameIt: 'Stella',
        description: 'You command the power of the stars',
        descriptionIt: 'Comandi il potere delle stelle',
        initialSpellId: 'Yrek2Yd4k3DPC2zV', // Zenith Star
        advancedSpellId: 'KG7amdeXWc7MjGXe', // Asterism
    },
    'sun': {
        name: 'Sun',
        nameIt: 'Sole',
        description: 'The sun and daylight',
        descriptionIt: 'Il sole e la luce del giorno',
        initialSpellId: 'zul5cBTfr7NXHBZf', // Dazzling Flash
        advancedSpellId: '8XuNn0h0rHE24m3B', // Vital Luminance
    },
    'swarm': {
        name: 'Swarm',
        nameIt: 'Sciame',
        description: 'Groups and collective action',
        descriptionIt: 'Gruppi e azione collettiva',
        initialSpellId: '5wjl0ZwEvvUh7sor', // Swarmsense
        advancedSpellId: 'Pd2M1XY8EXrSfWgJ', // Swarm Form
    },
    'time': {
        name: 'Time',
        nameIt: 'Tempo',
        description: 'You reign over the flow of time',
        descriptionIt: 'Regni sul flusso del tempo',
        initialSpellId: '3wmX7htzOXiHLdAn', // Delay Consequence
        advancedSpellId: 'cOwSsSXRsBaXUvlr', // Stasis
    },
    'toil': {
        name: 'Toil',
        nameIt: 'Fatica',
        description: 'You work constantly and refuse to let anything stand in your way',
        descriptionIt: 'Lavori senza sosta e non permetti a nulla di ostacolarti',
        initialSpellId: 'HOj2YsTpkoMpYJH9', // Practice Makes Perfect
        advancedSpellId: 'gzvRDpM6EvcfYHeu', // Tireless Worker
    },
    'travel': {
        name: 'Travel',
        nameIt: 'Viaggio',
        description: 'You have power over movement and journeys',
        descriptionIt: 'Hai potere su movimento e viaggi',
        initialSpellId: 'cOjlzWerBwbPWVkX', // Agile Feet
        advancedSpellId: 'LrhTFHUtSS9ahogL', // Traveler's Transit
    },
    'trickery': {
        name: 'Trickery',
        nameIt: 'Inganno',
        description: 'You deceive others and cause mischief',
        descriptionIt: 'Inganni gli altri e crei scompiglio',
        initialSpellId: 'P9bqJsF3WkxGAJKJ', // Sudden Shift
        advancedSpellId: 'ZhLYJlOZzUB1OKoe', // Trickster's Twin
    },
    'truth': {
        name: 'Truth',
        nameIt: 'Verità',
        description: 'Reality and honesty',
        descriptionIt: 'Realtà e onestà',
        initialSpellId: 'aF7RiG7c8GzSQLYt', // Word of Truth
        advancedSpellId: 'ZjbVgIIqMstmdkqP', // Glimpse the Truth
    },
    'tyranny': {
        name: 'Tyranny',
        nameIt: 'Tirannia',
        description: 'Oppression and subjugation',
        descriptionIt: 'Oppressione e sottomissione',
        initialSpellId: 'MmQiEc7aM9PDLO2J', // Touch of Obedience
        advancedSpellId: '4DaHIgtMBTyxebY3', // Commanding Lash
    },
    'undeath': {
        name: 'Undeath',
        nameIt: 'Non Morti',
        description: 'Your magic carries close ties to the undead',
        descriptionIt: 'La tua magia ha stretti legami con i non morti',
        initialSpellId: 'GYI4xloAgkm6tTrT', // Touch of Undeath
        advancedSpellId: 'qzsQmpiQodHBBWYI', // Malignant Sustenance
    },
    'vigil': {
        name: 'Vigil',
        nameIt: 'Veglia',
        description: 'You watch over those long passed and guard their secrets',
        descriptionIt: 'Vegli su chi è scomparso da tempo e custodisci i loro segreti',
        initialSpellId: 'RztmhJrLLQWoGVdB', // Object Memory
        advancedSpellId: 'nrW6lGV4xDMqLS3P', // Remember the Lost
    },
    'water': {
        name: 'Water',
        nameIt: 'Acqua',
        description: 'Water and ice',
        descriptionIt: 'Acqua e ghiaccio',
        initialSpellId: 'iAnpxrLaBU4V6Sej', // Tidal Surge
        advancedSpellId: 'K4LXpaBWrGy6jIER', // Downpour
    },
    'wealth': {
        name: 'Wealth',
        nameIt: 'Ricchezza',
        description: 'Money and prosperity',
        descriptionIt: 'Soldi e prosperità',
        initialSpellId: 'ZeftDoh0nFAXBAWY', // Appearance of Wealth
        advancedSpellId: 'APTMURAW1N0Wpk4w', // Precious Metals
    },
    'wood': {
        name: 'Wood',
        nameIt: 'Legno',
        description: 'You command the indomitable power of wood',
        descriptionIt: 'Comandi l’indomabile potere del legno',
        initialSpellId: 'aHu20NHj7YIqxr80', // Arms Of Nature
        advancedSpellId: 'Up4zLmZDgciUDpIv', // Wood Walk
    },
    'zeal': {
        name: 'Zeal',
        nameIt: 'Zelo',
        description: 'Religious fervor',
        descriptionIt: 'Fervore religioso',
        initialSpellId: 'W37iBXLsY2trJ1rS', // Weapon Surge
        advancedSpellId: 'I8CPe9Pp7GABqOyB', // Zeal for Battle
    },
};

// ============================================
// DOMAIN INITIATE DETECTION
// ============================================

/**
 * Get the number of Domain Initiate feats the character has
 * Each Domain Initiate feat grants one domain selection
 */
export function getDomainInitiateCount(character: Character): number {
    // getEffectiveFeats: una copia presa sopra il livello attuale non dà ancora la scelta di dominio (invariante del builder)
    return getEffectiveFeats(character).filter(feat =>
        feat.featId === 'domain-initiate' || feat.featId === 'hT4INKGtly4QY8KN'
    ).length;
}

/**
 * Check if character has Domain Initiate feat
 */
export function hasDomainInitiate(character: Character): boolean {
    return getDomainInitiateCount(character) > 0;
}

/**
 * Check if character has Advanced Domain feat
 * Advanced Domain grants an advanced domain spell (Level 8)
 */
export function hasAdvancedDomain(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        isAdvancedDomainId(feat.featId)
    );
}

/**
 * Check if character has Expanded Domain Initiate feat
 * Expanded Domain Initiate grants an additional domain selection (Level 4)
 */
export function hasExpandedDomainInitiate(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        isExpandedDomainId(feat.featId)
    );
}

/**
 * Get the total number of domain selections available
 * Base: Domain Initiate count
 * +1 if has Expanded Domain Initiate
 * +1 if has Advanced Domain
 */
export function getTotalDomainSelections(character: Character): number {
    let count = getDomainInitiateCount(character);
    if (hasExpandedDomainInitiate(character)) {
        count += 1;
    }
    if (hasAdvancedDomain(character)) {
        count += 1;
    }
    return count;
}

/**
 * Check if character has Domain Focus feat
 * Domain Focus: whenever you Refocus, the focus pool is completely refilled
 */
export function hasDomainFocus(character: Character): boolean {
    // 'domainFocus' = old camelCase form some saves still hold (a literal, not in the data: kept as a second id)
    return getEffectiveFeats(character).some(feat => featIdMatches(feat.featId, 'domain-focus') || feat.featId === 'domainFocus');
}

// ============================================
// DOMAIN SPELL MANAGEMENT
// ============================================

export const SPLINTER_FLAGS = ['splinterDomain1', 'splinterDomain2', 'splinterDomain3', 'splinterDomain4'];

// Anathema is prose. Exclude direct prohibitions and leave contextual ones to the table.
function allowsOutsideDomain(domain: string, taboo = '') {
    if (domain === 'undeath' && /\bcreate (?:or control )?undead\b/i.test(taboo)) return false;
    if (domain === 'trickery' && /(?:^|[,;] )lie(?:[,;]|$)/i.test(taboo)) return false;
    return true;
}

/** Divine Mysteries p. 9. Consult the original lists even after the four choices replace them. */
export function splinterOptions(character: Character, others: string[]) {
    const deity = character.deityId && getDeityById(character.deityId);
    if (!deity) return [];
    const listed = new Set([...deity.domains, ...(deity.alternateDomains ?? [])]);
    const external = others.some(d => d && !listed.has(d));
    return Object.keys(DOMAINS).filter(d => !others.includes(d)
        && (listed.has(d) || (!external && allowsOutsideDomain(d, deity.anathema))));
}

export function splinterFaith(character: Character) {
    const entry = getEffectiveFeats(character).find(f => f.featId === 'splinter-faith' || f.featId === 'dGFQvkDRmyvvf4IQ');
    if (!entry || !character.deityId) return;
    const deity = getDeityById(character.deityId);
    if (!deity) return;
    const primary = SPLINTER_FLAGS.map((flag, i) => entry.choiceMap?.[flag] ?? entry.choices?.[i] ?? '');
    // An incomplete or invalid plan never grants a partial replacement.
    if (new Set(primary).size !== primary.length || primary.some(d => !Object.prototype.hasOwnProperty.call(DOMAINS, d))) return;
    const listed = new Set([...deity.domains, ...(deity.alternateDomains ?? [])]);
    const outside = primary.filter(d => !listed.has(d));
    if (outside.length > 1 || (outside.length && !allowsOutsideDomain(outside[0], deity.anathema))) return;
    return {
        primary,
        alternate: [...listed].filter(d => !primary.includes(d)),
        external: outside[0],
    };
}

/** Only a focus spell of the outside domain changes rank. Never lower a spell below its printed rank. */
export function splinterSpellRank(character: Character, spell: { id: string; rank: number }): number | undefined {
    const external = splinterFaith(character)?.external;
    if (!external) return;
    const domain = DOMAINS[external];
    if (domain.initialSpellId === spell.id || domain.advancedSpellId === spell.id) {
        return Math.max(spell.rank, getAutoHeightenRank(character.level) - 1);
    }
}

// Expanded Domain Initiate still grants its saved alternate when the new faith promotes it.
// New choices remain restricted to the current alternates in getAlternateDomainOptions.
export function keepsDeityDomain(faith: NonNullable<ReturnType<typeof splinterFaith>>, domain: string, expanded: boolean) {
    return faith.primary.includes(domain) || (expanded && faith.alternate.includes(domain));
}

/** Get all selected domains for a character. */
export function getSelectedDomains(character: Character): string[] {
    const lvl = character.level || 1;
    const selectedDomains: string[] = [];
    const faith = splinterFaith(character);
    // Domains with an initial domain spell: Domain Initiate (any number of copies) and Expanded Domain Initiate
    // The doctrine grant can be restored at the end of a saved list. Read in plan order without moving any saved slots.
    const initiates = getEffectiveFeats(character).filter(f => f.level <= lvl && (isDomainInitiateId(f.featId) || isExpandedDomainId(f.featId)));
    initiates.sort((a, b) => a.level - b.level || Number(b.grantedBy === CLOISTERED_DOMAIN_GRANT) - Number(a.grantedBy === CLOISTERED_DOMAIN_GRANT));
    for (const feat of initiates) {
        const domain = feat.choices?.[0];
        if (!domain || selectedDomains.includes(domain)) continue;
        if (faith && !isDomainInitiateFromFeat(feat) && !keepsDeityDomain(faith, domain, isExpandedDomainId(feat.featId))) continue;
        selectedDomains.push(domain);
    }
    // Syncretism (Cloistered): a domain of the second deity
    for (const d of getSyncretismDomains(character)) {
        if (DOMAINS[d] && !selectedDomains.includes(d)) selectedDomains.push(d);
    }
    return selectedDomains;
}

/**
 * Domains whose advanced domain spell the character has: one per Advanced Domain feat (a domain for which
 * the character already has the initial spell). Not granted by level alone.
 */
export function getAdvancedDomainPicks(character: Character): string[] {
    const lvl = character.level || 1;
    const initial = getSelectedDomains(character);
    const out: string[] = [];
    for (const feat of getEffectiveFeats(character)) {
        if (feat.level > lvl || !isAdvancedDomainId(feat.featId)) continue;
        const d = feat.choices?.[0];
        if (d && initial.includes(d) && !out.includes(d)) out.push(d);
    }
    return out;
}

/**
 * Get domain spells for a character
 * Returns both initial and advanced domain spells
 */
export function getDomainSpells(character: Character): DomainSpell[] {
    const domainSpells: DomainSpell[] = [];
    const advanced = getAdvancedDomainPicks(character);

    getSelectedDomains(character).forEach(domainId => {
        const domain = DOMAINS[domainId];
        if (!domain) return;
        domainSpells.push({
            domainId,
            domainName: domain.name,
            domainNameIt: domain.nameIt,
            spellId: domain.initialSpellId,
            spellLevel: 1,
            isAdvanced: false,
        });
        // The advanced domain spell comes only from the Advanced Domain feat
        if (domain.advancedSpellId && advanced.includes(domainId)) {
            domainSpells.push({
                domainId,
                domainName: domain.name,
                domainNameIt: domain.nameIt,
                spellId: domain.advancedSpellId,
                spellLevel: 8,
                isAdvanced: true,
            });
        }
    });

    return domainSpells;
}

/**
 * Get initial domain spells (Level 1)
 */
export function getInitialDomainSpells(character: Character): DomainSpell[] {
    const allSpells = getDomainSpells(character);
    return allSpells.filter(spell => !spell.isAdvanced);
}

/**
 * Get advanced domain spells (Level 8)
 */
export function getAdvancedDomainSpells(character: Character): DomainSpell[] {
    const allSpells = getDomainSpells(character);
    return allSpells.filter(spell => spell.isAdvanced);
}

/**
 * Check if a character has access to a specific domain spell
 */
export function hasDomainSpell(character: Character, spellId: string): boolean {
    const domainSpells = getDomainSpells(character);
    return domainSpells.some(spell => spell.spellId === spellId);
}

// ============================================
// DOMAIN SELECTION VALIDATION
// ============================================

/**
 * Get available domains for a character based on their deity
 * Returns domains from the character's deity that they haven't already selected
 */
export function getAvailableDomains(character: Character): string[] {
    const selectedDomains = getSelectedDomains(character);
    return (splinterFaith(character)?.primary ?? Object.keys(DOMAINS)).filter(domain => !selectedDomains.includes(domain));
}

/**
 * Check if a domain can be selected by a character
 * Validates that the domain is in the character's deity's domain list
 */
export function canSelectDomain(character: Character, domainId: string): boolean {
    return splinterFaith(character)?.primary.includes(domainId) ?? Object.prototype.hasOwnProperty.call(DOMAINS, domainId);
}

// ============================================
// DOMAIN INFO FOR UI
// ============================================

/**
 * Get domain info for display
 */
export interface DomainInfo {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    selected: boolean;
    hasAdvancedSpell: boolean;
}

/**
 * Get all domains with their selection status for UI display
 */
export function getDomainsInfo(character: Character): DomainInfo[] {
    const selectedDomains = getSelectedDomains(character);

    return Object.entries(DOMAINS).map(([id, domain]) => ({
        id,
        name: domain.name,
        nameIt: domain.nameIt,
        description: domain.description,
        descriptionIt: domain.descriptionIt,
        selected: selectedDomains.includes(id),
        hasAdvancedSpell: domain.advancedSpellId !== undefined,
    }));
}

/**
 * Get domain system summary for UI display
 */
export interface DomainSystemSummary {
    hasDomainInitiate: boolean;
    domainSelections: number;
    totalSelections: number;
    domainSpellsCount: number;
    initialSpellsCount: number;
    advancedSpellsCount: number;
    hasDomainFocus: boolean;
}

/**
 * Get domain system summary for UI display
 */
export function getDomainSystemSummary(character: Character): DomainSystemSummary {
    const domainSpells = getDomainSpells(character);
    return {
        hasDomainInitiate: hasDomainInitiate(character),
        domainSelections: getSelectedDomains(character).length,
        totalSelections: getTotalDomainSelections(character),
        domainSpellsCount: domainSpells.length,
        initialSpellsCount: getInitialDomainSpells(character).length,
        advancedSpellsCount: getAdvancedDomainSpells(character).length,
        hasDomainFocus: hasDomainFocus(character),
    };
}

// ============================================
// CLOISTERED CLERIC: FREE DOMAIN INITIATE
// ============================================

export const CLOISTERED_DOMAIN_GRANT = 'doctrine:cloistered';

/**
 * Cloistered Cleric (the default doctrine) gains the Domain Initiate feat at 1st level (Player Core).
 * The granted entry is kept in character.feats (with its domain choice); switching to Warpriest removes it.
 * Pure: returns the same object when nothing changes.
 */
export function ensureCloisteredDomainInitiate(character: Character, isCleric: boolean): Character {
    const feats = character.feats || [];
    const granted = feats.find(f => f.grantedBy === CLOISTERED_DOMAIN_GRANT);
    const spec = Array.isArray(character.classSpecializationId)
        ? character.classSpecializationId[0]
        : character.classSpecializationId;
    const shouldHave = isCleric && spec !== 'doctrine_warpriest' && spec !== 'doctrine_battle_creed';
    if (shouldHave && !granted) {
        return {
            ...character,
            feats: [...feats, { featId: 'domain-initiate', level: 1, source: 'bonus', slotType: 'class', grantedBy: CLOISTERED_DOMAIN_GRANT }],
        };
    }
    if (!shouldHave && granted) {
        return { ...character, feats: feats.filter(f => f.grantedBy !== CLOISTERED_DOMAIN_GRANT) };
    }
    return character;
}

export const WARPRIEST_SHIELD_BLOCK_GRANT = 'doctrine:warpriest:shield-block';
export const WARPRIEST_DEADLY_SIMPLICITY_GRANT = 'doctrine:warpriest:deadly-simplicity';
export const BATTLE_CREED_DEADLY_SIMPLICITY_GRANT = 'doctrine:battle-creed:deadly-simplicity';
export { BATTLE_CREED_REACTIVE_STRIKE_GRANT };
export const VINDICATOR_DEADLY_SIMPLICITY_GRANT = 'edge:vindication:deadly-simplicity';

/** Vindicator: the deity's favored weapon is a simple weapon or unarmed attack with a damage die smaller than d6. */
export function deityFavoredWeaponIsSmallSimple(character: Character): boolean {
    const favored = (character.deityId ? getDeityById(character.deityId)?.favoredWeapons : undefined) ?? [];
    const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return favored.some(ref => ref.id === 'fist' || getWeapons().some(w => {
        if (slug(w.name) !== ref.id || w.category !== 'simple') return false;
        const die = Number(/d(\d+)/.exec(w.damage || '')?.[1]);
        return die > 0 && die < 6;
    }));
}

/** True when the deity's favored weapon is a simple weapon or an unarmed attack (Warpriest First Doctrine). */
export function deityFavoredWeaponIsSimpleOrUnarmed(character: Character): boolean {
    const favored = (character.deityId ? getDeityById(character.deityId)?.favoredWeapons : undefined) ?? [];
    const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return favored.some(ref => ref.id === 'fist'
        || getWeapons().some(w => slug(w.name) === ref.id && w.category === 'simple'));
}

/**
 * Warpriest First Doctrine: grants the Shield Block general feat and, if the deity's favored weapon is simple
 * or unarmed, the Deadly Simplicity cleric feat. Granted entries are removed when the doctrine changes or the
 * deity no longer qualifies. Pure: returns the same object when nothing changes.
 */
export function ensureWarpriestFeats(character: Character, isCleric: boolean): Character {
    const feats = character.feats || [];
    const spec = Array.isArray(character.classSpecializationId)
        ? character.classSpecializationId[0]
        : character.classSpecializationId;
    const warpriest = isCleric && spec === 'doctrine_warpriest';
    const wanted: Array<{ grant: string; featId: string; slotType: 'general' | 'class'; level?: number }> = [];
    if (warpriest) {
        wanted.push({ grant: WARPRIEST_SHIELD_BLOCK_GRANT, featId: 'shield-block', slotType: 'general' });
        if (deityFavoredWeaponIsSimpleOrUnarmed(character)) {
            wanted.push({ grant: WARPRIEST_DEADLY_SIMPLICITY_GRANT, featId: 'deadly-simplicity', slotType: 'class' });
        }
    }
    // Battle Creed: Initial Creed grants Deadly Simplicity (simple / unarmed favored weapon), Moderate Creed (9) Reactive Strike
    if (isCleric && isBattleCreed(character)) {
        if (deityFavoredWeaponIsSimpleOrUnarmed(character)) {
            wanted.push({ grant: BATTLE_CREED_DEADLY_SIMPLICITY_GRANT, featId: 'deadly-simplicity', slotType: 'class' });
        }
        wanted.push({ grant: BATTLE_CREED_REACTIVE_STRIKE_GRANT, featId: 'reactive-strike', slotType: 'class', level: 9 });
    }
    // Ranger Vindicator (Vindication edge): Deadly Simplicity when the favored weapon has a die smaller than d6
    if (!isCleric && character.classId && getClassNameById(character.classId) === 'Ranger' && isVindicator(character) && deityFavoredWeaponIsSmallSimple(character)) {
        wanted.push({ grant: VINDICATOR_DEADLY_SIMPLICITY_GRANT, featId: 'deadly-simplicity', slotType: 'class' });
    }
    const grants = [WARPRIEST_SHIELD_BLOCK_GRANT, WARPRIEST_DEADLY_SIMPLICITY_GRANT, BATTLE_CREED_DEADLY_SIMPLICITY_GRANT, BATTLE_CREED_REACTIVE_STRIKE_GRANT, VINDICATOR_DEADLY_SIMPLICITY_GRANT];
    let next = feats;
    for (const g of grants) {
        const has = next.some(f => f.grantedBy === g);
        // Level gates the first grant. Lowering it keeps the entry in place until its source changes.
        const want = wanted.find(w => w.grant === g);
        if (want && !has && (want.level ?? 1) <= (character.level || 1)) {
            next = [...next, { featId: want.featId, level: want.level ?? 1, source: 'bonus', slotType: want.slotType, grantedBy: g }];
        } else if (!want && has) next = next.filter(f => f.grantedBy !== g);
    }
    return next === feats ? character : { ...character, feats: next };
}

// ============================================
// DOMAIN INITIATE CHOICE (selectable in the UI, also for the Cloistered free feat)
// ============================================

const isDomainInitiateId = (id: string) => id === 'domain-initiate' || id === 'hT4INKGtly4QY8KN';
function isExpandedDomainId(id: string): boolean { return id === 'expanded-domain-initiate' || id === 'vQ4DNfpktmaqdgdM'; }
function isAdvancedDomainId(id: string): boolean { return id === 'advanced-domain' || id === 'uR44wELN9OlU68cL'; }

/**
 * Domain ids (DOMAINS keys) the deity offers, primary then alternate; every domain when the deity is unknown
 * but none for a known faith without domains. Deity domains are already remaster ids (pre-remaster names such as void or
 * wyrmkin are mapped by scripts/generate-deities.mjs).
 */
export function getDeityDomainIds(character: Character): string[] {
    const faith = splinterFaith(character);
    if (faith) return faith.primary;
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    if (!deity) return Object.keys(DOMAINS);
    return [...new Set([...deity.domains, ...(deity.alternateDomains || [])])].filter(id => DOMAINS[id]);
}

/** Every Domain Initiate copy (index in character.feats) with its stored domain, if any. */
export function getDomainInitiateSlots(character: Character): Array<{ index: number; domain?: string; granted: boolean }> {
    const out: Array<{ index: number; domain?: string; granted: boolean }> = [];
    (character.feats || []).forEach((f, index) => {
        if (!isDomainInitiateId(f.featId) || isSuspendedFeatGrant(character, f)) return;
        out.push({ index, domain: f.choices?.[0], granted: f.grantedBy === CLOISTERED_DOMAIN_GRANT });
    });
    return out;
}

/** Store the domain of one Domain Initiate copy (replaces its previous choice). Pure. */
export function setDomainInitiateChoice(character: Character, featIndex: number, domainId: string): Character {
    const feats = character.feats || [];
    const feat = feats[featIndex];
    if (!feat || !isDomainInitiateId(feat.featId) || isSuspendedFeatGrant(character, feat) || !canSelectDomain(character, domainId)) return character;
    // Uniqueness is checked on what is STORED (the complete list), not on the active feats: a copy in an archetype slot with Free
    // Archetype off still holds its domain, so switching the variant on later never leaves two copies on the same domain.
    const stored = feats
        .filter((f, i) => i !== featIndex && !isSuspendedFeatGrant(character, f) && (isDomainInitiateId(f.featId) || isExpandedDomainId(f.featId)))
        .map(f => f.choices?.[0]);
    const used = [...stored, ...getSyncretismDomains(character)];
    if (used.includes(domainId)) return character;
    return {
        ...character,
        feats: feats.map((f, i) => i === featIndex ? { ...f, choices: [domainId], choiceMap: { domain: domainId } } : f),
    };
}

/** Expanded Domain Initiate: the deity's alternate domains not already owned. */
export function getAlternateDomainOptions(character: Character): string[] {
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    const taken = getSelectedDomains(character);
    if (!deity) return Object.keys(DOMAINS).filter(d => !taken.includes(d));
    return (splinterFaith(character)?.alternate ?? deity.alternateDomains ?? []).filter(id => DOMAINS[id] && !taken.includes(id));
}

/** Advanced Domain: owned domains with an advanced spell not yet picked by another Advanced Domain feat. */
export function getAdvancedDomainOptions(character: Character): string[] {
    const picked = getAdvancedDomainPicks(character);
    return getSelectedDomains(character).filter(d => DOMAINS[d]?.advancedSpellId && !picked.includes(d));
}
