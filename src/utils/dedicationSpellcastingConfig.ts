export type Tradition = 'arcane' | 'divine' | 'occult' | 'primal';
export type Ability = 'int' | 'wis' | 'cha';

export interface DedicationSpellcastingConfig {
    archetype: string;
    tradition: Tradition | 'bloodline' | 'patron' | 'choice';
    type: 'prepared' | 'spontaneous';
    keyAbility: Ability | 'choice';
    /** With keyAbility 'choice': the two abilities to pick from (default Int / Cha); the higher score wins */
    keyChoices?: [Ability, Ability];
    /** Cantrips that can be prepared / known from the dedication */
    cantrips: number;
    /** For book dedications, the size of the starting selection, distinct from daily preparation. */
    bookCantrips?: number;
    /** The dedication itself grants no spellcasting: it starts with the Basic Spellcasting feat (Summoner) */
    fromBasic?: boolean;
    /** Feat slugs when they don't follow `<slug>-dedication` / `<tier>-<slug>-spellcasting` */
    feats?: { dedication: string; basic: string; expert: string; master: string };
    /**
     * With tradition 'choice': the traditions the dedication offers, read only from a pick that IS one of them (Eldritch
     * Researcher: its other pick is a skill, «occultism», which says nothing about the cantrip)
     */
    traditions?: Tradition[];
    /** «If you weren't already» trained in that tradition: a class that casts it keeps its own attribute */
    keepsClassAbility?: boolean;
}

export const tierFeats = (dedication: string, suffix: string) => ({
    dedication,
    basic: `basic-${suffix}`,
    expert: `expert-${suffix}`,
    master: `master-${suffix}`,
});

/** Keyed by archetype slug (feat slugs: `<slug>-dedication`, `basic-<slug>-spellcasting`, ...) */
export const DEDICATION_SPELLCASTING: Record<string, DedicationSpellcastingConfig> = {
    wizard: { archetype: 'Wizard', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2, bookCantrips: 4 },
    cleric: { archetype: 'Cleric', tradition: 'divine', type: 'prepared', keyAbility: 'wis', cantrips: 2 },
    druid: { archetype: 'Druid', tradition: 'primal', type: 'prepared', keyAbility: 'wis', cantrips: 2 },
    animist: { archetype: 'Animist', tradition: 'divine', type: 'prepared', keyAbility: 'wis', cantrips: 2 },
    magus: { archetype: 'Magus', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2, bookCantrips: 4 },
    witch: { archetype: 'Witch', tradition: 'patron', type: 'prepared', keyAbility: 'int', cantrips: 1, bookCantrips: 2 },
    sorcerer: { archetype: 'Sorcerer', tradition: 'bloodline', type: 'spontaneous', keyAbility: 'cha', cantrips: 2 },
    bard: { archetype: 'Bard', tradition: 'occult', type: 'spontaneous', keyAbility: 'cha', cantrips: 2 },
    oracle: { archetype: 'Oracle', tradition: 'divine', type: 'spontaneous', keyAbility: 'cha', cantrips: 2 },
    psychic: { archetype: 'Psychic', tradition: 'occult', type: 'spontaneous', keyAbility: 'choice', cantrips: 1 },
    necromancer: { archetype: 'Necromancer', tradition: 'occult', type: 'prepared', keyAbility: 'int', cantrips: 2, bookCantrips: 4 },
    summoner: { archetype: 'Summoner', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 2, fromBasic: true },
    pactbreaker: { archetype: 'Infernal Pactbreaker', tradition: 'divine', type: 'prepared', keyAbility: 'int', cantrips: 2, feats: tierFeats('infernal-pactbreaker-dedication', 'pactbreaker-spellcasting') },
    prophet: { archetype: 'Prophet of Kalistrade', tradition: 'occult', type: 'spontaneous', keyAbility: 'cha', cantrips: 2, feats: tierFeats('prophet-of-kalistrade-dedication', 'prophet-spellcasting') },
    rivethun: { archetype: 'Rivethun Involutionist', tradition: 'divine', type: 'spontaneous', keyAbility: 'wis', cantrips: 2, feats: tierFeats('rivethun-involutionist-dedication', 'rivethun-spellcasting') },
    // Basic Red Mantis Magic (World Guide): "Your key spellcasting ability for these spells is Charisma"
    'red-mantis': { archetype: 'Red Mantis', tradition: 'divine', type: 'prepared', keyAbility: 'cha', cantrips: 2, feats: tierFeats('red-mantis-assassin-dedication', 'red-mantis-magic') },
    cathartic: { archetype: 'Cathartic Mage', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 1, feats: tierFeats('cathartic-mage-dedication', 'cathartic-spellcasting') },
    'eldritch-archer': { archetype: 'Eldritch Archer', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 1 },
    // Spellshot (Gunslinger class archetype): spellbook + two prepared cantrips, arcane, Int; counts as Wizard Dedication, so its tiers are the Wizard spellcasting feats
    spellshot: { archetype: 'Spellshot', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2, bookCantrips: 4, feats: tierFeats('spellshot-dedication', 'wizard-spellcasting') },
    // Hedge Mage: keepsake cantrips, prepared; tradition follows the skill picked in the dedication, key Int or Wis
    'hedge-mage': { archetype: 'Hedge Mage', tradition: 'choice', type: 'prepared', keyAbility: 'choice', keyChoices: ['int', 'wis'], cantrips: 2, feats: tierFeats('hedge-mage-dedication', 'hedge-mage-spellcasting') },
    // Bloodrager (Barbarian class archetype): repertoire of two arcane or divine cantrips (the Arcana/Religion pick of the Dedication
    // decides the tradition), Charisma; Rising / Surging / Exultant Blood Magic are the Basic / Expert / Master Spellcasting benefits
    bloodrager: { archetype: 'Bloodrager', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 2, feats: { dedication: 'bloodrager-dedication', basic: 'rising-blood-magic', expert: 'surging-blood-magic', master: 'exultant-blood-magic' } },
    'beast-gunner': { archetype: 'Beast Gunner', tradition: 'choice', type: 'spontaneous', keyAbility: 'choice', cantrips: 1 },
    // Eldritch Researcher (Pathfinder #164): «a single arcane or occult cantrip of your choice [...] Intelligence». No spellcasting
    // feats of its own. Last, so any other caster dedication keeps the main block
    'eldritch-researcher': { archetype: 'Eldritch Researcher', tradition: 'choice', traditions: ['arcane', 'occult'], type: 'spontaneous', keyAbility: 'int', cantrips: 1, keepsClassAbility: true },
};
