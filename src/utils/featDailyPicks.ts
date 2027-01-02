/**
 * Daily picks of feats: a toggleable `RollOption` with `suboptions` and no ChoiceSet (Planar Resilience: cold or
 * fire; Proteankin: acid, electricity or sonic; Withstand the Storm: the triggering damage type). The rules read
 * the pick as `{item|flags.system.rulesSelections.<flag>}`; here it is stored in `CharacterFeat.choiceMap[flag]`
 * and the player changes it from the situational panel (no pick = no effect).
 */
import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById } from '../data/pf2e-loader';
import { camelFlag } from './itemRuleChoices';
import { energyWardPicks } from './energyWard';
import { spelldrinkerPicks } from './spelldrinker';
import { isOathTraitForbidden } from './allyOfferChoices';
import { DOMAINS } from './clericDomainSystem';
import { MIND_SMITH_DEDICATION_SLUG, MALLEABLE_FORGE_SLUG, MALLEABLE_FORGE_FLAGS, MIND_WEAPON_DAMAGE_FLAG, MIND_WEAPON_DAMAGE_LABELS, MIND_FORGE_TRAITS, MIND_FORGE_TRAIT_LABELS, getMindWeaponDamageType, getMindWeapon, getMindForgeSlots,
    RUNIC_MIND_SMITHING_SLUG, MIND_RUNE_FLAG, getMindRuneOptions, getMindWeaponRune, GHOST_BLADE_SLUG, GHOST_BLADE_FLAG, GHOST_BLADE_ON, isGhostBladeOn } from './mindSmithWeapon';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { ownedWeaponEntries, TENGU_FEAT_SLUG, TENGU_SWORD_FLAG } from './designatedItems';
import { CLAIM_CARDINAL_FEAT, CLAIM_ACTIVE_FLAG, CLAIM_OVERCHARGE_FLAG, CLAIM_OVERCHARGE_ON, getGodlingPortfolio, getActiveGodlingDomain, getClaimedDomains, isGodlingOvercharged } from './archetypeDomainFeats';

export { TENGU_FEAT_SLUG, TENGU_SWORD_FLAG };

export interface FeatDailyPick {
    featId: string;
    featName: string;
    flag: string;
    options: string[];
    value?: string;
    /** daily: read as rulesSelections.<flag>; option: read as `<option>:<value>` predicates, a choice of the moment */
    kind?: 'daily' | 'option';
    /** Display names of the options, when they are not damage types or skills (domains) */
    optionLabels?: Record<string, { en: string; it: string }>;
    /** The pick always has a value (the default is shown selected): the panel offers no empty option */
    noPickIsDefault?: boolean;
    /** Tells apart several picks of the same feat in the panel (Malleable Mental Forge: first / second trait), shown after the feat name */
    slotLabel?: { en: string; it: string };
}

/** Standard skills offered by `suboptions: { config: 'skills' }` (Flexible Studies). */
export const DAILY_PICK_SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery'];

/**
 * Default pick of a RollOption (by option name) that applies while the player has picked nothing: the feat's effect does
 * not depend on the pick, the pick only adds to it (Discerning Strike: the 1d6 is always due, the pick only decides the
 * bleed; Counterclockwork Focus: +2d6 against constructs whatever the material, "none"). Options not listed here stay
 * off until a pick is made (Web Walker, Do You Know Who I Am?).
 */
export const DEFAULT_OPTION_PICKS: Readonly<Record<string, string>> = {
    'discerning-strike': 'recall-knowledge',
    'counterclockwork-focus': 'none',
    // United Assault: the Strike always gets at least +1 (the FlatModifier); the pick (1-4 allies who damaged the target) raises it
    'united-assault': '1',
    // Draining Strike: at least one thrall is destroyed (the 1d6 spirit); 2 from the 10th level, 3 from the 18th (the suboptions' own level predicates)
    'draining-strike': '1',
    // Death from Above: the Strike always gains deadly d8 (success and critical success); the extra bludgeoning dice are due only on a critical success: the pick (default: success)
    'death-from-above': 'success',
};

/**
 * Options whose pick is a choice of the moment even though no rule of the feat reads it as `<option>:<value>`: another
 * part of the app consumes it (Golden Dragon's Bounty: `damage:material`, the material of the next spell's physical damage,
 * see spellDamageMaterial.ts).
 */
const MOMENT_PICK_OPTIONS: ReadonlySet<string> = new Set(['damage:material',
    // Geomancer Dedication / Attunement Shift: the terrain of the attunement (geomancerAttunement.ts)
    'terrain-attunement', 'attunement-shift',
    // United Assault: how many other creatures damaged the target (the AdjustModifier reads it as rulesSelections.unitedAssault)
    'united-assault',
    // Draining Strike: how many thralls are destroyed (the DamageDice reads it as rulesSelections.drainingStrike)
    'draining-strike',
    // Death from Above: the outcome of the Athletics check of the action (success / critical success), chosen for the Strike that follows
    'death-from-above']);

/** The pick to use for a RollOption: the stored one if valid, else its default (when it has one and it is an option). */
function pickOrDefault(r: Record<string, unknown>, options: string[], stored: string | undefined): string | undefined {
    const v = stored?.toLowerCase();
    if (v && options.includes(v)) return v;
    const d = typeof r.option === 'string' ? DEFAULT_OPTION_PICKS[r.option] : undefined;
    return d && options.includes(d) ? d : undefined;
}

/** Three-valued logic for the level predicate: true / false / undefined (unknown: an atom that is not a level comparison). */
type Tri = boolean | undefined;
const triNot = (v: Tri): Tri => (v === undefined ? undefined : !v);
const triAll = (vs: Tri[]): Tri => (vs.includes(false) ? false : vs.includes(undefined) ? undefined : true);
const triAny = (vs: Tri[]): Tri => (vs.includes(true) ? true : vs.includes(undefined) ? undefined : false);

function levelPredicate(predicate: unknown, level: number): Tri {
    if (!predicate) return true;
    if (Array.isArray(predicate)) return triAll(predicate.map(p => levelPredicate(p, level)));
    if (typeof predicate !== 'object') return undefined;
    const p = predicate as Record<string, unknown>;
    const list = (v: unknown): Tri[] => (Array.isArray(v) ? v : [v]).map(x => levelPredicate(x, level));
    if (p.and !== undefined) return triAll(list(p.and));
    if (p.or !== undefined) return triAny(list(p.or));
    if (p.not !== undefined) return triNot(Array.isArray(p.not) ? triAny(list(p.not)) : levelPredicate(p.not, level));
    if (p.nor !== undefined) return triNot(triAny(list(p.nor)));
    for (const op of ['gte', 'gt', 'lte', 'lt', 'eq'] as const) {
        const args = p[op];
        if (!Array.isArray(args) || args.length !== 2 || args[0] !== 'self:level' || typeof args[1] !== 'number') continue;
        const n = args[1];
        return op === 'gte' ? level >= n : op === 'gt' ? level > n : op === 'lte' ? level <= n : op === 'lt' ? level < n : level === n;
    }
    return undefined;
}

/**
 * Does a suboption's `predicate` allow it at this level? Only level comparisons on `self:level` are read
 * (`gte`/`gt`/`lte`/`lt`/`eq`, also inside `and`/`or`/`not`/`nor`); the rest is "unknown" and never hides the option
 * (so `nor: [trait]` stays visible, `not: { gte: [self:level, 18] }` is hidden from 18).
 */
export function suboptionAllowedAtLevel(predicate: unknown, level: number): boolean {
    return levelPredicate(predicate, level) !== false;
}

/**
 * Daily picks a rule list asks for (RollOption with suboptions). With `level`, the suboptions whose predicate
 * excludes that level (Counterclockwork Focus: orichalcum only from level 18) are left out.
 */
export function getRollOptionPicks(rules: unknown, level?: number): Array<{ flag: string; options: string[] }> {
    if (!Array.isArray(rules)) return [];
    const out: Array<{ flag: string; options: string[] }> = [];
    for (const r of rules as Array<Record<string, unknown>>) {
        if (r?.key !== 'RollOption' || typeof r.option !== 'string') continue;
        if ((r.suboptions as { config?: unknown } | undefined)?.config === 'skills') {
            const f = camelFlag(r.option);
            if (!out.some(p => p.flag === f)) out.push({ flag: f, options: DAILY_PICK_SKILLS });
            continue;
        }
        if (!Array.isArray(r.suboptions)) continue;
        const flag = camelFlag(r.option);
        const options = [...new Set((r.suboptions as Array<{ value?: unknown; predicate?: unknown }>)
            .filter(s => level === undefined || suboptionAllowedAtLevel(s?.predicate, level))
            .map(s => (typeof s?.value === 'string' ? s.value.toLowerCase() : '')).filter(Boolean))];
        if (options.length && !out.some(p => p.flag === flag)) out.push({ flag, options });
    }
    return out;
}

/** Selections (flag -> value) from the stored picks that are among the options. */
export function rollOptionSelections(rules: unknown, choiceMap: Record<string, string> | undefined, level?: number): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    if (!Array.isArray(rules)) return out;
    for (const r of rules as Array<Record<string, unknown>>) {
        if (r?.key !== 'RollOption' || typeof r.option !== 'string' || !Array.isArray(r.suboptions)) continue;
        const [p] = getRollOptionPicks([r], level);
        if (!p) continue;
        const v = pickOrDefault(r, p.options, choiceMap?.[p.flag]);
        if (v) out[p.flag] = v;
    }
    // `config: 'skills'` picks have no default
    if (choiceMap) for (const p of getRollOptionPicks(rules, level)) {
        const v = choiceMap[p.flag]?.toLowerCase();
        if (!(p.flag in out) && v && p.options.includes(v)) out[p.flag] = v;
    }
    return out;
}

/**
 * Roll options (`<option>` -> pick) set by the stored daily picks, so predicates such as `deflecting-wave:fire`
 * resolve once the player has picked (Deflecting Wave, Consume Power). No pick = the option is not set.
 */
export function rollOptionPickValues(rules: unknown, choiceMap: Record<string, string> | undefined, level?: number): Record<string, string> {
    const out: Record<string, string> = {};
    if (!Array.isArray(rules)) return out;
    for (const r of rules as Array<Record<string, unknown>>) {
        if (r?.key !== 'RollOption' || typeof r.option !== 'string' || !Array.isArray(r.suboptions)) continue;
        const flag = camelFlag(r.option);
        const picked = rollOptionSelections([r], choiceMap, level)[flag];
        if (typeof picked === 'string') out[r.option] = picked;
    }
    return out;
}

/**
 * Is the pick read by predicates of the feat's own rules as `<option>:<value>` (Web Walker `web-walker:webbing`, Rearing
 * Display `rearing-display:critical-success`)? Then the option changes the numbers and is a situational choice.
 */
function pickFeedsPredicates(rules: unknown, option: string, options: string[]): boolean {
    const text = JSON.stringify(rules);
    return options.some(o => text.includes(`"${option}:${o}"`));
}

/**
 * Picks the character's active feats ask for, when the pick feeds a rule: either as `rulesSelections.<flag>` (daily
 * pick, e.g. Planar Resilience) or as an `<option>:<value>` predicate of another rule (`kind: 'option'`: a choice of the
 * moment, e.g. the degree of success of an earlier roll, which the player may change freely).
 */
/**
 * Versatile Mutation: «bludgeoning or slashing damage instead of piercing damage. At 8th level, choose one of the following: acid, cold, electricity,
 * fire, or sonic» (twice at 16th). The dart's damage is one of the three physical types or an energy chosen on a copy of the feat.
 */
function allowedMutationDamage(character: Character, damageFlag: string): ReadonlySet<string> {
    const out = new Set(['bludgeoning', 'piercing', 'slashing']);
    if (character.level < 8) return out;
    for (const entry of getEffectiveFeats(character)) {
        if (entry.level > character.level || getFeatById(entry.featId)?.id !== 'versatile-mutation') continue;
        const chosen = [...Object.entries(entry.choiceMap ?? {}).filter(([flag]) => flag !== damageFlag).map(([, v]) => v), ...((entry as { choices?: unknown[] }).choices ?? [])];
        for (const value of chosen) if (typeof value === 'string') out.add(value.toLowerCase());
    }
    return out;
}

export function listFeatDailyPicks(character: Character): FeatDailyPick[] {
    const out: FeatDailyPick[] = [];
    for (const cf of getEffectiveFeats(character)) {
        if (cf.level > character.level) continue;
        const feat = getFeatById(cf.featId);
        if (feat?.id === 'spelldrinker') {
            if (!out.some(p => p.flag === 'spelldrinker')) out.push(...spelldrinkerPicks(character, cf));
            continue;
        }
        if (feat?.id === 'energy-ward') {
            if (!out.some(p => p.flag === 'wardEnergy')) out.push(...energyWardPicks(cf));
            continue;
        }
        // Godling, Claim Cardinal Domains: the domain drawn on today; it feeds the focus spells (archetypeSpellFeats), not a rule
        if (feat?.name === CLAIM_CARDINAL_FEAT) {
            const options = getGodlingPortfolio(character);
            if (options.length > 1 && !out.some(o => o.featId === cf.featId)) {
                const optionLabels = Object.fromEntries(options.map(d => [d, { en: DOMAINS[d].name, it: DOMAINS[d].nameIt }]));
                out.push({ featId: cf.featId, featName: feat.name, flag: CLAIM_ACTIVE_FLAG, options, optionLabels, noPickIsDefault: true,
                    value: getActiveGodlingDomain(character), kind: 'daily' });
            }
            // Mythic Point overcharge: all the claimed domains for a minute (a choice of the moment, off by default)
            if (getClaimedDomains(character).length > 0 && !out.some(o => o.featId === cf.featId && o.flag === CLAIM_OVERCHARGE_FLAG)) {
                out.push({ featId: cf.featId, featName: feat.name, flag: CLAIM_OVERCHARGE_FLAG, options: [CLAIM_OVERCHARGE_ON],
                    optionLabels: { [CLAIM_OVERCHARGE_ON]: { en: 'Overcharge (1 Mythic Point): all claimed domains for 1 minute', it: 'Sovraccarica (1 Punto Mitico): tutti i domini rivendicati per 1 minuto' } },
                    value: isGodlingOvercharged(character) ? CLAIM_OVERCHARGE_ON : undefined, kind: 'option' });
            }
            continue;
        }
        // Mind Smith Dedication: the damage type (and weapon group) of the mind weapon for the day; it always has a value (bludgeoning by
        // default) and is offered once the shape is picked (before that there is no weapon)
        if (feat?.id === MIND_SMITH_DEDICATION_SLUG) {
            if (getMindWeapon(character) && !out.some(o => o.featId === cf.featId && o.flag === MIND_WEAPON_DAMAGE_FLAG)) {
                out.push({ featId: cf.featId, featName: feat.name, flag: MIND_WEAPON_DAMAGE_FLAG, options: Object.keys(MIND_WEAPON_DAMAGE_LABELS),
                    optionLabels: MIND_WEAPON_DAMAGE_LABELS, noPickIsDefault: true, value: getMindWeaponDamageType(character), kind: 'daily',
                    slotLabel: { en: 'mind weapon damage', it: 'danno dell\'arma mentale' } });
            }
            continue;
        }
        // Malleable Mental Forge: the two weapon traits of the day, replacing the Mental Forge ones (no pick = the Mental Forge trait stays).
        // A slot never offers the trait the other slot has now, so the weapon always keeps two different traits.
        if (feat?.id === MALLEABLE_FORGE_SLUG) {
            const { slots, daily } = getMindForgeSlots(character);
            MALLEABLE_FORGE_FLAGS.forEach((flag, i) => {
                if (out.some(o => o.featId === cf.featId && o.flag === flag)) return;
                const otherNow = slots[1 - i];
                out.push({ featId: cf.featId, featName: feat.name, flag, options: MIND_FORGE_TRAITS.filter(o => o !== otherNow), optionLabels: MIND_FORGE_TRAIT_LABELS, kind: 'daily',
                    value: daily[i],
                    slotLabel: i === 0 ? { en: 'first trait', it: 'primo tratto' } : { en: 'second trait', it: 'secondo tratto' } });
            });
            continue;
        }
        // Runic Mind Smithing / Advanced: the property rune of the day on the mind weapon (no pick = no rune); the advanced feat only widens the list
        if (feat?.id === RUNIC_MIND_SMITHING_SLUG) {
            const options = getMindRuneOptions(character);
            if (options.length > 0 && !out.some(o => o.featId === cf.featId && o.flag === MIND_RUNE_FLAG)) {
                out.push({ featId: cf.featId, featName: feat.name, flag: MIND_RUNE_FLAG, options, kind: 'daily', value: getMindWeaponRune(character),
                    optionLabels: Object.fromEntries(options.map(o => [o, { en: PROPERTY_RUNES[o]?.name ?? o, it: PROPERTY_RUNES[o]?.nameIt ?? PROPERTY_RUNES[o]?.name ?? o }])),
                    slotLabel: { en: 'mind weapon rune', it: 'runa dell\'arma mentale' } });
            }
            continue;
        }
        // Ghost Blade: ghost touch on the mind weapon for 1 minute (choice of the moment, off by default)
        if (feat?.id === GHOST_BLADE_SLUG) {
            if (getMindWeapon(character) && !out.some(o => o.featId === cf.featId && o.flag === GHOST_BLADE_FLAG)) {
                out.push({ featId: cf.featId, featName: feat.name, flag: GHOST_BLADE_FLAG, options: [GHOST_BLADE_ON], kind: 'option',
                    optionLabels: { [GHOST_BLADE_ON]: { en: 'Ghost touch for 1 minute (once per hour)', it: 'Tocco Fantasma per 1 minuto (una volta all\'ora)' } },
                    value: isGhostBladeOn(character) ? GHOST_BLADE_ON : undefined });
            }
            continue;
        }
        // Tengu Weapon Familiarity: «During your daily preparations, you can practice with a weapon from the sword group that's in your possession... until you practice
        // with a different sword»: a daily pick of ONE inventory object (its instanceId, designatedItems.ts). The pick stays when the object is gone (shown as «none»)
        if (feat?.id === TENGU_FEAT_SLUG) {
            if (out.some(o => o.featId === cf.featId && o.flag === TENGU_SWORD_FLAG)) continue;
            const swords = ownedWeaponEntries(character).filter(o => String(o.weapon.group ?? '').toLowerCase() === 'sword');
            const stored = cf.choiceMap?.[TENGU_SWORD_FLAG];
            // No sword in the inventory and no saved pick: nothing to pick, no row
            if (swords.length === 0 && !stored) continue;
            const options = swords.map(o => o.entry.instanceId!);
            const optionLabels: Record<string, { en: string; it: string }> = Object.fromEntries(swords.map(o => [o.entry.instanceId!, { en: o.weapon.name, it: o.weapon.nameIt ?? o.weapon.name }]));
            if (stored && !options.includes(stored)) { options.push(stored); optionLabels[stored] = { en: 'No weapon designated', it: 'Nessuna arma designata' }; }
            out.push({ featId: cf.featId, featName: feat.name, flag: TENGU_SWORD_FLAG, options, optionLabels, kind: 'daily', value: stored || undefined,
                slotLabel: { en: 'practised sword', it: 'spada esercitata' } });
            continue;
        }
        if (!feat?.rules) continue;
        // Ostentatious / Explosive Arrival: the explosion's damage type follows the summoned creature, so it is no daily pick: it is chosen on the spellshape bar while armed
        // (spellshapeBar.ts, wizardSpellshape.ts)
        if (feat.id === 'ostentatious-arrival' || feat.id === 'explosive-arrival') continue;
        // Werecreature: the shape is the two ticks of this same panel (and the window): a menu here would repeat them (QA E1-8)
        if (feat.id === 'werecreature-dedication') continue;
        const text = JSON.stringify(feat.rules);
        const optionOf = new Map((feat.rules as Array<Record<string, unknown>>)
            .filter(r => r?.key === 'RollOption' && typeof r.option === 'string' && Array.isArray(r.suboptions))
            .map(r => [camelFlag(r.option as string), r.option as string]));
        for (const picked of getRollOptionPicks(feat.rules, character.level)) {
            // Oath of the Defender: no celestial for a holy champion, no fiend for an unholy one (the suboption predicate reads `self:trait:holy`, which this list does not evaluate)
            const p = feat.id === 'oath-of-the-defender' ? { ...picked, options: picked.options.filter(o => !isOathTraitForbidden(character, o)) }
                : feat.id === 'versatile-mutation' ? { ...picked, options: picked.options.filter(o => allowedMutationDamage(character, picked.flag).has(o)) } : picked;
            const option = optionOf.get(p.flag);
            const reaction = feat.actionType === 'reaction';
            const daily = !reaction && text.includes(`rulesSelections.${p.flag}}`);
            const moment = !daily && !!option && p.options.length >= 2 && (reaction || pickFeedsPredicates(feat.rules, option, p.options) || MOMENT_PICK_OPTIONS.has(option));
            if (!daily && !moment) continue;
            if (out.some(o => o.featId === cf.featId && o.flag === p.flag)) continue;
            const def = option ? DEFAULT_OPTION_PICKS[option] : undefined;
            const hasDefault = !!def && p.options.includes(def);
            const stored = cf.choiceMap?.[p.flag];
            out.push({ featId: cf.featId, featName: feat.name, ...p,
                value: (stored && p.options.includes(stored.toLowerCase()) ? stored : undefined) || (hasDefault ? def : undefined),
                kind: daily ? 'daily' : 'option', ...(hasDefault ? { noPickIsDefault: true } : {}) });
        }
    }
    return out;
}

/**
 * Does a rule of a feat read the feat's own option pick (`<option>:<value>` in its predicate)? 'none': it does not;
 * 'picked': every such atom matches the stored pick; 'unpicked': at least one does not (no pick, or another value).
 */
export function featRulePickState(character: Character, featId: string, predicate: unknown): 'none' | 'picked' | 'unpicked' {
    const cf = getEffectiveFeats(character).find(f => f.featId === featId);
    const feat = cf ? getFeatById(cf.featId) : undefined;
    if (!cf || !feat || !Array.isArray(feat.rules)) return 'none';
    const options = (feat.rules as Array<Record<string, unknown>>)
        .filter(r => r?.key === 'RollOption' && typeof r.option === 'string' && Array.isArray(r.suboptions)).map(r => r.option as string);
    if (options.length === 0) return 'none';
    const picked = rollOptionPickValues(feat.rules, cf.choiceMap, character.level);
    const atoms = (JSON.stringify(predicate ?? []).match(/"([^"]+)"/g) || []).map(a => a.slice(1, -1));
    let seen = false;
    for (const a of atoms) {
        const option = options.find(o => a.startsWith(`${o}:`));
        if (!option) continue;
        seen = true;
        if (picked[option] !== a.slice(option.length + 1)) return 'unpicked';
    }
    return seen ? 'picked' : 'none';
}

/**
 * Does a rule of a feat require the bare option of its own pick (`do-you-know-who-i-am`, no `:value`) while the player has
 * picked nothing? In Foundry that option is only on once a suboption is chosen (Do You Know Who I Am?: no bonus outside a
 * city or metropolis), so such a rule offers nothing until the pick is made.
 */
export function featRuleNeedsMissingPick(character: Character, featId: string, predicate: unknown): boolean {
    const cf = getEffectiveFeats(character).find(f => f.featId === featId);
    const feat = cf ? getFeatById(cf.featId) : undefined;
    if (!cf || !feat || !Array.isArray(feat.rules)) return false;
    const options = (feat.rules as Array<Record<string, unknown>>)
        .filter(r => r?.key === 'RollOption' && typeof r.option === 'string' && Array.isArray(r.suboptions)).map(r => r.option as string);
    if (options.length === 0) return false;
    const picked = rollOptionPickValues(feat.rules, cf.choiceMap, character.level);
    const atoms = (JSON.stringify(predicate ?? []).match(/"([^"]+)"/g) || []).map(a => a.slice(1, -1));
    return atoms.some(a => options.includes(a) && !picked[a]);
}

/**
 * Does a rule of a feat read the feat's own option pick as `<option>:<value>` while that option has no pick at all (and no
 * default)? Then the rule cannot apply yet and the panel lists nothing (Web Walker: no "webbing" row before choosing).
 */
export function featRuleReadsEmptyPick(character: Character, featId: string, predicate: unknown): boolean {
    const cf = getEffectiveFeats(character).find(f => f.featId === featId);
    const feat = cf ? getFeatById(cf.featId) : undefined;
    if (!cf || !feat || !Array.isArray(feat.rules)) return false;
    const options = (feat.rules as Array<Record<string, unknown>>)
        .filter(r => r?.key === 'RollOption' && typeof r.option === 'string' && Array.isArray(r.suboptions)).map(r => r.option as string);
    const picked = rollOptionPickValues(feat.rules, cf.choiceMap, character.level);
    const atoms = (JSON.stringify(predicate ?? []).match(/"([^"]+)"/g) || []).map(a => a.slice(1, -1));
    return atoms.some(a => options.some(o => a.startsWith(`${o}:`) && !picked[o]));
}

/** Is the roll atom the feat's own pick option (`counterclockwork-focus`, `web-walker:webbing`)? It is settled by the pick, not by the roll. */
export function isFeatOwnOptionAtom(character: Character, featId: string, atom: string): boolean {
    const cf = getEffectiveFeats(character).find(f => f.featId === featId);
    const feat = cf ? getFeatById(cf.featId) : undefined;
    if (!feat || !Array.isArray(feat.rules)) return false;
    return (feat.rules as Array<Record<string, unknown>>).some(r => r?.key === 'RollOption' && typeof r.option === 'string'
        && Array.isArray(r.suboptions) && (atom === r.option || atom.startsWith(`${r.option}:`)));
}

/** Store (or clear, with an empty value) the daily pick of a feat. */
export function setFeatDailyPick(character: Character, featId: string, flag: string, value: string): Character {
    const feat = !value && getFeatById(featId);
    const cleared = feat && feat.actionType === 'reaction' && feat.rules?.find(r =>
        r.key === 'RollOption' && typeof r.option === 'string' && camelFlag(r.option) === flag)?.option;
    return {
        ...character,
        ...(cleared && character.activeToggles?.includes(cleared) ? { activeToggles: character.activeToggles.filter(a => a !== cleared) } : {}),
        // feats-grezzo: scrive la scelta sulla voce, nella lista completa (le voci inattive restano com'erano)
        feats: (character.feats || []).map(cf => {
            if (cf.featId !== featId) return cf;
            const choiceMap = { ...(cf.choiceMap || {}) };
            if (flag === 'spelldrinker' && !value.startsWith('dragon-')) delete choiceMap.spelldrinkerBreath;
            if (value) choiceMap[flag] = value; else delete choiceMap[flag];
            return { ...cf, choiceMap };
        }),
    };
}
