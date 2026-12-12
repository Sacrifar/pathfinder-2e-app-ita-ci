/**
 * Bonus ai danni degli incantesimi (lotto F3): i FlatModifier con selettore `spell-damage` (Burn It!, Oath of the Slayer, Psychic Duelist,
 * Infuse Void, Consecrate Spell...) diventano spunte opzionali sul tiro dei danni dell'incantesimo (selettore `spell-damage`), mai sempre attive:
 * la regola passa solo se il suo predicato non è falso per la scheda (interruttori spenti, talenti mancanti) e per l'incantesimo (`item:slug:`,
 * `item:trait:`, `item:type:`); un atomo che la scheda non decide (il bersaglio, la tradizione dell'incantesimo) resta una conferma del giocatore.
 * Il numero legge `@spell.rank` / `@spell.level` dal rango a cui si lancia. Cumulo: stesso tipo = vale il più alto (stackOptionalBonus);
 * due regole con lo stesso `slug` e tipo (Burn It! e la sua copia in Dokkaebi Fire) contano una volta, la più alta.
 * Le cure pure non lo ricevono (`healingOnly`: la cura ha le sue spunte, spellHealingBonus.ts).
 */
import type { Character } from '../types/character';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules, resolveSelectionRef } from './activeRules';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { SPELLSHAPE_BAR_SLUGS } from './spellshapeBarSlugs';
import type { OptionalRollModifier } from './situationalEffects';

export interface SpellDamageContext {
    name: string;
    traits?: string[];
    healingOnly?: boolean;
    /** The damage formula of the roll («2d6 fire»): a status bonus with a fixed damage type (Burn It!: «spells that deal fire damage») needs that type in it */
    damage?: string | null;
    /** The spellshape of the bar this spell is armed / was cast with (`getActiveSpellshape`): a rule whose predicate names a bar spellshape (`spellshape:consecrate-spell`) holds only for it */
    shapeId?: string;
}

function slugOf(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Gli atomi `item:*` e `feat:` si decidono dall'incantesimo e dalla scheda; ogni altro atomo non decidibile qui resta alla spunta (true) */
export function spellPredicateAllows(predicate: unknown, spell: SpellDamageContext, character: Character): boolean {
    const slug = slugOf(spell.name);
    const traits = (spell.traits ?? []).map(t => t.toLowerCase());
    const atom = (a: string): boolean | null => {
        if (a.startsWith('item:slug:')) return a.slice('item:slug:'.length) === slug;
        if (a.startsWith('item:type:')) return a.slice('item:type:'.length) === 'spell';
        if (a.startsWith('item:trait:')) return traits.includes(a.slice('item:trait:'.length));
        // Con effetto: il predicato `feat:X` è vero solo dal livello del talento (invariante del builder)
        if (a.startsWith('feat:')) return characterHasEffectiveFeatId(character, a.slice('feat:'.length));
        // A spellshape of the bar (lotto H3): armed (or cast) on THIS spell, not a switch of the situational panel. The others (Infuse Void) keep their own switch
        if (a.startsWith('spellshape:') && SPELLSHAPE_BAR_SLUGS.includes(a.slice('spellshape:'.length))) return spell.shapeId === a.slice('spellshape:'.length);
        // A spell is not a Strike (Oath of the Slayer: «action:strike» OR a champion focus spell): that branch is false for a spell roll
        if (a === 'action:strike') return false;
        return null;
    };
    const check = (node: unknown, negated: boolean): boolean => {
        if (typeof node === 'string') {
            const r = atom(node);
            if (r === null) return true;
            return negated ? !r : r;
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

/** `@spell.rank` / `@spell.level` replaced by the rank the spell is cast at (the evaluator does not know the spell) */
function withSpellRank(value: unknown, rank: number): unknown {
    return typeof value === 'string' ? value.replace(/@spell\.(?:rank|level)\b/g, String(rank)) : value;
}

/** The damage type of a rule: its own (Oath of the Slayer: spirit), or the pick of the feat when the data gives a template (Consecrate Spell: `{item|…consecrateSpellDamage}`); none while unpicked */
function damageTypeOf(raw: unknown, selections: Record<string, unknown>): string | undefined {
    if (typeof raw !== 'string' || !raw) return undefined;
    if (!raw.includes('{')) return raw;
    const picked = resolveSelectionRef(raw, selections);
    return typeof picked === 'string' && picked && !picked.includes('{') ? picked : undefined;
}

/** Optional `spell-damage` ticks for a damaging spell cast at `castRank`, from the `spell-damage` FlatModifiers of the sheet's active rules */
export function getSpellFlatDamageModifiers(character: Character, spell: SpellDamageContext, castRank: number): OptionalRollModifier[] {
    if (spell.healingOnly) return [];
    // The armed (or cast) spellshape of the bar is the situation the rules that name it ask for: the sheet's facts see it as on
    const shapeAtom = spell.shapeId && SPELLSHAPE_BAR_SLUGS.includes(spell.shapeId) ? `spellshape:${spell.shapeId}` : undefined;
    const facts = buildSheetFacts(shapeAtom ? { ...character, activeToggles: [...(character.activeToggles ?? []).filter(t => t !== shapeAtom), shapeAtom] } : character);
    const bySlug = new Map<string, OptionalRollModifier>();
    const out: OptionalRollModifier[] = [];
    for (const ar of getActiveRules(character, ['FlatModifier'])) {
        const rule = ar.rule;
        const selectors = [rule.selector, (rule as { selectors?: unknown }).selectors].flat().filter((s): s is string => typeof s === 'string');
        if (!selectors.includes('spell-damage')) continue;
        // Persistent / splash flat damage is a separate component, not a bonus to the direct damage
        if (rule.damageCategory === 'persistent' || rule.damageCategory === 'splash') continue;
        if (!spellPredicateAllows(rule.predicate, spell, character)) continue;
        // A status bonus with a fixed damage type counts only for a spell that deals that type (Burn It!: «spells … that deal fire damage»)
        if (rule.type === 'status' && typeof rule.damageType === 'string' && !rule.damageType.includes('{')
            && spell.damage !== undefined && !new RegExp(`\\b${rule.damageType}\\b`, 'i').test(spell.damage ?? '')) continue;
        if (evaluateSheetPredicate(rule.predicate, facts) === 'fail') continue;
        const value = typeof rule.value === 'number' || typeof rule.value === 'string'
            ? evaluateRuleNumber(withSpellRank(rule.value, castRank) as string | number, character, ar.selections) : undefined;
        if (typeof value !== 'number' || !value) continue;
        const bonusType = typeof rule.type === 'string' ? rule.type : 'untyped';
        const mod: OptionalRollModifier = {
            id: `spell-flat:${ar.source.id}:${out.length}`,
            name: ar.source.name,
            bonus: value,
            bonusType,
            selectors: ['spell-damage'],
            conditions: [],
            source: ar.source.name,
            castBound: true,
            // The rule's own damage type (Oath of the Slayer: spirit), read by the roll label; a template («{item|…}») is no type
            ...(damageTypeOf(rule.damageType, ar.selections) ? { damageType: damageTypeOf(rule.damageType, ar.selections) } : {}),
        };
        const slug = typeof rule.slug === 'string' ? `${rule.slug}|${bonusType}` : undefined;
        if (slug) {
            const prev = bySlug.get(slug);
            if (prev) { if (value > prev.bonus) { prev.bonus = value; prev.name = mod.name; prev.source = mod.source; } continue; }
            bySlug.set(slug, mod);
        }
        out.push(mod);
    }
    return out;
}

export { slugOf as spellSlug };
