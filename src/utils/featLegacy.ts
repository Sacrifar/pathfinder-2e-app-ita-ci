import type { LoadedFeat } from '../data/pf2e-loader';

/** Talento pre-Remaster ("Legacy"): solo informativo. Senza `remaster` (dati custom) non è Legacy. */
export function isLegacyFeat(feat: Pick<LoadedFeat, 'remaster'> | undefined | null): boolean {
    return !!feat && feat.remaster === false;
}

/**
 * Nasconde i talenti Legacy dalla lista del picker. I talenti già scelti dal personaggio (`keepIds`, id slug o rawId)
 * restano sempre in lista (invariante builder-mode). Non tocca mai `character.feats`.
 */
export function filterLegacyFeats<T extends Pick<LoadedFeat, 'id' | 'rawId' | 'remaster'>>(
    feats: T[],
    hideLegacy: boolean,
    keepIds?: ReadonlySet<string>,
): T[] {
    if (!hideLegacy) return feats;
    return feats.filter(f => !isLegacyFeat(f) || !!keepIds?.has(f.id) || (!!f.rawId && !!keepIds?.has(f.rawId)));
}
