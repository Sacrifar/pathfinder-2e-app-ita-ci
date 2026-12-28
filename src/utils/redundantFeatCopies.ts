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

type Entry = Pick<CharacterFeat, 'featId' | 'level' | 'source' | 'grantedBy' | 'choices' | 'choiceMap' | 'slotType' | 'planChoiceId' | 'choiceParentId'>;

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

export const hasChoices = (entry: Entry) => !!entry.choices?.some(Boolean) || Object.values(entry.choiceMap ?? {}).some(Boolean);

/** A legacy child without a stable parent key usually shares its level and slot. */
export function grantParents<T extends Pick<Entry, 'level' | 'slotType' | 'planChoiceId'>>(
    parents: T[], child: Partial<Pick<Entry, 'choiceParentId' | 'level' | 'slotType'>>,
): T[] {
    if (parents.length < 2) return parents;
    const keyed = child.choiceParentId && parents.filter(p => p.planChoiceId === child.choiceParentId);
    if (keyed && keyed.length) return keyed;
    const same = parents.filter(p => p.level === child.level && p.slotType === child.slotType);
    return same.length ? same : parents;
}

/**
 * Copie in eccesso tra le voci già filtrate per livello, da segnalare anche nel piano.
 * Per i talenti concessi da un'origine restano tante voci quante ne da' la singola fonte automatica che ne da' di piu' (il Nano dell'Incudine ne da' due): prima
 * quelle con una scelta fatta, poi quelle di livello piu' basso, poi quelle dell'origine.
 */
export function redundantFeatCopies<T extends Entry>(
    entries: readonly T[],
    lookup: (featId: string) => { id: string; repeatable: boolean } | undefined,
    // Only the owner of an immutable view with a stable resolver can reuse this decision.
    cache?: WeakMap<readonly T[], Set<T>>,
): Set<T> {
    const known = cache?.get(entries);
    if (known) return known;
    // The catalog memoizes one reference per definition. Two distinct definitions
    // can have the same slug, while a slug and its Foundry ID share a reference.
    const groups = new Map<NonNullable<ReturnType<typeof lookup>>, T[]>();
    const redundant = new Set<T>();
    let competing = false;
    for (const entry of entries) {
        const feat = lookup(entry.featId);
        if (!feat) continue;
        const group = groups.get(feat);
        if (group) {
            group.push(entry);
            if (!feat.repeatable) competing = true;
        } else groups.set(feat, [entry]);
    }
    // Decide the parents of ALL candidates before ranking any of them. A
    // repeatable entry can also be the middle link of a discarded branch.
    const visit = (feat: NonNullable<ReturnType<typeof lookup>>) => {
        const candidates = groups.get(feat);
        if (!candidates || settled.has(feat)) return;
        settled.add(feat); // tolerate cyclic legacy data
        const group = candidates.filter(child => {
            if (!child.grantedBy || child.source !== 'bonus') return true;
            const source = lookup(child.grantedBy);
            if (!source) return true;
            visit(source);
            const owners = grantParents(groups.get(source) ?? [], child);
            if (!owners.length || owners.some(p => !redundant.has(p))) return true;
            redundant.add(child);
            return false;
        });
        if (feat.repeatable || group.length < 2) return;
        const perSource = new Map<string, number>();
        for (const entry of group) {
            const source = automaticSourceOf(entry);
            if (source) perSource.set(source, (perSource.get(source) ?? 0) + 1);
        }
        const manual = (entry: Entry) => Number(isPlayerCopy(entry) && !entry.grantedBy);
        const kept = Math.max(1, ...perSource.values());
        group.sort(perSource.size
            ? (a, b) => Number(hasChoices(b)) - Number(hasChoices(a)) || (a.level ?? 1) - (b.level ?? 1)
                || Number(!!automaticSourceOf(b)) - Number(!!automaticSourceOf(a))
            : (a, b) => Number(hasChoices(b)) - Number(hasChoices(a)) || (a.level ?? 1) - (b.level ?? 1) || manual(a) - manual(b));
        for (const extra of group.slice(kept)) redundant.add(extra);
    };
    const settled = new Set<NonNullable<ReturnType<typeof lookup>>>();
    if (competing) for (const feat of groups.keys()) visit(feat);
    cache?.set(entries, redundant);
    return redundant;
}
