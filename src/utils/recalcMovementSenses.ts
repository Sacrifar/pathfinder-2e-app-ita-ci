/**
 * Recalculation steps: speed, senses, languages (and the derived character size).
 * Moved out of characterRecalculator.ts (see the builder-mode notes there).
 */

import {
    applyCustomAbilityModifiers, applyCustomProficiencies, getCustomLanguages, getCustomSize, getCustomSpeedModifiers, getCustomSpeedGrants,
} from './customEffects';
import { applyExtraAbilityIncreases } from './customSlots';
import { rememberAutomaticLanguages } from './chosenLanguages';
import { withValidFeats } from './ignoredFeats';
import { getLigneousSpeedPenalty } from './barbarianFeatEffects';
import { getEquippedArmorEntry } from './equippedDefense';
import { hasConstantLevitation } from './psychicSimpleFeats';
import { hasBardSoulsight } from './bardFeatEffects';
import { hasSorcererSoulsight } from './sorcererEvolutions';
import { hasSenseKi } from './monkKiPool';
import { getClassSpeedBonus } from './classSpeedBonus';
import type { Character, ConditionalSpeed, CreatureSize, Proficiency, SenseDetail, Speed } from '../types';
import { recalculateAbilityScores, recalculateSkills } from './recalcAbilitiesSkills';
import { ancestries, backgrounds } from '../data';
import { getArmor, getHeritageById, getFeatById, getBackgrounds as getLoadedBackgrounds } from '../data/pf2e-loader';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { resolveHeritageLanguages, computeLanguages, type FoundryRule } from './ancestryBackgroundEffects';
import { getStanceSpeedPenalty } from './grantedUnarmedStrikes';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { getConditionSlug, withDerivedConditions } from './conditionModifiers';
import { applyEncumberedSpeedPenalty, isEncumberedByBulk } from './encumbrance';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getKineticistElementFromGateId, getSpecializationById } from '../data/classSpecializations';
import { classViewOf } from './classFeatureOf';
import { getRuleSelectors } from './recalcModifiers';
import { adjustModeOf, adjustModePriority, applyAdjustMode } from './adjustModifierRules';
import { getItemLanguageSlots } from './equipmentRules';
import { ruleEquipment } from './grantedItemsActive';
import { ITEM_CONSTANT_SENSES } from '../data/itemConstantSenses';
import {
    getActiveRules, getClassFeatureRules, buildSheetFacts, evaluateSheetPredicate, evaluateRuleNumber, resolveSelectionRef,
    normalizeSize, getSizeChoice, type ActiveRule,
} from './activeRules';

type MoveType = ConditionalSpeed['type'];
const MOVE_TYPES: MoveType[] = ['land', 'swim', 'climb', 'fly', 'burrow'];

/** A `BaseSpeed` formula that reads a Speed other than the land one (`@actor.system.movement.speeds.swim.value`) */
const READS_OTHER_SPEED = /speeds\.(?:swim|climb|fly|burrow)\./;

/** BaseSpeed selector ('swim', 'swim-speed', a resolved ChoiceSet value) -> movement type. */
function toMoveType(selector: unknown): MoveType | undefined {
    if (typeof selector !== 'string') return undefined;
    const t = selector.toLowerCase().replace(/-speed$/, '');
    return (MOVE_TYPES as string[]).includes(t) ? (t as MoveType) : undefined;
}

/** FlatModifier speed selectors -> the movement types they modify. */
function modifierTargets(selector: string): MoveType[] {
    if (selector === 'all-speeds') return MOVE_TYPES;
    if (selector === 'speed') return ['land'];
    if (!selector.endsWith('-speed')) return [];
    const t = toMoveType(selector);
    return t ? [t] : [];
}

interface SpeedModifier { type: string; value: number; slug?: string }

/**
 * Pathfinder stacking: typed bonuses keep the highest per type, typed penalties
 * the lowest per type; untyped modifiers all add up.
 */
export function stackModifiers(mods: SpeedModifier[]): number {
    let total = 0;
    const bonus: Record<string, number> = {};
    const penalty: Record<string, number> = {};
    for (const { type, value } of mods) {
        if (!type || type === 'untyped') { total += value; continue; }
        if (value >= 0) bonus[type] = Math.max(bonus[type] ?? 0, value);
        else penalty[type] = Math.min(penalty[type] ?? 0, value);
    }
    for (const v of Object.values(bonus)) total += v;
    for (const v of Object.values(penalty)) total += v;
    return total;
}

/** Devil's Wings data has a typo (`...land.value0`); read it as the land Speed. */
function normalizeSpeedFormula(value: unknown): unknown {
    return typeof value === 'string' ? value.replace(/(speeds\.land\.value)\d+\b/, '$1') : value;
}

/**
 * Recalculate speeds from scratch: ancestry Speed, `BaseSpeed` rules (land/swim/climb/fly/burrow)
 * and `FlatModifier` speed rules of the ancestry, heritage, background, active feats and worn/invested
 * items (see activeRules.ts), class-feature bonuses and the armor Speed penalty.
 * Rules that depend on a situation (rage, forms, toggles) go to `conditionalSpeeds`.
 */
export function recalculateSpeed(character: Character): Character {
    const updated = { ...character };
    const ancestry = ancestries.find(a => a.id === character.ancestryId);

    if (!ancestry) return updated;

    const facts = buildSheetFacts(character);
    const rules = getActiveRules(character, ['BaseSpeed', 'FlatModifier']);
    // Class features (Furious Footfalls, Blessed Swiftness...) are not in the feat list: add their speed rules
    const classRules = getClassFeatureRules(character, ['FlatModifier', 'AdjustModifier']);
    const conditional: ConditionalSpeed[] = [];

    const baseRules: Array<{ type: MoveType; ar: ActiveRule; outcome: 'pass' | 'conditional' }> = [];
    for (const ar of rules) {
        if (ar.rule.key !== 'BaseSpeed') continue;
        const type = toMoveType(resolveSelectionRef(ar.rule.selector, ar.selections));
        if (!type) continue;
        const outcome = evaluateSheetPredicate(ar.rule.predicate, facts);
        if (outcome === 'fail') continue;
        baseRules.push({ type, ar, outcome });
    }

    // Speed modifiers (FlatModifier land-speed / swim-speed / all-speeds ...), by movement type.
    // Situational ones (Scamper, Desert Rat hands free, Drums of War) are left out.
    const mods: Record<MoveType, SpeedModifier[]> = { land: [], swim: [], climb: [], fly: [], burrow: [] };
    for (const ar of [...rules, ...classRules]) {
        if (ar.rule.key !== 'FlatModifier') continue;
        const targets = getRuleSelectors(ar.rule.selector).flatMap(modifierTargets);
        if (targets.length === 0) continue;
        if (evaluateSheetPredicate(ar.rule.predicate, facts) !== 'pass') continue;
        const value = evaluateRuleNumber(ar.rule.value, character, ar.selections);
        if (value === undefined || value === 0) continue;
        const type = typeof ar.rule.type === 'string' ? ar.rule.type : 'untyped';
        const slug = typeof ar.rule.slug === 'string' ? ar.rule.slug : undefined;
        // One object for every Speed it hits: a Speed derived from the land one can tell the modifiers it already carries
        const mod: SpeedModifier = { type, value, slug };
        for (const t of new Set(targets)) mods[t].push(mod);
    }
    // AdjustModifier on a speed modifier by slug: Furious Footfalls +5 -> +10 while raging (class features), Animal Swiftness +10 -> (feats and items, lotto E3;
    // any mode: upgrade, add, multiply, override...). Applied by mode priority (adjustModifierRules.applyAdjustMode), once per modifier
    const speedAdjusters = [...classRules, ...getActiveRules(character, ['AdjustModifier']).filter(a => a.source.kind !== 'effect' && !a.fromAura)];
    for (const ar of [...speedAdjusters].sort((a, b) => adjustModePriority(a.rule.mode) - adjustModePriority(b.rule.mode))) {
        const mode = adjustModeOf(ar.rule.mode);
        if (ar.rule.key !== 'AdjustModifier' || !mode || ar.rule.suppress === true || typeof ar.rule.slug !== 'string') continue;
        const targets = getRuleSelectors(ar.rule.selector ?? ar.rule.selectors).flatMap(modifierTargets);
        if (targets.length === 0) continue;
        if (evaluateSheetPredicate(ar.rule.predicate, facts) !== 'pass') continue;
        const value = evaluateRuleNumber(ar.rule.value, character, ar.selections);
        if (value === undefined) continue;
        // One modifier object serves every Speed it hits (all-speeds): each is adjusted once, whatever the number of Speeds
        const touched = new Set<SpeedModifier>();
        for (const t of new Set(targets)) for (const mod of mods[t]) if (mod.slug === ar.rule.slug) touched.add(mod);
        for (const mod of touched) mod.value = applyAdjustMode(mode, mod.value, value);
    }

    // Land: the highest of the ancestry Speed and BaseSpeed land rules (Awakened Animal 20, Fodder Skeleton 30). A rule with `force`
    // (the shapes of a werecreature, Animal Fleetness: highest of them) REPLACES it, even when lower; 0 = no land Speed in that shape
    let landBase = ancestry.speed || 25;
    let forced: number | undefined;
    // A land Speed that reads ANOTHER Speed (the chairs: «20 feet or your swim Speed, whichever is lower») waits until those are computed
    const readsOtherSpeed: typeof baseRules = [];
    for (const entry of baseRules) {
        const { type, ar, outcome } = entry;
        if (type !== 'land') continue;
        if (typeof ar.rule.value === 'string' && READS_OTHER_SPEED.test(ar.rule.value)) { readsOtherSpeed.push(entry); continue; }
        const v = evaluateRuleNumber(ar.rule.value, character, ar.selections);
        if (v === undefined) continue;
        if (outcome === 'conditional') conditional.push({ type, value: v, source: ar.source.name });
        else if (ar.rule.force === true) forced = Math.max(forced ?? 0, v);
        else landBase = Math.max(landBase, v);
    }

    // Class-feature speed bonus (Monk Incredible Movement while unarmored): a status bonus
    const equippedArmor = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    const armored = !!equippedArmor && String(equippedArmor.category).toLowerCase() !== 'unarmored';
    const classBonus = getClassSpeedBonus(character, armored);
    if (classBonus) mods.land.push({ type: 'status', value: classBonus });
    // Ligneous Instinct, wooden rage: -10 feet to the land Speed
    const woodenRage = getLigneousSpeedPenalty(character);
    if (woodenRage) mods.land.push({ type: 'untyped', value: -woodenRage });
    // Speed buffs added by hand (Longstrider-like bonus): always-on land modifiers, typed like the others.
    // Conditional buffs are per-roll modifiers (situationalEffects.ts), not part of the Speed.
    for (const buff of character.buffs ?? []) {
        // Auto-generated buffs (feat:/classFeature:/equipment:/effect:) mirror rules already counted above, and are stale from the previous recalculation.
        if (/^(feat|classFeature|equipment|effect):/.test(buff.source ?? '')) continue;
        // Custom Pack buffs are stale from the previous pass too: their Speed bonuses are read from the effects below
        if (buff.source?.startsWith('customPack:')) continue;
        if (buff.selector === 'speed' && !buff.condition && buff.bonus) mods.land.push({ type: buff.type, value: buff.bonus });
        // Oracle curse (Creeping Ashes, Inclement Headwinds): the penalty hits all Speeds, not only the land one
        if (buff.selector === 'speed' && !buff.condition && buff.bonus && buff.source?.startsWith('oracleCurse:')) {
            // same object as the land entry pushed above (see the FlatModifier loop)
            const landMod = mods.land[mods.land.length - 1];
            for (const t of MOVE_TYPES) if (t !== 'land') mods[t].push(landMod);
        }
    }

    for (const m of getCustomSpeedModifiers(character)) mods.land.push(m); // Custom Pack: Speed bonuses, from the current effects

    // Unburdened Iron: «any time you're taking a penalty to your Speed for some other reason (such as from the Encumbered condition or from a spell), deduct 5 feet from the
    // penalty… If your Speed is taking multiple penalties, pick only one penalty to reduce»: the largest one, never the armor's (that one the feat ignores whole).
    // Candidates: Encumbered (-10), the stance's, and the negative Speed modifiers (effects, spells, curses). A tie goes to Encumbered, then the stance.
    const unburdened = characterHasEffectiveFeatId(character, 'unburdened-iron');
    const encumberedNow = withDerivedConditions(character, character.conditions || []).some(c => getConditionSlug(c.id) === 'encumbered') || isEncumberedByBulk(character);
    const stanceRaw = getStanceSpeedPenalty(character);
    let reduced: 'encumbered' | 'stance' | SpeedModifier | undefined;
    if (unburdened) {
        let best = 0;
        if (encumberedNow) { best = 10; reduced = 'encumbered'; }
        if (stanceRaw > best) { best = stanceRaw; reduced = 'stance'; }
        for (const mod of new Set(Object.values(mods).flat())) {
            if (mod.value < 0 && -mod.value > best && mod.slug !== 'armor-speed-penalty') { best = -mod.value; reduced = mod; }
        }
        if (typeof reduced === 'object') reduced.value = Math.min(0, reduced.value + 5);
    }
    // bonuses add to a Speed, they do not give one: «you lose your land Speed» stays 0
    const landOf = (base: number) => forced === 0 ? 0 : Math.max(0, (forced ?? base) + stackModifiers(mods.land));
    let land = landOf(landBase);

    // Other movement types: BaseSpeed values may be formulas on the land Speed ("fly Speed equal to your Speed", max(30, land)).
    // Our own model, close to RAW ("your Speed" = the current Speed): v = the formula evaluated on the FINAL land Speed.
    // The formula is "land-driven" when its value changes with the land Speed (formula(final) !== formula(0)): then
    // v already carries every land modifier, so only the modifiers the land Speed does not have are added
    // (stack(own ∪ land) - stack(land), the shared all-speeds ones count once); otherwise (fixed fly 30, or max(20, land)
    // while the land Speed is below 20) the Speed is value + its own modifiers (all-speeds ones included).
    // Sources are compared after their bonus.
    const landMods = new Set(mods.land);
    const landStack = stackModifiers(mods.land);
    const ownBonus = (type: MoveType) => stackModifiers(mods[type]);
    // land-driven: what the land Speed does not already have = stack(land + this Speed's own as one stack) - stack(land)
    const drivenBonus = (type: MoveType) => stackModifiers([...mods.land, ...mods[type].filter(m => !landMods.has(m))]) - landStack;
    const bonusOf = (type: MoveType, driven: boolean) => driven ? drivenBonus(type) : ownBonus(type);
    // The other Speeds for a given land Speed: nothing is written outside, so a second pass replaces the first
    const otherSpeedsFor = (landSpeed: number) => {
        const candidates: Partial<Record<MoveType, Array<{ v: number; driven: boolean }>>> = {};
        const pending: ConditionalSpeed[] = [];
        const offer = (type: MoveType, v: number, driven: boolean) => { (candidates[type] ??= []).push({ v, driven }); };
        for (const { type, ar, outcome } of baseRules) {
            if (type === 'land') continue;
            const formula = normalizeSpeedFormula(ar.rule.value);
            const v = evaluateRuleNumber(formula, character, ar.selections, { speeds: { land: landSpeed } });
            if (v === undefined || v <= 0) continue;
            const atZero = evaluateRuleNumber(formula, character, ar.selections, { speeds: { land: 0 } });
            const driven = atZero === undefined ? typeof formula === 'string' && formula.includes('speeds.land') : v !== atZero;
            if (outcome === 'conditional') {
                // not on the sheet yet: shown with the same calculation as the active branch (value + bonus)
                pending.push({ type, value: v + bonusOf(type, driven), source: ar.source.name });
                continue;
            }
            offer(type, v, driven);
        }
        // Custom Pack: movement Speeds granted by effects ('land' = the land Speed); conditional ones go to conditionalSpeeds
        const customSpeed = getCustomSpeedGrants(character, landSpeed);
        const customFixed = getCustomSpeedGrants(character, 0).grants; // land = 0: only the fixed values count
        const customInf = getCustomSpeedGrants(character, Infinity).grants; // Infinity: only an entry with value 'land' stays infinite
        for (const t of Object.keys(customSpeed.grants) as MoveType[]) {
            const fixed = (customFixed as Partial<Record<MoveType, number>>)[t] ?? 0;
            if (fixed > 0) offer(t, fixed, false);
            if ((customInf as Partial<Record<MoveType, number>>)[t] === Infinity) offer(t, landSpeed, true);
        }
        for (const c of customSpeed.conditional) pending.push({ type: c.type, value: c.value, source: c.source });
        // Psychic Constant Levitation (level 16): a constant Fly spell, fly Speed equal to the Speed or 20 ft, whichever is greater
        if (hasConstantLevitation(character) && (character.level || 1) >= 16) {
            offer('fly', 20, false);
            offer('fly', landSpeed, true);
        }
        return { candidates, pending };
    };
    let others = otherSpeedsFor(land);
    if (readsOtherSpeed.length > 0) {
        // «your swim Speed» as another Speed's BASE: its own modifiers count, the ones the land Speed has too do not (they are added to the
        // chair's value below, once); armor, stance and Encumbered penalties come after, on every Speed
        const read: Record<string, number> = { land };
        for (const type of MOVE_TYPES) {
            const list = others.candidates[type];
            if (type !== 'land' && list?.length) read[type] = Math.max(...list.map(c => c.v + stackModifiers(mods[type].filter(m => !landMods.has(m)))));
        }
        let raised = landBase;
        for (const { type, ar, outcome } of readsOtherSpeed) {
            // without the Speed it reads there is nothing to give
            const names = [...String(ar.rule.value).matchAll(/speeds\.(swim|climb|fly|burrow)\./g)].map(m => m[1]);
            if (names.some(name => !read[name])) continue;
            const v = evaluateRuleNumber(ar.rule.value, character, ar.selections, { speeds: read });
            if (v === undefined) continue;
            if (outcome === 'conditional') conditional.push({ type, value: v, source: ar.source.name });
            // an increase: a shape that REPLACES the Speed (`forced`) is not raised by it
            else raised = Math.max(raised, v);
        }
        const next = landOf(raised);
        if (next !== land) {
            land = next;
            others = otherSpeedsFor(land);
        }
    }
    const speed: Speed = { land };
    conditional.push(...others.pending);
    for (const type of MOVE_TYPES) {
        const list = others.candidates[type];
        if (type === 'land' || !list?.length) continue;
        speed[type] = Math.max(5, ...list.map(c => c.v + bonusOf(type, c.driven)));
    }

    // Armor Speed penalty: applies to every movement type, never below 5 ft (Player Core)
    if (character.equippedArmor) {
        const armorItem = getEquippedArmorEntry(character);
        const custom = armorItem?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined;
        // Hindering applies after every reduction, once even when another Speed is based on land.
        const { speedPenalty, hinderingPenalty = 0 } = getEffectiveArmorPenalties(character, equippedArmor, custom);
        const penalty = speedPenalty + hinderingPenalty;
        if (penalty) {
            const slowed = (v: number) => Math.max(Math.min(v, 5), v + penalty);
            for (const type of MOVE_TYPES) {
                const v = speed[type];
                if (v !== undefined) speed[type] = slowed(v);
            }
            for (const entry of conditional) entry.value = slowed(entry.value);
        }
    }

    // Stance that slows the character (Mountain Stance: every Speed -5 ft), never below 5 ft
    const stancePenalty = Math.max(0, stanceRaw - (reduced === 'stance' ? 5 : 0));
    if (stancePenalty) {
        for (const type of MOVE_TYPES) {
            const v = speed[type];
            if (v !== undefined) speed[type] = Math.max(Math.min(v, 5), v - stancePenalty);
        }
    }

    // Encumbered (manual condition or carried Bulk): -10 ft to all Speeds, never below 5 ft
    const manualEncumbered = withDerivedConditions(character, character.conditions || []).some(c => getConditionSlug(c.id) === 'encumbered');
    const byBulk = isEncumberedByBulk(character);
    updated.encumberedByBulk = byBulk || undefined;
    if (manualEncumbered || byBulk) {
        for (const type of MOVE_TYPES) {
            const v = speed[type];
            if (v !== undefined) speed[type] = applyEncumberedSpeedPenalty(v, reduced === 'encumbered' ? 5 : 0);
        }
    }

    updated.speed = speed;
    updated.conditionalSpeeds = conditional.length > 0 ? conditional : undefined;
    return updated;
}

const VISION_ORDER = ['low-light-vision', 'darkvision', 'greater-darkvision'];
const ACUITIES = new Set(['precise', 'imprecise', 'vague']);

function senseDetail(type: string, acuity: unknown, range: unknown, source: string, conditional: boolean, character: Character): SenseDetail {
    const d: SenseDetail = { type, source };
    // Vision senses have no acuity/range (some Foundry entries carry junk values)
    if (!VISION_ORDER.includes(type)) {
        if (typeof acuity === 'string' && ACUITIES.has(acuity)) d.acuity = acuity as SenseDetail['acuity'];
        const r = range === null || range === undefined ? undefined : evaluateRuleNumber(range, character);
        if (r !== undefined && r > 0) d.range = r;
    }
    if (conditional) d.conditional = true;
    return d;
}

/**
 * Recalculate senses from scratch: ancestry vision, `Sense` rules of the ancestry, heritage,
 * background, active feats and worn/invested items, and feat `subfeatures.senses`
 * (Orc Sight, Deep Vision, ... which have no rule element). Better vision supersedes
 * the lesser one; situational senses (rage, forms, toggles) are kept in `senseDetails`
 * with `conditional: true` and left out of `senses`.
 */
export function recalculateSenses(character: Character): Character {
    const updated = { ...character };
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const facts = buildSheetFacts(character);
    const details = new Map<string, SenseDetail>();

    const add = (d: SenseDetail) => {
        const existing = details.get(d.type);
        if (!existing) { details.set(d.type, d); return; }
        // A permanent sense beats a conditional one; otherwise keep the longer range (undefined = unlimited)
        if (existing.conditional && !d.conditional) { details.set(d.type, d); return; }
        if (!existing.conditional && d.conditional) return;
        if (existing.range !== undefined && (d.range === undefined || d.range > existing.range)) details.set(d.type, d);
    };

    const vision = (ancestry?.vision || 'normal').toLowerCase().replace(/[\s_]/g, '-');
    if (ancestry && (vision === 'low-light-vision' || vision === 'lowlightvision')) add({ type: 'low-light-vision', source: ancestry.name });
    else if (ancestry && vision === 'darkvision') add({ type: 'darkvision', source: ancestry.name });

    for (const ar of getActiveRules(character, ['Sense'])) {
        const type = resolveSelectionRef(ar.rule.selector, ar.selections);
        if (typeof type !== 'string' || !type || type.includes('{')) continue;
        const outcome = evaluateSheetPredicate(ar.rule.predicate, facts);
        if (outcome === 'fail') continue;
        add(senseDetail(type, ar.rule.acuity, ar.rule.range ?? ar.rule.value, ar.source.name, outcome === 'conditional', character));
    }

    // Feat subfeatures.senses. A darkvision entry with `special` needs low-light vision first:
    // from the ancestry (special.ancestry), from any source (special.llv), or the feat taken twice (special.second).
    type SenseData = { acuity?: unknown; range?: unknown; special?: { ancestry?: boolean; llv?: boolean; second?: boolean } };
    const deferred: Array<{ featId: string; name: string }> = [];
    const fallbackLowLight: Array<{ name: string }> = [];
    const special = new Map<string, NonNullable<SenseData['special']>>();
    const activeFeats = getActiveFeats(character).filter(cf => cf.level <= character.level);
    for (const cf of activeFeats) {
        const feat = getFeatById(cf.featId);
        const senses = (feat?.subfeatures as { senses?: Record<string, SenseData> } | undefined)?.senses;
        if (!feat || !senses) continue;
        // Superior Sight lists low-light vision AND darkvision (if you already have low-light): the low-light
        // vision it gives is only added when nothing else gives it, otherwise the feat gives darkvision
        const upgrades = !!senses['darkvision']?.special && !!senses['low-light-vision'];
        for (const [type, data] of Object.entries(senses)) {
            if (upgrades && type === 'low-light-vision') { fallbackLowLight.push({ name: feat.name }); continue; }
            if (type === 'darkvision' && data?.special && Object.values(data.special).includes(true)) {
                deferred.push({ featId: feat.id, name: feat.name });
                special.set(feat.id, data.special);
                continue;
            }
            add(senseDetail(type, data?.acuity, data?.range, feat.name, false, character));
        }
    }
    for (const { featId, name } of deferred) {
        const s = special.get(featId)!;
        const takenTwice = activeFeats.filter(cf => getFeatById(cf.featId)?.id === featId).length > 1;
        const lowLight = details.get('low-light-vision');
        const hasLowLight = !!lowLight && !lowLight.conditional;
        if ((s.ancestry && facts.ancestryLowLight) || (s.llv && (facts.ancestryLowLight || hasLowLight)) || (s.second && takenTwice)) {
            add({ type: 'darkvision', source: name });
        }
    }

    // The feat's own low-light vision, when it did not upgrade to darkvision
    for (const { name } of fallbackLowLight) {
        if (!details.has('darkvision') || details.get('darkvision')!.source !== name) add({ type: 'low-light-vision', source: name });
    }
    // Soulsight (Bard): spiritsense impreciso 60 ft (il feat non ha regole Foundry)
    if (hasBardSoulsight(character)) add({ type: 'spiritsense', acuity: 'imprecise', range: 60, source: 'Soulsight' });
    // Soulsight (Stregone): stesso senso, 60 ft imprecisi
    if (hasSorcererSoulsight(character)) add({ type: 'spiritsense', acuity: 'imprecise', range: 60, source: 'Soulsight' });

    // Sense Ki (Monk): imprecise lifesense 30 ft (the feat has no Foundry rules)
    if (activeFeats.length > 0 && hasSenseKi({ ...character, feats: activeFeats })) add({ type: 'lifesense', acuity: 'imprecise', range: 30, source: 'Sense Ki' });

    // Constant senses of items with no Foundry Sense rule (fix-investiti-2): invested (Robe of Eyes: See the Unseen), or worn (Oculus of Abaddon)
    for (const item of ruleEquipment(character.equipment)) {
        const constant = !item.custom ? ITEM_CONSTANT_SENSES[item.id] : undefined;
        if (!constant || !(constant.needs === 'worn' ? item.worn : item.invested)) continue;
        for (const s of constant.senses) add({ type: s.type, source: constant.name });
    }

    // Better vision supersedes the lesser one
    const permanent = (t: string) => details.has(t) && !details.get(t)!.conditional;
    for (let i = VISION_ORDER.length - 1; i > 0; i--) {
        if (!permanent(VISION_ORDER[i])) continue;
        for (const lower of VISION_ORDER.slice(0, i)) if (permanent(lower)) details.delete(lower);
    }

    const list = Array.from(details.values());
    updated.senses = list.filter(d => !d.conditional).map(d => d.type);
    updated.senseDetails = list.length > 0 ? list : undefined;
    return updated;
}

/**
 * Character size: the ancestry size (or the player's pick for ancestries with a size
 * ChoiceSet: Automaton, Fleshwarp, Awakened Animal), then `CreatureSize` rules of the
 * heritage (Towering Bugbear, Toy Poppet, ...) and active feats (Enlarged Chassis,
 * Jotun's Heart). Situational ones (Dire Form, Ceremony of Growth) are ignored.
 * A numeric value («you grow one size larger», Applereed Mutagen) is that many steps on top; `ignoreSizeSteps` leaves them out, for the
 * reach (the larger size «does not have any additional effects beyond the potential change in space»).
 */
export function getCharacterSize(character: Character, { ignoreSizeSteps = false }: { ignoreSizeSteps?: boolean } = {}): CreatureSize {
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    let size: CreatureSize = normalizeSize(ancestry?.size) ?? 'medium';
    let steps = 0;
    const facts = buildSheetFacts(character);
    for (const ar of getActiveRules(character, ['CreatureSize'])) {
        if (evaluateSheetPredicate(ar.rule.predicate, facts) !== 'pass') continue;
        const raw = resolveSelectionRef(ar.rule.value, ar.selections);
        if (typeof raw === 'number') { steps += raw; continue; }
        const v = normalizeSize(raw);
        if (v) size = v;
    }
    size = getCustomSize(character) ?? size; // Custom Pack: Size Change effect
    if (ignoreSizeSteps || !steps) return size;
    return SIZE_STEPS[Math.max(0, Math.min(SIZE_STEPS.length - 1, SIZE_STEPS.indexOf(size) + steps))];
}

const SIZE_STEPS: readonly CreatureSize[] = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];

/** Sizes the player can pick for the ancestry (empty when the ancestry has no size choice). */
export function getAncestrySizeOptions(ancestryId: string | undefined): CreatureSize[] {
    const ancestry = ancestryId ? ancestries.find(a => a.id === ancestryId) : undefined;
    return getSizeChoice(ancestry?.rules)?.options.map(o => o.size) ?? [];
}

/**
 * Recalculate languages based on ancestry and background
 */
export function recalculateLanguages(character: Character): Character {
    const result = getLanguageChoices(character);
    const chosenLanguages = rememberAutomaticLanguages(character.chosenLanguages, result.fixedLanguages);
    return {
        ...character, languages: result.languages, unassignedLanguageSlots: result.unassignedSlots,
        ...(chosenLanguages !== character.chosenLanguages ? { chosenLanguages } : {}),
    };
}

/** The Intelligence the picks saved on the sheet give at its level: same steps as `recalculateCharacter` */
const savedIntScore = (character: Character) =>
    applyCustomAbilityModifiers(applyExtraAbilityIncreases(recalculateAbilityScores(character))).abilityScores.int;

const rankOfSociety = (character: Character) => character.skills?.find(s => s.name.toLowerCase() === 'society')?.proficiency;

/**
 * Language slots as they stand at `level`, below or above the current one: only what the picks saved on the sheet give by then
 * (Intelligence boosts, Multilingual, Society's rank, Custom Pack), nothing that comes later.
 */
export function getLanguageChoices(character: Character, level: number = character.level) {
    const sheet = withValidFeats(character);
    if (level === character.level) return languageChoicesFor(sheet);
    const there = withValidFeats({ ...character, level });
    const int = character.abilityScores.int + savedIntScore(there) - savedIntScore(sheet);
    const projected = { ...there, abilityScores: { ...character.abilityScores, int } };
    if (!getEffectiveFeats(projected).some(isMultilingual)) return languageChoicesFor(projected); // Society counts only for it
    const skillIncreases = Object.fromEntries(Object.entries(character.skillIncreases ?? {}).filter(([lvl]) => Number(lvl) <= level));
    return languageChoicesFor(projected, rankOfSociety(applyCustomProficiencies(recalculateSkills({ ...projected, skillIncreases }))));
}

const isMultilingual = (feat: { featId: string }) => feat.featId === 'multilingual' || feat.featId === 'P9HCz0uR6xPHuw72';

/**
 * The slots as the plan shows them and the window changes them for a card of `cardLevel`: what the sheet has now, or, for a level still
 * to reach, what it will have there. The number of slots open at a past level comes from `getLanguageChoices(character, level)`.
 */
export function getPlannedLanguageChoices(character: Character, cardLevel: number = character.level) {
    return getLanguageChoices(character, Math.max(cardLevel, character.level));
}

/** Shared by recalculation and the plan/modal so automatic languages never consume choices. */
function languageChoicesFor(character: Character, societyRankOverride?: Proficiency) {
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const background = backgrounds.find((b) => b.id === character.backgroundId);
    const heritageRules = (character.heritageId ? getHeritageById(character.heritageId)?.rules : undefined) as FoundryRule[] | undefined;

    const isActive = (f: { level: number }) => f.level <= character.level;
    const multilingualCount = getActiveFeats(character).filter(f => isActive(f) && isMultilingual(f)).length;
    const societyRank = societyRankOverride ?? rankOfSociety(character);

    // Languages given by the Custom Pack or outright by feats (subfeatures.languages.granted)
    const featGranted: string[] = getCustomLanguages(character);
    for (const cf of getActiveFeats(character)) {
        if (!isActive(cf)) continue;
        const feat = getFeatById(cf.featId);
        const granted = (feat?.subfeatures as { languages?: { granted?: string[] } } | undefined)?.languages?.granted;
        if (Array.isArray(granted)) featGranted.push(...granted);
    }

    // Feat/worn-item rules `system.build.languages.granted` (Voice of Elements: one language per kinetic gate; Avenging Runelord; Robe of Stone)
    const gateElements = new Set<string>();
    // The gates of the Kineticist class, first or (Dual Class) second
    for (const id of ([] as string[]).concat(classViewOf(character, 'Kineticist')?.classSpecializationId ?? [])) {
        const el = getKineticistElementFromGateId(getSpecializationById(id)?.name ?? '');
        if (el) gateElements.add(el);
    }
    const langFacts = buildSheetFacts(character);
    for (const { rule, source } of getActiveRules(character, ['ActiveEffectLike'])) {
        if ((source.kind !== 'feat' && source.kind !== 'item') || rule.path !== 'system.build.languages.granted') continue;
        const slug = (rule.value as { slug?: unknown } | null | undefined)?.slug;
        if (!slug) continue;
        const atoms = Array.isArray(rule.predicate) ? rule.predicate : rule.predicate === undefined ? [] : [rule.predicate];
        const gate = atoms.find((a): a is string => typeof a === 'string' && a.startsWith('kinetic-gate:'));
        if (gate && !gateElements.has(gate.slice('kinetic-gate:'.length))) continue;
        const rest = atoms.filter(a => a !== gate);
        if (rest.length && evaluateSheetPredicate(rest, langFacts) !== 'pass') continue;
        featGranted.push(String(slug));
    }

    const heritageLang = resolveHeritageLanguages(heritageRules, character.level, multilingualCount);
    // Background language rules (Osprey Spellcaster: Thassilonian; Isgeri Reclaimer: one more language)
    const backgroundRules = (character.backgroundId ? getLoadedBackgrounds().find(b => b.id === character.backgroundId)?.rules : undefined) as FoundryRule[] | undefined;
    const backgroundLang = resolveHeritageLanguages(backgroundRules, character.level, multilingualCount);
    return computeLanguages({
        ancestryLanguages: ancestry?.languages || [],
        heritageGranted: heritageLang.granted,
        featGranted,
        backgroundLanguages: [...((background as { bonusLanguages?: string[] } | undefined)?.bonusLanguages || []), ...backgroundLang.granted],
        chosenLanguages: character.chosenLanguages,
        ancestryExtraSlots: typeof ancestry?.bonusLanguages === 'number' ? ancestry.bonusLanguages : 0,
        heritageExtraSlots: heritageLang.extraSlots + backgroundLang.extraSlots + getItemLanguageSlots(character),
        intMod: Math.floor((character.abilityScores.int - 10) / 2),
        multilingualCount,
        societyRank,
    });
}
