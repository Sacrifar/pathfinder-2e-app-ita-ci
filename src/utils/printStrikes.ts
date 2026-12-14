// Strike rows for the print sheet (/sheet/:id/print). No formulas of its own: every figure comes from
// utils/strikeData.ts, the same functions the Weapons panel renders, so paper and screen cannot disagree.
import type { Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as itDictionary } from '../i18n/it';
import { getStrikingDice, isRangedWeapon } from './pf2e-math';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { activeRunesOf } from './conditionalDamage';
import { itemKey } from './equipmentInstance';
import { runePersistentModifiers, runePersistentNotes } from './runePersistent';

export interface PrintStrikeRow {
    /** Unique key for the list: the item's instanceId, else "<weapon id>-<index>" (two copies of the same weapon stay distinct), as the Weapons panel does. */
    key: string;
    /** Id of the weapon definition. */
    id: string;
    name: string;
    kind: 'melee' | 'ranged';
    /** "+7/+3/-1": first, second and third attack (the sheet shows the same string as the Weapons panel). */
    attackWithMAP: string;
    /** First attack bonus as a number (no MAP). */
    attackBonus: number;
    /** Damage text as the Weapons panel shows it, e.g. "1d4 + 3 bludgeoning". */
    damage: string;
    /** Trait labels, already localised, in the panel's order. */
    traits: string[];
    /** Critical-specialization effect text, when a source grants it. */
    critSpecEffect: string | null;
    /** True when a source applies the critical specialization automatically (same flag the Weapons panel uses). */
    critSpecEnabled: boolean;
    /** What the card shows at the end of the name (alloy names), empty when there is none. */
    notes: string[];
    /** Persistent damage of the runes, not in `damage`: printed with the traits and notes, apart from them because it is not part of the name. */
    persistentNotes: string[];
}

export interface PrintStrikeOptions {
    language: 'en' | 'it';
}

/** One row per Strike of the sheet, in the order the Weapons panel lists them (Fist, granted, mind weapon, Shield Bash, wielded). */
export function getStrikeRows(character: Character, opts: PrintStrikeOptions): PrintStrikeRow[] {
    const { language } = opts;
    const dictionary = language === 'it' ? itDictionary : en;
    // Same fallback as `t` of useLanguage: the key when the entry is missing or empty
    const t = (key: string): string => dictionary[key] || key;
    return getEquippedStrikeItems(character, getWeapons()).map((item, index) => {
        const line = getStrikeLine(character, item, { language, t });
        return {
            key: (item as { instanceId?: string }).instanceId ?? `${item.id}-${index}`,
            id: item.id,
            name: line.displayName,
            kind: isRangedWeapon(line.weapon) ? 'ranged' as const : 'melee' as const,
            attackWithMAP: line.attackWithMAP,
            attackBonus: line.baseAttackBonus,
            damage: line.damageText,
            traits: line.traitBadges.map(b => b.label),
            critSpecEffect: line.critSpecEffect,
            critSpecEnabled: line.critSpecEnabled,
            notes: line.alloyNames ? [line.alloyNames.trim().replace(/^\(|\)$/g, '')] : [],
            persistentNotes: runePersistentNotes(runePersistentModifiers(
                line.weaponRunes?.propertyRunes ?? [], activeRunesOf(character.activeConditionalDamage, itemKey(item)),
                // The weapon damage dice of the Strike: the weapon's own, the loaded ammunition's and the striking rune's
                parseInt(/^(\d+)/.exec(String(line.weapon.damage))?.[1] ?? '1', 10) + (line.weapon.ammoExtraDice ?? 0) + getStrikingDice(character, line.weapon, line.weaponRunes?.strikingRune),
            ), language, t),
        };
    });
}
