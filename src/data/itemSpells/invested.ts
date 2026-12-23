import type { CastItemDef, CastSpellDef, ItemSpellCategory } from './define';

/**
 * Invested items (not artifacts, talismans or consumables). Those «you can cast X as an innate spell» of an older audit are in spellGrantingItemsFixed.ts.
 * Every item here works only while invested. Item ids and spell ids are Foundry _ids (the comment gives the name).
 * Aeon stones: a «resonant power» works only while the stone sits in an invested wayfinder: those spells are `resonant`, and their row is there
 * only with the stone slotted (utils/wayfinderSlots.ts, fix-investiti-2); the stone's other activations work without a wayfinder.
 * Periods shorter than a day (an hour, 30 or 10 minutes, a minute, a round) are spent and given back by hand; «once only» is never given back by the rest.
 */

// Spell ids (Foundry _id, comment = name)
const S = {
    airBubble: 'W69zswpj0Trdy5rj', // Air Bubble
    alarm: '4WAib3GichxLjp5p', // Alarm
    breatheFire: 'y6rAdMK6EFlV6U0t', // Breathe Fire
    calm: 'b515AZlB0sridKSq', // Calm
    cleanseCuisine: 'qXTB7Ec9yYh5JPPV', // Cleanse Cuisine
    command: 'aIHY2DArKFweIrpf', // Command
    creation: 'TUj8eugNqAvB1vVR', // Creation
    darkness: '4GE2ZdODgIQtg51c', // Darkness
    detectMagic: 'gpzpAAAJ1Lza2JVl', // Detect Magic
    dispelMagic: '9HpwDN4MYQJnW0LG', // Dispel Magic
    dominate: 'OsOhx3TGIZ7AhD0P', // Dominate
    duplicateFoe: '73rToy0v5Ra9NvL6', // Duplicate Foe
    enfeeble: 'J7Y7tl0bbdz7TcCc', // Enfeeble
    enthrall: 'IihxWhRfpsBgQ5jS', // Enthrall
    environmentalEndurance: '5esP2GVzvxWsMgaX', // Environmental Endurance
    falseVitality: '8ViwItUgwT4lOvvb', // False Vitality
    fear: '4koZzrnMXhhosn0D', // Fear
    figment: '0zU8CPejjQFnhZFI', // Figment
    fireball: 'sxQZ6yqTn0czJxVd', // Fireball
    fleetStep: 'aEM2cttJ2eYcLssW', // Fleet Step
    fly: 'A2JfEKe6BZcTG1S8', // Fly
    forbiddingWard: 'RA7VKcen3p56rVyZ', // Forbidding Ward
    gentleLanding: 'TTwOKGqmZeKSyNMH', // Gentle Landing
    guidance: 'izcxFQFwf3woCnFs', // Guidance
    harm: 'wdA52JJnsuQWeyqz', // Harm
    haste: 'o6YCGx4lycsYpww4', // Haste
    heal: 'rfZpqmj0AIIdkVIs', // Heal
    heroism: 'KqvqNAfGIE5a9wSv', // Heroism
    hydraulicTorrent: 'Y3G6Y6EDgCY0s3fq', // Hydraulic Torrent
    illusoryCreature: 'f8SBoXiXQjlCKqly', // Illusory Creature
    illusoryDisguise: 'i35dpZFI7jZcRoBo', // Illusory Disguise
    invisibility: 'XXqE1eY3w3z6xJCB', // Invisibility
    jump: 'Q7QQ91vQtyi1Ux36', // Jump
    light: 'WBmvzNDfpwka3qT4', // Light
    lightningBolt: '9AAkVUCwF6WVNNY2', // Lightning Bolt
    lingeringComposition: 'irTdhxTixU9u9YUm', // Lingering Composition
    maskOfTerror: 'O6VQC1Bs4aSYDa6R', // Mask of Terror
    mending: 'dINQzhqGmIsqGMUY', // Mending
    message: 'vLzFcIaSXs7YTIqJ', // Message
    moonlightRay: 'mtlyAyf30JnIvxVn', // Moonlight Ray
    mountainResilience: '2BV2yYPfVJ5zirZt', // Mountain Resilience
    nightmare: 'Uqj344bezBq3ESdq', // Nightmare
    phantasmalMinion: 'xqmHD8JIjak15lRk', // Phantasmal Minion
    phantomCrowd: 'WfINystwLv9ohYpS', // Phantom Crowd
    rallyingAnthem: 'bH0kPuf7UKxRvi2P', // Rallying Anthem
    readAura: 'OhD2Z6rIGGD5ocZA', // Read Aura
    regenerate: '2Vkd1IxylPceUAAF', // Regenerate
    sanctuary: '8xRzLhwGL7Dgy3EZ', // Sanctuary
    seeTheUnseen: 'jwK43yKsHTkJQvQ9', // See the Unseen
    soundBody: 'Et8RSCLx8w7uOLvo', // Sound Body
    spiritSense: '3ehSrqTAm7IPqbIZ', // Spirit Sense
    spiritualWeapon: 'Fq9yCbqI2RDt6Orw', // Spiritual Weapon
    stabilize: 'SnjhtQYexDtNDdEg', // Stabilize
    status: 'HTou8cG05yuSkesj', // Status
    strengthOfMind: 'aMvjaIuPIWN7pbc3', // Strength of Mind
    subconsciousSuggestion: 'GP3wewkQXEPrLxYj', // Subconscious Suggestion
    summonConstruct: 'lKcsmeOrgHtK4xQa', // Summon Construct
    tangleVine: 'uZK2BYzPnxUBnDjr', // Tangle Vine
    telekineticHand: 'pwzdSlJgYqN7bs2w', // Telekinetic Hand
    thunderstrike: 'zDJS8E66UI0himqV', // Thunderstrike
    timber: '9I8mp7RkjeXbkYfx', // Timber
    translate: 'vTQvfYu2llKQedmY', // Translate
    translocate: 'VlNcjmYyu95vOUe8', // Translocate
    wailsOfTheDamned: 'FEsuyf203wTNE2et', // Wails of the Damned
    wallOfIce: 'R5FHRv7VqyRnxg2t', // Wall of Ice
    // H-Z
    airWalk: 'b5sGjGlBf58f8jn0', // Air Walk
    bane: '7ZinJNzxq0XF0oMx', // Bane
    befittingAttire: 'q5qmNn144ZJGxnvJ', // Befitting Attire
    blazingBolt: 'ZxHC7V7HtjUsB8zH', // Blazing Bolt
    bless: 'XSujb7EsSwKl19Uu', // Bless
    breathOfLife: 'Hnc7eGi7vyZenAIm', // Breath of Life
    charm: 'vLA0q0WOK2YPuJs6', // Charm
    cleanseAffliction: 'SUKaxVZW2TlM8lu0', // Cleanse Affliction
    concordantChoir: 'TSyFZNAbqfkRrcq0', // Concordant Choir
    controlWater: 'zfn5RqAdF63neqpP', // Control Water
    crisisOfFaith: '3x6eUCm17n6ROzUa', // Crisis of Faith
    darkvision: 'pZTqGY1MLRjgKasV', // Darkvision
    diabolicalMantle: 'pT8sG4lNyiORcfWQ', // Diabolical Mantle
    divineWrath: 'hVU9msO9yGkxKZ3J', // Divine Wrath
    enlarge: 'wzctak6BxOW8xvFV', // Enlarge
    etherealJaunt: 'D2nPKbIS67m9199U', // Ethereal Jaunt
    flameStrike: 'E3X2RbzWHCdz7gsk', // Flame Strike
    hallucination: 'U58aQWJ47VrI36yP', // Hallucination
    humanoidForm: '2qGqa33E4GPUCbMV', // Humanoid Form
    hypercognition: 'ZYoC630tNGutgbE0', // Hypercognition
    interplanarTeleport: '5bTt2CvYHPvaR7QQ', // Interplanar Teleport
    knowTheWay: 'tXa5vOu5giBNCjdR', // Know the Way
    liberatingCommand: '0Dcd4iEXqCrkm4Jn', // Liberating Command
    manifestation: 'AuIiqc7jjiy1GZ75', // Manifestation
    mindProbe: '9BnhadUO8FMLmeZ3', // Mind Probe
    naturesPathway: 'F1qxaqsEItmBura2', // Nature's Pathway
    oakenResilience: 'YWrfKetOqDwVFut7', // Oaken Resilience
    oneWithPlants: 'dileJ0Yxqg76LMvu', // One with Plants
    phantomPain: 'R8bqnYiThB6MYTxD', // Phantom Pain
    pinpoint: 'CeSh8QcVnqP5OlLj', // Pinpoint
    readOmens: 'pkcOby5prOausy1k', // Read Omens
    ringOfTruth: 'aewxsale5xWEPKLk', // Ring of Truth
    scoutingEye: 'Ek5XI0aEdZhBgm21', // Scouting Eye
    scrying: 'r784cIz17eWujtQj', // Scrying
    sending: 'R9xqCBblkS5KE4y7', // Sending
    shield: 'TVKNbcgTee19PXZR', // Shield
    sleep: 'o4lRVTwSxnOOn5vl', // Sleep
    soothe: 'szIyEsvihc5e1w8n', // Soothe
    soothingBlossoms: '5XUn9NADr05IyiVw', // Soothing Blossoms
    speakWithAnimals: 'BBvV7qoXGdw09q1C', // Speak with Animals
    spiritBlast: 'PHVHBbdHeQRfjLmE', // Spirit Blast
    summonCelestial: 'lTDixrrNKaCvLKwX', // Summon Celestial
    summonFiend: '29ytKctjg7qSW2ff', // Summon Fiend
    sunburst: 'a3aQxCpoj1q1NQxC', // Sunburst
    tailwind: 'KcLVELhCUcKXxiKE', // Tailwind
    talkingCorpse: 'FM3SmEW8N1FCRjqt', // Talking Corpse
    telekineticHaul: 'tpLTLbJUrYcMWGld', // Telekinetic Haul
    telekineticManeuver: 'mrDi3v933gsmnw25', // Telekinetic Maneuver
    telekineticProjectile: '60sgbuMWN0268dB7', // Telekinetic Projectile
    telepathy: 'HqTI6wRrck1YXp3F', // Telepathy
    teleport: '69L70wKfGDY66Mk9', // Teleport
    thoughtfulGift: 'qTr2oCgIXl703Whb', // Thoughtful Gift
    unfetteredMovement: 'aqRYNoSvxsVfqglH', // Unfettered Movement
    vanishingTracks: 'zlnXpME1T2uvn8Lr', // Vanishing Tracks
    ventriloquism: 'yV7Ouzaoe7DHLESI', // Ventriloquism
    wallOfMetal: 'CB5TlGv5ZghtMifi', // Wall of Metal
    wanderersGuide: 'ppA1StEigPLKEQqR', // Wanderer's Guide
    waveOfDespair: 'GaRQlC9Yw1BGKHfN', // Wave of Despair
    weaponStorm: '8M03UxGXjYyDFAoy', // Weapon Storm
    weird: 'qDjeG6dxT4aEEC6J', // Weird
    wish: '6dDtGIUerazSHIOu', // Wish
    // «effects of» items
    augury: '41TZEjhO6D1nWw2X', // Augury
    chromaticWall: 'forsqeofEszBNtLq', // Chromatic Wall
    containment: 'qJQADktwD0x8kLAy', // Containment
    fabricatedTruth: '6s0UW4bujggma9TC', // Fabricated Truth
    foresight: 'qsNeG9KZpODSACMq', // Foresight
    howlingBlizzard: 'xxWhyl81w3ckslAU', // Howling Blizzard
    protection: 'gMODOGamz88rgHuf', // Protection
    restoration: 'SnaLVgxZ9ryUFmUr', // Restoration
    spellTurning: 'OOELvfkTedBMlWtq', // Spell Turning
    truesight: 'uqlxMQQeSGWEVjki', // Truesight
    vaporForm: 'V8wXOsoejQhe6CyG', // Vapor Form
    veilOfPrivacy: 'EoKBlgf6Smt8opaU', // Veil of Privacy
    voidWarp: 'mAMEt4FFbdqoRnkN', // Void Warp
    wallOfStone: 'kOa055FIrO9Smnya', // Wall of Stone
    waterWalk: 'Seaah9amXg70RKw2', // Water Walk
    waterBreathing: 'MZGkMsPBztFN0pUO', // Water Breathing
};

type Cast = CastSpellDef;
const daily = (spellId: string, rank: number, extra: Partial<Cast> = {}): Cast => ({ spellId, rank, frequency: 'daily', ...extra });
const hourly = (spellId: string, rank: number, extra: Partial<Cast> = {}): Cast => ({ spellId, rank, frequency: 'hour', ...extra });
const weekly = (spellId: string, rank: number, extra: Partial<Cast> = {}): Cast => ({ spellId, rank, frequency: 'week', ...extra });
const tenMinutes = (spellId: string, rank: number, extra: Partial<Cast> = {}): Cast => ({ spellId, rank, frequency: '10min', ...extra });
const atWill = (spellId: string, rank = 0, extra: Partial<Cast> = {}): Cast => ({ spellId, rank, frequency: 'unlimited', ...extra });
const thirtyMinutes = (spellId: string, rank: number): Cast => ({ spellId, rank, frequency: '30min' });
const perMinute = (spellId: string, rank: number): Cast => ({ spellId, rank, frequency: 'minute' });
const perRound = (spellId: string, rank: number): Cast => ({ spellId, rank, frequency: 'round' });
/** «once only», «can never be activated again»: one use the rest does not give back (the item is not used up) */
const onceOnly = (spellId: string, rank: number): Cast => ({ spellId, rank, frequency: 'once' });
/** Always on while the item is invested (Third Eye: Detect Magic): a «Constant» row, nothing to cast or spend (fix-investiti-2) */
const constant = (spellId: string, rank: number): Cast => ({ spellId, rank, frequency: 'constant' });
/** Cloak of Elvenkind and its greater version: the greater boots' Vanishing Tracks needs one of them («If you're wearing a cloak of elvenkind») */
const ELVEN_CLOAKS = ['MNBnZn0b80Q7yHJM', 'ZelCRLDI6M5IfjAI'] as const;

/** An invested item: the note is the activation as the player reads it at the table */
const item = (id: string, name: string, casts: CastItemDef['casts'], note: string, noteIt: string, extra: Partial<CastItemDef> = {}): CastItemDef =>
    ({ id, name, casts, invested: true, note, noteIt, ...extra });

const RESONANT = 'resonant power: only with the stone in a wayfinder';
const RESONANT_IT = 'potere risonante: solo con la pietra in un Trovastrada';
/** An aeon stone whose resonant power casts one spell: the row is there only with the stone in a wayfinder (fix-investiti-2) */
const resonant = (id: string, name: string, cast: Cast, when: string, whenIt: string): CastItemDef =>
    item(id, name, [{ ...cast, resonant: true }], `${when} (${RESONANT})`, `${whenIt} (${RESONANT_IT})`);

const BALDRIC = 'costs 1 charge of the baldric (it gains 1 when you critically succeed at a save against fear or your frightened condition drops to 0, max 2)';
const BALDRIC_IT = 'costa 1 carica del balteo (ne guadagna 1 con un successo critico a un tiro salvezza contro la paura o quando Spaventato scende a 0, massimo 2)';
const baldric = (id: string, name: string, cast: Cast, spell: string, spellIt: string): CastItemDef =>
    item(id, name, [cast], `Activate, once per hour: ${spell} on yourself; ${BALDRIC}`, `Attivazione, una volta all'ora: ${spellIt} su di te; ${BALDRIC_IT}`);

/** Scroll Case of Simplicity: each cast consumes a scroll of a 1st-rank spell put in the case */
const scrollCase = (id: string, name: string, a: string, b: string, tradition: string, spells: string, traditionIt: string, spellsIt: string): CastItemDef =>
    item(id, name, [atWill(a, 1), atWill(b, 1)],
        `Activate (Interact): consumes the scroll of a 1st-rank spell in the case, then cast ${spells} at 1st rank; you must be able to cast ${tradition} spells`,
        `Attivazione (Interagire): consuma la pergamena di un incantesimo di rango 1 nella custodia, poi lanci ${spellsIt} di rango 1; devi saper lanciare incantesimi ${traditionIt}`,
        { needsSpellcasting: true });

const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

/** Faith Tattoo: Harm or Heal (as the deity's divine font allows), or the deity's cleric spell of that rank */
const faithTattoo = (id: string, name: string, rank: number, dc: number): CastItemDef =>
    item(id, name, [daily(S.harm, rank, { useKey: 'faith' }), daily(S.heal, rank, { useKey: 'faith' })],
        `Activate (Cast a Spell), once per day: ${rank === 1 ? '' : `${ordinal(rank)}-rank `}Harm or Heal (as your deity's divine font allows, chosen when you get the tattoo), or the ${ordinal(rank)}-rank spell from your deity's cleric spells; DC ${dc}`,
        `Attivazione (Lanciare un Incantesimo), una volta al giorno: Danno o Guarigione${rank === 1 ? '' : ` di rango ${rank}`} (come permette la sorgente divina della divinità, scelto quando ricevi il tatuaggio), oppure l'incantesimo di rango ${rank} degli incantesimi da chierico della divinità; CD ${dc}`,
        { printedStats: { dc }, needsSpellcasting: true });

/** Razmiri Mask: Call Upon Razmir's Mercy (Cleanse Affliction at half your level, three times per day), and the mask's other casts */
const razmiri = (id: string, name: string, others: Cast[], verbIt: string, otherNote: string, otherNoteIt: string): CastItemDef =>
    item(id, name, [daily(S.cleanseAffliction, 2, { uses: 3, halfLevel: true }), ...others],
        `Call Upon Razmir's Mercy, three times per day: Cleanse Affliction at a rank equal to half your level on a creature within reach; a success only suppresses the affliction for 24 hours (its stage drops by 1)${otherNote ? `; Call Upon Razmir's ${otherNote}` : ''}`,
        `${verbIt} la Misericordia di Razmir, tre volte al giorno: Purificare Afflizione di rango pari a metà del tuo livello su una creatura a portata; un successo sopprime l'afflizione solo per 24 ore (il suo stadio cala di 1)${otherNoteIt ? `; ${otherNoteIt}` : ''}`);

/** Symbol of Conflict, Presence: one of the spells, once per day, at the symbol's rank */
const symbolOfConflict = (id: string, name: string, rank: number, spells: string[], list: string, listIt: string, counteractDc: number, counteract: number): CastItemDef =>
    item(id, name, spells.map(spellId => daily(spellId, rank, { useKey: 'presence' })) as [Cast, ...Cast[]],
        `Presence, once per day: ${rank > 1 ? `${ordinal(rank)}-rank ` : ''}${list}; counteract DC ${counteractDc}, counteract modifier +${counteract}`,
        `Presenza, una volta al giorno: ${listIt}${rank > 1 ? `, di rango ${rank}` : ''}; CD di controbilanciamento ${counteractDc}, modificatore di controbilanciamento +${counteract}`);

/** Taljjae's masks: two innate spells, once per day each */
const taljjae = (id: string, mask: string, a: Cast, b: Cast, spells: string, spellsIt: string): CastItemDef =>
    item(id, `Taljjae's Mask (${mask})`, [a, b], `once per day each: ${spells}`, `una volta al giorno ciascuno: ${spellsIt}`);

const tradecraft = (id: string, name: string, extra: string, extraIt: string): CastItemDef =>
    item(id, name, [daily(S.creation, 5)],
        `Activate (1 minute), once per day: Creation at 4th or 5th rank, your choice${extra}`,
        `Attivazione (1 minuto), una volta al giorno: Creazione di rango 4 o 5, a tua scelta${extraIt}`);

/** Unifying Emblem: one clan spell, once per day */
const emblem = (id: string, clan: string, spellId: string, spell: string, spellIt: string): CastItemDef =>
    item(id, `Unifying Emblem (${clan})`, [daily(spellId, 1)], `Activate, once per day: ${spell}`, `Attivazione, una volta al giorno: ${spellIt}`);

const wardrobe = (id: string, name: string): CastItemDef =>
    item(id, name, [atWill(S.illusoryDisguise, 1), daily(S.scoutingEye, 5)],
        'Activate (1 minute): the effects of Illusory Disguise, only to show the outfit you chose, ending when you stop holding the stone; Activate (1 minute), once per day: Scouting Eye',
        'Attivazione (1 minuto): gli effetti di Travestimento Illusorio, solo per mostrare l\'abito che hai scelto, finché tieni in mano la pietra; Attivazione (1 minuto), una volta al giorno: Occhio Esploratore');

const wildwood = (id: string, name: string, duration: string, durationIt: string): CastItemDef =>
    item(id, name, [daily(S.oneWithPlants, 2)],
        `Reaction, once per day, in a forest, when a creature would detect you by Seeking: One with Plants (${duration}); casting One with Plants into the tattoo recharges it`,
        `Reazione, una volta al giorno, in una foresta, quando una creatura ti troverebbe con Individuare: Unione con le Piante (${durationIt}); lanciare Unione con le Piante nel tatuaggio lo ricarica`);

const ITEMS: CastItemDef[] = [
    item('EKYjF0GuuBkmMD1J', 'Accompaniment Cloak', [daily(S.phantomCrowd, 4)],
        'Activate, once per day: 4th-rank Phantom Crowd (DC 28), every square adjacent to you',
        'Attivazione, una volta al giorno: Folla Fantasma di rango 4 (CD 28), ogni quadretto adiacente a te',
        { printedStats: { dc: 28 } }),
    // «The resonant power of the amber sphere grants you a special activation»: the activation itself is the resonant power
    item('3Nb9R3lIOy1tiMqv', 'Aeon Stone (Amber Sphere)', [daily(S.maskOfTerror, 7, { resonant: true })],
        `Activate, once per day: 7th-rank Mask of Terror (DC 34) on yourself (${RESONANT})`,
        `Attivazione, una volta al giorno: Maschera del Terrore di rango 7 (CD 34) su di te (${RESONANT_IT})`,
        { printedStats: { dc: 34 } }),
    resonant('d0ponRhw0JhSM4iH', 'Aeon Stone (Clear Quartz Octagon)', daily(S.mending, 1), 'once per day', 'una volta al giorno'),
    resonant('sPvip91GX8TYvr8Q', 'Aeon Stone (Crescent)', atWill(S.forbiddingWard), 'at will', 'a volontà'),
    resonant('kNJADasb0PatkMlc', 'Aeon Stone (Cymophane Cabochon)', daily(S.seeTheUnseen, 2), 'once per day', 'una volta al giorno'),
    resonant('kSaUlWgYMywIRV3C', 'Aeon Stone (Delaying)', daily(S.heal, 1), 'once per day', 'una volta al giorno'),
    resonant('rAkxflw4pNrPAq4p', 'Aeon Stone (Envisioning)', daily(S.translate, 2), 'once per day', 'una volta al giorno'),
    resonant('upwbVWWYP6QED8wC', 'Aeon Stone (Formulating)', daily(S.phantasmalMinion, 1), 'once per day', 'una volta al giorno'),
    // «The resonant power allows you to cast Detect Magic and Read Aura … at will»: Dispel Magic is the stone's own reaction
    item('5sMAAIymln2yIl4q', 'Aeon Stone (Lavender and Green Ellipsoid)', [daily(S.dispelMagic, 8), atWill(S.detectMagic, 0, { resonant: true }), atWill(S.readAura, 0, { resonant: true })],
        `reaction, once per day: 8th-rank Dispel Magic against a spell targeting you (counteract +31, then a DC 5 flat check or the stone turns dull); Detect Magic and Read Aura at will (${RESONANT})`,
        `reazione, una volta al giorno: Dissolvi Magia di rango 8 contro un incantesimo che ti bersaglia (modificatore di controbilanciamento +31, poi prova semplice CD 5 o la pietra si spegne); Individuazione del Magico e Leggere l'Aura a volontà (${RESONANT_IT})`),
    resonant('7cOczTK4yQkuK5J9', 'Aeon Stone (Mottled Ellipsoid)', daily(S.falseVitality, 7), 'once per day, 7th rank', 'una volta al giorno, di rango 7'),
    resonant('M2CPAgSAoEL4oawq', 'Aeon Stone (Nourishing)', daily(S.airBubble, 1), 'once per day', 'una volta al giorno'),
    resonant('lJ3BzUZkGTOCWleL', 'Aeon Stone (Pink Rhomboid)', atWill(S.stabilize), 'at will', 'a volontà'),
    resonant('xwX93cp1GiTwgtBj', 'Aeon Stone (Preserving)', atWill(S.stabilize), 'at will', 'a volontà'),
    item('2jUWEHkn0XmNuGCh', 'Aeon Stone (Rainbow Prism)', [daily(S.illusoryDisguise, 3, { uses: 3 })],
        'Activate, three times per day: 3rd-rank Illusory Disguise on yourself, as one of the creatures the stone has captured (up to 3, 5 with its resonant power)',
        'Attivazione, tre volte al giorno: Travestimento Illusorio di rango 3 su di te, come una delle creature catturate dalla pietra (fino a 3, 5 col suo potere risonante)'),
    resonant('4qr2tS58bBYxQvAz', 'Aeon Stone (Repairing)', daily(S.mending, 1), 'once per day', 'una volta al giorno'),
    resonant('3obTVPkQ5mGwXJat', 'Aeon Stone (Smoothing)', atWill(S.guidance), 'at will', 'a volontà'),
    resonant('BYr1DRYmiRsyr4po', 'Aeon Stone (Sprouting)', atWill(S.tangleVine), 'at will', 'a volontà'),
    item('V5kv7e1r2qV2k3lf', 'Aeon Stone (Western Star)', [daily(S.illusoryDisguise, 1)],
        'Activate, once per day: Illusory Disguise; it can also hide the aeon stones orbiting your head',
        'Attivazione, una volta al giorno: Travestimento Illusorio; può nascondere anche le pietre dell\'eone che ti orbitano attorno alla testa'),
    item('P9v4lpVpLlL7AGnw', "Amulet of Kinship's Strength", [daily(S.strengthOfMind, 3)],
        'Activate, once per day: Strength of Mind on up to three willing targets',
        'Attivazione, una volta al giorno: Forza della Mente su un massimo di tre bersagli consenzienti'),
    item('xqnADOBdW77FvzNu', 'Amulet of the Hellcat', [atWill(S.light)],
        'at will, the light emanates from the amulet', 'a volontà, la luce emana dall\'amuleto'),
    item('OKJYb2UuJ1aAKlJ3', 'Anima Robe', [atWill(S.illusoryDisguise, 3), daily(S.illusoryCreature, 7)],
        'Who Am I?: 3rd-rank Illusory Disguise on yourself, at will; once per day each: Who Are We? (7th-rank Illusory Disguise) and Who Are They? (7th-rank Illusory Creature)',
        'Chi Sono?: Travestimento Illusorio di rango 3 su di te, a volontà; una volta al giorno ciascuno: Chi Siamo? (Travestimento Illusorio di rango 7) e Chi Sono Loro? (Creatura Illusoria di rango 7)'),
    scrollCase('vxBcsWCjWd6DZ0Jz', 'Arcane Scroll Case of Simplicity', S.alarm, S.phantasmalMinion, 'arcane', 'Alarm or Phantasmal Minion', 'arcani', 'Allarme o Servitore Fantasmatico'),
    item('XORmdC62imVhz1BD', "Archivist's Gaze", [hourly(S.seeTheUnseen, 2, { useKey: 'aid' }), hourly(S.translate, 3, { useKey: 'aid' })],
        'Aid from Beyond, once per hour: See the Unseen or 3rd-rank Translate on yourself for 1 minute; the GM picks the more useful one',
        'Aiuto dall\'Oltre, una volta all\'ora: Vedere l\'Invisibile o Tradurre di rango 3 su di te per 1 minuto; il GM sceglie il più utile'),
    item('nLhb0w0DbtUC6weH', 'Armor of the Holy Warrior', [daily(S.heal, 6)],
        'Activate, once per day: the three-action version of 6th-rank Heal',
        'Attivazione, una volta al giorno: la versione a tre azioni di Guarigione di rango 6'),
    item('VVymhIF6UBThdHP9', 'Artificer Spectacles', [hourly(S.mending, 3)],
        'Activate, once per hour: 3rd-rank Mending on an item you touch',
        'Attivazione, una volta all\'ora: Riparazione di rango 3 su un oggetto che tocchi'),
    ...(['LWMlDUCdDGo1wJnF', 'dtiYqfBG2BcLHX92', '9pUwExXYzndCJFYj'] as const).map((id, i) => item(id, `Assassin's Bracers (Type ${'I'.repeat(i + 1)})`, [daily(S.invisibility, 4)],
        'Focus on the Doomed, once per day: 4th-rank Invisibility on yourself, but the creature you designate within 30 feet can still see you',
        'Concentrarsi sul Condannato, una volta al giorno: Invisibilità di rango 4 su di te, ma la creatura che designi entro 9 m continua a vederti')),
    item('n6ZmkKhxd0iuS1RG', 'Bangles of Crowns', [hourly(S.fear, 3)],
        'Activate, once per hour: 3rd-rank Fear (DC 38)', 'Attivazione, una volta all\'ora: Paura di rango 3 (CD 38)',
        { printedStats: { dc: 38 } }),
    item('qZUo5SmGxp5BlqFN', 'Barbed Vest', [daily(S.spiritualWeapon, 2)],
        'Activate, once per day: Spiritual Weapon (a spiked chain); every activation deals you 1d6 persistent piercing damage',
        'Attivazione, una volta al giorno: Arma Spirituale (una catena chiodata); ogni attivazione ti infligge 1d6 danni perforanti persistenti'),
    item('2Xpjq6eYMqvBL6eg', 'Bewitching Bloom (Purple Iris)', [daily(S.command, 5)],
        'Activate, once per day: 5th-rank Command (DC 28), targets within range of a willing ally within 30 feet; who fails falls Prone',
        'Attivazione, una volta al giorno: Comando di rango 5 (CD 28), bersagli entro la portata di un alleato consenziente entro 9 m; chi fallisce cade Prono',
        { printedStats: { dc: 28 } }),
    item('LhpRuLfxuR3t819V', 'Bewitching Bloom (White Poppy)', [daily(S.calm, 2, { useKey: 'bloom' }), daily(S.sanctuary, 1, { useKey: 'bloom' })],
        'Activate, once per day: Calm or Sanctuary on one ally within 30 feet, only on that ally and until the end of your next turn',
        'Attivazione, una volta al giorno: Calmare o Santuario su un alleato entro 9 m, solo su quell\'alleato e fino alla fine del tuo turno successivo'),
    item('U0R8AHRhK0Wu9r2i', 'Blast Foot', [tenMinutes(S.jump, 1)],
        'Activate, once per 10 minutes: Jump on yourself', 'Attivazione, una volta ogni 10 minuti: Salto su di te'),
    item('yo6kdcUhqv5YyMM5', 'Blast Foot (Greater)', [perMinute(S.jump, 1)],
        'Activate, once per minute: Jump on yourself', 'Attivazione, una volta al minuto: Salto su di te'),
    baldric('PQ74afm5YWessacn', 'Bravery Baldric (Fleet)', hourly(S.fleetStep, 1), 'Fleet Step', 'Passo Rapido'),
    baldric('R4yGXp42qXaWEhLQ', 'Bravery Baldric (Flight)', hourly(S.fly, 4), 'Fly', 'Volo'),
    baldric('7ER2xl3PKcvaVqNI', 'Bravery Baldric (Greater Healthful)', hourly(S.soundBody, 4), '4th-rank Sound Body', 'Corpo Sano di rango 4'),
    baldric('6xDxnI4Z9syXq8Ec', 'Bravery Baldric (Haste)', hourly(S.haste, 3), 'Haste', 'Velocità'),
    baldric('IUZT7A6QZteLyHZI', 'Bravery Baldric (Healthful)', hourly(S.soundBody, 2), '2nd-rank Sound Body', 'Corpo Sano di rango 2'),
    baldric('5LfD4O0zakN0fw7b', 'Bravery Baldric (Stone)', hourly(S.mountainResilience, 4), 'Mountain Resilience', 'Resilienza della Montagna'),
    item('JU6gJSmibl5Q3k6F', 'Breastplate of the Mountain', [daily(S.regenerate, 7)],
        'Activate, once per day: 7th-rank Regenerate on yourself', 'Attivazione, una volta al giorno: Rigenerare di rango 7 su di te'),
    item('hEIqSfSNBWwEkldc', 'Broken Tusk Pendant (Greater)', [daily(S.dominate, 6)],
        'once per day, when an animal misses you after you used the pendant\'s reaction: Dominate (DC 30) on that animal',
        'una volta al giorno, quando un animale ti manca dopo che hai usato la reazione del pendente: Dominare (CD 30) su quell\'animale',
        { printedStats: { dc: 30 } }),
    item('tCys8Qwo2zs3ZDCY', 'Canopy Bulwark', [daily(S.haste, 3)],
        'Activate, once per day: Haste on yourself', 'Attivazione, una volta al giorno: Velocità su di te'),
    item('6QS9p7IWfRoplIwk', 'Cape of Grand Entrances', [daily(S.enthrall, 3)],
        'Activate, once per day: Enthrall (DC 25), visual instead of auditory; you Sustain it by sweeping the cape',
        'Attivazione, una volta al giorno: Soggiogare (CD 25), visivo invece che uditivo; lo Mantieni agitando la cappa',
        { printedStats: { dc: 25 } }),
    item('fw1lODFkJJk3umz0', 'Cape of the Open Sky', [atWill(S.gentleLanding, 1)],
        'automatically, whenever you fall: Gentle Landing on yourself', 'automaticamente, ogni volta che cadi: Atterraggio Dolce su di te'),
    item('UvABdSnNZ9gr2IkF', 'Cauldron of Nightmares', [daily(S.nightmare, 4), weekly(S.duplicateFoe, 7)],
        'Activate, once per day: Nightmare (DC 35) on a creature you know by name, which joins the cauldron if it fails and is 15th level or lower (6 at most); once per week: Duplicate Foe on a stored creature (it fails the save automatically, no range limit), and every enemy within 20 feet is subjected to Fear (DC 35); then the cauldron is inert for 1 week',
        'Attivazione, una volta al giorno: Incubo (CD 35) su una creatura che conosci per nome, che entra nel calderone se fallisce ed è di livello 15 o inferiore (al massimo 6); una volta alla settimana: Duplicare il Nemico su una creatura conservata (fallisce il tiro salvezza in automatico, senza limite di distanza), e ogni nemico entro 6 m subisce Paura (CD 35); poi il calderone resta inerte per 1 settimana',
        { printedStats: { dc: { [S.nightmare]: 35 } } }),
    item('RgftC5CQWI57S2RD', 'Cloak of Social Graces', [daily(S.heroism, 3)],
        'Overcome Self-Doubt, once per day: you gain the effects of Heroism for 1 minute',
        'Superare i Dubbi su di Sé, una volta al giorno: ottieni gli effetti di Eroismo per 1 minuto'),
    item('UBfAwXBU5iQ59Bz7', "Cordelia's Construct Key", [hourly(S.summonConstruct, 3)],
        'Activate, once per hour: 3rd-rank Summon Construct', 'Attivazione, una volta all\'ora: Evoca Costrutto di rango 3'),
    item('rUxQi4pUbMeHrnSX', "Cordelia's Greater Construct Key", [hourly(S.summonConstruct, 5)],
        'Activate, once per hour: 5th-rank Summon Construct', 'Attivazione, una volta all\'ora: Evoca Costrutto di rango 5'),
    item('JSYtBZ7XblyAEFoV', "Crafter's Eyepiece (Greater)", [daily(S.creation, 5)],
        'Prototype, once per day: 5th-rank Creation, cast over 1 minute', 'Prototipo, una volta al giorno: Creazione di rango 5, lanciata in 1 minuto'),
    item('R5llqYr6ruAiq4EU', "Crooner's Cravat", [hourly(S.illusoryDisguise, 1), daily(S.enthrall, 3, { useKey: 'croon' }), daily(S.subconsciousSuggestion, 5, { useKey: 'croon' })],
        'Adjust Cravat, once per hour: Illusory Disguise on yourself; Influential Croon, once per day: Enthrall (DC 30) and, when you first activate it, Subconscious Suggestion (DC 30) on one creature within 30 feet',
        'Sistemare la Cravatta, una volta all\'ora: Travestimento Illusorio su di te; Canto Influente, una volta al giorno: Soggiogare (CD 30) e, alla prima attivazione, Suggestione Subconscia (CD 30) su una creatura entro 9 m',
        { printedStats: { dc: { [S.enthrall]: 30, [S.subconsciousSuggestion]: 30 } } }),
    item('B5ZfLr6Ox816FBEc', 'Crown of the Kobold King', [daily(S.nightmare, 4)],
        'Activate (10 minutes), once per day: Nightmare', 'Attivazione (10 minuti), una volta al giorno: Incubo'),
    item('Bax4gtWcjgmqzr1M', 'Crown of the Master', [atWill(S.figment)], 'at will', 'a volontà'),
    item('StxHhiQ0FRWxJol6', 'Crown of the Master (Greater)', [atWill(S.figment), daily(S.dominate, 6)],
        'Figment at will; Imperative Order, once per day: 6th-rank Dominate (DC 30), lasting 8 hours',
        'Parvenza a volontà; Ordine Imperativo, una volta al giorno: Dominare di rango 6 (CD 30), che dura 8 ore',
        { printedStats: { dc: { [S.dominate]: 30 } } }),
    item('yzeZyRYOeyrpgwwO', 'Crown of the New Moon', [daily(S.moonlightRay, 5)],
        'Moonbeam, once per day: 5th-rank Moonlight Ray (spell attack +22)', 'Raggio Lunare, una volta al giorno: Raggio di Luce Lunare di rango 5 (attacco con incantesimi +22)',
        { printedStats: { attack: 22 } }),
    item('tF3DzH1vOBEC8syP', 'Crushing Bough Bracers', [atWill(S.timber)],
        'at will; on a plane of wood (or a supernaturally verdant area) you can widen the area or use d6 damage dice',
        'a volontà; su un piano del legno (o in un\'area di vegetazione soprannaturale) puoi allargare l\'area o usare dadi di danno d6'),
    item('Duj5vC7F5588ugS6', 'Cryolite Eye', [daily(S.seeTheUnseen, 2)],
        'Look Beyond, once per day: See the Unseen on yourself', 'Guardare Oltre, una volta al giorno: Vedere l\'Invisibile su di te'),
    item('V8cYi1Gawe71d0rE', 'Curtain Call Cloak', [daily(S.darkness, 4)],
        'Activate, once per day: 4th-rank Darkness centered on a corner of your space; it does not block your vision',
        'Attivazione, una volta al giorno: Oscurità di rango 4 centrata su un angolo del tuo spazio; non ostacola la tua vista'),
    item('2gYZiUw9yjtb0yJY', 'Demon Mask', [daily(S.fear, 1)],
        'Leering Mask, once per day: Fear (DC 20)', 'Maschera Ghignante, una volta al giorno: Paura (CD 20)', { printedStats: { dc: 20 } }),
    item('shKPtYN0YUOe07K2', 'Demon Mask (Greater)', [daily(S.fear, 3)],
        'Leering Mask, once per day: 3rd-rank Fear (DC 29)', 'Maschera Ghignante, una volta al giorno: Paura di rango 3 (CD 29)', { printedStats: { dc: 29 } }),
    scrollCase('9zdm3EyEQXgMox8b', 'Divine Scroll Case of Simplicity', S.heal, S.cleanseCuisine, 'divine', 'Heal or Cleanse Cuisine', 'divini', 'Guarigione o Purificare Cucina'),
    item('BzVwQ0Go1GFp9R0U', 'Dragon Handwraps', [daily(S.breatheFire, 7)],
        'Activate, once per day: 7th-rank Breathe Fire (DC 41)', 'Attivazione, una volta al giorno: Soffiare Fuoco di rango 7 (CD 41)', { printedStats: { dc: 41 } }),
    item('8HxM35X8DDt2gw9d', 'Electric Eelskin', [hourly(S.thunderstrike, 2)],
        'Unleash Charge, once per hour: 2nd-rank Thunderstrike (DC 29)', 'Scatena la Carica, una volta all\'ora: Colpo di Tuono di rango 2 (CD 29)', { printedStats: { dc: 29 } }),
    item('SMBPvsZH7yAsGSQa', 'Elemental Wayfinder (Air)', [daily(S.lightningBolt, 4), tenMinutes(S.gentleLanding, 1)],
        'Activate, once per day: 4th-rank Lightning Bolt; Gentle Landing once per 10 minutes', 'Attivazione, una volta al giorno: Fulmine di rango 4; Atterraggio Dolce una volta ogni 10 minuti'),
    item('PMmJ47MLUXAWmXFg', 'Elemental Wayfinder (Earth)', [daily(S.mountainResilience, 4)],
        'Activate, once per day: 4th-rank Mountain Resilience', 'Attivazione, una volta al giorno: Resilienza della Montagna di rango 4'),
    item('JhDhFq2JGBGR2lwb', 'Elemental Wayfinder (Fire)', [daily(S.fireball, 4)],
        'Activate, once per day: 4th-rank Fireball', 'Attivazione, una volta al giorno: Palla di Fuoco di rango 4'),
    item('QZliTmapMRrEJ6q8', 'Elemental Wayfinder (Water)', [daily(S.hydraulicTorrent, 4), constant(S.waterBreathing, 2)],
        'Activate, once per day: 4th-rank Hydraulic Torrent; constant: Water Breathing', 'Attivazione, una volta al giorno: Torrente Idraulico di rango 4; costante: Respirare sott\'Acqua'),
    item('o7JdR8SFXIf5dLIW', 'Empathic Cords', [daily(S.message, 0)],
        'Activate, once per day: Message to the creature wearing the matching cord, at planetary range',
        'Attivazione, una volta al giorno: Messaggio alla creatura che indossa l\'altro cordone, a distanza planetaria'),
    item('S4w9D1naKennNO5T', 'Eye of the Unseen', [daily(S.seeTheUnseen, 2)],
        'Activate, once per day: See the Unseen on yourself', 'Attivazione, una volta al giorno: Vedere l\'Invisibile su di te'),
    item('7CCGLWYzsRuodCMM', 'Eye of the Unseen (Greater)', [daily(S.seeTheUnseen, 5)],
        'Activate, once per day: 5th-rank See the Unseen on yourself', 'Attivazione, una volta al giorno: Vedere l\'Invisibile di rango 5 su di te'),
    faithTattoo('rT93xVoebhCm9uVA', 'Faith Tattoo', 1, 18),
    faithTattoo('ywsDnHaJSD9oHvh7', 'Faith Tattoo (Greater)', 3, 24),
    faithTattoo('hLVRI4JS5vsyfPoV', 'Faith Tattoo (Major)', 5, 30),
    faithTattoo('yqAVU3Y9w4O19e24', 'Faith Tattoo (True)', 7, 35),
    item('OI20gS0SRKVAORqm', 'Fiendish Teleportation', [daily(S.translocate, 4)],
        'Activate, once per day: Translocate; creatures adjacent to both spaces take 2d6 spirit damage',
        'Attivazione, una volta al giorno: Trasferire; le creature adiacenti a entrambi gli spazi subiscono 2d6 danni spirituali'),
    item('115xzkNatlElbfVw', 'Frost Furs', [daily(S.environmentalEndurance, 5), daily(S.wallOfIce, 5)],
        'once per day each: Endure (5th-rank Environmental Endurance on yourself) and Freeze Enemy (Wall of Ice)',
        'due attivazioni, una volta al giorno ciascuna: Resistenza Ambientale di rango 5 su di te e Muro di Ghiaccio'),
    item('IK6THLCiyzSnvPPw', 'Gaze of Eternity', [daily(S.spiritSense, 2), daily(S.status, 4)],
        'once per day each: See Those Beyond (Spirit Sense) and See Those Present (4th-rank Status)',
        'una volta al giorno ciascuno: Vedere Chi è Oltre (Senso Spirituale) e Vedere Chi è Presente (Stato di rango 4)'),
    item('wWXnr3xw5TzDL1M7', 'Grasp of Droskar', [daily(S.enfeeble, 1)],
        'Activate, once per day: Enfeeble (spell attack +10, DC 20)', 'Attivazione, una volta al giorno: Indebolimento (attacco con incantesimi +10, CD 20)',
        { printedStats: { attack: 10, dc: 20 } }),
    item('7IXAEgZDlaxwbLoG', 'Grisly Brigandine', [hourly(S.fear, 1)],
        'Unveil Fear, reaction, once per hour, when a creature moves within 30 feet of you: Fear (DC 30) on it',
        'Reazione, una volta all\'ora, quando una creatura si muove entro 9 m da te: Paura (CD 30) su di lei',
        { printedStats: { dc: 30 } }),
    item('b2shhButUcNimET9', 'Guise of the Smirking Devil (Greater)', [daily(S.wailsOfTheDamned, 9)],
        'Hideous Wail, once per day: 9th-rank Wails of the Damned (DC 41)', 'Urlo Orribile, una volta al giorno: Lamenti dei Dannati di rango 9 (CD 41)',
        { printedStats: { dc: 41 } }),
    item('r1hgg2rweqGL1LBl', 'Hand of the Mage', [atWill(S.telekineticHand)], 'Activate, at will', 'Attivazione, a volontà'),
    item('n4kPBFzVh5LcJAMA', 'Harmonic Hauberk', [daily(S.lingeringComposition, 1, { useKey: 'anthem' }), daily(S.rallyingAnthem, 0, { useKey: 'anthem' })],
        'Activate, once per day, if you have a focus pool and a composition spell: gain 1 Focus Point and cast Lingering Composition (Performance check), then Rallying Anthem, even without their feats',
        'Attivazione, una volta al giorno, se hai una riserva di focalizzazione e un incantesimo di composizione: ottieni 1 Punto Focalizzazione e lanci Composizione Prolungata (prova di Esibizione), poi Inno di Raduno, anche senza i loro talenti'),
    item('MK61BZnXHkazlu5W', 'Helm of the Tides', [daily(S.controlWater, 5)],
        'Raise the Tide, once per day: Control Water; cast at night, its area is 100 by 100 feet',
        'Innalzare la Marea, una volta al giorno: Controllare l\'Acqua; lanciato di notte, l\'area è di 30 m per 30 m'),
    item('3KFUMiKKTuTtzpG8', 'Illicit Knowledge', [daily(S.hypercognition, 3)],
        'Delve Infernal Records, once per day: Hypercognition', 'Scavare nei Registri Infernali, una volta al giorno: Ipercognizione'),
    item('27huDHK9waL4V3jA', "Illusionist's Hat", [daily(S.illusoryCreature, 3)],
        "What's In My Hat?, once per day: 3rd-rank Illusory Creature, only an animal; Sustain it as a free action while you hold the hat, you can't speak through it",
        'Cosa C\'è nel Mio Cappello?, una volta al giorno: Creatura Illusoria di rango 3, solo un animale; la Mantieni come azione gratuita finché tieni il cappello in mano, non puoi parlare tramite lei'),
    item('SOZ7pMEzjVKbwxqe', "Jaathoom's Scarf", [daily(S.invisibility, 4)],
        'Vanish, once per day: 4th-rank Invisibility on yourself', 'Svanire, una volta al giorno: Invisibilità di rango 4 su di te'),
    item('vg4p0cHrZf14VXGz', 'Jaws of the Grogrisant', [hourly(S.telepathy, 6)],
        'Primal Empathy, once per hour: 6th-rank Telepathy, only with creatures that have the primal trait',
        'Empatia Primordiale, una volta all\'ora: Telepatia di rango 6, solo con le creature che hanno il tratto primordiale'),
    item('C9VvYnjbWertzgMc', 'Ka Stone', [atWill(S.enlarge, 2)],
        'Activate, as many times per day as your Living Monolith class feats (or another activation of those feats): Enlarge on yourself',
        'Attivazione, tante volte al giorno quanti sono i tuoi talenti di classe dell\'archetipo Monolito Vivente (o un\'altra attivazione di quei talenti): Ingrandire su di te'),
    item('eRDtYkNm8lQHwo4g', 'Lazybones Pendant', [daily(S.phantasmalMinion, 1)],
        "Can't Someone Else Do It?, once per day: Phantasmal Minion, a copy of you that can use a reaction only to Aid an ally, with your skills",
        'Non Può Farlo Qualcun Altro?, una volta al giorno: Servitore Fantasmatico, una tua copia che può usare una reazione solo per Aiutare un alleato, con le tue abilità'),
    item('0NZuvpCVr21WcQtH', 'Locket of Sealed Nightmares', [atWill(S.hallucination, 9, { useKey: 'locket' }), atWill(S.sleep, 9, { useKey: 'locket' }), atWill(S.weird, 9, { useKey: 'locket' })],
        'Activate, only if you are not fatigued: you become fatigued and cast Hallucination, Sleep or Weird at 9th rank (DC 41)',
        'Attivazione, solo se non sei Affaticato: diventi Affaticato e lanci Allucinazione, Sonno o Stranezza di rango 9 (CD 41)',
        { printedStats: { dc: 41 } }),
    item('WrGXBxdGeLQlvE19', "Magical Medal (Griffon's Heart)", [atWill(S.forbiddingWard)], 'at will', 'a volontà'),
    item('4dSzBQPb68ik7ul8', 'Majordomo Torc', [daily(S.befittingAttire, 2)],
        'Activate, once per day: Befitting Attire on you; the torc can choose the look', 'Attivazione, una volta al giorno: Abbigliamento Adeguato su di te; il torque può sceglierne l\'aspetto'),
    item('5oXpYSNiqxVWSafq', 'Malefic Mirror', [atWill(S.scrying, 6), atWill(S.illusoryDisguise, 3)],
        "only a creature with a pact with the mirror's entity; Peer Beyond (10 minutes): Scrying (DC 28) on a target in the owner's domain; Mirror Mimicry (10 minutes): the effects of 3rd-rank Illusory Disguise for 4 hours, as a humanoid you choose",
        'solo una creatura che ha un patto con l\'entità dello specchio; Scrutare Oltre (10 minuti): Scrutamento (CD 28) su un bersaglio nel dominio del proprietario; Mimesi dello Specchio (10 minuti): gli effetti di Travestimento Illusorio di rango 3 per 4 ore, come un umanoide a tua scelta',
        { printedStats: { dc: { [S.scrying]: 28 } } }),
    item('Ku14uJEbwXi0XqD9', 'Mask of the Mantis', [daily(S.darkvision, 2, { useKey: 'vision' }), daily(S.seeTheUnseen, 2, { useKey: 'vision' })],
        'Enhance Vision, once per day: Darkvision or See the Unseen on yourself', 'Potenziare la Vista, una volta al giorno: Scurovisione o Vedere l\'Invisibile su di te'),
    item('lAQTAOWxU3J2onBv', 'Mask of the Mantis (Greater)', [daily(S.darkvision, 5, { useKey: 'vision' }), daily(S.seeTheUnseen, 5, { useKey: 'vision' })],
        'Enhance Vision, once per day: 5th-rank Darkvision or See the Unseen on yourself', 'Potenziare la Vista, una volta al giorno: Scurovisione o Vedere l\'Invisibile di rango 5 su di te'),
    item('7NLu6Vgj9clgdleR', 'Mask of the Mantis (Major)', [daily(S.darkvision, 5, { useKey: 'vision' }), daily(S.seeTheUnseen, 5, { useKey: 'vision' }), daily(S.pinpoint, 8)],
        'Enhance Vision, once per day: 5th-rank Darkvision or See the Unseen on yourself; Locate Target (10 minutes), once per day: Pinpoint (a creature you were contracted to assassinate counts as seen in person)',
        'Potenziare la Vista, una volta al giorno: Scurovisione o Vedere l\'Invisibile di rango 5 su di te; Localizzare il Bersaglio (10 minuti), una volta al giorno: Puntare (una creatura che hai il contratto di assassinare conta come vista di persona)'),
    item('fvpLYx1Lo42cdleQ', 'Masquerade Scarf', [daily(S.illusoryDisguise, 1)],
        'Masquerade (1 minute), once per day: Illusory Disguise on you; it ends if the scarf is removed',
        'Mascherata (1 minuto), una volta al giorno: Travestimento Illusorio su di te; finisce se togli la sciarpa'),
    item('WPSp5MLb0VOfmUqH', 'Masquerade Scarf (Greater)', [atWill(S.illusoryDisguise, 2)],
        'Masquerade, at will: 2nd-rank Illusory Disguise on you; it ends if the scarf is removed',
        'Mascherata, a volontà: Travestimento Illusorio di rango 2 su di te; finisce se togli la sciarpa'),
    item('DuV6MVFjwbssZ4N1', 'Message Mail', [hourly(S.message, 3)],
        'Mail Delivery, once per hour: Message, heightened to 3rd rank', 'Attivazione, una volta all\'ora: Messaggio, intensificato al rango 3'),
    item('y2nb4D6iQOoc5LEX', "Miogimo's Mask", [daily(S.crisisOfFaith, 3), atWill(S.talkingCorpse, 4)],
        "Activate, once per day: Crisis of Faith (DC 34) on up to four creatures within 30 feet; Activate (10 minutes), with a soul fragment in the mask: Talking Corpse on the fragment, telepathically",
        'Attivazione, una volta al giorno: Crisi di Fede (CD 34) su un massimo di quattro creature entro 9 m; Attivazione (10 minuti), con un frammento d\'anima nella maschera: Cadavere Parlante sul frammento, telepaticamente',
        { printedStats: { dc: { [S.crisisOfFaith]: 34 } } }),
    item('8E7qXnNOSm51UwsG', 'Miter of Communion', [weekly(S.readOmens, 4)],
        'Activate (1 minute), once per week: 4th-rank Read Omens about a task for the coming week',
        'Attivazione (1 minuto), una volta alla settimana: Leggere i Presagi di rango 4 su un compito della settimana'),
    item('AMOs47C4WiVY5IW3', 'Necklace of Allure', [hourly(S.charm, 4)],
        'Win Them Over, once per hour: 4th-rank Charm (DC 38)', 'Conquistali, una volta all\'ora: Ammaliamento di rango 4 (CD 38)', { printedStats: { dc: 38 } }),
    item('DdqGs9aSwjSl0XyY', 'Nosoi Charm', [daily(S.sending, 5)], 'once per day', 'una volta al giorno'),
    item('x0FUkGzr6vBZk8m4', 'Nosoi Charm (Greater)', [daily(S.sending, 5)], 'once per day', 'una volta al giorno'),
    scrollCase('EGYcFO9eYfajGKEf', 'Occult Scroll Case of Simplicity', S.illusoryDisguise, S.soothe, 'occult', 'Illusory Disguise or Soothe', 'occulti', 'Travestimento Illusorio o Lenire'),
    item('I2ul8Bzcth7sleow', 'Ochre Fulcrum Lens', [daily(S.waveOfDespair, 5)],
        'Activate, once per day: Wave of Despair (DC 31)', 'Attivazione, una volta al giorno: Ondata di Disperazione (CD 31)', { printedStats: { dc: 31 } }),
    item('tNoQ2moQzt0BaHm4', "Pathfinder's Mentor", [atWill(S.knowTheWay), daily(S.wanderersGuide, 3)],
        "Know the Way on you at will; Activate (1 minute), once per day: Wanderer's Guide on you",
        'Conoscere la Via su di te a volontà; Attivazione (1 minuto), una volta al giorno: Guida del Viandante su di te'),
    item('WUICjaC9LYnLRIAE', 'Phantom Shroud', [daily(S.etherealJaunt, 7)],
        'Activate, once per day: Ethereal Jaunt on you; Sustain the activation for up to 10 minutes',
        'Attivazione, una volta al giorno: Balzo Etereo su di te; Mantieni l\'attivazione fino a 10 minuti'),
    item('KtiaWESCPVwzazby', "Pit's Protection", [daily(S.diabolicalMantle, 7)],
        'Reasonable Force, once per day: the contract casts Diabolical Mantle, then you can Shove or Demoralize an adjacent creature',
        'Forza Ragionevole, una volta al giorno: il contratto lancia Manto Diabolico, poi puoi Spingere o Demoralizzare una creatura adiacente'),
    scrollCase('mqOjTuUHv4cRdt2N', 'Primal Scroll Case of Simplicity', S.tailwind, S.vanishingTracks, 'primal', 'Tailwind or Vanishing Tracks', 'primordiali', 'Vento in Poppa o Tracce Svanite'),
    item('q11aZe8Gc09QkP0y', 'Purloining Cloak', [atWill(S.illusoryDisguise, 2)],
        'Activate, at will: 2nd-rank Illusory Disguise on you; the cloak can choose the look',
        'Attivazione, a volontà: Travestimento Illusorio di rango 2 su di te; il mantello può sceglierne l\'aspetto'),
    razmiri('HHxX5hA2RK7yI483', 'Razmiri Mask (Gold)', [daily(S.sunburst, 8)], 'Invocare', 'Wrath, once per day: 8th-rank Sunburst, incapacitation against undead', 'Invocare l\'Ira di Razmir, una volta al giorno: Scoppio Solare di rango 8, con il tratto incapacitante contro i non morti'),
    razmiri('Im9gFhIGtTxRJkS2', 'Razmiri Mask (Porcelain)', [daily(S.sunburst, 8), daily(S.manifestation, 10)], 'Invocare',
        "Wrath, once per day: 8th-rank Sunburst, incapacitation against undead; Power of the Living God, once per day: 10th-rank Manifestation, the emulated spell has the incapacitation trait",
        'Invocare l\'Ira di Razmir, una volta al giorno: Scoppio Solare di rango 8, con il tratto incapacitante contro i non morti; Potere del Dio Vivente, una volta al giorno: Manifestazione di rango 10, l\'incantesimo emulato ha il tratto incapacitante'),
    razmiri('eAEZWwzLf6Qr1l0Q', 'Razmiri Mask (Silver)', [], 'Invoca', '', ''),
    item('8htAYiRxpAmVn9uK', 'Ring Of Recalcitrant Wishes', [onceOnly(S.wish, 10)],
        'Activate, once only: Wish, if the ring deems it selfless (otherwise it is not cast and the ring cannot be activated for 24 hours); you are drained 3 either way; after the wish the ring has no powers',
        'Attivazione, una volta sola: Desiderio, se l\'anello lo giudica altruista (altrimenti non viene lanciato e l\'anello non si attiva per 24 ore); in ogni caso sei Risucchiato 3; dopo il desiderio l\'anello non ha più poteri'),
    item('xnnVMQZl4i2NuYVe', 'Ring of Bestial Friendship', [daily(S.charm, 4)],
        'Activate, once per day: 4th-rank Charm on an animal or beast within 30 feet; if it fails or the charm ends, the creature is enraged and attacks you',
        'Attivazione, una volta al giorno: Ammaliamento di rango 4 su un animale o una bestia entro 9 m; se fallisce o l\'ammaliamento finisce, la creatura si infuria e ti attacca'),
    item('wc1T0d1mGSwJallY', 'Ring of Observation (Greater)', [daily(S.invisibility, 4)],
        'once per day: 2nd- or 4th-rank Invisibility on you', 'una volta al giorno: Invisibilità di rango 2 o 4 su di te'),
    item('geXmZMgU7kVbLHIj', 'Ring of Observation (Moderate)', [daily(S.invisibility, 2)],
        'once per day: Invisibility on you', 'una volta al giorno: Invisibilità su di te'),
    item('QVJirPfPdU3S6F7H', 'Shadow Shroud', [daily(S.darkness, 4)],
        'Shroud, once per day: 4th-rank Darkness centered on you', 'Attivazione, una volta al giorno: Oscurità di rango 4 centrata su di te'),
    item('z6eQdPTgSxTLR1Qr', 'Shining Wayfinder', [atWill(S.guidance), daily(S.bless, 1)],
        'Activate: Guidance on you at will; once per day: Bless, the emanation centered on the wayfinder',
        'Attivazione: Guida su di te a volontà; una volta al giorno: Benedire, con l\'emanazione centrata sul Trovastrada'),
    item('9wjpW7vZJw5xA1yG', 'Sigil of the First Clan', [daily(S.command, 1)],
        'Activate, once per day: Command (DC 24)', 'Attivazione, una volta al giorno: Comando (CD 24)', { printedStats: { dc: 24 } }),
    item('nYrOmi22AN0XDtCO', 'Soulfeeding Mask', [daily(S.duplicateFoe, 7), constant(S.seeTheUnseen, 2), constant(S.truesight, 6)],
        'Disgorge Soul, while quickened by Devour Soul (once per day): Duplicate Foe (DC 36) on the creature whose soul it devoured; constant: you see the souls of living and undead creatures within 60 feet as if under See the Unseen and Truesight (only against them)',
        'Rigurgitare l\'Anima, mentre sei Accelerato per Divorare l\'Anima (una volta al giorno): Duplicare il Nemico (CD 36) sulla creatura di cui ha divorato l\'anima; costante: vedi le anime delle creature viventi e non morte entro 18 m come con Vedere l\'Invisibile e Vista Verace (solo contro di loro)',
        { printedStats: { dc: { [S.duplicateFoe]: 36 } } }),
    item('wIAmDPFsRIjKQl1A', 'Soulpiercer', [daily(S.phantomPain, 5)],
        'Grant Mercy, once per day: 5th-rank Phantom Pain (DC 28)', 'Attivazione, una volta al giorno: Dolore Fantasma di rango 5 (CD 28)', { printedStats: { dc: 28 } }),
    item('9ajoltiJ2T60MLAh', 'Soulspeaker', [atWill(S.message)],
        'Activate: Message, stored in the head until the next activation, which repeats it', 'Attivazione: Messaggio, conservato nella testa fino all\'attivazione successiva, che lo ripete'),
    item('N5jtL8lLKW0Yzd8e', "Stage Magician's Cloak", [daily(S.invisibility, 2)],
        '...Now You Don\'t, once per day: 2nd-rank Invisibility on you, and you teleport to a space within 30 feet you can see',
        '...Ora Non Mi Vedi Più, una volta al giorno: Invisibilità di rango 2 su di te, e ti teletrasporti in uno spazio entro 9 m che vedi'),
    item('3b0wleCdaPw3c9UX', 'Sun Sight', [daily(S.blazingBolt, 4)],
        'Activate (1 to 3 actions), once per day: 4th-rank Blazing Bolt from your eyes; it also tries to dispel every illusion on a creature hit (counteract rank 5, +19)',
        'Attivazione (da 1 a 3 azioni), una volta al giorno: Dardo Ardente di rango 4 dagli occhi; prova anche a dissolvere ogni illusione su una creatura colpita (grado di controbilanciamento 5, +19)'),
    item('WW8uv3Nhg56UTZ35', 'Sun Wheel', [atWill(S.shield, 3)],
        'Activate: Shield, preventing 10 damage instead of 5; if the attacker is adjacent you can deal it 2d6 fire (basic Reflex DC 21), but then not again until the next morning',
        'Attivazione: Scudo, che previene 10 danni invece di 5; se chi attacca è adiacente puoi infliggergli 2d6 danni da fuoco (Riflessi base CD 21), ma poi non di nuovo fino al mattino dopo'),
    symbolOfConflict('BHjJpNILf85M2LJE', 'Symbol of Conflict', 1, [S.bane, S.bless], 'Bane or Bless', 'Flagello o Benedire', 18, 8),
    symbolOfConflict('Wtm4JdxeTLQi3zQI', 'Symbol of Conflict (Greater)', 4, [S.bane, S.bless, S.divineWrath, S.cleanseAffliction],
        'Bane, Bless, Divine Wrath or Cleanse Affliction', 'Flagello, Benedire, Ira Divina o Purificare Afflizione', 27, 17),
    symbolOfConflict('C7FeT7eVuwRnLhJy', 'Symbol of Conflict (Major)', 6, [S.bane, S.bless, S.divineWrath, S.cleanseAffliction, S.summonCelestial, S.summonFiend],
        'Bane, Bless, Divine Wrath or Cleanse Affliction, or Summon Celestial if you are holy, Summon Fiend if you are unholy',
        'Flagello, Benedire, Ira Divina o Purificare Afflizione, oppure Evoca Celestiale se sei sacro, Evoca Immondo se sei empio', 38, 28),
    taljjae('ma4BlTSjaMHrQmoz', 'The Grandmother', daily(S.heal, 8), daily(S.breathOfLife, 7), '8th-rank Heal and 7th-rank Breath of Life', 'Guarigione di rango 8 e Respiro di Vita di rango 7'),
    taljjae('d8w28UjKHALM2GNu', 'The Hermit', daily(S.spiritBlast, 8), daily(S.flameStrike, 7), '8th-rank Spirit Blast and 7th-rank Flame Strike', 'Esplosione Spirituale di rango 8 e Colpo di Fiamma di rango 7'),
    taljjae('nbBtszla32wRC1bp', 'The Wanderer', daily(S.airWalk, 7), daily(S.unfetteredMovement, 8), '7th-rank Air Walk and 8th-rank Unfettered Movement', 'Camminare nell\'Aria di rango 7 e Movimento Libero di rango 8'),
    item('KwqN8qNqp3AFwFbn', 'Telekinetic Converters', [atWill(S.telekineticProjectile), atWill(S.telekineticHaul, 5), atWill(S.telekineticManeuver, 5)],
        'Mental Fling: Telekinetic Projectile as an occult cantrip; Mind Over Matter: Telekinetic Haul or Telekinetic Maneuver at 5th rank, spending one of your unexpended 5th-rank spell slots',
        'Lancio Mentale: Proiettile Telecinetico come trucchetto occulto; Mente sulla Materia: Trazione Telecinetica o Manovra Telecinetica di rango 5, spendendo uno dei tuoi slot incantesimo di rango 5 non usati',
        { needsSpellcasting: true }),
    item('c0tITjJAX5nc2xXx', 'Thoughtwhip Claw', [daily(S.mindProbe, 5)],
        'Activate, once per day: Mind Probe (DC 28)', 'Attivazione, una volta al giorno: Sonda Mentale (CD 28)', { printedStats: { dc: 28 } }),
    item('tzoN71erFxQ2HVLl', 'Toshigami Blossom', [daily(S.naturesPathway, 5), hourly(S.soothingBlossoms, 3)],
        "once per day: Nature's Pathway on you (6th rank if you target only cherry trees); once per hour: Soothing Blossoms",
        'una volta al giorno: Sentiero della Natura su di te (di rango 6 se bersagli solo ciliegi); una volta all\'ora: Fiori Lenitivi'),
    tradecraft('ImedbomHGVFtE3D7', 'Tradecraft Tattoo', '', ''),
    tradecraft('0zBuCoOeNkIwi8bj', 'Tradecraft Tattoo (Greater)', '; unlimited duration, it ends when you activate the tattoo again', '; durata illimitata, finisce quando attivi di nuovo il tatuaggio'),
    item('las0qvpBOfYp5yND', 'Trident of the Azarketis', [daily(S.hydraulicTorrent, 5)],
        'Force of the Sea, once per day: 5th-rank Hydraulic Torrent (DC 29)', 'Attivazione, una volta al giorno: Torrente Idraulico di rango 5 (CD 29)', { printedStats: { dc: 29 } }),
    item('jpZWi0zkXM8rVYqW', 'Trident of the Azarketis (Greater)', [daily(S.hydraulicTorrent, 6)],
        'Force of the Sea, once per day: 6th-rank Hydraulic Torrent (DC 31)', 'Attivazione, una volta al giorno: Torrente Idraulico di rango 6 (CD 31)', { printedStats: { dc: 31 } }),
    item('fr2K2wJnSLD0ERpo', 'Unbreakable Heart', [atWill(S.guidance, 0, { useKey: 'gift' }), atWill(S.stabilize, 0, { useKey: 'gift' }), atWill(S.light, 0, { useKey: 'gift' })],
        "when you use heartbond's activity to learn your beloved's state, one gift: Guidance or Stabilize on your beloved, Light on their token (or 5 temporary Hit Points for 10 minutes)",
        'quando usi l\'attività di Legame del Cuore per conoscere lo stato dell\'amato, un dono: Guida o Stabilizzare sull\'amato, Luce sul suo pegno (oppure 5 Punti Ferita temporanei per 10 minuti)'),
    item('hYBZK1kaGPeR85CH', 'Unholy Plate', [daily(S.translocate, 4)],
        'Demonic Slip, once per day: Translocate', 'Scivolata Demoniaca, una volta al giorno: Trasferire'),
    emblem('uU8bqDR4oWITWZNX', 'Lyrune-Quah', S.vanishingTracks, 'Vanishing Tracks', 'Tracce Svanite'),
    emblem('NJRACLvg6ULRMtZB', 'Shadde-Quah', S.cleanseCuisine, 'Cleanse Cuisine', 'Purificare Cucina'),
    emblem('JhSCwXhC3tLhI347', 'Shriikirri-Quah', S.liberatingCommand, 'Liberating Command', 'Comando Liberatorio'),
    emblem('qNMOpzpeQz51vMhf', 'Shundar-Quah', S.thoughtfulGift, 'Thoughtful Gift', 'Dono Premuroso'),
    emblem('bw2RNhvtX1vvHi0y', 'Sklar-Quah', S.concordantChoir, 'Concordant Choir', 'Coro Concorde'),
    emblem('BhSQej6dIZh6wkWC', 'Skoan-Quah', S.ventriloquism, 'Ventriloquism', 'Ventriloquio'),
    emblem('zTR7xbJGFm3oppFA', 'Tamiir-Quah', S.tailwind, 'Tailwind', 'Vento in Poppa'),
    item('LRSIRUERqBAJ1HGT', "Voyager's Pack", [atWill(S.interplanarTeleport, 7, { useKey: 'voyage' }), atWill(S.teleport, 7, { useKey: 'voyage' })],
        'Group Voyage (10 minutes): 7th-rank Interplanar Teleport or Teleport for you and up to four willing creatures tied to the pack; Survival DC 45 check for accuracy',
        'Viaggio di Gruppo (10 minuti): Teletrasporto Interplanare o Teletrasporto di rango 7 per te e fino a quattro creature consenzienti legate allo zaino; prova di Sopravvivenza CD 45 per la precisione'),
    item('zSnvJub3XMlFes1G', "Warden's Signet", [daily(S.oakenResilience, 4)],
        'once per day, when you spend the Focus Point the signet gives you on a ranger warden spell: 4th-rank Oaken Resilience on you',
        'una volta al giorno, quando spendi il Punto Focalizzazione del sigillo per un incantesimo da custode del ranger: Resilienza della Quercia di rango 4 su di te'),
    item('UkEDBhYxHWcTaMTG', 'Warding Tattoo (Wave)', [daily(S.airBubble, 1)],
        'Inked Safeguard, reaction, once per day: +1 status to AC and saves and resistance 2 against the trigger, and Air Bubble',
        'Salvaguardia Incisa, reazione, una volta al giorno: +1 di status alla CA e ai tiri salvezza e resistenza 2 contro l\'innesco, e Bolla d\'Aria'),
    wardrobe('gbDVj8XRLN9OVVjL', 'Wardrobe Stone (Greater)'),
    wardrobe('72gfEUjIcdKVJZg0', 'Wardrobe Stone (Moderate)'),
    item('1LJ0KMAyjwx4iP1Q', "Watcher's Armband", [daily(S.ringOfTruth, 3)], 'once per day', 'una volta al giorno'),
    item('PhjutBgR1egCuHvY', 'Wayfinder of Rescue', [daily(S.heal, 1)],
        'Activate, once per day: the one- or two-action Heal on a creature other than you', 'Attivazione, una volta al giorno: Guarigione a una o due azioni su una creatura diversa da te'),
    item('5dsKAhyjaU6tgaH1', 'Wilderness Weave', [daily(S.speakWithAnimals, 2)],
        'Commune, once per day: Speak with Animals on you', 'Attivazione, una volta al giorno: Parlare con gli Animali su di te'),
    wildwood('uOaFBqnCYWCgyCl6', 'Wildwood Ink', '10 minutes', '10 minuti'),
    wildwood('76FyZmtpHi6OXQ0B', 'Wildwood Ink (Greater)', 'up to 1 hour', 'fino a 1 ora'),
    wildwood('Lwvg9GECyIPsG8Xa', 'Wildwood Ink (Major)', 'up to 8 hours', 'fino a 8 ore'),
    item('aKoMqPDmVzPI7Q20', 'Winged Sandals', [tenMinutes(S.gentleLanding, 1)],
        'automatically, whenever you fall: Gentle Landing on you; not again for 10 minutes',
        'automaticamente, ogni volta che cadi: Atterraggio Dolce su di te; non di nuovo per 10 minuti'),
    item('MxVYT3MDZI00c9N7', 'Yiggite Preacher Snakeskin', [daily(S.humanoidForm, 3)],
        'Change Shape, once per day: 3rd-rank Humanoid Form on you, for 8 hours (or until you fall unconscious or Dismiss it)',
        'Cambiare Forma, una volta al giorno: Forma Umanoide di rango 3 su di te, per 8 ore (o finché non perdi i sensi o la Interrompi)'),
    item('vK05bQ3gPAJvkjMx', "Zuhra's Gloves", [daily(S.weaponStorm, 6, { useKey: 'zuhra' }), daily(S.wallOfMetal, 6, { useKey: 'zuhra' })],
        "Zuhra's Stratagem, once per day, wielding a metal weapon: the GM picks 6th-rank Weapon Storm or Wall of Metal (DC 30); the zuhra makes the spell's choices",
        'Stratagemma dello Zuhra, una volta al giorno, impugnando un\'arma di metallo: il GM sceglie Tempesta di Armi di rango 6 o Muro di Metallo (CD 30); lo zuhra fa le scelte dell\'incantesimo',
        { printedStats: { dc: 30 } }),
];

const capeOfIllumination = (id: string, name: string, rank: number, flash: string, flashIt: string): CastItemDef =>
    item(id, name, [atWill(S.light, rank)],
        `Activate (2 actions): the cape glows as ${ordinal(rank)}-rank Light, Dismissed by activating it again; the blinding flash (${flash}) is not a spell`,
        `Attivazione (2 azioni): il mantello brilla come Luce di rango ${rank}, la Interrompi attivandolo di nuovo; il lampo accecante (${flashIt}) non è un incantesimo`);

const maniacalTrap = 'the effects of a Rune Trap ritual holding the spell; one rune from these rings at a time, and it vanishes if you lose your investiture';
const maniacalTrapIt = 'gli effetti di un rituale Trappola Runica che contiene l\'incantesimo; una sola runa di questi anelli alla volta, e svanisce se perdi l\'investitura';

/** Items whose activation gives «the effects of» a spell (the census's «effect» list) */
const EFFECTS: CastItemDef[] = [
    resonant('f9vNVQ2v45mDI8Xr', 'Aeon Stone (Azure Briolette)', daily(S.voidWarp, 0),
        'Activate (2 actions), once per day: the effects of the arcane cantrip Void Warp', 'Attivazione (2 azioni), una volta al giorno: gli effetti del trucchetto arcano Distorsione del Vuoto'),
    resonant('5SKGqxahAGsJgzRF', 'Aeon Stone (Pearlescent Pyramid)', perMinute(S.seeTheUnseen, 2),
        'Activate (1 action), once per minute: See the Unseen for 1 round', 'Attivazione (1 azione), una volta al minuto: Vedere l\'Invisibile per 1 round'),
    item('bU731I8njNmSAQhQ', 'Aluum Charm', [perRound(S.dominate, 6)],
        'Activate (2 actions), once per round: the effects of Dominate (DC 28) on an aluum of the charm\'s level or lower within 60 feet; one aluum at a time, one controlled by its own charm\'s wearer saves one degree better',
        'Attivazione (2 azioni), una volta per round: gli effetti di Dominare (CD 28) su un aluum di livello pari o inferiore all\'amuleto entro 18 m; un aluum alla volta, quello controllato da chi indossa il suo amuleto ottiene un grado di successo in più',
        { printedStats: { dc: 28 } }),
    item('BW3fGYdirVHuN61r', 'Amaranthine Visage', [atWill(S.vaporForm, 4)],
        'Sublimate Self (2 actions): the effects of Vapor Form for 5 minutes; Eternal Renewal (reaction, once per day, when you would die of dying) also Sublimates you and gives fast healing 20 for 1 minute',
        'Sublimare (2 azioni): gli effetti di Forma di Vapore per 5 minuti; Rinnovo Eterno (reazione, una volta al giorno, quando moriresti per la condizione Morente) ti fa anche Sublimare e ti dà guarigione rapida 20 per 1 minuto'),
    item('9IwSktj0Xj7A2Ruh', 'Anklets of Alacrity', [daily(S.waterWalk, 2)],
        'Activate (1 action), once per day: +20-foot status bonus to all your Speeds and the effects of Water Walk for 10 minutes',
        'Attivazione (1 azione), una volta al giorno: bonus di status di +6 m a tutte le tue Velocità e gli effetti di Camminare sull\'Acqua per 10 minuti'),
    item('y0ngvQ7ArcUuoEHT', 'Blessed Tattoo', [daily(S.protection, 1)],
        'Activate (2 actions), once per day: the effects of Protection on you; as a reaction instead when a demon attacks you or you attempt a save against a demon\'s ability',
        'Attivazione (2 azioni), una volta al giorno: gli effetti di Protezione su di te; oppure come reazione quando un demone ti attacca o tenti un tiro salvezza contro una capacità di un demone'),
    baldric('3TQ9oSETsOHcHRBF', 'Bravery Baldric (Restoration)', hourly(S.restoration, 2), '2nd-rank Restoration', 'Restaurazione di rango 2'),
    baldric('byIihT9MMpTFvyYT', 'Bravery Baldric (Restoration, Greater)', hourly(S.restoration, 4), '4th-rank Restoration', 'Restaurazione di rango 4'),
    capeOfIllumination('HM0uhpM9t97MAABn', 'Cape of Illumination (Lesser)', 1, 'once per day, Fortitude DC 19', 'una volta al giorno, CD 19 su Tempra'),
    capeOfIllumination('vsTtpwdYANxP4EPZ', 'Cape of Illumination (Moderate)', 4, 'once per day, Fortitude DC 25', 'una volta al giorno, CD 25 su Tempra'),
    capeOfIllumination('3Q8nG1JW4FMMJ4l7', 'Cape of Illumination (Greater)', 7, 'once per hour, Fortitude DC 34', 'una volta all\'ora, CD 34 su Tempra'),
    item('hmmDa6LCS22dZT7P', 'Clandestine Cloak', [daily(S.veilOfPrivacy, 3)],
        'Cloak Identity, once per day: the benefits of Veil of Privacy for 1 hour or until you pull the hood down',
        'Celare l\'Identità, una volta al giorno: i benefici di Velo di Riservatezza per 1 ora o finché non abbassi il cappuccio'),
    item('6jRXUXzYKIpm2uNp', 'Clandestine Cloak (Greater)', [daily(S.veilOfPrivacy, 5)],
        'Cloak Identity, once per day: the benefits of 5th-rank Veil of Privacy for 8 hours or until you pull the hood down',
        'Nascondi Identità, una volta al giorno: i benefici di Velo di Riservatezza di rango 5 per 8 ore o finché non abbassi il cappuccio'),
    item('7TnsMvO8tbvKjzzg', 'Cloak of Social Graces (Greater)', [daily(S.heroism, 6)],
        'Overcome Self-Doubt, once per day: you gain the effects of 6th-rank Heroism for 1 minute',
        'Superare l\'Insicurezza, una volta al giorno: ottieni gli effetti di Eroismo di rango 6 per 1 minuto'),
    item('W4BRklZIp5c3Nv77', 'Cloak of Social Graces (Major)', [daily(S.heroism, 9)],
        'Overcome Self-Doubt, once per day: you gain the effects of 9th-rank Heroism for 1 minute',
        'Superare i Propri Dubbi, una volta al giorno: ottieni gli effetti di Eroismo di rango 9 per 1 minuto'),
    item('urneQVi0N613KnwP', 'Coronet of Stars', [daily(S.breathOfLife, 5)],
        'Reaction, once per day, when a living creature within 60 feet would die: the effects of Breath of Life, but it recovers 7d8 Hit Points',
        'Reazione, una volta al giorno, quando una creatura vivente entro 18 m morirebbe: gli effetti di Respiro di Vita, ma recupera 7d8 Punti Ferita'),
    item('1FKDq4Gfev5GObDT', 'Crown of Intellect', [hourly(S.hypercognition, 3)],
        'Search Your Mind (1 action), once per hour: the effects of Hypercognition', 'Cercare nella Tua Mente (1 azione), una volta all\'ora: gli effetti di Ipercognizione'),
    item('rqwmqnCZ0xz7vF1b', 'Dinosaur Boots', [daily(S.enlarge, 2)],
        'Activate (1 action), once per day: the effects of Enlarge for 1 minute, a 1d6 foot unarmed attack, and once during it Trample (basic Reflex DC 27)',
        'Attivazione (1 azione), una volta al giorno: gli effetti di Ingrandire per 1 minuto, un attacco senz\'armi piede da 1d6 e, una volta durante l\'effetto, Calpestare (tiro salvezza base su Riflessi CD 27)'),
    item('6epYSje4gOgYPvK0', 'Dinosaur Boots (Greater)', [daily(S.enlarge, 4)],
        'Activate (1 action), once per day: the effects of 4th-rank Enlarge (Huge if you choose) for 1 minute, a 1d8 foot unarmed attack, and Trample (basic Reflex DC 27)',
        'Attivazione (1 azione), una volta al giorno: gli effetti di Ingrandire di rango 4 (Enorme se vuoi) per 1 minuto, un attacco senz\'armi piede da 1d8 e Calpestare (tiro salvezza base su Riflessi CD 27)'),
    item('38O6OrDAFq8K6buR', 'Dragon Pearl (Draconic Codex)', [daily(S.containment, 8)],
        'Pearlescent Shell (1 action), once per day: you are affected by 8th-rank Containment, with resistance 15 to one damage type tied to the pearl\'s dragon',
        'Guscio Perlaceo (1 azione), una volta al giorno: sei influenzato da Contenimento di rango 8, con resistenza 15 a un tipo di danno legato al drago della perla'),
    item('pHeqYb5gTSUSmW0j', 'Dweomerweave Robe', [daily(S.illusoryDisguise, 1)],
        'Activate (1 minute), once per day: the effects of Illusory Disguise only on the robe, which looks like a garment of your choice until the next activation',
        'Attivazione (1 minuto), una volta al giorno: gli effetti di Travestimento Illusorio solo sulla veste, che sembra un abito a tua scelta fino all\'attivazione successiva'),
    item('wdnQb4WoO0ghkCeP', 'Energy Robe of Cold', [daily(S.waterWalk, 2)],
        'Activate (2 actions), once per day: the effects of Water Walk for 1 minute', 'Attivazione (2 azioni), una volta al giorno: gli effetti di Camminare sull\'Acqua per 1 minuto'),
    item('tqgCxayEMsUxb1PV', 'Enveloping Light', [daily(S.light, 1)],
        'Activate (2 actions), once per day: for 5 rounds you glow with 1st-rank Light and regain 1d4 Hit Points at the end of each of your turns',
        'Attivazione (2 azioni), una volta al giorno: per 5 round brilli con Luce di rango 1 e recuperi 1d4 Punti Ferita alla fine di ogni tuo turno'),
    item('3x7YAs6nos79Dpt7', 'Enveloping Light (Greater)', [daily(S.light, 4)],
        'Activate (2 actions), once per day: for 5 rounds you glow with 4th-rank Light and regain 2d8 Hit Points at the end of each of your turns',
        'Attivazione (2 azioni), una volta al giorno: per 5 round brilli con Luce di rango 4 e recuperi 2d8 Punti Ferita alla fine di ogni tuo turno'),
    item('TJsmB2aHk9Yogqup', 'Fungal Armor', [daily(S.vaporForm, 4)],
        'Reaction, once per day, when a melee, ranged or spell attack hits you: it misses, and you gain the benefits of Vapor Form for 1 minute; breathing creatures starting their turn within 10 feet take 6d8 poison (basic Fortitude DC 35)',
        'Reazione, una volta al giorno, quando un attacco in mischia, a distanza o con incantesimo ti colpisce: ti manca, e ottieni i benefici di Forma di Vapore per 1 minuto; le creature che respirano e iniziano il turno entro 3 m subiscono 6d8 danni da veleno (tiro salvezza base su Tempra CD 35)'),
    item('CmGfVmuUH1VGISPr', 'Ghastly Cauldron', [daily(S.restoration, 4)],
        'Activate (3 actions), once per day, after boiling the ingredients for 1 hour: 10 meals; an undead eating one regains 5d8 Hit Points and gets the benefits of 4th-rank Restoration you choose, a living creature takes 5d8 void (basic Fortitude DC 27)',
        'Attivazione (3 azioni), una volta al giorno, dopo aver fatto bollire gli ingredienti per 1 ora: 10 pasti; un non morto che ne mangia uno recupera 5d8 Punti Ferita e ottiene i benefici di Restaurazione di rango 4 a tua scelta, una creatura vivente subisce 5d8 danni da vuoto (tiro salvezza base su Tempra CD 27)'),
    item('enPo1dPzSQaybAfF', 'Guardian Aluum Charm', [daily(S.dominate, 6)],
        'Activate (2 actions), once per day: the effects of Dominate (DC 28) on an aluum of level 13 or lower within 60 feet; one aluum at a time, one controlled by its own charm\'s wearer saves one degree better',
        'Attivazione (2 azioni), una volta al giorno: gli effetti di Dominare (CD 28) su un aluum di livello 13 o inferiore entro 18 m; un aluum alla volta, quello controllato da chi indossa il suo amuleto ottiene un grado di successo in più',
        { printedStats: { dc: 28 } }),
    item('hjfoSyfsGSTLpPMr', 'Headwrap of Wisdom', [daily(S.augury, 2)],
        'Consider the Consequences (1 action), once per day: the effects of Augury, the answer coming from your instincts',
        'Considera le Conseguenze (1 azione), una volta al giorno: gli effetti di Auspicio, con la risposta che viene dal tuo istinto'),
    item('SMruq5revpHcKDdt', 'Highhelm Stronghold Plate', [daily(S.wallOfStone, 5)],
        'Activate (3 actions), once per day: the armor becomes a Wall of Stone for up to 10 minutes or until you Dismiss it; meanwhile you lose the armor\'s benefits',
        'Attivazione (3 azioni), una volta al giorno: l\'armatura diventa un Muro di Pietra per un massimo di 10 minuti o finché non lo Interrompi; nel frattempo perdi i benefici dell\'armatura'),
    item('o5jn0wvPaSh65p3J', 'Hummingbird Wayfinder', [hourly(S.scoutingEye, 5)],
        'Activate (2 actions), once per hour: the wayfinder becomes a hummingbird with the effects of Scouting Eye; you can activate its aeon stone as if you held it',
        'Attivazione (2 azioni), una volta all\'ora: il Trovastrada diventa un colibrì con gli effetti di Occhio Esploratore; puoi attivare la sua pietra dell\'eone come se l\'avessi addosso'),
    item('r4g3mb0iK2oXXDfq', 'Hydration Cloak', [daily(S.waterWalk, 2)],
        'Pull Hood, once per day: the effects of 2nd-rank Water Walk until you pull the hood down, up to 10 minutes',
        'Tirare il Cappuccio, una volta al giorno: gli effetti di Camminare sull\'Acqua di rango 2 finché non abbassi il cappuccio, fino a 10 minuti'),
    item('V9iVPhIk980GT6A2', 'Inexplicable Apparatus', [daily(S.mending, 3)],
        'Inexplicable Patch, once per day: an item within 5 feet is repaired as by 3rd-rank Mending, for 10 minutes unless you Repair it first',
        'Rattoppo Inesplicabile, una volta al giorno: un oggetto entro 1,5 m viene riparato come da Riparazione di rango 3, per 10 minuti se prima non lo Ripari'),
    item('h96LHhdZhVYnjcYA', 'Key to the Stomach', [daily(S.cleanseAffliction, 5)],
        'Iron Gut, once per day: you are affected by 5th-rank Cleanse Affliction against a poison (counteract modifier +15)',
        'Stomaco di Ferro, una volta al giorno: sei influenzato da Purificare Afflizione di rango 5 contro un veleno (modificatore di controbilanciamento +15)'),
    item('9cK0QVSjNd8tQtiQ', 'Knapsack of Halflingkind (Greater)', [daily(S.translocate, 5)],
        'fifth compartment, once per day: a portal on the ground; the first creature to Step in is moved as by 5th-rank Translocate, taking the knapsack along',
        'quinto scomparto, una volta al giorno: un portale a terra; la prima creatura che vi entra con un Passo viene spostata come da Trasferire di rango 5, portando con sé lo zaino'),
    item('xS7hRZp6jI8jIga4', 'Mala Beads of Foresight', [hourly(S.augury, 2)],
        'Activate (free action), once per hour, right after you Refocus by meditating: you are affected by Augury',
        'Attivazione (azione gratuita), una volta all\'ora, subito dopo aver Rifocalizzato meditando: sei influenzato da Auspicio'),
    item('AHkmoVr1NSFytJwp', "Merchant's Guile", [atWill(S.detectMagic, 1)],
        'Activate (3 actions): the effects of 1st-rank Detect Magic only on the item you handle', 'Attivazione (3 azioni): gli effetti di Individuazione del Magico di rango 1 solo sull\'oggetto che maneggi'),
    // Lithic Carapace (the mantle's other activation) is a battle form, not a spell: Form tab (data/itemBattleFormDefs.ts, utils/itemBattleForms.ts)
    item('TDDdCLR4XAfPdGZ0', 'Monolith Mantle', [daily(S.command, 5)],
        'Protocol Override, once per day: 5th-rank Command (Will DC 37) on nearby constructs, mindless ones too, with a -2 circumstance penalty to their saves; Lithic Carapace is in the Form tab',
        'Annullamento del Protocollo, una volta al giorno: Comando di rango 5 (CD 37 su Volontà) sui costrutti vicini, anche quelli privi di mente, con penalità di circostanza -2 ai loro tiri salvezza; il Carapace Litico è nella linguetta Forma',
        { printedStats: { dc: 37 } }),
    item('02tDGgtZMH2zmmJ0', 'Monolith Mantle (Greater)', [daily(S.command, 5)],
        'Protocol Override, once per day: 5th-rank Command (Will DC 37) on nearby constructs, mindless ones too, with a -2 circumstance penalty to their saves; Lithic Carapace is in the Form tab',
        'Annullamento del Protocollo, una volta al giorno: Comando di rango 5 (CD 37 su Volontà) sui costrutti vicini, anche quelli privi di mente, con penalità di circostanza -2 ai loro tiri salvezza; il Carapace Litico è nella linguetta Forma',
        { printedStats: { dc: 37 } }),
    item('l5aps7Qfc0lB0LYX', 'Noppera-Bo Hood', [daily(S.illusoryDisguise, 1)],
        'Another Face, once per day: the effects of 1st-rank Illusory Disguise, as a morph effect instead of an illusion',
        'Un Altro Volto, una volta al giorno: gli effetti di Travestimento Illusorio di rango 1, come effetto di metamorfosi invece che di illusione'),
    item('VPjzEstF31PFSnyG', 'Open Mind', [hourly(S.hypercognition, 3)],
        'Activate (1 action), once per hour: the effects of Hypercognition', 'Attivazione (1 azione), una volta all\'ora: gli effetti di Ipercognizione'),
    item('pPl2b7fqfB6dyQwf', 'Phylactery of Faithfulness', [daily(S.augury, 2)],
        'Activate (1 action), once per day, only if you worship its deity: the effects of Augury', 'Attivazione (1 azione), una volta al giorno, solo se veneri la sua divinità: gli effetti di Auspicio'),
    item('hrG2w4IfF1QZhSzw', 'Phylactery of Faithfulness (Greater)', [thirtyMinutes(S.augury, 2)],
        'Activate (1 action), once every 30 minutes, only if you worship its deity: the effects of Augury', 'Attivazione (1 azione), una volta ogni 30 minuti, solo se veneri la sua divinità: gli effetti di Auspicio'),
    item('630xJ5zceXFXiTi2', 'Prismatic Plate', [daily(S.chromaticWall, 7)],
        'Activate (2 actions), once per day: for 1 minute a field of seven colors around you, each with the effect of a 7th-rank Chromatic Wall color, used up once (counteract modifier +27)',
        'Attivazione (2 azioni), una volta al giorno: per 1 minuto un campo di sette colori attorno a te, ognuno con l\'effetto di un colore di Muro Cromatico di rango 7, che si consuma una volta (modificatore di controbilanciamento +27)'),
    item('maHPPEwKK2NxbMoV', 'Raven Band', [daily(S.speakWithAnimals, 2)],
        'Activate (1 action), once per day: the effects of Speak with Animals, only with birds', 'Attivazione (1 azione), una volta al giorno: gli effetti di Parlare con gli Animali, solo con gli uccelli'),
    item('nLvP7U50hLqz26Uy', 'Ring of Maniacal Devices', [daily(S.fireball, 3)],
        `Fireball Trap (10 minutes), once per day: Fireball, through ${maniacalTrap}`,
        `Trappola Infuocata (10 minuti), una volta al giorno: Palla di Fuoco, tramite ${maniacalTrapIt}`),
    item('Wkm2VYPsfGjWBtQe', 'Ring of Maniacal Devices (Greater)', [daily(S.howlingBlizzard, 7, { useKey: 'trap' }), daily(S.fireball, 7, { useKey: 'trap' })],
        `Fireball Trap (10 minutes), once per day: 7th-rank Howling Blizzard or Fireball, through ${maniacalTrap}`,
        `Trappola della Palla di Fuoco (10 minuti), una volta al giorno: Bufera Ululante o Palla di Fuoco di rango 7, tramite ${maniacalTrapIt}`),
    item('Ivqd84dkWA8DW8YJ', 'Ring of Spell Turning', [daily(S.spellTurning, 8, { rankPool: 9 })],
        'Reaction, when a spell targets you: the effects of 8th-rank Spell Turning (counteract modifier +35); at most 9 spell ranks reflected per day, an attempt over the limit fails and does not count',
        'Reazione, quando un incantesimo ti prende come bersaglio: gli effetti di Deviazione Magica di rango 8 (modificatore di controbilanciamento +35); al massimo 9 ranghi di incantesimi deviati al giorno, un tentativo oltre il limite fallisce e non conta'),
    item('KFfM3Y8SbhdxpbQI', 'Robe of Eyes', [atWill(S.scoutingEye, 5)],
        'Activate (1 action): an eye from the robe floats away with the effects of 5th-rank Scouting Eye, Sustained like the spell (2nd-rank See the Unseen is constant)',
        'Attivazione (1 azione): un occhio della veste vola via con gli effetti di Occhio Esploratore di rango 5, Mantenuto come l\'incantesimo (Vedere l\'Invisibile di rango 2 è costante)'),
    item('bQ68sHmEATwgmiyN', 'Sash of Books', [daily(S.foresight, 9)],
        'Activate (2 actions), once per day: the effects of Foresight', 'Attivazione (2 azioni), una volta al giorno: gli effetti di Preveggenza'),
    item('x4l3JjePzROLDSK6', 'Spectacles of Understanding', [daily(S.translate, 2)],
        'Activate (1 action), once per day: the effects of 2nd-rank Translate for 1 hour, on every language you see (not one you hear)',
        'Attivazione (1 azione), una volta al giorno: gli effetti di Tradurre di rango 2 per 1 ora, su tutte le lingue che vedi (non su quelle che senti)'),
    item('ZKFmyG9fIoQWIrql', 'Spectacles of Understanding (Greater)', [daily(S.translate, 2)],
        'Activate (1 action), once per day: the effects of 2nd-rank Translate until you fold the spectacles or stop investing them, on every language you see (not one you hear)',
        'Attivazione (1 azione), una volta al giorno: gli effetti di Tradurre di rango 2 finché non ripieghi gli occhiali o smetti di investirli, su tutte le lingue che vedi (non su quelle che senti)'),
    item('7MTjAlCVVLsNFo7w', 'Third Eye', [daily(S.truesight, 8), constant(S.detectMagic, 9)],
        'Truesight (2 actions), once per day: the effects of 8th-rank Truesight (you always see magic auras as 9th-rank Detect Magic)',
        'Vista Verace (2 azioni), una volta al giorno: gli effetti di Vista Verace di rango 8 (vedi sempre le aure magiche come Individuazione del Magico di rango 9)'),
    // fix-investiti-2: effetti costanti mentre l'oggetto è investito (prima in `excluded`)
    item('8NgA4PFFXZPZ9SSg', 'Boots of Elvenkind (Greater)', [{ ...constant(S.vanishingTracks, 1), onlyWith: ELVEN_CLOAKS }],
        'Constant, only in forest environments and while you also wear a cloak of elvenkind: the effects of Vanishing Tracks (DC 30)',
        'Costante, solo nelle foreste e se indossi anche un Mantello Elfico: gli effetti di Tracce Svanite (CD 30)', { printedStats: { dc: 30 } }),
    item('zPSImy0ENQjnRJNs', 'Forgotten Shell', [constant(S.veilOfPrivacy, 3)],
        'Constant, while you wear the armor: the benefits of Veil of Privacy', 'Costante, mentre indossi l\'armatura: i benefici di Velo di Riservatezza'),
    item('SCkQb4QdFWkATiby', 'Vanishing Wayfinder', [daily(S.invisibility, 2)],
        'Activate (2 actions), once per day: the effects of 2nd-rank Invisibility for 5 minutes', 'Attivazione (2 azioni), una volta al giorno: gli effetti di Invisibilità di rango 2 per 5 minuti'),
    item('1r6StS0irdvi5JHY', "Ventriloquist's Ring", [daily(S.ventriloquism, 1)],
        'Throw Voice, once per day: the effects of Ventriloquism (Perception DC 19)', 'Voce Ventriloqua, una volta al giorno: gli effetti di Ventriloquio (CD 19 su Percezione)',
        { printedStats: { dc: 19 } }),
    item('dolBtAdB5lpQpQpp', "Ventriloquist's Ring (Greater)", [atWill(S.ventriloquism, 2)],
        'Throw Voice, any number of times per day: the effects of 2nd-rank Ventriloquism (Perception DC 27)', 'Voce Ventriloqua, quante volte vuoi al giorno: gli effetti di Ventriloquio di rango 2 (CD 27 su Percezione)',
        { printedStats: { dc: 27 } }),
    item('9k7X59AB8yDlIJ4s', 'Wardrobe Stone (Lesser)', [atWill(S.illusoryDisguise, 1)],
        'Activate (1 minute): the effects of Illusory Disguise, only to show the outfit you chose, ending when you stop holding the stone',
        'Attivazione (1 minuto): gli effetti di Travestimento Illusorio, solo per mostrare l\'abito che hai scelto, finché tieni in mano la pietra'),
    item('gbwr57aT9ou8yKWT', 'Wayfinder', [atWill(S.light, 1)],
        'Light (1 action): the wayfinder is targeted by 1st-rank Light', 'Luce (1 azione): il Trovastrada è bersaglio di Luce di rango 1'),
    item('sKyJDfHdKacfbNOG', 'Whisper of the First Lie', [onceOnly(S.fabricatedTruth, 10)],
        'Release the Lie (3 actions), once only: the effects of Fabricated Truth (DC 47); the vial is then empty for good',
        'Rilascia la Menzogna (3 azioni), una volta sola: gli effetti di Verità Fabbricata (CD 47); poi la fiala resta vuota per sempre',
        { printedStats: { dc: 47 } }),
];

/**
 * Wayfinder variants that keep the Wayfinder's own functions («In addition to the effects of a Wayfinder», «the usual functions of a Wayfinder»,
 * «As a standard Wayfinder», «works just like a regular Wayfinder»): they also have its Light activation, taken from the Wayfinder's entry above
 * (same rank, frequency and note, whatever they become). Not the Shining Wayfinder («instead of an activation to cast light»), the Archaic Wayfinder
 * (a compass holding one cantrip), the Razmiri Wayfinder (a compass, not invested) nor the Wayfinderfinder (it «does not function as a compass»).
 */
const WAYFINDER_VARIANTS: Record<string, string> = {
    o5jn0wvPaSh65p3J: 'Hummingbird Wayfinder',
    SCkQb4QdFWkATiby: 'Vanishing Wayfinder',
    PhjutBgR1egCuHvY: 'Wayfinder of Rescue',
    SMBPvsZH7yAsGSQa: 'Elemental Wayfinder (Air)',
    PMmJ47MLUXAWmXFg: 'Elemental Wayfinder (Earth)',
    JhDhFq2JGBGR2lwb: 'Elemental Wayfinder (Fire)',
    QZliTmapMRrEJ6q8: 'Elemental Wayfinder (Water)',
    // no activation that casts: the Light row is their only one
    LDVqBvMNNcRBucW1: 'Bi-Resonant Wayfinder',
    KlkPJgiCiHpuyNpv: 'Chronicler Wayfinder',
    XLGJ1bLhMtP1jc2w: 'Fashionable Wayfinder',
    sRpA9sGZe1P0EERB: 'Homeward Wayfinder',
};
const WAYFINDER_ID = 'gbwr57aT9ou8yKWT';

function withWayfinderLight(list: CastItemDef[]): CastItemDef[] {
    const base = list.find(i => i.id === WAYFINDER_ID)!;
    // the variant's text does not write the Light: the guard reads it in the Wayfinder's
    const wayfinder = { ...base, casts: base.casts.map(c => ({ ...c, textFromItem: WAYFINDER_ID })) as CastItemDef['casts'] };
    const joined = list.map(i => (WAYFINDER_VARIANTS[i.id]
        ? { ...i, casts: [...i.casts, ...wayfinder.casts] as CastItemDef['casts'], note: `${i.note}; ${wayfinder.note}`, noteIt: `${i.noteIt}; ${wayfinder.noteIt}` }
        : i));
    const own = Object.entries(WAYFINDER_VARIANTS).filter(([id]) => !list.some(i => i.id === id)).map(([id, name]) => ({ ...wayfinder, id, name }));
    return [...joined, ...own];
}

export const INVESTED: ItemSpellCategory = {
    items: withWayfinderLight([...ITEMS, ...EFFECTS]),
    excluded: {
        'Boots of Dancing': 'curse: the boots cast Uncontrollable Dance on you, the wearer never chooses it',
        'Compass of Transpositional Awareness': 'names Translocate only as an example of a teleportation the compass tracks; it casts nothing',
        'Handkerchief of Disagreeable Disguise': 'curse: the disguise always works against your intent, it is not a spell the player casts for its effect',
        'Handkerchief of Disagreeable Disguise (Greater)': 'curse: the disguise always works against your intent, it is not a spell the player casts for its effect',
        'Lost Ember': 'the entity holding the contract takes your memories («functions as a casting of Rewrite Memory» on you); the item\'s own activation casts nothing',
        'Oracular Hag Eye': 'only a hag who casts Augury benefits; the wearer gets nothing from it',
        'Robe of Feathers Fall': 'names Gentle Landing only to tell the joke of a failed enchantment; the robe casts nothing (April Fools item)',
        'Sihedron Medallion': 'Scrying is what an ancient runelord casts on the wearer, Peaceful Rest only a comparison; Bolster Flesh casts no spell',
        'Sihedron Medallion (Greater)': 'Scrying is what an ancient runelord casts on the wearer, Peaceful Rest only a comparison; Bolster Flesh casts no spell',
        'Sihedron Medallion (Major)': 'Scrying is what an ancient runelord casts on the wearer, Peaceful Rest only a comparison; Bolster Flesh casts no spell',
        // «effects of» items with nothing to activate
        'Barding of the Zephyr': 'Gentle Landing is a constant effect on the companion when it falls; Take Flight gives a fly Speed, no spell',
        'Collar of Inconspicuousness': 'Pest Form goes on the animal companion that wears and invests the collar: a row would put the form in the character\'s Form tab (excluded for the same reason in spellGrantingItemsForms.census)',
        'Bloodknuckles':'Disguise Magic is a constant effect on the wraps when you invest them; the activation gives temporary Hit Points, no spell',
        'Grave Gown': 'Peaceful Rest affects your corpse if you die wearing it; In Memoriam heals your allies, no spell',
        'Grave Gown (Greater)': 'Peaceful Rest affects your corpse if you die wearing it; In Memoriam heals your allies, no spell',
        'Grave Gown (Major)': 'Peaceful Rest affects your corpse if you die wearing it; In Memoriam heals your allies, no spell',
        ...Object.fromEntries(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].map(n => [`Necklace of Fireballs ${n}`,
            'each bead is a thrown object, with its own printed damage (4d6 to 18d6) that is no Fireball rank: a spell row would roll the wrong dice'])),
        "Pathfinder's Pouch": 'Disguise Magic is a constant effect on the pouch; the activation switches its space, no spell',
        'Spotless Spats': 'the outfit is cleaned automatically every 10 minutes «as if by» Prestidigitation: nothing to activate',
    },
    otherCasts: {},
    notRows: {
        'Ring of Maniacal Devices → Rune Trap': 'the ritual is only the vessel of the trap: the row is the spell held in the rune, rolled when it triggers',
        'Ring of Maniacal Devices (Greater) → Rune Trap': 'the ritual is only the vessel of the trap: the rows are the spells held in the rune, rolled when it triggers',
        'Robe of Eyes → See the Unseen': 'a constant effect of the robe, nothing is cast: it is the see-invisibility sense of the sheet (data/itemConstantSenses.ts)',
    },
    noRankInText: [
        // fix-investiti-2: prima in checkedByHand per il periodo, che ora il lettore legge (minute, round, 30min)
        'Blast Foot (Greater) → Jump',
        'Aeon Stone (Pearlescent Pyramid) → See the Unseen',
        'Aluum Charm → Dominate',
        'Phylactery of Faithfulness (Greater) → Augury',
        // fix-investiti-2: effetti costanti senza rango scritto (il minimo)
        'Elemental Wayfinder (Water) → Water Breathing',
        'Boots of Elvenkind (Greater) → Vanishing Tracks',
        'Aeon Stone (Cymophane Cabochon) → See the Unseen',
        'Aeon Stone (Envisioning) → Translate',
        'Aeon Stone (Formulating) → Phantasmal Minion',
        'Aeon Stone (Nourishing) → Air Bubble',
        'Aeon Stone (Repairing) → Mending',
        "Amulet of Kinship's Strength → Strength of Mind",
        'Arcane Scroll Case of Simplicity → Alarm',
        'Arcane Scroll Case of Simplicity → Phantasmal Minion',
        "Archivist's Gaze → See the Unseen",
        'Barbed Vest → Spiritual Weapon',
        'Bewitching Bloom (White Poppy) → Calm',
        'Bewitching Bloom (White Poppy) → Sanctuary',
        'Blast Foot → Jump',
        'Bravery Baldric (Fleet) → Fleet Step',
        'Bravery Baldric (Flight) → Fly',
        'Bravery Baldric (Haste) → Haste',
        'Bravery Baldric (Stone) → Mountain Resilience',
        'Canopy Bulwark → Haste',
        'Cape of Grand Entrances → Enthrall',
        'Cape of the Open Sky → Gentle Landing',
        'Cauldron of Nightmares → Duplicate Foe',
        'Cloak of Social Graces → Heroism',
        "Crooner's Cravat → Enthrall",
        "Crooner's Cravat → Subconscious Suggestion",
        'Crown of the Kobold King → Nightmare',
        'Cryolite Eye → See the Unseen',
        'Demon Mask → Fear',
        'Divine Scroll Case of Simplicity → Heal',
        'Divine Scroll Case of Simplicity → Cleanse Cuisine',
        'Eye of the Unseen → See the Unseen',
        'Faith Tattoo → Harm',
        'Faith Tattoo → Heal',
        'Fiendish Teleportation → Translocate',
        'Frost Furs → Wall of Ice',
        'Gaze of Eternity → Spirit Sense',
        'Grasp of Droskar → Enfeeble',
        'Grisly Brigandine → Fear',
        'Harmonic Hauberk → Lingering Composition',
        'Helm of the Tides → Control Water',
        'Illicit Knowledge → Hypercognition',
        'Lazybones Pendant → Phantasmal Minion',
        'Locket of Sealed Nightmares → Weird',
        'Majordomo Torc → Befitting Attire',
        'Malefic Mirror → Scrying',
        'Mask of the Mantis → Darkvision',
        'Mask of the Mantis → See the Unseen',
        'Mask of the Mantis (Major) → Pinpoint',
        "Miogimo's Mask → Crisis of Faith",
        "Miogimo's Mask → Talking Corpse",
        'Nosoi Charm → Sending',
        'Nosoi Charm (Greater) → Sending',
        'Occult Scroll Case of Simplicity → Illusory Disguise',
        'Occult Scroll Case of Simplicity → Soothe',
        'Ochre Fulcrum Lens → Wave of Despair',
        "Pathfinder's Mentor → Wanderer's Guide",
        'Phantom Shroud → Ethereal Jaunt',
        "Pit's Protection → Diabolical Mantle",
        'Primal Scroll Case of Simplicity → Tailwind',
        'Primal Scroll Case of Simplicity → Vanishing Tracks',
        'Razmiri Mask (Gold) → Cleanse Affliction',
        'Razmiri Mask (Porcelain) → Cleanse Affliction',
        'Razmiri Mask (Silver) → Cleanse Affliction',
        'Ring of Observation (Moderate) → Invisibility',
        'Shining Wayfinder → Bless',
        'Symbol of Conflict → Bane',
        'Symbol of Conflict → Bless',
        'Symbol of Conflict (Greater) → Divine Wrath',
        'Telekinetic Converters → Telekinetic Haul',
        'Thoughtwhip Claw → Mind Probe',
        "Toshigami Blossom → Nature's Pathway",
        'Toshigami Blossom → Soothing Blossoms',
        'Unholy Plate → Translocate',
        'Unifying Emblem (Lyrune-Quah) → Vanishing Tracks',
        'Unifying Emblem (Shadde-Quah) → Cleanse Cuisine',
        'Unifying Emblem (Shriikirri-Quah) → Liberating Command',
        'Unifying Emblem (Shundar-Quah) → Thoughtful Gift',
        'Unifying Emblem (Sklar-Quah) → Concordant Choir',
        'Unifying Emblem (Skoan-Quah) → Ventriloquism',
        'Unifying Emblem (Tamiir-Quah) → Tailwind',
        'Warding Tattoo (Wave) → Air Bubble',
        'Wardrobe Stone (Greater) → Illusory Disguise',
        'Wardrobe Stone (Greater) → Scouting Eye',
        'Wardrobe Stone (Moderate) → Illusory Disguise',
        'Wardrobe Stone (Moderate) → Scouting Eye',
        "Watcher's Armband → Ring of Truth",
        'Wilderness Weave → Speak with Animals',
        "Zuhra's Gloves → Wall of Metal",
        // «effects of» items
        'Amaranthine Visage → Vapor Form',
        'Anklets of Alacrity → Water Walk',
        'Blessed Tattoo → Protection',
        'Clandestine Cloak → Veil of Privacy',
        'Coronet of Stars → Breath of Life',
        'Crown of Intellect → Hypercognition',
        'Dinosaur Boots → Enlarge',
        'Energy Robe of Cold → Water Walk',
        'Fungal Armor → Vapor Form',
        'Guardian Aluum Charm → Dominate',
        'Headwrap of Wisdom → Augury',
        'Highhelm Stronghold Plate → Wall of Stone',
        'Hummingbird Wayfinder → Scouting Eye',
        'Mala Beads of Foresight → Augury',
        'Open Mind → Hypercognition',
        'Phylactery of Faithfulness → Augury',
        'Raven Band → Speak with Animals',
        'Ring of Maniacal Devices → Fireball',
        'Sash of Books → Foresight',
        "Ventriloquist's Ring → Ventriloquism",
        'Wardrobe Stone (Lesser) → Illusory Disguise',
    ],
    checkedByHand: {
        'Breastplate of the Mountain → Regenerate': 'the link reads «Regeneration», so the reader does not find the spell: «Frequency once per day … cast a 7th-rank Regenerate»',
        'Broken Tusk Pendant (Greater) → Dominate': 'the reaction is once per hour, the Dominate that follows it «Once per day»; no rank stated (6th, the lowest)',
        'Cauldron of Nightmares → Nightmare': 'the weekly activation also names the nightmares: Nightmare itself is «Frequency once per day», no rank stated (4th, the lowest)',
        'Elemental Wayfinder (Air) → Lightning Bolt': 'the last activation block also holds Gentle Landing «once every 10 minutes»: Lightning Bolt is «Frequency once per day»',
        'Forgotten Shell → Veil of Privacy': '«While wearing the armor, you gain the benefits of a Veil of Privacy spell»: always on, without the word «constant»; no rank stated (3rd, the lowest)',
        'Soulfeeding Mask → See the Unseen': '«Wearing a soulfeeding mask allows you to see others\' souls … as if under the effects of See the Unseen»: always on, only against living or undead creatures; no rank stated (2nd)',
        'Soulfeeding Mask → Truesight': '«… and Truesight (but only against living or undead creatures)»: always on while worn; no rank stated (6th, the lowest)',
        'Elemental Wayfinder (Air) → Gentle Landing': '«once every 10 minutes», read with the daily Lightning Bolt above it; no rank stated (1st, the lowest)',
        'Faith Tattoo (Greater) → Heal': '«a 3rd-rank harm, heal»: the rank applies to both',
        'Faith Tattoo (Major) → Heal': '«a 5th-rank harm, heal»: the rank applies to both',
        'Faith Tattoo (True) → Heal': '«a 7th-rank harm, heal»: the rank applies to both',
        'Ka Stone → Enlarge': '«a number of times each day equal to the number of class feats you have from the Living Monolith archetype»: the sheet does not count them, at will with the limit in the note; no rank stated (2nd)',
        'Locket of Sealed Nightmares → Hallucination': '«cast one of the following spells at 9th rank (DC 41)»',
        'Locket of Sealed Nightmares → Sleep': '«cast one of the following spells at 9th rank (DC 41)»',
        'Mask of the Mantis (Greater) → See the Unseen': '«either a 5th-rank darkvision or see the unseen»: the rank applies to both',
        'Mask of the Mantis (Major) → See the Unseen': '«either a 5th-rank darkvision or see the unseen»: the rank applies to both',
        'Ring Of Recalcitrant Wishes → Wish': 'one wish ever, then the ring has no powers (a refusal locks it for 24 hours): one use ever (once), the rest does not give it back',
        'Sun Wheel → Shield': '«prevent 10 damage instead of 5»: Hardness 10 is Shield at 3rd rank; no rank written',
        'Soulfeeding Mask → Duplicate Foe': 'Disgorge Soul needs the quickened condition of Devour Soul, which is «Frequency once per day»; no rank stated (7th)',
        'Symbol of Conflict (Greater) → Bless': '«casts 4th-rank bane, bless, divine wrath, or cleanse affliction»: the rank applies to all four',
        'Symbol of Conflict (Greater) → Cleanse Affliction': '«casts 4th-rank bane, bless, divine wrath, or cleanse affliction»: the rank applies to all four',
        'Symbol of Conflict (Major) → Bless': '«casts 6th-rank bane, bless, divine wrath, or cleanse affliction»: the rank applies to all four',
        'Symbol of Conflict (Major) → Divine Wrath': '«casts 6th-rank bane, bless, divine wrath, or cleanse affliction»: the rank applies to all four',
        'Symbol of Conflict (Major) → Cleanse Affliction': '«casts 6th-rank bane, bless, divine wrath, or cleanse affliction»: the rank applies to all four',
        'Tradecraft Tattoo → Creation': '«whether the spell is 4th or 5th rank»: registered at the higher, the note gives the choice',
        'Tradecraft Tattoo (Greater) → Creation': '«whether the spell is 4th or 5th rank»: registered at the higher, the note gives the choice',
        "Voyager's Pack → Teleport": '«a 7th-rank interplanar teleport or teleport spell»: the rank applies to both',
        'Wildwood Ink → One with Plants': '«Frequency once per day»; «multiple times each day» only if you recharge it with your own One with Plants; no rank stated (2nd)',
        'Wildwood Ink (Greater) → One with Plants': '«Frequency once per day»; «multiple times each day» only if you recharge it with your own One with Plants; no rank stated (2nd)',
        'Wildwood Ink (Major) → One with Plants': '«Frequency once per day»; «multiple times each day» only if you recharge it with your own One with Plants; no rank stated (2nd)',
        'Winged Sandals → Gentle Landing': '«This benefit can\'t trigger again for 10 minutes»; no rank stated (1st)',
        'Aeon Stone (Crescent) → Forbidding Ward': 'the reader takes «once per day» from the Moonbeam activation above; the resonant cantrip has no limit',
        'Aeon Stone (Lavender and Green Ellipsoid) → Dispel Magic': '«functions as a pale lavender ellipsoid»: its reaction is once per day (Pale Lavender Ellipsoid)',
        'Anima Robe → Illusory Disguise': 'Who Am I? (3rd rank) has no frequency; Who Are We? (7th rank, once per day) is in the note',
        // «effects of» items
        'Cape of Illumination (Lesser) → Light': 'the Light activation has no frequency: «once per day» belongs to the blinding flash below it',
        'Cape of Illumination (Moderate) → Light': 'the Light activation has no frequency: «once per day» belongs to the blinding flash below it',
        'Cape of Illumination (Greater) → Light': 'the Light activation has no frequency: «once per hour» belongs to the blinding flash below it',
        'Ring of Spell Turning → Spell Turning': '«no more than 9 total ranks of spells per day»: a daily pool of 9 ranks (rankPool), each reflection spends the rank of the spell it targets',
        'Whisper of the First Lie → Fabricated Truth': 'the vial «can never be activated again»: one use ever (once), the rest does not give it back; no rank stated (10th)',
    },
};
