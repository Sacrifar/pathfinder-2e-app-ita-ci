/**
 * Champion Blessing System
 *
 * Champions receive blessings at level 3 through the Blessing of the Devoted class feature.
 * Each blessing provides a unique benefit that enhances the champion's capabilities.
 *
 * Key Features:
 * - Blessed Armament: Consecrate a weapon with holy/unholy damage
 * - Blessed Shield: Consecrate a shield to protect allies
 * - Blessed Swiftness: Gain bonus speed and protection
 * - Second Blessing (Level 8): Choose a second blessing
 *
 * Blessings are chosen from the three available options, and can be enhanced with
 * additional feats at higher levels.
 */

import type { Character, WeaponRunes } from '../types/character';
import { FIST_WEAPON_ID, HANDWRAPS_ID } from './fistStrike';
import { resolveDesignated } from './designatedItems';
import { getChampionSanctificationTrait } from './championSanctification';
// Possesso con effetto: attivo e di livello <= quello del PG (una voce presa sopra il livello attuale non dà nulla: invariante del builder)
import { characterHasEffectiveFeatId as hasActiveFeat, featIdMatches } from './featIdMatch';
import { getEffectiveFeats } from './featSlotUsage';
import { getBlessingSlots, getSelectedBlessings, type ChampionBlessingType } from './championBlessingChoice';

export { getBlessingSlots, getSelectedBlessings, getBlessedShieldReinforcingValue, getBlessedShieldStats } from './championBlessingChoice';
export type { ChampionBlessingType } from './championBlessingChoice';

// ============================================
// CHAMPION BLESSING DATA TYPES
// ============================================

export interface ChampionBlessing {
    id: ChampionBlessingType;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    benefits: string[]; // Array of benefit descriptions
    benefitsIt: string[];
    level: number;
}

// ============================================
// CHAMPION BLESSING DEFINITIONS
// ============================================

// All Champion blessings (testi da Foundry pf2e, Remaster)
export const CHAMPION_BLESSINGS: Record<ChampionBlessingType, ChampionBlessing> = {
    'blessed-armament': {
        id: 'blessed-armament',
        name: 'Blessed Armament',
        nameIt: 'Armamento Benedetto',
        description: "Select one weapon or handwraps of mighty blows. You gain that armament's critical specialization effect, and you grant the armament a property rune of your choice from the following list: fearsome, ghost touch, returning, shifting or vitalizing. During your daily preparations, you can change the spirit to inhabit a different armament, grant a different rune, or both. This rune doesn't count toward the weapon's number of property runes.",
        descriptionIt: "Scegli un'arma o delle fasciature dei colpi potenti. Ottieni l'effetto di specializzazione critica di quell'armamento e gli conferisci una runa di proprietà a tua scelta tra: Terrificante, Tocco Spettrale, Ritorno, Mutevolezza o Vitalizzante. Durante i preparativi giornalieri puoi far abitare lo spirito in un altro armamento, conferire un'altra runa, o entrambi. Questa runa non conta nel numero di rune di proprietà dell'arma.",
        benefits: [
            'Critical specialization effect of the chosen armament',
            'Property rune of your choice (not counted toward the weapon maximum)',
            'Change armament and/or rune during daily preparations',
            'Radiant Armament (Level 10): adds astral, brilliant and holy/unholy to the list; change rune in a 10-minute activity',
            'Armament Paragon (Level 20): adds animated, greater fearsome, grievous, keen, greater vitalizing (and greater astral/brilliant with Radiant Armament); change rune with a single action',
        ],
        benefitsIt: [
            "Effetto di specializzazione critica dell'armamento scelto",
            "Runa di proprietà a tua scelta (non conta nel massimo dell'arma)",
            'Cambia armamento e/o runa durante i preparativi giornalieri',
            "Armamento Radiante (Livello 10): aggiunge Astrale, Brillante e Sacro/Sacrilego alla lista; cambio runa in un'attività di 10 minuti",
            "Modello di Armamento (Livello 20): aggiunge Animata, Terrificante (Superiore), Straziante, Affilata e Vitalizzante (Superiore) (più Astrale (Superiore) e Brillante (Superiore) con Armamento Radiante); cambio runa con una sola azione",
        ],
        level: 3,
    },
    'blessed-shield': {
        id: 'blessed-shield',
        name: 'Blessed Shield',
        nameIt: 'Scudo Benedetto',
        description: "In your hands, a shield gains the minor Reinforcing rune. As you go up in level, the shield gains the reinforcing rune of your level (lesser at 7th level, moderate at 10th, greater at 13th, major at 16th and supreme at 19th). If your shield already has the appropriate reinforcing rune for your level, or if it's a Sturdy Shield of the same level, the shield's Hardness instead increases by 1.",
        descriptionIt: "Nelle tue mani, uno scudo ottiene la Runa di Rinforzo (Minore). Salendo di livello ottiene la runa di rinforzo del tuo livello (inferiore al 7°, moderata al 10°, superiore al 13°, maggiore al 16° e suprema al 19°). Se lo scudo ha già la runa di rinforzo adatta al tuo livello, o se è uno Scudo Robusto dello stesso livello, la sua Durezza aumenta invece di 1.",
        benefits: [
            'Reinforcing rune of your level on your shield (minor at start, up to supreme at 19th)',
            'If the shield already has the right rune: Hardness +1',
            "Shield of Reckoning (Level 10): Shield Block and your champion's reaction on the same trigger (once per round)",
            'Shield of Grace (Level 16): when you Shield Block for an ally, split the remaining damage evenly between you and the ally',
        ],
        benefitsIt: [
            "Runa di rinforzo del tuo livello sul tuo scudo (minore all'inizio, fino a suprema al 19°)",
            'Se lo scudo ha già la runa giusta: Durezza +1',
            'Scudo della Resa dei Conti (Livello 10): Parare con lo Scudo e reazione del campione sullo stesso innesco (una volta a round)',
            "Scudo della Grazia (Livello 16): quando blocchi per un alleato, dividi equamente tra te e lui il danno residuo",
        ],
        level: 3,
    },
    'blessed-swiftness': {
        id: 'blessed-swiftness',
        name: 'Blessed Swiftness',
        nameIt: 'Rapidità Benedetta',
        description: "You gain a +5-foot status bonus to Speed. If you're mounted, your mount gains the bonus instead. In addition, when the movement of one of your allies triggers an enemy's reaction while the ally is in your champion's aura, the ally gains a +2 status bonus to all defenses against that reaction.",
        descriptionIt: "Ottieni un bonus di status di +1,5 m alla Velocità. Se sei in sella, il bonus va invece alla cavalcatura. Inoltre, quando il movimento di un tuo alleato fa scattare la reazione di un nemico mentre l'alleato è nella tua aura del campione, l'alleato ottiene un bonus di status di +2 a tutte le difese contro quella reazione.",
        benefits: [
            '+5-foot status bonus to Speed (to your mount if mounted)',
            'Allies in your aura: +2 status bonus to all defenses against a reaction triggered by their movement',
            "Divine Reflexes (Level 14): at the start of each turn, an additional reaction usable only for your champion's reaction",
            "Swift Paragon (Level 20): allies' moves in your aura don't trigger reactions; permanently quickened (extra action only to Step or Stride)",
        ],
        benefitsIt: [
            '+1,5 m di bonus di status alla Velocità (alla cavalcatura se in sella)',
            'Alleati nella tua aura: +2 di status a tutte le difese contro una reazione scatenata dal loro movimento',
            "Riflessi Divini (Livello 14): a inizio turno ottieni una reazione extra usabile solo per la reazione del campione",
            "Modello di Rapidità (Livello 20): i movimenti degli alleati nella tua aura non provocano reazioni; sei permanentemente Accelerato (azione extra solo per Passo o Avanzare)",
        ],
        level: 3,
    },
};

// ============================================
// BLESSING ENHANCEMENT FEATS
// ============================================

export interface BlessingEnhancement {
    blessingType: ChampionBlessingType;
    featId: string;
    name: string;
    nameIt: string;
    level: number;
    description: string;
    descriptionIt: string;
}

export const BLESSING_ENHANCEMENTS: BlessingEnhancement[] = [
    {
        blessingType: 'blessed-armament',
        featId: 'radiant-armament',
        name: 'Radiant Armament',
        nameIt: 'Armamento Radiante',
        level: 10,
        description: "Add the astral and brilliant property runes to the list for your blessed armament (and holy if you're holy, unholy if you're unholy). You can change the rune for the day in a 10-minute activity (concentrate, divine, exploration). Changing the rune doesn't restore abilities that can be used only a limited number of times.",
        descriptionIt: "Aggiungi le rune Astrale e Brillante alla lista per il tuo armamento benedetto (e la runa Sacro se sei sacro, Sacrilego se sei sacrilego). Puoi cambiare la runa del giorno con un'attività di 10 minuti (concentrazione, divino, esplorazione). Cambiare runa non ripristina le capacità che si possono usare solo un numero limitato di volte.",
    },
    {
        blessingType: 'blessed-armament',
        featId: 'armament-paragon',
        name: 'Armament Paragon',
        nameIt: 'Modello di Armamento',
        level: 20,
        description: "Add animated, greater fearsome, grievous, keen and greater vitalizing to the list (plus greater astral and greater brilliant with Radiant Armament). You can change the rune with a single action (concentrate, divine). Changing the rune doesn't restore abilities that can be used only a limited number of times.",
        descriptionIt: 'Aggiungi alla lista le rune Animata, Terrificante (Superiore), Straziante, Affilata e Vitalizzante (Superiore) (più Astrale (Superiore) e Brillante (Superiore) con Armamento Radiante). Puoi cambiare la runa con una sola azione (concentrazione, divino). Cambiare runa non ripristina le capacità che si possono usare solo un numero limitato di volte.',
    },
    {
        blessingType: 'blessed-shield',
        featId: 'shield-of-reckoning',
        name: 'Shield of Reckoning',
        nameIt: 'Scudo della Resa dei Conti',
        level: 10,
        description: "Frequency once per round. Trigger: an enemy's attack against an ally matches the trigger for both your Shield Block reaction and your champion's reaction. You use Shield Block to prevent damage to the ally and also use your champion's reaction against the attacker. Special: if an ability gives you an additional reaction you can use to Shield Block or to use your champion's reaction, you can use it for Shield of Reckoning.",
        descriptionIt: "Frequenza una volta a round. Innesco: l'attacco di un nemico contro un alleato corrisponde all'innesco sia di Parare con lo Scudo sia della reazione del campione. Usi Parare con lo Scudo per prevenire il danno all'alleato e anche la reazione del campione contro l'attaccante. Speciale: se una capacità ti dà una reazione aggiuntiva utilizzabile per Parare con lo Scudo o per la reazione del campione, puoi usarla per lo Scudo della Resa dei Conti.",
    },
    {
        blessingType: 'blessed-shield',
        featId: 'shield-of-grace',
        name: 'Shield of Grace',
        nameIt: 'Scudo della Grazia',
        level: 16,
        description: 'Whenever you use Shield Block to prevent damage to an ally, you can evenly split the remaining damage after the Shield Block between the ally and yourself.',
        descriptionIt: "Quando usi Parare con lo Scudo per prevenire danni a un alleato, puoi dividere equamente tra l'alleato e te il danno rimanente dopo il blocco.",
    },
    {
        blessingType: 'blessed-swiftness',
        featId: 'divine-reflexes',
        name: 'Divine Reflexes',
        nameIt: 'Riflessi Divini',
        level: 14,
        description: "At the start of each of your turns, you gain an additional reaction that you can use only for your champion's reaction.",
        descriptionIt: "All'inizio di ogni tuo turno ottieni una reazione aggiuntiva che puoi usare solo per la reazione del campione.",
    },
    {
        blessingType: 'blessed-swiftness',
        featId: 'swift-paragon',
        name: 'Swift Paragon',
        nameIt: 'Modello di Rapidità',
        level: 20,
        description: "If an ally starts a move action in your champion's aura, their movement doesn't trigger reactions. You're permanently quickened; you can use the extra action only to Step or Stride (or Fly if you have a fly Speed). If mounted on your animal companion at the start of your turn, your mount can be quickened instead.",
        descriptionIt: "Se un alleato inizia un'azione di movimento nella tua aura del campione, il suo movimento non provoca reazioni. Sei permanentemente Accelerato; l'azione extra serve solo per Passo o Avanzare (o Volare se hai una Velocità di volo). Se sei in sella al tuo compagno animale a inizio turno, può essere la cavalcatura a essere Accelerata.",
    },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Nuovo `championData.blessingSelections` dopo aver premuto l'interruttore di `id` nel modale del Campione.
 * Parte da quanto è SALVATO, non da `getSelectedBlessings` (filtrato per livello): aggiunge o toglie solo la voce premuta e conserva le
 * voci non visibili al livello attuale (builder: nessuna scelta si cancella per il livello; ci sono ancora se il livello risale).
 * Le voci visibili sono le prime `slots` del salvato; aggiungendo oltre la capienza cade la più vecchia tra le visibili.
 */
export function toggleBlessingSelection(character: Character, id: ChampionBlessingType): ChampionBlessingType[] {
    const stored = [...(character.championData?.blessingSelections ?? [])] as ChampionBlessingType[];
    if (getSelectedBlessings(character).includes(id)) return stored.filter(b => b !== id);
    const slots = getBlessingSlots(character);
    const visible = stored.slice(0, slots).filter(b => b !== id);
    const hidden = stored.slice(slots);
    const shown = [...visible, id].slice(-Math.max(slots, 1));
    return [...shown, ...hidden.filter(b => b !== id && !shown.includes(b))];
}

/** L'interruttore di `id` nel modale del Campione */
export function withToggledBlessing(character: Character, id: ChampionBlessingType): Character {
    const stored = (character.championData?.blessingSelections ?? []) as ChampionBlessingType[];
    const selected = getSelectedBlessings(character);
    // The Second Blessing box's own pick joins the window's list and leaves the box: after a toggle there is one place to read from.
    // Below 8th level the box's pick is not read, so it stays where it is.
    // Only the entry `getSelectedBlessings` reads is emptied: a planned or inactive copy is not in the list, so its pick stays on it
    const read = (character.level || 1) < 8 ? undefined : getEffectiveFeats(character).find(f => featIdMatches(f.featId, 'second-blessing'));
    // feats-grezzo: la lista completa, per riscrivere solo la voce letta
    const emptied = !read ? character.feats : character.feats.map(f => f === read
        ? { ...f, choices: [], choiceMap: Object.fromEntries(Object.entries(f.choiceMap ?? {}).filter(([key]) => !key.includes('blessing_'))) }
        : f);
    const merged = {
        ...character, feats: emptied,
        championData: { ...character.championData, blessingSelections: [...selected, ...stored.filter(b => !selected.includes(b))] },
    };
    return { ...merged, championData: { ...merged.championData, blessingSelections: toggleBlessingSelection(merged, id) } };
}

/**
 * Get the number of blessings a Champion has
 */
export function getBlessingCount(character: Character): number {
    return getSelectedBlessings(character).length;
}

/**
 * Check if the character has a specific blessing
 */
export function hasBlessing(character: Character, blessingType: ChampionBlessingType): boolean {
    return getSelectedBlessings(character).includes(blessingType);
}

/**
 * Check if the character has Blessed Armament
 */
export function hasBlessedArmament(character: Character): boolean {
    return hasBlessing(character, 'blessed-armament');
}

/**
 * Check if the character has Blessed Shield
 */
export function hasBlessedShield(character: Character): boolean {
    return hasBlessing(character, 'blessed-shield');
}

/**
 * Check if the character has Blessed Swiftness
 */
export function hasBlessedSwiftness(character: Character): boolean {
    return hasBlessing(character, 'blessed-swiftness');
}

/**
 * Get the Speed bonus from Blessed Swiftness
 */
export function getBlessedSwiftnessSpeedBonus(character: Character): number {
    return hasBlessedSwiftness(character) ? 5 : 0;
}

/**
 * Get the Speed penalty reduction from Blessed Swiftness
 */
export function getBlessedSwiftnessPenaltyReduction(character: Character): number {
    return hasBlessedSwiftness(character) ? 5 : 0;
}

/**
 * Check if the character has Radiant Armament enhancement
 */
export function hasRadiantArmament(character: Character): boolean {
    return hasActiveFeat(character, 'radiant-armament');
}

/** Armament Paragon (livello 20, potenziamento di Blessed Armament). */
export function hasArmamentParagon(character: Character): boolean {
    return hasActiveFeat(character, 'armament-paragon');
}

/** @deprecated "Divine Armament" non esiste nel Remaster: alias di Armament Paragon. */
export function hasDivineArmament(character: Character): boolean {
    return hasArmamentParagon(character);
}

/**
 * Check if the character has Shield of Reckoning enhancement
 */
export function hasShieldOfReckoning(character: Character): boolean {
    return hasActiveFeat(character, 'shield-of-reckoning');
}

/**
 * Check if the character has Shield of Grace enhancement
 */
export function hasShieldOfGrace(character: Character): boolean {
    return hasActiveFeat(character, 'shield-of-grace');
}

/**
 * Check if the character has Divine Reflexes enhancement
 */
export function hasDivineReflexes(character: Character): boolean {
    return hasActiveFeat(character, 'divine-reflexes');
}

/**
 * Check if the character has Swift Paragon enhancement
 */
export function hasSwiftParagon(character: Character): boolean {
    return hasActiveFeat(character, 'swift-paragon');
}

/**
 * Get all enhancement feats for a specific blessing
 */
export function getBlessingEnhancements(character: Character, blessingType: ChampionBlessingType): BlessingEnhancement[] {
    const enhancements: BlessingEnhancement[] = [];

    for (const enhancement of BLESSING_ENHANCEMENTS) {
        if (enhancement.blessingType === blessingType) {
            if (hasActiveFeat(character, enhancement.featId)) {
                enhancements.push(enhancement);
            }
        }
    }

    return enhancements;
}

/**
 * Get all blessings with their enhancement data
 */
export function getChampionBlessingDisplayData(character: Character): Array<{
    blessing: ChampionBlessing;
    hasBlessing: boolean;
    enhancements: BlessingEnhancement[];
}> {
    const selectedBlessings = getSelectedBlessings(character);

    return Object.values(CHAMPION_BLESSINGS).map(blessing => ({
        blessing,
        hasBlessing: selectedBlessings.includes(blessing.id),
        enhancements: getBlessingEnhancements(character, blessing.id),
    }));
}

// ============================================
// BLESSED ARMAMENT (arma + runa)
// ============================================

export interface BlessedArmamentData {
    /** id dell'oggetto (arma) oppure HANDWRAPS_ID per i colpi senz'armi con le fasce */
    itemId: string;
    /** id runa camelCase di data/weaponRunes.ts */
    rune: string;
}

const ARMAMENT_BASE_RUNES = ['fearsome', 'ghostTouch', 'returning', 'shifting', 'vitalizing'];

/** Rune tra cui scegliere, in base a Radiant Armament / Armament Paragon e alla santificazione. */
export function getBlessedArmamentRuneOptions(character: Character): string[] {
    const options = [...ARMAMENT_BASE_RUNES];
    const radiant = hasRadiantArmament(character);
    const paragon = hasArmamentParagon(character);
    if (radiant) {
        options.push('astral', 'brilliant');
        const sanct = getChampionSanctificationTrait(character);
        if (sanct) options.push(sanct);
    }
    if (paragon) {
        options.push('animated', 'fearsomeGreater', 'grievous', 'keen', 'vitalizingGreater');
        if (radiant) options.push('astralGreater', 'brilliantGreater');
    }
    return options;
}

/** Scelta salvata valida (benedizione presente e runa ancora nella lista). */
export function getBlessedArmament(character: Character): BlessedArmamentData | null {
    if (!hasBlessedArmament(character)) return null;
    const data = character.championData?.blessedArmament;
    if (!data?.itemId || !data.rune) return null;
    return getBlessedArmamentRuneOptions(character).includes(data.rune) ? data : null;
}

/** Il Colpo con cui si confronta l'armamento: l'oggetto di catalogo ('fist' per i pugni) e la voce dello zaino */
export type ArmamentStrike = { id: string; instanceId?: string };

/**
 * true se il Colpo e' fatto con l'armamento benedetto: UNA voce dello zaino («Select one weapon or handwraps of mighty blows»), `itemId` e' il suo
 * `instanceId`. Le bende valgono per i pugni. Con la voce tolta dallo zaino la scelta resta salvata e non fa nulla.
 */
export function isBlessedArmamentItem(character: Character, strike: ArmamentStrike): boolean {
    const data = getBlessedArmament(character);
    const chosen = data && resolveDesignated(character, data.itemId);
    if (!chosen) return false;
    if (chosen.id === HANDWRAPS_ID) return strike.id === FIST_WEAPON_ID || strike.id === HANDWRAPS_ID;
    return strike.instanceId === chosen.instanceId;
}

/** Aggiunge la runa dell'armamento benedetto alle rune effettive (non conta nel massimo). */
export function applyBlessedArmamentRune(character: Character, strike: ArmamentStrike, runes: WeaponRunes | undefined): WeaponRunes | undefined {
    const data = getBlessedArmament(character);
    if (!data || !isBlessedArmamentItem(character, strike)) return runes;
    const current = runes?.propertyRunes ?? [];
    if (current.includes(data.rune)) return runes;
    return { ...(runes ?? {}), propertyRunes: [...current, data.rune] };
}

/** Specializzazione critica concessa da Blessed Armament all'arma scelta. */
export function hasBlessedArmamentCritSpec(character: Character, strike: ArmamentStrike): boolean {
    return isBlessedArmamentItem(character, strike);
}

/** Cambio di runa: 10 minuti con Radiant Armament, 1 azione con Armament Paragon, altrimenti solo ai preparativi. */
export function getBlessedArmamentSwapCost(character: Character): 'daily' | 'ten-minutes' | 'one-action' {
    if (hasArmamentParagon(character)) return 'one-action';
    if (hasRadiantArmament(character)) return 'ten-minutes';
    return 'daily';
}
