/**
 * Which Champion blessings are chosen, and what Blessed Shield does to the shield in hand. Apart from championBlessingSystem.ts (which re-exports all of it) so that the
 * shield's broken state can be asked from the roll options and the active rules without an import cycle.
 */
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getShieldStatsWithReinforcing } from '../data/shieldRunes';
import { getEffectiveFeats } from './featSlotUsage';
// Possesso con effetto: attivo e di livello <= quello del PG (una voce presa sopra il livello attuale non dà nulla: invariante del builder)
import { characterHasEffectiveFeatId as hasActiveFeat, featIdMatches } from './featIdMatch';

export type ChampionBlessingType = 'blessed-armament' | 'blessed-shield' | 'blessed-swiftness';

/**
 * Get the blessing selected from feat choices
 * Blessings are chosen through feat choice processing
 */
export function getSelectedBlessings(character: Character): ChampionBlessingType[] {
    if (!character.classId || character.classId !== getClassIdByName('Champion')) return [];
    const valid = (c: unknown): c is ChampionBlessingType => c === 'blessed-armament' || c === 'blessed-shield' || c === 'blessed-swiftness';
    const blessings: ChampionBlessingType[] = [];
    const add = (c: unknown) => { if (valid(c) && !blessings.includes(c)) blessings.push(c); };

    // Chosen in the Champion modal (Blessing of the Devoted, Second Blessing): only as many as the slots reached at this level
    const slots = getBlessingSlots(character);
    for (const c of (character.championData?.blessingSelections ?? []).slice(0, slots)) add(c);

    // Second Blessing is a feat: its choice is stored in the feat's choices array. Blessing of the Devoted is a Champion CLASS FEATURE
    // (class-features/blessing-of-the-devoted.json), never an entry of `feats` (no code ever wrote one): its choice is `blessingSelections`.
    const activeFeats = getEffectiveFeats(character);
    if ((character.level || 1) >= 8) {
        for (const c of activeFeats.find(f => featIdMatches(f.featId, 'second-blessing'))?.choices ?? []) add(blessingOfPick(c));
    }
    return blessings.slice(0, getBlessingSlots(character));
}

/** The plan box saves the class feature's compendium reference («…Item.Blessed Shield»), older sheets the slug */
export function blessingOfPick(value: string): string {
    return value.startsWith('Compendium.') ? value.slice(value.lastIndexOf('.') + 1).toLowerCase().replace(/ /g, '-') : value;
}

/** Blessing slots: Blessing of the Devoted (3rd level) + Second Blessing (feat, 8th level). */
export function getBlessingSlots(character: Character): number {
    const level = character.level || 1;
    const second = level >= 8 && hasActiveFeat(character, 'second-blessing');
    return (level >= 3 ? 1 : 0) + (second ? 1 : 0);
}

/** Valore della runa Reinforcing (1 minor ... 6 supreme) concesso da Blessed Shield al livello dato. */
export function getBlessedShieldReinforcingValue(level: number): number {
    if (level >= 19) return 6;
    if (level >= 16) return 5;
    if (level >= 13) return 4;
    if (level >= 10) return 3;
    if (level >= 7) return 2;
    return 1;
}

export function grantedShieldRune(character: Character): number {
    return getSelectedBlessings(character).includes('blessed-shield') ? getBlessedShieldReinforcingValue(character.level || 1) : 0;
}

/**
 * Statistiche dello scudo in mano al campione con Blessed Shield.
 * ownRune: runa Reinforcing reale dello scudo (0 se assente). Se lo scudo ha gia' la runa adatta al livello
 * (o superiore) vale la runa propria e, se uguale, Durezza +1; altrimenti vale la runa concessa.
 * Gli Sturdy Shield non sono distinti dalle rune: la regola "Sturdy Shield pari" non e' modellata.
 */
export function getBlessedShieldStats(
    character: Character,
    base: { hardness: number; maxHp: number },
    ownRune: number = 0,
    granted = grantedShieldRune(character),
): { hardness: number; maxHp: number; rune: number; bonusHardness: number } | null {
    if (!granted) return null;
    const rune = Math.max(granted, ownRune);
    const stats = getShieldStatsWithReinforcing(base.hardness, base.maxHp, rune);
    const bonusHardness = ownRune === granted ? 1 : 0;
    return { hardness: stats.hardness + bonusHardness, maxHp: stats.maxHP, rune, bonusHardness };
}
