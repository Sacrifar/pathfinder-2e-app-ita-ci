/**
 * B730: tratti che un effetto RICEVUTO da un alleato aggiunge ai Colpi di chi lo ha (Aura di Fede: holy / unholy). L'effetto porta regole `AdjustStrike`
 * (`mode: add`, `property: traits`) con un predicato fatto solo di atomi `<opzione>:<valore>` sulla scelta dell'effetto stesso (`faith-trait:holy`).
 * Capacita' generale: vale per ogni effetto accettato dagli alleati (`fromAlly`) le cui regole abbiano questa forma; gli altri effetti non contano.
 */
import type { Character } from '../types/character';
import { getEffectById, type EffectDef } from '../data/effectLibrary';
import { effectPickedRollOptions, effectRulesOf, effectLevelOnSheet } from './effectInstances';

/** Il predicato e' fatto solo di atomi `<opzione>:<valore>` e tutti valgono per le scelte dell'effetto (un atomo che non sa leggere = non vale) */
function holdsForPicks(predicate: unknown, picks: Record<string, string>): boolean {
    if (predicate === undefined) return true;
    const atoms = Array.isArray(predicate) ? predicate : [predicate];
    return atoms.every(atom => {
        if (typeof atom !== 'string') return false;
        const sep = atom.lastIndexOf(':');
        return sep > 0 && picks[atom.slice(0, sep)] === atom.slice(sep + 1);
    });
}

/** Tratti aggiunti ai Colpi dagli effetti ricevuti dagli alleati (senza doppioni, in ordine) */
export function getAllyStrikeTraits(character: Character): string[] {
    const out: string[] = [];
    for (const effect of character.activeEffects ?? []) {
        if (!effect.fromAlly) continue;
        const def: EffectDef | undefined = getEffectById(effect.effectId);
        if (!def?.allyExtraRules) continue;
        const { level, active } = effectLevelOnSheet(def, effect, character);
        if (!active) continue;
        const picks = effectPickedRollOptions(def, effect.choices);
        for (const rule of effectRulesOf(def, level, effect.choices ?? {})) {
            if (rule.key !== 'AdjustStrike' || rule.property !== 'traits' || rule.mode !== 'add' || typeof rule.value !== 'string' || !rule.value) continue;
            if (holdsForPicks(rule.predicate, picks) && !out.includes(rule.value)) out.push(rule.value);
        }
    }
    return out;
}
