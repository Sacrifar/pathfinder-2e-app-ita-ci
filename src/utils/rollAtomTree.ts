import { classifyAtom } from './situationalToggles';

/**
 * The roll atoms of a predicate with how they combine (lotto R6): a leaf, or an `and` / `or` of nodes. A negation is pushed down to the atoms (De Morgan),
 * so `not`, `nor` and `nand` show as «not:A» with the right connective («solo se: A o B» for an `or`, «A e B» for an `and`).
 */
export type RollAtomTree = { atom: string } | { op: 'and' | 'or'; children: RollAtomTree[] };

/** How the listed atoms combine: one connective for all of them or, when «and» and «or» are mixed, the tree itself (written with parentheses) */
export type RollAtomsJoin = 'or' | 'and' | RollAtomTree;

function group(op: 'and' | 'or', kids: Array<RollAtomTree | null>): RollAtomTree | null {
    const children = kids.filter((k): k is RollAtomTree => k !== null).flatMap(k => ('op' in k && k.op === op ? k.children : [k]));
    return children.length === 0 ? null : children.length === 1 ? children[0] : { op, children };
}

/** A comparison on the current Hit Points (`{ lt: ['hp-percent', 25] }`) keeps its threshold, the atom «hp-percent:lt:25»: without it «below 50%» and «below 25%» read the same */
export function hpThresholdAtom(op: string, value: unknown): string | undefined {
    const [what, n] = Array.isArray(value) ? value : [];
    return what === 'hp-percent' && typeof n === 'number' && /^(?:lt|lte|gt|gte)$/.test(op) ? `hp-percent:${op}:${n}` : undefined;
}

export function rollAtomTree(predicate: unknown, negated = false): RollAtomTree | null {
    if (typeof predicate === 'string') {
        // A negated atom (`{ not: "target:trait:fungus" }`: +1 against targets that are NOT fungi) keeps its "not:" so the label says so
        if (classifyAtom(predicate) !== 'roll' || /^(?:heritage|ancestry|background|feat|skill|class):/.test(predicate)) return null;
        return { atom: negated ? `not:${predicate}` : predicate };
    }
    const list = (v: unknown, neg: boolean) => (Array.isArray(v) ? v : [v]).map(p => rollAtomTree(p, neg));
    if (Array.isArray(predicate)) return group(negated ? 'or' : 'and', predicate.map(p => rollAtomTree(p, negated)));
    if (predicate && typeof predicate === 'object') {
        const parts = Object.entries(predicate).map(([key, value]): RollAtomTree | null => {
            const hp = hpThresholdAtom(key, value);
            if (hp) return rollAtomTree(hp, negated);
            switch (key) {
                case 'or': return group(negated ? 'and' : 'or', list(value, negated));
                case 'and': return group(negated ? 'or' : 'and', list(value, negated));
                case 'not': return rollAtomTree(value, !negated);
                case 'nor': return group(negated ? 'or' : 'and', list(value, !negated));
                case 'nand': return group(negated ? 'and' : 'or', list(value, !negated));
                case 'lte': {
                    // `target:distance` at most N feet («within 30 feet»): the label keeps the number
                    const [what, max] = Array.isArray(value) ? value : [];
                    const side = typeof what === 'string' ? /^(target|origin):distance$/.exec(what)?.[1] : undefined;
                    return rollAtomTree(side && typeof max === 'number' ? `${side}:within:${max}` : value, negated);
                }
                default: return rollAtomTree(value, negated);
            }
        });
        return group(negated ? 'or' : 'and', parts);
    }
    return null;
}

/** The atoms of a tree, in order */
export const rollAtomTreeLeaves = (tree: RollAtomTree | null): string[] => (!tree ? [] : 'atom' in tree ? [tree.atom] : tree.children.flatMap(rollAtomTreeLeaves));

/** The roll atoms of a predicate, in order */
export function collectRollAtoms(predicate: unknown): string[] {
    return rollAtomTreeLeaves(rollAtomTree(predicate));
}

/** The tree with only the atoms `keep` accepts, written as `rename` says. A group left with one child gives way to it; an empty one goes. */
export function pruneRollAtomTree(tree: RollAtomTree | null, keep: (node: { atom: string }, parent: 'and' | 'or' | null) => boolean, rename: (atom: string) => string = a => a, parent: 'and' | 'or' | null = null): RollAtomTree | null {
    if (!tree) return null;
    if ('atom' in tree) return keep(tree, parent) ? { atom: rename(tree.atom) } : null;
    return group(tree.op, tree.children.map(c => pruneRollAtomTree(c, keep, rename, tree.op)));
}

/**
 * How the roll atoms an effect still shows combine: `or` when any one of them is enough («Tratto bersaglio: Costrutto o Terra»), `and` when all are needed,
 * the pruned tree for a mix of both («(Mentire o Intuire le Intenzioni) e il pericolo»), undefined for a single atom. `keep` says which atoms are still shown
 * (after the toggles and the own options are taken out), `rename` how the caller lists them (a choice resolved to the picked value).
 */
export function rollAtomsJoinOf(predicate: unknown, keep: (atom: string) => boolean, rename?: (atom: string) => string): RollAtomsJoin | undefined {
    const tree = pruneRollAtomTree(rollAtomTree(predicate), node => keep(node.atom), rename);
    if (!tree || 'atom' in tree) return undefined;
    return tree.children.every(c => 'atom' in c) ? tree.op : tree;
}
