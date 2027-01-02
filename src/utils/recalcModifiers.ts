/**
 * Recalculation steps: FlatModifier rules from feats and equipment, item daily uses.
 * Moved out of characterRecalculator.ts (see the builder-mode notes there).
 */

import { battleActive, battleModifiers } from './animistEffects';
import { Character, Buff, BonusType, BonusSelector } from '../types';
import { shouldResetDailyUses } from '../data';
import { hasArmorBreakActive } from './armorBreak';
import { armorReflex } from './armorReflex';
import { getGear, getFeatById, getWeapons } from '../data/pf2e-loader';
import { type ActiveRule, factsForRule, buildSheetFacts, evaluateSheetPredicate, foundrySlug, getActiveRules, ENLARGE_FEATS, TOGGLE_WITH_PICK_OPTIONS, getAppliedClassFeatureRules, isItemActive, resolveSelectionRef, evaluateRuleNumber, isUntrainedSkillBonus } from './activeRules';
import { gearRulesWhereItIs } from './ruleValues';
import { getSpellheartRules } from './spellheartPassives';
import { ruleEquipment } from './grantedItemsActive';
import { adjustedBonus, listFeatAdjustments } from './featAdjustModifiers';
import { swashbucklerParry } from './swashbucklerParry';
import { livingFortification } from './gunslingerDeeds';
import { isRuneWardActive, RUNE_WARD_SELECTORS, RUNE_WARD_VALUE } from './runeWard';
import { getItemSelections } from './itemRuleChoices';
import { customItemRuleTraits, customItemRules } from './customItems';
import { FEATS_WITH_OWN_STRIKE_TICK } from './ownStrikeTickFeats';
import { automaticInitiativeStatistic, initiativeSelector } from './initiativeStatistic';
import { proficiencyLevel } from './proficiencyBonus';
import { viewForClass } from './classFeatureOf';
import { getWitchPatronOf } from './witchSpells';
import { getWitchDedicationPatronSkill } from './featSkillGrantWalk';

/** A rule's `selector` can be a string or an array of strings (one modifier per entry). */
export function getRuleSelectors(selector: unknown): string[] {
    const list = Array.isArray(selector) ? selector : [selector];
    return list.filter((s): s is string => typeof s === 'string' && s.length > 0);
}

const FEAT_SELECTORS: Record<string, string> = {
    initiative: 'initiative',
    ac: 'ac',
    fortitude: 'fortitude',
    reflex: 'reflex',
    will: 'will',
    perception: 'perception',
    attack: 'attack',
    // Toggled ranged Strike bonuses (Stab and Blast, Sniper's Aim); item-predicated ones (Triggerbrand Salvo) stay optional
    'ranged-attack-roll': 'ranged-attack',
    'ranged-strike-attack-roll': 'ranged-attack',
    damage: 'damage',
    'land-speed': 'speed',
    // Every skill check (Heroism...). Proficiency replacements are filtered in calculateSkills.
    'skill-check': 'skill-*',
};

/** Foundry FlatModifier selector -> our BonusSelector (feat and item rules), or null when unsupported. */
export function mapFlatModifierSelector(raw: string): string | null {
    if (FEAT_SELECTORS[raw]) return FEAT_SELECTORS[raw];
    if (EQUIPMENT_SELECTORS[raw]) return EQUIPMENT_SELECTORS[raw];
    return mapEquipmentSelector(raw);
}

/** Key ability of each skill (Lore skills are Intelligence-based and use their own `lore-skill-check` selector) */
const SKILL_KEY_ABILITY: Record<string, string> = {
    acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha', intimidation: 'cha',
    medicine: 'wis', nature: 'wis', occultism: 'int', performance: 'cha', religion: 'wis', society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
};

/**
 * `cha-based` / `str-based`... (Infectious Enthusiasm's "Charisma-based skill checks"): every skill whose key ability is that
 * one, as our `skill-<slug>` selectors (Lore skills for `int-based`). Null when the selector is not an ability-based one.
 */
export function expandAbilityBasedSelector(raw: string): string[] | null {
    const m = raw.match(/^(str|dex|con|int|wis|cha)-(?:based|skill-check)$/);
    if (!m) return null;
    const skills = Object.entries(SKILL_KEY_ABILITY).filter(([, ability]) => ability === m[1]).map(([skill]) => `skill-${skill}`);
    return m[1] === 'int' ? [...skills, 'lore-skill-check'] : skills;
}

/**
 * Foundry `critical: true` = the rule counts only on a critical hit, `critical: false` = only when the hit is not critical.
 * Such rules are never part of the always-on damage: they are optional roll modifiers filtered by the roll's outcome.
 */
export function hasCriticalCondition(rule: { [k: string]: unknown }): boolean {
    if (typeof rule.critical !== 'boolean') return false;
    if (rule.key === 'DamageDice') return true;
    // The flag only matters for damage: on a skill or save it is ignored (Crown of the Kobold King)
    const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
    return rule.key === 'FlatModifier' && selectors.some(sel => mapFlatModifierSelector(sel) === 'damage');
}

/**
 * A flat bonus to PERSISTENT or SPLASH damage (Burn It!: «a +1 status bonus to any persistent fire damage you deal») is not a bonus to the direct damage: never
 * part of the always-on damage (QA giro F, row 13: a constant +1 on every spell of a Burn It! character, «6d6+1» on Fireball).
 */
export function isPersistentOrSplashFlatDamage(rule: { [k: string]: unknown }): boolean {
    if (rule.key !== 'FlatModifier' || (rule.damageCategory !== 'persistent' && rule.damageCategory !== 'splash')) return false;
    const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
    return selectors.some(sel => mapFlatModifierSelector(sel) === 'damage');
}

/** Foundry selectors of the defensive DCs (not shown on the player's sheet since 2026-11-22: the GM sees the DCs) */
export const DEFENSE_DC_SELECTORS = ['fortitude-dc', 'reflex-dc', 'will-dc', 'perception-dc', 'athletics-dc', 'deception-dc'];

/** Map a feat FlatModifier selector to our BonusSelector, or null when unsupported. */
function mapFeatSelector(sel: string): string | null {
    if (FEAT_SELECTORS[sel]) return FEAT_SELECTORS[sel];
    // Handle skill selectors like "skill-acrobatics", "skill-arcana", etc.
    if (sel.startsWith('skill-')) return sel;
    // Spell attack rolls, saves and Lore checks (Animist: Cardinal Guardians, Relinquish Control); their predicates keep them toggle-gated
    if (['spell-attack', 'spell-attack-roll', 'saving-throw', 'all-saves', 'lore-skill-check', ...DEFENSE_DC_SELECTORS].includes(sel)) return EQUIPMENT_SELECTORS[sel];
    // Plain skill names (`deception`, `athletics-check`): only predicate-passing rules reach here (toggle on), e.g. Entreat with Forebears
    const skill = mapEquipmentSelector(sel);
    if (skill?.startsWith('skill-')) return skill;
    return null;
}

const EQUIPMENT_SELECTORS: Record<string, string> = {
    initiative: 'initiative',
    ac: 'ac',
    fortitude: 'fortitude',
    reflex: 'reflex',
    will: 'will',
    perception: 'perception',
    attack: 'attack',
    'attack-roll': 'attack',
    damage: 'damage',
    'land-speed': 'speed',
    'impulse-attack': 'impulse-attack',
    'impulse-attack-roll': 'impulse-attack',
    'saving-throw': 'all-saves',
    'all-saves': 'all-saves',
    // Every Strike attack roll (own selector: spell attacks and impulses must not get it) / only ranged Strikes (Devil's Bargain, Large Bore Modifications)
    'strike-attack-roll': 'strike-attack',
    'ranged-strike-attack-roll': 'ranged-attack',
    'ranged-attack-roll': 'ranged-attack',
    // Melee Strikes only (Double Slice): read by the weapon card as an optional modifier
    'melee-strike-attack-roll': 'melee-attack',
    'perception-check': 'perception',
    // Spell attack rolls / spell DC (Deck of Destiny); read by SpellsPanel
    'spell-attack': 'spell-attack',
    'spell-attack-roll': 'spell-attack',
    'spell-dc': 'spell-dc',
    // Defensive DCs (10 + the statistic) against an enemy's action: own selectors, never the save or skill roll
    'fortitude-dc': 'fortitude-dc',
    'reflex-dc': 'reflex-dc',
    'will-dc': 'will-dc',
    'perception-dc': 'perception-dc',
    'athletics-dc': 'athletics-dc',
    'deception-dc': 'deception-dc',
    // Lore skills only (Brooch of Inspiration); 'skill-check' (every skill) is handled by startsWith('skill-')
    'lore-skill-check': 'lore-skill-check',
    // Lotto F3: every Lore skill (`lore`, `lore-check`: Traditional Ways, The Empty Throne, Maul-spade); read as a tick on the Lore roll
    lore: 'lore-skill-check',
    'lore-check': 'lore-skill-check',
    // Any check against a typed DC (Cooperative Nature `check`, Ocean Wariness `all`): the same `check` the AdjustDegreeOfSuccess ticks use (selectorMatches)
    check: 'check',
    all: 'check',
    // Melee Strikes only / every Strike damage roll (Release Me!, Wild-Haired Fury, Dragon Roar)
    'melee-attack-roll': 'melee-attack',
    'melee-damage': 'melee-damage',
    'attack-damage': 'damage',
    // Dexterity-based attack rolls only (Quicksilver Mutagen): pf2e-math and strikeData ask `dex-attack` for a Strike that uses Dexterity
    'dex-attack': 'dex-attack',
    'str-attack': 'str-attack',
    'int-attack': 'int-attack',
    'wis-attack': 'wis-attack',
    'cha-attack': 'cha-attack',
    'con-attack': 'con-attack',
    'dex-damage': 'dex-damage',
    'str-damage': 'str-damage',
    // Unarmed Strikes only (the weapon card asks `unarmed-attack` for an unarmed weapon: weaponOptionalModifiers.ts)
    'unarmed-attack': 'unarmed-attack',
    'unarmed-attack-roll': 'unarmed-attack',
    'unarmed-strike-attack': 'unarmed-attack',
    'basic-unarmed-attack-roll': 'unarmed-attack',
    // Typo of the Foundry data (Slate-Stalker Bugbear)
    fotitude: 'fortitude',
};

/** `Warfare Lore` -> `warfare-lore`: the form used in `skill-<slug>` bonus selectors. */
export function skillSlug(name: string): string {
    return name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * Foundry equipment FlatModifier selector -> our BonusSelector, or null when unsupported:
 * skills (`stealth`, `skill-arcana`, `athletics-check`), every skill (`skill-check`), Lore skills
 * (`lore-skill-check`, `warfare-lore`, `lore-sailing`) and the roll selectors of EQUIPMENT_SELECTORS.
 */
export function mapEquipmentSelector(raw: string): string | null {
    if (EQUIPMENT_SELECTORS[raw]) return EQUIPMENT_SELECTORS[raw];
    if (raw.startsWith('skill-')) return raw;
    if (EQUIPMENT_SKILL_SELECTORS.has(raw)) return `skill-${raw}`;
    let m: RegExpMatchArray | null;
    if ((m = raw.match(/^([a-z]+)-check$/)) && EQUIPMENT_SKILL_SELECTORS.has(m[1])) return `skill-${m[1]}`;
    // A specific Lore skill: `sailing-lore` or `lore-sailing`
    if ((m = raw.match(/^([a-z][a-z-]*)-lore$/)) && m[1] !== 'skill') return `skill-${m[1]}-lore`;
    // Bare Lore slugs used by a few items (Pactmaster's Grace: `mercantile`, Games: `games`)
    if (BARE_LORE_SELECTORS.has(raw)) return `skill-${raw}-lore`;
    if ((m = raw.match(/^lore-([a-z][a-z-]*)$/)) && !['skill-check', 'check'].includes(m[1])) return `skill-${m[1]}-lore`;
    return null;
}

/** A FlatModifier rule of a feat as getActiveRules hands it over */
type FeatFlatRule = { key?: string; selector?: unknown; value?: number | string; predicate?: unknown; type?: string; slug?: string; [k: string]: unknown };

/**
 * Process FlatModifier rules from feats and convert them to buffs
 * This handles feats like Incredible Initiative that grant bonuses to specific selectors
 */
/** The buff type of a FlatModifier rule; an untyped one (stacks with everything) is `penalty` among the buffs */
const ruleBonusType = (type: unknown): BonusType => (type === 'status' || type === 'item' || type === 'circumstance' ? type : 'penalty');

export function processFeatFlatModifiers(character: Character, activeFlatRules: ActiveRule[] = getActiveRules(character, ['FlatModifier'])): Character {
    const updated = { ...character };

    // Initialize buffs array if not present
    if (!updated.buffs) {
        updated.buffs = [];
    }

    // Remove existing feat-derived buffs (they'll be re-added)
    // We identify feat buffs by having a source that looks like a feat name
    const existingFeatBuffIds = new Set<string>();
    for (const buff of updated.buffs) {
        if (buff.source && buff.source.startsWith('feat:')) {
            existingFeatBuffIds.add(buff.id);
        }
    }
    updated.buffs = updated.buffs.filter(b => !existingFeatBuffIds.has(b.id));
    if (battleActive(character)) {
        for (const { selector, bonus } of battleModifiers(character)) {
            updated.buffs.push({ id: 'feat:embodiment-of-battle:' + selector, name: 'Embodiment of Battle',
                source: 'feat:Embodiment of Battle', selector, type: 'status', bonus });
        }
    }
    if (hasArmorBreakActive(character)) {
        const category = armorReflex(character).armor?.category;
        if (category) updated.buffs.push({
            id: 'feat:armor-break:ac', name: 'Armor Break', source: 'feat:Armor Break',
            selector: 'ac', type: 'status', bonus: category === 'heavy' ? -3 : category === 'medium' ? -2 : -1,
        });
    }

    const facts = buildSheetFacts(character);
    /** Slug (Foundry: the rule's own, else the feat's) and ids of the feat that gave each buff: the AdjustModifier below finds its target by them */
    const buffOrigin = new Map<string, { slug: string; featIds: string[] }>();

    // Process FlatModifier rules from all feats: the same reader as the other sources (getActiveRules, D2), so the value gets the feat's `selections`
    // and the predicate its `entryChoiceOptions`. Only feats at or below the current level (getActiveRules skips the others); the aura ones are read below.
    for (const active of activeFlatRules) {
        if (active.source.kind !== 'feat' || active.fromAura) continue;
        const charFeat = { featId: active.source.id };
        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat) continue;
        // Deadly Aim / Loose Cannon: the bonus is the tick of ONE Strike (strikeOutcomeTicks.ts), never an always-on buff of the toggle
        if (FEATS_WITH_OWN_STRIKE_TICK.has(feat.id)) continue;
        const featFacts = factsForRule(facts, active);
        const selections = active.selections;

        // One bad rule must not break the whole sheet
        try {
            for (const rule of [active.rule as FeatFlatRule]) {
                if (rule.key === 'FlatModifier' && rule.selector && rule.value) {
                    // Predicated rules apply only when the predicate passes: situational toggles that are on
                    // (rage, a stance…) count; target/roll dependent ones are optional roll modifiers instead
                    if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, featFacts) !== 'pass') {
                        continue;
                    }
                    // Critical-only / non-critical-only damage: an optional roll modifier, never an always-on buff
                    if (hasCriticalCondition(rule) || isPersistentOrSplashFlatDamage(rule)) continue;

                    // Map the type to our BonusType: a rule with no type (or `untyped`) is UNTYPED as in Foundry ('penalty' is the stacking kind, D3)
                    let type: BonusType = 'penalty';
                    if (rule.type === 'status') type = 'status';
                    else if (rule.type === 'item') type = 'item';
                    else if (rule.type === 'penalty') type = 'penalty';
                    // Skill proficiency is resolved separately from typed bonuses, including on initiative and optional rolls.
                    else if (rule.type === 'proficiency' && rule.selector !== 'skill-check') type = 'circumstance';
                    else if (rule.type === 'circumstance') type = 'circumstance';

                    // Calculate bonus value - handle formulas for feats like Untrained Improvisation
                    let bonusValue = rule.value as number;
                    if (feat.id === 'mighty-bulwark' && rule.slug === 'bulwark') bonusValue = armorReflex(character).bulwarkValue;
                    const evaluated = typeof rule.value === 'string' ? evaluateRuleNumber(rule.value, character, selections) : undefined;
                    if (evaluated !== undefined) {
                        // Level formulas such as Scales of Steel's ternary(gte(@actor.level,5),2,1)
                        bonusValue = evaluated;
                    } else if (typeof rule.value === 'string' && rule.value.includes('@actor.level')) {
                        // Fallback for Untrained Improvisation formula:
                        // @actor.level + clamp(-2, floor((@actor.level - 7) / 2), 0)
                        // This gives: level - 2 (lv 3-4), level - 1 (lv 5-6), level (lv 7+)
                        const level = character.level || 1;
                        const clampValue = Math.max(-2, Math.min(0, Math.floor((level - 7) / 2)));
                        bonusValue = level + clampValue;
                    } else if (typeof rule.value === 'string') {
                        // A value the formula reader cannot resolve (a choice not made yet: `{item|flags.system.rulesSelections.…}`): no bonus, never the raw text as the number (D2)
                        continue;
                    }

                    // Both the full level and Untrained Improvisation's reduced level disappear as a whole.
                    if (rule.type === 'proficiency' && rule.selector === 'skill-check' && typeof rule.value === 'string' && rule.value.includes('@actor.level')) {
                        bonusValue = proficiencyLevel(bonusValue, character.variantRules?.proficiencyWithoutLevel);
                        if (!bonusValue) continue;
                    }

                    // Create one buff per mapped selector
                    for (const rawSelector of getRuleSelectors(rule.selector)) {
                        // Only the five Enlarge feats give a fixed melee status bonus. Other sources stay per weapon or roll.
                        // United Assault's pick-toggle adds Strike damage, never spell or impulse damage.
                        const selector = rawSelector === 'melee-strike-damage' && ENLARGE_FEATS.has(feat.id)
                            ? 'melee-damage'
                            : mapFeatSelector(rawSelector) ?? (rawSelector === 'strike-damage' && predicateOnlyPickToggles(feat.rules, rule.predicate) ? 'strike-damage' : null);
                        if (!selector) continue;

                        const buff: Buff = {
                            id: `feat:${feat.id}:${selector}`,
                            name: feat.name,
                            bonus: bonusValue,
                            type: type,
                            selector: selector as BonusSelector,
                            source: `feat:${feat.name}`,
                            slug: typeof rule.slug === 'string' && rule.slug ? rule.slug : foundrySlug(feat.name),
                        };

                        // Check if buff with same id already exists (avoid duplicates)
                        const existingBuffIndex = updated.buffs.findIndex(b => b.id === buff.id);
                        if (existingBuffIndex === -1) {
                            updated.buffs.push(buff);
                            buffOrigin.set(buff.id, { slug: typeof rule.slug === 'string' && rule.slug ? rule.slug : foundrySlug(feat.name), featIds: [charFeat.featId, feat.id] });
                        }
                    }
                }
            }
        } catch (err) {
            console.warn(`[recalc] FlatModifier rules of feat ${feat.id} skipped:`, err);
        }
    }

    // Aura of a feat / heritage / ancestry / background that also reaches its own creature (Overwatch Dedication: +2 circumstance to initiative):
    // the FlatModifier is derived from the `Aura` rule (auraSelfEffects.ts) behind its «aura» toggle, so the loop above on the raw rules never sees it.
    // Class features are covered by processClassFeatureFlatModifiers, items by processEquipmentBonuses.
    // The background's own FlatModifiers behind a situation the player switched on are read here too (Season of Ghosts «Bickering»: +1 status to
    // saves); the ones that wait for the target or the roll never pass here and stay optional on the roll.
    // The always-on FlatModifiers of the background and of the heritage (no predicate: Saved by Clockwork +2 initiative, Ponygait Centaur +1 Reflex)
    // too. Their Speed ones are left out: resolveSpeed (recalcMovementSenses.ts) already adds them to the Speed.
    try {
        for (const [index, { rule, source, selections, fromAura }] of activeFlatRules.entries()) {
            // The same for the always-on ones of an ancestry feature (Android Emotionally Unaware: -1 Diplomacy and Performance), not of the ancestry item
            const ownFeatureRule = source.kind === 'ancestry' && source.id.startsWith('ancestry-feature:');
            const alwaysOnOriginRule = !fromAura && (['heritage', 'background'].includes(source.kind) || ownFeatureRule) && rule.predicate === undefined;
            const ownBackgroundRule = !fromAura && source.kind === 'background' && rule.predicate !== undefined;
            // A bonus to untrained skill checks (Samsaran Cryptomnesia): one buff per skill the character is not trained in
            if (isUntrainedSkillBonus({ rule, source })) {
                const value = typeof rule.value === 'number' ? rule.value : evaluateRuleNumber(rule.value, character);
                if (value === undefined) continue;
                for (const skill of character.skills ?? []) {
                    if (skill.proficiency !== 'untrained') continue;
                    const selector = `skill-${foundrySlug(skill.name)}` as BonusSelector;
                    const id = `feat:${source.id}:${selector}`;
                    if (!updated.buffs.some(b => b.id === id)) updated.buffs.push({ id, name: source.name, bonus: value, type: 'circumstance', selector, source: `feat:${source.name}` });
                }
                continue;
            }
            if (!alwaysOnOriginRule && !ownBackgroundRule && (!fromAura || !['feat', 'heritage', 'ancestry', 'background'].includes(source.kind))) continue;
            // The statistic can be the pick of the source's own ChoiceSet (Mechanical Symbiosis: the entity's skill); with no pick there is none
            const selectorRef = resolveSelectionRef(rule.selector, selections);
            if (selectorRef === undefined || rule.value === undefined) continue;
            if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
            if (hasCriticalCondition(rule) || isPersistentOrSplashFlatDamage(rule)) continue;
            const value = typeof rule.value === 'number' ? rule.value : evaluateRuleNumber(rule.value, character);
            if (value === undefined) continue;
            const type = ruleBonusType(rule.type);
            for (const rawSelector of getRuleSelectors(selectorRef)) {
                const selector = fromAura && rawSelector === 'attack-roll' ? mapFlatModifierSelector(rawSelector) : mapFeatSelector(rawSelector);
                if (!selector || (alwaysOnOriginRule && selector === 'speed')) continue;
                // One buff per rule of the background (Tide Watcher: +1, and +2 near the ocean, on the same skill): which one counts is the stacking's job
                const id = `feat:${source.id}:${selector}:${fromAura ? 'aura' : `${source.kind}:${index}`}`;
                if (updated.buffs.some(b => b.id === id)) continue;
                updated.buffs.push({ id, name: source.name, bonus: value, type, selector: selector as BonusSelector, source: `feat:${source.name}` });
            }
        }
    } catch (err) {
        console.warn('[recalc] FlatModifier rules of the auras of feats skipped:', err);
    }

    // Initiative bonuses whose only condition is the statistic rolled (Proximity Alert with Perception, Ant Kholo with Deception): always on, on the
    // selector of that statistic (initiativeStatistic.ts)
    for (const active of activeFlatRules) {
        const statistic = automaticInitiativeStatistic(active);
        if (!statistic || typeof active.rule.value !== 'number') continue;
        const { source } = active;
        const selector = initiativeSelector(statistic);
        const id = `feat:${source.id}:${selector}`;
        if (!updated.buffs.some(b => b.id === id)) {
            updated.buffs.push({ id, name: source.name, bonus: active.rule.value, type: ruleBonusType(active.rule.type), selector, source: `feat:${source.name}`, slug: foundrySlug(source.name) });
        }
    }

    // AdjustModifier of a feat behind its own toggle that is on (Twitchy +1 -> +4 initiative, United Assault: the picked damage bonus):
    // raises or sets the modifier of the same feat with the same slug and selector (featAdjustModifiers.ts)
    if (buffOrigin.size > 0) {
        for (const adj of listFeatAdjustments(character)) {
            if (!adj.applied) continue;
            const selectors = new Set(adj.selectors.map(s => mapFeatSelector(s) ?? (s === 'strike-damage' ? 'strike-damage' : null)));
            for (const b of updated.buffs) {
                const origin = buffOrigin.get(b.id);
                if (!origin || origin.slug !== adj.slug || !origin.featIds.includes(adj.featId) || !selectors.has(b.selector)) continue;
                b.bonus = adjustedBonus(b.bonus, adj);
            }
        }
    }

    const fort = livingFortification(character, facts).find(o => facts.toggles.has(o.toggle));
    if (fort) updated.buffs.push({ id: 'feat:living-fortification:ac', name: fort.name, source: 'feat:Living Fortification',
        bonus: fort.bonus, type: 'circumstance', selector: 'ac' });

    const parry = swashbucklerParry(character, facts);
    if (parry) {
        if (parry.expired.some(t => facts.toggles.has(t))) {
            updated.activeToggles = character.activeToggles?.filter(t => !parry.expired.includes(t));
        }
        const active = parry.options.find(o => facts.toggles.has(o.toggle));
        if (active) updated.buffs.push({ id: 'feat:extravagant-parry:ac', name: active.name, source: `feat:${active.name}`,
            bonus: active.bonus, type: 'circumstance', selector: 'ac' });
    }

    // Rune Ward (reaction): +1 circumstance to AC and saves against the incoming spell, while its toggle is on (runeWard.ts)
    if (isRuneWardActive(character)) {
        for (const selector of RUNE_WARD_SELECTORS) {
            const id = `feat:rune-ward:${selector}`;
            if (!updated.buffs.some(b => b.id === id)) updated.buffs.push({ id, name: 'Rune Ward', bonus: RUNE_WARD_VALUE, type: 'circumstance', selector, source: 'feat:Rune Ward' });
        }
    }

    return updated;
}

/**
 * Is every atom of the predicate one of the feat's pick-toggles (a toggleable RollOption with suboptions that is also a panel toggle,
 * TOGGLE_WITH_PICK_OPTIONS: United Assault)? Only those become an always-on Strike-damage buff once the player switches them on.
 * Plain toggles (Deadly Aim: ranged Strikes only, Bone Missile, Commitment to Justice: `@weapon` value) and picks read per roll
 * (Discerning Strike) stay per weapon / per roll modifiers.
 */
function predicateOnlyPickToggles(rules: unknown, predicate: unknown): boolean {
    if (predicate === undefined || !Array.isArray(rules)) return false;
    const options = (rules as Array<{ key?: string; toggleable?: unknown; option?: unknown; suboptions?: unknown }>)
        .filter(r => r?.key === 'RollOption' && r.toggleable === true && typeof r.option === 'string' && Array.isArray(r.suboptions) && TOGGLE_WITH_PICK_OPTIONS.has(r.option))
        .map(r => r.option as string);
    const atoms = (JSON.stringify(predicate).match(/"([^"]+)"/g) || []).map(a => a.slice(1, -1));
    return atoms.length > 0 && atoms.every(a => options.includes(a));
}

/**
 * FlatModifier rules of the class features the rule pipeline applies (classFeatureChoices.APPLIED_CLASS_FEATURES) ->
 * buffs on checks, saves, AC and skills (Muscular Exoskeleton under Overdrive, gate skill junctions in the kinetic aura).
 * Only rules whose predicate passes (situational toggles on); Strike damage rules are per weapon (classFeatureStrikes.ts)
 * and speeds are in recalculateSpeed.
 */
export function processClassFeatureFlatModifiers(character: Character): Character {
    const buffs = (character.buffs || []).filter(b => !b.source?.startsWith('classFeature:'));
    const facts = buildSheetFacts(character);
    const types: Record<string, BonusType> = { status: 'status', item: 'item', circumstance: 'circumstance', penalty: 'penalty' };
    const slugOfBuff = new Map<string, string>();
    for (const { rule, source, selections } of getAppliedClassFeatureRules(character, ['FlatModifier'])) {
        if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        if (typeof rule.value === 'string' && rule.value.includes('@weapon.')) continue; // per weapon (classFeatureStrikes)
        const value = evaluateRuleNumber(rule.value, character, selections);
        if (!value) continue;
        for (const raw of getRuleSelectors(rule.selector)) {
            const selector = mapEquipmentSelector(raw);
            if (!selector || selector === 'speed' || selector === 'damage') continue;
            const id = `classFeature:${source.id}:${selector}`;
            if (buffs.some(b => b.id === id)) continue;
            buffs.push({ id, name: source.name, bonus: value, type: types[String(rule.type)] || 'penalty', selector: selector as BonusSelector, source: `classFeature:${source.name}` });
            if (typeof rule.slug === 'string') slugOfBuff.set(id, rule.slug);
        }
    }
    // AdjustModifier (upgrade) on a modifier of this pass by slug and selector: Muscular Exoskeleton +1 -> +2 with master Crafting
    for (const { rule, selections } of getAppliedClassFeatureRules(character, ['AdjustModifier'])) {
        if (rule.mode !== 'upgrade' || typeof rule.slug !== 'string') continue;
        if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        const value = evaluateRuleNumber(rule.value, character, selections);
        if (value === undefined) continue;
        const selectors = new Set(getRuleSelectors(rule.selector).map(mapEquipmentSelector));
        for (const b of buffs) {
            if (slugOfBuff.get(b.id) === rule.slug && selectors.has(b.selector) && b.bonus > 0) b.bonus = Math.max(b.bonus, value);
        }
    }
    return { ...character, buffs };
}

/**
 * What a wielded weapon's FlatModifier gives to the sheet: its modifiers of skills, saves, Perception, AC and the like. Those on
 * attacks and damage belong to the weapon's own Strikes (weaponOwnRules.ts), never to the whole sheet; a weapon with the invested
 * trait works only while invested; a rule worth nothing (a potency formula on a weapon with no rune) gives no buff.
 */
function weaponRuleForSheet<R extends { selector?: unknown; value?: unknown }>(character: Character, weaponId: string, rule: R, selections: Record<string, unknown>): R | undefined {
    const invested = getWeapons().find(w => w.id === weaponId)?.traits.some(trait => trait.toLowerCase() === 'invested');
    if (invested && !(character.equipment || []).some(e => e.id === weaponId && e.invested)) return undefined;
    if (evaluateRuleNumber(rule.value, character, selections) === 0) return undefined;
    const selector = getRuleSelectors(rule.selector).filter(raw => !mapGearSelector(raw).some(s => /attack|damage/.test(s)));
    return selector.length ? { ...rule, selector } : undefined;
}

/**
 * Process bonuses from equipped/worn/invested gear items
 * This handles items that provide bonuses through their rules array
 * Similar to processFeatFlatModifiers but for equipment
 */
/** Lore skills items address by their bare slug. */
const BARE_LORE_SELECTORS = new Set(['mercantile', 'games', 'sailing', 'midwifery', 'esoteric', 'bardic']);

const EQUIPMENT_SKILL_SELECTORS = new Set([
    'acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation',
    'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery',
]);

/** How the gear of a witch names the patron skill (Crown of Witchcraft, Hexing Jar) */
const PATRON_SKILL_REF = '{actor|flags.system.witch.patronSkill}';

/** The skill of the witch's patron (Dual Class included), or of the patron picked in Witch Dedication */
function getPatronSkill(character: Character): string | undefined {
    return getWitchPatronOf(viewForClass(character, 'Witch'))?.skill ?? getWitchDedicationPatronSkill(character)?.toLowerCase();
}

/** The sheet's selectors of a FlatModifier of a piece of gear: every skill of an ability, the damage of the Strikes, else the shared map */
function mapGearSelector(raw: string): string[] {
    const abilitySkills = expandAbilityBasedSelector(raw);
    if (abilitySkills) return abilitySkills;
    if (raw === 'strike-damage') return ['strike-damage'];
    if (raw === 'melee-strike-damage') return ['melee-damage'];
    const selector = mapEquipmentSelector(raw);
    return selector ? [selector] : [];
}

export function processEquipmentBonuses(character: Character): Character {
    const updated = { ...character };
    const allGear = getGear();

    // Initialize buffs array if not present
    if (!updated.buffs) {
        updated.buffs = [];
    }

    // Remove existing equipment-derived buffs (they'll be re-added)
    const existingEquipmentBuffIds = new Set<string>();
    for (const buff of updated.buffs) {
        if (buff.source && buff.source.startsWith('equipment:')) {
            existingEquipmentBuffIds.add(buff.id);
        }
    }
    updated.buffs = updated.buffs.filter(b => !existingEquipmentBuffIds.has(b.id));

    const facts = buildSheetFacts(character);

    /**
     * One buff per item, selector, type and sign: of two rules that say the same (Wildwood Ink), or of two copies of the item, the higher one counts.
     * Type and sign enter the id only for a second buff on the same selector, so the ids already saved on the sheets stay the same.
     */
    const addBuff = (buff: Buff) => {
        const ownId = `${buff.id}:${buff.type}${buff.bonus < 0 ? ':minus' : ''}`;
        const at = updated.buffs.findIndex(b => (b.id === buff.id || b.id === ownId) && b.type === buff.type && (b.bonus < 0) === (buff.bonus < 0));
        if (at === -1) updated.buffs.push(updated.buffs.some(b => b.id === buff.id) ? { ...buff, id: ownId } : buff);
        else if (Math.abs(buff.bonus) > Math.abs(updated.buffs[at].bonus)) updated.buffs[at] = { ...buff, id: updated.buffs[at].id };
    };

    /** One FlatModifier rule of a piece of gear -> buffs (one per mapped selector). */
    const addFlatModifierBuffs = (rule: { key?: string; selector?: unknown; value?: unknown; type?: unknown; predicate?: unknown }, gear: { id: string; name: string }, selections: Record<string, unknown>, idSuffix = '') => {
        if (rule.key === 'FlatModifier' && rule.selector && rule.value !== undefined) {
            // Numeric values, or Foundry formulas we can evaluate (`@actor.level`, `ternary(...)`)
            const numeric = typeof rule.value === 'number' ? rule.value : evaluateRuleNumber(rule.value, character, selections);
            if (numeric === undefined) return;

            // Map the type to our BonusType
            // No type (or `untyped`) = untyped, as in Foundry: the stacking kind ('penalty'); gear whose text names a type gets it in errataSystem (fixKnownGearRuleTypes), D3
            let type: BonusType = 'penalty';
            if (rule.type === 'status') type = 'status';
            else if (rule.type === 'item') type = 'item';
            else if (rule.type === 'circumstance') type = 'circumstance';

            // Predicated item bonuses apply only when the predicate passes (toggle on, feat/class held);
            // roll-context ones (Eyes of the Cat "visual") are optional roll modifiers
            if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') {
                return;
            }
            // Critical-only / non-critical-only damage: an optional roll modifier, never an always-on buff
            if (hasCriticalCondition(rule as { [k: string]: unknown }) || isPersistentOrSplashFlatDamage(rule as { [k: string]: unknown })) return;

            // Create one buff per mapped selector
            for (const rawSelector of getRuleSelectors(rule.selector)) {
                // Choice-dependent selector (Druid's Crown, Essence Charm): the pick on the item; no pick, no bonus
                const resolved = rawSelector === PATRON_SKILL_REF ? getPatronSkill(character) : resolveSelectionRef(rawSelector, selections);
                if (typeof resolved !== 'string') continue;
                for (const selector of mapGearSelector(resolved.toLowerCase())) addBuff({
                    id: `equipment:${gear.id}:${selector}${idSuffix}`,
                    name: gear.name,
                    bonus: numeric,
                    type: type,
                    selector: selector as BonusSelector,
                    source: `equipment:${gear.name}`,
                    slug: typeof (rule as { slug?: unknown }).slug === 'string' && (rule as { slug: string }).slug ? (rule as { slug: string }).slug : foundrySlug(gear.name),
                });
            }
        }
    };

    // Process all equipped items
    for (const item of ruleEquipment(character.equipment)) {
        // Homebrew item: structured modifiers become Foundry-style FlatModifier rules
        if (item.custom) {
            if (isItemActive(item, customItemRuleTraits(item.custom))) {
                // One id per rule: two modifiers on the same selector (item + status AC) must not collapse into one buff
                customItemRules(item.custom).forEach((rule, i) => addFlatModifierBuffs(rule, { id: `${item.id}#${i}`, name: item.name }, {}));
            }
            continue;
        }

        // Get the gear data
        const gear = allGear.find(g => g.id === item.id);
        if (!gear) continue;

        // Gear gives its bonuses in use (worn or invested; invested trait: invested); a rule whose text only asks to carry it, stowed too
        const used = isItemActive(item, gear.traits);

        // Process rules array (if present). One bad rule must not break the whole sheet.
        if (gear.rules && Array.isArray(gear.rules)) {
            try {
                const selections = getItemSelections(gear.rules, item.ruleChoices);
                for (const rule of [...gearRulesWhereItIs(item, gear), ...getSpellheartRules(character, item, gear.name)]) addFlatModifierBuffs(rule, gear, selections);
            } catch (err) {
                console.warn(`[recalc] FlatModifier rules of item ${gear.id} skipped:`, err);
            }
        }

        // Handle direct AC bonus items (like Armored Cloak)
        if (used && gear.acBonus && gear.acBonus > 0) {
            addBuff({ id: `equipment:${gear.id}:ac`, name: gear.name, bonus: gear.acBonus, type: 'item', selector: 'ac', source: `equipment:${gear.name}` });
        }
    }

    // Equipped armor and shield (Cloister Robe, Armor of the Holy Warrior, Helmsman's Recourse...) and wielded weapons (Chronomancer
    // Staff; Staff of the Dreamlands while its switch is on). Their auras on the bearer are the next loop's, except armor and shield
    // Apex items change the ability score itself in recalculateAbilityScores (equipmentRules.applyApexItem)
    try {
        for (const { rule, source, selections, fromAura } of getActiveRules(character, ['FlatModifier'])) {
            if (source.kind !== 'item') continue;
            if (source.slot === 'armor' || source.slot === 'shield') {
                addFlatModifierBuffs(rule, { id: source.id, name: source.name }, selections);
            } else if (source.slot === 'weapon' && !fromAura) {
                const sheetRule = weaponRuleForSheet(character, source.id, rule, selections);
                if (sheetRule) addFlatModifierBuffs(sheetRule, { id: source.id, name: source.name }, selections);
            }
        }
    } catch (err) {
        console.warn('[recalc] FlatModifier rules of the equipped armor, shield and weapons skipped:', err);
    }

    // Aura of a worn item that also reaches its bearer (The Hollow Star: +1 item to Occultism, Demon's Knot: -1 status to Will): the effect's
    // FlatModifier is derived from the item's `Aura` rule (auraSelfEffects.ts) with the «aura» toggle as predicate, so the loop above on the
    // item's own rules never sees it. Armor and shield were already covered by the loop just above.
    try {
        for (const { rule, source, selections, fromAura } of getActiveRules(character, ['FlatModifier'])) {
            if (!fromAura || source.kind !== 'item' || source.slot === 'armor' || source.slot === 'shield') continue;
            // `:aura`: the aura's modifier is its own buff, so it stacks by type with the item's own FlatModifiers on the same selector
            addFlatModifierBuffs(rule, { id: source.id, name: source.name }, selections, ':aura');
        }
    } catch (err) {
        console.warn('[recalc] FlatModifier rules of the auras of worn items skipped:', err);
    }

    return updated;
}

/**
 * Reset daily uses for spell-granting items
 * Checks if a new day has started and resets daily uses accordingly
 */
export function resetItemDailyUses(character: Character): Character {
    const updated = { ...character };

    // Check each equipment item for spellGrant with dailyUses
    if (!updated.equipment) return updated;

    let hasChanges = false;
    const newEquipment = updated.equipment.map(item => {
        if (!item.spellGrant?.dailyUses) return item;

        const { dailyUses, lastReset } = item.spellGrant;

        // Check if we need to reset (new day)
        if (shouldResetDailyUses(lastReset)) {
            hasChanges = true;
            return {
                ...item,
                spellGrant: {
                    ...item.spellGrant,
                    dailyUses: {
                        ...dailyUses,
                        current: dailyUses.max,
                    },
                    lastReset: new Date().toISOString(),
                },
            };
        }

        return item;
    });

    if (hasChanges) {
        updated.equipment = newEquipment;
    }

    return updated;
}
