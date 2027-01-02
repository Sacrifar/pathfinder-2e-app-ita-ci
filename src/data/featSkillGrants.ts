/**
 * Curated skill / Lore grants of feats and heritages whose Foundry data carries them only as description text
 * (Batch 9 of docs/EFFECTS-AUDIT.md). Each entry was written from the full description of the feat.
 *
 * Keyed by feat NAME (lowercase). Consumers resolve a stored `featId` (slug or Foundry `_id`) through
 * `getFeatById(...)` first, so both identifier styles work. The walker lives in utils/featSkillGrantWalk.ts.
 *
 * Step semantics (applied in order, "already trained" is read from the character as it stands at that point):
 *  - `skill` + `rank`: fixed skill or Lore. 'trained' / 'expert' set that rank (never lower); 'upgrade' is
 *    "trained, or expert if already trained".
 *  - `already`: the character already has `atLeast` (1 trained, 2 expert) in that skill -> an extra pick
 *    (usually "a skill/Lore of your choice") is offered through the feat choices.
 *  - `pick`: the player chooses the skill (`options`, or any skill / a free-text Lore). `untrainedFirst`
 *    offers only the options the pick would still raise while there are any ("trained in X or Y"; "expert in two
 *    of …"), `ifAllTrained` is the extra pick when none is left.
 *  - `whenAll` + `extra`: extra pick when every listed skill is already at `atLeast` (before the feat).
 *  - `whenAny` + `extra`: one extra pick when at least one of them is («one or both of those Lore skills»).
 *  - `skill: '@witchPatronSkill'`, `'@eidolonSkillN'`, `'@druidOrderSkill'`, `'@mysterySkill'`, `'@bloodlineSkillN'`: the skill of
 *    what was picked on the dedication itself (patron, eidolon, order, mystery, bloodline).
 *  - `skill: '@mysteryLore'`: the Lore named for the Lore mystery (`choiceMap.mysteryLore`).
 *  - `after`: ranks reached at levels (Lorekeeper Shisk: expert at 5).
 *  - `granted`: the same feat also grants the Lore as an Additional Lore bonus feat; "already trained" ignores that.
 *  - `skill: '@gunslingerWay'`: resolved by the consumer (the way chosen in Gunslinger Dedication).
 *  - `skill: '@witchPatronSkill'`: the skill of the patron's tradition picked in Witch Dedication (Arcana / Nature / Occultism / Religion).
 *  - `skill: '@eidolonSkill0'` / `'@eidolonSkill1'`: the listed skills of the eidolon picked in Summoner Dedication.
 *  - `skill: '@deitySkill'`: the divine skill of the character's deity (Cleric / Champion Dedication); with two of them (Shelyn) the
 *    player picks one, and the `already` pick replaces it if either is trained.
 *  - `excludeGranted`: the "a skill of your choice" picks do not list the skills the grant itself gives.
 *  - `skill: '@ownSkill'`: the skill picked in the feat's own choice («trained in your choice of X or Y; if already trained, expert»).
 *    Its ActiveEffectLike rule only trains: the grant runs first and reaches expert.
 *  - `steps: []`: the feat's rules already do everything; the entry only keeps the text analysis from adding a skill of your choice.
 */

/** 'upgrade' = trained, or expert if already trained; 'raise' = one rank up, to master at most (Officer's Mastery) */
export type GrantRank = 'trained' | 'expert' | 'master' | 'upgrade' | 'raise' | 'expertOrMaster' | 'untrained';

export interface ExtraPick {
    kind: 'skill' | 'lore';
    /** Listed options; 'trained' = any skill the character is trained in; omitted = any skill (or free-text Lore) */
    options?: string[] | 'trained';
    rank: GrantRank;
}

export interface GrantStep {
    skill?: string;
    rank?: GrantRank;
    already?: { atLeast: 1 | 2 | 3; pick: ExtraPick };
    pick?: {
        kind: 'skill' | 'lore';
        options?: string[];
        count?: number;
        untrainedFirst?: boolean;
        ifAllTrained?: ExtraPick;
        /** Rank per option when it differs (Oatia Skysage: Astronomy Lore trained, Occultism expert) */
        optionRanks?: Record<string, GrantRank>;
        /** Recorded for the eidolon only (Dual Studies): offered, never applied to the character */
        eidolon?: boolean;
        /** The choice also decides something else: the skills the pick would not raise stay on the menu */
        offerRaised?: boolean;
    };
    whenAll?: { skills: string[]; atLeast: 1 | 2 };
    whenAny?: { skills: string[]; atLeast: 1 | 2 };
    extra?: ExtraPick;
    after?: Array<[number, 'expert' | 'master' | 'legendary']>;
    granted?: boolean;
}

export interface FeatSkillGrant {
    steps: GrantStep[];
    /** Reserve each step's answers even when closed. Published grants keep their compact numbering. */
    picksByStep?: boolean;
    excludeGranted?: boolean;
    /** The feat's own choice and rules give a rank that depends on the one the character has (no step says so) */
    readsRank?: boolean;
}

const FREE_SKILL: ExtraPick = { kind: 'skill', rank: 'trained' };
const FREE_LORE: ExtraPick = { kind: 'lore', rank: 'trained' };
const up = (skill: string, extra?: Partial<GrantStep>): GrantStep => ({ skill, rank: 'upgrade', ...extra });
const trained = (skill: string, extra?: Partial<GrantStep>): GrantStep => ({ skill, rank: 'trained', ...extra });
const expert = (skill: string, extra?: Partial<GrantStep>): GrantStep => ({ skill, rank: 'expert', ...extra });
/** "Lore you also gain through the dedication's Additional Lore feat; already trained -> a Lore of your choice" */
const loreOrFree = (lore: string, granted: boolean): GrantStep =>
    trained(lore, { already: { atLeast: 1, pick: FREE_LORE }, granted });
const loreFeat = (lore: string): GrantStep => trained(lore);
// Player Core p. 225: a repeated training gives another skill, restricted to Lore for a repeated Lore.
const skillOrFree = (skill: string): GrantStep => trained(skill, { already: { atLeast: 1, pick: FREE_SKILL } });
const ancestryTraining = (...names: string[]): FeatSkillGrant => ({
    picksByStep: true,
    excludeGranted: true,
    steps: names.map(name => name.endsWith(' Lore') ? loreOrFree(name, false) : skillOrFree(name)),
});

const INT_WIS_SKILLS = ['Arcana', 'Crafting', 'Medicine', 'Nature', 'Occultism', 'Religion', 'Society', 'Survival'];

/**
 * «You become trained in Religion and your deity's associated skill; for each of these skills in which you were already trained, you
 * instead become trained in a skill of your choice» (Cleric and Champion Dedication). Religion stays first: its pick is the one sheets
 * saved before these entries.
 */
const DEITY_DEDICATION: FeatSkillGrant = {
    steps: [
        trained('Religion', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('@deitySkill', { already: { atLeast: 1, pick: FREE_SKILL } }),
    ],
    excludeGranted: true,
};

/** Feats (names lowercase). Foundry ids in the comments. */
const FEAT_GRANTS: Record<string, FeatSkillGrant> = {
    // ---- 9.1 dedications --------------------------------------------------------------------------
    'aldori duelist dedication': { steps: [loreOrFree('Dueling Lore', true)] }, // pI97a5xSg4LbBY1g: Acrobatics or Athletics is its own ChoiceSet
    'hellbreaker dedication': { steps: [{ whenAny: { skills: ['Devil Lore', 'Hellknight Lore'], atLeast: 1 }, extra: FREE_LORE }] }, // the two Lores are ActiveEffectLike rules
    'hellknight dedication': { steps: [up('Intimidation'), loreOrFree('Hell Lore', true)] }, // qhs0mWbaLKsdckZX
    'lion blade dedication': { steps: [up('@ownSkill'), loreOrFree('Espionage Lore', true)] }, // zNxbsYgQgPVxdTLV: Deception or Stealth is its own ChoiceSet
    'alkenstar agent dedication': { steps: [{ rank: 'upgrade', pick: { kind: 'lore', options: ['Underworld Lore', 'Legal Lore'] } }] }, // 8qawcaQAZMD7pC6Y
    'bright lion dedication': { steps: [up('@ownSkill'), up('Mzali Lore')] }, // rJ1XxUEACaQA9Lyo
    'magic warrior dedication': { steps: [up('@ownSkill'), trained('Magic Warrior Lore')] }, // 5FOqVC9Q0eEKEf3w: expert «in the skill», not in the Lore
    'student of perfection dedication': { steps: [up('@ownSkill'), up('Warfare Lore')] }, // eHjqNXgylSuvA887
    'lastwall sentry dedication': { steps: [up('Athletics'), up('Undead Lore')] }, // bWYnjNa2RknMoibg
    'oozemorph dedication': { steps: [up('Occultism'), up('Ooze Lore')] }, // 20jNBiIIxaiOVyi0
    'red mantis assassin dedication': { steps: [up('Stealth'), up('Assassin Lore')] }, // UuPZ7drPBnSmI8Eo
    'dandy dedication': { steps: [up('Deception'), up('Society')] }, // 4M5zIlJ8EvjQDtg9
    'field propagandist dedication': { steps: [up('Society')] },
    'linguist dedication': { steps: [up('Society')] },
    'shieldmarshal dedication': { steps: [] },
    'guerrilla dedication': { steps: [] },
    'runescarred dedication': { steps: [up('Thassilon Lore')] }, // luKAFJAvdbAgEwV7: expert in Arcana is its rule
    'harrower dedication': { steps: [ // 0i4zOM1p0rFxnc5m
        trained('Occultism', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('Fortune-Telling Lore'),
    ] },
    'stellar dancer dedication': { steps: [expert('Performance', { // GWuNyc0Ad22mqHsI
        already: { atLeast: 2, pick: { kind: 'skill', options: ['Nature', 'Fey Lore'], rank: 'trained' } },
    })] },
    'sister of the golden erinys dedication': { steps: [trained('Devil Lore', { granted: true })] }, // UChWjUmCHLTny5QA
    'blackjacket dedication': { steps: [up('Intimidation'), loreOrFree('Warfare Lore', true)] }, // PWKHlkSx7baAcPw4
    'butterfly blade dedication': { steps: [up('Deception'), up('Stealth')] }, // txo0xFYUfAjdmyjt
    'campfire chronicler dedication': { steps: [ // MFsCCVgU0z4N9bmY
        trained('Religion', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('Survival', { already: { atLeast: 1, pick: FREE_SKILL } }),
    ], excludeGranted: true },
    'druid dedication': { steps: [
        trained('Nature', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('@druidOrderSkill', { already: { atLeast: 1, pick: FREE_SKILL } }),
    ], excludeGranted: true },
    'oracle dedication': { steps: [
        trained('Religion', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('@mysterySkill', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('@mysteryLore'), // Lore mystery only: the Lore named under the dedication; no pick, so the replacements keep their slots
    ], excludeGranted: true },
    'sorcerer dedication': { steps: [
        trained('@bloodlineSkill0', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('@bloodlineSkill1', { already: { atLeast: 1, pick: FREE_SKILL } }),
    ], excludeGranted: true },
    'champion dedication': DEITY_DEDICATION, // 0YjetnLVIUz9zQt5
    'cleric dedication': DEITY_DEDICATION, // smCDaPlpRDA47xjK
    'commander dedication': { steps: [loreOrFree('Warfare Lore', false)] }, // e9iVLfL7KIfUG3NV
    // «If you're already an expert / a master in Warfare Lore», the rank goes to another Lore instead (Battlecry! p. 52)
    'officer\'s expertise': { steps: [expert('Warfare Lore', { already: { atLeast: 2, pick: { kind: 'lore', rank: 'upgrade' } } })] }, // 1rsWyxs5xQV2FvEV
    'officer\'s mastery': { steps: [{ skill: 'Warfare Lore', rank: 'master', already: { atLeast: 3, pick: { kind: 'lore', rank: 'raise' } } }] }, // mEY7ezGTjoVOH5Q4
    'demolitionist dedication': { steps: [up('Engineering Lore')] }, // M0D2CQgASNfdZBrl
    'draconic acolyte dedication': { steps: [loreOrFree('Dragon Lore', true)] }, // uhfn5IuLPekAYCDf
    'wild hunter dedication': { steps: [trained('Hunting Lore', { granted: true })] }, // 3urmaBBJ1obyU90b (Feybound p. 30): Additional Lore for Hunting Lore, no replacement
    'eagle knight dedication': { steps: [loreOrFree('Politics Lore', true)] }, // 2shqQYK6l3RUEqiQ
    'edgewatch detective dedication': { steps: [{ // 6b8DiNx4c1zPZ7RP
        rank: 'trained',
        pick: { kind: 'skill', options: ['Society', 'Thievery'], untrainedFirst: true, ifAllTrained: FREE_SKILL },
    }] },
    'firework technician dedication': { steps: [up('Fireworks Lore')] }, // MVbNnjqQOK9d8Ki3
    'ghost hunter dedication': { steps: [{ // mkp6lhBbTASEmKwY
        rank: 'trained',
        pick: { kind: 'lore', options: ['Spirit Lore', 'Haunt Lore'], untrainedFirst: true, ifAllTrained: FREE_LORE },
    }] },
    'gladiator dedication': { steps: [loreOrFree('Gladiatorial Lore', true)] }, // Dm0YMEvSY0qg0jA0
    'golden league xun dedication': { steps: [{ // jTOxxy19o2VRJTbH: «or in two other skills … in which you're trained, if you were already an expert in the listed skills»
        rank: 'expert',
        pick: { kind: 'skill', options: ['Athletics', 'Deception', 'Intimidation', 'Stealth'], count: 2,
            untrainedFirst: true, ifAllTrained: { kind: 'skill', options: 'trained', rank: 'expert' } },
    }] },
    'golden legionnaire dedication': { steps: [loreOrFree('Warfare Lore', true)] }, // 2z583cNP2e585eJC
    // «Trained in Society and another skill of your choice; if already trained in Society, an additional skill»: the free skill is
    // always due. Society comes first, so that the free pick cannot list it and then open its own replacement
    'investigator dedication': { steps: [ // CZXhJS55rG5H6PpB
        trained('Society', { already: { atLeast: 1, pick: FREE_SKILL } }),
        { rank: 'trained', pick: { kind: 'skill' } },
    ] },
    // «Trained, or expert if already trained»: the feat's own choice and rules do it, no other skill
    'captivator dedication': { steps: [], readsRank: true }, // IrxtH1BFlUOS0DnQ
    'marshal dedication': { steps: [], readsRank: true }, // MYzRfNExDYp25rro
    'ice crafter': { steps: [up('Crafting')] }, // 0evTnx67DYsxWtg3 (Pactbound Initiate): trained in Crafting, expert if already trained (Magical Crafting is a GrantItem)
    'know the beat': { steps: [{ // 9lyFxaoZjF1ZjVN9 (Zephyr Guard)
        rank: 'trained', pick: { kind: 'lore', options: ['Guild Lore', 'Legal Lore', 'Mercantile Lore', 'Underworld Lore'] },
    }] },
    'zephyr guard dedication': { steps: [up('Katapesh Lore')] }, // UyyrFtPWOo0qvXOv: the Society half is an ActiveEffectLike rule, only the Lore is text
    'witch dedication': { steps: [trained('@witchPatronSkill', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // y0vdu6DGhKKElmE6
    'gunslinger dedication': { steps: [trained('@gunslingerWay', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // USt0jwK8XI5loG4E
    'summoner dedication': { steps: [ // SwzPqEsLzZpNufvm: the two listed skills of the eidolon picked on the feat
        trained('@eidolonSkill0', { already: { atLeast: 1, pick: FREE_SKILL } }),
        trained('@eidolonSkill1', { already: { atLeast: 1, pick: FREE_SKILL } }),
    ], excludeGranted: true },
    'hedge mage dedication': { steps: [{ // R8yrfP6GDYT7gb0z
        // The chosen skill also decides the tradition of the archetype's spells (Impossible Magic): a skill already expert stays on offer
        rank: 'upgrade', pick: { kind: 'skill', options: ['Arcana', 'Nature', 'Occultism', 'Religion'], offerRaised: true },
    }] },
    'jalmeri heavenseeker dedication': { steps: [{ // Ze9vb0wlRmWWqnXC
        rank: 'trained',
        pick: { kind: 'skill', options: ['Acrobatics', 'Occultism'], untrainedFirst: true, ifAllTrained: { kind: 'skill', options: ['Acrobatics', 'Occultism'], rank: 'expert' } },
    }] },
    'kitharodian actor dedication': { steps: [up('Society'), up('Theater Lore')] }, // Xiv87UvRqfLPqvin
    'living monolith dedication': { steps: [up('Ancient Osirion Lore')] }, // c4ao7b2T92fiM8jR
    'magaambyan attendant dedication': { steps: [{ // ZhToff996PnTESwb
        rank: 'upgrade', pick: { kind: 'skill', options: ['Arcana', 'Nature'] },
    }] },
    'nantambu chime-ringer dedication': { steps: [{ // 57K9il2Jxs8PmsYL
        rank: 'trained',
        pick: { kind: 'skill', options: ['Arcana', 'Occultism'], untrainedFirst: true, ifAllTrained: { kind: 'skill', options: ['Arcana', 'Occultism'], rank: 'expert' } },
    }] },
    'oatia skysage dedication': { steps: [{ // mrxAX7h5ya9Z7QV9
        rank: 'trained',
        pick: { kind: 'skill', options: ['Astronomy Lore', 'Occultism'], optionRanks: { 'Astronomy Lore': 'trained', Occultism: 'expert' } },
    }] },
    'ostilli host dedication': { steps: [up('Ostilli Lore')] }, // RxDq7SB7a97EMJbW
    'pathfinder agent dedication': { steps: [ // QnB5ArlO4wlRXQ2E
        { rank: 'upgrade', pick: { kind: 'skill' } },
        up('Pathfinder Society Lore'),
    ] },
    'prophet of kalistrade dedication': { steps: [expert('Society')] }, // OGCb4N1RL0w6JkR8
    'pure legion enforcer dedication': { steps: [ // dMzUm4TJ7KeX2DLR
        { whenAll: { skills: ['Intimidation', 'Religion'], atLeast: 2 }, extra: FREE_SKILL },
        up('Intimidation'), up('Religion'),
    ] },
    'rivethun emissary dedication': { steps: [expert('Diplomacy'), expert('Religion')] }, // H8w717IWBRyg8ugO
    'rose warden dedication': { steps: [trained('Deception', { // LlV0KHIebzdczgyD
        already: { atLeast: 1, pick: { kind: 'skill', options: ['Deception', 'Stealth'], rank: 'expert' } },
    })] },
    'sixth pillar dedication': { steps: [expert('Athletics', { // cTeRwExCGhfwJbkl
        already: { atLeast: 2, pick: { kind: 'skill', options: 'trained', rank: 'expert' } },
    })] },
    'stonebound dedication': { steps: [trained('Plane of Earth Lore', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // jp7nDEmyRUtR5KFG
    'tattooed historian dedication': { steps: [{ // oKjyD46NmkKx1OvO
        rank: 'trained',
        pick: { kind: 'skill', options: ['Diplomacy', 'Performance'], untrainedFirst: true, ifAllTrained: FREE_SKILL },
    }] },
    'thaumaturge dedication': { steps: [ // gQAQRHxpFKEkNQFs: the four-skill choice is its own ChoiceSet, only the fallback is here
        { whenAll: { skills: ['Arcana', 'Nature', 'Occultism', 'Religion'], atLeast: 1 }, extra: FREE_SKILL },
    ] },
    // "Trained in your choice of X or Y; if you are already trained in both, a skill of your choice": the X/Y pick is the feat's own ChoiceSet, only the fallback is here
    'monk dedication': { steps: [{ whenAll: { skills: ['Acrobatics', 'Athletics'], atLeast: 1 }, extra: FREE_SKILL }] },
    'fighter dedication': { steps: [{ whenAll: { skills: ['Acrobatics', 'Athletics'], atLeast: 1 }, extra: FREE_SKILL }] }, // mvNa9KfQooHYEXoA
    'battle harbinger dedication': { steps: [{ whenAll: { skills: ['Acrobatics', 'Athletics'], atLeast: 1 }, extra: FREE_SKILL }] }, // K7YK5ESDoreohCe8
    'captain dedication': { steps: [{ whenAll: { skills: ['Diplomacy', 'Intimidation'], atLeast: 1 }, extra: FREE_SKILL }] }, // bw2atPkRJL83Av9G
    'trick driver dedication': { steps: [expert('Driving Lore')] }, // 1hyC4aiLMBSwM9Z1
    'turpin rowe lumberjack dedication': { steps: [up('Milling Lore'), up('Forest Lore')] }, // 0icxuITlxUBfeomX
    'twilight talon dedication': { steps: [loreOrFree('Espionage Lore', true)] }, // q8xL4l04rFcc126W
    'ulfen guard dedication': { steps: [loreOrFree('Warfare Lore', true)] }, // w9HxCfZLsFcwXJRS
    'undead slayer dedication': { steps: [ // pPA2YF6Dal0PClWA
        { rank: 'upgrade', pick: { kind: 'lore', count: 2 } },
    ] },
    'vehicle mechanic dedication': { steps: [expert('Crafting')] }, // fL5lO5Odp7iJPkan
    'animal actor': { steps: [up('Nature'), { rank: 'upgrade', pick: { kind: 'lore', count: 1 } }] }, // pShjDoTqAdX1m3DK
    'war mage dedication': { steps: [loreOrFree('Warfare Lore', true)] }, // OlGO7dCLaghUXlQb
    'viking dedication': { steps: [loreFeat('Sailing Lore'), loreFeat('Warfare Lore')] }, // JuEUNrvsxOYdXeYL (PC2): Additional Lore for both
    'wylderheart dedication': { steps: [loreOrFree('Demon Lore', true)] }, // pwiUuuUtifbAkaHl

    // The rank depends on prior training, not on how many times the sheet is recalculated.
    'operatic adventurer': { steps: [{ skill: 'Theater Lore', rank: 'expertOrMaster' }] }, // d86XC1EmGQ7erkul
    "devil's eye": { steps: [expert('Legal Lore', { after: [[7, 'master'], [15, 'legendary']] })] }, // ncXK0Cc8dZ9TilSC

    // ---- 9.2 ancestry feats -----------------------------------------------------------------------
    // The granted Additional Lore copy supplies the progression. Only prior training opens a replacement.
    'athamaru lore': ancestryTraining('Athamaru Lore', 'Athletics', 'Nature'), // IK0WZloS3Hiqn4Uc
    'automaton lore': ancestryTraining('Automaton Lore', 'Arcana', 'Crafting'), // CF43oiymCFVVEkVS
    'awakened animal lore': ancestryTraining('Awakened Animal Lore', 'Arcana', 'Nature'), // 0faPAjBozoKxMAo3
    'bugbear lore': ancestryTraining('Bugbear Lore', 'Intimidation', 'Stealth'), // RcIJECtYnV9Vi8CK
    'catfolk lore': ancestryTraining('Catfolk Lore', 'Acrobatics', 'Survival'), // eqBWab1J5Be24YAl
    'centaur lore': ancestryTraining('Centaur Lore', 'Medicine', 'Nature'), // tymFMTQHBXwdUoUg
    'changeling lore': ancestryTraining('Hag Lore', 'Deception', 'Occultism'), // 4mLlHpD41101H0Iy
    'dragon lore': ancestryTraining('Dragon Lore', 'Diplomacy', 'Intimidation'), // vXNWjiUxu79S2vUN
    'duskwalker lore': ancestryTraining('Boneyard Lore', 'Medicine', 'Religion'), // O5v8yaeCbjKeXfyi
    'dwarven lore': ancestryTraining('Dwarf Lore', 'Crafting', 'Religion'), // 9bnkx6VgcO5mOk5b
    'elven lore': ancestryTraining('Elf Lore', 'Arcana', 'Nature'), // zki5qdM5IQcAiscM
    'faun lore': ancestryTraining('Faun Lore', 'Acrobatics', 'Performance'), // EuSnDtbpgphIpYNx
    'fetchling lore': ancestryTraining('Netherworld Lore', 'Occultism', 'Stealth'), // izuErgHfh90KctAL
    'goblin lore': ancestryTraining('Goblin Lore', 'Nature', 'Stealth'), // sm6Y3fTcltxE8N0p
    'gremlin lore': ancestryTraining('Gremlin Lore', 'Stealth', 'Thievery'), // SwCNrIqUsivtdYTA
    'halfling lore': ancestryTraining('Halfling Lore', 'Acrobatics', 'Stealth'), // VU07hybqzUXIJ6l2
    'hobgoblin lore': ancestryTraining('Hobgoblin Lore', 'Athletics', 'Crafting'), // 13zaW8ZHRWnRe2pj
    'jotunborn lore': ancestryTraining('Jotunborn Lore', 'Occultism', 'Survival'), // IWQsYjk17aDAZ4eM
    'kholo lore': ancestryTraining('Kholo Lore', 'Stealth', 'Survival'), // rWiddU8fHl0TraoN
    'kobold lore': ancestryTraining('Kobold Lore', 'Stealth', 'Thievery'), // IElFaS5i10MFYIvq
    'leshy lore': ancestryTraining('Leshy Lore', 'Nature', 'Stealth'), // i5W5aGWEiyo1vt2d
    'merfolk lore': ancestryTraining('Merfolk Lore', 'Arcana', 'Society'), // CLSRqsf3BDhLfku6
    'minotaur lore': ancestryTraining('Minotaur Lore', 'Society', 'Stealth'), // Aw0kevD364Kqu1qB
    'nymph lore': ancestryTraining('Nymph Lore', 'Nature', 'Survival'), // 59yzFvad1OzWXOJF
    'orc lore': ancestryTraining('Orc Lore', 'Athletics', 'Survival'), // 254C4rqrE8APDfCf
    'ratfolk lore': ancestryTraining('Ratfolk Lore', 'Acrobatics', 'Stealth'), // mQYO501xyMgtIQ3W
    'sage of scattered leaves': ancestryTraining('Yaksha Lore', 'Religion', 'Nature'), // LeQLGSemx7x0sL7s
    'samsaran lore': ancestryTraining('Samsaran Lore', 'Religion', 'Society'), // eIXMBNTsA7yXzM9Q
    'sarangay lore': ancestryTraining('Sarangay Lore', 'Nature', 'Survival'), // HhgIofEsA7HwjO6U
    'sprite lore': ancestryTraining('Sprite Lore', 'Nature', 'Performance'), // a5TGxCIN8zKwn7Tw
    'strix lore': ancestryTraining('Strix Lore', 'Acrobatics', 'Nature'), // HOXxEa7sAeAxpKHb
    'tanuki lore': ancestryTraining('Tanuki Lore', 'Deception', 'Performance'), // dH7ZyYArCHJfpKRi
    'tengu lore': ancestryTraining('Tengu Lore', 'Society', 'Survival'), // GjQZMmw2sz8OyLxj
    'tripkee lore': ancestryTraining('Tripkee Lore', 'Nature', 'Stealth'), // 5VWItcyt3Mx6mbSK
    'vampire lore': ancestryTraining('Vampire Lore', 'Society', 'Religion'), // i0iyW1I7TylEgpV6
    'wayang lore': ancestryTraining('Wayang Lore', 'Performance', 'Stealth'), // riuC44zpzZLGJUul
    'yaoguai historian': ancestryTraining('Yaoguai Lore', 'Occultism'), // FL3H9LtPQmuOKMvT

    // Fixed skills. Other benefits and original ChoiceSets stay on the feat.
    'angelkin': ancestryTraining('Society'), // ydgCsYsgqSkFWEDK
    'arcane dragonblood': ancestryTraining('Arcana'), // oqWclVuvEOh7R5og
    'artisanal crafter': ancestryTraining('Crafting'), // 5myj1WCLzifR2ev6
    'battleblooded': ancestryTraining('Intimidation'), // eAAPdjByxKA1ILaX
    'beast trainer': ancestryTraining('Nature'), // wtTye8OrC9cuK7YP
    'beastbrood': ancestryTraining('Society'), // yHHXrITmD70VteIn
    "caretaker's intuition": ancestryTraining('Nature'), // ZFDb4EsYReQUdBPG
    'catch the details': ancestryTraining('Society'), // 9eDA2RLnrBBlCvce
    'creative prodigy': ancestryTraining('Performance'), // 3J0NxeHcA1h9eToK
    'divine dragonblood': ancestryTraining('Religion'), // axDwTLGN32Qfv0SD
    'dustsoul': ancestryTraining('Survival'), // yEbXxbD317IZgtsN
    'earned glory': ancestryTraining('Performance'), // nfERPRCITBp970HO
    'elemental embellish': ancestryTraining('Intimidation'), // VZDJgGm5LGb1Pdck
    'elemental trade': ancestryTraining('Crafting'), // QsPvKvt4S1PR7kr7
    'expressive face': ancestryTraining('Diplomacy'), // EMHqmGu7ySkMrSoI
    'extra squishy': ancestryTraining('Acrobatics'), // 2bNd89jYmEO8wSay
    'eye for treasure': ancestryTraining('Crafting'), // nB8BD9rIg9hfFGns
    'fascinated by society': ancestryTraining('Society'), // NB8AiwWXLbOsKhOE
    'flexible form': ancestryTraining('Acrobatics'), // u7FPgOjbSOmCTSD9
    'folk healer': ancestryTraining('Medicine', 'Occultism'), // ua0O6tQ3D5099mmH
    'gemsoul': ancestryTraining('Performance'), // o6MXyjSgavTzU5AS
    'idyllkin': ancestryTraining('Nature'), // 0bHLavDPj7KOAGEu
    'jotunborn grappler': ancestryTraining('Athletics'), // uPatc0BGdbn5M0Hl
    'miresoul': ancestryTraining('Acrobatics'), // xruboxaTF6nw8l7M
    "nosoi's mask": ancestryTraining('Intimidation'), // wEtN2NkqW4z4GUON
    'occult dragonblood': ancestryTraining('Occultism'), // 4xP7rC0gmEb66bAY
    'overlooked mastermind': ancestryTraining('Deception'), // KuD4Yplwcdolhjsu
    'pelagic aptitude': ancestryTraining('Survival'), // Y8c8hAyjNAiqgxAO
    'pitborn': ancestryTraining('Athletics'), // gxQheZ4xuDWwyzy4
    'prairie rider': ancestryTraining('Nature'), // A9HQ2bMAge2aGgWx
    'primal dragonblood': ancestryTraining('Nature'), // XAsPe0mfxfQpgvCR
    'quicksoul': ancestryTraining('Acrobatics'), // 2piYyNIoMJAZeOOW
    'riftmarked': ancestryTraining('Occultism'), // khsosF7v8FexrL2h
    'ru-shi': ancestryTraining('Society'), // 23F2oqjL7SAMW3Ud
    "scholar's inheritance": ancestryTraining('Crafting'), // KRMdfPcNCE7AVsEo
    'seasong': ancestryTraining('Performance'), // dwleUePjjZAFRxRg
    "shoki's argument": ancestryTraining('Diplomacy'), // B4e8V5nExlScjojY
    'shrouded mien': ancestryTraining('Deception'), // qxQf0HiYBh26mCMT
    'silent stone': ancestryTraining('Stealth'), // 1Doigqr1vBzg0tWU
    'sinister appearance': ancestryTraining('Intimidation'), // Hy8SPadSjukKq078
    'skull creeper': ancestryTraining('Intimidation'), // VV7vbDzcO8vdD3OO
    'snare setter': ancestryTraining('Crafting'), // eMmdBpbMrpIuGowo
    'sociable': ancestryTraining('Diplomacy'), // tn7K5lbnF87rZ659
    'startling appearance (fleshwarp)': ancestryTraining('Intimidation'), // Iqa96LHn3Bs2xEJA
    'story crooner': ancestryTraining('Performance'), // Lug2p9E065L05Rhi
    'suli-jann': ancestryTraining('Survival'), // GPsYtPdkAkk710F3
    'surface culture': ancestryTraining('Society'), // hkMQGiTJCLVAWHy0
    'svetocher': ancestryTraining('Diplomacy'), // P1dk0LTWkQ1LT1ai
    'tangle of limbs': ancestryTraining('Athletics'), // lXa8w9W4BIFkuagU
    'tinkering fingers': ancestryTraining('Crafting'), // wTT8ieLvfWsZZaWT
    'transposable compliance': ancestryTraining('Medicine'), // PdIN91xKsZ4z7p17
    "traveler's counsel": ancestryTraining('Diplomacy'), // 9Mmp4Pc2iBRsAbUl
    'vandal': ancestryTraining('Thievery'), // 7ZwXUlnqjj9zEYbO
    'warren navigator': ancestryTraining('Survival'), // 9Orkgjgfx8AILuqD
    'well-met traveler': ancestryTraining('Diplomacy'), // 9t4x8vRmQikEl4vP
    'woodworker': ancestryTraining('Crafting'), // uofXCv2t8C2IRsr0
    "you're so cute!": ancestryTraining('Performance'), // z5meCd4ZidBAPtUt

    // The original skill ChoiceSet remains first. Only an exhausted list gives a free pick.
    'learn by watching': { picksByStep: true, steps: [
        { whenAll: { skills: ['Crafting', 'Medicine', 'Performance'], atLeast: 1 }, extra: FREE_SKILL },
    ] },
    'nephilim lore': { picksByStep: true, excludeGranted: true, steps: [
        skillOrFree('Religion'),
        { whenAll: { skills: ['Diplomacy', 'Intimidation'], atLeast: 1 }, extra: FREE_SKILL },
    ] },

    // Plain trained ranks, not the scaling Additional Lore feat.
    'anadi lore': ancestryTraining('Anadi Lore', 'Crafting', 'Survival'), // j54VJmwwAQZBlS6J
    'android lore': ancestryTraining('Android Lore', 'Crafting', 'Thievery'), // 1r514EjD9YrZJ5rk
    'azarketi lore': ancestryTraining('Azarketi Lore', 'Athletics', 'Nature'), // xjwI1DlJvb7Rg6TG
    'conrasu lore': ancestryTraining('Conrasu Lore', 'Crafting', 'Occultism'), // kBxgo589ctJsBwJj
    'embodied legionary subjectivity': ancestryTraining('Warfare Lore', 'Arcana', 'Athletics'), // 5qJBjjitpHjkX5Wh
    'ghoran lore': ancestryTraining('Ghoran Lore', 'Arcana', 'Nature'), // JQTP0XdI1XVAvBIn
    'goloma lore': ancestryTraining('Goloma Lore', 'Stealth', 'Survival'), // vNDCXpumBONpk5JO
    'kitsune lore': ancestryTraining('Kitsune Lore', 'Diplomacy', 'Deception'), // b60ZCgKoaVDgMhBk
    'shoony lore': ancestryTraining('Shoony Lore', 'Diplomacy', 'Survival'), // yCaWcKlpbAfebqlO
    'vanara lore': ancestryTraining('Vanara Lore', 'Survival', 'Thievery'), // qZStZXyAj6kSAKQo
    'axiomatic lore': ancestryTraining('Axis Lore', 'Diplomacy', 'Society'), // eWUTE7Ln3MwX6uer
    'hellspawn': ancestryTraining('Legal Lore', 'Deception'), // EXVHePH8alsTZ5TB
    'vishkanya lore': ancestryTraining('Vishkanya Lore', 'Performance', 'Stealth'), // pgsSUJehsKZXlRp7
    'ancestral insight': ancestryTraining('Alghollthu Lore', 'Azlanti Lore'), // n7JXquVGxQOfrCsf
    // Keep the original Lore at index 0, even when Crafting or Occultism is already trained.
    'nagaji lore': { picksByStep: true, excludeGranted: true, steps: [
        { rank: 'trained', pick: { kind: 'lore', options: ['Nagaji Lore', 'Naga Lore'], untrainedFirst: true, ifAllTrained: FREE_LORE } },
        skillOrFree('Crafting'), skillOrFree('Occultism'),
    ] }, // E5TRKeB63rC910PC
    // Guns & Gears, Dongun Education: choose two now. The first explicit rank is expert at level 2.
    'dongun education': { picksByStep: true, steps: [{ rank: 'untrained', pick: {
        kind: 'lore', options: ['Engineering Lore', 'Explosive Lore', 'Firearm Lore'], count: 2,
    }, after: [[2, 'expert'], [7, 'master'], [15, 'legendary']] }] }, // qvxHGcOUYVG7Tqt4
    'quah bond': { steps: [trained('@quahSkill', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // liqDAd5xk2b3xzeE
    'old soul': { steps: [{ rank: 'trained', pick: { kind: 'skill', count: 2 } }] }, // XXAqMjml33jnQiDO
    'natural performer': ancestryTraining('Performance'), // ojp39fVYqFBGAw38 (the Performance skill feat is not granted)
    'avowed insight': { steps: [{ rank: 'trained', pick: { kind: 'lore' } }] }, // G0Iw8ltK3Dfav8B8
    // "Trained in X (or another skill of your choice, if you were already trained in X)": the X rank is also an ActiveEffectLike rule (same result), the fallback pick is here
    'bouncy goblin': { steps: [trained('Acrobatics', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // AlhyF8LCW011w9kq
    'adroit manipulation': { steps: [trained('Thievery', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // Ugw1zZStQhg6iz8h
    'innocuous': { steps: [trained('Deception', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // E1sjYRb4zsZVrzrN
    'harmless doll': { steps: [trained('Deception', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // IAXWdFXwjFChojeb
    'round ears': { steps: [trained('Deception', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // ecJms2jtd6cZ5rQK
    'childlike plant': { steps: [trained('Deception', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // rypk6QBqwz9biJuF
    // Hellknight Preferment (liv 6): "expert in Intimidation (or in another skill in which you're trained of your choice, if you were already an expert in Intimidation)"
    'hellknight preferment': { steps: [expert('Intimidation', { already: { atLeast: 2, pick: { kind: 'skill', options: 'trained', rank: 'expert' } } })] }, // oNh2vedij8xbDbph
    'shisk lore': { steps: [loreFeat('Shisk Lore'),{ rank: 'trained', pick: { kind: 'lore', count: 3 } }] }, // MqDLaBypDyp1VQKg

    // ---- 9.3 class feats --------------------------------------------------------------------------
    'arcane evolution': { steps: [{ rank: 'trained', pick: { kind: 'skill' } }] }, // qxh4evekG28Gt1vj (Sorcerer): trained in one skill of your choice
    'occult evolution': { steps: [{ rank: 'trained', pick: { kind: 'skill' } }] }, // lL2fQJ2oRyBgga8Q (Sorcerer, PC2): trained in one skill of your choice
    'final union': { steps: [{ rank: 'trained', pick: { kind: 'lore' } }] }, // e2tvXcAf6cOXkw3A (Necromancer): Additional Lore on a topic the spirit knew (usually Warfare Lore)
    'munitions crafter': { picksByStep: true, steps: [skillOrFree('Crafting')] }, // lFVqejlf52cdYrZy
    'underworld investigator': { picksByStep: true, steps: [loreOrFree('Underworld Lore', false)] }, // pgIrr8xrlCXbRAeo
    'dual studies': { steps: [ // 2Lcwqwq8CF40TYHd: you learn one of the two skills, the eidolon the other
        { rank: 'trained', after: [[7, 'expert']], pick: { kind: 'skill' } },
        { rank: 'trained', pick: { kind: 'skill', eidolon: true } },
    ] },
};

/** Heritages (names lowercase) */
const HERITAGE_GRANTS: Record<string, FeatSkillGrant> = {
    'lorekeeper shisk': { steps: [ // Fgysc0A1pFQE8PMA: a Lore and another Int/Wis skill, expert at 5th level
        { rank: 'trained', after: [[5, 'expert']], pick: { kind: 'lore' } },
        { rank: 'trained', after: [[5, 'expert']], pick: { kind: 'skill', options: INT_WIS_SKILLS } },
    ] },
    'born of item': { steps: [{ rank: 'trained', pick: { kind: 'lore' } }] }, // kHvlHDq5hs2JDG0Y
    'tsukumogami poppet': { steps: [{ rank: 'trained', pick: { kind: 'lore' } }] }, // cKgxEWnRVazFPi3M
    'old-blood vishkanya': { steps: [trained('Society', { already: { atLeast: 1, pick: FREE_SKILL } })] }, // PbXqlzRdQbKLQx1R
};

/** Thaumaturge: Esoteric Lore grows with level (trained at 1; expert 3, master 7, legendary 15), Charisma-based */
export const ESOTERIC_LORE_PROGRESSION: Array<[number, 'expert' | 'master' | 'legendary']> = [[3, 'expert'], [7, 'master'], [15, 'legendary']];

/** Necromancer: Undead Lore is trained at 1st level (Int), expert 3, master 7, legendary 15 (same steps as Esoteric Lore) */
export const UNDEAD_LORE_NAME = 'Undead Lore';

/**
 * How a grant depends on the ranks the character already has: 0 it does not (fixed ranks and picks), 1 the rank it gives does
 * («trained, or expert if already trained»), 2 it can give a pick instead («if already trained, another skill»).
 */
export function grantRankReading({ steps, readsRank }: FeatSkillGrant): 0 | 1 | 2 {
    if (steps.some(s => s.already || s.extra || s.whenAll || s.whenAny || s.pick?.untrainedFirst || s.pick?.ifAllTrained)) return 2;
    return readsRank || steps.some(s => [s.rank, ...Object.values(s.pick?.optionRanks ?? {})].some(r => r === 'upgrade' || r === 'raise' || r === 'expertOrMaster')) ? 1 : 0;
}

export function getFeatSkillGrantByName(name: string | undefined): FeatSkillGrant | undefined {
    return name ? FEAT_GRANTS[name.toLowerCase()] : undefined;
}

export function getHeritageSkillGrantByName(name: string | undefined): FeatSkillGrant | undefined {
    return name ? HERITAGE_GRANTS[name.toLowerCase()] : undefined;
}

export function getFeatSkillGrantNames(): string[] {
    return Object.keys(FEAT_GRANTS);
}
