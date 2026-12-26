/**
 * Name of a switch row of the situational panel, in the UI language. Shared by the panel and by the guard that reads every row it can
 * show (situationalRowNames.test.ts): a name found only in English must turn that guard red.
 */
import { getConditions, getFeats, getWeapons, type LoadedFeat } from '../../data/pf2e-loader';
import { conditionNameTranslations, getContentNameIt } from '../../data/translations';
import { foundrySlug } from '../../utils/foundrySlug';
import { FEATHERLIGHT_FLETCHING_PREFIX } from '../../utils/rangeToggles';
import { SITUATION_ROW_NAMES_IT } from '../../data/situationRowNamesIt';
import { resolveAtomEntityName } from '../../hooks/useRollAtomFormatter';
import { localizeSourceByKind } from '../../utils/sourceNameLabel';
import { rollOptionToggleName } from '../../utils/rollOptionToggleName';

export const titleCase = (slug: string) => slug.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

// Bare roll options are the feat name without apostrophes ("Winter's Embrace" -> "winters-embrace"), which differs from the feat id.
// Built on first use (the game data is loaded after the start) and again when the list changes: getFeats returns another array when
// the custom pack changes
let featIndex: Map<string, LoadedFeat> | undefined;
let indexedFeats: LoadedFeat[] | undefined;
function featBySlug(): Map<string, LoadedFeat> {
    const feats = getFeats();
    if (!featIndex || indexedFeats !== feats) {
        indexedFeats = feats;
        featIndex = new Map(feats.map(f => [f.id, f]));
        for (const f of feats) {
            const key = f.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            if (!featIndex.has(key)) featIndex.set(key, f);
        }
    }
    return featIndex;
}

export function situationalRowName(atom: string, language: string, t: (key: string) => string): string {
    if (atom.startsWith(FEATHERLIGHT_FLETCHING_PREFIX)) {
        const slug = atom.slice(FEATHERLIGHT_FLETCHING_PREFIX.length);
        const weapon = getWeapons().find(w => foundrySlug(w.name) === slug);
        if (weapon) return (language === 'it' && getContentNameIt('equipment', weapon.name)) || weapon.name;
    }
    const key = `situational.situation.${atom}`;
    const known = t(key);
    if (known && known !== key) return known;
    const own = language === 'it' ? SITUATION_ROW_NAMES_IT[atom] : undefined;
    if (own) return own;
    const cond = atom.match(/^self:condition:([a-z-]+)(?::(\d+))?$/);
    if (cond) {
        const def = getConditions().find(c => c.name.toLowerCase().replace(/\s+/g, '-') === cond[1]);
        const name = (language === 'it' && conditionNameTranslations[cond[1]]) || def?.name || titleCase(cond[1]);
        return cond[2] ? `${name} ${cond[2]}` : name;
    }
    // «self:effect:touch-of-the-moon:3»: the last piece is a value, the row is the effect's name and that value
    const valued = atom.match(/^(self:effect:[a-z0-9-]+):(\d+)$/);
    if (valued) return `${situationalRowName(valued[1], language, t)} ${valued[2]}`;
    const last = atom.split(':').pop() || atom;
    const feat = featBySlug().get(last);
    if (feat) return localizeSourceByKind('feat', feat.name, language);
    // Effect, heritage, action or class feature named by its slug («commanders-banner» -> «Stendardo del Comandante»), then the prettified slug
    // Then the name of the toggleable RollOption itself (its Foundry label, or the item / feat that owns it: Fighter's Fork «Lunghezza Fluida»), then the prettified slug
    return resolveAtomEntityName('named', last, language, t) ?? rollOptionToggleName(atom, language) ?? titleCase(last);
}
