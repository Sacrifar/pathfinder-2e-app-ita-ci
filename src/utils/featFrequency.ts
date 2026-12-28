/**
 * Lotto F2. `ItemAlteration` `frequency-per` (Foundry: the interval of a feat's or action's frequency, `system.frequency.per`): a feat that makes ANOTHER feat usable more often
 * (Reliable Luck: Cat's Luck once per hour instead of once per day; Stormy Heart: Invoke the Elements once per 10 minutes) or that improves ITSELF (Crimson Shroud at 10th level: «you can use
 * this ability once per hour instead of once per day»). The app has no use counter for the feats' frequencies (the text of the feat says it): this reader gives the
 * interval the sheet really has, and the feat detail shows it next to the feat.
 *
 * Interval of Foundry's `CONFIG.PF2E.frequencies`: turn, round, PT1M, PT10M, PT1H, PT24H, day, P1W, P1M, P1Y. Every one of the 18 rules of the data is an improvement (a SHORTER interval,
 * the description of each says so); Foundry's `upgrade` / `downgrade` modes disagree among themselves (Crimson Shroud `upgrade` to PT1H, Consistent Surge `downgrade` to PT10M both
 * shorten the interval), so here every mode gives the rule's interval when it is shorter than the feat's own frequency, which is not known (not in the loaded data): then the rule's value.
 * A rule is read only when the sheet decides it: the target is named by slug (`item:slug:`) or is the rule's own feat (`itemId` `{item|id}`), the rest of the predicate holds on the sheet
 * (a level), and the value is an interval. A roll option of a toggle («enhancement:rain-of-bolts») or an action target (Unbelievable Luck: an action, not a feat) are not read.
 */
import type { Character, CharacterFeat } from '../types';
import { getActions, getFeatById, getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { localizedRuleSourceName } from './ruleSourceName';
import { descriptionWithLevelDamage, featDamageNotes } from './featInlineDamage';
import { getActiveFeats } from './featSlotUsage';
import { buildRuleFlags, buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, factsForRule, foundrySlug, getActiveRules, type ActiveRule, type RuleSource } from './activeRules';

/** Intervals in order, shortest first (the ones the Foundry list calls `turn`, `round`...) */
export const FREQUENCY_INTERVALS: readonly string[] = ['turn', 'round', 'PT1M', 'PT10M', 'PT1H', 'PT24H', 'day', 'P1W', 'P1M', 'P1Y'];
const MODES = new Set(['override', 'upgrade', 'downgrade']);
const OWN_ID = new Set(['{item|id}', '{item|_id}']);

const atomsOf = (p: unknown, out: string[] = []): string[] => {
    if (typeof p === 'string') out.push(p);
    else if (Array.isArray(p)) p.forEach(x => atomsOf(x, out));
    else if (p && typeof p === 'object') Object.values(p as Record<string, unknown>).forEach(x => atomsOf(x, out));
    return out;
};

/** The Foundry slugs of the feats of the catalog (the loader's own ids keep the apostrophe: `cat's-luck`, Foundry's `item:slug:` is `cats-luck`) */
let slugsOf: { source: unknown; set: Set<string> } | undefined;
function featSlugs(): Set<string> {
    const all = getFeats();
    if (slugsOf?.source !== all) slugsOf = { source: all, set: new Set(all.map(f => foundrySlug(f.name))) };
    return slugsOf.set;
}

/** The slug a rule names as its target (`item:slug:<slug>`), or `'own'` for the feat that carries the rule */
function targetOf(rule: Record<string, unknown>): string | 'own' | undefined {
    const slug = atomsOf(rule.predicate).find(a => a.startsWith('item:slug:'))?.slice('item:slug:'.length);
    if (slug) return slug;
    if (typeof rule.itemId === 'string' && OWN_ID.has(rule.itemId)) return 'own';
    return atomsOf(rule.predicate).includes('item:id:{item|id}') ? 'own' : undefined;
}

/**
 * Why the rule is NOT read, or null when it is (the K16 detector asks the same question as the reader): not a feat target, a mode or a value outside the list, no target,
 * a target that is not a feat of the catalog, or a predicate atom that is a roll option of the table (`enhancement:…`).
 */
export function featFrequencyNotRead(rule: Record<string, unknown>, sourceSlug?: string): string | null {
    const isMax = rule.property === 'frequency-max';
    if (rule.key !== 'ItemAlteration' || (rule.property !== 'frequency-per' && !isMax)) return 'not-frequency-per';
    // Lotto H4 (L9): an ACTION target is read too (Unbelievable Luck: Accidental Shot once per hour; Dragonblood Paragon: Tail Toxin): the note goes on the feat that carries the rule
    const isAction = rule.itemType === 'action';
    if (rule.itemType !== undefined && rule.itemType !== 'feat' && !isAction) return 'not-feat';
    // `frequency-max` (uses per day): a number or a formula (`@actor.level`, the flags of the Living Monolith feats); `add` is only for it (Ancillary Motes: one more use per copy)
    if (isMax) {
        if (!(MODES.has(String(rule.mode)) || rule.mode === 'add') || !(typeof rule.value === 'number' || (typeof rule.value === 'string' && rule.value.trim() !== ''))) return 'value-or-mode';
    } else if (!MODES.has(String(rule.mode)) || typeof rule.value !== 'string' || !FREQUENCY_INTERVALS.includes(rule.value)) return 'value-or-mode';
    const target = targetOf(rule);
    if (target === undefined) return 'no-target';
    // The sheet decides these atoms: `item:`, `self:`, the Automaton's Enhancement (`enhancement:<slug>`, picked or not) and the feat's own choice (`dragonblood-paragon:venomtail-kobold`)
    const decided = (a: string) => a.startsWith('item:') || a.startsWith('self:') || a.startsWith('enhancement:') || (!!sourceSlug && a.startsWith(`${sourceSlug}:`));
    if (atomsOf(rule.predicate).some(a => !decided(a))) return 'table-atom';
    if (target !== 'own' && !(isAction ? actionSlugs() : featSlugs()).has(target)) return isAction ? 'target-not-action' : 'target-not-feat';
    return null;
}

/** The Foundry slugs of the actions of the catalog (`accidental-shot`, `tail-toxin`) */
let actionSlugsOf: { source: unknown; set: Set<string> } | undefined;
function actionSlugs(): Set<string> {
    const all = getActions();
    if (actionSlugsOf?.source !== all) actionSlugsOf = { source: all, set: new Set(all.map(a => foundrySlug(a.name))) };
    return actionSlugsOf.set;
}

const rest = (predicate: unknown): unknown => {
    const drop = (a: unknown) => typeof a === 'string' && (a.startsWith('item:slug:') || a === 'item:id:{item|id}');
    if (Array.isArray(predicate)) { const r = predicate.filter(a => !drop(a)); return r.length === 0 ? undefined : r; }
    return drop(predicate) ? undefined : predicate;
};

export interface FeatFrequency { per: string; sources: string[]; sourceRefs: RuleSource[] }

/**
 * The line «Frequenza: una volta all'ora (Fortuna Affidabile)» of a feat the character HAS, or null (not owned, or no feat changes its frequency). One text for every place that
 * shows the feat: the read-only detail (FeatsPanel) and the detail of the feat browser on the desktop, where the player opens the feat he already took.
 */
export function featFrequencyNote(
    character: Character,
    feat: Pick<LoadedFeat, 'id' | 'rawId'>,
    t: (key: string) => string,
    language: string,
): string | null {
    const owned = getActiveFeats(character).find(f => f.featId === feat.id || (!!feat.rawId && f.featId === feat.rawId) || getFeatById(f.featId)?.id === feat.id);
    if (!owned) return null;
    // + what the level makes of the damage of the feat's activity (Pummeling Whirlpool: 11d6 from level 17)
    const lines = [...featFrequencyLines(character, owned, t, language), ...featDamageNotes(character, owned, t, language)];
    return lines.length > 0 ? lines.join(' · ') : null;
}

/** A frequency change of a feat entry: its interval and/or uses per interval, with the rules that made it; `actionName` when it is an ACTION the feat's rule changes */
export interface FrequencyChange { per?: string; max?: number; actionName?: string; sourceRefs: RuleSource[] }

/** The English name of the action a rule names by slug (`accidental-shot` → «Accidental Shot») */
const actionNameOf = (slug: string): string | undefined => getActions().find(a => foundrySlug(a.name) === slug)?.name;

/**
 * Everything the sheet knows about the frequency of this feat entry beyond its text (lotto H4, L9): the interval another feat shortens (`featFrequencyOverride`), the uses per day
 * (`frequency-max`: override sets, upgrade keeps the higher, add counts once per rule: Ancillary Motes taken twice is +2) from the feat's own `system.frequency` (1 per day when
 * the data has none), and the ACTIONS its own rules change (Unbelievable Luck: Accidental Shot once per hour; Dragonblood Paragon: Tail Toxin twice per day with the Venomtail
 * choice). Rules whose predicate the sheet decides only (level, Enhancement, the feat's own choice).
 */
export function featFrequencyChanges(character: Character, feat: Pick<CharacterFeat, 'featId'>, rules: readonly ActiveRule[] = getActiveRules(character, ['ItemAlteration'])): FrequencyChange[] {
    const data = getFeatById(feat.featId);
    if (!data) return [];
    const out: FrequencyChange[] = [];
    const interval = featFrequencyOverride(character, feat, rules);
    const mine = rules.filter(ar => ar.rule.property === 'frequency-max' || (ar.rule.property === 'frequency-per' && ar.rule.itemType === 'action'))
        .filter(ar => featFrequencyNotRead(ar.rule as Record<string, unknown>, foundrySlug(ar.source.name)) === null);
    const facts = buildSheetFacts(character);
    const flags = buildRuleFlags(character, undefined, facts);
    const carries = (ar: ActiveRule) => ar.source.kind === 'feat' && (ar.source.id === data.id || ar.source.id === data.rawId || foundrySlug(ar.source.name) === foundrySlug(data.name));
    type Hit = { ar: ActiveRule; value: number | string };
    const feat0: Hit[] = [];
    const actions = new Map<string, Hit[]>();
    for (const ar of mine) {
        const rule = ar.rule as Record<string, unknown>;
        const target = targetOf(rule);
        const remaining = rest(rule.predicate);
        if (remaining !== undefined && evaluateSheetPredicate(remaining, factsForRule(facts, ar)) !== 'pass') continue;
        if (rule.itemType === 'action') {
            if (!carries(ar) || target === undefined || target === 'own') continue;
            actions.set(target, [...(actions.get(target) ?? []), { ar, value: rule.property === 'frequency-per' ? String(rule.value) : (evaluateRuleNumber(rule.value, character, ar.selections, { flags }) ?? NaN) }]);
            continue;
        }
        const isTarget = target === 'own' ? carries(ar) : target === foundrySlug(data.name);
        if (!isTarget) continue;
        const value = evaluateRuleNumber(rule.value, character, ar.selections, { flags });
        if (value !== undefined) feat0.push({ ar, value });
    }
    const base = data.frequency?.max ?? 1;
    const maxOf = (hits: Hit[], start: number): { max: number; refs: RuleSource[] } | undefined => {
        const used = hits.filter(h => typeof h.value === 'number' && !Number.isNaN(h.value));
        if (used.length === 0) return undefined;
        let max = start;
        const mode = (h: Hit) => String(h.ar.rule.mode);
        for (const h of used.filter(h => mode(h) === 'override')) max = h.value as number;
        for (const h of used.filter(h => mode(h) === 'upgrade')) max = Math.max(max, h.value as number);
        for (const h of used.filter(h => mode(h) === 'downgrade')) max = Math.min(max, h.value as number);
        for (const h of used.filter(h => mode(h) === 'add')) max += h.value as number;
        const refs: RuleSource[] = [];
        for (const h of used) if (!refs.some(r => r.id === h.ar.source.id && r.name === h.ar.source.name)) refs.push(h.ar.source);
        return { max, refs };
    };
    const own = maxOf(feat0.filter(h => h.ar.rule.property === 'frequency-max'), base);
    if (own && own.max !== base) out.push({ max: own.max, ...(interval?.per ? { per: interval.per } : {}), sourceRefs: own.refs });
    else if (interval) out.push({ per: interval.per, sourceRefs: interval.sourceRefs });
    for (const [slug, hits] of actions) {
        const actionName = actionNameOf(slug);
        if (!actionName) continue;
        const per = hits.filter(h => h.ar.rule.property === 'frequency-per').map(h => String(h.value)).sort((a, b) => FREQUENCY_INTERVALS.indexOf(a) - FREQUENCY_INTERVALS.indexOf(b))[0];
        const uses = maxOf(hits.filter(h => h.ar.rule.property === 'frequency-max'), 1);
        const refs = hits.map(h => h.ar.source).filter((s, i, all) => all.findIndex(o => o.id === s.id && o.name === s.name) === i);
        out.push({ actionName, ...(per ? { per } : {}), ...(uses ? { max: uses.max } : {}), sourceRefs: refs });
    }
    return out;
}

/** «Frequenza: 3 volte al giorno (Many Guises)», «Accidental Shot: una volta all'ora (Unbelievable Luck)»: the lines of the detail of a feat entry */
export function featFrequencyLines(character: Character, feat: Pick<CharacterFeat, 'featId'>, t: (key: string) => string, language: string): string[] {
    const baseDay = getFeatById(feat.featId)?.frequency?.per ?? 'day';
    return featFrequencyChanges(character, feat).map(change => {
        const per = change.per ?? (baseDay === 'day' ? 'day' : baseDay);
        // one use is the interval's own text («once per hour»); several uses are «3 times per day»
        const what = change.max !== undefined && change.max !== 1
            ? t('feats.frequencyUses').replace('{n}', String(change.max)).replace('{per}', t(`feats.frequencyPer.${per}`))
            : t(`feats.frequencyInterval.${per}`);
        const source = change.sourceRefs.map(s => localizedRuleSourceName(s, language, character)).join(', ');
        if (change.actionName) {
            const name = language === 'it' ? getContentNameIt('action', change.actionName) ?? change.actionName : change.actionName;
            return t('feats.frequencyAction').replace('{action}', name).replace('{what}', what).replace('{source}', source);
        }
        return t('feats.frequencyChanged').replace('{interval}', what).replace('{source}', source);
    });
}

/**
 * The description of a feat WITHOUT its own base frequency line («<p><strong>Frequency</strong> once per day</p>») when the sheet changes the frequency (a feat shortens the interval or
 * adds uses: `featFrequencyLines` is then the line the player reads, with its source). At the table only the effective frequency shows; the base one stays when nothing changes it.
 */
export function descriptionWithEffectiveFrequency(rawHtml: string, character: Character, feat: Pick<CharacterFeat, 'featId'>): string {
    // The dice of the inline roll at the sheet's level (Pummeling Whirlpool: 11d6 from level 17, lotto I2): every detail of an owned feat passes here
    const html = descriptionWithLevelDamage(rawHtml, character, feat);
    // Only a change of THIS feat's own frequency (not the one of an action the feat modifies: Unbelievable Luck's Accidental Shot is another text)
    if (!featFrequencyChanges(character, feat).some(change => !change.actionName)) return html;
    return html.replace(/^(\s*)<p>\s*<strong>\s*(?:Frequency|Frequenza)\s*<\/strong>[^<]*<\/p>\s*(?:<hr\s*\/?>\s*)?/i, '$1');
}

/**
 * The frequency interval the sheet gives this feat entry when a rule changes it (the shortest of the rules that apply), with the names of the sources; undefined when none does.
 * `feat` is the entry of `character.feats` (its `featId` may be the slug or the Foundry `_id`).
 */
export function featFrequencyOverride(character: Character, feat: Pick<CharacterFeat, 'featId'>, rules: readonly ActiveRule[] = getActiveRules(character, ['ItemAlteration'])): FeatFrequency | undefined {
    const data = getFeatById(feat.featId);
    if (!data) return undefined;
    // Only the interval of a FEAT target here; the action targets and the uses per day are `featFrequencyChanges`
    const mine = rules.filter(ar => ar.rule.property === 'frequency-per' && ar.rule.itemType !== 'action' && featFrequencyNotRead(ar.rule as Record<string, unknown>, foundrySlug(ar.source.name)) === null);
    if (mine.length === 0) return undefined;
    const facts = buildSheetFacts(character);
    let best: FeatFrequency | undefined;
    for (const ar of mine) {
        const rule = ar.rule as Record<string, unknown>;
        const target = targetOf(rule);
        const isTarget = target === 'own'
            ? ar.source.kind === 'feat' && (ar.source.id === data.id || ar.source.id === data.rawId || foundrySlug(ar.source.name) === foundrySlug(data.name))
            : target === foundrySlug(data.name);
        if (!isTarget) continue;
        const remaining = rest(rule.predicate);
        if (remaining !== undefined && evaluateSheetPredicate(remaining, factsForRule(facts, ar)) !== 'pass') continue;
        const per = rule.value as string;
        if (typeof per !== 'string') continue;
        if (!best || FREQUENCY_INTERVALS.indexOf(per) < FREQUENCY_INTERVALS.indexOf(best.per)) best = { per, sources: [ar.source.name], sourceRefs: [ar.source] };
        else if (per === best.per && !best.sources.includes(ar.source.name)) { best.sources.push(ar.source.name); best.sourceRefs.push(ar.source); }
    }
    return best;
}
