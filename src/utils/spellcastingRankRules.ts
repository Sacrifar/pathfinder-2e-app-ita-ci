/**
 * Rank of the ONE spell attack / spell DC statistic given by the `ActiveEffectLike` rules of FEATS (Foundry: `system.proficiencies.spellcasting.rank`, the same
 * statistic the `subfeatures` raise: item/feat/document.ts:171-174). Read by `getFeatSpellcastingRank` (archetypeSpellFeats.ts), the one point that feeds the
 * base statistic (spellSources.ts getSpellBaseProficiency) and the innate spells (innateSpellStats.ts): nothing is ever written into the stored block.
 *
 *  - Reclaimant Plea: `min(3, @actor.flags.system.reclaimantPlea.count)`: one copy trained, two expert, three master (the feat lists "expert" / "master" on its 2nd / 3rd copy);
 *  - Vigilant Benediction: `min(2, ...count)`: trained, then expert (the 3rd copy adds no rank);
 *  - Listener's Boon: 2 (expert) with `self:level >= 11`;
 *  - Fey Ascension: 2 (expert) with `fey-influence:anteater` / `fey-influence:gremlin` (the creature picked with Fey Influence).
 * Only feats count: class features with the same path (Monk Expertise, Ranger Expertise, Graceful Legend, Masterful Hunter) are the class progression, already modelled
 * (B417 / SR8c); this module never looks at class features (the filter is defensive: it reads active FEATS only). Cauldron (Witch) is NOT here: it reads the rank.
 *
 * SELF-CONTAINED ON PURPOSE (no `activeRules.ts`): this module is imported by archetypeSpellFeats.ts, which innateSpellStats.ts imports, and activeRules.ts reaches
 * innateSpellStats.ts through a long chain: importing it here would close an import cycle AND leave the rank unregistered for whoever imports only innateSpellStats
 * (graveSpellEffects, necromancerThrallModel). So it evaluates only the small rule shapes these feats use: `min(...)` / `max(...)` of numbers and
 * `@actor.flags.system.<path>` counters (one `add` rule per active copy), predicates made of roll-option atoms, `and` / `or` / `not` and `gte` / `gt` / `lte` / `lt` on
 * `self:level`, and roll options set by a feat from its OWN pick with a prefix (`fey-influence:{item|...feyInfluence.creature}`). An unknown atom or formula is
 * 'false' / ignored (conservative: no rank).
 */
import type { Character, CharacterFeat, Proficiency } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatChoiceValue } from './featChoiceParsing';

const RANK_PATH = 'system.proficiencies.spellcasting.rank';
const RANKS: ReadonlyArray<Proficiency | undefined> = [undefined, 'trained', 'expert', 'master', 'legendary'];

type Rule = Record<string, unknown>;
interface ActiveEntry { owned: CharacterFeat; loaded: LoadedFeat; rules: Rule[] }

const isRankRule = (r: unknown): boolean => !!r && typeof r === 'object' && (r as Rule).key === 'ActiveEffectLike' && (r as Rule).path === RANK_PATH;

/** The active feat entries (level reached, archetype on) with their rules */
function activeEntries(character: Character): ActiveEntry[] {
    const level = character.level || 1;
    const out: ActiveEntry[] = [];
    for (const owned of getEffectiveFeats(character)) {
        if ((owned.level ?? 1) > level) continue;
        const loaded = getFeatById(owned.featId);
        if (loaded && Array.isArray(loaded.rules)) out.push({ owned, loaded, rules: loaded.rules as Rule[] });
    }
    return out;
}

/** The pick of a ChoiceSet flag of an entry (`feyInfluence.creature` -> the creature of the JSON pick) */
function pickedValue(entry: ActiveEntry, ref: string): string | undefined {
    const [flag, ...props] = ref.split('.');
    const raw = getFeatChoiceValue(entry.owned, entry.loaded, flag);
    if (typeof raw !== 'string' || raw === '') return undefined;
    if (props.length === 0) return raw;
    if (!raw.startsWith('{')) return undefined;
    try {
        let node: unknown = JSON.parse(raw);
        for (const p of props) node = node && typeof node === 'object' ? (node as Record<string, unknown>)[p] : undefined;
        return typeof node === 'string' ? node : undefined;
    } catch { return undefined; }
}

/** Roll options the active feats set: plain ones, and the ones with a prefix before the placeholder of their own pick (resolved locally, only here) */
function rollOptionsOf(entries: ActiveEntry[]): Set<string> {
    const out = new Set<string>();
    for (const entry of entries) {
        for (const rule of entry.rules) {
            if (rule.key !== 'RollOption' || typeof rule.option !== 'string' || rule.predicate !== undefined || rule.toggleable !== undefined) continue;
            let unresolved = false;
            const resolved = rule.option.replace(/\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w.-]+)\}/g, (_m, ref: string) => {
                const v = pickedValue(entry, ref);
                if (v === undefined || v.includes('{')) { unresolved = true; return ''; }
                return v;
            });
            if (!unresolved && !resolved.includes('{')) out.add(resolved);
        }
    }
    return out;
}

/** Predicate on roll options and `self:level` (conservative: an unknown atom is false) */
function holds(predicate: unknown, level: number, options: ReadonlySet<string>): boolean {
    if (predicate === undefined || predicate === null) return true;
    if (typeof predicate === 'string') return options.has(predicate);
    if (Array.isArray(predicate)) return predicate.every(p => holds(p, level, options));
    if (typeof predicate !== 'object') return false;
    const p = predicate as Record<string, unknown>;
    const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
    if ('and' in p) return list(p.and).every(x => holds(x, level, options));
    if ('or' in p) return list(p.or).some(x => holds(x, level, options));
    if ('not' in p) return !holds(p.not, level, options);
    for (const op of ['gte', 'gt', 'lte', 'lt'] as const) {
        if (!(op in p)) continue;
        const [a, b] = list(p[op]);
        const num = (v: unknown): number | undefined => (v === 'self:level' ? level : typeof v === 'number' ? v : undefined);
        const x = num(a), y = num(b);
        if (x === undefined || y === undefined) return false;
        return op === 'gte' ? x >= y : op === 'gt' ? x > y : op === 'lte' ? x <= y : x < y;
    }
    return false;
}

/** `min(3, @actor.flags.system.reclaimantPlea.count)` and plain numbers (anything else: undefined) */
function evaluate(value: unknown, counters: Record<string, number>): number | undefined {
    if (typeof value === 'number') return value;
    if (typeof value !== 'string') return undefined;
    const expr = value.trim();
    const call = /^(min|max)\((.*)\)$/.exec(expr);
    if (call) {
        const parts: string[] = [];
        let depth = 0, start = 0;
        for (let i = 0; i < call[2].length; i++) {
            const ch = call[2][i];
            if (ch === '(') depth++;
            else if (ch === ')') depth--;
            else if (ch === ',' && depth === 0) { parts.push(call[2].slice(start, i)); start = i + 1; }
        }
        parts.push(call[2].slice(start));
        const nums = parts.map(p => evaluate(p, counters));
        if (nums.length === 0 || nums.some(n => n === undefined)) return undefined;
        return call[1] === 'min' ? Math.min(...(nums as number[])) : Math.max(...(nums as number[]));
    }
    const flag = /^@actor\.flags\.system\.([\w.]+)$/.exec(expr);
    if (flag) return counters[flag[1]] ?? 0;
    const n = Number(expr);
    return Number.isNaN(n) || expr === '' ? undefined : n;
}

/** The best rank the active feats' `ActiveEffectLike` rules give to the spell statistic, if any. */
export function getRuleSpellcastingRank(character: Character): Proficiency | undefined {
    const entries = activeEntries(character);
    if (!entries.some(e => e.rules.some(isRankRule))) return undefined; // cheap guard: nothing else is evaluated for every other sheet
    const level = character.level || 1;
    const options = rollOptionsOf(entries);
    // the copy counters: one `add` rule per active copy of the feat (`flags.system.reclaimantPlea.count`), each at its own level
    const counters: Record<string, number> = {};
    for (const entry of entries) {
        for (const rule of entry.rules) {
            if (rule.key !== 'ActiveEffectLike' || rule.mode !== 'add' || typeof rule.path !== 'string' || !rule.path.startsWith('flags.system.')) continue;
            if (!holds(rule.predicate, level, options)) continue;
            const v = evaluate(rule.value, counters);
            if (v !== undefined) counters[rule.path.slice('flags.system.'.length)] = (counters[rule.path.slice('flags.system.'.length)] ?? 0) + v;
        }
    }
    let best = 0;
    for (const entry of entries) {
        for (const rule of entry.rules) {
            if (!isRankRule(rule) || (rule.mode !== 'upgrade' && rule.mode !== 'override')) continue;
            if (!holds(rule.predicate, level, options)) continue;
            const v = evaluate(rule.value, counters);
            if (v !== undefined && Number.isFinite(v) && v > best) best = Math.min(4, Math.floor(v));
        }
    }
    return RANKS[best];
}
