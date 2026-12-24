/**
 * Foundry `@Embed[Compendium.pf2e.<pack>.Item.<id> inline hr=false]` embeds the full description of another item
 * (usually an action, or the "Benefit" feats of the Thaumaturge implements). The app has no compendium viewer, so the
 * marker is replaced by the HTML description of the referenced item, before the usual annotation cleaning runs.
 *
 *  - lookup by Foundry `_id` (also accepts the item name instead of the id, as @UUID does) in the bundled game data
 *    and in the class features (`classfeatures` pack);
 *  - Italian: the Italian description of the target when one exists, otherwise the English one;
 *  - embedded text may itself contain embeds: resolved recursively up to MAX_EMBED_DEPTH, never twice for the same
 *    item along one chain (cycles);
 *  - unknown / unsupported target (other document types, missing id, too deep): the marker is removed, never shown raw.
 *
 * Foundry's inline embed shows only the item's description (no title or action cost): the host text (e.g. the feat
 * "Transcendence—Brandish the Gorgon's Gaze [one-action]" heading) already carries the title, so nothing else is added.
 *
 * The index is built lazily on the first marker found (no cost for descriptions without embeds) and imports only data
 * modules, never the loader or the annotation parser (no import cycle).
 */
import { getGameData } from '../data/gameDataStore';
import { getClassFeatureFiles } from '../data/classFeatureFiles';
import { getContentDescriptionIt } from '../data/translations';
import type { ContentCategory } from '../data/i18n';
import { getClassFeatureDescriptionIt } from '../data/classFeatureDescriptionsIt';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../data/classSpecializationDescriptionsIt';
import { convertFeetInItalianText } from './formatDistance';

export const MAX_EMBED_DEPTH = 3;

/** Matches the whole marker (balanced: the content has no `]`), with an optional trailing `{label}`. */
const EMBED_RE = /@Embed\[([^\]]*)\](?:\{[^}]*\})?/g;

interface EmbedTarget {
    id: string;
    name: string;
    html: string;
    category?: ContentCategory;
}

/** Compendium pack → bundle category used for the Italian description lookup. */
const PACK_CATEGORY: Record<string, ContentCategory> = {
    actionspf2e: 'action',
    'feats-srd': 'feat',
    'spells-srd': 'spell',
    'equipment-srd': 'equipment',
    conditionitems: 'condition',
    backgrounds: 'background',
};

/** Bundle category (generated data key) → Italian translation category (when the item has translations). */
const BUNDLE_CATEGORY: Record<string, ContentCategory | undefined> = {
    actions: 'action',
    feats: 'feat',
    spells: 'spell',
    equipment: 'equipment',
    conditions: 'condition',
    backgrounds: 'background',
};

// Class features (`classfeatures` pack). Read through classFeatureFiles (a leaf over the game-data blob) instead of importing data/classFeatures:
// that module lives in the "class-data" chunk, which imports the loader, so the chunk cycle ran classSpecializations' module-level
// description cleaning before the parser's constants existed (production build: "Cannot access ... before initialization").

let byId: Map<string, EmbedTarget> | null = null;
let byName: Map<string, EmbedTarget> | null = null;

function ensureIndex(): void {
    if (byId && byName) return;
    const ids = new Map<string, EmbedTarget>();
    const names = new Map<string, EmbedTarget>();
    for (const [bundleCategory, modules] of Object.entries(getGameData('resolveEmbeds'))) {
        // The class features are indexed below with their own keys (the `classfeatures` pack)
        if (bundleCategory === 'class-features') continue;
        const category = BUNDLE_CATEGORY[bundleCategory];
        for (const module of Object.values(modules)) {
            const raw = module.default as { _id?: string; name?: string; system?: { description?: { value?: string } } } | undefined;
            if (!raw?._id || !raw.name) continue;
            const target: EmbedTarget = { id: raw._id, name: raw.name, html: raw.system?.description?.value || '', category };
            ids.set(raw._id, target);
            const key = `${bundleCategory}|${raw.name.toLowerCase()}`;
            if (!names.has(key)) names.set(key, target);
        }
    }
    for (const module of Object.values(getClassFeatureFiles('resolveEmbeds'))) {
        const raw = ((module as { default?: unknown }).default ?? module) as { _id?: string; name?: string; system?: { description?: { value?: string } } };
        if (!raw?._id || !raw.name) continue;
        const target: EmbedTarget = { id: raw._id, name: raw.name, html: raw.system?.description?.value || '' };
        if (!ids.has(raw._id)) ids.set(raw._id, target);
        const key = `classfeatures|${raw.name.toLowerCase().replace(/\s+/g, '-')}`;
        if (!names.has(key)) names.set(key, target);
    }
    byId = ids;
    byName = names;
}

function packToBundleKey(pack: string): string | undefined {
    switch (pack) {
        case 'actionspf2e': return 'actions';
        case 'feats-srd': return 'feats';
        case 'spells-srd': return 'spells';
        case 'equipment-srd': return 'equipment';
        case 'conditionitems': return 'conditions';
        case 'backgrounds': return 'backgrounds';
        default: return undefined;
    }
}

function findTarget(pack: string, ref: string): EmbedTarget | undefined {
    ensureIndex();
    const direct = byId!.get(ref);
    if (direct) return direct;
    // The reference can be an item name instead of an id (as in @UUID[...Item.Treat Wounds])
    const bundleKey = packToBundleKey(pack);
    if (bundleKey) {
        const named = byName!.get(`${bundleKey}|${ref.toLowerCase()}`);
        if (named) return named;
    }
    const classFeatureByName = pack === 'classfeatures' ? byName!.get(`classfeatures|${ref.toLowerCase().replace(/\s+/g, '-')}`) : undefined;
    if (classFeatureByName) return classFeatureByName;
    return undefined;
}

function italianHtml(target: EmbedTarget, pack: string): string | undefined {
    const category = target.category ?? PACK_CATEGORY[pack];
    if (category) {
        const it = getContentDescriptionIt(category, target.id);
        if (it) return it;
    }
    // Class features (and the Benefit feats shipped in the classfeatures pack) are translated by name; feats by id
    const byName = getClassFeatureDescriptionIt(target.name);
    if (byName) return byName;
    // Thaumaturge implements (class features "Bell", "Amulet"... embedded by the implement items) have no class-feature
    // text yet, but the implement choice has an Italian description of its own: better than the whole English body.
    // Only for a host that embeds its Benefit features, so a same-named feature of another class is never replaced.
    if (pack === 'classfeatures' && target.html.includes('@Embed[')) {
        const implement = convertFeetInItalianText(FOUNDRY_SPEC_DESCRIPTIONS_IT[`Thaumaturge/${target.name}`]);
        if (implement) return `<p>${implement}</p>`;
    }
    return getContentDescriptionIt('feat', target.id);
}

/** Parses the content of an `@Embed[...]` marker: `Compendium.pf2e.<pack>.Item.<ref> inline hr=false`. */
function parseEmbedContent(content: string): { pack: string; ref: string } | null {
    const match = /^\s*Compendium\.[^.\s]+\.([^.\s]+)\.Item\.(.+?)(?:\s+(?:inline|hr|[a-z]+=).*)?\s*$/i.exec(content);
    if (!match) return null;
    return { pack: match[1], ref: match[2].trim() };
}

/**
 * Replaces every `@Embed[...]` marker in `html` with the (recursively resolved) description of the referenced item.
 * `chain` holds the ids already being expanded (cycle guard); `depth` is the current nesting level.
 */
export function resolveEmbeds(html: string, language: 'en' | 'it' = 'en', depth = 0, chain: ReadonlySet<string> = new Set()): string {
    if (!html || !html.includes('@Embed[')) return html;
    return html.replace(EMBED_RE, (_marker, content: string) => {
        if (depth >= MAX_EMBED_DEPTH) return '';
        const parsed = parseEmbedContent(content);
        if (!parsed) return '';
        const target = findTarget(parsed.pack, parsed.ref);
        if (!target || chain.has(target.id)) return '';
        const source = (language === 'it' ? italianHtml(target, parsed.pack) : undefined) || target.html;
        if (!source) return '';
        const nextChain = new Set(chain).add(target.id);
        return ` ${resolveEmbeds(source, language, depth + 1, nextChain)} `;
    });
}

/** Test hook: forget the lazily built index (it is rebuilt on the next embed). */
export function resetEmbedIndexForTests(): void {
    byId = null;
    byName = null;
}
