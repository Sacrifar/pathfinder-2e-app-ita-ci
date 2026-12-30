/**
 * Which bonus feats a feat ENTRY of the sheet gave, for the removals. `grantedBy` holds only the granting feat's id, the same
 * for every copy of a repeatable feat: the copy is told apart by the plan key, then by level, slot type and pick.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById, getSpellById, type LoadedFeat } from '../data/pf2e-loader';
import { spellNameSlug } from './spellSlug';
import { resolveGrantedFeat } from './originGrants';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getFeatChoiceValue, isAnswerKey, parseFeatChoices, parseGrantedItems, type GrantedItem } from './featChoiceParsing';
import { fixedGrantedLore, isPresetGrantedLore } from './grantedLore';
import { isDomainInitiateFromFeat } from './archetypeDomainFeats';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { isRepeatableFeat } from './repeatableFeat';
import { canonicalFeatId as canonId } from './backgroundOwnEntry';
import { recalculateSkills } from './recalcAbilitiesSkills';
import { withValidFeats } from './ignoredFeats';
import { applyCustomProficiencies } from './customEffects';
import { innateFeatOrigin } from './innateRows';
import { automaticSourceOf, hasChoices } from './redundantFeatCopies';
import { getEffectiveFeats, getFeatsInPlay, getOwnedFeatEntries, isRepeatableFeatId } from './featSlotUsage';

// The picker can also pass grants whose type is not known to the parser.
export type FeatGrant = Omit<GrantedItem, 'type'> & { type: string };

/** Ids a feat may be stored or referenced under (grantedBy holds the slug, featId usually the Foundry _id). */
export function featAliases(featId: string | undefined): string[] {
    if (!featId) return [];
    const f = getFeatById(featId);
    return [featId, ...(f ? [f.id, f.rawId] : [])].filter((x): x is string => !!x);
}

/** The pick of a «gain a feat» choice names `feat` by slug, _id or compendium uuid */
function picks(parent: CharacterFeat, featId: string): boolean {
    const def = getFeatById(featId);
    const names = [featId, def?.id, def?.rawId, def?.name].filter((x): x is string => !!x);
    return Object.values(parent.choiceMap ?? {}).some(v => names.some(n => v === n || v.endsWith(`.${n}`)));
}

/** The copies on the sheet that may have given `entry`: none when its tag names no feat on the sheet, several when they cannot be told apart */
function givers(feats: CharacterFeat[], entry: CharacterFeat): CharacterFeat[] {
    let found = feats.filter(p => p !== entry && featAliases(p.featId).includes(entry.grantedBy!));
    const narrow = (test: (p: CharacterFeat) => boolean) => {
        const next = found.filter(test);
        if (next.length > 0) found = next;
    };
    if (found.length > 1) {
        if (entry.choiceParentId) narrow(p => p.planChoiceId === entry.choiceParentId);
        narrow(p => p.level === entry.level);
        narrow(p => p.slotType === entry.slotType);
        narrow(p => picks(p, entry.featId));
    }
    return found;
}

/**
 * Bonus feats that leave with `roots`: the ones those very copies gave and, in turn, the ones given by these. `goneIds` names a
 * granting feat the caller already took off `feats`. Between copies that cannot be told apart, as many grants stay as the copies
 * that stay can account for.
 */
export function grantsLeavingWith(feats: CharacterFeat[], roots: CharacterFeat[], goneIds: string[] = []): CharacterFeat[] {
    const gone = new Set(goneIds.flatMap(featAliases));
    const leaving = new Set(roots);
    for (let grew = true; grew;) {
        grew = false;
        const unsure = new Map<string, { entries: CharacterFeat[]; copies: CharacterFeat[] }>();
        for (const entry of feats) {
            if (entry.source !== 'bonus' || !entry.grantedBy) continue;
            const copies = givers(feats, entry);
            const lost = copies.filter(p => leaving.has(p)).length;
            if (copies.length > 0 && lost > 0 && lost < copies.length) {
                const key = `${featAliases(entry.grantedBy).sort()[0]}|${featAliases(entry.featId).sort()[0]}|${entry.level}`;
                const group = unsure.get(key) ?? { entries: [], copies };
                group.entries.push(entry);
                unsure.set(key, group);
            } else if (!leaving.has(entry) && (copies.length > 0 ? lost === copies.length : gone.has(entry.grantedBy))) {
                leaving.add(entry);
                grew = true;
            }
        }
        for (const { entries, copies } of unsure.values()) {
            const each = Math.max(1, Math.floor(entries.length / copies.length));
            const staying = copies.filter(p => !leaving.has(p)).length;
            let spare = entries.filter(e => !leaving.has(e)).length - staying * each;
            // Grants are stored in the order their copies were taken: the removed copy's ones first
            const byCopy = [...entries].sort((a, b) => Number(leaving.has(copies[Math.floor(entries.indexOf(b) / each)]))
                - Number(leaving.has(copies[Math.floor(entries.indexOf(a) / each)])));
            for (const entry of byCopy) {
                if (spare <= 0) break;
                if (leaving.has(entry)) continue;
                leaving.add(entry);
                spare--;
                grew = true;
            }
        }
    }
    const taken = new Set(roots);
    return feats.filter(f => leaving.has(f) && !taken.has(f));
}

const DYNAMIC_REF = /\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([^}]+)\}/;

/** The ChoiceSet flag whose pick a GrantItem uuid grants (undefined for a fixed grant) */
export const grantedChoiceFlag = (uuid: string): string | undefined => DYNAMIC_REF.exec(uuid)?.[1].split('.')[0];

/** Choice values of a granted feat in the order of its ChoiceSets (the `choices` array is index-mapped). */
function presetChoices(feat: LoadedFeat, preset: Record<string, string>): string[] {
    const parsed = parseFeatChoices(feat);
    const ordered = parsed.map(c => preset[c.flag]);
    return ordered.every(v => v !== undefined) && ordered.length > 0 ? ordered : Object.values(preset);
}

/** True when the copy `entry` already holds every value `preset` fixes: another copy would be the same pick again */
function holdsChoices(entry: CharacterFeat, featId: string, preset: Record<string, string>): boolean {
    const isLore = featId === 'additional-lore';
    const key = (value: string) => (isLore ? normalizeLoreName(value) : value.trim()).toLowerCase();
    const fixed = isLore && entry.source === 'bonus' && !hasChoices(entry) ? fixedGrantedLore(entry.grantedBy) : undefined;
    const held = new Set([...(entry.choices ?? []), ...Object.values(entry.choiceMap ?? {}), ...(fixed ? [fixed] : [])].map(key));
    return Object.values(preset).every(value => held.has(key(value)));
}

/** «If you already have Terrain Stalker for underbrush, you can select a different type»: the copy is granted with the pick open */
const PICKS_ANOTHER_WHEN_HELD = new Set(['underbrush-trailblazer']);

const readsRank = (g: FeatGrant) => g.predicate !== undefined && /"skill:[^"]+:rank/.test(JSON.stringify(g.predicate));

/** «At 11th level, you gain…» (`self:level` at least N): the level it starts at and the other conditions */
function levelGate(g: FeatGrant): { from: number; rest?: unknown[] } | undefined {
    if (!Array.isArray(g.predicate)) return undefined;
    let from = 0;
    const rest = g.predicate.filter(term => {
        const gte = (term as { gte?: unknown[] }).gte;
        if (gte?.[0] !== 'self:level' || typeof gte[1] !== 'number') return true;
        from = Math.max(from, gte[1]);
        return false;
    });
    return from ? { from, rest: rest.length ? rest : undefined } : undefined;
}

/** The level of such a grant is not always its source's: a rank reached later, or a level threshold */
const movesGrant = (g: FeatGrant) => readsRank(g) || !!levelGate(g);
const PLAN_LEVEL = 20;

/** A saved copy covers a proposal only if available when the new source first gives it.
 * The plan may include a later Dedication, a disabled slot or an inactive chain of grants. */
function covers(character: Character, rows: CharacterFeat[], row: CharacterFeat, start: number, effective = row.level): boolean {
    if (effective > start) return false;
    // The edit itself can move a rank-dependent grant (e.g. training just moved from 7 to 5).
    const copy = effective === row.level ? row : { ...row, level: effective };
    const feats = row === copy ? rows : rows.map(f => f === row ? copy : f);
    return getEffectiveFeats({ ...character, feats, level: start }).includes(copy);
}

/** Rebuild just the ranks on the surviving plan, once per level and only when needed. */
function grantLevels(character: Character, feats: CharacterFeat[]) {
    const views = new Map<string, ReturnType<typeof buildSheetFacts>>();
    const qualifies = (source: string, rule: FeatGrant, level: number) => {
        // «If you're already trained»: Stonemason's Eye cannot count its own training.
        const excludeSelf = source === "stonemason's-eye";
        const key = `${excludeSelf ? source : ''}:${level}`;
        let facts = views.get(key);
        if (!facts) {
            const training = excludeSelf ? feats.filter(f => canonId(f.featId) !== source) : feats;
            const view = withValidFeats({ ...character, feats: training, level });
            facts = buildSheetFacts(applyCustomProficiencies(recalculateSkills(view)));
            views.set(key, facts);
        }
        return evaluateSheetPredicate(rule.predicate, facts) === 'pass';
    };
    const effective = (source: string, rule: FeatGrant, level: number) => {
        if (!readsRank(rule)) return Math.max(level, levelGate(rule)?.from ?? level);
        // Permanent training and increases are cumulative. Find the first qualifying
        // level without recalculating all twenty views for every edit.
        if (qualifies(source, rule, level)) return level;
        if (!qualifies(source, rule, PLAN_LEVEL)) return Infinity;
        let low = level, high = PLAN_LEVEL;
        while (high - low > 1) {
            const mid = Math.floor((high + low) / 2);
            if (qualifies(source, rule, mid)) high = mid;
            else low = mid;
        }
        return high;
    };
    const ofCopy = (row: CharacterFeat) => {
        const source = row.source === 'bonus' && row.grantedBy && getFeatById(row.grantedBy);
        if (!source) return row.level;
        const rule = parseGrantedItems(source).find(g => movesGrant(g) && resolveGrantedFeat(g.uuid)?.id === canonId(row.featId));
        const parent = rule && givers(feats, row)[0];
        return rule ? effective(source.id, rule, parent?.level ?? row.level) : row.level;
    };
    return { effective, ofCopy };
}

/**
 * Resolves the feat GrantItems of `feat` and adds them as 'bonus' feats tagged grantedBy feat.id.
 * - Only grants that resolve to a feat are added: actions, conditions (`quickened` of the L20 feats), spells and
 *   ancestry features are not feats, and an unanswered dynamic grant (`{item|flags...}`) is skipped.
 * - A feat granted twice by the same feat is added twice (Jotunborn Lore: two Additional Lore).
 * - An earlier or equal copy covers a new grant, unless the feat can be taken more than once (each
 *   source gives its own copy): then it is left out only when the grant forbids a duplicate or fixes a pick already held.
 * - Bonus feats granted by the replaced feat are removed; the feat's own previous grants are reused (they keep
 *   their choices) when they are granted again.
 */
export function applyGrantedFeats(
    character: Character,
    feats: CharacterFeat[],
    feat: LoadedFeat,
    grantedItems: FeatGrant[] | undefined,
    choices: Record<string, string> | undefined,
    level: number,
    slotType: CharacterFeat['slotType'],
    replacedFeatId: string | undefined,
    choiceParentId?: string
): CharacterFeat[] {
    const own = [feat.id, feat.rawId].filter((x): x is string => !!x);
    // The slot has already been overwritten. Resolve ownership on the original sheet while the old
    // entry (including its plan key and choices) is still there. Re-selecting the same feat reuses its grants.
    const previous = character.feats; // feats-grezzo: anche le concessioni dei livelli futuri seguono la voce sostituita
    const replaced = replacedFeatId && !own.includes(replacedFeatId)
        ? previous.find(f => f.featId === replacedFeatId && !feats.includes(f)) : undefined;
    const dropped = replaced ? [replaced, ...collectGrantedFeats(getOwnedFeatEntries(character, previous), [replaced])] : [];
    const remaining = dropped.length ? feats.filter(f => !dropped.includes(f)) : feats;
    const repeatable = isRepeatableFeat(feat);
    const copies = remaining.filter(f => getFeatById(f.featId) === feat);
    const separate = !repeatable && copies.length > 1;
    // A new slot cannot reclaim another copy's children, even at the same level.
    const isOwnGrant = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && own.includes(f.grantedBy)
        && (!separate || !!choiceParentId && f.choiceParentId === choiceParentId)
        && (!repeatable || f.level === level)
        && (!choiceParentId || f.choiceParentId === choiceParentId || (!repeatable && !f.choiceParentId));
    if (!grantedItems || grantedItems.length === 0) {
        return keepSharedGrants(character, dropped, remaining);
    }

    const pool = remaining.filter(isOwnGrant);
    const base = remaining.filter(f => !isOwnGrant(f));
    const parent = copies.find(f => choiceParentId ? f.planChoiceId === choiceParentId : f.level === level && f.slotType === slotType);
    const view = separate && parent ? branchFor(base, parent) : base;
    const added = proposeGrants(character, view, feat, grantedItems, choices, level, slotType, choiceParentId,
        pool, grantLevels(character, separate ? view : remaining));
    // Changing a plan choice can drop a child without replacing the parent. Only unreused children leave.
    const descendants = pool.length ? collectGrantedFeats(getOwnedFeatEntries(character, remaining), pool) : [];
    const selected = replacedFeatId && base.find(f => own.includes(f.featId) && f.level === level
        && f.slotType === slotType && (!choiceParentId || f.planChoiceId === choiceParentId));
    return keepSharedGrants(character, [...dropped, ...pool, ...descendants],
        base.filter(f => !descendants.includes(f)), added, selected || undefined);
}

/** During removal the caller ranks all proposals together on the full plan. */
function proposeGrants(
    character: Character, base: CharacterFeat[], feat: LoadedFeat, grantedItems: FeatGrant[],
    choices: Record<string, string> | undefined, level: number, slotType: CharacterFeat['slotType'],
    choiceParentId: string | undefined, pool: CharacterFeat[], pick?: ReturnType<typeof grantLevels>,
) {
    const added: CharacterFeat[] = [];
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    for (const granted of grantedItems) {
        if (granted.type !== 'feat') continue; // spells / items: no feat entry (spells: see Batch 7)
        const rankRequired = readsRank(granted);
        const gate = rankRequired ? undefined : levelGate(granted);
        // «If you already have…» is read at the source's level, whatever level the sheet is open at
        const condition = gate ? gate.rest : granted.predicate;
        if (!rankRequired && condition !== undefined) {
            facts ??= buildSheetFacts({ ...character, level, feats: base });
            if (evaluateSheetPredicate(condition, facts) !== 'pass') continue;
        }
        let uuid = granted.uuid;
        const dyn = DYNAMIC_REF.exec(uuid);
        if (dyn) {
            const [flag, ...props] = dyn[1].split('.');
            const key = choices ? Object.keys(choices).find(k => k === flag || k.includes(`_${flag}_`)) : undefined;
            let value: unknown = key ? choices![key] : undefined;
            if (props.length > 0 && typeof value === 'string' && value.startsWith('{')) {
                try { value = JSON.parse(value); } catch { value = undefined; }
                for (const prop of props) value = value && typeof value === 'object' ? (value as Record<string, unknown>)[prop] : undefined;
            }
            if (typeof value !== 'string') continue; // unanswered choice: nothing to grant yet
            uuid = value;
        }
        const grantedFeat = resolveGrantedFeat(uuid);
        if (!grantedFeat || grantedFeat.id === feat.id) continue;
        const featId = grantedFeat.id;
        // Additional Lore granted for a fixed Lore (Eagle Knight: Politics) carries that Lore: nothing to ask the player
        const fixedLore = featId === 'additional-lore' && !granted.preselectChoices ? fixedGrantedLore(feat.id) : undefined;
        // Domain Initiate granted by Basic Dogma carries the domain picked with it
        const grantedDomainKey = featId === 'domain-initiate' && choices
            ? Object.keys(choices).find(k => k.includes('_domainInitiate_'))
            : undefined;
        const grantedDomain = grantedDomainKey ? choices![grantedDomainKey] : undefined;
        let preset = grantedDomain ? { domain: grantedDomain } : fixedLore ? { lore: fixedLore } : granted.preselectChoices;
        // Two grants of one feat with different fixed picks (Hellbreaker: two Additional Lore): each takes back its own copy,
        // never the one the other fixes
        const claimed = (f: CharacterFeat) => grantedItems.some(o => o !== granted && o.uuid === granted.uuid && !!o.preselectChoices && holdsChoices(f, featId, o.preselectChoices));
        const matches = (f: CharacterFeat) => f.featId === featId || f.featId === grantedFeat.rawId;
        const mine = preset ? pool.findIndex(f => matches(f) && holdsChoices(f, featId, preset!)) : -1;
        const reuse = mine >= 0 ? mine : pool.findIndex(f => matches(f) && !claimed(f));
        const start = pick && rankRequired ? pick.effective(feat.id, granted, level) : Math.max(level, gate?.from ?? level);
        if (start === Infinity) continue;

        // Copies from other sources. A Domain Initiate tied to another feat's restricted domain does not count
        const repeatable = isRepeatableFeat(grantedFeat);
        // On replay compare fixed Lore grants together, including already saved higher copies.
        // The queue checks their coverage in level order, just as for non-repeatable grants.
        const compareNow = pick || (repeatable && !(featId === 'additional-lore' && preset?.lore && granted.allowDuplicate !== false));
        const elsewhere = compareNow ? base.filter(f => matches(f) && !isDomainInitiateFromFeat(f)
            && covers(character, base, f, start, pick?.ofCopy(f))) : [];
        if (elsewhere.length > 0) {
            if (!repeatable) continue;
            if (granted.allowDuplicate === false) continue;
            const fixedPick = preset;
            if (reuse < 0 && fixedPick && elsewhere.some(f => holdsChoices(f, featId, fixedPick))) {
                if (!PICKS_ANOTHER_WHEN_HELD.has(feat.id)) continue;
                preset = undefined;
            }
        }

        if (reuse >= 0) {
            const saved = pool.splice(reuse, 1)[0];
            const old = (rankRequired || gate) && start !== saved.level ? { ...saved, level: start } : saved;
            // An old copy left empty takes the Lore this grant fixes (Eagle Knight, or Hellbreaker's two)
            const lorePreset = featId === 'additional-lore' && !hasChoices(old) ? preset : undefined;
            added.push(lorePreset ? { ...old, choices: presetChoices(grantedFeat, lorePreset), choiceMap: lorePreset } : old);
            continue;
        }
        added.push({
            featId,
            level: start,
            source: 'bonus',
            slotType,
            grantedBy: feat.id, // Track the source feat (removed with it)
            ...(choiceParentId ? { choiceParentId } : {}),
            ...(preset ? { choices: presetChoices(grantedFeat, preset), choiceMap: preset } : {}),
        });
    }
    return added;
}

type GrantParent = Pick<CharacterFeat, 'level' | 'slotType' | 'choiceParentId'> & { grantedBy: string };

export function withGrantParent(f: CharacterFeat, to: GrantParent): CharacterFeat {
    const { choiceParentId: _old, ...rest } = f;
    // This is a confirmed transfer of the same child. A newly granted copy must start fresh.
    // Both innate uses and spent Focus Points distinguish repeatable grants by their original slot.
    if ((f.level !== to.level || f.slotType !== to.slotType) && isRepeatableFeatId(f.featId)) {
        rest.innateOrigin = innateFeatOrigin(f);
    }
    return { ...rest, grantedBy: to.grantedBy, level: to.level, slotType: to.slotType, ...(to.choiceParentId ? { choiceParentId: to.choiceParentId } : {}) };
}

/** Replay one source without its own grants, including choices saved by position. */
export function grantsOf(character: Character, feats: CharacterFeat[], parent: CharacterFeat, def: LoadedFeat, rules: GrantedItem[]) {
    if (!rules.length) return [];
    const own = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && canonId(f.grantedBy) === def.id;
    const base = feats.filter(f => !own(f));
    const others = parent.planChoiceId || parent.choiceParentId ? branchFor(base, parent) : base;
    const choices = { ...parent.choiceMap };
    for (const rule of rules) {
        const flag = grantedChoiceFlag(rule.uuid);
        const value = flag && getFeatChoiceValue(parent, def, flag);
        if (flag && value !== undefined) choices[flag] = value;
    }
    const view = { ...character, level: Math.max(character.level, parent.level) };
    return proposeGrants(view, others, def, rules, choices, parent.level, parent.slotType, parent.planChoiceId, []);
}

/** Match a parent's copies by fixed answer before using position (Hellbreaker may already own
 * just the SECOND Lore). An answer the player changed still consumes one of that parent's grants. */
function matchCopies<T extends Pick<CharacterFeat, 'featId' | 'choiceMap'>>(grants: T[], copies: CharacterFeat[]) {
    const matches = new Map<T, CharacterFeat>();
    const take = (grant: T, index: number) => {
        if (index >= 0) matches.set(grant, copies.splice(index, 1)[0]);
    };
    for (const grant of grants) {
        const preset = grant.choiceMap;
        if (preset) take(grant, copies.findIndex(f => holdsChoices(f, grant.featId, preset)));
    }
    for (const grant of grants) if (!matches.has(grant) && copies.length) take(grant, 0);
    return matches;
}

/**
 * Only rows that lost their parent can move. Rank possible replacements by effective level,
 * then highest source level. An existing grant wins ties and never needs to be rewritten.
 * Repeatable copies belong to their own parent. Only that same parent can carry their answers
 * along when it moves. Start from survivors so a deleted cycle cannot revive itself.
 */
function restoreSharedGrants(character: Character, survivors: CharacterFeat[], candidates: CharacterFeat[], replacements: CharacterFeat[] = [], selected?: CharacterFeat) {
    const restored = new Map<CharacterFeat, CharacterFeat>();
    const extra: CharacterFeat[] = [];
    // Suspended rows stay in the caller's plan. They neither grant nor cover a replacement.
    survivors = getOwnedFeatEntries(character, survivors);
    const all = [...survivors, ...candidates];
    const held = new Set(survivors.filter(f => f.source === 'bonus' && f.grantedBy));
    const current = [...survivors];
    const levels = grantLevels(character, survivors);
    const wanted = new Set(candidates.map(f => canonId(f.featId)));
    const pending: {
        parent: CharacterFeat; children: CharacterFeat[]; rules: GrantedItem[];
        key: string; grants: CharacterFeat[]; effective: number;
    }[] = [];
    const enqueue = (parent: CharacterFeat, previous?: CharacterFeat) => {
        const def = getFeatById(parent.featId);
        if (!def) return;
        const rules = featGrants(def);
        // The replacement already checked the surviving plan.
        const proposed = parent === selected ? [...replacements] : grantsOf(character, current, parent, def, rules);
        // A saved chain can include grants outside the parser. Keep those links too, but
        // never override a rule that was skipped (predicate, or a lower-level source).
        const children = previous ? candidates.filter(f => !restored.has(f) && f.source === 'bonus'
            && f.grantedBy && givers(all, f).includes(previous)) : [];
        for (const child of children) {
            const key = canonId(child.featId);
            if (!rules.some(r => grantedChoiceFlag(r.uuid) || resolveGrantedFeat(r.uuid)?.id === key)) {
                proposed.push({ ...child, featId: key, level: parent.level });
            }
        }
        for (const key of new Set(proposed.map(g => g.featId))) {
            if (!wanted.has(key)) continue;
            const copies = proposed.filter(g => g.featId === key);
            const effective = levels.ofCopy(copies[0]);
            const grants = copies.map(g => g.level === effective ? g : { ...g, level: effective });
            if (effective !== Infinity) pending.push({ parent, children, rules, key, grants, effective });
        }
    };
    for (const parent of survivors) enqueue(parent);
    while (pending.length && restored.size < candidates.length) {
        // When both levels match, prefer a survivor over the new pick, as when clearing the slot first.
        pending.sort((a, b) => a.effective - b.effective
            || b.parent.level - a.parent.level
            || Number(a.parent === selected) - Number(b.parent === selected));
        const { parent, children, rules, key, grants, effective } = pending.shift()!;
        const removed = candidates.filter(f => canonId(f.featId) === key && !restored.has(f));
        if (!removed.length) continue;
        const target = getFeatById(key);
        const repeatable = target && isRepeatableFeat(target);
        if (!repeatable && current.some(f => canonId(f.featId) === key && !isDomainInitiateFromFeat(f)
            && covers(character, current, f, effective, levels.ofCopy(f)))) continue;
        const owned = [...held].filter(f => canonId(f.featId) === key && givers(current, f).includes(parent));
        const existing = matchCopies(grants, owned);
        for (const entry of existing.values()) held.delete(entry);
        const missing = grants.filter(g => !existing.has(g));
        const moving = matchCopies(missing, children.filter(f => canonId(f.featId) === key));
        for (const grant of missing) {
            let entry = moving.get(grant);
            // Only a child matched to this very parent can carry a repeatable pick along.
            // A blank child belongs to that parent too (Enigma's Knowledge).
            if (!entry && repeatable) {
                // A fixed pick or a no-duplicates rule can be covered even by a manual copy.
                // Ordinary independent grants missing in old saves are rebuilt only for direct picks.
                const fixed = grant.choiceMap;
                const blocked = rules.some(r => r.allowDuplicate === false && resolveGrantedFeat(r.uuid)?.id === key);
                if (current.some(f => canonId(f.featId) === key && (blocked || fixed && holdsChoices(f, key, fixed))
                    && covers(character, current, f, effective))) continue;
                const covered = removed.find(f => !restored.has(f) && (blocked || fixed && holdsChoices(f, key, fixed)));
                if (covered) restored.set(covered, grant);
                else if (parent.source !== 'bonus' && removed.some(f => f.source === 'bonus')) extra.push(grant);
                else continue;
                current.push(grant);
                continue;
            }
            // A surviving sibling already owns its own answers. Only restore
            // an uncovered grant if its original source really went away.
            entry ??= removed.find(f => !restored.has(f));
            let row = grant;
            if (entry) {
                const { customSlot: _custom, customSlotId: _slot, choiceParentId: _old, dedicationSlotConflict: _conflict, ...saved } = entry;
                row = moving.has(grant) ? withGrantParent(entry, {
                    grantedBy: canonId(parent.featId), level: effective, slotType: parent.slotType, choiceParentId: parent.planChoiceId ?? parent.choiceParentId,
                }) : { ...saved, ...grant };
                restored.set(entry, row);
            } else extra.push(row);
            current.push(row);
            if (entry) enqueue(row, entry);
        }
    }
    // A lower third source can return when the winning branch leaves. The
    // surviving branch would never have added a second plain bonus then.
    const redundant = survivors.filter(f => f.source === 'bonus' && f.choiceParentId && f.grantedBy
        && !hasChoices(f) && !f.planChoiceId && !isRepeatableFeatId(f.featId)
        && wanted.has(canonId(f.grantedBy)) && [...restored.values(), ...extra].some(g =>
            canonId(g.featId) === canonId(f.featId) && g.level < f.level && covers(character, current, g, f.level)));
    return { restored, extra, redundant };
}

/** Remove the other copies and their descendants for predicates and choice menus.
 * Keep the original entries, so the plan can still address them by identity. */
export function branchFor(rows: CharacterFeat[], entry: CharacterFeat): CharacterFeat[] {
    const excluded = new Set<CharacterFeat>();
    const seen = new Set<CharacterFeat>();
    let current: CharacterFeat | undefined = entry;
    while (current && !seen.has(current)) {
        seen.add(current);
        const def = getFeatById(current.featId);
        if (def && !isRepeatableFeatId(current.featId) && !automaticSourceOf(current)) {
            for (const f of rows) {
                if (f !== current && getFeatById(f.featId) === def && !automaticSourceOf(f)) excluded.add(f);
            }
        }
        const key: string | undefined = current.choiceParentId;
        current = key ? rows.find(f => f.planChoiceId === key) : undefined;
    }
    if (!excluded.size) return rows;
    for (const child of grantsLeavingWith(rows, [...excluded])) excluded.add(child);
    return rows.filter(f => !excluded.has(f));
}

// Loaded definitions are immutable and replaced when the catalog changes.
const grantRules = new WeakMap<LoadedFeat, GrantedItem[]>();
function featGrants(def: LoadedFeat) {
    let rules = grantRules.get(def);
    if (!rules) grantRules.set(def, rules = parseGrantedItems(def).filter(r => r.type === 'feat'));
    return rules;
}
const grantsFeats = (def: LoadedFeat) => featGrants(def).length > 0;

/** Include future and unanswered rows. A choice can exist outside the parsed
 * ChoiceSets, and the same scope applies to the menus and to saved answers. */
export function copyGroups(rows: CharacterFeat[]) {
    const groups = new Map<LoadedFeat, CharacterFeat[]>();
    const shared = new Set<LoadedFeat>();
    let hasLinks = false;
    for (const f of rows) {
        if (f.planChoiceId?.startsWith('copy:') || f.choiceParentId?.startsWith('copy:')) hasLinks = true;
        const def = getFeatById(f.featId);
        if (!def) continue;
        const copies = groups.get(def);
        if (copies) {
            copies.push(f);
            if (copies.length === 2 && !isRepeatableFeatId(f.featId)) shared.add(def);
            if (copies.some(automaticSourceOf)) shared.delete(def);
        } else groups.set(def, [f]);
    }
    return { groups, shared, hasLinks };
}

/** Recover the ownership of old saves before applying any rule. Dynamic picks
 * identify their child even when an older version moved it to another level. */
export function linkCopies(rows: CharacterFeat[], edited?: CharacterFeat) {
    const { groups, shared, hasLinks } = copyGroups(rows);
    const editing = edited && getFeatById(edited.featId);
    if (!shared.size && !editing && !hasLinks) return { rows, shared };
    // Only the links created to distinguish duplicates are temporary. Keep all
    // pre-existing plan keys, including those created by an explicit edit.
    const changes = new Map<CharacterFeat, CharacterFeat>();
    const used = new Set(rows.map(f => f.planChoiceId));
    for (const f of rows) {
        if (f.planChoiceId?.startsWith('copy:') && (f === edited || !shared.has(getFeatById(f.featId)!))) {
            const { planChoiceId: _id, ...rest } = f;
            changes.set(f, rest);
        }
        if (f.choiceParentId?.startsWith('copy:') && !shared.has(getFeatById(f.grantedBy ?? '')!)) {
            const { choiceParentId: _id, ...rest } = changes.get(f) ?? f;
            changes.set(f, rest);
        }
    }
    const keyOf = (parent: CharacterFeat) => {
        const key = (changes.get(parent) ?? parent).planChoiceId;
        if (key) return key;
        const prefix = parent !== edited && shared.has(getFeatById(parent.featId)!) ? 'copy:' : '';
        const stem = `${prefix}${canonId(parent.featId)}:${parent.source}:${parent.level}`;
        let i = prefix ? 0 : rows.indexOf(parent);
        while (used.has(`${stem}:${i}`)) i++;
        const planChoiceId = `${stem}:${i}`;
        used.add(planChoiceId);
        changes.set(parent, { ...(changes.get(parent) ?? parent), planChoiceId });
        return planChoiceId;
    };
    // Only parents need a persistent link. A leaf must still be transferable
    // when an earlier source disappears.
    for (const def of shared) if (grantsFeats(def)) for (const parent of groups.get(def)!) keyOf(parent);
    if (edited) keyOf(edited);
    const assigned = new Map<string, number>();
    for (const child of rows) {
        if (child.source !== 'bonus' || !child.grantedBy) continue;
        const def = getFeatById(child.grantedBy);
        const parents = def && groups.get(def);
        if (!def || !parents || !shared.has(def) && (def !== editing || child.level !== edited?.level)) continue;
        const target = canonId(child.featId);
        const moved = featGrants(def).some(g => movesGrant(g) && resolveGrantedFeat(g.uuid)?.id === target);
        const chosen = parents.filter(f => picks(f, child.featId));
        const pool = chosen.length ? chosen : parents;
        const count = (p: CharacterFeat) => assigned.get(keyOf(p) + ':' + target) ?? 0;
        // Old saves can put both rows on the same level. Do not assign both
        // to one parent unless the rules actually grant multiple copies there.
        const slots = featGrants(def).filter(g => resolveGrantedFeat(g.uuid)?.id === target || grantedChoiceFlag(g.uuid)).length;
        const full = (p: CharacterFeat) => Number(count(p) >= slots);
        const parent = parents.find(p => child.choiceParentId && p.planChoiceId === child.choiceParentId)
            ?? [...pool].sort((a, b) => full(a) - full(b)
                // A free legacy row may say "class" even for an archetype slot.
                // Only a grant whose level can move makes the child's level unreliable.
                || (!moved ? Number(b.level === child.level) - Number(a.level === child.level) : 0)
                || Number(b.slotType === child.slotType) - Number(a.slotType === child.slotType) || count(a) - count(b))[0];
        const key = keyOf(parent);
        assigned.set(key + ':' + target, count(parent) + 1);
        // Class archetypes can also supply free rows with no planner slot.
        const slotType = child.slotType === undefined && parent.grantedBy?.startsWith('class-archetype:') ? undefined : parent.slotType;
        if (child.choiceParentId !== key || child.slotType !== slotType || !moved && child.level !== parent.level) {
            changes.set(child, withGrantParent(changes.get(child) ?? child, {
                grantedBy: def.id, choiceParentId: key, slotType, level: moved ? child.level : parent.level,
            }));
        }
    }
    return { shared, rows: changes.size ? rows.map(f => changes.get(f) ?? f) : rows };
}

/** Opening a sheet used to add again a grant it already had, when its level was another copy's (addMissingRepeatableGrants). Drops the
 * identical twins beyond the copies their source gives: never of a repeatable feat, nor a row that differs in anything.
 * Same object when there are none. */
export function dropRepeatedGrants(character: Character): Character {
    const rows = character.feats; // feats-grezzo: anche i doppioni sopra il livello
    const seen = new Map<string, number>();
    const feats = rows.filter(f => {
        const target = f.source === 'bonus' && f.grantedBy ? getFeatById(f.featId) : undefined;
        const source = target && !isRepeatableFeat(target) ? getFeatById(f.grantedBy!) : undefined;
        if (!target || !source) return true;
        const twin = JSON.stringify(Object.entries({ ...f, featId: target.id }).filter(([, value]) => value !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
        const count = (seen.get(twin) ?? 0) + 1;
        seen.set(twin, count);
        if (count === 1) return true;
        const given = featGrants(source).filter(g => grantedChoiceFlag(g.uuid) || resolveGrantedFeat(g.uuid)?.id === target.id).length;
        // Without a link the twins can be one for each copy of the source
        const sources = f.choiceParentId ? 1 : rows.filter(p => getFeatById(p.featId) === source).length;
        return !given || count <= given * Math.max(1, sources);
    });
    return feats.length < rows.length ? { ...character, feats } : character;
}

/** One slot per parsed position, including repeated flags. Extra plan choices
 * can have an indexed key without a ChoiceSet, or live only in choiceMap. */
function answerSlots(def: LoadedFeat, copies: CharacterFeat[]) {
    const parsed = parseFeatChoices(def);
    const slots = new Map<string, number>();
    parsed.forEach(({ flag }, i) => {
        if (!slots.has(flag)) slots.set(flag, i);
    });
    for (const copy of copies) for (const key of Object.keys(copy.choiceMap ?? {})) {
        if (slots.has(key)) continue;
        // Like getFeatChoiceValue, match the suffix even on old prefixes.
        const exact = parsed.findIndex(({ flag }, i) => key.endsWith(`_${flag}_${i}`));
        const bare = key.replace(/_\d+$/, '');
        const position = exact >= 0 ? exact : parsed.findIndex(({ flag }) =>
            key.endsWith('_' + flag) || bare.endsWith('_' + flag));
        if (position >= 0) {
            slots.set(key, position);
            continue;
        }
        // Additional skill and Lore slots follow the parsed choices.
        const prefix = [def.id, def.rawId].find(id => id && key.startsWith(id + '_'));
        if (!prefix) continue;
        const indexed = /^(.+)_(\d+)$/.exec(key.slice(prefix.length + 1));
        if (!indexed || Number(indexed[2]) < parsed.length) continue;
        slots.set(key, Number(indexed[2]));
        slots.set(indexed[1], Number(indexed[2]));
    }
    return slots;
}

function sameAnswer(a: string, b: string) {
    if (a === b) return true;
    const normalize = (value: string) => {
        const spell = getSpellById(value);
        return spell ? spellNameSlug(spell.name) : canonId(value);
    };
    return normalize(a) === normalize(b);
}

function copyAnswers(to: CharacterFeat, from: CharacterFeat): CharacterFeat {
    return { ...to, choices: from.choices?.slice(), choiceMap: from.choiceMap && { ...from.choiceMap } };
}

/** Match by slot and normalized value, but keep the recipient's spelling and
 * keys. The input order already breaks ties between equally complete copies. */
function completeAnswers(def: LoadedFeat, copies: CharacterFeat[], changes: Map<CharacterFeat, CharacterFeat>) {
    if (!copies.some(hasChoices)) return;
    const slots = answerSlots(def, copies);
    const answers = copies.flatMap(entry => {
        const values = new Map<number | string, string>();
        entry.choices?.forEach((value, i) => { if (value) values.set(i, value); });
        for (const [key, value] of Object.entries(entry.choiceMap ?? {})) {
            if (!value) continue;
            const slot = slots.get(key) ?? key;
            const previous = values.get(slot);
            // An ambiguous legacy row can neither give nor receive answers.
            if (previous && !sameAnswer(previous, value)) return [];
            values.set(slot, value);
        }
        return [{ entry, values }];
    });
    if (answers.length < 2) return;
    const source = answers.reduce((a, b) => b.values.size > a.values.size ? b : a);
    const from = source.entry;
    for (const { entry, values } of answers) {
        if (values.size >= source.values.size) continue;
        if (!values.size) {
            changes.set(entry, copyAnswers(entry, from));
            continue;
        }
        if (Array.from(values).some(([slot, value]) => {
            const other = source.values.get(slot);
            return !other || !sameAnswer(other, value);
        })) continue;
        const choices = entry.choices?.slice() ?? [];
        from.choices?.forEach((value, i) => { if (value && !values.has(i)) choices[i] = value; });
        const choiceMap = { ...entry.choiceMap };
        for (const [key, value] of Object.entries(from.choiceMap ?? {})) {
            if (value && !values.has(slots.get(key) ?? key)) choiceMap[key] = value;
        }
        // A saved empty indexed alias takes precedence over a newly filled bare flag.
        for (const [key, value] of Object.entries(choiceMap)) {
            const slot = slots.get(key) ?? key;
            if (!value && !values.has(slot) && source.values.has(slot)) choiceMap[key] = source.values.get(slot)!;
        }
        changes.set(entry, { ...entry, choices: choices.length ? choices : entry.choices, choiceMap });
    }
}

/** The box answered the way a new grant writes it (bare flag), without the other aliases of the same box */
function withAnswer(entry: CharacterFeat, def: LoadedFeat, flag: string, value: string): CharacterFeat {
    const choiceMap = Object.fromEntries(Object.entries(entry.choiceMap ?? {}).filter(([key]) => !isAnswerKey(key, flag)));
    choiceMap[flag] = value;
    const at = parseFeatChoices(def).findIndex(c => c.flag === flag);
    const choices = entry.choices?.slice() ?? [];
    if (at >= 0) {
        while (choices.length < at) choices.push('');
        choices[at] = value;
    }
    return { ...entry, choices, choiceMap };
}

/** A pick the granting feat fixes (`preselectChoices`: Runtsage «must select goblin») beats an empty box, and one that holds
 * what another copy answered, before any inheritance. Any other value stays the player's, like the other boxes. A repeatable
 * feat only gets its empty boxes (a Lore written by hand). A lone copy is left as saved: its fixed pick is read when used,
 * and there is nothing to inherit. Heritage and background picks: ensureOriginFeatPresets. */
function restoreFixedAnswers(character: Character, rows: CharacterFeat[]): CharacterFeat[] {
    const owned = getOwnedFeatEntries(character, rows);
    const parents = new Map<LoadedFeat, number>();
    for (const f of owned) {
        const def = getFeatById(f.featId);
        if (def && featGrants(def).some(g => g.preselectChoices)) parents.set(def, (parents.get(def) ?? 0) + 1);
    }
    const changes = new Map<CharacterFeat, CharacterFeat>();
    for (const [def, count] of parents) {
        const fixed = featGrants(def).flatMap(g => {
            const target = g.preselectChoices && resolveGrantedFeat(g.uuid);
            return target ? [{ target, preset: g.preselectChoices! }] : [];
        });
        for (const target of new Set(fixed.map(s => s.target))) {
            const mine = fixed.filter(s => s.target === target).map(s => ({ featId: target.id, choiceMap: s.preset }));
            const copies = owned.filter(f => getFeatById(f.featId) === target);
            if (copies.length < 2) continue;
            const children = copies.filter(f => f.source === 'bonus' && !!f.grantedBy && canonId(f.grantedBy) === def.id);
            // Each copy of the granting feat answers its own boxes: matched all together, one could take another's pick
            const branches = new Map<string, CharacterFeat[]>();
            for (const child of children) {
                const key = count > 1 ? child.choiceParentId ?? '' : '';
                branches.set(key, [...branches.get(key) ?? [], child]);
            }
            const matched = [...branches.values()].flatMap(branch => [...matchCopies(mine.map(s => ({ ...s })), branch)]);
            for (const [slot, child] of matched) {
                let row = child;
                for (const [flag, value] of Object.entries(slot.choiceMap)) {
                    // A template («the chosen skill») is not a value: nothing to write
                    if (value.includes('{')) continue;
                    const held = getFeatChoiceValue(child, target, flag);
                    const elsewhere = (test: (f: CharacterFeat) => boolean) => copies.some(f => f !== child && test(f));
                    if (held) {
                        if (sameAnswer(held, value) || isRepeatableFeat(target)
                            || !elsewhere(f => sameAnswer(getFeatChoiceValue(f, target, flag) ?? '', held))) continue;
                    } else if (PICKS_ANOTHER_WHEN_HELD.has(def.id) && elsewhere(f => holdsChoices(f, target.id, slot.choiceMap))) continue;
                    row = withAnswer(row, target, flag, value);
                }
                if (row !== child) changes.set(child, row);
            }
        }
    }
    return changes.size ? rows.map(f => changes.get(f) ?? f) : rows;
}

/** Complete compatible answers from the most complete copy.
 * Match siblings by fixed pick first and otherwise in their grant order. */
function inheritAnswers(character: Character, rows: CharacterFeat[], shared: Set<LoadedFeat>) {
    if (!shared.size) return rows;
    const effective = getEffectiveFeats({ ...character, feats: rows });
    // Future picks in enabled slots still precede parked ones when opening at level 1.
    const active = getFeatsInPlay({ ...character, feats: rows, level: 20 });
    const owned = getOwnedFeatEntries(character, rows);
    const priority = (f: CharacterFeat) => effective.includes(f) ? 0 : active.includes(f) ? 1 : 2;
    const changes = new Map<CharacterFeat, CharacterFeat>();
    // Repeatable children still correspond only within a matching grant slot.
    const inheritEmptyChild = (copies: CharacterFeat[]) => {
        const from = copies.find(hasChoices);
        if (!from) return;
        for (const to of copies) if (!hasChoices(to)) {
            changes.set(to, copyAnswers(to, from));
        }
    };
    for (const def of shared) {
        const parents = owned.filter(f => getFeatById(f.featId) === def)
            .sort((a, b) => priority(a) - priority(b) || a.level - b.level || Number(!!b.grantedBy) - Number(!!a.grantedBy));
        if (parents.length < 2) continue;
        completeAnswers(def, parents, changes);
        // A dedicated system (Domain Initiate) may also have linked children
        // without a generic GrantItem. Never match two missing keys.
        const children = parents.map(p => p.planChoiceId ? owned.filter(f => f.choiceParentId === p.planChoiceId) : []);
        for (const id of new Set(children.flat().map(f => canonId(f.featId)))) {
            // A non-repeatable child has its own group. Do not overwrite that
            // group's decision with an answer from a subset of its parents.
            if (shared.has(getFeatById(id)!)) continue;
            const siblings = children.map(branch => branch.filter(f => canonId(f.featId) === id));
            const slots = featGrants(def).filter(g => resolveGrantedFeat(g.uuid)?.id === id)
                .map(g => ({ featId: id, choiceMap: g.preselectChoices }));
            // Dynamic grants have no fixed target in the definition.
            const count = Math.max(...siblings.map(group => group.length));
            while (slots.length < count) slots.push({ featId: id, choiceMap: undefined });
            const matches = siblings.map(group => matchCopies(slots, group));
            for (const slot of slots) inheritEmptyChild(matches.flatMap(m => m.get(slot) ?? []));
        }
    }
    return changes.size ? rows.map(f => changes.get(f) ?? f) : rows;
}

/** Fixed picks and inheritance until nothing moves: an inherited answer can be the one that sends a granted copy back to its fixed
 * pick, and a restored one can free the next. A box is filled once and restored once, so it ends by itself: the limit is a guard. */
function settleAnswers(character: Character, rows: CharacterFeat[], shared: Set<LoadedFeat>): CharacterFeat[] {
    for (let round = 0; round < 8; round++) {
        const next = inheritAnswers(character, restoreFixedAnswers(character, rows), shared);
        if (next === rows) break;
        rows = next;
    }
    return rows;
}

/** A pick granted only to who already has another feat («If you already have the Qi Spells feat, you can instead choose…») */
const grantsAlternatives = (def: LoadedFeat) => featGrants(def).some(g => grantedChoiceFlag(g.uuid) && /"feat:/.test(JSON.stringify(g.predicate ?? '')));

/** The two alternatives of such a feat never stay together: the other source can come or go after the feat was taken.
 * The answer stays saved on the feat, so the pick is back with the source. «You can instead»: until the pick is made the granted
 * feat stays, with its own answers. Same rows when nothing changes. */
function swapAlternativeGrants(character: Character, rows: CharacterFeat[]): CharacterFeat[] {
    for (const parent of getOwnedFeatEntries(character, rows)) {
        const def = getFeatById(parent.featId);
        if (!def || !grantsAlternatives(def)) continue;
        const owned = getOwnedFeatEntries(character, rows);
        // A minimal save can lack both grants. Rebuild an earlier unconditional
        // source (Student of Perfection) before asking «already has Qi Spells?».
        // A grant already saved on Jalmeri keeps its answers until the player swaps it.
        for (const rule of featGrants(def)) {
            if (rule.allowDuplicate !== false) continue;
            const target = resolveGrantedFeat(rule.uuid);
            if (!target || !isRepeatableFeat(target) || owned.some(f => f.level <= parent.level && canonId(f.featId) === target.id)) continue;
            for (const other of owned) {
                if (other.level > parent.level) continue;
                const source = getFeatById(other.featId);
                if (!source || source === def) continue;
                const fixed = featGrants(source).filter(g => !g.predicate && resolveGrantedFeat(g.uuid) === target);
                if (!fixed.length) continue;
                const restored = grantsOf(character, owned, other, source, fixed);
                if (!restored.length) continue;
                rows = [...rows, ...restored];
                owned.push(...restored);
                break;
            }
        }
        // Only exchange the fixed grant and the saved alternative. Older sheets can
        // also link other grants (with their own descendants and spent uses) to this parent.
        const rules = featGrants(def);
        const alternatives = rules.map(rule => {
            const flag = grantedChoiceFlag(rule.uuid);
            return resolveGrantedFeat(flag ? getFeatChoiceValue(parent, def, flag) : rule.uuid)?.id;
        });
        const stale = rows.filter(f => f.source === 'bonus' && !!f.grantedBy && canonId(f.grantedBy) === def.id
            && alternatives.includes(canonId(f.featId)) && givers(rows, f).includes(parent));
        const proposed = grantsOf(character, owned, parent, def, rules);
        if (!proposed.length) continue;
        const otherSources = owned.filter(f => !stale.includes(f));
        const added = proposed.filter(grant => {
            // An earlier source can return after the fixed feat has been granted.
            // In that case retire our copy as well as avoiding a new duplicate.
            if (!isRepeatableFeatId(grant.featId) && otherSources.some(f =>
                canonId(f.featId) === grant.featId && covers(character, otherSources, f, grant.level))) return false;
            const held = stale.findIndex(f => canonId(f.featId) === grant.featId);
            if (held >= 0) stale.splice(held, 1);
            return held < 0;
        });
        if (!stale.length && !added.length) continue;
        const leaving = new Set([...stale, ...grantsLeavingWith(rows, stale)]);
        rows = [...rows.filter(f => !leaving.has(f)), ...added];
    }
    return rows;
}

/** Reconcile the complete plan after the automatic sources have been rebuilt.
 * Every added entry can itself supply a grant. Never follow a link back to its
 * own ancestor, even for repeatable feats or malformed saved answers. */
export function completeFeatGrants(character: Character, previous: CharacterFeat[]): Character {
    let rows = character.feats; // feats-grezzo: completa anche le concessioni dei livelli futuri
    // When an origin goes away its own entry may already be gone. Only retire links
    // whose parent actually left, not unrecognised grants from legacy sheets.
    const lost = previous.filter(f => f.grantedBy && !rows.includes(f)
        && !rows.some(r => canonId(r.featId) === canonId(f.featId) && r.grantedBy === f.grantedBy));
    if (lost.length) {
        const children = grantsLeavingWith(previous, lost).filter(f => rows.includes(f));
        rows = keepSharedGrants(character, [...lost, ...children], rows.filter(f => !children.includes(f)));
    }

    let linked = linkCopies(rows);
    const swapped = swapAlternativeGrants(character, linked.rows);
    if (swapped !== linked.rows) linked = linkCopies(swapped);
    rows = settleAnswers(character, linked.rows, linked.shared);
    const sources = getOwnedFeatEntries(character, rows);
    // Replay direct picks too when another copy could have hidden their grant at selection.
    const hiddenAt = (id: string, level: number) => sources.some(f => f.level <= level && canonId(f.featId) === id
        && !covers(character, sources, f, level));
    const movedTargets = new Set<string>();
    for (const entry of sources) {
        const def = getFeatById(entry.featId);
        if (!def) continue;
        for (const rule of featGrants(def)) {
            const target = movesGrant(rule) && resolveGrantedFeat(rule.uuid);
            if (target) movedTargets.add(target.id);
        }
    }
    const levels = grantLevels(character, sources);
    const counted = new Set<CharacterFeat>();
    const pending: { parent: CharacterFeat; grant: CharacterFeat; old?: CharacterFeat; conditional: boolean }[] = [];
    const ancestors = new Map<CharacterFeat, Set<string>>();
    const enqueue = (parent: CharacterFeat) => {
        const def = getFeatById(parent.featId);
        if (!def) return;
        const rules = featGrants(def);
        if (!rules.length) return;
        // A direct pick owns its original grants. Replay only descendants, fixed
        // answers and the competing sources of grants whose level can move.
        if (!linked.shared.has(def) && !parent.grantedBy && parent.source !== 'bonus' && parent.source !== 'heritage'
            && !rules.some(r => {
                if (r.preselectChoices?.lore || def.id === 'woodworker') return true;
                const flag = grantedChoiceFlag(r.uuid);
                if (flag && movedTargets.size) return true;
                const target = resolveGrantedFeat(flag ? getFeatChoiceValue(parent, def, flag) : r.uuid);
                return target && (movedTargets.has(target.id) || !isRepeatableFeat(target) && grantsFeats(target)
                    && sources.some(f => getFeatById(f.featId) === target && f.grantedBy !== def.id) || !isRepeatableFeat(target) && hiddenAt(target.id, parent.level));
            })
            && !fixedGrantedLore(def.id)) return;
        const proposed = grantsOf(character, sources, parent, def, rules);
        const own = sources.filter(f => f.source === 'bonus' && !!f.grantedBy && canonId(f.grantedBy) === def.id
            && !counted.has(f) && (givers(sources, f).includes(parent)
                // An earlier copy of the granting feat now supplies the same fixed Lore.
                || !linked.shared.has(def) && f.level > parent.level && canonId(f.featId) === 'additional-lore'
                    && proposed.some(g => g.choiceMap?.lore && holdsChoices(f, g.featId, g.choiceMap))));
        for (const key of new Set(proposed.map(g => g.featId))) {
            const copies = proposed.filter(g => g.featId === key);
            const existing = matchCopies(copies, own.filter(f => canonId(f.featId) === key));
            const rule = rules.find(r => movesGrant(r) && resolveGrantedFeat(r.uuid)?.id === key);
            const ranks = rule && linked.shared.has(def) ? grantLevels(character, branchFor(sources, parent)) : levels;
            const start = rule ? ranks.effective(def.id, rule, parent.level) : parent.level;
            for (const grant of copies) {
                const old = existing.get(grant);
                // Untagged legacy bonuses can be claimed by more than one Dedication.
                // completeLegacyGrants resolves those together after the migration.
                if (!old && key === 'additional-lore' && sources.some(f => f.source === 'bonus' && !f.grantedBy
                    && f.level === grant.level && canonId(f.featId) === key && !f.choices?.[0])) continue;
                if (old) counted.add(old);
                pending.push({ parent, grant: { ...grant, level: start }, old, conditional: !!rule });
            }
        }
    };
    for (const parent of [...sources].sort((a, b) => a.level - b.level)) enqueue(parent);
    const removed = new Set<CharacterFeat>();
    const replaced = new Map<CharacterFeat, CharacterFeat>();
    const added: CharacterFeat[] = [];
    // Re-evaluate the grants whose level can move before testing coverage. A former
    // level-1 grant cannot hide a real level-1 source after its rank moved to 7.
    for (const { conditional, old } of pending) if (conditional && old) removed.add(old);
    const held = sources.filter(f => !removed.has(f));
    while (pending.length) {
        pending.sort((a, b) => a.grant.level - b.grant.level || Number(!!b.old) - Number(!!a.old)
            || Number(a.conditional) - Number(b.conditional));
        const { parent, grant, old, conditional } = pending.shift()!;
        const key = grant.featId;
        if (grant.level === Infinity) continue;
        const fixed = grant.choiceMap;
        const repeatable = isRepeatableFeat(getFeatById(key)!);
        const independent = linked.shared.has(getFeatById(parent.featId)!);
        // A legacy answer consumes its own grant, even if another source already
        // covers the proposed Lore. Never discard it or replace it with the preset.
        const answeredLore = key === 'additional-lore' && old && hasChoices(old);
        if (!independent && old && fixed && key === 'additional-lore' && (!answeredLore || holdsChoices(old, key, fixed)) && held.some(f => f !== old && f.source === 'bonus'
            && canonId(f.featId) === key && f.level < old.level && holdsChoices(f, key, fixed)
            && (f.grantedBy === old.grantedBy || isPresetGrantedLore(f.grantedBy, fixed.lore))
            && covers(character, held, f, grant.level))) {
            removed.add(old);
            continue;
        }
        if (!old && !independent && (repeatable || !grantsFeats(getFeatById(key)!))) {
            if (held.some(f => canonId(f.featId) === key && !isDomainInitiateFromFeat(f)
                && covers(character, held, f, grant.level)
                && (repeatable ? fixed && holdsChoices(f, key, fixed)
                    : f.level <= grant.level && (f.grantedBy !== grant.grantedBy || f.level !== grant.level || f.slotType !== grant.slotType)))) continue;
        }
        if (!old && independent && !repeatable && held.some(f => f.grantedBy !== grant.grantedBy
            && canonId(f.featId) === key && covers(character, held, f, grant.level))) continue;
        if (old) {
            removed.delete(old);
            let row = conditional && old.level !== grant.level ? { ...old, level: grant.level } : old;
            if (key === 'additional-lore' && fixed && old.level > grant.level) {
                row = withGrantParent(old, { ...grant, grantedBy: grant.grantedBy! });
            }
            if (fixed && ((key === 'additional-lore' && !answeredLore) || grant.grantedBy === 'woodworker')
                && (row.choices?.[0] !== grant.choices?.[0] || Object.entries(fixed).some(([k, v]) => row.choiceMap?.[k] !== v))) {
                row = { ...row, choiceMap: fixed, choices: grant.choices };
            }
            if (row !== old) replaced.set(old, row);
            if (conditional) held.push(row);
            continue;
        }
        const path = new Set(ancestors.get(parent)).add(canonId(parent.featId));
        if (path.has(key)) continue;
        ancestors.set(grant, path);
        added.push(grant);
        held.push(grant);
        sources.push(grant);
        enqueue(grant);
    }
    // feats-grezzo: confronto di identità con il piano completo, incluse le voci sospese
    if (!added.length && !removed.size && !replaced.size && rows === character.feats) return character;
    const next = [...rows.filter(f => !removed.has(f)).map(f => replaced.get(f) ?? f), ...added];
    // A replayed legacy grant may create a new family. Revisit only when a
    // previously unique parent has actually become shared.
    const expanded = added.some(g => {
        const def = getFeatById(g.featId)!;
        return !linked.shared.has(def) && !isRepeatableFeatId(g.featId) && grantsFeats(def)
            && next.some(f => f !== g && getFeatById(f.featId) === def && !automaticSourceOf(f));
    });
    if (expanded) return completeFeatGrants({ ...character, feats: next }, next);
    const final = added.length ? linkCopies(next) : { rows: next, shared: linked.shared };
    return { ...character, feats: settleAnswers(character, final.rows, final.shared) };
}

function keepSharedGrants(character: Character, dropped: CharacterFeat[], base: CharacterFeat[], added: CharacterFeat[] = [], selected?: CharacterFeat): CharacterFeat[] {
    if (!dropped.length) return added.length ? [...base, ...added] : base;
    // The replacement itself may give the very same child. Use that grant to move the old entry
    // and its chain instead of letting an empty new copy hide them from the other survivors.
    const replacements = added.filter(g => {
        const def = getFeatById(g.featId);
        return def && !isRepeatableFeat(def) && dropped.some(f => canonId(f.featId) === def.id);
    });
    const result = added.length ? [...base, ...added.filter(f => !replacements.includes(f))] : base;
    const { restored, extra, redundant } = restoreSharedGrants(character, result, dropped, replacements, selected);
    return [...result.filter(f => !redundant.includes(f)), ...restored.values(), ...extra];
}

/** One removal plan for the commands and their previews. The slot is always freed, even if a bonus
 * entry takes the place of the removed pick. Keep untouched rows in their original order. */
export function planGrantedFeatRemoval(character: Character, roots: CharacterFeat[]) {
    const feats = character.feats; // feats-grezzo: rimozione esplicita nella lista completa del piano
    const children = collectGrantedFeats(getOwnedFeatEntries(character), roots);
    const candidates = new Set([...roots, ...children]);
    const survivors = feats.filter(f => !candidates.has(f));
    const { restored, extra, redundant } = restoreSharedGrants(character, survivors, feats.filter(f => candidates.has(f)));
    for (const f of redundant) candidates.add(f);
    const remaining = feats.flatMap(f => restored.get(f) ?? (candidates.has(f) ? [] : [f]));
    return {
        feats: [...remaining, ...extra],
        removed: [...children.filter(f => !restored.has(f)), ...redundant],
        restored,
    };
}

/**
 * The bonus feats (`source: 'bonus'` + `grantedBy`) that go away with `roots`: granted by a root or, transitively, by a feat
 * they granted (A → B → C). `grantedBy` holds the slug while a feat picked from the list is stored under its Foundry _id, so
 * the match goes through every alias of each removed feat. Roots themselves are never returned.
 */
export function collectGrantedFeats(feats: CharacterFeat[], roots: CharacterFeat[]): CharacterFeat[] {
    // Older callers can pass a Dedication that has already left the sheet.
    return grantsLeavingWith(feats, roots, roots.filter(f => !feats.includes(f)).map(f => f.featId));
}
