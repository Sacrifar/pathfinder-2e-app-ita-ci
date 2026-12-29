/**
 * Companions page of the print sheet (/sheet/:id/print): one card for each animal companion (class companions and mounts too), familiar, eidolon,
 * the Inventor's construct and each active summon, with HP, AC, saves, Perception, Speeds, Strikes and abilities. No formula of its own: every
 * number comes from the functions the Pets tab, the Inventor window and the summon card call, so paper and screen cannot disagree.
 */
import type { Character, FamiliarData, Pet, PetAbility, Speed } from '../types/character';
import { getEidolonById, getAnimalCompanionById, getFamiliarAbilities } from '../data/pets';
import { skills as skillDefinitions } from '../data/skills';
import { getLoreNameIt } from '../data/translations';
import { classCompanionPets } from './classCompanionPets';
import { getVisiblePets } from './summonSources';
import { getSummons, getSummonStatus, type SummonPet } from './summonedCreatures';
import {
    calculateCompanionStats, calculateEidolonStats, calculateFamiliarStats, isAnimalCompanionPet, isEidolonPet, isFamiliarPet,
    type PetCombatStats,
} from './petStats';
import { computeFamiliarEffects, type FamiliarSense } from './familiarEffects';
import { familiarChoiceLabel, familiarDefenseTexts, familiarSkillLabel } from '../components/desktop/pets/familiarLabels';
import { defenseText, mergeDefenses, parseOwnResistance, type MinionDefense } from './minionDefenses';
import { getFixedFamiliarAbilities } from './runesmithFamiliar';
import { getCustomFamiliarTraits } from './customPets';
import { calculateConstructStats, getConstructRune } from './inventorConstruct';
import { countedOnMinion, getConstructNature, getMinionNumbers, getPetNature, type MinionNumbers } from './minionModifiers';
import { companionView, constructView, familiarSkillsView, familiarView, statblockView } from './minionView';
import { getSummonModifiers } from './summonModifiers';
import { runePersistentNotes } from './runePersistent';
import { CONSTRUCT_ATTACK_IT, CONSTRUCT_COMPANION_NAME, CONSTRUCT_SENSE_IT, CONSTRUCT_STAGE_IT, constructImmunityTexts, constructRuneSituationText, constructSkillName, ownConstructResistances } from './inventorConstructLabels';
import { CONSTRUCT_MODIFICATION_LIST } from '../data/inventorConstructMods';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { languageLabel } from '../data/languages';
import { getEidolonAbilityStats } from './eidolonFeats';
import { getMagusSpellstrikeDC } from './magusSpellstrikeStrike';
import { areaSaveKey, getPetAreaDamage } from './petAreaDamage';
import { getPetHealing } from './petHealing';
import { formatEidolonSense } from './eidolonSenses';
import { formatEidolonResistance } from './eidolonResistances';
import { petStrikeExtras } from './petStrikeOptions';
import { petDamageText, petSeparateText, petTickText } from './petStrikeText';
import { petAttackBonuses } from './petAttackBonuses';
import { localizeTrait, strikeTraitText } from './traitLabel';
import { customTraitLabel } from './customTerms';
import { localizeDefenseType } from './defenseTypeLabel';
import { localizeSpellDamage } from './spellText';
import { convertFeetInItalianText, formatDistance } from './formatDistance';
import { localizedCreatureName, localizeMonsterForDisplay } from './summonLocalization';
import { describeSpellcasting, monsterTraitLabels, withoutEnglishAlignmentTraits } from './monsterDisplay';
import { monsterSpellNoteIt } from './monsterRowsIt';
import { monsterDamageTextIt, monsterDefenseTextIt, monsterSensesTextIt, monsterSkillsTextIt, monsterSpeedsTextIt } from './monsterTextIt';
import { attackBonuses, isAgileAttack } from '../services/gmSessionMonsterRolls';
import { findCreatureSpell, creatureUsesSpellAttack, remasterSpellcastingForDisplay } from './creatureSpellLookup';
import { legacySpellNameIt } from './monsterSpellNames';
import { stripTrailingAbilityName } from './trailingAbilityName';
import { clampLines, countTextLines } from './printLayoutPages';
import { makePrintTranslator, type PrintLanguage, type PrintTranslate } from './printSheet';

export type PrintCompanionKind = 'animal-companion' | 'familiar' | 'eidolon' | 'construct' | 'summon';
/** Cost of an ability: a number of actions, free action or reaction; '' = passive */
export type PrintCompanionCost = '' | '1' | '2' | '3' | 'free' | 'reaction';

export interface PrintCompanionStat {
    id: 'hp' | 'ac' | 'perception' | 'fortitude' | 'reflex' | 'will';
    label: string;
    text: string;
    /** HP: a space to write the current points before «/ maximum» (not for the eidolon, whose points are the summoner's) */
    writeIn?: boolean;
}

/** A «label: text» row (Speed, senses, skills…); `label` empty = only the text */
export interface PrintCompanionLine { id: string; label: string; text: string }
export interface PrintCompanionStrike { name: string; attack: string; damage: string; traits: string[]; notes: string[] }
export interface PrintCompanionAbility {
    name: string;
    cost: PrintCompanionCost;
    text: string;
    stat?: string;
    /** Never shortened: the Support benefit is read at the table as it is written */
    full?: boolean;
}
/** What the card rolls apart from the Strikes: area damage (dice, save and DC) and healing */
export interface PrintCompanionEffect { id: string; name: string; roll: string; detail: string }

export interface PrintCompanion {
    key: string;
    kind: PrintCompanionKind;
    name: string;
    subtitle: string;
    stats: PrintCompanionStat[];
    lines: PrintCompanionLine[];
    strikes: PrintCompanionStrike[];
    effects: PrintCompanionEffect[];
    abilities: PrintCompanionAbility[];
}

const ATTRIBUTES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
const signed = (n: number) => (n >= 0 ? `+${n}` : String(n));
const joined = (parts: Array<string | undefined>) => parts.filter(Boolean).join(' · ');

interface Context {
    character: Character;
    language: PrintLanguage;
    t: PrintTranslate;
}

const pick = (ctx: Context, entry: { name: string; nameIt?: string } | undefined): string =>
    !entry ? '' : ctx.language === 'it' && entry.nameIt ? entry.nameIt : entry.name;

function statRows(ctx: Context, values: { hp: number; ac: number; perception: number; fortitude: number; reflex: number; will: number }, writeInHp = true): PrintCompanionStat[] {
    const { t } = ctx;
    return [
        { id: 'hp', label: t('pets.hp'), text: String(values.hp), ...(writeInHp ? { writeIn: true } : {}) },
        { id: 'ac', label: t('pets.ac'), text: String(values.ac) },
        { id: 'perception', label: t('pets.perception'), text: signed(values.perception) },
        { id: 'fortitude', label: t('pets.fortitude'), text: signed(values.fortitude) },
        { id: 'reflex', label: t('pets.reflex'), text: signed(values.reflex) },
        { id: 'will', label: t('pets.will'), text: signed(values.will) },
    ];
}

const petStatRows = (ctx: Context, stats: PetCombatStats, writeInHp = true) => statRows(ctx, {
    hp: stats.hitPoints.max,
    ac: stats.armorClass,
    perception: stats.perception.modifier,
    fortitude: stats.saves.fortitude.modifier,
    reflex: stats.saves.reflex.modifier,
    will: stats.saves.will.modifier,
}, writeInHp);

function line(id: string, label: string, text: string): PrintCompanionLine[] {
    return text ? [{ id, label, text }] : [];
}

/** «9 m, nuoto 7,5 m»: the land Speed without a name, the others named (as the card writes them) */
function speedText(ctx: Context, speed: Speed): string {
    const others = (['fly', 'swim', 'climb', 'burrow'] as const)
        .filter(kind => speed[kind])
        .map(kind => `${ctx.t(`pets.speed.${kind}`)} ${formatDistance(speed[kind] as number, ctx.language)}`);
    return [...(speed.land > 0 ? [formatDistance(speed.land, ctx.language)] : []), ...others].join(', ');
}

function attributesLine(ctx: Context, attributes: Partial<Record<typeof ATTRIBUTES[number], number>>): PrintCompanionLine[] {
    return line('attributes', '', ATTRIBUTES.filter(a => attributes[a] !== undefined).map(a => `${ctx.t(`stats.${a}`)} ${signed(attributes[a] ?? 0)}`).join(', '));
}

function skillName(ctx: Context, id: string): string {
    const definition = skillDefinitions.find(d => d.id === id);
    if (definition) return ctx.language === 'it' ? definition.nameIt : definition.name;
    // Lore skills: 'warfare-lore' -> "Warfare Lore" / "Sapienza (Guerra)"
    const lore = id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return ctx.language === 'it' ? getLoreNameIt(lore) ?? lore : lore;
}

function abilityCost(ability: PetAbility): PrintCompanionCost {
    if (ability.type === 'reaction') return 'reaction';
    if (ability.type === 'free') return 'free';
    const cost = ability.actionCost;
    return cost === 1 || cost === 2 || cost === 3 ? (String(cost) as PrintCompanionCost) : '';
}

function petAbility(ctx: Context, ability: PetAbility, stat?: string | null): PrintCompanionAbility {
    const text = ctx.language === 'it' && ability.descriptionIt ? ability.descriptionIt : ability.description;
    return { name: pick(ctx, ability), cost: abilityCost(ability), text: text ?? '', ...(stat ? { stat } : {}), ...(ability.kind === 'support' ? { full: true } : {}) };
}

/** Area damage and healing of a companion's card, from the same functions its buttons use */
function petEffects(ctx: Context, pet: Pet, stats: PetCombatStats): PrintCompanionEffect[] {
    const { character, language, t } = ctx;
    const areas = getPetAreaDamage(character, pet, stats).map((area): PrintCompanionEffect => {
        const save = `${t(areaSaveKey(area))}${area.dc !== undefined ? `, ${t('ui.dcShort')} ${area.dc}` : ''}`;
        // Empower Breath is a choice at the table: its dice are written beside the normal ones
        const empowered = area.canEmpower ? getPetAreaDamage(character, pet, stats, { empowered: true }).find(a => a.id === area.id) : undefined;
        // Without a basic save the failure is not the whole damage: what each outcome takes is written as on the card's buttons
        const outcomes = area.basic ? '' : `${t('pets.area.failure')} (½), ${t('pets.area.criticalFailure')} (${area.formula}) · `;
        return {
            id: area.id,
            name: area.name[language],
            roll: `${localizeSpellDamage(`${area.formula} ${area.damageType}`, language)} · ${save}`,
            detail: `${outcomes}${area.detail[language]}${empowered ? ` · ${t('pets.area.empower')}: ${empowered.formula}` : ''}`,
        };
    });
    const healing = getPetHealing(stats.abilities, character.level);
    if (!healing) return areas;
    return [...areas, { id: 'healing', name: healing.name[language], roll: `${t('itemAct.healing')} ${healing.formula}`, detail: healing.detail[language] }];
}

/** The Strikes of a companion or eidolon, with what the card's roll adds or offers: rules that always add damage, ticks, Shred */
function petStrikes(ctx: Context, stats: PetCombatStats, template: string): PrintCompanionStrike[] {
    const { language, t } = ctx;
    return stats.attacks.map(attack => {
        const extras = petStrikeExtras({ abilities: stats.abilities, notes: stats.notes, level: ctx.character.level, stage: stats.stage }, attack);
        const bonuses = extras.agileMap
            ? [attack.attackBonus, attack.attackBonus - extras.agileMap[0], attack.attackBonus - extras.agileMap[1]]
            : petAttackBonuses(attack.attackBonus, attack.traits);
        return {
            name: pick(ctx, attack),
            attack: bonuses.map(signed).join('/'),
            damage: petDamageText(attack, extras.always, language),
            traits: (attack.traits ?? []).map(trait => customTraitLabel(trait, language, t, template, strikeTraitText)),
            notes: [...extras.ticks.map(tick => petTickText(tick, attack.damageType, language, t)), ...extras.separate.map(s => petSeparateText(s, language))],
        };
    });
}

// ---------------------------------------------------------------------------------------------------------------------
// One card per kind
// ---------------------------------------------------------------------------------------------------------------------

function missingDefinition(ctx: Context, pet: Pet, kind: PrintCompanionKind, subtitle: string): PrintCompanion {
    const lines = [
        ...line('missing', '', ctx.t('customPetUi.missingDefinition')),
        ...countedLine(ctx, minionNumbersOf(ctx, pet)),
    ];
    return { key: pet.id, kind, name: pet.name, subtitle, stats: [], lines, strikes: [], effects: [], abilities: [] };
}

const minionNumbersOf = (ctx: Context, pet: Pet) => getMinionNumbers(ctx.character, pet.id, getPetNature(ctx.character, pet));

/** The numbers count the effects and conditions on the minion, as on the character's page: the paper says which ones */
const countedLine = (ctx: Context, numbers: MinionNumbers) =>
    line('effects', ctx.t('minion.title'), countedOnMinion(numbers, ctx.language).join(', '));

/** The companion's own weaknesses and resistances with those the effects give, as on the sheet */
function companionDefenseLines(ctx: Context, stats: { weaknesses?: { type: string; value: number }[]; resistances?: string[] }, numbers: MinionNumbers) {
    const { t, language } = ctx;
    const gainedText = (d: MinionDefense) => defenseText(d, t, language);
    const weaknesses = (stats.weaknesses ?? []).map(w => ({ type: w.type, value: w.value, text: `${localizeDefenseType(w.type, t, language)} ${w.value}` }));
    const resistances = (stats.resistances ?? []).map(r => parseOwnResistance(r, formatEidolonResistance(r, t, language)));
    return [
        ...line('weaknesses', t('print.weaknesses'), mergeDefenses(weaknesses, numbers.defenses.weaknesses, gainedText).join(', ')),
        ...line('resistances', t('print.resistances'), mergeDefenses(resistances, numbers.defenses.resistances, gainedText).join(', ')),
        ...line('immunities', t('print.immunities'), mergeDefenses([], numbers.defenses.immunities, gainedText).join(', ')),
    ];
}

function companionCard(ctx: Context, pet: Pet): PrintCompanion | null {
    if (!isAnimalCompanionPet(pet)) return null;
    const { t, language } = ctx;
    const base = calculateCompanionStats(pet, ctx.character);
    const typeName = pick(ctx, getAnimalCompanionById(pet.data.companionType));
    if (!base) return missingDefinition(ctx, pet, 'animal-companion', t('pets.animalCompanion'));
    // The numbers of the card on the sheet: with the effects and conditions on the companion
    const numbers = minionNumbersOf(ctx, pet);
    const stats = companionView(base, numbers);
    return {
        key: pet.id,
        kind: 'animal-companion',
        name: pet.name.trim() || typeName,
        subtitle: joined([t('pets.animalCompanion'), typeName, t(`pets.size.${stats.size}`), stats.stage ? t(`pets.stage.${stats.stage}`) : undefined]),
        stats: petStatRows(ctx, stats),
        lines: [
            ...countedLine(ctx, numbers),
            ...line('traits', t('ui.traits'), (stats.addedTraits ?? []).map(trait => customTraitLabel(trait, language, t, pet.data.companionType)).join(', ')),
            ...companionDefenseLines(ctx, stats, numbers),
            ...line('speed', t('pets.speed'), speedText(ctx, stats.speed)),
            ...attributesLine(ctx, stats.attributes),
            ...line('skills', t('pets.skills'), (stats.skills ?? [])
                .map(skill => `${skillName(ctx, skill.id)} ${signed(skill.modifier)}${skill.condition ? ` ${t(skill.condition)}` : ''}`).join(', ')),
        ],
        strikes: petStrikes(ctx, stats, pet.data.companionType),
        effects: petEffects(ctx, pet, stats),
        abilities: stats.abilities.map(ability => petAbility(ctx, ability)),
    };
}

function eidolonCard(ctx: Context, pet: Pet): PrintCompanion | null {
    if (!isEidolonPet(pet)) return null;
    const { t, language, character } = ctx;
    const stats = calculateEidolonStats(pet, character);
    const typeName = pick(ctx, getEidolonById(pet.data.type));
    if (!stats) return missingDefinition(ctx, pet, 'eidolon', t('pets.eidolon'));
    // The same DC as the card and its area damage (the summoner's conditions included)
    const spellDc = getMagusSpellstrikeDC(character) ?? null;
    return {
        key: pet.id,
        kind: 'eidolon',
        name: pet.name.trim() || typeName,
        subtitle: joined([t('pets.eidolon'), typeName, t(`pets.size.${stats.size}`)]),
        stats: petStatRows(ctx, stats, false),
        lines: [
            ...line('sharedHp', '', t('pets.eidolon.sharesHP')),
            ...line('traits', t('ui.traits'), (stats.addedTraits ?? []).map(trait => customTraitLabel(trait, language, t, pet.data.type)).join(', ')),
            ...line('speed', t('pets.speed'), speedText(ctx, stats.speed)),
            ...line('reach', t('eidolon.reach'), stats.reach !== undefined ? formatDistance(stats.reach, language) : ''),
            ...line('senses', t('eidolon.senses'), (stats.senses ?? []).map(s => formatEidolonSense(s, t, language)).join(', ')),
            ...line('resistances', t('eidolon.resistances'), (stats.resistances ?? []).map(r => formatEidolonResistance(r, t, language)).join(', ')),
            ...attributesLine(ctx, stats.attributes),
            // Only the skills with a rank: the others are the bare attribute, already written above
            ...line('skills', t('pets.skills'), (stats.skills ?? []).filter(skill => skill.rank !== 'untrained')
                .map(skill => `${skillName(ctx, skill.id)} ${signed(skill.modifier)}`).join(', ')),
            ...(stats.notes ?? []).map((note, index) => ({ id: `note-${index}`, label: '', text: t(note) })),
        ],
        strikes: petStrikes(ctx, stats, pet.data.type),
        effects: petEffects(ctx, pet, stats),
        abilities: stats.abilities.map(ability => petAbility(ctx, ability, getEidolonAbilityStats(ability.id, character.level || 1, spellDc, t('ui.dcShort')))),
    };
}

function familiarCard(ctx: Context, pet: Pet): PrintCompanion | null {
    if (!isFamiliarPet(pet)) return null;
    const { t, language, character } = ctx;
    const data = pet.data as FamiliarData;
    const numbers = minionNumbersOf(ctx, pet);
    const stats = familiarView(calculateFamiliarStats(pet, character), numbers);
    const effects = computeFamiliarEffects(data, character);
    const speeds = Object.entries(effects.speeds).map(([type, feet]) =>
        type === 'land' ? formatDistance(feet, language) : `${t(`pets.familiar.speed.${type}`)} ${formatDistance(feet, language)}`);
    const sense = ({ id, acuity, range }: FamiliarSense) => {
        const detail = [acuity && t(`pets.familiar.acuity.${acuity}`), range && formatDistance(range, language)].filter(Boolean).join(', ');
        return detail ? `${t(`pets.familiar.sense.${id}`)} (${detail})` : t(`pets.familiar.sense.${id}`);
    };
    const skills = [
        `${t('pets.stealth')} ${signed(stats.stealth)}`,
        `${familiarSkillLabel('acrobatics', language)} ${signed(stats.acrobatics)}`,
        ...familiarSkillsView(effects.skills, numbers).map(({ skill, modifier }) => `${familiarSkillLabel(skill, language)} ${signed(modifier)}`),
        `${t('pets.familiar.otherSkills')} ${signed(stats.otherSkills)}`,
    ];
    const chosen = data.selectedAbilities.map(id => getFamiliarAbilities().find(a => a.id === id) ?? data.abilities?.find(a => a.id === id));
    const abilities = [...chosen, ...getFixedFamiliarAbilities(character)].filter((a): a is PetAbility => !!a);
    const defenses = familiarDefenseTexts(effects, numbers.defenses, language, t);
    return {
        key: pet.id,
        kind: 'familiar',
        name: pet.name.trim() || t('pets.familiar'),
        subtitle: t('pets.familiar'),
        stats: statRows(ctx, {
            hp: stats.hitPoints.max, ac: stats.ac, perception: stats.perception,
            fortitude: stats.saves.fortitude, reflex: stats.saves.reflex, will: stats.saves.will,
        }),
        lines: [
            ...countedLine(ctx, numbers),
            ...line('traits', t('ui.traits'), getCustomFamiliarTraits(data.customFamiliarId).map(trait => customTraitLabel(trait, language, t)).join(', ')),
            ...line('speed', t('pets.speed'), speeds.join(', ')),
            // Low-light vision is always there (Player Core p. 259)
            ...line('senses', t('pets.familiar.senses'), [t('pets.familiar.sense.lowLight'), ...effects.senses.map(sense)].join(', ')),
            ...line('skills', t('pets.skills'), skills.join(', ')),
            ...line('resistances', t('pets.familiar.resistances'), defenses.resistances.join(', ')),
            ...line('weaknesses', t('print.weaknesses'), defenses.weaknesses.join(', ')),
            ...line('immunities', t('pets.familiar.immunities'), defenses.immunities.join(', ')),
            ...line('damageAvoidance', t('pets.familiar.damageAvoidance'), effects.damageAvoidance ? familiarChoiceLabel('save', effects.damageAvoidance, language, t) : ''),
        ],
        strikes: [],
        effects: [],
        abilities: abilities.map(ability => petAbility(ctx, ability)),
    };
}

function constructCard(ctx: Context): PrintCompanion | null {
    const { t, language, character } = ctx;
    // the sheet does not print a temporary state: the numbers are the normal ones, and each state is a line beside them
    const normal = { ...character.inventorConstruct, turretMode: false, wallMode: false, antimagicActive: false, runicSituational: false };
    const base = calculateConstructStats({ ...character, inventorConstruct: normal });
    if (!base) return null;
    // Every state of the construct with the effects and conditions on it, as on the sheet
    const numbers = getMinionNumbers(character, 'construct', getConstructNature(character, base));
    const shownState = (state: Character['inventorConstruct']) => {
        const calculated = calculateConstructStats({ ...character, inventorConstruct: state });
        return calculated && constructView(calculated, numbers);
    };
    const stats = constructView(base, numbers);
    const it = language === 'it';
    // the numbers of the two states of the printed lines, from the same calculation
    const wall = stats.wall && shownState({ ...normal, wallMode: true });
    // against spells an antimagic rune counts too: spells are magical effects
    const vsSpells = stats.antimagic && shownState({ ...normal, antimagicActive: true, runicSituational: stats.runeSituation?.kind === 'magic' });
    const held = getConstructRune(stats.runic?.rune);
    const situation = stats.runeSituation && shownState({ ...normal, runicSituational: true });
    // turret and wall forms stop the construct: each is said beside the normal Speeds
    const stopped = [
        ...(stats.turret ? ['invConstruct.turretSpeedPrint'] : []),
        ...(stats.wall ? ['invConstruct.wallSpeedPrint'] : []),
    ].map(key => t(key).replace('{speed}', formatDistance(0, language))).join('; ');
    const situationText = () => {
        const { runeSituation, saves, skills } = situation!;
        const skillValue = (name: string) => `${constructSkillName(name, ctx.language)} ${signed(skills.find(sk => sk.name === name)!.bonus)}`;
        const numbers = runeSituation!.kind === 'escape' ? skillValue('Acrobatics')
            : runeSituation!.kind === 'diplomacy' ? skillValue('Diplomacy')
            : runeSituation!.kind === 'magic' ? `${t('pets.fortitude')} ${signed(saves.fortitude)}, ${t('pets.reflex')} ${signed(saves.reflex)}, ${t('pets.will')} ${signed(saves.will)}`
            : '';
        const box = constructRuneSituationText(runeSituation!, (it && held!.rune.nameIt) || held!.rune.name, t);
        return numbers ? `${box}; ${numbers}` : box;
    };
    return {
        key: 'construct',
        kind: 'construct',
        name: pick(ctx, CONSTRUCT_COMPANION_NAME),
        subtitle: joined([(it && CONSTRUCT_STAGE_IT[stats.stage]) || stats.stage, t(`pets.size.${stats.size}`)]),
        stats: statRows(ctx, {
            hp: stats.hp, ac: stats.ac, perception: stats.perception,
            fortitude: stats.saves.fortitude, reflex: stats.saves.reflex, will: stats.saves.will,
        }),
        lines: [
            ...countedLine(ctx, numbers),
            ...line('speed', t('pets.speed'), `${speedText(ctx, stats.speeds)}${stopped ? ` (${stopped})` : ''}`),
            ...line('resistances', t('pets.familiar.resistances'), mergeDefenses(ownConstructResistances(stats.resistances, t),
                numbers.defenses.resistances, d => `${t('buff.resistanceLabel')} ${defenseText(d, t, language)}`).join(', ')),
            ...line('weaknesses', t('print.weaknesses'), mergeDefenses([], numbers.defenses.weaknesses, d => defenseText(d, t, language)).join(', ')),
            ...line('immunities', t('print.immunities'), constructImmunityTexts(stats.immunities, numbers.defenses.immunities, t, language).join(', ')),
            ...line('senses', t('eidolon.senses'), stats.senses.map(sense => (it && CONSTRUCT_SENSE_IT[sense]) || sense).join(', ')),
            ...attributesLine(ctx, stats.modifiers),
            ...line('skills', t('pets.skills'), stats.skills.filter(sk => sk.rank !== 'untrained')
                .map(sk => `${constructSkillName(sk.name, language)} ${signed(sk.bonus)}`).join(', ')),
            ...(stats.miracle?.language ? line('language', t('invConstruct.miracleLanguage'), languageLabel(stats.miracle.language, language)) : []),
            ...(vsSpells ? line('antimagic', '', t('invConstruct.antimagicPrint').replace('{ac}', String(vsSpells.ac)).replace('{fortitude}', signed(vsSpells.saves.fortitude))
                .replace('{reflex}', signed(vsSpells.saves.reflex)).replace('{will}', signed(vsSpells.saves.will))) : []),
            ...(wall ? line('wall', '', t('invConstruct.wallPrint').replace('{ac}', String(wall.ac))) : []),
            ...(held ? line('rune', t('invConstruct.rune'), (it && held.rune.nameIt) || held.rune.name) : []),
            ...(situation ? line('rune-situation', '', situationText()) : []),
            ...line('command', '', t('invConstruct.command')),
        ],
        strikes: stats.attacks.map(attack => ({
            name: (it && CONSTRUCT_ATTACK_IT[attack.name]) || attack.name,
            attack: petAttackBonuses(attack.attackBonus, attack.traits).map(signed).join('/'),
            damage: `${petDamageText(attack, [], language)}${attack.boost ? ` + ${attack.boost.dice} ${localizeSpellDamage(attack.boost.damageType, language)}` : ''}`,
            traits: [
                ...[...attack.traits, ...(stats.magical ? ['magical'] : [])].map(trait => localizeTrait(trait, language, t, true)),
                // the Launcher's range is a range increment (Guns & Gears): labelled like the Strikes of the other companions
                ...(attack.range ? [localizeTrait(`range-increment-${attack.range}`, language, t, true)] : []),
            ],
            notes: [
                ...(stats.turret && attack.name === 'Launcher'
                    ? [t('invConstruct.turretPrint').replace('{damage}', stats.turret.damage)
                        .replace('{range}', localizeTrait(`range-increment-${stats.turret.range}`, language, t, true))]
                    : []),
                ...runePersistentNotes(stats.runeStrikeModifiers ?? [], language, t),
            ],
        })),
        effects: [],
        // every construct modification chosen, with its short text (read at the table as written)
        abilities: CONSTRUCT_MODIFICATION_LIST.filter(m => stats.modifications.includes(m.name)).map((m): PrintCompanionAbility => ({
            name: (it && getClassFeatureNameIt(m.name)) || m.name, cost: '', text: it ? m.summaryIt : m.summary, full: true,
        })),
    };
}

const MONSTER_COSTS: Record<string, PrintCompanionCost> = { one: '1', two: '2', three: '3', free: 'free', reaction: 'reaction', passive: '' };

function summonCard(ctx: Context, pet: SummonPet): PrintCompanion {
    const { t, language } = ctx;
    const it = language === 'it';
    const { data } = pet;
    // The saved creature keeps its English names: the Italian ones are applied here, as on the summon card
    const numbers = minionNumbersOf(ctx, pet);
    const shownStatblock = statblockView(data.statblock, numbers, !!getSummonModifiers(pet).remains);
    const monster = localizeMonsterForDisplay(shownStatblock, language);
    const metric = (text: string) => (it ? convertFeetInItalianText(text) : text);
    const shown = (translate: (text: string) => string, text: string) => (it ? metric(translate(text)) : text);
    const usesSpellAttack = creatureUsesSpellAttack(monster.actions);
    const spellLines: PrintCompanionLine[] = (monster.spellcasting ?? []).map((casting, index) => {
        const options = { hasDc: casting.dc !== undefined, usesSpellAttack };
        const view = describeSpellcasting(remasterSpellcastingForDisplay(casting, options), language, t,
            note => shown(text => monsterSpellNoteIt(text, monster.actions), note));
        const groups = view.groups.map(group => `${group.label}: ${group.spells.map(spell => {
            const known = findCreatureSpell(spell.name, options);
            const name = it ? (known?.nameIt || legacySpellNameIt(spell.name) || spell.name) : (known?.name ?? spell.name);
            return `${name}${spell.suffix}`;
        }).join(', ')}`);
        return { id: `spells-${index}`, label: `${view.title}${view.stats ? ` (${view.stats})` : ''}`, text: groups.join('; ') };
    });
    return {
        key: pet.id,
        kind: 'summon',
        name: localizedCreatureName(pet.name, language),
        subtitle: joined([
            t('summon.card.level').replace('{level}', String(monster.level)),
            data.castRank > 0 ? t('summon.card.rankOnly').replace('{rank}', String(data.castRank)) : undefined,
        ]),
        stats: statRows(ctx, {
            hp: data.hp.max, ac: monster.ac, perception: monster.perception,
            fortitude: monster.fortitude, reflex: monster.reflex, will: monster.will,
        }),
        lines: [
            ...countedLine(ctx, numbers),
            ...line('tempHp', t('summon.card.tempHp'), data.tempHp ? String(data.tempHp) : ''),
            ...line('hardness', t('print.hardness'), monster.hardness > 0 ? String(monster.hardness) : ''),
            ...line('speed', t('pets.speed'), shown(text => monsterSpeedsTextIt(text, monster.actions), monster.speeds || '25 ft')),
            ...line('senses', t('eidolon.senses'), monster.senses ? shown(text => monsterSensesTextIt(text, monster.actions), monster.senses) : ''),
            ...line('skills', t('pets.skills'), monster.skills ? shown(monsterSkillsTextIt, monster.skills) : ''),
            ...line('immunities', t('print.immunities'), monster.immunities ? shown(text => monsterDefenseTextIt(text, monster.actions), monster.immunities) : ''),
            ...line('weaknesses', t('print.weaknesses'), monster.weaknesses ? shown(text => monsterDefenseTextIt(text, monster.actions), monster.weaknesses) : ''),
            ...line('resistances', t('print.resistances'), monster.resistances ? shown(text => monsterDefenseTextIt(text, monster.actions), monster.resistances) : ''),
            ...spellLines,
        ],
        strikes: monster.attacks.map(attack => ({
            name: (it && attack.nameIt) || attack.name,
            attack: attackBonuses(attack.bonus, { agile: isAgileAttack(attack.traits) }).map(signed).join('/'),
            damage: shown(text => monsterDamageTextIt(text, monster.actions), attack.damage),
            traits: monsterTraitLabels(attack.traits, language, t),
            notes: [],
        })),
        effects: [],
        abilities: monster.actions.map(action => {
            const text = action.text
                ? stripTrailingAbilityName((it && action.textIt) || withoutEnglishAlignmentTraits(action.text), [action.nameIt, action.name])
                : '';
            return { name: (it && action.nameIt) || action.name, cost: MONSTER_COSTS[action.cost] ?? '', text: metric(text) };
        }),
    };
}

/** Every companion of the character in the order of the Pets tab: class companions, the other pets, the construct, then the active summons */
export function getPrintCompanions(character: Character, language: PrintLanguage): PrintCompanion[] {
    const ctx: Context = { character, language, t: makePrintTranslator(language) };
    const pets = [...classCompanionPets(character), ...getVisiblePets(character)]
        .map(pet => companionCard(ctx, pet) ?? familiarCard(ctx, pet) ?? eidolonCard(ctx, pet));
    const summons = getSummons(character).filter(pet => getSummonStatus(pet) === 'active').map(pet => summonCard(ctx, pet));
    return [...pets, constructCard(ctx), ...summons].filter((card): card is PrintCompanion => !!card);
}

// ---------------------------------------------------------------------------------------------------------------------
// Layout: two columns of cards, ability text shortened until they fit («+N altri» otherwise, never a silent cut)
// ---------------------------------------------------------------------------------------------------------------------

/** Column height (`.ps-cmp-cols`): the page under the heading (280 mm usable, as pages 2 and 3) minus the frame and title of the section */
export const COMPANION_COL_MM = 260;
const CARD_HEAD_MM = 7.8;
const CARD_STATS_MM = 7.6;
const CARD_CHROME_MM = 4.6;
const LINE_MM = 3.2;
const STRIKE_LINE_MM = 3.5;
const STRIKE_DETAIL_MM = 2.8;
const ABILITY_HEAD_MM = 3.3;
const ABILITY_TEXT_MM = 2.9;
const MORE_MM = 3.5;
const LINE_CHARS = 62;
const STRIKE_CHARS = 56;
const DETAIL_CHARS = 72;
const ABILITY_CHARS = 64;
export const COMPANION_MAX_TEXT_LINES = 4;

export interface PrintCompanionBlock {
    companion: PrintCompanion;
    /** Abilities shown, each with its text cut to `lines` lines */
    abilities: Array<PrintCompanionAbility & { lines: number }>;
    /** Abilities that don't fit in a column even without their text */
    hiddenAbilities: number;
    heightMm: number;
}

const rows = (chars: number, perLine: number) => Math.max(1, Math.ceil(chars / perLine));

function fixedMm(companion: PrintCompanion): number {
    const lines = companion.lines.reduce((sum, l) => sum + rows(l.label.length + l.text.length + 2, LINE_CHARS) * LINE_MM, 0);
    const strikes = companion.strikes.reduce((sum, s) => {
        const detail = [...s.traits, ...s.notes].join(', ');
        return sum + rows(s.name.length + s.attack.length + s.damage.length + 4, STRIKE_CHARS) * STRIKE_LINE_MM
            + (detail ? rows(detail.length, DETAIL_CHARS) * STRIKE_DETAIL_MM : 0) + 0.6;
    }, 0);
    const effects = companion.effects.reduce((sum, e) =>
        sum + rows(e.name.length + e.roll.length + 2, STRIKE_CHARS) * STRIKE_LINE_MM + rows(e.detail.length, DETAIL_CHARS) * STRIKE_DETAIL_MM + 0.6, 0);
    return CARD_HEAD_MM + (companion.stats.length ? CARD_STATS_MM : 0) + lines + strikes + effects + CARD_CHROME_MM;
}

function cutAbility(ability: PrintCompanionAbility, maxLines: number): PrintCompanionAbility & { lines: number } {
    const text = ability.full ? ability.text : clampLines(ability.text, maxLines, ABILITY_CHARS).text;
    return { ...ability, text, lines: countTextLines(text, ABILITY_CHARS) };
}

const abilityMm = (ability: PrintCompanionAbility & { lines: number }) =>
    rows(ability.name.length + (ability.stat?.length ?? 0) + 6, LINE_CHARS) * ABILITY_HEAD_MM + ability.lines * ABILITY_TEXT_MM + 0.4;

/** Height of a whole card with `textLines` lines of text for each ability */
export function companionBlockMm(companion: PrintCompanion, textLines: number): number {
    return fixedMm(companion) + companion.abilities.reduce((sum, a) => sum + abilityMm(cutAbility(a, textLines)), 0);
}

function makeBlock(companion: PrintCompanion, textLines: number): PrintCompanionBlock {
    const abilities = companion.abilities.map(a => cutAbility(a, textLines));
    let height = fixedMm(companion) + abilities.reduce((sum, a) => sum + abilityMm(a), 0);
    let hiddenAbilities = 0;
    while (height > COMPANION_COL_MM && abilities.length > 0) {
        height -= abilityMm(abilities.pop()!) - (hiddenAbilities === 0 ? MORE_MM : 0);
        hiddenAbilities++;
    }
    return { companion, abilities, hiddenAbilities, heightMm: height };
}

interface CompanionColumns {
    columns: [PrintCompanionBlock[], PrintCompanionBlock[]];
    /** Cards that don't fit: the last line of the second column is their «+N altri» */
    hidden: number;
}

const sumMm = (blocks: PrintCompanionBlock[]) => blocks.reduce((sum, b) => sum + b.heightMm, 0);

function flow(blocks: PrintCompanionBlock[]): CompanionColumns {
    // Everything would fit in one column: two columns of about the same height read better than one with an empty page beside it
    if (blocks.length > 1 && sumMm(blocks) <= COMPANION_COL_MM) {
        let at = 1;
        let best = Infinity;
        for (let i = 1; i < blocks.length; i++) {
            const tallest = Math.max(sumMm(blocks.slice(0, i)), sumMm(blocks.slice(i)));
            if (tallest < best) { best = tallest; at = i; }
        }
        return { columns: [blocks.slice(0, at), blocks.slice(at)], hidden: 0 };
    }
    const columns: [PrintCompanionBlock[], PrintCompanionBlock[]] = [[], []];
    let next = 0;
    for (const column of columns) {
        let used = 0;
        while (next < blocks.length && used + blocks[next].heightMm <= COMPANION_COL_MM) {
            used += blocks[next].heightMm;
            column.push(blocks[next++]);
        }
    }
    let hidden = blocks.length - next;
    while (hidden > 0 && columns[1].length > 0 && sumMm(columns[1]) + MORE_MM > COMPANION_COL_MM) {
        columns[1].pop();
        hidden++;
    }
    return { columns, hidden };
}

export interface PrintCompanionsLayout extends CompanionColumns {
    /** Lines of text of each ability */
    textLines: number;
}

export function layoutCompanions(companions: PrintCompanion[]): PrintCompanionsLayout {
    for (let textLines = COMPANION_MAX_TEXT_LINES; textLines > 0; textLines--) {
        const laid = flow(companions.map(c => makeBlock(c, textLines)));
        const cut = laid.columns.flat().some(block => block.hiddenAbilities > 0);
        if (laid.hidden === 0 && !cut) return { ...laid, textLines };
    }
    return { ...flow(companions.map(c => makeBlock(c, 0))), textLines: 0 };
}

export interface PrintPage5 extends PrintCompanionsLayout {
    name: string;
}

/** The companions page of the character, or `null` without companions (the page is left out) */
export function buildPrintPage5(character: Character, language: PrintLanguage): PrintPage5 | null {
    const companions = getPrintCompanions(character, language);
    if (companions.length === 0) return null;
    return { name: character.name, ...layoutCompanions(companions) };
}
