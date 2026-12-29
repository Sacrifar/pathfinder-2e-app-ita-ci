import { missingCustomGear } from './customGear';
import type { Character, EquippedItem, ShieldCustomization } from '../types';
import { applyShieldItemMaterialStats, getCustomMaterialDurability, missingShieldMaterial } from './customMaterials';
import { getShieldStatsWithReinforcing, SHIELD_FUNDAMENTAL_RUNES } from '../data/shieldRunes';
import { getBlessedShieldStats, grantedShieldRune } from './championBlessingChoice';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getShieldBaseRunes, withBaseRunes } from './baseRunes';
import { shieldStatsBeforeFix } from '../data/errataSystem';
import { hasThrowingShieldFitted } from './throwingShield';
import { getShieldAcBonus, getShieldCoverBonus, getShieldToggleChanges, TAKE_COVER_TOGGLE } from './itemToggleStats';
import { getEffectiveFeats } from './featSlotUsage';
import { hasGreatShieldMastery } from './guardianSimpleFeats';
import { hasInitiateBenefit } from './thaumaturgeImplement';
import { effectShieldHardness } from './effectShieldHardness';
import { getShields } from '../data/pf2e-loader';
import { getEquippedShieldEntry } from './equippedDefense';
import { isShieldBroken } from './armorPenalties';
import { isHardlightBarrierShield } from './hardlightVersions';
import { hasStanceCard } from './stanceState';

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
    if (isHardlightBarrierShield(shield.id)) return { ...base, brokenThreshold: Math.floor(base.maxHp / 2) };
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
    granted?: number,
): ShieldDisplayStats {
    // The projected shield cannot benefit from runes, materials or other enhancements.
    if (isHardlightBarrierShield(shield.id)) return { hardness: shield.hardness, maxHp: shield.maxHp, reinforcingRune: 0 };
    const base = applyShieldItemMaterialStats({ hardness: shield.hardness, maxHp: shield.maxHp }, entry);
    const reinforcingRune = getEffectiveReinforcingRune(shield.id, entry);
    const blessed = getBlessedShieldStats(character, base, reinforcingRune, granted);
    if (blessed) return { hardness: blessed.hardness, maxHp: blessed.maxHp, reinforcingRune: blessed.rune };
    if (reinforcingRune) {
        const stats = getShieldStatsWithReinforcing(base.hardness, base.maxHp, reinforcingRune);
        return { hardness: stats.hardness, maxHp: stats.maxHP, reinforcingRune };
    }
    const custom = entry?.customization as ShieldCustomization | undefined;
    return { hardness: custom?.hardnessOverride ?? base.hardness, maxHp: custom?.maxHPOverride ?? base.maxHp, reinforcingRune: 0 };
}

/**
 * A sheet saved before a shield's numbers were corrected (`SHIELD_STAT_FIXES`): its HP were counted against the old maximum, so a shield that was
 * whole then (Worldscale Shield: 0 of 0) is whole now, in the hand or in the pack. Any other number is damage taken, and stays.
 * Only when a stored sheet is opened (`prepareStoredCharacter`), and only for HP without the mark: the recalculation never changes them, it marks
 * whatever it finds (`markCorrectedShields`). A mark lost during play is therefore written again, and no move on the sheet can give HP back.
 */
export function restoreCorrectedShields(character: Character): Character {
    const hpNow = <T extends number | undefined>(id: string, entry: EquippedItem | undefined, hp: T): T | number => {
        const shield = getShields().find(s => s.id === id);
        const before = shieldStatsBeforeFix(id);
        if (!shield || !before || typeof hp !== 'number' || missingShieldMaterial(entry?.customization)) return hp;
        // The rune is the one the old sheet counted (`getEffectiveReinforcingRune`): the entry's own once the built-in one was merged into it (the player
        // may have lowered or removed it since), else the better of the two
        const own = (entry?.runes as { reinforcingRune?: number } | undefined)?.reinforcingRune ?? 0;
        const reinforcingRune = entry?.baseRunesApplied ? own : Math.max(own, before.reinforcingRune ?? 0);
        const oldEntry = { ...entry, runes: { ...entry?.runes, reinforcingRune }, baseRunesApplied: true } as EquippedItem;
        const oldMax = shieldStatsBeforeAdjustments(character, { id, hardness: before.hardness, maxHp: before.hp }, oldEntry).maxHp;
        const newMax = getShieldMaxHp(character, shield, entry && withBaseRunes(entry));
        return hp >= oldMax ? newMax : Math.min(hp, newMax - 1); // the new maximum can be lower: a damaged shield never becomes a whole one
    };
    const state = character.shieldState;
    const held = character.equippedShield;
    return markCorrectedShields({
        ...character,
        shieldState: state && held && !state.statsCorrected ? { ...state, currentHp: hpNow(held, getEquippedShieldEntry(character), state.currentHp) } : state,
        equipment: character.equipment.map(entry => {
            if (!shieldStatsBeforeFix(entry.id) || entry.shieldStatsCorrected) return entry;
            const merged = withBaseRunes(entry); // here, so that the step of the built-in runes does not count the HP again
            const custom = entry.customization as ShieldCustomization | undefined;
            return typeof custom?.currentHP === 'number' ? { ...merged, customization: { ...custom, currentHP: hpNow(entry.id, entry, custom.currentHP) } } : merged;
        }),
    });
}

/** The HP of these shields count against the corrected numbers: on every recalculation, for the shield in hand and for each copy that has no mark yet */
export function markCorrectedShields(character: Character): Character {
    let marked = character;
    const state = character.shieldState;
    if (state && !state.statsCorrected && character.equippedShield && shieldStatsBeforeFix(character.equippedShield)) {
        marked = { ...marked, shieldState: { ...state, statsCorrected: true } };
    }
    if (!character.equipment?.some(e => shieldStatsBeforeFix(e.id) && !e.shieldStatsCorrected)) return marked;
    return { ...marked, equipment: character.equipment.map(e => (shieldStatsBeforeFix(e.id) && !e.shieldStatsCorrected ? { ...e, shieldStatsCorrected: true } : e)) };
}

/** Maximum HP of a shield, in hand or about to be: rune, material, manual maximum and Blessed Shield, as the Defense panel shows it */
export function getShieldMaxHp(character: Character, shield: { id: string; hardness: number; maxHp: number }, entry: EquippedItem | undefined, granted?: number): number {
    return shieldStatsBeforeAdjustments(character, shield, entry, granted).maxHp;
}

/**
 * Is the shield in hand broken (or destroyed)? «A broken object can't be used for its normal function, nor does it grant bonuses» (Player Core).
 * The one test of the sheet for Shield Block, the shield's own rules and the bonuses that go through the shield; AC and Raise a Shield ask `cannotRaiseHeldShield`,
 * because the shield implement can still be raised. It reads no toggle, so the roll options can ask it.
 */
export function isHeldShieldBroken(character: Character): boolean {
    const currentHp = character.shieldState?.currentHp;
    // No HP written, or not a number (a window saved with the field empty): the shield is whole, as the Defense panel shows it
    if (!character.equippedShield || typeof currentHp !== 'number' || Number.isNaN(currentHp)) return false;
    if (currentHp <= 0) return true;
    const shield = getShields().find(s => s.id === character.equippedShield);
    if (!shield) return false;
    const entry = getEquippedShieldEntry(character);
    const stats = shieldStatsBeforeAdjustments(character, shield, entry);
    return stats.maxHp > 0 && isShieldBroken(currentHp, getShieldBrokenThreshold(isHardlightBarrierShield(shield.id) ? undefined : entry, stats));
}

/**
 * The shield in hand is a shield implement (Thaumaturge). «You can choose only shields with a Bulk of 1 or less as an implement»: the sheet does not
 * ask which shield it is, so any light enough one in hand counts, except the barrier an item makes for a while (Hardlight Buckler).
 */
function isShieldImplementHeld(character: Character): boolean {
    const shield = character.equippedShield ? getShields().find(s => s.id === character.equippedShield) : undefined;
    return !!shield && shield.bulk <= 1 && !getEquippedShieldEntry(character)?.temporaryOf && hasInitiateBenefit(character, 'shield');
}

/** «If your shield implement would be reduced to 0 Hit Points, it's instead reduced to 1 Hit Point»: the lowest HP of the shield in hand */
export const lowestShieldHp = (character: Character): number => (isShieldImplementHeld(character) ? 1 : 0);

/**
 * The shield implement while it is broken: «its circumstance bonus to AC when you Raise a Shield is reduced by 1 (this can't reduce the bonus below 0),
 * and you can't Shield Block with your shield implement until it loses the broken condition. You can still use your shield as an implement». The text ties
 * the reduction to the hit that would bring it to 0; the coordinator's decision applies it for as long as the shield is broken. What a broken shield
 * loses besides (Shield Block, its own rules, its emblazons) is lost here too: those readers ask `isHeldShieldBroken`.
 */
export const isBrokenShieldImplement = (character: Character): boolean => isHeldShieldBroken(character) && isShieldImplementHeld(character);

/** Raising the shield in hand gives nothing: it is broken, and it is not a shield implement */
export const cannotRaiseHeldShield = (character: Character): boolean => isHeldShieldBroken(character) && !isShieldImplementHeld(character);

/** As for Blessed Shield, the chosen shield is the one in hand. Never persist an automatic raise. */
export function shieldRaisedByRule(character: Character): boolean {
    const id = character.equippedShield;
    if (!id || cannotRaiseHeldShield(character)) return false;
    return hasStanceCard(character, 'cenotaph-stance', 'paragons-guard', 'buckler-dance')
        || (!isHardlightBarrierShield(id) && characterHasEffectiveFeatId(character, 'shield-paragon') && grantedShieldRune(character) > 0);
}

export const isShieldRaised = (character: Character): boolean =>
    character.shieldState?.raised ? !cannotRaiseHeldShield(character) : shieldRaisedByRule(character);

/** Lowering or breaking the shield ends Take Cover. Repairing it doesn't repeat the action. */
export function dropTakeCoverWhenLowered(character: Character): Character {
    if (!character.activeToggles?.includes(TAKE_COVER_TOGGLE) || (character.equippedShield && isShieldRaised(character))) return character;
    return { ...character, activeToggles: character.activeToggles.filter(t => t !== TAKE_COVER_TOGGLE) };
}

/**
 * Elegant Buckler (Swashbuckler feat) is taken and effective. The feat text («When you Raise a Shield to gain a circumstance bonus to AC from a buckler,
 * increase the bonus from +1 to +2») has no choice to make: it always applies to a raised buckler. Foundry's `elegant-buckler` roll option is only the
 * switch of the AdjustModifier rule, so no sheet toggle is needed.
 */
function hasElegantBucklerOn(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.featId === 'elegant-buckler' || f.featId === 'C5tSxOwDILefw4zq');
}

/**
 * Bonus di circostanza alla CA che lo scudo dà quando è alzato: quello che `getAC` somma e che pannello Difesa, «Opzioni armatura», stampa, beneficio
 * da adepto e offerte agli alleati leggono. Comprende l'interruttore dell'oggetto, Andare in Copertura (spunta o Great Shield Mastery), la Fibbia
 * Elegante e il punto in meno dello scudo implemento rotto.
 */
export function getRaisedShieldAcBonus(character: Character, shield: ReturnType<typeof getShields>[number] | null | undefined): number {
    if (!shield && missingCustomGear(character.equippedShield, 'shields')) return 0;
    let bonus = getShieldAcBonus(character, shield);
    // Great Shield Mastery (Guardian): continuous Take Cover while the shield is raised; tower-type shields
    // state their Take Cover bonus in the text ("AC increases to +4 if you are using the Take Cover action")
    // Without the feat the player confirms the Take Cover action with the "take-cover" toggle of the situational panel
    if (hasGreatShieldMastery(character) || (character.activeToggles ?? []).includes(TAKE_COVER_TOGGLE)) {
        bonus = Math.max(bonus, getShieldCoverBonus(character, shield));
    }
    // Elegant Buckler: a raised buckler's circumstance bonus goes from +1 to +2
    if (bonus === 1 && /^buckler$/i.test(shield?.name ?? '') && hasElegantBucklerOn(character)) bonus = 2;
    return shield && shield.id === character.equippedShield && isBrokenShieldImplement(character) ? Math.max(0, bonus - 1) : bonus;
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
