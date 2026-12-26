/**
 * Exemplar Ikon System
 *
 * The Exemplar selects 3 ikons at level 1 from a pool of 21 options.
 * Having at least one weapon ikon is only advised, not required.
 * The Divine Spark can shift between ikons, activating Immanence (passive) effects.
 *
 * Key Features:
 * - 21 ikons total across 3 types (Body, Worn, Weapon)
 * - Must select 3 ikons (a weapon ikon is advised, not required)
 * - Divine Spark system for shifting between ikons
 * - Immanence (passive) and Transcendence (active) effects for each ikon
 */

import type { Character } from '../types/character';
import { isExemplarCharacter } from './exemplarStrikes';
import { getEffectiveFeats } from './featSlotUsage';

// ============================================
// TYPE DEFINITIONS
// ============================================

export type IkonType = 'body' | 'worn' | 'weapon';

export interface ExemplarIkon {
    id: string;
    name: string;
    nameIt?: string;
    type: IkonType;
    itemType: string;  // What item/part of body this represents
    description: string;
    descriptionIt?: string;
    immanence: string;  // Passive effect when spark is in ikon
    immanenceIt?: string;
    transcendence: string;  // Active ability that casts spark out
    transcendenceIt?: string;
    transcendenceActions?: number;
    transcendenceTraits?: string[];
    // Some ikons have choices (e.g., damage type, energy type)
    choices?: {
        name: string;
        nameIt?: string;
        options: Array<{ value: string; label: string; labelIt?: string }>;
    };
}

export interface ExemplarIkonState {
    selectedIkons: string[];  // IDs of 3 selected ikons
    activeIkon?: string;  // ID of ikon currently holding Divine Spark
    dailyChoices?: {
        [ikonId: string]: string;  // Daily choices for ikons (e.g., damage type)
    };
}

// ============================================
// ALL IKONS DATA (21 total)
// ============================================

export const EXEMPLAR_IKONS: ExemplarIkon[] = [
    // Dati ricavati dai JSON Foundry (class-features con tratto "ikon" e azioni in actions/class/exemplar).
    // Il testo e' una sintesi; la descrizione completa e' nei dati.
    {
        id: "GyvVXuL0fDaNsa93",
        name: "Skin Hard as Horn",
        nameIt: "Pelle Dura come il Corno",
        type: 'body',
        itemType: "skin",
        description: "Usage: Imbued in the skin",
        descriptionIt: "Uso: Impressa nella pelle",
        immanence: "Choose bludgeoning, piercing or slashing at daily preparations (the ikon attunes to it). While your spark is here, you have resistance to the attuned damage type equal to half your level; it does not apply against critical hits.",
        immanenceIt: "Scegli contundente, perforante o tagliente ai preparativi quotidiani (l'ikon si sintonizza). Finché la scintilla è qui, hai resistenza al tipo di danno sintonizzato pari alla metà del tuo livello; non vale contro i colpi critici.",
        transcendence: "Crash Against Me (1 action): Until the start of your next turn you have resistance equal to your level to the attuned damage type. If a creature attacking you with a weapon of that damage type misses you or deals no damage because of the resistance, it becomes Off-Guard and takes a -2 circumstance penalty to attacks with that weapon until the start of its next turn.",
        transcendenceIt: "Schiantati Contro di Me (1 azione): Fino all'inizio del tuo prossimo turno hai resistenza pari al tuo livello al tipo di danno sintonizzato. Se una creatura che ti attacca con un'arma di quel tipo ti manca o non infligge danno a causa della resistenza, diventa Impreparata e subisce penalità circostanziale -2 agli attacchi con quell'arma fino all'inizio del suo prossimo turno.",
        transcendenceActions: 1,
        transcendenceTraits: [],
        choices: {
            name: "Damage Type",
            nameIt: "Tipo di Danno",
            options: [
                { value: "bludgeoning", label: "Bludgeoning", labelIt: "Contundente" },
                { value: "piercing", label: "Piercing", labelIt: "Perforante" },
                { value: "slashing", label: "Slashing", labelIt: "Tagliente" },
            ],
        },
    },

    {
        id: "9mYcuun58wYNL1Ci",
        name: "Scar of the Survivor",
        nameIt: "Cicatrice del Sopravvissuto",
        type: 'body',
        itemType: "skin",
        description: "Usage: Imbued in the skin",
        descriptionIt: "Uso: Impressa nella pelle",
        immanence: "You gain the benefits of the Diehard feat and a +1 status bonus to Fortitude saving throws.",
        immanenceIt: "Ottieni i benefici del talento Duro a Morire e un bonus di status +1 ai tiri salvezza su Tempra.",
        transcendence: "No Scar but This (1 action, concentrate, healing, vitality): You regain (level/2, rounded up)d8 Hit Points (vitality healing).",
        transcendenceIt: "Nessuna Cicatrice Tranne Questa (1 azione, concentrazione, guarigione, vitalità): Recuperi (livello/2, arrotondato per eccesso)d8 Punti Ferita (guarigione, vitalità).",
        transcendenceActions: 1,
        transcendenceTraits: ["concentrate","healing","vitality"],
    },

    {
        id: "hfn5w8ZuI22vfimn",
        name: "Gaze Sharp as Steel",
        nameIt: "Sguardo Tagliente come l'Acciaio",
        type: 'body',
        itemType: "eyes",
        description: "Usage: Imbued in the eyes",
        descriptionIt: "Uso: Impressa negli occhi",
        immanence: "You gain a +1 status bonus to Perception checks and a +2 status bonus to AC against ranged attacks.",
        immanenceIt: "Ottieni un bonus di status +1 alle prove di Percezione e un bonus di status +2 alla CA contro gli attacchi a distanza.",
        transcendence: "A Moment Unending (1 action, concentrate, prediction): Your next successful Strike against an enemy before the end of your next turn deals 1d6 additional precision damage (2d6 at 10th level, 3d6 at 18th).",
        transcendenceIt: "Un Momento Senza Fine (1 azione, concentrazione, predizione): Il tuo prossimo Colpire andato a segno contro un nemico prima della fine del tuo prossimo turno infligge 1d6 danni di precisione aggiuntivi (2d6 al 10° livello, 3d6 al 18°).",
        transcendenceActions: 1,
        transcendenceTraits: ["concentrate","prediction"],
    },

    {
        id: "Em5gwwyVHql9cSW2",
        name: "Eye-Catching Spot",
        nameIt: "Macchia Appariscente",
        type: 'body',
        itemType: "face",
        description: "Usage: Imbued on the face",
        descriptionIt: "Uso: Impressa sul volto",
        immanence: "Enemies take a -1 circumstance penalty to melee attack rolls against you.",
        immanenceIt: "I nemici subiscono penalità circostanziale -1 ai tiri per colpire in mischia contro di te.",
        transcendence: "Captivating Charm (2 actions, concentrate, emotion, mental, visual): A creature within 30 feet must succeed at a Will save against your class DC or be Fascinated by you until the start of your next turn. The condition ends if you use a hostile action against it (not against its allies).",
        transcendenceIt: "Fascino Ammaliante (2 azioni, concentrazione, emozione, mentale, visivo): Una creatura entro 9 m deve superare un TS su Volontà contro la tua CD di classe o essere Affascinata da te fino all'inizio del tuo prossimo turno. La condizione termina se compi un'azione ostile contro di lei (non contro i suoi alleati).",
        transcendenceActions: 2,
        transcendenceTraits: ["concentrate","emotion","mental","visual"],
    },

    {
        id: "pHUi7KCh1DH5pxMe",
        name: "Victor's Wreath",
        nameIt: "Corona del Vincitore",
        type: 'worn',
        itemType: "headwear-belt",
        description: "Usage: Worn headwear or belt (typically a sash)",
        descriptionIt: "Uso: Copricapo o cintura indossati (di solito una fascia)",
        immanence: "You and your allies in a 15-foot emanation gain a +1 status bonus to attack rolls.",
        immanenceIt: "Tu e i tuoi alleati in un'emanazione di 4,5 m ottenete un bonus di status +1 ai tiri per colpire.",
        transcendence: "One Moment till Glory (1 action, concentrate, emotion, mental): Each ally in your aura can immediately attempt a new saving throw with a +2 status bonus against one ongoing negative effect that required a save; use the new result unless it is worse than the original. Each ally benefits once per effect.",
        transcendenceIt: "Un Momento alla Gloria (1 azione, concentrazione, emozione, mentale): Ogni alleato nella tua aura può subito ritentare un tiro salvezza con bonus di status +2 contro un effetto negativo in corso che richiedeva un TS; si usa il nuovo risultato, a meno che non sia peggiore dell'originale. Ogni alleato ne beneficia una volta per effetto.",
        transcendenceActions: 1,
        transcendenceTraits: ["concentrate","emotion","mental"],
    },

    {
        id: "6dtTNqL4SdPFKOrh",
        name: "Thousand-League Sandals",
        nameIt: "Sandali delle Mille Leghe",
        type: 'worn',
        itemType: "shoes",
        description: "Usage: Worn shoes",
        descriptionIt: "Uso: Scarpe indossate",
        immanence: "You gain a +10-foot status bonus to your Speed.",
        immanenceIt: "Ottieni un bonus di status di +3 m alla tua Velocità.",
        transcendence: "Marathon Dash (1 action): You Stride. Each ally within 10 feet of you at the start of your movement can Stride as a reaction.",
        transcendenceIt: "Corsa Maratona (1 azione): Avanzi (Stride). Ogni alleato entro 3 m da te all'inizio del tuo movimento può Avanzare (Stride) come reazione.",
        transcendenceActions: 1,
        transcendenceTraits: [],
    },

    {
        id: "iecFmUwSrytQNwoE",
        name: "Skybearer's Belt",
        nameIt: "Cintura del Portatore del Cielo",
        type: 'worn',
        itemType: "belt",
        description: "Usage: Worn belt",
        descriptionIt: "Uso: Cintura indossata",
        immanence: "You can Disarm, Grapple, Shove or Trip creatures up to two sizes larger than you, and you gain a +1 circumstance bonus to checks for these actions and to saving throws to resist them.",
        immanenceIt: "Puoi Disarmare, Lottare, Spingere o Sbilanciare creature fino a due taglie più grandi di te e ottieni un bonus circostanziale +1 alle prove per queste azioni e ai TS per resistervi.",
        transcendence: "Bear Allies' Burdens (2 actions): You Stride. While adjacent to a willing ally during the Stride you can pick them up and set them down in a space adjacent to you; you ignore their Bulk while carrying them. You can Climb, Fly or Swim instead of Striding if you have that movement type.",
        transcendenceIt: "Portare il Peso degli Alleati (2 azioni): Avanzi (Stride). Quando sei adiacente a un alleato consenziente durante il movimento puoi sollevarlo e depositarlo in uno spazio adiacente a te; ignori il suo Volume mentre lo porti. Puoi Scalare, Volare o Nuotare invece di muoverti se hai quel tipo di movimento.",
        transcendenceActions: 2,
        transcendenceTraits: [],
    },

    {
        id: "Wy6vSjm588txUFFv",
        name: "Pelt of the Beast",
        nameIt: "Pelle della Bestia",
        type: 'worn',
        itemType: "cloak-belt",
        description: "Usage: Worn cloak or belt",
        descriptionIt: "Uso: Mantello o cintura indossati",
        immanence: "Choose cold, electricity, fire, poison or sonic at daily preparations (the pelt attunes to it). You have resistance to the attuned damage type equal to half your level, and treat environmental cold and heat effects as one step less severe.",
        immanenceIt: "Scegli freddo, elettricità, fuoco, veleno o sonoro ai preparativi quotidiani (la pelle si sintonizza). Hai resistenza al tipo di danno sintonizzato pari alla metà del tuo livello e tratti gli effetti ambientali di freddo e caldo come un grado meno gravi.",
        transcendence: "Survive the Wilds (1 action, aura, manipulate): You can change the damage type the pelt is attuned to. Until the start of your next turn, you and allies in a 15-foot emanation gain a +2 circumstance bonus to AC and saving throws against effects with the trait of the attuned type.",
        transcendenceIt: "Sopravvivere alla Natura (1 azione, aura, maneggiare): Puoi cambiare il tipo di danno a cui è sintonizzata la pelle. Fino all'inizio del tuo prossimo turno, tu e gli alleati in un'emanazione di 4,5 m ottenete bonus circostanziale +2 a CA e TS contro gli effetti con il tratto del tipo sintonizzato.",
        transcendenceActions: 1,
        transcendenceTraits: ["aura","manipulate"],
        choices: {
            name: "Energy Type",
            nameIt: "Tipo di Energia",
            options: [
                { value: "cold", label: "Cold", labelIt: "Freddo" },
                { value: "electricity", label: "Electricity", labelIt: "Elettricità" },
                { value: "fire", label: "Fire", labelIt: "Fuoco" },
                { value: "poison", label: "Poison", labelIt: "Veleno" },
                { value: "sonic", label: "Sonic", labelIt: "Sonoro" },
            ],
        },
    },

    {
        id: "lJAQPRT2t8IABR4v",
        name: "Mirrored Aegis",
        nameIt: "Egida Specchiata",
        type: 'worn',
        itemType: "shield",
        description: "Usage: Any shield",
        descriptionIt: "Uso: Qualsiasi scudo",
        immanence: "The aegis emits a 15-foot emanation that grants you and allies a +1 status bonus to AC. If it houses your spark for 10 uninterrupted minutes, it is restored to full Hit Points.",
        immanenceIt: "L'egida emana un'aura di 4,5 m che concede a te e agli alleati un bonus di status +1 alla CA. Se ospita la tua scintilla per 10 minuti ininterrotti, torna ai Punti Ferita massimi.",
        transcendence: "Raise the Walls (1 action, force): You Raise the aegis, summoning ethereal shields around you and one ally within 15 feet: +1 status bonus to AC, Reflex saves and saves against force, spirit, vitality or void effects for 1 minute.",
        transcendenceIt: "Innalzare le Mura (1 azione, forza): Alzi l'egida, evocando scudi eterei attorno a te e a un alleato entro 4,5 m: bonus di status +1 a CA, TS su Riflessi e TS contro effetti di forza, spirituale, vitalità o vuoto per 1 minuto.",
        transcendenceActions: 1,
        transcendenceTraits: ["force"],
    },

    {
        id: "gjZXHLjezR0mkMnc",
        name: "Horn of Plenty",
        nameIt: "Corno dell'Abbondanza",
        type: 'worn',
        itemType: "container",
        description: "Usage: A wallet, bag or similar 1 Bulk container worn on the body",
        descriptionIt: "Uso: Un borsello, sacca o contenitore simile di 1 Volume portato sul corpo",
        immanence: "Each day the ikon produces temporary elixirs (1; 2 at 8th level; 3 at 16th level): an Elixir of Life, or another elixir/potion of your level or lower whose formula you know. While your spark is here you can Interact once to draw and drink one.",
        immanenceIt: "Ogni giorno l'ikon produce elisir temporanei (1; 2 all'8° livello; 3 al 16°): un Elisir della Vita o un altro elisir/pozione di livello pari o inferiore al tuo di cui conosci la formula. Finché la scintilla è qui puoi usare Interagire una volta per estrarne e berne uno.",
        transcendence: "Feed the Masses (1 action): You Interact to draw a consumable and Interact to drink it; its effects pass to a willing ally within 60 feet instead. If it restores Hit Points, you can split them freely between you and the ally.",
        transcendenceIt: "Sfamare le Masse (1 azione): Usi Interagire per estrarre un oggetto monouso e Interagire per berlo; i suoi effetti passano invece a un alleato consenziente entro 18 m. Se ripristina Punti Ferita, puoi dividerli liberamente tra te e l'alleato.",
        transcendenceActions: 1,
        transcendenceTraits: [],
    },

    {
        id: "xrJ4nGGgejUPf16q",
        name: "Fetching Bangles",
        nameIt: "Braccialetti Attraenti",
        type: 'worn',
        itemType: "bracers",
        description: "Usage: Worn bracers",
        descriptionIt: "Uso: Bracciali indossati",
        immanence: "A 10-foot emanation (aura, mental): an enemy in it that tries to move away from you must succeed at a Will save against your class DC or its move action is disrupted.",
        immanenceIt: "Emanazione di 3 m (aura, mentale): un nemico al suo interno che tenta di allontanarsi da te deve superare un TS su Volontà contro la tua CD di classe o la sua azione di movimento viene interrotta.",
        transcendence: "Embrace of Destiny (1 action, mental, spirit): Choose an enemy within 20 feet: it must succeed at a Will save against your class DC or be pulled directly toward you into a square adjacent to you.",
        transcendenceIt: "Abbraccio del Destino (1 azione, mentale, spirito): Scegli un nemico entro 6 m: deve superare un TS su Volontà contro la tua CD di classe o viene tirato direttamente verso di te in un quadretto adiacente.",
        transcendenceActions: 1,
        transcendenceTraits: ["mental","spirit"],
    },

    {
        id: "N1hWQx0IuKWjZ2dn",
        name: "Bands of Imprisonment",
        nameIt: "Fasce di Prigionia",
        type: 'worn',
        itemType: "anklets-bracers-circlet",
        description: "Usage: Worn anklets, bracers or circlet",
        descriptionIt: "Uso: Cavigliere, bracciali o cerchietto indossati",
        immanence: "You gain a +1 status bonus to Will saving throws and resistance to mental damage equal to half your level.",
        immanenceIt: "Ottieni un bonus di status +1 ai tiri salvezza su Volontà e resistenza ai danni mentali pari alla metà del tuo livello.",
        transcendence: "Break Free (2 actions): You Escape with a +2 status bonus to the check, then Stride up to twice your Speed in a straight line, then make a melee Strike. If you needn't Escape, or can't or choose not to move, you still take the other actions.",
        transcendenceIt: "Liberarsi (2 azioni): Tenti di Sfuggire con bonus di status +2 alla prova, poi Avanzi (Stride) fino al doppio della tua Velocità in linea retta, poi fai un Colpire in mischia. Se non devi Sfuggire, o non puoi o non vuoi muoverti, compi comunque le altre azioni.",
        transcendenceActions: 2,
        transcendenceTraits: [],
    },

    {
        id: "MhM6u4Stl0jV6CF2",
        name: "Hands of the Wildling",
        nameIt: "Mani del Selvaggio",
        type: 'body',
        itemType: "melee-free-hand-or-unarmed",
        description: "Usage: A melee free-hand weapon or melee unarmed Strike",
        descriptionIt: "Uso: Un'arma da mischia a mano libera o un Colpire disarmato in mischia",
        immanence: "Strikes with your hands of the wildling deal 1 additional spirit splash damage per weapon damage die. You are immune to this splash damage.",
        immanenceIt: "I Colpire con le tue mani del selvaggio infliggono 1 danno spirituale da spargimento aggiuntivo per dado di danno dell'arma. Sei immune a questo danno da spargimento.",
        transcendence: "Feral Swing (2 actions, spirit): Each creature in a 15-foot area must succeed at a basic Reflex save against your class DC or take spirit damage equal to your normal Strike damage with the ikon. You can swing with abandon: -2 circumstance penalty to their saves, but you are Off-Guard until the start of your next turn.",
        transcendenceIt: "Fendente Ferale (2 azioni, spirito): Ogni creatura in un'area di 4,5 m deve superare un TS base su Riflessi contro la tua CD di classe o subire danni spirituali pari al normale danno del tuo Colpire con l'ikon. Puoi colpire senza risparmio: penalità circostanziale -2 ai loro TS, ma sei Impreparato fino all'inizio del tuo prossimo turno.",
        transcendenceActions: 2,
        transcendenceTraits: ["spirit"],
    },

    {
        id: "ktgzHtKoeUZ5H8KA",
        name: "Shadow Sheath",
        nameIt: "Fodero d'Ombra",
        type: 'weapon',
        itemType: "holster-sheath",
        description: "Usage: A holster or sheath for a one-handed thrown weapon of light Bulk or less",
        descriptionIt: "Uso: Una fondina o fodero per un'arma da lancio a una mano di Volume leggero o inferiore",
        immanence: "You can Interact to draw a weapon from the sheath as a free action. Strikes with a weapon produced by the sheath deal 2 additional spirit damage per weapon damage die (3 per die if the target is Off-Guard).",
        immanenceIt: "Puoi usare Interagire per estrarre un'arma dal fodero come azione gratuita. I Colpire con un'arma prodotta dal fodero infliggono 2 danni spirituali aggiuntivi per dado di danno dell'arma (3 per dado se il bersaglio è Impreparato).",
        transcendence: "Liar's Hidden Blade (1 action, spirit): Requires that your previous action was an unsuccessful Strike with the sheath weapon. Interact to draw another weapon, then Strike with it at the same multiple attack penalty; the target is Off-Guard to this attack. Afterwards you can Interact to draw another weapon.",
        transcendenceIt: "Lama Nascosta del Bugiardo (1 azione, spirito): Richiede che la tua azione precedente sia stata un Colpire fallito con l'arma del fodero. Usa Interagire per estrarre un'altra arma, poi Colpisci con la stessa penalità per attacchi multipli; il bersaglio è Impreparato contro questo attacco. Poi puoi usare Interagire per estrarre un'altra arma.",
        transcendenceActions: 1,
        transcendenceTraits: ["spirit"],
    },

    {
        id: "Jm8L7uSM01pJxSiW",
        name: "Unfailing Bow",
        nameIt: "Arco Infallibile",
        type: 'weapon',
        itemType: "ranged-weapon",
        description: "Usage: A ranged weapon",
        descriptionIt: "Uso: Un'arma a distanza",
        immanence: "The bow deals 1 additional spirit damage per weapon damage die to creatures it Strikes, or 1d4 additional spirit damage per weapon die on a critical hit.",
        immanenceIt: "L'arco infligge 1 danno spirituale aggiuntivo per dado di danno dell'arma alle creature che colpisce, o 1d4 danni spirituali aggiuntivi per dado su un colpo critico.",
        transcendence: "Arrow Splits Arrow (1 action): Requires that your previous action was a Strike with the bow. Make a Strike against the same target; the d20 result is the same as the previous shot, though penalties (such as multiple attack penalty) apply normally and a natural 1 or 20 doesn't automatically adjust the degree of success.",
        transcendenceIt: "La Freccia Spacca la Freccia (1 azione): Richiede che la tua azione precedente sia stata un Colpire con l'arco. Colpisci lo stesso bersaglio; il risultato del d20 è identico a quello del tiro precedente, ma le penalità (come quella per attacchi multipli) si applicano normalmente e un 1 o 20 naturale non modifica automaticamente il grado di successo.",
        transcendenceActions: 1,
        transcendenceTraits: [],
    },

    {
        id: "LC8i3ZJjhhKEHSLI",
        name: "Starshot",
        nameIt: "Tiro Stellare",
        type: 'weapon',
        itemType: "ranged-weapon",
        description: "Usage: A ranged weapon",
        descriptionIt: "Uso: Un'arma a distanza",
        immanence: "Strikes with the starshot deal 1 additional spirit splash damage per weapon damage die.",
        immanenceIt: "I Colpire con il tiro stellare infliggono 1 danno spirituale da spargimento aggiuntivo per dado di danno dell'arma.",
        transcendence: "Giant-Felling Comet (2 actions, spirit): You shoot the starshot, detonating a 5-foot area within 60 feet: each creature must succeed at a basic Reflex save against your class DC or take spirit damage equal to your normal Strike damage with the starshot (-2 circumstance penalty to saves for creatures larger than you). Requires any ammunition the weapon needs.",
        transcendenceIt: "Cometa Abbattigiganti (2 azioni, spirito): Scocchi il tiro stellare, facendo detonare un'area di 1,5 m entro 18 m: ogni creatura deve superare un TS base su Riflessi contro la tua CD di classe o subire danni spirituali pari al normale danno del tuo Colpire con il tiro stellare (penalità circostanziale -2 ai TS per le creature più grandi di te). Richiede la munizione necessaria all'arma.",
        transcendenceActions: 2,
        transcendenceTraits: ["spirit"],
    },

    {
        id: "jpS7wcMnBXK1rS4J",
        name: "Titan's Breaker",
        nameIt: "Spezzatitani",
        type: 'weapon',
        itemType: "club-hammer-axe-or-bludgeoning-unarmed",
        description: "Usage: A melee weapon in the club, hammer or axe group, or a melee unarmed Strike dealing bludgeoning damage",
        descriptionIt: "Uso: Un'arma da mischia del gruppo randello, martello o ascia, o un Colpire disarmato in mischia che infligge danno contundente",
        immanence: "The breaker deals 2 additional spirit damage per weapon damage die. Constructs and objects aren't immune to this spirit damage, and it bypasses Hardness equal to your level.",
        immanenceIt: "Lo spaccatore infligge 2 danni spirituali aggiuntivi per dado di danno dell'arma. Costrutti e oggetti non sono immuni a questo danno spirituale, che ignora una Durezza pari al tuo livello.",
        transcendence: "Fracture Mountains (2 actions, spirit): Make a melee Strike with the breaker (counts as two attacks for multiple attack penalty). If it hits, the immanence's additional spirit damage becomes 4 plus an extra weapon die (6 and two dice at 10th level; 8 and three dice at 18th).",
        transcendenceIt: "Frantumare le Montagne (2 azioni, spirito): Fai un Colpire in mischia con lo spaccatore (conta come due attacchi per la penalità per attacchi multipli). Se colpisce, il danno spirituale aggiuntivo dell'immanenza diventa 4 più un dado di arma extra (6 e due dadi al 10° livello; 8 e tre dadi al 18°).",
        transcendenceActions: 2,
        transcendenceTraits: ["spirit"],
    },

    {
        id: "ndSCXO9Dg57fmZIY",
        name: "Noble Branch",
        nameIt: "Ramo Nobile",
        type: 'weapon',
        itemType: "staff-spear-polearm",
        description: "Usage: A staff, bo staff, fighting stick, khakkara, or any weapon in the spear or polearm group",
        descriptionIt: "Uso: Un bastone, bo, bastone da combattimento, khakkara o qualsiasi arma del gruppo lancia o asta",
        immanence: "The branch deals 2 additional spirit damage per weapon damage die to creatures it Strikes.",
        immanenceIt: "Il ramo infligge 2 danni spirituali aggiuntivi per dado di danno dell'arma alle creature che colpisce.",
        transcendence: "Strike, Breathe, Rend (1 action, spirit): Requires that your last action this turn was a successful Strike with the branch. The target takes spirit damage equal to the branch's weapon damage dice (including striking runes, not special abilities or property runes).",
        transcendenceIt: "Colpire, Respirare, Lacerare (1 azione, spirito): Richiede che la tua ultima azione del turno sia stata un Colpire andato a segno con il ramo. Il bersaglio subisce danni spirituali pari ai dadi di danno dell'arma del ramo (incluse le rune di colpo, non le abilità speciali né le rune di proprietà).",
        transcendenceActions: 1,
        transcendenceTraits: ["spirit"],
    },

    {
        id: "HhDQOylStcEVZCNg",
        name: "Mortal Harvest",
        nameIt: "Mietitura Mortale",
        type: 'weapon',
        itemType: "sickle-axe-flail-polearm",
        description: "Usage: A sickle or any weapon in the axe, flail or polearm group",
        descriptionIt: "Uso: Una falcetta o qualsiasi arma del gruppo ascia, mazzafrusto o asta",
        immanence: "The weapon deals 1 persistent spirit damage per weapon damage die to creatures it Strikes.",
        immanenceIt: "L'arma infligge 1 danno spirituale persistente per dado di danno dell'arma alle creature che colpisce.",
        transcendence: "Reap the Field (1 action): Requires that your previous action was a successful Strike with the weapon. Stride up to half your Speed and make another melee Strike with it against a different creature, using the same multiple attack penalty as your previous Strike (it still counts toward the penalty).",
        transcendenceIt: "Mietere il Campo (1 azione): Richiede che la tua azione precedente sia stata un Colpire andato a segno con l'arma. Avanzi (Stride) fino a metà Velocità e fai un altro Colpire in mischia con essa contro una creatura diversa, con la stessa penalità per attacchi multipli del Colpire precedente (conta comunque per la penalità).",
        transcendenceActions: 1,
        transcendenceTraits: [],
    },

    {
        id: "o8Q7wWx2oKvKMi1s",
        name: "Gleaming Blade",
        nameIt: "Lama Scintillante",
        type: 'weapon',
        itemType: "sword-knife-slashing-unarmed",
        description: "Usage: A weapon in the sword or knife group, or a melee unarmed attack dealing slashing damage",
        descriptionIt: "Uso: Un'arma del gruppo spada o coltello, o un attacco disarmato in mischia che infligge danno tagliente",
        immanence: "Strikes with the blade deal 2 additional spirit damage per weapon damage die.",
        immanenceIt: "I Colpire con la lama infliggono 2 danni spirituali aggiuntivi per dado di danno dell'arma.",
        transcendence: "Flowing Spirit Strike (2 actions, spirit): Make two Strikes with the blade against the same target at your current multiple attack penalty (-2 on the second if the blade isn't agile). If both hit, combine their damage, all dealt as spirit damage; precision damage is added once and resistances/weaknesses apply once. Counts as two attacks for multiple attack penalty.",
        transcendenceIt: "Colpo Spirituale Fluido (2 azioni, spirito): Fai due Colpire con la lama contro lo stesso bersaglio con la tua attuale penalità per attacchi multipli (-2 sul secondo se la lama non è agile). Se entrambi colpiscono, i danni si sommano e sono tutti spirituali; il danno di precisione si aggiunge una sola volta e resistenze/debolezze si applicano una volta. Conta come due attacchi per la penalità per attacchi multipli.",
        transcendenceActions: 2,
        transcendenceTraits: ["spirit"],
    },

    {
        id: "LfgeEJgJdA8WAKV8",
        name: "Barrow's Edge",
        nameIt: "Margine del Tumulo",
        type: 'weapon',
        itemType: "melee-slashing-or-piercing",
        description: "Usage: A melee weapon that deals slashing or piercing damage",
        descriptionIt: "Uso: Un'arma da mischia che infligge danno tagliente o perforante",
        immanence: "The blade deals 1 additional spirit damage per weapon damage die to a creature it Strikes, or 3 per die if the creature is below half its maximum Hit Points.",
        immanenceIt: "La lama infligge 1 danno spirituale aggiuntivo per dado di danno dell'arma a una creatura che colpisce, o 3 per dado se la creatura è sotto la metà dei Punti Ferita massimi.",
        transcendence: "Drink of my Foes (1 action, healing, vitality): Requires that your last action was a successful Strike with the blade. You regain Hit Points equal to half the damage dealt.",
        transcendenceIt: "Bere i Miei Nemici (1 azione, guarigione, vitalità): Richiede che la tua ultima azione sia stata un Colpire andato a segno con la lama. Recuperi Punti Ferita pari a metà del danno inflitto.",
        transcendenceActions: 1,
        transcendenceTraits: ["healing","vitality"],
    },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get body ikons
 */
export function getBodyIkons(): ExemplarIkon[] {
    return getIkonsByType('body');
}

/**
 * Get worn ikons
 */
export function getWornIkons(): ExemplarIkon[] {
    return getIkonsByType('worn');
}

/**
 * Get weapon ikons
 */
export function getWeaponIkons(): ExemplarIkon[] {
    return EXEMPLAR_IKONS.filter(ikon => ikon.type === 'weapon' || ikon.id === 'MhM6u4Stl0jV6CF2' || ikon.id === 'ktgzHtKoeUZ5H8KA');
}

/**
 * Get ikon by ID
 */
export function getIkonById(id: string): ExemplarIkon | undefined {
    return EXEMPLAR_IKONS.find(ikon => ikon.id === id);
}

/**
 * Get multiple ikons by IDs
 */
export function getIkonsByIds(ids: string[]): ExemplarIkon[] {
    return ids.map(id => getIkonById(id)).filter((ikon): ikon is ExemplarIkon => ikon !== undefined);
}

/**
 * Check if character is an Exemplar
 */
export function isExemplar(character: Character): boolean {
    // classId e' l'id Foundry della classe, non lo slug: confronto tramite getClassIdByName
    return isExemplarCharacter(character);
}

/**
 * Check that exactly 3 known ikons are selected (a weapon ikon is advised, not required)
 */
export function validateIkonSelection(ikonIds: string[]): boolean {
    if (ikonIds.length !== 3) return false;

    // The rules only advise having a weapon ikon ("typically you will want..."): not required.
    return getIkonsByIds(ikonIds).length === 3;
}

/**
 * Get the currently active ikon for a character (holding Divine Spark)
 */
export function getActiveIkon(character: Character): ExemplarIkon | undefined {
    if (!character.exemplarIkons?.activeIkon) return undefined;
    return getIkonById(character.exemplarIkons.activeIkon);
}

/**
 * Get the selected ikons for a character
 */
export function getSelectedIkons(character: Character): ExemplarIkon[] {
    if (!character.exemplarIkons?.selectedIkons) return [];
    return getIkonsByIds(character.exemplarIkons.selectedIkons);
}

/**
 * Get ikons by type (body, worn, weapon)
 */
export function getIkonsByType(type: IkonType | 'all'): ExemplarIkon[] {
    if (type === 'all') return EXEMPLAR_IKONS;
    return EXEMPLAR_IKONS.filter(ikon => ikon.type === type);
}

/**
 * Get the localized name of an ikon
 */
export function getIkonName(ikon: ExemplarIkon, language: string): string {
    return language === 'it' && ikon.nameIt ? ikon.nameIt : ikon.name;
}

/**
 * Get the localized description of an ikon
 */
export function getIkonDescription(ikon: ExemplarIkon, language: string): string {
    return language === 'it' && ikon.descriptionIt ? ikon.descriptionIt : ikon.description;
}

/**
 * Get the localized immanence description
 */
export function getIkonImmanence(ikon: ExemplarIkon, language: string): string {
    return language === 'it' && ikon.immanenceIt ? ikon.immanenceIt : ikon.immanence;
}

/**
 * Get the localized transcendence description
 */
export function getIkonTranscendence(ikon: ExemplarIkon, language: string): string {
    return language === 'it' && ikon.transcendenceIt ? ikon.transcendenceIt : ikon.transcendence;
}

/**
 * Set selected ikons for a character
 */
export function setSelectedIkons(character: Character, ikonIds: string[]): Character {
    const result: Character = {
        ...character,
        exemplarIkons: {
            selectedIkons: ikonIds,
            ...character.exemplarIkons,
            activeIkon: character.exemplarIkons?.activeIkon || ikonIds[0],
        },
    };
    return result;
}

/**
 * Set the active ikon (where Divine Spark is located)
 */
export function setActiveIkon(character: Character, ikonId: string): Character {
    // Un ikon oltre il limite (4o senza Additional Ikon al suo livello) non puo' ricevere la scintilla
    if (!getUsableIkonIds(character).includes(ikonId)) return character;
    return {
        ...character,
        exemplarIkons: {
            selectedIkons: character.exemplarIkons?.selectedIkons || [],
            ...character.exemplarIkons,
            activeIkon: ikonId,
        },
    };
}

/**
 * Set a daily choice for an ikon (e.g., damage type for Skin Hard as Horn)
 */
export function setIkonDailyChoice(character: Character, ikonId: string, choice: string): Character {
    return {
        ...character,
        exemplarIkons: {
            selectedIkons: character.exemplarIkons?.selectedIkons || [],
            ...character.exemplarIkons,
            dailyChoices: {
                ...character.exemplarIkons?.dailyChoices,
                [ikonId]: choice,
            },
        },
    };
}

/**
 * Get daily choice for an ikon
 */
export function getIkonDailyChoice(character: Character, ikonId: string): string | undefined {
    return character.exemplarIkons?.dailyChoices?.[ikonId];
}

/**
 * Get the immanence effect for an ikon with daily choices applied
 */
export function getImmanenceWithChoice(ikon: ExemplarIkon, character: Character, language: string): string {
    let immanence = getIkonImmanence(ikon, language);
    const choice = getIkonDailyChoice(character, ikon.id);

    if (choice && ikon.choices) {
        const selectedOption = ikon.choices.options.find(opt => opt.value === choice);
        if (selectedOption) {
            const label = language === 'it' && selectedOption.labelIt ? selectedOption.labelIt : selectedOption.label;
            immanence = immanence.replace('the attuned damage type', label)
                           .replace('il tipo di danno sintonizzato', label);
        }
    }

    return immanence;
}

/**
 * Initialize Exemplar ikons for a new character
 */
export function initializeExemplarIkons(character: Character): Character {
    if (!isExemplar(character)) {
        return character;
    }

    // Auto-select first valid combination (1 weapon + 2 others)
    if (!character.exemplarIkons) {
        const weaponIkon = EXEMPLAR_IKONS.find(i => i.type === 'weapon' || i.id === 'MhM6u4Stl0jV6CF2' || i.id === 'ktgzHtKoeUZ5H8KA');
        const otherIkons = EXEMPLAR_IKONS.filter(i => i.id !== weaponIkon?.id && i.type === 'body').slice(0, 2);

        if (weaponIkon && otherIkons.length >= 2) {
            const defaultIkons = [weaponIkon.id, otherIkons[0].id, otherIkons[1].id];
            return {
                ...character,
                exemplarIkons: {
                    selectedIkons: defaultIkons,
                    activeIkon: defaultIkons[0],
                    dailyChoices: {},
                },
            };
        }
    }

    return character;
}

/**
 * Get Exemplar ikons summary for UI display
 */
export function getIkonsSummary(character: Character, _language: string): {
    selected: ExemplarIkon[];
    active?: ExemplarIkon;
    available: ExemplarIkon[];
    hasWeaponIkon: boolean;
} {
    const selected = getSelectedIkons(character);
    const active = getActiveIkon(character);
    const available = EXEMPLAR_IKONS;
    const hasWeaponIkon = selected.some(ikon => {
        if (ikon.type === 'weapon') return true;
        if (ikon.id === 'MhM6u4Stl0jV6CF2' || ikon.id === 'ktgzHtKoeUZ5H8KA') return true;
        return false;
    });

    return {
        selected,
        active,
        available,
        hasWeaponIkon,
    };
}

/**
 * Ikon scelti utilizzabili ora: oltre il limite (3, 4 con Additional Ikon alla sua voce) l'ikon resta salvato ma non conta
 * per scintilla, imprimitura e immanenza (builder-mode: la scelta non si cancella).
 */
export function getUsableIkonIds(character: Character): string[] {
    return (character.exemplarIkons?.selectedIkons ?? []).slice(0, getMaxIkons(character));
}

/**
 * Maximum number of ikons: 3 at level 1, 4 with the Additional Ikon feat
 * (slug or Foundry _id, see AGENTS.md on feat identifiers).
 */
export function getMaxIkons(character: Character): number {
    // Livello della voce del talento (quando e' stato preso), non quello del dato: invariante builder
    const level = character.level || 1;
    const hasAdditionalIkon = getEffectiveFeats(character).some(
        f => (f.featId === 'additional-ikon' || f.featId === 'z8ZtBvlXQ4VGCpJr') && (f.level ?? 8) <= level
    );
    return hasAdditionalIkon ? 4 : 3;
}
