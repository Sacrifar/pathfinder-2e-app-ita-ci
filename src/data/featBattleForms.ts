/**
 * Feats and heritages that give the effects of a polymorph spell of the battle-form catalog WITHOUT casting it ("You gain the effects of a
 * 4th-rank pest form"): the Form tab offers the family under the 'feat' source at the rank they say (utils/battleFormTab.ts, read through
 * utils/featBattleFormGrants.ts). Keyed by the English name of the feat or heritage (the tab resolves slug and Foundry _id to the name).
 *
 * Not here:
 * - feats with their own effect in the catalog (Rampaging Form, Spirit Guide Form, Worm Form...): the family is named like the feat;
 * - feats that let you CAST the spell as an innate spell: they belong to the innate registries (data/innateSpellSources*.ts). Those that also
 *   change the form's statistics have an entry with `innateStatistics`.
 */

/** Statistics a feat gives to the form cast as its innate spell, in place of the spell's own (utils/featBattleFormGrants.ts, battleFormView.ts) */
export interface InnateFormStatistics {
    /** The pick of the form they belong to */
    choice: { flag: string; value: string };
    /** Dice and type of the Strikes the feat writes. The attack modifier and damage bonus stay the spell's; a new Strike takes them (and the reach) from `like` */
    strikes: Record<string, { dice: number; die: string; damageType: string; like?: string }>;
    /** Extra dice of a Strike, in place of the spell's */
    damageDice: Record<string, { dice: number; die: string; damageType: string }>;
    /** The breath weapon: a cone with a basic Reflex save against the innate spell DC; `heightened` adds dice from that rank */
    breath: { feet: number; dice: number; die: string; damageType: string; heightened: { minRank: number; dice: number; die: string } };
}

export interface FeatBattleFormGrant {
    /** The feat casts the spell as an innate spell: with the spell only innate these statistics are on the 'spell' source; with the spell from
     * somewhere else too, the feat is a source of its own to pick */
    innateStatistics?: InnateFormStatistics;
    /** Last character level the grant applies at */
    maxLevel?: number;
    /** Catalog family (the polymorph spell's name) */
    family: string;
    /** Fixed spell rank of the form */
    rank?: number;
    /** Any rank from the form's own up to the highest the character can cast (half the level rounded up) */
    upToMaxRank?: boolean;
    /** Only these variants of the family */
    variants?: string[];
    /** Character level from which the grant applies */
    minLevel?: number;
    /** Only when the character also has this feat (Critter Shape with Animal Shape) */
    withFeat?: string;
    /** No expiry: a Change Shape the character keeps until shifting back (the spell's duration does not apply) */
    indefinite?: boolean;
    /** The character's own AC is used when higher than the form's (Animal Shape: «can use your humanoid form's AC if it's higher») */
    ownAcIfHigher?: boolean;
    /** Flag of the form's ChoiceSet whose options are limited to the character's kinetic elements (Elemental Transformation) */
    kineticElementChoice?: string;
    /** Only these options of the form's ChoiceSets (flag -> option keys); the grants of the same form add theirs (True Shapeshifter) */
    choiceOptions?: Record<string, string[]>;
    /** The grant counts only when the feat's own ChoiceSet `flag` holds `value` (Animal Shape's chosen form); with no pick saved, it counts */
    pick?: { flag: string; value: string };
    /**
     * A rage ability (Animal Rage, Dragon Transformation): «You must be raging to use abilities with the rage trait, and they end
     * automatically when you stop raging» (Player Core 2). The tab activates it only while raging; stopping the rage ends the form.
     */
    requiresRage?: boolean;
    /**
     * Animal Rage: «you use your own statistics, temporary Hit Points, and unarmed attacks instead of those granted by animal form». The form
     * keeps only size, Speeds, senses and traits: the tab shows the character's own AC, no skills, no Strikes and no temporary HP.
     */
    ownStatistics?: boolean;
    /** The variant is the barbarian's instinct animal (Animal Rage: «You transform into your animal»); see utils/featBattleFormGrants.ts */
    instinctAnimal?: boolean;
    /** Dragon Transformation: «you use your own AC» (always, not only when it is higher) */
    ownAc?: boolean;
    /** «… and attack modifier»: the form's Strikes roll the character's own unarmed attack modifier, whatever the form's */
    ownAttack?: boolean;
    /** «you apply your extra damage from Rage» to the form's Strikes: halved on agile ones, with the Rage's damage type (barbarianRage.ts) */
    rageDamage?: boolean;
    /** «Add the temporary Hit Points from dragon form to any you already have from entering a rage»: they add up instead of keeping the higher */
    stackTempHp?: boolean;
    /** Flag of the form's ChoiceSet limited to the barbarian's dragon instinct (`barbarianInstinctChoice.dragonType`) */
    dragonInstinctChoice?: string;
    /** «the Dragon Breath action uses your class DC» */
    breathClassDc?: boolean;
    /** From `minLevel`: a status bonus to the fly Speed, the Strikes' damage bonus raised to a number, a status bonus to the breath's damage */
    upgrade?: { minLevel: number; flySpeedBonus?: number; strikeDamageModifier?: number; breathDamageBonus?: number };
}

/**
 * Heritages whose alternate form (the ancestry's Change Shape) has the statistics of a form spell. Kitsune: «Your alternate form is a fox,
 * which has the statistics of 1st-rank pest form» (Dark Fields, Earthly Wilds; the other kitsune heritages say nothing of the fox's statistics).
 * Change Shape has no duration: the fox lasts until the kitsune shifts back.
 */
export const HERITAGE_BATTLE_FORMS: Record<string, FeatBattleFormGrant[]> = {
    'Dark Fields Kitsune': [{ family: 'Pest Form', rank: 1, indefinite: true }],
    'Earthly Wilds Kitsune': [{ family: 'Pest Form', rank: 1, indefinite: true }],
};

/**
 * Pathfinder #171, Shape of the Cloud Dragon: «jaws, Damage 2d10 piercing plus 1d12 electricity; claw (agile), 3d10 slashing; tail (reach
 * 10 feet), 3d10 bludgeoning; horn (reach 10 feet), 3d8 piercing; Breath Weapon cone 30, 6d12 electricity» (claw and tail as the spell's).
 * Dragon Form 8th: «Your Dragon Breath deals an additional 4d6 damage»
 */
const CLOUD_DRAGON: InnateFormStatistics = {
    choice: { flag: 'dragonForm', value: 'cloud' },
    strikes: { jaws: { dice: 2, die: 'd10', damageType: 'piercing' }, horn: { dice: 3, die: 'd8', damageType: 'piercing', like: 'tail' } },
    damageDice: { jaws: { dice: 1, die: 'd12', damageType: 'electricity' } },
    breath: { feet: 30, dice: 6, die: 'd12', damageType: 'electricity', heightened: { minRank: 8, dice: 4, die: 'd6' } },
};

export const FEAT_BATTLE_FORMS: Record<string, FeatBattleFormGrant[]> = {
    // «Once per day, you can cast 7th-rank dragon form … heightens to 8th level if you're 16th level and 9th rank if you're 18th»
    'Shape of the Cloud Dragon': ([[7, 0, 15], [8, 16, 17], [9, 18, 20]] as const).map(([rank, minLevel, maxLevel]) => ({
        family: 'Dragon Form', rank, minLevel, maxLevel, choiceOptions: { dragonForm: ['cloud'] }, innateStatistics: CLOUD_DRAGON,
    })),
    // Ratfolk: «You gain the effects of a 1st-rank pest form spell, but you must assume the battle form of a Tiny rat»
    'Rat Form': [{ family: 'Pest Form', rank: 1 }],
    // Beastkin: «While in critter shape, you gain the effect of a 1st-rank pest form … You can remain in critter shape for up to 10 minutes»
    // (pest form's own 10 minutes). Animal Shape: «If you have the Critter Shape feat, you can choose to gain the effects of a 4th-rank
    // pest form, can remain in critter shape indefinitely»
    'Critter Shape': [
        { family: 'Pest Form', rank: 1 },
        { family: 'Pest Form', rank: 4, withFeat: 'Animal Shape', indefinite: true },
    ],
    // Yaoguai: «You can Change Shape to assume a crawling form. While in crawling form, you gain the effect of a 1st-rank pest form»
    // (no duration: Change Shape lasts until you shift back)
    'Crawling Form': [{ family: 'Pest Form', rank: 1, indefinite: true }],
    // Dhampir: «You gain the effects of a 4th-rank pest form, except you always transform into a bat»
    'Form of the Bat': [{ family: 'Pest Form', rank: 4 }],
    // Vampire: «You gain the effects of a 4th-rank pest form spell. At 14th level, … the effects of a 4th- or 5th-rank aerial form spell instead (bat form only)»
    'Bat Form': [
        { family: 'Pest Form', rank: 4 },
        { family: 'Aerial Form', rank: 4, variants: ['Bat'], minLevel: 14 },
        { family: 'Aerial Form', rank: 5, variants: ['Bat'], minLevel: 14 },
    ],
    // Beastkin: «choose either aerial form, animal form, dinosaur form, or insect form … the effects of a 5th-rank casting of your chosen form spell»
    // (Foundry keeps no pick of the chosen spell: the four families are offered). «You can remain in animal shape indefinitely»;
    // «can use your humanoid form's AC if it's higher than what the animal form grants» (utils/battleFormView.ts)
    // The family is picked once on the feat (ChoiceSet `animalShapeForm`, data/featSupplementRules.ts): with no pick yet all four stay offered
    'Animal Shape': ['Aerial Form', 'Animal Form', 'Dinosaur Form', 'Insect Form'].map(family => ({
        family, rank: 5, indefinite: true, ownAcIfHigher: true,
        pick: { flag: 'animalShapeForm', value: family.toLowerCase().replace(' ', '-') },
    })),
    // Druid: «Once per day you can cast nature incarnate, even if you don't have it prepared, to transform into a kaiju. If you have Plant
    // Shape, you can choose to transform into a green man instead»
    'True Shapeshifter': [
        { family: 'Nature Incarnate', rank: 10, choiceOptions: { natureIncarnate: ['kaiju'] } },
        { family: 'Nature Incarnate', rank: 10, choiceOptions: { natureIncarnate: ['green-man'] }, withFeat: 'Plant Shape' },
    ],
    // Kineticist: «You're affected by an elemental form spell with the same trait as your kinetic element … You can heighten it to any spell
    // rank up to half your level rounded up»: the element pick offers only the elements of the kinetic gate (both with a dual gate)
    'Elemental Transformation': [{ family: 'Elemental Form', upToMaxRank: true, kineticElementChoice: 'spellEffectElementalForm' }],
    // Barbarian (animal instinct), rage trait: «You transform into your animal. You gain the effects of the 3rd-rank animal form spell except you
    // use your own statistics, temporary Hit Points, and unarmed attacks … You also retain the constant abilities of your gear»
    'Animal Rage': [{ family: 'Animal Form', rank: 3, requiresRage: true, ownStatistics: true, instinctAnimal: true }],
    // Barbarian (Dragon's Rage Wings), rage trait: «gaining the effects of 6th-rank dragon form except that you use your own AC and attack modifier,
    // you apply your extra damage from Rage, and the Dragon Breath action uses your class DC. Add the temporary Hit Points from dragon form to any
    // you already have from entering a rage … At 18th level, you gain a +20-foot status bonus to your fly Speed, your damage bonus with dragon
    // Strikes increases to +12, and you gain a +14 status bonus to your Dragon Breath damage»
    'Dragon Transformation': [{
        family: 'Dragon Form', rank: 6, requiresRage: true, ownAc: true, ownAttack: true, rageDamage: true, stackTempHp: true,
        dragonInstinctChoice: 'dragonForm', breathClassDc: true,
        upgrade: { minLevel: 18, flySpeedBonus: 20, strikeDamageModifier: 12, breathDamageBonus: 14 },
    }],
};
