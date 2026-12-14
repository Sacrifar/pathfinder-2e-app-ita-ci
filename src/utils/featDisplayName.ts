/**
 * Human-readable feat name from a stored featId (Foundry _id or name slug), optionally in Italian.
 * Falls back to a prettified slug when the feat is not in the loaded data.
 */

import { getFeats } from '../data/pf2e-loader';
import { getItTranslation } from '../data/translations';

let byId: Map<string, string> | null = null;

function lookup(featId: string): string | undefined {
    if (!byId) {
        byId = new Map();
        for (const f of getFeats()) {
            byId.set(f.id, f.name);
            if (f.rawId) byId.set(f.rawId, f.name);
        }
    }
    return byId.get(featId);
}

function prettifySlug(slug: string): string {
    return slug.split('-').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export function getFeatDisplayName(featId: string, language: 'en' | 'it' = 'en'): string {
    const name = lookup(featId) ?? prettifySlug(featId);
    if (language === 'it') return getItTranslation('feat', name).nameIt || name;
    return name;
}
