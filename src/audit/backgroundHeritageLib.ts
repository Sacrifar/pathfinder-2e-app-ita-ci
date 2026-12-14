// Helpers of the background / heritage audit (backgroundHeritage.audit.test.ts). The sheet is driven the way the UI does it
// (applyBackgroundSelection, the heritage handler of CharacterSheetPage, the plan boxes of getFeaturePlanChoices and their own setters),
// and observed only through what a player can see: recalculated sheet, sheet numbers, situational panel, optional roll modifiers,
// plan boxes, Strikes, granted actions.
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { classes, heritages, backgrounds } from '../data';
import { getArmor, getBackgrounds, getFeatById, getShields, getWeapons } from '../data/pf2e-loader';
import { parseFeatChoices } from '../utils/featChoiceParsing';
import { getChoiceOptions } from '../utils/featChoiceOptions';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { applyBackgroundSelection } from '../utils/characterSelections';
import { getFeaturePlanChoices } from '../utils/featurePlanChoices';
import type { PlanChoice, PlanChoiceLabels } from '../utils/planChoiceTypes';
import { collectSituationalEffects, groupsForPanel, listOptionalRollModifiers } from '../utils/situationalEffects';
import { setSituationToggle } from '../utils/situationalToggles';
import { getEquippedStrikeItems, getStrikeLine } from '../utils/strikeData';
import { getWeaponOptionalModifiers } from '../utils/weaponOptionalModifiers';
import { calculateSkills, getAC, getInitiativeMod, getPerceptionMod } from '../utils/sheetStats';
import { calculateSavingThrow } from '../utils/pf2e-math';
import { calculateConditionPenalties, getEffectiveConditions } from '../utils/conditionModifiers';
import { getArmorPenalties } from '../utils/armorPenalties';
import { getCharacterActions } from '../utils/characterActions';
import { getActionTraits } from '../utils/actionAlterations';
import { getCharacterSize } from '../utils/recalcMovementSenses';
import { persistentRecoveryByType } from '../utils/persistentRecovery';
import { getCountedAncestrySlugs } from '../utils/originGrants';
import { getAllyOffers } from '../utils/allyOffers';
import { getBulkLimitAddends } from '../utils/equipmentRules';
import { getWeaponProficiencyRank } from '../utils/pf2e-math';
import { getLanguageChoices } from '../utils/recalcMovementSenses';
import { SHOWN_OF, VISIBLE_FIELDS } from './visibleSheet';

export type OriginKind = 'background' | 'heritage';
export type Language = 'it' | 'en';

export interface OriginSource {
    kind: OriginKind;
    id: string;
    name: string;
    slug: string;
    /** The LIVE rules array of the loader entry (the ablation removes a rule from it in place and puts it back) */
    rules: Array<Record<string, unknown>>;
    /** Ancestry the test sheet takes (heritages) */
    ancestryId: string;
    skillChoices: string[];
}

export const slugOf = (name: string) => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const dictionaries: Record<Language, Record<string, string>> = { en: en as Record<string, string>, it: italian as Record<string, string> };
export const translator = (language: Language) => (key: string) => dictionaries[language][key] || key;
export const planLabels = (language: Language): PlanChoiceLabels => ({
    t: translator(language),
    getName: entity => (language === 'it' && entity.nameIt ? entity.nameIt : entity.name),
    language,
});

const classId = (name: string) => classes.find(c => c.name === name)!.id;

/**
 * Variants of the test sheet for rules the default one cannot show: `mani-libere` (nothing held), `mago` (few weapon and armor
 * proficiencies, so a granted one is visible; the Fighter has them all)
 */
export type SheetVariant = 'base' | 'mani-libere' | 'mago';

/** A few weapons, an armor and a shield, so that rules on Strikes, items and defenses have something to act on */
function kit(): { equipment: EquippedItem[]; armorId?: string; shieldId?: string } {
    const weapons = ['Longsword', 'Shortbow'].map(n => getWeapons().find(w => w.name === n)!);
    const armor = getArmor().find(a => a.name === 'Chain Mail');
    const shield = getShields().find(s => s.name === 'Steel Shield');
    const entry = (item: { id: string; name: string; bulk: number | string }, i: number, extra: Partial<EquippedItem> = {}) =>
        ({ id: item.id, instanceId: `kit-${i}`, name: item.name, bulk: item.bulk, invested: false, worn: false, ...extra }) as EquippedItem;
    const equipment = [
        ...weapons.map((w, i) => entry(w, i, { wielded: { hands: w.hands === 2 ? 2 : 1 } })),
        ...(armor ? [entry(armor, 8, { worn: true })] : []),
        ...(shield ? [entry(shield, 9)] : []),
    ];
    return { equipment, armorId: armor?.id, shieldId: shield?.id };
}

/** The sheets without feats are built once per ancestry and level: the app never mutates a character, so they can be shared */
const baseSheets = new Map<string, Character>();

export function baseSheet(ancestryId: string, level: number, feats: CharacterFeat[] = [], variant: SheetVariant = 'base'): Character {
    const cacheKey = `${ancestryId}|${level}|${variant}`;
    const cached = feats.length === 0 ? baseSheets.get(cacheKey) : undefined;
    if (cached) return cached;
    const { equipment, armorId, shieldId } = variant === 'mani-libere' ? { equipment: [] as EquippedItem[], armorId: undefined, shieldId: undefined } : kit();
    const sheet = recalculateCharacter({
        ...createEmptyCharacter(), id: 'audit', classId: classId(variant === 'mago' ? 'Wizard' : 'Fighter'), ancestryId, level, feats,
        abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 },
        equipment, equippedArmor: armorId, equippedShield: shieldId, equippedShieldInstanceId: shieldId ? 'kit-9' : undefined,
    } as Character);
    if (feats.length === 0) baseSheets.set(cacheKey, sheet);
    return sheet;
}

/** What BackgroundBrowser / CharacterSheetPage.handleSelectHeritage do, with no lore and no choice made */
export function selectOrigin(character: Character, source: OriginSource, skill?: string): Character {
    if (source.kind === 'heritage') {
        return recalculateCharacter({
            ...character, heritageId: source.id,
            heritageChoice: undefined, heritageSkillChoice: undefined, heritageGrantPicks: undefined, heritageChoices: undefined,
        });
    }
    const selected = applyBackgroundSelection(character, source.id, undefined, skill);
    if (!selected) throw new Error(`background non applicato: ${source.name}`);
    return selected;
}

/** Plan boxes that exist only because of the source: the ones of the origin itself and those of what it grants */
export function sourceBoxes(character: Character, baseIds: ReadonlySet<string>, language: Language = 'it'): PlanChoice[] {
    return getFeaturePlanChoices(character, planLabels(language)).filter(p => !baseIds.has(p.id));
}

export function pickBox(character: Character, boxId: string, value: string, baseIds: ReadonlySet<string>): Character {
    const box = sourceBoxes(character, baseIds).find(b => b.id === boxId);
    return box ? box.select(character, value) : character;
}

/**
 * Takes the first option in DATA order of every empty box, also the ones that appear after a pick (`keepEmpty`: boxes left without a pick):
 * the menu on screen is sorted by the shown name, and its first entry would be another pick.
 */
export function pickFirsts(character: Character, baseIds: ReadonlySet<string>, keepEmpty: ReadonlySet<string> = new Set()): Character {
    let current = character;
    const tried = new Set<string>(keepEmpty);
    for (let round = 0; round < 8; round++) {
        const box = getFeaturePlanChoices(current, { ...planLabels('it'), dataOrder: true })
            .find(b => !baseIds.has(b.id) && !b.value && !b.optional && b.options.length > 0 && !tried.has(b.id));
        if (!box) break;
        tried.add(box.id);
        current = box.select(current, box.options[0].value);
    }
    return current;
}

export const panelAtoms = (character: Character): Array<{ atom: string; on: boolean }> =>
    groupsForPanel(collectSituationalEffects(character).groups).map(g => ({ atom: g.toggle, on: g.on }));

export function allToggles(character: Character): Character {
    const off = panelAtoms(character).filter(g => !g.on).map(g => g.atom);
    return off.length === 0 ? character : recalculateCharacter(off.reduce((c, atom) => setSituationToggle(c, atom, true), character));
}

/** Fields that only echo the player's picks (or change on every run): never an observable effect */
const ECHO_FIELDS = new Set([
    'heritageChoices', 'backgroundChoices', 'backgroundLoreChoice', 'backgroundSkillChoice', 'heritageChoice', 'heritageSkillChoice', 'heritageGrantPicks',
    'instanceId', 'equippedShieldInstanceId', 'equippedArmorInstanceId', 'updatedAt', 'createdAt', 'lastModified',
]);
/**
 * Row ids carry the position of the rule among all the active rules («classFeature:X:FlatModifier:3»): removing ANY rule renumbers the
 * ones after it, which would read as a change. The position is dropped from the comparison.
 */
// («…:AdjustModifier:<slug>:2» carries the slug before the position)
const RULE_POSITION = /(:[A-Z][A-Za-z]+(?::[a-z][a-z0-9-]*)?):\d+/g;
/**
 * The clock: the Wizard's spellbook stamps every entry with `dateAdded`, so two runs of the same sheet differ and every rule would look
 * observable in the Wizard states. Moments are dropped wherever they are (ISO strings, `inst-…` ids made from the time).
 */
const MOMENT = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g;
const TIMED_ID = /\binst-[0-9a-z]+-[0-9a-z]+-[0-9a-z]+/g;
export const stableJson = (value: unknown) => (JSON.stringify(value, (key, v) => (ECHO_FIELDS.has(key) ? undefined : typeof v === 'function' ? undefined : v)) ?? '')
    .replace(RULE_POSITION, '$1').replace(MOMENT, 'momento').replace(TIMED_ID, 'inst');

function numbers(character: Character): string {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const armor = getArmor().find(a => a.id === character.equippedArmor);
    const armorPenalty = getArmorPenalties(character.abilityScores.str, armor ?? null);
    return stableJson([
        calculateSkills(character, penalties, armorPenalty as never), getAC(character, penalties), getPerceptionMod(character, penalties),
        getInitiativeMod(character, penalties), (['fortitude', 'reflex', 'will'] as const).map(s => calculateSavingThrow(character, s)),
        getCharacterSize(character), persistentRecoveryByType(character), getBulkLimitAddends(character),
    ]);
}

function strikes(character: Character): string {
    return stableJson(getEquippedStrikeItems(character, getWeapons()).map(item => {
        const line = getStrikeLine(character, item, { language: 'en', t: translator('en') });
        return [
            line.displayName, line.damageText, line.attackWithMAP, line.traitBadges, line.reachFt, line.critSpecEnabled, line.critSpecEffect,
            line.isTwoHanded, line.weapon.damage, line.weapon.traits, line.weapon.range, line.weaponRunes,
            getWeaponOptionalModifiers(character, line.weapon, line.weaponRunes, line.weaponCustomization, 'audit', { hands: line.isTwoHanded ? 2 : 1 }),
        ];
    }));
}

/**
 * The photo of the sheet compares only what a player reads: VISIBLE_FIELDS and the projections of their subfields (SHOWN_OF) are
 * defined in visibleSheet.ts, with the reasons, and shared with the K16 per-occurrence audit.
 * Of each feat entry the row of the sheet shows the feat, its level, its slot and its picks (`grantedBy`, `choiceMap` are bookkeeping)
 */
export function visibleSheet(character: Character): string {
    const stored = character as unknown as Record<string, unknown>;
    return stableJson([
        VISIBLE_FIELDS.map(field => [field, SHOWN_OF[field] ? SHOWN_OF[field]!(character) : stored[field]]),
        (character.feats ?? []).map(f => [f.featId, f.level, f.slotType, f.choices]),
        // the weapon proficiency header of the Strikes panel (WeaponsPanel)
        ['simple', 'martial', 'advanced', 'unarmed'].map(category => getWeaponProficiencyRank(character, category)),
    ]);
}

/** Where two sheets differ, over the WHOLE stored character (same normalisation as the photo): `field.sub[]`, three levels deep */
export function diffPaths(before: Character, after: Character): string[] {
    const out = new Set<string>();
    const walk = (a: unknown, b: unknown, path: string, depth: number) => {
        if (JSON.stringify(a) === JSON.stringify(b)) return;
        const objects = !!a && !!b && typeof a === 'object' && typeof b === 'object';
        if (depth >= 3 || !objects || Array.isArray(a) !== Array.isArray(b)) { out.add(path); return; }
        if (Array.isArray(a) && Array.isArray(b)) {
            if (a.length !== b.length) out.add(`${path}[]`);
            else a.forEach((item, i) => walk(item, b[i], `${path}[]`, depth + 1));
            return;
        }
        const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
        for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) walk(left[key], right[key], path ? `${path}.${key}` : key, depth + 1);
    };
    walk(JSON.parse(stableJson(before)), JSON.parse(stableJson(after)), '', 0);
    return [...out].sort();
}

/** What the plan and the language picker show: the automatic languages and how many are left to choose */
function languageSlots(character: Character): unknown {
    const { fixedLanguages, totalSlots } = getLanguageChoices(character);
    return [fixedLanguages, totalSlots];
}

function metamorphosisOptions(character: Character): string[] {
    const owned = (character.feats ?? []).some(f => getFeatById(f.featId)?.id === 'grand-metamorphosis');
    return owned ? parseFeatChoices(getFeatById('grand-metamorphosis')!).flatMap(choice => getChoiceOptions(choice, character)) : [];
}

/** The observable surfaces, cheapest first: the comparison stops at the first one that differs */
export const SECTIONS: Array<{ name: string; read: (c: Character) => string }> = [
    // only what a player reads: the whole stored character would call «observable» any internal register that changes
    { name: 'scheda', read: visibleSheet },
    // what the character gets apart from the sheet numbers: the Actions list, the ancestries it counts as (feat browser), the offers
    // for allies, the languages to choose (the plan and the language picker count the slots from the rules: getLanguageChoices)
    // (Energy Emanation with its text too: the heritage's damage type pick shows only there, in the damage roll of the action;
    // Change Shape with its traits: the heritage adds one, Beastkin primal)
    { name: 'concessioni', read: c => stableJson([getCharacterActions(c, 'en').map(a => (a.name === 'Energy Emanation' ? `${a.name}: ${a.rawDescription}` : a.name === 'Change Shape' ? `${a.name}: ${getActionTraits(c, a).join(' ')}` : a.name)), getCountedAncestrySlugs(c), getAllyOffers(c), languageSlots(c)]) },
    { name: 'numeri', read: numbers },
    // + what Grand Metamorphosis offers in its own box (the evolutions of the surki heritage)
    { name: 'scelte', read: c => stableJson([getFeaturePlanChoices(c, planLabels('it')), metamorphosisOptions(c)]) },
    { name: 'tiri', read: c => stableJson(listOptionalRollModifiers(c, { forStrike: true })) },
    { name: 'pannello', read: c => stableJson(collectSituationalEffects(c)) },
    // by far the slowest one (about 200 ms)
    { name: 'colpi', read: strikes },
];

/** Rule keys the app reads live to build a Strike (the others reach one only through the stored character: observedWithStrikes) */
const STRIKE_KEYS = new Set([
    'Strike', 'AdjustStrike', 'ItemAlteration', 'DamageDice', 'DamageAlteration', 'MartialProficiency', 'CriticalSpecialization', 'FlatModifier',
    'RollOption', 'ActorTraits', 'AdjustModifier', 'RollTwice', 'AdjustDegreeOfSuccess', 'Note', 'MultipleAttackPenalty',
]);

/** Surfaces a rule of this key cannot reach: not read, for speed */
export function unreachable(ruleKey: string): ReadonlySet<string> {
    const out = new Set<string>();
    if (!STRIKE_KEYS.has(ruleKey)) out.add('colpi');
    if (!['ChoiceSet', 'GrantItem', 'ActiveEffectLike', 'RollOption'].includes(ruleKey)) out.add('scelte');
    return out;
}

export interface Scenario {
    label: string;
    /** Rebuilds the state from the start: the ablation replays it with the rule removed */
    run: () => Character;
}

export function withoutRule<T>(rules: unknown[], index: number, fn: () => T): T {
    const [removed] = rules.splice(index, 1);
    try { return fn(); } finally { rules.splice(index, 0, removed); }
}

/** Baseline sections of a scenario, computed once and only when asked */
export class Baseline {
    private character?: Character;
    private readonly values = new Map<string, string>();
    constructor(readonly scenario: Scenario) {}
    sheet(): Character { return (this.character ??= this.scenario.run()); }
    section(name: string): string {
        let value = this.values.get(name);
        if (value === undefined) {
            value = SECTIONS.find(s => s.name === name)!.read(this.sheet());
            this.values.set(name, value);
        }
        return value;
    }
}

/**
 * First surface that changes when the rule is removed, in any of the scenarios; undefined = the rule has no observable effect there.
 * `hidden` collects where the stored character changes in the states where no surface does: what the rule writes that nobody sees.
 */
export function observedAt(source: OriginSource, ruleIndex: number, baselines: Baseline[], skip: ReadonlySet<string> = new Set(), hidden?: Set<string>): string | undefined {
    for (const base of baselines) {
        let changed: Character | undefined;
        for (const section of SECTIONS) {
            if (skip.has(section.name)) continue;
            const expected = base.section(section.name);
            const actual = withoutRule(source.rules, ruleIndex, () => {
                changed ??= base.scenario.run();
                return section.read(changed);
            });
            if (actual !== expected) return `${base.scenario.label}/${section.name}`;
        }
        if (hidden && changed) for (const path of diffPaths(base.sheet(), changed)) hidden.add(path);
    }
    return undefined;
}

/**
 * `observedAt`, and before saying «no effect» of a rule that writes something in the stored character the Strikes are read too,
 * even for a key that is skipped there for speed: a register nobody reads (a weapon proficiency) shows only on a Strike.
 */
export function observedWithStrikes(source: OriginSource, ruleIndex: number, baselines: Baseline[], skip: ReadonlySet<string>, hidden: Set<string>): string | undefined {
    const seen = observedAt(source, ruleIndex, baselines, skip, hidden);
    if (seen || !skip.has('colpi') || hidden.size === 0) return seen;
    return observedAt(source, ruleIndex, baselines, new Set(SECTIONS.map(s => s.name).filter(name => name !== 'colpi')));
}

export function heritageSources(ancestryIdBySlug: (slug: string | null) => string): OriginSource[] {
    return heritages.map(h => ({
        kind: 'heritage' as const, id: h.id, name: h.name, slug: slugOf(h.name), rules: (h.rules ?? []) as OriginSource['rules'],
        ancestryId: ancestryIdBySlug(h.ancestrySlug), skillChoices: [],
    }));
}

export function backgroundSources(ancestryId: string): OriginSource[] {
    // the rules live on the loader entry (the translated list of the pickers does not carry them)
    const loaded = new Map(getBackgrounds().map(b => [b.id, b]));
    return backgrounds.map(b => ({
        kind: 'background' as const, id: b.id, name: b.name, slug: slugOf(b.name), rules: (loaded.get(b.id)?.rules ?? []) as OriginSource['rules'],
        ancestryId, skillChoices: b.skillChoices ?? [],
    }));
}
