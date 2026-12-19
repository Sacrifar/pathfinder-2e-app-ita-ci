import type { LoadedFeat } from '../data/pf2e-loader';

/** A general feat slot takes any feat with the General trait, whatever its Foundry category (e.g. skill feats such as Battle Cry). */
export function isGeneralSlotFeat(feat: Pick<LoadedFeat, 'category' | 'traits'>): boolean {
    return feat.category === 'general' || feat.traits.includes('general');
}
