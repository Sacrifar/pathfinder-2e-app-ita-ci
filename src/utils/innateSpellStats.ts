/**
 * Spell attack modifier / spell DC for innate spells (Player Core, "Innate Spells"):
 * gaining an innate spell makes you trained in spell attack modifier and spell DC, increasing to expert at 12th level.
 * Charisma is the spellcasting attribute unless the source says otherwise.
 * The proficiency does NOT depend on the tradition: spell attack / DC proficiency is a single statistic of the character,
 * so when a class (or caster archetype) already has a higher rank, that higher rank applies to innate spells too
 * (Foundry: SpellcastingEntry takes max(rank, base spellcasting rank); the actor keeps the best spellcasting rank).
 */

import type { Character, Proficiency } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { mythicProficiencyBonus } from './mythic';
import { getFeatSpellcastingRank } from './archetypeSpellFeats';
import { getCustomSpellRankForTradition } from './customEffects';
import { getAbilityModifier } from './abilityModifier';
import { getProficiencyBonusForRank } from './proficiencyBonus';

type Tradition = 'arcane' | 'divine' | 'occult' | 'primal';

const ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const maxProf = (a: Proficiency, b: Proficiency): Proficiency => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b);

/** Base rank every innate spell gives: trained, expert from level 12. */
export function getInnateBaseProficiency(level: number): Proficiency {
    return level >= 12 ? 'expert' : 'trained';
}

/**
 * Classes with only focus spells (Monk qi, Champion devotion, Ranger warden) raise their spell attack / DC rank with the class
 * (Champion Expertise 9th: "your proficiency ranks for your champion class DC, spell attack modifier, and spell DC increase to
 * expert"; Monk Expertise 9th: "if you have qi spells, your proficiency rank for spell attacks and spell DCs increases to expert").
 * That is the same single statistic innate spells use (PC p.298), so it counts once the character really has focus spells
 * (always for a Champion). A Monk without qi spells stays trained even though the sheet's block already carries the class rank.
 */
function hasFocusCasting(character: Character): boolean {
    if ((character.spellcasting?.focusSpells?.length ?? 0) > 0) return true;
    return !!character.classId && character.classId === getClassIdByName('Champion');
}

/**
 * Highest of: trained (expert from level 12) and the spell proficiency of the class / caster archetype, whatever the tradition.
 * Also the rank of the feats that raise the one spell statistic (`getFeatSpellcastingRank`, Perfect Ki included), as the base in spellSources.ts.
 * A Custom Pack rank naming the tradition (SR19) raises the innate spells of that tradition only.
 */
export function getInnateSpellProficiency(character: Character, tradition?: Tradition): Proficiency {
    let prof = getInnateBaseProficiency(character.level || 1);
    // SR19: a Custom Pack spell-attack / DC rank that names this tradition raises the innate spells of that tradition (as in getSpellSources)
    if (tradition) {
        const custom = getCustomSpellRankForTradition(character, tradition);
        if (custom) prof = maxProf(prof, custom);
    }
    // The feats that raise the one spell statistic (Crimson Oath Devotion...: subfeatures.proficiencies.spellcasting.rank, as the base in spellSources.ts)
    const fromFeats = getFeatSpellcastingRank(character);
    if (fromFeats) prof = maxProf(prof, fromFeats);
    const sc = character.spellcasting;
    if (!sc) return prof;
    const hasClassCasting = !!character.classId && Object.keys(sc.spellSlots || {}).length > 0 && !sc.archetypeCasting;
    if (hasClassCasting || hasFocusCasting(character)) prof = maxProf(prof, sc.proficiency);
    if (sc.archetypeEntry) prof = maxProf(prof, sc.archetypeEntry.proficiency);
    // Further caster dedications (Fighter with Wizard + Cleric Dedication) and the Animist apparition entry also count
    for (const entry of sc.archetypeEntries ?? []) prof = maxProf(prof, entry.proficiency);
    if (sc.apparitionEntry) prof = maxProf(prof, sc.apparitionEntry.proficiency);
    if (sc.archetypeCasting) prof = maxProf(prof, sc.proficiency);
    return prof;
}

/**
 * Rank used for the damage of an innate row: the one its source gives (Player Core p. 299: innate spells can't be heightened, but the
 * source may give a higher rank or change the rank you cast at, e.g. Dragon Prince's Dragon Breath, a focus spell). Without one, cantrips
 * and focus spells follow the character level; cantrips always do. The row and its dice window (and the cast button) both use this value.
 */
export function getInnateDamageRank(base: { rank: number; traits: string[] }, heightenedRank?: number): number | undefined {
    return base.rank === 0 || base.traits.includes('cantrip') ? undefined : heightenedRank;
}

/**
 * The spell an innate row shows and rolls: the heightened copy (`heighten`, the panel's cached one) when the row has a rank of its own.
 * A focus spell gets the copy even at its base rank, so the detail view does not heighten it with the level. A custom item's copy
 * also takes the item's rank for a cantrip.
 */
export function getInnateRowSpell<T extends { rank: number; traits: string[] }>(
    base: T, row: { heightenedRank?: number; itemGrantKey?: string }, heighten: (spell: T, rank: number) => T,
): T {
    const rank = row.itemGrantKey ? row.heightenedRank : getInnateDamageRank(base, row.heightenedRank);
    return rank && (rank > base.rank || base.traits.includes('focus')) ? heighten(base, rank) : base;
}

export type InnateKeyAbility = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

/**
 * Attacco/CD di una singola voce innata: la sua caratteristica (Carisma se la fonte non dice altro).
 * Striscia della sottotab e finestra dadi usano questa stessa funzione.
 */
export function getInnateEntryStats(character: Character, entry: { keyAbility?: InnateKeyAbility; tradition?: Tradition; mythicProficiency?: boolean }) {
    const stats = getInnateSpellStats(character, entry.tradition, entry.keyAbility ?? 'cha');
    if (!entry.mythicProficiency) return stats;
    const spellAttack = stats.keyMod + mythicProficiencyBonus(character.level || 1, character.variantRules?.proficiencyWithoutLevel);
    return { ...stats, spellAttack, spellDC: 10 + spellAttack };
}

/**
 * L'intestazione degli incantesimi (`spellcasting.keyAbility` / `proficiency`) mostra già i numeri degli innati?
 * Vale per chi non ha incantesimi propri (solo innati: Car, addestrato); non vale per chi ha solo incantesimi di focalizzazione
 * (Monaco, Campione: l'intestazione porta la caratteristica di classe, es. Saggezza) né per gli incantatori di classe.
 * In quel caso gli innati mostrano e tirano con i propri numeri (`getInnateEntryStats`).
 * Con l'elenco delle voci innate, l'intestazione coincide solo se OGNI voce con Carisma ha il grado dell'intestazione; altrimenti serve la striscia
 * (oggi solo il «Set Proficiency» del Custom Pack per tradizione, SR19, puo' differire). SR21 («Perfect Ki alza solo l'occulto, quindi serve una striscia per
 * tradizione») e' SUPERATA dal modello «una statistica base unica» (2026-11-19): il grado dell'intestazione e' quello che mostra `getSpellcastingStats`, cioe'
 * il massimo tra il grado salvato nel blocco e la statistica base (qui `getInnateSpellProficiency`, che include i talenti con rank).
 */
export function innateStatsMatchHeader(
    character: Character,
    entries?: ReadonlyArray<{ keyAbility?: InnateKeyAbility; tradition?: Tradition; mythicProficiency?: boolean }>,
): boolean {
    const sc = character.spellcasting;
    if (!sc) return true;
    const headerRank = maxProf(sc.proficiency, getInnateSpellProficiency(character));
    if (sc.keyAbility !== 'cha' || headerRank !== getInnateSpellProficiency(character)) return false;
    for (const e of entries ?? []) {
        if ((e.keyAbility && e.keyAbility !== 'cha') || e.mythicProficiency) continue; // le fonti con numeri propri hanno la loro riga
        if (getInnateSpellProficiency(character, e.tradition) !== headerRank) return false;
    }
    return true;
}

/** `keyAbility` defaults to Charisma; sources that say otherwise (Esoterica: Intelligence) pass their own. */
export function getInnateSpellStats(character: Character, tradition?: Tradition, keyAbility: InnateKeyAbility = 'cha') {
    const proficiency = getInnateSpellProficiency(character, tradition);
    const profBonus = getProficiencyBonusForRank(proficiency, character.level || 1, character.variantRules?.proficiencyWithoutLevel);
    const keyMod = getAbilityModifier(character.abilityScores?.[keyAbility] ?? 10);
    return { keyAbility, proficiency, keyMod, spellAttack: keyMod + profBonus, spellDC: 10 + keyMod + profBonus };
}
