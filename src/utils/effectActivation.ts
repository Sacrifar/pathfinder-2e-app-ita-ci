/**
 * Switching a library effect on or off (`Character.activeEffects`).
 *
 * Temporary Hit Points (`TempHP` rule) are a consumable state, not a modifier: they are set ONCE, when the effect is
 * switched on, into the sheet's own temporary HP (`hitPoints.temporary`, the field of the HP dialog), and never again by
 * the recalculation (otherwise they would regenerate after damage). Core rule (and Foundry's TempHP rule element,
 * `onCreate`): temporary HP don't stack, the higher value wins, so activation only ever raises the current value.
 * Removing the effect does not touch the temporary HP (the player lowers them in the HP dialog when they expire or are
 * spent); the effect's `onTurnStart` refresh is a per-turn event the sheet runs only for received ally auras that
 ask for it (`renewAllyTempHp` in allyEffects.ts, called from `applyTurnStartEffects`).
 */

import type { ActiveEffect, Character } from '../types';
import { getEffectById } from '../data/effectLibrary';
import { getConditions } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules } from './activeRules';
import { getConditionSlug } from './conditionModifiers';
import { LIBRARY_EXTRA_RULE_KEYS } from './effectInstances';
import { conditionSlugOfUuid, isLastingConditionGrant } from './reminderConditions';

/** Temporary HP the effect grants right now (0 when it grants none or its formula/predicate gives nothing); `character` must already list the effect */
export function effectTempHp(character: Character, effect: ActiveEffect): number {
    let best = 0;
    const facts = buildSheetFacts(character);
    for (const { rule, source, selections } of getActiveRules(character, ['TempHP'])) {
        if (source.kind !== 'effect' || source.id !== effect.id) continue;
        const events = rule.events as { onCreate?: boolean } | undefined;
        if (events && events.onCreate === false) continue;
        if (evaluateSheetPredicate(rule.predicate, facts) === 'fail') continue;
        const value = evaluateRuleNumber(rule.value, character, selections);
        if (value !== undefined && value > best) best = Math.trunc(value);
    }
    return best;
}

/**
 * The stored toggles without those the effect brings with it (One with the Spirits: spirit damage): switched on again, it starts with them off, as the
 * choice belonged to the time before. Only for the entries whose toggleable options the sheet keeps (`LIBRARY_EXTRA_RULE_KEYS`): the same option of another source is left alone.
 */
function withoutOwnToggles(character: Character, effect: ActiveEffect): Character {
    const def = getEffectById(effect.effectId);
    const stored = character.activeToggles;
    if (!def || !stored?.length || !LIBRARY_EXTRA_RULE_KEYS[def.name]?.has('RollOption')) return character;
    const own = new Set(def.rules.filter(r => r.key === 'RollOption' && r.toggleable === true).map(r => String(r.option)));
    return stored.some(t => own.has(t)) ? { ...character, activeToggles: stored.filter(t => !own.has(t)) } : character;
}

/**
 * The conditions the effect leaves on the sheet (`isLastingConditionGrant`), stored like one set by hand and never below the value already there
 * (Player Core, «Damage and Conditions»: a drained creature stays drained after the affliction ends)
 */
function withLastingConditions(character: Character, effect: ActiveEffect): Character {
    const before = character.conditions ?? [];
    let conditions = before;
    for (const { rule, source } of getActiveRules(character, ['GrantItem'])) {
        if (source.kind !== 'effect' || source.id !== effect.id || !isLastingConditionGrant(rule)) continue;
        const slug = conditionSlugOfUuid(String(rule.uuid));
        const def = getConditions().find(c => c.name.toLowerCase().replace(/\s+/g, '-') === slug);
        if (!def) continue;
        const badge = (Array.isArray(rule.alterations) ? rule.alterations : []).find((a: unknown) => (a as { property?: string })?.property === 'badge-value') as { value?: unknown } | undefined;
        const value = typeof badge?.value === 'number' ? badge.value : 1;
        const own = conditions.find(c => getConditionSlug(c.id) === slug);
        if (!own) conditions = [...conditions, { id: def.id, value }];
        else if ((own.value ?? 1) < value) conditions = conditions.map(c => (c === own ? { ...c, value } : c));
    }
    return conditions === before ? character : { ...character, conditions };
}

/**
 * The character with the effect switched on (its temporary HP set when higher than the current ones, its lasting conditions stored). A stage of an
 * affliction replaces the card of the other stages (`EffectDef.affliction`): you are subjected to the effects of the new stage only
 */
export function activateEffect(character: Character, effect: ActiveEffect): Character {
    const affliction = getEffectById(effect.effectId)?.affliction;
    const others = (character.activeEffects ?? []).filter(e => !affliction || getEffectById(e.effectId)?.affliction !== affliction);
    const switchedOn: Character = { ...withoutOwnToggles(character, effect), activeEffects: [...others, effect] };
    const next = withLastingConditions(switchedOn, effect);
    const tempHp = effectTempHp(next, effect);
    const current = next.hitPoints?.temporary ?? 0;
    if (tempHp <= current) return next;
    return { ...next, hitPoints: { ...next.hitPoints, temporary: tempHp } };
}

/**
 * `after` without the effects that lasted as long as one that just left (`EffectDef.partOf`: the Invocations and the spirit trance). An effect whose
 * parent was never on stays: the player switched it on by hand. Received ones follow their offer. Same array when nothing is dropped.
 */
export function dropOrphanedParts(before: readonly ActiveEffect[], after: ActiveEffect[]): ActiveEffect[] {
    const own = (effects: readonly ActiveEffect[]) => new Set(effects.filter(e => !e.fromAlly).map(e => getEffectById(e.effectId)?.name));
    const left = own(after);
    const gone = [...own(before)].filter(name => !left.has(name));
    if (gone.length === 0) return after;
    const next = after.filter(e => e.fromAlly || !gone.includes(getEffectById(e.effectId)?.partOf));
    return next.length === after.length ? after : next;
}

/** The character without the effect and what lasted as long as it (its temporary HP stay, see the file comment) */
export function deactivateEffect(character: Character, effectInstanceId: string): Character {
    const effects = character.activeEffects ?? [];
    return { ...character, activeEffects: dropOrphanedParts(effects, effects.filter(e => e.id !== effectInstanceId)) };
}
