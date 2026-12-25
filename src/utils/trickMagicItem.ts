/**
 * Trick Magic Item (Ingannare Oggetti Magici; Player Core, talento generale di abilità, 1 azione; `PF 2e - Player Core.txt` righe 20383-20417).
 *
 * - Prerequisito: addestrato in Arcana, Nature, Occultismo o Religione. «Attempt a check using the skill matching the item's magic tradition, or matching a tradition that has the spell
 *   on its list, if you're trying to cast a spell from the item. The relevant skills are Arcana for arcane, Nature for primal, Occultism for occult, Religion for divine, or any of the four
 *   for an item that has the magical trait and not a tradition trait. The GM determines the DC based on the item's level.» (CD = CD per livello dell'oggetto, GM Core «DCs by Level»).
 * - «If you activate a magic item that requires a spell attack modifier or spell DC and you don't have the ability to cast spells of the relevant tradition, use your level as your proficiency
 *   bonus and the highest of your Intelligence, Wisdom, or Charisma modifiers. If you're a master in the appropriate skill for the item's tradition, you instead use the trained proficiency bonus;
 *   if you're legendary, you instead use the expert proficiency bonus.»
 * - Successo: «For the rest of the current turn, you can spend actions to activate the item as if you could normally use it.» Fallimento: «You can't use the item or try to trick it again this
 *   turn, but you can try again on subsequent turns.» Fallimento critico: «You can't use the item, and you can't try to trick it again until your next daily preparations.»
 *
 * Per un bastone (utils/staves.ts) l'inganno sostituisce la lista e il limite di rango dell'incantesimo, non la preparazione né le cariche (GM Core, «Preparing a Staff»: serve un
 * incantesimo del bastone nella propria lista e uno slot); un bastone preparato da un altro («solo il preparatore lo usa», 16702) si usa solo con l'inganno, con le cariche del bastone
 * inserite a mano. Per le bacchette e le pergamene (utils/itemSpellAccess.ts) sostituisce la lista dell'incantesimo («the spell must be on your spell list»).
 * Il modulo è generico: lo stato di turno è `EquippedItem.trick` (successo, fallimento, fallimento critico), lo stesso per i tre tipi di oggetto.
 * La scheda non tiene i turni: il successo vale finché il giocatore non preme «Fine turno»; il riposo lungo azzera tutto.
 */
import type { AbilityName, Character, EquippedItem, ItemTrickState } from '../types/character';
import type { LoadedSpell } from '../data/pf2e-loader';
import { featIdMatches } from './featIdMatch';
import { itemKey } from './equipmentInstance';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { calculateSkills } from './sheetStats';
import { statContext } from './defenseDCs';
import { dcByLevel } from '../data/gmCheatSheet';
import { getEffectiveFeats } from './featSlotUsage';
import { getProficiencyBonusForRank, proficiencyLevel } from './proficiencyBonus';
import { getAbilityModifier } from './abilityModifier';

export type TrickTradition = 'arcane' | 'primal' | 'occult' | 'divine';
export const TRICK_TRADITIONS: readonly TrickTradition[] = ['arcane', 'primal', 'occult', 'divine'];
const SKILL_OF: Record<TrickTradition, { id: string; name: string; ability: AbilityName }> = {
    arcane: { id: 'arcana', name: 'Arcana', ability: 'int' },
    primal: { id: 'nature', name: 'Nature', ability: 'wis' },
    occult: { id: 'occultism', name: 'Occultism', ability: 'int' },
    divine: { id: 'religion', name: 'Religion', ability: 'wis' },
};

/**
 * Il talento è sulla scheda e in gioco al livello attuale (`featId` è lo slug o il `_id` Foundry: `featIdMatches` li tratta entrambi).
 * `getEffectiveFeats`, non `getActiveFeats`: sotto il livello del talento (invariante del costruttore) la voce resta ma non dà nulla
 * (casi mai coperti 2026-12-03: prima il bastone si lanciava ancora con l'inganno al 1° con il talento preso al 2°)
 */
export function hasTrickMagicItem(character: Character): boolean {
    return getEffectiveFeats(character).some(f => featIdMatches(f.featId, 'trick-magic-item'));
}

const abilityMod = (c: Character, a: AbilityName) => getAbilityModifier(c.abilityScores?.[a] ?? 10);
const rankOf = (c: Character, skillId: string) => c.skills?.find(s => s.name.toLowerCase() === skillId)?.proficiency ?? 'untrained';

export interface TrickCheck {
    tradition: TrickTradition;
    skillName: string;
    modifier: number;
    dc: number;
}

/** Le tradizioni scritte tra i tratti di un oggetto (`arcane`, `divine`, `occult`, `primal`): «the item's magic tradition» */
export const traditionsOfTraits = (traits: readonly string[] | undefined): TrickTradition[] =>
    TRICK_TRADITIONS.filter(t => (traits ?? []).some(x => x.toLowerCase() === t));

// Il totale dell'abilità è quello del pannello Abilità (`calculateSkills`: caratteristica, competenza, bonus d'oggetto, penalità di condizioni e armatura): calcolato una volta per scheda
const skillTotals = new WeakMap<Character, ReadonlyMap<string, number>>();
function skillTotal(character: Character, skillId: string): number | undefined {
    let totals = skillTotals.get(character);
    if (!totals) {
        const ctx = statContext(character);
        totals = new Map(calculateSkills(character, ctx.penalties, ctx.armor).map(s => [s.id, s.modifier]));
        skillTotals.set(character, totals);
    }
    return totals.get(skillId);
}

/**
 * La prova per ingannare un oggetto di livello `itemLevel` per lanciare `spell`: «the skill matching the item's magic tradition, or matching a tradition that has the spell on its list»
 * (`itemTraits`: i tratti dell'oggetto; senza tratto di tradizione e senza tradizioni dell'incantesimo valgono le quattro). Sceglie l'abilità col totale più alto tra quelle in cui il personaggio
 * è addestrato; `undefined` senza il talento o senza addestramento. Il modificatore è il totale del pannello Abilità (con i bonus d'oggetto); i bonus situazionali li aggiunge chi tira.
 */
export function getTrickCheck(character: Character, spell: Pick<LoadedSpell, 'traditions'>, itemLevel: number, itemTraits?: readonly string[]): TrickCheck | undefined {
    if (!hasTrickMagicItem(character)) return undefined;
    const spellTraditions = spell.traditions ?? [];
    const itemTraditions = traditionsOfTraits(itemTraits);
    const traditions = TRICK_TRADITIONS.filter(t => (spellTraditions.length === 0 && itemTraditions.length === 0) || spellTraditions.includes(t) || itemTraditions.includes(t));
    let best: TrickCheck | undefined;
    for (const tradition of traditions) {
        const skill = SKILL_OF[tradition];
        const rank = rankOf(character, skill.id);
        if (rank === 'untrained') continue;
        const modifier = skillTotal(character, skill.id) ?? abilityMod(character, skill.ability)
            + getProficiencyBonusForRank(rank, character.level || 1, character.variantRules?.proficiencyWithoutLevel);
        if (!best || modifier > best.modifier) best = { tradition, skillName: skill.name, modifier, dc: dcByLevel(Math.max(0, Math.min(25, itemLevel))) };
    }
    return best;
}

/** Il personaggio è addestrato in almeno una delle quattro abilità (il prerequisito del talento): senza, il talento non serve a niente */
export const trickPrerequisiteMet = (c: Character) => TRICK_TRADITIONS.some(t => rankOf(c, SKILL_OF[t].id) !== 'untrained');

export interface TrickCastStats { keyAbility: AbilityName; keyMod: number; attack: number; dc: number }

/**
 * Attacco e CD dell'incantesimo lanciato con l'inganno quando non sai lanciare incantesimi della tradizione della prova: livello come bonus di competenza (addestrato = livello + 2 se sei
 * maestro nell'abilità, esperto = livello + 4 se leggendario) e la più alta tra Intelligenza, Saggezza e Carisma.
 */
export function getTrickCastStats(character: Character, tradition: TrickTradition): TrickCastStats {
    const rank = rankOf(character, SKILL_OF[tradition].id);
    const level = character.level || 1;
    const withoutLevel = character.variantRules?.proficiencyWithoutLevel;
    const castRank = rank === 'master' ? 'trained' : rank === 'legendary' ? 'expert' : undefined;
    const prof = castRank ? getProficiencyBonusForRank(castRank, level, withoutLevel) : proficiencyLevel(level, withoutLevel);
    const keyAbility = (['int', 'wis', 'cha'] as const).reduce((best, a) => (abilityMod(character, a) > abilityMod(character, best) ? a : best), 'int' as AbilityName);
    const keyMod = abilityMod(character, keyAbility);
    // Chi sa lanciare la tradizione della prova usa i propri numeri (nessun override: lo decide chi chiama con `character.spellcasting.tradition`)
    return { keyAbility, keyMod, attack: keyMod + prof, dc: 10 + keyMod + prof };
}

/**
 * La tradizione della lista del blocco di incantesimi principale (di classe o di una dedica che dà incantesimi), senza guardare gli slot: chi non ha una classe incantatrice né una dedica
 * non ha lista, anche se il suo `spellcasting` ha una tradizione di partenza (un Ladro ha `tradition: 'arcane'` nei dati vuoti). Per bacchette e pergamene conta solo la lista.
 */
export function getSpellListTradition(character: Pick<Character, 'spellcasting' | 'classId'>): TrickTradition | undefined {
    const sc = character.spellcasting;
    if (!sc?.tradition) return undefined;
    return (character.classId && isSpellcasterClass(character.classId)) || sc.archetypeCasting ? sc.tradition : undefined;
}

/** I numeri d'incantesimo del lancio con l'inganno li usa la finestra dei dadi (`statsOverride` di `buildSpellRollData`) solo se il personaggio non lancia la tradizione della prova */
export const trickUsesOwnStats = (character: Character, tradition: TrickTradition) => getSpellListTradition(character) === tradition;

/** I numeri di un lancio con l'inganno nella forma di `statsOverride` (finestra dei dadi e riga); `undefined` se il personaggio lancia la tradizione della prova e usa i propri */
export function getTrickStatsOverride(character: Character, tradition: TrickTradition): { keyMod: number; spellAttack: number; spellDC: number } | undefined {
    if (trickUsesOwnStats(character, tradition)) return undefined;
    const s = getTrickCastStats(character, tradition);
    return { keyMod: s.keyMod, spellAttack: s.attack, spellDC: s.dc };
}

// ── Stato di turno, uguale per bastoni, bacchette e pergamene (`EquippedItem.trick`) ───────────────────────────────────────────

export type TrickOutcome = 'success' | 'failure' | 'criticalFailure';

/** Il risultato della prova (tirata dal giocatore): successo → l'oggetto si usa fino a «Fine turno»; fallimento → niente di nuovo nel turno; fallimento critico → niente fino al riposo lungo */
export function applyTrickOutcome(state: ItemTrickState | undefined, outcome: TrickOutcome): ItemTrickState {
    const t = state ?? {};
    // Il successo è dell'oggetto, non dell'incantesimo: «you can spend actions to activate the item as if you could normally use it» (Player Core, Success)
    return outcome === 'success' ? { ...t, ready: true } : outcome === 'failure' ? { ...t, failed: true } : { ...t, locked: true };
}

/** Scrive il risultato sull'oggetto `castItemKey` (la validità della riga la controlla chi chiama: bastone o riga di bacchetta/pergamena) */
export function recordItemTrickOutcome(character: Character, castItemKey: string, outcome: TrickOutcome): Character {
    return { ...character, equipment: character.equipment.map(i => itemKey(i) === castItemKey ? { ...i, trick: applyTrickOutcome(i.trick, outcome) } : i) };
}

/** C'è un successo da chiudere o un fallimento del turno su questo oggetto (il fallimento critico non finisce con il turno) */
export const trickTurnActive = (item: Pick<EquippedItem, 'trick'>): boolean => !!(item.trick?.ready || item.trick?.failed);

/** «Fine turno»: il successo e il fallimento del turno finiscono su ogni oggetto (il fallimento critico resta fino al riposo) */
export function endTrickTurn(character: Character): Character {
    if (!character.equipment?.some(trickTurnActive)) return character;
    return {
        ...character,
        equipment: character.equipment.map(i => {
            if (!i.trick || !trickTurnActive(i)) return i;
            const { ready: _r, failed: _f, ...rest } = i.trick;
            const { trick: _t, ...item } = i;
            return Object.keys(rest).length ? { ...item, trick: rest } : item;
        }),
    };
}

/** La pergamena è stata lanciata (consumata): il successo vale per quella copia, la prossima della pila richiede una prova nuova */
export function clearTrickReady(item: EquippedItem): EquippedItem {
    if (!item.trick?.ready) return item;
    const { ready: _r, ...rest } = item.trick;
    const { trick: _t, ...others } = item;
    return Object.keys(rest).length ? { ...others, trick: rest } : others;
}
