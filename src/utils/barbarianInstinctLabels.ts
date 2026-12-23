/**
 * Etichette delle scelte d'istinto del Barbaro mostrate nella tab Furia (tipo di drago, tradizioni della Superstizione).
 * Il nome italiano dei draghi è quello già usato per il Discepolo del Drago (DRAGON_TYPES); i draghi senza nome IT
 * ripiegano sull'inglese con l'iniziale maiuscola.
 */
import { DRAGON_TYPES } from './dragonDisciple';

/** "cinder" -> "Cenere" (it) / "Cinder" (en) */
export function dragonInstinctName(dragon: string, language: string): string {
    const known = DRAGON_TYPES[dragon];
    if (language === 'it' && known?.nameIt) return known.nameIt;
    return known?.name ?? dragon.charAt(0).toUpperCase() + dragon.slice(1);
}

/** "arcane + occult" pair of Superstition Instinct as "Arcano + Occulto" (`t` = UI dictionary, keys `traditions.<name>`). */
export function superstitionPairLabel(pair: readonly [string, string], t: (key: string) => string): string {
    const label = (tradition: string) => {
        const key = `traditions.${tradition}`;
        const text = t(key);
        return text !== key ? text : tradition.charAt(0).toUpperCase() + tradition.slice(1);
    };
    return `${label(pair[0])} + ${label(pair[1])}`;
}
