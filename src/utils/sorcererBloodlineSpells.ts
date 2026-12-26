/**
 * Sorcerer bloodline spells, read straight from the Foundry bloodline class-feature text:
 *  - "Sorcerous Gifts": one spell per rank (cantrip, 1st..9th) added to the repertoire
 *  - "Bloodline Spells": initial / advanced / greater focus spells (advanced and greater need the
 *    Advanced Bloodline / Greater Bloodline class feats)
 * The builder stores the bloodline as classSpecializationId = 'bloodline_<slug>'.
 * Ranks that depend on a sub-choice (Draconic Exemplar, Genie Type, Elemental Influence) come from the list items further down
 * the description and are added once the character picked it (`character.sorcererExemplar`); until then they are skipped.
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureFiles, topLevelFiles } from '../data/classFeatureFiles';
import { getSpellsKnown } from '../data/spellSlotProgression';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getClassExemplar } from './bloodlineSkills';
import { getAutoHeightenRank } from './spellRanks';

/** Partial shape of a Foundry class-feature JSON (only the fields read here) */
interface RawClassFeature {
    _id?: string;
    name?: string;
    system?: {
        description?: { value?: string };
        level?: { value?: number };
        traits?: { otherTags?: string[] };
        publication?: { title?: string };
    };
}

// The top-level class-feature files (`bloodline-*.json` and the others), from the game-data blob: read inside the functions, they throw before
// loadGameData() resolves
const bloodlineModules = () => getClassFeatureFiles<RawClassFeature>('getSorcererBloodlineSpells', rel => topLevelFiles(rel) && rel.startsWith('bloodline-'), 'bloodlines');
const classFeatureModules = () => getClassFeatureFiles<RawClassFeature>('getSorcererBloodlineSpells', topLevelFiles, 'top-level');

export interface ParsedBloodlineSpells {
    /** rank (0 = cantrip) -> spell name */
    gifts: Record<number, string>;
    initial: string | null;
    advanced: string | null;
    greater: string | null;
    /** sub-choice key (lowercase first word of the option, e.g. 'arcane', 'janni') -> rank -> spell name */
    variants: Record<string, Record<number, string>>;
}

/** Parse the top-level Sorcerous Gifts / Bloodline Spells paragraphs of a bloodline description. Exported for tests. */
export function parseBloodlineSpells(html: string): ParsedBloodlineSpells {
    const out: ParsedBloodlineSpells = { gifts: {}, initial: null, advanced: null, greater: null, variants: {} };
    // Gifts: from their header up to the spells header (so sub-choice sections further down are ignored)
    const giftsStart = html.search(/<strong>\s*(?:Sorcerous Gifts|Granted Spells)\s*<\/strong>/i);
    if (giftsStart >= 0) {
        const rest = html.slice(giftsStart + 1);
        const end = rest.search(/<strong>\s*(?:Bloodline Spells|Revelation Spells)/i);
        const giftsPara = end >= 0 ? rest.slice(0, end) : rest.slice(0, 1500);
        for (const m of giftsPara.matchAll(/(cantrip|(\d+)(?:st|nd|rd|th))\s*:?\s*(?:<[^>]*>)*\s*@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/gi)) {
            out.gifts[m[1].toLowerCase() === 'cantrip' ? 0 : parseInt(m[2], 10)] = m[3].trim();
        }
    }
    // Sub-choice options (<li><strong>Arcane—Tradition</strong> ...; <strong>Sorcerous Gifts</strong> 2nd: @UUID...)
    for (const li of html.matchAll(/<li>([\s\S]*?)<\/li>/gi)) {
        const body = li[1];
        const key = body.match(/<strong>\s*([A-Za-z]+)/)?.[1]?.toLowerCase();
        if (!key) continue;
        const gifts: Record<number, string> = {};
        for (const m of body.matchAll(/(cantrip|\d+(?:st|nd|rd|th))\s*:?\s*(?:<[^>]*>)*\s*@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/gi)) {
            gifts[m[1].toLowerCase() === 'cantrip' ? 0 : parseInt(m[1], 10)] = m[2].trim();
        }
        if (Object.keys(gifts).length) out.variants[key] = gifts;
    }
    const spellsStart = html.search(/<strong>\s*(?:Bloodline Spells|Revelation Spells)\s*<\/strong>/i);
    if (spellsStart >= 0) {
        const rest = html.slice(spellsStart + 1);
        const end = rest.search(/<p>\s*<strong>/i);
        const spellsPara = end >= 0 ? rest.slice(0, end) : rest.slice(0, 1500);
        for (const m of spellsPara.matchAll(/(initial|advanced|greater)\s*:?\s*(?:<[^>]*>)*\s*:?\s*(?:<[^>]*>)*\s*@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/gi)) {
            out[m[1].toLowerCase() as 'initial' | 'advanced' | 'greater'] = m[2].trim();
        }
    }
    return out;
}

/** Which Foundry feature holds this character's spells: sorcerer bloodline or oracle mystery. */
function featureKey(character: Character): { kind: 'sorcerer' | 'oracle'; slug: string } | undefined {
    const cls = character.classId;
    if (!cls) return undefined;
    const kind = cls === getClassIdByName('Sorcerer') ? 'sorcerer' : cls === getClassIdByName('Oracle') ? 'oracle' : undefined;
    if (!kind) return undefined;
    const id = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
    const m = typeof id === 'string' ? id.match(kind === 'sorcerer' ? /^bloodline[_-](.+)$/ : /^mystery[_-](.+)$/) : null;
    return m ? { kind, slug: m[1] } : undefined;
}

const parsedCache = new Map<string, ParsedBloodlineSpells | null>();

function getParsed(kind: 'sorcerer' | 'oracle', slug: string): ParsedBloodlineSpells | null {
    const key = `${kind}:${slug}`;
    if (parsedCache.has(key)) return parsedCache.get(key)!;
    let html: string | undefined;
    if (kind === 'sorcerer') {
        html = Object.entries(bloodlineModules()).find(([path]) => path.endsWith(`/bloodline-${slug}.json`))?.[1].default?.system?.description?.value;
    } else {
        html = Object.values(classFeatureModules())
            .map(m => m.default)
            .find(d => d?.system?.traits?.otherTags?.includes('oracle-mystery') && d.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === slug)
            ?.system?.description?.value;
    }
    const parsed = html ? parseBloodlineSpells(html) : null;
    parsedCache.set(key, parsed);
    return parsed;
}

let nameToId: Map<string, string> | null = null;
function spellId(name: string): string | undefined {
    if (!nameToId) {
        nameToId = new Map();
        for (const sp of getSpells()) {
            const k = sp.name.toLowerCase();
            if (!sp.isRitual && !nameToId.has(k)) nameToId.set(k, sp.id);
        }
    }
    return nameToId.get(name.toLowerCase());
}

/** Initial bloodline / revelation focus spell id for a bloodline slug (sorcerer) or mystery slug (oracle). Pure; used by the archetype spell feats. */
export function getInitialFocusSpellId(kind: 'sorcerer' | 'oracle', slug: string): string | undefined {
    return getBloodlineFocusSpellId(kind, slug, 'initial');
}

/** The initial / advanced / greater focus spell id of a bloodline or mystery. Pure. */
export function getBloodlineFocusSpellId(kind: 'sorcerer' | 'oracle', slug: string, tier: 'initial' | 'advanced' | 'greater'): string | undefined {
    const name = getParsed(kind, slug)?.[tier];
    return name ? spellId(name) : undefined;
}

/** Sorcerous gift spells (ids) available at the character's level, with their rank. Pure. */
export function getSorcererGiftSpells(character: Character): Array<{ spellId: string; rank: number }> {
    const key = featureKey(character);
    const parsed = key ? getParsed(key.kind, key.slug) : null;
    if (!parsed) return [];
    const maxRank = getAutoHeightenRank(character.level);
    const out: Array<{ spellId: string; rank: number }> = [];
    // The exemplar / genie type only matters for those two bloodlines; a stale value is ignored for the others
    const usesExemplar = key!.kind === 'sorcerer' && (key!.slug === 'draconic' || key!.slug === 'genie' || key!.slug === 'elemental');
    const exemplar = usesExemplar ? getClassExemplar(character) : undefined;
    const variant = exemplar ? parsed.variants[exemplar.toLowerCase()] : undefined;
    for (const [rank, name] of Object.entries({ ...parsed.gifts, ...(variant || {}) })) {
        const r = Number(rank);
        if (r > maxRank) continue;
        const id = spellId(name);
        if (id) out.push({ spellId: id, rank: r });
    }
    return out;
}

/**
 * Repertorio di base (senza i Doni, che il chiamante somma sopra) per i ranghi 1-10 di un incantatore spontaneo.
 * Regola (Player Core 2, Spell Repertoire): un incantesimo nel repertorio per ogni slot dello stesso rango. Per Stregone e Oracolo
 * il Dono del lignaggio/mistero è uno di quegli incantesimi: se un rango non ha il Dono (i misteri ne hanno solo ad alcuni ranghi,
 * il lignaggio a tutti) l'incantesimo in più si sceglie liberamente, così il totale resta uguale agli slot (B379). Pure.
 */
export function getBaseRepertoireLimits(character: Character): Record<number, number> {
    const limits: Record<number, number> = { ...getSpellsKnown(character.classId, character.level || 1) };
    if (character.classId === getClassIdByName('Sorcerer') || character.classId === getClassIdByName('Oracle')) {
        const giftRanks = new Set(getSorcererGiftSpells(character).map(g => g.rank));
        for (const rank of Object.keys(limits).map(Number)) {
            if (rank >= 1 && rank <= 9 && !giftRanks.has(rank)) limits[rank] += 1;
        }
    }
    return limits;
}

/** Doni di un lignaggio qualsiasi (anche secondario, Crossblooded) fino al livello dato; `exemplar` risolve le scelte variabili. Pure. */
export function getGiftSpellsForBloodline(slug: string, exemplar: string | undefined, level: number): Array<{ spellId: string; rank: number }> {
    const parsed = getParsed('sorcerer', slug);
    if (!parsed) return [];
    const maxRank = getAutoHeightenRank(level);
    const usesExemplar = slug === 'draconic' || slug === 'genie' || slug === 'elemental';
    const variant = usesExemplar && exemplar ? parsed.variants[exemplar.toLowerCase()] : undefined;
    const out: Array<{ spellId: string; rank: number }> = [];
    for (const [rank, name] of Object.entries({ ...parsed.gifts, ...(variant || {}) })) {
        const r = Number(rank);
        if (r > maxRank) continue;
        const id = spellId(name);
        if (id) out.push({ spellId: id, rank: r });
    }
    return out;
}

let featNameById: Map<string, string> | null = null;
function characterHasFeatNamed(character: Character, name: string): boolean {
    if (!featNameById) {
        featNameById = new Map();
        for (const f of getFeats()) {
            featNameById.set(f.id, f.name);
            if (f.rawId) featNameById.set(f.rawId, f.name);
        }
    }
    return getEffectiveFeats(character).some(f => (f.level ?? 1) <= (character.level || 1) && featNameById!.get(f.featId) === name);
}

/** All bloodline / mystery focus spell ids (used to rebuild the focus list from scratch). */
export function getAllBloodlineFocusSpellIds(): string[] {
    const ids: string[] = [];
    const collect = (parsed: ParsedBloodlineSpells | null) => {
        if (!parsed) return;
        for (const n of [parsed.initial, parsed.advanced, parsed.greater]) {
            const id = n ? spellId(n) : undefined;
            if (id) ids.push(id);
        }
    };
    for (const path of Object.keys(bloodlineModules())) {
        const slug = path.match(/bloodline-(.+)\.json$/)?.[1];
        if (slug) collect(getParsed('sorcerer', slug));
    }
    for (const m of Object.values(classFeatureModules())) {
        const d = m.default;
        if (!d?.system?.traits?.otherTags?.includes('oracle-mystery')) continue;
        collect(getParsed('oracle', String(d.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')));
    }
    return ids;
}

/** Bloodline focus spells (ids): initial always; advanced / greater with their class feats. Pure. */
export function getSorcererBloodlineFocusSpells(character: Character): string[] {
    const key = featureKey(character);
    const parsed = key ? getParsed(key.kind, key.slug) : null;
    if (!key || !parsed) return [];
    const suffix = key.kind === 'sorcerer' ? 'Bloodline' : 'Revelation';
    const names: Array<string | null> = [parsed.initial];
    if (characterHasFeatNamed(character, `Advanced ${suffix}`)) names.push(parsed.advanced);
    if (characterHasFeatNamed(character, `Greater ${suffix}`)) names.push(parsed.greater);
    return names.map(n => (n ? spellId(n) : undefined)).filter((id): id is string => !!id);
}
