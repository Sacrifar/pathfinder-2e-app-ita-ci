/**
 * Weapon familiarity and weapon-specific proficiency: ancestry familiarity feats (Elven/Dwarven/Goblin...
 * Weapon Familiarity), Unconventional Weaponry, and every other `MartialProficiency` rule (Archer, Mauler,
 * Gunslinger Dedication, Monastic Weaponry, Advanced Weapon Training, Sword Scion, Student of Archery...).
 *
 * Foundry encodes these as `MartialProficiency` rules with a `definition` predicate and `sameAs`
 * (the weapon is treated as simple/martial for proficiency). We evaluate that definition against
 * a weapon and return the best proficiency rank that applies.
 */

import type { Character, CharacterFeat, Proficiency } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById } from '../data/pf2e-loader';
import { ARISTOCRATIC_ARMS_SLUG, designatedAristocraticTypesFor, houseListFromRules, weaponTypeOf } from './aristocraticArmsPicks';
import { TENGU_FEAT_SLUG, TENGU_SWORD_FLAG } from './designatedItems';
import { getDeityById } from '../data/deities';
import { getClassNameById } from '../data/classMetadata';
import { calculateProficiencyBonusWithVariant, proficiencyLevel } from './proficiencyBonus';
import { isVindicator } from './rangerHuntersEdge';
import { isAvengerFavoredWeapon } from './rogueAvenger';
import { getSyncretismFavoredWeaponIds } from './clericSyncretism';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules, type SheetFacts } from './activeRules';

const ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

export interface WeaponLike {
    name: string;
    category: string;
    traits: string[];
    group?: string;
    /** Hands needed (item:usage:hands:N) */
    hands?: number;
    /** Range increment: a weapon with a range is ranged, otherwise melee */
    range?: number | null;
    /** Custom weapon option (utils/weaponCustomOptions.ts): proficiency index 0-4 used instead of the computed one */
    proficiencyIndexOverride?: number;
    /** Foundry base item (`item:base:<slug>`): a specific weapon shares the base of its standard weapon */
    baseItem?: string;
    /** The inventory entry the Strike is made with: the weapons a feat DESIGNATED (Aristocratic Arms' familiarity) are matched by it */
    instanceId?: string;
}

function slug(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// (`{actor|flags.system.<flag>}`: a ChoiceSet with `actorFlag: true`, Gird Champion's favored weapon: the feat's own pick under the same flag)
const SELECTION_TEMPLATE = /\{(?:item\|flags\.(?:pf2e|system)\.rulesSelections|actor\|flags\.system)\.([\w.-]+)\}/g;

/** Substitute `{item|flags…rulesSelections.<flag>}` (and `{actor|flags.system.<flag>}`) in the strings of a predicate; unmade picks stay unresolved (never match). */
function fillSelections(pred: unknown, selections: Record<string, unknown>): unknown {
    if (typeof pred === 'string') {
        return pred.replace(SELECTION_TEMPLATE, (m, flag: string) => {
            const v = selections[flag];
            return typeof v === 'string' ? slug(v) : m;
        });
    }
    if (Array.isArray(pred)) return pred.map(p => fillSelections(p, selections));
    if (pred && typeof pred === 'object') {
        return Object.fromEntries(Object.entries(pred as Record<string, unknown>).map(([k, v]) => [k, fillSelections(v, selections)]));
    }
    return pred;
}

/** Evaluate a (subset of) Foundry item predicate against a weapon. */
export function matchesWeaponPredicate(pred: unknown, weapon: WeaponLike): boolean {
    if (typeof pred === 'string') {
        const ranged = weapon.range !== null && weapon.range !== undefined && weapon.range > 0;
        const m = pred.match(/^item:(trait|category|base|slug|group|usage):(.+)$/);
        if (m) {
            const value = m[2].toLowerCase();
            switch (m[1]) {
                case 'trait': return weapon.traits.some(t => t.toLowerCase() === value);
                case 'category': return weapon.category.toLowerCase() === value;
                case 'group': return (weapon.group || '').toLowerCase() === value;
                case 'usage': {
                    const hands = value.match(/^hands:(\d)$/);
                    return !!hands && weapon.hands === Number(hands[1]);
                }
                // `item:base:` is the weapon's base type (a specific weapon, a magic version, keeps its base: longsword); the name's slug stays a match too
                case 'base': return slug(weapon.name) === value || (!!weapon.baseItem && weapon.baseItem.toLowerCase() === value);
                case 'slug': return slug(weapon.name) === value;
            }
            return false;
        }
        if (pred === 'item:melee') return !ranged;
        if (pred === 'item:ranged') return ranged;
        // Bare base weapon: "item:aldori-dueling-sword"
        const bare = pred.match(/^item:([a-z0-9-]+)$/);
        if (bare && !['magical', 'consumable', 'tag'].includes(bare[1])) return slug(weapon.name) === bare[1];
        return false;
    }
    if (Array.isArray(pred)) return pred.every(p => matchesWeaponPredicate(p, weapon));
    if (pred && typeof pred === 'object') {
        const o = pred as { or?: unknown[]; and?: unknown[]; not?: unknown; nor?: unknown[] };
        if (o.or) return o.or.some(p => matchesWeaponPredicate(p, weapon));
        if (o.and) return o.and.every(p => matchesWeaponPredicate(p, weapon));
        if (o.nor) return !o.nor.some(p => matchesWeaponPredicate(p, weapon));
        if (o.not !== undefined) return !matchesWeaponPredicate(o.not, weapon);
    }
    return false;
}

function categoryRank(character: Character, category: string): number {
    const entry = character.weaponProficiencies?.find(p => p.category === category);
    return entry ? ORDER.indexOf(entry.proficiency) : 0;
}

const UNCONVENTIONAL_WEAPONRY_IDS = ['unconventional-weaponry', '49mBVNF4SK6iYdJm'];
const BASE_CATEGORIES = ['simple', 'martial', 'advanced', 'unarmed'];

/** Monk Expert/Master Strikes follow the unarmed rank (the sheet has no class-feature atoms). */
function monkStrikesRank(character: Character, predicate: unknown): boolean {
    const json = JSON.stringify(predicate);
    const unarmed = categoryRank(character, 'unarmed');
    if (json.includes('feature:master-strikes')) return unarmed >= 3;
    if (json.includes('feature:expert-strikes')) return unarmed >= 2;
    return false;
}

/** The weapon types an Aristocratic Arms entry selects (aristocraticArmsPicks.ts); the house comes from the sheet's roll options. Not imported from aristocraticArms.ts: that would
 *  put the feature into this module's import cycle with activeRules.ts */
function selectedArmsTypesOf(character: Character, entry: Pick<CharacterFeat, 'choiceMap' | 'choices' | 'designatedWeapons'>): string[] {
    const facts = buildSheetFacts(character);
    return designatedAristocraticTypesFor(character, houseListFromRules(atom => evaluateSheetPredicate(atom, facts) === 'pass'), entry);
}

function rulePasses(character: Character, facts: SheetFacts, predicate: unknown): boolean {
    if (predicate === undefined) return true;
    const out = evaluateSheetPredicate(predicate, facts);
    if (out === 'pass') return true;
    return out === 'conditional' && monkStrikesRank(character, predicate);
}

function numericRankIndex(v: unknown): number | undefined {
    return typeof v === 'number' && !isNaN(v) ? Math.max(0, Math.min(4, Math.floor(v))) : undefined;
}

/**
 * Ranks that MartialProficiency rules (feats, backgrounds, heritages, items) give this weapon.
 * Forms: `sameAs: <category>` (+ `maxRank`), numeric `value`, `value: "@actor.system.proficiencies.attacks.<slug>.rank"`,
 * and rules without either (Monastic Archer Stance: trained, raised by the ActiveEffectLike ranks of that slug).
 */
function martialProficiencyRank(character: Character, weapon: WeaponLike): number {
    const all = getActiveRules(character, ['MartialProficiency', 'ActiveEffectLike']);
    // Aristocratic Arms: Foundry gives the familiarity to the whole list of the house, the feat only to the weapons the player SELECTED: those are read
    // from the designated weapons (getWeaponProficiencyIndexForWeapon), so the house's own MartialProficiency rules are left out here
    const martial = all.filter(r => r.rule.key === 'MartialProficiency' && r.rule.definition && r.source.slug !== ARISTOCRATIC_ARMS_SLUG);
    if (martial.length === 0) return 0;
    const facts = buildSheetFacts(character);

    type Entry = (typeof martial)[number];

    // Rank of a slug (another MartialProficiency, or a plain category) for a weapon, depth-limited.
    // `asBase` matches the definition as the martial/simple weapon it extends (Advanced Shooter -> martial firearms).
    const slugRank = (target: string, w: WeaponLike, depth: number): number => {
        if (BASE_CATEGORIES.includes(target)) return categoryRank(character, target);
        let r = w.group ? categoryRank(character, `group:${w.group.toLowerCase()}`) : 0;
        if (depth > 2) return r;
        for (const m of martial) {
            if (m.rule.slug === target) r = Math.max(r, ruleRank(m, w, depth + 1, true));
        }
        return r;
    };

    const ruleRank = (m: Entry, w: WeaponLike, depth: number, asBase = false): number => {
        const { rule, selections } = m;
        if (!rulePasses(character, facts, rule.predicate)) return 0;
        const definition = fillSelections(rule.definition, selections);
        const matches = asBase
            ? ['martial', 'simple'].some(category => matchesWeaponPredicate(definition, { ...w, category }))
            : matchesWeaponPredicate(definition, w);
        if (!matches) return 0;
        let r = 0;
        if (typeof rule.sameAs === 'string') r = slugRank(rule.sameAs, w, depth);
        else if (typeof rule.value === 'string') {
            const ref = rule.value.match(/^@actor\.system\.proficiencies\.attacks\.([\w-]+)\.rank$/);
            if (ref) r = slugRank(ref[1], w, depth);
        } else if (numericRankIndex(rule.value) !== undefined) {
            r = numericRankIndex(rule.value)!;
        } else {
            // Trained, raised by the ActiveEffectLike ranks of this slug
            r = 1;
            for (const a of all) {
                if (a.rule.key !== 'ActiveEffectLike' || a.rule.path !== `system.proficiencies.attacks.${rule.slug}.rank`) continue;
                if (!rulePasses(character, facts, a.rule.predicate)) continue;
                r = Math.max(r, numericRankIndex(a.rule.value) ?? 0);
            }
        }
        if (typeof rule.maxRank === 'string') r = Math.min(r, Math.max(0, ORDER.indexOf(rule.maxRank as Proficiency)));
        return r;
    };

    let best = 0;
    for (const m of martial) best = Math.max(best, ruleRank(m, weapon, 0));
    return best;
}

/**
 * Proficiency rank index (0-4) for a specific weapon, including ancestry familiarity.
 * `categoryRankIndex` is the plain category rank (simple/martial/advanced/unarmed).
 */
export function getWeaponProficiencyIndexForWeapon(character: Character, weapon: WeaponLike): number {
    if (typeof weapon.proficiencyIndexOverride === 'number') return Math.max(0, Math.min(4, Math.round(weapon.proficiencyIndexOverride)));
    let best = categoryRank(character, weapon.category);
    // Weapon-group ranks from the class (firearms, bombs, Fighter Weapon Mastery/Legend): `group:<slug>[:advanced]`
    if (weapon.group) {
        best = Math.max(best, categoryRank(character, `group:${weapon.group.toLowerCase()}${weapon.category === 'advanced' ? ':advanced' : ''}`));
    }
    // A single weapon (Weapon Proficiency feat: an advanced weapon of your choice)
    best = Math.max(best, categoryRank(character, `weapon:${slug(weapon.name)}`));
    if (weapon.group === 'bomb' && weapon.traits?.includes('alchemical')) {
        best = Math.max(best, categoryRank(character, 'weapon:alchemical-bomb'));
    }

    for (const cf of getEffectiveFeats(character)) {
        if (cf.level > character.level) continue;

        // Aristocratic Arms: «For the purpose of proficiency, treat any of these selections that are martial weapons as simple weapons and any that are advanced weapons
        // as martial weapons»: every weapon of a TYPE the feat entry selects (aristocraticArms.ts) uses the lower category's rank. A feat above the level or an
        // inactive archetype slot is skipped by this loop; the picks stay saved
        if (getFeatById(cf.featId)?.id === ARISTOCRATIC_ARMS_SLUG && selectedArmsTypesOf(character, cf).includes(weaponTypeOf(weapon))) {
            const lower = weapon.category === 'advanced' ? 'martial' : weapon.category === 'martial' ? 'simple' : undefined;
            if (lower) best = Math.max(best, categoryRank(character, lower));
        }

        // Tengu Weapon Familiarity: «During your daily preparations, you can practice with a weapon from the sword group that's in your possession. You gain familiarity
        // with that weapon as well»: the sword of the day is a daily pick of the feat entry (instanceId, featDailyPicks.ts); martial counts as simple, advanced as martial
        if (weapon.instanceId && getFeatById(cf.featId)?.id === TENGU_FEAT_SLUG && cf.choiceMap?.[TENGU_SWORD_FLAG] === weapon.instanceId) {
            const lower = weapon.category === 'advanced' ? 'martial' : weapon.category === 'martial' ? 'simple' : undefined;
            if (lower) best = Math.max(best, categoryRank(character, lower));
        }

        // Unconventional Weaponry: the chosen uncommon weapon is treated as simple (martial if advanced)
        if (UNCONVENTIONAL_WEAPONRY_IDS.includes(cf.featId)) {
            const chosen = cf.choices?.[0];
            if (chosen && slug(chosen) === slug(weapon.name)) {
                const treatAs = weapon.category === 'advanced' ? 'martial' : 'simple';
                best = Math.max(best, categoryRank(character, treatAs));
            }
        }
    }
    return Math.max(best, martialProficiencyRank(character, weapon), clericFavoredWeaponRank(character, weapon), vindicatorFavoredWeaponRank(character, weapon), avengerFavoredWeaponRank(character, weapon), championDeificWeaponRank(character, weapon));
}

/**
 * Cleric: trained in the deity's favored weapon; expert with it at 11 (Cloistered Fourth Doctrine) or 7
 * (Warpriest Third Doctrine), master at 19 for the Warpriest (Final Doctrine). 0 when not a Cleric / no match.
 */
export function clericFavoredWeaponRank(character: Character, weapon: WeaponLike): number {
    if (!character.classId || !character.deityId || getClassNameById(character.classId) !== 'Cleric') return 0;
    const favored = [...(getDeityById(character.deityId)?.favoredWeapons ?? []).map(r => r.id), ...getSyncretismFavoredWeaponIds(character)];
    const w = slug(weapon.name);
    if (!favored.some(id => id === w || (id === 'fist' && weapon.category === 'unarmed'))) return 0;
    const level = character.level || 1;
    const spec = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
    if (spec === 'doctrine_battle_creed') return level >= 13 ? 3 : level >= 5 ? 2 : 1;
    if (spec === 'doctrine_warpriest') return level >= 19 ? 3 : level >= 7 ? 2 : 1;
    return level >= 11 ? 2 : 1;
}

/** Ranger Vindicator: trained in the deity's favored weapon; an advanced one uses the martial proficiency. */
export function vindicatorFavoredWeaponRank(character: Character, weapon: WeaponLike): number {
    if (!character.classId || !character.deityId || getClassNameById(character.classId) !== 'Ranger' || !isVindicator(character)) return 0;
    const favored = getDeityById(character.deityId)?.favoredWeapons ?? [];
    const w = slug(weapon.name);
    if (!favored.some(ref => ref.id === w || (ref.id === 'fist' && weapon.category === 'unarmed'))) return 0;
    return weapon.category === 'advanced' ? Math.max(1, categoryRank(character, 'martial')) : 1;
}

/** Rogue Avenger: trained in the deity's favored weapon, and it follows the simple-weapon rank (expert/master...). */
export function avengerFavoredWeaponRank(character: Character, weapon: WeaponLike): number {
    if (!isAvengerFavoredWeapon(character, weapon)) return 0;
    return Math.max(1, categoryRank(character, 'simple'));
}

/** Champion: the deity's favored weapon (Deific Weapon, level 1). Fist counts for any unarmed attack. */
export function isChampionFavoredWeapon(character: Character, weapon: WeaponLike): boolean {
    if (!character.classId || !character.deityId || getClassNameById(character.classId) !== 'Champion') return false;
    const favored = getDeityById(character.deityId)?.favoredWeapons ?? [];
    const w = slug(weapon.name);
    return favored.some(ref => ref.id === w || (ref.id === 'fist' && weapon.category === 'unarmed'));
}

/** Champion Deific Weapon: an advanced favored weapon is treated as martial for proficiency (0 otherwise: the class progression covers the rest). */
export function championDeificWeaponRank(character: Character, weapon: WeaponLike): number {
    if (weapon.category !== 'advanced' || !isChampionFavoredWeapon(character, weapon)) return 0;
    return Math.max(1, categoryRank(character, 'martial'));
}

const RANK_VALUES = [0, 2, 4, 6, 8]; // matches ProficiencyRank enum in pf2e-math

/** Same numeric scale as ProficiencyRank (0/2/4/6/8) for a specific weapon, including familiarity. */
export function getWeaponProficiencyRankForWeapon(character: Character, weapon: WeaponLike): number {
    return RANK_VALUES[Math.min(4, getWeaponProficiencyIndexForWeapon(character, weapon))];
}

/**
 * The proficiency bonus of a weapon attack from its rank (0/2/4/6/8), for a weapon or a whole category. Without training it is 0, or the level when a rule says so
 * (Martial Experience: «When wielding a weapon you aren't proficient with, treat your level as your proficiency bonus»). The data's rule has no condition on the
 * training, so that limit is here; an unarmed attack is not a weapon. A rule that still asks something of the roll (Warrior's Training Ring) stays a tick of the panel.
 */
export function getWeaponProficiencyBonus(character: Character, category: string, rank: number): number {
    const level = character.level || 1;
    const withoutLevel = character.variantRules?.proficiencyWithoutLevel;
    if (rank > 0) return calculateProficiencyBonusWithVariant(level, rank, withoutLevel);
    if (category === 'unarmed') return 0;
    const facts = buildSheetFacts(character);
    const levelCounts = getActiveRules(character, ['FlatModifier']).some(({ rule }) => rule.type === 'proficiency' && rule.value === '@actor.level'
        && [rule.selector].flat().includes('strike-attack-roll') && evaluateSheetPredicate(rule.predicate, facts) === 'pass');
    return levelCounts ? proficiencyLevel(level, withoutLevel) : 0;
}
