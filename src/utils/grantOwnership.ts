/**
 * Which bonus feats a feat ENTRY of the sheet gave, for the removals. `grantedBy` holds only the granting feat's id, the same
 * for every copy of a repeatable feat: the copy is told apart by the plan key, then by level, slot type and pick.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import { resolveGrantedFeat } from './originGrants';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { parseFeatChoices, parseGrantedItems, type GrantedItem } from './featChoiceParsing';
import { fixedGrantedLore } from './grantedLore';
import { isDomainInitiateFromFeat } from './archetypeDomainFeats';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { isRepeatableFeat } from './repeatableFeat';
import { canonicalFeatId as canonId } from './backgroundOwnEntry';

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

/**
 * Resolves the feat GrantItems of `feat` and adds them as 'bonus' feats tagged grantedBy feat.id.
 * - Only grants that resolve to a feat are added: actions, conditions (`quickened` of the L20 feats), spells and
 *   ancestry features are not feats, and an unanswered dynamic grant (`{item|flags...}`) is skipped.
 * - A feat granted twice by the same feat is added twice (Jotunborn Lore: two Additional Lore).
 * - A feat the character already has from elsewhere is not added again, unless it can be taken more than once (each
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
    const dropped = replaced ? collectGrantedFeats(previous, [replaced]) : [];
    const remaining = dropped.length ? feats.filter(f => !dropped.includes(f)) : feats;
    const repeatable = isRepeatableFeat(feat);
    const isOwnGrant = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && own.includes(f.grantedBy) && (!repeatable || f.level === level) && (!choiceParentId || f.choiceParentId === choiceParentId);
    if (!grantedItems || grantedItems.length === 0) {
        return keepSharedGrants(character, dropped, remaining);
    }

    const pool = remaining.filter(isOwnGrant);
    const base = remaining.filter(f => !isOwnGrant(f));
    const added: CharacterFeat[] = [];
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    for (const granted of grantedItems) {
        if (granted.type !== 'feat') continue; // spells / items: no feat entry (spells: see Batch 7)
        if (granted.predicate !== undefined) {
            facts ??= buildSheetFacts({ ...character, feats: remaining });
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
        const mine = preset ? pool.findIndex(f => f.featId === featId && holdsChoices(f, featId, preset!)) : -1;
        const reuse = mine >= 0 ? mine : pool.findIndex(f => f.featId === featId && !claimed(f));

        // Copies from other sources. A Domain Initiate tied to another feat's restricted domain does not count
        const elsewhere = base.filter(f => (f.featId === featId || f.featId === grantedFeat.rawId) && !isDomainInitiateFromFeat(f)
            && (isRepeatableFeat(grantedFeat) || f.level <= level));
        if (elsewhere.length > 0) {
            if (!isRepeatableFeat(grantedFeat) || granted.allowDuplicate === false) continue;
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
    // Changing a plan choice can drop a child without replacing the parent. Only unreused children leave.
    const descendants = pool.length ? collectGrantedFeats(remaining, pool) : [];
    return keepSharedGrants(character, [...dropped, ...pool, ...descendants],
        [...base.filter(f => !descendants.includes(f)), ...added]);
}

/** Where a feat kept by "Clear" goes: the fields applyGrantedFeats gives a grant of the surviving parent. */
interface Reparent {
    grantedBy: string; level: number; slotType: CharacterFeat['slotType']; choiceParentId?: string;
    /** Lore fixed by the new parent (Eagle Knight: Politics) for an Additional Lore that changes parent: replaces the old parent's choice. */
    lore?: string;
}

export function withGrantParent(f: CharacterFeat, to: Reparent): CharacterFeat {
    const { choiceParentId: _old, ...rest } = f;
    const moved: CharacterFeat = { ...rest, grantedBy: to.grantedBy, level: to.level, slotType: to.slotType, ...(to.choiceParentId ? { choiceParentId: to.choiceParentId } : {}) };
    const def = to.lore ? getFeatById(f.featId) : undefined;
    return def && to.lore ? { ...moved, choices: presetChoices(def, { lore: to.lore }), choiceMap: { lore: to.lore } } : moved;
}

/** The Lore the new parent `granter` fixes for an Additional Lore copy that is handed over to it (same rule as applyGrantedFeats' fixedLore). */
function loreOfParent(x: CharacterFeat, granter: string): string | undefined {
    return canonId(x.featId) === 'additional-lore' ? fixedGrantedLore(granter) : undefined;
}

/**
 * Feats (one count per copy, keyed by canonId) that `parent` grants through its own GrantItem rules: same source and logic as
 * applyGrantedFeats, run as if its grants were not on the sheet yet (a repeated grant counts its copies: Jotunborn Lore's two
 * Additional Lore). `facts` are the feats the sheet keeps, so a grant with a `feat:…` predicate is judged on them and a grant a
 * copy from another source stands for (see applyGrantedFeats) is not counted.
 */
function featsGrantedBy(character: Character, parent: CharacterFeat, facts: CharacterFeat[]): { granter: string; granterIds: string[]; counts: Map<string, number> } | undefined {
    const def = getFeatById(parent.featId);
    if (!def) return undefined;
    const grants = parseGrantedItems(def);
    if (grants.length === 0) return undefined;
    const granterIds = [def.id, def.rawId].filter((x): x is string => !!x);
    const others = facts.filter(f => f !== parent && !(f.source === 'bonus' && !!f.grantedBy && granterIds.includes(f.grantedBy)));
    const counts = new Map<string, number>();
    applyGrantedFeats(character, [parent, ...others], def, grants, parent.choiceMap, parent.level, parent.slotType, undefined)
        .filter(f => f.source === 'bonus' && f.grantedBy === def.id)
        .forEach(f => counts.set(canonId(f.featId), (counts.get(canonId(f.featId)) ?? 0) + 1));
    return { granter: def.id, granterIds, counts };
}

/**
 * Which of `candidates` (bonus feats on their way out) stay because a feat in `survivors` grants them too, and where they go.
 * A keeper covers only as many copies as it grants and does not already hold on the sheet (Jotunborn Lore's two Additional Lore
 * and Eagle Knight Dedication's one: one copy stays). A feat granted by a candidate that stays follows its parent's new level,
 * slot and choice link (chain). Returns what is removed and the `reparent` of what stays.
 */
function rescueGrants(character: Character, survivors: CharacterFeat[], candidates: CharacterFeat[]): { removed: CharacterFeat[]; reparent: Map<CharacterFeat, Reparent> } {
    const reparent = new Map<CharacterFeat, Reparent>();
    const doomed = new Set(candidates);
    const capacityOf = new Map<CharacterFeat, ReturnType<typeof featsGrantedBy>>();
    const capacity = (g: CharacterFeat) => {
        if (!capacityOf.has(g)) capacityOf.set(g, featsGrantedBy(character, g, survivors));
        return capacityOf.get(g);
    };
    const handedOver = new Map<string, number>(); // copies already given to a keeper: `${index}:${canonId}`
    const slot = (g: CharacterFeat) => survivors.indexOf(g);
    // A copy that really belongs to a surviving parent (same grantedBy and level: a feat taken twice shares the slug) goes first
    const belongs = (x: CharacterFeat) => survivors.some(g => !!x.grantedBy && g.level === x.level && featAliases(g.featId).includes(x.grantedBy));
    const ordered = [...candidates.filter(belongs), ...candidates.filter(x => !belongs(x))];
    let rescued = true;
    while (rescued) {
        rescued = false;
        for (const x of ordered) {
            if (!doomed.has(x)) continue;
            const key = canonId(x.featId);
            const keeper = survivors.find(g => {
                const cap = capacity(g);
                const total = cap?.counts.get(key) ?? 0;
                if (!cap || total === 0) return false;
                const held = survivors.filter(f => f.source === 'bonus' && !!f.grantedBy && cap.granterIds.includes(f.grantedBy) && !reparent.has(f) && canonId(f.featId) === key).length;
                return total - held - (handedOver.get(`${slot(g)}:${key}`) ?? 0) > 0;
            });
            if (keeper) {
                doomed.delete(x);
                const id = `${slot(keeper)}:${key}`;
                handedOver.set(id, (handedOver.get(id) ?? 0) + 1);
                const granter = capacity(keeper)!.granter;
                reparent.set(x, { grantedBy: granter, level: keeper.level, slotType: keeper.slotType, choiceParentId: keeper.planChoiceId, lore: loreOfParent(x, granter) });
                rescued = true;
                continue;
            }
            // Granted by a feat that was just rescued (chain): it stays with its parent, at the parent's new level and slot
            const parent = x.grantedBy ? [...reparent.entries()].find(([r]) => featAliases(r.featId).includes(x.grantedBy!)) : undefined;
            if (parent) {
                doomed.delete(x);
                reparent.set(x, { grantedBy: x.grantedBy!, level: parent[1].level, slotType: parent[1].slotType, choiceParentId: parent[1].choiceParentId });
                rescued = true;
            }
        }
    }
    return { removed: candidates.filter(f => doomed.has(f)), reparent };
}

/**
 * A feat dropped because its granting feat was replaced (applyGrantedFeats) stays when another feat on the sheet grants it too
 * (Alchemical Scholar replaced while Munitions Crafter stays): `result` gets it back, handed over to that feat.
 */
function keepSharedGrants(character: Character, dropped: CharacterFeat[], result: CharacterFeat[]): CharacterFeat[] {
    // Another copy on the sheet stands for a dropped one only when the feat can be had once
    const orphans = dropped.filter(x => {
        const def = getFeatById(x.featId);
        return (!!def && isRepeatableFeat(def)) || !result.some(f => canonId(f.featId) === canonId(x.featId));
    });
    if (orphans.length === 0) return result;
    const { reparent } = rescueGrants(character, result, orphans);
    if (reparent.size === 0) return result;
    return [...result, ...[...reparent].map(([f, to]) => withGrantParent(f, to))];
}

/**
 * What "Clear" removes for `roots`: the bonus feats they grant (see collectGrantedFeats), except the ones a feat that stays
 * also grants (A in the ancestry slot and B in a class slot both grant X: X has a single entry with grantedBy = the first
 * parent). Those stay and `reparent` hands them to the surviving parent, so clearing that one later removes them too.
 */
export function planGrantedFeatRemoval(character: Character, roots: CharacterFeat[]): { removed: CharacterFeat[]; reparent: Map<CharacterFeat, Reparent> } {
    const feats = character.feats; // feats-grezzo: rimozione esplicita nella lista completa del piano
    const all = collectGrantedFeats(feats, roots);
    if (all.length === 0) return { removed: all, reparent: new Map() };
    const doomed = new Set<CharacterFeat>([...roots, ...all]);
    return rescueGrants(character, feats.filter(f => !doomed.has(f)), all);
}

/**
 * The bonus feats (`source: 'bonus'` + `grantedBy`) that go away with `roots`: granted by a root or, transitively, by a feat
 * they granted (A → B → C). `grantedBy` holds the slug while a feat picked from the list is stored under its Foundry _id, so
 * the match goes through every alias of each removed feat. Roots themselves are never returned.
 */
export function collectGrantedFeats(feats: CharacterFeat[], roots: CharacterFeat[]): CharacterFeat[] {
    // Custom slot removal can pass a Dedication that has already left the sheet.
    return grantsLeavingWith(feats, roots, roots.filter(f => !feats.includes(f)).map(f => f.featId));
}
