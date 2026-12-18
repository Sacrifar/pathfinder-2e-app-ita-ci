/**
 * Se la scheda ha più copie di un talento non ripetibile, le voci restano tutte in `character.feats`, ma l'effetto
 * si applica una volta sola. Modulo senza dipendenze (lo legge featSlotUsage, che non puo' importare il loader).
 */
import type { CharacterFeat } from '../types/character';
import { isSpecializationGrantTag } from './grantTags';

export const HERITAGE_GRANT_PREFIX = 'heritage-grant:';
export const BACKGROUND_GRANT_PREFIX = 'background-grant:';
export const BACKGROUND_SKILL_GRANT_PREFIX = 'background-skill:';
export const CLASS_FEATURE_FEAT_GRANT_PREFIX = 'class-feature-feat:';

type Entry = Pick<CharacterFeat, 'featId' | 'level' | 'source' | 'grantedBy' | 'choices' | 'choiceMap'>;

/** La copia propria del background e' la sola voce «bonus» senza `grantedBy` (backgroundItemFeats.ts) */
const OWN_BACKGROUND_TAG = 'background-own';

/** La fonte automatica di una voce (undefined: l'ha presa il giocatore, o la da' un'altra cosa) */
export function automaticSourceOf(entry: Pick<CharacterFeat, 'source' | 'grantedBy'>): string | undefined {
    const tag = entry.grantedBy;
    if (!tag) return entry.source === 'bonus' ? OWN_BACKGROUND_TAG : undefined;
    return [HERITAGE_GRANT_PREFIX, BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX, CLASS_FEATURE_FEAT_GRANT_PREFIX]
        .some(prefix => tag.startsWith(prefix)) ? tag : undefined;
}

/**
 * La voce che il giocatore ha preso di persona (uno slot, una scelta dell'eredita'): e' la sola che copre la concessione di
 * un'origine. Le voci concesse da altro (talenti, moduli di classe) non coprono: si tolgono da sole quando c'e' un'altra copia,
 * e se contassero le due concessioni si toglierebbero a turno a ogni ricalcolo.
 */
export function isPlayerCopy(entry: Pick<CharacterFeat, 'source' | 'grantedBy'>): boolean {
    if (entry.source === 'bonus') return false;
    const tag = entry.grantedBy ?? '';
    return !tag.startsWith(HERITAGE_GRANT_PREFIX) && !isSpecializationGrantTag(tag);
}

const hasChoices = (entry: Entry) => !!entry.choices?.some(Boolean) || Object.values(entry.choiceMap ?? {}).some(Boolean);

/**
 * Copie in eccesso tra le voci già filtrate per livello, da segnalare anche nel piano.
 * Per i talenti concessi da un'origine restano tante voci quante ne da' la singola fonte automatica che ne da' di piu' (il Nano dell'Incudine ne da' due): prima
 * quelle con una scelta fatta, poi quelle di livello piu' basso, poi quelle dell'origine.
 */
export function redundantFeatCopies<T extends Entry>(
    entries: readonly T[],
    lookup: (featId: string) => { id: string; repeatable: boolean } | undefined,
): Set<T> {
    const groups = new Map<string, T[]>();
    for (const entry of entries) {
        const feat = lookup(entry.featId);
        if (!feat || feat.repeatable) continue;
        const group = groups.get(feat.id);
        if (group) group.push(entry);
        else groups.set(feat.id, [entry]);
    }
    const redundant = new Set<T>();
    for (const group of groups.values()) {
        if (group.length < 2) continue;
        const perSource = new Map<string, number>();
        for (const entry of group) {
            const source = automaticSourceOf(entry);
            if (source) perSource.set(source, (perSource.get(source) ?? 0) + 1);
        }
        if (perSource.size === 0) {
            // A granted copy (including a muse or another feat) takes precedence
            // over a manual one. Keep all entries in the saved plan.
            const manual = (entry: Entry) => isPlayerCopy(entry) && !entry.grantedBy;
            const ordered = [...group].sort((a, b) => Number(manual(a)) - Number(manual(b))
                || a.level - b.level);
            for (const extra of ordered.slice(1)) redundant.add(extra);
            continue;
        }
        const kept = Math.max(...perSource.values());
        [...group]
            .sort((a, b) => Number(hasChoices(b)) - Number(hasChoices(a)) || (a.level ?? 1) - (b.level ?? 1)
                || Number(!!automaticSourceOf(b)) - Number(!!automaticSourceOf(a)))
            .slice(kept)
            .forEach(entry => redundant.add(entry));
    }
    return redundant;
}
