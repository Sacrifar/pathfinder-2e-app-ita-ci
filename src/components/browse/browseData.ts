import { foldName } from '../../utils/searchText';
import { getRemasterOldNames, type RemasterAliasCategory } from '../../data/remasterAliases';
import { getCatalogShieldHardnessLabel } from '../../utils/shieldStats';
import { formatBulk } from '../../utils/bulk';
import { formatAmount } from '../../utils/currency';
import { strikeTraitText, traitNameIt } from '../../utils/traitLabel';
import { skillActivityKey } from '../../utils/skillActivity';
import { foundrySlug } from '../../utils/foundrySlug';
import { localizeSpellRange, localizeSpellArea, localizeSpellSave, localizeSpellDamage, localizePrerequisiteLine, localizeCastTime, localizeSpellDuration } from '../../utils/spellText';
import {
    getFeats, getSpells, getWeapons, getArmor, getShields, getGear,
    getConditions, getActions, heritages, ancestries,
} from '../../data';
import { getDeities } from '../../data/deities';
import { getDeityRefName, getDeityFontKey } from '../../data/deityTranslations';
import type { DeityRef } from '../../types/deity';
import { DOMAINS } from '../../utils/clericDomainSystem';
import { getItTranslation } from '../../data/translations';

/**
 * Dataset delle categorie di /browse, condiviso con la ricerca rapida del pannello GM.
 * Estratto da ContentBrowser.tsx senza cambiarne il comportamento.
 */

export type ContentCategory = 'feats' | 'spells' | 'equipment' | 'conditions' | 'actions' | 'heritages' | 'deities';

export const CONTENT_CATEGORIES: ContentCategory[] = ['feats', 'spells', 'equipment', 'conditions', 'actions', 'heritages', 'deities'];

export interface BrowseItem {
    id: string;
    name: string;
    nameIt?: string;
    /** Raw (annotated) description, parsed at display time */
    description: string;
    descriptionIt?: string;
    /** Italian description with its markup and annotations (`rawDescriptionIt` of the loader): the detail renders it like the
     *  other details (icons of the action symbols, paragraphs, DC of the saves); `descriptionIt` is its flattened text */
    descriptionItRaw?: string;
    targetRolls?: boolean;
    /** Small tags shown in the list row and detail */
    tags: string[];
    traits: string[];
    rarity?: string;
    level?: number;
    /** Label/value pairs shown in the detail modal (labels are i18n keys) */
    meta: [string, string][];
    /** Filter values (string or string[]) keyed by filter key */
    f: Record<string, string | string[]>;
    /** Nome EN, nome IT e vecchi nomi pre-remaster, in minuscolo (la ricerca rapida ne ordina i risultati) */
    names: string[];
    /** `names` unite da spazi, per la ricerca per sottostringa */
    search: string;
}

export interface FilterDef { key: string; labelKey: string; options: string[]; }

export const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Built on first use (the `ancestries` live array is empty until the game data are loaded, phase 8) */
let ancestryBySlugCache: Map<string, (typeof ancestries)[number]> | null = null;
export function ancestryBySlug(): Map<string, (typeof ancestries)[number]> {
    if (!ancestryBySlugCache || ancestryBySlugCache.size === 0) ancestryBySlugCache = new Map(ancestries.map(a => [foundrySlug(a.name), a]));
    return ancestryBySlugCache;
}
export const sortOpts = (vals: Iterable<string>) =>
    Array.from(new Set(vals)).filter(Boolean).sort((a, b) => {
        const na = Number(a), nb = Number(b);
        return !isNaN(na) && !isNaN(nb) ? na - nb : a.localeCompare(b);
    });
const RARITY_ORDER = ['common', 'uncommon', 'rare', 'unique'];
const sortRarity = (vals: Iterable<string>) =>
    Array.from(new Set(vals)).filter(Boolean).sort((a, b) => {
        const ia = RARITY_ORDER.indexOf(a), ib = RARITY_ORDER.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
/** Display name of a deity domain id ("cities" → "Città" in Italian); unknown ids fall back to the capitalised id */
export function domainLabel(id: string, language: string): string {
    const d = DOMAINS[id.toLowerCase()];
    if (!d) return cap(id);
    return (language === 'it' && d.nameIt) || d.name;
}
/** Compare two display names in the given UI language */
export const compareByDisplayName = (a: string, b: string, language: string) => a.localeCompare(b, language === 'it' ? 'it' : 'en');
/** Sort browse items by the name shown for the current language (Italian name when present) */
export function sortByDisplayName<T extends { name: string; nameIt?: string }>(items: T[], language: string): T[] {
    const shown = (i: T) => (language === 'it' && i.nameIt ? i.nameIt : i.name);
    return [...items].sort((a, b) => compareByDisplayName(shown(a), shown(b), language));
}
const mk = (it: Omit<BrowseItem, 'search' | 'names'>, aliasCategory?: RemasterAliasCategory): BrowseItem => {
    // I vecchi nomi Pre-Remaster rendono trovabili gli oggetti rinominati
    const names = [it.name, it.nameIt || '', ...(aliasCategory ? getRemasterOldNames(aliasCategory, it.name) : [])]
        .filter(Boolean).map(foldName);
    return { ...it, names, search: names.join(' ') };
};

export interface Dataset { items: BrowseItem[]; filters: FilterDef[]; }
const cache: Partial<Record<ContentCategory, Dataset>> = {};

/** Dataset of a category, built once and cached. */
export function getDataset(cat: ContentCategory): Dataset {
    return (cache[cat] ??= build(cat));
}

/**
 * Svuota la cache dei dataset. Solo per i test: le traduzioni italiane si caricano in modo asincrono e un
 * dataset costruito prima non ha i nomi italiani (nessun codice dell'app la chiama).
 */
export function clearDatasetCache(): void {
    for (const k of Object.keys(cache) as ContentCategory[]) delete cache[k];
}

function build(cat: ContentCategory): Dataset {
    switch (cat) {
        case 'feats': {
            const items = getFeats().map(x => {
                const tr = getItTranslation('feat', x.name);
                return mk({
                    id: x.id, name: x.name, nameIt: x.nameIt || tr.nameIt, description: x.rawDescription || x.description,
                    descriptionIt: x.descriptionIt || tr.descriptionIt, descriptionItRaw: x.rawDescriptionIt, level: x.level, rarity: x.rarity, traits: x.traits,
                    tags: [cap(x.category)],
                    meta: x.prerequisites.length ? [['browse.prerequisites', x.prerequisites.join('; ')]] : [],
                    f: { level: String(x.level), type: x.category, rarity: x.rarity },
                }, 'feats');
            }).sort((a, b) => a.name.localeCompare(b.name));
            return {
                items, filters: [
                    { key: 'level', labelKey: 'browse.level', options: sortOpts(items.map(i => String(i.level))) },
                    { key: 'type', labelKey: 'browse.type', options: sortOpts(items.map(i => i.f.type as string)) },
                    { key: 'rarity', labelKey: 'browse.rarity', options: sortRarity(items.map(i => i.rarity || '')) },
                ],
            };
        }
        case 'spells': {
            const items = getSpells().map(x => {
                const tr = getItTranslation('spell', x.name);
                const isCantrip = x.traits.includes('cantrip');
                const isFocus = x.traits.includes('focus');
                const rank = [String(x.rank)];
                if (isCantrip) rank.push('cantrip');
                if (isFocus) rank.push('focus');
                if (x.isRitual) rank.push('ritual');
                const meta: [string, string][] = [];
                if (x.castTime) meta.push(['browse.castTime', x.castTime]);
                if (x.range) meta.push(['browse.range', x.range]);
                if (x.area) meta.push(['browse.area', x.area]);
                if (x.duration) meta.push(['browse.duration', x.duration]);
                if (x.save) meta.push(['browse.save', x.save]);
                return mk({
                    id: x.id, name: x.name, nameIt: x.nameIt || tr.nameIt, description: x.rawDescription || x.description,
                    descriptionIt: x.descriptionIt || tr.descriptionIt, descriptionItRaw: x.rawDescriptionIt, targetRolls: Boolean(x.save), level: x.rank, rarity: x.rarity, traits: x.traits,
                    tags: [isCantrip ? 'Cantrip' : `Rank ${x.rank}`, ...x.traditions.map(cap)],
                    meta,
                    f: { rank, tradition: x.traditions },
                }, 'spells');
            }).sort((a, b) => a.name.localeCompare(b.name));
            const ranks = sortOpts(items.flatMap(i => (i.f.rank as string[]).filter(r => !isNaN(Number(r)))));
            return {
                items, filters: [
                    { key: 'rank', labelKey: 'browse.rank', options: ['cantrip', 'focus', 'ritual', ...ranks] },
                    { key: 'tradition', labelKey: 'browse.tradition', options: sortOpts(items.flatMap(i => i.f.tradition as string[])) },
                ],
            };
        }
        case 'equipment': {
            const row = (x: { id: string; name: string; nameIt?: string; descriptionIt?: string; rawDescriptionIt?: string; level: number; rarity: string; traits: string[]; description: string; rawDescription?: string; bulk: number; priceGp: number }, kind: string, sub: string, extra: [string, string][] = []) =>
                mk({
                    id: `${kind}:${x.id}`, name: x.name, nameIt: x.nameIt, descriptionIt: x.descriptionIt, descriptionItRaw: x.rawDescriptionIt, description: x.rawDescription || x.description,
                    level: x.level, rarity: x.rarity, traits: x.traits, tags: [cap(kind), ...(sub ? [cap(sub)] : [])],
                    meta: [['browse.price', `${x.priceGp} gp`], ['browse.bulk', String(x.bulk)], ...extra],
                    f: { category: kind, level: String(x.level) },
                }, 'equipment');
            const items = [
                ...getWeapons().map(x => row(x, 'weapon', x.category, [['browse.damage', `${x.damage} ${x.damageType}`.trim()]])),
                ...getArmor().map(x => row(x, 'armor', x.category, [['browse.acBonus', `+${x.acBonus}`]])),
                ...getShields().filter(x => !x.temporary).map(x => row(x, 'shield', '', [['browse.acBonus', `+${x.acBonus}`], ['browse.hardness', getCatalogShieldHardnessLabel(x)]])),
                ...getGear().map(x => row(x, x.category, '')),
            ].sort((a, b) => a.name.localeCompare(b.name));
            return {
                items, filters: [
                    { key: 'category', labelKey: 'browse.category', options: sortOpts(items.map(i => i.f.category as string)) },
                    { key: 'level', labelKey: 'browse.level', options: sortOpts(items.map(i => i.f.level as string)) },
                ],
            };
        }
        case 'conditions': {
            const items = getConditions().map(x => mk({
                id: x.id, name: x.name, nameIt: x.nameIt, descriptionIt: x.descriptionIt, description: x.description, traits: [], tags: x.isValued ? ['Valued'] : [],
                meta: x.group ? [['browse.category', cap(x.group)]] : [], f: {},
            })).sort((a, b) => a.name.localeCompare(b.name));
            return { items, filters: [] };
        }
        case 'actions': {
            const items = getActions().map(x => {
                const activity = skillActivityKey(x);
                // Group activity times in the filter. Keep the exact duration on each row.
                const mode = x.traits.find(tr => tr === 'exploration' || tr === 'downtime');
                const cost = activity
                    ? (mode ? 'traits.' + mode : activity === 'activity.camp' ? 'actions.rest' : activity)
                    : x.passive ? '' : x.cost;
                const tag = activity ?? (x.cost === 'free' ? 'Free' : x.cost === 'reaction' ? 'Reaction' : `${x.cost} action${x.cost === '1' ? '' : 's'}`);
                return mk({
                    id: x.id || x.filePath, name: x.name, nameIt: x.nameIt, descriptionIt: x.descriptionIt, descriptionItRaw: x.rawDescriptionIt, description: x.rawDescription || x.description, traits: x.traits,
                    tags: cost ? [tag] : [],
                    meta: x.category ? [['browse.category', cap(x.category)]] : [],
                    f: { category: x.category || '', cost },
                });
            }).sort((a, b) => a.name.localeCompare(b.name));
            return {
                items, filters: [
                    { key: 'category', labelKey: 'browse.category', options: sortOpts(items.map(i => i.f.category as string)) },
                    { key: 'cost', labelKey: 'browse.cost', options: sortOpts(items.map(i => i.f.cost as string)) },
                ],
            };
        }
        case 'heritages': {
            const items = heritages.map(x => mk({
                id: x.id, name: x.name, nameIt: x.nameIt, description: x.description, descriptionIt: x.descriptionIt,
                rarity: x.rarity, traits: x.traits,
                tags: [x.ancestrySlug || 'versatile'],
                meta: [], f: { ancestry: x.ancestrySlug || 'versatile', rarity: x.rarity },
            })).sort((a, b) => a.name.localeCompare(b.name));
            const slugs = sortOpts(ancestries.map(a => foundrySlug(a.name)));
            return {
                items, filters: [
                    { key: 'ancestry', labelKey: 'browse.ancestry', options: ['versatile', ...slugs] },
                    { key: 'rarity', labelKey: 'browse.rarity', options: sortRarity(items.map(i => i.rarity || '')) },
                ],
            };
        }
        case 'deities': {
            // Domain ids are kept raw here and localized at render time (see domainLabel)
            const items = getDeities().map(x => mk({
                id: x.id, name: x.name, nameIt: x.nameIt, description: '',
                traits: [], tags: x.domains.slice(0, 2),
                meta: [
                    ...(x.domains.length ? [['browse.domains', x.domains.join(', ')] as [string, string]] : []),
                    ...(x.favoredWeapons.length ? [['browse.favoredWeapon', x.favoredWeapons.map(w => w.name).join(', ')] as [string, string]] : []),
                    ...(x.font && x.font !== 'none' ? [['browse.font', cap(x.font)] as [string, string]] : []),
                    ...(x.edicts ? [['browse.edicts', x.edicts] as [string, string]] : []),
                    ...(x.anathema ? [['browse.anathema', x.anathema] as [string, string]] : []),
                ],
                f: { domain: x.domains },
            })).sort((a, b) => a.name.localeCompare(b.name));
            return {
                items, filters: [
                    { key: 'domain', labelKey: 'browse.domains', options: sortOpts(items.flatMap(i => i.f.domain as string[])) },
                ],
            };
        }
    }
}

let deityWeaponRefs: Map<string, DeityRef> | undefined;
/** Favored weapon names of the deity list ("Claw, Kukri" → each name through its Italian equivalent) */
function localizeDeityWeapons(value: string, language: string): string {
    deityWeaponRefs ??= new Map(getDeities().flatMap(d => d.favoredWeapons).map(w => [w.name, w] as [string, DeityRef]));
    return value.split(', ').map(n => { const ref = deityWeaponRefs!.get(n); return ref ? getDeityRefName(ref, language) : n; }).join(', ');
}

export function localizeMeta(key: string, value: string, language: string, t?: (k: string) => string): string {
    switch (key) {
        // Prezzo e Ingombro si scrivono come nel catalogo della scheda («0,01 mo», «L»)
        case 'browse.price': return `${formatAmount(Number(value.replace(/ gp$/, '')), language)} ${t ? t('currency.gp').toLowerCase() : 'gp'}`;
        case 'browse.bulk': return formatBulk(Number(value));
        case 'browse.favoredWeapon': return localizeDeityWeapons(value, language);
        case 'browse.font': { const k = getDeityFontKey(value); return k && t ? t(k) : value; }
        case 'browse.range': return localizeSpellRange(value, language);
        case 'browse.area': return localizeSpellArea(value, language);
        case 'browse.castTime': return localizeCastTime(value, language);
        case 'browse.duration': return localizeSpellDuration(value, language);
        case 'browse.save': return localizeSpellSave(value, language);
        case 'browse.damage': return localizeSpellDamage(value, language);
        case 'browse.prerequisites': return localizePrerequisiteLine(value.split('; '), language);
        case 'browse.domains': return value.split(', ').map(d => domainLabel(d, language)).join(', ');
        default: return value;
    }
}

/** Localize a generic English label/tag of a browse row (falls back to capitalised English). */
export function browseLabel(s: string, category: ContentCategory, t: (k: string) => string, language: string): string {
    if (category === 'actions' && (s.startsWith('activity.') || s.startsWith('traits.') || s === 'actions.rest')) return t(s);
    if (category === 'deities' && DOMAINS[s.toLowerCase()]) return domainLabel(s, language);
    if (s.toLowerCase() === 'free') return t('actions.free');
    if (s.toLowerCase() === 'reaction') return t('actions.reaction');
    const actions = /^(\d+) actions?$/i.exec(s);
    if (actions) return `${actions[1]} ${t(actions[1] === '1' ? 'actions.action' : 'actions.actions')}`;
    const rank = /^Rank (\d+)$/.exec(s);
    if (rank) return `${t('stats.rank')} ${rank[1]}`;
    const k = 'label.' + s.toLowerCase().replace(/\s+/g, '-');
    const v = t(k);
    if (v !== k) return v;
    const anc = ancestryBySlug().get(s.toLowerCase());
    if (anc) return (language === 'it' && anc.nameIt) || anc.name;
    if (/^[a-z][a-z0-9-]*$/i.test(s)) return strikeTraitText(s.toLowerCase(), language, t);
    return (language === 'it' && traitNameIt(s.toLowerCase().replace(/\s+/g, '-'))) || cap(s);
}
