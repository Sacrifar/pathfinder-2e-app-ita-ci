/**
 * Condizioni concesse da una GrantItem che restano promemoria testuali (lotto F3): non cambiano nessun numero della scheda, quindi non diventano condizioni derivate
 * (grantedConditions.ts) e un effetto della libreria che le concede non le porta con sé (effectInstances.ts `isConditionGrant`). Modulo foglia.
 */
export const REMINDER_ONLY_CONDITIONS: ReadonlySet<string> = new Set(['quickened', 'invisible', 'immobilized', 'persistent-damage']);

/**
 * A grant that is not tied to its source (`onDeleteActions.grantee: 'detach'`): the condition outlives the effect that imposed it (Zerk, stage 2: Drained
 * lasts for its normal duration). An effect puts it among the stored conditions when it is switched on (effectActivation.ts), so it is not also derived.
 */
export const isLastingConditionGrant = (rule: { [k: string]: unknown }): boolean =>
    (rule.onDeleteActions as { grantee?: unknown } | undefined)?.grantee === 'detach';

/** Slug of the condition a `Compendium.pf2e.conditionitems.Item.<Name>` uuid points to (`Persistent Damage` → `persistent-damage`) */
export function conditionSlugOfUuid(uuid: string): string {
    return uuid.replace(/^.*Item\./, '').toLowerCase().replace(/\s+/g, '-');
}
