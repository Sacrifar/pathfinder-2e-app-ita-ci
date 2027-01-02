/**
 * Archetype spell feats (audit item 7.3 / archetype B9): feats that grant a focus spell, and a focus point when stated.
 *
 * Two kinds of grants:
 *  - fixed: "You gain the X focus spell" (Counter Perform, Necrotic Bomber, Mantis Form, ...), keyed by feat name
 *  - choice-dependent: the spell comes from the choice made in the dedication (Arcane School Spell, Basic Bloodline Spell,
 *    Order Spell, First Revelation) or in the feat itself (Hybrid Study Spell). The resolver reads the stored feat choice and
 *    maps it through the same data the base classes use (wizard schools, sorcerer bloodlines / oracle mysteries, druid orders,
 *    magus hybrid studies).
 *
 * Feats are matched by name, so both storage forms of `featId` (slug and Foundry _id) work.
 * Focus pool rule: 'add' = the feat adds a point (also creates the pool), one per focus spell (Player Core p. 298), 'ifNone' = a pool
 * with no new focus spell, a point only when there is none, 'none' = no point (cantrips; qi spells, counted by getQiFocusPoints).
 * Pure functions: recalcSpells.processDevotionSpells stores the ids, focusCalculator adds the points.
 */

import type { Character, CharacterFeat, Proficiency } from '../types/character';
import { getFeats, getSpellById } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getArcaneSchoolById, getAllArcaneSchools } from './wizardArcaneSchool';
import { getInitialFocusSpellId, getBloodlineFocusSpellId, getSorcererBloodlineFocusSpells } from './sorcererBloodlineSpells';
import { getOwnDruidOrder, getDruidOrder, getOrderMagicSpellIds, getDruidOrderByRef, ADVANCED_ORDER_SPELLS } from './druidOrderSystem';
import { getDruidOrderFeatures, getOracleMysteryFeatures, parseOrderSpellName } from './archetypeChoiceOptions';
import { MAGUS_STUDIES, CONFLUX_FEATS, getSpellIdByName } from './magusSpellcasting';
import { getFeatGraveSpell } from '../data/necromancerData';
import { getDedicationEidolon } from './summonerDedication';
import { DOMAINS, getDomainSpells, splinterFaith } from './clericDomainSystem';
import { isVindicator } from './rangerHuntersEdge';
import { compareFeatSlots, getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { getWitchFeatHexes, type WitchFeatHex } from './witchSpells';
import { getDedicationSpellcastingList, type DedicationSpellcasting } from './dedicationSpellcasting';
import { getRuleSpellcastingRank } from './spellcastingRankRules';
import { ARCHETYPE_SPELL_PICKS, ARCHETYPE_SPELL_PICK_FLAG } from './archetypeSpellPicks';
import { getClaimedDomains, getGodlingPortfolio, getActiveGodlingDomain, isGodlingOvercharged, isDevoutMagicSpellAllowed, CLAIM_CARDINAL_FEAT, GODLING_DEDICATION_FEAT, GODLING_DOMAIN_FLAG } from './archetypeDomainFeats';

/** 'extra' = +1 point on top of the pool (Additional Shadow Magic), never creates the pool by itself */
export type ArchetypePoolRule = 'add' | 'ifNone' | 'none' | 'extra';

type ChoiceKind = 'advancedOrder' | 'school' | 'bloodline' | 'order' | 'mystery' | 'hybridStudy' | 'redMantis' | 'deityDomain' | 'deityDomainAdv' | 'oracleDomain' | 'oracleDomainAdv' | 'archDomain' | 'archDomainAdv' | 'devoutMagic' | 'shadowMagic' | 'shadowMagicAdditional'
    | 'wardenInitial' | 'wardenAdvanced' | 'wardenMasterful' | 'wardenPeerless' | 'qiSpell1' | 'qiSpell3' | 'qiSpell8' | 'qiSpell9'
    | 'perfectKi6' | 'perfectKi10' | 'perfectKi14' | 'perfectKi18';

/**
 * Student of Perfection: the qi spell of each Perfect Ki feat depends on the School of Perfection picked with the
 * Dedication (ChoiceSet houseOfPerfectionElement: fire / water / air / earth). Index = feat tier (Adept 6, Expert 10,
 * Exemplar 14, Grandmaster 18).
 */
export const PERFECT_KI_SPELLS: Record<string, [string, string, string, string]> = {
    fire: ['Unblinking Flame Revelation', 'Unblinking Flame Aura', 'Unblinking Flame Emblem', 'Unblinking Flame Ignition'],
    water: ['Unbreaking Wave Advance', 'Unbreaking Wave Vapor', 'Unbreaking Wave Barrier', 'Unbreaking Wave Containment'],
    air: ['Unfolding Wind Rush', 'Unfolding Wind Buffet', 'Unfolding Wind Blitz', 'Unfolding Wind Crash'],
    earth: ['Untwisting Iron Buffer', 'Untwisting Iron Roots', 'Untwisting Iron Augmentation', 'Untwisting Iron Pillar'],
};
const PERFECT_KI_TIER: Partial<Record<ChoiceKind, number>> = { perfectKi6: 0, perfectKi10: 1, perfectKi14: 2, perfectKi18: 3 };
/** Spell DC / attack rank given by the Perfect Ki feat ("You become an expert / master in occult spell DCs and occult spell attack rolls") */
export const PERFECT_KI_RANK: Record<string, 'expert' | 'master'> = { 'Perfect Ki Expert': 'expert', 'Perfect Ki Exemplar': 'expert', 'Perfect Ki Grandmaster': 'master' };
export const STUDENT_OF_PERFECTION_DEDICATION = 'Student of Perfection Dedication';

interface ArchetypeSpellFeatDef {
    /** Feat name (English, as in the data) */
    feat: string;
    pool: ArchetypePoolRule;
    /** Fixed spell by name */
    spell?: string;
    /** Spell depends on a stored choice */
    choice?: ChoiceKind;
    /** archDomain / archDomainAdv: ChoiceSet flag of the domain picked on the feat itself (see archetypeDomainFeats) */
    flag?: string;
    /** Tradition of the focus spell when it cannot be read from the spell data (focus spells have no traditions) */
    tradition?: 'arcane' | 'divine' | 'occult' | 'primal';
    /** Spellcasting attribute the feat states for its spells (Holy Bloom: Wisdom); Charisma when absent */
    keyAbility?: 'int' | 'wis';
    /** A second fixed spell of the same feat (Rites of Liberation): same pool rule, a point of its own */
    also?: string;
    /**
     * SR8b: the feat states a tradition (to read the spell) but NO attribute / rank of its own: the spell uses the tradition,
     * attribute and rank of the character's class source (Ranger warden spells, Druid Advanced Elemental Spell), so in
     * getSpellSources the focus-feat source copies the class (or casting-dedication) source; the def values are only the fallback.
     * A class name instead of `true`: only that class's casting is followed (Wings of the Dragon, a sorcerer bloodline spell).
     */
    followsClassCasting?: boolean | 'Sorcerer';
    /** Grants a focus pool but no spell (Psi Development) */
    poolOnly?: boolean;
    /** The spell is picked on the feat itself from ARCHETYPE_SPELL_PICKS */
    pick?: boolean;
    /** Cleric domain feat: its spells are resolved together, from the domain system, only without the Cleric class */
    fromClericDomains?: boolean;
    /** The spell is cast with this caster dedication's tradition and attribute (Seeker of Truths: the Eldritch Researcher cantrip's) */
    archetype?: string;
}

export const ARCHETYPE_SPELL_FEATS: ArchetypeSpellFeatDef[] = [
    // Choice-dependent (core class archetypes)
    { feat: 'Arcane School Spell', choice: 'school', pool: 'add' },
    { feat: 'Red Mantis School Spell', choice: 'redMantis', pool: 'add' },
    { feat: 'Basic Bloodline Spell', choice: 'bloodline', pool: 'add' },
    { feat: 'Order Spell', choice: 'order', pool: 'add' },
    // Druid class feat: advanced order spell of the character's own order (flame / stone / storm / wave)
    { feat: 'Advanced Elemental Spell', choice: 'advancedOrder', pool: 'add', tradition: 'primal', followsClassCasting: true },
    { feat: 'First Revelation', choice: 'mystery', pool: 'add' },
    { feat: 'Hybrid Study Spell', choice: 'hybridStudy', pool: 'add' },
    // Shadowdancer: the spell (Shadow Jump or Dance of Darkness) is chosen on the feat itself; Additional Shadow Magic adds a point
    { feat: 'Shadow Magic', choice: 'shadowMagic', pool: 'add', tradition: 'occult' },
    { feat: 'Additional Shadow Magic', choice: 'shadowMagicAdditional', pool: 'extra', tradition: 'occult' },
    // Ranger warden feats: the warden spell is chosen on the feat (repeatable, a different spell each time)
    { feat: 'Initiate Warden', choice: 'wardenInitial', pool: 'add', tradition: 'primal', followsClassCasting: true },
    { feat: 'Advanced Warden', choice: 'wardenAdvanced', pool: 'add', tradition: 'primal', followsClassCasting: true },
    { feat: 'Masterful Warden', choice: 'wardenMasterful', pool: 'add', tradition: 'primal', followsClassCasting: true },
    { feat: 'Peerless Warden', choice: 'wardenPeerless', pool: 'add', tradition: 'primal', followsClassCasting: true },
    // Fixed spells
    { feat: 'Counter Perform', spell: 'Counter Performance', pool: 'add' },
    { feat: 'Anthemic Performance', spell: 'Courageous Anthem', pool: 'none' },
    { feat: 'Psi Development', poolOnly: true, pool: 'ifNone' },
    { feat: 'Necrotic Bomber', spell: 'Necrotic Bomb', pool: 'add' },
    // Tradition and attribute written in the text of the Dedication / feat (so the spell has its own source, not the neutral block): Beastmaster Dedication
    // "Your key spellcasting attribute for beastmaster archetype spells is Charisma, and they are primal spells"
    { feat: 'Spirit of the Beast', spell: 'Spirit of the Beast', pool: 'add', tradition: 'primal' },
    { feat: "Beastmaster's Trance", spell: 'Beastmaster Trance', pool: 'add' },
    { feat: 'Mantis Form', spell: 'Mantis Form', pool: 'add' },
    // Sun's Fury: "Your Bright Lion focus spells are divine spells ... using Charisma as your spellcasting ability score"
    { feat: "Sun's Fury", spell: "Sun's Fury", pool: 'add', tradition: 'divine' },
    { feat: 'Transcribe Moment', spell: 'Transcribe Moment', pool: 'add' },
    // Knight Reclaimant: "Your knight reclaimant focus spells are divine spells ... Your key spellcasting ability for these spells is Charisma"
    { feat: 'Invoke the Crimson Oath', spell: 'Invoke the Crimson Oath', pool: 'add', tradition: 'divine' },
    // For Love, For Lightning: same text (divine, "Charisma is the key spellcasting ability for knight reclaimant focus spells"); Crimson Oath Devotion raises the base statistic (getFeatSpellcastingRank)
    { feat: 'For Love, For Lightning', spell: 'For Love, For Lightning', pool: 'add', tradition: 'divine' },
    { feat: 'Shall not Falter, Shall not Rout', spell: 'Shall not Falter, Shall not Rout', pool: 'add', tradition: 'divine' },
    { feat: 'Magic Warrior Aspect', spell: 'Magic Warrior Aspect', pool: 'add' },
    { feat: 'Magic Warrior Transformation', spell: 'Magic Warrior Transformation', pool: 'add' },
    { feat: 'Pin the Spears in the Lamb', spell: 'Pin the Spears in the Lamb', pool: 'add' },
    { feat: 'Glimpse the Netherworld', spell: 'Glimpse the Netherworld', pool: 'add' },
    // Waking Dream (Dark Archive Remastered): "your spellcasting attribute for these spells is Wisdom"; the tradition is not written, so none here (attribute only:
    // getArchetypeFeatKeyAbilityOnly, read by processDevotionSpells for a character with no other casting)
    { feat: 'Waking Dream', spell: 'Waking Dream', pool: 'add', keyAbility: 'wis' },
    { feat: 'Shielding Formation', spell: 'Shielding Formation', pool: 'add' },
    { feat: 'Familiar Form', spell: 'Familiar Form', pool: 'add' },
    { feat: "Spellmaster's Ward", spell: "Spellmaster's Ward", pool: 'add' },
    { feat: 'Perfect Strike', spell: 'Perfect Strike', pool: 'add', tradition: 'occult' },
    // Student of Perfection: the qi spell depends on the School of Perfection of the Dedication (no school: nothing, no point)
    // SR8b: Student of Perfection grants the Qi Spells feat "as a monk does" ("Your ki spells from Student of Perfection are occult
    // spells"): the monk qi spells' key attribute is Wisdom (PC2, Qi Spells sidebar), so Perfect Ki spells are occult / Wisdom.
    { feat: 'Perfect Ki Adept', choice: 'perfectKi6', pool: 'add', tradition: 'occult', keyAbility: 'wis' },
    { feat: 'Perfect Ki Expert', choice: 'perfectKi10', pool: 'add', tradition: 'occult', keyAbility: 'wis' },
    { feat: 'Perfect Ki Exemplar', choice: 'perfectKi14', pool: 'add', tradition: 'occult', keyAbility: 'wis' },
    { feat: 'Perfect Ki Grandmaster', choice: 'perfectKi18', pool: 'add', tradition: 'occult', keyAbility: 'wis' },
    { feat: 'Gaze of Veracity', spell: 'Glimpse the Truth', pool: 'add' },
    { feat: "Vindicator's Judgment", spell: "Vindicator's Judgment", pool: 'add' },
    // Shadow Illusion (Shadow Magic: "Shadowdancer focus spells are occult spells ... your spellcasting ability for these spells is Charisma"): the text also gives
    // "expert in occult spell attack rolls and DCs", which is the feat's `subfeatures` rank 2 on the one spell statistic (getFeatSpellcastingRank): no obstacle left
    { feat: 'Shadow Illusion', spell: 'Shadow Illusion', pool: 'add', tradition: 'occult' },
    { feat: 'Speaking Sky', spell: 'Speaking Sky', pool: 'add' },
    { feat: 'Steal the Sky', spell: 'Steal the Sky', pool: 'add' },

    // Class feats (audit 7.4). Rule used for the pool: a feat that teaches a focus spell adds 1 point (also when the text
    // does not repeat it); composition / link / order cantrips add none. The five Bard feats already handled by
    // devotionSpellSources (Hymn of Healing, Lingering Composition, Soothing Ballad, Fortissimo Composition, House of
    // Imaginary Walls) are not repeated here, otherwise their point would count twice.
    // Ranger warden spells (Heal Companion: "a focus pool of 1"; the others: "increase the pool by 1")
    { feat: 'Heal Companion', spell: 'Heal Companion', pool: 'add' },
    { feat: 'Magic Hide', spell: 'Magic Hide', pool: 'add' },
    { feat: 'Snare Hopping', spell: 'Snare Hopping', pool: 'add' },
    { feat: "Ranger's Bramble", spell: "Ranger's Bramble", pool: 'add' },
    { feat: 'Enlarge Companion', spell: 'Enlarge Companion', pool: 'add' },
    // Bard composition cantrips (no focus point)
    { feat: 'Song of Strength', spell: 'Song of Strength', pool: 'none' },
    { feat: 'Uplifting Overture', spell: 'Uplifting Overture', pool: 'none' },
    { feat: 'Rallying Anthem', spell: 'Rallying Anthem', pool: 'none' },
    { feat: 'Triple Time', spell: 'Triple Time', pool: 'none' },
    { feat: 'Dirge of Doom', spell: 'Dirge of Doom', pool: 'none' },
    { feat: 'Song of Marching', spell: 'Song of Marching', pool: 'none' },
    { feat: "Silver's Refrain", spell: "Silver's Refrain", pool: 'none' },
    { feat: 'Allegro', spell: 'Allegro', pool: 'none' },
    // Bard composition spells
    { feat: "Loremaster's Etude", spell: "Loremaster's Etude", pool: 'add' },
    { feat: "Songbird's Call", spell: "Songbird's Call", pool: 'add' },
    { feat: 'Ode to Ouroboros', spell: 'Ode to Ouroboros', pool: 'add' },
    { feat: 'Symphony of the Unfettered Heart', spell: 'Symphony of the Unfettered Heart', pool: 'add' },
    { feat: 'Fatal Aria', spell: 'Fatal Aria', pool: 'add' },
    { feat: 'Pied Piping', spell: 'Pied Piping', pool: 'add' },
    { feat: 'Song of the Fallen', spell: 'Song of the Fallen', pool: 'add' },
    { feat: 'Theatrical Throwdown', spell: 'Theatrical Throwdown', pool: 'add' }, // Feybound, Trickster muse
    // Champion devotion spells
    { feat: 'Light of Revelation', spell: 'Light of Revelation', pool: 'add' },
    { feat: 'Sun Blade', spell: 'Sun Blade', pool: 'add' },
    { feat: 'Spectral Advance', spell: 'Spectral Advance', pool: 'add' },
    // Monk qi spells: the spell is picked on the feat itself (1st / 3rd / 8th / 9th-rank monk qi spell). Their focus points are
    // counted per spell by getQiFocusPoints, not per feat.
    { feat: 'Qi Spells', choice: 'qiSpell1', pool: 'none' },
    { feat: 'Advanced Qi Spells', choice: 'qiSpell3', pool: 'none' },
    { feat: 'Master Qi Spells', choice: 'qiSpell8', pool: 'none' },
    { feat: 'Grandmaster Qi Spells', choice: 'qiSpell9', pool: 'none' },
    { feat: "Champion's Sacrifice", spell: "Champion's Sacrifice", pool: 'add' },
    { feat: 'Wind Jump', spell: 'Wind Jump', pool: 'add' },
    { feat: "Shadow's Web", spell: "Shadow's Web", pool: 'add' },
    { feat: 'Harmonize Self', spell: 'Harmonize Self', pool: 'add' },
    { feat: 'Ki Cutting Sight', spell: 'Ki Cutting Sight', pool: 'add' },
    { feat: "Wronged Monk's Wrath", spell: "Wronged Monk's Wrath", pool: 'add' },
    { feat: 'Clinging Shadows Initiate', spell: 'Clinging Shadows Stance', pool: 'add' },
    { feat: 'Wild Winds Initiate', spell: 'Wild Winds Stance', pool: 'add' },
    // Druid order spells. Untamed Form is its own order spell, also for the Untamed order (whose initial one is Untamed Shift)
    { feat: 'Untamed Form', spell: 'Untamed Form', pool: 'add' },
    { feat: 'Primal Summons', spell: 'Primal Summons', pool: 'add' },
    { feat: 'Fungal Exhalation', spell: 'Fungal Exhalation', pool: 'add' },
    { feat: 'Hedge Prison', spell: 'Hedge Prison', pool: 'add' },
    { feat: 'Wind Caller', spell: 'Stormwind Flight', pool: 'add' },
    { feat: 'Impaling Briars', spell: 'Impaling Briars', pool: 'add' },
    { feat: 'Invoke Disaster', spell: 'Storm Lord', pool: 'add' },
    { feat: 'Apex Companion', spell: 'Apex Companion', pool: 'add' },
    // Champion: the domain spell depends on the domain picked with Deity's Domain (initial; Advanced Deity's Domain: advanced).
    // Cleric Domain Initiate / Advanced Domain have their own system (clericDomainSystem). Oracle Domain Acumen / Fluency
    // store the picked domain (flag domainAcumen / domainFluency) and give its initial / advanced spell.
    { feat: 'Domain Acumen', choice: 'oracleDomain', pool: 'add' },
    { feat: 'Domain Fluency', choice: 'oracleDomainAdv', pool: 'add' },
    { feat: "Deity's Domain", choice: 'deityDomain', pool: 'add' },
    { feat: "Advanced Deity's Domain", choice: 'deityDomainAdv', pool: 'add' },
    // Blessed One Dedication: "Your devotion spells from the blessed one archetype are divine spells ... Your spellcasting attribute is Charisma"
    { feat: 'Blessed Sacrifice', spell: "Protector's Sacrifice", pool: 'add', tradition: 'divine' },

    // Archetype feats checked by hand in E2 (archetype B9). Fixed spell:
    // Cultivator Dedication: "Your cultivator focus spells are occult spells ... Your key spellcasting attribute for these spells is Wisdom"
    { feat: 'Immortal Lightness', spell: 'Athletic Rush', pool: 'add', tradition: 'occult', keyAbility: 'wis' },
    { feat: "Achaekek's Grip", spell: "Achaekek's Clutch", pool: 'add' },
    { feat: 'Master of the Dead', spell: 'Shambling Horror', pool: 'add' },
    // The spell is picked on the feat (ARCHETYPE_SPELL_PICKS)
    { feat: 'Hallowed Initiate', pick: true, pool: 'add' },
    { feat: 'Advanced Hallowed Spell', pick: true, pool: 'add' },
    { feat: 'Deathly Secrets', pick: true, pool: 'add' },
    { feat: 'Greater Deathly Secrets', pick: true, pool: 'add' },
    { feat: "Chronomancer's Secrets", pick: true, pool: 'add' },
    { feat: 'Primal Guardian', pick: true, pool: 'add', tradition: 'primal' },
    { feat: 'Wyldsinger', pick: true, pool: 'add', tradition: 'primal' },
    // «a focus spell of the same tradition as your cantrip from Eldritch Researcher Dedication» (Advanced Seeker too)
    { feat: 'Seeker of Truths', pick: true, pool: 'add', archetype: 'eldritch-researcher' },
    // Lotto B: domain picked on the feat itself, from the list in the text (archetypeDomainFeats). Each domain spell is a focus spell
    // of its own, also where the text does not repeat the point (Archdiabolic Usurpation, Holy Flower)
    { feat: 'Blessing of the Sun Gods', choice: 'archDomain', flag: 'sunGodsDomain', pool: 'add', tradition: 'divine' },
    { feat: "Listener's Boon", choice: 'archDomain', flag: 'listenersBoonDomain', pool: 'add' },
    { feat: 'Diabolic Usurpation', choice: 'archDomain', flag: 'diabolicDomain', pool: 'add', tradition: 'divine' },
    { feat: "Liberty's Promise", choice: 'archDomain', flag: 'libertyDomain', pool: 'add', tradition: 'divine' },
    { feat: 'Advanced Seeker of Truths', choice: 'archDomainAdv', flag: 'advancedSeekerDomain', pool: 'add', archetype: 'eldritch-researcher' },
    { feat: 'Archdiabolic Usurpation', choice: 'archDomainAdv', flag: 'archdiabolicDomain', pool: 'add', tradition: 'divine' },
    // Champion Dedication: "a devotion spell of your choice" (Shields of the Spirit, or the deity's font spell)
    { feat: 'Devout Magic', choice: 'devoutMagic', flag: 'devoutMagicSpell', pool: 'add', tradition: 'divine' },
    { feat: "Liberty's Devotion", choice: 'archDomainAdv', flag: 'libertyAdvancedDomain', pool: 'add', tradition: 'divine' },
    // Rose Warden (Hellfire Dispatches). Holy Bloom: "your spellcasting attribute for these spells is Wisdom"
    { feat: 'Holy Bloom', choice: 'archDomain', flag: 'holyBloomDomain', pool: 'add', tradition: 'divine', keyAbility: 'wis' },
    { feat: 'Holy Flower', choice: 'archDomainAdv', flag: 'holyFlowerDomain', pool: 'add', tradition: 'divine', keyAbility: 'wis' },
    // Godling Dedication: "You learn the initial domain spell for this domain" + a pool of 1 Focus Point; with Claim Cardinal
    // Domains only the day's active domain gives its initial spell (resolved below, not from the stored domain).
    { feat: GODLING_DEDICATION_FEAT, choice: 'archDomain', flag: GODLING_DOMAIN_FLAG, pool: 'add', tradition: 'divine' },
    // Other archetype feats that teach a focus spell: one Focus Point per focus spell (Player Core p. 298). Tradition and attribute
    // from the feat or its Dedication; where the text says "your tradition" (or nothing) the class casting, with these as fallback
    { feat: 'Heal Animal', spell: 'Heal Animal', pool: 'add', tradition: 'primal' }, // Beastmaster: primal, Charisma
    // Dragon Disciple: arcane; a Sorcerer casts it as one of its bloodline spells
    { feat: 'Wings of the Dragon', spell: 'Dragon Wings', pool: 'add', tradition: 'arcane', followsClassCasting: 'Sorcerer' },
    { feat: 'Positive Luminance', spell: 'Vital Luminance', pool: 'add', tradition: 'divine', followsClassCasting: true },
    { feat: 'Disciple of Shade', spell: 'Inscrutable Mask', pool: 'add', tradition: 'divine', followsClassCasting: true },
    { feat: 'Unending Emptiness', spell: 'Darklight', pool: 'add', tradition: 'divine', followsClassCasting: true },
    { feat: 'Manifold Conduit', spell: 'Entreat the Many', pool: 'add', tradition: 'divine', keyAbility: 'wis' }, // Rivethun
    { feat: 'Dance of the Guiding Lights', spell: 'Zenith Star', pool: 'add', tradition: 'primal' }, // Stellar Dancer: primal, Charisma
    { feat: 'Figure of the Burning Star', spell: 'Asterism', pool: 'add', tradition: 'primal' },
    { feat: 'Mana Detonation', spell: 'Arcane Explosion', pool: 'add', tradition: 'arcane', keyAbility: 'int', followsClassCasting: true }, // Wildspell (as Spellsurge)
    { feat: 'Crystal Ward Spells', spell: 'Electrified Crystal Ward', pool: 'add', tradition: 'arcane', keyAbility: 'int' },
    { feat: 'Rites of Liberation', spell: 'Unimpeded Stride', also: 'Word of Freedom', pool: 'add' }, // no tradition stated
    { feat: "Night's Glow", pick: true, pool: 'add', tradition: 'occult', keyAbility: 'int' }, // Oatia Skysage
    { feat: "Night's Shine", pick: true, pool: 'add', tradition: 'occult', keyAbility: 'int' },
    { feat: 'Special Sentinel Technique', pick: true, pool: 'add', tradition: 'arcane' }, // Starlit Sentinel: arcane, Charisma
    // Unholy Pact: Domain Initiate (fire, trickery or tyranny); «your key spellcasting attribute for hellbound aspirant spells is
    // Charisma, and they are divine spells»
    { feat: 'Unholy Pact', choice: 'archDomain', flag: 'unholyPactDomain', pool: 'add', tradition: 'divine' },
    // Cleric domain feats of a character without the Cleric class (Cleric Dedication → Basic Dogma, Dedication to the Five):
    // the spells come from getDomainSpells, see getArchetypeFeatFocusGrants (divine, Wisdom)
    { feat: 'Domain Initiate', fromClericDomains: true, pool: 'add', tradition: 'divine', keyAbility: 'wis' },
    { feat: 'Advanced Domain', fromClericDomains: true, pool: 'add', tradition: 'divine', keyAbility: 'wis' },
];

export interface ArchetypeFocusGrant {
    feat: string;
    spellId?: string;
    pool: ArchetypePoolRule;
    /** A spell of a multiclass archetype (its slug): its source is the archetype's tradition and attribute (getArchetypeCasting) */
    archetype?: string;
    /** A qi spell of Student of Perfection (its Qi Spells feat, Perfect Ki): occult whatever the Monk chose */
    studentOfPerfection?: boolean;
}

/** The feat entry the Student of Perfection Dedication granted (`grantedBy` holds the Dedication, slug or _id). */
function isStudentOfPerfectionGrant(entry: { grantedBy?: string }): boolean {
    return !!entry.grantedBy && loadedFeat(entry.grantedBy)?.name === STUDENT_OF_PERFECTION_DEDICATION;
}

/** The Witch Dedication's spellcasting (patron tradition, Intelligence), when the character has it. */
export function getWitchArchetypeCasting(character: Character): DedicationSpellcasting | undefined {
    return getDedicationSpellcastingList(character).find(e => e.archetypeSlug === 'witch');
}

/** Tradition, attribute and rank of a multiclass archetype's spells; undefined without its Dedication. */
export function getArchetypeCasting(character: Character, slug: string): Pick<DedicationSpellcasting, 'tradition' | 'keyAbility' | 'proficiency'> | undefined {
    const entry = getDedicationSpellcastingList(character).find(e => e.archetypeSlug === slug);
    if (entry) return entry;
    // Summoner: spellcasting starts with Basic Summoner Spellcasting, the link spells already use the eidolon's tradition (Charisma)
    const tradition = slug === 'summoner' ? getDedicationEidolon(character)?.tradition : undefined;
    return tradition ? { tradition, keyAbility: 'cha', proficiency: 'trained' } : undefined;
}

/** Choice kinds whose spell belongs to a multiclass archetype's spellcasting */
const CHOICE_ARCHETYPE: Partial<Record<ChoiceKind, { slug: string; cls: string }>> = {
    school: { slug: 'wizard', cls: 'Wizard' },
    bloodline: { slug: 'sorcerer', cls: 'Sorcerer' },
    order: { slug: 'druid', cls: 'Druid' },
    advancedOrder: { slug: 'druid', cls: 'Druid' },
    mystery: { slug: 'oracle', cls: 'Oracle' },
    hybridStudy: { slug: 'magus', cls: 'Magus' },
};

/** Summoner feats that teach a link spell (same name as the feat) */
const LINK_SPELL_FEATS: ReadonlySet<string> = new Set(['Reinforce Eidolon', 'Extend Boost', 'Unfetter Eidolon', 'Lifelink Surge', "Eidolon's Wrath"]);

const BLOODLINE_FEATS: Record<string, { kind: 'sorcerer' | 'oracle'; tier: 'advanced' | 'greater' }> = {
    'Advanced Bloodline': { kind: 'sorcerer', tier: 'advanced' },
    'Greater Bloodline': { kind: 'sorcerer', tier: 'greater' },
    'Advanced Revelation': { kind: 'oracle', tier: 'advanced' },
    'Greater Revelation': { kind: 'oracle', tier: 'greater' },
};

/**
 * A class feat that teaches a focus spell, taken through a multiclass archetype (Basic / Advanced X): the class's own branches
 * never run for a non-member. Returns the class, the archetype slug and the spell (undefined when its dedication choice is missing).
 */
function classFeatSpell(character: Character, cf: CharacterFeat, lf: LoadedFeat): { cls: string; slug: string; spellId?: string } | undefined {
    if (LINK_SPELL_FEATS.has(lf.name)) return { cls: 'Summoner', slug: 'summoner', spellId: getSpellIdByName(lf.name) };
    // Necromancer archetype feat with its own grave cantrip
    if (lf.name === 'Thrall Charger') return { cls: 'Necromancer', slug: 'necromancer', spellId: getSpellIdByName('Thrall Charge') };
    const conflux = CONFLUX_FEATS.find(d => d.rawId === lf.rawId || d.slugs.includes(lf.id));
    if (conflux) return { cls: 'Magus', slug: 'magus', spellId: getSpellIdByName(conflux.spell) };
    const grave = getFeatGraveSpell(lf.rawId) ?? getFeatGraveSpell(cf.featId);
    if (grave) return { cls: 'Necromancer', slug: 'necromancer', spellId: grave.spellId };
    const blood = BLOODLINE_FEATS[lf.name];
    if (blood) {
        const sorcerer = blood.kind === 'sorcerer';
        const value = sorcerer ? storedChoice(character, 'Sorcerer Dedication', 'bloodline') : storedChoice(character, 'Oracle Dedication', 'mystery');
        const key = value && (sorcerer
            ? value.replace(/^bloodline[_-]/, '').replace('celestial', 'angelic')
            : getOracleMysteryFeatures().find(o => o.id === value || o.slug === slugify(value))?.slug);
        return { cls: sorcerer ? 'Sorcerer' : 'Oracle', slug: blood.kind, spellId: key ? getBloodlineFocusSpellId(blood.kind, key, blood.tier) : undefined };
    }
    if (lf.name === 'Advanced School Spell') {
        const school = storedChoice(character, 'Wizard Dedication', 'school');
        return { cls: 'Wizard', slug: 'wizard', spellId: (school && getArcaneSchoolById(school)?.schoolSpells.advanced) || undefined };
    }
    if (lf.name === 'Order Magic') {
        const order = getDruidOrderByRef(cf.choiceMap?.orderMagic || cf.choices?.[0]);
        return { cls: 'Druid', slug: 'druid', spellId: order?.orderSpell.spellId };
    }
    return undefined;
}

/**
 * Witch archetype (Dedication + Basic / Advanced Witchcraft): the hexes of the witch feats it gets. «Aside from the tradition, you
 * don't gain any other effects the patron would usually grant»: no Hex Spells hex, no patron hex cantrip. Not for a witch (first or
 * second class), whose hexes come from getWitchSpells.
 */
export function getArchetypeWitchHexes(character: Character): WitchFeatHex[] {
    return !hasClassFeatureOf(character, 'Witch') && getWitchArchetypeCasting(character) ? getWitchFeatHexes(character) : [];
}

const DEF_BY_FEAT = new Map(ARCHETYPE_SPELL_FEATS.map(d => [d.feat, d]));

/** Dedication that holds the choice for each choice kind: feat name + ChoiceSet flag */
const CHOICE_SOURCE: Partial<Record<ChoiceKind, { feat: string; flag: string }>> = {
    school: { feat: 'Wizard Dedication', flag: 'school' },
    bloodline: { feat: 'Sorcerer Dedication', flag: 'bloodline' },
    order: { feat: 'Druid Dedication', flag: 'druidicOrder' },
    mystery: { feat: 'Oracle Dedication', flag: 'mystery' },
    hybridStudy: { feat: 'Hybrid Study Spell', flag: 'hybridStudy' },
    deityDomain: { feat: "Deity's Domain", flag: 'deitysDomain' },
    deityDomainAdv: { feat: "Deity's Domain", flag: 'deitysDomain' },
    oracleDomain: { feat: 'Domain Acumen', flag: 'domainAcumen' },
    oracleDomainAdv: { feat: 'Domain Fluency', flag: 'domainFluency' },
    shadowMagic: { feat: 'Shadow Magic', flag: 'shadowMagicSpell' },
    shadowMagicAdditional: { feat: 'Additional Shadow Magic', flag: 'shadowMagicSpell' },
    wardenInitial: { feat: 'Initiate Warden', flag: 'wardenSpell' },
    wardenAdvanced: { feat: 'Advanced Warden', flag: 'wardenSpell' },
    wardenMasterful: { feat: 'Masterful Warden', flag: 'wardenSpell' },
    wardenPeerless: { feat: 'Peerless Warden', flag: 'wardenSpell' },
    qiSpell1: { feat: 'Qi Spells', flag: 'qiSpell' },
    qiSpell3: { feat: 'Advanced Qi Spells', flag: 'qiSpell' },
    qiSpell8: { feat: 'Master Qi Spells', flag: 'qiSpell' },
    qiSpell9: { feat: 'Grandmaster Qi Spells', flag: 'qiSpell' },
    perfectKi6: { feat: STUDENT_OF_PERFECTION_DEDICATION, flag: 'houseOfPerfectionElement' },
    perfectKi10: { feat: STUDENT_OF_PERFECTION_DEDICATION, flag: 'houseOfPerfectionElement' },
    perfectKi14: { feat: STUDENT_OF_PERFECTION_DEDICATION, flag: 'houseOfPerfectionElement' },
    perfectKi18: { feat: STUDENT_OF_PERFECTION_DEDICATION, flag: 'houseOfPerfectionElement' },
};

let featByKey: Map<string, LoadedFeat> | null = null;
/** LoadedFeat by slug and by Foundry _id */
function loadedFeat(storedId: string): LoadedFeat | undefined {
    if (!featByKey) {
        featByKey = new Map();
        for (const f of getFeats()) {
            featByKey.set(f.id, f);
            if (f.rawId) featByKey.set(f.rawId, f);
        }
    }
    return featByKey.get(storedId);
}

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The stored choice (first non-empty) of the character's feat named `featName` for the ChoiceSet `flag`. */
function storedChoice(character: Character, featName: string, flag: string): string | undefined {
    for (const cf of getEffectiveFeats(character)) {
        const lf = loadedFeat(cf.featId);
        if (!lf || lf.name !== featName) continue;
        const v = getFeatChoiceValue(cf, lf, flag);
        if (v) return v;
    }
    return undefined;
}

function resolveChoiceSpell(character: Character, kind: ChoiceKind, ownValue?: string): string | undefined {
    if (kind === 'advancedOrder') {
        const advanced = ADVANCED_ORDER_SPELLS[getOwnDruidOrder(character)?.id ?? ''];
        return advanced ? getSpellIdByName(advanced) : undefined;
    }
    if (kind === 'redMantis') {
        // Not a dedication choice: the Red Mantis magic school's initial school spell
        return getAllArcaneSchools().find(s => s.name === 'Red Mantis Magic School')?.schoolSpells.initial || undefined;
    }
    const src = CHOICE_SOURCE[kind];
    const value = ownValue ?? (src ? storedChoice(character, src.feat, src.flag) : undefined);
    if (!value) return undefined;
    if (kind === 'deityDomain' || kind === 'deityDomainAdv') {
        const faith = splinterFaith(character);
        if (faith && !faith.primary.includes(value)) return undefined;
    }
    switch (kind) {
        case 'school':
            return getArcaneSchoolById(value)?.schoolSpells.initial || undefined;
        case 'bloodline':
            // value is the bare slug; tolerate the 'bloodline_' prefix and the pre-Remaster 'celestial' spelling
            return getInitialFocusSpellId('sorcerer', value.replace(/^bloodline[_-]/, '').replace('celestial', 'angelic'));
        case 'order': {
            const order = getDruidOrderFeatures().find(o => o.id === value || o.slug === value || o.slug === `${value}-order`);
            const name = order ? parseOrderSpellName(order.description) : undefined;
            return name ? getSpellIdByName(name) : undefined;
        }
        case 'mystery': {
            const m = getOracleMysteryFeatures().find(o => o.id === value || o.slug === slugify(value));
            return m ? getInitialFocusSpellId('oracle', m.slug) : undefined;
        }
        case 'deityDomain':
            return DOMAINS[value]?.initialSpellId || undefined;
        case 'deityDomainAdv':
            return DOMAINS[value]?.advancedSpellId || undefined;
        case 'oracleDomain':
            return DOMAINS[value]?.initialSpellId || undefined;
        case 'oracleDomainAdv':
        case 'archDomainAdv':
            return DOMAINS[value]?.advancedSpellId || undefined;
        case 'archDomain':
            return DOMAINS[value]?.initialSpellId || undefined;
        case 'shadowMagic':
        case 'shadowMagicAdditional':
        case 'wardenInitial':
        case 'wardenAdvanced':
        case 'wardenMasterful':
        case 'wardenPeerless':
        case 'qiSpell1':
        case 'qiSpell3':
        case 'qiSpell8':
        case 'qiSpell9':
            return getSpellIdByName(value);
        case 'perfectKi6':
        case 'perfectKi10':
        case 'perfectKi14':
        case 'perfectKi18': {
            const name = PERFECT_KI_SPELLS[value]?.[PERFECT_KI_TIER[kind] ?? 0];
            return name ? getSpellIdByName(name) : undefined;
        }
        case 'devoutMagic':
            return isDevoutMagicSpellAllowed(character, value) ? getSpellIdByName(value) : undefined;
        case 'hybridStudy': {
            const study = MAGUS_STUDIES.find(s => s.id === value || s.slug === slugify(value));
            return study ? getSpellIdByName(study.conflux) : undefined;
        }
    }
}

/**
 * Focus spells the character's class (first or second) already gives: a feat that teaches one of them gives no second spell and no
 * second point (Player Core p. 298), and the class's copy stays the class's.
 */
export function getClassFocusSpellIds(character: Character): Set<string> {
    const cleric = classViewOf(character, 'Cleric');
    const druid = classViewOf(character, 'Druid');
    const blood = classViewOf(character, 'Sorcerer') ?? classViewOf(character, 'Oracle');
    return new Set([
        ...(cleric ? getDomainSpells(cleric).map(d => d.spellId) : []),
        ...(druid ? [getDruidOrder(druid)?.orderSpell.spellId ?? '', ...getOrderMagicSpellIds(druid)] : []),
        ...(blood ? getSorcererBloodlineFocusSpells(blood) : []),
    ].filter(Boolean));
}

/** Domain feats of a class itself (not of its Cleric-like domain system): feat name → the class it belongs to */
const CLASS_DOMAIN_FEATS: Record<string, string> = {
    "Deity's Domain": 'Champion', "Advanced Deity's Domain": 'Champion', 'Domain Acumen': 'Oracle', 'Domain Fluency': 'Oracle',
};

/** Every archetype spell feat the character has (at or below its level), with the resolved spell when there is one. */
export function getArchetypeFeatFocusGrants(character: Character): ArchetypeFocusGrant[] {
    const level = character.level || 1;
    const out: ArchetypeFocusGrant[] = [];
    const seen = new Set<string>();
    const effective = getEffectiveFeats(character).sort(compareFeatSlots);
    for (const cf of effective) {
        const lf = loadedFeat(cf.featId);
        const def = lf && DEF_BY_FEAT.get(lf.name);
        if (!def || def.fromClericDomains) continue;
        // A repeatable feat that stores its own choice (Domain Acumen: a different domain each time) counts once per choice
        const src = def.choice ? CHOICE_SOURCE[def.choice] : undefined;
        const ownFlag = def.flag ?? (src && src.feat === def.feat ? src.flag : undefined);
        const ownValue = ownFlag ? getFeatChoiceValue(cf, lf, ownFlag) || undefined : undefined;
        // A domain feat without its domain yet grants nothing (and no focus point)
        if (def.flag && !ownValue) continue;
        const picked = def.pick ? getFeatChoiceValue(cf, lf, ARCHETYPE_SPELL_PICK_FLAG) || undefined : undefined;
        const key = picked ? `${def.feat}:${picked}` : ownValue ? `${def.feat}:${ownValue}` : def.feat;
        if (seen.has(key)) continue;
        seen.add(key);
        const spellId = def.poolOnly ? undefined
            : def.feat === GODLING_DEDICATION_FEAT ? DOMAINS[getActiveGodlingDomain(character) ?? '']?.initialSpellId || undefined
            : def.pick ? (picked && ARCHETYPE_SPELL_PICKS[def.feat]?.includes(picked) ? getSpellIdByName(picked) : undefined)
            : def.spell ? getSpellIdByName(def.spell) : def.choice ? resolveChoiceSpell(character, def.choice, ownValue) : undefined;
        const studentOfPerfection = def.choice?.startsWith('perfectKi') || (def.feat === 'Qi Spells' && isStudentOfPerfectionGrant(cf));
        const owner = def.choice ? CHOICE_ARCHETYPE[def.choice] : undefined;
        const archetype = def.archetype ?? (owner && !hasClassFeatureOf(character, owner.cls) ? owner.slug : undefined);
        out.push({ feat: def.feat, spellId, pool: def.pool, ...(studentOfPerfection ? { studentOfPerfection } : {}), ...(archetype ? { archetype } : {}) });
        if (def.also) out.push({ feat: def.feat, spellId: getSpellIdByName(def.also), pool: def.pool });
    }
    // Class feats of a multiclass archetype: one Focus Point per focus spell (Player Core p. 298), none for a cantrip; the same
    // spell from two roads (Order Spell and Order Magic of one order) counts once
    for (const cf of effective) {
        const lf = loadedFeat(cf.featId);
        const taught = lf && classFeatSpell(character, cf, lf);
        if (!taught?.spellId || hasClassFeatureOf(character, taught.cls) || out.some(g => g.spellId === taught.spellId)) continue;
        const cantrip = getSpellById(taught.spellId)?.traits?.includes('cantrip');
        out.push({ feat: lf!.name, spellId: taught.spellId, pool: cantrip ? 'none' : 'add', archetype: taught.slug });
    }
    // Godling, Claim Cardinal Domains: the advanced spell of every domain of the portfolio is learned; the initial spell (the
    // domain spells "as normal") only for the day's active domain, the others lie dormant. One point per spell learned (cap 3).
    if (getClaimedDomains(character).length > 0) {
        const active = getActiveGodlingDomain(character);
        const overcharged = isGodlingOvercharged(character); // Mythic Point: access to all the claimed domains for a minute
        for (const domainId of getGodlingPortfolio(character)) {
            const spells = [DOMAINS[domainId]?.advancedSpellId];
            if (domainId === active || overcharged) spells.unshift(DOMAINS[domainId]?.initialSpellId);
            for (const spellId of spells) {
                if (spellId) out.push({ feat: CLAIM_CARDINAL_FEAT, spellId, pool: 'add' });
            }
        }
    }
    for (const hex of getArchetypeWitchHexes(character)) out.push({ feat: hex.feat, spellId: hex.spellId, pool: 'add', archetype: 'witch' });
    // Domain Initiate / Advanced Domain (and Expanded Domain Initiate) without the Cleric class, first or second: the class's
    // own domain system never runs, so their spells and Focus Points are counted here
    if (!hasClassFeatureOf(character, 'Cleric')) {
        for (const ds of getDomainSpells(character)) {
            if (out.some(g => g.spellId === ds.spellId)) continue;
            out.push({ feat: ds.isAdvanced ? 'Advanced Domain' : 'Domain Initiate', spellId: ds.spellId, pool: 'add' });
        }
    }
    // Champion class feature Hero's Defiance (19th level): devotion spell, +1 focus point like the other champion devotion spells
    if (level >= 19 && hasClassFeatureOf(character, 'Champion')) { // first or (Dual Class) second class
        out.push({ feat: "Hero's Defiance", spellId: getSpellIdByName("Hero's Defiance"), pool: 'add' });
    }
    // Ranger Vindicator (Vindication edge): Vindicator's Mark warden spell, which opens the focus pool
    if (hasClassFeatureOf(character, 'Ranger') && isVindicator(character)) { // isVindicator reads the Ranger's own edge
        out.push({ feat: 'Vindication', spellId: getSpellIdByName("Vindicator's Mark"), pool: 'add' });
    }
    // What the class already gives and counts (a Cleric's domain system also the Domain Initiate that Diabolic Usurpation and the
    // like grant) is not an archetype grant: counting it here would double the point
    const owned = getClassFocusSpellIds(character);
    // A Champion's or Oracle's own domain feat: the spell is the class's (its tradition and attribute), also if an archetype feat teaches it
    const byClass = (g: ArchetypeFocusGrant) => !!CLASS_DOMAIN_FEATS[g.feat] && hasClassFeatureOf(character, CLASS_DOMAIN_FEATS[g.feat]);
    const classDomain = new Set(out.filter(byClass).map(g => g.spellId));
    return out.filter(g => !g.spellId || (!owned.has(g.spellId) && (byClass(g) || !classDomain.has(g.spellId))));
}

/** Monk feats that grant a qi spell (the ChoiceSet `qiSpell` of each holds the spell). */
export const QI_SPELL_FEATS: ReadonlySet<string> = new Set(['Qi Spells', 'Advanced Qi Spells', 'Master Qi Spells', 'Grandmaster Qi Spells']);

/**
 * Focus Points of the qi spells (Player Core 2, «Qi Spells»: the first one opens the pool, which holds as many points as the focus
 * spells you have): one per spell picked on Qi Spells and the higher qi feats. A Qi Spells feat still without its spell counts 1.
 */
export function getQiFocusPoints(character: Character): number {
    const grants = getArchetypeFeatFocusGrants(character).filter(g => QI_SPELL_FEATS.has(g.feat));
    const spells = new Set(grants.flatMap(g => g.spellId ?? []));
    return Math.max(spells.size, grants.some(g => g.feat === 'Qi Spells') ? 1 : 0);
}

/** The character has the Student of Perfection Dedication (at or below its level): its Qi Spells feat gives occult qi spells. */
export function hasStudentOfPerfection(character: Character): boolean {
    const level = character.level || 1;
    return getEffectiveFeats(character).some(cf => (cf.level ?? 1) <= level && loadedFeat(cf.featId)?.name === STUDENT_OF_PERFECTION_DEDICATION);
}

/**
 * B417: the character has at least one qi spell (a qi feat at or below its level with its spell chosen). The Monk raises its
 * spell attack/DC rank only "if you have qi spells" (PC2); any other spell source (dedication, innate...) does not count.
 * Works at any recalculation step: it reads the feats, not the focus spells the later steps build.
 */
export function hasQiSpells(character: Character): boolean {
    return getArchetypeFeatFocusGrants(character).some(g => !!g.spellId && QI_SPELL_FEATS.has(g.feat));
}

/**
 * Tradition of the qi spells of a character whose Monk class source does not hold them (Monk Dedication + Basic Kata, Bullet Dancer...).
 * Player Core 2 «Qi Spells»: divine or occult, chosen with the first one (`monkQiTradition`, divine until then), Wisdom, trained.
 * Student of Perfection makes them occult. `undefined` without a qi spell and for a Monk (first or second class), whose class says it.
 */
export function getNonMonkQiTradition(character: Character): 'divine' | 'occult' | undefined {
    if (!hasQiSpells(character) || classViewOf(character, 'Monk')) return undefined;
    return hasStudentOfPerfection(character) ? 'occult' : character.monkQiTradition ?? 'divine';
}

/** Ids of the qi spells Student of Perfection gives (see ArchetypeFocusGrant.studentOfPerfection). */
export function getStudentOfPerfectionSpellIds(character: Character): Set<string> {
    return new Set(getArchetypeFeatFocusGrants(character).flatMap(g => (g.studentOfPerfection && g.spellId ? [g.spellId] : [])));
}

/**
 * The feats that give a Monk qi spells of its own (not Student of Perfection's): the ones the tradition choice is about. All active
 * feats, above the level too (the level plan shows their rows).
 */
export function getOwnQiSpellFeats(character: Character, entries = getActiveFeats(character)): CharacterFeat[] {
    return entries.filter(cf => {
        const name = loadedFeat(cf.featId)?.name ?? '';
        if (isStudentOfPerfectionGrant(cf)) return false;
        if (QI_SPELL_FEATS.has(name)) return true;
        // the monk feats that teach one fixed qi spell (Wind Jump, Harmonize Self...)
        const spell = DEF_BY_FEAT.get(name)?.spell;
        const id = spell ? getSpellIdByName(spell) : undefined;
        return !!id && !!getSpellById(id)?.traits?.includes('monk');
    });
}

/**
 * The character as the Monk's casting table must read it: when its only qi spells are Student of Perfection's, they are occult and
 * there is nothing to choose, so the class block is occult too.
 */
export function withQiTraditionInUse(character: Character): Character {
    if (getStudentOfPerfectionSpellIds(character).size === 0) return character;
    return getOwnQiSpellFeats(character, getEffectiveFeats(character)).length ? character : { ...character, monkQiTradition: 'occult' };
}

/** Ranger feats that grant a warden spell (the ChoiceSet `wardenSpell` of each holds the spell); Vindication grants Vindicator's Mark. */
const WARDEN_SPELL_FEATS: ReadonlySet<string> = new Set([
    'Initiate Warden', 'Advanced Warden', 'Masterful Warden', 'Peerless Warden', 'Vindication',
    // the Ranger feats that teach one fixed warden spell (see "Ranger warden spells" in ARCHETYPE_SPELL_FEATS)
    'Heal Companion', 'Magic Hide', 'Snare Hopping', "Ranger's Bramble", 'Enlarge Companion', "Vindicator's Judgment",
]);

/**
 * SR8b: the character has at least one warden spell (a warden feat at or below its level with its spell chosen, or the Vindicator's
 * Mark of the Vindication edge). Without one the Ranger has no spell source of its own: its tradition / attribute / rank are not
 * claimed by any block (same idea as hasQiSpells for the Monk).
 */
export function hasWardenSpells(character: Character): boolean {
    return getArchetypeFeatFocusGrants(character).some(g => !!g.spellId && WARDEN_SPELL_FEATS.has(g.feat));
}

/**
 * Rank the feats give to the character's ONE spell attack / spell DC statistic (Foundry: `system.subfeatures.proficiencies.spellcasting.rank`, read by
 * item/feat/document.ts:171-174 into `system.proficiencies.spellcasting`; 1 trained, 2 expert, 3 master, 4 legendary). Crimson Oath Devotion (Knight Reclaimant, 14th:
 * "You become an expert in divine spell attacks and spell DCs", `rules: []` but `subfeatures` rank 2), Shadow Illusion / Shadow Power (2), the Expert / Master
 * spellcasting feats of the archetypes (already in their dedication entries, the same value), the ancestry Spell Expertise feats, Godling Dedication...
 * Feats at or below the character's level, archetype on (getActiveFeats). Perfect Ki Expert / Exemplar / Grandmaster (rank 2 / 2 / 3) count like every other feat:
 * the old rule "expert / master in OCCULT spells only" (B092 / SR8b / SR21) is superseded by the one base statistic (coordinator 2026-11-19, as Foundry).
 */
const SPELLCASTING_RANK_NAMES: ReadonlyArray<Proficiency | undefined> = [undefined, 'trained', 'expert', 'master', 'legendary'];

export function getFeatSpellcastingRank(character: Character): Proficiency | undefined {
    const level = character.level || 1;
    let best = 0;
    for (const cf of getEffectiveFeats(character)) {
        if ((cf.level ?? 1) > level) continue;
        const feat = loadedFeat(cf.featId);
        if (!feat) continue;
        const rank = (feat.subfeatures?.proficiencies as { spellcasting?: { rank?: number } } | undefined)?.spellcasting?.rank;
        if (typeof rank === 'number' && rank > best) best = Math.min(4, rank);
    }
    // + the `ActiveEffectLike` rules of feats on the same path (Reclaimant Plea, Vigilant Benediction, Listener's Boon, Fey Ascension): spellcastingRankRules.ts
    const fromRules = getRuleSpellcastingRank(character); // self-contained reader (spellcastingRankRules.ts): no activeRules.ts, no import cycle, always loaded with this module
    if (fromRules) best = Math.max(best, SPELLCASTING_RANK_NAMES.indexOf(fromRules));
    return SPELLCASTING_RANK_NAMES[best];
}

/** Best rank of the Perfect Ki feats the character has (at or below its level), if any. No longer read by the engine (the base statistic does it, getFeatSpellcastingRank). */
export function getPerfectKiProficiency(character: Character): 'expert' | 'master' | undefined {
    const level = character.level || 1;
    let best: 'expert' | 'master' | undefined;
    for (const cf of getEffectiveFeats(character)) {
        if ((cf.level ?? 1) > level) continue;
        const rank = PERFECT_KI_RANK[loadedFeat(cf.featId)?.name ?? ''];
        if (rank === 'master') return 'master';
        if (rank) best = rank;
    }
    return best;
}

/** Focus spell ids granted by archetype spell feats (deduplicated). */
export function getArchetypeFeatFocusSpellIds(character: Character): string[] {
    const ids: string[] = [];
    for (const g of getArchetypeFeatFocusGrants(character)) {
        if (g.spellId && !ids.includes(g.spellId)) ids.push(g.spellId);
    }
    return ids;
}

/**
 * Focus points added by archetype spell feats: one per focus spell (Player Core p. 298), also where the feat only says «if you don't
 * already have one, you gain a pool». `otherPoints` = points from the class and other feats: 'ifNone' (Psi Development, a pool with no
 * new spell) only counts when the character would otherwise have no pool. (The caller applies the overall maximum of 3.)
 */
export function getArchetypeFeatFocusPoints(character: Character, otherPoints: number): number {
    const counted = getArchetypeFeatFocusGrants(character).filter(g => g.spellId || DEF_BY_FEAT.get(g.feat)?.poolOnly);
    // The same focus spell from two feats (Zenith Star: Stellar Dancer and Oatia Skysage) is one focus spell: one point
    const adds = new Set(counted.filter(g => g.pool === 'add').map(g => g.spellId ?? g.feat)).size;
    const extras = counted.filter(g => g.pool === 'extra').length;
    const needsPool = counted.some(g => g.pool === 'ifNone');
    return adds + extras + (needsPool && otherPoints + adds === 0 ? 1 : 0);
}

/** Tradition of the archetype spell feats' focus spells when the feat fixes it (Shadowdancer: occult). */
export function getArchetypeFeatTradition(character: Character): 'arcane' | 'divine' | 'occult' | 'primal' | undefined {
    if (isVindicator(character)) return 'divine';
    for (const g of getArchetypeFeatFocusGrants(character)) {
        const t = g.spellId ? DEF_BY_FEAT.get(g.feat)?.tradition : undefined;
        if (t) return t;
    }
    return undefined;
}

/** Attribute a feat states for its focus spells WITHOUT stating a tradition (Waking Dream: Wisdom); undefined when no such feat is in effect. */
export function getArchetypeFeatKeyAbilityOnly(character: Character): 'int' | 'wis' | undefined {
    for (const g of getArchetypeFeatFocusGrants(character)) {
        const def = g.spellId ? DEF_BY_FEAT.get(g.feat) : undefined;
        if (def && !def.tradition && def.keyAbility) return def.keyAbility;
    }
    return undefined;
}

/** Spellcasting attribute of the feat that fixes the tradition (same grant as getArchetypeFeatTradition): the one it states, else Charisma. */
export function getArchetypeFeatKeyAbility(character: Character): 'cha' | 'int' | 'wis' {
    for (const g of getArchetypeFeatFocusGrants(character)) {
        const def = g.spellId ? DEF_BY_FEAT.get(g.feat) : undefined;
        if (def?.tradition) return def.keyAbility ?? 'cha';
    }
    return 'cha';
}
