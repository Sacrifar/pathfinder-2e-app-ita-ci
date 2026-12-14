/**
 * Condividi Cacciatore (Share Hunter's Edge), lato alleato: il Ranger con Shared Prey / Warden's Boon / Triple Threat gli concede «i benefici di Hunt Prey
 * e il suo hunter's edge» (allyBuffCatalog.ts, `ability:ranger:shared-hunters-edge:*`). Numeri, PAM e dadi sono regole dell'effetto accettato; qui c'e'
 * solo cio' che non e' una regola: la gittata di Hunt Prey (ignora la penalita' del 2° incremento), letta da `getRangePenaltyRules` come per il Ranger stesso.
 */

import type { Character } from '../types/character';

/** Prefisso delle chiavi di catalogo delle quattro voci */
export const SHARED_HUNTERS_EDGE_KEY_PREFIX = 'ability:ranger:shared-hunters-edge:';

/**
 * I dadi di precisione del vantaggio Precisione sono UNO per round contro la preda, da chiunque vengano: tutti i Ranger che li condividono con
 * l'alleato e il suo vantaggio proprio. I tick dello stesso gruppo sono alternative (accenderne uno spegne gli altri: `exclusiveGroup`).
 */
export const HUNTERS_EDGE_PRECISION_GROUP = 'hunters-edge-precision';

/** Slug dell'effetto accettato «Share Hunter's Edge (Precision)» (slug del nome, come lo legge `getActiveRules`) */
export const SHARED_PRECISION_EFFECT_SLUG = 'share-hunters-edge-precision';

/** L'alleato ha accettato (e non ha tolto) uno dei vantaggi condivisi da un Ranger */
export function hasSharedHuntersEdge(character: Character): boolean {
    return (character.activeEffects ?? []).some(e => e.fromAlly?.key.startsWith(SHARED_HUNTERS_EDGE_KEY_PREFIX) === true);
}
