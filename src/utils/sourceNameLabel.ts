import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { getContentNameIt, conditionNameTranslations, heritageTranslations, ancestryTranslations, ancestryFeatureTranslations } from '../data/translations';
import { getEffectByName, effectNameIt } from '../data/effectLibrary';
import { getActiveLanguage } from './defaultLanguage';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { allyRulesEffectNameIt } from '../data/allyBuffCatalog';

export function situationalSource(entry: { source: string; sourceIt?: string; condition?: string }, language: string): string {
    const name = language === 'it' && entry.sourceIt ? entry.sourceIt : localizeSourceName(entry.source, language);
    return entry.condition ? `${name} · ${entry.condition}` : name;
}

/** Italian name of the rule source shown on an optional modifier (class feature, feat, action or item such as a weapon); English name otherwise. */
export function localizeSourceName(name: string, language: string): string {
    // Custom-pack sources are stored as `customPack:<Name>` (key of the rebuilt buffs): show only the name
    if (name.startsWith('customPack:')) return name.slice('customPack:'.length);
    if (language !== 'it') return name;
    const direct = lookupSourceNameIt(name);
    if (direct) return direct;
    // «Devise a Stratagem (Int)»: translate the base name and keep the qualifier in brackets
    const m = name.match(/^(.*?)\s*(\([^)]*\))$/);
    const base = m ? lookupSourceNameIt(m[1]) : undefined;
    return base ? `${base} ${m![2]}` : name;
}

function lookupSourceNameIt(name: string): string | undefined {
    // Backgrounds and ancestries come last: a name alone that is also a feat or an item keeps that name (use localizeSourceByKind when the kind is known)
    return getClassFeatureNameIt(name) || getContentNameIt('feat', name) || getContentNameIt('action', name) || getContentNameIt('equipment', name) || libraryEffectNameIt(name) || heritageTranslations[name]?.nameIt || conditionNameTranslations[name.toLowerCase().replace(/\s+/g, '-')]
        || getContentNameIt('background', name) || ancestryTranslations[name]?.nameIt || armorRuneNameIt(name);
}

/** Italian name of an armor property rune: the source of the rules an etched rune gives (armorRuneEffects.ts) */
export function armorRuneNameIt(name: string): string | undefined {
    return Object.values(ARMOR_PROPERTY_RUNES).find(r => r.name === name)?.nameIt;
}

/**
 * The name of a rule source in the UI language, looked up in the table of its kind: a name alone can be two things (the talisman
 * Lucky Keepsake and the feat), and backgrounds or ancestries have their own tables. Any other kind (feat, class feature...) is
 * looked up by name.
 */
export function localizeSourceByKind(kind: string, name: string, language: string): string {
    // A custom-pack source shows its own name, in every language
    if (name.startsWith('customPack:') || language !== 'it') return name.startsWith('customPack:') ? localizeSourceName(name, language) : name;
    // 'ancestry' is also the kind of the ancestry features' rules (Keen Eyes)
    const own = kind === 'ancestry' ? ancestryTranslations[name]?.nameIt ?? ancestryFeatureTranslations[name]?.nameIt
        : kind === 'heritage' ? heritageTranslations[name]?.nameIt
            : kind === 'background' ? getContentNameIt('background', name)
                : kind === 'effect' ? allyRulesEffectNameIt(name) ?? libraryEffectNameIt(name)
                    : kind === 'item' ? getContentNameIt('equipment', name)
                        : getContentNameIt('feat', name) || getContentNameIt('equipment', name) || getClassFeatureNameIt(name);
    return own || localizeSourceName(name, language);
}

/** Italian name of a library effect (Courageous Anthem -> Inno di Coraggio): the same table the effect browser uses. */
function libraryEffectNameIt(name: string): string | undefined {
    // Effects accepted from allies with hand-written rules (Share Hunter's Edge...) are not in the library but have a name override
    return effectNameIt(getEffectByName(name) ?? { name, category: 'other' });
}

/**
 * UI language of the LanguageProvider, for plain utilities that build roll labels outside React. READ-ONLY, never a write.
 * First the language the mounted provider registered (`getActiveLanguage`): it is right even when saving `pf2e-language` failed
 * (storage full: a new it-IT user sees Italian, and `setLanguage` changes the session language without a saved key). Then the saved choice
 * (`pf2e-language`) when valid, else 'en'. The provider resolves (and saves) the browser language once, when the app loads
 * (`resolveInitialLanguage`); calling that here mid-session could write the key and answer with a language different from the one
 * the provider is showing (a user who deleted every character, browser it-IT, UI in English). Without a provider and without a saved
 * choice the answer is 'en'.
 */
export function getStoredLanguage(): string {
    const active = getActiveLanguage();
    if (active) return active;
    try {
        const saved = localStorage.getItem('pf2e-language');
        return saved === 'it' || saved === 'en' ? saved : 'en';
    } catch {
        return 'en';
    }
}
