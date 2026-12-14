import type { Character, CharacterFeat } from '../types';
import { getFeatPlanChoices } from './featPlanChoices';
import { sameData } from './planRecalc';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';

interface CachedPlan {
    t: PlanChoiceLabels['t'];
    language: PlanChoiceLabels['language'];
    plan: PlanChoice[];
}

/** Last plan computed for each character object (characters are immutable: every edit builds a new object) */
const planByCharacter = new WeakMap<Character, CachedPlan & { character: Character }>();

/**
 * Fields that change while playing without touching anything the plan reads: a situational toggle, current HP, hero points.
 * A character that differs from a cached one only in these has the very same plan (`featPlanChoices.volatile` test guards
 * that no feat choice predicate depends on a toggle).
 */
const VOLATILE_KEYS: ReadonlySet<string> = new Set(['activeToggles', 'hitPoints', 'heroPoints']);

/** Recently computed plans, newest first: a toggle makes a new character object whose plan inputs are the previous ones. */
const RECENT_LIMIT = 4;
const recent: Array<CachedPlan & { character: Character }> = [];

/**
 * Same plan inputs: every field but the volatile ones holds the same value. Fields shared by reference are equal at once;
 * the others are compared structurally, because every update goes through `recalculateCharacter`, which rebuilds
 * derived arrays with the same content (a toggle must not look like a new build).
 */
export function hasSamePlanInputs(a: Character, b: Character): boolean {
    if (a === b) return true;
    const x = a as unknown as Record<string, unknown>;
    const y = b as unknown as Record<string, unknown>;
    const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(key => !VOLATILE_KEYS.has(key));
    // Primitives first (level, ids...): a real change usually shows there without walking the big arrays
    const isObject = (value: unknown) => typeof value === 'object' && value !== null;
    return keys.every(key => isObject(x[key]) || isObject(y[key]) || sameData(x[key], y[key]))
        && keys.every(key => !(isObject(x[key]) || isObject(y[key])) || sameData(x[key], y[key]));
}

/** Same feat with the same stored choices: what a plan computed for another character still says about this entry. */
export function isSameFeatEntry(planned: CharacterFeat | undefined, feat: CharacterFeat): boolean {
    if (!planned || planned.featId !== feat.featId) return false;
    const a = planned.choices ?? [];
    const b = feat.choices ?? [];
    // some picks live only in `choiceMap` (the Dedications' Lore and exemplar)
    return a.length === b.length && a.every((choice, i) => choice === b[i]) && sameData(planned.choiceMap ?? {}, feat.choiceMap ?? {});
}

function lookup(character: Character, labels: PlanChoiceLabels): CachedPlan | undefined {
    const matches = (hit: CachedPlan) => hit.t === labels.t && hit.language === labels.language;
    const hit = planByCharacter.get(character);
    if (hit && matches(hit)) return hit;
    const similar = recent.find(entry => matches(entry) && hasSamePlanInputs(entry.character, character));
    if (!similar) return undefined;
    planByCharacter.set(character, similar);
    return similar;
}

function store(character: Character, labels: PlanChoiceLabels, plan: PlanChoice[]): void {
    const entry = { character, t: labels.t, language: labels.language, plan };
    planByCharacter.set(character, entry);
    recent.unshift(entry);
    recent.length = Math.min(recent.length, RECENT_LIMIT);
}

/** True when the plan of this character is already computed (reading it is free). */
export function isFeatPlanChoicesCached(character: Character, labels: PlanChoiceLabels): boolean {
    return !!lookup(character, labels);
}

/**
 * `getFeatPlanChoices` memoized per character object and labels (same `t` and language), also across characters that
 * differ only in volatile fields (toggles, HP). The plan costs hundreds of milliseconds (prerequisites + baseline
 * recalculations) and the level sidebar, the Feats tab and the detail summaries all need it for the same character,
 * so it is computed once. `getName` is not part of the key: every component builds its own instance, and its result
 * only depends on the language. The returned array and its slots are shared: callers must not mutate them.
 */
export function getFeatPlanChoicesCached(character: Character, labels: PlanChoiceLabels): PlanChoice[] {
    const hit = lookup(character, labels);
    if (hit) return hit.plan;
    const plan = getFeatPlanChoices(character, labels);
    store(character, labels, plan);
    return plan;
}

const now = () => typeof performance !== 'undefined' ? performance.now() : Date.now();

interface WarmJob {
    t: PlanChoiceLabels['t'];
    language: PlanChoiceLabels['language'];
    listeners: Set<() => void>;
    cancel: () => void;
}

/** Warm-ups in progress per character object: every component that needs the plan of a character shares one computation. */
const jobsByCharacter = new WeakMap<Character, WarmJob[]>();

/**
 * Computes the plan of `character` in slices of at most ~`sliceMs` (one feat entry at a time, the plan is the concatenation
 * of the per-entry plans) and caches it, so the main thread never freezes for the whole plan. `onDone` runs once the plan
 * is cached. Returns a cancel function (call it when a newer character supersedes this one). Concurrent warm-ups of the
 * same character and labels (the level plan and the Feats tab) share a single computation, which stops when its last
 * caller cancels.
 */
export function warmFeatPlanChoices(character: Character, labels: PlanChoiceLabels, onDone: () => void, sliceMs = 30): () => void {
    if (lookup(character, labels)) {
        onDone();
        return () => undefined;
    }
    const jobs = jobsByCharacter.get(character) ?? [];
    let job = jobs.find(j => j.t === labels.t && j.language === labels.language);
    if (!job) {
        const created: WarmJob = { t: labels.t, language: labels.language, listeners: new Set(), cancel: () => undefined };
        job = created;
        jobs.push(created);
        jobsByCharacter.set(character, jobs);
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const parts: PlanChoice[][] = [];
        let next = 0;
        const finish = () => {
            const rest = (jobsByCharacter.get(character) ?? []).filter(j => j !== created);
            if (rest.length) jobsByCharacter.set(character, rest); else jobsByCharacter.delete(character);
        };
        const run = () => {
            timer = undefined;
            if (cancelled) return;
            const start = now();
            while (next < character.feats.length) {
                parts.push(getFeatPlanChoices(character, labels, next++));
                if (now() - start >= sliceMs) break;
            }
            if (next < character.feats.length) {
                timer = setTimeout(run, 0);
                return;
            }
            // The labels may have been warmed by someone else meanwhile (same character, same `t`): keep the first plan
            if (!lookup(character, labels)) store(character, labels, parts.flat());
            finish();
            created.listeners.forEach(listener => listener());
        };
        created.cancel = () => {
            cancelled = true;
            if (timer !== undefined) clearTimeout(timer);
            finish();
        };
        timer = setTimeout(run, 0);
    }
    const active = job;
    active.listeners.add(onDone);
    return () => {
        if (!active.listeners.delete(onDone)) return;
        if (active.listeners.size === 0) active.cancel();
    };
}
