// The sources the NORMAL mode of the background / heritage audit runs in full (the full population only with AUDIT_FULL=1).
// Deterministic: it depends on the data and on the known list, never on chance or on the order of the loader.
import type { OriginSource } from './backgroundHeritageLib';

/** Skill-choice backgrounds are all of one shape (a skill and its feat): this many of them, the others only in the full run */
export const SKILL_CHOICE_SAMPLE = 3;

const sourceKey = (source: OriginSource) => `${source.kind}:${source.slug}`;

/** The shape of a rule: its key, and what tells apart the ways the app reads it */
export function ruleShape(rule: Record<string, unknown>): string {
    const key = String(rule.key);
    if (key === 'ActiveEffectLike') return `${key}:${String(rule.path).split('.').slice(0, 2).join('.')}`;
    if (key === 'GrantItem') {
        const uuid = String(rule.uuid);
        return `${key}:${uuid.includes('{') ? 'scelto' : /^Compendium\.pf2e\.([^.]+)\./.exec(uuid)?.[1] ?? 'altro'}${rule.predicate === undefined ? '' : ':con-condizione'}`;
    }
    if (key === 'ChoiceSet') return `${key}:${Array.isArray(rule.choices) ? 'lista' : 'aperta'}`;
    return `${key}${rule.predicate === undefined ? '' : ':con-condizione'}`;
}

const asksSomethingElseThanASkill = (source: OriginSource) => source.rules.some(r => r.key === 'ChoiceSet' && r.flag !== 'skill');
const asksASkill = (source: OriginSource) => source.skillChoices.length > 0 || source.rules.some(r => r.key === 'ChoiceSet' && r.flag === 'skill');

/**
 * Two sources are twins when their choices are built the same way: same kind, same shapes of rule, same boxes with as many options
 * (the six Season of Ghosts backgrounds differ only in the feat each variant gives).
 */
export function choiceShape(source: OriginSource): string {
    const boxes = source.rules.filter(r => r.key === 'ChoiceSet').map(r => `${String(r.flag)}=${Array.isArray(r.choices) ? r.choices.length : 'aperta'}`);
    return [source.kind, ...source.rules.map(ruleShape).sort(), ...boxes.sort()].join('|');
}

export interface NormalSample {
    sources: OriginSource[];
    /** Why each source is in, and how many with a choice stay out as twins of one that is in: for the report */
    counts: { shapes: number; ownChoices: number; skillChoices: number; causes: number; twinsLeftOut: number };
    /** `kind:slug` of each source in the sample, and why it is there */
    why: Map<string, string>;
}

/**
 * - one source for every shape of rule, for backgrounds and for heritages;
 * - one source for every shape of choice (every source with a choice of its own that is not just a skill, twins apart);
 * - a few skill-choice backgrounds;
 * - one source for every cause and every exception of the known list (`causeKeys`: the first keys of each), with the heritage of an
 *   order pair, so that each known row family stays under the ratchet.
 */
export function normalSample(all: OriginSource[], causeKeys: string[][]): NormalSample {
    const sorted = [...all].sort((a, b) => sourceKey(a).localeCompare(sourceKey(b)));
    const chosen = new Map<string, OriginSource>();
    const counts = { shapes: 0, ownChoices: 0, skillChoices: 0, causes: 0, twinsLeftOut: 0 };
    const take = (source: OriginSource | undefined, why: Exclude<keyof NormalSample['counts'], 'twinsLeftOut'>) => {
        if (!source || chosen.has(sourceKey(source))) return;
        chosen.set(sourceKey(source), source);
        reasons.set(sourceKey(source), why);
        counts[why]++;
    };
    const reasons = new Map<string, string>();
    const byKey = new Map(sorted.map(s => [sourceKey(s), s]));
    for (const keys of causeKeys) {
        const [kind, slug, , detail, other] = keys[0].split(':');
        take(byKey.get(`${kind}:${slug}`), 'causes');
        if (detail === 'ordine-diverso-con') take(byKey.get(`heritage:${other}`), 'causes');
    }
    const shapes = new Set([...chosen.values()].flatMap(s => s.rules.map(r => `${s.kind} ${ruleShape(r)}`)));
    for (const source of sorted) {
        const missing = source.rules.map(r => `${source.kind} ${ruleShape(r)}`).filter(shape => !shapes.has(shape));
        if (missing.length === 0) continue;
        source.rules.forEach(r => shapes.add(`${source.kind} ${ruleShape(r)}`));
        take(source, 'shapes');
    }
    const choiceShapes = new Set([...chosen.values()].filter(asksSomethingElseThanASkill).map(choiceShape));
    for (const source of sorted) {
        if (!asksSomethingElseThanASkill(source) || chosen.has(sourceKey(source))) continue;
        const shape = choiceShape(source);
        if (choiceShapes.has(shape)) { counts.twinsLeftOut++; continue; }
        choiceShapes.add(shape);
        take(source, 'ownChoices');
    }
    sorted.filter(asksASkill).slice(0, SKILL_CHOICE_SAMPLE).forEach(s => take(s, 'skillChoices'));
    return { sources: [...chosen.values()], counts, why: reasons };
}
