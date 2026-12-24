/**
 * Which bonus feats a feat ENTRY of the sheet gave, for the removals. `grantedBy` holds only the granting feat's id, the same
 * for every copy of a repeatable feat: the copy is told apart by the plan key, then by level, slot type and pick.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import { entryHasChoices, resolveGrantedFeat } from './originGrants';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getFeatChoiceValue, parseFeatChoices, parseGrantedItems, type GrantedItem } from './featChoiceParsing';
import { fixedGrantedLore } from './grantedLore';
import { isDomainInitiateFromFeat } from './archetypeDomainFeats';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { isRepeatableFeat } from './repeatableFeat';
import { canonicalFeatId as canonId } from './backgroundOwnEntry';
import { recalculateSkills } from './recalcAbilitiesSkills';
import { withValidFeats } from './ignoredFeats';
import { applyCustomProficiencies, hasRepeatableCustomInnate } from './customEffects';
import { innateFeatOrigin } from './innateRows';
import { getOwnedFeatEntries, isInactiveSecondClassGrant } from './featSlotUsage';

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
    const fixed = isLore && entry.source === 'bonus' ? fixedGrantedLore(entry.grantedBy) : undefined;
    const held = new Set([...(entry.choices ?? []), ...Object.values(entry.choiceMap ?? {}), ...(fixed ? [fixed] : [])].map(key));
    return Object.values(preset).every(value => held.has(key(value)));
}

/** «If you already have Terrain Stalker for underbrush, you can select a different type»: the copy is granted with the pick open */
const PICKS_ANOTHER_WHEN_HELD = new Set(['underbrush-trailblazer']);

const readsRank = (g: FeatGrant) => g.predicate !== undefined && /"skill:[^"]+:rank/.test(JSON.stringify(g.predicate));
const PLAN_LEVEL = 20;

/** Effective levels decide precedence only. Saved rows still start at their parent's level.
 * Rebuild just the ranks on the surviving plan, once per level and only when needed. */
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
        if (!readsRank(rule)) return level;
        for (let at = 1; at <= PLAN_LEVEL; at++) {
            if (qualifies(source, rule, at)) return Math.max(at, level);
        }
        return Infinity;
    };
    const ofCopy = (row: CharacterFeat) => {
        const source = row.source === 'bonus' && row.grantedBy && getFeatById(row.grantedBy);
        if (!source) return row.level;
        const rule = parseGrantedItems(source).find(g => readsRank(g) && resolveGrantedFeat(g.uuid)?.id === canonId(row.featId));
        return rule ? effective(source.id, rule, row.level) : row.level;
    };
    return { qualifies, effective, ofCopy };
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
    // Older plan edits could tag the parent alone. A non-repeatable parent still owns its untagged child.
    const isOwnGrant = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && own.includes(f.grantedBy)
        && (!repeatable || f.level === level)
        && (!choiceParentId || f.choiceParentId === choiceParentId || (!repeatable && !f.choiceParentId));
    if (!grantedItems || grantedItems.length === 0) {
        return keepSharedGrants(character, dropped, remaining);
    }

    const pool = remaining.filter(isOwnGrant);
    const base = remaining.filter(f => !isOwnGrant(f));
    const added = proposeGrants(character, base, feat, grantedItems, choices, level, slotType, choiceParentId,
        pool, grantLevels(character, remaining));
    // Changing a plan choice can drop a child without replacing the parent. Only unreused children leave.
    const descendants = pool.length ? collectGrantedFeats(getOwnedFeatEntries(character, remaining), pool) : [];
    const selected = replacedFeatId && base.find(f => own.includes(f.featId) && f.level === level
        && f.slotType === slotType && (!choiceParentId || f.planChoiceId === choiceParentId));
    return keepSharedGrants(character, [...dropped, ...pool, ...descendants],
        base.filter(f => !descendants.includes(f)), added, selected || undefined);
}

/** A pick checks today's ranks. During removal the caller ranks all proposals together on the full plan. */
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
        if (!rankRequired && granted.predicate !== undefined) {
            facts ??= buildSheetFacts({ ...character, feats: base });
            if (evaluateSheetPredicate(granted.predicate, facts) !== 'pass') continue;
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
        if (!grantedFeat) continue;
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
        if (pick && rankRequired && !pick.qualifies(feat.id, granted, character.level)) {
            // Future training may keep a grant already owned by this pick, never create one.
            const old = pool[reuse];
            if (!old || old.level !== level || old.slotType !== slotType || pick.effective(feat.id, granted, level) === Infinity) continue;
        }

        // Copies from other sources. A Domain Initiate tied to another feat's restricted domain does not count
        const elsewhere = base.filter(f => matches(f) && !isInactiveSecondClassGrant(character, f) && !isDomainInitiateFromFeat(f));
        if (!isRepeatableFeat(grantedFeat)) {
            if (pick && elsewhere.length) {
                const effective = pick.effective(feat.id, granted, level);
                if (elsewhere.some(f => f.level <= effective)) continue;
            }
        } else if (elsewhere.length > 0) {
            if (granted.allowDuplicate === false) continue;
            const fixedPick = preset;
            if (reuse < 0 && fixedPick && elsewhere.some(f => holdsChoices(f, featId, fixedPick))) {
                if (!PICKS_ANOTHER_WHEN_HELD.has(feat.id)) continue;
                preset = undefined;
            }
        }

        if (reuse >= 0) {
            const old = pool.splice(reuse, 1)[0];
            // An old copy left empty takes the Lore this grant fixes (Eagle Knight, or Hellbreaker's two)
            const lorePreset = featId === 'additional-lore' && !old.choices?.[0]?.trim() ? preset : undefined;
            added.push(lorePreset ? { ...old, choices: presetChoices(grantedFeat, lorePreset), choiceMap: lorePreset } : old);
            continue;
        }
        added.push({
            featId,
            level,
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
    if ((f.level !== to.level || f.slotType !== to.slotType) && hasRepeatableCustomInnate(f.featId)) {
        rest.innateOrigin = innateFeatOrigin(f);
    }
    return { ...rest, grantedBy: to.grantedBy, level: to.level, slotType: to.slotType, ...(to.choiceParentId ? { choiceParentId: to.choiceParentId } : {}) };
}

/** Replay one source without its own grants, including choices saved by position. */
export function grantsOf(character: Character, feats: CharacterFeat[], parent: CharacterFeat, def: LoadedFeat, rules: GrantedItem[]) {
    if (!rules.length) return [];
    const own = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && canonId(f.grantedBy) === def.id;
    const others = feats.filter(f => !own(f));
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
function matchCopies(grants: CharacterFeat[], copies: CharacterFeat[]) {
    const matches = new Map<CharacterFeat, CharacterFeat>();
    const take = (grant: CharacterFeat, index: number) => {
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
        parent: CharacterFeat; previous?: CharacterFeat; children: CharacterFeat[]; rules: GrantedItem[];
        key: string; grants: CharacterFeat[]; effective: number;
    }[] = [];
    const enqueue = (parent: CharacterFeat, previous?: CharacterFeat) => {
        const def = getFeatById(parent.featId);
        if (!def) return;
        const rules = parseGrantedItems(def).filter(g => g.type === 'feat');
        // A replacement already checked the current sheet. Do not unlock it with future training.
        const proposed = parent === selected ? [...replacements] : grantsOf(character, current, parent, def, rules);
        // A saved chain can include grants outside the parser. Keep those links too, but
        // never override a rule that was skipped (predicate, or a lower-level source).
        const children = previous ? candidates.filter(f => !restored.has(f) && f.source === 'bonus'
            && f.grantedBy && givers(all, f).includes(previous)) : [];
        for (const child of children) {
            const key = canonId(child.featId);
            if (!rules.some(r => grantedChoiceFlag(r.uuid) || resolveGrantedFeat(r.uuid)?.id === key)) {
                proposed.push({ ...child, featId: key });
            }
        }
        for (const key of new Set(proposed.map(g => g.featId))) {
            if (!wanted.has(key)) continue;
            const grants = proposed.filter(g => g.featId === key);
            const effective = levels.ofCopy(grants[0]);
            if (effective !== Infinity) pending.push({ parent, previous, children, rules, key, grants, effective });
        }
    };
    for (const parent of survivors) enqueue(parent);
    while (pending.length && restored.size < candidates.length) {
        // When both levels match, prefer a survivor over the new pick, as when clearing the slot first.
        pending.sort((a, b) => a.effective - b.effective
            || b.parent.level - a.parent.level
            || Number(a.parent === selected) - Number(b.parent === selected));
        const { parent, previous, children, rules, key, grants, effective } = pending.shift()!;
        const removed = candidates.filter(f => canonId(f.featId) === key && !restored.has(f));
        if (!removed.length) continue;
        const target = getFeatById(key);
        const repeatable = target && isRepeatableFeat(target);
        if (!repeatable && current.some(f => canonId(f.featId) === key && !isDomainInitiateFromFeat(f)
            && levels.ofCopy(f) <= effective)) continue;
        const owned = [...held].filter(f => canonId(f.featId) === key && givers(current, f).includes(parent));
        const existing = matchCopies(grants, owned);
        for (const entry of existing.values()) held.delete(entry);
        const missing = grants.filter(g => !existing.has(g));
        const moving = matchCopies(missing, children.filter(f => canonId(f.featId) === key));
        for (const grant of missing) {
            let entry = moving.get(grant);
            if (entry && previous && repeatable && previous.source !== 'bonus' && !entryHasChoices(previous) && !entryHasChoices(entry)) continue;
            if (!entry && repeatable) {
                // A fixed pick or a no-duplicates rule can be covered even by a manual copy.
                // Ordinary independent grants missing in old saves are rebuilt only for direct picks.
                const fixed = grant.choiceMap;
                const blocked = rules.some(r => r.allowDuplicate === false && resolveGrantedFeat(r.uuid)?.id === key);
                const covered = removed.find(f => !restored.has(f) && (blocked || fixed && holdsChoices(f, key, fixed)));
                if (covered) restored.set(covered, grant);
                else if (parent.source !== 'bonus' && removed.some(f => f.source === 'bonus')) extra.push(grant);
                else continue;
                current.push(grant);
                continue;
            }
            entry ??= removed.find(f => !restored.has(f));
            let row = grant;
            if (entry) {
                const { customSlot: _custom, choiceParentId: _old, dedicationSlotConflict: _conflict, ...saved } = entry;
                row = moving.has(grant) ? withGrantParent(entry, {
                    grantedBy: canonId(parent.featId), level: parent.level, slotType: parent.slotType, choiceParentId: parent.planChoiceId ?? parent.choiceParentId,
                }) : { ...saved, ...grant };
                restored.set(entry, row);
            } else extra.push(row);
            current.push(row);
            if (entry) enqueue(row, entry);
        }
    }
    return { restored, extra };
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
    const { restored, extra } = restoreSharedGrants(character, result, dropped, replacements, selected);
    return [...result, ...restored.values(), ...extra];
}

/** One removal plan for the commands and their previews. The slot is always freed, even if a bonus
 * entry takes the place of the removed pick. Keep untouched rows in their original order. */
export function planGrantedFeatRemoval(character: Character, roots: CharacterFeat[]) {
    const feats = character.feats; // feats-grezzo: rimozione esplicita nella lista completa del piano
    const children = collectGrantedFeats(getOwnedFeatEntries(character), roots);
    const candidates = new Set([...roots, ...children]);
    const survivors = feats.filter(f => !candidates.has(f));
    const { restored, extra } = restoreSharedGrants(character, survivors, feats.filter(f => candidates.has(f)));
    const remaining = feats.flatMap(f => restored.get(f) ?? (candidates.has(f) ? [] : [f]));
    return {
        feats: [...remaining, ...extra],
        removed: children.filter(f => !restored.has(f)),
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
