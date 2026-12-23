import { getSpells, type LoadedSpell } from '../data/pf2e-loader';

/** Foundry sluggify: "Dispel Magic" / "dispel magic" -> dispel-magic */
export const slugOf = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The Foundry slug of a spell NAME (`item:slug:` of the rule predicates): the apostrophe drops, as in `getSpellBySlug` */
export const spellNameSlug = slugOf;

let index: { source: LoadedSpell[]; bySlug: Map<string, LoadedSpell> } | undefined;

/**
 * Spell named by a Foundry slug ("tangle-vine"). `LoadedSpell.id` is the Foundry `_id`, so the slug options of a
 * ChoiceSet with `slugsAsValues` (Arcane Tattoos, Dragon Spit, Hag Magic...) cannot go through `getSpellById`.
 */
export function getSpellBySlug(slug: string | undefined | null): LoadedSpell | undefined {
    if (!slug) return undefined;
    const spells = getSpells();
    if (index?.source !== spells) {
        const bySlug = new Map<string, LoadedSpell>();
        for (const spell of spells) {
            const key = slugOf(spell.name);
            if (!bySlug.has(key)) bySlug.set(key, spell);
        }
        index = { source: spells, bySlug };
    }
    return index.bySlug.get(slugOf(slug));
}

// ── Indice slug → incantesimo del pannello Incantesimi (stesso risolutore per `knownSpells` & co) ──────────────

export interface SpellSlugIndex {
    byId: Map<string, LoadedSpell>;
    byName: Map<string, LoadedSpell>;
}

export function buildSpellSlugIndex(allSpells: readonly LoadedSpell[]): SpellSlugIndex {
    const byId = new Map<string, LoadedSpell>();
    const byName = new Map<string, LoadedSpell>();
    for (const s of allSpells) {
        const k1 = s.id.toLowerCase().replace(/\s+/g, '-');
        if (!byId.has(k1)) byId.set(k1, s);
        const k2 = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (!byName.has(k2)) byName.set(k2, s);
    }
    return { byId, byName };
}

/** Risolve uno slug come lo salvano `knownSpells` & co: id oppure slug del nome ("thunderstrike"). */
export function resolveSpellSlug(index: SpellSlugIndex, slug: string): LoadedSpell | undefined {
    const wanted = slug.toLowerCase();
    return index.byId.get(wanted) ?? index.byName.get(wanted);
}

let defaultIndex: { source: LoadedSpell[]; index: SpellSlugIndex } | undefined;

/**
 * Incantesimo di un valore salvato (`knownSpells`, scelte dei talenti): lo stesso risolutore del pannello Incantesimi
 * (`resolveSpellSlug` su un indice di tutti gli incantesimi), con indice in cache.
 */
export function getSpellByStoredId(value: string | undefined | null): LoadedSpell | undefined {
    if (!value) return undefined;
    const spells = getSpells();
    if (defaultIndex?.source !== spells) defaultIndex = { source: spells, index: buildSpellSlugIndex(spells) };
    return resolveSpellSlug(defaultIndex.index, value);
}

/** Label prefix of the options of a spell ChoiceSet whose values are slugs (resolved by `localizeFoundryOptionLabel`) */
export const SPELL_SLUG_LABEL_PREFIX = 'spell-slug:';
