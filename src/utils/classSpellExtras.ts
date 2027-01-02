/**
 * Class-specific extra spell slots / spells that are derived (from scratch) on every recalculation:
 * - Cleric Divine Font: extra heal/harm slots at the highest spell rank (4, 5 at level 5, 6 at level 15), kept as
 *   dedicated restricted slots (they can only hold heal / harm, per deity font)
 * - Necromancer Conjurer of Corpses: restricted summon undead slot; Magus studious spells + conflux focus spells
 * - Wizard arcane school curriculum: one extra slot per rank, school focus spell, curriculum spells in the spellbook
 * - Cleric domain focus spells
 */

import { getSpells } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import type { Character, RestrictedSlot } from '../types';
import { applySpellBlendingToSlots, ensureImprovedFamiliarFeat } from './wizardThesisTools';
import { calculateSpellSlots, isSpellcasterClass } from '../data/spellSlotProgression';
import { parkEntrySlotUses, parkRestrictedUses } from './dormantSlots';
import { getClassNameById } from '../data/classSpecializations';
import { getSorcererGiftSpells, getSorcererBloodlineFocusSpells, getAllBloodlineFocusSpellIds } from './sorcererBloodlineSpells';
import { getWitchSpells, getWitchPatronOf, getAllWitchManagedSpellIds } from './witchSpells';
import { getInitialSchoolSpell, getAdvancedSchoolSpell, getCharacterArcaneSchoolId, getArcaneSchoolById, getSchoolFocusIds } from './wizardArcaneSchool';
import { isProjection } from './projectionMark';
import { hasArchwizardsMight } from './wizardSimpleFeats';
import { buildSpellMasterySlots, initializeSpellbookWithCurriculum } from './wizardSpellbook';
import { VERSATILE_FONT_ID } from './clericDivineFont';
import { isBattleCreed, battleAuras, getBattleCreedSlots } from './clericBattleCreed';
import { DOMAINS, getDomainSpells, ensureCloisteredDomainInitiate, ensureWarpriestFeats } from './clericDomainSystem';
import { getGraveSpells, getAllManagedGraveSpellIds, hasNecromancerFeat } from './necromancerThralls';
import { NECROMANCER_FEAT_IDS, SUMMON_UNDEAD_NAME } from '../data/necromancerData';
import { applyBardPerfectEncore } from './bardFeatEffects';
import { getDeityById } from '../data/deities';
import { getPsiCantripSpellIds, getConsciousMindGrantedSpells, getConsciousSpecializationSlots, hasPsychicFeat } from './psychicAmps';
import { hasDruidHierophantsPower } from './druidGaps';
import { getDruidOrder, getAllDruidOrderSpellIds, getOrderMagicSpellIds } from './druidOrderSystem';
import { hasPatronsTruth } from './witchSimpleFeats';
import { processApparitionSpellcasting } from './animistApparitionCasting';
import { applyMasterSummoner, getAllSummonerLinkSpellIds, getSummonerLinkSpellIds, getSummonerTradition } from './summonerSpells';
import { getCrossbloodGiftPicks } from './sorcererCrossblood';
import { getSorcererExtraTenthSlots, buildSorcererEvolutionSlots } from './sorcererEvolutions';
import { getDivineAccessSpellIds, getOracleChosenRevelationSpellIds } from './oracleChoices';
import { getOracleExtraTenthSlots, buildOracleGiftedPowerSlot } from './oracleExtras';
import { applyWizardBondResources } from './wizardBond';
import { getMaxSlotRank } from './spellRanks';
import {
    getConfluxSpellNames,
    getAllConfluxSpellIds,
    getSpellIdByName,
    getStudiousSpellNames,
} from './magusSpellcasting';

/** Healing/Harmful Font: additional slots of the highest rank (Player Core). */
export function getDivineFontSlotCount(level: number): number {
    if (level >= 15) return 6;
    if (level >= 5) return 5;
    return 4;
}

/**
 * Which spells the Divine Font slots may hold. The deity's font decides (heal, harm, or either);
 * when the deity allows both the cleric picks one (Character.divineFontChoice, default heal).
 * Versatile Font allows both. Pure.
 */
export function getFontAllowedSpells(
    deityFont: 'heal' | 'harm' | 'both' | 'none' | undefined,
    choice: 'heal' | 'harm' | undefined,
    versatileFont: boolean
): Array<'heal' | 'harm'> {
    if (versatileFont) return ['heal', 'harm'];
    if (deityFont === 'heal') return ['heal'];
    if (deityFont === 'harm') return ['harm'];
    return [choice ?? 'heal'];
}

type FontSpell = 'heal' | 'harm' | ReturnType<typeof battleAuras>[number];

export function getCharacterFontSpells(character: Character): FontSpell[] {
    if (isBattleCreed(character)) return [...battleAuras(character)];
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    const versatile = getEffectiveFeats(character).some(f =>
        (f.featId === 'versatile-font' || f.featId === 'versatileFont' || f.featId === VERSATILE_FONT_ID) && (f.level ?? 1) <= (character.level || 1));
    return getFontAllowedSpells(deity?.font, character.divineFontChoice, versatile);
}

/**
 * Cleric spells of the character's deity (Player Core: added to the cleric's spell list at the listed rank,
 * whatever their tradition). Names in English, as in the Foundry deity data. Pure.
 */
export function getDeityClericSpellNames(character: Character): string[] {
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    return (deity?.spells || []).map(s => s.name);
}

/**
 * La scuola concede curriculum (slot e trucchetto extra)? Unified Magical Theory no: 'no curriculum spells'. Pure.
 */
export function schoolGrantsCurriculum(character: Character): boolean {
    const id = getCharacterArcaneSchoolId(character);
    if (!id) return false;
    return getArcaneSchoolById(id)?.name !== 'School of Unified Magical Theory';
}

/** Wizard arcane school: one extra prepared cantrip from the curriculum (Player Core). */
export function getClassExtraCantrips(className: string | undefined, hasArcaneSchool: boolean): number {
    return className === 'Wizard' && hasArcaneSchool ? 1 : 0;
}

/** Base class slots plus curriculum slots (wizard). Pure. */
export function getSlotsWithClassExtras(
    className: string | undefined,
    baseSlots: Record<number, number>,
    level: number,
    hasArcaneSchool: boolean
): Record<number, number> {
    const result: Record<number, number> = { ...baseSlots };
    const ranks = Object.keys(result).map(Number).filter(r => r >= 1);
    if (ranks.length === 0) return result;
    // Cleric: Divine Font slots are NOT merged here; they are dedicated restricted slots (see buildRestrictedSlots)
    if (className === 'Wizard' && hasArcaneSchool) {
        // Nessuno slot di curriculum al 10o rango (Archwizard's Spellcraft: slot unico, non estendibile)
        for (const r of ranks) if (r <= 9) result[r] = result[r] + 1;
    }
    return result;
}

/**
 * Slots that may only hold specific spells: Cleric Divine Font (highest rank, heal / harm) and Necromancer
 * Conjurer of Corpses (highest rank, summon undead). Rebuilt from scratch; used counts are preserved.
 */
export function buildRestrictedSlots(
    className: string | undefined,
    topRank: number,
    level: number,
    fontSpells: FontSpell[],
    hasConjurer: boolean,
    previous: RestrictedSlot[] | undefined,
    hasUnholyResurrection = false
): RestrictedSlot[] {
    const out: RestrictedSlot[] = [];
    const prevUsed = (source: RestrictedSlot['source']) => previous?.find(p => p.source === source)?.used ?? 0;
    if (className === 'Cleric' && topRank >= 1) {
        const max = getDivineFontSlotCount(level);
        // Player Core p. 111, asterisk at rank 10. The battle font's own table stops at 9.
        out.push({ source: 'divine-font', rank: topRank, max, used: Math.min(prevUsed('divine-font'), max), allowed: [...fontSpells] });
    }
    if (className === 'Necromancer' && hasConjurer && topRank >= 1) {
        out.push({ source: 'conjurer-of-corpses', rank: topRank, max: 1, used: Math.min(prevUsed('conjurer-of-corpses'), 1), allowed: ['summon-undead'] });
    }
    if (className === 'Necromancer' && hasUnholyResurrection && topRank >= 1) {
        out.push({ source: 'unholy-resurrection', rank: topRank, max: 1, used: Math.min(prevUsed('unholy-resurrection'), 1), allowed: ['raise-dead'] });
    }
    return out;
}

/** True when a spell (by slug) can be placed in a restricted slot. */
export function canHoldInRestrictedSlot(slot: Pick<RestrictedSlot, 'allowed'>, spellSlug: string): boolean {
    return slot.allowed.includes(spellSlug.toLowerCase().replace(/\s+/g, '-'));
}

/** Foundry _id of Maker of Miracles (slug maker-of-miracles). */
const MAKER_OF_MIRACLES_ID = 'QDjpZKOrWIV1G8XJ';

/**
 * Builder invariant: going down a level must not hand back spent slots. The slots of a rank that does not exist at the
 * lower level are parked in `dormantSlotsUsed` and restored (capped at the max) when the rank comes back.
 * `before` is the block as it was before the slots were rebuilt, `after` the rebuilt character.
 */
export function carryDormantSlotUses(before: Character['spellcasting'], after: Character): Character {
    const sc = after.spellcasting;
    if (!sc) return after;
    const parkedRanks = parkEntrySlotUses(before, sc);
    // Restricted slots (Divine Font, evolutions, Gifted Power...): the builders cap `used` at the new maximum, the excess is parked by source
    const { restrictedSlots, dormant } = parkRestrictedUses(before?.restrictedSlots, before?.dormantRestrictedUsed ?? sc.dormantRestrictedUsed, sc.restrictedSlots);
    const { dormantRestrictedUsed: _drop, ...rest } = parkedRanks;
    const next = {
        ...rest,
        ...(restrictedSlots ? { restrictedSlots } : {}),
        ...(Object.keys(dormant).length > 0 ? { dormantRestrictedUsed: dormant } : {}),
    } as NonNullable<Character['spellcasting']>;
    return JSON.stringify(next) === JSON.stringify(sc) ? after : { ...after, spellcasting: next };
}

/**
 * Slot della tabella di classe per il livello corrente, ricostruiti da zero (gli usati si conservano col tetto al nuovo
 * massimo; i ranghi assenti sono parcheggiati da carryDormantSlotUses). Per le classi senza ramo dedicato: senza questo
 * passo il livello cambiato da solo (level + recalculateCharacter) lascerebbe gli slot del livello precedente.
 * Non tocca incantesimi noti/preparati. Pure.
 * Un blocco senza alcun rango (mai impostato per la classe: segnaposto di processInnateSpells, che ha ancora la tradizione
 * di ripiego) resta com'e': popolarlo qui impedirebbe a un talento che fissa la tradizione (Perfect Ki, Shadow Magic...)
 * di valere per chi non ha un blocco di classe vero.
 */
export function rebuildBaseSlots(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc || !character.classId || !isSpellcasterClass(character.classId)) return character;
    if (Object.keys(sc.spellSlots ?? {}).length === 0) return character;
    const base = calculateSpellSlots(character.classId, character.level || 1);
    const spellSlots: typeof sc.spellSlots = {};
    for (const [r, d] of Object.entries(base)) {
        spellSlots[Number(r)] = { max: d.max, used: Math.min(sc.spellSlots?.[Number(r)]?.used ?? 0, d.max) };
    }
    return { ...character, spellcasting: { ...sc, spellSlots } };
}

/** `grantsSettled`: the recalculation already gave the feats of `ensureClassSpellFeats`, on the complete plan */
export function processClassSpellExtras(input: Character, grantsSettled = false): Character {
    return carryDormantSlotUses(input.spellcasting, processClassSpellExtrasCore(input, grantsSettled));
}

export function ensureClassSpellFeats(input: Character): Character {
    const isCleric = !!input.classId && getClassNameById(input.classId) === 'Cleric';
    return ensureImprovedFamiliarFeat(ensureWarpriestFeats(ensureCloisteredDomainInitiate(input, isCleric), isCleric));
}

function processClassSpellExtrasCore(input: Character, grantsSettled: boolean): Character {
    const granted = grantsSettled ? input : ensureClassSpellFeats(input);
    const character = granted.classId && getClassNameById(granted.classId) === 'Wizard'
        ? initializeSpellbookWithCurriculum(granted) : granted;
    const sc = character.spellcasting;
    if (!sc || !character.classId) return character;
    const className = getClassNameById(character.classId);
    if (className === 'Psychic') {
        // Psi cantrips (3 of the conscious mind) and the conscious mind's granted spells (one per rank) join the repertoire.
        // Previously granted ids are dropped first, so a mind change / level-down removes them (builder-mode invariant).
        const previouslyGranted = new Set(sc.grantedSpells || []);
        const repertoire = sc.knownSpells.filter(id => !previouslyGranted.has(id));
        const granted: string[] = [];
        for (const id of [...getPsiCantripSpellIds(character), ...getConsciousMindGrantedSpells(character).map(g => g.spellId)]) {
            if (!repertoire.includes(id)) { repertoire.push(id); granted.push(id); }
        }
        // Mind Over Matter: one more 10th-rank slot (on top of the Infinite Mind one), rebuilt from the base table every time
        const level = character.level || 1;
        const base = calculateSpellSlots(character.classId, level);
        const spellSlots: typeof sc.spellSlots = {};
        for (const [r, d] of Object.entries(base)) {
            const rank = Number(r);
            const bonus = rank === 10 && d.max > 0 && hasPsychicFeat(character, 'mind-over-matter') ? 1 : 0;
            const max = d.max + bonus;
            spellSlots[rank] = { max, used: Math.min(sc.spellSlots?.[rank]?.used ?? 0, max) };
        }
        // Conscious Spell Specialization: extra slots of rank 1-4 (and 5 from level 18) that only hold the mind's granted spells
        const restrictedSlots = getConsciousSpecializationSlots(character, sc.restrictedSlots);
        return { ...character, spellcasting: { ...sc, knownSpells: repertoire, grantedSpells: granted, spellSlots, restrictedSlots } };
    }
    if (className === 'Bard') return applyBardPerfectEncore(rebuildBaseSlots(character));
    if (className === 'Summoner') {
        // Tradition of the eidolon, link spells (focus, rebuilt from scratch) and Master / Legendary Summoner slots
        const lvl = character.level || 1;
        const baseSlots = calculateSpellSlots(character.classId, lvl);
        const slots: typeof sc.spellSlots = {};
        for (const [r, d] of Object.entries(baseSlots)) {
            slots[Number(r)] = { max: d.max, used: Math.min(sc.spellSlots?.[Number(r)]?.used ?? 0, d.max) };
        }
        const master = applyMasterSummoner(character, slots, sc.restrictedSlots);
        const managedLinks = new Set(getAllSummonerLinkSpellIds());
        const focusSpells = (sc.focusSpells || []).filter(id => !managedLinks.has(id));
        for (const id of getSummonerLinkSpellIds(character)) if (!focusSpells.includes(id)) focusSpells.push(id);
        const tradition = getSummonerTradition(character);
        return {
            ...character,
            spellcasting: {
                ...sc,
                spellSlots: master.spellSlots,
                focusSpells,
                ...(tradition ? { tradition } : {}),
                restrictedSlots: master.restricted.length ? master.restricted : undefined,
            },
        };
    }
    if (className !== 'Cleric' && className !== 'Wizard' && className !== 'Necromancer' && className !== 'Magus' && className !== 'Sorcerer' && className !== 'Oracle' && className !== 'Witch' && className !== 'Druid') {
        // Ogni altro incantatore (Animista...): niente extra di classe, ma gli slot base seguono comunque il livello
        const rebuilt = rebuildBaseSlots(character);
        // Animista: il 10° rango di True Channel Spell sta sopra la tabella; chi ricostruisce gli slot dalla tabella
        // (updateSpellSlotsForLevel, dopo il ricalcolo) lo ridarebbe via. Il passo e' idempotente.
        return className === 'Animist' ? processApparitionSpellcasting(rebuilt) : rebuilt;
    }

    const level = character.level || 1;
    const base = calculateSpellSlots(character.classId, level);
    const baseMax: Record<number, number> = {};
    for (const [r, d] of Object.entries(base)) baseMax[Number(r)] = d.max;

    const hasSchool = className === 'Wizard' && !!getCharacterArcaneSchoolId(character);
    const withExtras = getSlotsWithClassExtras(className, baseMax, level, hasSchool && schoolGrantsCurriculum(character));

    // Battle Creed: slots come from the Battle Harbinger table (no 10th-rank slot: no Miraculous Spell)
    const battleSlots = className === 'Cleric' && isBattleCreed(character) ? getBattleCreedSlots(level) : undefined;
    if (battleSlots) for (const r of Object.keys(withExtras)) withExtras[Number(r)] = battleSlots[Number(r)] ?? 0;

    const spellSlots: typeof sc.spellSlots = {};
    for (const [r, max] of Object.entries(withExtras)) {
        spellSlots[Number(r)] = { max, used: Math.min(sc.spellSlots?.[Number(r)]?.used ?? 0, max) };
    }

    // Wizard: Archwizard's Spellcraft (19) gives the single 10th-rank slot (progression); Archwizard's Might (feat) a second
    if (className === 'Wizard' && level >= 19 && hasArchwizardsMight(character)) {
        const cur = spellSlots[10]?.max ?? 0;
        if (cur > 0) spellSlots[10] = { max: cur + 1, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, cur + 1) };
    }

    // Druid: Hierophant's Power gives a second 10th-rank slot (Primal Hierophant gives the first at level 19)
    if (className === 'Druid' && hasDruidHierophantsPower(character)) {
        const cur = spellSlots[10]?.max ?? 0;
        if (cur > 0) spellSlots[10] = { max: cur + 1, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, cur + 1) };
    }

    // Necromancer: Mortem Ultimatum gives a second 10th-rank slot (Epitaph gives the first at level 19)
    if (className === 'Necromancer' && level >= 20 && hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.MORTEM_ULTIMATUM)) {
        const cur = spellSlots[10]?.max ?? 0;
        if (cur > 0) spellSlots[10] = { max: cur + 1, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, cur + 1) };
    }

    // Witch: Patron's Truth gives a second 10th-rank slot (Patron's Gift gives the first at level 19)
    if (className === 'Witch' && level >= 20 && hasPatronsTruth(character)) {
        const cur = spellSlots[10]?.max ?? 0;
        if (cur > 0) spellSlots[10] = { max: cur + 1, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, cur + 1) };
    }

    // Cleric: Maker of Miracles (20) gives an additional 10th-rank slot (Miraculous Spell gives the first at 19)
    if (className === 'Cleric' && level >= 20 && getEffectiveFeats(character).some(f => f.featId === 'maker-of-miracles' || f.featId === MAKER_OF_MIRACLES_ID)) {
        const cur = spellSlots[10]?.max ?? 0;
        if (cur > 0) spellSlots[10] = { max: cur + 1, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, cur + 1) };
    }

    // Sorcerer: Bloodline Perfection gives a second 10th-rank slot (Bloodline Paragon gives the first at level 19)
    if (className === 'Sorcerer' && getSorcererExtraTenthSlots(character) > 0) {
        const cur = spellSlots[10]?.max ?? 0;
        if (cur > 0) spellSlots[10] = { max: cur + 1, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, cur + 1) };
    }

    // Oracle: Oracular Providence gives a second 10th-rank slot (Oracular Clarity gives the first at level 19)
    if (className === 'Oracle' && getOracleExtraTenthSlots(character) > 0) {
        const cur = spellSlots[10]?.max ?? 0;
        if (cur > 0) spellSlots[10] = { max: cur + 1, used: Math.min(sc.spellSlots?.[10]?.used ?? 0, cur + 1) };
    }

    // Wizard: Spell Blending (scambi di slot del giorno)
    let blendedCantrips = 0;
    if (className === 'Wizard') {
        const blended = applySpellBlendingToSlots(character, spellSlots);
        blendedCantrips = blended.extraCantrips;
        for (const [r, v] of Object.entries(blended.slots)) spellSlots[Number(r)] = v;
    }

    // Bloodline Paragon, Oracular Clarity and Epitaph exclude rank 10 when granting extra slots.
    // The cleric table explicitly marks the font at rank 10 (Player Core p. 111).
    const highest = getMaxSlotRank({ spellcasting: { spellSlots } });
    const topRank = className === 'Cleric' ? highest : Math.min(9, highest);
    const hasConjurer = className === 'Necromancer' && level >= 6
        && hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.CONJURER_OF_CORPSES);
    const restrictedSlots = buildRestrictedSlots(className, topRank, level, getCharacterFontSpells(character), hasConjurer, sc.restrictedSlots,
        className === 'Necromancer' && level >= 14 && hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.UNHOLY_RESURRECTION));
    // Sorcerer: Divine / Primal Evolution add a restricted slot of the highest rank
    if (className === 'Sorcerer') restrictedSlots.push(...buildSorcererEvolutionSlots(character, topRank, sc.restrictedSlots));
    // Oracle: Gifted Power adds a restricted slot of the highest rank (mystery granted spells only)
    if (className === 'Oracle') restrictedSlots.push(...buildOracleGiftedPowerSlot(character, topRank, sc.restrictedSlots));
    // Wizard: Spell Mastery (20) adds one slot per mastered spell, of its rank, that only holds that spell (auto-prepared)
    if (className === 'Wizard') restrictedSlots.push(...buildSpellMasterySlots(character, sc.restrictedSlots));

    // Necromancer grave spells are rebuilt from scratch (class grants + fascination + feats at or below level)
    // The projected second class already drops its previous grants in secondaryClassSpellcasting.
    const managed = className === 'Wizard' && !isProjection(character) ? getSchoolFocusIds()
        : className === 'Necromancer' ? new Set(getAllManagedGraveSpellIds())
        : (className === 'Sorcerer' || className === 'Oracle') ? new Set(getAllBloodlineFocusSpellIds())
        : className === 'Witch' ? new Set(getAllWitchManagedSpellIds().focus)
        : className === 'Cleric' ? new Set(Object.values(DOMAINS).flatMap(d => [d.initialSpellId, d.advancedSpellId]))
        : className === 'Druid' ? new Set(getAllDruidOrderSpellIds()) : null;
    // updateSpellSlotsForLevel runs this step again after devotion and archetype grants.
    // A domain spell can belong to another source, which handles its own removals.
    if ((className === 'Cleric' || className === 'Wizard') && managed) {
        for (const ids of [sc.archetypeFocusSpells, sc.devotionFocusSpells, sc.customFocusSpells]) {
            for (const id of ids ?? []) managed.delete(id);
        }
    }
    const focus = (sc.focusSpells || []).filter(id => !managed || !managed.has(id));
    const addFocus = (id: string | null | undefined) => {
        if (id && !focus.includes(id)) focus.push(id);
    };

    let knownSpells = sc.knownSpells;
    let grantedSpells: string[] | undefined = sc.grantedSpells;
    if (className === 'Magus') {
        // Conflux spells (focus) rebuilt from scratch; studious spells are added to the spellbook
        const managedConflux = new Set(getAllConfluxSpellIds());
        for (let i = focus.length - 1; i >= 0; i--) if (managedConflux.has(focus[i])) focus.splice(i, 1);
        getConfluxSpellNames(character).map(getSpellIdByName).forEach(addFocus);
        // A change of study or level only withdraws spells this step added to the book.
        const book = knownSpells.filter(id => !sc.grantedSpells?.includes(id));
        const granted: string[] = [];
        for (const name of getStudiousSpellNames(character)) {
            const id = getSpellIdByName(name);
            if (id && !book.includes(id)) { book.push(id); granted.push(id); }
        }
        if (granted.length || sc.grantedSpells) grantedSpells = granted;
        knownSpells = book;
    }
    if (className === 'Sorcerer' || className === 'Oracle') {
        // Sorcerous gifts / mystery granted spells join the repertoire; bloodline focus spells are rebuilt from scratch below
        // Previously granted ids are dropped first, so level-down / bloodline change removes them (builder-mode invariant)
        const previouslyGranted = new Set(sc.grantedSpells || []);
        const repertoire = knownSpells.filter(id => !previouslyGranted.has(id));
        const granted: string[] = [];
        for (const g of getSorcererGiftSpells(character)) {
            if (!repertoire.includes(g.spellId)) { repertoire.push(g.spellId); granted.push(g.spellId); }
        }
        // Greater Crossblooded Evolution: Doni scelti del lignaggio secondario (ricostruiti ogni volta)
        if (className === 'Sorcerer') {
            for (const g of getCrossbloodGiftPicks(character)) {
                if (!repertoire.includes(g.spellId)) { repertoire.push(g.spellId); granted.push(g.spellId); }
            }
        }
        // Oracle Divine Access: up to 3 cleric spells of the chosen deity (rebuilt every time)
        if (className === 'Oracle') {
            for (const id of getDivineAccessSpellIds(character)) {
                if (!repertoire.includes(id)) { repertoire.push(id); granted.push(id); }
            }
        }
        knownSpells = repertoire;
        grantedSpells = granted;
    }
    let witchTradition: NonNullable<Character['spellcasting']>['tradition'] | undefined;
    if (className === 'Witch') {
        // Patron hex cantrip + familiar spells join the known spells; hexes (Hex Spells + lessons) are focus spells.
        // Previously granted ids are dropped first so a patron / lesson change removes them.
        // Only ids this step added earlier (sc.grantedSpells) are removed, so spells the user added by hand are kept.
        const previouslyGranted = new Set(sc.grantedSpells || []);
        const witch = getWitchSpells(character);
        const book = knownSpells.filter(id => !previouslyGranted.has(id));
        const granted: string[] = [];
        for (const id of [...witch.cantrips, ...witch.familiar]) {
            if (!book.includes(id)) { book.push(id); granted.push(id); }
        }
        knownSpells = book;
        grantedSpells = granted;
        witch.focus.forEach(addFocus);
        const patron = getWitchPatronOf(character);
        if (patron) witchTradition = patron.tradition;
    }
    if (hasConjurer) {
        const id = getSpellIdByName(SUMMON_UNDEAD_NAME);
        if (id && !knownSpells.includes(id)) knownSpells = [...knownSpells, id];
    }
    if (className === 'Wizard' && hasSchool) {
        addFocus(getInitialSchoolSpell(character));
        addFocus(getAdvancedSchoolSpell(character));
    } else if (className === 'Sorcerer' || className === 'Oracle') {
        getSorcererBloodlineFocusSpells(character).forEach(addFocus);
        if (className === 'Oracle') getOracleChosenRevelationSpellIds(character).forEach(addFocus); // Diverse / Paradoxical Mystery
    } else if (className === 'Necromancer') {
        const grave = getGraveSpells(character);
        grave.cantrips.forEach(addFocus);
        grave.focus.forEach(addFocus);
    } else if (className === 'Druid') {
        // Druidic Order: the order spell is a focus spell (rebuilt from scratch, so changing order replaces it)
        addFocus(getDruidOrder(character)?.orderSpell.spellId);
        // Order Magic: the initial order spell of another order (no extra Focus Point stated by the feat)
        getOrderMagicSpellIds(character).forEach(addFocus);
    } else if (className === 'Cleric') {
        for (const ds of getDomainSpells(character)) {
            if (!ds.isAdvanced || level >= 8) addFocus(ds.spellId);
        }
    }

    // Necromancer Undead Creator: the Create Undead ritual (rebuilt from scratch, only what this step added is removed)
    let rituals = sc.rituals;
    let undeadCreatorRitual = character.necromancerData?.undeadCreatorRitual;
    if (className === 'Necromancer') {
        const ritualId = getSpells().find(sp => sp.isRitual && sp.name === 'Create Undead')?.id;
        const has = hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.UNDEAD_CREATOR);
        if (ritualId && has && !(rituals || []).includes(ritualId)) { rituals = [...(rituals || []), ritualId]; undeadCreatorRitual = true; }
        else if (ritualId && !has && undeadCreatorRitual) { rituals = (rituals || []).filter(r => r !== ritualId); undeadCreatorRitual = false; }
    }
    const { blendedCantrips: _previousTrade, ...casting } = sc;
    const result: Character = {
        ...character,
        ...(className === 'Necromancer' && undeadCreatorRitual !== character.necromancerData?.undeadCreatorRitual
            ? { necromancerData: { ...character.necromancerData, undeadCreatorRitual } } : {}),
        spellcasting: {
            ...casting,
            ...(blendedCantrips ? { blendedCantrips } : {}),
            ...(rituals !== undefined ? { rituals } : {}),
            spellSlots,
            ...(witchTradition ? { tradition: witchTradition } : {}),
            focusSpells: focus,
            ...(grantedSpells !== undefined ? { grantedSpells } : {}),
            // Drop yesterday's Arcane Evolution placement with its temporary grant, before rebuilding today's loan.
            ...(className === 'Sorcerer' && sc.spellRanks && sc.grantedSpells?.length ? {
                spellRanks: Object.fromEntries(Object.entries(sc.spellRanks).filter(([id]) => !sc.grantedSpells?.includes(id))),
            } : {}),
            knownSpells,
            restrictedSlots: restrictedSlots.length ? restrictedSlots : undefined,
        },
    };
    // Wizard: Drain Bonded Item / Linked Focus / Infinite Possibilities / Scroll Adept come risorse giornaliere
    return className === 'Wizard' ? applyWizardBondResources(result) : result;
}
