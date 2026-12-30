/**
 * Tratti dell'attore concessi dalle regole `ActorTraits` di Foundry (Ghost Dedication -> undead, Home in the Deep ->
 * amphibious, Aiuvarin -> elf...). Foglia senza import di activeRules: `buildSheetFacts` li somma ai tratti
 * dell'ascendenza, cosi' i predicati `self:trait:<x>` li vedono.
 *
 * Regole: i tratti `add` si sommano a quelli dell'ascendenza, poi i `remove` li tolgono (un tratto rimosso resta
 * falso anche se l'ascendenza o un'altra regola lo da). Una regola con predicato non deciso o fallito non conta;
 * un riferimento a una scelta non fatta (`{item|flags.system.rulesSelections.traitOne}`) non da nulla.
 */

import { resolveSelectionRef } from './ruleValues';

export interface ActorTraitsRuleInput {
    rule: { add?: unknown; remove?: unknown; [k: string]: unknown };
    selections: Record<string, unknown>;
}

function traitList(value: unknown, selections: Record<string, unknown>): string[] {
    const list = Array.isArray(value) ? value : value === undefined ? [] : [value];
    const out: string[] = [];
    for (const item of list) {
        const v = resolveSelectionRef(item, selections);
        if (typeof v !== 'string') continue;
        const slug = v.trim().toLowerCase();
        if (slug && !slug.includes('{')) out.push(slug);
    }
    return out;
}

/** Tratti finali: `base` (ascendenza) piu' gli `add` delle regole, meno i `remove`. Le regole vanno gia' filtrate per predicato. */
export function resolveActorTraits(base: Iterable<string>, rules: ActorTraitsRuleInput[]): Set<string> {
    const traits = new Set<string>(base);
    const removed: string[] = [];
    for (const { rule, selections } of rules) {
        for (const t of traitList(rule.add, selections)) traits.add(t);
        removed.push(...traitList(rule.remove, selections));
    }
    for (const t of removed) traits.delete(t);
    return traits;
}
