/**
 * Lotto F2. `ItemAlteration` `pd-recovery-dc` (Foundry: the DC of the flat check that ends one Persistent Damage condition, `system.persistent.dc`, 15 by default):
 * feats, heritages and worn items that lower it for a kind of damage (Fire Savvy: fire 10; Cindersoul: acid, bleed, poison 10; Steelskin Hobgoblin: 13).
 *
 * Rules (Player Core, condition Persistent Damage): flat check DC 15, DC 10 with appropriate assistance. The feats that lower it say «reduced from 15 to 10, or from
 * 10 to 5 after receiving especially appropriate assistance»: the assisted DC is always the DC minus 5.
 * Foundry modes on the DC (`AELikeRuleElement.getNewValue`): downgrade = min, upgrade = max, override = the value, add / subtract / remove = +/- the value; applied by priority
 * (the rule's own, or the default of its mode + 100), then in list order. A rule whose predicate holds only on the target or at the table (a roll option nobody sets:
 * Toothy Knife) is not read: the reader and the K16 detector ask the same question (`persistentRecoveryNotRead`).
 */
import type { Character } from '../types';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules, type ActiveRule, type RuleSource } from './activeRules';
import { automaticRecoveryRules } from './automaticRecovery';

export const PERSISTENT_RECOVERY_BASE_DC = 15;
/** DC reduction with appropriate assistance (Player Core) */
export const PERSISTENT_ASSISTED_REDUCTION = 5;

/** Damage types a persistent damage can have (the tracker's list, gmCombatantConditions.ts, without `untyped`) */
export const PERSISTENT_RECOVERY_TYPES: readonly string[] = ['acid', 'bleed', 'cold', 'electricity', 'fire', 'force', 'mental', 'poison', 'sonic', 'spirit', 'vitality', 'void'];

/** Damage categories of the types above (the module's own table: bleed is physical, mental / poison / spirit have none) */
const CATEGORY_OF: Record<string, string> = {
    bleed: 'physical', acid: 'energy', cold: 'energy', electricity: 'energy', fire: 'energy', force: 'energy', sonic: 'energy', vitality: 'energy', void: 'energy',
};

/** Foundry's default priority of each mode (+100 for an ItemAlteration), used when the rule has no `priority` */
const MODE_PRIORITY: Record<string, number> = { multiply: 10, add: 20, subtract: 20, remove: 20, downgrade: 30, upgrade: 40, override: 50 };
const MODES = new Set(['add', 'subtract', 'remove', 'downgrade', 'upgrade', 'override']);
const DAMAGE_ATOM = /^item:damage:(?:type|category):[a-z-]+$/;

const isPdRule = (rule: Record<string, unknown>): boolean => rule.key === 'ItemAlteration' && rule.property === 'pd-recovery-dc';

/** Every atom of a predicate (nested `and` / `or` / `not` included) */
function atomsOf(p: unknown, out: string[] = []): string[] {
    if (typeof p === 'string') out.push(p);
    else if (Array.isArray(p)) p.forEach(x => atomsOf(x, out));
    else if (p && typeof p === 'object') Object.values(p as Record<string, unknown>).forEach(x => atomsOf(x, out));
    return out;
}

/**
 * Why the reader does NOT read a `pd-recovery-dc` rule, or null when it does: a value that is not a number, a mode outside the list, or an atom that is not about the
 * damage type or category (a roll option of an item, a toggle at the table: the DC would need a confirmation nobody has).
 */
export function persistentRecoveryNotRead(rule: Record<string, unknown>): string | null {
    if (!isPdRule(rule)) return 'not-pd-recovery';
    if (rule.itemType !== 'condition') return 'not-condition';
    if (typeof rule.value !== 'number' || !MODES.has(String(rule.mode))) return 'value-or-mode';
    if (atomsOf(rule.predicate).some(a => !DAMAGE_ATOM.test(a) && !/^(?:self|feat|heritage|ancestry|class):/.test(a))) return 'table-atom';
    return null;
}

/** The predicate with its damage atoms settled for `damageType` (`{ and: [] }` = true, `{ or: [] }` = false) */
function settle(p: unknown, damageType: string): unknown {
    if (typeof p === 'string') {
        const m = /^item:damage:(type|category):([a-z-]+)$/.exec(p);
        if (!m) return p;
        const holds = m[1] === 'type' ? m[2] === damageType : CATEGORY_OF[damageType] === m[2];
        return holds ? { and: [] } : { or: [] };
    }
    if (Array.isArray(p)) return p.map(x => settle(x, damageType));
    if (p && typeof p === 'object') return Object.fromEntries(Object.entries(p as Record<string, unknown>).map(([k, v]) => [k, settle(v, damageType)]));
    return p;
}

export interface PersistentRecovery { dc: number; assistedDc: number; sources: string[]; sourceRefs: RuleSource[] }

/** The DC of the flat check that ends a persistent damage of `damageType` for this character, with the names of the sources that changed it */
export function persistentRecoveryDC(character: Character, damageType: string, rules: readonly ActiveRule[] = getActiveRules(character, ['ItemAlteration'])): PersistentRecovery {
    const mine = rules
        .map((ar, order) => ({ ar, order }))
        .filter(({ ar }) => persistentRecoveryNotRead(ar.rule as Record<string, unknown>) === null)
        .sort((a, b) => {
            const pa = (a.ar.rule.priority as number | undefined) ?? (MODE_PRIORITY[String(a.ar.rule.mode)] ?? 50) + 100;
            const pb = (b.ar.rule.priority as number | undefined) ?? (MODE_PRIORITY[String(b.ar.rule.mode)] ?? 50) + 100;
            return pa - pb || a.order - b.order;
        });
    const facts = mine.length > 0 ? buildSheetFacts(character) : undefined;
    let dc = PERSISTENT_RECOVERY_BASE_DC;
    const sources: string[] = [];
    const sourceRefs: RuleSource[] = [];
    for (const { ar } of mine) {
        const rule = ar.rule as Record<string, unknown>;
        if (evaluateSheetPredicate(settle(rule.predicate, damageType), facts!) !== 'pass') continue;
        const value = rule.value as number;
        const next = rule.mode === 'downgrade' ? Math.min(dc, value)
            : rule.mode === 'upgrade' ? Math.max(dc, value)
                : rule.mode === 'override' ? value
                    : rule.mode === 'add' ? dc + value
                        : dc - value;
        const clamped = Math.max(next, 0);
        if (clamped !== dc && !sources.includes(ar.source.name)) { sources.push(ar.source.name); sourceRefs.push(ar.source); }
        dc = clamped;
    }
    // «automatically succeed at flat checks to recover from persistent bleed damage» (Ichthyosis Mutagen): DC 0 for that type
    for (const ar of automaticRecoveryRules(character)) {
        if (evaluateSheetPredicate(settle(ar.rule.predicate, damageType), facts ?? buildSheetFacts(character)) !== 'pass') continue;
        sources.push(ar.source.name);
        sourceRefs.push(ar.source);
        dc = 0;
        break;
    }
    return { dc, assistedDc: Math.max(dc - PERSISTENT_ASSISTED_REDUCTION, 0), sources, sourceRefs };
}

/** The damage types whose recovery DC is not the standard 15 (empty when no source changes it) */
export function persistentRecoveryByType(character: Character): Array<PersistentRecovery & { damageType: string }> {
    const rules = getActiveRules(character, ['ItemAlteration']);
    if (!rules.some(ar => persistentRecoveryNotRead(ar.rule as Record<string, unknown>) === null) && automaticRecoveryRules(character).length === 0) return [];
    return PERSISTENT_RECOVERY_TYPES
        .map(damageType => ({ damageType, ...persistentRecoveryDC(character, damageType, rules) }))
        .filter(r => r.dc !== PERSISTENT_RECOVERY_BASE_DC);
}
