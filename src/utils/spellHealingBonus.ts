/**
 * Bonus alla guarigione degli incantesimi (B5): i FlatModifier con selettore `healing` / `inline-healing`
 * (Staff of Healing: +1..+4 a Heal; Ceremony of Sun's Gift: guarigione di Sunlight Healing) diventano spunte
 * opzionali sul tiro di cura dell'incantesimo (selettore `spell-healing`). Una spunta, mai sempre attiva:
 * l'oggetto o il lancio che la attiva (usare il bastone per quel lancio) lo conferma il giocatore.
 * `healing-received` (cura ricevuta) non è un tiro di incantesimo: non è letto qui.
 */
import type { Character } from '../types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getActiveRules, evaluateRuleNumber } from './activeRules';
import type { OptionalRollModifier } from './situationalEffects';

const HEALING_SELECTORS = new Set(['healing', 'inline-healing']);

function slugOf(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function hasFeat(character: Character, slug: string): boolean {
    // featId is the slug or the Foundry _id (rawId): characterHasEffectiveFeatId accepts both, and ignores an entry above the character's level
    return characterHasEffectiveFeatId(character, slug);
}

/** AND over the predicate; `item:slug:X` must be the spell, `item:type:` other than spell fails, `feat:X` reads the sheet, any other atom is left to the tick */
function predicateAllows(predicate: unknown, spellSlug: string, character: Character): boolean {
    const check = (node: unknown, negated: boolean): boolean => {
        if (typeof node === 'string') {
            let ok = true;
            if (node.startsWith('item:slug:')) ok = node.slice('item:slug:'.length) === spellSlug;
            else if (node.startsWith('item:type:')) ok = node.slice('item:type:'.length) === 'spell';
            else if (node.startsWith('feat:')) ok = hasFeat(character, node.slice('feat:'.length));
            else return true; // unknown atom: not decidable here, stays a tick
            return negated ? !ok : ok;
        }
        if (Array.isArray(node)) return negated ? node.some(n => !check(n, false)) : node.every(n => check(n, false));
        if (node && typeof node === 'object') {
            const o = node as Record<string, unknown>;
            if ('not' in o) return check(o.not, !negated);
            if (Array.isArray(o.or)) { const r = o.or.some(n => check(n, false)); return negated ? !r : r; }
            if (Array.isArray(o.and)) { const r = o.and.every(n => check(n, false)); return negated ? !r : r; }
        }
        return true;
    };
    return check(predicate ?? [], false);
}

/** Optional `spell-healing` ticks for a healing spell from the healing FlatModifiers of the sheet's active rules */
export function getSpellHealingBonusModifiers(character: Character, spell: { name: string; healingOnly?: boolean }): OptionalRollModifier[] {
    // A pure healing spell rolls its heal as the spell's damage roll; "damage + healing" spells (Heal) have a separate healing roll
    const tickSelector = spell.healingOnly ? 'spell-damage' : 'spell-healing';
    const spellSlug = slugOf(spell.name);
    const out: OptionalRollModifier[] = [];
    for (const ar of getActiveRules(character, ['FlatModifier'])) {
        const selector = ar.rule.selector;
        const selectors = (Array.isArray(selector) ? selector : [selector]).filter((s): s is string => typeof s === 'string');
        if (!selectors.some(s => HEALING_SELECTORS.has(s))) continue;
        if (!predicateAllows(ar.rule.predicate, spellSlug, character)) continue;
        const value = typeof ar.rule.value === 'number' || typeof ar.rule.value === 'string'
            ? evaluateRuleNumber(ar.rule.value, character, ar.selections) : undefined;
        if (typeof value !== 'number' || !value) continue;
        out.push({
            id: `healing:${ar.source.id}:${out.length}`,
            name: ar.source.name,
            bonus: value,
            bonusType: typeof ar.rule.type === 'string' ? ar.rule.type : 'untyped',
            selectors: [tickSelector],
            conditions: [],
            source: ar.source.name,
        });
    }
    return out;
}
