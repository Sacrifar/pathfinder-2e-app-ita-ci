/**
 * Animist apparition spellcasting (War of Immortals): a second, spontaneous divine entry fed by the attuned
 * apparitions. Derived from scratch on every recalculation into `spellcasting.apparitionEntry`.
 *
 * - Repertoire = spells of every attuned apparition + spells added by feats (Embodiment of the Balance,
 *   Walk the Wilds, Wind Seeker, Monstrous Inclinations) + Avatar from Supreme Incarnation (19).
 * - Slots: 1 per rank up to level 9, then 2 in the lower ranks and 1 in the two highest (see getApparitionSlotCounts);
 *   Supreme Incarnation (19) adds one 10th-rank slot that may also cast Avatar.
 * - All apparition spells are signature spells: heightened freely in any apparition slot.
 * - True Channel Spell (20) adds a 10th-rank prepared slot to the normal animist spellcasting.
 */

import type { Character, SpellSlots, ArchetypeSpellcastingEntry, SkillProficiency } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { getSpellIdByName } from './magusSpellcasting';
import { parkEntrySlotUses } from './dormantSlots';
import { hasClassFeatureOf } from './classFeatureOf';
import { ANIMIST_APPARITIONS, getActiveApparitions, getActivePrimaries, getApparitionLoreSkills } from './animistApparitions';
import {
    hasEmbodimentOfTheBalance,
    hasWalkTheWilds,
    hasWindSeeker,
    hasMonstrousInclinations,
    hasTrueChannelSpell,
} from './animistSimpleFeats';

export const APPARITION_ENTRY_SLUG = 'animist-apparitions';

export function isAnimistClass(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Animist');
}

/**
 * Slots per rank (index = rank - 1) for the apparition spellcasting at a level.
 * Table "Animist Spells per Day" (War of Immortals; Foundry journals/classes.json), number after the "+": 1 slot per rank up to
 * level 9; from level 10 the two highest ranks keep 1 and the lower ones have 2 (e.g. L10 2,2,2,1,1). The 10th rank (level 19+,
 * Supreme Incarnation) is the highest rank, so at 19-20 ranks 1-8 have 2 and ranks 9 and 10 have 1.
 */
export function getApparitionSlotCounts(level: number): number[] {
    const lvl = Math.max(1, level);
    const top = Math.min(lvl >= 19 ? 10 : 9, Math.ceil(lvl / 2));
    return Array.from({ length: top }, (_, i) => (lvl >= 10 && i + 1 <= top - 2 ? 2 : 1));
}

/** Cantrips of the apparition spellcasting: 2, 3 from level 7 (Third Apparition), 4 from level 15 (Fourth Apparition) (WoI, "+" of the Cantrips column). */
export function getApparitionCantripCount(level: number): number {
    return level >= 15 ? 4 : level >= 7 ? 3 : 2;
}

function withFeatsAtLevel(character: Character): Character {
    const level = character.level || 1;
    return { ...character, feats: (character.feats ?? []).filter(f => (f.level ?? 1) <= level) };
}

/** Spells added to the repertoire by feats: name (as in the Foundry data) and base rank. */
export function getFeatRepertoireSpells(input: Character): Array<{ name: string; rank: number }> {
    const character = withFeatsAtLevel(input);
    const out: Array<{ name: string; rank: number }> = [];
    if (hasEmbodimentOfTheBalance(character)) out.push({ name: 'Heal', rank: 1 }, { name: 'Harm', rank: 1 });
    if (hasWalkTheWilds(character)) out.push({ name: 'Animal Form', rank: 2 });
    if (hasWindSeeker(character)) out.push({ name: 'Aerial Form', rank: 4 });
    if (hasMonstrousInclinations(character) && getApparitionLoreSkills(character).some(l => l === 'Forest Lore' || l === 'Ocean Lore')) {
        out.push({ name: 'Monstrosity Form', rank: 8 });
    }
    // Supreme Incarnation (class feature, 19th; War of Immortals): the 10th-rank apparition slot can cast avatar (B396)
    if ((character.level || 1) >= 19) out.push({ name: 'Avatar', rank: 10 });
    return out;
}

/** The apparition spell repertoire as Foundry spell _ids (cantrips first, then by rank). Unresolvable names are skipped. */
export function getApparitionRepertoire(character: Character): string[] {
    const bound = getActiveApparitions(character);
    const seen = new Set<string>();
    const out: Array<{ id: string; rank: number }> = [];
    const add = (name: string, rank: number) => {
        const id = getSpellIdByName(name);
        if (id && !seen.has(id)) { seen.add(id); out.push({ id, rank }); }
    };
    for (const appId of bound) {
        const app = ANIMIST_APPARITIONS.find(a => a.id === appId);
        if (app) for (const sp of app.spells) add(sp.name, sp.rank);
    }
    for (const sp of getFeatRepertoireSpells(character)) add(sp.name, sp.rank);
    return out.sort((x, y) => x.rank - y.rank).map(x => x.id);
}

/** Rebuilds `spellcasting.apparitionEntry` and the True Channel Spell 10th-rank slot. Pure. */
export function processApparitionSpellcasting(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc || !isAnimistClass(character)) return character;
    const level = character.level || 1;

    // True Channel Spell: one 10th-rank prepared slot
    let spellSlots = sc.spellSlots;
    const wantTenth = hasTrueChannelSpell(withFeatsAtLevel(character)) && level >= 20;
    if (wantTenth && !spellSlots[10]) spellSlots = { ...spellSlots, [10]: { max: 1, used: 0 } };
    if (!wantTenth && spellSlots[10]) { const { 10: _drop, ...rest } = spellSlots; spellSlots = rest as SpellSlots; }

    const known = getApparitionRepertoire(character);
    let apparitionEntry: ArchetypeSpellcastingEntry | undefined;
    if (known.length > 0) {
        const prev = sc.apparitionEntry;
        const slots: SpellSlots = {};
        getApparitionSlotCounts(level).forEach((max, i) => {
            slots[i + 1] = { max, used: Math.min(prev?.spellSlots[i + 1]?.used ?? 0, max) };
        });
        // A rank lost at a lower level keeps its spent slots parked and gives them back when it returns (builder invariant)
        apparitionEntry = parkEntrySlotUses(prev, {
            archetype: 'Apparition Spellcasting',
            archetypeSlug: APPARITION_ENTRY_SLUG,
            tradition: 'divine',
            spellcastingType: 'spontaneous',
            keyAbility: 'wis',
            // The block's own rank, rebuilt every pass. The one base statistic (spellSources.ts getSpellBaseProficiency) is NOT written here (the base reads this entry,
            // so it would be sticky): getSpellSources and getSpellcastingStats take max(stored, base) at read time (statisticaBaseLettori.test.ts)
            proficiency: sc.proficiency,
            spellSlots: slots,
            knownSpells: known,
            cantrips: getApparitionCantripCount(level),
            signature: true,
            readOnly: true,
        } as ArchetypeSpellcastingEntry);
    }
    // Vessel spell of the primary apparition(s) is a focus spell (managed ids are rebuilt from scratch)
    const managed = new Set(ANIMIST_APPARITIONS.map(a => getSpellIdByName(a.vesselSpellName)).filter((x): x is string => !!x));
    const kept = (sc.focusSpells ?? []).filter(id => !managed.has(id));
    const focusSpells = [...kept];
    for (const id of getActivePrimaries(character)) {
        const primary = ANIMIST_APPARITIONS.find(a => a.id === id);
        const vessel = primary && getSpellIdByName(primary.vesselSpellName);
        if (vessel && !focusSpells.includes(vessel)) focusSpells.push(vessel);
    }
    const sameFocus = focusSpells.length === (sc.focusSpells ?? []).length && focusSpells.every((id, i) => id === (sc.focusSpells ?? [])[i]);
    if (spellSlots === sc.spellSlots && !apparitionEntry && !sc.apparitionEntry && sameFocus) return character;
    return { ...character, spellcasting: { ...sc, spellSlots, apparitionEntry, focusSpells } };
}

/** War of Immortals: the same daily proficiency for the class and Animist Dedication. */
export function apparitionLoreProficiency(level: number): SkillProficiency['proficiency'] {
    return level >= 16 ? 'master' : level >= 8 ? 'expert' : 'trained';
}

/** Lore skills of the attuned apparitions, also for a second class (Dual Class on). */
export function getApparitionLoreProficiencies(character: Character): SkillProficiency[] {
    if (!hasClassFeatureOf(character, 'Animist')) return [];
    const proficiency = apparitionLoreProficiency(character.level);
    return getApparitionLoreSkills(character).map(name => ({ name, ability: 'int' as const, proficiency }));
}
