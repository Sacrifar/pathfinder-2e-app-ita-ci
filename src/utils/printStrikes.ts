// Strike rows for the print sheet (/sheet/:id/print). No formulas of its own: every figure comes from
// utils/strikeData.ts, the same functions the Weapons panel renders, so paper and screen cannot disagree.
import type { Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as itDictionary } from '../i18n/it';
import { getStrikingDice, isRangedWeapon } from './pf2e-math';
import { countStrikeRuleDice, hasNoDirectDamage } from './strikeRuleDice';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { strikeTraitText } from './traitLabel';
import { customTraitId } from './customTerms';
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
    /** Raw flat damage if the minimum changed it, and whether it came from a custom amount on a hit. */
    beforeMinimum?: number;
    /** Precision is folded into the displayed 1 when the minimum applies. */
    hiddenPrecision?: number;
    onHitOnly?: boolean;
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
        const traits = line.traitBadges.map(b => b.label);
        if (line.reachFt !== null) {
            const reachIndex = line.traitBadges.findIndex(b => /^reach(?:-\d+)?$/.test(
                b.key.startsWith('custom-') ? customTraitId(b.label) ?? '' : b.key,
            ));
            const reach = strikeTraitText(`reach-${line.reachFt}`, language, t);
            if (reachIndex >= 0) traits[reachIndex] = reach;
            else if (line.reachFt !== 5) traits.push(reach);
        }
        const hiddenPrecision = line.damageBreakdown.beforeMinimum === undefined ? 0
            : line.damageBreakdown.buffs.reduce((n, b) => b.bonusType === 'precision' ? n + Number(b.value) : n, 0);
        return {
            key: (item as { instanceId?: string }).instanceId ?? `${item.id}-${index}`,
            id: item.id,
            name: line.displayName,
            kind: isRangedWeapon(line.weapon) ? 'ranged' as const : 'melee' as const,
            attackWithMAP: line.attackWithMAP,
            attackBonus: line.baseAttackBonus,
            damage: line.damageText,
            ...(line.damageBreakdown.beforeMinimum !== undefined ? { beforeMinimum: line.damageBreakdown.beforeMinimum } : {}),
            ...(hiddenPrecision ? { hiddenPrecision } : {}),
            ...(line.damageText && hasNoDirectDamage(line.weapon.damage) ? { onHitOnly: true } : {}),
            traits,
            critSpecEffect: line.critSpecEffect,
            critSpecEnabled: line.critSpecEnabled,
            notes: line.hitEffect ? [line.hitEffect] : line.alloyNames ? [line.alloyNames.trim().replace(/^\(|\)$/g, '')] : [],
            persistentNotes: runePersistentNotes(runePersistentModifiers(
                line.weaponRunes?.propertyRunes ?? [], activeRunesOf(character.activeConditionalDamage, itemKey(item)),
                // The weapon damage dice of the Strike: the weapon's own, the loaded ammunition's and the striking rune's
                countStrikeRuleDice(line.weapon, getStrikingDice(character, line.weapon, line.weaponRunes?.strikingRune)),
            ), language, t),
        };
    });
}
