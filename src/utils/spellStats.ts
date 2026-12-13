/**
 * Attacco e CD degli incantesimi come li mostra la scheda: UNA funzione pura per tutte le fonti
 * (intestazione di classe, voce di una dedica/apparizione, incantesimi innati) invece del calcolo inline in SpellsPanel.
 *
 * CD = 10 + caratteristica + competenza, attacco = caratteristica + competenza; la competenza vale 0 se non addestrata,
 * altrimenti livello + 2/4/6/8. Sopra la base si applicano buff (`spell-dc`, `attack`/`spell-attack`) e condizioni con lo
 * stesso cumulo per tipo (`calculateSpellAttackModifier` / `calculateSpellDCValue`).
 */

import type { AbilityName, Character, Proficiency } from '../types/character';
import { getInnateEntryStats, type InnateKeyAbility } from './innateSpellStats';
import { getSpellBaseProficiency } from './spellSources';
import { calculateSpellAttackModifier, calculateSpellDCValue } from './spellRollModifiers';

export type SpellStatsSource =
    /** Blocco `character.spellcasting` (incantatore di classe, o intestazione di chi ha solo focus). */
    | { kind: 'class' }
    /** Una voce di dedica / apparizione (`archetypeEntry`, `archetypeEntries[]`, `apparitionEntry`). */
    | { kind: 'archetype'; entry: { keyAbility: AbilityName; proficiency: Proficiency } }
    /** Una fonte del registro `getSpellSources` (spellSources.ts): i suoi numeri, ognuna con caratteristica e competenza proprie. */
    | { kind: 'source'; source: { keyAbility: AbilityName; proficiency: Proficiency } }
    /** Incantesimi innati: Carisma salvo che la fonte dica altro, competenza più alta del personaggio. */
    | { kind: 'innate'; keyAbility?: InnateKeyAbility; /** tradizione dell'innato: serve solo al «Set Proficiency» del Custom Pack per tradizione (SR19) */ tradition?: 'arcane' | 'divine' | 'occult' | 'primal'; /** competenza mitica (10 + livello): Avenging Runelord */ mythicProficiency?: boolean };

export interface SpellcastingStats {
    keyAbility: AbilityName;
    keyMod: number;
    proficiency: Proficiency;
    /** Livello + 2/4/6/8, oppure 0 se non addestrato. */
    profBonus: number;
    /** Attacco senza buff né condizioni. */
    baseSpellAttack: number;
    /** CD senza buff né condizioni. */
    baseSpellDC: number;
    /** Attacco mostrato e tirato (con buff e condizioni). */
    spellAttack: number;
    /** CD mostrata (con buff e condizioni). */
    spellDC: number;
}

const RANK_BONUS: Record<Proficiency, number> = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };

function abilityMod(character: Character, ability: AbilityName): number {
    return Math.floor(((character.abilityScores?.[ability] ?? 10) - 10) / 2);
}

export function getProficiencyBonusForRank(proficiency: Proficiency, level: number): number {
    return proficiency === 'untrained' ? 0 : level + (RANK_BONUS[proficiency] ?? 0);
}

export function getSpellcastingStats(character: Character, source: SpellStatsSource = { kind: 'class' }): SpellcastingStats {
    const level = character.level || 1;
    let keyAbility: AbilityName;
    let proficiency: Proficiency;
    let keyMod: number;
    let profBonus: number;

    if (source.kind === 'innate') {
        const st = getInnateEntryStats(character, { keyAbility: source.keyAbility, tradition: source.tradition, mythicProficiency: source.mythicProficiency });
        keyAbility = st.keyAbility;
        proficiency = st.proficiency;
        keyMod = st.keyMod;
        profBonus = st.spellAttack - st.keyMod;
    } else {
        const sc = character.spellcasting;
        const own = source.kind === 'archetype' ? source.entry : source.kind === 'source' ? source.source : undefined;
        keyAbility = own ? own.keyAbility : (sc?.keyAbility ?? 'int');
        proficiency = own ? own.proficiency : (sc?.proficiency ?? 'untrained');
        // The one base statistic (spellSources.ts getSpellBaseProficiency): the class block and a dedication / apparition entry take the max of their own rank and
        // the base (Foundry spellcasting-entry/document.ts:167-171). A source of the registry already carries it.
        if (source.kind !== 'source') {
            const base = getSpellBaseProficiency(character);
            if (RANK_BONUS[base] > RANK_BONUS[proficiency]) proficiency = base;
        }
        keyMod = abilityMod(character, keyAbility);
        profBonus = getProficiencyBonusForRank(proficiency, level);
    }

    const baseSpellAttack = keyMod + profBonus;
    const baseSpellDC = 10 + keyMod + profBonus;
    return {
        keyAbility,
        keyMod,
        proficiency,
        profBonus,
        baseSpellAttack,
        baseSpellDC,
        spellAttack: calculateSpellAttackModifier(character, keyAbility, baseSpellAttack),
        spellDC: calculateSpellDCValue(character, keyAbility, baseSpellDC),
    };
}
