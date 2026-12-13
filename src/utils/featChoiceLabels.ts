import { getChoiceDisplayValue } from './featChoiceOptions';
import type { FeatChoice } from './featChoiceParsing';
import { skills } from '../data/skills';
import { foundryOptionLabelTranslationsIt, getContentNameIt } from '../data/translations';
import { localizeTrait, traitNameIt } from './traitLabel';
import { DRAGON_TYPES } from './dragonDisciple';
import { getBattleFormStrikeName } from './battleFormTab';
import { getLoreLabel } from './knownLore';
import { ZODIAC_SIGNS } from '../data/innateSpellSources';
import { featChoiceLabel } from './choiceLabel';
import { getSpellBySlug, SPELL_SLUG_LABEL_PREFIX } from './spellSlug';
import { runeDamageTypeLabel } from './runeLabels';

/** Offensive Boost option name (Foundry label suffix) → the damage type it gives (the `value` of each option in boost-modulation.json) */
const OFFENSIVE_BOOST_OPTION_TYPE: Record<string, string> = {
    Chill: 'cold', Ignition: 'fire', Jolt: 'electricity', Momentum: 'bludgeoning', Saws: 'slashing', Spike: 'piercing', Vitriol: 'acid',
};

// Foundry save/perception label keys (e.g. Canny Acumen) -> i18n keys
export const CHOICE_LABEL_I18N: Record<string, string> = {
    'PF2E.SavesFortitude': 'saves.fortitude',
    'PF2E.SavesReflex': 'saves.reflex',
    'PF2E.SavesWill': 'saves.will',
    'PF2E.PerceptionLabel': 'stats.perception',
    'PF2E.PreciousMaterialAdamantine': 'materials.adamantine',
    'PF2E.PreciousMaterialColdIron': 'materials.coldIron',
    'PF2E.PreciousMaterialSilver': 'materials.silver',
};

/** i18n key of a Foundry option label: the table above, or the damage type of a label made from it (Sprite's Spark, featChoiceParsing) */
function choiceLabelKey(label: string): string | undefined {
    const damage = /^PF2E\.Damage\.(\w+)$/.exec(label)?.[1];
    return damage ? `damage.${damage.toLowerCase()}` : CHOICE_LABEL_I18N[label];
}

/** English text of the hand-written Foundry-style option labels (the data has no PF2E.* string for them; the Italian ones are in foundryOptionLabelTranslationsIt) */
const foundryOptionLabelEn: Record<string, string> = {
    // Potent Nectar (Ardande): «Select one of the following benefits»
    // Keys whose words are not the text («…YesLabel», a prompt without the «.Prompt» suffix)
    'PF2E.UI.RuleElements.ChoiceSet.YesLabel': 'Yes',
    'PF2E.UI.RuleElements.ChoiceSet.NoLabel': 'No',
    'PF2E.UI.RuleElements.ChoiceSet.Prompt': 'Choice',
    // Curtain Call persona traits: the keys' words repeat «Trait Persona»
    'PF2E.SpecificRule.Prompt.Persona': 'Persona trait',
    'PF2E.TraitPersonaFlirt': 'Flirt',
    'PF2E.TraitPersonaGuardian': 'Guardian',
    'PF2E.TraitPersonaLeader': 'Leader',
    'PF2E.TraitPersonaScholar': 'Scholar',
    'PF2E.TraitPersonaScoundrel': 'Scoundrel',
    'PF2E.TraitPersonaUnderdog': 'Underdog',
    'PF2E.TraitPersonaWarrior': 'Warrior',
    'PF2E.TraitPersonaWildcard': 'Wildcard',
    'PF2E.UI.RuleElements.GrantItem.GrantNew': 'Grant a new one',
    'PF2E.UI.RuleElements.GrantItem.ExistingItem': 'An item you already have',
    'PF2E.SpecificRule.SeasonOfGhosts.Background.FamilyPrompt': 'Family',
    // As the background text writes it
    'PF2E.SpecificRule.SeasonOfGhosts.Background.CloseKnit': 'Close-Knit',
    'PF2E.SpecificRule.MagicalExperiment.BenefitPrompt': 'Benefit',
    'PF2E.SpecificRule.MagicalExperiment.SensePrompt': 'Sense',
    'PF2E.SpecificRule.MagicalExperiment.FirstEnergyPrompt': 'First damage type',
    'PF2E.SpecificRule.MagicalExperiment.SecondEnergyPrompt': 'Second damage type',
    'PF2E.SpecificRule.SeasonOfGhosts.Background.FoundlingPrompt': 'Foundling',
    'PF2E.SpecificRule.Ardande.PotentNectar.SplashDamage': 'Splash damage',
    'PF2E.SpecificRule.Ardande.PotentNectar.PersistentDamage': 'Persistent damage',
    'PF2E.SpecificRule.Actions.TwoActions': 'Two',
    'PF2E.SpecificRule.Actions.ThreeActions': 'Three',
    'PF2E.SpecificRule.Numbers.One': 'One',
    'PF2E.SpecificRule.Numbers.Two': 'Two',
    'PF2E.SpecificRule.Numbers.Three': 'Three',
    'PF2E.SpecificRule.Numbers.Four': 'Four',
    'PF2E.SpecificRule.BonusLabel.PlusOne': '+1',
    'PF2E.SpecificRule.BonusLabel.PlusTwo': '+2',
    'PF2E.SpecificRule.BonusLabel.PlusThree': '+3',
    'PF2E.SpecificRule.SpellRank.First': '1st rank',
    'PF2E.SpecificRule.SpellRank.Second': '2nd rank',
    'PF2E.SpecificRule.SpellRank.Third': '3rd rank',
    'PF2E.SpecificRule.SpellRank.Fourth': '4th rank',
    'PF2E.SpecificRule.SpellRank.Fifth': '5th rank',
    'PF2E.SpecificRule.SpellRank.Sixth': '6th rank',
    'PF2E.SpecificRule.SpellRank.Seventh': '7th rank',
    'PF2E.SpecificRule.SpellRank.Eighth': '8th rank',
    'PF2E.SpecificRule.SpellRank.Ninth': '9th rank',
    'PF2E.SpecificRule.SpellRank.Tenth': '10th rank',
    'PF2E.SpecificRule.Exemplar.MatedBirdsInPairedFlight.Single': 'Single',
    'PF2E.SpecificRule.Exemplar.MatedBirdsInPairedFlight.Pair': 'Pair',
    'PF2E.Actor.Character.Proficiency.Defense.LightShort': 'Light armor',
    'PF2E.Actor.Character.Proficiency.Defense.MediumShort': 'Medium armor',
    'PF2E.Actor.Character.Proficiency.Defense.HeavyShort': 'Heavy armor',
    'PF2E.SpecificRule.AnimalShape.AerialForm': 'Aerial Form',
    'PF2E.SpecificRule.AnimalShape.AnimalForm': 'Animal Form',
    'PF2E.SpecificRule.AnimalShape.DinosaurForm': 'Dinosaur Form',
    'PF2E.SpecificRule.AnimalShape.InsectForm': 'Insect Form',
    'PF2E.SpecificRule.MindWeapon.D4AgileFinesse': 'One hand, 1d4, agile, finesse',
    'PF2E.SpecificRule.MindWeapon.D6Finesse': 'One hand, 1d6, finesse',
    'PF2E.SpecificRule.MindWeapon.D8': 'One hand, 1d8',
    'PF2E.SpecificRule.MindWeapon.D10TwoHandedReach': 'Two hands, 1d10, reach',
    'PF2E.SpecificRule.MindWeapon.BludgeoningClubGroup': 'Bludgeoning (club group)',
    'PF2E.SpecificRule.MindWeapon.PiercingSpearGroup': 'Piercing (spear group)',
    'PF2E.SpecificRule.MindWeapon.SlashingSwordGroup': 'Slashing (sword group)',
    'PF2E.SpecificRule.ModularDynamo.PowerDriver': 'Power driver',
    'PF2E.SpecificRule.ModularDynamo.PercussiveStriker': 'Percussive striker',
    'PF2E.SpecificRule.ModularDynamo.RotatingSickle': 'Rotating sickle',
    'PF2E.SpecificRule.ModularDynamo.EntanglingBarbs': 'Entangling barbs',
    'PF2E.SpecificRule.ModularDynamo.ExtendableBaton': 'Extendable baton',
    'PF2E.SpecificRule.MentalForge.Grapple': 'Grapple',
    'PF2E.SpecificRule.MentalForge.Modular': 'Modular',
    'PF2E.SpecificRule.MentalForge.Nonlethal': 'Nonlethal',
    'PF2E.SpecificRule.MentalForge.Shove': 'Shove',
    'PF2E.SpecificRule.MentalForge.Trip': 'Trip',
    'PF2E.SpecificRule.MetallicEnvisionment.ColdIron': 'Cold iron',
    'PF2E.SpecificRule.MetallicEnvisionment.Silver': 'Silver',
    'PF2E.SpecificRule.HellknightOrder.Chain': 'Order of the Chain',
    'PF2E.SpecificRule.HellknightOrder.Gate': 'Order of the Gate',
    'PF2E.SpecificRule.HellknightOrder.Godclaw': 'Order of the Godclaw',
    'PF2E.SpecificRule.HellknightOrder.Nail': 'Order of the Nail',
    'PF2E.SpecificRule.HellknightOrder.Pyre': 'Order of the Pyre',
    'PF2E.SpecificRule.HellknightOrder.Rack': 'Order of the Rack',
    'PF2E.SpecificRule.HellknightOrder.Scourge': 'Order of the Scourge',
    'PF2E.SpecificRule.Eidolon.Aberrant': 'Aberrant Eidolon',
    'PF2E.SpecificRule.Eidolon.Angel': 'Angel Eidolon',
    'PF2E.SpecificRule.Eidolon.AngerPhantom': 'Anger Phantom Eidolon',
    'PF2E.SpecificRule.Eidolon.Beast': 'Beast Eidolon',
    'PF2E.SpecificRule.Eidolon.Construct': 'Construct Eidolon',
    'PF2E.SpecificRule.Eidolon.Demon': 'Demon Eidolon',
    'PF2E.SpecificRule.Eidolon.DevotionPhantom': 'Devotion Phantom Eidolon',
    'PF2E.SpecificRule.Eidolon.Dragon': 'Dragon Eidolon',
    'PF2E.SpecificRule.Eidolon.Elemental': 'Elemental Eidolon',
    'PF2E.SpecificRule.Eidolon.Fey': 'Fey Eidolon',
    'PF2E.SpecificRule.Eidolon.Ooze': 'Ooze Eidolon',
    'PF2E.SpecificRule.Eidolon.Plant': 'Plant Eidolon',
    'PF2E.SpecificRule.Eidolon.Psychopomp': 'Psychopomp Eidolon',
    'PF2E.SpecificRule.Eidolon.Swarm': 'Swarm Eidolon',
    'PF2E.SpecificRule.Eidolon.Undead': 'Undead Eidolon',
    'PF2E.SpecificRule.Eidolon.Tradition.Arcane': 'Arcane',
    'PF2E.SpecificRule.Eidolon.Tradition.Divine': 'Divine',
    'PF2E.SpecificRule.Eidolon.Tradition.Occult': 'Occult',
    'PF2E.SpecificRule.Eidolon.Tradition.Primal': 'Primal',
};

/**
 * Option labels of the Automaton Enhancement sub-choices (Lesser / Greater Augmentation, Foundry keys with no text in the repo) ->
 * "feat:choice" key of FEAT_CHOICE_IT, the same table that names these picks in the roll atoms ("enhancement:magical-resistance:all").
 * Only the Italian text is looked up: English keeps the humanized key ("Magical Resistance All").
 */
const ENHANCEMENT_OPTION_LABEL_KEYS: Record<string, string> = {
    'PF2E.SpecificRule.Automaton.Enhancement.MagicalResistanceAll': 'magical-resistance:all',
    'PF2E.SpecificRule.Automaton.Enhancement.MagicalResistanceIncrease': 'magical-resistance:increase',
    'PF2E.SpecificRule.Automaton.Enhancement.ArcaneLocomotionClimbSpeed': 'arcane-locomotion:climb',
    'PF2E.SpecificRule.Automaton.Enhancement.ArcaneLocomotionSwimSpeed': 'arcane-locomotion:swim',
    'PF2E.SpecificRule.Automaton.Enhancement.ArcaneLocomotionIncreaseSpeed': 'arcane-locomotion:increase',
};

/**
 * Localized text of a Foundry option label that names a skill ("PF2E.Skill.Arcana"), a trait ("PF2E.TraitUnholy")
 * the "none" option ("PF2E.NoneOption"), a speed type ("PF2E.Actor.Speed.Type.Climb"), an Automaton Enhancement pick or a spell given by slug.
 * `prompt` is the question of the choice: when it asks for a damage type, a trait that is also a damage type reads as the damage.
 * Undefined for any other label.
 */
/** Italian names of spells the data no longer has, which old saves still hold */
const REMOVED_SPELL_NAMES_IT: Record<string, string> = { 'produce-flame': 'Produrre Fiamma' };

/** Name of a saved spell slug with no spell in the data: the Italian one if known, else the readable slug */
export function removedSpellName(slug: string, language: string): string {
    const italian = language === 'it' ? REMOVED_SPELL_NAMES_IT[slug] : undefined;
    return italian ?? slug.split(/[-\s]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export function localizeFoundryOptionLabel(
    label: string | undefined,
    language: 'en' | 'it',
    t: (key: string) => string,
    getName: (entity: { name: string; nameIt?: string }) => string,
    prompt?: string,
): string | undefined {
    if (!label) return undefined;
    const skillSlug = /^PF2E\.Skill\.(\w+)$/.exec(label)?.[1]?.toLowerCase();
    if (skillSlug) {
        const skill = skills.find(s => s.id === skillSlug || s.name?.toLowerCase() === skillSlug);
        if (skill) return getName(skill);
    }
    const trait = /^PF2E\.Trait(\w+)$/.exec(label)?.[1];
    if (trait) {
        // An option with its own entry (Celestial Rebirth: «Angelo») comes first: the app has no trait name for it
        if (language === 'it' && label in foundryOptionLabelTranslationsIt) return foundryOptionLabelTranslationsIt[label];
        if (language === 'en' && label in foundryOptionLabelEn) return foundryOptionLabelEn[label];
        const slug = trait.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
        // The damage name wins when the question asks for a damage type («spirituale», not the trait «Spirito»), and for a damage
        // type that is not also a trait («slashing»)
        const damage = t(`damage.${slug}`);
        const asksDamageType = !!prompt && /DamageType$/.test(prompt);
        if (damage !== `damage.${slug}` && (asksDamageType || (language === 'it' && !traitNameIt(slug)))) return damage;
        return localizeTrait(slug, language, t, true);
    }
    if (label === 'PF2E.NoneOption') return t('featChoice.noneOption');
    // Offensive Boost / Boost Modulation (Inventore): the option shows the damage type it gives (user decision 2026-11-20), the same word as the Offensive Boost select
    const boostType = OFFENSIVE_BOOST_OPTION_TYPE[/^PF2E\.SpecificRule\.Inventor\.OffensiveBoost\.(\w+)$/.exec(label)?.[1] ?? ''];
    if (boostType) return runeDamageTypeLabel(t, boostType);
    // Speed types (Arcane Locomotion: climb / swim; Land / Fly options): the situational panel's speed-type names
    const speedType = /^PF2E\.Actor\.Speed\.Type\.(Land|Fly|Swim|Climb|Burrow)$/.exec(label)?.[1]?.toLowerCase();
    if (speedType) return t(`situational.speedType.${speedType}`);
    // Noble houses of the Chelaxian Scion Dedication: proper names, the same in both languages (QA giro D, N1: the generic fallback showed «Label»)
    const nobleHouse = /^PF2E\.SpecificRule\.ChelaxianScion\.NobleHouse\.(\w+)\.Label$/.exec(label)?.[1];
    if (nobleHouse) return nobleHouse;
    const enhancementKey = ENHANCEMENT_OPTION_LABEL_KEYS[label];
    if (enhancementKey && language === 'it') return featChoiceLabel(enhancementKey, 'it');
    if (language === 'it' && label in foundryOptionLabelTranslationsIt) return foundryOptionLabelTranslationsIt[label];
    if (language === 'en' && label in foundryOptionLabelEn) return foundryOptionLabelEn[label];
    if (label.startsWith(SPELL_SLUG_LABEL_PREFIX)) {
        const slug = label.slice(SPELL_SLUG_LABEL_PREFIX.length);
        const spell = getSpellBySlug(slug);
        if (spell) return getName(spell);
        // A spell the data no longer has (Dragon Spit's pre-remaster Produce Flame)
        return removedSpellName(slug, language);
    }
    return localizeFoundryKeyFamily(label, language, t, getName);
}

/** Families of Foundry keys whose last part names something the app already names: dragons, weapons and forms' Strikes, senses, terrains, Lores */
function localizeFoundryKeyFamily(
    label: string,
    language: 'en' | 'it',
    t: (key: string) => string,
    getName: (entity: { name: string; nameIt?: string }) => string,
): string | undefined {
    const known = (key: string) => { const text = t(key); return text !== key ? text : undefined; };
    const dragon = DRAGON_TYPES[/^PF2E\.Dragon\.(\w+)$/.exec(label)?.[1]?.toLowerCase() ?? ''];
    if (dragon) return getName(dragon);
    const sign = /^PF2E\.(?:SpecificRule\.StarlitSentinel\.Constellation|NPCAbility\.ChangeShape\.Form\.Animal\.Specific)\.(\w+)$/.exec(label)?.[1]?.toLowerCase();
    if (sign && sign in ZODIAC_SIGNS) return getName(ZODIAC_SIGNS[sign as keyof typeof ZODIAC_SIGNS]);
    const armor = /^PF2E\.SpecificRule\.MartialProficiency\.(Hellknight\w+)$/.exec(label)?.[1];
    if (armor) {
        const name = spacedFoundryWords(armor).replace(/ Plates$/, ' Plate');
        return (language === 'it' ? getContentNameIt('equipment', name) : undefined) ?? name;
    }
    const strike = /^PF2E\.(?:Weapon\.Base|BattleForm\.Attack)\.([\w-]+)$/.exec(label)?.[1];
    if (strike) return getBattleFormStrikeName(strike, language, label);
    const sense = /^PF2E\.Actor\.Creature\.Sense\.Type\.(\w+)$/.exec(label)?.[1];
    if (sense) return known(`senses.${sense.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`);
    const terrain = /^PF2E\.Terrain\.(\w+)$/.exec(label)?.[1];
    if (terrain) return known(`ranger.terrain.${terrain.toLowerCase()}`);
    const lore = /^PF2E\.SpecificLore\.(\w+)$/.exec(label)?.[1];
    if (lore) return getLoreLabel(`${spacedFoundryWords(lore)} Lore`, language);
    return undefined;
}

const spacedFoundryWords = (text: string) => text.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());

/** The text of a Foundry key the app knows how to translate; undefined for any other label */
export function knownFoundryChoiceLabel(
    label: string,
    language: 'en' | 'it',
    t: (key: string) => string,
    getName: (entity: { name: string; nameIt?: string }) => string,
    prompt?: string,
): string | undefined {
    const i18nKey = choiceLabelKey(label);
    return i18nKey ? t(i18nKey) : localizeFoundryOptionLabel(label, language, t, getName, prompt);
}

/**
 * The text of any option or prompt label of the data: a Foundry key («PF2E.…») never reaches the screen.
 * Known keys are translated; the others show the words of their last meaningful part. A label that is not a key is returned as it is.
 */
export function foundryChoiceLabel(
    label: string,
    language: 'en' | 'it',
    t: (key: string) => string,
    getName: (entity: { name: string; nameIt?: string }) => string,
    prompt?: string,
): string {
    if (!label.startsWith('PF2E.')) return label;
    const translated = knownFoundryChoiceLabel(label, language, t, getName, prompt);
    if (translated) return translated;
    const parts = label.split('.');
    // «…NobleHouse.Jeggare.Label», «…ClanWeapon.Prompt»: the suffix is not the name
    while (parts.length > 2 && /^(Label|Prompt|Title|Name)$/.test(parts[parts.length - 1])) parts.pop();
    return spacedFoundryWords(parts[parts.length - 1].replace(/(?<=.)(Label|Prompt)$/, ''));
}

/** Display text of a feat sub-choice option, translated when its label is a known Foundry key. */
export function getChoiceOptionText(option: string, choice: FeatChoice, t: (key: string) => string): string {
    const label = choice.options?.find(o => o.value === option)?.label;
    const i18nKey = label ? choiceLabelKey(label) : undefined;
    return i18nKey ? t(i18nKey) : getChoiceDisplayValue(option, choice);
}
