import type { CharacterFeat } from '../types/character';
import { getFeatById, type LoadedFeat } from '../data/pf2e-loader';

// These feats grant Domain Initiate with a domain picked on the parent feat
// (Seeker of Truths stores its spell). The deity's lists do not restrict that pick.
export const DOMAIN_INITIATE_FEATS: readonly string[] = [
    'Dedication to the Five', 'Diabolic Usurpation', "Liberty's Promise", "Listener's Boon", 'Seeker of Truths', 'Unholy Pact',
];

export function domainInitiateSource(id: string): LoadedFeat | undefined {
    const feat = getFeatById(id);
    return feat && DOMAIN_INITIATE_FEATS.includes(feat.name) ? feat : undefined;
}

export function isDomainInitiateFromFeat(entry: CharacterFeat): boolean {
    if (!entry.grantedBy || entry.featId !== 'domain-initiate' && entry.featId !== getFeatById('domain-initiate')?.rawId) return false;
    return !!domainInitiateSource(entry.grantedBy);
}
