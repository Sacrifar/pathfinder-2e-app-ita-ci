/**
 * "Additional Feats" of an archetype: feats of another category (class feats, other archetypes' feats) that the
 * archetype offers as its own, usually at a different level (Player Core 2 p.173: you can take them as archetype feats
 * and they count toward the feats required by the Dedication rule). Keys: lower-case archetype name, same format as
 * `character.archetypeDedications` (no "(Class Archetype)" suffix). Feats are matched by their English name.
 *
 * Prerequisites still apply as written on the feat (Cast Out keeps its Exorcist Dedication prerequisite).
 *
 * Source: the "Additional Feats" line of every archetype in the Foundry journal (src/data/pf2e/journals/archetypes.json),
 * pf2e 8.6.1. Not listed on purpose:
 *  - Exorcist 14th "Sense Evil": plain text in the journal and no such feat in the data.
 *  - Living Vessel: GM-discretion note about Pactbinder pact feats, no fixed list.
 *  - Runelord "Tattoo Artist" (skill feat): the journal gives no level, the feat's own level (2) is used.
 *  - Beastmaster Initiate Warden / Advanced Warden "(only these spells)" restrictions are not modelled.
 * Only a feat in an archetype slot counts as an archetype feat of that archetype (see archetypeDedication.ts): the same
 * feat taken in its own class slot (a Monk's Crushing Grab) is not.
 */
export interface ArchetypeAdditionalFeat {
    featName: string;
    /** Level at which the archetype offers the feat (may differ from the feat's own level). */
    level: number;
}

const ALL_ADDITIONAL_FEATS: Record<string, ArchetypeAdditionalFeat[]> = {
    'archaeologist': [
        { featName: 'Trap Finder', level: 4 },
        { featName: 'Delay Trap', level: 10 },
    ],
    'archer': [
        { featName: 'Assisting Shot', level: 4 },
        { featName: 'Crossbow Ace', level: 4 },
        { featName: 'Point Blank Stance', level: 4 },
        { featName: 'Double Shot', level: 6 },
        { featName: 'Parting Shot', level: 6 },
        { featName: 'Running Reload', level: 6 },
        { featName: 'Triple Shot', level: 8 },
        { featName: 'Mobile Shot Stance', level: 10 },
        { featName: 'Multishot Stance', level: 18 },
        { featName: 'Impossible Volley', level: 20 },
    ],
    'assassin': [
        { featName: 'Poison Resistance', level: 4 },
        { featName: 'Poison Weapon', level: 6 },
        { featName: 'Sneak Attacker', level: 6 },
        { featName: 'Improved Poison Weapon', level: 10 },
    ],
    'bastion': [
        { featName: 'Shielded Stride', level: 6 },
        { featName: 'Reflexive Shield', level: 8 },
        { featName: 'Shield Warden', level: 8 },
        { featName: 'Quick Shield Block', level: 10 },
        { featName: 'Mirror Shield', level: 12 },
        { featName: 'Shield Salvation', level: 12 },
    ],
    'beast gunner': [
        { featName: 'Call Gun', level: 8 },
    ],
    'beastmaster': [
        { featName: 'Animal Empathy (Ranger)', level: 4 },
        { featName: 'Initiate Warden', level: 4 },
        { featName: 'Advanced Warden', level: 6 },
        { featName: "Companion's Cry", level: 6 },
        { featName: 'Side by Side (Ranger)', level: 14 },
    ],
    'blessed one': [
        { featName: 'Mercy', level: 6 },
        { featName: 'Greater Mercy', level: 10 },
        { featName: 'Affliction Mercy', level: 14 },
        { featName: 'Rejuvenating Touch', level: 20 },
        { featName: 'Ultimate Mercy', level: 20 },
    ],
    'bounty hunter': [
        { featName: 'Monster Hunter', level: 4 },
        { featName: 'Double Prey', level: 14 },
    ],
    'bullet dancer': [
        { featName: 'Pistol Twirl', level: 4 },
        { featName: 'Qi Spells', level: 4 },
        { featName: 'Black Powder Boost', level: 6 },
        { featName: 'Snap Shot', level: 8 },
        { featName: 'Trick Shot', level: 12 },
        { featName: 'Ricochet Shot', level: 14 },
        { featName: 'Showstopper', level: 16 },
        { featName: 'Two-Weapon Fusillade', level: 16 },
    ],
    'butterfly blade': [
        { featName: 'Clever Gambit', level: 4 },
        { featName: 'Combat Assessment', level: 4 },
        { featName: 'Quick Draw', level: 4 },
        { featName: 'Dread Striker', level: 6 },
    ],
    'dual-weapon warrior': [
        { featName: 'Quick Draw', level: 4 },
        { featName: 'Dual-Weapon Reload', level: 4 },
        { featName: 'Twin Parry', level: 6 },
        { featName: 'Twin Riposte', level: 12 },
        { featName: 'Improved Twin Riposte (Fighter)', level: 16 },
        { featName: 'Two-Weapon Flurry', level: 16 },
        { featName: 'Twinned Defense (Fighter)', level: 18 },
    ],
    'duelist': [
        { featName: 'Dueling Parry', level: 4 },
        { featName: 'Disarming Stance', level: 8 },
        { featName: 'Dueling Riposte', level: 10 },
        { featName: 'Disarming Twist', level: 12 },
        { featName: 'Dueling Dance (Fighter)', level: 14 },
        { featName: 'Improved Dueling Riposte', level: 14 },
        { featName: 'Guiding Riposte', level: 16 },
    ],
    'eldritch archer': [
        { featName: 'Running Reload', level: 8 },
        { featName: 'Impossible Volley', level: 20 },
    ],
    'elementalist': [
        { featName: 'Familiar', level: 4 },
        { featName: 'Enhanced Familiar', level: 6 },
        { featName: 'Water Step', level: 6 },
    ],
    'exorcist': [
        { featName: 'Spiritual Sense', level: 8 },
        { featName: 'Blind-Fight', level: 10 },
        { featName: 'Sense the Unseen', level: 16 },
    ],
    'familiar master': [
        { featName: 'Enhanced Familiar', level: 4 },
    ],
    'game hunter': [
        { featName: "Hunter's Aim", level: 6 },
        { featName: 'Running Reload', level: 8 },
        { featName: 'Double Prey', level: 14 },
    ],
    'ghoul': [
        { featName: 'Guarded Movement', level: 6 },
        { featName: 'Reactive Pursuit', level: 6 },
        { featName: 'Wall Run', level: 10 },
    ],
    'horizon walker': [
        { featName: 'Blind-Fight', level: 10 },
        { featName: 'Terrain Master', level: 10 },
        { featName: "Warden's Step", level: 12 },
    ],
    'lich': [
        { featName: 'Magic Sense', level: 14 },
    ],
    'loremaster': [
        { featName: "Loremaster's Etude", level: 4 },
        { featName: 'Assured Knowledge', level: 8 },
        { featName: "Enigma's Knowledge", level: 14 },
        { featName: 'True Hypercognition', level: 16 },
    ],
    'marshal': [
        { featName: 'Reactive Strike', level: 8 },
    ],
    'martial artist': [
        { featName: 'Brawling Focus', level: 4 },
        { featName: 'Crane Stance', level: 4 },
        { featName: 'Dragon Stance', level: 4 },
        { featName: 'Gorilla Stance', level: 4 },
        { featName: 'Mountain Stance', level: 4 },
        { featName: 'Stumbling Stance', level: 4 },
        { featName: 'Rushing Goat Stance', level: 4 },
        { featName: 'Tiger Stance', level: 4 },
        { featName: 'Twisting Petal Stance', level: 4 },
        { featName: 'Wolf Stance', level: 4 },
        { featName: 'Advanced Monastic Weaponry', level: 8 },
        { featName: 'Crane Flutter', level: 8 },
        { featName: 'Dragon Roar', level: 8 },
        { featName: 'Gorilla Pound', level: 8 },
        { featName: 'Momentous Charge', level: 8 },
        { featName: 'Mountain Stronghold', level: 8 },
        { featName: 'Stumbling Feint', level: 8 },
        { featName: 'Tiger Slash', level: 8 },
        { featName: 'Wolf Drag', level: 8 },
        { featName: 'Scattering in Spring', level: 10 },
        { featName: 'Five-Gods Ram', level: 14 },
        { featName: 'Whirling in the Summer Storm', level: 14 },
        { featName: 'Mountain Quake', level: 16 },
    ],
    'mauler': [
        { featName: 'Slam Down', level: 4 },
        { featName: 'Vicious Swing', level: 4 },
        { featName: 'Crashing Slam', level: 12 },
        { featName: 'Brutal Finish', level: 14 },
        { featName: 'Unbalancing Sweep', level: 14 },
    ],
    'pirate': [
        { featName: 'Antagonize', level: 4 },
        { featName: "You're Next", level: 4 },
    ],
    'poisoner': [
        { featName: 'Blowgun Poisoner', level: 4 },
        { featName: 'Poison Resistance', level: 4 },
        { featName: 'Poison Weapon', level: 6 },
        { featName: 'Tenacious Toxins', level: 6 },
        { featName: 'Sticky Poison', level: 8 },
        { featName: 'Improved Poison Weapon', level: 10 },
        { featName: 'Pinpoint Poisoner', level: 10 },
    ],
    'reanimator': [
        { featName: 'Undying Conviction', level: 4 },
        { featName: "Necromancer's Visage", level: 12 },
        { featName: 'Sepulchral Sublimation', level: 14 },
    ],
    'red mantis assassin': [
        { featName: 'Twin Feint', level: 2 },
        { featName: 'Quick Draw', level: 4 },
        { featName: 'Underhanded Assault', level: 4 },
        { featName: 'Poison Weapon', level: 6 },
        { featName: 'Twin Distraction', level: 6 },
        { featName: 'Gang Up', level: 8 },
        { featName: 'Advanced School Spell', level: 10 },
        { featName: 'Improved Poison Weapon', level: 10 },
        { featName: 'Opportune Backstab', level: 10 },
    ],
    'runelord': [
        { featName: 'Tattoo Artist', level: 2 },
    ],
    'scout': [
        { featName: 'Camouflage', level: 12 },
    ],
    'shadowcaster': [
        { featName: 'Familiar', level: 4 },
        { featName: 'Enhanced Familiar', level: 6 },
        { featName: 'Shadow Magic', level: 12 },
        { featName: 'Additional Shadow Magic', level: 14 },
        { featName: 'Shadow Illusion', level: 14 },
        { featName: 'Shadow Power', level: 16 },
    ],
    'shadowdancer': [
        { featName: 'Uncanny Dodge', level: 10 },
        { featName: 'Spring from the Shadows', level: 14 },
        { featName: 'Sense the Unseen', level: 16 },
        { featName: 'Cognitive Loophole', level: 18 },
    ],
    'sniping duo': [
        { featName: 'Assisting Shot', level: 4 },
        { featName: 'Cover Fire', level: 4 },
        { featName: 'Deflecting Shot', level: 12 },
        { featName: 'Redirecting Shot', level: 12 },
    ],
    'soul warden': [
        { featName: 'Domain Initiate', level: 4 },
        { featName: 'Familiar', level: 4 },
        { featName: 'Expanded Domain Initiate', level: 8 },
        { featName: 'Advanced Domain', level: 16 },
    ],
    'spellshot': [
        { featName: 'Basic Arcana', level: 4 },
        { featName: 'Basic Wizard Spellcasting', level: 4 },
        { featName: 'Advanced Arcana', level: 6 },
        { featName: 'Arcane Breadth', level: 8 },
        { featName: 'Expert Wizard Spellcasting', level: 12 },
    ],
    'undead master': [
        { featName: 'Additional Companion', level: 4 },
        { featName: 'Mature Beastmaster Companion', level: 4 },
        { featName: "Companion's Cry", level: 6 },
        { featName: 'Incredible Beastmaster Companion', level: 8 },
        { featName: 'Specialized Beastmaster Companion', level: 14 },
        { featName: 'Lead the Pack', level: 16 },
    ],
    'unexpected sharpshooter': [
        { featName: 'Hit the Dirt!', level: 4 },
        { featName: 'Risky Reload', level: 4 },
        { featName: 'Trick Shot', level: 10 },
    ],
    'vigilante': [
        { featName: 'Quick Draw', level: 4 },
    ],
    'viking': [
        { featName: 'Reactive Shield', level: 4 },
        { featName: 'Shielded Stride', level: 6 },
        { featName: 'Quick Shield Block', level: 10 },
    ],
    'wellspring mage': [
        { featName: 'Energetic Resonance', level: 8 },
        { featName: 'Spell Relay', level: 8 },
        { featName: 'Surging Might', level: 10 },
        { featName: 'Scintillating Spell', level: 16 },
        { featName: 'Echoing Spell', level: 18 },
    ],
    'wrestler': [
        { featName: 'Combat Grab', level: 4 },
        { featName: 'Crushing Grab', level: 4 },
        { featName: 'Snagging Strike', level: 4 },
        { featName: 'Whirling Throw', level: 8 },
        { featName: 'Godbreaker', level: 20 },
    ],
    'alkenstar agent': [
        { featName: 'Plant Evidence', level: 4 },
        { featName: 'Quick Draw', level: 4 },
        { featName: 'Reactive Pursuit', level: 6 },
        { featName: 'Running Reload', level: 6 },
        { featName: 'Snap Shot', level: 10 },
        { featName: 'Instant Opening', level: 18 },
    ],
    'mammoth lord': [
        { featName: 'Animal Empathy (Ranger)', level: 4 },
        { featName: 'Quick Mount', level: 4 },
        { featName: "Companion's Cry", level: 6 },
        { featName: 'Trampling Charge', level: 12 },
        { featName: 'Legendary Rider', level: 20 },
    ],
    'time mage': [
        { featName: 'Read Disaster', level: 10 },
        { featName: 'Quickened Casting', level: 12 },
        { featName: 'Plot the Future', level: 16 },
        { featName: 'Echoing Spell', level: 20 },
    ],
    'zombie': [
        { featName: 'Bashing Charge', level: 4 },
        { featName: 'Combat Grab', level: 4 },
        { featName: 'Crushing Grab', level: 4 },
        { featName: 'Corpse Stench', level: 14 },
    ],
    'oatia skysage': [
        { featName: 'Know-It-All', level: 10 },
    ],
    'verduran shadow': [
        { featName: 'Fleeting Shadow', level: 6 },
        { featName: 'Sneak Attacker', level: 6 },
        { featName: "Scout's Pounce", level: 10 },
        { featName: 'Camouflage', level: 12 },
        { featName: 'Sneak Adept', level: 12 },
    ],
    'avenger': [
        { featName: 'Twin Takedown', level: 4 },
        { featName: 'Twin Parry', level: 6 },
        { featName: 'Twin Riposte', level: 12 },
        { featName: 'Second Sting', level: 14 },
        { featName: 'Improved Twin Riposte (Ranger)', level: 16 },
    ],
    'bloodrager': [
        { featName: 'Split Shot', level: 4 },
        { featName: 'Bespell Strikes', level: 8 },
        { featName: 'Energy Ward', level: 12 },
    ],
    'thlipit contestant': [
        { featName: 'Lunge', level: 4 },
        { featName: 'Slam Down', level: 6 },
        { featName: 'Crashing Slam', level: 12 },
    ],
    'wild mimic': [
        { featName: 'Animal Empathy', level: 4 },
        { featName: 'Crane Stance', level: 4 },
        { featName: 'Gorilla Stance', level: 4 },
        { featName: 'Tiger Stance', level: 4 },
        { featName: 'Wolf Stance', level: 4 },
        { featName: 'Crane Flutter', level: 8 },
        { featName: 'Gorilla Pound', level: 8 },
        { featName: 'Tiger Slash', level: 8 },
        { featName: 'Wolf Drag', level: 8 },
    ],
    'warrior of legend': [
        { featName: 'Clear the Way', level: 6 },
        { featName: 'Unbalancing Sweep', level: 14 },
    ],
    'vindicator': [
        { featName: 'Domain Initiate', level: 1 },
        { featName: 'Instructive Strike', level: 4 },
        { featName: 'Ongoing Investigation', level: 4 },
        { featName: 'Thorough Research', level: 6 },
        { featName: 'Advanced Domain', level: 8 },
    ],
    // Dedication feat is named "Seneschal Witch Dedication"
    'seneschal witch': [
        { featName: 'Martyr', level: 10 },
        { featName: 'Premonition of Clarity', level: 16 },
        { featName: 'Inviolable', level: 18 },
    ],
    'battle harbinger': [
        { featName: 'Vicious Swing', level: 2 },
        { featName: 'Intimidating Strike', level: 4 },
        { featName: 'Bespell Strikes', level: 6 },
    ],
    'mortal herald': [
        { featName: 'Premonition of Clarity', level: 16 },
        { featName: 'Eternal Bane', level: 18 },
        { featName: 'Eternal Blessing', level: 18 },
        { featName: 'Resurrectionist', level: 18 },
        { featName: 'Divine Apex', level: 20 },
        { featName: 'Shared Clarity', level: 20 },
    ],
    'palatine detective': [
        { featName: 'Cast Out', level: 6 },
        { featName: 'Thaumaturgic Ritualist', level: 6 },
    ],
    'rivethun emissary': [
        { featName: 'Enhanced Familiar', level: 6 },
        { featName: 'Incredible Familiar', level: 8 },
    ],
    'rivethun invoker': [
        { featName: 'Barreling Charge', level: 6 },
        { featName: 'Slam Down', level: 6 },
        { featName: 'Crashing Slam', level: 12 },
        { featName: 'Overpowering Charge', level: 12 },
    ],
    'rivethun involutionist': [
        { featName: 'Mature Animal Companion (Ranger)', level: 6 },
        { featName: 'Incredible Companion (Druid)', level: 8 },
    ],
    'campfire chronicler': [
        { featName: 'Advanced Domain', level: 8 },
    ],
    'lepidstadt surgeon': [
        { featName: 'No! No! I Created You!', level: 6 },
    ],
    'venture-gossip': [
        { featName: 'Distracting Flattery', level: 4 },
        { featName: 'Gossip Lore', level: 4 },
        { featName: 'Fabricated Connections', level: 7 },
        { featName: 'Party Crasher', level: 7 },
        { featName: 'Quick Change', level: 7 },
        { featName: 'Read Shibboleths', level: 7 },
        { featName: 'Subjective Truth', level: 7 },
        { featName: 'Crude Communication', level: 8 },
    ],
    'eagle knight': [
        { featName: 'Quick Draw', level: 4 },
        { featName: 'Reactive Striker', level: 8 },
        { featName: 'Blind-Fight', level: 10 },
        { featName: 'Hazard Finder', level: 10 },
        { featName: 'Tactical Reflexes', level: 12 },
        { featName: 'Determination', level: 16 },
    ],
    'blackjacket': [
        { featName: 'Intimidating Strike', level: 4 },
        { featName: 'Reactive Striker', level: 6 },
        { featName: 'Shatter Defenses', level: 8 },
    ],
    'prophet of kalistrade': [
        { featName: 'Gossip Lore', level: 4 },
    ],
    'wylderheart': [
        { featName: 'Barreling Charge', level: 6 },
        { featName: 'Mature Animal Companion (Druid)', level: 6 },
        { featName: 'Incredible Companion (Druid)', level: 10 },
        { featName: 'Whirlwind Strike', level: 16 },
        { featName: 'Specialized Companion (Druid)', level: 16 },
    ],
    'ulfen guard': [
        { featName: 'Reactive Striker', level: 4 },
        { featName: "Guardian's Deflection (Fighter)", level: 8 },
        { featName: 'Shield Warden', level: 8 },
    ],
    'guerrilla': [
        { featName: 'Blowgun Poisoner', level: 4 },
    ],
    'munitions master': [
        { featName: 'Field Artillery', level: 6 },
        { featName: 'Master Siege Engineer', level: 16 },
    ],
};

export const ARCHETYPE_ADDITIONAL_FEATS: Record<string, ArchetypeAdditionalFeat[]> = { 'palatine detective': ALL_ADDITIONAL_FEATS['palatine detective'] };

/** The archetype offer for a feat (by English name), restricted to the archetypes in `archetypes` (lower case). */
export function getAdditionalFeatOffer(featName: string, archetypes: readonly string[]): { archetype: string; level: number } | undefined {
    for (const archetype of archetypes) {
        const hit = ARCHETYPE_ADDITIONAL_FEATS[archetype]?.find(f => f.featName === featName);
        if (hit) return { archetype, level: hit.level };
    }
    return undefined;
}

/** True when `featName` is one of the Additional Feats of that archetype. */
export function isAdditionalFeatOfArchetype(featName: string, archetypeNameLower: string): boolean {
    return !!ARCHETYPE_ADDITIONAL_FEATS[archetypeNameLower]?.some(f => f.featName === featName);
}

let additionalFeatNames: Set<string> | null = null;

/** True when  is an Additional Feat of any archetype (index over the whole table). */
export function isAnyAdditionalFeat(featName: string): boolean {
    if (!additionalFeatNames) {
        additionalFeatNames = new Set(Object.values(ARCHETYPE_ADDITIONAL_FEATS).flatMap(list => list.map(f => f.featName)));
    }
    return additionalFeatNames.has(featName);
}
