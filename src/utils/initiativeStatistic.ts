/**
 * Initiative bonuses that hold only with one statistic. A roll of initiative asks for the selector `initiative-<statistic>` (getInitiativeCheck),
 * so a buff or a tick on it never reaches an initiative rolled with something else.
 */
import { skills as skillDefinitions } from '../data/skills';
import { foundrySlug } from './activeRules';

const SKILLS = new Set(skillDefinitions.map(s => s.id.toLowerCase()).filter(id => id !== 'lore'));

export const initiativeSelector = (statistic: string) => `initiative-${statistic}` as const;

/** The statistic a predicate atom names (`perception`, `deception`, `check:statistic:base:occultism`), or null for a condition of another kind */
export function initiativeStatisticOfAtom(atom: unknown): string | null {
    if (typeof atom !== 'string') return null;
    const named = /^check:statistic:base:([a-z-]+)$/.exec(atom)?.[1];
    if (named) return named;
    return atom === 'perception' || SKILLS.has(atom) ? atom : null;
}

/** The statistics an initiative predicate asks for (a top-level atom, or an `or` made only of statistics), or null when it asks for none */
export function initiativeStatisticsOfPredicate(predicate: unknown): string[] | null {
    if (!Array.isArray(predicate)) return null;
    for (const condition of predicate) {
        const or = (condition as { or?: unknown } | null)?.or;
        const atoms: unknown[] = Array.isArray(or) ? or : [condition];
        const statistics = atoms.map(initiativeStatisticOfAtom);
        if (statistics.length > 0 && statistics.every((s): s is string => s !== null)) return statistics;
    }
    return null;
}

/**
 * Sources whose text has no condition but the statistic rolled: the bonus is always on with it (no tick). A list by source, not by the shape of the
 * rule: The Trumpet has the same `perception` predicate but its text asks for a hearing-based check, and Operatic Adventurer for a crowd.
 * Battlefield Surveyor stays a tick (user decision, B180).
 */
const ALWAYS_WITH_STATISTIC = new Set([
    'feat:proximity-alert', 'feat:elven-instincts', 'feat:ambush-awareness', 'feat:eye-of-ozem', 'feat:harmlessly-cute',
    'heritage:ant-kholo', 'heritage:kanchil', 'background:escaped-from-time',
    // Zerk, stage 1: the effect is on because you are at that stage, so «+2 item bonus to Perception rolls for initiative» has no other condition
    'effect:zerk-stage-1',
]);

/** The statistic of an initiative rule applied by itself (see ALWAYS_WITH_STATISTIC), or null for every other rule */
export function automaticInitiativeStatistic(active: { rule: { [k: string]: unknown }; source: { kind: string; name: string } }): string | null {
    const { rule, source } = active;
    if (rule.key !== 'FlatModifier' || rule.selector !== 'initiative' || !ALWAYS_WITH_STATISTIC.has(`${source.kind}:${foundrySlug(source.name)}`)) return null;
    const statistics = initiativeStatisticsOfPredicate(rule.predicate);
    return statistics?.length === 1 ? statistics[0] : null;
}
