/**
 * Witch spells derived from the patron and the witch lessons (Player Core):
 *  - the patron's initial lesson gives a hex cantrip (not counted toward prepared cantrips) and a familiar spell
 *  - Hex Spells gives the first hex focus spell (Patron's Puppet or Phase Familiar)
 *  - every lesson (Basic / Greater / Major Lesson feats) gives a hex (focus spell) and a familiar spell
 * The builder stores the patron as classSpecializationId = patron slug (a WITCH_PATRONS key); the lessons are the
 * choice of the lesson feats (feat.choices / choiceMap, value = lesson slug or name).
 * Everything is derived from scratch on every recalculation (builder-mode invariant).
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureFiles, topLevelFiles } from '../data/classFeatureFiles';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getCharacterWitchPatron, WITCH_PATRONS } from './witchPatron';
import { getWitchLesson } from './witchLessons';
import { getEffectiveFeats } from './featSlotUsage';

/** Partial shape of a Foundry class-feature JSON (only the fields read here) */
interface RawClassFeature {
    _id?: string;
    name: string;
    system?: {
        description?: { value?: string };
        level?: { value?: number };
        traits?: { otherTags?: string[] };
        publication?: { title?: string };
    };
}

// The top-level class-feature files, from the game-data blob (read inside the functions: throws before loadGameData() resolves)
const classFeatureModules = () => getClassFeatureFiles<RawClassFeature>('getWitchLessons', topLevelFiles, 'top-level');

export interface WitchLessonData {
    id: string; // slug, e.g. 'lesson-of-protection'
    name: string;
    level: number;
    hex: string; // spell name
    /** Familiar spell name, or null when the lesson offers a choice */
    familiarSpell: string | null;
}

const norm = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const slugify = (s: string): string => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let lessonCache: WitchLessonData[] | null = null;
/** Every witch lesson class feature (tag witch-lesson). */
export function getWitchLessons(): WitchLessonData[] {
    if (lessonCache) return lessonCache;
    const out: WitchLessonData[] = [];
    for (const m of Object.values(classFeatureModules())) {
        const d = m.default;
        if (!d?.system?.traits?.otherTags?.includes('witch-lesson')) continue;
        const names = Array.from(String(d.system.description?.value || '').matchAll(/@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/g)).map(x => x[1].trim());
        if (names.length === 0) continue;
        out.push({
            id: slugify(d.name),
            name: d.name,
            level: d.system.level?.value ?? 2,
            hex: names[0],
            familiarSpell: names.length === 2 ? names[1] : null,
        });
    }
    out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
    lessonCache = out;
    return out;
}

/** Hex focus spells every witch can take with Hex Spells (choose one). */
export const HEX_SPELLS_CHOICES = ["Patron's Puppet", 'Phase Familiar'];

/** Hex Spells choice of the character (default Patron's Puppet). */
export function getHexSpellsChoiceName(character: Pick<Character, 'witchHexSpell'>): string {
    return character.witchHexSpell === 'phase-familiar' ? HEX_SPELLS_CHOICES[1] : HEX_SPELLS_CHOICES[0];
}

let nameToId: Map<string, string> | null = null;
function spellId(name: string): string | undefined {
    if (!nameToId) {
        nameToId = new Map();
        for (const sp of getSpells()) {
            const k = norm(sp.name);
            if (!sp.isRitual && !nameToId.has(k)) nameToId.set(k, sp.id);
        }
    }
    return nameToId.get(norm(name));
}

/** Patron of a witch (builder: classSpecializationId; legacy: witchPatron). */
export function getWitchPatronOf(character: Character) {
    if (!character.classId || character.classId !== getClassIdByName('Witch')) return null;
    return getCharacterWitchPatron(character);
}

const LESSON_FEAT_SLUGS = new Set(['basic-lesson', 'greater-lesson', 'major-lesson']);
let lessonFeatIds: Set<string> | null = null;
function isLessonFeat(featId: string): boolean {
    if (!lessonFeatIds) {
        lessonFeatIds = new Set();
        for (const f of getFeats()) {
            if (LESSON_FEAT_SLUGS.has(f.id)) { lessonFeatIds.add(f.id); if (f.rawId) lessonFeatIds.add(f.rawId); }
        }
    }
    return lessonFeatIds.has(featId);
}

let cackleFeatIds: Set<string> | null = null;
function isCackleFeat(featId: string): boolean {
    if (!cackleFeatIds) {
        cackleFeatIds = new Set(['cackle']);
        for (const f of getFeats()) if (f.id === 'cackle' && f.rawId) cackleFeatIds.add(f.rawId);
    }
    return cackleFeatIds.has(featId);
}

/** Lessons of the lesson feats at or below the character level, whatever the class (also taken through the Witch archetype). */
function lessonsFromFeats(character: Character) {
    const all = getWitchLessons();
    const found: Array<{ featId: string; level: number; lesson: WitchLessonData }> = [];
    for (const feat of getEffectiveFeats(character)) {
        if ((feat.level ?? 1) > (character.level || 1) || !isLessonFeat(feat.featId)) continue;
        const values = [...(feat.choices || []), ...Object.values(feat.choiceMap || {})];
        for (const v of values) {
            if (typeof v !== 'string') continue;
            const n = norm(v);
            const lesson = all.find(l => norm(l.id) === n || norm(l.name) === n);
            if (lesson && !found.some(x => x.lesson === lesson)) {
                found.push({ featId: feat.featId, level: feat.level ?? lesson.level, lesson });
                break;
            }
        }
    }
    return found;
}

/** Lessons learned through lesson feats at or below the character level (witch class). Pure. */
export function getCharacterWitchLessons(character: Character): WitchLessonData[] {
    if (!getWitchPatronOf(character) && character.classId !== getClassIdByName('Witch')) return [];
    return lessonsFromFeats(character).map(x => x.lesson);
}

export interface WitchFeatHex {
    /** English name of the feat that gives the hex */
    feat: string;
    spellId: string;
    /** «Your familiar learns the associated spell» (lessons) */
    familiarSpellId?: string;
}

/**
 * Hexes the witch FEATS give (Cackle, the lesson feats), for any class: with the Witch archetype they are the only hexes (no Hex
 * Spells and no patron cantrip). The witch class reads getWitchSpells instead. Pure.
 */
export function getWitchFeatHexes(character: Character): WitchFeatHex[] {
    const out: WitchFeatHex[] = [];
    const level = character.level || 1;
    const cackle = getEffectiveFeats(character).some(f => (f.level ?? 1) <= level && isCackleFeat(f.featId));
    const cackleId = cackle ? spellId('Cackle') : undefined;
    if (cackleId) out.push({ feat: 'Cackle', spellId: cackleId });
    for (const { featId, lesson } of lessonsFromFeats(character)) {
        const hex = spellId(lesson.hex);
        if (!hex) continue;
        const familiar = lesson.familiarSpell ? spellId(lesson.familiarSpell) : undefined;
        const name = getFeats().find(f => f.id === featId || f.rawId === featId)?.name ?? 'Basic Lesson';
        out.push({ feat: name, spellId: hex, ...(familiar ? { familiarSpellId: familiar } : {}) });
    }
    return out;
}

export interface WitchSpellSet {
    /** Hex cantrip(s): added to the cantrips known, not counted toward the prepared cantrips */
    cantrips: string[];
    /** Hex focus spells (Hex Spells + lessons) */
    focus: string[];
    /** Familiar spells (added to the spells the witch can prepare) */
    familiar: string[];
}

/** All spell ids the witch system manages (so they can be rebuilt from scratch). */
export function getAllWitchManagedSpellIds(): { focus: string[]; granted: string[] } {
    const focus: string[] = [];
    const granted: string[] = [];
    const push = (list: string[], name: string | undefined | null) => {
        const id = name ? spellId(name) : undefined;
        if (id && !list.includes(id)) list.push(id);
    };
    HEX_SPELLS_CHOICES.forEach(n => push(focus, n));
    push(focus, 'Cackle');
    for (const l of getWitchLessons()) { push(focus, l.hex); push(granted, l.familiarSpell); }
    for (const p of Object.values(WITCH_PATRONS)) {
        push(granted, p.lesson.hexCantrip);
        if (typeof p.lesson.familiarSpell === 'string') push(granted, p.lesson.familiarSpell);
    }
    return { focus, granted };
}

/** Only active questions contribute spells. Keep answers by source, including while below a lesson's level. */
export function witchFamiliarChoices(character: Character) {
    const patron = getWitchPatronOf(character);
    const rows: { key: string; level: number; options: ReturnType<typeof getSpells>; value?: string }[] = [];
    const add = (key: string, level: number, options: ReturnType<typeof getSpells>) => {
        const saved = character.witchFamiliarSpells?.[key];
        rows.push({ key, level, options, value: options.find(s => s.id === saved)?.id });
    };
    const byName = (list: string[]) => {
        const ids = new Set(list.map(spellId));
        return getSpells().filter(s => ids.has(s.id));
    };
    if (patron?.lesson.familiarSpell === 'any-1st') {
        add('seneschal', 1, getSpells().filter(s => s.rank === 1 && s.rarity === 'common' && !s.isRitual
            && !s.traits.includes('focus') && s.traditions.includes(patron.tradition)));
    } else if (patron && Array.isArray(patron.lesson.familiarSpell)) {
        add(patron.id, 1, byName(patron.lesson.familiarSpell));
    }
    if (!patron && character.classId !== getClassIdByName('Witch')) return rows;
    for (const { lesson, level } of lessonsFromFeats(character)) {
        if (lesson.familiarSpell) continue;
        const list = getWitchLesson(lesson.id)?.familiarSpell;
        if (Array.isArray(list)) add(lesson.id, level, byName(list));
    }
    return rows;
}

/** Spells granted by the patron and the lessons (ids). Pure. */
export function getWitchSpells(character: Character): WitchSpellSet {
    const out: WitchSpellSet = { cantrips: [], focus: [], familiar: [] };
    const add = (list: string[], name: string | null | undefined) => {
        const id = name ? spellId(name) : undefined;
        if (id && !list.includes(id)) list.push(id);
    };
    // Hex Spells (level 1): the first hex, chosen in the Witch modal (character.witchHexSpell, default Patron's Puppet). A class
    // feature, not the patron's (Player Core, Witch, Hex Spells): a witch has it, and so her focus pool, before the patron is chosen.
    // Cackle and the lessons are feats, so they do not wait for the patron either.
    add(out.focus, getHexSpellsChoiceName(character));
    const patron = getWitchPatronOf(character);
    if (patron) {
        // Patron hex cantrip. The WITCH_PATRONS table stores spell slugs; they resolve by normalized name.
        add(out.cantrips, patron.lesson.hexCantrip.replace(/-/g, ' '));
        if (typeof patron.lesson.familiarSpell === 'string') add(out.familiar, patron.lesson.familiarSpell.replace(/-/g, ' '));
    }
    // Cackle (feat di livello 1): concede l'hex Cackle (focus spell)
    if (getEffectiveFeats(character).some(f => (f.level ?? 1) <= (character.level || 1) && isCackleFeat(f.featId))) add(out.focus, 'Cackle');
    for (const lesson of getCharacterWitchLessons(character)) {
        add(out.focus, lesson.hex);
        add(out.familiar, lesson.familiarSpell);
    }
    if (character.witchFamiliarSpells) {
        for (const { value } of witchFamiliarChoices(character)) {
            if (value && !out.familiar.includes(value)) out.familiar.push(value);
        }
    }
    return out;
}
