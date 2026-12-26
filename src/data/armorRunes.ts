/**
 * Armor Runes Data
 * Rune data from Pathfinder 2e Core Rulebook and GM Guide
 */

export interface ArmorPropertyRuneData {
    id: string;
    name: string;
    nameIt?: string;
    level: number;
    price: number;
    rarity: 'common' | 'uncommon' | 'rare';
    traits: string[];
    description?: string;
    descriptionIt?: string;
    /** Resistances granted while the armor is worn (applied by recalcDefenses) */
    resistances?: { type: string; value: number }[];
    /** Property rune slots it fills (Forgefather's Seal: «it takes the place of two property runes»); 1 when missing */
    slots?: number;
    /** No longer sold: kept for the sheets that already have it (selectableEquipmentEntries) */
    unsupported?: 'legacy-only' | 'unknown';
}

// Fundamental Armor Runes (Potency & Resilient)
export const ARMOR_FUNDAMENTAL_RUNES = {
    potency: [
        { value: 1, level: 5, price: 160, name: '+1 Armor Potency Rune', nameIt: 'Runa di Potenziamento dell\'Armatura +1' },
        { value: 2, level: 11, price: 1060, name: '+2 Armor Potency Rune', nameIt: 'Runa di Potenziamento dell\'Armatura +2' },
        { value: 3, level: 18, price: 20560, name: '+3 Armor Potency Rune', nameIt: 'Runa di Potenziamento dell\'Armatura +3' },
        // equipment/mythic-armor-potency.json (War of Immortals)
        { value: 4, level: 20, price: 70000, rarity: 'rare', name: 'Mythic Armor Potency Rune', nameIt: 'Runa di Potenziamento dell\'Armatura +4' },
    ],
    resilient: [
        { value: 1, level: 8, price: 340, name: 'Resilient Rune', nameIt: 'Runa Resiliente' },
        { value: 2, level: 14, price: 3440, name: 'Greater Resilient Rune', nameIt: 'Runa Resiliente (Superiore)' },
        { value: 3, level: 20, price: 49440, name: 'Major Resilient Rune', nameIt: 'Runa Resiliente (Maggiore)' },
        // equipment/mythic-resilient.json
        { value: 4, level: 20, price: 70000, rarity: 'rare', name: 'Mythic Resilient Rune', nameIt: 'Runa Resiliente (Mitico)' },
    ],
};

// Armor Property Runes - most commonly used ones
export const ARMOR_PROPERTY_RUNES: Record<string, ArmorPropertyRuneData> = {
    // Energy Resistance Runes
    acidResistant: {
        id: 'acidResistant',
        name: 'Acid Resistant',
        nameIt: 'Resistente all\'Acido',
        level: 8,
        price: 420,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 5 to acid damage.',
        descriptionIt: 'Conferisce resistenza 5 ai danni da acido.',
        resistances: [{ type: 'acid', value: 5 }],
    },
    coldResistant: {
        id: 'coldResistant',
        name: 'Cold Resistant',
        nameIt: 'Resistente al Freddo',
        level: 8,
        price: 420,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 5 to cold damage.',
        descriptionIt: 'Conferisce resistenza 5 ai danni da freddo.',
        resistances: [{ type: 'cold', value: 5 }],
    },
    electricityResistant: {
        id: 'electricityResistant',
        name: 'Electricity Resistant',
        nameIt: 'Resistente all\'Elettricità',
        level: 8,
        price: 420,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 5 to electricity damage.',
        descriptionIt: 'Conferisce resistenza 5 ai danni da elettricità.',
        resistances: [{ type: 'electricity', value: 5 }],
    },
    fireResistant: {
        id: 'fireResistant',
        name: 'Fire Resistant',
        nameIt: 'Resistente al Fuoco',
        level: 8,
        price: 420,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 5 to fire damage.',
        descriptionIt: 'Conferisce resistenza 5 ai danni da fuoco.',
        resistances: [{ type: 'fire', value: 5 }],
    },
    // Greater versions
    greaterAcidResistant: {
        id: 'greaterAcidResistant',
        name: 'Greater Acid Resistant',
        nameIt: 'Resistente all\'Acido (Superiore)',
        level: 12,
        price: 1650,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 10 to acid damage.',
        descriptionIt: 'Conferisce resistenza 10 ai danni da acido.',
        resistances: [{ type: 'acid', value: 10 }],
    },
    greaterColdResistant: {
        id: 'greaterColdResistant',
        name: 'Greater Cold Resistant',
        nameIt: 'Resistente al Freddo (Superiore)',
        level: 12,
        price: 1650,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 10 to cold damage.',
        descriptionIt: 'Conferisce resistenza 10 ai danni da freddo.',
        resistances: [{ type: 'cold', value: 10 }],
    },
    greaterElectricityResistant: {
        id: 'greaterElectricityResistant',
        name: 'Greater Electricity Resistant',
        nameIt: 'Resistente all\'Elettricità (Superiore)',
        level: 12,
        price: 1650,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 10 to electricity damage.',
        descriptionIt: 'Conferisce resistenza 10 ai danni da elettricità.',
        resistances: [{ type: 'electricity', value: 10 }],
    },
    greaterFireResistant: {
        id: 'greaterFireResistant',
        name: 'Greater Fire Resistant',
        nameIt: 'Resistente al Fuoco (Superiore)',
        level: 12,
        price: 1650,
        rarity: 'common',
        traits: ['magical'],
        description: 'Grants resistance 10 to fire damage.',
        descriptionIt: 'Conferisce resistenza 10 ai danni da fuoco.',
        resistances: [{ type: 'fire', value: 10 }],
    },
    // Stealth and Mobility
    shadow: {
        id: 'shadow',
        name: 'Shadow',
        nameIt: 'Ombra',
        level: 5,
        price: 55,
        rarity: 'common',
        traits: ['magical'],
        description: 'You gain a +1 item bonus to Stealth checks while wearing the armor.',
        descriptionIt: 'Mentre indossi l\'armatura ottieni un bonus di oggetto di +1 alle prove di Furtività.',
    },
    greaterShadow: {
        id: 'greaterShadow',
        name: 'Greater Shadow',
        nameIt: 'Ombra (Superiore)',
        level: 9,
        price: 650,
        rarity: 'common',
        traits: ['magical'],
        description: 'You gain a +2 item bonus to Stealth checks while wearing the armor.',
        descriptionIt: 'Mentre indossi l\'armatura ottieni un bonus di oggetto di +2 alle prove di Furtività.',
    },
    majorShadow: {
        id: 'majorShadow',
        name: 'Major Shadow',
        nameIt: 'Ombra (Maggiore)',
        level: 17,
        price: 14000,
        rarity: 'common',
        traits: ['magical'],
        description: 'You gain a +3 item bonus to Stealth checks while wearing the armor.',
        descriptionIt: 'Mentre indossi l\'armatura ottieni un bonus di oggetto di +3 alle prove di Furtività.',
    },
    slick: {
        id: 'slick',
        name: 'Slick',
        nameIt: 'Scivolosa',
        level: 5,
        price: 45,
        rarity: 'common',
        traits: ['magical'],
        description: 'You gain a +1 item bonus to Acrobatics checks to Escape and Squeeze.',
        descriptionIt: 'Ottieni un bonus di oggetto di +1 alle prove di Acrobazia per Sfuggire e Stringersi.',
    },
    greaterSlick: {
        id: 'greaterSlick',
        name: 'Greater Slick',
        nameIt: 'Scivolosa (Superiore)',
        level: 8,
        price: 450,
        rarity: 'common',
        traits: ['magical'],
        description: 'You gain a +2 item bonus to Acrobatics checks to Escape and Squeeze.',
        descriptionIt: 'Ottieni un bonus di oggetto di +2 alle prove di Acrobazia per Sfuggire e Stringersi.',
    },
    majorSlick: {
        id: 'majorSlick',
        name: 'Major Slick',
        nameIt: 'Scivolosa (Maggiore)',
        level: 16,
        price: 9000,
        rarity: 'common',
        traits: ['magical'],
        description: 'You gain a +3 item bonus to Acrobatics checks to Escape and Squeeze.',
        descriptionIt: 'Ottieni un bonus di oggetto di +3 alle prove di Acrobazia per Sfuggire e Stringersi.',
    },
    // Invisibility and Stealth
    invisibility: {
        id: 'invisibility',
        name: 'Invisibility',
        nameIt: 'Invisibilità',
        level: 8,
        price: 500,
        rarity: 'common',
        traits: ['illusion', 'magical'],
        description: 'Activate [1 action] (concentrate), once per day: you become invisible for 1 minute (2nd-rank Invisibility).',
        descriptionIt: 'Attivazione: 1 azione (concentrazione), una volta al giorno. Diventi Invisibile per 1 minuto (Invisibilità di 2° grado).',
    },
    greaterInvisibility: {
        id: 'greaterInvisibility',
        name: 'Greater Invisibility',
        nameIt: 'Invisibilità (Superiore)',
        level: 10,
        price: 1000,
        rarity: 'common',
        traits: ['illusion', 'magical'],
        description: 'Activate [1 action] (concentrate), three times per day: you become invisible for 1 minute (2nd-rank Invisibility).',
        descriptionIt: 'Attivazione: 1 azione (concentrazione), tre volte al giorno. Diventi Invisibile per 1 minuto (Invisibilità di 2° grado).',
    },
    glamered: {
        id: 'glamered',
        name: 'Glamered',
        nameIt: 'Inganno',
        level: 5,
        price: 140,
        rarity: 'common',
        traits: ['illusion', 'magical'],
        description: 'Armor can be disguised as other clothing.',
        descriptionIt: 'L\'armatura può essere camuffata come altri vestiti.',
        // Not in the Remaster catalogue nor in GM Core; same level, price and traits as Raiment, which is sold
        unsupported: 'legacy-only',
    },
    // Defensive Runes
    fortification: {
        id: 'fortification',
        name: 'Fortification',
        nameIt: 'Fortificazione',
        level: 12,
        price: 2000,
        rarity: 'common',
        traits: ['magical'],
        description: 'Each time you\'re critically hit, attempt a DC 17 flat check; on a success it becomes a normal hit. The armor\'s Bulk and the Strength needed to reduce its penalties each increase by 1.',
        descriptionIt: 'Ogni volta che subisci un colpo critico, tenta una prova semplice CD 17: con un successo diventa un colpo normale. Il Volume dell\'armatura e la Forza richiesta per ridurne le penalità aumentano di 1.',
    },
    greaterFortification: {
        id: 'greaterFortification',
        name: 'Greater Fortification',
        nameIt: 'Fortificazione (Superiore)',
        level: 18,
        price: 24000,
        rarity: 'common',
        traits: ['magical'],
        description: 'Each time you\'re critically hit, attempt a DC 14 flat check; on a success it becomes a normal hit. The armor\'s Bulk and the Strength needed to reduce its penalties each increase by 1.',
        descriptionIt: 'Ogni volta che subisci un colpo critico, tenta una prova semplice CD 14: con un successo diventa un colpo normale. Il Volume dell\'armatura e la Forza richiesta per ridurne le penalità aumentano di 1.',
    },
    // Quenching (anti-fire)
    quenching: {
        id: 'quenching',
        name: 'Quenching',
        nameIt: 'Estinzione',
        level: 6,
        price: 250,
        rarity: 'common',
        traits: ['magical'],
        description: 'The flat check to end persistent acid or fire damage is DC 12 instead of 15 (7 with particularly effective assistance).',
        descriptionIt: 'La prova semplice per terminare i danni persistenti da acido o fuoco ha CD 12 invece di 15 (7 con un aiuto particolarmente efficace).',
    },
    greaterQuenching: {
        id: 'greaterQuenching',
        name: 'Greater Quenching',
        nameIt: 'Estinzione (Superiore)',
        level: 10,
        price: 1000,
        rarity: 'common',
        traits: ['magical'],
        description: 'The flat check to end persistent acid or fire damage is DC 10 instead of 15 (5 with particularly effective assistance).',
        descriptionIt: 'La prova semplice per terminare i danni persistenti da acido o fuoco ha CD 10 invece di 15 (5 con un aiuto particolarmente efficace).',
    },
    majorQuenching: {
        id: 'majorQuenching',
        name: 'Major Quenching',
        nameIt: 'Estinzione (Maggiore)',
        level: 14,
        price: 4500,
        rarity: 'common',
        traits: ['magical'],
        description: 'The flat check to end persistent acid or fire damage is DC 8 instead of 15 (3 with particularly effective assistance).',
        descriptionIt: 'La prova semplice per terminare i danni persistenti da acido o fuoco ha CD 8 invece di 15 (3 con un aiuto particolarmente efficace).',
    },
    // Stanching (anti-bleed)
    stanching: {
        id: 'stanching',
        name: 'Stanching',
        nameIt: 'Emostatico',
        level: 5,
        price: 130,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'The flat check to end persistent bleed damage is DC 12 instead of 15 (7 with particularly effective assistance).',
        descriptionIt: 'La prova semplice per terminare i danni persistenti da sanguinamento ha CD 12 invece di 15 (7 con un aiuto particolarmente efficace).',
    },
    greaterStanching: {
        id: 'greaterStanching',
        name: 'Greater Stanching',
        nameIt: 'Emostatico (Superiore)',
        level: 9,
        price: 600,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'The flat check to end persistent bleed damage is DC 10 instead of 15 (5 with particularly effective assistance).',
        descriptionIt: 'La prova semplice per terminare i danni persistenti da sanguinamento ha CD 10 invece di 15 (5 con un aiuto particolarmente efficace).',
    },
    // Utility Runes
    energyAdaptive: {
        id: 'energyAdaptive',
        name: 'Energy Adaptive',
        nameIt: 'Adattivo all\'Energia',
        level: 13,
        price: 2600,
        rarity: 'common',
        traits: ['magical'],
        description: 'Adapt to one energy type as a free action.',
        descriptionIt: 'Adattati a un tipo di energia come azione gratuita.',
    },
    ready: {
        id: 'ready',
        name: 'Ready',
        nameIt: 'Prontezza',
        level: 6,
        price: 200,
        rarity: 'common',
        traits: ['magical'],
        description: 'You can don light armor as a single action, or medium or heavy armor as a 2-action activity.',
        descriptionIt: 'Puoi indossare un\'armatura leggera con 1 azione, oppure un\'armatura media o pesante con un\'attività da 2 azioni.',
    },
    greaterReady: {
        id: 'greaterReady',
        name: 'Greater Ready',
        nameIt: 'Prontezza (Superiore)',
        level: 11,
        price: 1200,
        rarity: 'common',
        traits: ['magical'],
        description: 'You can don any armor with this rune as a single action.',
        descriptionIt: 'Puoi indossare qualsiasi armatura con questa runa con 1 azione.',
    },
    winged: {
        id: 'winged',
        name: 'Winged',
        nameIt: 'Alata',
        level: 13,
        price: 2500,
        rarity: 'common',
        traits: ['magical'],
        description: 'Activate [2 actions] (concentrate, manipulate), once per hour: you gain a fly Speed of 25 feet or your land Speed, whichever is slower, for 5 minutes or until you Dismiss it.',
        descriptionIt: 'Attivazione: 2 azioni (concentrazione, maneggiare), una volta all\'ora. Ottieni Velocità di volo pari a 7,5 metri o alla tua Velocità sul terreno, la minore, per 5 minuti o finché non la Interrompi.',
    },
    greaterWinged: {
        id: 'greaterWinged',
        name: 'Greater Winged',
        nameIt: 'Alata (Superiore)',
        level: 19,
        price: 35000,
        rarity: 'common',
        traits: ['magical'],
        description: 'Activate [2 actions] (concentrate, manipulate): you gain a fly Speed of 25 feet or your land Speed, whichever is slower. The wings remain indefinitely; you can Dismiss them and activate again at any time.',
        descriptionIt: 'Attivazione: 2 azioni (concentrazione, maneggiare). Ottieni Velocità di volo pari a 7,5 metri o alla tua Velocità sul terreno, la minore. Le ali restano a tempo indeterminato; puoi Interromperle e riattivarle senza attese.',
    },
    gliding: {
        id: 'gliding',
        name: 'Gliding',
        nameIt: 'Planante',
        level: 8,
        price: 450,
        rarity: 'common',
        traits: ['magical'],
        description: 'Activate [1 action] (concentrate): you glide 5 feet down and up to 25 feet forward. If you spend at least 1 action gliding on your turn and haven\'t landed, you stay in the air at the end of your turn; otherwise you fall.',
        descriptionIt: 'Attivazione: 1 azione (concentrazione). Plani scendendo di 1,5 metri e avanzando fino a 7,5 metri. Se nel tuo turno spendi almeno 1 azione a planare e non hai toccato terra, resti in aria alla fine del turno; altrimenti cadi.',
    },
    soaring: {
        id: 'soaring',
        name: 'Soaring',
        nameIt: 'Volo',
        level: 14,
        price: 3750,
        rarity: 'common',
        traits: ['magical'],
        description: 'You gain a +10-foot item bonus to your fly Speed, if you have one. Activate [reaction] (command), when you or a creature within 60 feet is falling: you cast Gentle Landing on that creature.',
        descriptionIt: 'Ottieni un bonus di oggetto di 3 metri alla Velocità di volo, se ne hai una. Attivazione: reazione (comando), quando tu o una creatura entro 18 metri state cadendo: lanci Atterraggio Morbido su quella creatura.',
    },
    // Property rune catalog completed from the bundled pf2e equipment descriptions.
    advancing: {
        "id": "advancing",
        "name": "Advancing",
        "nameIt": "Avanzamento",
        "level": 9,
        "price": 625,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "This rune charges up as you defeat your foes, driving you forward across the battlefield with every victory. ActivateF (concentrate) Requirements Your last action or activity reduced an enemy to 0 Hit Points Effect You Stride up to 15 feet. This movement doesn't trigger reactions. You can Burrow, Climb, Fly, or Swim instead of Striding if you have the corresponding movement type.",
        "descriptionIt": "La runa si carica quando sconfiggi i nemici. Attivazione: azione gratuita (concentrazione). Requisiti: la tua ultima azione o attività ha ridotto un nemico a 0 PF. Avanzi fino a 4,5 metri senza innescare reazioni. Puoi invece Scavare, Scalare, Volare o Nuotare se possiedi il tipo di movimento corrispondente."
    },
    advancingGreater: {
        "id": "advancingGreater",
        "name": "Greater Advancing",
        "nameIt": "Avanzamento (Superiore)",
        "level": 16,
        "price": 8000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "This rune charges up as you defeat your foes, driving you forward across the battlefield with every victory. ActivateF (concentrate) Requirements Your last action or activity reduced an enemy to 0 Hit Points Effect You Stride up to your Speed. This movement doesn't trigger reactions. You can Burrow, Climb, Fly, or Swim instead of Striding if you have the corresponding movement type.",
        "descriptionIt": "La runa si carica quando sconfiggi i nemici. Attivazione: azione gratuita (concentrazione). Requisiti: la tua ultima azione o attività ha ridotto un nemico a 0 PF. Avanzi fino alla tua Velocità senza innescare reazioni. Puoi invece Scavare, Scalare, Volare o Nuotare se possiedi il tipo di movimento corrispondente."
    },
    aimAiding: {
        "id": "aimAiding",
        "name": "Aim-Aiding",
        "nameIt": "Ausilio alla Mira",
        "level": 6,
        "price": 225,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Armor etched with this rune aids in routing ranged attacks aimed at an enemy around you. You don't provide enemies cover against your allies' ranged attacks.",
        "descriptionIt": "L'armatura guida gli attacchi a distanza degli alleati attorno a te. Non fornisci copertura ai nemici contro gli attacchi a distanza degli alleati."
    },
    antimagic: {
        "id": "antimagic",
        "name": "Antimagic",
        "nameIt": "Antimagia",
        "level": 15,
        "price": 6500,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "This intricate rune displaces spell energy, granting you a +1 status bonus to saving throws against magical effects. Activate—Antimagic Armor R (concentrate) Frequency once per day Trigger A spell targets you or includes you in its area Effect The armor attempts to counteract the triggering spell with the effect of a 7th-rank Dispel Magic spell and a counteract modifier of +26. Craft Requirements Supply one casting of dispel magic.",
        "descriptionIt": "La runa devia l'energia degli incantesimi, conferendo bonus di status +1 ai tiri salvezza contro effetti magici. Attivazione—Armatura Antimagia: reazione (concentrazione), una volta al giorno. Innesco: un incantesimo ti bersaglia o ti include nella sua area. L'armatura tenta di contrastarlo con Dissolvi Magie di 7° grado e modificatore di contrasto +26. Requisiti di Fabbricazione: fornire un lancio di Dissolvi Magie."
    },
    assisting: {
        "id": "assisting",
        "name": "Assisting",
        "nameIt": "Assistenza",
        "level": 5,
        "price": 125,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor provides support for your joints or advanced prostheses for missing limbs, holding your body in place and easing physical symptoms. This replicates the benefits of any number of splints, supports, and prostheses. When you invest the armor, you determine how many such supports you want, and where on your body they assist you. In addition, the extra support and structure provided by the armor allows you to transport more than you would otherwise normally be able to. You can carry Bulk equal to 6 + your Strength modifier before becoming encumbered, and you can hold and carry a total Bulk of up to 11 + your Strength modifier.",
        "descriptionIt": "L'armatura sostiene le articolazioni o fornisce protesi per arti mancanti, mantenendo il corpo in posizione e alleviando i sintomi fisici. Replica i benefici di un qualsiasi numero di stecche, supporti e protesi: quando la investi scegli quanti supporti vuoi e dove assistono il corpo. Puoi trasportare Volume pari a 6 + il modificatore di Forza prima di essere Ingombrato, fino a un massimo di 11 + il modificatore di Forza."
    },
    bitter: {
        "id": "bitter",
        "name": "Bitter",
        "nameIt": "Amaro",
        "level": 9,
        "price": 135,
        "rarity": "uncommon",
        "traits": [
            "magical",
            "poison"
        ],
        "description": "While you wear this acrid armor, any creature that Engulfs you or Swallows you Whole is Sickened 1; if it spends an action retching to reduce the sickened condition, you can attempt to Escape as a reaction.",
        "descriptionIt": "Mentre indossi quest'armatura acre, una creatura che ti Ingloba o ti Inghiotte Intero è Nauseata 1. Se spende un'azione per vomitare e ridurre la condizione, puoi tentare di Sfuggire come reazione."
    },
    cavernsHeart: {
        "id": "cavernsHeart",
        "name": "Cavern's Heart",
        "nameIt": "Cuore della Caverna",
        "level": 14,
        "price": 4100,
        "rarity": "rare",
        "traits": [
            "earth",
            "magical"
        ],
        "description": "This armor can channel your life force into an enhanced Wall of Stone. Activate 3 command Frequency once per day Effect By stamping your foot on the ground and calling out to spirits of stone, you summon a stone wall. This is a wall of stone, except that the wall is tied to your own life force. When the stone wall is damaged, you are damaged instead. If you are reduced to 0 HP, the wall is destroyed. The effect is dismissed if you move more than 30 feet away from the stone wall or if you spend a single action with the concentrate trait.",
        "descriptionIt": "L'armatura incanala la tua forza vitale in un Muro di Pietra potenziato. Attivazione: 3 azioni, comando, una volta al giorno. Batti il piede e invochi gli spiriti della pietra per creare un Muro di Pietra legato alla tua forza vitale. I danni al muro vengono inflitti a te; se sei ridotto a 0 PF il muro è distrutto. L'effetto termina se ti allontani più di 9 metri dal muro o spendi un'azione singola con il tratto concentrazione."
    },
    convincing: {
        "id": "convincing",
        "name": "Convincing",
        "nameIt": "Persuasivo",
        "level": 5,
        "price": 45,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "A convincing rune blends in with your armor's decorative elements, such as embossed patterns and colorful ornaments. While wearing the armor, you gain a +1 item bonus to Diplomacy checks to Make an Impression and Request.",
        "descriptionIt": "La runa si integra nelle decorazioni dell'armatura. Mentre la indossi ottieni un bonus di oggetto di +1 alle prove di Diplomazia per Impressionare e Richiedere."
    },
    convincingGreater: {
        "id": "convincingGreater",
        "name": "Greater Convincing",
        "nameIt": "Persuasivo (Superiore)",
        "level": 8,
        "price": 450,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "A convincing rune blends in with your armor's decorative elements, such as embossed patterns and colorful ornaments. While wearing the armor, you gain a +2 item bonus to Diplomacy checks to Make an Impression and Request.",
        "descriptionIt": "La runa si integra nelle decorazioni dell'armatura. Mentre la indossi ottieni un bonus di oggetto di +2 alle prove di Diplomazia per Impressionare e Richiedere."
    },
    convincingMajor: {
        "id": "convincingMajor",
        "name": "Major Convincing",
        "nameIt": "Persuasivo (Maggiore)",
        "level": 16,
        "price": 9000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "A convincing rune blends in with your armor's decorative elements, such as embossed patterns and colorful ornaments. While wearing the armor, you gain a +3 item bonus to Diplomacy checks to Make an Impression and Request.",
        "descriptionIt": "La runa si integra nelle decorazioni dell'armatura. Mentre la indossi ottieni un bonus di oggetto di +3 alle prove di Diplomazia per Impressionare e Richiedere."
    },
    deathless: {
        "id": "deathless",
        "name": "Deathless",
        "nameIt": "Immortale",
        "level": 7,
        "price": 330,
        "rarity": "uncommon",
        "traits": [
            "healing",
            "magical"
        ],
        "description": "These symbols fortify your body's grasp on your soul, keeping it tethered when death approaches. Activate r envision Frequency once per day Trigger You gain the Doomed or Wounded condition Effect You reduce the value of the triggering condition by 1.",
        "descriptionIt": "I simboli rafforzano il legame tra corpo e anima all'avvicinarsi della morte. Attivazione: reazione, immaginare, una volta al giorno. Innesco: ottieni la condizione Condannato o Ferito. Riduci di 1 il valore della condizione innescante."
    },
    dreadLesser: {
        "id": "dreadLesser",
        "name": "Lesser Dread",
        "nameIt": "Terrore (Inferiore)",
        "level": 6,
        "price": 225,
        "rarity": "uncommon",
        "traits": [],
        "description": "Eerie symbols cover your armor, inspiring terror in your foes. Frightened enemies within 30 feet that can see you must attempt a DC 20 will save at the end of their turn; on a failure, the value of their Frightened condition doesn't decrease below 1 that turn.",
        "descriptionIt": "Simboli inquietanti coprono l'armatura. I nemici Spaventati entro 9 metri che possono vederti devono tentare un TS su Volontà CD 20 (paura) alla fine del loro turno. Con un fallimento il valore di Spaventato non diminuisce sotto 1 in quel turno."
    },
    dreadModerate: {
        "id": "dreadModerate",
        "name": "Moderate Dread",
        "nameIt": "Terrore (Moderato)",
        "level": 12,
        "price": 1800,
        "rarity": "uncommon",
        "traits": [],
        "description": "Eerie symbols cover your armor, inspiring terror in your foes. Frightened enemies within 30 feet that can see you must attempt a DC 29 will save at the end of their turn; on a failure, the value of their Frightened condition doesn't decrease below 2 that turn.",
        "descriptionIt": "Simboli inquietanti coprono l'armatura. I nemici Spaventati entro 9 metri che possono vederti devono tentare un TS su Volontà CD 29 (paura) alla fine del loro turno. Con un fallimento il valore di Spaventato non diminuisce sotto 2 in quel turno."
    },
    dreadGreater: {
        "id": "dreadGreater",
        "name": "Greater Dread",
        "nameIt": "Terrore (Superiore)",
        "level": 18,
        "price": 21000,
        "rarity": "uncommon",
        "traits": [],
        "description": "Eerie symbols cover your armor, inspiring terror in your foes. Frightened enemies within 30 feet that can see you must attempt a DC 38 will save at the end of their turn; on a failure, the value of their Frightened condition doesn't decrease that turn, no matter the value.",
        "descriptionIt": "Simboli inquietanti coprono l'armatura. I nemici Spaventati entro 9 metri che possono vederti devono tentare un TS su Volontà CD 38 (paura) alla fine del loro turno. Con un fallimento il valore di Spaventato non diminuisce in quel turno."
    },
    energyAbsorbing: {
        "id": "energyAbsorbing",
        "name": "Energy-Absorbing",
        "nameIt": "Assorbente di Energia",
        "level": 11,
        "price": 1200,
        "rarity": "rare",
        "traits": [
            "magical"
        ],
        "description": "As with energy-resistant runes, these runes convey protective forces from the Elemental Planes. You gain 5 resistance to acid, cold, electricity, or fire. The crafter chooses the damage type when creating the rune. Multiple energy-absorbing runes can be etched onto a suit of armor; rather than using only the highest-level effect, each must provide resistance to a different type. When an energy-absorbing rune provides resistance to damage from a foe's attack or ability, the armor itself appears to become infused with that energy, be it dripping with acid, riming over in frost, crackling with lightning, or flickering with flames. This effect does not inflict damage itself and ends at the start of your next turn, or as soon as you take the following reaction. Activate r envision Trigger Your armor is infused with energy and you take damage from a melee Strike Effect You unleash the infused energy against the triggering melee Strike, inflicting 2d6 damage of that energy type to the creature who made the melee Strike.",
        "descriptionIt": "La runa convoglia forze protettive dai Piani Elementali e conferisce resistenza 5 ad acido, freddo, elettricità o fuoco, scelto dal creatore. Puoi incidere più rune, ciascuna per un tipo diverso, applicandole tutte. Quando resiste ai danni di un attacco o capacità nemica, l'armatura si infonde di quell'energia: l'effetto visivo non infligge danni e termina all'inizio del tuo prossimo turno o quando usi la reazione seguente. Attivazione: reazione, immaginare. Innesco: l'armatura è infusa di energia e subisci danni da un Colpo in mischia. Liberi l'energia contro l'attaccante, infliggendogli 2d6 danni di quel tipo."
    },
    energyAbsorbingGreater: {
        "id": "energyAbsorbingGreater",
        "name": "Greater Energy-Absorbing",
        "nameIt": "Assorbente di Energia (Superiore)",
        "level": 15,
        "price": 6000,
        "rarity": "rare",
        "traits": [
            "magical"
        ],
        "description": "As with energy-resistant runes, these runes convey protective forces from the Elemental Planes. You gain 10 resistance to acid, cold, electricity, or fire. The crafter chooses the damage type when creating the rune. Multiple energy-absorbing runes can be etched onto a suit of armor; rather than using only the highest-level effect, each must provide resistance to a different type. When an energy-absorbing rune provides resistance to damage from a foe's attack or ability, the armor itself appears to become infused with that energy, be it dripping with acid, riming over in frost, crackling with lightning, or flickering with flames. This effect does not inflict damage itself and ends at the start of your next turn, or as soon as you take the following reaction. Activate r envision Trigger Your armor is infused with energy and you take damage from a melee Strike Effect You unleash the infused energy against the triggering melee Strike, inflicting 4d6 damage of that energy type to the creature who made the melee Strike.",
        "descriptionIt": "La runa convoglia forze protettive dai Piani Elementali e conferisce resistenza 10 ad acido, freddo, elettricità o fuoco, scelto dal creatore. Puoi incidere più rune, ciascuna per un tipo diverso, applicandole tutte. Quando resiste ai danni di un attacco o capacità nemica, l'armatura si infonde di quell'energia: l'effetto visivo non infligge danni e termina all'inizio del tuo prossimo turno o quando usi la reazione seguente. Attivazione: reazione, immaginare. Innesco: l'armatura è infusa di energia e subisci danni da un Colpo in mischia. Liberi l'energia contro l'attaccante, infliggendogli 4d6 danni di quel tipo."
    },
    energyResistant: {
        "id": "energyResistant",
        "name": "Energy-Resistant",
        "nameIt": "Resistenza all’Energia",
        "level": 8,
        "price": 420,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "These symbols convey protective forces from the Elemental Planes. You gain resistance 5 to acid, cold, electricity, or fire. The crafter chooses the damage type when creating the rune. Multiple energy-resistant runes can be etched onto a suit of armor; rather than using only the strongest effect, each must provide resistance to a different damage type. For instance, a +2 acid-resistant greater fire-resistant breastplate would give you acid resistance 5 and fire resistance 10.",
        "descriptionIt": "I simboli convogliano forze protettive dai Piani Elementali. Ottieni resistenza 5 ad acido, freddo, elettricità o fuoco, scelto dal creatore della runa. Puoi incidere più rune di resistenza all'energia sull'armatura; ciascuna deve fornire resistenza a un tipo di danno diverso, applicandole tutte invece della sola più forte. Per esempio, un corsaletto +2 resistente all'acido e resistente al fuoco superiore conferisce resistenza 5 all'acido e 10 al fuoco."
    },
    energyResistantGreater: {
        "id": "energyResistantGreater",
        "name": "Greater Energy-Resistant",
        "nameIt": "Resistenza all’Energia (Superiore)",
        "level": 12,
        "price": 1650,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "These symbols convey protective forces from the Elemental Planes. You gain resistance 10 to acid, cold, electricity, or fire. The crafter chooses the damage type when creating the rune. Multiple energy-resistant runes can be etched onto a suit of armor; rather than using only the strongest effect, each must provide resistance to a different damage type. For instance, a +2 acid-resistant greater fire-resistant breastplate would give you acid resistance 5 and fire resistance 10.",
        "descriptionIt": "I simboli convogliano forze protettive dai Piani Elementali. Ottieni resistenza 10 ad acido, freddo, elettricità o fuoco, scelto dal creatore della runa. Puoi incidere più rune di resistenza all'energia sull'armatura; ciascuna deve fornire resistenza a un tipo di danno diverso, applicandole tutte invece della sola più forte. Per esempio, un corsaletto +2 resistente all'acido e resistente al fuoco superiore conferisce resistenza 5 all'acido e 10 al fuoco."
    },
    ethereal: {
        "id": "ethereal",
        "name": "Ethereal",
        "nameIt": "Etereo",
        "level": 17,
        "price": 13500,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "An ethereal rune replicates armor on the Ethereal Plane. Activate A command Frequency once per day Effect You gain the effects of an Ethereal Jaunt spell. This doesn't require concentration and lasts for 10 minutes or until you choose to return to material form as a free action. Craft Requirements Supply a casting of 9th rank ethereal jaunt.",
        "descriptionIt": "La runa replica l'armatura sul Piano Etereo. Attivazione: 1 azione, comando, una volta al giorno. Ottieni gli effetti di Balzo Etereo senza concentrazione per 10 minuti o finché scegli di tornare materiale come azione gratuita. Requisiti di Fabbricazione: fornire un lancio di Balzo Etereo di 9° grado."
    },
    immovable: {
        "id": "immovable",
        "name": "Immovable",
        "nameIt": "Inamovibile",
        "level": 12,
        "price": 1800,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "This rune utilizes magical principles to manipulate gravity and turn you into an immovable object. Activate1 (manipulate) Frequency once per day Effect Your armor anchors you in place, even defying gravity, rendering you Immobilized until you Dismiss the Activation. While you're immobilized in this way, you can be moved only if a creature succeeds at a DC 40 athletics check to Force Open your armor. You can also be moved if 8,000 pounds of pressure are placed upon you, though this is likely fatal.",
        "descriptionIt": "La runa manipola la gravità. Attivazione: 1 azione (maneggiare), una volta al giorno. L'armatura ti ancora sul posto anche contro la gravità, rendendoti Immobilizzato finché Interrompi l'attivazione. Una creatura può spostarti solo superando una prova di Atletica CD 40 per Forzare l'armatura. Anche una pressione di 4.000 kg può spostarti, ma probabilmente ti uccide."
    },
    implacable: {
        "id": "implacable",
        "name": "Implacable",
        "nameIt": "Implacabile",
        "level": 11,
        "price": 1200,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "This substantial rune makes you difficult to hold back. Whenever you are affected by an effect that lasts until you Escape (for instance, from the Grapple action or a tanglefoot bag), you become Quickened. You can use the extra action each round only to Step or Escape.",
        "descriptionIt": "Quando subisci un effetto che dura finché non riesci a Sfuggire, come l'azione Lottare o una borsa dell'impedimento, diventi Accelerato. Puoi usare l'azione aggiuntiva di ogni round solo per Fare un Passo o Sfuggire."
    },
    magnetizing: {
        "id": "magnetizing",
        "name": "Magnetizing",
        "nameIt": "Magnetizzante",
        "level": 10,
        "price": 900,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "This rune alters the magnetic polarity of your armor, making other metal items drawn to it ever so slightly. You can amplify the magnetic power of the armor to keep another creature from getting away from you. Activate1 (concentrate) Frequency once per hour Requirements A creature adjacent to you is made of metal or wearing metal armor Effect You magnetize your armor. If you or the target attempt to move away from one another, treat each square as difficult terrain. This doesn't affect movement that keeps you the same distance from one another, so you could still Step if you remained adjacent to the target. This effect ends once either of you is no longer adjacent to the other at the end of an action. This Activation might work on some creatures partially made of metal, such as those with metal scales, as determined by the GM. Likewise, the GM might determine some metal creatures are non-magnetic, depending on the metal they're made of.",
        "descriptionIt": "La runa altera la polarità magnetica dell'armatura. Attivazione: 1 azione (concentrazione), una volta all'ora. Requisiti: una creatura adiacente è di metallo o indossa armatura metallica. Magnetizzi l'armatura: se tu o il bersaglio tentate di allontanarvi l'uno dall'altro, ogni quadretto è terreno difficile. I movimenti che mantengono la distanza, compreso Fare un Passo restando adiacenti, non sono influenzati. L'effetto termina se alla fine di un'azione non siete più adiacenti. Il GM decide se funziona su creature parzialmente metalliche o se alcuni metalli non sono magnetici."
    },
    malleable: {
        "id": "malleable",
        "name": "Malleable",
        "nameIt": "Malleabile",
        "level": 9,
        "price": 650,
        "rarity": "common",
        "traits": [
            "magical",
            "metal"
        ],
        "description": "The metal of your armor can shift and rearrange at a moment's notice, allowing you to manipulate what kind of damage it resists. Activate—Reconfigure Armor 1 (manipulate) Effect The armor's composition shifts, changing its specialization group to a different one of your choice. This doesn't change what the armor is made of, and any runes or precious material it's made of apply to the new composition. Any property runes that can't apply to the new form are suppressed until the item takes a composition to which they can apply.",
        "descriptionIt": "Attivazione—Riconfigura Armatura: 1 azione (maneggiare). La composizione dell'armatura cambia, passando a un diverso gruppo di specializzazione a tua scelta. Non cambia il materiale; rune e materiali preziosi si applicano alla nuova composizione. Le rune di proprietà incompatibili sono soppresse finché l'armatura non assume una composizione adatta."
    },
    misleading: {
        "id": "misleading",
        "name": "Misleading",
        "nameIt": "Ingannevole",
        "level": 16,
        "price": 8000,
        "rarity": "common",
        "traits": [
            "illusion",
            "magical"
        ],
        "description": "This rune attempts to obfuscate your location through illusory trickery. When you're Concealed, the DC of the flat check to target you with an effect is 6 instead of 5. Activate2 (concentrate) Frequency once per day Effect The armor casts mislead, affecting you. It lasts until the end of your next turn.",
        "descriptionIt": "La runa nasconde la tua posizione con illusioni. Quando sei Occultato, la prova semplice per bersagliarti con un effetto ha CD 6 invece di 5. Attivazione: 2 azioni (concentrazione), una volta al giorno. L'armatura lancia Fuorviare su di te fino alla fine del tuo turno successivo."
    },
    mobile: {
        "id": "mobile",
        "name": "Mobile",
        "nameIt": "Mobile",
        "level": 5,
        "price": 160,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Armor etched with this rune lightens your feet. Once per turn, you can move an additional 5 feet when you Step.",
        "descriptionIt": "L'armatura alleggerisce i tuoi passi. Una volta per turno, puoi muoverti di 1,5 metri aggiuntivi quando Fai un Passo."
    },
    moonweave: {
        "id": "moonweave",
        "name": "Moonweave",
        "nameIt": "Tessuto Lunare",
        "level": 5,
        "price": 140,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor bathes your wounds in the cool light of the moon. While wearing this armor, whenever you would be healed by a spell or magical effect, you recover an additional 2 healing Hit Points. You regain additional Hit Points from moonweave only the first time you regain HP from a given healing spell or effect, so a spell or effect that heals you repeatedly over a duration would restore additional Hit Points only once, when you're first healed.",
        "descriptionIt": "L'armatura avvolge le ferite nella luce lunare. Quando un incantesimo o effetto magico ti guarisce, recuperi 2 PF aggiuntivi. Il beneficio si applica solo la prima volta che recuperi PF da ciascun incantesimo o effetto, anche se ti guarisce più volte nel corso della sua durata."
    },
    moonweaveGreater: {
        "id": "moonweaveGreater",
        "name": "Greater Moonweave",
        "nameIt": "Tessuto Lunare (Superiore)",
        "level": 13,
        "price": 3000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor bathes your wounds in the cool light of the moon. While wearing this armor, whenever you would be healed by a spell or magical effect, you recover an additional 5 healing Hit Points. You regain additional Hit Points from moonweave only the first time you regain HP from a given healing spell or effect, so a spell or effect that heals you repeatedly over a duration would restore additional Hit Points only once, when you're first healed.",
        "descriptionIt": "L'armatura avvolge le ferite nella luce lunare. Quando un incantesimo o effetto magico ti guarisce, recuperi 5 PF aggiuntivi. Il beneficio si applica solo la prima volta che recuperi PF da ciascun incantesimo o effetto, anche se ti guarisce più volte nel corso della sua durata."
    },
    moonweaveMajor: {
        "id": "moonweaveMajor",
        "name": "Major Moonweave",
        "nameIt": "Tessuto Lunare (Maggiore)",
        "level": 17,
        "price": 14000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor bathes your wounds in the cool light of the moon. While wearing this armor, whenever you would be healed by a spell or magical effect, you recover an additional 10 healing Hit Points. You regain additional Hit Points from moonweave only the first time you regain HP from a given healing spell or effect, so a spell or effect that heals you repeatedly over a duration would restore additional Hit Points only once, when you're first healed.",
        "descriptionIt": "L'armatura avvolge le ferite nella luce lunare. Quando un incantesimo o effetto magico ti guarisce, recuperi 10 PF aggiuntivi. Il beneficio si applica solo la prima volta che recuperi PF da ciascun incantesimo o effetto, anche se ti guarisce più volte nel corso della sua durata."
    },
    portable: {
        "id": "portable",
        "name": "Portable",
        "nameIt": "Portatile",
        "level": 9,
        "price": 660,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "This enables armor to collapse into a disguised, portable form. Activate3 (concentrate, manipulate) Effect You doff your armor, which folds into another wearable object, such as a bangle or amulet with light Bulk. This wearable object has features that hint at the armor it hides. You aren't wearing the armor while it's in this form, but at the GM's discretion, you can still activate properties that might feasibly come from the wearable item the armor has become. If the armor is in its portable form, you can use this activation to revert it to armor, which you can don in 1 minute.",
        "descriptionIt": "Attivazione: 3 azioni (concentrazione, maneggiare). Ti togli l'armatura, che si ripiega in un oggetto indossabile di Volume leggero, come un bracciale o amuleto, con dettagli che ne suggeriscono la natura. In questa forma non stai indossando l'armatura, ma il GM può consentire di attivare proprietà compatibili con l'oggetto. Puoi riattivarla per ripristinare l'armatura, che puoi indossare in 1 minuto."
    },
    quenchingTrue: {
        "id": "quenchingTrue",
        "name": "True Quenching",
        "nameIt": "Estinzione (Suprema)",
        "level": 18,
        "price": 24000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "This rune counters burning and corrosive agents. Armor with this rune reduces the DC of the flat check to end persistent acid or fire damage affecting you from 15 to 5 (particularly effective assistance automatically removes the persistent acid or fire damage).",
        "descriptionIt": "La runa contrasta agenti corrosivi e fiamme. La prova semplice per terminare danni persistenti da acido o fuoco ha CD 5 invece di 15; un aiuto particolarmente efficace li rimuove automaticamente."
    },
    raiment: {
        "id": "raiment",
        "name": "Raiment",
        "nameIt": "Mascheramento",
        "level": 5,
        "price": 140,
        "rarity": "common",
        "traits": [
            "illusion",
            "magical"
        ],
        "description": "This armor can be disguised with a mere thought. Activate—Costume Change 1 (concentrate) Effect You change the shape and appearance of this armor to appear as ordinary or fine clothes of your imagining. The armor's statistics don't change. Only a creature that's benefiting from truesight or a similar effect can attempt to disbelieve this illusion, with a DC of 25.",
        "descriptionIt": "Attivazione—Cambio di Costume: 1 azione (concentrazione). Cambi forma e aspetto dell'armatura facendola apparire come abiti ordinari o eleganti a tua scelta, senza modificarne le statistiche. Solo una creatura che beneficia di Visione del Vero o effetto simile può tentare di dubitare dell'illusione, con CD 25."
    },
    safeguarding: {
        "id": "safeguarding",
        "name": "Safeguarding",
        "nameIt": "Salvaguardia",
        "level": 13,
        "price": 2600,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor is overlayed with a shimmering mosaic of pink, turquoise, and blue energy that protects the most vital aspects of your person. When activated, the armor's hue shifts according to the type of resistance you gain: turquoise (mental), blue (poison), or pink (spirit). Activate—Adaptive Aegis r (concentrate) Frequency once per day Trigger You would take mental, poison, or spirit damage Effect You gain resistance 5 to the triggering damage type that lasts for 10 minutes.",
        "descriptionIt": "Un mosaico di energia rosa, turchese e blu protegge gli aspetti vitali del tuo essere. Il colore cambia con la resistenza: turchese per mentale, blu per veleno, rosa per spirituale. Attivazione—Egida Adattiva: reazione (concentrazione), una volta al giorno. Innesco: stai per subire danni mentali, da veleno o spirituali. Ottieni resistenza 5 al tipo di danno innescante per 10 minuti."
    },
    selfSealing: {
        "id": "selfSealing",
        "name": "Self-Sealing",
        "nameIt": "Autosigillante",
        "level": 7,
        "price": 320,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "A suit of armor etched with this rune can create a bolstering magical layer that closes off to protect the wearer against dangerous environments. When you would take environmental damage, or when you enter an environment where you can't safely breathe, your self-sealing armor seals itself shut. It holds 1 minute's worth of air and grants you resistance 10 to environmental damage while sealed. You or another creature can take an Interact action to unseal it at any time. Once unsealed, the armor can't seal itself again for 1 hour.",
        "descriptionIt": "Quando stai per subire danni ambientali o entri in un ambiente dove non puoi respirare in sicurezza, l'armatura si sigilla. Contiene aria per 1 minuto e conferisce resistenza 10 ai danni ambientali mentre è sigillata. Tu o un'altra creatura potete aprirla con un'azione Interagire; una volta aperta, non può sigillarsi per 1 ora."
    },
    sidestepping: {
        "id": "sidestepping",
        "name": "Sidestepping",
        "nameIt": "Schivata Laterale",
        "level": 13,
        "price": 3000,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "A suit of armor etched with this rune can cause its wearer's form to vibrate slightly out of phase with the rest of the world, allowing them to impossibly pass through solid objects. Activate—Phase Through 1 Frequency once per day Effect Until the end of your current turn, you can move through non-magical solid surfaces. Treat any movement through an item thicker than air as difficult terrain. When the duration ends, if you're sharing space with a solid item, you'll be shoved into the closest unoccupied space and take 6d6 bludgeoning damage.",
        "descriptionIt": "L'armatura fa vibrare il tuo corpo fuori fase. Attivazione—Attraversare: 1 azione, una volta al giorno. Fino alla fine del turno puoi attraversare superfici solide non magiche, trattando il movimento attraverso materia più densa dell'aria come terreno difficile. Se al termine condividi lo spazio con un oggetto solido, sei spinto nello spazio libero più vicino e subisci 6d6 danni contundenti."
    },
    sizeChanging: {
        "id": "sizeChanging",
        "name": "Size-Changing",
        "nameIt": "Cambia-Taglia",
        "level": 7,
        "price": 350,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "This armor can make itself and its wearer quickly change size. Activate—Change Size 1 (concentrate) Frequency once per day Effect The armor casts your choice of Enlarge or Shrink on you.",
        "descriptionIt": "Attivazione—Cambia Taglia: 1 azione (concentrazione), una volta al giorno. L'armatura lancia su di te Ingrandire o Restringere, a tua scelta."
    },
    spellwatch: {
        "id": "spellwatch",
        "name": "Spellwatch",
        "nameIt": "Vigilanza Magica",
        "level": 13,
        "price": 3000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Counter-runes chip away at unwanted magic that impedes you. You can attempt a new saving throw against one hostile spell affecting you at the start of each of your turns. If you succeed, the spell ends, and if you fail it continues unchanged, with no additional ill effect. If you're affected by multiple hostile spells, choose only one each turn to attempt the additional save against.",
        "descriptionIt": "Le contro-rune erodono la magia ostile. All'inizio di ogni tuo turno puoi tentare un nuovo tiro salvezza contro un incantesimo ostile che ti influenza: con un successo termina, con un fallimento continua invariato senza altri effetti negativi. Se sei influenzato da più incantesimi ostili, scegline uno solo per turno."
    },
    stanchingMajor: {
        "id": "stanchingMajor",
        "name": "Major Stanching",
        "nameIt": "Emostatico (Maggiore)",
        "level": 13,
        "price": 2500,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "These symbols close bloody wounds. Armor with this rune reduces the DC of the flat check to end persistent bleed damage from 15 to 8 (3 with particularly effective assistance).",
        "descriptionIt": "I simboli chiudono le ferite sanguinanti. La prova semplice per terminare i danni persistenti da sanguinamento ha CD 8 invece di 15 (3 con un aiuto particolarmente efficace)."
    },
    stanchingTrue: {
        "id": "stanchingTrue",
        "name": "True Stanching",
        "nameIt": "Emostatico (Supremo)",
        "level": 17,
        "price": 12500,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "These symbols close bloody wounds. Armor with this rune reduces the DC of the flat check to end persistent bleed damage from 15 to 5 (particularly effective assistance automatically removes persistent bleed damage).",
        "descriptionIt": "I simboli chiudono le ferite sanguinanti. La prova semplice per terminare i danni persistenti da sanguinamento ha CD 5 invece di 15 (un aiuto particolarmente efficace rimuove automaticamente i danni persistenti)."
    },
    sunweave: {
        "id": "sunweave",
        "name": "Sunweave",
        "nameIt": "Tessuto Solare",
        "level": 7,
        "price": 350,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor glows softly, granting you a +1 item bonus to Perception checks. Activate—Glint of Ambition f (concentrate, fortune) Frequency once per day Trigger You're about to attempt a Perception check for initiative Effect You roll the check twice and take the better result.",
        "descriptionIt": "L'armatura emette un tenue bagliore e conferisce un bonus di oggetto di +1 alle prove di Percezione. Attivazione—Bagliore di Ambizione: azione gratuita (concentrazione, fortuna), una volta al giorno. Innesco: stai per effettuare una prova di Percezione per l'iniziativa. Tiri due volte e usi il risultato migliore."
    },
    sunweaveGreater: {
        "id": "sunweaveGreater",
        "name": "Greater Sunweave",
        "nameIt": "Tessuto Solare (Superiore)",
        "level": 11,
        "price": 1200,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor glows softly, granting you a +2 item bonus to Perception checks. Activate—Glint of Ambition f (concentrate, fortune) Frequency once per day Trigger You're about to attempt a Perception check for initiative Effect You roll the check twice and take the better result.",
        "descriptionIt": "L'armatura emette un tenue bagliore e conferisce un bonus di oggetto di +2 alle prove di Percezione. Attivazione—Bagliore di Ambizione: azione gratuita (concentrazione, fortuna), una volta al giorno. Innesco: stai per effettuare una prova di Percezione per l'iniziativa. Tiri due volte e usi il risultato migliore."
    },
    sunweaveMajor: {
        "id": "sunweaveMajor",
        "name": "Major Sunweave",
        "nameIt": "Tessuto Solare (Maggiore)",
        "level": 18,
        "price": 24000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor glows softly, granting you a +3 item bonus to Perception checks. Activate—Glint of Ambition f (concentrate, fortune) Frequency once per day Trigger You're about to attempt a Perception check for initiative Effect You roll the check twice and take the better result.",
        "descriptionIt": "L'armatura emette un tenue bagliore e conferisce un bonus di oggetto di +3 alle prove di Percezione. Attivazione—Bagliore di Ambizione: azione gratuita (concentrazione, fortuna), una volta al giorno. Innesco: stai per effettuare una prova di Percezione per l'iniziativa. Tiri due volte e usi il risultato migliore."
    },
    swallowSpike: {
        "id": "swallowSpike",
        "name": "Swallow-Spike",
        "nameIt": "Punta Ingoiata",
        "level": 6,
        "price": 200,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor responds to your desire to break free of a creature grabbing you by growing spikes. Activate R (attack, concentrate) Trigger You become Grabbed, Restrained, or otherwise held Immobilized in a creature's grasp, such as by being engulfed or swallowed Effect Your armor suddenly grows spikes, attacking the triggering creature. The armor makes a melee attack with an attack modifier of +14 that deals 2d6 piercing damage. If the creature is swallowing or engulfing you, the attack deals an additional 1d6 untyped damage, and damage from this attack can cut you free if it equals or exceeds the Rupture value of the immobilizing ability. This attack gets an item bonus to the attack roll equal to the armor's item bonus to your AC and an item bonus to damage equal to double that amount. Activate 1 (attack, concentrate) Requirements You're being held Immobilized as described in the rune's other activation Effect Your armor attacks the creature immobilizing you. The armor makes a melee attack against the creature, as described in the rune's other activation.",
        "descriptionIt": "L'armatura fa crescere spine quando cerchi di liberarti. Attivazione: reazione (attacco, concentrazione). Innesco: diventi Afferrato, Trattenuto o altrimenti Immobilizzato nella presa di una creatura, anche inglobato o inghiottito. L'armatura attacca in mischia la creatura con modificatore +14, infliggendo 2d6 danni perforanti. Se ti sta inghiottendo o inglobando infligge anche 1d6 danni senza tipo: può liberarti se i danni raggiungono il valore di Rottura della capacità immobilizzante. L'attacco ottiene bonus di oggetto al tiro per colpire pari al bonus di oggetto dell'armatura alla CA e bonus di oggetto ai danni pari al doppio. Attivazione: 1 azione (attacco, concentrazione), mentre sei Immobilizzato come sopra. L'armatura attacca la creatura come nella prima attivazione."
    },
    swallowSpikeGreater: {
        "id": "swallowSpikeGreater",
        "name": "Greater Swallow-Spike",
        "nameIt": "Punta Ingoiata (Superiore)",
        "level": 12,
        "price": 1750,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor responds to your desire to break free of a creature grabbing you by growing spikes. Activate R (attack, concentrate) Trigger You become Grabbed, Restrained, or otherwise held Immobilized in a creature's grasp, such as by being engulfed or swallowed Effect Your armor suddenly grows spikes, attacking the triggering creature. The armor makes a melee attack with an attack modifier of +22 that deals 3d6 piercing damage. If the creature is swallowing or engulfing you, the attack deals an additional 2d6 untyped damage, and damage from this attack can cut you free if it equals or exceeds the Rupture value of the immobilizing ability. This attack gets an item bonus to the attack roll equal to the armor's item bonus to your AC and an item bonus to damage equal to double that amount. Activate 1 (attack, concentrate) Requirements You're being held Immobilized as described in the rune's other activation Effect Your armor attacks the creature immobilizing you. The armor makes a melee attack against the creature, as described in the rune's other activation.",
        "descriptionIt": "L'armatura fa crescere spine quando cerchi di liberarti. Attivazione: reazione (attacco, concentrazione). Innesco: diventi Afferrato, Trattenuto o altrimenti Immobilizzato nella presa di una creatura, anche inglobato o inghiottito. L'armatura attacca in mischia la creatura con modificatore +22, infliggendo 3d6 danni perforanti. Se ti sta inghiottendo o inglobando infligge anche 2d6 danni senza tipo: può liberarti se i danni raggiungono il valore di Rottura della capacità immobilizzante. L'attacco ottiene bonus di oggetto al tiro per colpire pari al bonus di oggetto dell'armatura alla CA e bonus di oggetto ai danni pari al doppio. Attivazione: 1 azione (attacco, concentrazione), mentre sei Immobilizzato come sopra. L'armatura attacca la creatura come nella prima attivazione."
    },
    swallowSpikeMajor: {
        "id": "swallowSpikeMajor",
        "name": "Major Swallow-Spike",
        "nameIt": "Punta Ingoiata (Maggiore)",
        "level": 16,
        "price": 19250,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Your armor responds to your desire to break free of a creature grabbing you by growing spikes. Activate R (attack, concentrate) Trigger You become Grabbed, Restrained, or otherwise held Immobilized in a creature's grasp, such as by being engulfed or swallowed Effect Your armor suddenly grows spikes, attacking the triggering creature. The armor makes a melee attack with an attack modifier of +28 that deals 5d6 piercing damage. If the creature is swallowing or engulfing you, the attack deals an additional 3d6 untyped damage, and damage from this attack can cut you free if it equals or exceeds the Rupture value of the immobilizing ability. This attack gets an item bonus to the attack roll equal to the armor's item bonus to your AC and an item bonus to damage equal to double that amount. Activate 1 (attack, concentrate) Requirements You're being held Immobilized as described in the rune's other activation Effect Your armor attacks the creature immobilizing you. The armor makes a melee attack against the creature, as described in the rune's other activation.",
        "descriptionIt": "L'armatura fa crescere spine quando cerchi di liberarti. Attivazione: reazione (attacco, concentrazione). Innesco: diventi Afferrato, Trattenuto o altrimenti Immobilizzato nella presa di una creatura, anche inglobato o inghiottito. L'armatura attacca in mischia la creatura con modificatore +28, infliggendo 5d6 danni perforanti. Se ti sta inghiottendo o inglobando infligge anche 3d6 danni senza tipo: può liberarti se i danni raggiungono il valore di Rottura della capacità immobilizzante. L'attacco ottiene bonus di oggetto al tiro per colpire pari al bonus di oggetto dell'armatura alla CA e bonus di oggetto ai danni pari al doppio. Attivazione: 1 azione (attacco, concentrazione), mentre sei Immobilizzato come sopra. L'armatura attacca la creatura come nella prima attivazione."
    },
    unnerving: {
        "id": "unnerving",
        "name": "Unnerving",
        "nameIt": "Snervante",
        "level": 7,
        "price": 350,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "The sound of weapons clanging against a suit of unnerving armor transforms into an inhuman screech that unsettles enemies and makes them hesitate to attack again. Any creature that hits you with a melee Strike takes a –1 circumstance penalty to its next melee Strike that targets you before the end of your next turn.",
        "descriptionIt": "I colpi sull'armatura producono uno stridio disumano. Una creatura che ti colpisce con un Colpo in mischia subisce penalità di circostanza –1 al suo prossimo Colpo in mischia contro di te prima della fine del tuo turno successivo."
    },
    rockBraced: {
        "id": "rockBraced",
        "name": "Rock-Braced",
        "nameIt": "Ancorato alla Roccia",
        "level": 13,
        "price": 3000,
        "rarity": "rare",
        "traits": [
            "dwarf",
            "magical",
            "saggorak"
        ],
        "description": "Rock-braced armor makes you as hard to move as a boulder. Whenever another creature attempts to forcibly move you from your space, you gain a +4 item bonus to your Fortitude DC against the check to move you. If the creature would not normally need to attempt a check to move you, then the creature must succeed at an Athletics check against your Fortitude DC (including the +4 item bonus) or you are unmoved.",
        "descriptionIt": "L'armatura ti rende difficile da spostare come un masso. Quando un'altra creatura tenta di spostarti forzatamente, ottieni un bonus di oggetto di +4 alla CD su Tempra contro la prova per muoverti. Se normalmente non fosse richiesta una prova, deve superare una prova di Atletica contro la tua CD su Tempra, incluso il bonus +4, o non vieni spostato."
    },
    sinisterKnight: {
        "id": "sinisterKnight",
        "name": "Sinister Knight",
        "nameIt": "Cavaliere Sinistro",
        "level": 8,
        "price": 500,
        "rarity": "uncommon",
        "traits": [
            "illusion",
            "magical"
        ],
        "description": "Sinister knight armor shrouds the wearer's identity in secrecy, allowing Crimson Reclaimers to pass among foes without being immediately unmasked. The wearer gains a +1 item bonus to Deception checks. Activate A envision Effect With a thought, the wearer activates a disguise. While the sinister knight armor's disguise is active, any identifying insignia or aesthetic of the armor is replaced by generic malevolent aesthetics such as spikes or demonic faces. While in the disguise, the wearer is always considered to be taking precautions against lifesense, and even a creature that successfully notices the wearer with its lifesense mistakes the wearer for an undead unless it critically succeeds at its Perception check or the wearer critically fails a Deception or Stealth check. Finally, while in the disguise, the rune attempts to counteract any effects that would reveal your alignment; on a successful counteract check, rather than negate the effect, the rune causes the effect to perceive your alignment as evil (maintaining any lawful or chaotic component of your alignment). The wearer can Dismiss the disguise, and if the wearer's armor is removed, the disguise deactivates automatically.",
        "descriptionIt": "L'armatura cela l'identità di chi la indossa e conferisce un bonus di oggetto di +1 alle prove di Inganno. Attivazione: 1 azione, immaginare. Le insegne e gli elementi identificativi vengono sostituiti da decorazioni genericamente malevole, come spine o volti demoniaci. Sei sempre considerato intento a prendere precauzioni contro il senso vitale; una creatura che ti rileva con quel senso ti scambia per un non morto, salvo un successo critico alla sua prova di Percezione o un tuo fallimento critico a Inganno o Furtività. La runa tenta inoltre di contrastare gli effetti che rivelano l'allineamento: con un successo lo fa apparire malvagio, mantenendo le componenti legale o caotica. Puoi Interrompere il travestimento, che termina automaticamente se l'armatura viene rimossa."
    },
    // Artifact rune, given by the GM (no price). It fills two property slots and adds 1 to the AC of light and medium
    // armor: both are left to the player (the note says so)
    forgefathersSeal: {
        "id": "forgefathersSeal",
        "name": "Forgefather's Seal",
        "nameIt": "Sigillo del Padre delle Forge",
        "level": 24,
        "price": 0,
        "rarity": "rare",
        "traits": [
            "artifact",
            "divine"
        ],
        "resistances": [{ "type": "fire", "value": 40 }],
        "slots": 2,
        "description": "Artifact rune that takes the place of two property runes. While you wear the armor you have fire resistance 40, ignore its check and Speed penalties, and light or medium armor gets +1 to its item bonus to AC. A shield you wield recovers 10 Hit Points at the start of your turn (track it by hand). Its spells are in Innate Spells.",
        "descriptionIt": "Runa artefatto che prende il posto di due rune di proprietà. Mentre indossi l'armatura hai resistenza al fuoco 40, ignori le sue penalità alle prove e alla Velocità, e un'armatura leggera o media ottiene +1 al bonus di oggetto alla CA. Uno scudo che impugni recupera 10 Punti Ferita all'inizio del tuo turno (da segnare a mano). I suoi incantesimi sono negli Incantesimi Innati."
    },
};

// Helper function to get max property runes based on potency
export function getMaxArmorPropertyRunes(potencyRune: number): number {
    return Math.min(potencyRune, 4);
}

/** Property rune slots filled by these runes */
export function getArmorPropertyRuneSlots(runeIds: string[]): number {
    return runeIds.reduce((sum, id) => sum + (ARMOR_PROPERTY_RUNES[id]?.slots ?? 1), 0);
}

// Helper function to get property rune price
export function getArmorPropertyRunePrice(runeId: string): number {
    return ARMOR_PROPERTY_RUNES[runeId]?.price || 0;
}
