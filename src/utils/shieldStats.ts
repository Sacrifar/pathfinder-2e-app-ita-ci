import type { Character, EquippedItem, ShieldCustomization } from '../types';
import { applyShieldItemMaterialStats, getCustomMaterialDurability } from './customMaterials';
import { getShieldStatsWithReinforcing, SHIELD_FUNDAMENTAL_RUNES } from '../data/shieldRunes';
import { getBlessedShieldStats } from './championBlessingChoice';
import { getShieldBaseRunes } from './baseRunes';
import { hasThrowingShieldFitted } from './throwingShield';
import { getShieldToggleChanges } from './itemToggleStats';
import { effectShieldHardness } from './effectShieldHardness';
import { getShields } from '../data/pf2e-loader';
import { getEquippedShieldEntry } from './equippedDefense';
import { isShieldBroken } from './armorPenalties';

/**
 * Durezza e PF massimi dello scudo equipaggiato come li mostra il pannello Difesa. Stessa regola di "Opzioni scudo"
 * (ShieldOptionsModal): materiale speciale, poi runa rinforzante (quella dell'entry, incorporata o incisa) oppure,
 * senza runa, gli override manuali. Blessed Shield (Campione) usa la runa piu' alta tra la concessa e la propria.
 */
export interface ShieldDisplayStats {
    hardness: number;
    maxHp: number;
    /** Runa rinforzante (0-6) che ha determinato i valori, 0 se nessuna */
    reinforcingRune: number;
}

/** Con la Soglia di Rottura: l'unica fonte per Difesa, calcolo della CA e stampa. */
export interface ShieldSheetStats extends ShieldDisplayStats {
    brokenThreshold: number;
}

/**
 * Soglia di Rottura: meta' dei PF massimi. Un materiale con una soglia propria la tiene finche' i PF sono i suoi; con una runa rinforzante
 * la soglia sale come dice la runa (meta' dei PF che aggiunge: GM Core, «its BT increases by 22 (maximum ... 32 BT)»), fino al massimo
 * della runa, senza mai scendere. Per uno scudo senza soglia propria il risultato e' di nuovo la meta' dei PF.
 */
function getShieldBrokenThreshold(entry: EquippedItem | null | undefined, stats: ShieldDisplayStats): number {
    const half = Math.floor(stats.maxHp / 2);
    const custom = entry?.customization as ShieldCustomization | undefined;
    const material = getCustomMaterialDurability(custom?.material, custom?.materialGrade, 'shield');
    if (!material) return half;
    const rune = SHIELD_FUNDAMENTAL_RUNES.reinforcing.find(r => r.value === stats.reinforcingRune);
    if (rune) return Math.max(material.bt, Math.min(material.bt + rune.maxHPIncrease / 2, rune.maxHP / 2));
    return stats.maxHp === material.hp ? material.bt : half;
}

/** Runa rinforzante effettiva: quella dell'entry; per uno scudo specifico senza entry (o con entry non ancora fusa) conta quella incorporata. */
export function getEffectiveReinforcingRune(shieldId: string, entry: EquippedItem | null | undefined): number {
    const own = (entry?.runes as { reinforcingRune?: number } | undefined)?.reinforcingRune ?? 0;
    if (entry?.baseRunesApplied) return own;
    return Math.max(own, getShieldBaseRunes(shieldId)?.reinforcingRune ?? 0);
}

export function getShieldDisplayStats(
    character: Character,
    shield: { id: string; hardness: number; maxHp: number },
    entry: EquippedItem | null | undefined,
): ShieldSheetStats {
    const base = shieldStatsBeforeAdjustments(character, shield, entry);
    const withThreshold = { ...base, brokenThreshold: getShieldBrokenThreshold(entry, base) };
    // The item's own toggle (Sapling Shield expanded: Hardness +2), only on the shield in hand; the maximum HP and the Broken Threshold stay (lotto H2)
    const toggled = character.equippedShield === shield.id ? getShieldToggleChanges(character).hardness ?? 0 : 0;
    // An active effect on THIS shield (Emblazon Armament, Temper Armament): in the hand or not, the shield keeps it
    const raised = toggled + effectShieldHardness(character, entry);
    const stats = raised ? { ...withThreshold, hardness: base.hardness + raised } : withThreshold;
    // Throwing Shield (adjustment worn on a shield in hand it fits): «reducing its Hardness by 1» (Treasure Vault); never below 0
    return hasThrowingShieldFitted(character) && character.equippedShield === shield.id ? { ...stats, hardness: Math.max(0, stats.hardness - 1) } : stats;
}

/**
 * Durezza e PF massimi che "Opzioni scudo" mostra mentre il giocatore sceglie runa, materiale o override: la stessa fonte del pannello Difesa
 * (`getShieldDisplayStats`, quindi anche interruttore dell'oggetto, Scudo Lanciabile, Scudo Benedetto) applicata alla bozza della voce.
 */
export function getShieldDraftStats(
    character: Character,
    shield: { id: string; hardness: number; maxHp: number },
    draftEntry: EquippedItem,
): ShieldDisplayStats {
    return getShieldDisplayStats(character, shield, draftEntry);
}

/** PF massimi che lo scudo aveva all'apertura di "Opzioni scudo": la stessa fonte del massimo mostrato (`getShieldDisplayStats`), per confrontare due massimi omogenei. */
export function getShieldSavedMaxHp(
    character: Character,
    shield: { id: string; hardness: number; maxHp: number },
    savedEntry: EquippedItem,
): number {
    return getShieldDisplayStats(character, shield, savedEntry).maxHp;
}

function shieldStatsBeforeAdjustments(
    character: Character,
    shield: { id: string; hardness: number; maxHp: number },
    entry: EquippedItem | null | undefined,
): ShieldDisplayStats {
    const base = applyShieldItemMaterialStats({ hardness: shield.hardness, maxHp: shield.maxHp }, entry);
    const reinforcingRune = getEffectiveReinforcingRune(shield.id, entry);
    const blessed = getBlessedShieldStats(character, base, reinforcingRune);
    if (blessed) return { hardness: blessed.hardness, maxHp: blessed.maxHp, reinforcingRune: blessed.rune };
    if (reinforcingRune) {
        const stats = getShieldStatsWithReinforcing(base.hardness, base.maxHp, reinforcingRune);
        return { hardness: stats.hardness, maxHp: stats.maxHP, reinforcingRune };
    }
    const custom = entry?.customization as ShieldCustomization | undefined;
    return { hardness: custom?.hardnessOverride ?? base.hardness, maxHp: custom?.maxHPOverride ?? base.maxHp, reinforcingRune: 0 };
}

/**
 * Is the shield in hand broken (or destroyed)? «A broken object can't be used for its normal function, nor does it grant bonuses» (Player Core).
 * The one test of the sheet: AC, Raise a Shield, the shield's own rules and the bonuses that go through the shield. It reads no toggle, so the roll options can ask it.
 */
export function isHeldShieldBroken(character: Character): boolean {
    const currentHp = character.shieldState?.currentHp;
    if (!character.equippedShield || currentHp === undefined) return false;
    if (currentHp <= 0) return true;
    const shield = getShields().find(s => s.id === character.equippedShield);
    if (!shield) return false;
    const entry = getEquippedShieldEntry(character);
    const stats = shieldStatsBeforeAdjustments(character, shield, entry);
    return stats.maxHp > 0 && isShieldBroken(currentHp, getShieldBrokenThreshold(entry, stats));
}

/**
 * Valori di catalogo di uno scudo: per gli scudi specifici con runa rinforzante incorporata (Dragon Shield...) Durezza e PF
 * comprendono la runa, come sulla scheda equipaggiata. `brokenThreshold` e' meta' dei PF (arrotondata per difetto).
 */
export function getCatalogShieldStats(shield: { id: string; hardness: number; maxHp: number; hp?: number }): { hardness: number; maxHp: number; brokenThreshold: number } {
    const hardness = shield.hardness;
    const maxHp = shield.maxHp || shield.hp || 0;
    const rune = getShieldBaseRunes(shield.id)?.reinforcingRune ?? 0;
    const stats = rune ? getShieldStatsWithReinforcing(hardness, maxHp, rune) : { hardness, maxHP: maxHp };
    return { hardness: stats.hardness, maxHp: stats.maxHP, brokenThreshold: Math.floor(stats.maxHP / 2) };
}

/** Durezza mostrata nella riga/dettaglio del catalogo (/browse): la stessa della scheda, runa incorporata inclusa. */
export function getCatalogShieldHardnessLabel(shield: { id: string; hardness: number; maxHp: number; hp?: number }): string {
    return String(getCatalogShieldStats(shield).hardness);
}
