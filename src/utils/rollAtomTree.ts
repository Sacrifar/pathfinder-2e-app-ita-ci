import { classifyAtom } from './situationalToggles';

/**
 * The roll atoms of a predicate with how they combine (lotto R6): a leaf, or an `and` / `or` of nodes. A negation is pushed down to the atoms (De Morgan),
 * so `not`, `nor` and `nand` show as «not:A» with the right connective («solo se: A o B» for an `or`, «A e B» for an `and`).
 */
export type RollAtomTree = { atom: string } | { op: 'and' | 'or'; children: RollAtomTree[] };

function group(op: 'and' | 'or', kids: Array<RollAtomTree | null>): RollAtomTree | null {
    const children = kids.filter((k): k is RollAtomTree => k !== null).flatMap(k => ('op' in k && k.op === op ? k.children : [k]));
    return children.length === 0 ? null : children.length === 1 ? children[0] : { op, children };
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

const leaves = (tree: RollAtomTree | null): string[] => (!tree ? [] : 'atom' in tree ? [tree.atom] : tree.children.flatMap(leaves));

/** The roll atoms of a predicate, in order */
export function collectRollAtoms(predicate: unknown): string[] {
    return leaves(rollAtomTree(predicate));
}

/**
 * How the roll atoms an effect still shows combine: `or` when any one of them is enough («Tratto bersaglio: Costrutto o Terra»), `and` when all are needed,
 * undefined for a single atom or a mix of both (shown as a plain list, as before). `keep` says which atoms are still shown (after the toggles and the own options are taken out).
 */
export function rollAtomsJoinOf(predicate: unknown, keep: (atom: string) => boolean): 'or' | 'and' | undefined {
    const prune = (node: RollAtomTree | null): RollAtomTree | null => {
        if (!node) return null;
        if ('atom' in node) return keep(node.atom) ? node : null;
        return group(node.op, node.children.map(prune));
    };
    const tree = prune(rollAtomTree(predicate));
    if (!tree || 'atom' in tree) return undefined;
    return tree.children.every(c => 'atom' in c) ? tree.op : undefined;
}
