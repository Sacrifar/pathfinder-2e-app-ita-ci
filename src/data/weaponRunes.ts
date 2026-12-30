/**
 * Weapon Runes Data
 * Rune data from Pathfinder 2e Core Rulebook and GM Guide
 */

import type { OutcomeNote } from '../utils/situationalEffects';

export interface PropertyRuneData {
    id: string;
    name: string;
    nameIt?: string;
    /** Preserved for saved items; excluded from new selections. */
    unsupported?: 'legacy-only' | 'unknown';
    level: number;
    price: number;
    rarity: 'common' | 'uncommon' | 'rare';
    traits: string[];
    /** Dice added to the Strike's damage on a hit */
    damage?: {
        type: string;
        dice: string;
    };
    /** Persistent damage on every hit (wounding, ashen, vitalizing, demolishing): never part of the damage, a roll of its own on the Strike (utils/runePersistent.ts) */
    persistentDamage?: { dice: string; type: string };
    /** Persistent damage dealt only on a critical hit (flaming, decaying); beside `persistentDamage` it takes its place on a critical hit (demolishing) */
    criticalPersistent?: { dice: string; type: string };
    /** The targets the persistent damage is dealt to */
    persistentRequirement?: { en: string; it: string };
    /** «Any persistent damage the weapon would deal is negated» (merciful): no persistent roll on its Strikes, whatever the source */
    negatesPersistentDamage?: boolean;
    /** Persistent damage of an activation on a critical hit, one die per weapon damage die of the etched weapon (unholy): a roll of its own on the Strike */
    activationPersistent?: { die: string; type: string; requirement: { en: string; it: string } };
    /** Effects on the target with nothing to roll (a condition, a save of the target): shown under the outcome of the attack roll */
    /** `construct`: the text on the Inventor's construct, where the wielder is the construct and not the player («your construct»; it has no critical specialization) */
    outcomeNotes?: Array<OutcomeNote & { construct?: { text: string; textIt: string } }>;
    description?: string;
    descriptionIt?: string;
}

// Fundamental Weapon Runes (Potency & Striking)
export const FUNDAMENTAL_RUNES = {
    potency: [
        { value: 1, level: 2, price: 35, name: '+1 Potency Rune', nameIt: 'Runa di Potenziamento +1' },
        { value: 2, level: 10, price: 935, name: '+2 Potency Rune', nameIt: 'Runa di Potenziamento +2' },
        { value: 3, level: 16, price: 8935, name: '+3 Potency Rune', nameIt: 'Runa di Potenziamento +3' },
        // equipment/mythic-weapon-potency.json (War of Immortals)
        { value: 4, level: 20, price: 70000, rarity: 'rare', name: 'Mythic Weapon Potency Rune', nameIt: 'Runa di Potenziamento +4' },
    ],
    striking: [
        { value: 'striking', level: 4, price: 65, name: 'Striking Rune', nameIt: 'Runa Poderosa', diceBonus: 1 },
        { value: 'greaterStriking', level: 12, price: 1065, name: 'Greater Striking Rune', nameIt: 'Runa Poderosa (Superiore)', diceBonus: 2 },
        { value: 'majorStriking', level: 19, price: 31065, name: 'Major Striking Rune', nameIt: 'Runa Poderosa (Maggiore)', diceBonus: 3 },
        // equipment/mythic-striking.json: five weapon damage dice total
        { value: 'mythicStriking', level: 20, price: 70000, rarity: 'rare', name: 'Mythic Striking Rune', nameIt: 'Runa Poderosa (Mitica)', diceBonus: 4 },
    ],
};

/** Extra weapon damage dice granted by the fundamental rune. */
export function getStrikingDiceBonus(rune?: string): number {
    return FUNDAMENTAL_RUNES.striking.find(r => r.value === rune)?.diceBonus ?? 0;
}

// Property Runes - most commonly used ones
export const PROPERTY_RUNES: Record<string, PropertyRuneData> = {
    frost: {
        id: 'frost',
        name: 'Frost',
        nameIt: 'Gelida',
        level: 8,
        price: 500,
        rarity: 'common',
        traits: ['cold', 'magical'],
        damage: {
            type: 'cold',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 cold damage on a successful hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da freddo aggiuntivi con un colpo andato a buon fine.',
    },
    flaming: {
        id: 'flaming',
        name: 'Flaming',
        nameIt: 'Infuocata',
        level: 8,
        price: 500,
        rarity: 'common',
        traits: ['fire', 'magical'],
        damage: {
            type: 'fire',
            dice: '1d6',
        },
        criticalPersistent: { dice: '1d10', type: 'fire' },
        description: 'The weapon deals an additional 1d6 fire damage and 1d10 persistent fire damage on a critical hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da fuoco e 1d10 danni persistenti da fuoco su un colpo critico.',
    },
    shock: {
        id: 'shock',
        name: 'Shock',
        nameIt: 'Folgorante',
        level: 8,
        price: 500,
        rarity: 'common',
        traits: ['electricity', 'magical'],
        damage: {
            type: 'electricity',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 electricity damage on a successful hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da elettricità aggiuntivi con un colpo andato a buon fine.',
    },
    corrosive: {
        id: 'corrosive',
        name: 'Corrosive',
        nameIt: 'Corrosiva',
        level: 8,
        price: 500,
        rarity: 'common',
        traits: ['acid', 'magical'],
        damage: {
            type: 'acid',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 acid damage on a successful hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da acido aggiuntivi con un colpo andato a buon fine.',
    },
    ghostTouch: {
        id: 'ghostTouch',
        name: 'Ghost Touch',
        nameIt: 'Tocco Fantasma',
        level: 4,
        price: 75,
        rarity: 'common',
        traits: ['magical'],
        description: 'The weapon can damage incorporeal creatures with no attack roll penalty.',
        descriptionIt: 'L\'arma può danneggiare creature incorporee senza penalità al tiro per colpire.',
    },
    astral: {
        id: 'astral',
        name: 'Astral',
        nameIt: 'Astrale',
        level: 8,
        price: 450,
        rarity: 'common',
        traits: ['magical', 'spirit'],
        damage: {
            type: 'spirit',
            dice: '1d6',
        },
        description: 'Same effects as a ghost touch rune, and Strikes deal an extra 1d6 spirit damage. No damage to a creature being possessed; on a critical hit the possessing creature must succeed at a DC 26 Will save or be expelled.',
        descriptionIt: 'Ha gli stessi effetti di una runa tocco fantasma e i Colpi infliggono 1d6 danni spirituali aggiuntivi. Non danneggia la creatura posseduta; con un colpo critico la creatura possessore deve superare un TS su Volontà CD 26 o viene espulsa.',
    },
    astralGreater: {
        id: 'astralGreater',
        name: 'Greater Astral',
        nameIt: 'Astrale (Superiore)',
        level: 15,
        price: 6000,
        rarity: 'common',
        traits: ['magical', 'spirit'],
        damage: {
            type: 'spirit',
            dice: '1d6',
        },
        description: 'As astral (Will DC 36), and the spirit damage dealt by the weapon ignores spirit resistance of the target.',
        descriptionIt: 'Come astrale (TS su Volontà CD 36); i danni spirituali dell\'arma ignorano la resistenza spirituale del bersaglio.',
    },
    keen: {
        id: 'keen',
        name: 'Keen',
        nameIt: 'Affilata',
        level: 13,
        price: 3000,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'On a 19, the attack counts as a critical hit (20 is still a critical hit).',
        descriptionIt: 'Su un 19, l\'attacco conta come colpo critico (il 20 è comunque un colpo critico).',
    },
    returning: {
        id: 'returning',
        name: 'Returning',
        nameIt: 'Ritornante',
        level: 3,
        price: 55,
        rarity: 'common',
        traits: ['magical'],
        description: 'The weapon returns to your hand after making a thrown attack.',
        descriptionIt: 'L\'arma ritorna nella tua mano dopo aver effettuato un attacco a distanza.',
    },
    wounding: {
        id: 'wounding',
        name: 'Wounding',
        nameIt: 'Ferimento',
        level: 7,
        price: 340,
        rarity: 'common',
        traits: ['magical'],
        persistentDamage: { dice: '1d6', type: 'bleed' },
        description: 'The weapon deals an additional 1d6 persistent bleed damage.',
        descriptionIt: 'L\'arma infligge 1d6 danni persistenti da sanguinamento.',
    },
    holy: {
        id: 'holy',
        name: 'Holy',
        nameIt: 'Sacra',
        level: 11,
        price: 1400,
        rarity: 'common',
        traits: ['holy', 'magical'],
        damage: {
            type: 'spirit',
            dice: '1d4',
        },
        description: 'Strikes with the weapon gain the holy trait and deal an extra 1d4 spirit damage, or 2d4 against an unholy target. If you are unholy, you are Enfeebled 2 while carrying or wielding it. Activate—Holy Healing (reaction; concentrate, healing, vitality), once per day: when you critically succeed at a Strike against an unholy creature with the weapon, you regain Hit Points equal to double that creature\'s level.',
        descriptionIt: 'I Colpi con l\'arma ottengono il tratto sacro e infliggono 1d4 danni spirituali extra, oppure 2d4 contro un bersaglio sacrilego. Se sei sacrilego, sei Indebolito 2 mentre porti o impugni l\'arma. Attivazione—Guarigione Sacra (reazione; concentrazione, guarigione, vitalità), una volta al giorno: quando hai un successo critico con un Colpo contro una creatura sacrilega con l\'arma, recuperi Punti Ferita pari al doppio del suo livello.',
    },
    unholy: {
        id: 'unholy',
        name: 'Unholy',
        nameIt: 'Sacrilega',
        level: 11,
        price: 1400,
        rarity: 'common',
        traits: ['unholy', 'magical'],
        damage: {
            type: 'spirit',
            dice: '1d4',
        },
        activationPersistent: { die: 'd8', type: 'bleed', requirement: { en: 'the target is holy; reaction, once per day (Unholy Bloodshed)', it: 'il bersaglio è sacro; reazione, una volta al giorno (Spargimento di Sangue Sacrilego)' } },
        description: 'Strikes with the weapon gain the unholy trait and deal an extra 1d4 spirit damage, or 2d4 against a holy target. If you are holy, you are Enfeebled 2 while carrying or wielding it. Activate—Unholy Bloodshed (reaction; concentrate), once per day: when you critically succeed at an attack roll against a holy creature with the weapon, it takes 1d8 persistent bleed damage per weapon damage die.',
        descriptionIt: 'I Colpi con l\'arma ottengono il tratto sacrilego e infliggono 1d4 danni spirituali extra, oppure 2d4 contro un bersaglio sacro. Se sei sacro, sei Indebolito 2 mentre porti o impugni l\'arma. Attivazione—Spargimento di Sangue Sacrilego (reazione; concentrazione), una volta al giorno: quando ottieni un successo critico su un tiro per colpire contro una creatura sacra con l\'arma, subisce 1d8 danni persistenti da sanguinamento per ogni dado di danno dell\'arma.',
    },
    vorpal: {
        id: 'vorpal',
        name: 'Vorpal',
        nameIt: 'Vorpal',
        level: 17,
        price: 15000,
        rarity: 'rare',
        traits: ['magical'],
        description: 'On a critical hit, the weapon decapitates the target if it has a head.',
        descriptionIt: 'Su un colpo critico, l\'arma decapita il bersaglio se ha una testa.',
    },
    thundering: {
        id: 'thundering',
        name: 'Thundering',
        nameIt: 'Tonante',
        level: 8,
        price: 500,
        rarity: 'common',
        traits: ['magical', 'sonic'],
        damage: {
            type: 'sonic',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 sonic damage.',
        descriptionIt: 'L\'arma infligge 1d6 danni sonori aggiuntivi.',
    },
    anchoring: {
        id: 'anchoring',
        name: 'Anchoring',
        nameIt: 'Ancoraggio',
        level: 10,
        price: 900,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'On a critical hit, the weapon prevents the target from moving away.',
        descriptionIt: 'Su un colpo critico, l\'arma impedisce al bersaglio di allontanarsi.',
    },
    transformative: {
        id: 'transformative',
        unsupported: 'unknown',
        name: 'Transformative',
        nameIt: 'Trasformativo',
        level: 6,
        price: 250,
        rarity: 'common',
        traits: ['magical'],
        description: 'The weapon can transform into another weapon of the same group.',
        descriptionIt: 'L\'arma può trasformarsi in un\'altra arma dello stesso gruppo.',
    },
    // Additional Property Runes from PF2E sources
    throwing: {
        id: 'throwing',
        unsupported: 'unknown',
        name: 'Throwing',
        nameIt: 'Di Lancio',
        level: 1,
        price: 15,
        rarity: 'common',
        traits: ['magical'],
        description: 'The weapon can be thrown with a range increment of 20 feet.',
        descriptionIt: 'L\'arma può essere lanciata con un increment di gittata di 6 m.',
    },
    axiomatic: {
        id: 'axiomatic',
        unsupported: 'legacy-only',
        name: 'Axiomatic',
        nameIt: 'Assiomatico',
        level: 15,
        price: 6500,
        rarity: 'uncommon',
        traits: ['lawful', 'magical'],
        damage: {
            type: 'spirit',
            dice: '1d6',
        },
        description: 'The weapon deals additional spirit damage to chaotic targets.',
        descriptionIt: 'L\'arma infligge danni spirituali aggiuntivi ai bersagli caotici.',
    },
    anarchic: {
        id: 'anarchic',
        unsupported: 'legacy-only',
        name: 'Anarchic',
        nameIt: 'Anarchico',
        level: 15,
        price: 6500,
        rarity: 'uncommon',
        traits: ['chaotic', 'magical'],
        damage: {
            type: 'spirit',
            dice: '1d6',
        },
        description: 'The weapon deals additional spirit damage to lawful targets.',
        descriptionIt: 'L\'arma infligge danni spirituali aggiuntivi ai bersagli legali.',
    },
    seeking: {
        id: 'seeking',
        unsupported: 'unknown',
        name: 'Seeking',
        nameIt: 'Cercatore',
        level: 10,
        price: 900,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'The weapon ignores concealment and cover penalties.',
        descriptionIt: 'L\'arma ignora le penalità di copertura e occultamento.',
    },
    dispatching: {
        id: 'dispatching',
        unsupported: 'unknown',
        name: 'Dispatching',
        nameIt: 'Finale',
        level: 6,
        price: 225,
        rarity: 'uncommon',
        traits: ['magical'],
        damage: {
            type: 'positive',
            dice: '1d6',
        },
        description: 'The weapon deals additional positive damage to undead.',
        descriptionIt: 'L\'arma infligge danni positivi aggiuntivi ai non morti.',
    },
    grievous: {
        id: 'grievous',
        name: 'Grievous',
        nameIt: 'Atroce',
        level: 9,
        price: 700,
        rarity: 'common',
        traits: ['magical'],
        description: 'When your attack roll with this weapon is a critical hit and gains the critical specialization effect, you gain an additional benefit depending on the weapon group. Axe: you can damage a third creature, with the same restrictions. Bow: the Athletics check to pull the missile free is DC 20. Brawling: the target takes a -4 circumstance penalty to its save. Club: you can knock the target up to 15 feet away. Crossbow: if the target of the critical hit is adjacent to a surface, it gets stuck to that surface by the missile, as the bow critical specialization. Dart: the base persistent bleed damage increases to 2d6. Firearm: the target takes a -4 circumstance penalty to its save. Flail: you move the target 5 feet; you can\'t move it away from you, but you can move it in another direction of your choice. Hammer: you can also knock the target 5 feet away from you. Knife: the target takes a -5-foot status penalty to its Speed while it has the persistent bleed damage. Pick: the extra damage from the critical specialization effect increases to 4 per weapon damage die. Polearm: you can move the target up to 10 feet. Shield: you can knock the target up to 10 feet away. Sling: the target also takes a -10-foot status penalty to its Speed for 1 round if it fails the save. Spear: the clumsy condition lasts for 2 rounds. Sword: the target is off-guard until the end of your next turn.',
        descriptionIt: 'Quando il tiro per colpire con quest\'arma è un colpo critico e ottiene l\'effetto di specializzazione critica, ottieni un beneficio aggiuntivo in base al gruppo dell\'arma. Asce: puoi danneggiare una terza creatura, con le stesse restrizioni. Archi: la prova di Atletica per estrarre il proiettile ha CD 20. Rissa: il bersaglio subisce una penalità di circostanza -4 al suo tiro salvezza. Randelli: puoi spingere il bersaglio fino a 4,5 m da te. Balestre: se il bersaglio del colpo critico è adiacente a una superficie, il proiettile lo inchioda, come con la specializzazione critica degli archi. Dardi: il danno persistente da sanguinamento di base aumenta a 2d6. Armi da fuoco: il bersaglio subisce una penalità di circostanza -4 al suo tiro salvezza. Mazzafrusti: sposti il bersaglio di 1,5 m; non puoi allontanarlo da te, ma puoi spostarlo in un\'altra direzione a tua scelta. Martelli: puoi anche allontanare il bersaglio di 1,5 m da te. Coltelli: il bersaglio subisce una penalità di status di -1,5 m alla Velocità finché ha il danno persistente da sanguinamento. Picconi: il danno extra dell\'effetto di specializzazione critica aumenta a 4 per ogni dado di danno dell\'arma. Armi in asta: puoi spostare il bersaglio fino a 3 m. Scudi: puoi allontanare il bersaglio fino a 3 m. Fionde: il bersaglio subisce anche una penalità di status di -3 m alla Velocità per 1 round se fallisce il tiro salvezza. Lance: la condizione Maldestro dura 2 round. Spade: il bersaglio è Impreparato fino alla fine del tuo prossimo turno.',
    },
    annihilating: {
        id: 'annihilating',
        unsupported: 'unknown',
        name: 'Annihilating',
        nameIt: 'Annichilente',
        level: 13,
        price: 2800,
        rarity: 'rare',
        traits: ['magical'],
        damage: {
            type: 'force',
            dice: '2d6',
        },
        description: 'The weapon deals additional force damage that affects all creatures.',
        descriptionIt: 'L\'arma infligge danni da forza aggiuntivi che colpiscono tutte le creature.',
    },
    ominous: {
        id: 'ominous',
        unsupported: 'unknown',
        name: 'Ominous',
        nameIt: 'Ominous',
        level: 7,
        price: 340,
        rarity: 'uncommon',
        traits: ['emotion', 'fear', 'magical', 'mental'],
        description: 'On a critical hit, the target becomes frightened 1.',
        descriptionIt: 'Su un colpo critico, il bersaglio diventa Spaventato 1.',
    },
    impactful: {
        id: 'impactful',
        name: 'Impactful',
        nameIt: 'Incisiva',
        level: 10,
        price: 1000,
        rarity: 'common',
        traits: ['force', 'magical'],
        damage: {
            type: 'force',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 force damage on a successful Strike. On a critical hit, you can choose to force the target to succeed at a DC 27 Fortitude save or be pushed 5 feet away from you.',
        descriptionIt: "L'arma infligge 1d6 danni da forza aggiuntivi con un Colpo andato a segno. Su un colpo critico puoi scegliere di costringere il bersaglio a superare un tiro salvezza su Tempra CD 27 o essere spinto di 1,5 m lontano da te.",
        outcomeNotes: [{ outcomes: ['criticalSuccess'], text: 'You can choose: the target succeeds at a DC 27 Fortitude save or is pushed 5 feet away from you', textIt: 'Puoi scegliere: il bersaglio supera un tiro salvezza su Tempra CD 27 o è spinto di 1,5 m lontano da te', construct: { text: 'You can choose: the target succeeds at a DC 27 Fortitude save or is pushed 5 feet away from the construct', textIt: 'Puoi scegliere: il bersaglio supera un tiro salvezza su Tempra CD 27 o è spinto di 1,5 m lontano dal costrutto' } }],
    },
    impactfulGreater: {
        id: 'impactfulGreater',
        name: 'Greater Impactful',
        nameIt: 'Incisiva (Superiore)',
        level: 17,
        price: 15000,
        rarity: 'common',
        traits: ['force', 'magical'],
        damage: {
            type: 'force',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 force damage on a successful Strike. On a critical hit, you can choose to force the target to succeed at a DC 37 Fortitude save or be pushed 10 feet away from you.',
        descriptionIt: "L'arma infligge 1d6 danni da forza aggiuntivi con un Colpo andato a segno. Su un colpo critico puoi scegliere di costringere il bersaglio a superare un tiro salvezza su Tempra CD 37 o essere spinto di 3 m lontano da te.",
        outcomeNotes: [{ outcomes: ['criticalSuccess'], text: 'You can choose: the target succeeds at a DC 37 Fortitude save or is pushed 10 feet away from you', textIt: 'Puoi scegliere: il bersaglio supera un tiro salvezza su Tempra CD 37 o è spinto di 3 m lontano da te', construct: { text: 'You can choose: the target succeeds at a DC 37 Fortitude save or is pushed 10 feet away from the construct', textIt: 'Puoi scegliere: il bersaglio supera un tiro salvezza su Tempra CD 37 o è spinto di 3 m lontano dal costrutto' } }],
    },
    impact: {
        id: 'impact',
        unsupported: 'unknown',
        name: 'Impact',
        nameIt: 'Impatto',
        level: 8,
        price: 500,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'On a critical hit, the weapon deals additional dice of damage equal to the weapon\'s number of damage dice.',
        descriptionIt: 'Su un colpo critico, l\'arma infligge dadi addizionali pari al numero di dadi dell\'arma.',
    },
    terror: {
        id: 'terror',
        unsupported: 'unknown',
        name: 'Terror',
        nameIt: 'Terrore',
        level: 9,
        price: 650,
        rarity: 'uncommon',
        traits: ['emotion', 'fear', 'magical', 'mental'],
        description: 'On a hit, the target must succeed at a Will save or become frightened.',
        descriptionIt: 'Su un colpo, il bersaglio deve superare un tiro salvezza su Volontà o diventare Spaventato.',
    },
    corrosiveGreater: {
        id: 'corrosiveGreater',
        name: 'Greater Corrosive',
        nameIt: 'Corrosiva (Superiore)',
        level: 15,
        price: 6500,
        rarity: 'common',
        traits: ['acid', 'magical'],
        damage: {
            type: 'acid',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 acid damage on a successful hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da acido aggiuntivi con un colpo andato a buon fine.',
    },
    flamingGreater: {
        id: 'flamingGreater',
        name: 'Greater Flaming',
        nameIt: 'Infuocata (Superiore)',
        level: 15,
        price: 6500,
        rarity: 'common',
        traits: ['fire', 'magical'],
        damage: {
            type: 'fire',
            dice: '1d6',
        },
        criticalPersistent: { dice: '2d10', type: 'fire' },
        description: 'The weapon deals an additional 1d6 fire damage and 2d10 persistent fire damage on a critical hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da fuoco e 2d10 danni persistenti da fuoco su un colpo critico.',
    },
    frostGreater: {
        id: 'frostGreater',
        name: 'Greater Frost',
        nameIt: 'Gelida (Superiore)',
        level: 15,
        price: 6500,
        rarity: 'common',
        traits: ['cold', 'magical'],
        damage: {
            type: 'cold',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 cold damage on a successful hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da freddo aggiuntivi con un colpo andato a buon fine.',
    },
    shockGreater: {
        id: 'shockGreater',
        name: 'Greater Shock',
        nameIt: 'Folgorante (Superiore)',
        level: 15,
        price: 6500,
        rarity: 'common',
        traits: ['electricity', 'magical'],
        damage: {
            type: 'electricity',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 electricity damage on a successful hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da elettricità aggiuntivi con un colpo andato a buon fine.',
    },
    thunderingGreater: {
        id: 'thunderingGreater',
        name: 'Greater Thundering',
        nameIt: 'Tonante (Superiore)',
        level: 15,
        price: 6500,
        rarity: 'common',
        traits: ['magical', 'sonic'],
        damage: {
            type: 'sonic',
            dice: '1d6',
        },
        description: 'The weapon deals an additional 1d6 sonic damage.',
        descriptionIt: 'L\'arma infligge 1d6 danni sonori aggiuntivi.',
    },
    vorpalGreater: {
        id: 'vorpalGreater',
        unsupported: 'unknown',
        name: 'Greater Vorpal',
        nameIt: 'Vorpal (Superiore)',
        level: 20,
        price: 25000,
        rarity: 'rare',
        traits: ['magical'],
        description: 'On a critical hit, the weapon decapitates the target. On a 19, it counts as a critical hit.',
        descriptionIt: 'Su un colpo critico, l\'arma decapita il bersaglio. Su un 19, conta come colpo critico.',
    },
    // Unverified handwritten variants retained only for saved character IDs
    corrosiveBurst: {
        id: 'corrosiveBurst',
        unsupported: 'unknown',
        name: 'Corrosive Burst',
        nameIt: 'Scoppio Corrosivo',
        level: 12,
        price: 1800,
        rarity: 'common',
        traits: ['acid', 'magical'],
        damage: {
            type: 'acid',
            dice: '1d6',
        },
        description: 'The weapon deals 1d6 acid damage on a hit and 2d6 on a critical hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da acido su un colpo e 2d6 su un colpo critico.',
    },
    flamingBurst: {
        id: 'flamingBurst',
        unsupported: 'unknown',
        name: 'Flaming Burst',
        nameIt: 'Scoppio Fiammante',
        level: 12,
        price: 1800,
        rarity: 'common',
        traits: ['fire', 'magical'],
        damage: {
            type: 'fire',
            dice: '1d6',
        },
        criticalPersistent: { dice: '1d10', type: 'fire' },
        description: 'The weapon deals 1d6 fire damage on a hit and 1d10 persistent fire damage on a critical hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da fuoco su un colpo e 1d10 danni persistenti da fuoco su un colpo critico.',
    },
    icyBurst: {
        id: 'icyBurst',
        unsupported: 'unknown',
        name: 'Icy Burst',
        nameIt: 'Scoppio Ghiacciato',
        level: 12,
        price: 1800,
        rarity: 'common',
        traits: ['cold', 'magical'],
        damage: {
            type: 'cold',
            dice: '1d6',
        },
        description: 'The weapon deals 1d6 cold damage on a hit and 2d6 on a critical hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da freddo su un colpo e 2d6 su un colpo critico.',
    },
    shockingBurst: {
        id: 'shockingBurst',
        unsupported: 'unknown',
        name: 'Shocking Burst',
        nameIt: 'Scoppio Scintillante',
        level: 12,
        price: 1800,
        rarity: 'common',
        traits: ['electricity', 'magical'],
        damage: {
            type: 'electricity',
            dice: '1d6',
        },
        description: 'The weapon deals 1d6 electricity damage on a hit and 2d6 on a critical hit.',
        descriptionIt: 'L\'arma infligge 1d6 danni da elettricità su un colpo e 2d6 su un colpo critico.',
    },
    // Further property runes (text from the pf2e data; extra damage is an optional toggle in the weapon panel)
    authorized: {
        id: 'authorized',
        name: 'Authorized',
        nameIt: 'Autorizzato',
        level: 3,
        price: 50,
        rarity: 'common',
        traits: ['magical'],
        description: 'Needles impale any creature other than the rightful owner who wields the weapon, dealing 1d8 piercing plus 1d4 persistent bleed per weapon damage die.',
        descriptionIt: 'Aghi affilati trafiggono chiunque impugni l\'arma senza esserne il legittimo proprietario, infliggendo 1d8 perforanti più 1d4 sanguinamento persistente per dado di danno dell\'arma.',
    },
    underwater: {
        id: 'underwater',
        name: 'Underwater',
        nameIt: 'Subacqueo',
        level: 3,
        price: 50,
        rarity: 'common',
        traits: ['magical', 'water'],
        description: 'This weapon works as well in water as it does on land. Attacks with the weapon don\'t take the normal penalties and restrictions for being used in water or underwater. If the weapon is capable of dealing fire damage, its fire functions underwater as well.',
        descriptionIt: 'L\'arma funziona in acqua come sulla terraferma: gli attacchi non subiscono le normali penalità e restrizioni dell\'ambiente subacqueo.',
    },
    bane: {
        id: 'bane',
        name: 'Bane',
        nameIt: 'Anatema',
        level: 4,
        price: 100,
        rarity: 'uncommon',
        traits: ['magical'],
        damage: {
            type: 'physical',
            dice: '1d6',
        },
        description: 'The weapon deals 1d6 additional damage of its type to creatures with the trait chosen when the rune is created (aberration, animal, beast, celestial, construct, dragon, elemental, fey, fiend, giant, monitor, ooze, or fungus and plant).',
        descriptionIt: 'L\'arma infligge 1d6 danni aggiuntivi del suo tipo alle creature con il tratto scelto alla creazione della runa (aberrazione, animale, bestia, celestiale, costrutto, drago, elementale, fatato, nefando, gigante, osservatore, melma, o funghi e piante). Danno opzionale da attivare.',
    },
    energyVulnerability: {
        id: 'energyVulnerability',
        name: 'Energy Vulnerability',
        nameIt: 'Vulnerabilità all\'Energia',
        level: 4,
        price: 90,
        rarity: 'common',
        traits: ['magical'],
        description: 'A weapon etched with this rune has a sheen of a color corresponding to the energy type chosen when the rune is created: green (acid), blue (cold), white (electricity), orange (fire), or yellow (sonic). When you critically hit a target with a weapon with this rune, the target gains weakness 5 to the chosen energy type until the end of your next turn.',
        descriptionIt: 'Con un colpo critico il bersaglio ottiene debolezza 5 al tipo di energia scelto (acido, freddo, elettricità, fuoco o sonoro) fino alla fine del tuo turno successivo.',
    },
    energyVulnerabilityGreater: {
        id: 'energyVulnerabilityGreater',
        name: 'Greater Energy Vulnerability',
        nameIt: 'Vulnerabilità all\'Energia (Superiore)',
        level: 16,
        price: 9000,
        rarity: 'common',
        traits: ['magical'],
        description: 'A weapon etched with this rune has a sheen of a color corresponding to the energy type chosen when the rune is created: green (acid), blue (cold), white (electricity), orange (fire), or yellow (sonic). When you critically hit a target with a weapon with this rune, the target gains weakness 10 to the chosen energy type until the end of your next turn.',
        descriptionIt: 'Con un colpo critico il bersaglio ottiene debolezza 10 al tipo di energia scelto fino alla fine del tuo turno successivo.',
    },
    merciful: {
        id: 'merciful',
        name: 'Merciful',
        nameIt: 'Misericordiosa',
        level: 4,
        price: 70,
        rarity: 'common',
        traits: ['magical', 'mental'],
        description: 'Merciful weapons are sheathed in an unmistakable wispy green aura recognized by both gladiators and guards around the world. A merciful weapon has the nonlethal trait and can\'t be used to make a lethal attack. Any persistent damage the weapon would deal is negated. On a critical hit, the target becomes Fascinated with the weapon\'s wielder for 1 minute (mental effect). If you have access to the weapon\'s critical specialization effect, you choose whether to use it or the merciful effect.',
        negatesPersistentDamage: true,
        outcomeNotes: [{ outcomes: ['criticalSuccess'], text: 'The target is Fascinated with you for 1 minute (mental effect); with the critical specialization you choose which of the two to use', textIt: 'Il bersaglio è Affascinato da te per 1 minuto (effetto mentale); con la specializzazione critica scegli tu quale dei due usare', construct: { text: 'The target is Fascinated with the construct for 1 minute (mental effect)', textIt: 'Il bersaglio è Affascinato dal costrutto per 1 minuto (effetto mentale)' } }],
        descriptionIt: 'L\'arma ha il tratto non letale e non può essere usata per attacchi letali; i danni persistenti che infliggerebbe sono annullati. Con un colpo critico il bersaglio è Affascinato dall\'impugnatore per 1 minuto (effetto mentale). Se hai la specializzazione critica dell\'arma, scegli se usare quella o l\'effetto della runa.',
    },
    earthbinding: {
        id: 'earthbinding',
        name: 'Earthbinding',
        nameIt: 'Vincolo Terrestre',
        level: 5,
        price: 125,
        rarity: 'common',
        traits: ['magical'],
        description: 'A weapon with this rune hums when touched to the ground.',
        descriptionIt: 'Attivazione R (concentrazione), una volta all\'ora: se colpisci in modo critico una creatura volante, la runa lancia Vincolo Terrestre (CD 20) su di essa.',
    },
    fearsome: {
        id: 'fearsome',
        name: 'Fearsome',
        nameIt: 'Terrificante',
        level: 5,
        price: 160,
        rarity: 'common',
        traits: ['emotion', 'fear', 'magical', 'mental'],
        description: 'When you critically hit with this weapon, the target becomes Frightened 1.',
        descriptionIt: 'Con un colpo critico il bersaglio diventa Spaventato 1.',
    },
    fearsomeGreater: {
        id: 'fearsomeGreater',
        name: 'Greater Fearsome',
        nameIt: 'Terrificante (Superiore)',
        level: 12,
        price: 2000,
        rarity: 'common',
        traits: ['emotion', 'fear', 'magical', 'mental'],
        description: 'When you critically hit with this weapon, the target becomes Frightened 2.',
        descriptionIt: 'Con un colpo critico il bersaglio diventa Spaventato 2.',
    },
    pacifying: {
        id: 'pacifying',
        name: 'Pacifying',
        nameIt: 'Pacificante',
        level: 5,
        price: 150,
        rarity: 'common',
        traits: ['magical'],
        description: 'Activate R (concentrate, mental), when you damage a creature it must succeed at a DC 20 Will save or take a -2 penalty to attack rolls that aren\'t nonlethal for 1 minute.',
        descriptionIt: 'Attivazione R (concentrazione, mentale): quando danneggi una creatura, deve superare un TS su Volontà CD 20 o subisce -2 agli attacchi che non sono non letali per 1 minuto.',
    },
    vitalizing: {
        id: 'vitalizing',
        name: 'Vitalizing',
        nameIt: 'Vitalizzante',
        level: 5,
        price: 150,
        rarity: 'common',
        traits: ['magical'],
        persistentDamage: { dice: '1d6', type: 'vitality' },
        persistentRequirement: { en: 'the target is undead', it: 'il bersaglio è un non morto' },
        outcomeNotes: [{ outcomes: ['criticalSuccess'], text: 'If undead, it is Enfeebled 1 until the end of your next turn', textIt: 'Se è un non morto, è Indebolito 1 fino alla fine del tuo prossimo turno' }],
        description: 'A vitalizing weapon pulses with vital energy, dealing an extra 1d6 persistent vitality damage to undead. On a critical hit, the undead is also Enfeebled 1 until the end of your next turn.',
        descriptionIt: 'L\'arma infligge 1d6 danni persistenti da vitalità aggiuntivi ai non morti; con un colpo critico il non morto è anche Indebolito 1 fino alla fine del tuo turno successivo.',
    },
    demolishing: {
        id: 'demolishing',
        name: 'Demolishing',
        nameIt: 'Demolitrice',
        level: 6,
        price: 225,
        rarity: 'rare',
        traits: ['magical'],
        persistentDamage: { dice: '1d6', type: 'force' },
        criticalPersistent: { dice: '1d12', type: 'force' },
        persistentRequirement: { en: 'the target is a construct', it: 'il bersaglio è un costrutto' },
        description: 'A demolishing weapon is made to destroy constructs. Damage inflicted on a construct with a demolishing weapon continues to spread throughout the creature-cracks form, linkages fail, surfaces erode-and otherwise dismantle its body. When you damage a construct using a demolishing weapon, you deal an extra 1d6 persistent force damage.',
        descriptionIt: 'Quando danneggi un costrutto infliggi 1d6 danni persistenti da forza aggiuntivi (1d12 con un colpo critico).',
    },
    energizing: {
        id: 'energizing',
        name: 'Energizing',
        nameIt: 'Energizzante',
        level: 6,
        price: 250,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'A weapon with this rune can absorb energy damage to empower it.',
        descriptionIt: 'Attivazione r (visualizzazione): quando subisci danni da acido, freddo, elettricità, fuoco o sonoro, l\'arma infligge 1d8 danni aggiuntivi di quel tipo fino alla fine del tuo turno successivo.',
    },
    flickering: {
        id: 'flickering',
        name: 'Flickering',
        nameIt: 'Tremolante',
        level: 6,
        price: 250,
        rarity: 'uncommon',
        traits: ['magical'],
        outcomeNotes: [{ outcomes: ['criticalSuccess'], text: 'The target is Dazzled for 1 round (visual effect)', textIt: 'Il bersaglio è Abbagliato per 1 round (effetto visivo)' }],
        description: 'A flickering rune causes a weapon to shimmer, grow blurry and indistinct, and momentarily turn invisible at random intervals for a second or two. A flickering weapon adds its item bonus from its potency rune to the DC against attempts to Disarm or Steal it. On a critical hit, the weapon flashes bright pulses of color into the creature\'s eyes, Dazzling the creature for 1 round (this effect has the visual trait). Activate (2 actions, envision, Interact), once per day: the flickering weapon casts Blur to your specification.',
        descriptionIt: 'La runa fa scintillare l\'arma, la rende sfocata e indistinta e ogni tanto invisibile per un secondo o due. L\'arma aggiunge il bonus di oggetto della runa di potenziamento alla CD contro i tentativi di Disarmarla o Rubarla. Con un colpo critico l\'arma lancia vivide pulsazioni di colore negli occhi della creatura, che resta Abbagliata per 1 round (effetto visivo). Attivazione (2 azioni, visualizzazione, Interagire), una volta al giorno: l\'arma lancia Sfocatura come decidi tu.',
    },
    hauling: {
        id: 'hauling',
        name: 'Hauling',
        nameIt: 'Trasporto',
        level: 6,
        price: 225,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'Hauling weapons are adept at moving creatures around the battlefield after a successful attack.',
        descriptionIt: 'Attivazione R (comando), una volta all\'ora, quando colpisci con un Colpo: il bersaglio deve superare un TS su Riflessi CD 20 o viene spostato di 1,5 m (movimento forzato) nella direzione che scegli.',
    },
    haulingGreater: {
        id: 'haulingGreater',
        name: 'Greater Hauling',
        nameIt: 'Trasporto (Superiore)',
        level: 11,
        price: 1300,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'Hauling weapons are adept at moving creatures around the battlefield after a successful attack.',
        descriptionIt: 'Come la runa Trasporto, ma il TS su Riflessi ha CD 28 e il bersaglio viene spostato di 3 m.',
    },
    calledLastwall: {
        id: 'calledLastwall',
        name: 'Called (Lastwall)',
        nameIt: 'Richiamato (Lastwall)',
        level: 7,
        price: 350,
        rarity: 'common',
        traits: ['magical'],
        description: 'A called weapon can be teleported to its owner\'s hand.',
        descriptionIt: 'Imprimi la tua proprietà sull\'arma (1 minuto); poi puoi richiamarla con 2 azioni: se è entro 30 m, appare nella tua mano.',
    },
    conducting: {
        id: 'conducting',
        name: 'Conducting',
        nameIt: 'Conduzione',
        level: 7,
        price: 300,
        rarity: 'common',
        traits: ['magical'],
        description: 'A conducting weapon can channel energy through it. The weapon gains the resonant weapon trait, except that when you Conduct Energy, the weapon deals an additional 1d8 damage of the selected type instead of 1 additional damage per die; if the weapon already had the resonant weapon trait, it deals 1d8 damage plus 1 damage per die instead. On a critical hit, the weapon deals 1d8 persistent damage of the same type.',
        descriptionIt: 'L\'arma ottiene il tratto risonante, ma quando Conduci l\'Energia infligge 1d8 danni aggiuntivi del tipo scelto; con un colpo critico infligge 1d8 danni persistenti dello stesso tipo.',
    },
    deathdrinking: {
        id: 'deathdrinking',
        name: 'Deathdrinking',
        nameIt: 'Bevimorte',
        level: 7,
        price: 360,
        rarity: 'rare',
        traits: ['magical'],
        description: 'A weapon etched with a deathdrinking rune shimmers with dark purple energy. When held by a living creature, the weapon causes twinges of hunger to manifest. While holding a deathdrinking weapon , you gain a +1 item bonus to saving throws against void damage and death effects.',
        descriptionIt: 'Impugnandola ottieni +1 di oggetto ai tiri salvezza contro danni da vuoto ed effetti di morte. Con un colpo critico infligge 1d6 danni aggiuntivi da vitalità o vuoto, a seconda di quale danneggi la creatura.',
    },
    decaying: {
        id: 'decaying',
        name: 'Decaying',
        nameIt: 'Decadimento',
        level: 8,
        price: 500,
        rarity: 'common',
        traits: ['magical', 'void'],
        damage: {
            type: 'void',
            dice: '1d4',
        },
        criticalPersistent: { dice: '2d4', type: 'void' },
        description: 'Eerie waves of purplish energy dance across the surface of a weapon etched with this rune. When you hit with the weapon, add 1d4 void damage to the damage dealt.',
        descriptionIt: 'Quando colpisci, aggiungi 1d4 danni da vuoto; con un colpo critico il bersaglio subisce 2d4 danni persistenti da vuoto (anche lo scudo sollevato).',
    },
    decayingGreater: {
        id: 'decayingGreater',
        name: 'Greater Decaying',
        nameIt: 'Decadimento (Superiore)',
        level: 15,
        price: 6500,
        rarity: 'common',
        traits: ['magical', 'void'],
        damage: {
            type: 'void',
            dice: '1d4',
        },
        description: 'Eerie waves of purplish energy dance across the surface of a weapon etched with this rune. When you hit with the weapon, add 1d4 void damage to the damage dealt.',
        descriptionIt: 'Come la runa Decadimento, ma il danno persistente da vuoto su un colpo critico è 4d4.',
        criticalPersistent: { dice: '4d4', type: 'void' },
    },
    giantKilling: {
        id: 'giantKilling',
        name: 'Giant-Killing',
        nameIt: 'Uccidigiganti',
        level: 8,
        price: 450,
        rarity: 'rare',
        traits: ['magical'],
        damage: {
            type: 'mental',
            dice: '1d6',
        },
        description: 'This weapon features stylized etchings of giants. A giant-killing weapon deals an additional 1d6[mental] damage on a successful Strike against a giant. On a critical hit, the giant is also Enfeebled 1 until the end of your next turn.',
        descriptionIt: 'Con un Colpo andato a segno contro un gigante, l\'arma infligge 1d6 danni mentali aggiuntivi; con un colpo critico il gigante è Indebolito 1 fino alla fine del tuo turno successivo.',
    },
    giantKillingGreater: {
        id: 'giantKillingGreater',
        name: 'Greater Giant-Killing',
        nameIt: 'Uccidigiganti (Superiore)',
        level: 15,
        price: 6000,
        rarity: 'rare',
        traits: ['magical'],
        damage: {
            type: 'mental',
            dice: '2d6',
        },
        description: 'This weapon features stylized etchings of giants. A giant-killing weapon deals an additional 2d6[mental] damage on a successful Strike against a giant. Mental damage dealt by this weapon ignores the target\'s mental resistance. On a critical hit, instead of being Enfeebled 1, the giant must attempt a fortitude|dc:34 save with the following effects. Critical Success The giant is Enfeebled 1 until the end of your next turn. Success The giant is Enfeebled 2 until the end of your next turn and takes 1d10 mental damage. Failure The giant is Enfeebled 2 for the next minute and takes 2d10 mental damage. Critical Failure The giant is Enfeebled 4 for the next minute and takes 4d10 mental damage.',
        descriptionIt: 'Con un Colpo andato a segno contro un gigante infligge 2d6 danni mentali aggiuntivi; i danni mentali dell\'arma ignorano la resistenza mentale del bersaglio. Su un colpo critico, invece di diventare Indebolito 1, il gigante effettua un TS su Tempra CD 34. Successo critico: Indebolito 1 fino alla fine del tuo turno successivo. Successo: Indebolito 2 fino alla fine del tuo turno successivo e 1d10 danni mentali. Fallimento: Indebolito 2 per 1 minuto e 2d10 danni mentali. Fallimento critico: Indebolito 4 per 1 minuto e 4d10 danni mentali.',
    },
    ashen: {
        id: 'ashen',
        name: 'Ashen',
        nameIt: 'Cenerina',
        level: 9,
        price: 700,
        rarity: 'uncommon',
        traits: ['magical'],
        persistentDamage: { dice: '1d4', type: 'fire' },
        outcomeNotes: [{ outcomes: ['success', 'criticalSuccess'], text: 'The target succeeds at a DC 25 Will save or is Confused for 1 round', textIt: 'Il bersaglio supera un tiro salvezza su Volontà CD 25 o è Confuso per 1 round' }],
        description: 'In his attempts to recreate the initial feeling of the object he encountered ages ago, the Ash Engineer discovered a different effect, one that would confound his enemies. Ashen weapons are typically coated in a thin layer of ash that gradually returns over the span of a day, even after wiping away.',
        descriptionIt: 'Una creatura colpita è circondata da cenere ardente che infligge 1d4 danni persistenti da fuoco e ne offusca i sensi.',
    },
    ashenGreater: {
        id: 'ashenGreater',
        name: 'Greater Ashen',
        nameIt: 'Cenerina (Superiore)',
        level: 16,
        price: 9000,
        rarity: 'uncommon',
        traits: ['magical'],
        persistentDamage: { dice: '1d8', type: 'fire' },
        outcomeNotes: [{ outcomes: ['success', 'criticalSuccess'], text: 'The target succeeds at a DC 35 Will save or is Confused for 1 round (1 minute on a critical failure)', textIt: 'Il bersaglio supera un tiro salvezza su Volontà CD 35 o è Confuso per 1 round (per 1 minuto con un fallimento critico)' }],
        description: 'In his attempts to recreate the initial feeling of the object he encountered ages ago, the Ash Engineer discovered a different effect, one that would confound his enemies. Ashen weapons are typically coated in a thin layer of ash that gradually returns over the span of a day, even after wiping away.',
        descriptionIt: 'Come la runa Cenerina, ma la cenere ardente infligge 1d8 danni persistenti da fuoco.',
    },
    coating: {
        id: 'coating',
        name: 'Coating',
        nameIt: 'Rivestimento',
        level: 9,
        price: 700,
        rarity: 'common',
        traits: ['extradimensional', 'magical'],
        description: 'When etched, this rune creates an extradimensional space that links to the weapon that wields it. The space can hold up to 1 Bulk but can contain only poisons and magic oils that could be applied to the weapon. Stowing or retrieving an item in the space requires an Interact action, except when using the rune\'s activation. Activate: 1 action (concentrate). Requirements At least one magic oil or poison is stored inside the rune\'s extradimensional space. Effect For 1 minute, you can apply stored oils and poisons to the weapon without needing any hands free. Applying them takes the same number of actions as normal. An oil or poison applied this way pours directly from the extradimensional space onto the weapon, and when it\'s fully applied, its empty vial is ejected.',
        descriptionIt: 'La runa crea uno spazio extradimensionale collegato all\'arma (fino a 1 Volume) che può contenere solo veleni e oli magici applicabili all\'arma. Riporre o recuperare un oggetto nello spazio richiede un\'azione Interagire, tranne quando usi l\'attivazione della runa. Attivazione: 1 azione (concentrazione). Requisiti: nello spazio è custodito almeno un olio magico o un veleno. Per 1 minuto puoi applicare all\'arma gli oli e i veleni custoditi senza avere mani libere; applicarli richiede il normale numero di azioni. Un olio o un veleno applicato in questo modo si versa direttamente dallo spazio extradimensionale sull\'arma e, quando è applicato del tutto, la fiala vuota viene espulsa.',
    },
    nightmare: {
        id: 'nightmare',
        name: 'Nightmare',
        nameIt: 'Incubo',
        level: 9,
        price: 250,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'A nightmare rune creates minor phantasmal alterations to a weapon\'s appearance so that those who look upon it see subtle reminders of their deepest fears.',
        descriptionIt: 'Piccole alterazioni fantasmatiche mostrano a chi la guarda le sue paure più profonde; colpendo, l\'arma infligge danni mentali aggiuntivi (vedi la descrizione completa).',
    },
    hopeful: {
        id: 'hopeful',
        name: 'Hopeful',
        nameIt: 'Speranzosa',
        level: 11,
        price: 1200,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'A weapon with a hopeful rune exudes positivity. On a critical hit with this weapon, you inspire your comrades, pushing them to fight harder and stand for your shared convictions. Allies within 30 feet that share at least one alignment component with you gain a +1 status bonus to attack rolls until the end of your next turn.',
        descriptionIt: 'Con un colpo critico gli alleati entro 9 m che condividono almeno una componente di allineamento con te ottengono +1 di status agli attacchi fino alla fine del tuo turno successivo.',
    },
    brilliant: {
        id: 'brilliant',
        name: 'Brilliant',
        nameIt: 'Fulgida',
        level: 12,
        price: 2000,
        rarity: 'common',
        traits: ['magical'],
        damage: {
            type: 'fire',
            dice: '1d4',
        },
        description: 'This rune causes a weapon to transform into pure, brilliant energy. The weapon deals an additional 1d4 fire damage on a successful Strike, as well as 1d4 spirit damage to fiends and 1d4 vitality damage to undead. On a critical hit, the target must succeed at a fortitude|dc:29 or be Blinded for 1 round.',
        descriptionIt: 'L\'arma infligge 1d4 danni da fuoco aggiuntivi con un Colpo andato a segno, più 1d4 spirituali ai nefandi e 1d4 danni da vitalità ai non morti. Con un colpo critico il bersaglio deve superare un TS su Tempra CD 29 o è Accecato per 1 round.',
    },
    brilliantGreater: {
        id: 'brilliantGreater',
        name: 'Greater Brilliant',
        nameIt: 'Fulgida (Superiore)',
        level: 18,
        price: 24000,
        rarity: 'common',
        traits: ['magical'],
        damage: {
            type: 'fire',
            dice: '1d4',
        },
        description: 'This rune causes a weapon to transform into pure, brilliant energy. The weapon deals an additional 1d4 fire damage on a successful Strike, as well as 1d4 spirit damage to fiends and 1d4 vitality damage to undead. On a critical hit, the target must succeed at a fortitude|dc:41 or be Blinded for 1 round.',
        descriptionIt: 'L\'arma infligge 1d4 danni da fuoco aggiuntivi con un Colpo andato a segno, più 1d4 spirituali ai nefandi e 1d4 danni da vitalità ai non morti. Con un colpo critico il bersaglio deve superare un TS su Tempra CD 41 o è Accecato per 1 round.',
    },
    ancestralEchoing: {
        id: 'ancestralEchoing',
        name: 'Ancestral Echoing',
        nameIt: 'Eco Ancestrale',
        level: 15,
        price: 9500,
        rarity: 'rare',
        traits: ['dwarf', 'magical', 'saggorak'],
        description: 'The wisdom of this weapon\'s past owners flows into your mind, amplifying your own abilities with the weapon. Your proficiency rank with this weapon is one step higher than normal, to a maximum of the highest proficiency rank you have in any weapon.',
        descriptionIt: 'Il tuo grado di competenza con l\'arma è di un passo superiore, fino al massimo grado di competenza che hai in qualsiasi arma.',
    },
    quickstrike: {
        id: 'quickstrike',
        name: 'Quickstrike',
        nameIt: 'Colpo Fulmineo',
        level: 16,
        price: 10000,
        rarity: 'rare',
        traits: ['magical'],
        description: 'Attacks with a quickstrike weapon are supernaturally swift. While wielding a quickstrike weapon, you gain the quickened condition, but you can use the additional action granted only to make a Strike with the etched weapon.',
        descriptionIt: 'Impugnandola ottieni la condizione Accelerato, ma l\'azione extra può essere usata solo per un Colpo con l\'arma incisa.',
    },
    impossible: {
        id: 'impossible',
        name: 'Impossible',
        nameIt: 'Impossibile',
        level: 20,
        price: 70000,
        rarity: 'common',
        traits: ['magical'],
        description: 'This rune makes a weapon capable of impossible offense and defense. The etched weapon is immune to Dispel Magic and similar effects that could counteract its magic. If it\'s a ranged weapon or thrown weapon, its range increment is doubled.',
        descriptionIt: 'L\'arma è immune a Dissolvi Magie ed effetti simili; la gittata di un\'arma a distanza o da lancio è raddoppiata. Attivazione 2 (teletrasporto), una volta all\'ora, per un Colpo da una posizione perfetta.',
    },
    anchoringGreater: {
        id: 'anchoringGreater',
        name: 'Greater Anchoring',
        nameIt: 'Ancoraggio (Superiore)',
        level: 18,
        price: 22000,
        rarity: 'uncommon',
        traits: ['magical'],
        description: 'This rune prevents enemies from escaping your grasp by Fleeing to other planes.',
        descriptionIt: 'Con un colpo critico l\'arma lancia Ancora Planare di 8° grado sul bersaglio (CD 38).',
    },
    // Property rune catalog completed from the bundled pf2e equipment descriptions.
    animated: {
        "id": "animated",
        "name": "Animated",
        "nameIt": "Animata",
        "level": 13,
        "price": 2700,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "An animated weapon flies autonomously and strikes your foes. Activate—Set Free 2 (concentrate, manipulate) Effect You Release the weapon and it flutters through the air, fighting on its own against the last enemy you attacked, or the nearest enemy to it if your target has been defeated. At the end of your turn each round, the weapon can Fly up to its fly Speed of 40 feet, and then can either Fly again or Strike one creature within its reach. The weapon has a space of 5 feet, but it doesn't block or impede enemies attempting to move though that space, nor does it benefit from or provide flanking. The weapon can't move through an enemy's space. The weapon can't use reactions, and its Fly actions don't trigger reactions. While it's activated, an animated weapon makes Strikes with an attack modifier of 1d20+24 plus its item bonus to attack rolls. It uses the weapon's normal damage but has a +0 Strength modifier. The weapon's abilities that automatically trigger on a hit or critical hit still function, but the weapon can't be activated or benefit from any of your abilities while animated. Each round, when the weapon finishes using its actions, attempt a DC 6 flat. On a failure, the activation ends. The weapon falls to the ground and can't be Set Free again for 10 minutes.",
        "descriptionIt": "L'arma animata vola autonomamente e colpisce i nemici. Attivazione—Libera: 2 azioni (concentrazione, maneggiare). Lasci l'arma, che combatte da sola contro l'ultimo nemico che hai attaccato o quello più vicino se il bersaglio è stato sconfitto. Alla fine di ogni tuo turno può Volare fino alla sua Velocità di volo di 12 metri, poi Volare ancora o Colpire una creatura entro portata. Occupa uno spazio di 1,5 metri senza ostacolare i nemici e non beneficia né fornisce fiancheggiamento; non può attraversare lo spazio di un nemico, usare reazioni e le sue azioni Volare non innescano reazioni. Colpisce con modificatore +24 più il bonus di oggetto ai tiri per colpire, infliggendo i normali danni dell'arma con modificatore di Forza +0. Funzionano le capacità automatiche su colpo o critico, ma l'arma non può essere attivata né beneficiare delle tue capacità. Ogni round, dopo le sue azioni, effettua una prova semplice CD 6: con un fallimento l'attivazione termina, l'arma cade e non può essere liberata per 10 minuti."
    },
    bloodthirsty: {
        "id": "bloodthirsty",
        "name": "Bloodthirsty",
        "nameIt": "Assetato di Sangue",
        "level": 16,
        "price": 8500,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "The magic in this rune sings in time with your attacks and coaxes you into finishing your opponent. When you critically hit a target that's taking persistent bleed damage, your target becomes Drained 1. Activate r envision Trigger You reduce a creature to 0 Hit Points with the weapon Effect You gain a number of temporary Hit Points equal to twice the creature's level. These Hit Points remain for 1 minute.",
        "descriptionIt": "La magia della runa ti spinge a finire l'avversario. Con un colpo critico contro un bersaglio che subisce danni persistenti da sanguinamento, il bersaglio diventa Risucchiato 1. Attivazione: reazione, immaginare. Innesco: riduci una creatura a 0 PF con l'arma. Ottieni PF temporanei pari al doppio del livello della creatura per 1 minuto."
    },
    crushing: {
        "id": "crushing",
        "name": "Crushing",
        "nameIt": "Schiacciante",
        "level": 3,
        "price": 50,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "Weapons with this rune empower your strength, and attacks with these weapons leave your foe staggered. When you critically hit a target with this weapon, your target becomes Clumsy 1 and Enfeebled 1 until the end of your next turn. Effect: Crushing",
        "descriptionIt": "L'arma potenzia la tua forza e i suoi attacchi fanno vacillare il nemico. Con un colpo critico il bersaglio diventa Maldestro 1 e Indebolito 1 fino alla fine del tuo turno successivo."
    },
    crushingGreater: {
        "id": "crushingGreater",
        "name": "Greater Crushing",
        "nameIt": "Schiacciante (Superiore)",
        "level": 9,
        "price": 650,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "Weapons with this rune empower your strength, and attacks with these weapons leave your foe staggered. When you critically hit a target with this weapon, your target becomes Clumsy 2 and Enfeebled 2 until the end of your next turn. Effect: Crushing (Greater)",
        "descriptionIt": "L'arma potenzia la tua forza e i suoi attacchi fanno vacillare il nemico. Con un colpo critico il bersaglio diventa Maldestro 2 e Indebolito 2 fino alla fine del tuo turno successivo."
    },
    cunning: {
        "id": "cunning",
        "name": "Cunning",
        "nameIt": "Scaltrezza",
        "level": 5,
        "price": 140,
        "rarity": "uncommon",
        "traits": [],
        "description": "The weapon performs divination magic on the blood of your foes, granting you insight into their abilities and weaknesses. Activate F envision Frequency once per minute Requirements On your previous action this turn, you used this weapon to hit and damage a creature that has blood or other vital fluids Effect You learn the secrets the weapon gleaned from the creature's blood. Attempt to Recall Knowledge about the target of the required attack, gaining an item bonus to the Recall Knowledge skill check equal to the weapon's item bonus to attack rolls from its potency rune. If the required attack was a critical hit, you also gain a +2 circumstance bonus to this check.",
        "descriptionIt": "L'arma usa la divinazione sul sangue dei nemici per rivelarne capacità e debolezze. Attivazione: azione gratuita, immaginare; frequenza una volta al minuto. Requisiti: con l'azione precedente in questo turno hai colpito e danneggiato con l'arma una creatura dotata di sangue o altri fluidi vitali. Ricordi Conoscenze sul bersaglio, con bonus di oggetto alla prova pari al bonus di oggetto ai tiri per colpire della runa di potenziamento dell'arma. Se l'attacco richiesto era critico, ottieni anche un bonus di circostanza +2 alla prova."
    },
    deflecting: {
        "id": "deflecting",
        "name": "Deflecting",
        "nameIt": "Deviante",
        "level": 6,
        "price": 230,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "When using a weapon etched with this rune to parry, you have the potential to reduce the damage you take. Activate—Deflecting Parry r Frequency once per day Trigger You're critically hit with a Strike that deals physical damage Requirements You're benefiting from the bonus to AC from the weapon's parry trait Effect You gain resistance 5 to physical damage against the triggering Strike.",
        "descriptionIt": "Usando l'arma per parare puoi ridurre i danni subiti. Attivazione—Parata Deviante: reazione, una volta al giorno. Innesco: subisci un colpo critico da un Colpo che infligge danni fisici. Requisiti: benefici del bonus alla CA del tratto parata dell'arma. Ottieni resistenza 5 ai danni fisici contro il Colpo innescante."
    },
    extending: {
        "id": "extending",
        "name": "Extending",
        "nameIt": "Estendente",
        "level": 9,
        "price": 700,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "An extending rune allows you to extend your weapon to impossible lengths. Activate—Extend 2 (manipulate) Effect You extend your weapon, giving you an impossible reach. You Strike with the weapon, and you have reach 60 feet for the Strike.",
        "descriptionIt": "La runa permette di estendere l'arma a lunghezze impossibili. Attivazione—Estendi: 2 azioni (maneggiare). Effettui un Colpo con l'arma con portata di 18 metri per quel Colpo."
    },
    extendingGreater: {
        "id": "extendingGreater",
        "name": "Greater Extending",
        "nameIt": "Estendente (Superiore)",
        "level": 13,
        "price": 3000,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "An extending rune allows you to extend your weapon to impossible lengths. Activate—Extend 2 (manipulate) Effect You extend your weapon, giving you an impossible reach. You Strike with the weapon, and you have reach 120 feet for the Strike.",
        "descriptionIt": "La runa permette di estendere l'arma a lunghezze impossibili. Attivazione—Estendi: 2 azioni (maneggiare). Effettui un Colpo con l'arma con portata di 36 metri per quel Colpo."
    },
    fanged: {
        "id": "fanged",
        "name": "Fanged",
        "nameIt": "Zannato",
        "level": 2,
        "price": 30,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "When etched with this rune, a weapon's hilt or haft becomes engraved with grooves that match the imprints of a wolf's teeth. By putting a fanged weapon in your mouth, you can transform into an animal. Activate 1 Interact (magical, polymorph, transmutation) Effect You transform into a Small or Medium animal that wields the fanged weapon in its jaws; the animal matches the animal you are most closely associated with (a lizardfolk would turn into a lizard, a kitsune into a fox, a deer instinct barbarian into a deer, etc.) or a wolf if no specific animal is applicable. While in this form, you can attack with the fanged weapon even though you don't have any hands. However, you can attack only with the fanged weapon and you don't have hands or the ability to hold items. For effects dependent on how many hands you are using to hold the item, such as the two-hand trait, you are holding the weapon in two hands. You can Dismiss this effect, and it ends automatically if you drop the fanged weapon (whether or not of your own volition).",
        "descriptionIt": "La runa incide sull'impugnatura i segni dei denti di un lupo. Mettendo l'arma in bocca puoi trasformarti in animale. Attivazione: 1 azione, Interagire (magico, metamorfosi, trasmutazione). Diventi un animale Piccolo o Medio che impugna l'arma nelle fauci, corrispondente all'animale a cui sei più legato o un lupo in assenza di un'associazione. Puoi attaccare solo con quest'arma, non hai mani né puoi tenere oggetti. Per gli effetti che dipendono dalle mani, compreso il tratto due mani, impugni l'arma a due mani. Puoi Interrompere l'effetto, che termina automaticamente se lasci cadere l'arma, volontariamente o meno."
    },
    fangedGreater: {
        "id": "fangedGreater",
        "name": "Greater Fanged",
        "nameIt": "Zannato (Superiore)",
        "level": 8,
        "price": 425,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "When etched with this rune, a weapon's hilt or haft becomes engraved with grooves that match the imprints of a wolf's teeth. By putting a fanged weapon in your mouth, you can transform into an animal. Activate 1 Interact (magical, polymorph, transmutation) Effect You transform into a Small or Medium animal that wields the fanged weapon in its jaws; the animal matches the animal you are most closely associated with (a lizardfolk would turn into a lizard, a kitsune into a fox, a deer instinct barbarian into a deer, etc.) or a wolf if no specific animal is applicable. While in this form, you can attack with the fanged weapon even though you don't have any hands. However, you can attack only with the fanged weapon and you don't have hands or the ability to hold items. For effects dependent on how many hands you are using to hold the item, such as the two-hand trait, you are holding the weapon in two hands. You can Dismiss this effect, and it ends automatically if you drop the fanged weapon (whether or not of your own volition). In animal form, you gain low-light vision and a +5-foot item bonus to your Speed. Effect: Fanged Rune Animal Form",
        "descriptionIt": "La runa incide sull'impugnatura i segni dei denti di un lupo. Mettendo l'arma in bocca puoi trasformarti in animale. Attivazione: 1 azione, Interagire (magico, metamorfosi, trasmutazione). Diventi un animale Piccolo o Medio che impugna l'arma nelle fauci, corrispondente all'animale a cui sei più legato o un lupo in assenza di un'associazione. Puoi attaccare solo con quest'arma, non hai mani né puoi tenere oggetti. Per gli effetti che dipendono dalle mani, compreso il tratto due mani, impugni l'arma a due mani. Puoi Interrompere l'effetto, che termina automaticamente se lasci cadere l'arma, volontariamente o meno. In forma animale ottieni visione crepuscolare e bonus di oggetto +1,5 metri alla Velocità."
    },
    fangedMajor: {
        "id": "fangedMajor",
        "name": "Major Fanged",
        "nameIt": "Zannato (Maggiore)",
        "level": 15,
        "price": 6000,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "When etched with this rune, a weapon's hilt or haft becomes engraved with grooves that match the imprints of a wolf's teeth. By putting a fanged weapon in your mouth, you can transform into an animal. Activate 1 Interact (magical, polymorph, transmutation) Effect You transform into a Small or Medium animal that wields the fanged weapon in its jaws; the animal matches the animal you are most closely associated with (a lizardfolk would turn into a lizard, a kitsune into a fox, a deer instinct barbarian into a deer, etc.) or a wolf if no specific animal is applicable. While in this form, you can attack with the fanged weapon even though you don't have any hands. However, you can attack only with the fanged weapon and you don't have hands or the ability to hold items. For effects dependent on how many hands you are using to hold the item, such as the two-hand trait, you are holding the weapon in two hands. You can Dismiss this effect, and it ends automatically if you drop the fanged weapon (whether or not of your own volition). In animal form, you gain low-light vision, imprecise scent to a range of 30 feet, and a +10-foot item bonus to your Speed. Effect: Fanged Rune Animal Form",
        "descriptionIt": "La runa incide sull'impugnatura i segni dei denti di un lupo. Mettendo l'arma in bocca puoi trasformarti in animale. Attivazione: 1 azione, Interagire (magico, metamorfosi, trasmutazione). Diventi un animale Piccolo o Medio che impugna l'arma nelle fauci, corrispondente all'animale a cui sei più legato o un lupo in assenza di un'associazione. Puoi attaccare solo con quest'arma, non hai mani né puoi tenere oggetti. Per gli effetti che dipendono dalle mani, compreso il tratto due mani, impugni l'arma a due mani. Puoi Interrompere l'effetto, che termina automaticamente se lasci cadere l'arma, volontariamente o meno. In forma animale ottieni visione crepuscolare, fiuto impreciso entro 9 metri e bonus di oggetto +3 metri alla Velocità."
    },
    flurrying: {
        "id": "flurrying",
        "name": "Flurrying",
        "nameIt": "Vorticoso",
        "level": 7,
        "price": 360,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "When you make a Flurry of Blows using the etched weapon and your first Strike reduces a creature to 0 Hit Points, you can make your second Strike with an echo of the weapon, increasing the reach to 30 feet. Activate 2 (concentrate, force) Frequency once per day Effect The weapon casts a Spiritual Armament spell. The ghostly weapon looks like the etched weapon. Use your normal attack bonus and damage for the weapon instead of the damage listed in the spell, but use your Wisdom modifier instead of Strength when determining damage. You can choose to make a Flurry of Blows instead of a Strike when the spiritual armament attacks; this still counts as your flourish for the turn. You can Sustain this activation in the same manner as the spell.",
        "descriptionIt": "Quando usi Raffica di Colpi con l'arma e il primo Colpo riduce una creatura a 0 PF, puoi effettuare il secondo con un'eco dell'arma, con portata di 9 metri. Attivazione: 2 azioni (concentrazione, forza), una volta al giorno. L'arma lancia Armamento Spirituale. L'arma spettrale ha il suo aspetto e usa i tuoi normali bonus di attacco e danni con quell'arma invece dei danni dell'incantesimo, ma usa Saggezza invece di Forza per i danni. Quando attacca puoi scegliere Raffica di Colpi invece di un Colpo; conta comunque come la tua azione con tratto esibizione del turno. Puoi Mantenere l'attivazione come l'incantesimo."
    },
    hooked: {
        "id": "hooked",
        "name": "Hooked",
        "nameIt": "Uncinata",
        "level": 5,
        "price": 140,
        "rarity": "rare",
        "traits": [
            "magical"
        ],
        "description": "A hooked weapon extends hooks when it's used to attack. A hooked weapon gains the trip trait. If a hooked weapon normally has the trip trait, you can attempt to Trip a foe as a reaction when you critically hit it with the hooked weapon.",
        "descriptionIt": "L'arma estende uncini quando attacca e ottiene il tratto sbilanciare. Se lo possiede già, puoi tentare di Sbilanciare un nemico come reazione quando lo colpisci criticamente con l'arma."
    },
    rooting: {
        "id": "rooting",
        "name": "Rooting",
        "nameIt": "Radicamento",
        "level": 7,
        "price": 360,
        "rarity": "common",
        "traits": [
            "magical",
            "plant",
            "wood"
        ],
        "description": "Small roots grow along the surface of the weapon, clinging tightly to its contours. On a critical hit with the weapon, roots grow from the target. It's Immobilized for 1 round (Escape DC 23) and Clumsy 1 for as long as the immobilization lasts.",
        "descriptionIt": "Piccole radici crescono lungo la superficie dell'arma. Con un colpo critico, dal bersaglio crescono radici: è Immobilizzato per 1 round (Sfuggire CD 23) e Maldestro 1 finché dura l'immobilizzazione."
    },
    rootingGreater: {
        "id": "rootingGreater",
        "name": "Greater Rooting",
        "nameIt": "Radicamento (Superiore)",
        "level": 11,
        "price": 1400,
        "rarity": "common",
        "traits": [
            "magical",
            "plant",
            "wood"
        ],
        "description": "Small roots grow along the surface of the weapon, clinging tightly to its contours. On a critical hit with the weapon, roots grow from the target. It's Immobilized for 1 round (Escape DC 28) and Clumsy 1 for as long as the immobilization lasts.",
        "descriptionIt": "Piccole radici crescono lungo la superficie dell'arma. Con un colpo critico, dal bersaglio crescono radici: è Immobilizzato per 1 round (Sfuggire CD 28) e Maldestro 1 finché dura l'immobilizzazione."
    },
    rootingMajor: {
        "id": "rootingMajor",
        "name": "Major Rooting",
        "nameIt": "Radicamento (Maggiore)",
        "level": 15,
        "price": 6500,
        "rarity": "common",
        "traits": [
            "magical",
            "plant",
            "wood"
        ],
        "description": "Small roots grow along the surface of the weapon, clinging tightly to its contours. On a critical hit with the weapon, roots grow from the target. It's Immobilized for 1 round (Escape DC 34) and Clumsy 1 for as long as the immobilization lasts.",
        "descriptionIt": "Piccole radici crescono lungo la superficie dell'arma. Con un colpo critico, dal bersaglio crescono radici: è Immobilizzato per 1 round (Sfuggire CD 34) e Maldestro 1 finché dura l'immobilizzazione."
    },
    rootingTrue: {
        "id": "rootingTrue",
        "name": "True Rooting",
        "nameIt": "Radicamento (Supremo)",
        "level": 19,
        "price": 40000,
        "rarity": "common",
        "traits": [
            "magical",
            "plant",
            "wood"
        ],
        "description": "Small roots grow along the surface of the weapon, clinging tightly to its contours. On a critical hit with the weapon, roots grow from the target. It's Immobilized for 1 round (Escape DC 41) and Clumsy 1 for as long as the immobilization lasts.",
        "descriptionIt": "Piccole radici crescono lungo la superficie dell'arma. Con un colpo critico, dal bersaglio crescono radici: è Immobilizzato per 1 round (Sfuggire CD 41) e Maldestro 1 finché dura l'immobilizzazione."
    },
    shifting: {
        "id": "shifting",
        "name": "Shifting",
        "nameIt": "Mutamento",
        "level": 6,
        "price": 225,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "With a moment of manipulation, you can shift this weapon into a different weapon with a similar form. Activate—Shift Weapon A (manipulate) Effect The weapon takes the shape of another melee weapon that requires the same number of hands to wield. The weapon's runes and any precious material it's made of apply to the weapon's new shape. Any property runes that can't apply to the new form are suppressed until the item takes a shape to which they can apply. The weapons a shifting weapon can turn into are based on the base attributes of the weapon, so reference the weapon's Hands entry in the weapons table to see what it can turn into. For example, a bastard sword requires one hand, even though it gets a benefit in two hands from the two-hand trait. Therefore, a shifting bastard sword could turn into a longsword, but not a greatsword. Activating this rune doesn't change how many hands you're currently using to hold the weapon.",
        "descriptionIt": "Attivazione—Muta Arma: 1 azione (maneggiare). L'arma assume la forma di un'altra arma da mischia che richiede lo stesso numero di mani per essere impugnata. Rune e materiali preziosi si applicano alla nuova forma; le rune di proprietà incompatibili vengono soppresse finché non assume una forma adatta. Si usa la voce Mani dell'arma base: una spada bastarda richiede una mano nonostante il tratto due mani, quindi può diventare una spada d'arme ma non uno spadone. L'attivazione non cambia il numero di mani con cui stai impugnando l'arma."
    },
    shockwave: {
        "id": "shockwave",
        "name": "Shockwave",
        "nameIt": "Onda d'Urto",
        "level": 13,
        "price": 3000,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "Shockwave weapons magically increase their density and momentum when swung, creating a thudding impact on those nearby. Strikes with this weapon deal bludgeoning splash damage equal to the number of weapon damage dice. You're immune to this splash damage.",
        "descriptionIt": "Quando viene brandita, l'arma aumenta magicamente densità e slancio. I suoi Colpi infliggono danni contundenti da spargimento pari al numero di dadi di danno dell'arma. Sei immune a questi danni da spargimento."
    },
    spellReservoir: {
        "id": "spellReservoir",
        "name": "Spell Reservoir",
        "nameIt": "Riserva di Incantesimi",
        "level": 13,
        "price": 2700,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "A spell reservoir rune creates a pool of eldritch energy within the etched weapon. A spellcaster can spend 1 minute to cast a spell of 3rd rank or lower into the weapon. The spell must require 2 actions or fewer to cast and must be able to target a creature other than the caster. The spell has no immediate effect—it is instead stored for later. When you wield a spell reservoir weapon, you immediately know the name and rank of the stored spell. A spell reservoir weapon found as treasure has a 50% chance of having a spell of the GM's choice stored in it. Activate—Channeled Release 2 (concentrate) Requirements A spell is stored in the weapon Effect Make a Strike with the weapon. You expend the stored spell as part of this Strike; this empties the spell from the weapon and allows a spell to be cast into it again. If the Strike hits, the spell targets the target of the attack. If the spell requires a spell attack roll, the result of your attack roll with the weapon determines the degree of success of the spell, and if the spell requires a saving throw, the DC is 30. Activate—Safe Release A (concentrate) Effect Harmlessly expend the stored spell. This frees the weapon to have a new spell cast into it.",
        "descriptionIt": "La runa crea una riserva di energia arcana nell'arma. Un incantatore può impiegare 1 minuto per lanciarvi un incantesimo di 3° grado o inferiore, che richieda al massimo 2 azioni e possa bersagliare una creatura diversa dall'incantatore. L'incantesimo viene immagazzinato senza effetto immediato. Impugnando l'arma conosci subito nome e grado dell'incantesimo; un'arma trovata come tesoro ha il 50% di probabilità di contenerne uno scelto dal GM. Attivazione—Rilascio Incanalato: 2 azioni (concentrazione); richiede un incantesimo immagazzinato. Effettui un Colpo e spendi l'incantesimo, liberando la riserva. Se il Colpo va a segno, l'incantesimo bersaglia il bersaglio dell'attacco. Per un attacco con incantesimo, il risultato del tiro dell'arma determina il grado di successo; se richiede un tiro salvezza, la CD è 30. Attivazione—Rilascio Sicuro: 1 azione (concentrazione). Spendi senza effetti l'incantesimo, liberando l'arma per un nuovo incantesimo."
    },
    swarming: {
        "id": "swarming",
        "name": "Swarming",
        "nameIt": "Sciamante",
        "level": 9,
        "price": 700,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "description": "Able to copy itself many times over when thrown until the air is filled with deadly blades, a swarming weapon turns a single weapon into a shower of devastation. Activate 2 (concentrate) Frequency once per hour Effect You fling your weapon and it multiplies as it flies through the air, filling a 30-foot cone. All creatures within the area take damage equal to double the weapon's number of damage dice, with a basic DC 27 reflex save.",
        "descriptionIt": "L'arma da lancio si moltiplica in volo in una pioggia di lame. Attivazione: 2 azioni (concentrazione), una volta all'ora. Lanci l'arma, che si moltiplica riempiendo un cono di 9 metri. Tutte le creature nell'area subiscono danni pari al doppio del numero di dadi di danno dell'arma, con TS base su Riflessi CD 27."
    },
    vitalizingGreater: {
        "id": "vitalizingGreater",
        "name": "Greater Vitalizing",
        "nameIt": "Vitalizzante (Superiore)",
        "level": 14,
        "price": 4300,
        "rarity": "common",
        "traits": [
            "magical"
        ],
        "persistentDamage": { "dice": "2d6", "type": "vitality" },
        "persistentRequirement": { "en": "the target is undead", "it": "il bersaglio è un non morto" },
        "outcomeNotes": [{ "outcomes": ["criticalSuccess"], "text": "If undead, it is Enfeebled 1 and Stupefied 1 as long as it has the persistent damage from this rune", "textIt": "Se è un non morto, è Indebolito 1 e Sbigottito 1 finché ha il danno persistente della runa" }],
        "description": "A greater vitalizing weapon pulses with vital energy, dealing an extra 2d6 persistent vitality damage to undead. On a critical hit, the undead creature is Enfeebled 1 and Stupefied 1 as long as it has the persistent damage from this rune.",
        "descriptionIt": "L'arma pulsa di energia vitale e infligge 2d6 danni persistenti da vitalità aggiuntivi ai non morti. Con un colpo critico il non morto è Indebolito 1 e Sbigottito 1 finché subisce i danni persistenti di questa runa."
    },
    bolkasBlessing: {
        "id": "bolkasBlessing",
        "name": "Bolka's Blessing",
        "nameIt": "Benedizione di Bolka",
        "level": 5,
        "price": 160,
        "rarity": "uncommon",
        "traits": [
            "divine",
            "magical"
        ],
        "description": "This filigree grants you a +1 item bonus to Diplomacy checks and to Perception checks to Sense Motive. Additionally, once per day, the filigree symbol can be activated for a healing effect. Activate—Gift of Life 1 (concentrate, healing, vitality) Frequency once per day Effect You regain 3d10 healing vitality Hit Points.",
        "descriptionIt": "La filigrana conferisce bonus di oggetto +1 alle prove di Diplomazia e alle prove di Percezione per Intuire. Attivazione—Dono della Vita: 1 azione (concentrazione, guarigione, vitalità), una volta al giorno. Recuperi 3d10 PF."
    },
    kolssOath: {
        "id": "kolssOath",
        "name": "Kols's Oath",
        "nameIt": "Giuramento di Kols",
        "level": 5,
        "price": 160,
        "rarity": "uncommon",
        "traits": [
            "divine",
            "magical"
        ],
        "description": "This filigree grants you, as the clan dagger's owner, a +1 item bonus to Society checks and to Diplomacy checks to Request. Additionally, once per day, the filigree symbol can be activated to compel an enemy to act. Activate—Vow Unbreakable 1 (auditory, concentrate, linguistic, mental) Frequency once per day Effect You command a creature within 30 feet to Stride away from you, drop Prone, or release one item it's holding. The creature can choose to perform that action as the first action on its next turn; if it doesn't, it takes 4d6 mental damage (basic DC 20 will save).",
        "descriptionIt": "La filigrana conferisce al proprietario del pugnale del clan bonus di oggetto +1 alle prove di Società e alle prove di Diplomazia per Richiedere. Attivazione—Voto Infrangibile: 1 azione (uditivo, concentrazione, linguistico, mentale), una volta al giorno. Ordini a una creatura entro 9 metri di Avanzare allontanandosi da te, cadere Prona o rilasciare un oggetto impugnato. Può farlo come prima azione del turno successivo; se non lo fa, subisce 4d6 danni mentali (TS base su Volontà CD 20)."
    },
    truddsStrength: {
        "id": "truddsStrength",
        "name": "Trudd's Strength",
        "nameIt": "Forza di Trudd",
        "level": 5,
        "price": 160,
        "rarity": "uncommon",
        "traits": [
            "divine",
            "magical"
        ],
        "description": "This filigree depiction of a warhammer in front of a kite-shaped shield grants you a +1 item bonus to Athletics checks and to Intimidation checks to Coerce. Additionally, once per day, the filigree symbol can be activated to protect your allies. Activate—Protect the Clan! 1 (concentrate) Frequency once per day Effect Protective energy releases in a 10-foot emanation, granting a +1 status bonus to Armor Class to all allies within the area. The bonus lasts for 1 minute. Effect: Trudd's Strength",
        "descriptionIt": "La filigrana raffigura un martello da guerra davanti a uno scudo e conferisce bonus di oggetto +1 alle prove di Atletica e alle prove di Intimidazione per Costringere. Attivazione—Proteggi il Clan!: 1 azione (concentrazione), una volta al giorno. Energia protettiva si diffonde in un'emanazione di 3 metri, conferendo a tutti gli alleati nell'area bonus di status +1 alla CA per 1 minuto."
    },
    bolkasBlessingGreater: {
        "id": "bolkasBlessingGreater",
        "name": "Greater Bolka's Blessing",
        "nameIt": "Benedizione di Bolka (Superiore)",
        "level": 11,
        "price": 1400,
        "rarity": "uncommon",
        "traits": [
            "divine",
            "magical"
        ],
        "description": "This filigree grants you a +2 item bonus to Diplomacy checks and to Perception checks to Sense Motive. Additionally, once per day, the filigree symbol can be activated for a healing effect. Activate—Gift of Life 1 (concentrate, healing, vitality) Frequency once per day Effect You regain 6d10 healing vitality Hit Points.",
        "descriptionIt": "La filigrana conferisce bonus di oggetto +2 alle prove di Diplomazia e alle prove di Percezione per Intuire. Attivazione—Dono della Vita: 1 azione (concentrazione, guarigione, vitalità), una volta al giorno. Recuperi 6d10 PF."
    },
    kolssOathGreater: {
        "id": "kolssOathGreater",
        "name": "Greater Kols's Oath",
        "nameIt": "Giuramento di Kols (Superiore)",
        "level": 11,
        "price": 1400,
        "rarity": "uncommon",
        "traits": [
            "divine",
            "magical"
        ],
        "description": "This filigree grants you, as the clan dagger's owner, a +2 item bonus to Society checks and to Diplomacy checks to Request. Additionally, once per day, the filigree symbol can be activated to compel an enemy to act. Activate—Vow Unbreakable 1 (auditory, concentrate, linguistic, mental) Frequency once per day Effect You command a creature within 30 feet to Stride away from you, drop Prone, or release one item it's holding. The creature can choose to perform that action as the first action on its next turn; if it doesn't, it takes 8d6 mental damage (basic DC 28 will save).",
        "descriptionIt": "La filigrana conferisce al proprietario del pugnale del clan bonus di oggetto +2 alle prove di Società e alle prove di Diplomazia per Richiedere. Attivazione—Voto Infrangibile: 1 azione (uditivo, concentrazione, linguistico, mentale), una volta al giorno. Ordini a una creatura entro 9 metri di Avanzare allontanandosi da te, cadere Prona o rilasciare un oggetto impugnato. Può farlo come prima azione del turno successivo; se non lo fa, subisce 8d6 danni mentali (TS base su Volontà CD 28)."
    },
    truddsStrengthGreater: {
        "id": "truddsStrengthGreater",
        "name": "Greater Trudd's Strength",
        "nameIt": "Forza di Trudd (Superiore)",
        "level": 11,
        "price": 1400,
        "rarity": "uncommon",
        "traits": [
            "divine",
            "magical"
        ],
        "description": "This filigree depiction of a warhammer in front of a kite-shaped shield grants you a +2 item bonus to Athletics checks and to Intimidation checks to Coerce. Additionally, once per day, the filigree symbol can be activated to protect your allies. Activate—Protect the Clan! 1 (concentrate) Frequency once per day Effect Protective energy releases in a 10-foot emanation, granting a +2 status bonus to Armor Class to all allies within the area. The bonus lasts for 1 minute. Effect: Trudd's Strength",
        "descriptionIt": "La filigrana raffigura un martello da guerra davanti a uno scudo e conferisce bonus di oggetto +2 alle prove di Atletica e alle prove di Intimidazione per Costringere. Attivazione—Proteggi il Clan!: 1 azione (concentrazione), una volta al giorno. Energia protettiva si diffonde in un'emanazione di 3 metri, conferendo a tutti gli alleati nell'area bonus di status +2 alla CA per 1 minuto."
    },
    bloodbane: {
        "id": "bloodbane",
        "name": "Bloodbane",
        "nameIt": "Flagellosangue",
        "level": 8,
        "price": 475,
        "rarity": "uncommon",
        "traits": [
            "dwarf",
            "magical"
        ],
        "description": "A bloodbane clan dagger is especially vicious against the ancestral enemies of the clan. When you damage an appropriate type of creature with the weapon, that creature takes 1 bleed damage. The type of creature depends on the clan that made the dagger, but is typically drow, duergar, giant, or orc. In addition, whenever you inflict persistent bleed damage with a bloodbane weapon (whether from its innate ability or in some other way), the weapon leaves ragged wounds. The bleeding creature must succeed at a DC 25 fortitude save or become sickened 1. The creature is then temporarily immune for 1 hour.",
        "descriptionIt": "Il pugnale del clan è particolarmente feroce contro i nemici ancestrali del clan. Quando danneggi una creatura del tipo appropriato, essa subisce 1 danno da sanguinamento. Il tipo dipende dal clan, ma solitamente è drow, duergar, gigante o orco. Ogni volta che infliggi danni persistenti da sanguinamento con l'arma, tramite la sua capacità o in altro modo, la creatura deve superare un TS su Tempra CD 25 o diventare Nauseata 1; poi è temporaneamente immune per 1 ora."
    },
    bloodbaneGreater: {
        "id": "bloodbaneGreater",
        "name": "Greater Bloodbane",
        "nameIt": "Flagellosangue (Superiore)",
        "level": 13,
        "price": 2800,
        "rarity": "uncommon",
        "traits": [
            "dwarf",
            "magical"
        ],
        "description": "A bloodbane clan dagger is especially vicious against the ancestral enemies of the clan. When you damage an appropriate type of creature with the weapon, that creature takes 1d4 bleed. The type of creature depends on the clan that made the dagger, but is typically drow, duergar, giant, or orc. In addition, whenever you inflict persistent bleed damage with a bloodbane weapon (whether from its innate ability or in some other way), the weapon leaves ragged wounds. The bleeding creature must succeed at a DC 30 fortitude save or become sickened 1. The creature is then temporarily immune for 1 hour.",
        "descriptionIt": "Il pugnale del clan è particolarmente feroce contro i nemici ancestrali del clan. Quando danneggi una creatura del tipo appropriato, essa subisce 1d4 danni da sanguinamento. Il tipo dipende dal clan, ma solitamente è drow, duergar, gigante o orco. Ogni volta che infliggi danni persistenti da sanguinamento con l'arma, tramite la sua capacità o in altro modo, la creatura deve superare un TS su Tempra CD 30 o diventare Nauseata 1; poi è temporaneamente immune per 1 ora."
    },
    kinWarding: {
        "id": "kinWarding",
        "name": "Kin-Warding",
        "nameIt": "Protezione dei Consanguinei",
        "level": 3,
        "price": 52,
        "rarity": "uncommon",
        "traits": [
            "dwarf",
            "magical"
        ],
        "description": "A kin-warding clan dagger can deflect attacks aimed at your allies. When you use the weapon's parry trait, you can point the clan dagger at an adjacent ally instead of defending yourself, creating a shield of runes around them. The runic barrier grants your ally the weapon's circumstance bonus to AC, but you do not gain the bonus yourself.",
        "descriptionIt": "Quando usi il tratto parata del pugnale del clan puoi puntarlo verso un alleato adiacente invece di difenderti. La barriera di rune conferisce all'alleato il bonus di circostanza dell'arma alla CA, ma tu non ottieni il bonus."
    },
    serrating: {
        "id": "serrating",
        "name": "Serrating",
        "nameIt": "Seghettatura",
        "level": 10,
        "price": 1000,
        "rarity": "uncommon",
        "traits": [
            "magical"
        ],
        "description": "A serrating weapon's bladed edge separates into jagged, swirling shards that spin along the blade. When dealing slashing damage, the weapon deals an additional 1d4 damage. Activate A Interact Effect You brandish the weapon and focus its power, causing the serrated shards to buzz as they spin at a dizzying speed. On your next hit with the weapon this turn that deals slashing damage, the serrating rune adds an additional 1d12 damage instead of the additional 1d4 damage, and then the shards return to their usual speed.",
        "descriptionIt": "Il filo dell'arma si separa in frammenti seghettati rotanti. Quando infligge danni taglienti, l'arma infligge 1d4 danni aggiuntivi. Attivazione: 1 azione, Interagire. Brandisci l'arma concentrandone il potere: al prossimo colpo a segno in questo turno che infligge danni taglienti la runa aggiunge 1d12 danni invece di 1d4, poi i frammenti tornano a girare al ritmo consueto."
    },
};


// Non-enumerable aliases preserve saved character IDs without duplicating the selection catalog.
Object.defineProperties(PROPERTY_RUNES, {
    dancing: { get: () => PROPERTY_RUNES.animated },
    spellStoring: { get: () => PROPERTY_RUNES.spellReservoir },
    disrupting: { get: () => PROPERTY_RUNES.vitalizing },
    disruptingGreater: { get: () => PROPERTY_RUNES.vitalizingGreater },
    greaterDisrupting: { get: () => PROPERTY_RUNES.vitalizingGreater },
    speed: { get: () => PROPERTY_RUNES.quickstrike },
});

// Helper function to get max property runes based on potency
export function getMaxPropertyRunes(potencyRune: number): number {
    return Math.min(potencyRune, 4);
}

// Helper function to get property rune price
export function getPropertyRunePrice(runeId: string): number {
    return PROPERTY_RUNES[runeId]?.price || 0;
}

// Helper function to check if property rune is valid for potency level
export function isValidPropertyRune(runeId: string, potencyRune: number): boolean {
    const rune = PROPERTY_RUNES[runeId];
    if (!rune) return false;

    // Property runes must be <= (potency rune level + 3)
    return rune.level <= (potencyRune + 3);
}

// Get list of available property runes for a given potency level
export function getAvailablePropertyRunes(potencyRune: number): PropertyRuneData[] {
    const maxLevel = potencyRune + 3;
    return Object.values(PROPERTY_RUNES).filter(rune => rune.level <= maxLevel);
}
